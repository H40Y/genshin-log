'use strict';

GenshinLog.spending.core = (view) => {
  const { root, state } = view;
  const { shared } = GenshinLog;

  const {
    SPENDING_FIXED_PURCHASES, normalizeNonNegativeNumber, normalizeFiniteNumber, normalizeCount, buildSpendingTemplateData,
    validate: validateAndNormalizeSpendingData,
    legacyKeys: { data: SPENDING_STORAGE_KEY, meta: SPENDING_STORAGE_META_KEY, baseline: SPENDING_STORAGE_BASELINE_KEY },
  } = shared.spendingData;

  const spendingSection = root.querySelector('#spending-section');
  const syncStatus = root.querySelector('#spending-sync-status');
  const uploadInput = root.querySelector('#spending-upload-input');
  const uploadTrigger = root.querySelector('#spending-upload-trigger');
  const downloadTemplateTrigger = root.querySelector('#spending-download-template');
  const downloadCurrentTrigger = root.querySelector('#spending-download-current');
  const mobileDownloadCurrentTrigger = root.querySelector('#spending-mobile-download-current');
  const loadSampleTrigger = root.querySelector('#spending-load-sample');
  const clearLocalDataTrigger = root.querySelector('#spending-clear-local-data');
  const currentFileLabel = root.querySelector('#spending-current-file-label');
  const dirtyIndicator = root.querySelector('#spending-dirty-indicator');

  const otherItemDialog = root.querySelector('#other-item-dialog');
  const otherItemForm = root.querySelector('#other-item-form');
  const otherItemDialogTitle = root.querySelector('#other-item-dialog-title');
  const otherItemNameInput = root.querySelector('#other-item-name-input');
  const otherItemAmountInput = root.querySelector('#other-item-amount-input');
  const otherItemPrimogemsInput = root.querySelector('#other-item-primogems-input');
  const otherItemDeleteButton = root.querySelector('#other-item-delete');

  const incentiveItemDialog = root.querySelector('#incentive-item-dialog');
  const incentiveItemForm = root.querySelector('#incentive-item-form');
  const incentiveItemDialogTitle = root.querySelector('#incentive-item-dialog-title');
  const incentiveItemNameInput = root.querySelector('#incentive-item-name-input');
  const incentiveItemPrimogemsInput = root.querySelector('#incentive-item-primogems-input');
  const incentiveItemCostInput = root.querySelector('#incentive-item-cost-input');
  const incentiveItemDeleteButton = root.querySelector('#incentive-item-delete');

  state.storageAvailable = true;
  state.currentSpendingData = null;
  state.baselineSpendingData = null;
  state.currentSpendingFileName = '未加载';
  state.spendingDirty = false;
  state.otherItemEditing = null;
  state.incentiveItemEditing = null;

  function cloneSpendingData(data) {
    return JSON.parse(JSON.stringify(data));
  }

  function escapeSpendingHtml(value) {
    return String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  function formatSpendingNumber(value, maximumFractionDigits = 2) {
    return new Intl.NumberFormat('zh-CN', { maximumFractionDigits }).format(normalizeNonNegativeNumber(value));
  }

  function formatSignedNumber(value, maximumFractionDigits = 2) {
    const number = Number(value) || 0;
    const absolute = new Intl.NumberFormat('zh-CN', { maximumFractionDigits }).format(Math.abs(number));
    if (number > 0) return `+${absolute}`;
    if (number < 0) return `-${absolute}`;
    return absolute;
  }

  function formatSpendingCurrency(value) {
    const number = normalizeFiniteNumber(value);
    return `¥${new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 }).format(number)}`;
  }

  function formatSignedCurrency(value) {
    return `¥${formatSignedNumber(value)}`;
  }

  function formatSpendingUpdateTime(value) {
    if (!value) return '—';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : shared.formatLocalDate(date);
  }

  function parseSpendingJsonText(text) {
    try {
      return JSON.parse(text);
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new Error('JSON 格式错误，请检查逗号、引号和括号是否完整。');
      }
      throw error;
    }
  }

  function buildSampleSpendingData() {
    const now = new Date().toISOString();
    return validateAndNormalizeSpendingData({
      schemaVersion: 1,
      fixedCounts: {
        welkinMoon: 12,
        gnosticHymn: 4,
        gnosticChorus: 1,
        firstTopUp: 1,
      },
      fixedUpdateTimes: {
        welkinMoon: now,
        gnosticHymn: now,
        gnosticChorus: now,
        firstTopUp: now,
      },
      otherItems: [
        { id: 'sample-other-1', name: '创世结晶补充', amount: 198, primogems: 1980, updateTime: now },
        { id: 'sample-other-2', name: '联动礼包', amount: 68, primogems: 680, updateTime: now },
      ],
      incentiveItems: [
        { id: 'sample-incentive-1', name: '平台活动返利', primogems: 3280, cost: 100, updateTime: now },
        { id: 'sample-incentive-2', name: '线下活动奖励', primogems: 1600, cost: 50, updateTime: now },
      ],
    });
  }

  function getSpendingData() {
    if (!state.currentSpendingData) state.currentSpendingData = buildSpendingTemplateData();
    return state.currentSpendingData;
  }

  function summarizeSpending() {
    const data = getSpendingData();
    const fixedTotal = SPENDING_FIXED_PURCHASES.reduce((sum, item) => {
      return sum + normalizeCount(data.fixedCounts[item.key]) * item.unitPrice;
    }, 0);
    const otherTotal = data.otherItems.reduce((sum, item) => sum + normalizeFiniteNumber(item.amount), 0);
    const otherPrimogems = data.otherItems.reduce((sum, item) => sum + normalizeCount(item.primogems), 0);
    const incentivePrimogems = data.incentiveItems.reduce((sum, item) => sum + normalizeCount(item.primogems), 0);
    const incentiveCost = data.incentiveItems.reduce((sum, item) => sum + normalizeFiniteNumber(item.cost), 0);
    const totalSpent = fixedTotal + otherTotal;
    const extraBalance = (otherPrimogems + incentivePrimogems) / 20 - otherTotal - incentiveCost;
    const extraBalancePrimogems = extraBalance * 20;
    return { fixedTotal, otherTotal, otherPrimogems, incentivePrimogems, incentiveCost, totalSpent, extraBalance, extraBalancePrimogems };
  }

  function buildSpendingRecordId(prefix) {
    if (globalThis.crypto?.randomUUID) return `${prefix}-${globalThis.crypto.randomUUID()}`;
    return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function setSpendingSyncStatus(message, type) {
    shared.setStatus(syncStatus, message, type);
  }

  function updateSpendingCurrentFileLabel() {
    shared.updateFileLabel(currentFileLabel, state.currentSpendingFileName, Boolean(state.baselineSpendingData), uploadTrigger, downloadCurrentTrigger, mobileDownloadCurrentTrigger);
  }

  function updateSpendingDirtyIndicator() {
    shared.updateDirtyIndicator(dirtyIndicator, state.spendingDirty);
  }

  function checkSpendingStorageAvailability() {
    try {
      const key = '__gacha_history_spending_storage_test__';
      localStorage.setItem(key, '1');
      localStorage.removeItem(key);
      state.storageAvailable = true;
    } catch {
      state.storageAvailable = false;
    }
  }

  function persistSpendingSnapshot() {
    if (!state.storageAvailable || !state.currentSpendingData) return;
    localStorage.setItem(SPENDING_STORAGE_KEY, JSON.stringify(state.currentSpendingData));
    localStorage.setItem(SPENDING_STORAGE_META_KEY, JSON.stringify({
      isDirty: state.spendingDirty,
      fileName: state.currentSpendingFileName,
    }));
  }

  function persistSpendingBaseline() {
    if (state.storageAvailable && state.baselineSpendingData) {
      localStorage.setItem(SPENDING_STORAGE_BASELINE_KEY, JSON.stringify(state.baselineSpendingData));
    }
  }

  function loadStoredSpendingData() {
    if (!state.storageAvailable) return null;
    const raw = localStorage.getItem(SPENDING_STORAGE_KEY);
    return raw ? validateAndNormalizeSpendingData(JSON.parse(raw)) : null;
  }

  function loadStoredSpendingBaseline() {
    if (!state.storageAvailable) return null;
    const raw = localStorage.getItem(SPENDING_STORAGE_BASELINE_KEY);
    return raw ? validateAndNormalizeSpendingData(JSON.parse(raw)) : null;
  }

  function loadStoredSpendingMeta() {
    if (!state.storageAvailable) return null;
    const raw = localStorage.getItem(SPENDING_STORAGE_META_KEY);
    return raw ? JSON.parse(raw) : null;
  }

  function clearSpendingStorage() {
    if (!state.storageAvailable) return;
    localStorage.removeItem(SPENDING_STORAGE_KEY);
    localStorage.removeItem(SPENDING_STORAGE_META_KEY);
    localStorage.removeItem(SPENDING_STORAGE_BASELINE_KEY);
  }

  function markSpendingChanged() {
    state.spendingDirty = true;
    persistSpendingSnapshot();
    updateSpendingDirtyIndicator();
  }

  function handleSpendingTemplateDownload() {
    shared.downloadJsonFile(root.ownerDocument, buildSpendingTemplateData(), 'spending-history.schema-v1.template.json');
    setSpendingSyncStatus('模板已下载。', 'success');
  }

  function handleSpendingExport() {
    shared.downloadJsonFile(root.ownerDocument, cloneSpendingData(getSpendingData()), `spending-history.${shared.formatExportDate()}.json`);
    state.baselineSpendingData = cloneSpendingData(getSpendingData());
    state.currentSpendingFileName = '最近导出的数据';
    state.spendingDirty = false;
    persistSpendingBaseline();
    persistSpendingSnapshot();
    updateSpendingCurrentFileLabel();
    updateSpendingDirtyIndicator();
    setSpendingSyncStatus('导出完成。', 'success');
  }

  function handleSpendingClearLocalData() {
    if (!window.confirm('确定清空当前氪金历史页的本地数据吗？这不会删除你已经导出的 JSON 文件。')) return;
    state.currentSpendingData = buildSpendingTemplateData();
    state.baselineSpendingData = null;
    state.currentSpendingFileName = '未加载';
    state.spendingDirty = false;
    clearSpendingStorage();
    view.rendering.rerenderSpending();
    updateSpendingCurrentFileLabel();
    updateSpendingDirtyIndicator();
    setSpendingSyncStatus('已清空氪金历史页本地数据。', 'success');
  }

  function handleSpendingLoadSample() {
    state.currentSpendingData = buildSampleSpendingData();
    state.baselineSpendingData = cloneSpendingData(state.currentSpendingData);
    state.currentSpendingFileName = '内置示例数据';
    state.spendingDirty = false;
    persistSpendingBaseline();
    persistSpendingSnapshot();
    view.rendering.rerenderSpending();
    updateSpendingCurrentFileLabel();
    updateSpendingDirtyIndicator();
    setSpendingSyncStatus('已加载示例数据。', 'success');
  }

  return {
    SPENDING_FIXED_PURCHASES,
    buildSpendingRecordId,
    buildSpendingTemplateData,
    checkSpendingStorageAvailability,
    clearLocalDataTrigger,
    cloneSpendingData,
    downloadCurrentTrigger,
    downloadTemplateTrigger,
    escapeSpendingHtml,
    formatSignedCurrency,
    formatSignedNumber,
    formatSpendingCurrency,
    formatSpendingNumber,
    formatSpendingUpdateTime,
    getSpendingData,
    handleSpendingClearLocalData,
    handleSpendingExport,
    handleSpendingLoadSample,
    handleSpendingTemplateDownload,
    incentiveItemCostInput,
    incentiveItemDeleteButton,
    incentiveItemDialog,
    incentiveItemDialogTitle,
    incentiveItemForm,
    incentiveItemNameInput,
    incentiveItemPrimogemsInput,
    loadSampleTrigger,
    loadStoredSpendingBaseline,
    loadStoredSpendingData,
    loadStoredSpendingMeta,
    markSpendingChanged,
    mobileDownloadCurrentTrigger,
    normalizeCount,
    otherItemAmountInput,
    otherItemDeleteButton,
    otherItemDialog,
    otherItemDialogTitle,
    otherItemForm,
    otherItemNameInput,
    otherItemPrimogemsInput,
    parseSpendingJsonText,
    persistSpendingBaseline,
    persistSpendingSnapshot,
    setSpendingSyncStatus,
    spendingSection,
    summarizeSpending,
    updateSpendingCurrentFileLabel,
    updateSpendingDirtyIndicator,
    uploadInput,
    uploadTrigger,
    validateAndNormalizeSpendingData,
  };
};
