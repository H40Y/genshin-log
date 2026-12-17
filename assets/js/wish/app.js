'use strict';

(() => {
  function createApp(view) {
    const { root, state, core, timeline, editor, importExport } = view;
    const { shared } = GenshinLog;

    function bindEvents() {
      core.uploadBtn?.addEventListener('click', () => {
        core.uploadInput?.click();
      });

      core.uigfBtn?.addEventListener('click', () => {
        core.uigfInput?.click();
      });

      core.uploadInput?.addEventListener('change', async () => {
        const file = core.uploadInput.files?.[0];
        if (!file) return;

        try {
          core.setSyncStatus('正在读取主 JSON…');
          await importExport.importFromFile(file);
          core.setSyncStatus(state.storageAvailable ? 'JSON 已加载。' : 'JSON 已加载（当前浏览器禁用了本地缓存）。', 'success');
        } catch (error) {
          const msg = error instanceof Error ? error.message : String(error);
          core.setSyncStatus(`加载失败：${msg}`, 'error');
          alert(`加载失败：${msg}`);
        } finally {
          core.uploadInput.value = '';
        }
      });

      core.uigfInput?.addEventListener('change', async () => {
        const file = core.uigfInput.files?.[0];
        if (!file) return;

        try {
          core.setSyncStatus('正在分析 UIGF 导入结果…');
          state.pendingUigfReview = await importExport.analyzeUigfFromFile(file);
          importExport.renderUigfReviewPanel(state.pendingUigfReview);
          core.uigfReviewDialog.showModal();
          editor.syncBodyDialogState();
          core.setSyncStatus('UIGF 分析完成，请确认是否应用。', 'success');
        } catch (error) {
          const msg = error instanceof Error ? error.message : String(error);
          core.setSyncStatus(`UIGF 导入失败：${msg}`, 'error');
          alert(`UIGF 导入失败：${msg}`);
        } finally {
          core.uigfInput.value = '';
        }
      });

      core.templateBtn?.addEventListener('click', () => {
        shared.downloadJsonFile(root.ownerDocument, importExport.buildTemplateData(), 'wish-data.schema-v4.template.json');
        core.setSyncStatus('模板已下载。', 'success');
      });

      core.exportBtn?.addEventListener('click', () => {
        if (!state.currentData) {
          core.setSyncStatus('当前没有可导出的数据。', 'error');
          return;
        }

        shared.downloadJsonFile(root.ownerDocument, core.cloneData(state.currentData), `wish-data.${shared.formatExportDate()}.json`);
        core.setDirty(false);
        core.persistSnapshot();
        core.setSyncStatus('导出完成。', 'success');
      });

      core.resetBtn?.addEventListener('click', () => {
        if (!state.currentData) {
          core.setSyncStatus('当前没有已加载的数据。');
          return;
        }

        const confirmed = window.confirm('确定清除当前浏览器里保存的数据吗？');
        if (!confirmed) return;

        state.currentData = null;
        state.baselineData = null;
        state.pendingUigfReview = null;
        state.currentFileName = '未加载';
        state.currentPages = Object.fromEntries(core.BANNERS.map((banner) => [banner.key, 1]));
        core.setDirty(false);
        core.clearPersistedData();
        core.updateCurrentFileLabel();
        core.setSyncStatus('已清除本地缓存数据。', 'success');
        core.rerender();
      });

      core.sampleBtn?.addEventListener('click', () => {
        const sampleData = importExport.buildTemplateData();
        sampleData.wishData.standard.totalPulls = 80;
        sampleData.wishData.standard.fiveStarHistory = [
          {
            id: 'standard-80',
            pullIndex: 80,
            time: null,
            itemName: '刻晴',
            itemType: '角色',
            resultType: 'off-banner',
            capturingRadiance: null,
            pullVersion: null,
            source: 'manual',
          },
        ];
        sampleData.wishData.limitedCharacter.totalPulls = 160;
        sampleData.wishData.limitedCharacter.fiveStarHistory = [
          {
            id: 'limitedCharacter-75',
            pullIndex: 75,
            time: null,
            itemName: '迪卢克',
            itemType: '角色',
            resultType: 'off-banner',
            capturingRadiance: null,
            pullVersion: { label: '5.6', group: '5.6.0' },
            source: 'manual',
          },
          {
            id: 'limitedCharacter-152',
            pullIndex: 152,
            time: null,
            itemName: '爱可菲',
            itemType: '角色',
            resultType: 'up',
            capturingRadiance: false,
            pullVersion: { label: '5.6', group: '5.6.0' },
            source: 'manual',
          },
        ];
        sampleData.wishData.limitedWeapon.totalPulls = 70;
        sampleData.wishData.limitedWeapon.fiveStarHistory = [
          {
            id: 'limitedWeapon-63',
            pullIndex: 63,
            time: null,
            itemName: '香韵奏者',
            itemType: '武器',
            resultType: 'up',
            capturingRadiance: null,
            pullVersion: { label: '5.6', group: '5.6.0' },
            source: 'manual',
          },
        ];

        state.currentData = core.validateAndNormalizeData(sampleData);
        state.baselineData = core.cloneData(state.currentData);
        state.currentFileName = '内置示例数据';
        state.currentPages = Object.fromEntries(core.BANNERS.map((banner) => [banner.key, 1]));
        core.setDirty(false);
        core.persistBaselineData();
        core.persistSnapshot();
        core.updateCurrentFileLabel();
        core.setSyncStatus(state.storageAvailable ? '已加载示例数据。' : '已加载示例数据（当前浏览器禁用了本地缓存）。', 'success');
        core.rerender();
      });

      core.editCancelMobileBtn?.addEventListener('click', () => {
        editor.closeEditDialog();
      });

      shared.bindDialogBackdropClose(core.editDialog, editor.closeEditDialog);
      core.editDialog?.addEventListener('close', editor.syncBodyDialogState);
      core.totalPullsCancelMobileBtn?.addEventListener('click', () => {
        editor.closeTotalPullsDialog();
      });

      shared.bindDialogBackdropClose(core.totalPullsDialog, editor.closeTotalPullsDialog);
      core.totalPullsDialog?.addEventListener('close', editor.syncBodyDialogState);
      shared.bindDialogBackdropClose(core.characterPullDialog, () => core.characterPullDialog.close());
      core.characterPullDialog?.addEventListener('close', editor.syncBodyDialogState);
      core.uigfReviewCloseBtn?.addEventListener('click', () => {
        editor.closeUigfReviewDialog();
      });

      shared.bindDialogBackdropClose(core.uigfReviewDialog, editor.closeUigfReviewDialog);
      core.uigfReviewDialog?.addEventListener('close', editor.syncBodyDialogState);
      core.editForm?.addEventListener('submit', (event) => {
        event.preventDefault();
        try {
          editor.saveEditedRecord();
          editor.closeEditDialog();
          core.setSyncStatus('修改已写入当前页面数据；如需保留，请导出 JSON。', 'success');
        } catch (error) {
          const msg = error instanceof Error ? error.message : String(error);
          core.setSyncStatus(`保存失败：${msg}`, 'error');
          alert(`保存失败：${msg}`);
        }
      });

      core.editDeleteBtn?.addEventListener('click', () => {
        const confirmed = window.confirm('确定删除这条 5★ 记录吗？');
        if (!confirmed) return;

        editor.deleteEditedRecord();
        editor.closeEditDialog();
        core.setSyncStatus('条目已从当前页面数据中删除；如需保留，请导出 JSON。', 'success');
      });

      core.totalPullsForm?.addEventListener('submit', (event) => {
        event.preventDefault();
        try {
          editor.saveTotalPulls();
          editor.closeTotalPullsDialog();
          core.setSyncStatus('总抽数已写入当前页面数据；如需保留，请导出 JSON。', 'success');
        } catch (error) {
          const msg = error instanceof Error ? error.message : String(error);
          core.setSyncStatus(`保存失败：${msg}`, 'error');
          alert(`保存失败：${msg}`);
        }
      });

      core.uigfReviewForm?.addEventListener('submit', (event) => {
        event.preventDefault();
        try {
          const summary = applyPendingUigfReview();
          core.setSyncStatus(`UIGF 已应用：新增 4★ ${summary.newFourStars} 条，新增 5★ ${summary.newFiveStars} 条，修补 5★ ${summary.patchFiveStars} 条。`, 'success');
        } catch (error) {
          const msg = error instanceof Error ? error.message : String(error);
          core.setSyncStatus(`应用失败：${msg}`, 'error');
          alert(`应用失败：${msg}`);
        }
      });

      window.addEventListener('scroll', timeline.hideTimelineTooltip, { passive: true });
      window.addEventListener('resize', timeline.hideTimelineTooltip);
    }

    function applyPendingUigfReview() {
      if (!state.pendingUigfReview) {
        throw new Error('当前没有待应用的 UIGF 导入结果。');
      }

      const baseData = state.currentData ?? state.pendingUigfReview.initialData;
      if (!baseData) throw new Error('UIGF 初始化数据不可用，请重新导入。');

      const { failed } = importExport.summarizeUigfResult(state.pendingUigfReview.checks, state.pendingUigfReview.diffs);
      if (failed.length > 0) {
        throw new Error('当前存在 offset 校验失败，不能应用。');
      }

      importExport.syncUigfSupplementalInputs(state.pendingUigfReview);

      const next = core.cloneData(baseData);
      state.pendingUigfReview.diffs.forEach((diff) => importExport.applyDiff(next, diff));
      state.currentData = core.validateAndNormalizeData(next);
      if (state.pendingUigfReview.isInitialization) {
        state.baselineData = core.cloneData(baseData);
        state.currentFileName = `${state.pendingUigfReview.fileName}（UIGF 初始化）`;
        state.currentPages = Object.fromEntries(core.BANNERS.map((banner) => [banner.key, 1]));
        core.persistBaselineData();
        core.updateCurrentFileLabel();
      }
      core.markEdited();
      core.rerender();

      const summary = importExport.summarizeUigfResult(state.pendingUigfReview.checks, state.pendingUigfReview.diffs).count;
      state.pendingUigfReview = null;
      editor.closeUigfReviewDialog();
      return summary;
    }

    function loadCache() {
      core.checkStorageAvailability();

      try {
        const storedData = core.loadStoredData();
        const storedBaseline = core.loadStoredBaselineData();
        const storedMeta = core.loadStoredMeta();
        if (storedData) {
          state.currentData = storedData;
          state.baselineData = storedBaseline ? core.cloneData(storedBaseline) : core.cloneData(storedData);
          state.currentFileName = storedMeta?.fileName ?? '浏览器缓存';
          core.setDirty(Boolean(storedMeta?.isDirty));
          core.updateCurrentFileLabel();
        } else {
          state.currentFileName = '未加载';
          core.setDirty(false);
          core.updateCurrentFileLabel();
        }
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        state.currentFileName = '未加载';
        core.setDirty(false);
        core.updateCurrentFileLabel();
        core.setSyncStatus(`浏览器缓存已损坏，已重置：${msg}`, 'error');
      }

    }

    return { bindEvents, loadCache, render: core.rerender };
  }

  const mounted = new WeakMap();

  GenshinLog.wish.mount = (root) => {
    if (mounted.has(root)) return mounted.get(root);
    root.hidden = false;

    const view = { root, state: {} };
    view.core = GenshinLog.wish.core(view);
    view.dashboard = GenshinLog.wish.dashboard(view);
    view.timeline = GenshinLog.wish.timeline(view);
    view.characterOverview = GenshinLog.wish.characterOverview(view);
    view.history = GenshinLog.wish.history(view);
    view.editor = GenshinLog.wish.editor(view);
    view.importExport = GenshinLog.wish.importExport(view);
    const app = createApp(view);
    GenshinLog.shared.bindMobileMenu(root);
    app.bindEvents();
    app.loadCache();
    app.render();

    const controller = {
      show() { root.hidden = false; },
    };
    mounted.set(root, controller);
    return controller;
  };
})();
