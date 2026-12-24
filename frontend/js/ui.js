export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function sanitizeUrl(url) {
  if (typeof url !== 'string' || url.trim() === '') return '';
  try {
    const parsed = new URL(url, window.location.origin);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
    return '';
  } catch {
    return '';
  }
}

export function showBanner(container, message, type = 'info') {
  if (!container) return;
  const safeType = ['info', 'success', 'warning', 'error'].includes(type) ? type : 'info';
  container.hidden = false;
  container.className = `banner banner--${safeType}`;
  container.setAttribute('role', safeType === 'error' ? 'alert' : 'status');
  container.innerHTML = `<span class="banner__text">${escapeHtml(message)}</span>`;
}

export function clearBanner(container) {
  if (!container) return;
  container.hidden = true;
  container.className = 'banner';
  container.innerHTML = '';
}

function getToastRegion() {
  let region = document.getElementById('toast-region');
  if (!region) {
    region = document.createElement('div');
    region.id = 'toast-region';
    region.className = 'toast-region';
    region.setAttribute('aria-live', 'polite');
    region.setAttribute('aria-atomic', 'true');
    document.body.appendChild(region);
  }
  return region;
}

export function showToast(message, type = 'info', durationMs = 3600) {
  const safeType = ['info', 'success', 'warning', 'error'].includes(type) ? type : 'info';
  const region = getToastRegion();
  const toast = document.createElement('div');
  toast.className = `toast toast--${safeType}`;
  toast.textContent = message;
  region.appendChild(toast);

  window.setTimeout(() => {
    toast.classList.add('toast--leaving');
    window.setTimeout(() => toast.remove(), 220);
  }, durationMs);
}

export function setButtonLoading(button, isLoading, loadingText = 'Memproses...') {
  if (!button) return;
  if (isLoading) {
    if (!button.dataset.originalText) {
      button.dataset.originalText = button.textContent.trim();
    }
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    button.textContent = loadingText;
  } else {
    button.disabled = false;
    button.removeAttribute('aria-busy');
    if (button.dataset.originalText) {
      button.textContent = button.dataset.originalText;
    }
  }
}

function linkFieldError(control, errorId, shown) {
  if (!control || !errorId) return;
  const ids = (control.getAttribute('aria-describedby') || '')
    .split(/\s+/)
    .filter((id) => id && id !== errorId);
  if (shown) ids.push(errorId);
  if (ids.length > 0) {
    control.setAttribute('aria-describedby', ids.join(' '));
  } else {
    control.removeAttribute('aria-describedby');
  }
}

export function clearFieldErrors(form) {
  if (!form) return;
  form.querySelectorAll('[id^="error-"]').forEach((el) => {
    el.textContent = '';
    el.hidden = true;
  });
  form.querySelectorAll('[aria-invalid="true"]').forEach((control) => {
    control.setAttribute('aria-invalid', 'false');
    const errorId = `error-${control.name || control.id}`;
    linkFieldError(control, errorId, false);
  });
}

export function showFieldErrors(form, errors) {
  if (!form || !errors || typeof errors !== 'object') return;
  let firstInvalidControl = null;

  Object.entries(errors).forEach(([field, messages]) => {
    const message = Array.isArray(messages) ? messages[0] : String(messages);
    const errorId = `error-${field}`;
    const errorEl = form.querySelector(`#${CSS.escape(errorId)}`);
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.hidden = false;
    }

    const control = form.querySelector(`[name="${CSS.escape(field)}"]`);
    if (control) {
      control.setAttribute('aria-invalid', 'true');
      linkFieldError(control, errorId, true);
      if (!firstInvalidControl && !control.closest('[hidden]')) {
        firstInvalidControl = control;
      }
    }
  });

  if (firstInvalidControl) {
    firstInvalidControl.focus();
  }
}

export function bindFieldErrorClear(form) {
  if (!form) return;
  const clearSingle = (event) => {
    const control = event.target;
    if (!control || !control.matches?.('input, select, textarea')) return;
    const fieldName = control.name || control.id;
    if (!fieldName) return;
    const errorId = `error-${fieldName}`;
    const errorEl = form.querySelector(`#${CSS.escape(errorId)}`);
    if (errorEl && errorEl.textContent !== '') {
      errorEl.textContent = '';
      errorEl.hidden = true;
    }
    if (control.getAttribute('aria-invalid') === 'true') {
      control.setAttribute('aria-invalid', 'false');
      linkFieldError(control, errorId, false);
    }
  };

  form.addEventListener('input', clearSingle);
  form.addEventListener('change', clearSingle);
}

export function setupPasswordToggles(root = document) {
  root.querySelectorAll('[data-toggle-password]').forEach((button) => {
    button.addEventListener('click', () => {
      const targetId = button.getAttribute('data-toggle-password');
      const input = document.getElementById(targetId);
      if (!input) return;
      const showing = input.type === 'text';
      input.type = showing ? 'password' : 'text';
      button.setAttribute('aria-pressed', showing ? 'false' : 'true');
      button.textContent = showing ? 'Tampilkan' : 'Sembunyikan';
      button.setAttribute('aria-label', showing ? 'Tampilkan password' : 'Sembunyikan password');
    });
  });
}

function ensureConfirmDialog() {
  let dialog = document.getElementById('confirm-dialog');
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = 'confirm-dialog';
    dialog.className = 'modal-dialog';
    dialog.setAttribute('aria-labelledby', 'confirm-dialog-title');
    dialog.innerHTML = `
      <h2 id="confirm-dialog-title" class="modal-dialog__title">Konfirmasi tindakan</h2>
      <p id="confirm-dialog-message" class="modal-dialog__body"></p>
      <form method="dialog" class="modal-dialog__actions">
        <button type="submit" value="cancel" class="btn btn--secondary" autofocus>Batal</button>
        <button type="submit" value="confirm" class="btn btn--danger">Hapus</button>
      </form>
    `;
    document.body.appendChild(dialog);
  }
  return dialog;
}

export function openConfirmDialog({
  title = 'Konfirmasi Hapus',
  message = 'Apakah Anda yakin ingin melanjutkan? Tindakan ini tidak dapat dibatalkan.',
  confirmLabel = 'Hapus',
  cancelLabel = 'Batal',
} = {}) {
  const dialog = ensureConfirmDialog();
  const titleEl = dialog.querySelector('#confirm-dialog-title');
  const messageEl = dialog.querySelector('#confirm-dialog-message');
  const cancelBtn = dialog.querySelector('button[value="cancel"]');
  const confirmBtn = dialog.querySelector('button[value="confirm"]');

  titleEl.textContent = title;
  messageEl.textContent = message;
  cancelBtn.textContent = cancelLabel;
  confirmBtn.textContent = confirmLabel;

  return new Promise((resolve) => {
    const onClose = () => {
      const confirmed = dialog.returnValue === 'confirm';
      dialog.returnValue = '';
      dialog.removeEventListener('close', onClose);
      resolve(confirmed);
    };
    dialog.addEventListener('close', onClose);
    dialog.showModal();
  });
}
