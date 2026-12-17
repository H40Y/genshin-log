'use strict';

GenshinLog.spending.editor = (view) => {
  const { root, state } = view;
  const { shared } = GenshinLog;

  function syncSpendingBodyDialogState() {
    shared.syncDialogScroll(root.ownerDocument);
  }

  function closeOtherItemDialog() {
    if (view.core.otherItemDialog?.open) view.core.otherItemDialog.close();
    state.otherItemEditing = null;
    syncSpendingBodyDialogState();
  }

  function closeIncentiveItemDialog() {
    if (view.core.incentiveItemDialog?.open) view.core.incentiveItemDialog.close();
    state.incentiveItemEditing = null;
    syncSpendingBodyDialogState();
  }

  function updateFixedPurchaseCount(key, rawValue) {
    if (!view.core.SPENDING_FIXED_PURCHASES.some((item) => item.key === key)) return;
    const data = view.core.getSpendingData();
    const nextCount = view.core.normalizeCount(rawValue);
    if (data.fixedCounts[key] === nextCount) {
      view.rendering.rerenderSpending();
      return;
    }
    data.fixedCounts[key] = nextCount;
    data.fixedUpdateTimes[key] = new Date().toISOString();
    view.core.markSpendingChanged();
    view.rendering.rerenderSpending();
    view.core.setSpendingSyncStatus('固定项计数已更新；如需保留，请导出 JSON。', 'success');
  }

  function openCreateOtherItemDialog() {
    state.otherItemEditing = { mode: 'create', id: null };
    view.core.otherItemDialogTitle.textContent = '新增其他计数';
    view.core.otherItemDeleteButton.style.display = 'none';
    view.core.otherItemNameInput.value = '';
    view.core.otherItemAmountInput.value = '';
    view.core.otherItemPrimogemsInput.value = '';
    view.core.otherItemDialog.showModal();
    syncSpendingBodyDialogState();
    view.core.otherItemNameInput.focus();
  }

  function openEditOtherItemDialog(id) {
    const item = view.core.getSpendingData().otherItems.find((entry) => entry.id === id);
    if (!item) return;
    state.otherItemEditing = { mode: 'edit', id };
    view.core.otherItemDialogTitle.textContent = '修改其他计数';
    view.core.otherItemDeleteButton.style.display = '';
    view.core.otherItemNameInput.value = item.name;
    view.core.otherItemAmountInput.value = item.amount;
    view.core.otherItemPrimogemsInput.value = item.primogems;
    view.core.otherItemDialog.showModal();
    syncSpendingBodyDialogState();
    view.core.otherItemNameInput.focus();
  }

  function saveOtherItem() {
    const name = view.core.otherItemNameInput.value.trim();
    const amount = Number(view.core.otherItemAmountInput.value);
    const primogems = Number(view.core.otherItemPrimogemsInput.value);
    if (!name) throw new Error('项目不能为空。');
    if (!Number.isFinite(amount)) throw new Error('金额必须是有效数字。');
    if (!Number.isInteger(primogems) || primogems < 0) throw new Error('氪金所得必须是大于或等于 0 的整数。');

    const input = { name, amount, primogems, updateTime: new Date().toISOString() };
    if (state.otherItemEditing.mode === 'create') {
      view.core.getSpendingData().otherItems.push({ id: view.core.buildSpendingRecordId('spending-other'), ...input });
    } else {
      const index = view.core.getSpendingData().otherItems.findIndex((item) => item.id === state.otherItemEditing.id);
      if (index < 0) throw new Error('未找到要修改的其他计数。');
      view.core.getSpendingData().otherItems.splice(index, 1, { ...view.core.getSpendingData().otherItems[index], ...input });
    }
    view.core.markSpendingChanged();
    view.rendering.rerenderSpending();
  }

  function deleteOtherItem() {
    if (!state.otherItemEditing || state.otherItemEditing.mode !== 'edit') return;
    const index = view.core.getSpendingData().otherItems.findIndex((item) => item.id === state.otherItemEditing.id);
    if (index >= 0) view.core.getSpendingData().otherItems.splice(index, 1);
    view.core.markSpendingChanged();
    view.rendering.rerenderSpending();
  }

  function openCreateIncentiveItemDialog() {
    state.incentiveItemEditing = { mode: 'create', id: null };
    view.core.incentiveItemDialogTitle.textContent = '新增激励计数';
    view.core.incentiveItemDeleteButton.style.display = 'none';
    view.core.incentiveItemNameInput.value = '';
    view.core.incentiveItemPrimogemsInput.value = '';
    view.core.incentiveItemCostInput.value = '';
    view.core.incentiveItemDialog.showModal();
    syncSpendingBodyDialogState();
    view.core.incentiveItemNameInput.focus();
  }

  function openEditIncentiveItemDialog(id) {
    const item = view.core.getSpendingData().incentiveItems.find((entry) => entry.id === id);
    if (!item) return;
    state.incentiveItemEditing = { mode: 'edit', id };
    view.core.incentiveItemDialogTitle.textContent = '修改激励计数';
    view.core.incentiveItemDeleteButton.style.display = '';
    view.core.incentiveItemNameInput.value = item.name;
    view.core.incentiveItemPrimogemsInput.value = item.primogems;
    view.core.incentiveItemCostInput.value = item.cost;
    view.core.incentiveItemDialog.showModal();
    syncSpendingBodyDialogState();
    view.core.incentiveItemNameInput.focus();
  }

  function saveIncentiveItem() {
    const name = view.core.incentiveItemNameInput.value.trim();
    const primogems = Number(view.core.incentiveItemPrimogemsInput.value);
    const cost = Number(view.core.incentiveItemCostInput.value);
    if (!name) throw new Error('项目不能为空。');
    if (!Number.isInteger(primogems) || primogems < 0) throw new Error('激励值必须是大于或等于 0 的整数。');
    if (!Number.isFinite(cost)) throw new Error('成本必须是有效数字。');

    const input = { name, primogems, cost, updateTime: new Date().toISOString() };
    if (state.incentiveItemEditing.mode === 'create') {
      view.core.getSpendingData().incentiveItems.push({ id: view.core.buildSpendingRecordId('spending-incentive'), ...input });
    } else {
      const index = view.core.getSpendingData().incentiveItems.findIndex((item) => item.id === state.incentiveItemEditing.id);
      if (index < 0) throw new Error('未找到要修改的激励计数。');
      view.core.getSpendingData().incentiveItems.splice(index, 1, { ...view.core.getSpendingData().incentiveItems[index], ...input });
    }
    view.core.markSpendingChanged();
    view.rendering.rerenderSpending();
  }

  function deleteIncentiveItem() {
    if (!state.incentiveItemEditing || state.incentiveItemEditing.mode !== 'edit') return;
    const index = view.core.getSpendingData().incentiveItems.findIndex((item) => item.id === state.incentiveItemEditing.id);
    if (index >= 0) view.core.getSpendingData().incentiveItems.splice(index, 1);
    view.core.markSpendingChanged();
    view.rendering.rerenderSpending();
  }

  return {
    closeIncentiveItemDialog,
    closeOtherItemDialog,
    deleteIncentiveItem,
    deleteOtherItem,
    openCreateIncentiveItemDialog,
    openCreateOtherItemDialog,
    openEditIncentiveItemDialog,
    openEditOtherItemDialog,
    saveIncentiveItem,
    saveOtherItem,
    syncSpendingBodyDialogState,
    updateFixedPurchaseCount,
  };
};
