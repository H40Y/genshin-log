'use strict';

(() => {
  function createApp(view) {
    const { root, state, core, editor, importExport } = view;
    const { shared } = GenshinLog;
    let reviewRequest;

    function bindEvents() {
      core.uigfBtn?.addEventListener('click', () => {
        core.uigfInput?.click();
      });

      core.uigfInput?.addEventListener('change', async () => {
        const file = core.uigfInput.files?.[0];
        if (!file) return;

        const request = Symbol();
        reviewRequest = request;
        try {
          core.setSyncStatus('正在分析 UIGF 导入结果…');
          const base = state.currentData;
          const review = await importExport.analyzeUigfFromFile(file);
          if (request !== reviewRequest || root.hidden || state.currentData !== base) return;
          state.pendingUigfReview = review;
          importExport.renderUigfReviewPanel(state.pendingUigfReview);
          core.uigfReviewDialog.showModal();
          editor.syncBodyDialogState();
          core.setSyncStatus('UIGF 分析完成，请确认是否应用。', 'success');
        } catch (error) {
          if (request !== reviewRequest) return;
          const msg = error instanceof Error ? error.message : String(error);
          core.setSyncStatus(`UIGF 导入失败：${msg}`, 'error');
          alert(`UIGF 导入失败：${msg}`);
        } finally {
          if (request === reviewRequest) core.uigfInput.value = '';
        }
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
      core.uigfReviewDialog?.addEventListener('close', () => {
        // The close event can arrive after a new review has already opened.
        if (!core.uigfReviewDialog.open) state.pendingUigfReview = null;
        editor.syncBodyDialogState();
      });
      core.editForm?.addEventListener('submit', (event) => {
        event.preventDefault();
        try {
          editor.saveEditedRecord();
          editor.closeEditDialog();
          core.setSyncStatus('修改已写入当前页面数据；如需保留，请导出存档。', 'success');
        } catch (error) {
          const msg = error instanceof Error ? error.message : String(error);
          core.setSyncStatus(`保存失败：${msg}`, 'error');
          alert(`保存失败：${msg}`);
        }
      });

      core.editDeleteBtn?.addEventListener('click', () => {
        const confirmed = window.confirm('确定删除这条 5★ 记录吗？');
        if (!confirmed) return;

        view.data.run(() => {
          editor.deleteEditedRecord();
          editor.closeEditDialog();
          core.setSyncStatus('条目已从当前页面数据中删除；如需保留，请导出存档。', 'success');
        });
      });

      core.totalPullsForm?.addEventListener('submit', (event) => {
        event.preventDefault();
        try {
          editor.saveTotalPulls();
          editor.closeTotalPullsDialog();
          core.setSyncStatus('总抽数已写入当前页面数据；如需保留，请导出存档。', 'success');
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
      const source = state.pendingUigfReview.isInitialization
        ? `${state.pendingUigfReview.fileName}（UIGF 初始化）`
        : undefined;
      view.data.saveEdit(next, source);
      core.rerender();

      const summary = importExport.summarizeUigfResult(state.pendingUigfReview.checks, state.pendingUigfReview.diffs).count;
      state.pendingUigfReview = null;
      editor.closeUigfReviewDialog();
      return summary;
    }

    return {
      bindEvents,
      resetUigfReview() {
        reviewRequest = null;
        core.uigfInput.value = '';
        state.pendingUigfReview = null;
      },
    };
  }

  const mounted = new WeakMap();

  GenshinLog.wish.mount = (root, site) => {
    if (mounted.has(root)) return mounted.get(root);

    const view = { root, state: {} };
    view.core = GenshinLog.wish.core(view);
    view.dashboard = GenshinLog.wish.dashboard(view);
    view.timeline = GenshinLog.wish.timeline(view);
    view.characterOverview = GenshinLog.wish.characterOverview(view);
    view.history = GenshinLog.wish.history(view);
    view.editor = GenshinLog.wish.editor(view);
    view.importExport = GenshinLog.wish.importExport(view);
    const app = createApp(view);
    view.data = GenshinLog.shared.bindModuleData(view, site, {
      dataField: 'currentData',
      render: view.core.rerender,
      reset() {
        view.state.currentPages = Object.fromEntries(view.core.BANNERS.map(({ key }) => [key, 1]));
        view.state.currentEditing = null;
        view.state.currentTotalPullsEditing = null;
        app.resetUigfReview();
      },
    });
    app.bindEvents();
    const controller = {
      ...view.data,
      hide: view.timeline.hide,
      show() {
        view.data.show();
        view.timeline.show();
      },
    };
    mounted.set(root, controller);
    return controller;
  };
})();
