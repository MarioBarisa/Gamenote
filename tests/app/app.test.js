import './admin.test.js';
import './comparisonShare.test.js';
import './libraryShare.test.js';
import './frontend.test.js';
import './libraryComparison.test.js';
import './webAuth.test.js';
import './recap.test.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createApp, nextTick } from 'vue';
import { createPinia } from 'pinia';
import { createPersistedState } from 'pinia-plugin-persistedstate';
import { useThemeStore } from '../../src/stores/theme.js';
import daisyThemes from 'daisyui/theme/object';
import { fetchUserRows } from '../../src/services/libraryData.js';
import { newGamePlatforms, createGameForm, buildGameUpdate, todayISODate, endDateForStatus, changeGameStatus, parseGameDate, resetNewGameDates } from '../../src/services/gameForm.js';
import { shareLink } from '../../src/services/shareLink.js';
import { validateBackup } from '../../src/services/backupValidation.js';
import { getGamerCardStats, PLAYER_TITLES } from '../../src/services/gamerCard.js';
import { getProfileAchievements } from '../../src/services/profileAchievements.js';
import { createMomentInbox } from '../../src/services/momentEvents.js';
import { gameAwards, gameMoment, newAchievements, pendingAwards, celebrateGames, celebrateTotp } from '../../src/services/gameMoments.js';
import { cardDisplayPalette, CARD_THEMES, signatureForGenre, cardColorValue, loadCardColor, saveCardColor, loadCardTheme, saveCardTheme } from '../../src/services/cardAppearance.js';
const require = createRequire(import.meta.url);
const { appApi } = require('../../netlify/functions/lib/_appApi.js');
const { allowRequest } = require('../../netlify/functions/lib/_requestSafety.js');
const { avatarImage } = require('../../netlify/functions/lib/_avatarImage.js');
const { publicAddress, publicImageUrl, publicImageAddresses } = require('../../netlify/functions/lib/_publicImage.js');

test('animacije statusa zadano su isključene i pamte zaseban odabir', async () => {
  const data = new Map([['gamenote-theme', JSON.stringify({ animationsEnabled: false })]]);
  const storage = { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) };
  function loadTheme() {
    const pinia = createPinia().use(createPersistedState({ storage }));
    createApp({}).use(pinia);
    const theme = useThemeStore(pinia);
    theme.initTheme();
    return theme;
  }
  assert.equal(loadTheme().statusAnimationsEnabled, false);
  data.clear();
  const theme = loadTheme();
  assert.equal(theme.animationsEnabled, true);
  assert.equal(theme.statusAnimationsEnabled, false);
  theme.animationsEnabled = true;
  await nextTick();
  const restored = loadTheme();
  assert.equal(restored.animationsEnabled, true);
  assert.equal(restored.statusAnimationsEnabled, false);
  restored.animationsEnabled = false;
  restored.statusAnimationsEnabled = true;
  await nextTick();
  const reopened = loadTheme();
  assert.equal(reopened.animationsEnabled, false);
  assert.equal(reopened.statusAnimationsEnabled, true);
});

test('postignuća koriste pragove mobilne aplikacije', () => {
  assert.equal(getProfileAchievements([]).some(achievement => achievement.unlocked), false);
  const achievement = (games, id) => getProfileAchievements(games).find(item => item.id === id);
  assert.equal(achievement([{}], 'beginner').unlocked, true);
  assert.equal(achievement(Array.from({ length: 49 }, () => ({})), 'collector').unlocked, false);
  assert.equal(achievement(Array.from({ length: 50 }, () => ({})), 'collector').unlocked, true);
  const completed = Array.from({ length: 24 }, () => ({ status: 'completed' }));
  assert.equal(achievement([...completed, { status: 'playing' }], 'completion').unlocked, false);
  assert.equal(achievement([...completed, { status: 'completed' }], 'completion').unlocked, true);
  for (const [id, hours] of [['speed', 100], ['hardcore', 1000], ['legend', 3000]]) {
    assert.equal(achievement([{ play_time: hours - 0.5 }], id).unlocked, false);
    assert.equal(achievement([{ play_time: hours / 2 }, { play_time: String(hours / 2) }], id).unlocked, true);
  }
  const topRated = Array.from({ length: 9 }, () => ({ rating: 5 }));
  assert.equal(achievement([...topRated, { rating: 4.9 }, { rating: 6 }], 'goty').unlocked, false);
  assert.equal(achievement([...topRated, { rating: '5', status: 'backlog' }], 'goty').unlocked, true);
});

