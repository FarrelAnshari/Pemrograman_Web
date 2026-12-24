import { apiFetch } from './api.js';
import {
  clearSession,
  consumeFlashMessage,
  getRole,
  getToken,
  getUserId,
  getUserName,
  isLoggedIn,
  renderNavigation,
  setFlashMessage,
} from './auth.js';
import {
  clearBanner,
  escapeHtml,
  openConfirmDialog,
  sanitizeUrl,
  setButtonLoading,
  showBanner,
  showToast,
} from './ui.js';

const state = {
  page: 1,
  search: '',
  type: '',
  minRating: '',
  items: [],
};

const heroState = {
  items: [],
  index: 0,
  timerId: null,
  initialized: false,
};

const bannerEl = document.getElementById('page-banner');
const statusEl = document.getElementById('catalog-status');
const gridEl = document.getElementById('media-grid');
const paginationEl = document.getElementById('pagination');
const filterForm = document.getElementById('filter-form');
const searchInput = document.getElementById('search-input');
const typeFilter = document.getElementById('type-filter');
const filterSubmitBtn = document.getElementById('filter-submit-btn');
const filterResetBtn = document.getElementById('filter-reset-btn');
const sessionStripEl = document.getElementById('session-strip');
const sessionUserNameEl = document.getElementById('session-user-name');
const sessionUserRoleEl = document.getElementById('session-user-role');
const verifySessionBtn = document.getElementById('verify-session-btn');
const toggleTokenBtn = document.getElementById('toggle-token-btn');
const tokenViewerBox = document.getElementById('token-viewer-box');
const tokenViewerValue = document.getElementById('token-viewer-value');
const copyTokenBtn = document.getElementById('copy-token-btn');
const toggleCollectionBtn = document.getElementById('toggle-collection-btn');
const refreshCollectionBtn = document.getElementById('refresh-collection-btn');
const collectionPanelEl = document.getElementById('collection-panel');
const collectionStatusEl = document.getElementById('collection-status');
const collectionListEl = document.getElementById('collection-list');

const heroSectionEl = document.getElementById('beranda');
const heroStatTotalEl = document.getElementById('hero-stat-total');
const heroStatSplitEl = document.getElementById('hero-stat-split');
const heroStatRatingEl = document.getElementById('hero-stat-rating');
const heroShowcaseImgEl = document.getElementById('hero-showcase-img');
const heroShowcasePlaceholderEl = document.getElementById('hero-showcase-placeholder');
const heroTypeEl = document.getElementById('hero-type');
const heroCodeEl = document.getElementById('hero-code');
const heroScoreEl = document.getElementById('hero-score');
const heroMetaEl = document.getElementById('hero-meta');
const heroTitleEl = document.getElementById('hero-title');
const heroSynopsisShortEl = document.getElementById('hero-synopsis-short');
const heroDetailBtn = document.getElementById('hero-detail-btn');
const heroCollectBtn = document.getElementById('hero-collect-btn');
const heroPrevBtn = document.getElementById('hero-prev');
const heroNextBtn = document.getElementById('hero-next');
const heroCounterEl = document.getElementById('hero-counter');
const formatCollectionCard = document.getElementById('format-collection-card');
const formatCollectionCta = document.getElementById('format-collection-cta');

const detailDialog = document.getElementById('media-detail-dialog');
const detailImg = document.getElementById('detail-img');
const detailType = document.getElementById('detail-type');
const detailCode = document.getElementById('detail-code');
const detailScore = document.getElementById('detail-score');
const detailTitle = document.getElementById('detail-title');
const detailMeta = document.getElementById('detail-meta');
const detailSynopsis = document.getElementById('detail-synopsis');
const detailFileLink = document.getElementById('detail-file-link');
const detailCollectBtn = document.getElementById('detail-collect-btn');

