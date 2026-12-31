import { optionalGameData } from './gamesApi.js';
import { matchImporterTitle, relatedGameTitles } from './importerMatching.js';
import { cachedPosterOverview } from './importerPosters.js';

// Serijal dohvati jednom po igri.
export function createImporterLookup(api, keys, { byTitle = false, signal } = {}) {
  const options = { work: 'import', signal };
  const unique = [...new Set(keys)];
  const matches = new Map();
  const overviews = new Map();
  const series = new Map();
  const failed = new Map();

  return async key => {
    if (!matches.has(key)) {
      const start = unique.indexOf(key);
      const ids = new Set();
      const size = byTitle && start === 0 ? 10 : 25;
      for (const value of unique.slice(start, start + size)) {
        const poster = byTitle && await cachedPosterOverview(value)?.catch(optionalGameData);
        if (poster && relatedGameTitles(poster.game.name, value)) {
          const id = String(poster.game.id);
          matches.set(value, id);
          overviews.set(id, poster);
          continue;
        }
        const id = byTitle ? await matchImporterTitle(api, value, options).catch(optionalGameData) : String(value).replace(/^0+(?=[1-9])/, '');
        matches.set(value, id);
        if (id) ids.add(id);
      }
      const batch = [...ids].filter(id => !overviews.has(id) && /^[1-9]\d{0,9}$/.test(id));
      if (batch.length > 1) {
        try {
          const data = await api.getGameMetadata(batch, options);
          for (const id of batch) overviews.set(id, data.get(id) || null);
        } catch (error) {
          // Ne ponavljaj neuspjelu grupu po igri.
          for (const id of batch) failed.set(id, error);
          throw error;
        }
      }
    }
    const id = matches.get(key);
    if (!id) return null;
    if (failed.has(id)) throw failed.get(id);
    if (!overviews.has(id)) overviews.set(id, await api.getGameOverview(id, options));
    const overview = overviews.get(id);
    if (!overview?.game?.id || String(overview.game.id) !== id || (byTitle && !relatedGameTitles(overview.game.name, key))) return null;
    if (!series.has(id)) {
      const data = await api.getGameSeries(id, options).catch(optionalGameData);
      series.set(id, data?.results || []);
    }
    return { ...overview, series: series.get(id) };
  };
}

export async function loadImporterMetadata(api, title, lookup = createImporterLookup(api, [title], { byTitle: true })) {
  const data = await lookup(title);
  if (!data) return null;
  const { game: details, screenshots, series } = data;
  return {
    title: details.name,
    game_api_id: String(details.id),
    image_url: details.background_image || null,
    background_image: details.background_image || null,
    description: details.description_raw || null,
    genre: details.genres?.map(item => item.name).join(', ') || null,
    publisher: details.publishers?.map(item => item.name).join(', ') || null,
    release_date: details.released || null,
    metacritic_score: details.metacritic ?? null,
    esrb_rating: details.esrb_rating?.name || null,
    website_url: details.website || null,
    developers: JSON.stringify(details.developers?.map(item => item.name) || []),
    genres_list: JSON.stringify(details.genres?.map(item => item.name) || []),
    platforms_list: JSON.stringify(details.platforms?.map(item => item.platform.name) || []),
    publishers_list: JSON.stringify(details.publishers?.map(item => item.name) || []),
    screenshot_urls: JSON.stringify((screenshots || []).map(item => item.image)),
    series_games: JSON.stringify(series.map(game => ({
      id: game.id, name: game.name, released: game.released, background_image: game.background_image,
    }))),
  };
}
