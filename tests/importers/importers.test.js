import './steam-relay.checks.js';
import './steam-library.checks.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { buildSteamRow, buildSteamPatch } from '../../src/services/steamImport.js';
import { buildPsnRow, buildPsnPatch, buildPsnIndex, matchPsnGame, findPsnTrophyTitle } from '../../src/services/psnImport.js';
import { matchSteamGame } from '../../src/services/steamImport.js';
import { otherPlatforms, relatedGameTitles } from '../../src/services/importerMatching.js';
import { resolveImporterGame } from '../../src/services/importerResolution.js';
import { useGamesApi } from '../../src/services/gamesApi.js';
import { createImporterLookup, loadImporterMetadata } from '../../src/services/importerMetadata.js';
import { loadImporterPoster } from '../../src/services/importerPosters.js';
import { importers, existingRow, catalogGame, userId } from './fixtures.js';

const builders = {
  steam: {
    row: (game, extras, achievements = { earned: 1, total: 4 }) => buildSteamRow(userId, game, extras, achievements),
    patch: game => buildSteamPatch(game, null),
    match: (rows, game) => matchSteamGame(rows, game).row,
  },
  psn: {
    row: (game, extras, achievements) => buildPsnRow(userId, achievements ? { ...game, trophiesEarned: achievements.earned, trophiesTotal: achievements.total } : game, extras),
    patch: game => buildPsnPatch(game),
    match: (rows, game) => matchPsnGame(buildPsnIndex(rows), game),
  },
};