function renderLoading(target, message) {
  target.hidden = false;
  target.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>${escapeHtml(message)}</span>`;
}

function buildMetaLine(media) {
  if (media.type === 'anime') {
    const parts = [];
    if (media.studio) parts.push(media.studio);
    if (media.total_episodes) parts.push(`${media.total_episodes} eps`);
    if (media.resolution) parts.push(media.resolution);
    return parts.join(' • ');
  }

  const parts = [];
  if (media.author) parts.push(media.author);
  if (media.total_chapters) parts.push(`${media.total_chapters} ch`);
  if (media.is_completed) parts.push('Tamat');
  return parts.join(' • ');
}

function formatRating(rating) {
  const num = Number(rating);
  return Number.isFinite(num) ? num.toFixed(2) : '-';
}

function stopHeroAutoSlide() {
  if (heroState.timerId) {
    window.clearInterval(heroState.timerId);
    heroState.timerId = null;
  }
}

function startHeroAutoSlide() {
  stopHeroAutoSlide();
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion || heroState.items.length <= 1) return;

  heroState.timerId = window.setInterval(() => {
    renderHeroSlide(heroState.index + 1);
  }, 6000);
}

function updateHeroStats(allItems, totalFromMeta) {
  const total = totalFromMeta ?? allItems.length;
  const animeCount = allItems.filter((item) => item.type === 'anime').length;
  const mangaCount = allItems.filter((item) => item.type === 'manga').length;
  const topRating = allItems.reduce((max, item) => Math.max(max, Number(item.rating) || 0), 0);

  if (heroStatTotalEl) heroStatTotalEl.textContent = String(total);
  if (heroStatSplitEl) heroStatSplitEl.textContent = `${animeCount} / ${mangaCount}`;
  if (heroStatRatingEl) heroStatRatingEl.textContent = topRating > 0 ? `★ ${topRating.toFixed(2)}` : '—';
}

function renderHeroSlide(nextIndex) {
  if (heroState.items.length === 0) {
    heroTitleEl.textContent = 'Belum Ada Media';
    heroMetaEl.textContent = 'Login sebagai creator untuk menambah media';
    heroShowcaseImgEl.hidden = true;
    heroShowcasePlaceholderEl.hidden = false;
    heroShowcasePlaceholderEl.textContent = 'Katalog kosong';
    heroDetailBtn.hidden = true;
    heroCollectBtn.hidden = true;
    heroPrevBtn.hidden = true;
    heroNextBtn.hidden = true;
    heroCounterEl.hidden = true;
    return;
  }

  heroState.index = (nextIndex + heroState.items.length) % heroState.items.length;
  const media = heroState.items[heroState.index];
  const safeFileUrl = sanitizeUrl(media.file_url);
  const ratingText = formatRating(media.rating);

  heroTypeEl.textContent = media.type === 'manga' ? 'Manga' : 'Anime';
  heroCodeEl.textContent = media.code || 'FlipPlay';
  heroScoreEl.textContent = `★ ${ratingText}`;
  heroTitleEl.textContent = media.title || 'Tanpa Judul';
  heroMetaEl.textContent = buildMetaLine(media) || media.genre || 'Katalog FlipPlay';
  heroSynopsisShortEl.textContent = media.genre || 'Detail & koleksi tersinkronisasi';

  if (safeFileUrl) {
    heroShowcaseImgEl.src = safeFileUrl;
    heroShowcaseImgEl.alt = `Poster ${media.title || 'Media'}`;
    heroShowcaseImgEl.hidden = false;
    heroShowcasePlaceholderEl.hidden = true;
  } else {
    heroShowcaseImgEl.hidden = true;
    heroShowcasePlaceholderEl.hidden = false;
    heroShowcasePlaceholderEl.textContent = media.title || 'FlipPlay';
  }

  heroDetailBtn.hidden = false;
  heroDetailBtn.dataset.mediaId = String(media.id);

  if (isLoggedIn()) {
    heroCollectBtn.hidden = false;
    heroCollectBtn.dataset.mediaId = String(media.id);
    heroCollectBtn.dataset.mediaTitle = media.title || 'Media';
  } else {
    heroCollectBtn.hidden = true;
  }

  const hasMultiple = heroState.items.length > 1;
  heroPrevBtn.hidden = !hasMultiple;
  heroNextBtn.hidden = !hasMultiple;
  heroCounterEl.hidden = !hasMultiple;
  heroCounterEl.textContent = `${heroState.index + 1}/${heroState.items.length}`;
}

function initHeroCarousel(items, totalFromMeta) {
  const sortedForHero = [...items]
    .sort((a, b) => Number(Boolean(b.file_url)) - Number(Boolean(a.file_url)))
    .slice(0, 6);
  heroState.items = sortedForHero;
  heroState.initialized = true;
  updateHeroStats(items, totalFromMeta);
  renderHeroSlide(0);
  startHeroAutoSlide();
}

function openMediaDetail(media) {
  if (!media || !detailDialog) return;
  const safeFileUrl = sanitizeUrl(media.file_url);
  detailType.textContent = media.type === 'manga' ? 'Manga' : 'Anime';
  detailCode.textContent = media.code || '-';
  detailScore.textContent = `★ ${formatRating(media.rating)}`;
  detailTitle.textContent = media.title || '-';
  detailMeta.textContent = `${media.genre || '-'}${buildMetaLine(media) ? ' • ' + buildMetaLine(media) : ''}`;
  detailSynopsis.textContent = media.synopsis || '-';

  if (safeFileUrl) {
    detailImg.src = safeFileUrl;
    detailImg.alt = `Cover ${media.title || 'Media'}`;
    detailImg.parentElement.hidden = false;
    detailFileLink.href = safeFileUrl;
    detailFileLink.hidden = false;
  } else {
    detailImg.parentElement.hidden = true;
    detailFileLink.hidden = true;
  }

  if (isLoggedIn()) {
    detailCollectBtn.hidden = false;
    detailCollectBtn.dataset.mediaId = String(media.id);
    detailCollectBtn.dataset.mediaTitle = media.title || 'Media';
  } else {
    detailCollectBtn.hidden = true;
  }

  detailDialog.showModal();
}

function renderMediaCard(media) {
  const safeTitle = escapeHtml(media.title);
  const safeCode = escapeHtml(media.code);
  const safeGenre = escapeHtml(media.genre);
  const safeSynopsis = escapeHtml(media.synopsis);
  const safeType = media.type === 'manga' ? 'manga' : 'anime';
  const safeMeta = escapeHtml(buildMetaLine(media));
  const safeFileUrl = sanitizeUrl(media.file_url);
  const ratingText = formatRating(media.rating);

  const coverHtml = safeFileUrl
    ? `<img
         src="${escapeHtml(safeFileUrl)}"
         alt="Cover ${safeTitle}"
         class="media-card__img"
         loading="lazy"
         data-fallback-title="${safeTitle}"
       >`
    : `<div class="media-card__placeholder">${safeTitle}</div>`;

  const collectBtnHtml = isLoggedIn()
    ? `<button type="button" class="btn btn--secondary btn--sm" data-add-collection="${escapeHtml(media.id)}" data-media-title="${safeTitle}">+ Koleksi</button>`
    : '';

  return `
    <article class="media-card">
      <div class="media-card__cover">
        ${coverHtml}
        <div class="media-card__overlay">
          <span class="type-badge type-badge--${safeType}">${escapeHtml(safeType)}</span>
          <span class="rating-pill" aria-label="Rating ${escapeHtml(ratingText)} dari 10">★ ${escapeHtml(ratingText)}</span>
        </div>
      </div>
      <div class="media-card__body">
        <h3 class="media-card__title">${safeTitle}</h3>
        <p class="media-card__genre">${safeCode} • ${safeGenre}</p>
        ${safeMeta ? `<p class="media-card__meta">${safeMeta}</p>` : ''}
        <p class="media-card__synopsis">${safeSynopsis}</p>
      </div>
      <div class="media-card__footer">
        <button type="button" class="btn btn--ghost btn--sm" data-detail-id="${escapeHtml(media.id)}">Detail</button>
        ${collectBtnHtml}
      </div>
    </article>
  `;
}

function attachImageFallbacks(container) {
  container.querySelectorAll('img[data-fallback-title]').forEach((img) => {
    img.addEventListener(
      'error',
      () => {
        const fallback = document.createElement('div');
        fallback.className = 'media-card__placeholder';
        fallback.textContent = img.dataset.fallbackTitle || 'Gambar tidak tersedia';
        img.replaceWith(fallback);
      },
      { once: true }
    );
  });
}

function syncActivePills() {
  document.querySelectorAll('[data-pill-type]').forEach((pill) => {
    const pType = pill.getAttribute('data-pill-type') || '';
    const pRating = pill.getAttribute('data-pill-rating') || '';
    const isActive = pType === state.type && pRating === state.minRating;
    pill.classList.toggle('quick-pill--active', isActive);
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
  prevBtn.addEventListener('click', () => {
    loadMedia(meta.current_page - 1);
    document.getElementById('konten')?.scrollIntoView({ behavior: 'smooth' });
  });

  const info = document.createElement('span');
  info.className = 'pagination__info';
  info.textContent = `Halaman ${meta.current_page} dari ${meta.last_page} (${meta.total} media)`;

  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'btn btn--secondary btn--sm';
  nextBtn.textContent = 'Berikutnya';
  nextBtn.disabled = meta.current_page >= meta.last_page;
  nextBtn.addEventListener('click', () => {
    loadMedia(meta.current_page + 1);
    document.getElementById('konten')?.scrollIntoView({ behavior: 'smooth' });
  });

  paginationEl.append(prevBtn, info, nextBtn);
}

async function loadHeroOverview() {
  try {
    const result = await apiFetch('/media?page=1&per_page=20', {
      skipAuthRedirect: true,
    });
    const allItems = Array.isArray(result?.data) ? result.data : [];
    initHeroCarousel(allItems, result?.meta?.total ?? allItems.length);
  } catch (error) {
    heroTitleEl.textContent = 'Server API Offline';
    heroMetaEl.textContent = error.message;
    heroShowcasePlaceholderEl.textContent = 'Jalankan php artisan serve';
  }
}

async function loadMedia(page = 1) {
  state.page = page;
  syncActivePills();
  renderLoading(statusEl, 'Memuat katalog FlipPlay...');
  gridEl.innerHTML = '';
  paginationEl.innerHTML = '';
  setButtonLoading(filterSubmitBtn, true, 'Mencari...');

  const params = new URLSearchParams({ page: String(page), per_page: '9' });
  if (state.search) params.set('search', state.search);
  if (state.type) params.set('type', state.type);
  if (state.minRating) params.set('min_rating', state.minRating);

  try {
    const result = await apiFetch(`/media?${params.toString()}`, {
      skipAuthRedirect: true,
    });
    const items = Array.isArray(result?.data) ? result.data : [];
    state.items = items;

    if (items.length === 0) {
      statusEl.hidden = false;
      statusEl.textContent = 'Belum ada media yang sesuai dengan filter pencarian Anda.';
      return;
    }

    statusEl.hidden = true;
    statusEl.textContent = '';
    gridEl.innerHTML = items.map(renderMediaCard).join('');
    attachImageFallbacks(gridEl);
    renderPagination(result?.meta);
  } catch (error) {
    statusEl.hidden = false;
    statusEl.textContent = `Gagal memuat katalog: ${error.message}`;
    showBanner(bannerEl, error.message, 'error');
  } finally {
    setButtonLoading(filterSubmitBtn, false);
  }
}

async function loadCollection() {
  const userId = getUserId();
  if (!userId) return;

  renderLoading(collectionStatusEl, 'Memuat koleksi pribadi...');
  collectionListEl.innerHTML = '';

  try {
    const result = await apiFetch(`/users/${encodeURIComponent(userId)}/collection`);
    const items = result?.data?.collection || [];

    if (items.length === 0) {
      collectionStatusEl.hidden = false;
      collectionStatusEl.textContent = 'Koleksi Anda masih kosong. Klik "+ Koleksi" pada media di bawah.';
      return;
    }

    collectionStatusEl.hidden = true;
    collectionListEl.innerHTML = items
      .map((item) => {
        const currentProgress = Math.max(1, Number(item.progress) || 1);
        const unitLabel = item.type === 'manga' ? 'Ch' : 'Ep';
        const safeTitle = escapeHtml(item.title);

        return `
          <li class="collection-item">
            <div>
              <strong>${safeTitle}</strong>
              <div class="collection-item__meta">${escapeHtml(item.type)} • Progres tersimpan: ${unitLabel} ${currentProgress}</div>
            </div>
            <div class="collection-item__actions">
              <button
                type="button"
                class="btn btn--secondary btn--sm"
                data-progress-media="${escapeHtml(item.id)}"
                data-progress-next="${currentProgress - 1}"
                data-media-title="${safeTitle}"
                aria-label="Kurangi progres ${safeTitle}"
                ${currentProgress <= 1 ? 'disabled' : ''}
              >-1</button>
              <span class="collection-progress-pill">${unitLabel} ${currentProgress}</span>
              <button
                type="button"
                class="btn btn--secondary btn--sm"
                data-progress-media="${escapeHtml(item.id)}"
                data-progress-next="${currentProgress + 1}"
                data-media-title="${safeTitle}"
                aria-label="Tambah progres ${safeTitle}"
              >+1</button>
              <button
                type="button"
                class="btn btn--danger btn--sm"
                data-remove-collection="${escapeHtml(item.id)}"
                data-media-title="${safeTitle}"
              >Hapus</button>
            </div>
          </li>
        `;
      })
      .join('');
  } catch (error) {
    if (error.status === 401) return;
    collectionStatusEl.hidden = false;
    collectionStatusEl.textContent = `Gagal memuat koleksi: ${error.message}`;
    showToast(error.message, 'error');
  }
}

async function handleAddToCollection(mediaId, mediaTitle, buttonEl) {
  const userId = getUserId();
  if (!userId) {
    await apiFetch('/auth/me');
    return;
  }

  setButtonLoading(buttonEl, true, 'Menambah...');
  try {
    await apiFetch(`/users/${encodeURIComponent(userId)}/collection`, {
      method: 'POST',
      body: JSON.stringify({ media_id: Number(mediaId), progress: 1 }),
    });
    showToast(`"${mediaTitle}" ditambahkan ke koleksi Anda.`, 'success');
    if (!collectionPanelEl.hidden) {
      await loadCollection();
    }
  } catch (error) {
    if (error.status === 401) return;
    showToast(error.message, error.status === 409 ? 'warning' : 'error');
  } finally {
    setButtonLoading(buttonEl, false);
  }
}

async function handleUpdateProgress(mediaId, nextProgress, mediaTitle, buttonEl) {
  const userId = getUserId();
  if (!userId) {
    await apiFetch('/auth/me');
    return;
  }

  const parsedProgress = Number(nextProgress);
  if (!Number.isInteger(parsedProgress) || parsedProgress < 1) {
    return;
  }

  setButtonLoading(buttonEl, true, '...');
  try {
    await apiFetch(`/users/${encodeURIComponent(userId)}/collection/${encodeURIComponent(mediaId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ progress: parsedProgress }),
    });
    showToast(`Progres "${mediaTitle}" diperbarui menjadi ${parsedProgress}.`, 'success');
    await loadCollection();
  } catch (error) {
    if (error.status === 401) return;
    showToast(error.message, 'error');
  } finally {
    setButtonLoading(buttonEl, false);
  }
}

