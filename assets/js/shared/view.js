globalThis.GenshinLog = (() => {
  function bindMobileMenu(menu) {
    const trigger = menu.querySelector('.mobile-more-trigger');

    function setOpen(open) {
      menu.classList.toggle('is-open', open);
      trigger.setAttribute('aria-expanded', String(open));
    }

    menu.ownerDocument.addEventListener('pointerdown', ({ target }) => {
      if (!menu.contains(target)) setOpen(false);
    }, true);
    menu.addEventListener('focusout', ({ relatedTarget }) => {
      if (!menu.contains(relatedTarget)) setOpen(false);
    });
    menu.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menu.classList.contains('is-open')) {
        setOpen(false);
        trigger.focus();
      }
    });

    new ResizeObserver(() => {
      if (!trigger.getClientRects().length) setOpen(false);
    }).observe(trigger);
    trigger.addEventListener('click', () => setOpen(!menu.classList.contains('is-open')));
    menu.querySelector('.mobile-more-panel').addEventListener('click', (event) => {
      if (event.target.closest('button') && menu.classList.contains('is-open')) {
        setOpen(false);
        trigger.focus();
      }
    });
    return () => setOpen(false);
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
    try {
      document.body.appendChild(anchor);
      anchor.click();
    } finally {
      anchor.remove();
      URL.revokeObjectURL(url);
    }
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

  return {
    shared: {
      bindMobileMenu, bindDialogBackdropClose, syncDialogScroll, downloadJsonFile,
      formatLocalDate, formatExportDate, setStatus,
    },
    wish: {},
    precious: {},
    spending: {},
  };
})();
