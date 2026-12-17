'use strict';

GenshinLog.spending.core = (view) => {
  const { root, state } = view;
  const { shared } = GenshinLog;

  const {
    SPENDING_FIXED_PURCHASES, normalizeNonNegativeNumber, normalizeFiniteNumber, normalizeCount, buildSpendingTemplateData,
    validate: validateAndNormalizeSpendingData,
  } = shared.spendingData;

  const spendingSection = root.querySelector('#spending-section');
  const syncStatus = root.querySelector('#spending-sync-status');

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

  state.currentSpendingData = null;
  state.otherItemEditing = null;
  state.incentiveItemEditing = null;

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

  function markSpendingChanged() {
    view.data.saveEdit(state.currentSpendingData);
  }

  return {
    SPENDING_FIXED_PURCHASES,
    buildSpendingRecordId,
    buildSpendingTemplateData,
    buildSampleSpendingData,
    escapeSpendingHtml,
    formatSignedCurrency,
    formatSignedNumber,
    formatSpendingCurrency,
    formatSpendingNumber,
    formatSpendingUpdateTime,
    getSpendingData,
    incentiveItemCostInput,
    incentiveItemDeleteButton,
    incentiveItemDialog,
    incentiveItemDialogTitle,
    incentiveItemForm,
    incentiveItemNameInput,
    incentiveItemPrimogemsInput,
    markSpendingChanged,
    normalizeCount,
    otherItemAmountInput,
    otherItemDeleteButton,
    otherItemDialog,
    otherItemDialogTitle,
    otherItemForm,
    otherItemNameInput,
    otherItemPrimogemsInput,
    setSpendingSyncStatus,
    spendingSection,
    summarizeSpending,
    validateAndNormalizeSpendingData,
  };
};