async function handleRemoveFromCollection(mediaId, mediaTitle, buttonEl) {
  const userId = getUserId();
  if (!userId) {
    await apiFetch('/auth/me');
    return;
  }

  const confirmed = await openConfirmDialog({
    title: 'Hapus dari Koleksi?',
    message: `Hapus "${mediaTitle}" dari koleksi pribadi Anda?`,
    confirmLabel: 'Hapus',
    cancelLabel: 'Batal',
  });
  if (!confirmed) return;

  setButtonLoading(buttonEl, true, 'Menghapus...');
  try {
    await apiFetch(`/users/${encodeURIComponent(userId)}/collection/${encodeURIComponent(mediaId)}`, {
      method: 'DELETE',
    });
    showToast(`"${mediaTitle}" dihapus dari koleksi.`, 'success');
    await loadCollection();
  } catch (error) {
    if (error.status === 401) return;
    showToast(error.message, 'error');
  } finally {
    setButtonLoading(buttonEl, false);
  }
}

function initSessionStrip() {
  if (!isLoggedIn()) {
    sessionStripEl.hidden = true;
    if (formatCollectionCta) formatCollectionCta.textContent = 'Login untuk Koleksi';
    return;
  }

  sessionStripEl.hidden = false;
  sessionUserNameEl.textContent = getUserName() || 'Pengguna';
  sessionUserRoleEl.textContent = getRole() || 'user';
  if (tokenViewerValue) tokenViewerValue.textContent = getToken() || '';
  if (formatCollectionCta) formatCollectionCta.textContent = 'Buka Koleksi Saya';
}

