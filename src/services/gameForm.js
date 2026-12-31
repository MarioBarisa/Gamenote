import { t } from '../i18n/index.js';
import { computePercent, PROGRESS_MODE_MAP } from '../constants/progressModes.js';
import { statusFromLegacy } from '../constants/gameStatus.js';

export function todayISODate(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function parseGameDate(value) {
  if (!value) return null;
  // Sačuvaj zapisani dan i kod timestampa.
  const date = new Date(value.slice(0, 10) + 'T12:00:00');
  return Number.isNaN(date.getTime()) ? null : date;
}

export function endDateForStatus(status, current = undefined, today = todayISODate()) {
  return (status === 'completed' || status === 'dropped') && !current ? today : current;
}

export function resetNewGameDates(form) {
  form.start_date = todayISODate();
  form.autoStart = true;
  form.end_date = '';
}

export function changeGameStatus(form, status) {
  const previous = form.status;
  if (previous === status) return;
  const today = todayISODate();
  const waiting = status === 'wishlist' || status === 'backlog';
  const wasWaiting = previous === 'wishlist' || previous === 'backlog';

  if (waiting && form.autoStart) {
    form.start_date = '';
    form.autoStart = false;
  } else if ((!previous && form.autoStart) || (wasWaiting && status === 'playing' && !form.start_date)) {
    form.start_date = today;
    form.autoStart = true;
  }
  form.end_date = endDateForStatus(status, form.end_date, today);
  form.status = status;
}

const supportedPlatforms = [
  'PC', 'PlayStation 5', 'PlayStation 4', 'Xbox Series X/S', 'Xbox One',
  'Nintendo Switch', 'Nintendo Switch 2', 'iOS', 'Android',
];

export function newGamePlatforms(game) {
  let list = game.platforms ?? game.platforms_list;
  if (typeof list === 'string') {
    try { list = JSON.parse(list); } catch { list = []; }
  }
  if (!Array.isArray(list) || !list.length) list = [game.platform];
  const names = new Set(list.map(item => {
    const name = String(item?.platform?.name ?? item?.name ?? item ?? '').trim().toLowerCase();
    if (name === 'pc (microsoft windows)') return 'pc';
    if (name === 'xbox series x|s') return 'xbox series x/s';
    return name;
  }));
  const options = supportedPlatforms.filter(name => names.has(name.toLowerCase()));
  const selected = options.includes(game.platform) ? game.platform : options.length > 1 ? '' : options[0] || 'Other';
  return { options: [...options, 'Other'], selected };
}

export function progressModeForPlatform(platform) {
  const value = String(platform || '').toLowerCase();
  if (value.includes('playstation')) return 'trophies_psn';
  if (value.includes('xbox')) return 'achievements_xbox';
  if (value === 'pc' || value.includes('steam')) return 'achievements_steam';
  if (value.includes('nintendo')) return 'completion_nintendo';
  if (value.includes('ios')) return 'achievements_gamecentre';
  return 'completion_standard';
}

export function createGameForm(game = {}, groupIds = []) {
  return {
    title: game.title ?? '', platform: game.platform ?? '', play_time: game.play_time ?? '',
    genre: game.genre ?? '', publisher: game.publisher ?? '', rating: game.rating ?? 0,
    notes: game.notes ?? '', start_date: game.start_date?.slice(0, 10) || '', end_date: game.end_date?.slice(0, 10) || '',
    autoStart: false,
    status: game.status || statusFromLegacy(game),
    progress_mode: game.progress_mode || 'completion_standard',
    progress_value: game.progress_value ?? null, progress_total: game.progress_total ?? null,
    progress_unit: game.progress_unit ?? '%', progress_source: game.progress_source ?? '',
    achievement_percent: game.achievement_percent ?? null, group_ids: [...groupIds],
  };
}

export function progressFields(form) {
  const value = form.progress_value === '' || form.progress_value == null ? null : Number(form.progress_value);
  const total = form.progress_total === '' || form.progress_total == null ? null : Number(form.progress_total);
  for (const number of [value, total]) {
    if (number != null && (!Number.isFinite(number) || number < 0)) throw new Error(t('gameForm.progressMustBeZeroOr'));
  }
  if (total > 0 && value > total && PROGRESS_MODE_MAP[form.progress_mode]?.kind !== 'rank') throw new Error(t('gameForm.progressCantBeHigherThan'));
  const fields = {
    progress_mode: form.progress_mode || null, progress_value: value, progress_total: total,
    progress_unit: form.progress_unit || null, progress_source: form.progress_source || null,
  };
  fields.achievement_percent = computePercent({ ...fields, achievement_percent: form.achievement_percent });
  return fields;
}

export function buildGameUpdate(form, original = {}) {
  if (!form.title?.trim() || !form.platform) throw new Error(t('gameForm.enterAGameTitleAnd'));
  const start = form.start_date?.slice(0, 10);
  const end = form.end_date?.slice(0, 10);
  if (start && end && start > end) throw new Error(t('gameForm.theEndDateCantBe'));
  const hours = form.play_time === '' || form.play_time == null ? null : Number(form.play_time);
  if (hours != null && (!Number.isFinite(hours) || hours < 0)) throw new Error(t('gameForm.playtimeMustBeZeroOr'));
  if (form.rating && (!Number.isInteger(Number(form.rating)) || form.rating < 1 || form.rating > 5)) throw new Error(t('gameForm.ratingMustBeBetween1'));
  return {
    title: form.title.trim(), platform: form.platform, play_time: hours,
    genre: form.genre || null, publisher: form.publisher || null, rating: Number(form.rating) || null,
    notes: form.notes || '',
    start_date: start && start === original.start_date?.slice(0, 10) ? original.start_date : start || null,
    end_date: end && end === original.end_date?.slice(0, 10) ? original.end_date : end || null,
    status: form.status || 'backlog', currently_playing: form.status === 'playing',
    ...progressFields(form), updated_at: new Date().toISOString(),
  };
}
