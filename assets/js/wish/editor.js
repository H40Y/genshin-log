'use strict';

GenshinLog.wish.editor = (view) => {
  const { root, state } = view;
  const { shared } = GenshinLog;

  function setFieldVisible(fieldName, visible) {
    const field = view.core.editForm.querySelector(`[data-field="${fieldName}"]`);
    if (!field) return;
    field.style.display = visible ? '' : 'none';
  }

  function syncBodyDialogState() {
    shared.syncDialogScroll(root.ownerDocument);
  }

  function closeEditDialog() {
    if (!view.core.editDialog?.open) return;
    view.core.editDialog.close();
    syncBodyDialogState();
    state.currentEditing = null;
  }

  function closeTotalPullsDialog() {
    if (!view.core.totalPullsDialog?.open) return;
    view.core.totalPullsDialog.close();
    syncBodyDialogState();
    state.currentTotalPullsEditing = null;
  }

  function closeUigfReviewDialog() {
    if (!view.core.uigfReviewDialog?.open) return;
    view.core.uigfReviewDialog.close();
    syncBodyDialogState();
  }

  function buildRecordId(bannerKey, pullIndex) {
    return `${bannerKey}-${pullIndex}-${Date.now()}`;
  }

  function getBannerHistory(bannerKey) {
    return state.currentData?.wishData?.[bannerKey]?.fiveStarHistory ?? [];
  }

  function findRecord(bannerKey, recordId) {
    return getBannerHistory(bannerKey).find((item) => String(item.id) === String(recordId)) ?? null;
  }

  function configureEditForm(bannerKey, item) {
    const standard = view.core.isStandardBanner(bannerKey);
    const weapon = view.core.isWeaponBanner(bannerKey);

    setFieldVisible('resultType', !standard);
    setFieldVisible('capturingRadiance', view.core.shouldShowCapturingRadiance(bannerKey));
    setFieldVisible('pullVersionLabel', !standard);
    setFieldVisible('pullVersionGroup', !standard);
    setFieldVisible('time', true);
    setFieldVisible('source', true);

    view.core.editForm.pullIndex.value = item.pullIndex ?? '';
    view.core.editForm.itemName.value = item.itemName ?? '';
    view.core.editForm.itemType.value = item.itemType ?? (weapon ? '武器' : '角色');
    view.core.editForm.time.value = item.time ?? '';
    view.core.editForm.source.value = item.source ?? 'manual';

    if (standard) {
      view.core.editForm.resultType.value = 'off-banner';
      view.core.editForm.capturingRadiance.value = '';
      view.core.editForm.pullVersionLabel.value = '';
      view.core.editForm.pullVersionGroup.value = '';
      return;
    }

    view.core.editForm.resultType.value = item.resultType ?? 'unknown';
    view.core.editForm.pullVersionLabel.value = item.pullVersion?.label ?? '';
    view.core.editForm.pullVersionGroup.value = item.pullVersion?.group ?? '';

    if (weapon) {
      view.core.editForm.capturingRadiance.value = '';
      return;
    }

    view.core.editForm.capturingRadiance.value = item.capturingRadiance === null || item.capturingRadiance === undefined
      ? ''
      : String(Boolean(item.capturingRadiance));
  }

  function openCreateDialog(bannerKey) {
    if (!state.currentData) return;
    state.currentEditing = { mode: 'create', bannerKey, recordId: null };
    configureEditForm(bannerKey, {
      pullIndex: '',
      itemName: '',
      itemType: view.core.isWeaponBanner(bannerKey) ? '武器' : '角色',
      resultType: view.core.isStandardBanner(bannerKey) ? 'off-banner' : 'up',
      capturingRadiance: null,
      pullVersion: null,
      time: null,
      source: 'manual',
    });
    view.core.editDeleteBtn.style.display = 'none';
    view.core.editDialog.querySelector('h3').textContent = '新增 5★ 记录';
    view.core.editDialog.showModal();
    syncBodyDialogState();
  }

  function openEditDialog(bannerKey, recordId) {
    const item = findRecord(bannerKey, recordId);
    if (!item) return;

    state.currentEditing = { mode: 'edit', bannerKey, recordId };
    configureEditForm(bannerKey, item);
    view.core.editDeleteBtn.style.display = '';
    view.core.editDialog.querySelector('h3').textContent = '修改 5★ 记录';
    view.core.editDialog.showModal();
    syncBodyDialogState();
  }

  function openTotalPullsDialog(bannerKey) {
    if (!state.currentData) return;
    state.currentTotalPullsEditing = bannerKey;
    const banner = view.core.BANNERS.find((item) => item.key === bannerKey);
    view.core.totalPullsLabel.textContent = `${banner?.label ?? '当前池子'}总抽数`;
    view.core.totalPullsInput.value = String(state.currentData.wishData[bannerKey].totalPulls ?? 0);
    view.core.totalPullsDialog.showModal();
    syncBodyDialogState();
  }

  function normalizeRecordInput(bannerKey) {
    const pullIndex = Number(view.core.editForm.pullIndex.value);
    if (!Number.isFinite(pullIndex) || pullIndex <= 0) {
      throw new Error('抽位必须是大于 0 的数字。');
    }

    const itemName = view.core.editForm.itemName.value.trim();
    if (!itemName) {
      throw new Error('名称不能为空。');
    }

    const time = view.core.editForm.time.value.trim() || null;
    const source = view.core.editForm.source.value || 'manual';
    const standard = view.core.isStandardBanner(bannerKey);

    return {
      pullIndex,
      itemName,
      itemType: view.core.editForm.itemType.value,
      resultType: standard ? 'off-banner' : view.core.editForm.resultType.value,
      capturingRadiance: view.core.shouldShowCapturingRadiance(bannerKey)
        ? (view.core.editForm.capturingRadiance.value === '' ? null : view.core.editForm.capturingRadiance.value === 'true')
        : null,
      pullVersion: standard
        ? null
        : {
            label: view.core.editForm.pullVersionLabel.value.trim() || '',
            group: view.core.editForm.pullVersionGroup.value.trim() || null,
          },
      time,
      source,
    };
  }

  function replaceBannerHistory(bannerKey, nextHistory) {
    state.currentData.wishData[bannerKey].fiveStarHistory = nextHistory
      .map((item) => ({ ...item }))
      .sort((a, b) => a.pullIndex - b.pullIndex);
  }

  function updateBannerTotalPullsFloor(bannerKey) {
    const banner = state.currentData.wishData[bannerKey];
    const maxPullIndex = Math.max(0, ...banner.fiveStarHistory.map((item) => Number(item.pullIndex) || 0));
    if (banner.totalPulls < maxPullIndex) {
      banner.totalPulls = maxPullIndex;
    }
  }

  function saveEditedRecord() {
    if (!state.currentEditing || !state.currentData) return;

    const { bannerKey, mode, recordId } = state.currentEditing;
    const nextRecord = normalizeRecordInput(bannerKey);
    const history = getBannerHistory(bannerKey);

    const duplicate = history.find((item) => item.pullIndex === nextRecord.pullIndex && String(item.id) !== String(recordId));
    if (duplicate) {
      throw new Error(`该池子中已存在抽位 ${nextRecord.pullIndex} 的记录。`);
    }

    if (mode === 'create') {
      replaceBannerHistory(bannerKey, [
        ...history,
        {
          id: buildRecordId(bannerKey, nextRecord.pullIndex),
          ...nextRecord,
        },
      ]);
    } else {
      replaceBannerHistory(
        bannerKey,
        history.map((item) => (String(item.id) === String(recordId)
          ? {
              ...item,
              ...nextRecord,
            }
          : item)),
      );
    }

    updateBannerTotalPullsFloor(bannerKey);
    view.core.markEdited();
    view.core.rerender();
  }

  function deleteEditedRecord() {
    if (!state.currentEditing || state.currentEditing.mode !== 'edit' || !state.currentData) return;

    const { bannerKey, recordId } = state.currentEditing;
    const history = getBannerHistory(bannerKey);
    replaceBannerHistory(
      bannerKey,
      history.filter((item) => String(item.id) !== String(recordId)),
    );
    view.core.markEdited();
    view.core.rerender();
  }

  function saveTotalPulls() {
    if (!state.currentData || !state.currentTotalPullsEditing) return;

    const bannerKey = state.currentTotalPullsEditing;
    const nextTotalPulls = Number(view.core.totalPullsInput.value);
    if (!Number.isFinite(nextTotalPulls) || nextTotalPulls < 0) {
      throw new Error('总抽数必须是大于等于 0 的数字。');
    }

    const maxPullIndex = Math.max(0, ...state.currentData.wishData[bannerKey].fiveStarHistory.map((item) => Number(item.pullIndex) || 0));
    if (nextTotalPulls < maxPullIndex) {
      throw new Error(`总抽数不能小于当前 5★ 最大抽位 ${maxPullIndex}。`);
    }

    state.currentData.wishData[bannerKey].totalPulls = nextTotalPulls;
    view.core.markEdited();
    view.core.rerender();
  }

  return {
    closeEditDialog,
    closeTotalPullsDialog,
    closeUigfReviewDialog,
    deleteEditedRecord,
    openCreateDialog,
    openEditDialog,
    openTotalPullsDialog,
    saveEditedRecord,
    saveTotalPulls,
    syncBodyDialogState,
  };
};