for (const provider of importers) {
  test(`${provider.id}: spremljena veza preživi preimenovanje cilja`, () => {
    const target = { ...existingRow(provider), title: 'Moj promijenjeni naslov', website_url: 'https://publisher.test/game', psn_title_id: null, psn_np_communication_id: null };
    const other = { ...target, id: 'other', title: provider.game.name };
    const choice = { mode: 'link', targetId: target.id };
    const resolved = resolveImporterGame([target, other], provider.id, provider.game, choice);
    assert.equal(resolved.row.id, target.id);
    assert.equal(resolved.blocked, false);
    assert.equal(resolved.candidates.find(row => row.id === target.id).title, target.title);
    const foreign = { ...target, platform: provider.id === 'psn' ? 'PC' : 'PlayStation 5' };
    assert.equal(resolveImporterGame([foreign, other], provider.id, provider.game, choice).blocked, true);
    assert.equal(resolveImporterGame([other], provider.id, provider.game, choice).blocked, true);
  });
  test(`${provider.id}: obljetnica traži izbor, a izvorni ID ostaje prvi izbor`, () => {
    const title = 'Genshin Impact 6th Anniversary';
    const game = { ...provider.game, name: title };
    const original = { ...existingRow(provider), title: 'Genshin Impact' };
    const pending = resolveImporterGame([original], provider.id, game);
    assert.equal(pending.blocked, true);
    assert.equal(pending.row, null);
    const linked = resolveImporterGame([original], provider.id, game, { mode: 'link', targetId: original.id });
    assert.equal(linked.row.id, original.id);
    const separate = resolveImporterGame([original], provider.id, game, { mode: 'separate' });
    assert.equal(separate.row, null);
    assert.equal(separate.blocked, false);
    const added = { ...original, id: 'separate', title };
    const repeated = resolveImporterGame([original, added], provider.id, game, { mode: 'separate', entryId: 'separate' });
    assert.equal(repeated.row.id, 'separate');
    const identified = { ...original, website_url: 'https://store.steampowered.com/app/220/', psn_title_id: 'CUSA00001', psn_np_communication_id: 'NPWR00001' };
    assert.equal(resolveImporterGame([identified], provider.id, game).row.id, original.id);
    const foreign = { ...identified, platform: provider.id === 'psn' ? 'PC' : 'PlayStation 5' };
    assert.equal(resolveImporterGame([foreign], provider.id, game).row, null);
    assert.equal(resolveImporterGame([foreign], provider.id, game, { mode: 'link', targetId: foreign.id }).blocked, true);
  });
  test(`${provider.id}: Completed zahtijeva sva postignuća`, () => {
    for (const [achievements, expected] of [
      [{ earned: 4, total: 4 }, 'completed'],
      [{ earned: 3, total: 4 }, 'backlog'],
      [{ earned: 199, total: 200 }, 'backlog'],
      [{ earned: 0, total: 0 }, 'backlog'],
      [{ earned: null, total: null }, 'backlog'],
    ]) {
      for (const extras of [{ status: 'backlog', statusAutomatic: true }, { status: 'completed', statusAutomatic: false }]) {
        const row = builders[provider.id].row(provider.game, extras, achievements);
        assert.equal(row.status, expected);
        assert.equal(row.currently_playing, false);
        if (expected === 'backlog') assert.ok(!row.end_date);
      }
    }
    const row = builders[provider.id].row(provider.game, { status: 'paused', statusAutomatic: false }, { earned: 4, total: 4 });
    assert.equal(row.status, 'paused');
  });
  test(`${provider.id}: svi metapodaci dolaze iz zajedničkog kataloga`, async () => {
    const details = catalogGame(provider);
    const api = {
      matchGame: async () => ({ id: details.id, name: details.name }),
      getGameOverview: async () => ({ game: details, screenshots: [{ image: 'catalog-screen' }] }),
      getGameSeries: async () => ({ results: [{ id: 'next', name: 'Nastavak' }] }),
    };
    const metadata = await loadImporterMetadata(api, provider.newName);
    const row = { ...builders[provider.id].row(provider.game, {}), ...metadata };
    assert.equal(row.game_api_id, String(details.id));
    assert.equal(row.image_url, details.background_image);
    assert.equal(row.background_image, details.background_image);
    assert.equal(row.description, details.description_raw);
    assert.equal(row.title, details.name);
    assert.equal(row.publisher, 'Izdavač');
    assert.deepEqual(JSON.parse(row.screenshot_urls), ['catalog-screen']);
    assert.equal(JSON.parse(row.series_games)[0].name, 'Nastavak');
  });
  test(`${provider.id}: nedostupne slike ili serijal ne blokiraju valjane detalje`, async t => {
    const details = catalogGame(provider);
    const api = useGamesApi();
    for (const [screenshotsFail, seriesFail] of [[true, false], [false, true], [true, true]]) {
      const mock = t.mock.method(globalThis, 'fetch', async (_, init) => {
        const { path, work } = JSON.parse(init.body);
        assert.equal(work, 'import');
        if (path === '/games/match') return Response.json(details);
        if (path.endsWith('/overview') || (screenshotsFail && path.endsWith('/screenshots'))) return Response.json({}, { status: 502 });
        if (path.endsWith('/screenshots')) return Response.json({ results: [{ image: 'catalog-screen' }] });
        if (path.endsWith('/game-series')) return seriesFail ? Response.json({}, { status: 502 }) : Response.json({ results: [{ id: 'next', name: 'Nastavak' }] });
        return Response.json(details);
      });
      const metadata = await loadImporterMetadata(api, provider.newName);
      assert.equal(metadata.game_api_id, String(details.id));
      assert.equal(metadata.description, details.description_raw);
      assert.deepEqual(JSON.parse(metadata.screenshot_urls), screenshotsFail ? [] : [details.background_image, 'catalog-screen']);
      assert.equal(JSON.parse(metadata.series_games).length, seriesFail ? 0 : 1);
      mock.mock.restore();
      const unavailable = { matchGame: async () => details, getGameOverview: async () => { throw new Error('Nedostupni detalji'); } };
      await assert.rejects(loadImporterMetadata(unavailable, provider.newName), /Nedostupni detalji/);
    }
  });
  test(`${provider.id}: druga platforma je novi unos s informacijom`, () => {
    const row = builders[provider.id].row(provider.game, {});
    const foreign = { ...row, id: 'foreign', platform: provider.id === 'steam' ? 'PlayStation 4' : 'PC' };
    const original = structuredClone(foreign);
    assert.equal(builders[provider.id].match([foreign], provider.game), null);
    assert.deepEqual(otherPlatforms([foreign], provider.newName, row.platform), [foreign.platform]);
    const same = { ...row, id: 'same' };
    assert.equal(builders[provider.id].match([foreign, same], provider.game).id, 'same');
    assert.deepEqual(foreign, original);
  });
  test(`${provider.id}: novi unos čuva odabrana osobna polja`, () => {
    assert.ok(builders[provider.id], 'Novi importer treba dodati u zajedničke provjere.');
    const row = builders[provider.id].row(provider.game, { status: 'playing', rating: 4, notes: 'Moja bilješka' });
    assert.equal(row.user_id, userId);
    assert.equal(row.title, provider.newName);
    assert.equal(row.rating, 4);
    assert.equal(row.status, 'playing');
    assert.equal(row.currently_playing, true);
    assert.equal(row.notes, 'Moja bilješka');
    assert.equal(row.play_time, 2);
    assert.equal(row.progress_value, 1);
    assert.equal(row.progress_total, 4);
    assert.equal(row.achievement_percent, 25);
  });

  test(`${provider.id}: nedostupan napredak i vrijeme ne brišu podatke`, () => {
    const original = existingRow(provider);
    const patch = builders[provider.id].patch(provider.unavailableGame);
    const updated = { ...original, ...patch };
    for (const field of ['title', 'rating', 'notes', 'status', 'platform', 'achievement_percent', 'progress_value', 'progress_total', 'play_time']) {
      assert.equal(updated[field], original[field]);
    }
  });
}

