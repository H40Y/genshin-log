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
  const source = document.querySelector('#archive-source');
  const dirty = document.querySelector('#archive-dirty');
  const archiveTools = document.querySelector('.archive-tools');
  const importButton = archiveTools.querySelector('#import-archive');
  const exportButton = archiveTools.querySelector('#export-archive');
  const closeMenu = shared.bindMobileMenu(archiveTools.querySelector('.mobile-more-actions'));
  const views = new Map();
  const scrollPositions = new Map();
  let active;

  function storageChanged() {
    const { mode, warnings } = store.getStatus();
    warning.textContent = warnings.join(' ') + (mode === 'memory' ? ' 当前会话内可编辑和导出，请在关闭页面前备份。' : '');
    warning.hidden = !warning.textContent;
    const metadata = io.modules.map((key) => ({ key, ...store.getModuleMetadata(key) }));
    const loaded = metadata.filter((entry) => entry.loaded);
    const first = loaded[0];
    importButton.classList.toggle('is-highlighted', !first);
    exportButton.classList.toggle('is-highlighted', Boolean(first));
    const mixed = loaded.some(({ fileName, importedAt }) => fileName !== first.fileName || importedAt !== first.importedAt);
    source.textContent = `存档来源：${mixed ? '多个来源' : first?.fileName ?? '未加载'}`;
    const changed = metadata.filter(({ isDirty }) => isDirty).map(({ key }) => io.getModuleLabel(key));
    dirty.textContent = changed.length ? `尚未导出：${changed.join('、')}` : '';
  }

  const site = { store, storageChanged };

  function showRoute() {
    const hash = location.hash.slice(1);
    const key = io.modules.includes(hash) ? hash : 'wish';
    if (key === active) return;
    closeMenu();
    if (active) {
      scrollPositions.set(active, viewer.scrollTop);
      views.get(active).hide?.();
      for (const dialog of roots[active].querySelectorAll('dialog[open]')) dialog.close();
      shared.syncDialogScroll(document);
      roots[active].hidden = true;
    }
    active = key;
    roots[key].querySelector('.topbar-actions').prepend(archiveTools);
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

  function archiveReplaced(message) {
    for (const view of views.values()) view.update();
    storageChanged();
    shared.setStatus(status, message, 'success');
  }

  importButton.addEventListener('click', () => input.click());
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    input.value = '';
    if (!file || importButton.disabled) return;
    importButton.disabled = true;
    shared.setStatus(status, '正在读取 JSON…');
    try {
      const imported = store.importFile(await file.text(), file.name, (unloaded) => {
        const names = unloaded.map(io.getModuleLabel).join('、');
        const cleared = names ? `将置空：${names}。\n` : '';
        return confirm(`导入存档将覆盖抽卡记录、贵重资源和氪金历史的数据及未导出修改。\n${cleared}确定继续吗？`);
      });
      if (imported) archiveReplaced('完整存档已加载。');
      else shared.setStatus(status, '已取消导入存档。');
    } catch (error) {
      shared.setStatus(status, `加载失败：${error.message}`, 'error');
      alert(`加载失败：${error.message}`);
    } finally {
      importButton.disabled = false;
    }
  });

  function bindAction(id, action) {
    document.querySelector(id).addEventListener('click', () => {
      try {
        action();
      } catch (error) {
        shared.setStatus(status, error.message, 'error');
      }
    });
  }

  bindAction('#load-archive-sample', () => {
    if (!confirm('加载完整示例将使用内置示例替换抽卡记录、贵重资源和氪金历史的数据及未导出修改。确定继续吗？')) {
      shared.setStatus(status, '已取消加载示例。');
      return;
    }
    store.loadSample();
    archiveReplaced('已加载全站内置示例数据。');
  });

  bindAction('#clear-archive', () => {
    if (!confirm('确定清空抽卡记录、贵重资源和氪金历史的全部数据及未导出修改吗？如需保留，请先导出存档备份。')) {
      shared.setStatus(status, '已取消清空数据。');
      return;
    }
    store.clearArchive();
    archiveReplaced('已清空全部数据。');
  });

  bindAction('#export-archive', () => {
    shared.downloadJsonFile(document, store.exportArchive(), `genshin-log.${shared.formatExportDate()}.json`);
    try {
      store.markExported();
    } catch (error) {
      throw new Error(`完整备份已导出，未能更新导出状态。 ${error.message}`, { cause: error });
    }
    storageChanged();
    shared.setStatus(status, '完整存档已导出。', 'success');
  });
  bindAction('#download-archive-template', () => {
    const { wishData, preciousData, spendingData } = shared;
    const template = io.buildArchive({
      wish: wishData.buildTemplateData(),
      precious: preciousData.buildPreciousTemplateData(),
      spending: spendingData.buildSpendingTemplateData(),
    });
    shared.downloadJsonFile(document, template, 'genshin-log.schema-v1.template.json');
    shared.setStatus(status, '完整模板已下载。', 'success');
  });

  storageChanged();
  showRoute();
})();
