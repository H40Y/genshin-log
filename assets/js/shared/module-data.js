'use strict';

GenshinLog.shared.bindModuleData = (view, { store, storageChanged }, { dataField, render, reset }) => {
  const { root, state } = view;
  const shared = GenshinLog.shared;
  const key = root.dataset.genshinView;
  const document = root.ownerDocument;
  const status = root.querySelector('.topbar-actions > .sync-status');
  let needsRender = true;

  function renderIfVisible() {
    if (needsRender && !root.hidden) {
      render();
      needsRender = false;
    }
  }

  function update() {
    for (const dialog of root.querySelectorAll('dialog[open]')) dialog.close();
    shared.syncDialogScroll(document);
    state[dataField] = store.getModuleData(key);
    shared.setStatus(status, '');
    reset?.();
    needsRender = true;
    renderIfVisible();
  }

  function run(operation) {
    try {
      operation();
    } catch (error) {
      shared.setStatus(status, error.message, 'error');
      document.defaultView.alert(error.message);
    }
  }

  function saveEdit(data, source) {
    const { fileName, importedAt } = store.getModuleMetadata(key);
    try {
      store.replaceModule(key, data, {
        fileName: source ?? fileName ?? '本地编辑',
        isDirty: true,
        importedAt: source ? new Date().toISOString() : importedAt,
      });
    } finally {
      state[dataField] = store.getModuleData(key);
    }
    storageChanged();
  }

  update();
  return { update, show: renderIfVisible, saveEdit, run };
};
