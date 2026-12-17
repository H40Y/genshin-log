'use strict';

(() => {
  const destination = document.querySelector('#legacy-destination');
  if (location.search !== '?legacy-backup') {
    location.replace(destination.href);
    return;
  }

  const section = document.querySelector('#legacy-backup');
  const button = document.querySelector('#legacy-download');
  const status = document.querySelector('#legacy-status');
  const { module, filename } = section.dataset;
  const entry = new URL(document.currentScript.src);

  function loadScript(path) {
    return new Promise((resolve, reject) => {
      const url = new URL(path, entry);
      url.search = entry.search;
      const script = document.createElement('script');
      script.src = url.href;
      script.async = false;
      script.onload = resolve;
      script.onerror = () => reject(new Error('恢复所需资源未能加载。'));
      document.head.appendChild(script);
    });
  }

  async function openBackup() {
    section.hidden = false;
    try {
      const scripts = ['shared/view.js', module + '/data.js', 'shared/data-io.js', 'shared/store.js'];
      if (module === 'precious') scripts.unshift('version-info.js');
      await Promise.all(scripts.map(loadScript));
      const { shared } = GenshinLog;
      const { data, warnings } = shared.store.getLegacyBackup(module);
      status.textContent = [...warnings, data ? '已找到可导出的旧记录。' : '此位置没有可读取的旧记录。'].join(' ');
      if (data) {
        button.disabled = false;
        button.addEventListener('click', () => {
          try {
            shared.downloadJsonFile(document, data, `${filename}.legacy.${shared.formatExportDate()}.json`);
          } catch (error) {
            status.textContent = error.message;
          }
        });
      }
    } catch (error) {
      status.textContent = `无法读取旧缓存：${error.message}`;
    }
  }

  void openBackup();
})();
