globalThis.GenshinLog = (() => {
  const mobileBreakpoint = '(max-width: 760px)';
  const menuDocuments = new WeakMap();

  function setMenuOpen(menu, open) {
    menu.classList.toggle('is-open', open);
    menu.querySelector('.mobile-more-trigger')?.setAttribute('aria-expanded', String(open));
  }

  function bindMobileMenu(root, { mobileExport, exportButton } = {}) {
    const document = root.ownerDocument;
    const menu = root.querySelector('.mobile-more-actions');
    let controls = menuDocuments.get(document);
    if (!controls) {
      const media = document.defaultView.matchMedia(mobileBreakpoint);
      const menus = new Set();
      const closeOutside = ({ target }) => {
        if (media.matches) {
          for (const item of menus) if (!item.contains(target)) setMenuOpen(item, false);
        }
      };
      media.addEventListener('change', () => {
        for (const item of menus) setMenuOpen(item, !media.matches);
      });
      document.addEventListener('pointerdown', closeOutside, true);
      document.addEventListener('click', closeOutside, true);
      document.addEventListener('keydown', (event) => {
        if (media.matches && event.key === 'Escape') {
          for (const item of menus) setMenuOpen(item, false);
        }
      });
      controls = { media, menus };
      menuDocuments.set(document, controls);
    }

    const { media, menus } = controls;
    menus.add(menu);
    setMenuOpen(menu, !media.matches);
    menu.querySelector('.mobile-more-trigger')?.addEventListener('click', () => {
      if (!media.matches) return;
      const open = !menu.classList.contains('is-open');
      for (const item of menus) setMenuOpen(item, item === menu && open);
    });
    menu.querySelectorAll('.mobile-more-panel button').forEach((button) => {
      button.addEventListener('click', () => {
        if (media.matches) setMenuOpen(menu, false);
      });
    });
    mobileExport?.addEventListener('click', () => exportButton?.click());
  }

  function syncDialogScroll(document) {
    const anyOpen = Boolean(document.querySelector('[data-genshin-view] dialog[open]'));
    document.documentElement.classList.toggle('dialog-open', anyOpen);
    document.body.classList.toggle('dialog-open', anyOpen);
  }

  function bindDialogBackdropClose(dialog, onClose) {
    let backdropPointerId = null;

    function isBackdropPointer(event) {
      if (event.target !== dialog) return false;
      const rect = dialog.getBoundingClientRect();
      return event.clientX < rect.left || event.clientX > rect.right
        || event.clientY < rect.top || event.clientY > rect.bottom;
    }

    dialog?.addEventListener('pointerdown', (event) => {
      backdropPointerId = isBackdropPointer(event) ? event.pointerId : null;
    });
    dialog?.addEventListener('pointerup', (event) => {
      const shouldClose = backdropPointerId === event.pointerId && isBackdropPointer(event);
      backdropPointerId = null;
      if (shouldClose) onClose();
    });
    dialog?.addEventListener('pointercancel', () => { backdropPointerId = null; });
    dialog?.addEventListener('close', () => { backdropPointerId = null; });
  }

  function downloadJsonFile(document, data, filename) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  function formatLocalDate(date, { shortYear = false, separator = '-' } = {}) {
    const year = String(date.getFullYear());
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return [shortYear ? year.slice(-2) : year, month, day].join(separator);
  }

  function formatExportDate(date = new Date()) {
    return formatLocalDate(date, { shortYear: true, separator: '' });
  }

  function setStatus(node, message, type = 'muted') {
    if (!node) return;
    node.textContent = message;
    node.dataset.type = type;
  }

  function updateFileLabel(node, fileName, hasData, upload, ...exports) {
    if (node) node.textContent = `当前数据：${fileName}`;
    upload?.classList.toggle('is-highlighted', !hasData);
    for (const button of exports) button?.classList.toggle('is-highlighted', hasData);
  }

  function updateDirtyIndicator(node, dirty) {
    if (node) node.hidden = !dirty;
  }

  return {
    shared: {
      bindMobileMenu, bindDialogBackdropClose, syncDialogScroll, downloadJsonFile,
      formatLocalDate, formatExportDate, setStatus, updateFileLabel, updateDirtyIndicator,
    },
    wish: {},
    precious: {},
    spending: {},
  };
})();