test('promotivni dodatak nije nastavak, DLC ili novo izdanje', () => {
  assert.equal(relatedGameTitles('Genshin Impact', 'Genshin Impact 6th Anniversary'), true);
  assert.equal(relatedGameTitles('Genshin Impact', 'Genshin Impact (Version 6.0)'), true);
  for (const title of ['Genshin Impact 2', 'Genshin Impact DLC', 'Genshin Impact Remastered', 'Genshin Impact Anniversary Edition']) {
    assert.equal(relatedGameTitles('Genshin Impact', title), false);
  }
});

test('Gamenote metapodaci prepoznaju izvorni naziv s obljetnicom', async () => {
  const api = {
    matchGame: async () => ({ id: 'genshin', name: 'Genshin Impact' }),
    getGameOverview: async () => ({ game: { id: 'genshin', name: 'Genshin Impact' }, screenshots: [] }),
    getGameSeries: async () => ({ results: [] }),
  };
  const metadata = await loadImporterMetadata(api, 'Genshin Impact 6th Anniversary');
  assert.equal(metadata.title, 'Genshin Impact');
  assert.equal(metadata.game_api_id, 'genshin');
});

test('PSN uvoz sprema zagrebačke kalendarske datume igranja', () => {
  const game = {
    name: 'Fixture PSN', platformCategory: 'ps5_native_game', trophiesEarned: 4, trophiesTotal: 4,
    firstPlayed: '2026-07-31T22:30:00Z', lastPlayed: '2026-12-14T23:30:00Z',
  };
  const row = buildPsnRow(userId, game, {});
  assert.equal(row.start_date, '2026-08-01');
  assert.equal(row.end_date, '2026-12-15');
  const reversed = buildPsnRow(userId, { ...game, lastPlayed: '2026-07-31T22:15:00Z' }, {});
  assert.equal(reversed.end_date, null);
});

test('PSN naziv s obljetnicom zadržava trofeje odgovarajuće platforme', () => {
  const ps4 = { trophyTitleName: 'Genshin Impact', trophyTitlePlatform: 'PS4', npCommunicationId: 'ps4' };
  const ps5 = { ...ps4, trophyTitlePlatform: 'PS5', npCommunicationId: 'ps5' };
  const game = { localizedName: 'Genshin Impact 6th Anniversary', category: 'ps5_native_game' };
  assert.equal(findPsnTrophyTitle(game, [ps4, ps5]), ps5);
  assert.equal(findPsnTrophyTitle(game, [ps4]), null);
  assert.equal(findPsnTrophyTitle(game, [ps5, { ...ps5, npCommunicationId: 'duplicate' }]), null);
});