test('Platinum zahtijeva sva postignuća i aktivni TOTP', () => {
  const games = Array.from({ length: 50 }, (_, index) => ({
    status: index < 25 ? 'completed' : 'backlog',
    rating: index < 10 ? 5 : null,
    play_time: 60,
  }));
  const platinum = (games, totp = true) => getProfileAchievements(games, totp).find(achievement => achievement.id === 'platinum').unlocked;
  assert.equal(getProfileAchievements(games).length, 9);
  assert.equal(getProfileAchievements(games, true).find(achievement => achievement.id === 'totp').unlocked, true);
  assert.equal(platinum(games, false), false);
  assert.equal(platinum(games), true);
  assert.equal(platinum(games.slice(0, 49)), false);
  assert.equal(platinum(games.map((game, index) => index === 24 ? { ...game, status: 'playing' } : game)), false);
  assert.equal(platinum(games.map((game, index) => index === 0 ? { ...game, play_time: 59 } : game)), false);
  assert.equal(platinum(games.map((game, index) => index === 0 ? { ...game, rating: 4 } : game)), false);
});

test('dohvat profilne slike traži sesiju i vraća sliku za izvoz', async () => {
  const bytes = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');
  const options = {
    ip: 'card-avatar-test',
    env: { VITE_SUPABASE_URL: 'https://supabase.test', VITE_SUPABASE_ANON_KEY: 'anon' },
    fetch: async url => {
      if (url.endsWith('/auth/v1/user')) return Response.json({ id: 'card-avatar-user' });
      throw new Error('Vanjske slike imaju zaseban dohvat');
    },
    fetchImage: async (url, init) => {
      assert.equal(url, 'https://i.ibb.co/fixture/avatar.png');
      assert.equal(init.redirect, 'manual');
      return new Response(bytes, { headers: { 'content-type': 'image/png' } });
    },
  };
  const payload = { action: 'avatar-image', url: 'https://i.ibb.co/fixture/avatar.png' };
  assert.equal((await appApi(payload, null, options)).status, 401);
  const result = await appApi(payload, 'Bearer fixture', options);
  assert.equal(result.status, 200);
  assert.equal(result.data.image, `data:image/png;base64,${bytes.toString('base64')}`);
});

test('profilna podržava oba ImgBB hosta i provjerava svako preusmjeravanje', async () => {
  const png = Buffer.from('89504e470d0a1a0a', 'hex');
  const calls = [];
  const result = await avatarImage('https://i.ibb.co/fixture/avatar.png', async url => {
    calls.push(url);
    if (calls.length === 1) return new Response(null, { status: 302, headers: { location: 'https://i.ibb.co.com/fixture/avatar.png' } });
    return new Response(png, { headers: { 'content-type': 'image/png' } });
  });
  assert.equal(result.status, 200);
  assert.deepEqual(calls, ['https://i.ibb.co/fixture/avatar.png', 'https://i.ibb.co.com/fixture/avatar.png']);
  let requests = 0;
  const rejected = await avatarImage('https://i.ibb.co/fixture/avatar.png', async () => {
    requests++;
    return new Response(null, { status: 302, headers: { location: 'https://127.0.0.1/private' } });
  });
  assert.equal(rejected.status, 502);
  assert.equal(requests, 1);
});

test('profilna prihvaća proizvoljan javni URL slike', async () => {
  const result = await avatarImage('https://photos.example.org/users/portrait.png', async url => {
    assert.equal(url, 'https://photos.example.org/users/portrait.png');
    return new Response(Buffer.from('89504e470d0a1a0a', 'hex'), { headers: { 'content-type': 'image/png' } });
  });
  assert.equal(result.status, 200);
  assert.ok(publicImageUrl('http://photos.example.org/users/portrait.png'));
});

test('DNS slike odbija privatne i miješane IP adrese', async () => {
  for (const ip of ['127.0.0.1', '10.1.2.3', '100.64.1.2', '169.254.1.2', '172.16.1.2', '192.168.1.2', '198.18.1.2', '0.0.0.0', '::1', '::', '::ffff:127.0.0.1', 'fc00::1', 'fe80::1', '2001:db8::1', '2002:7f00:1::']) assert.equal(publicAddress(ip), false, ip);
  for (const ip of ['1.1.1.1', '8.8.8.8', '2606:4700:4700::1111']) assert.equal(publicAddress(ip), true, ip);
  const url = new URL('https://photos.example.org/portrait.png');
  await assert.rejects(publicImageAddresses(url, async () => [{ address: '1.1.1.1', family: 4 }, { address: '127.0.0.1', family: 4 }]), /nije javna/);
  assert.deepEqual(await publicImageAddresses(url, async () => [{ address: '1.1.1.1', family: 4 }]), [{ address: '1.1.1.1', family: 4 }]);
});

