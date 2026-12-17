'use strict';

(() => {
  if (location.search !== '?legacy-backup') return;
  const section = document.querySelector('#legacy-backup');
  const button = document.querySelector('#legacy-download');
  const status = document.querySelector('#legacy-status');
  const { module, filename } = section.dataset;
  const { shared } = GenshinLog;
  section.hidden = false;
  try {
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
})();
