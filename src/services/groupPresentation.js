import { computed } from 'vue';
import { locale, t } from '../i18n/index.js';

const plurals = computed(() => new Intl.PluralRules(locale.value));

export function groupGameCount(count) {
  const form = plurals.value.select(count);
  if (form === 'one') return t('groupCard.oneGame', [count]);
  if (form === 'few') return t('groupCard.fewGames', [count]);
  return t('groupCard.otherGames', [count]);
}

export function groupPosters(games) {
  return games
    .filter(game => game?.image_url || game?.background_image)
    .sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1))
    .slice(0, 4)
    .map(game => game.image_url || game.background_image);
}

export function groupStats(games) {
  let hours = 0;
  let points = 0;
  let rated = 0;
  for (const game of games) {
    hours += Number(game?.play_time) || 0;
    const rating = Number(game?.rating);
    if (rating > 0) {
      points += rating;
      rated++;
    }
  }
  return { hours, average: rated ? (points / rated).toFixed(1) : '–' };
}
