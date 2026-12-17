'use strict';

GenshinLog.shared.bindModuleData = (view, site, { dataField, template, sample, filename, schema, render, reset }) => {
  const { root, state } = view;
  const { store, upload, storageChanged } = site;
  const shared = GenshinLog.shared;
  const key = root.dataset.genshinView;
  const label = shared.dataIO.getModuleLabel(key);
  const document = root.ownerDocument;
  const action = (name) => root.querySelector(`[data-module-action="${name}"]`);
  const exportButtons = root.querySelectorAll('[data-module-action="export"]');
  const status = root.querySelector('.sync-status');
  const fileLabel = root.querySelector('.current-file-label');
  const dirtyIndicator = root.querySelector('.dirty-indicator');
  let needsRender = true;

  function renderIfVisible() {
    if (needsRender && !root.hidden) {
      render();
      needsRender = false;
    }
  }

  function update(replaceData = true) {
    const { loaded, fileName, isDirty } = store.getModuleMetadata(key);
    if (replaceData) {
      for (const dialog of root.querySelectorAll('dialog[open]')) dialog.close();
      shared.syncDialogScroll(document);
      state[dataField] = store.exportModule(key);
      reset?.();
      needsRender = true;
    }
    shared.updateFileLabel(fileLabel, fileName ?? '未加载', loaded, action('upload'), ...exportButtons);
    shared.updateDirtyIndicator(dirtyIndicator, isDirty);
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
    } catch (error) {
      state[dataField] = store.exportModule(key);
      throw error;
    }
    state[dataField] = store.exportModule(key);
    update(false);
    storageChanged();
  }

  action('upload').addEventListener('click', upload);
  action('template').addEventListener('click', () => run(() => {
    shared.downloadJsonFile(document, template(), `${filename}.schema-v${schema}.template.json`);
    shared.setStatus(status, '模块模板已下载。', 'success');
  }));
  for (const button of exportButtons) {
    button.addEventListener('click', () => run(() => {
      const data = store.exportModule(key);
      if (data === null && key === 'wish') throw new Error('当前没有可导出的抽卡记录。');
      shared.downloadJsonFile(document, data ?? template(), `${filename}.${shared.formatExportDate()}.json`);
      try {
        store.markExported(key);
      } catch (error) {
        throw new Error(`当前模块已导出，未能更新导出状态。 ${error.message}`, { cause: error });
      }
      update(false);
      storageChanged();
      shared.setStatus(status, '当前模块已导出。', 'success');
    }));
  }
  action('sample').addEventListener('click', () => run(() => {
    store.replaceModule(key, sample(), { fileName: '内置示例数据', isDirty: false, importedAt: null });
    update();
    storageChanged();
    shared.setStatus(status, '已加载本模块示例数据。', 'success');
  }));
  action('clear').addEventListener('click', () => run(() => {
    if (!document.defaultView.confirm(`确定清空「${label}」的本地数据吗？已下载的 JSON 文件仍可用于恢复。`)) return;
    store.clearModule(key);
    update();
    storageChanged();
    shared.setStatus(status, `已清空「${label}」的本地数据。`, 'success');
  }));
  shared.bindMobileMenu(root);
  update();
  return { update, show: renderIfVisible, saveEdit, run };
};
