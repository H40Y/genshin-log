'use strict';

GenshinLog.shared.dataIO = (() => {
  const archiveType = 'genshin-log';
  const archiveVersion = 1;
  const modules = Object.freeze(['wish', 'precious', 'spending']);
  const labels = { wish: '抽卡记录', precious: '贵重资源', spending: '氪金历史' };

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
    return labels[key];
  }

  function normalizeModule(key, raw) {
    const label = getModuleLabel(key);
    try {
      const normalized = GenshinLog.shared[`${key}Data`].validate(raw);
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

  function readImport(text) {
    const raw = parseJson(text);
    if (isObject(raw) && !Object.hasOwn(raw, 'dataType')
        && (Object.hasOwn(raw, 'list') || Object.hasOwn(raw, 'hk4e'))) {
      throw new Error('请通过抽卡记录的「导入 UIGF」入口审核并应用该文件。');
    }
    return normalizeArchive(raw);
  }

  return {
    modules, isObject, parseJson, getModuleLabel, normalizeModule, assertArchiveHeader,
    buildArchive, readArchiveModule, normalizeArchive, readImport,
  };
})();
