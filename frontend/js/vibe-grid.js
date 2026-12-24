import { renderNavigation } from './auth.js';
import { escapeHtml, sanitizeUrl } from './ui.js';

const API_URL = 'https://api.tenrai.org/v1/top/anime?limit=24';
const animeGrid = document.getElementById('anime-grid');
const gridStatus = document.getElementById('grid-status');
const searchInput = document.getElementById('anime-search');
const retryButton = document.getElementById('retry-load');
const auraButtons = document.querySelectorAll('[data-aura]');

let animeItems = [];
let selectedAura = 'all';
let hasLoaded = false;
let activeRequest = null;

function matchesAura(anime) {
  const genreIds = Array.isArray(anime.genres) ? anime.genres.map((g) => g.mal_id) : [];
  if (selectedAura === 'energy') return genreIds.some((id) => [1, 2, 4, 17, 18, 30].includes(id));
  if (selectedAura === 'melancholy') return genreIds.some((id) => [8, 22, 36, 40].includes(id));
  if (selectedAura === 'binge') return anime.episodes !== null && anime.episodes <= 24;
  return true;
}

function renderAnime() {
  if (!hasLoaded) return;

  const query = searchInput.value.trim().toLocaleLowerCase();
  const visibleAnime = animeItems.filter((anime) => {
    const title = (anime.title_english || anime.title || '').toLocaleLowerCase();
    return title.includes(query) && matchesAura(anime);
  });

  animeGrid.innerHTML = visibleAnime
    .map((anime) => {
      const title = escapeHtml(anime.title_english || anime.title || 'Untitled');
      const rawImage = anime.images?.jpg?.large_image_url || anime.images?.jpg?.image_url || '';
      const imageUrl = sanitizeUrl(rawImage);
      const rawSynopsis = anime.synopsis || 'Sinopsis belum tersedia.';
      const synopsis = escapeHtml(rawSynopsis.slice(0, 140));
      const year = escapeHtml(anime.year || anime.aired?.prop?.from?.year || 'TBA');
      const genres = Array.isArray(anime.genres)
        ? anime.genres.slice(0, 2).map((g) => escapeHtml(g.name)).join(' · ')
        : '';
      const episodes = anime.episodes ? `${anime.episodes} episode` : 'TBA';
      const score = escapeHtml(anime.score ?? 'N/A');

      const coverHtml = imageUrl
        ? `<img src="${escapeHtml(imageUrl)}" alt="Poster ${title}" class="vibe-card__img" loading="lazy">`
        : `<div class="media-card__placeholder">${title}</div>`;

      return `
        <article class="vibe-card">
          <div class="vibe-card__cover">
            ${coverHtml}
            <span class="vibe-card__score">★ ${score}</span>
          </div>
          <div class="vibe-card__body">
            <p class="vibe-card__eyebrow">${escapeHtml(anime.type || 'Anime')} • ${year}</p>
            <h2 class="vibe-card__title">${title}</h2>
            <p class="vibe-card__meta">${genres || 'Genre TBA'} • ${escapeHtml(episodes)}</p>
            <p class="vibe-card__synopsis">${synopsis}${rawSynopsis.length > 140 ? '…' : ''}</p>
          </div>
        </article>
      `;
    })
    .join('');

  gridStatus.textContent = visibleAnime.length
    ? `${visibleAnime.length} judul ditemukan`
    : 'Tidak ada judul yang cocok. Coba kata kunci atau Aura lain.';
  animeGrid.setAttribute('aria-busy', 'false');
}

function showOfflineState() {
  activeRequest?.abort();
  activeRequest = null;
  animeItems = [];
  hasLoaded = false;
  animeGrid.innerHTML = '';
  animeGrid.setAttribute('aria-busy', 'false');
  gridStatus.textContent = 'Koneksi internet terputus. Hubungkan kembali untuk memuat rekomendasi anime.';
  retryButton.hidden = false;
}

async function loadAnime() {
  if (!navigator.onLine) {
    showOfflineState();
    return;
  }

  activeRequest?.abort();
  const controller = new AbortController();
  activeRequest = controller;
  animeGrid.setAttribute('aria-busy', 'true');
  gridStatus.textContent = 'Memuat rekomendasi anime...';
  retryButton.hidden = true;

  try {
    const response = await fetch(API_URL, { signal: controller.signal });
    if (!response.ok) throw new Error(`API merespons dengan status ${response.status}.`);
    const result = await response.json();
    if (controller.signal.aborted) return;
    if (!Array.isArray(result.data)) throw new Error('Format data API tidak sesuai.');

    animeItems = result.data;
    hasLoaded = true;
    renderAnime();
  } catch (error) {
    if (controller.signal.aborted) return;
    gridStatus.textContent = `Rekomendasi gagal dimuat (${error.message}). Periksa koneksi internet lalu coba lagi.`;
    animeGrid.setAttribute('aria-busy', 'false');
    retryButton.hidden = false;
  } finally {
    if (activeRequest === controller) activeRequest = null;
  }
}

searchInput.addEventListener('input', renderAnime);

auraButtons.forEach((button) => {
  button.addEventListener('click', () => {
    selectedAura = button.dataset.aura || 'all';
    auraButtons.forEach((btn) => {
      const isSelected = btn === button;
      btn.setAttribute('aria-pressed', String(isSelected));
      btn.classList.toggle('quick-pill--active', isSelected);
    });
    renderAnime();
  });
});

retryButton.addEventListener('click', loadAnime);
window.addEventListener('offline', showOfflineState);
window.addEventListener('online', loadAnime);

renderNavigation('vibe');
loadAnime();