test('boja kartice čuva se po korisniku i prilagođava tekst', () => {
  const original = globalThis.localStorage;
  const saved = new Map();
  globalThis.localStorage = { getItem: key => saved.get(key), setItem: (key, value) => saved.set(key, value) };
  try {
    saveCardColor('user-a', '#174b92');
    assert.equal(loadCardColor('user-a'), '#174b92');
    assert.equal(loadCardColor('user-b'), 'signature');
    saveCardColor('user-a', 'url(https://invalid.test)');
    assert.equal(loadCardColor('user-a'), '#174b92');
    saveCardColor('user-a', 'signature');
    assert.equal(loadCardColor('user-a'), 'signature');
    for (const theme of CARD_THEMES) {
      saveCardColor('user-a', theme.value);
      assert.equal(loadCardColor('user-a'), theme.value);
      assert.equal(cardColorValue(theme.value, 'Action'), theme.color);
    }
    saved.set('gamenote.gamercard.color.user-a', 'auto');
    assert.equal(loadCardColor('user-a'), 'signature');
    saveCardTheme('user-a', 'theme:dim');
    assert.equal(loadCardTheme('user-a'), 'theme:dim');
    assert.equal(loadCardTheme('user-b'), '');
    saveCardColor('user-a', '#abcdef');
    assert.equal(loadCardTheme('user-a'), 'theme:dim');
  } finally { globalThis.localStorage = original; }
});

test('Gamenote signature bira daisyUI paletu prema omiljenom žanru', () => {
  assert.equal(signatureForGenre('Action').label, 'Autumn');
  assert.equal(signatureForGenre('RPG').label, 'Dracula');
  for (const genre of ['Horror', 'horor', 'Survival Horror']) assert.equal(signatureForGenre(genre).label, 'Halloween');
  assert.equal(signatureForGenre('  aDvEnTuRe  ').label, 'Dim');
  assert.equal(signatureForGenre('Strategy').label, 'Night');
  for (const genre of ['Puzzle', 'Funny', 'Edu', 'Educational']) assert.equal(signatureForGenre(genre).label, 'Winter');
  for (const genre of ['Indie', 'Arcade', 'Party', 'Gacha']) assert.equal(signatureForGenre(genre).label, 'Cyberpunk');
  assert.equal(signatureForGenre('Music').label, 'Synthwave');
  assert.equal(signatureForGenre('').label, 'Sunset');
  assert.equal(signatureForGenre('Unknown genre').label, 'Sunset');
  assert.equal(cardColorValue('signature', 'Action'), signatureForGenre('Action').color);
  assert.equal(cardColorValue('#abcdef', 'Action'), '#abcdef');
});

test('titule napreduju i nakon 500 sati', () => {
  const titles = new Set();
  for (let index = 0; index < PLAYER_TITLES.length; index++) {
    const tier = PLAYER_TITLES[index];
    assert.equal(getGamerCardStats([{ play_time: tier.hours }]).level, tier.label);
    if (index > 0) assert.equal(getGamerCardStats([{ play_time: tier.hours - 0.1 }]).level, PLAYER_TITLES[index - 1].label);
    titles.add(tier.label);
  }
  assert.equal(titles.size, 10);
  assert.equal(getGamerCardStats([{ play_time: 2500 }]).level, 'Spirit guide');
  assert.equal(getGamerCardStats([{ play_time: 5000 }]).level, 'Archon');
  assert.equal(getGamerCardStats([{ play_time: 10000 }]).level, 'Professional');
  assert.equal(getGamerCardStats([{ play_time: 20000 }]).level, 'Oblivion caster');
  assert.notEqual(getGamerCardStats([{ play_time: 500 }]).level, getGamerCardStats([{ play_time: 10000 }]).level);
});

