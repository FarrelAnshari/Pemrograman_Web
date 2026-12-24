import { STORAGE_KEYS } from './config.js';
import { apiFetch } from './api.js';
import { escapeHtml, setButtonLoading } from './ui.js';

export function getToken() {
  return localStorage.getItem(STORAGE_KEYS.TOKEN);
}

export function getRole() {
  return localStorage.getItem(STORAGE_KEYS.ROLE);
}

export function getUserName() {
  return localStorage.getItem(STORAGE_KEYS.USER_NAME) || '';
}

export function getUserId() {
  return localStorage.getItem(STORAGE_KEYS.USER_ID);
}

export function isLoggedIn() {
  return Boolean(getToken());
}

export function setSession(token, user) {
  localStorage.setItem(STORAGE_KEYS.TOKEN, token);
  if (user) {
    if (user.role) localStorage.setItem(STORAGE_KEYS.ROLE, user.role);
    if (user.name) localStorage.setItem(STORAGE_KEYS.USER_NAME, user.name);
    if (user.id !== undefined && user.id !== null) {
      localStorage.setItem(STORAGE_KEYS.USER_ID, String(user.id));
    }
  }
}

export function clearSession() {
  localStorage.removeItem(STORAGE_KEYS.TOKEN);
  localStorage.removeItem(STORAGE_KEYS.ROLE);
  localStorage.removeItem(STORAGE_KEYS.USER_NAME);
  localStorage.removeItem(STORAGE_KEYS.USER_ID);
}

export function setFlashMessage(message, type = 'info') {
  try {
    sessionStorage.setItem(STORAGE_KEYS.FLASH, JSON.stringify({ type, message }));
  } catch {
  }
}

export function consumeFlashMessage() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEYS.FLASH);
    if (!raw) return null;
    sessionStorage.removeItem(STORAGE_KEYS.FLASH);
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function logout(buttonEl = null) {
  setButtonLoading(buttonEl, true, 'Keluar...');
  try {
    await apiFetch('/auth/logout', {
      method: 'POST',
      skipAuthRedirect: true,
    });
  } catch {
  } finally {
    clearSession();
    setFlashMessage('Anda telah berhasil logout.', 'info');
    window.location.href = 'login.html';
  }
}

export function renderNavigation(activePage = 'catalog') {
  const token = getToken();
  const role = getRole();
  const name = getUserName();

  const creatorMenuEl = document.getElementById('creator-studio-menu');
  if (creatorMenuEl) {
    const canManageStudio = Boolean(token) && (role === 'creator' || role === 'admin');
    creatorMenuEl.hidden = !canManageStudio;
    if (activePage === 'studio') {
      creatorMenuEl.setAttribute('aria-current', 'page');
      creatorMenuEl.classList.add('nav-link--active');
    } else {
      creatorMenuEl.removeAttribute('aria-current');
      creatorMenuEl.classList.remove('nav-link--active');
    }
  }

  const catalogLinkEl = document.getElementById('catalog-menu');
  if (catalogLinkEl) {
    if (activePage === 'catalog') {
      catalogLinkEl.setAttribute('aria-current', 'page');
      catalogLinkEl.classList.add('nav-link--active');
    } else {
      catalogLinkEl.removeAttribute('aria-current');
      catalogLinkEl.classList.remove('nav-link--active');
    }
  }

  const vibeLinkEl = document.getElementById('vibe-menu');
  if (vibeLinkEl) {
    if (activePage === 'vibe') {
      vibeLinkEl.setAttribute('aria-current', 'page');
      vibeLinkEl.classList.add('nav-link--active');
    } else {
      vibeLinkEl.removeAttribute('aria-current');
      vibeLinkEl.classList.remove('nav-link--active');
    }
  }

  const authActionsEl = document.getElementById('auth-actions');
  if (!authActionsEl) return;

  if (!token) {
    authActionsEl.innerHTML = `
      <a href="login.html" class="btn btn--ghost ${activePage === 'login' ? 'btn--current' : ''}">Masuk</a>
      <a href="register.html" class="btn btn--primary ${activePage === 'register' ? 'btn--current' : ''}">Daftar</a>
    `;
    return;
  }

  const displayRole = role ? role.toLowerCase() : 'user';
  const roleClass = displayRole === 'creator' || displayRole === 'admin'
    ? 'role-badge--creator'
    : 'role-badge--user';

  authActionsEl.innerHTML = `
    <div class="nav-user">
      <span class="nav-user__name">${escapeHtml(name || 'Pengguna')}</span>
      <span class="role-badge ${roleClass}">${escapeHtml(displayRole)}</span>
    </div>
    <button type="button" id="logout-btn" class="btn btn--secondary btn--sm">Logout</button>
  `;

  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => logout(logoutBtn));
  }
}


export async function requireRole(allowedRoles = ['creator', 'admin']) {
  const token = getToken();
  const role = getRole();

  if (!token) {
    setFlashMessage('Silakan login terlebih dahulu untuk mengakses Creator Studio.', 'warning');
    window.location.replace('login.html');
    return null;
  }

  if (!allowedRoles.includes(role)) {
    setFlashMessage('Akses ditolak. Halaman Creator Studio hanya dapat diakses oleh role creator.', 'error');
    window.location.replace('login.html');
    return null;
  }

  const storedUserId = getUserId();

  try {
    const result = await apiFetch('/auth/me');
    const verifiedUser = result?.user;

    if (
      storedUserId &&
      verifiedUser?.id !== undefined &&
      String(verifiedUser.id) !== String(storedUserId)
    ) {
      clearSession();
      setFlashMessage(
        'Terdeteksi ketidaksesuaian token dengan akun yang login di browser ini. Demi keamanan, sesi direset — silakan login ulang.',
        'error'
      );
      window.location.replace('login.html');
      return null;
    }

    if (!verifiedUser || !allowedRoles.includes(verifiedUser.role)) {
      clearSession();
      setFlashMessage('Akses ditolak (403). Akun Anda tidak memiliki izin untuk Creator Studio.', 'error');
      window.location.replace('login.html');
      return null;
    }

    setSession(token, verifiedUser);
    return verifiedUser;
  } catch (error) {
    if (error.status === 401) {
      return null;
    }
    if (error.status === 403) {
      setFlashMessage('Akses ditolak (403). Anda tidak memiliki izin untuk halaman ini.', 'error');
      window.location.replace('login.html');
      return null;
    }
    throw error;
  }
}
