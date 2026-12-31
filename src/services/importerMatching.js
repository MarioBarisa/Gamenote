import { t } from '../i18n/index.js';
export function normalizeTitle(value) {
  return String(value || '').normalize('NFD').toLowerCase()
    .replace(/[™®©]/g, '').replace(/[:\-–—_]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function baseGameTitle(value) {
  return normalizeTitle(value)
    .replace(/[()[\]]/g, ' ')
    .replace(/\s+\d+(?:st|nd|rd|th)?\s+(?:anniversary|obljetnica)(?:\s+(?:celebration|update|event))?\s*$/i, '')
    .replace(/\s+(?:version|ver\.?|v)\s*\d+(?:\.\d+)+(?:\s+update)?\s*$/i, '')
    .replace(/\s+/g, ' ').trim();
}

export function relatedGameTitles(first, second) {
  if (!normalizeTitle(first) || !normalizeTitle(second)) return false;
  if (normalizeTitle(first) === normalizeTitle(second)) return true;
  const base = baseGameTitle(first);
  return base.length >= 5 && base === baseGameTitle(second);
}

export async function matchImporterTitle(api, title, options) {
  const normalized = normalizeTitle(title);
  let match = await api.matchGame(title, null, options);
  if (!match?.id || !relatedGameTitles(match.name, title)) {
    const search = await api.searchGames(title, 1, options);
    let matches = (search.results || []).filter(game => normalizeTitle(game.name) === normalized);
    if (!matches.length) matches = (search.results || []).filter(game => relatedGameTitles(game.name, title));
    if (!matches.length && baseGameTitle(title) !== normalized) {
      const baseSearch = await api.searchGames(baseGameTitle(title), 1, options);
      matches = (baseSearch.results || []).filter(game => relatedGameTitles(game.name, title));
    }
    if (matches.length !== 1 || !matches[0].id) return null;
    match = matches[0];
  }
  return String(match.id);
}

export function canonicalPlatform(value) {
  const name = String(value || '').trim().toLowerCase();
  if (['pc', 'steam', 'windows', 'pc (microsoft windows)'].includes(name)) return 'pc';
  if (['ps4', 'playstation 4'].includes(name)) return 'ps4';
  if (['ps5', 'playstation 5'].includes(name)) return 'ps5';
  return name;
}

export function otherPlatforms(rows, name, platform) {
  const result = new Set();
  for (const row of rows) {
    if (relatedGameTitles(row.title, name) && canonicalPlatform(row.platform) !== canonicalPlatform(platform)) {
      result.add(row.platform || t('common.unknownPlatform'));
    }
  }
  return [...result];
}
