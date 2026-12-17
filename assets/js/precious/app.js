'use strict';

(() => {
  function createApp(view) {
    const { root, state, core, rendering, editor } = view;
    const { shared } = GenshinLog;

    function bindEvents() {
      core.uploadTrigger?.addEventListener('click', () => core.uploadInput?.click());
      core.downloadTemplateTrigger?.addEventListener('click', core.handleTemplateDownload);
      core.downloadCurrentTrigger?.addEventListener('click', core.handleExport);
      core.loadSampleTrigger?.addEventListener('click', core.handleLoadSample);
      core.clearLocalDataTrigger?.addEventListener('click', core.handleClearLocalData);
      core.uploadInput?.addEventListener('change', async () => {
        const file = core.uploadInput.files?.[0];
        if (!file) return;
        try {
          state.currentPreciousData = core.validateAndNormalizePreciousData(JSON.parse(await file.text()));
          state.baselinePreciousData = core.cloneData(state.currentPreciousData);
          state.currentPreciousFileName = file.name || '已上传数据';
          state.preciousDirty = false;
          core.persistPreciousBaseline();
          core.persistPreciousSnapshot();
          rendering.rerenderPrecious();
          core.updateCurrentFileLabel();
          core.updateDirtyIndicator();
          core.setSyncStatus('贵重资源 JSON 已加载。', 'success');
        } catch (error) {
          const msg = error instanceof Error ? error.message : String(error);
          core.setSyncStatus(`加载失败：${msg}`, 'error');
          alert(`加载失败：${msg}`);
        } finally { core.uploadInput.value = ''; }
      });

      root.querySelector('[data-dialog-cancel="income"]')?.addEventListener('click', core.closePreciousIncomeDialog);
      shared.bindDialogBackdropClose(core.preciousIncomeDialog, core.closePreciousIncomeDialog);
      core.preciousIncomeDialog?.addEventListener('close', core.syncBodyDialogState);
      core.preciousIncomeMaterialInput?.addEventListener('change', editor.syncIncomeDialogFields);
      core.preciousIncomeSourceInput?.addEventListener('change', editor.syncIncomeDialogFields);
      core.preciousIncomeForm?.addEventListener('submit', (event) => {
        event.preventDefault();
        try { editor.savePreciousIncome(); core.closePreciousIncomeDialog(); core.setSyncStatus('收入记录已保存；如需保留，请导出 JSON。', 'success'); }
        catch (error) { const msg = error instanceof Error ? error.message : String(error); core.setSyncStatus(`保存失败：${msg}`, 'error'); alert(`保存失败：${msg}`); }
      });

      core.preciousIncomeDeleteBtn?.addEventListener('click', () => {
        if (!window.confirm('确定删除这条收入记录吗？')) return;
        editor.deletePreciousIncome();
        core.closePreciousIncomeDialog();
        core.setSyncStatus('收入记录已删除；如需保留，请导出 JSON。', 'success');
      });

      core.versionPickerEditorSave?.addEventListener('click', () => {
        try {
          editor.saveVersionPickerEditEntry();
          editor.savePreciousIncome();
          editor.closeVersionPickerDialog();
          core.closePreciousIncomeDialog();
          core.setSyncStatus('收入记录已保存；如需保留，请导出 JSON。', 'success');
        } catch (error) { const msg = error instanceof Error ? error.message : String(error); core.setSyncStatus(`保存失败：${msg}`, 'error'); alert(`保存失败：${msg}`); }
      });

      root.querySelector('[data-dialog-cancel="expense"]')?.addEventListener('click', core.closePreciousExpenseDialog);
      shared.bindDialogBackdropClose(core.preciousExpenseDialog, core.closePreciousExpenseDialog);
      core.preciousExpenseDialog?.addEventListener('close', core.syncBodyDialogState);
      core.preciousExpenseMaterialInput?.addEventListener('change', () => { editor.syncExpenseAmountBySelection(); editor.syncExpenseSetNameInput(); });
      core.preciousExpenseSlotInput?.addEventListener('change', () => { editor.refreshExpenseMainStatOptions(core.preciousExpenseSlotInput.value); editor.syncExpenseAmountBySelection(); });
      core.preciousExpenseForm?.addEventListener('submit', (event) => {
        event.preventDefault();
        try { editor.savePreciousExpense(); core.closePreciousExpenseDialog(); core.setSyncStatus('支出记录已保存；如需保留，请导出 JSON。', 'success'); }
        catch (error) { const msg = error instanceof Error ? error.message : String(error); core.setSyncStatus(`保存失败：${msg}`, 'error'); alert(`保存失败：${msg}`); }
      });

      core.preciousExpenseDeleteBtn?.addEventListener('click', () => {
        if (!window.confirm('确定删除这条支出记录吗？')) return;
        editor.deletePreciousExpense();
        core.closePreciousExpenseDialog();
        core.setSyncStatus('支出记录已删除；如需保留，请导出 JSON。', 'success');
      });

      core.preciousExpenseVersionTrigger?.addEventListener('click', () => editor.openVersionPickerDialog('expense'));
      shared.bindDialogBackdropClose(core.versionPickerDialog, editor.closeVersionPickerDialog);
      core.versionPickerDialog?.addEventListener('close', () => { state.activeVersionPickerTarget = null; state.versionPickerMode = 'select'; core.syncBodyDialogState(); });
    }

    function loadCache() {
      core.checkStorageAvailability();
      editor.populateExpenseSlotOptions('生之花');
      try {
        state.currentPreciousData = core.loadStoredPreciousData() || core.buildPreciousTemplateData();
        state.baselinePreciousData = core.loadStoredPreciousBaseline();
        const storedMeta = core.loadStoredMeta(core.PRECIOUS_STORAGE_META_KEY);
        state.preciousDirty = Boolean(storedMeta?.isDirty);
        state.currentPreciousFileName = storedMeta?.fileName ?? (state.baselinePreciousData ? '浏览器缓存' : '未加载');
      } catch {
        state.currentPreciousData = core.buildPreciousTemplateData();
        state.baselinePreciousData = null;
        state.currentPreciousFileName = '未加载';
        state.preciousDirty = false;
      }
      core.updateCurrentFileLabel(); core.updateDirtyIndicator();
    }

    return { bindEvents, loadCache, render: rendering.rerenderPrecious };
  }


  const mounted = new WeakMap();

  GenshinLog.precious.mount = (root) => {
    if (mounted.has(root)) return mounted.get(root);
    root.hidden = false;

    const view = { root, state: {} };
    view.core = GenshinLog.precious.core(view);
    view.rendering = GenshinLog.precious.rendering(view);
    view.editor = GenshinLog.precious.editor(view);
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
