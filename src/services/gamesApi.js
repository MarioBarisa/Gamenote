import { ref, computed } from 'vue';
import { t } from '../i18n/index.js';
import { requestAppApi } from './appApi.js';

const NEWS_SOURCES = [
  ['GameSpot', 'gamespot.com'], ['IGN', 'ign.com'], ['Polygon', 'polygon.com'],
  ['PC Gamer', 'pcgamer.com'], ['VG247', 'vg247.com'], ['Rock Paper Shotgun', 'rockpapershotgun.com'],
];
const homeCache = new Map();
const endOfDay = () => new Date().setHours(24, 0, 0, 0);
const newsExpiry = () => Date.now() + 15 * 60_000;

const profileParams = { include: 'profile,time-to-beat' };

function gallery(game, results) {
  const image = game?.background_image_additional;
  // Nulti indeks uvijek pripada banneru.
  if (!image && results.length) return [{ image: game?.background_image || results[0].image }, ...results];
  if (!image) return [];
  return [{ image }, ...results.filter(shot => shot.image !== image)];
}

function readOverview(id, game, screenshots) {
  if (String(game?.id) !== id || !Array.isArray(screenshots?.results)) throw new Error(t('appApi.theServiceIsUnavailableTry'));
  if (!game.description_raw) game.description_raw = game.description || null;
  return { game, screenshots: gallery(game, screenshots.results) };
}

export function optionalGameData(error) {
  if (error.retryAfter || error.name === 'AbortError' || ![400, 404, 502].includes(error.status)) throw error;
  return null;
}

async function requestWithImportRetry(payload, options) {
  try {
    return await requestAppApi(payload, options);
  } catch (failure) {
    if (!payload.work || !failure.retryAfter || failure.retryAfter > 15) throw failure;
    await new Promise(resolve => setTimeout(resolve, failure.retryAfter * 1000 + Math.random() * 300));
    options.signal?.throwIfAborted();
    return requestAppApi(payload, options);
  }
}

