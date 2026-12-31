import { matchImporterTitle, normalizeTitle, relatedGameTitles } from './importerMatching.js';
import { httpUrl } from './safeContent.js';

const posters = new Map();

export function cachedPosterOverview(title) {
  const cached = posters.get(normalizeTitle(title));
  if (cached?.expiresAt > Date.now()) return cached.promise;
}

async function loadOverview(api, title) {
  const options = { work: 'import' };
  const id = await matchImporterTitle(api, title, options);
  if (!id) return null;
  const overview = await api.getGameOverview(id, options);
  if (String(overview.game?.id) !== id || !relatedGameTitles(overview.game.name, title)) return null;
  return overview;
}

export async function loadImporterPoster(api, title) {
  const key = normalizeTitle(title);
  if (!key) return null;
  let promise = cachedPosterOverview(title);
  if (!promise) {
    if (posters.size >= 300) posters.delete(posters.keys().next().value);
    promise = loadOverview(api, title);
    posters.set(key, { promise, expiresAt: Date.now() + 300000 });
  }
  try {
    const overview = await promise;
    return httpUrl(overview?.game.background_image);
  } catch (error) {
    if (posters.get(key)?.promise === promise) posters.delete(key);
    throw error;
  }
}
