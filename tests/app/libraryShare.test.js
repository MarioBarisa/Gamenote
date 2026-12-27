import test from 'node:test';
import sharp from 'sharp';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { normalizeUsername, usernameError } from '../../src/constants/libraryShare.js';
import preview from '../../netlify/edge-functions/og-library.js';
const require = createRequire(import.meta.url);
const { libraryCard } = require('../../netlify/functions/lib/_libraryCard.js');
const env = { VITE_SUPABASE_URL: 'https://fixture.test', VITE_SUPABASE_ANON_KEY: 'fixture' };

test('username normalizacija i rezervirane putanje', () => {
  assert.equal(normalizeUsername(' Player-A '), 'player-a');
  for (const value of ['stats', 'library', 'profile', 'bad.name', 'ab', '-player', 'a'.repeat(31)]) assert.ok(usernameError(value));
  for (const value of ['player-a', 'player_123', '123']) assert.equal(usernameError(value), '');
});

test('PNG provjerava dijeljenje prije i nakon renderiranja', async () => {
  let calls = 0;
  let renders = 0;
  const options = { env, fetch: async () => { calls++; return Response.json(null); }, render: async () => { renders++; } };
  assert.equal((await libraryCard('POST', 'player-a', options)).status, 405);
  assert.equal((await libraryCard('GET', '../player', options)).status, 404);
  assert.equal((await libraryCard('GET', 'player-a', options)).status, 404);
  assert.equal(renders, 0);
  calls = 0;
  options.fetch = async () => Response.json(++calls === 1 ? { name: 'Igrač' } : null);
  options.render = async () => '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600"><rect width="960" height="600" fill="#ffffff"/></svg>';
  assert.equal((await libraryCard('GET', 'player-a', options)).status, 404);
  assert.equal(calls, 2);
  options.fetch = async () => Response.json({ name: 'Igrač', username: 'player-a', card: { hours: 10 } });
  const metadata = await libraryCard('GET', 'player-a', { ...options, metadata: true });
  assert.deepEqual(JSON.parse(metadata.body), { name: 'Igrač', username: 'player-a' });
  const result = await libraryCard('GET', 'player-a', options);
  assert.equal(result.status, 200);
  assert.equal(result.headers['cache-control'], 'no-store');
  const png = Buffer.from(result.body, 'base64');
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 750);
});

test('OG prikaz ne mijenja aplikacijske rute i skriva deaktiviranu zbirku', async () => {
  const originalFetch = globalThis.fetch;
  const originalDeno = globalThis.Deno;
  globalThis.Deno = { env: { get: key => env[key] } };
  const next = async () => new Response('<html lang="hr"><head><title>Staro</title><meta property="og:image" content="old"></head></html>', { headers: { 'content-type': 'text/html' } });
  let calls = 0;
  globalThis.fetch = async () => { calls++; return Response.json({ name: "<Igrač> $& $$ $` $'" }); };
  try {
    await preview(new Request('https://gamenote.eu/library'), { next });
    assert.equal(calls, 0);
    const result = await preview(new Request('https://gamenote.eu/player-a'), { next });
    const html = await result.text();
    assert.ok(html.includes('&lt;Igrač&gt; $&amp; $$ $` $&#39;'));
    assert.match(html, /<title>Gamenote · &lt;Igrač&gt;/);
    assert.match(html, /library-card\?username=player-a/);
    assert.equal((html.match(/property="og:image"/g) || []).length, 1);
    assert.equal(result.headers.get('cache-control'), 'no-store');
    globalThis.fetch = async () => Response.json(null);
    const disabled = await preview(new Request('https://gamenote.eu/player-a'), { next });
    assert.equal(disabled.status, 404);
    assert.doesNotMatch(await disabled.text(), /library-card|&lt;Igrač&gt;/);
    globalThis.fetch = async () => new Response(null, { status: 500 });
    const unavailable = await preview(new Request('https://gamenote.eu/player-a'), { next });
    assert.equal(unavailable.status, 503);
    assert.doesNotMatch(await unavailable.text(), /library-card|&lt;Igrač&gt;/);
  } finally { globalThis.fetch = originalFetch; globalThis.Deno = originalDeno; }
});

test('serijal bira susjedne igre i čuva prazna stanja', async () => {
  const { getSeriesNavigation, catalogGameDetails } = await import('../../src/services/gameSeries.js');
  const series = [{ id: 3, name: 'Treća', released: '2022-01-01' }, { id: '2', name: 'Trenutačna', released: '2021-01-01' }, { id: 1, name: 'Prva', released: '2020-01-01' }, { id: 1, name: 'Duplikat', released: '2019-01-01' }];
  const middle = getSeriesNavigation({ game_api_id: 2, release_date: '2021-01-01', series_games: JSON.stringify(series) });
  assert.equal(middle.previous.id, 1);
  assert.equal(middle.next.id, 3);
  assert.equal(middle.others.length, 2);
  assert.equal(getSeriesNavigation({ game_api_id: 1, release_date: '2020-01-01', series_games: series }).previous, null);
  assert.equal(getSeriesNavigation({ game_api_id: 3, release_date: '2022-01-01', series_games: series }).next, null);
  assert.equal(getSeriesNavigation({ series_games: '{broken' }).hasData, false);
  assert.equal(getSeriesNavigation({ game_api_id: 2, series_games: series }).previous, null);
  assert.equal(getSeriesNavigation({ game_api_id: 2, series_games: [series[1]] }).others.length, 0);
  const catalog = catalogGameDetails({ id: 3, name: 'Treća', released: '2022-01-01' });
  assert.equal(catalog.title, 'Treća');
  assert.equal(catalog.game_api_id, '3');
  for (const key of ['user_id', 'notes', 'play_time', 'rating', 'status']) assert.equal(catalog[key], undefined);
});

