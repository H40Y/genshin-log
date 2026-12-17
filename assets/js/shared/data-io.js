'use strict';

GenshinLog.shared.dataIO = (() => {
  const archiveType = 'genshin-log';
  const archiveVersion = 1;
  const modules = Object.freeze(['wish', 'precious', 'spending']);
  const definitions = {
    wish: { type: 'wish-history', label: '抽卡记录', field: 'wishData' },
    precious: { type: 'precious-resources', label: '贵重资源', field: 'materials' },
    spending: { type: 'spending-history', label: '氪金历史', field: 'fixedCounts' },
  };

  function isObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function parseJson(text) {
    try {
      return JSON.parse(text);
    } catch (cause) {
      throw new Error('JSON 格式错误，请检查逗号、引号和括号是否完整。', { cause });
    }
  }

  function getModuleLabel(key) {
    if (!modules.includes(key)) throw new Error(`未知模块：${key}。`);
    return definitions[key].label;
  }

  function normalizeModule(key, raw) {
    const label = getModuleLabel(key);
    try {
      const identified = identify(raw);
      if (identified.kind !== 'module' || identified.key !== key) {
        throw new Error('数据类型与目标模块不匹配。');
      }
      const { validate } = GenshinLog.shared[`${key}Data`];
      const normalized = validate(raw);
      // The existing validators allow some legacy values to be coerced. Reject numbers
      // that JSON would silently turn into null, and detach nested values from the input.
      return JSON.parse(JSON.stringify(normalized, (_, value) => {
        if (typeof value === 'number' && !Number.isFinite(value)) {
          throw new Error('存在无法保存的数值。');
        }
        return value;
      }));
    } catch (cause) {
      throw new Error(`${label}：${cause.message}`, { cause });
    }
  }

  function assertArchiveHeader(raw) {
    if (!isObject(raw) || raw.dataType !== archiveType) {
      throw new Error(`完整存档的 dataType 必须是 ${archiveType}。`);
    }
    if (raw.schemaVersion !== archiveVersion) {
      throw new Error(`完整存档仅支持 schemaVersion: ${archiveVersion}。`);
    }
  }

  function readArchiveModule(raw, key) {
    if (!Object.hasOwn(raw, key)) throw new Error(`完整存档缺少${getModuleLabel(key)}（${key}）。`);
    return raw[key] === null ? null : normalizeModule(key, raw[key]);
  }

  function buildArchive(data) {
    const records = Object.fromEntries(modules.map((key) => [key, data[key]]));
    return { dataType: archiveType, schemaVersion: archiveVersion, ...records };
  }

  function normalizeArchive(raw) {
    assertArchiveHeader(raw);
    const data = Object.fromEntries(modules.map((key) => [key, readArchiveModule(raw, key)]));
    return buildArchive(data);
  }

  function identify(raw) {
    if (!isObject(raw)) throw new Error('JSON 根节点必须是对象。');
    const matching = modules.filter((key) => Object.hasOwn(raw, definitions[key].field));
    const resemblesArchive = modules.some((key) => Object.hasOwn(raw, key));
    const resemblesUigf = Object.hasOwn(raw, 'list') || Object.hasOwn(raw, 'hk4e');

    if (Object.hasOwn(raw, 'dataType')) {
      if (raw.dataType === archiveType) {
        if (matching.length || resemblesUigf) throw new Error('完整存档的 dataType 与文件结构冲突。');
        return { kind: 'archive' };
      }
      const key = modules.find((candidate) => definitions[candidate].type === raw.dataType);
      if (!key) throw new Error(`未知的 dataType：${JSON.stringify(raw.dataType)}。`);
      if (resemblesArchive || resemblesUigf || matching.some((candidate) => candidate !== key)) {
        throw new Error(`${getModuleLabel(key)}的 dataType 与文件结构冲突。`);
      }
      return { kind: 'module', key };
    }

    if (matching.length > 1 || (matching.length && (resemblesArchive || resemblesUigf))) {
      throw new Error('旧版 JSON 的结构存在歧义，无法唯一确定模块。');
    }
    if (matching.length) return { kind: 'module', key: matching[0] };
    if (resemblesUigf) throw new Error('请通过抽卡记录的「导入 UIGF」入口审核并应用该文件。');
    if (resemblesArchive) throw new Error(`完整存档必须声明 dataType: ${archiveType}。`);
    throw new Error('无法从 JSON 结构识别记录模块。');
  }

  function readImport(text) {
    const raw = parseJson(text);
    const result = identify(raw);
    if (result.kind === 'archive') return { ...result, archive: normalizeArchive(raw) };
    return { ...result, data: normalizeModule(result.key, raw) };
  }

  return {
    modules, isObject, parseJson, getModuleLabel, normalizeModule, assertArchiveHeader,
    buildArchive, readArchiveModule, normalizeArchive, readImport,
  };
})();