heroPrevBtn.addEventListener('click', () => {
  renderHeroSlide(heroState.index - 1);
  startHeroAutoSlide();
});

heroNextBtn.addEventListener('click', () => {
  renderHeroSlide(heroState.index + 1);
  startHeroAutoSlide();
});

heroSectionEl.addEventListener('mouseenter', stopHeroAutoSlide);
heroSectionEl.addEventListener('mouseleave', startHeroAutoSlide);

heroDetailBtn.addEventListener('click', () => {
  const mediaId = Number(heroDetailBtn.dataset.mediaId);
  const media = heroState.items.find((item) => item.id === mediaId);
  if (media) openMediaDetail(media);
});

heroCollectBtn.addEventListener('click', () => {
  const mediaId = heroCollectBtn.dataset.mediaId;
  const mediaTitle = heroCollectBtn.dataset.mediaTitle;
  if (mediaId) handleAddToCollection(mediaId, mediaTitle, heroCollectBtn);
});

detailCollectBtn?.addEventListener('click', () => {
  const mediaId = detailCollectBtn.dataset.mediaId;
  const mediaTitle = detailCollectBtn.dataset.mediaTitle;
  if (mediaId) handleAddToCollection(mediaId, mediaTitle, detailCollectBtn);
});

document.querySelectorAll('[data-format-filter]').forEach((card) => {
  card.addEventListener('click', () => {
    const selectedType = card.getAttribute('data-format-filter') || '';
    const selectedRating = card.getAttribute('data-min-rating') || '';
    typeFilter.value = selectedType;
    state.type = selectedType;
    state.minRating = selectedRating;
    state.search = searchInput.value.trim();
    clearBanner(bannerEl);
    loadMedia(1);
    document.getElementById('konten')?.scrollIntoView({ behavior: 'smooth' });
  });
});

