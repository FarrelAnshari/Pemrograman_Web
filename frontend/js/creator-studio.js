import { apiFetch } from './api.js';
import { renderNavigation, requireRole } from './auth.js';
import {
  bindFieldErrorClear,
  clearBanner,
  clearFieldErrors,
  escapeHtml,
  openConfirmDialog,
  sanitizeUrl,
  setButtonLoading,
  showBanner,
  showFieldErrors,
  showToast,
} from './ui.js';

const guardLoadingEl = document.getElementById('studio-guard-loading');
const studioAppEl = document.getElementById('studio-app');
const bannerEl = document.getElementById('studio-banner');
const checkSessionBtn = document.getElementById('studio-check-session-btn');
const refreshBtn = document.getElementById('studio-refresh-btn');
const listStatusEl = document.getElementById('studio-list-status');
const listEl = document.getElementById('studio-media-list');
const paginationEl = document.getElementById('studio-pagination');

const form = document.getElementById('media-form');
const formTitleEl = document.getElementById('media-form-title');
const submitBtn = document.getElementById('media-submit-btn');
const cancelEditBtn = document.getElementById('cancel-edit-btn');
const typeSelect = document.getElementById('type');
const animeFieldsEl = document.getElementById('anime-fields');
const mangaFieldsEl = document.getElementById('manga-fields');
const thumbnailInput = document.getElementById('thumbnail');
const previewBoxEl = document.getElementById('thumbnail-preview');
const previewImgEl = document.getElementById('thumbnail-preview-img');
const previewCaptionEl = document.getElementById('thumbnail-preview-caption');
const statTotalEl = document.getElementById('stat-total');
const statAnimeEl = document.getElementById('stat-anime');
const statMangaEl = document.getElementById('stat-manga');
const statCoveredEl = document.getElementById('stat-covered');

let editingId = null;
let currentPage = 1;
let currentItems = [];
let previewObjectUrl = null;

function revokeObjectUrl() {
  if (previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = null;
  }
}

function setPreviewImage(url, caption) {
  const safeUrl = url && url.startsWith('blob:') ? url : sanitizeUrl(url);
  if (!safeUrl) {
    previewBoxEl.hidden = true;
    previewImgEl.removeAttribute('src');
    return;
  }
  previewImgEl.src = safeUrl;
  previewCaptionEl.textContent = caption;
  previewBoxEl.hidden = false;
}

function toggleTypeFields() {
  const isManga = typeSelect.value === 'manga';
  animeFieldsEl.hidden = isManga;
  mangaFieldsEl.hidden = !isManga;
}

function resetFormMode() {
  editingId = null;
  form.reset();
  form.is_available.checked = true;
  form.has_sub_indo.checked = true;
  typeSelect.value = 'anime';
  toggleTypeFields();
  clearFieldErrors(form);
  revokeObjectUrl();
  setPreviewImage('', '');
  formTitleEl.textContent = 'Tambah Media Baru';
  submitBtn.dataset.originalText = 'Simpan Media';
  submitBtn.textContent = 'Simpan Media';
  cancelEditBtn.hidden = true;
}

function enterEditMode(media) {
  editingId = media.id;
  clearFieldErrors(form);
  clearBanner(bannerEl);
  revokeObjectUrl();

  form.code.value = media.code || '';
  form.title.value = media.title || '';
  form.type.value = media.type === 'manga' ? 'manga' : 'anime';
  form.genre.value = media.genre || '';
  form.rating.value = media.rating ?? '';
  form.synopsis.value = media.synopsis || '';
  form.is_available.checked = Boolean(media.is_available);

  toggleTypeFields();

  if (media.type === 'manga') {
    form.total_chapters.value = media.total_chapters ?? '';
    form.author.value = media.author || '';
    form.is_colored.checked = Boolean(media.is_colored);
    form.is_completed.checked = Boolean(media.is_completed);
  } else {
    form.total_episodes.value = media.total_episodes ?? '';
    form.studio.value = media.studio || '';
    form.resolution.value = media.resolution || '';
    form.has_sub_indo.checked = Boolean(media.has_sub_indo);
  }

  thumbnailInput.value = '';
  if (media.file_url) {
    setPreviewImage(media.file_url, 'Cover tersimpan saat ini (biarkan kosong jika tidak diganti)');
  } else {
    setPreviewImage('', '');
  }

  formTitleEl.textContent = `Edit Media #${media.id}: ${media.title}`;
  submitBtn.dataset.originalText = 'Simpan Perubahan';
  submitBtn.textContent = 'Simpan Perubahan';
  cancelEditBtn.hidden = false;
  form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  form.title.focus();
}