test('poster koristi katalog prije importa i dijeli isti dohvat', async () => {
  let requests = 0;
  const title = 'Poster fixture';
  const api = {
    matchGame: async () => { requests++; return { id: 'poster', name: title }; },
    getGameOverview: async () => {
      requests++;
      return { game: { id: 'poster', name: title, background_image: 'https://catalog.test/poster.jpg' }, screenshots: [{ image: 'screen' }] };
    },
    getGameSeries: async () => { requests++; return { results: [] }; },
  };
  const result = await Promise.all([loadImporterPoster(api, title), loadImporterPoster(api, title)]);
  assert.deepEqual(result, ['https://catalog.test/poster.jpg', 'https://catalog.test/poster.jpg']);
  assert.equal(requests, 2);
  const metadata = await loadImporterMetadata(api, title);
  assert.deepEqual(JSON.parse(metadata.screenshot_urls), ['screen']);
  assert.equal(requests, 3);
});

test('nepouzdani i višestruki rezultati ne preuzimaju tuđe metapodatke', async () => {
  let detailsRequests = 0;
  const api = {
    matchGame: async () => ({ id: 'wrong', name: 'Druga igra' }),
    searchGames: async () => ({ results: [{ id: 'a', name: 'Igra' }, { id: 'b', name: 'Igra' }] }),
    getGameOverview: async () => { detailsRequests++; },
  };
  assert.equal(await loadImporterMetadata(api, 'Igra'), null);
  assert.equal(detailsRequests, 0);
});

test('PSN relay odbija nepoznate putove i neprijavljene zahtjeve', async () => {
  const require = createRequire(import.meta.url);
  const { psnRelay } = require('../../netlify/functions/lib/_psnRelay.js');
  assert.equal((await psnRelay('/api/private', 'Bearer test')).status, 403);
  assert.equal((await psnRelay('/api/trophy/v1/test', null)).status, 401);
  assert.equal((await psnRelay('/api/trophy/v1/test', 'Bearer test', { method: 'POST' })).status, 405);
  for (const path of ['/api/trophy/v1/../../private', '/api/trophy/v1/%2e%2e/private', '//evil.test/api/trophy/v1/test', '/api/trophy/v1/..\\private']) {
    assert.equal((await psnRelay(path, 'Bearer test')).status, 403);
  }
});

test('svaka aktivna platforma ima zajedničke fixtures', () => {
  const source = readFileSync(new URL('../../src/views/Importers.vue', import.meta.url), 'utf8');
  const tabs = [...source.matchAll(/<button role="tab"[^>]*@click="activeTab = '(\w+)'"/g)]
    .map(match => match[1]).filter(tab => !['migrate', 'backup', 'refresh'].includes(tab));
  assert.ok(tabs.length >= 2);
  for (const tab of new Set(tabs)) assert.ok(importers.some(provider => provider.id === tab), `Dodaj ${tab} u fixtures.`);
});

test('osvježavanje spaja 100 ID-jeva u četiri zahtjeva i dijeli serijale', async t => {
  const keys = Array.from({ length: 100 }, (_, index) => String(1000 + index));
  const batches = [];
  const series = [];
  t.mock.method(globalThis, 'fetch', async (_, init) => {
    const { path, params, work } = JSON.parse(init.body);
    assert.equal(work, 'import');
    if (path === '/games/metadata') {
      const ids = params.ids.split(',');
      batches.push(ids);
      const results = ids.filter(id => id !== '1001').reverse().map(id => ({
        id: Number(id), game: { id: Number(id), name: id, background_image_additional: 'hero-' + id }, screenshots: { results: [{ image: id }] },
      }));
      return Response.json({ results, count: results.length, missing: ids.includes('1001') ? [1001] : [] });
    }
    series.push(path);
    return Response.json({ results: [] });
  });
  const rows = [...keys, '1000', '1001', '01002'];
  const lookup = createImporterLookup(useGamesApi(), rows);
  for (const id of rows) {
    const data = await lookup(id);
    if (id === '1001') assert.equal(data, null);
    else {
      assert.equal(data.game.id, Number(id));
      assert.deepEqual(data.screenshots.map(shot => shot.image), ['hero-' + Number(id), String(Number(id))]);
    }
  }
  assert.equal(batches.length, 4);
  assert.deepEqual(batches.flat(), keys);
  assert.deepEqual(series, keys.filter(id => id !== '1001').map(id => `/games/${id}/game-series`));
});

