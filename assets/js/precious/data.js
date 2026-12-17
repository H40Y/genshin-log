'use strict';

GenshinLog.shared.preciousData = (() => {
  const PRECIOUS_STORAGE_KEY = 'gachaHistory.preciousOnly.data.v8';
  const PRECIOUS_STORAGE_META_KEY = 'gachaHistory.preciousOnly.meta.v8';
  const PRECIOUS_STORAGE_BASELINE_KEY = 'gachaHistory.preciousOnly.baseline.v8';

  const PRECIOUS_DATA_TYPE = 'precious-resources';
  const PRECIOUS_SCHEMA_VERSION = 2;
  const PRECIOUS_MATERIALS = [
    { key: 'sanctifyingUnction', label: '祝圣之霜' },
    { key: 'sanctifyingEssence', label: '启圣之尘' },
  ];
  const PRECIOUS_VERSION_INCOME_SOURCE_OPTIONS = {
    sanctifyingUnction: [
      { key: 'extraction', label: '萃取' },
      { key: 'bp', label: '纪行' },
    ],
    sanctifyingEssence: [
      { key: 'nether', label: '幽境' },
      { key: 'bp', label: '纪行' },
    ],
  };

  function cloneData(data) { return JSON.parse(JSON.stringify(data)); }
  function buildMaterialTemplate(materialKey) {
    return {
      versionIncomeSources: cloneData(PRECIOUS_VERSION_INCOME_SOURCE_OPTIONS[materialKey] ?? []),
      versionIncomeRecords: [],
      otherIncomes: [],
      expenses: [],
      expenseSetOptions: [],
    };
  }
  function buildPreciousTemplateData() {
    return {
      dataType: PRECIOUS_DATA_TYPE,
      schemaVersion: PRECIOUS_SCHEMA_VERSION,
      materials: {
        sanctifyingUnction: buildMaterialTemplate('sanctifyingUnction'),
        sanctifyingEssence: buildMaterialTemplate('sanctifyingEssence'),
      },
    };
  }
  function normalizeVersionIncomeSourceList(materialKey, list) {
    const defaults = PRECIOUS_VERSION_INCOME_SOURCE_OPTIONS[materialKey] ?? [];
    const base = Array.isArray(list) ? list : defaults;
    const mapped = base.map((item, index) => {
      if (!item) return null;
      if (typeof item === 'string') {
        const value = item.trim();
        if (!value) return null;
        return { key: value, label: value };
      }
      const key = String(item.key ?? item.label ?? `source-${index + 1}`).trim();
      const label = String(item.label ?? item.key ?? `来源 ${index + 1}`).trim();
      if (!key || !label) return null;
      return { key, label };
    }).filter(Boolean);
    return [...defaults, ...mapped].reduce((acc, item) => {
      if (!acc.some((existing) => existing.key === item.key)) acc.push(item);
      return acc;
    }, []);
  }
  function normalizePreciousVersionId(versionId, legacyVersionIdMap = new Map()) {
    const normalizedId = String(versionId ?? '').trim();
    if (!normalizedId) return '';
    if (GENSHIN_VERSION_INFO.getVersionById(normalizedId)) return normalizedId;
    return legacyVersionIdMap.get(normalizedId) ?? normalizedId;
  }
  function normalizeVersionEntries(entries, legacyVersionIdMap) {
    return Array.isArray(entries)
      ? entries.map((item) => ({
        versionId: normalizePreciousVersionId(item?.versionId, legacyVersionIdMap),
        amount: Number(item?.amount ?? 0),
      })).filter((item) => item.versionId)
      : [];
  }
  function normalizeOtherIncomes(list, materialKey) {
    return Array.isArray(list)
      ? list.map((item, index) => ({
        id: String(item?.id ?? `${materialKey}-other-income-${index + 1}`),
        source: String(item?.source ?? '').trim(),
        cycleLabel: String(item?.cycleLabel ?? '').trim(),
        amount: Number(item?.amount ?? 0),
        note: item?.note ?? '',
        updateTime: item?.updateTime ?? null,
      })).filter((item) => item.source)
      : [];
  }
  function normalizeExpenses(list, materialKey, legacyVersionIdMap) {
    return Array.isArray(list)
      ? list.map((item, index) => ({
        id: String(item?.id ?? `${materialKey}-expense-${index + 1}`),
        versionId: normalizePreciousVersionId(item?.versionId, legacyVersionIdMap),
        amount: Number(item?.amount ?? 0),
        setName: item?.setName ?? '',
        slot: item?.slot ?? '生之花',
        mainStat: item?.mainStat ?? '生命',
        note: item?.note ?? '',
        updateTime: item?.updateTime ?? null,
      }))
      : [];
  }
  function normalizeExpenseSetOptions(list, materialKey, expenses = []) {
    const fromList = Array.isArray(list) ? list : [];
    const fromExpenses = Array.isArray(expenses) ? expenses.map((item) => item?.setName).filter(Boolean) : [];
    return [...new Set([...fromList, ...fromExpenses].map((item) => String(item).trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'zh-CN'));
  }
  function buildLegacyPreciousVersionIdMap(versions) {
    const versionIdMap = new Map();
    if (!Array.isArray(versions)) return versionIdMap;
    versions.forEach((item, index) => {
      const legacyId = String(item?.id ?? `version-${index + 1}`).trim();
      if (!legacyId) return;
      const builtInVersion = GENSHIN_VERSION_INFO.getVersionBySortKey(item?.sortKey)
        ?? GENSHIN_VERSION_INFO.getVersionByLabel(item?.label)
        ?? GENSHIN_VERSION_INFO.getVersionById(legacyId);
      if (builtInVersion) versionIdMap.set(legacyId, builtInVersion.id);
    });
    return versionIdMap;
  }
  function assertKnownPreciousVersionIds(materials) {
    const unknownVersionIds = new Set();
    PRECIOUS_MATERIALS.forEach((material) => {
      const materialData = materials[material.key];
      materialData.versionIncomeRecords.forEach((record) => {
        record.entries.forEach((entry) => {
          if (!GENSHIN_VERSION_INFO.getVersionById(entry.versionId)) unknownVersionIds.add(entry.versionId);
        });
      });
      materialData.expenses.forEach((expense) => {
        if (!GENSHIN_VERSION_INFO.getVersionById(expense.versionId)) unknownVersionIds.add(expense.versionId);
      });
    });
    if (unknownVersionIds.size) {
      throw new Error(`存在无法迁移到内置版本的 versionId：${[...unknownVersionIds].join('、')}`);
    }
  }
  function normalizePreciousResources(raw) {
    const legacyVersionIdMap = buildLegacyPreciousVersionIdMap(raw?.versions);
    const materials = {};
    PRECIOUS_MATERIALS.forEach((material) => {
      const source = raw?.materials?.[material.key] ?? {};
      materials[material.key] = {
        versionIncomeSources: normalizeVersionIncomeSourceList(material.key, source.versionIncomeSources),
        versionIncomeRecords: Array.isArray(source.versionIncomeRecords)
          ? source.versionIncomeRecords.map((item, index) => ({
            id: String(item?.id ?? `${material.key}-version-income-${index + 1}`),
            sourceKey: String(item?.sourceKey ?? '').trim(),
            note: item?.note ?? '',
            updateTime: item?.updateTime ?? null,
            entries: normalizeVersionEntries(item?.entries, legacyVersionIdMap),
          })).filter((item) => item.sourceKey)
          : [],
        otherIncomes: normalizeOtherIncomes(source.otherIncomes, material.key),
        expenses: normalizeExpenses(source.expenses, material.key, legacyVersionIdMap),
        expenseSetOptions: normalizeExpenseSetOptions(source.expenseSetOptions, material.key, source.expenses),
      };
    });
    assertKnownPreciousVersionIds(materials);
    return { dataType: PRECIOUS_DATA_TYPE, schemaVersion: PRECIOUS_SCHEMA_VERSION, materials };
  }
  function validateAndNormalizePreciousData(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('JSON 根节点必须是对象。');
    if (raw.dataType !== undefined && raw.dataType !== PRECIOUS_DATA_TYPE) {
      throw new Error(`JSON 数据类型不匹配：贵重资源页仅支持 dataType: ${PRECIOUS_DATA_TYPE}。`);
    }
    const schemaVersion = Number(raw.schemaVersion);
    if (![1, PRECIOUS_SCHEMA_VERSION].includes(schemaVersion)) {
      throw new Error(`当前贵重资源页仅支持 schemaVersion: 1 或 ${PRECIOUS_SCHEMA_VERSION} 的 JSON。`);
    }
    if (schemaVersion === 1 && !Array.isArray(raw.versions)) {
      throw new Error('该文件不是有效的贵重资源 schemaVersion: 1 JSON：缺少 versions 数组。');
    }
    if (!raw.materials || typeof raw.materials !== 'object' || Array.isArray(raw.materials)) {
      throw new Error('该文件不是有效的贵重资源 JSON：缺少 materials 对象。');
    }
    PRECIOUS_MATERIALS.forEach((material) => {
      const materialData = raw.materials[material.key];
      if (!materialData || typeof materialData !== 'object' || Array.isArray(materialData)) {
        throw new Error(`该文件不是有效的贵重资源 JSON：缺少材料数据 ${material.key}。`);
      }
    });
    return normalizePreciousResources(raw);
  }

  return {
    PRECIOUS_DATA_TYPE, PRECIOUS_SCHEMA_VERSION, PRECIOUS_MATERIALS, cloneData, buildPreciousTemplateData,
    validate: validateAndNormalizePreciousData,
    legacyKeys: Object.freeze({ data: PRECIOUS_STORAGE_KEY, meta: PRECIOUS_STORAGE_META_KEY, baseline: PRECIOUS_STORAGE_BASELINE_KEY }),
  };
})();