function buildMediaFormData() {
  const formData = new FormData();
  const isManga = form.type.value === 'manga';

  formData.append('code', form.code.value.trim());
  formData.append('title', form.title.value.trim());
  formData.append('type', form.type.value);
  formData.append('genre', form.genre.value.trim());
  formData.append('rating', form.rating.value.trim());
  formData.append('synopsis', form.synopsis.value.trim());
  formData.append('is_available', form.is_available.checked ? 'true' : 'false');

  if (isManga) {
    formData.append('total_chapters', form.total_chapters.value.trim());
    formData.append('author', form.author.value.trim());
    formData.append('is_colored', form.is_colored.checked ? 'true' : 'false');
    formData.append('is_completed', form.is_completed.checked ? 'true' : 'false');
  } else {
    formData.append('total_episodes', form.total_episodes.value.trim());
    formData.append('studio', form.studio.value.trim());
    formData.append('resolution', form.resolution.value.trim());
    formData.append('has_sub_indo', form.has_sub_indo.checked ? 'true' : 'false');
  }

  const selectedFile = thumbnailInput.files?.[0];
  if (selectedFile) {
    formData.append('thumbnail', selectedFile);
  }

  if (editingId !== null) {
    formData.append('_method', 'PATCH');
  }

  return formData;
}