test('uvoz spaja naslove tek nakon podudaranja i provjerava vraćenu igru', async () => {
  const titles = ['Igra', 'Druga', 'Igra', 'Treća'];
  const calls = [];
  const api = {
    matchGame: async (name, year, options) => {
      assert.equal(options.work, 'import');
      calls.push(name);
      return { id: titles.indexOf(name) + 1, name };
    },
    getGameMetadata: async ids => {
      assert.deepEqual(ids, ['1', '2', '4']);
      return new Map([['1', { game: { id: 1, name: 'Igra' }, screenshots: [] }], ['2', { game: { id: 2, name: 'Kriva' } }]]);
    },
    getGameSeries: async id => { calls.push(id); return { results: [] }; },
  };
  const lookup = createImporterLookup(api, titles, { byTitle: true });
  for (const title of titles) {
    const data = await loadImporterMetadata(api, title, lookup);
    if (title === 'Igra') assert.equal(data.game_api_id, '1');
    else assert.equal(data, null);
  }
  assert.deepEqual(calls, ['Igra', 'Druga', 'Treća', '1']);
});

test('pogreška jednog naslova ne prekida ostale u paketu', async () => {
  const titles = ['Alpha', 'Beta', 'Gamma'];
  const api = {
    async matchGame(name) {
      if (name === 'Beta') throw Object.assign(new Error(), { status: 400 });
      return { id: titles.indexOf(name) + 1, name };
    },
    async getGameMetadata(ids) {
      assert.deepEqual(ids, ['1', '3']);
      return new Map(ids.map(id => [id, { game: { id, name: titles[id - 1] } }]));
    },
    async getGameSeries() { return { results: [] }; },
  };
  const lookup = createImporterLookup(api, titles, { byTitle: true });
  assert.equal((await lookup('Alpha')).game.id, '1');
  assert.equal(await lookup('Beta'), null);
  assert.equal((await lookup('Gamma')).game.id, '3');
});

test('uvoz prosljeđuje ograničenja kataloga i prekid zahtjeva', async () => {
  for (const reason of [{ status: 429 }, { status: 502, retryAfter: 30 }, { name: 'AbortError' }]) {
    const error = Object.assign(new Error(), reason);
    const api = {
      async getGameOverview() { return { game: { id: 1 } }; },
      async getGameSeries() { throw error; },
      async matchGame() { throw error; },
    };
    await assert.rejects(createImporterLookup(api, ['1'])('1'), e => e === error);
    await assert.rejects(loadImporterMetadata(api, 'Beta'), e => e === error);
  }
});

test('nepotpun ili odbijen paket ne pokreće pojedinačne pozive', async t => {
  for (const response of [
    Response.json({ count: 1, results: [{ id: 1, game: { id: 2 }, screenshots: { results: [] } }], missing: [2] }),
    Response.json({ count: 0, results: [], missing: [1] }),
    Response.json({}, { status: 503, headers: { 'Retry-After': '60' } }),
  ]) {
    const mock = t.mock.method(globalThis, 'fetch', async () => response);
    const lookup = createImporterLookup(useGamesApi(), ['1', '2']);
    await assert.rejects(lookup('1'));
    await assert.rejects(lookup('2'));
    assert.equal(mock.mock.callCount(), 1);
    mock.mock.restore();
  }
});
