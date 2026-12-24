import { API_BASE_URL, STORAGE_KEYS } from './config.js';
import { showBanner, showToast } from './ui.js';

let isHandlingExpiredSession = false;

export function handleExpiredSession(message = 'Sesi berakhir, silakan login ulang.') {
  localStorage.removeItem(STORAGE_KEYS.TOKEN);
  localStorage.removeItem(STORAGE_KEYS.ROLE);
  localStorage.removeItem(STORAGE_KEYS.USER_NAME);
  localStorage.removeItem(STORAGE_KEYS.USER_ID);

  try {
    sessionStorage.setItem(
      STORAGE_KEYS.FLASH,
      JSON.stringify({ type: 'warning', message })
    );
  } catch {
  }

  const isOnLoginPage = window.location.pathname.endsWith('/login.html') ||
    window.location.pathname === '/login.html';

  if (isOnLoginPage || isHandlingExpiredSession) {
    return;
  }

  isHandlingExpiredSession = true;

  const guardEl = document.getElementById('studio-guard-loading');
  const isGuardActive = Boolean(guardEl && !guardEl.hidden);

  if (isGuardActive) {
    window.location.replace('login.html');
    return;
  }

  const fullMessage = `401 Unauthorized — ${message} Mengalihkan ke halaman login...`;
  showToast(fullMessage, 'warning', 2200);

  const activeBanner = document.getElementById('page-banner') || document.getElementById('studio-banner');
  if (activeBanner) {
    showBanner(activeBanner, fullMessage, 'warning');
  }

  window.setTimeout(() => {
    window.location.href = 'login.html';
  }, 1500);
}

export async function apiFetch(endpoint, options = {}) {
  const {
    skipAuthRedirect = false,
    headers: customHeaders = {},
    ...fetchOptions
  } = options;

  const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
  const headers = {
    Accept: 'application/json',
    ...customHeaders,
  };

  if (fetchOptions.body && !(fetchOptions.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...fetchOptions,
      headers,
    });
  } catch {
    const networkError = new Error(
      'Tidak dapat terhubung ke server API. Pastikan backend Laravel sedang berjalan (php artisan serve) dan konfigurasi CORS mengizinkan origin frontend ini.'
    );
    networkError.status = 0;
    networkError.body = null;
    throw networkError;
  }

  if (response.status === 401) {
    const errorBody = await response.json().catch(() => null);
    if (!skipAuthRedirect) {
      handleExpiredSession('Sesi berakhir, silakan login ulang.');
      const expiredError = new Error('Sesi berakhir, silakan login ulang.');
      expiredError.status = 401;
      expiredError.body = errorBody;
      throw expiredError;
    }

    const authError = new Error(errorBody?.message || 'Email atau password tidak valid.');
    authError.status = 401;
    authError.body = errorBody;
    throw authError;
  }

  if (response.status === 204) {
    return null;
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    const error = new Error(
      errorBody?.message || `Terjadi kesalahan pada server (${response.status}).`
    );
    error.status = response.status;
    error.body = errorBody;
    throw error;
  }

  return response.json();
}
