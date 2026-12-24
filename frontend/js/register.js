import { apiFetch } from './api.js';
import { renderNavigation, setFlashMessage } from './auth.js';
import {
  bindFieldErrorClear,
  clearBanner,
  clearFieldErrors,
  setButtonLoading,
  setupPasswordToggles,
  showBanner,
  showFieldErrors,
} from './ui.js';

const form = document.getElementById('register-form');
const bannerEl = document.getElementById('register-banner');
const submitBtn = document.getElementById('register-submit-btn');

renderNavigation('register');
setupPasswordToggles();
bindFieldErrorClear(form);

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearBanner(bannerEl);
  clearFieldErrors(form);

  const payload = {
    name: form.name.value.trim(),
    email: form.email.value.trim(),
    password: form.password.value,
  };

  setButtonLoading(submitBtn, true, 'Mendaftarkan...');

  try {
    await apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuthRedirect: true,
    });

    setFlashMessage('Registrasi berhasil! Silakan login dengan akun baru Anda.', 'success');
    window.location.href = 'login.html';
  } catch (error) {
    if (error.status === 422 && error.body?.errors) {
      showFieldErrors(form, error.body.errors);
    } else {
      showBanner(bannerEl, error.message, 'error');
    }
  } finally {
    setButtonLoading(submitBtn, false);
  }
});
