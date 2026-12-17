'use strict';

GenshinLog.shared.preciousData = (() => {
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
    const mapped = (Array.isArray(list) ? list : []).flatMap((item) => {
      const key = String(item?.key ?? '').trim();
      const label = String(item?.label ?? '').trim();
      return key && label ? [{ key, label }] : [];
    });
    return [...defaults, ...mapped].reduce((acc, item) => {
      if (!acc.some((existing) => existing.key === item.key)) acc.push(item);
      return acc;
    }, []);
  }
  function normalizeVersionEntries(entries) {
    return Array.isArray(entries)
      ? entries.map((item) => ({
        versionId: String(item?.versionId ?? '').trim(),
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
  function normalizeExpenses(list, materialKey) {
    return Array.isArray(list)
      ? list.map((item, index) => ({
        id: String(item?.id ?? `${materialKey}-expense-${index + 1}`),
        versionId: String(item?.versionId ?? '').trim(),
        amount: Number(item?.amount ?? 0),
        setName: item?.setName ?? '',
        slot: item?.slot ?? '生之花',
        mainStat: item?.mainStat ?? '生命',
        note: item?.note ?? '',
        updateTime: item?.updateTime ?? null,
      }))
      : [];
  }
  function normalizeExpenseSetOptions(list, expenses = []) {
    const fromList = Array.isArray(list) ? list : [];
    const fromExpenses = Array.isArray(expenses) ? expenses.map((item) => item?.setName).filter(Boolean) : [];
    return [...new Set([...fromList, ...fromExpenses].map((item) => String(item).trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'zh-CN'));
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
      throw new Error(`存在未知的内置 versionId：${[...unknownVersionIds].join('、')}`);
    }
  }
  function normalizePreciousResources(raw) {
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
            entries: normalizeVersionEntries(item?.entries),
          })).filter((item) => item.sourceKey)
          : [],
        otherIncomes: normalizeOtherIncomes(source.otherIncomes, material.key),
        expenses: normalizeExpenses(source.expenses, material.key),
        expenseSetOptions: normalizeExpenseSetOptions(source.expenseSetOptions, source.expenses),
      };
    });
    assertKnownPreciousVersionIds(materials);
    return { dataType: PRECIOUS_DATA_TYPE, schemaVersion: PRECIOUS_SCHEMA_VERSION, materials };
  }
  function validateAndNormalizePreciousData(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('JSON 根节点必须是对象。');
    if (raw.dataType !== PRECIOUS_DATA_TYPE) {
      throw new Error(`JSON 数据类型不匹配：贵重资源页仅支持 dataType: ${PRECIOUS_DATA_TYPE}。`);
    }
    if (raw.schemaVersion !== PRECIOUS_SCHEMA_VERSION) {
      throw new Error(`当前贵重资源页仅支持 schemaVersion: ${PRECIOUS_SCHEMA_VERSION} 的 JSON。`);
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

  function buildSamplePreciousData() {
    const now = new Date().toISOString();
    return {
      dataType: PRECIOUS_DATA_TYPE,
      schemaVersion: PRECIOUS_SCHEMA_VERSION,
      materials: {
        sanctifyingUnction: {
          versionIncomeSources: [{ key: 'extraction', label: '萃取' }, { key: 'bp', label: '纪行' }],
          versionIncomeRecords: [
            { id: 'sample-unction-version-extraction', sourceKey: 'extraction', note: '版本周期来源示例', updateTime: now, entries: [{ versionId: '5.5', amount: 2 }, { versionId: '5.6', amount: 2 }] },
          ],
          otherIncomes: [{ id: 'sample-unction-other-1', source: '其他', cycleLabel: '补发', amount: 1, note: '示例', updateTime: now }],
          expenses: [],
        },
        sanctifyingEssence: {
          versionIncomeSources: [{ key: 'nether', label: '幽境' }, { key: 'bp', label: '纪行' }],
          versionIncomeRecords: [],
          otherIncomes: [{ id: 'sample-essence-other-1', source: '其他', cycleLabel: '一次性获取', amount: 2, note: '', updateTime: now }],
          expenses: [{ id: 'sample-expense-1', versionId: '5.6', amount: 2, setName: '逐影猎人', slot: '理之冠', mainStat: '暴击', note: '测试示例', updateTime: now }],
        },
      },
    };
  }

  return {
    buildSample: buildSamplePreciousData,
    PRECIOUS_MATERIALS, cloneData, buildPreciousTemplateData,
    validate: validateAndNormalizePreciousData,
  };
})();
