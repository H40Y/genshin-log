'use strict';

GenshinLog.precious.core = (view) => {
  const { root, state } = view;
  const { shared } = GenshinLog;

  const preciousSection = root.querySelector('#precious-section');
  const syncStatus = root.querySelector('#precious-sync-status');
  const uploadInput = root.querySelector('#precious-upload-input');
  const uploadTrigger = root.querySelector('#precious-upload-trigger');
  const downloadTemplateTrigger = root.querySelector('#precious-download-template');
  const downloadCurrentTrigger = root.querySelector('#precious-download-current');
  const mobileDownloadCurrentTrigger = root.querySelector('#precious-mobile-download-current');
  const loadSampleTrigger = root.querySelector('#precious-load-sample');
  const clearLocalDataTrigger = root.querySelector('#precious-clear-local-data');
  const currentFileLabel = root.querySelector('#precious-current-file-label');
  const dirtyIndicator = root.querySelector('#precious-dirty-indicator');
  const preciousIncomeDialog = root.querySelector('#precious-income-dialog');
  const preciousIncomeForm = root.querySelector('#precious-income-form');
  const preciousIncomeDeleteBtn = root.querySelector('#precious-income-delete');
  const preciousIncomeTitle = root.querySelector('#precious-income-title');
  const preciousIncomeMaterialInput = root.querySelector('#precious-income-material-input');
  const preciousIncomeSourceInput = root.querySelector('#precious-income-source-input');
  const preciousIncomeModeFields = root.querySelector('#precious-income-mode-fields');
  const preciousIncomeNoteInput = root.querySelector('#precious-income-note-input');
  const preciousExpenseDialog = root.querySelector('#precious-expense-dialog');
  const preciousExpenseForm = root.querySelector('#precious-expense-form');
  const preciousExpenseDeleteBtn = root.querySelector('#precious-expense-delete');
  const preciousExpenseTitle = root.querySelector('#precious-expense-title');
  const preciousExpenseMaterialInput = root.querySelector('#precious-expense-material-input');
  const preciousExpenseAmountInput = root.querySelector('#precious-expense-amount-input');
  const preciousExpenseVersionTrigger = root.querySelector('#precious-expense-version-trigger');
  const preciousExpenseVersionTriggerText = root.querySelector('#precious-expense-version-trigger-text');
  const preciousExpenseSetNameInput = root.querySelector('#precious-expense-set-name-input');
  const preciousExpenseSlotInput = root.querySelector('#precious-expense-slot-input');
  const preciousExpenseMainStatInput = root.querySelector('#precious-expense-main-stat-input');
  const preciousExpenseNoteInput = root.querySelector('#precious-expense-note-input');
  const versionPickerDialog = root.querySelector('#version-picker-dialog');
  const versionPickerDialogTitle = root.querySelector('#version-picker-dialog-title');
  const versionPickerGroupList = root.querySelector('#version-picker-group-list');
  const versionPickerVersionList = root.querySelector('#version-picker-version-list');
  const versionPickerSelectShell = root.querySelector('#version-picker-select-shell');
  const versionPickerEditShell = root.querySelector('#version-picker-edit-shell');
  const versionPickerEditorLabel = root.querySelector('#version-picker-editor-label');
  const versionPickerEditorInput = root.querySelector('#version-picker-editor-input');
  const versionPickerEditorSave = root.querySelector('#version-picker-editor-save');
  const versionPickerEditorHint = root.querySelector('#version-picker-editor-hint');
  const versionPickerEditList = root.querySelector('#version-picker-edit-list');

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
  const PRECIOUS_OTHER_INCOME_SOURCE_OPTIONS = {
    sanctifyingUnction: ['剧诗', '砺行修远', '地区探索', '庆典', '其他'],
    sanctifyingEssence: ['砺行修远', '地区探索', '庆典', '其他'],
  };
  const PRECIOUS_INCOME_SOURCE_SORT_ORDER = ['extraction', 'nether', '剧诗', '地区探索', 'bp', '砺行修远', '庆典', '其他'];
  const ARTIFACT_SLOT_OPTIONS = ['生之花', '死之羽', '时之沙', '空之杯', '理之冠'];
  const ARTIFACT_MAIN_STATS_BY_SLOT = {
    生之花: ['生命'],
    死之羽: ['攻击'],
    时之沙: ['攻击', '防御', '生命', '精通', '充能'],
    空之杯: ['攻击', '防御', '生命', '精通', '水伤', '火伤', '雷伤', '冰伤', '风伤', '岩伤', '草伤', '物理'],
    理之冠: ['攻击', '防御', '生命', '精通', '暴击', '爆伤', '治疗'],
  };
  const EXPENSE_AMOUNT_BY_MATERIAL_AND_SLOT = {
    sanctifyingUnction: { 生之花: 1, 死之羽: 1, 时之沙: 2, 空之杯: 4, 理之冠: 3 },
    sanctifyingEssence: { 生之花: 1, 死之羽: 1, 时之沙: 2, 空之杯: 2, 理之冠: 2 },
  };
  const SANCTIFYING_ESSENCE_PROGRESS_STEP = 6;
  const SANCTIFYING_ESSENCE_PROGRESS_CYCLE = 18;
  const SANCTIFYING_ESSENCE_MILESTONE_NOTES = {
    advanced: '高阶重塑',
    oracle: '谕告重塑',
  };

  state.storageAvailable = true;
  state.currentPreciousData = null;
  state.baselinePreciousData = null;
  state.currentPreciousFileName = '未加载';
  state.preciousDirty = false;
  state.preciousIncomeEditing = null;
  state.preciousExpenseEditing = null;
  state.preciousIncomeSelection = { group: '', versionId: '' };
  state.preciousExpenseSelection = { group: '', versionId: '' };
  state.activeVersionPickerTarget = null;
  state.versionPickerMode = 'select';
  state.draftIncomeVersionEntries = [];
  state.preciousExpensePageByMaterial = {};
  state.preciousMobilePanelByMaterial = {};
  const PRECIOUS_EXPENSE_PAGE_SIZE = 15;

  function fmt(n) { return new Intl.NumberFormat('zh-CN').format(n ?? 0); }
  function inferVersionGroup(sortKey, label = '') {
    const first = String(sortKey ?? label ?? '').trim().split('.')[0];
    if (first) return `${first}.x`;
    return '未分组';
  }
  function compareVersionGroup(a, b) {
    const av = String(a ?? '').split('.').map((part) => Number(part) || 0);
    const bv = String(b ?? '').split('.').map((part) => Number(part) || 0);
    const length = Math.max(av.length, bv.length);
    for (let i = 0; i < length; i += 1) {
      const left = av[i] ?? 0;
      const right = bv[i] ?? 0;
      if (left !== right) return left - right;
    }
    return 0;
  }
  function createMetaBox(label, value) {
    const div = document.createElement('div');
    div.className = 'meta-box';
    div.innerHTML = `<div class="meta-box-label">${label}</div><div class="meta-box-value">${value}</div>`;
    return div;
  }
  function setSyncStatus(message, type) {
    shared.setStatus(syncStatus, message, type);
  }

  function updateCurrentFileLabel() {
    shared.updateFileLabel(currentFileLabel, state.currentPreciousFileName, Boolean(state.baselinePreciousData), uploadTrigger, downloadCurrentTrigger, mobileDownloadCurrentTrigger);
  }
  function updateDirtyIndicator() {
    shared.updateDirtyIndicator(dirtyIndicator, state.preciousDirty);
  }
  function syncBodyDialogState() {
    shared.syncDialogScroll(root.ownerDocument);
  }
  function closePreciousIncomeDialog() { if (!preciousIncomeDialog?.open) return; preciousIncomeDialog.close(); syncBodyDialogState(); state.preciousIncomeEditing = null; state.draftIncomeVersionEntries = []; }
  function closePreciousExpenseDialog() { if (!preciousExpenseDialog?.open) return; preciousExpenseDialog.close(); syncBodyDialogState(); state.preciousExpenseEditing = null; }
  function checkStorageAvailability() {
    try {
      const key = '__gacha_history_precious_storage_test__';
      localStorage.setItem(key, '1');
      localStorage.removeItem(key);
      state.storageAvailable = true;
    } catch {
      state.storageAvailable = false;
    }
  }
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
  function buildSamplePreciousData() {
    const now = new Date().toISOString();
    return validateAndNormalizePreciousData({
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
    });
  }
  function ensurePreciousData() { if (!state.currentPreciousData) state.currentPreciousData = buildPreciousTemplateData(); return state.currentPreciousData; }
  function getPreciousData() { return ensurePreciousData(); }
  function getPreciousMaterialData(materialKey) { return getPreciousData().materials[materialKey]; }
  function getMaterialLabel(materialKey) { return PRECIOUS_MATERIALS.find((item) => item.key === materialKey)?.label ?? materialKey; }
  function getVersionMap() { return new Map(GENSHIN_VERSION_INFO.versions.map((item) => [item.id, item])); }
  function getVersionLabel(versionId) { return getVersionMap().get(versionId)?.label ?? '未分组'; }
  function sortVersions(list) { return list.slice().sort((a, b) => compareVersionGroup(a.sortKey, b.sortKey) || a.label.localeCompare(b.label, 'zh-CN')); }
  function getOrderedMaterialExpenses(materialKey) {
    const versionOrder = new Map(sortVersions(GENSHIN_VERSION_INFO.versions).map((version, index) => [version.id, index]));
    return getPreciousMaterialData(materialKey).expenses
      .map((record, index) => ({ record, index }))
      .sort((left, right) => (versionOrder.get(left.record.versionId) ?? Number.MAX_SAFE_INTEGER) - (versionOrder.get(right.record.versionId) ?? Number.MAX_SAFE_INTEGER) || left.index - right.index)
      .map(({ record }) => record);
  }
  function getPositiveExpenseAmount(record) {
    const amount = Number(record?.amount);
    return Number.isFinite(amount) && amount > 0 ? amount : 0;
  }
  function getSanctifyingEssenceMilestones() {
    const milestones = new Map();
    let accumulated = 0;
    getOrderedMaterialExpenses('sanctifyingEssence').forEach((record) => {
      const nextAccumulated = accumulated + getPositiveExpenseAmount(record);
      let milestoneType = null;
      for (let boundary = (Math.floor(accumulated / SANCTIFYING_ESSENCE_PROGRESS_STEP) + 1) * SANCTIFYING_ESSENCE_PROGRESS_STEP; boundary <= nextAccumulated; boundary += SANCTIFYING_ESSENCE_PROGRESS_STEP) {
        if (boundary % SANCTIFYING_ESSENCE_PROGRESS_CYCLE === 0) milestoneType = 'oracle';
        else if (milestoneType !== 'oracle') milestoneType = 'advanced';
      }
      if (milestoneType) milestones.set(record.id, { type: milestoneType, note: SANCTIFYING_ESSENCE_MILESTONE_NOTES[milestoneType] });
      accumulated = nextAccumulated;
    });
    return milestones;
  }
  function getSanctifyingEssenceProgress() {
    const total = getOrderedMaterialExpenses('sanctifyingEssence').reduce((sum, record) => sum + getPositiveExpenseAmount(record), 0);
    const current = total % SANCTIFYING_ESSENCE_PROGRESS_CYCLE;
    return {
      total,
      current,
      stages: [0, 1, 2].map((stage) => Math.min(Math.max(current - stage * SANCTIFYING_ESSENCE_PROGRESS_STEP, 0), SANCTIFYING_ESSENCE_PROGRESS_STEP)),
    };
  }
  function getVersionIncomeSourceOptions(materialKey) { return getPreciousMaterialData(materialKey).versionIncomeSources || []; }
  function getVersionIncomeSourceLabel(materialKey, sourceKey) { return getVersionIncomeSourceOptions(materialKey).find((item) => item.key === sourceKey)?.label ?? sourceKey; }
  function getIncomeSourceSortIndex(sourceValue) {
    const index = PRECIOUS_INCOME_SOURCE_SORT_ORDER.indexOf(sourceValue);
    return index >= 0 ? index : Number.MAX_SAFE_INTEGER;
  }
  function getAvailableVersionIncomeSourceOptions(materialKey, editingRecordId = null) {
    const usedSourceKeys = new Set(
      getPreciousMaterialData(materialKey).versionIncomeRecords
        .filter((record) => record.id !== editingRecordId)
        .map((record) => record.sourceKey),
    );
    return getVersionIncomeSourceOptions(materialKey)
      .filter((item) => !usedSourceKeys.has(item.key))
      .sort((a, b) => getIncomeSourceSortIndex(a.key) - getIncomeSourceSortIndex(b.key) || a.label.localeCompare(b.label, 'zh-CN'));
  }
  function getIncomeSourceMode(materialKey, sourceValue) {
    const versionSource = getVersionIncomeSourceOptions(materialKey).some((item) => item.key === sourceValue);
    return versionSource ? 'version' : 'other';
  }
  function getIncomeCycleLabel(materialKey, sourceValue, record) {
    return getIncomeSourceMode(materialKey, sourceValue) === 'version' ? '版本' : (record?.cycleLabel || '—');
  }
  function summarizeMaterial(materialKey) {
    const material = getPreciousMaterialData(materialKey);
    const incomeTotal = material.versionIncomeRecords.reduce((sum, record) => sum + record.entries.reduce((inner, entry) => inner + (Number(entry.amount) || 0), 0), 0)
      + material.otherIncomes.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    const expenseTotal = material.expenses.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    return { incomeTotal, expenseTotal, balance: incomeTotal - expenseTotal };
  }
  function persistPreciousSnapshot() {
    if (!state.storageAvailable || !state.currentPreciousData) return;
    localStorage.setItem(PRECIOUS_STORAGE_KEY, JSON.stringify(state.currentPreciousData));
    localStorage.setItem(PRECIOUS_STORAGE_META_KEY, JSON.stringify({ isDirty: state.preciousDirty, fileName: state.currentPreciousFileName }));
  }
  function persistPreciousBaseline() { if (state.storageAvailable && state.baselinePreciousData) localStorage.setItem(PRECIOUS_STORAGE_BASELINE_KEY, JSON.stringify(state.baselinePreciousData)); }
  function loadStoredPreciousData() {
    if (!state.storageAvailable) return null;
    const raw = localStorage.getItem(PRECIOUS_STORAGE_KEY);
    return raw ? validateAndNormalizePreciousData(JSON.parse(raw)) : null;
  }
  function loadStoredPreciousBaseline() {
    if (!state.storageAvailable) return null;
    const raw = localStorage.getItem(PRECIOUS_STORAGE_BASELINE_KEY);
    return raw ? validateAndNormalizePreciousData(JSON.parse(raw)) : null;
  }
  function loadStoredMeta(key) {
    if (!state.storageAvailable) return null;
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  }

  function clearPreciousStorage() {
    if (!state.storageAvailable) return;
    localStorage.removeItem(PRECIOUS_STORAGE_KEY);
    localStorage.removeItem(PRECIOUS_STORAGE_META_KEY);
    localStorage.removeItem(PRECIOUS_STORAGE_BASELINE_KEY);
  }

  function handleTemplateDownload() { shared.downloadJsonFile(root.ownerDocument, buildPreciousTemplateData(), 'precious-resources.schema-v2.template.json'); setSyncStatus('模板已下载。', 'success'); }
  function handleExport() { shared.downloadJsonFile(root.ownerDocument, cloneData(getPreciousData()), `precious-resources.${shared.formatExportDate()}.json`); state.preciousDirty = false; persistPreciousSnapshot(); updateDirtyIndicator(); setSyncStatus('导出完成。', 'success'); }
  function handleClearLocalData() {
    if (!window.confirm('确定清空当前贵重资源页的本地数据吗？这不会删除你已经导出的 JSON 文件。')) return;
    state.currentPreciousData = buildPreciousTemplateData(); state.baselinePreciousData = null; state.currentPreciousFileName = '未加载'; state.preciousDirty = false; clearPreciousStorage(); view.rendering.rerenderPrecious(); updateCurrentFileLabel(); updateDirtyIndicator(); setSyncStatus('已清空贵重资源页本地数据。', 'success');
  }
  function handleLoadSample() {
    state.currentPreciousData = buildSamplePreciousData(); state.baselinePreciousData = cloneData(state.currentPreciousData); state.currentPreciousFileName = '内置示例数据'; state.preciousDirty = false; persistPreciousBaseline(); persistPreciousSnapshot(); view.rendering.rerenderPrecious(); updateCurrentFileLabel(); updateDirtyIndicator(); setSyncStatus('已加载示例数据。', 'success');
  }

  return {
    ARTIFACT_MAIN_STATS_BY_SLOT,
    ARTIFACT_SLOT_OPTIONS,
    EXPENSE_AMOUNT_BY_MATERIAL_AND_SLOT,
    PRECIOUS_EXPENSE_PAGE_SIZE,
    PRECIOUS_MATERIALS,
    PRECIOUS_OTHER_INCOME_SOURCE_OPTIONS,
    PRECIOUS_STORAGE_META_KEY,
    SANCTIFYING_ESSENCE_PROGRESS_CYCLE,
    SANCTIFYING_ESSENCE_PROGRESS_STEP,
    buildPreciousTemplateData,
    checkStorageAvailability,
    clearLocalDataTrigger,
    cloneData,
    closePreciousExpenseDialog,
    closePreciousIncomeDialog,
    compareVersionGroup,
    createMetaBox,
    downloadCurrentTrigger,
    downloadTemplateTrigger,
    fmt,
    getAvailableVersionIncomeSourceOptions,
    getIncomeCycleLabel,
    getIncomeSourceMode,
    getIncomeSourceSortIndex,
    getMaterialLabel,
    getPreciousData,
    getPreciousMaterialData,
    getSanctifyingEssenceMilestones,
    getSanctifyingEssenceProgress,
    getVersionIncomeSourceLabel,
    getVersionIncomeSourceOptions,
    getVersionLabel,
    getVersionMap,
    handleClearLocalData,
    handleExport,
    handleLoadSample,
    handleTemplateDownload,
    inferVersionGroup,
    loadSampleTrigger,
    loadStoredMeta,
    loadStoredPreciousBaseline,
    loadStoredPreciousData,
    mobileDownloadCurrentTrigger,
    persistPreciousBaseline,
    persistPreciousSnapshot,
    preciousExpenseAmountInput,
    preciousExpenseDeleteBtn,
    preciousExpenseDialog,
    preciousExpenseForm,
    preciousExpenseMainStatInput,
    preciousExpenseMaterialInput,
    preciousExpenseNoteInput,
    preciousExpenseSetNameInput,
    preciousExpenseSlotInput,
    preciousExpenseTitle,
    preciousExpenseVersionTrigger,
    preciousExpenseVersionTriggerText,
    preciousIncomeDeleteBtn,
    preciousIncomeDialog,
    preciousIncomeForm,
    preciousIncomeMaterialInput,
    preciousIncomeModeFields,
    preciousIncomeNoteInput,
    preciousIncomeSourceInput,
    preciousIncomeTitle,
    preciousSection,
    setSyncStatus,
    sortVersions,
    summarizeMaterial,
    syncBodyDialogState,
    updateCurrentFileLabel,
    updateDirtyIndicator,
    uploadInput,
    uploadTrigger,
    validateAndNormalizePreciousData,
    versionPickerDialog,
    versionPickerDialogTitle,
    versionPickerEditList,
    versionPickerEditShell,
    versionPickerEditorHint,
    versionPickerEditorInput,
    versionPickerEditorLabel,
    versionPickerEditorSave,
    versionPickerGroupList,
    versionPickerSelectShell,
    versionPickerVersionList,
  };
};
