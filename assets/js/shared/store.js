'use strict';

GenshinLog.shared.store = (() => {
  const io = GenshinLog.shared.dataIO;
  const cacheKey = 'genshin-log.store.v1';
  const backupHint = '请先导出可读取的数据备份。';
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
          warnings.push(`浏览器缓存中的${label}无法读取：${error.message}`);
          return makeEntry(null);
        }
        try {
          return cachedEntry(data, cache.metadata?.[key]);
        } catch (error) {
          warnings.push(`浏览器缓存中的${label}元数据损坏：${error.message}`);
          return makeEntry(data, { fileName: '浏览器缓存', isDirty: true, importedAt: null });
        }
      });
    } catch (error) {
      warnings.push(`浏览器缓存无法读取：${error.message}`);
      return moduleMap(() => makeEntry(null));
    }
  }

  function createStore(getStorage = () => globalThis.localStorage) {
    const warnings = [];
    let entries = moduleMap(() => makeEntry(null));
    let storage;
    let expectedRaw = null;
    let mode = 'memory';
    let persisted = false;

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
      return {
        persisted,
        mode,
        warnings: warnings.length ? [...warnings, backupHint] : [],
      };
    }

    function replaceArchive(archive, meta) {
      commit(moduleMap((key) => makeEntry(archive[key], meta)));
    }

    function importFile(text, fileName, confirmArchive = () => true) {
      const archive = io.readImport(text);
      const unloaded = io.modules.filter((key) => archive[key] === null);
      if (!confirmArchive(unloaded)) return false;
      replaceArchive(archive, {
        fileName: fileName?.trim() || '导入文件',
        isDirty: false,
        importedAt: new Date().toISOString(),
      });
      return true;
    }

    function loadSample() {
      const archive = io.normalizeArchive(io.buildArchive(moduleMap((key) => GenshinLog.shared[`${key}Data`].buildSample())));
      replaceArchive(archive, { fileName: '内置示例数据', isDirty: false, importedAt: null });
    }

    function clearArchive() {
      replaceArchive(moduleMap(() => null));
    }

    function replaceModule(key, data, meta) {
      const normalized = io.normalizeModule(key, data);
      commit({ ...entries, [key]: makeEntry(normalized, validateMeta(meta)) });
    }

    function markExported() {
      if (!io.modules.some((key) => entries[key].isDirty)) return;
      const next = moduleMap((key) => ({ ...entries[key], isDirty: false }));
      // The readable data was backed up. Keep the damaged cache intact.
      if (mode === 'recovery') entries = next;
      else commit(next);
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
      getModuleData(key) {
        io.getModuleLabel(key);
        return copy(entries[key].data);
      },
      importFile, loadSample, clearArchive, replaceModule, markExported,
    };
  }

  return { cacheKey, createStore };
})();
