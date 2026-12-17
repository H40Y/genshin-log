'use strict';

(() => {
  const { shared } = GenshinLog;
  const io = shared.dataIO;
  const store = shared.store.createStore();
  const viewer = document.querySelector('.viewer-shell');
  const tabs = [...document.querySelectorAll('.sidebar-tab')];
  const roots = Object.fromEntries([...viewer.querySelectorAll('[data-genshin-view]')]
    .map((root) => [root.dataset.genshinView, root]));
  const sidebar = document.querySelector('#sidebar');
  const toggle = document.querySelector('#sidebar-toggle');
  const input = document.querySelector('#archive-upload');
  const status = document.querySelector('#archive-status');
  const warning = document.querySelector('#cache-warning');
  const legacyLinks = document.querySelector('#legacy-links');
  const views = new Map();
  const scrollPositions = new Map();
  let active;

  function storageChanged() {
    const { mode, warnings } = store.getStatus();
    warning.textContent = warnings.join(' ') + (mode === 'memory' ? ' 当前会话内可编辑和导出，请在关闭页面前备份。' : '');
    warning.hidden = !warning.textContent;
    legacyLinks.hidden = location.protocol !== 'file:' && !warnings.length;
  }

  const site = { store, storageChanged, upload: () => input.click() };

  function showRoute() {
    const hash = location.hash.slice(1);
    const key = io.modules.includes(hash) ? hash : 'wish';
    if (key === active) return;
    if (active) {
      scrollPositions.set(active, viewer.scrollTop);
      views.get(active).hide?.();
      for (const dialog of roots[active].querySelectorAll('dialog[open]')) dialog.close();
      shared.syncDialogScroll(document);
      roots[active].hidden = true;
    }
    active = key;
    roots[key].hidden = false;
    if (!views.has(key)) views.set(key, GenshinLog[key].mount(roots[key], site));
    views.get(key).show();
    viewer.scrollTop = scrollPositions.get(key) ?? 0;
    for (const tab of tabs) {
      const selected = tab.hash === `#${key}`;
      tab.classList.toggle('is-active', selected);
      if (selected) tab.setAttribute('aria-current', 'page');
      else tab.removeAttribute('aria-current');
    }
  }

  addEventListener('hashchange', showRoute);
  history.scrollRestoration = 'manual';
  toggle.addEventListener('click', () => {
    const collapsed = sidebar.classList.toggle('is-collapsed');
    toggle.textContent = collapsed ? '⇥' : '⇤';
    toggle.setAttribute('aria-expanded', String(!collapsed));
    toggle.setAttribute('aria-label', collapsed ? '展开侧边栏' : '折叠侧边栏');
  });

  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    input.value = '';
    if (!file || input.disabled) return;
    input.disabled = true;
    shared.setStatus(status, '正在读取 JSON…');
    try {
      const result = store.importFile(await file.text(), file.name, () => confirm(
        '导入完整存档将替换抽卡记录、贵重资源和氪金历史的当前数据及未导出修改。存档中未加载的模块也会被清空。确定继续吗？',
      ));
      if (!result) {
        shared.setStatus(status, '已取消导入完整存档。');
        return;
      }
      const keys = result.kind === 'archive' ? io.modules : [result.key];
      for (const key of keys) views.get(key)?.update();
      if (result.kind === 'module' && result.key !== active) {
        location.hash = result.key;
        showRoute();
      }
      storageChanged();
      shared.setStatus(status, result.kind === 'archive' ? '完整存档已加载。' : `「${io.getModuleLabel(result.key)}」已加载。`, 'success');
    } catch (error) {
      shared.setStatus(status, `加载失败：${error.message}`, 'error');
      alert(`加载失败：${error.message}`);
    } finally {
      input.disabled = false;
    }
  });

  function bindDownload(id, download) {
    document.querySelector(id).addEventListener('click', () => {
      try {
        shared.setStatus(status, download(), 'success');
      } catch (error) {
        shared.setStatus(status, error.message, 'error');
      }
    });
  }

  bindDownload('#export-archive', () => {
    shared.downloadJsonFile(document, store.exportArchive(), `genshin-log.${shared.formatExportDate()}.json`);
    try {
      store.markExported();
    } catch (error) {
      throw new Error(`完整备份已导出，未能更新导出状态。 ${error.message}`, { cause: error });
    }
    for (const view of views.values()) view.update(false);
    storageChanged();
    return '完整存档已导出。';
  });
  bindDownload('#download-archive-template', () => {
    const { wishData, preciousData, spendingData } = shared;
    const template = io.buildArchive({
      wish: wishData.buildTemplateData(),
      precious: preciousData.buildPreciousTemplateData(),
      spending: spendingData.buildSpendingTemplateData(),
    });
    shared.downloadJsonFile(document, template, 'genshin-log.schema-v1.template.json');
    return '完整模板已下载。';
  });

  storageChanged();
  showRoute();
})();