test('svih 35 paleta koristi isključivo izvorne daisyUI tokene', () => {
  assert.equal(CARD_THEMES.length, Object.keys(daisyThemes).length);
  for (const theme of CARD_THEMES) {
    const original = daisyThemes[theme.value.slice(6)];
    const palette = cardDisplayPalette(theme.value, 'Action');
    assert.deepEqual(palette, {
      background: original['--color-base-100'],
      foreground: original['--color-base-content'],
      surface: original['--color-base-200'],
      surfaceContent: original['--color-base-content'],
      watermark: original['--color-base-300'],
      primary: original['--color-primary'],
      primaryContent: original['--color-primary-content'],
      secondary: original['--color-secondary'],
      accent: original['--color-accent'],
      success: original['--color-success'],
      info: original['--color-info'],
    });
    assert.ok(new Set(Object.values(palette)).size >= 4);
  }
  assert.equal(cardDisplayPalette('signature', 'Adventure').background, daisyThemes.dim['--color-base-100']);
  assert.equal(cardDisplayPalette('signature', 'Puzzle').background, daisyThemes.pastel['--color-base-100']);
  assert.equal(cardDisplayPalette('theme:cyberpunk', 'RPG').background, daisyThemes.cyberpunk['--color-base-100']);
});

test('dohvat profilne slike odbija lokalne adrese i aktivni sadržaj', async () => {
  for (const url of ['file:///etc/passwd', 'http://localhost/a.png', 'http://0x7f000001/a.png', 'http://2130706433/a.png', 'https://i.ibb.co@127.0.0.1/a.png', 'https://user:pass@example.org/a.png', 'http://169.254.169.254/latest/', 'https://[::1]/a.png', 'https://[::ffff:127.0.0.1]/a.png', 'http://192.168.1.2/a.png', 'data:image/png;base64,AA']) {
    const result = await avatarImage(url, () => { throw new Error('Nedopušten vanjski poziv'); });
    assert.equal(result.status, 400);
  }
  for (const type of ['text/html', 'image/svg+xml', 'image/png']) {
    const result = await avatarImage('https://i.ibb.co/fixture/avatar.png', async () => new Response('<svg onload="alert(1)"/>', { headers: { 'content-type': type } }));
    assert.notEqual(result.status, 200);
  }
});

test('dohvat profilne slike prekida prevelik stream', async () => {
  let cancelled = false;
  const body = new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array(2 * 1024 * 1024));
      controller.enqueue(new Uint8Array(2 * 1024 * 1024));
    },
    cancel() { cancelled = true; },
  });
  const result = await avatarImage('https://i.ibb.co/fixture/avatar.png', async () => new Response(body, { headers: { 'content-type': 'image/png' } }));
  assert.equal(result.status, 413);
  assert.equal(cancelled, true);
});

test('kartica računa sate, omiljene podatke i statuse', () => {
  const stats = getGamerCardStats([
    { title: 'A', play_time: '12.5', genre: 'RPG, RPG,  ', status: 'completed' },
    { title: 'B', play_time: 30, genre: 'RPG, Action', status: 'playing' },
    { title: 'C', play_time: -10, genre: '  ', status: 'playing' },
    { title: 'D', play_time: 'invalid', status: 'wishlist' },
  ]);
  assert.equal(stats.hours, 42.5);
  assert.equal(stats.total, 4);
  assert.equal(stats.completed, 1);
  assert.equal(stats.playing, 2);
  assert.equal(stats.completionRate, 25);
  assert.equal(stats.favoriteGame.title, 'B');
  assert.deepEqual(stats.favoriteGenre, { name: 'RPG', count: 2 });
  assert.equal(stats.dominant.label, 'Playing');
});

test('kartica ima prazno stanje i prepoznaje vodeći status', () => {
  const empty = getGamerCardStats([]);
  assert.equal(empty.completionRate, 0);
  assert.equal(empty.favoriteGame, null);
  assert.equal(empty.favoriteGenre, null);
  assert.equal(empty.dominant, null);
  assert.equal(getGamerCardStats([{ title: 'Bez sati', play_time: 0 }]).favoriteGame, null);
  for (const status of ['backlog', 'playing', 'completed', 'paused', 'dropped', 'wishlist']) {
    const stats = getGamerCardStats([{ status }]);
    assert.equal(stats.dominant.key, status);
  }
  const tied = getGamerCardStats([{ status: 'completed' }, { status: 'playing' }]);
  assert.equal(tied.dominant.label, 'Playing');
});

test('paginacija poštuje manji serverski limit', async () => {
  const source = Array.from({ length: 1005 }, (_, id) => ({ id }));
  const offsets = [];
  const database = { from() { return {
    select() { return this; }, eq() { return this; }, order() { return this; },
    range(offset) { offsets.push(offset); return { count: source.length, data: source.slice(offset, offset + 400) }; },
  }; } };
  assert.deepEqual(await fetchUserRows(database, 'games', 'user'), source);
  assert.deepEqual(offsets, [0, 400, 800]);
});

