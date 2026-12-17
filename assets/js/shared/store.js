'use strict';

GenshinLog.shared.store = (() => {
  const io = GenshinLog.shared.dataIO;
  const cacheKey = 'genshin-log.store.v1';
  const backupHint = '请先导出可读取的数据备份。旧缓存可从对应旧页面手动导出。';
  const moduleMap = (map) => Object.fromEntries(io.modules.map((key) => [key, map(key)]));

  function makeEntry(data, meta) {
    return data === null ? { data: null, fileName: null, isDirty: false, importedAt: null }
      : { data, fileName: meta.fileName, isDirty: meta.isDirty, importedAt: meta.importedAt };
  }

  function validateMeta(meta) {
    if (!io.isObject(meta)
        || typeof meta.fileName !== 'string' || !meta.fileName.trim()
        || typeof meta.isDirty !== 'boolean'
        || (meta.importedAt != null && typeof meta.importedAt !== 'string')) {
      throw new Error('文件来源或未导出状态格式无效。');
    }
    return meta;
  }

  function cachedEntry(data, rawMeta) {
    if (data === null && rawMeta !== null) throw new Error('未加载模块的元数据必须为 null。');
    return makeEntry(data, data === null ? null : validateMeta(rawMeta));
  }

  function defaultMeta(isDirty = false) {
    return { fileName: '浏览器缓存', isDirty, importedAt: null };
  }

  function parseCache(raw, warnings) {
    try {
      const cache = io.parseJson(raw);
      io.assertArchiveHeader(cache?.archive);
      return moduleMap((key) => {
        const label = io.getModuleLabel(key);
        let data;
        try {
          data = io.readArchiveModule(cache.archive, key);
        } catch (error) {
          warnings.push(`新版缓存中的${label}无法读取：${error.message}`);
          return makeEntry(null);
        }
        try {
          return cachedEntry(data, cache.metadata?.[key]);
        } catch (error) {
          warnings.push(`新版缓存中的${label}元数据损坏：${error.message}`);
          return makeEntry(data, defaultMeta(true));
        }
      });
    } catch (error) {
      warnings.push(`新版缓存无法读取：${error.message}`);
      return moduleMap(() => makeEntry(null));
    }
  }

  function readLegacy(storage, key, warnings) {
    const label = io.getModuleLabel(key);
    const keys = GenshinLog.shared[`${key}Data`].legacyKeys;
    function read(storageKey, description, normalize) {
      try {
        const raw = storage.getItem(storageKey);
        return raw === null ? null : normalize(io.parseJson(raw));
      } catch (error) {
        warnings.push(`${label}的旧${description}无法读取：${error.message}`);
        return null;
      }
    }

    const normalize = (data) => io.normalizeModule(key, data);
    const current = read(keys.data, '工作缓存', normalize);
    const data = current ?? read(keys.baseline, '原始副本', normalize);
    const meta = read(keys.meta, '元数据', validateMeta);
    if (!data) {
      if (meta) warnings.push(`${label}只有旧元数据，缺少记录。`);
      return makeEntry(null);
    }
    if (!current) {
      warnings.push(`${label}已从旧原始副本恢复，请核对最近编辑并导出备份。`);
    }
    return makeEntry(data, {
      ...(meta ?? defaultMeta()),
      isDirty: warnings.length > 0 || (meta?.isDirty ?? false),
    });
  }

  function createStore(getStorage = () => globalThis.localStorage) {
    const warnings = [];
    let entries = moduleMap(() => makeEntry(null));
    let storage;
    let expectedRaw = null;
    let mode = 'memory';
    let persisted = false;
    let migrationError = null;

    function persist(next) {
      const archive = io.buildArchive(moduleMap((key) => next[key].data));
      const metadata = moduleMap((key) => {
        const { data, fileName, isDirty, importedAt } = next[key];
        return data === null ? null : { fileName, isDirty, importedAt };
      });
      const raw = JSON.stringify({ archive, metadata });
      try {
        if (storage.getItem(cacheKey) !== expectedRaw) {
          throw new Error('浏览器缓存已由其他页面更新，请刷新后重试。');
        }
        storage.setItem(cacheKey, raw);
        if (storage.getItem(cacheKey) !== raw) throw new Error('写入后读回校验失败。');
      } catch (cause) {
        const reason = cause.name === 'QuotaExceededError' ? '浏览器存储空间不足。' : cause.message;
        throw new Error(`未能确认已保存：${reason}`, { cause });
      }
      expectedRaw = raw;
      persisted = true;
      migrationError = null;
    }

    try {
      storage = getStorage();
      expectedRaw = storage.getItem(cacheKey);
      mode = 'storage';
    } catch (error) {
      warnings.push(`浏览器存储不可用：${error.message}。`);
    }

    if (mode === 'storage' && expectedRaw !== null) {
      entries = parseCache(expectedRaw, warnings);
      persisted = warnings.length === 0;
      if (!persisted) mode = 'recovery';
    } else if (mode === 'storage') {
      entries = moduleMap((key) => {
        const moduleWarnings = [];
        const entry = readLegacy(storage, key, moduleWarnings);
        warnings.push(...moduleWarnings);
        if (entry.data === null && moduleWarnings.length) mode = 'recovery';
        return entry;
      });
      if (mode === 'storage' && Object.values(entries).some(({ data }) => data !== null)) {
        try {
          persist(entries);
        } catch (error) {
          migrationError = error.message;
        }
      }
    }

    function commit(next) {
      if (mode === 'recovery') throw new Error(`浏览器缓存需要恢复。 ${getStatus().warnings.join(' ')}`);
      if (mode === 'storage') {
        try {
          persist(next);
        } catch (cause) {
          throw new Error(`${cause.message} ${backupHint}`, { cause });
        }
      }
      entries = next;
    }

    function getStatus() {
      const details = migrationError ? [...warnings, migrationError] : warnings;
      return {
        persisted,
        mode,
        warnings: details.length ? [...details, backupHint] : [],
      };
    }

    function importedEntry(data, fileName) {
      return makeEntry(data, {
        fileName: fileName?.trim() || '导入文件',
        isDirty: false,
        importedAt: new Date().toISOString(),
      });
    }

    function importFile(text, fileName, confirmArchive = () => true) {
      const result = io.readImport(text);
      if (result.kind === 'archive') {
        if (!confirmArchive()) return null;
        commit(moduleMap((key) => importedEntry(result.archive[key], fileName)));
      } else {
        commit({ ...entries, [result.key]: importedEntry(result.data, fileName) });
      }
      return result.kind === 'archive' ? { kind: 'archive' } : { kind: 'module', key: result.key };
    }

    function replaceModule(key, data, meta) {
      const normalized = io.normalizeModule(key, data);
      commit({ ...entries, [key]: makeEntry(normalized, validateMeta(meta)) });
    }

    function clearModule(key) {
      io.getModuleLabel(key);
      commit({ ...entries, [key]: makeEntry(null) });
    }

    function markExported(key) {
      if (key !== undefined) io.getModuleLabel(key);
      if (!io.modules.some((candidate) => (key === undefined || key === candidate) && entries[candidate].isDirty)) return;
      commit(moduleMap((candidate) => key === undefined || key === candidate
        ? { ...entries[candidate], isDirty: false }
        : entries[candidate]));
    }

    const copy = (value) => JSON.parse(JSON.stringify(value));

    return {
      getStatus,
      getSnapshot: () => copy(entries),
      getModuleMetadata(key) {
        io.getModuleLabel(key);
        const { data, fileName, isDirty, importedAt } = entries[key];
        return { loaded: data !== null, fileName, isDirty, importedAt };
      },
      exportArchive: () => copy(io.buildArchive(moduleMap((key) => entries[key].data))),
      exportModule(key) {
        io.getModuleLabel(key);
        return copy(entries[key].data);
      },
      importFile, replaceModule, clearModule, markExported,
    };
  }

  function getLegacyBackup(key) {
    io.getModuleLabel(key);
    const warnings = [];
    const entry = readLegacy(globalThis.localStorage, key, warnings);
    return { data: entry.data, warnings };
  }

  return { cacheKey, createStore, getLegacyBackup };
})();