document.querySelectorAll('[data-pill-type]').forEach((pill) => {
  pill.addEventListener('click', () => {
    state.type = pill.getAttribute('data-pill-type') || '';
    state.minRating = pill.getAttribute('data-pill-rating') || '';
    typeFilter.value = state.type;
    clearBanner(bannerEl);
    loadMedia(1);
  });
});

formatCollectionCard?.addEventListener('click', async () => {
  if (!isLoggedIn()) {
    window.location.href = 'login.html';
    return;
  }
  collectionPanelEl.hidden = false;
  toggleCollectionBtn.setAttribute('aria-expanded', 'true');
  collectionPanelEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  await loadCollection();
});

filterForm.addEventListener('submit', (event) => {
  event.preventDefault();
  clearBanner(bannerEl);
  state.search = searchInput.value.trim();
  state.type = typeFilter.value;
  loadMedia(1);
});

filterResetBtn.addEventListener('click', () => {
  searchInput.value = '';
  typeFilter.value = '';
  state.search = '';
  state.type = '';
  state.minRating = '';
  clearBanner(bannerEl);
  loadMedia(1);
});

gridEl.addEventListener('click', (event) => {
  const detailBtn = event.target.closest('button[data-detail-id]');
  if (detailBtn) {
    const media = state.items.find((item) => item.id === Number(detailBtn.dataset.detailId));
    if (media) openMediaDetail(media);
    return;
  }

  const addBtn = event.target.closest('button[data-add-collection]');
  if (addBtn) {
    handleAddToCollection(addBtn.dataset.addCollection, addBtn.dataset.mediaTitle, addBtn);
  }
});