test('paginacija odbija promjenu broja i prekinuti dohvat', async () => {
  let calls = 0;
  const database = { from() { return {
    select() { return this; }, eq() { return this; }, order() { return this; },
    range() { calls++; return { count: calls === 1 ? 2 : 3, data: [{ id: calls }] }; },
  }; } };
  await assert.rejects(fetchUserRows(database, 'games', 'user'), /promijenjeni/);
  const signal = AbortSignal.abort();
  await assert.rejects(fetchUserRows(database, 'games', 'user', { signal }), { name: 'AbortError' });
});

test('obrazac čuva nulu i usklađuje PSN postotak', () => {
  const form = createGameForm({ title: 'Igra', platform: 'PC', play_time: 0, progress_mode: 'trophies_psn', progress_value: 4, progress_total: 4, achievement_percent: 25 });
  assert.equal(form.progress_mode, 'trophies_psn');
  const update = buildGameUpdate(form);
  assert.equal(update.play_time, 0);
  assert.equal(update.achievement_percent, 100);
  assert.equal(createGameForm({ notes: null }).notes, '');
  assert.throws(() => buildGameUpdate({ ...form, play_time: -1 }), /Vrijeme/);
  assert.throws(() => buildGameUpdate({ ...form, progress_value: 5 }), /Napredak/);
  assert.throws(() => buildGameUpdate({ ...form, start_date: '2026-02-01', end_date: '2026-01-01' }), /Datum/);
});

