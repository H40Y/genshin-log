'use strict';

(() => {
  function createApp(view) {
    const { root, core, editor } = view;
    const { shared } = GenshinLog;

    function bindEvents() {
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
        view.data.run(() => {
          editor.deleteOtherItem();
          editor.closeOtherItemDialog();
          core.setSpendingSyncStatus('其他计数已删除；如需保留，请导出 JSON。', 'success');
        });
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

    return { bindEvents };
  }

  const mounted = new WeakMap();

  GenshinLog.spending.mount = (root, site) => {
    if (mounted.has(root)) return mounted.get(root);

    const view = { root, state: {} };
    view.core = GenshinLog.spending.core(view);
    view.rendering = GenshinLog.spending.rendering(view);
    view.editor = GenshinLog.spending.editor(view);
    const app = createApp(view);
    view.data = GenshinLog.shared.bindModuleData(view, site, {
      dataField: 'currentSpendingData',
      template: view.core.buildSpendingTemplateData,
      sample: view.core.buildSampleSpendingData,
      filename: 'spending-history',
      schema: 1,
      render: view.rendering.rerenderSpending,
    });
    app.bindEvents();
    mounted.set(root, view.data);
    return view.data;
  };
})();
