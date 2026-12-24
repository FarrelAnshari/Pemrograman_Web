
const envBaseUrl =
  typeof import.meta !== 'undefined' &&
    import.meta.env &&
    typeof import.meta.env.VITE_API_BASE_URL === 'string' &&
    import.meta.env.VITE_API_BASE_URL.trim() !== ''
    ? import.meta.env.VITE_API_BASE_URL.trim()
    : 'http://127.0.0.1:8000/api';

export const API_BASE_URL = envBaseUrl.replace(/\/+$/, '');

export const STORAGE_KEYS = {
  TOKEN: 'token',
  ROLE: 'userRole',
  USER_NAME: 'userName',
  USER_ID: 'userId',
  FLASH: 'flipplay_flash',
};