export const useGamesApi = () => {
  const pending = ref(0);
  const error = ref(null);

  async function request(path, params = {}, options = {}) {
    pending.value++;
    error.value = null;
    try {
      const strings = {};
      for (const [key, value] of Object.entries(params)) strings[key] = String(value);
      const payload = { action: 'games', path, params: strings };
      if (options.work === 'import') payload.work = 'import';
      return await requestWithImportRetry(payload, options);
    } catch (failure) {
      if (failure.name !== 'AbortError') error.value = failure.message;
      throw failure;
    } finally { pending.value--; }
  }

  async function searchGames(query, page = 1, options = {}) {
    return request('/games', { search: query.trim(), page, page_size: 20 }, options);
  }
  async function getGameDetails(id, options = {}) {
    const data = await request(`/games/${encodeURIComponent(id)}`, {}, options);
    if (data && !data.description_raw) data.description_raw = data.description || null;
    return data;
  }
  async function getGameScreenshots(id, options = {}) {
    return (await request(`/games/${encodeURIComponent(id)}/screenshots`, {}, options)).results || [];
  }
  async function getGameOverview(id, options = {}) {
    const key = String(id).replace(/^0+(?=[1-9])/, '');
    if (/^[1-9]\d{0,9}$/.test(key)) {
      try {
        const params = options.profile ? profileParams : {};
        const { game, screenshots, display } = await request(`/games/${key}/overview`, params, options);
        return { ...readOverview(key, game, screenshots), display };
      } catch (failure) {
        // Neispravna galerija može sakriti valjane detalje.
        if (failure.status !== 502 || failure.retryAfter) throw failure;
      }
    }
    const game = options.profile && /^[1-9]\d{0,9}$/.test(key)
      ? await getGameProfile(key, options)
      : await getGameDetails(id, options);
    const screenshots = await getGameScreenshots(id, options).catch(optionalGameData) || [];
    return { game, screenshots: gallery(game, screenshots), display: game.display };
  }

  function getGameProfile(id, options) {
    return request(`/games/${encodeURIComponent(id)}`, profileParams, options);
  }
  function getSimilarGames(id, options) {
    return request(`/games/${encodeURIComponent(id)}/similar`, {}, options);
  }

  async function getGameMetadata(ids, options = {}) {
    const data = await request('/games/metadata', { ids: ids.join(',') }, options);
    const invalid = () => new Error(t('importers.metadataIsUnavailableTryAgain'));
    if (!Array.isArray(data?.results) || !Array.isArray(data.missing) || data.count !== data.results.length) throw invalid();
    const remaining = new Set(ids.map(String));
    const result = new Map();
    for (const row of data.results) {
      const key = String(row?.id);
      if (!remaining.delete(key)) throw invalid();
      result.set(key, readOverview(key, row.game, row.screenshots));
    }
    for (const id of data.missing) {
      if (!remaining.delete(String(id))) throw invalid();
    }
    if (remaining.size) throw invalid();
    return result;
  }

  async function getGameSeries(id, options = {}) {
    return request(`/games/${encodeURIComponent(id)}/game-series`, {}, options);
  }
  function achievementCount(details) {
    return details.achievements_count || details.parent_achievements?.length || 0;
  }
  async function getHomeData(key, expiresAt, force, load) {
    if (force) homeCache.delete(key);
    const cached = homeCache.get(key);
    if (cached && Date.now() < cached.expiresAt) {
      error.value = null;
      return cached.rows;
    }
    const rows = await load();
    if (!error.value) homeCache.set(key, { rows, expiresAt });
    return rows;
  }

  function getPopularGames({ force = false } = {}) {
    return getHomeData('popular', endOfDay(), force, loadPopularGames);
  }
  async function loadPopularGames() {
    const today = new Date();
    const lastYear = new Date();
    lastYear.setFullYear(today.getFullYear() - 1);
    return (await request('/games', { dates: `${lastYear.toISOString().slice(0,10)},${today.toISOString().slice(0,10)}`, metacritic: '75,100', ordering: '-metacritic', page_size: 10 })).results || [];
  }
  async function getRecentGames() {
    return (await request('/games', { ordering: '-released', page_size: 10 })).results || [];
  }
  function getThisYearGames({ force = false } = {}) {
    return getHomeData('year', endOfDay(), force, loadThisYearGames);
  }
  async function loadThisYearGames() {
    const today = new Date();
    return (await request('/games', { dates: `${today.getFullYear()}-01-01,${today.toISOString().slice(0,10)}`, ordering: '-added', page_size: 10 })).results || [];
  }
  function getGameNews({ force = false } = {}) {
    return getHomeData('news', newsExpiry(), force, loadGameNews);
  }
  async function loadGameNews() {
    pending.value++;
    error.value = null;
    const news = [];
    let lastError = null;
    try {
      // Dva izvora istodobno, bez navale zahtjeva.
      for (let start = 0; start < NEWS_SOURCES.length; start += 2) {
        const batch = await Promise.allSettled(NEWS_SOURCES.slice(start, start + 2).map((source, index) => requestAppApi({ action: 'news', feed: start + index })));
        for (let index = 0; index < batch.length; index++) {
          const result = batch[index];
          if (result.status === 'rejected') { lastError = result.reason; continue; }
          const data = result.value;
          if (data.status !== 'ok') continue;
          for (const item of data.items || []) news.push({ ...item, source: NEWS_SOURCES[start + index][0], domain: NEWS_SOURCES[start + index][1], sourceUrl: data.feed?.link || '#' });
        }
      }
      if (!news.length && lastError) error.value = lastError.message;
      news.sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate));
      return news.slice(0, 20);
    } finally { pending.value--; }
  }
  const getMockGameNews = () => [];
  const matchGame = (title, year, options) => request('/games/match', { title: title || '', ...(year ? { year } : {}) }, options);

  return { isLoading: computed(() => pending.value > 0), error: computed(() => error.value), searchGames,
    getGameDetails, getGameOverview, getGameMetadata, getGameProfile, getSimilarGames, achievementCount, getPopularGames, getRecentGames,
    getThisYearGames, getGameNews, getMockGameNews, getGameSeries, matchGame };
};
