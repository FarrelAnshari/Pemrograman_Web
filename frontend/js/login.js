import { apiFetch } from './api.js';
import {
  consumeFlashMessage,
  renderNavigation,
  setFlashMessage,
  setSession,
} from './auth.js';
import {
  bindFieldErrorClear,
  clearBanner,
  clearFieldErrors,
  setButtonLoading,
  setupPasswordToggles,
  showBanner,
  showFieldErrors,
} from './ui.js';

const form = document.getElementById('login-form');
const bannerEl = document.getElementById('login-banner');
const submitBtn = document.getElementById('login-submit-btn');

renderNavigation('login');
setupPasswordToggles();
bindFieldErrorClear(form);

const flash = consumeFlashMessage();
if (flash?.message) {
  showBanner(bannerEl, flash.message, flash.type || 'info');
}

document.querySelectorAll('[data-fill-email]').forEach((btn) => {
  btn.addEventListener('click', () => {
    clearBanner(bannerEl);
    clearFieldErrors(form);
    form.email.value = btn.getAttribute('data-fill-email') || '';
    form.password.value = btn.getAttribute('data-fill-password') || '';
    form.querySelector('button[type="submit"]')?.focus();
  });
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearBanner(bannerEl);
  clearFieldErrors(form);

  const email = form.email.value.trim();
  const password = form.password.value;

  setButtonLoading(submitBtn, true, 'Memproses...');

  try {
    const result = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
      skipAuthRedirect: true,
    });

    if (!result?.token || !result?.user) {
      throw new Error('Respons login tidak berisi token yang valid.');
    }

    setSession(result.token, result.user);
    setFlashMessage(
      `Selamat datang, ${result.user.name}! Anda login sebagai role ${result.user.role}.`,
      'success'
    );
    window.location.href = 'index.html';
  } catch (error) {
    if (error.status === 422 && error.body?.errors) {
      showFieldErrors(form, error.body.errors);
    } else if (error.status === 401) {
      showBanner(bannerEl, error.body?.message || 'Email atau password salah.', 'error');
      form.password.focus();
    } else {
      showBanner(bannerEl, error.message, 'error');
    }
  } finally {
    setButtonLoading(submitBtn, false);
  }
});