test('pomoćni datumi automatski pune početak i kraj', () => {
  assert.match(todayISODate(), /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(endDateForStatus('completed'), todayISODate());
  assert.equal(endDateForStatus('dropped'), todayISODate());
  assert.equal(endDateForStatus('completed', '2024-01-01'), '2024-01-01');
  assert.equal(endDateForStatus('playing'), undefined);
  assert.equal(endDateForStatus('paused', '2024-01-01'), '2024-01-01');
});

test('lokalna ponoć ljeti i zimi čuva kalendarski dan', () => {
  const previous = process.env.TZ;
  try {
    for (const [zone, summer, winter] of [
      ['Europe/Zagreb', '22:00', '23:00'],
      ['America/Los_Angeles', '07:00', '08:00'],
      ['UTC', '00:00', '00:00'],
    ]) {
      process.env.TZ = zone;
      for (const [month, hour] of [['07', summer], ['01', winter]]) {
        const day = zone === 'Europe/Zagreb' ? '14' : '15';
        const midnight = Date.parse(`2025-${month}-${day}T${hour}:00Z`);
        assert.equal(todayISODate(new Date(midnight - 1)), `2025-${month}-14`);
        assert.equal(todayISODate(new Date(midnight + 1)), `2025-${month}-15`);
      }
      for (const suffix of ['', 'T00:00:00Z', 'T23:59:00-08:00']) {
        assert.equal(todayISODate(parseGameDate('2025-01-01' + suffix)), '2025-01-01');
      }
    }
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
});

test('prvi izbor statusa i promjene prije spremanja', () => {
  const today = todayISODate();
  const base = { title: 'Igra', platform: 'PC' };
  for (const status of ['playing', 'paused', 'completed', 'dropped', 'backlog', 'wishlist']) {
    const form = { ...base, status: '', start_date: '', end_date: '' };
    resetNewGameDates(form);
    assert.equal(form.start_date, today);
    changeGameStatus(form, status);
    const row = buildGameUpdate(form);
    assert.equal(row.start_date, ['backlog', 'wishlist'].includes(status) ? null : today);
    assert.equal(row.end_date, ['completed', 'dropped'].includes(status) ? today : null);
    for (const previous of ['wishlist', 'backlog']) {
      const edit = createGameForm({ ...base, status: previous });
      changeGameStatus(edit, status);
      assert.equal(edit.start_date, status === 'playing' ? today : '');
      assert.equal(edit.end_date, row.end_date || '');
      changeGameStatus(edit, previous);
      assert.equal(edit.start_date, '');
      assert.equal(edit.end_date, row.end_date || '');
    }
  }
  for (const status of ['completed', 'dropped']) {
    const form = createGameForm({ ...base, status: 'playing', start_date: today });
    changeGameStatus(form, status);
    changeGameStatus(form, 'playing');
    changeGameStatus(form, 'wishlist');
    assert.equal(form.end_date, today);
    assert.equal(form.start_date, today);
  }
});

test('uređivanje čuva timestamp i odbija obrnuti raspon', () => {
  const original = { title: 'A', platform: 'PC', status: 'completed', start_date: '2025-01-10T23:50:00Z', end_date: '2025-02-20T00:00:00Z' };
  const form = createGameForm(original);
  changeGameStatus(form, 'playing');
  const update = buildGameUpdate(form, original);
  assert.equal(update.start_date, original.start_date);
  assert.equal(update.end_date, original.end_date);
  for (const start_date of [undefined, null, '', '2025-02-20']) {
    assert.equal(buildGameUpdate({ ...form, start_date }).start_date, start_date || null);
  }
  const waiting = createGameForm({ ...original, status: 'backlog', start_date: null });
  changeGameStatus(waiting, 'playing');
  assert.equal(waiting.end_date, '2025-02-20');
  assert.throws(() => buildGameUpdate(waiting), /Datum završetka ne može biti prije datuma početka igranja/);
});

test('backup provjerava verziju i sve veze', () => {
  const data = { version: 1, games: [{ id: 'game', title: 'Igra' }], groups: [{ id: 'group', name: 'Grupa' }], gameGroups: [{ game_id: 'game', group_id: 'group' }] };
  assert.equal(validateBackup(data), data);
  assert.throws(() => validateBackup({ ...data, version: 2 }), /verzija/);
  assert.throws(() => validateBackup({ ...data, gameGroups: [{ game_id: 'foreign-game', group_id: 'group' }] }), /Veze/);
  assert.throws(() => validateBackup({ ...data, gameGroups: [data.gameGroups[0], data.gameGroups[0]] }), /ponovljenu/);
});

test('serverski katalog kodira pretragu i skriva ključ', async () => {
  let target, auth;
  const response = await appApi({ action: 'games', path: '/games', params: { search: 'Ratchet & Clank' } }, null, {
    ip: 'catalog-test', env: { GAMES_API_KEY: 'fixture-secret' }, fetch: async (url, init) => { auth = init.headers.Authorization; target = new URL(url); return Response.json({ results: [] }); },
  });
  assert.equal(response.status, 200);
  assert.equal(target.searchParams.get('search'), 'Ratchet & Clank');
  assert.equal(auth, 'Bearer fixture-secret');
  assert.equal(target.href.includes('fixture-secret'), false);
  assert.equal(JSON.stringify(response).includes('fixture-secret'), false);
});

test('proxy odbija druge izvore i prijenos bez prijave', async () => {
  let requests = 0;
  const options = { ip: 'invalid-test', fetch: () => { requests++; throw new Error(); } };
  assert.equal((await appApi({ action: 'games', path: '/games/../../private' }, null, options)).status, 400);
  assert.equal((await appApi({ action: 'news', feed: 'https://private.test' }, null, options)).status, 400);
  assert.equal((await appApi({ action: 'avatar', image: 'AAAA' }, null, options)).status, 401);
  assert.equal(requests, 0);
});

test('prijenos odbija SVG i preveliku sliku', async () => {
  let requests = 0;
  const options = { ip: 'upload-test', env: { VITE_SUPABASE_URL: 'https://supabase.test', VITE_SUPABASE_ANON_KEY: 'anon', IMGBB_API_KEY: 'secret' }, fetch: async () => { requests++; return Response.json({ id: 'upload-test' }); } };
  for (const image of [Buffer.from('<svg onload="alert(1)"/>').toString('base64'), 'A'.repeat(4200001)]) {
    assert.equal((await appApi({ action: 'avatar', image }, 'Bearer fixture', options)).status, 400);
  }
  assert.equal(requests, 2);
});

test('ograničenje zahtjeva odvaja korisnike', () => {
  assert.equal(allowRequest('limit-test:a', 1), true);
  assert.equal(allowRequest('limit-test:a', 1), false);
  assert.equal(allowRequest('limit-test:b', 1), true);
});

test('OG metapodaci ne umeću HTML i čuvaju odgovor', async () => {
  const { default: ogShared } = await import('../../netlify/edge-functions/og-shared.js');
  const originalFetch = globalThis.fetch;
  const originalDeno = globalThis.Deno;
  globalThis.Deno = { env: { get: () => 'fixture-key' } };
  globalThis.fetch = async () => Response.json({ name: '"><script>alert(1)</script>', description_raw: 'Opis & citat "', background_image: 'https://images.test/image.jpg' });
  try {
    const response = await ogShared(new Request('https://gamenote.test/shared?id=123', { headers: { 'user-agent': 'Discordbot' } }), {
      next: async () => new Response('<html lang="hr"><head></head><body></body></html>', { status: 203, headers: { 'content-type': 'text/html', 'x-fixture': 'preserved' } }),
    });
    assert.equal(response.status, 203);
    assert.equal(response.headers.get('x-fixture'), 'preserved');
    const html = await response.text();
    assert.equal(html.includes('<script>'), false);
    assert.ok(html.includes('&quot;&gt;&lt;script&gt;'));
  } finally {
    globalThis.fetch = originalFetch;
    globalThis.Deno = originalDeno;
  }
});

test('dijeljenje kopira poveznicu samo kad je potrebno', async context => {
  const url = 'https://example.test/shared?id=42';
  const copied = [];
  const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  context.after(() => Object.defineProperty(globalThis, 'navigator', original));
  const device = { clipboard: { writeText: value => copied.push(value) } };
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: device });
  assert.equal(await shareLink(url), true);
  device.share = async data => assert.deepEqual(data, { url });
  assert.equal(await shareLink(url), false);
  device.share = () => Promise.reject(new DOMException('Cancel', 'AbortError'));
  assert.equal(await shareLink(url), false);
  device.share = () => Promise.reject(new Error('Unavailable'));
  assert.equal(await shareLink(url), true);
  assert.deepEqual(copied, [url, url]);
});

