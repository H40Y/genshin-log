'use strict';

(() => {
  function createApp(view) {
    const { root, state, core, rendering, editor } = view;
    const { shared } = GenshinLog;

    function bindEvents() {
      core.uploadTrigger?.addEventListener('click', () => core.uploadInput?.click());
      core.downloadTemplateTrigger?.addEventListener('click', core.handleSpendingTemplateDownload);
      core.downloadCurrentTrigger?.addEventListener('click', core.handleSpendingExport);
      core.loadSampleTrigger?.addEventListener('click', core.handleSpendingLoadSample);
      core.clearLocalDataTrigger?.addEventListener('click', core.handleSpendingClearLocalData);
      core.uploadInput?.addEventListener('change', async () => {
        const file = core.uploadInput.files?.[0];
        if (!file) return;
        try {
          state.currentSpendingData = core.validateAndNormalizeSpendingData(core.parseSpendingJsonText(await file.text()));
          state.baselineSpendingData = core.cloneSpendingData(state.currentSpendingData);
          state.currentSpendingFileName = file.name || '已上传数据';
          state.spendingDirty = false;
          core.persistSpendingBaseline();
          core.persistSpendingSnapshot();
          rendering.rerenderSpending();
          core.updateSpendingCurrentFileLabel();
          core.updateSpendingDirtyIndicator();
          core.setSpendingSyncStatus('氪金历史 JSON 已加载。', 'success');
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          core.setSpendingSyncStatus(`加载失败：${message}`, 'error');
          alert(`加载失败：${message}`);
        } finally {
          core.uploadInput.value = '';
        }
      });

      root.querySelector('[data-dialog-cancel="other"]')?.addEventListener('click', editor.closeOtherItemDialog);
      shared.bindDialogBackdropClose(core.otherItemDialog, editor.closeOtherItemDialog);
      core.otherItemDialog?.addEventListener('close', editor.syncSpendingBodyDialogState);
      core.otherItemForm?.addEventListener('submit', (event) => {
        event.preventDefault();
        try {
          editor.saveOtherItem();
          editor.closeOtherItemDialog();
          core.setSpendingSyncStatus('其他计数已保存；如需保留，请导出 JSON。', 'success');
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          core.setSpendingSyncStatus(`保存失败：${message}`, 'error');
          alert(`保存失败：${message}`);
        }
      });

      core.otherItemDeleteButton?.addEventListener('click', () => {
        if (!window.confirm('确定删除这条其他计数吗？')) return;
        editor.deleteOtherItem();
        editor.closeOtherItemDialog();
        core.setSpendingSyncStatus('其他计数已删除；如需保留，请导出 JSON。', 'success');
      });

      root.querySelector('[data-dialog-cancel="incentive"]')?.addEventListener('click', editor.closeIncentiveItemDialog);
      shared.bindDialogBackdropClose(core.incentiveItemDialog, editor.closeIncentiveItemDialog);
      core.incentiveItemDialog?.addEventListener('close', editor.syncSpendingBodyDialogState);
      core.incentiveItemForm?.addEventListener('submit', (event) => {
        event.preventDefault();
        try {
          editor.saveIncentiveItem();
          editor.closeIncentiveItemDialog();
          core.setSpendingSyncStatus('激励计数已保存；如需保留，请导出 JSON。', 'success');
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          core.setSpendingSyncStatus(`保存失败：${message}`, 'error');
          alert(`保存失败：${message}`);
        }
      });

      core.incentiveItemDeleteButton?.addEventListener('click', () => {
        if (!window.confirm('确定删除这条激励计数吗？')) return;
        editor.deleteIncentiveItem();
        editor.closeIncentiveItemDialog();
        core.setSpendingSyncStatus('激励计数已删除；如需保留，请导出 JSON。', 'success');
      });
    }

    function loadCache() {
      core.checkSpendingStorageAvailability();
      try {
        state.currentSpendingData = core.loadStoredSpendingData() || core.buildSpendingTemplateData();
        state.baselineSpendingData = core.loadStoredSpendingBaseline();
        const storedMeta = core.loadStoredSpendingMeta();
        state.spendingDirty = Boolean(storedMeta?.isDirty);
        state.currentSpendingFileName = storedMeta?.fileName ?? (state.baselineSpendingData ? '浏览器缓存' : '未加载');
      } catch {
        state.currentSpendingData = core.buildSpendingTemplateData();
        state.baselineSpendingData = null;
        state.currentSpendingFileName = '未加载';
        state.spendingDirty = false;
      }
      core.updateSpendingCurrentFileLabel();
      core.updateSpendingDirtyIndicator();
    }

    return { bindEvents, loadCache, render: rendering.rerenderSpending };
  }

  const mounted = new WeakMap();

  GenshinLog.spending.mount = (root) => {
    if (mounted.has(root)) return mounted.get(root);
    root.hidden = false;

    const view = { root, state: {} };
    view.core = GenshinLog.spending.core(view);
    view.rendering = GenshinLog.spending.rendering(view);
    view.editor = GenshinLog.spending.editor(view);
    const app = createApp(view);
    GenshinLog.shared.bindMobileMenu(root, {
      mobileExport: view.core.mobileDownloadCurrentTrigger,
      exportButton: view.core.downloadCurrentTrigger,
    });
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