collectionListEl.addEventListener('click', (event) => {
  const progressBtn = event.target.closest('button[data-progress-media]');
  if (progressBtn) {
    handleUpdateProgress(
      progressBtn.dataset.progressMedia,
      progressBtn.dataset.progressNext,
      progressBtn.dataset.mediaTitle,
      progressBtn
    );
    return;
  }

  const removeBtn = event.target.closest('button[data-remove-collection]');
  if (!removeBtn) return;
  handleRemoveFromCollection(removeBtn.dataset.removeCollection, removeBtn.dataset.mediaTitle, removeBtn);
});

toggleTokenBtn?.addEventListener('click', () => {
  const willOpen = tokenViewerBox.hidden;
  tokenViewerBox.hidden = !willOpen;
  toggleTokenBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
  toggleTokenBtn.textContent = willOpen ? 'Sembunyikan Token' : 'Lihat Token JWT';
  if (willOpen) {
    tokenViewerValue.textContent = getToken() || '(Token telah dihapus dari localStorage)';
  }
});

copyTokenBtn?.addEventListener('click', async () => {
  const currentToken = getToken();
  if (!currentToken) {
    showToast('Token tidak ditemukan di localStorage.', 'warning');
    return;
  }

  try {
    await navigator.clipboard.writeText(currentToken);
    showToast('Token JWT berhasil disalin ke clipboard!', 'success');
  } catch {
    showToast('Gagal menyalin otomatis. Blok teks token lalu tekan Ctrl+C.', 'warning');
  }
});

