'use strict';

(() => {
  function createApp(view) {
    const { root, state, core, editor } = view;
    const { shared } = GenshinLog;

    function bindEvents() {
      root.querySelector('[data-dialog-cancel="income"]')?.addEventListener('click', core.closePreciousIncomeDialog);
      shared.bindDialogBackdropClose(core.preciousIncomeDialog, core.closePreciousIncomeDialog);
      core.preciousIncomeDialog?.addEventListener('close', core.syncBodyDialogState);
      core.preciousIncomeMaterialInput?.addEventListener('change', editor.syncIncomeDialogFields);
      core.preciousIncomeSourceInput?.addEventListener('change', editor.syncIncomeDialogFields);
      core.preciousIncomeForm?.addEventListener('submit', (event) => {
        event.preventDefault();
        try { editor.savePreciousIncome(); core.closePreciousIncomeDialog(); core.setSyncStatus('收入记录已保存；如需保留，请导出存档。', 'success'); }
        catch (error) { const msg = error instanceof Error ? error.message : String(error); core.setSyncStatus(`保存失败：${msg}`, 'error'); alert(`保存失败：${msg}`); }
      });

      core.preciousIncomeDeleteBtn?.addEventListener('click', () => {
        if (!window.confirm('确定删除这条收入记录吗？')) return;
        view.data.run(() => {
          editor.deletePreciousIncome();
          core.closePreciousIncomeDialog();
          core.setSyncStatus('收入记录已删除；如需保留，请导出存档。', 'success');
        });
      });

      core.versionPickerEditorSave?.addEventListener('click', () => {
        try {
          editor.saveVersionPickerEditEntry();
          editor.savePreciousIncome();
          editor.closeVersionPickerDialog();
          core.closePreciousIncomeDialog();
          core.setSyncStatus('收入记录已保存；如需保留，请导出存档。', 'success');
        } catch (error) { const msg = error instanceof Error ? error.message : String(error); core.setSyncStatus(`保存失败：${msg}`, 'error'); alert(`保存失败：${msg}`); }
      });

      root.querySelector('[data-dialog-cancel="expense"]')?.addEventListener('click', core.closePreciousExpenseDialog);
      shared.bindDialogBackdropClose(core.preciousExpenseDialog, core.closePreciousExpenseDialog);
      core.preciousExpenseDialog?.addEventListener('close', core.syncBodyDialogState);
      core.preciousExpenseMaterialInput?.addEventListener('change', () => { editor.syncExpenseAmountBySelection(); editor.syncExpenseSetNameInput(); });
      core.preciousExpenseSlotInput?.addEventListener('change', () => { editor.refreshExpenseMainStatOptions(core.preciousExpenseSlotInput.value); editor.syncExpenseAmountBySelection(); });
      core.preciousExpenseForm?.addEventListener('submit', (event) => {
        event.preventDefault();
        try { editor.savePreciousExpense(); core.closePreciousExpenseDialog(); core.setSyncStatus('支出记录已保存；如需保留，请导出存档。', 'success'); }
        catch (error) { const msg = error instanceof Error ? error.message : String(error); core.setSyncStatus(`保存失败：${msg}`, 'error'); alert(`保存失败：${msg}`); }
      });

      core.preciousExpenseDeleteBtn?.addEventListener('click', () => {
        if (!window.confirm('确定删除这条支出记录吗？')) return;
        view.data.run(() => {
          editor.deletePreciousExpense();
          core.closePreciousExpenseDialog();
          core.setSyncStatus('支出记录已删除；如需保留，请导出存档。', 'success');
        });
      });

      core.preciousExpenseVersionTrigger?.addEventListener('click', () => editor.openVersionPickerDialog('expense'));
      shared.bindDialogBackdropClose(core.versionPickerDialog, editor.closeVersionPickerDialog);
      core.versionPickerDialog?.addEventListener('close', () => { state.activeVersionPickerTarget = null; state.versionPickerMode = 'select'; core.syncBodyDialogState(); });
    }

    return { bindEvents };
  }

  const mounted = new WeakMap();

  GenshinLog.precious.mount = (root, site) => {
    if (mounted.has(root)) return mounted.get(root);

    const view = { root, state: {} };
    view.core = GenshinLog.precious.core(view);
    view.rendering = GenshinLog.precious.rendering(view);
    view.editor = GenshinLog.precious.editor(view);
    const app = createApp(view);
    view.editor.populateExpenseSlotOptions('生之花');
    view.data = GenshinLog.shared.bindModuleData(view, site, {
      dataField: 'currentPreciousData',
      render: view.rendering.rerenderPrecious,
      reset() {
        view.state.preciousIncomeEditing = null;
        view.state.preciousExpenseEditing = null;
        view.state.activeVersionPickerTarget = null;
        view.state.versionPickerMode = 'select';
        view.state.draftIncomeVersionEntries = [];
      },
    });
    app.bindEvents();
    mounted.set(root, view.data);
    return view.data;
  };
})();