test('Game moments distinguish additions, status changes and exact completion', () => {
  const playing = { status: 'playing' };
  assert.equal(gameMoment(playing), 'added');
  for (const status of ['backlog', 'playing', 'paused', 'dropped', 'completed', 'wishlist']) {
    const game = { status };
    assert.equal(gameMoment(game, { status: status === 'playing' ? 'paused' : 'playing' }), status);
    assert.equal(gameMoment({ ...game, rating: 5 }, game), null);
  }
  const almost = { status: 'completed', progress_value: 999, progress_total: 1000, achievement_percent: 100 };
  const full = { ...almost, progress_value: 1000 };
  assert.equal(gameMoment(almost, playing), 'completed');
  assert.equal(gameMoment({ status: 'completed', achievement_percent: 99.9 }, playing), 'completed');
  assert.equal(gameMoment({ status: 'completed', achievement_percent: 100 }, playing), 'completed');
  assert.equal(gameMoment({ ...full, progress_total: 0 }, playing), 'completed');
  for (const status of ['playing', 'paused', 'backlog', 'wishlist']) {
    const finished = { ...full, status };
    assert.equal(gameMoment(finished, almost), status);
    assert.equal(gameMoment(finished, { ...almost, status }), null);
    assert.equal(gameMoment(full, finished), 'perfect');
  }
  assert.equal(gameMoment(full, almost), 'perfect');
  assert.equal(gameMoment({ ...full, status: 'dropped' }, almost), 'dropped');
  assert.equal(gameMoment(full), 'perfect');
  assert.equal(gameMoment(full, full), null);
});

test('Only achievements unlocked by the current action appear', () => {
  const games = Array.from({ length: 50 }, () => ({ status: 'completed', rating: 5, play_time: 60 }));
  const ids = items => items.map(item => item.id);
  assert.deepEqual(ids(newAchievements([], games.slice(0, 1))), ['beginner']);
  assert.deepEqual(ids(newAchievements(games, games, true)), []);
  assert.deepEqual(ids(newAchievements(games, games, false, true)), ['platinum', 'totp']);
  assert.deepEqual(ids(newAchievements(games.slice(0, 49), games, true)), ['collector', 'legend', 'platinum']);
});

test('Batch awards count each confirmed game once, including rows already cached', () => {
  const first = { id: 1, play_time: 80 };
  const second = { id: 2, play_time: 20 };
  const changes = [{ game: first, previous: { id: 1, play_time: 70 } }, { game: second }];
  for (const library of [[first], [first, second]]) {
    assert.deepEqual(gameAwards(library, changes, false).map(item => item.id), ['speed']);
  }
});

test('Pending moments are delivered once and only to their owner', () => {
  const inbox = createMomentInbox('a');
  const received = [];
  try {
    celebrateGames('b', [{ game: { id: 2 } }]);
    celebrateGames('a', [{ game: { id: 1 } }]);
    celebrateTotp('a', []);
    inbox.connect(detail => received.push(detail));
    assert.deepEqual(received.map(event => event.ownerId), ['a', 'a']);
    assert.equal(received[0].changes[0].game.id, 1);
    assert.equal(received[1].awards[0].id, 'totp');
    celebrateTotp('b', []);
  } finally {
    inbox.close();
  }
  celebrateTotp('a', []);
  assert.equal(received.length, 2);
});