let isHandlingMismatch = false;

function handleSessionMismatch(serverUser) {
  if (isHandlingMismatch) return;
  isHandlingMismatch = true;

  const ownerName = serverUser?.name || 'akun lain';
  const ownerRole = serverUser?.role || 'tidak diketahui';
  const message = `Terdeteksi ketidaksesuaian sesi: token milik ${ownerName} (${ownerRole}), bukan akun yang login di browser ini. Sesi direset — silakan login ulang.`;

  clearSession();
  setFlashMessage(message, 'error');
  showBanner(bannerEl, message, 'error');
  showToast(message, 'error', 2400);

  window.setTimeout(() => {
    window.location.href = 'login.html';
  }, 1500);
}

async function verifySessionIntegrityOnLoad() {
  if (!isLoggedIn()) return;

  const storedUserId = getUserId();
  const storedRole = getRole();

  try {
    const result = await apiFetch('/auth/me', { skipAuthRedirect: true });
    const serverUser = result?.user;
    if (!serverUser) return;

    const idMismatch = storedUserId && serverUser.id !== undefined && String(serverUser.id) !== String(storedUserId);
    const roleMismatch = storedRole && serverUser.role && serverUser.role !== storedRole;

    if (idMismatch || roleMismatch) {
      handleSessionMismatch(serverUser);
    }
  } catch {
  }
}

verifySessionBtn.addEventListener('click', async () => {
  setButtonLoading(verifySessionBtn, true, 'Memeriksa...');
  try {
    const storedUserId = getUserId();
    const storedRole = getRole();
    const result = await apiFetch('/auth/me');
    const user = result?.user;

    const idMismatch = storedUserId && user?.id !== undefined && String(user.id) !== String(storedUserId);
    const roleMismatch = storedRole && user?.role && user.role !== storedRole;

    if (idMismatch || roleMismatch) {
      handleSessionMismatch(user);
      return;
    }

    showBanner(
      bannerEl,
      `Sesi valid! Login sebagai ${user?.name || 'Pengguna'} (${user?.email || '-'}, role: ${user?.role || '-'}).`,
      'success'
    );
  } catch (error) {
    if (error.status !== 401) {
      showBanner(bannerEl, error.message, 'error');
    }
  } finally {
    setButtonLoading(verifySessionBtn, false);
  }
});

toggleCollectionBtn.addEventListener('click', async () => {
  const willOpen = collectionPanelEl.hidden;
  collectionPanelEl.hidden = !willOpen;
  toggleCollectionBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
  if (willOpen) {
    await loadCollection();
  }
});

refreshCollectionBtn.addEventListener('click', () => loadCollection());

renderNavigation('catalog');
initSessionStrip();

const flash = consumeFlashMessage();
if (flash?.message) {
  showBanner(bannerEl, flash.message, flash.type || 'info');
}

loadHeroOverview();
loadMedia(1);
verifySessionIntegrityOnLoad();
