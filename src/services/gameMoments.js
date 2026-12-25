import { GAME_STATUS_MAP, statusFromLegacy } from '../constants/gameStatus.js';
import { cardProgress } from './cardProgress.js';
import { getProfileAchievements } from './profileAchievements.js';
import { moments } from './momentEvents.js';

export { moments };

export function gameMoment(game, previous) {
  const status = game.status || statusFromLegacy(game);
  const oldStatus = previous && (previous.status || statusFromLegacy(previous));
  const changed = status !== oldStatus;
  if (cardProgress(game).percent === 100 &&
      (!previous || cardProgress(previous).percent !== 100 || (changed && status === 'completed'))) return 'perfect';
  if (!previous && status !== 'completed') return 'added';
  return changed && GAME_STATUS_MAP[status] ? status : null;
}

export function newAchievements(before, after, hadTotp, hasTotp = hadTotp) {
  const unlocked = new Set(getProfileAchievements(before, hadTotp).filter(item => item.unlocked).map(item => item.id));
  return getProfileAchievements(after, hasTotp).filter(item => item.unlocked && !unlocked.has(item.id));
}

export function gameAwards(library, changes, totp) {
  const ids = new Set(changes.map(({ game }) => game.id));
  const unchanged = library.filter(game => !ids.has(game.id));
  const before = [...unchanged];
  const after = [...unchanged];
  for (const { game, previous } of changes) {
    if (previous) before.push(previous);
    after.push(game);
  }
  return newAchievements(before, after, totp);
}

export function pendingAwards(library, actions) {
  const snapshot = new Map(library.map(game => [game.id, game]));
  const awards = new Map();
  // Poništi kasnije promjene prije ranijih izračuna.
  for (const { changes, totp } of [...actions].reverse()) {
    for (const item of gameAwards([...snapshot.values()], changes, totp)) awards.set(item.id, item);
    for (const { game, previous } of changes) {
      if (previous) snapshot.set(game.id, previous);
      else snapshot.delete(game.id);
    }
  }
  return [...awards.values()];
}

export function celebrateGames(ownerId, changes, library) {
  if (!changes.length) return;
  moments.dispatchEvent(new CustomEvent('saved', { detail: { ownerId, changes, library } }));
}

export function celebrateTotp(ownerId, games) {
  moments.dispatchEvent(new CustomEvent('unlocked', { detail: { ownerId, awards: newAchievements(games, games, false, true) } }));
}