test('profilna slika prihvaća web poveznice bez pristupnih podataka', async () => {
  const { normalizeAvatarUrl } = await import('../../src/services/profileAvatar.js');
  assert.equal(normalizeAvatarUrl(' https://images.example.test/avatar.png '), 'https://images.example.test/avatar.png');
  assert.equal(normalizeAvatarUrl('http://images.example.test/avatar.jpg'), 'http://images.example.test/avatar.jpg');
  for (const value of ['', 'not-a-url', 'javascript:alert(1)', 'file:///private/avatar.png', 'data:image/png;base64,AAAA', 'https://secret:password@image.test/a.jpg', 'https://image.test/' + 'a'.repeat(2048)]) assert.throws(() => normalizeAvatarUrl(value));
});

test('Pregled grupe poštuje vlasnika, vidljivost i stranice javne zbirke', async () => {
  const group = '00000000-0000-4000-8000-0123456789ab';
  let scope = 'none';
  const options = { env, group, metadata: true, fetch: async (url, init) => {
    const { p_section, p_options } = JSON.parse(init.body);
    if (p_section === 'header') return Response.json({ username: 'player-a', share_scope: scope });
    assert.equal(p_section, 'groups');
    const item = { id: group, name: 'Forza', game_count: 3, notes: 'private' };
    return Response.json({ items: p_options.page === 2 ? [item] : [], total: 49 });
  } };
  const get = changes => libraryCard('GET', 'player-a', { ...options, ...changes });
  assert.equal((await get()).status, 404);
  scope = 'library';
  assert.equal((await get({ group: 'bad' })).status, 404);
  assert.equal((await get({ group: group.replace('ab', 'ff') })).status, 404);
  assert.equal((await get({ compare: 'other' })).status, 404);
  assert.deepEqual(JSON.parse((await get()).body), { username: 'player-a', name: 'Forza', count: 3 });
});

test('Vite vraća metapodatke i PNG odabrane javne grupe', async context => {
  const { createServer } = await import('vite');
  const get = globalThis.fetch;
  const previousEnv = process.env;
  process.env = { ...previousEnv, ...env };
  context.after(() => { process.env = previousEnv; });
  const group = '00000000-0000-4000-8000-0123456789ab';
  context.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url, env.VITE_SUPABASE_URL + '/rest/v1/rpc/get_public_library');
    const { p_section, p_options } = JSON.parse(init.body);
    if (p_section === 'header') return Response.json({ username: 'player-a', share_scope: 'library' });
    if (p_section === 'games') {
      assert.deepEqual(p_options, { group, sort: 'rating' });
      return Response.json({ items: [] });
    }
    assert.equal(p_section, 'groups');
    return Response.json({ items: [{ id: group, name: 'Forza', game_count: 3 }], total: 1 });
  });
  const server = await createServer({
    server: { host: '127.0.0.1', port: 0, hmr: false },
    optimizeDeps: { noDiscovery: true },
  });
  context.after(() => server.close());
  await server.listen();
  const url = new URL('/.netlify/functions/library-card?username=player-a&group=' + group, server.resolvedUrls.local[0]);
  const metadata = await get(url + '&format=metadata');
  assert.deepEqual(await metadata.json(), { username: 'player-a', name: 'Forza', count: 3 });
  const png = await get(url);
  assert.equal(png.status, 200);
  assert.equal(png.headers.get('content-type'), 'image/png');
  assert.equal(Buffer.from(await png.arrayBuffer()).toString('ascii', 1, 4), 'PNG');
});

test('Kartica grupe koristi samo javne naslovnice i odbacuje zastarjelu sliku', async () => {
  const group = '00000000-0000-4000-8000-0123456789ab';
  const items = Array.from({ length: 6 }, (_, index) => ({ image_url: 'https://covers.test/' + index }));
  const red = await sharp({ create: { width: 40, height: 60, channels: 3, background: '#ff0000' } }).webp().toBuffer();
  const requests = [];
  let change = false;
  let rendered;
  const get = () => libraryCard('GET', 'player-a', {
    env, group,
    fetch: async (url, init) => {
      const { p_section, p_options } = JSON.parse(init.body);
      if (p_section === 'header') return Response.json({ username: 'player-a', share_scope: 'library' });
      if (p_section === 'groups') return Response.json({ items: [{ id: group, name: 'Favoriti', game_count: 6 }] });
      assert.equal(p_section, 'games');
      assert.deepEqual(p_options, { group, sort: 'rating' });
      return Response.json({ items });
    },
    fetchImage: async url => {
      requests.push(url);
      if (url.endsWith('/1')) throw new Error('Nedostupna slika');
      return new Response(red, { headers: { 'content-type': 'image/webp' } });
    },
    renderGroup: async (username, name, count, posters, background) => {
      rendered = { username, name, count, posters, background };
      if (change) items[0] = { image_url: 'https://covers.test/new' };
      return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"/>';
    },
  });
  assert.equal((await get()).status, 200);
  assert.deepEqual(requests, items.slice(0, 5).map(game => game.image_url));
  assert.equal(rendered.count, 6);
  assert.equal(rendered.posters.length, 4);
  assert.match(rendered.posters[0].image, /^data:image\/png;base64,/);
  const [r, g, b] = await sharp(Buffer.from(rendered.background.split(',')[1], 'base64'))
    .extract({ left: 270, top: 100, width: 1, height: 1 }).raw().toBuffer();
  assert.ok(r > g && r > b);
  change = true;
  assert.equal((await get()).status, 404);
});