function renderLoading(message) {
  listStatusEl.hidden = false;
  listStatusEl.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>${escapeHtml(message)}</span>`;
}

function renderStudioItem(media) {
  const safeTitle = escapeHtml(media.title);
  const safeCode = escapeHtml(media.code);
  const safeType = media.type === 'manga' ? 'manga' : 'anime';
  const safeGenre = escapeHtml(media.genre);
  const safeFileUrl = sanitizeUrl(media.file_url);
  const ratingText = Number.isFinite(Number(media.rating)) ? Number(media.rating).toFixed(2) : '-';

  const thumbHtml = safeFileUrl
    ? `<img src="${escapeHtml(safeFileUrl)}" alt="Cover ${safeTitle}" data-fallback-title="${safeTitle}">`
    : `<div class="media-card__placeholder">Tanpa cover</div>`;

  const fileLinkHtml = safeFileUrl
    ? `<a href="${escapeHtml(safeFileUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn--ghost btn--sm">Buka File</a>`
    : '';

  return `
    <article class="studio-item">
      <div class="studio-item__thumb">${thumbHtml}</div>
      <div class="studio-item__content">
        <div class="media-card__top">
          <span class="type-badge type-badge--${safeType}">${escapeHtml(safeType)}</span>
          <span class="rating-pill">★ ${escapeHtml(ratingText)}</span>
        </div>
        <h3 class="studio-item__title">${safeTitle}</h3>
        <div class="studio-item__meta">${safeCode} • ${safeGenre}</div>
        <div class="studio-item__actions">
          <button type="button" class="btn btn--secondary btn--sm" data-edit-id="${escapeHtml(media.id)}">Edit</button>
          <button type="button" class="btn btn--danger btn--sm" data-delete-id="${escapeHtml(media.id)}" data-delete-title="${safeTitle}">Hapus</button>
          ${fileLinkHtml}
        </div>
      </div>
    </article>
  `;
}

function attachThumbFallbacks() {
  listEl.querySelectorAll('img[data-fallback-title]').forEach((img) => {
    img.addEventListener(
      'error',
      () => {
        const fallback = document.createElement('div');
        fallback.className = 'media-card__placeholder';
        fallback.textContent = 'Gagal dimuat';
        img.replaceWith(fallback);
      },
      { once: true }
    );
  });
}

function renderPagination(meta) {
  paginationEl.innerHTML = '';
  if (!meta || !meta.last_page || meta.last_page <= 1) return;

  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'btn btn--secondary btn--sm';
  prevBtn.textContent = 'Sebelumnya';
  prevBtn.disabled = meta.current_page <= 1;
  prevBtn.addEventListener('click', () => loadStudioMedia(meta.current_page - 1));

  const info = document.createElement('span');
  info.className = 'pagination__info';
  info.textContent = `Halaman ${meta.current_page} dari ${meta.last_page}`;

  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'btn btn--secondary btn--sm';
  nextBtn.textContent = 'Berikutnya';
  nextBtn.disabled = meta.current_page >= meta.last_page;
  nextBtn.addEventListener('click', () => loadStudioMedia(meta.current_page + 1));

  paginationEl.append(prevBtn, info, nextBtn);
}

async function loadStudioMedia(page = 1) {
  currentPage = page;
  renderLoading('Memuat daftar media Creator Studio...');
  listEl.innerHTML = '';
  paginationEl.innerHTML = '';

  try {
    const result = await apiFetch(`/creator-studio/media?page=${encodeURIComponent(page)}&per_page=10`);
    const items = Array.isArray(result?.data) ? result.data : [];
    currentItems = items;

    if (items.length === 0) {
      listStatusEl.hidden = false;
      listStatusEl.textContent = 'Belum ada media. Gunakan form di samping untuk menambahkan media baru.';
      return;
    }

    listStatusEl.hidden = true;
    listEl.innerHTML = items.map(renderStudioItem).join('');
    attachThumbFallbacks();
    renderPagination(result?.meta);
    if (statTotalEl) statTotalEl.textContent = String(result?.meta?.total ?? items.length);
    if (statAnimeEl) statAnimeEl.textContent = String(items.filter((i) => i.type === 'anime').length);
    if (statMangaEl) statMangaEl.textContent = String(items.filter((i) => i.type === 'manga').length);
    if (statCoveredEl) statCoveredEl.textContent = String(items.filter((i) => Boolean(i.file_url)).length);
  } catch (error) {
    if (error.status === 401) return;
    if (error.status === 403) {
      listStatusEl.hidden = false;
      listStatusEl.textContent = 'Akses ditolak (403): Akun ini tidak memiliki izin Creator Studio.';
      showBanner(bannerEl, 'Akses ditolak (403). Hanya role creator yang dapat mengelola media.', 'error');
      return;
    }
    listStatusEl.hidden = false;
    listStatusEl.textContent = `Gagal memuat media: ${error.message}`;
    showBanner(bannerEl, error.message, 'error');
  }
}

async function handleDelete(mediaId, mediaTitle, buttonEl) {
  const confirmed = await openConfirmDialog({
    title: 'Hapus Media?',
    message: `Yakin ingin menghapus "${mediaTitle}" beserta file gambarnya? Tindakan ini tidak dapat dibatalkan.`,
    confirmLabel: 'Hapus Media',
    cancelLabel: 'Batal',
  });
  if (!confirmed) return;

  setButtonLoading(buttonEl, true, 'Menghapus...');
  clearBanner(bannerEl);

  try {
    await apiFetch(`/creator-studio/media/${encodeURIComponent(mediaId)}`, {
      method: 'DELETE',
    });
    if (editingId === Number(mediaId)) {
      resetFormMode();
    }
    showToast(`"${mediaTitle}" berhasil dihapus.`, 'success');
    await loadStudioMedia(currentPage);
  } catch (error) {
    if (error.status === 401) return;
    if (error.status === 403) {
      showBanner(bannerEl, 'Akses ditolak (403): Anda tidak memiliki izin untuk menghapus media.', 'error');
    } else if (error.status === 404) {
      showBanner(bannerEl, 'Media tidak ditemukan (404), kemungkinan sudah dihapus sebelumnya.', 'warning');
      await loadStudioMedia(currentPage);
    } else {
      showBanner(bannerEl, `Gagal menghapus media: ${error.message}`, 'error');
    }
  } finally {
    setButtonLoading(buttonEl, false);
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearBanner(bannerEl);
  clearFieldErrors(form);

  const isEditing = editingId !== null;
  const endpoint = isEditing
    ? `/creator-studio/media/${encodeURIComponent(editingId)}`
    : '/creator-studio/media';

  setButtonLoading(submitBtn, true, isEditing ? 'Memperbarui...' : 'Menyimpan...');

  try {
    const formData = buildMediaFormData();
    const result = await apiFetch(endpoint, {
      method: 'POST',
      body: formData,
    });

    const savedTitle = result?.data?.title || 'Media';
    showToast(
      isEditing ? `"${savedTitle}" berhasil diperbarui.` : `"${savedTitle}" berhasil ditambahkan.`,
      'success'
    );
    showBanner(
      bannerEl,
      isEditing
        ? `Perubahan pada "${savedTitle}" berhasil disimpan dan tampil di katalog publik.`
        : `Media "${savedTitle}" berhasil dibuat dan tampil di katalog publik.`,
      'success'
    );
    resetFormMode();
    await loadStudioMedia(isEditing ? currentPage : 1);
  } catch (error) {
    if (error.status === 401) return;
    if (error.status === 422 && error.body?.errors) {
      showFieldErrors(form, error.body.errors);
      showBanner(bannerEl, 'Periksa kembali input yang ditandai merah di form.', 'error');
    } else if (error.status === 403) {
      showBanner(bannerEl, 'Akses ditolak (403): Hanya role creator yang dapat menyimpan perubahan.', 'error');
    } else if (error.status === 404) {
      showBanner(bannerEl, 'Media tidak ditemukan (404). Muat ulang daftar dan coba lagi.', 'warning');
    } else {
      showBanner(bannerEl, `Gagal menyimpan media: ${error.message}`, 'error');
    }
  } finally {
    setButtonLoading(submitBtn, false);
  }
});

typeSelect.addEventListener('change', toggleTypeFields);

cancelEditBtn.addEventListener('click', () => {
  resetFormMode();
  clearBanner(bannerEl);
});

thumbnailInput.addEventListener('change', () => {
  revokeObjectUrl();
  const file = thumbnailInput.files?.[0];
  if (!file) {
    if (editingId !== null) {
      const existing = currentItems.find((item) => item.id === editingId);
      setPreviewImage(existing?.file_url || '', 'Cover tersimpan saat ini');
    } else {
      setPreviewImage('', '');
    }
    return;
  }

  previewObjectUrl = URL.createObjectURL(file);
  const sizeKb = Math.round(file.size / 1024);
  setPreviewImage(previewObjectUrl, `File baru: ${file.name} (${sizeKb} KB)`);
});

listEl.addEventListener('click', (event) => {
  const editBtn = event.target.closest('button[data-edit-id]');
  if (editBtn) {
    const targetId = Number(editBtn.dataset.editId);
    const media = currentItems.find((item) => item.id === targetId);
    if (media) enterEditMode(media);
    return;
  }

  const deleteBtn = event.target.closest('button[data-delete-id]');
  if (deleteBtn) {
    handleDelete(deleteBtn.dataset.deleteId, deleteBtn.dataset.deleteTitle, deleteBtn);
  }
});

refreshBtn.addEventListener('click', () => loadStudioMedia(currentPage));

checkSessionBtn.addEventListener('click', async () => {
  setButtonLoading(checkSessionBtn, true, 'Memeriksa...');
  try {
    const result = await apiFetch('/auth/me');
    showBanner(
      bannerEl,
      `Sesi valid: ${result?.user?.name || '-'} (role: ${result?.user?.role || '-'}).`,
      'success'
    );
  } catch (error) {
    if (error.status !== 401) {
      showBanner(bannerEl, error.message, 'error');
    }
  } finally {
    setButtonLoading(checkSessionBtn, false);
  }
});

window.addEventListener('beforeunload', revokeObjectUrl);

async function init() {
  renderNavigation('studio');
  bindFieldErrorClear(form);
  toggleTypeFields();

  try {
    const verifiedUser = await requireRole(['creator', 'admin']);
    if (!verifiedUser) return;

    guardLoadingEl.hidden = true;
    studioAppEl.hidden = false;
    renderNavigation('studio');
    await loadStudioMedia(1);
  } catch (error) {
    guardLoadingEl.hidden = true;
    studioAppEl.hidden = false;
    showBanner(bannerEl, error.message || 'Gagal memverifikasi akses Creator Studio.', 'error');
  }
}

init();