test('Two adds sharing a refreshed library cross Collector once', () => {
  const games = Array.from({ length: 51 }, (_, id) => ({ id }));
  const actions = games.slice(49).map(game => ({ changes: [{ game }] }));
  assert.deepEqual(pendingAwards(games, actions).map(item => item.id), ['collector']);
});

test('A later edit cannot erase an earlier unlock during the same read', () => {
  const game = { id: 1, play_time: 1 };
  const milestone = { ...game, play_time: 100 };
  const actions = [
    { changes: [{ game: milestone, previous: game }] },
    { changes: [{ game, previous: milestone }] },
  ];
  assert.deepEqual(pendingAwards([game], actions).map(item => item.id), ['speed']);
});

test('nova igra nudi samo dostupne platforme i Other bez promjene starih zapisa', () => {
  const platforms = ['PC (Microsoft Windows)', 'PC', 'Xbox Series X|S', 'MS-DOS'].map(name => ({ platform: { name } }));
  assert.deepEqual(newGamePlatforms({ platforms }), { options: ['PC', 'Xbox Series X/S', 'Other'], selected: '' });
  assert.deepEqual(newGamePlatforms({ platforms: [{ name: 'PlayStation 2' }] }), { options: ['Other'], selected: 'Other' });
  assert.deepEqual(newGamePlatforms({}), { options: ['Other'], selected: 'Other' });
  assert.deepEqual(newGamePlatforms({ platform: 'PC', platforms_list: '["Android"]' }), { options: ['Android', 'Other'], selected: 'Android' });
  assert.equal(createGameForm({ platform: 'PlayStation 2' }).platform, 'PlayStation 2');
});

test('katalog ograničava profil i slične igre na odgovarajuće rute', async () => {
  const options = { env: { GAMES_API_KEY: 'fixture' }, fetch: async url => Response.json({ include: url.searchParams.get('include') }) };
  const call = (path, params = {}) => appApi({ action: 'games', path, params }, null, options);
  const include = 'profile,time-to-beat';
  for (const path of ['/games/42', '/games/42/overview']) {
    assert.equal((await call(path, { include })).data.include, include);
    assert.equal((await call(path, { include: 'all' })).status, 400);
  }
  assert.equal((await call('/games/42/similar')).status, 200);
  assert.equal((await call('/games/42/similar', { include })).status, 400);
  assert.equal((await call('/games/invalid/similar')).status, 400);
});

test('katalog dopušta 25 ID-jeva samo na metadata ruti', async () => {
  const ids = Array(25).fill('1234567890').join(',');
  const calls = [];
  const options = { env: { GAMES_API_KEY: 'fixture' }, fetch: async url => {
    calls.push(url.pathname);
    return Response.json({});
  } };
  const call = (path, params) => appApi({ action: 'games', path, params }, null, options);
  assert.equal((await call('/games/metadata', { ids })).status, 200);
  assert.equal((await call('/games/12/overview', {})).status, 200);
  for (const invalid of ['1,0', '01', '1,,2', '12345678901', Array(26).fill('1').join(',')]) {
    assert.equal((await call('/games/metadata', { ids: invalid })).status, 400);
  }
  for (const path of ['/games', '/games/match', '/games/12/overview', '/games/metadata/overview']) {
    assert.equal((await call(path, { ids: '1' })).status, 400);
  }
  assert.equal((await call('/games', { search: ids })).status, 400);
  assert.deepEqual(calls, ['/api/games/metadata', '/api/games/12/overview']);
});

test('privremeni odgovor kataloga ne ulazi u cache, stvaran prazan rezultat se dijeli', async () => {
  const calls = [];
  const options = { env: { GAMES_API_KEY: 'fixture' }, fetch: async (_, init) => {
    calls.push(init.headers['X-Gamenote-Work']);
    if (calls.length <= 2) return Response.json({}, { status: calls.length === 1 ? 200 : 404,
      headers: { 'X-Gamenote-Fallback': '1', 'Retry-After': '3' } });
    return Response.json({ results: [] });
  } };
  const query = { action: 'games', path: '/games', params: { search: 'Test dostupnosti' } };
  for (let i = 0; i < 2; i++) {
    const failure = await appApi({ ...query, work: 'import' }, null, options);
    assert.equal(failure.status, 503);
    assert.equal(failure.retryAfter, 3);
  }
  assert.deepEqual((await appApi(query, null, options)).data, { results: [] });
  assert.deepEqual((await appApi({ ...query, work: 'import' }, null, options)).data, { results: [] });
  assert.deepEqual(calls, ['import', 'import', undefined]);
});
