import { checkAdmin } from './admin.browser.mjs';
import { checkGameDates } from './gameDates.browser.mjs';
import { checkLibrarySharing } from './libraryShare.browser.mjs';
import { checkLoadingSkeletons } from './loadingSkeletons.browser.mjs';
import { checkFrontend } from './frontend.browser.mjs';
import { checkLibraryComparison } from './libraryComparison.browser.mjs';
import { createRequire } from 'node:module';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { startupHtml, checkAuthStartup } from './authStartup.browser.mjs';
import { mfaHtml, checkMfa } from './mfa.browser.mjs';
import { checkWebAuth, mockTurnstile, webAuthPath } from './turnstile.browser.mjs';
import { checkRecap } from './recap.browser.mjs';
import { checkLibraryPerformance } from './libraryPerformance.browser.mjs';
import { checkCardContrast } from './cardContrast.browser.mjs';
const cardArtifacts = await mkdtemp(join(tmpdir(), 'gamenote-card-preview-'));
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { createServer } = await import(require.resolve('vite'));
const { chromium, expect } = require('@playwright/test');
const apiPath = require.resolve('../../netlify/functions/lib/_appApi.js');
const { appApi } = require(apiPath);
process.env.GAMES_API_KEY = 'fixture';
const avatarPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');
const cacheDir = await mkdtemp(join(tmpdir(), 'gamenote-audit-cache-'));
const html = `<!doctype html><html lang="hr"><body><div id="app"></div><script type="module">
import {createApp,ref,h} from 'vue'; import {createPinia} from 'pinia'; import {RouterView} from 'vue-router';
import App from '/src/App.vue'; import router from '/src/router/index.js'; import {useUserStore} from '/src/stores/user.js'; import {supabase} from '/src/supabase.js';
import '/src/assets/main.css';
import {i18n,initializeLocale} from '/src/i18n/index.js';await initializeLocale();
window.auditSession={user:{id:'user-a',email:'fixture@example.test'},access_token:'fixture'};
const listeners=new Set(); supabase.auth.getSession=async()=>({data:{session:window.auditSession},error:null});
supabase.auth.onAuthStateChange=cb=>{listeners.add(cb);queueMicrotask(()=>cb('INITIAL_SESSION',window.auditSession));return{data:{subscription:{unsubscribe:()=>listeners.delete(cb)}}}};
window.emitAuth=(event)=>{for(const cb of listeners)cb(event,window.auditSession)};
const smoke=new URLSearchParams(location.search).has('smoke');const app=createApp(smoke?App:{setup(){const view=ref();window.auditView=()=>view.value;return()=>h(RouterView,null,{default:({Component})=>Component?h(Component,{ref:view}):null})}});
app.use(i18n); app.use(createPinia()); app.use(router); const store=useUserStore();store.setSession(window.auditSession);
window.auditStore=store; window.auditRouter=router; window.auditDb=supabase;window.auditApp=app;app.mount('#app');window.auditReady=true;
</script></body></html>`;
const server = await createServer({
  root: process.cwd(),
  configFile: join(process.cwd(), 'vite.config.js'),
  cacheDir,
  server: { host: '127.0.0.1', port: 0 },
  define: {
    'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(
      'https://supabase.audit.test',
    ),
    'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify('fixture'),
    'import.meta.env.VITE_RAWG_API_KEY': JSON.stringify('fixture'),
    'import.meta.env.VITE_TURNSTILE_SITE_KEY': JSON.stringify('fixture-turnstile-site'),
    'import.meta.env.VITE_RECAP_DEV_PREVIEW': JSON.stringify('false'),
  },
  plugins: [
    {
      name: 'audit',
      configureServer(vite) {
        vite.middlewares.use('/__mfa', async (req, res) => {
          res.setHeader('content-type', 'text/html');
          res.end(await vite.transformIndexHtml('/__mfa', mfaHtml));
        });
        vite.middlewares.use('/__startup', async (req, res) => {
          res.setHeader('content-type', 'text/html');
          res.end(await vite.transformIndexHtml('/__startup', startupHtml));
        });
        vite.middlewares.use('/__audit', async (req, res) => {
          res.setHeader('content-type', 'text/html');
          res.end(await vite.transformIndexHtml('/__audit', html));
        });
      },
    },
  ],
});
let browser;
const findings = [];
try {
  await server.listen();
  assert.notEqual(require(apiPath).appApi, appApi);
  const localFetch = globalThis.fetch;
  try {
    globalThis.fetch = async url => Response.json({ path: url.pathname, params: Object.fromEntries(url.searchParams) });
    const checkCatalog = async (path, params = {}) => {
      const response = await localFetch(server.resolvedUrls.local[0] + '.netlify/functions/app-api', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'games', path, params }),
      });
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { path: '/api' + path, params });
    };
    await checkCatalog('/games', { search: 'Kena', page: '1', page_size: '20' });
    await checkCatalog('/games/42/overview');
    const before = require(apiPath).appApi;
    server.watcher.emit('change', apiPath);
    assert.notEqual(require(apiPath).appApi, before);
    await checkCatalog('/games/42', { include: 'profile,time-to-beat' });
    await checkCatalog('/games/42/similar');
  } finally {
    globalThis.fetch = localFetch;
  }
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ locale: 'hr-HR' });
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', (failure) => pageErrors.push(failure.message));
  const base = {
    user_id: 'user-a',
    platform: 'PC',
    title: 'Game A',
    notes: 'Note A',
    publisher: null,
    genre: null,
    rating: 5,
    start_date: '2024-01-01T00:00:00',
    end_date: null,
    status: 'playing',
    progress_mode: 'pokedex',
    progress_value: 1,
    progress_total: 4,
    achievement_percent: 25,
    series_games: '[]',
    screenshot_urls: '[]',
    created_at: '2024-01-01T00:00:00',
  };
  let rows = [
    { ...base, id: 'a' },
    {
      ...base,
      id: 'b',
      title: 'Game B',
      status: 'wishlist',
      notes: null,
      start_date: null,
      rating: null,
      publisher: null,
    },
  ];
  let writes = [];
  let groupScope = 'none';
  let delayShare;
  let rejectGroupInsert = false;
  let insertNumber = 0;
  let failSecondInsert = false;
  let emptyInsert = false;
  let gameSaveResult = 'success';
  const catalogBatches = [];
  let matchCalls = 0;
  let searchUrl;
  const avatarRequests = [];
  let failAvatarProxy = false;
  let webAuthReply = route => route.fulfill({ json: { session: null } });
  const handleRequest = async (route) => {
    const req = route.request(),
      url = new URL(req.url());
    if (url.hostname === 'avatar.invalid' || url.hostname === 'i.ibb.co' || url.hostname === 'i.ibb.co.com' || url.hostname === 'photos.example.org' || url.hostname === 'i.pinimg.com') {
      if (req.headers().origin) return route.abort();
      if (url.pathname.includes('/missing')) return route.abort();
      return route.fulfill({ contentType: 'image/png', body: avatarPng });
    }
    if (url.hostname === '127.0.0.1') {
      if (url.pathname === webAuthPath) return webAuthReply(route);
      if (url.pathname === '/.netlify/functions/app-api') {
        searchUrl = req.postDataJSON();
        if (searchUrl.action === 'avatar-image') {
          avatarRequests.push(searchUrl.url);
          if (failAvatarProxy) return route.fulfill({ status: 502, json: { error: 'Testni prekid dohvata slike.' } });
          const result = await appApi(searchUrl, req.headers().authorization, {
            ip: 'browser-avatar-fixture',
            env: { VITE_SUPABASE_URL: 'https://supabase.audit.test', VITE_SUPABASE_ANON_KEY: 'fixture' },
            fetch: async target => {
              if (target.endsWith('/auth/v1/user')) return Response.json({ id: 'avatar-browser-user' });
              throw new Error('Vanjske slike imaju zaseban dohvat');
            },
            fetchImage: async target => {
              assert.ok(['i.ibb.co', 'i.ibb.co.com', 'photos.example.org', 'i.pinimg.com'].includes(new URL(target).hostname));
              return new Response(avatarPng, { headers: { 'content-type': 'image/png' } });
            },
          });
          return route.fulfill({ status: result.status, json: result.data });
        }
        if (searchUrl.path === '/games/match') {
          matchCalls++;
          const title = searchUrl.params.title;
          if (title === 'Bad fixture') return route.fulfill({ status: 400, json: {} });
          const id = title.startsWith('Fixture ') ? 1000 + Number(title.split(' ')[1]) : Buffer.from(title).toString('base64url');
          return route.fulfill({ json: { id, name: title } });
        }
        if (searchUrl.path === '/games/metadata') {
          const ids = searchUrl.params.ids.split(',').map(Number);
          catalogBatches.push(ids);
          const results = ids.toReversed().map(id => ({
            id, game: { id, name: 'Fixture ' + (id - 1000), description_raw: 'IGDB ' + id, background_image_additional: id === 1001 ? 'new-hero' : null }, screenshots: { results: [] },
          }));
          return route.fulfill({ json: { results, count: results.length, missing: [] } });
        }
        if (searchUrl.path.endsWith('/overview')) {
          const id = Number(searchUrl.path.split('/')[2]);
          return route.fulfill({ json: { game: { id, name: 'Fixture ' + (id - 1000) }, screenshots: { results: [] } } });
        }
        if (
          searchUrl.path.startsWith('/games/') &&
          !/screenshots|game-series/.test(searchUrl.path)
        ) {
          const id = searchUrl.path.slice(7);
          return route.fulfill({
            json: {
              id,
              name: Buffer.from(id, 'base64url').toString(),
              description_raw: 'Opis iz kataloga',
              platforms: ['PC', 'PlayStation 5', 'PlayStation 4'].map(name => ({ platform: { name } })),
            },
          });
        }
        return route.fulfill({ json: { results: [] } });
      }
      return route.continue();
    }
    if (url.hostname === 'supabase.audit.test') {
      const table = url.pathname.split('/').pop();
      if (req.method() === 'GET') {
        if (table === 'games') {
          const id = url.searchParams.get('id')?.replace('eq.', '');
          const start = Number(url.searchParams.get('offset') || 0);
          const owner = url.searchParams.get('user_id')?.replace('eq.', '');
          const owned = owner
            ? rows.filter((row) => row.user_id === owner)
            : rows;
          const data = id
            ? owned.find((r) => r.id === id)
            : owned.slice(
                start,
                start +
                  Math.min(1000, Number(url.searchParams.get('limit') || 1000)),
              );
          return route.fulfill({
            json: data,
            headers: {
              'content-range': `0-${Math.max(0, (data?.length || 1) - 1)}/${owned.length}`,
            },
          });
        }
        if (table === 'library_shares' && delayShare) await delayShare;
        if (table === 'library_shares') return route.fulfill({ json: { username: 'player-a', share_scope: groupScope } });
        if (table === 'groups') {
          const id = url.searchParams.get('id')?.replace('eq.', '');
          return route.fulfill({
            json: id
              ? { id, user_id: 'user-a', name: 'Group ' + id, rating: 4 }
              : [{ id: 'g1', name: 'Group g1' }],
          });
        }
        if (table === 'game_groups')
          return route.fulfill({
            json: [
              {
                id: 'link-1',
                group_id: 'g1',
                game_id: 'a',
                groups: { id: 'g1', name: 'Group g1' },
                games: rows[0],
              },
            ],
          });
        return route.fulfill({ json: [] });
      }
      const data = req.postDataJSON();
      writes.push({ method: req.method(), table, data });
      if (url.searchParams.has('game_api_id')) writes.at(-1).catalogFilter = url.searchParams.get('game_api_id');
      if (table === 'game_groups' && rejectGroupInsert) return route.fulfill({ status: 409, json: { code: '23505' } });
      if (req.method() === 'PATCH') {
        if (table === 'games' && gameSaveResult === 'error') return route.fulfill({ status: 400, json: { message: 'Testna greška spremanja' } });
        if (table === 'games' && gameSaveResult === 'empty') return route.fulfill({ json: [] });
        const id = url.searchParams.get('id')?.replace('eq.', '');
        const row = rows.find(r => r.id === id);
        if (url.searchParams.has('game_api_id') && url.searchParams.get('game_api_id') !== 'eq.' + row?.game_api_id) {
          return route.fulfill({ json: [] });
        }
        Object.assign(row || {}, data);
        return route.fulfill({ json: [{ id }] });
      }
      if (req.method() === 'POST' && table === 'games') {
        if (emptyInsert) return route.fulfill({ json: [] });
        insertNumber++;
        if (failSecondInsert && insertNumber === 2)
          return route.fulfill({
            status: 500,
            json: { message: 'fixture second batch failure' },
          });
        const list = Array.isArray(data) ? data : [data];
        const inserted = list.map((r, i) => ({
          ...r,
          id: 'inserted-' + rows.length + '-' + i,
        }));
        rows.push(...inserted);
        return route.fulfill({ json: inserted.map((r) => ({ id: r.id })) });
      }
      return route.fulfill({ json: [] });
    }
    if (url.hostname === 'api.gamenote.eu') {
      searchUrl = url.toString();
      return route.fulfill({ json: { results: [] } });
    }
    return route.fulfill({ json: { results: [], items: [], status: 'ok' } });
  };
  await context.route('**/*', handleRequest);
  const initialRows = structuredClone(rows);
  rows[0].start_date = '2024-01-01T00:00:00Z';
  await checkGameDates(browser, server.resolvedUrls.local[0] + '__audit', handleRequest, writes);
  rows = initialRows;
  writes = [];
  insertNumber = 0;
  await mockTurnstile(context);
  await page.goto(server.resolvedUrls.local[0] + '__audit');
  await page.waitForFunction(() => window.auditReady);
  const navigate = async (path) => {
    await page.evaluate((path) => window.auditRouter.push(path), path);
  };
  const originalRows = rows;
  rows = [
    { ...base, id: 'card-a', title: 'The Legend of Zelda: Tears of the Kingdom', play_time: 183.5, genre: 'Adventure, RPG', status: 'completed' },
    { ...base, id: 'card-b', title: 'Hades', play_time: 74, genre: 'Action, RPG', status: 'completed' },
    { ...base, id: 'card-c', title: 'Stardew Valley', play_time: 42.5, genre: 'RPG', status: 'playing' },
  ];
  await page.evaluate(() => {
    window.auditStore.user.user_metadata = { name: 'Leo', avatar_url: 'https://i.ibb.co/fixture/avatar.png' };
    window.auditStore.user.created_at = '2024-01-01T00:00:00Z';
  });
  await navigate('/profile');
  const card = page.locator('#gaming-card');
  await expect(card).toBeVisible();
  await expect(card).toContainText('Leo');
  const profileFailures = await page.evaluate(async () => {
    const v = window.auditView();
    const auth = window.auditDb.auth;
    const updateUser = auth.updateUser, signIn = auth.signInWithPassword, rpc = window.auditDb.rpc;
    const userId = window.auditStore.user.id;
    const states = [];
    try {
      auth.updateUser = async () => ({ error: { message: 'Testna greška profila' } });
      window.auditDb.rpc = async () => ({ error: { message: 'Testna greška brisanja' } });
      auth.signInWithPassword = async () => ({ data: { user: { id: userId } }, error: null });
      v.passwordForm.newPassword = v.passwordForm.confirmPassword = 'FixturePassword!1';
      v.deleteConfirmInput = 'DELETE';
      for (const [action, busy] of [['updateProfile', 'updating'], ['updatePassword', 'updatingPassword'], ['handleDeleteAccount', 'deletingAccount'], ['handleReauthAndDelete', 'deletingAccount']]) {
        await v[action]();
        states.push({ action, busy: v[busy], message: v.toast.message, type: v.toast.type, userId: window.auditStore.user?.id });
      }
    } finally {
      auth.updateUser = updateUser; auth.signInWithPassword = signIn; window.auditDb.rpc = rpc;
      v.passwordForm.newPassword = v.passwordForm.confirmPassword = ''; v.deleteConfirmInput = ''; v.toast.show = false;
    }
    return { states, userId };
  });
  for (const failure of profileFailures.states) {
    assert.equal(failure.busy, false, failure.action);
    assert.equal(failure.type, 'error');
    assert.equal(failure.userId, profileFailures.userId);
    assert.equal(failure.message, failure.action === 'updateProfile' ? 'Greška pri ažuriranju profila' : failure.action === 'updatePassword' ? 'Greška pri mijenjanju lozinke' : 'Testna greška brisanja');
  }
  await expect(page).toHaveTitle('Leo');
  await expect(card).toContainText('300');
  const achievementCards = page.locator('.profile-achievements .grid > div');
  await expect(achievementCards).toHaveCount(9);
  await expect(achievementCards.locator('svg[fill="currentColor"]')).toHaveCount(8);
  await expect(achievementCards.locator('svg[stroke]')).toHaveCount(0);
  await expect(achievementCards.filter({ hasText: 'Gamenote Platinum' })).toContainText('100% Gamenote Completion');
  await expect(achievementCards.filter({ hasText: 'GOTY enjoyer' })).toContainText('10+ igara s ocjenom 5/5');
  await expect(achievementCards.filter({ hasText: 'Zaštićen račun' }).locator('svg')).toHaveAttribute('viewBox', '0 0 24 24');
  await expect(card).toContainText('Iskusni igrač');
  await expect(card.getByText('Gamenote', { exact: true })).toHaveCount(0);
  await expect(card.getByText('gamenote.eu', { exact: true }).locator('..').locator('svg')).toHaveAttribute('viewBox', '0 0 896 722');
  const metricColors = await card.locator('.card-metric text:first-child').evaluateAll(texts => texts.map(text => text.getAttribute('fill')));
  const expectedColors = await page.evaluate(async () => {
    const { signatureForGenre } = await import('/src/services/cardAppearance.js');
    const theme = signatureForGenre('RPG');
    return [theme.primary, theme.success, theme.info];
  });
  assert.deepEqual(metricColors, expectedColors, 'Brojevi koriste primary, success i info');
  await expect(card.locator('.card-playtime')).toContainText('300');
  await expect(card.locator('.card-summary')).not.toContainText('Sati igranja');
  await expect(card.locator('.card-summary rect')).toHaveCount(0);
  await expect(card.locator('.card-summary .card-metric')).toHaveCount(3);
  await expect(card.getByText('Udio Completed', { exact: true })).toHaveCount(0);
  await expect(card.locator('.card-metric').last()).toContainText('Playing');
  await expect(card.locator('.card-metric').last().locator('text').first()).toHaveText('1');
  await expect(card.getByText('3 igara u biblioteci', { exact: true })).toHaveCount(0);

  await expect(card).not.toContainText('Completed · 2 igara');
  await expect(card.locator('.card-email')).toHaveText('fixture@example.test');
  await expect(card.locator('.card-email')).toHaveAttribute('fill-opacity', '0.6');
  await expect(card).toContainText('gamenote.eu');
  await expect(card.locator('image')).toHaveCount(1);
  assert.deepEqual(avatarRequests, ['https://i.ibb.co/fixture/avatar.png']);
  await expect(card.locator('text').filter({ hasText: /^L$/ })).toHaveCount(0);
  const chooseCardTheme = async (editor, name) => {
    await editor.getByRole('button', { name: 'Sve daisyUI teme', exact: true }).click();
    const picker = editor.locator('.card-theme-menu');
    await picker.getByRole('button', { name, exact: true }).click();
    await expect(picker).toBeHidden();
  };
  for (const screenWidth of [320, 390, 1440]) {
    await page.setViewportSize({ width: screenWidth, height: 1000 });
    const compact = screenWidth < 560;
    await expect(card).toHaveAttribute('viewBox', compact ? '0 0 600 880' : '0 0 960 600');
    assert.ok((await card.boundingBox()).width > (compact ? 250 : 600), 'Kartica koristi širinu spremnika');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.evaluate(() => { window.auditView().toast.show = false; });
    await page.locator('.profile').screenshot({ path: join(cardArtifacts, `profile-${screenWidth}.png`), animations: 'disabled' });
    await page.locator('.profile-achievements').screenshot({ path: join(cardArtifacts, `achievements-${screenWidth}.png`), animations: 'disabled' });
    await card.screenshot({ path: join(cardArtifacts, `card-${screenWidth}.png`) });
    const exportButton = page.getByRole('button', { name: 'Preuzmi karticu', exact: true });
    await expect(exportButton).toHaveCount(1);
    await expect(exportButton.locator('svg')).toBeVisible();
    assert.equal((await exportButton.innerText()).trim(), screenWidth < 640 ? 'PNG' : 'Preuzmi karticu');
    const signatureFill = await card.locator('g > rect').first().getAttribute('fill');
    await page.getByRole('button', { name: 'Uredi karticu', exact: true }).click();
    const editor = page.getByRole('dialog', { name: 'Uredi Gamenote karticu', exact: true });
    const preview = editor.locator('#gaming-card-preview');
    await expect(editor).toBeVisible();
    await expect(editor.getByRole('button', { name: /Gamenote signature/ })).toHaveAttribute('aria-pressed', 'true');
    await expect(editor.getByRole('button', { name: /Gamenote signature/ })).toContainText('RPG');
    await expect(editor.getByRole('button', { name: /Gamenote signature/ })).not.toContainText('daisyUI');
    await expect(editor.getByRole('button', { name: /Gamenote signature/ })).not.toContainText('Dracula');
    const signatureSwatch = await editor.locator('.signature-swatch').evaluate(node => getComputedStyle(node).backgroundColor);
    const previewBackground = await preview.locator('g > rect').first().evaluate(node => getComputedStyle(node).fill);
    const signaturePrimary = await editor.getByRole('button', { name: 'Dracula', exact: true }).locator('.theme-swatch').evaluate(node => getComputedStyle(node).backgroundColor);
    assert.equal(signatureSwatch, signaturePrimary, 'Signature uzorak koristi primarnu boju teme');
    assert.notEqual(signatureSwatch, previewBackground);

    await expect(preview.locator('g > rect').first()).toHaveAttribute('fill', signatureFill);
    await expect(preview.locator('image')).toHaveAttribute('href', /^data:image\/png/);
    assert.equal(await page.evaluate(() => {
      const ids = [...document.querySelectorAll('[id]')].map(node => node.id);
      return new Set(ids).size === ids.length;
    }), true, 'Pregled i kartica imaju zasebne ID-jeve');
    await editor.getByRole('button', { name: 'Autumn', exact: true }).click();
    assert.notEqual(await preview.locator('g > rect').first().getAttribute('fill'), signatureFill);
    await expect(card.locator('g > rect').first()).toHaveAttribute('fill', signatureFill);
    await expect(editor.locator('.theme-swatch > *')).toHaveCount(0);
    const choices = editor.getByRole('group', { name: 'daisyUI palete', exact: true });
    await expect(choices.getByLabel('Vlastita boja kartice')).toBeVisible();
    const pickerButton = choices.getByRole('button', { name: 'Sve daisyUI teme', exact: true });
    await expect(pickerButton).toBeVisible();
    await expect(pickerButton.locator('.theme-preview > span')).toHaveCount(4);
    const colorButtonBounds = await choices.locator('.card-color-choice').boundingBox();
    const pickerButtonBounds = await pickerButton.boundingBox();
    assert.ok(Math.abs(colorButtonBounds.y + colorButtonBounds.height / 2 - pickerButtonBounds.y - pickerButtonBounds.height / 2) <= 1, 'Vlastita boja i popis tema uvijek ostaju u istom redu');
    await expect(choices.locator('.card-color-choice').getByText('Vlastita boja', { exact: true })).toBeVisible();
    await expect(choices.locator('.card-quick-themes').getByRole('button', { name: 'Winter', exact: true })).toHaveCount(1);
    await expect(choices.locator('.card-quick-themes').getByRole('button', { name: 'Pastel', exact: true })).toHaveCount(0);
    if (screenWidth < 640) {
      await expect(choices.locator('.theme-choice').first().getByText('Autumn', { exact: true })).toBeVisible();
      await expect(pickerButton.getByText('Sve teme', { exact: true })).toBeVisible();
      const quickThemes = await choices.locator('.card-quick-themes').evaluate(strip => ({
        overflow: strip.scrollWidth > strip.clientWidth,
        centers: [...strip.children].map(button => button.getBoundingClientRect().y),
      }));
      assert.equal(quickThemes.overflow, true, 'Nazivi tema pomiču se vodoravno');
      assert.equal(new Set(quickThemes.centers).size, 1, 'Predefinirane teme ostaju u jednom redu');
    }
    const controlBounds = await choices.evaluate(group => [...group.children].map(control => {
      const bounds = control.getBoundingClientRect();
      return { left: bounds.left, right: bounds.right, center: bounds.y + bounds.height / 2, height: bounds.height };
    }));
    const groupBounds = await choices.boundingBox();
    for (const bounds of controlBounds) {
      assert.ok(bounds.left >= groupBounds.x && bounds.right <= groupBounds.x + groupBounds.width + 1, 'Selektori ne prelaze širinu grupe');
    }
    if (screenWidth === 1440) {
      assert.ok(controlBounds.every(bounds => Math.abs(bounds.center - controlBounds[0].center) <= 1), 'Sve teme, vlastita boja i druge teme u istom su redu');
      assert.ok(controlBounds.every(bounds => bounds.height <= 34), 'Selektori imaju kompaktnu visinu');
    }
    const appTheme = await page.locator('html').getAttribute('data-theme');
    await pickerButton.click();
    const picker = editor.locator('.card-theme-menu');
    await expect(picker).toBeVisible();
    await expect(picker).toHaveCSS('opacity', '1');
    await expect(picker.getByRole('button')).toHaveCount(35);
    await expect(picker.getByRole('button', { name: 'Autumn', exact: true })).toHaveAttribute('aria-pressed', 'true');
    const pickerBounds = await picker.boundingBox();
    assert.ok(pickerBounds.x >= 0 && pickerBounds.x + pickerBounds.width <= screenWidth, 'Popis tema stane u zaslon');
    await page.screenshot({ path: join(cardArtifacts, `themes-${screenWidth}.png`), animations: 'disabled' });
    await page.keyboard.press('Escape');
    await expect(picker).toBeHidden();
    await expect(editor).toBeVisible();
    await chooseCardTheme(editor, 'Autumn');
    assert.equal(await page.locator('html').getAttribute('data-theme'), appTheme, 'Odabir mijenja samo Gamercard');
    const emailCenterOffset = await card.evaluate(svg => {
      const name = svg.querySelector('.card-username').getBoundingClientRect();
      const email = svg.querySelector('.card-email').getBoundingClientRect();
      return Math.abs(name.y + name.height / 2 - email.y - email.height / 2);
    });
    assert.ok(emailCenterOffset <= 1.5, 'Email je vertikalno centriran uz ime');
    const panel = editor.locator('.card-editor-box');
    assert.ok((await panel.boundingBox()).width <= screenWidth);
    await panel.screenshot({ path: join(cardArtifacts, `editor-${screenWidth}.png`) });
    await editor.getByRole('button', { name: 'Odustani', exact: true }).click();
    await expect(editor).toBeHidden();
    await expect(card.locator('g > rect').first()).toHaveAttribute('fill', signatureFill);
    const downloadReady = page.waitForEvent('download');
    await exportButton.click();
    const download = await downloadReady;
    assert.equal(await download.failure(), null);
    assert.equal(download.suggestedFilename(), 'gamenote-kartica-Leo.png');
    await download.saveAs(join(cardArtifacts, `export-${screenWidth}.png`));
    await expect(exportButton).toBeEnabled();
    const pixels = await page.evaluate(async () => {
      const blob = await window.auditView().gamingCardRef.exportImage();
      const bitmap = await createImageBitmap(blob);
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width; canvas.height = bitmap.height;
      const ctx = canvas.getContext('2d'); ctx.drawImage(bitmap, 0, 0);
      const compact = bitmap.width === 1200;
      const logo = ctx.getImageData((compact ? 426 : 750) * 2, (compact ? 646 : 358) * 2, 1, 1).data;
      const background = ctx.getImageData((compact ? 406 : 730) * 2, (compact ? 646 : 358) * 2, 1, 1).data;
      const avatar = ctx.getImageData(92 * 2, 80 * 2, 1, 1).data;
      return { width: bitmap.width, height: bitmap.height, logo: [...logo], background: [...background], avatar: [...avatar] };
    });
    assert.deepEqual([pixels.width, pixels.height], compact ? [1200, 1760] : [1920, 1200]);
    assert.ok(pixels.logo.slice(0, 3).reduce((sum, value, index) => sum + Math.abs(value - pixels.background[index]), 0) > 12, 'Izvoz sadrži pozadinski logotip');
    assert.deepEqual(pixels.avatar, [0, 0, 0, 255], 'Izvoz sadrži sliku nakon CORS greške');
  }
  await page.evaluate(() => { window.auditView().handleImageError(); });
  assert.equal(await page.evaluate(() => window.auditView().profileForm.avatarUrl), 'https://i.ibb.co/fixture/avatar.png');
  await expect(card.locator('image')).toHaveCount(1);
  await page.evaluate(() => { window.auditView().profileForm.avatarUrl = 'https://i.ibb.co.com/fixture/avatar.png'; });
  await expect.poll(() => avatarRequests.at(-1)).toBe('https://i.ibb.co.com/fixture/avatar.png');
  await expect(card.locator('image')).toHaveAttribute('href', /^data:image\/png/);
  failAvatarProxy = true;
  await page.evaluate(() => { window.auditView().profileForm.avatarUrl = 'https://i.ibb.co/fixture/avatar.png'; });
  await expect(page.getByText('Fotografija se prikazuje, ali nije spremna za izvoz.')).toBeVisible();
  await expect(card.locator('image')).toHaveAttribute('href', 'https://i.ibb.co/fixture/avatar.png');
  await expect(card.locator('text').filter({ hasText: /^L$/ })).toHaveCount(0);
  failAvatarProxy = false;
  await page.getByRole('button', { name: 'Ponovno učitaj sliku', exact: true }).click();
  await expect(card.locator('image')).toHaveAttribute('href', /^data:image\/png/);
  for (const source of ['https://photos.example.org/portrait.png', 'https://i.pinimg.com/fixture/avatar.jpg']) {
    await page.evaluate(source => { window.auditView().profileForm.avatarUrl = source; }, source);
    await expect.poll(() => avatarRequests.at(-1)).toBe(source);
    await expect(card.locator('image')).toHaveAttribute('href', /^data:image\/png/);
    const downloadReady = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Preuzmi karticu', exact: true }).click();
    assert.equal(await (await downloadReady).failure(), null);
  }
  const cardInfo = page.getByRole('dialog', { name: 'Gamenote signature i titule', exact: true });
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: width < 640 ? 780 : 1000 });
    await page.getByRole('button', { name: 'O Gamenote signature boji i titulama', exact: true }).click();
    const panel = cardInfo.locator('.card-info-copy');
    const content = cardInfo.locator('.card-info-scroll');
    const title = cardInfo.getByRole('heading', { name: 'Gamenote signature i titule', exact: true });
    const close = cardInfo.getByRole('button', { name: 'Razumijem', exact: true });
    await expect(cardInfo).toBeVisible();
    await expect(panel).toHaveCSS('scale', '1');
    const bounds = await panel.boundingBox();
    assert.equal(bounds.height, width < 640 ? 560 : 720, 'Info modal ima fiksnu visinu prilagođenu uređaju');
    assert.equal(bounds.width, width < 640 ? width - 32 : 800, 'Modal koristi dostupnu širinu na mobitelu i veću širinu na računalu');
    assert.ok(bounds.width <= (width < 640 ? 640 : 800) && bounds.height < (width < 640 ? 780 : 1000) - 96);
    await content.evaluate(body => { body.scrollTop = 0; });
    await panel.screenshot({ path: join(cardArtifacts, `info-${width}.png`) });
    const before = { title: await title.boundingBox(), close: await close.boundingBox() };
    const scrollTop = await content.evaluate(body => {
      body.scrollTop = body.scrollHeight;
      return body.scrollTop;
    });
    assert.ok(scrollTop > 0, 'Sadržaj modala može se pomicati');
    assert.equal((await title.boundingBox()).y, before.title.y, 'Naslov ostaje na mjestu');
    assert.equal((await close.boundingBox()).y, before.close.y, 'Gumb ostaje na mjestu');
    await expect(cardInfo.getByText('Omiljena igra je ona s najviše zabilježenih sati.', { exact: false })).toBeInViewport();
    await close.click();
  }
  await page.getByRole('button', { name: 'O Gamenote signature boji i titulama', exact: true }).click();
  await expect(cardInfo).toBeVisible();
  await expect(cardInfo).toContainText('najviše igara');
  await expect(cardInfo).toContainText('Od 500 h');
  await expect(cardInfo).toContainText('Oblivion caster');
  await expect(cardInfo.getByRole('row').filter({ hasText: 'adventure' })).toContainText('dim');
  await expect(cardInfo.getByRole('row').filter({ hasText: 'puzzle' })).toContainText('winter');
  await expect(cardInfo.getByRole('row').filter({ hasText: 'survival-horror' })).toContainText('halloween');
  await expect(cardInfo.getByRole('row').filter({ hasText: 'gacha' })).toContainText('cyberpunk');
  await expect(cardInfo.locator('p').first()).toHaveCSS('text-align', 'justify');
  assert.ok(await cardInfo.locator('.card-info-copy').evaluate(panel => parseFloat(getComputedStyle(panel).paddingLeft) >= 28));
  await expect(cardInfo.locator('tbody').first().locator('.theme-preview')).toHaveCount(9);
  await expect(cardInfo.locator('tbody').first().locator('.theme-preview > span')).toHaveCount(36);
  await cardInfo.getByRole('button', { name: 'Razumijem', exact: true }).click();
  await expect(cardInfo).toBeHidden();
  const openEditor = async () => {
    await page.getByRole('button', { name: 'Uredi karticu', exact: true }).click();
    return page.getByRole('dialog', { name: 'Uredi Gamenote karticu', exact: true });
  };
  await checkCardContrast(page, card, openEditor, chooseCardTheme, cardArtifacts);
  let editor = await openEditor();
  await editor.getByRole('button', { name: 'Night', exact: true }).click();
  const nightFill = await editor.locator('#gaming-card-preview g > rect').first().getAttribute('fill');
  await editor.getByRole('button', { name: 'Spremi izgled', exact: true }).click();
  await expect(card.locator('g > rect').first()).toHaveAttribute('fill', nightFill);
  await navigate('/library');
  await navigate('/profile');
  await expect(card).toBeVisible();
  await expect(card.locator('g > rect').first()).toHaveAttribute('fill', nightFill);
  editor = await openEditor();
  await editor.getByLabel('Vlastita boja kartice', { exact: true }).fill('#fff3d0');
  await expect(editor.locator('#gaming-card-preview g > rect').first()).toHaveAttribute('fill', '#fff3d0');
  await editor.getByRole('button', { name: 'Spremi izgled', exact: true }).click();
  await expect(card.locator('g > rect').first()).toHaveAttribute('fill', '#fff3d0');
  await expect(card).toHaveAttribute('fill', /^oklch\(/);
  await expect(card.locator('image')).toHaveAttribute('href', /^data:image\/png/);
  const customPixels = await page.evaluate(async () => {
    const blob = await window.auditView().gamingCardRef.exportImage();
    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement('canvas'); canvas.width = bitmap.width; canvas.height = bitmap.height;
    const ctx = canvas.getContext('2d'); ctx.drawImage(bitmap, 0, 0);
    return [...ctx.getImageData(500, 60, 1, 1).data];
  });
  assert.deepEqual(customPixels, [255, 243, 208, 255], 'Izvoz koristi odabranu punu boju');
  await page.locator('.gamer-card').screenshot({ path: join(cardArtifacts, 'card-custom-light.png') });
  editor = await openEditor();
  await chooseCardTheme(editor, 'Sunset');
  await expect(editor.locator('#gaming-card-preview g > rect').first()).toHaveAttribute('fill', '#fff3d0');
  await editor.getByRole('button', { name: 'Spremi izgled', exact: true }).click();
  assert.equal(await page.evaluate(() => window.auditView().cardTheme), 'theme:sunset');
  await navigate('/library');
  await navigate('/profile');
  await expect(card.locator('g > rect').first()).toHaveAttribute('fill', '#fff3d0');
  assert.equal(await page.evaluate(() => window.auditView().cardTheme), 'theme:sunset');
  editor = await openEditor();
  await editor.getByRole('button', { name: /Gamenote signature/ }).click();
  for (const value of ['theme:dim', 'theme:winter', 'theme:cyberpunk', 'theme:sunset', 'theme:halloween']) {
    if (value === 'theme:sunset') await chooseCardTheme(editor, 'Sunset');
    else await editor.getByRole('button', { name: value.slice(6)[0].toUpperCase() + value.slice(7), exact: true }).click();
    const exact = await page.evaluate(async value => {
      const { CARD_THEMES } = await import('/src/services/cardAppearance.js');
      const theme = CARD_THEMES.find(theme => theme.value === value);
      const svg = document.querySelector('#gaming-card-preview');
      const declared = [...svg.querySelectorAll('[fill], [color]')].map(node => node.getAttribute('fill') || node.getAttribute('color')).filter(color => color?.startsWith('oklch('));
      const originals = new Set(Object.values(theme.tokens));
      return { background: theme.color, allOriginal: declared.every(color => originals.has(color)), distinct: new Set(declared).size };
    }, value);
    await expect(editor.locator('#gaming-card-preview g > rect').first()).toHaveAttribute('fill', exact.background);
    assert.equal(exact.allOriginal, true);
    assert.ok(exact.distinct >= 4);
    await editor.locator('.card-editor-box').screenshot({ path: join(cardArtifacts, `palette-${value.slice(6)}.png`) });
  }
  await editor.getByRole('button', { name: 'Odustani', exact: true }).click();

  editor = await openEditor();
  await editor.getByRole('button', { name: /Gamenote signature/ }).click();
  await page.keyboard.press('Escape');
  await expect(editor).toBeHidden();
  await expect(card.locator('g > rect').first()).toHaveAttribute('fill', '#fff3d0');
  editor = await openEditor();
  await editor.getByRole('button', { name: /Gamenote signature/ }).click();
  await editor.getByRole('button', { name: 'Spremi izgled', exact: true }).click();
  const previousColor = await card.locator('g > rect').first().getAttribute('fill');
  await page.evaluate(() => {
    const view = window.auditView();
    view.games = [{ ...view.games[0], status: 'playing', title: 'W'.repeat(150), genre: 'Action' }];
    window.auditStore.user.user_metadata.name = 'W'.repeat(100);
  });
  await expect(page).toHaveTitle('W'.repeat(100));
  await expect(card).not.toContainText('Playing · 1 igara');
  await expect(card.locator('.card-metric').last().locator('text').first()).toHaveText('1');
  assert.notEqual(await card.locator('g > rect').first().getAttribute('fill'), previousColor);
  await expect(card.locator('linearGradient, radialGradient')).toHaveCount(0);
  assert.equal(await card.evaluate(svg => [...svg.querySelectorAll('text')].every(text => text.getBBox().x + text.getBBox().width <= 961)), true);
  await page.evaluate(() => { window.auditView().profileForm.avatarUrl = 'https://avatar.invalid/missing.png'; });
  await expect(page.getByText(/Profilna slika nije dostupna za karticu/)).toBeVisible();
  const fallbackDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Preuzmi karticu', exact: true }).click();
  assert.equal(await (await fallbackDownload).failure(), null);
  await page.evaluate(() => {
    window.originalToBlob = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function(callback) { callback(null); };
  });
  await page.getByRole('button', { name: 'Preuzmi karticu', exact: true }).click();
  await expect(page.getByText('Slika nije spremljena. Pokušaj ponovno.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Preuzmi karticu', exact: true })).toBeEnabled();
  await page.evaluate(() => {
    HTMLCanvasElement.prototype.toBlob = window.originalToBlob;
    window.auditView().games = [];
  });
  await expect(card.locator('.card-metric').first().locator('text').first()).toHaveText('0');
  await expect(card).toContainText('Još nema podataka');
  console.log(`✓ Gamercard: mobitel/računalo, PNG, profilna slika, logotip, boje, greške; snimke: ${cardArtifacts}`);
  rows = originalRows;
  await navigate('/game/a');
  await page.waitForFunction(
    () => window.auditView()?.game?.id === 'a' && !window.auditView()?.loading,
  );
  const hydrated = await page.evaluate(
    () => window.auditView().editForm.progress_mode,
  );
  assert.equal(hydrated, 'pokedex');
  await expect(page).toHaveTitle('Game A');
  const setProgress = (mode, value, total) => page.evaluate(([mode, value, total]) => {
    Object.assign(window.auditView().game, {
      progress_mode: mode, progress_value: value, progress_total: total, achievement_percent: 100,
    });
  }, [mode, value, total]);
  const progressButton = page.locator('.game-details button').filter({ hasText: /Completion rate|Achievements \(Steam\)|Trophies \(PSN\)/ });
  for (const mode of ['completion_standard', 'completion_nintendo']) {
    await setProgress(mode, 5, 20);
    await expect(progressButton).toContainText('25%');
    await expect(progressButton).toContainText('Nedostaje: 75 %');
    await setProgress(mode, 0, 0);
    await expect(progressButton).toHaveCount(0);
    await expect(page.locator('.completion-banner')).toHaveCount(0);
  }
  await setProgress('achievements_steam', 5, 20);
  await expect(progressButton).toContainText('Nedostaje: 15 achv');
  await setProgress('trophies_psn', 5, 20);
  await expect(progressButton).toContainText('Nedostaje: 15 trophies');
  await setProgress('trophies_psn', 21, 20);
  await expect(progressButton).not.toContainText('Završeno!');
  await setProgress('trophies_psn', 20, 20);
  await expect(progressButton).toContainText('Završeno!');
  await expect(page.locator('.completion-banner')).toBeVisible();
  await page.evaluate(game => Object.assign(window.auditView().game, game), originalRows.find(game => game.id === 'a'));
  findings.push({
    fixed: 'saved-progress-mode-preserved',
    stored: 'pokedex',
    form: hydrated,
  });
  await page.evaluate(async () => {
    const v = window.auditView();
    v.editForm.publisher = 'Unsaved publisher';
    await v.cancelEdit();
  });
  assert.equal(
    await page.evaluate(() => window.auditView().editForm.publisher),
    '',
  );
  findings.push({ fixed: 'cancel-restores-empty-field' });
  await page.evaluate(() => window.auditView().enterEditMode());
  await page.evaluate(async () => {
    const { moments } = await import('/src/services/gameMoments.js');
    window.savedMoments = [];
    moments.addEventListener('saved', event => {
      const changes = event.detail.changes;
      window.savedMoments.push(changes.map(change => change.game.id));
      window.lastTransition = changes.map(({ previous, game }) => [previous?.status, game.status]);
    });
  });
  for (const result of ['error', 'empty']) {
    gameSaveResult = result;
    writes = [];
    const failedSave = await page.evaluate(async () => {
      const v = window.auditView();
      v.editForm.publisher = 'Nespremljena promjena';
      await v.saveGame();
      return { error: v.mutationError, loading: v.saveLoading, editing: v.editMode, publisher: v.game.publisher };
    });
    assert.deepEqual(failedSave, {
      error: result === 'error' ? 'Testna greška spremanja' : 'Igra više nije dostupna. Osvježi stranicu.',
      loading: false, editing: true, publisher: null,
    });
    assert.equal(writes.some(write => write.table === 'game_groups'), false);
    await expect(page.locator('.game-details > [role="status"]')).toBeEmpty();
  }
  assert.deepEqual(await page.evaluate(() => window.savedMoments), []);
  gameSaveResult = 'success';
  await page.evaluate(() => window.auditView().cancelEdit());
  writes = [];
  await page.evaluate(async () => {
    const v = window.auditView();
    v.editForm.group_ids = [];
    await v.saveGame();
  });
  assert.equal(writes.filter((w) => w.method === 'DELETE').length, 1);
  assert.deepEqual(await page.evaluate(() => window.savedMoments), [['a']]);
  findings.push({ fixed: 'last-group-removed' });
  await navigate('/game/b');
  await page.waitForFunction(
    () => window.auditView()?.game?.id === 'b' && !window.auditView()?.loading,
  );
  await expect(page).toHaveTitle('Game B');
  const carried = await page.evaluate(() => ({
    notes: window.auditView().editForm.notes,
    rating: window.auditView().editForm.rating,
    start: window.auditView().editForm.start_date,
  }));
  await expect(page.locator('.badge').filter({ hasText: /^Wishlist$/ })).toBeVisible();
  assert.equal(carried.notes, '');
  assert.equal(carried.rating, 0);
  assert.equal(carried.start, '');
  findings.push({ fixed: 'game-change-resets-empty-fields', form: carried });
  await page.evaluate(async () => {
    const v = window.auditView();
    v.editForm.status = 'playing';
    v.editForm.progress_mode = 'trophies_psn';
    v.editForm.progress_value = 4;
    v.editForm.progress_total = 4;
    await v.saveGame();
  });
  const saved = rows.find((r) => r.id === 'b');
  assert.deepEqual(await page.evaluate(() => window.lastTransition), [['wishlist', 'playing']]);
  assert.equal(saved.achievement_percent, 100);
  assert.equal(saved.progress_value, 4);
  const banner = page.locator('.completion-banner');
  await expect(banner).toContainText('100%');
  const beforeBanner = page.viewportSize();
  await page.setViewportSize({ width: 320, height: 760 });
  assert.ok((await banner.boundingBox()).height <= 48);
  await page.setViewportSize(beforeBanner);
  findings.push({
    fixed: 'progress-percent-updated',
    earned: saved.progress_value,
    total: saved.progress_total,
    legacyPercent: saved.achievement_percent,
  });
  Object.assign(saved, { status: 'playing', rating: 1, play_time: 2, created_at: '2024-01-01' });
  rows.push({ ...base, id: 'legacy-group', title: 'Legacy Group Game', status: null, currently_playing: true, end_date: null });
  rows.push({ ...base, id: 'group-extra', title: 'Puzzle Extra', platform: 'PlayStation 5', status: 'paused', rating: 5, play_time: 80, created_at: '2025-01-01' });
  await navigate('/groups/g1');
  await page.waitForFunction(() => window.auditView()?.group?.id === 'g1');
  await expect(page).toHaveTitle('Group g1');
  const shelf = page.locator('.poster-shelf');
  await page.evaluate(() => {
    const view = window.auditView();
    window.originalLinks = view.groupGames;
    view.group.name = 'Forza';
    view.group.type = 'franchise';
    view.groupGames = [3, 5, 6].map(id => ({
      id, games: { id, title: 'Game ' + id, image_url: '/landing-covers/' + id + '.webp', rating: 5, play_time: 60 }
    }));
  });
  await expect(shelf.locator('img')).toHaveCount(3);
  const originalViewport = page.viewportSize();
  for (const width of [320, 440, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const actions = page.locator('.group-actions button');
    await expect(actions).toHaveCount(2);
    const add = await actions.first().boundingBox();
    const share = await actions.last().boundingBox();
    assert.ok(Math.abs(add.y - share.y) < 1 && share.x + share.width <= width);
    await shelf.evaluate(node => Promise.all(node.getAnimations({ subtree: true }).map(animation => animation.finished)));
    const covers = await shelf.locator('img').evaluateAll(images => images.map(image => image.getBoundingClientRect()));
    assert.ok(covers.every(cover => cover.left >= 0 && cover.right <= width));
    const heading = await page.getByRole('heading', { name: 'Forza', exact: true }).boundingBox();
    if (width >= 1024) assert.ok(heading.x + heading.width < covers[0].left);
    else assert.ok(heading.y > covers[1].bottom);
    await page.locator('.group-details .card').first().screenshot({ path: join(cardArtifacts, 'group-header-' + width + '.png') });
  }
  await page.evaluate(() => {
    window.auditView().groupGames = [2, 3, 7, 4, 8, 6, 9, 10].map(id => ({
      id, games: { id, title: 'Game ' + id, image_url: '/landing-covers/' + id + '.webp' }
    }));
  });
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 820 });
    const count = width >= 1280 ? 7 : 5;
    await expect(shelf.locator('img')).toHaveCount(count);
    await shelf.evaluate(node => Promise.all(node.getAnimations({ subtree: true }).map(animation => animation.finished)));
    const bounds = await shelf.locator('img').evaluateAll(images => images.map(img => img.getBoundingClientRect()));
    assert.ok(bounds.every(box => box.left >= 0 && box.right <= width));
    assert.ok(bounds[0].right > bounds[1].left && bounds[2].top < bounds[0].top);
    if (width === 1440) {
      const firstLink = shelf.locator('a').first();
      const neighbor = shelf.locator('a').nth(1);
      const hitbox = await firstLink.boundingBox();
      await page.mouse.move(bounds[0].left + 70, bounds[0].top + 94);
      await expect(firstLink).toHaveJSProperty('title', '');
      assert.deepEqual(await firstLink.boundingBox(), hitbox);
      await page.mouse.move(bounds[1].left + 62, bounds[1].top + 84);
      assert.ok(await neighbor.evaluate(node => node.matches(':hover')));
      await page.mouse.move(0, 0);
    }
    const nextCover = page.getByLabel('Sljedeće naslovnice');
    const transitions = await nextCover.evaluate(button => {
      const shelf = button.closest('.relative').querySelector('.poster-shelf');
      const cover = shelf.querySelectorAll('a')[2];
      cover.getBoundingClientRect();
      button.click();
      return new Promise(resolve => requestAnimationFrame(() => {
        resolve(cover.getAnimations().map(animation => animation.transitionProperty));
      }));
    });
    assert.ok(transitions.includes('transform') && !transitions.includes('left') && !transitions.includes('top'));
    await expect(shelf.locator('img')).toHaveCount(count);
    await expect(shelf.locator('a').first()).toHaveAttribute('href', '/game/3');
    await expect(shelf.locator('img').last()).toHaveAttribute('alt', width >= 1280 ? 'Game 10' : 'Game 6');
    const previous = page.getByLabel('Prethodne naslovnice');
    await previous.click();
    await previous.click();
    await expect(shelf.locator('a').first()).toHaveAttribute('href', '/game/10');
    await expect(shelf.locator('a').nth(1)).toHaveAttribute('href', '/game/2');
    await page.getByLabel('Sljedeće naslovnice').click();
    await expect(shelf.locator('a').first()).toHaveAttribute('href', '/game/2');
    await expect(shelf.locator('img')).toHaveCount(count);
  }
  await page.setViewportSize(originalViewport);
  await page.evaluate(() => {
    const view = window.auditView();
    view.groupGames = window.originalLinks;
    view.group.name = 'Group g1';
    delete window.originalLinks;
  });
  const shareGroup = page.getByRole('button', { name: 'Podijeli grupu' });
  await page.evaluate(() => {
    window.groupLinks = [];
    Object.defineProperty(navigator, 'share', { configurable: true, value: async ({ url }) => window.groupLinks.push(url) });
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async url => window.groupLinks.push('copy:' + url) } });
  });
  const expectedLinks = [];
  const groupUrl = 'https://gamenote.eu/player-a?tab=groups&group=g1';
  for (const scope of ['none', 'library', 'all', 'none']) {
    groupScope = scope;
    await shareGroup.click();
    await expect(shareGroup).toBeEnabled();
    if (scope === 'none') await expect(page.getByText(/Dijeljenje grupa je isključeno/)).toBeVisible();
    else expectedLinks.push(groupUrl);
    assert.deepEqual(await page.evaluate(() => window.groupLinks), expectedLinks);
  }
  groupScope = 'library';
  await page.evaluate(() => Object.defineProperty(navigator, 'userActivation', { configurable: true, value: { isActive: false } }));
  await shareGroup.click();
  await expect(page.getByText(/Poveznica je spremna/)).toBeVisible();
  assert.deepEqual(await page.evaluate(() => window.groupLinks), expectedLinks);
  await page.evaluate(() => { delete navigator.userActivation; });
  groupScope = 'none';
  await shareGroup.click();
  await expect(page.getByText(/Dijeljenje grupa je isključeno/)).toBeVisible();
  assert.deepEqual(await page.evaluate(() => window.groupLinks), expectedLinks);
  groupScope = 'library';
  await shareGroup.click();
  await expect(shareGroup).toBeEnabled();
  expectedLinks.push(groupUrl);
  assert.deepEqual(await page.evaluate(() => window.groupLinks), expectedLinks);
  await page.evaluate(() => Object.defineProperty(navigator, 'share', { value: async () => { throw new DOMException('', 'AbortError'); } }));
  await shareGroup.click();
  await expect(shareGroup).toBeEnabled();
  await page.evaluate(() => { delete navigator.share; });
  await shareGroup.click();
  await expect(page.getByText('Poveznica je kopirana.')).toBeVisible();
  assert.deepEqual(await page.evaluate(() => window.groupLinks), [...expectedLinks, 'copy:' + groupUrl]);
  await page.evaluate(() => { delete navigator.clipboard; });
  await page.getByRole('button', { name: 'Dodaj igre', exact: true }).click();
  const addModal = page.getByRole('dialog', { name: 'Dodaj igre u grupu' });
  await addModal.locator('.modal-backdrop button').click({ position: { x: 5, y: 5 } });
  await expect(addModal).toHaveCount(0);
  assert.deepEqual(pageErrors, []);
  await page.getByRole('button', { name: 'Dodaj igre', exact: true }).click();
  const findGame = addModal.getByRole('searchbox');
  const platformFilter = addModal.getByLabel('Platforma', { exact: true });
  const statusFilter = addModal.getByLabel('Status', { exact: true });
  await statusFilter.selectOption('playing');
  await expect(addModal.locator('li').filter({ hasText: 'Legacy Group Game' })).toContainText('Playing');
  await platformFilter.selectOption('PlayStation 5');
  await statusFilter.selectOption('paused');
  await expect(statusFilter).toHaveClass(/text-warning/);
  await expect(addModal.locator('li')).toHaveCount(1);
  await expect(addModal.locator('li')).toContainText('Puzzle Extra');
  await platformFilter.selectOption('');
  await statusFilter.selectOption('');
  await expect(statusFilter).not.toHaveClass(/text-warning/);
  for (const name of ['Vrijeme igranja', 'Ocjena', 'Datum dodavanja']) {
    const sort = addModal.getByRole('button', { name, exact: true });
    await sort.click();
    const titles = () => addModal.locator('li .font-semibold').allTextContents();
    const descending = await titles();
    assert.ok(descending.indexOf('Puzzle Extra') < descending.indexOf('Game B'));
    await sort.click();
    const ascending = await titles();
    assert.ok(ascending.indexOf('Puzzle Extra') > ascending.indexOf('Game B'));
    await sort.click();
  }
  await findGame.fill('Puzzle PlayStation');
  await findGame.press('Enter');
  await expect(findGame).toHaveValue('');
  await expect(addModal.getByRole('checkbox', { name: /Odaberi sve prikazane/ })).toHaveJSProperty('indeterminate', true);
  await findGame.fill('Game B');
  const matching = addModal.getByRole('checkbox', { name: 'Odaberi sve prikazane (1)' });
  await expect(matching).toHaveJSProperty('indeterminate', false);
  await matching.check();
  await matching.uncheck();
  await expect(addModal.getByRole('button', { name: 'Dodaj (1)' })).toBeEnabled();
  await matching.check();
  const submitGroup = addModal.getByRole('button', { name: 'Dodaj (2)' });
  rejectGroupInsert = true;
  await submitGroup.click();
  await expect(addModal.getByRole('alert')).toBeVisible();
  await expect(findGame).toHaveValue('Game B');
  rejectGroupInsert = false;
  await submitGroup.click();
  await expect(addModal).toBeHidden();
  assert.deepEqual(writes.at(-1).data, ['group-extra', 'b'].map(game_id => ({ user_id: 'user-a', group_id: 'g1', game_id })));
  rows.splice(-2);
  let releaseShare;
  delayShare = new Promise(resolve => { releaseShare = resolve; });
  await page.evaluate(() => Object.defineProperty(navigator, 'share', { configurable: true, value: async ({ url }) => window.groupLinks.push(url) }));
  const pendingShare = page.waitForRequest(request => request.url().includes('/rest/v1/library_shares'));
  await shareGroup.click();
  await pendingShare;
  const abortedShare = page.waitForEvent('requestfailed', request => request.url().includes('/rest/v1/library_shares'));
  await navigate('/groups/g2');
  await abortedShare;
  releaseShare();
  delayShare = null;
  assert.deepEqual(await page.evaluate(() => window.groupLinks), [...expectedLinks, 'copy:' + groupUrl]);
  await expect
    .poll(() =>
      page.evaluate(() => window.auditRouter.currentRoute.value.params.id),
    )
    .toBe('g2');
  await page.waitForFunction(() => window.auditView()?.group?.id === 'g2');
  await expect(page).toHaveTitle('Group g2');
  findings.push({ fixed: 'group-route-reloads-data' });
  await navigate('/library');
  await expect(page).toHaveTitle('Moje igre');
  await navigate('/api-games/' + Buffer.from('Catalog Title').toString('base64url'));
  await expect(page).toHaveTitle('Catalog Title');
  await navigate('/groups/g2');
  await expect(page).toHaveTitle('Group g2');
  await page.evaluate(async () => {
    window.auditSession = null;
    await window.auditStore.fetchUser();
  });
  assert.equal(await page.evaluate(() => window.auditStore.isLoggedIn), false);
  findings.push({ fixed: 'expired-session-clears-user' });
  await page.evaluate(() => {
    localStorage.setItem(
      'gamenote.psn.tokens',
      JSON.stringify({ accessToken: 'fixture' }),
    );
    localStorage.setItem(
      'gamenote.psn.snapshot',
      JSON.stringify({ profile: { onlineId: 'OldUserPSN' }, games: [] }),
    );
    window.auditStore.setSession({ user: { id: 'user-b' } });
  });
  const leak = await page.evaluate(async () => {
    const psn = await import('/src/services/psnService.js');
    return {
      profile: psn.loadSnapshot()?.profile?.onlineId ?? null,
      connected: psn.hasPsnConnection(),
    };
  });
  assert.equal(leak.profile, null);
  assert.equal(leak.connected, false);
  findings.push({ fixed: 'psn-isolated-between-users', ...leak });
  await page.evaluate(async () => {
    const psn = await import('/src/services/psnService.js');
    const { seal } = await import('/src/services/tokenVault.js');
    window.auditStore.setSession({ user: { id: 'user-a' } });
    const envelope = await seal(
      { accessToken: 'fixture-secret-token' },
      'psn.user-a',
    );
    localStorage.setItem(
      'gamenote.psn.tokens.user-a',
      JSON.stringify(envelope),
    );
    psn.saveSnapshot({ profile: { onlineId: 'FixtureA' }, games: [] });
    if (!psn.hasPsnConnection()) throw new Error('Nedostaje veza korisnika A');
    window.auditStore.setSession({ user: { id: 'user-b' } });
    if (psn.hasPsnConnection() || psn.loadSnapshot())
      throw new Error('PSN veza je prešla na drugog korisnika');
    window.auditStore.setSession({ user: { id: 'user-a' } });
    if (psn.loadSnapshot()?.profile.onlineId !== 'FixtureA')
      throw new Error('Vlastiti snapshot nije dostupan');
    await psn.disconnectPsn();
  });
  await page.evaluate(async () => {
    const { useGamesApi } = await import('/src/services/gamesApi.js');
    await useGamesApi().searchGames('Ratchet & Clank');
  });
  assert.equal(searchUrl.params.search, 'Ratchet & Clank');
  findings.push({
    fixed: 'search-keeps-ampersand',
    decodedSearch: searchUrl.params.search,
  });
  await page.evaluate(() => {
    window.auditSession = { user: { id: 'user-a' }, access_token: 'fixture' };
    window.auditStore.setSession(window.auditSession);
  });
  await navigate('/login');
  await navigate('/importers');
  await page.waitForFunction(
    () => typeof window.auditView()?.exportBackup === 'function',
  );
  const source = Array.from({ length: 30 }, (_, i) => ({
    name: 'Fixture ' + i,
    imageUrl: server.resolvedUrls.local[0] + 'game-placeholder.svg',
    psnTitleId: 'CUSA' + i,
    npCommunicationId: 'NPWR' + i,
    platformCategory: 'ps4_game',
    hoursPlayed: 1,
    _key: 'CUSA' + i,
    _exists: false,
  }));
  await page.evaluate((source) => {
    const v = window.auditView();
    v.psnGames = source;
    v.selectedMap = Object.fromEntries(source.map((g) => [g._key, true]));
  }, source);
  rows = [];
  writes = [];
  insertNumber = 0;
  const recordPsnBatch = () => page.evaluate(async () => {
    window.savedMoments = [];
    await window.auditView().importSelected();
    return window.savedMoments;
  });
  failSecondInsert = true;
  assert.deepEqual(await recordPsnBatch(), [['inserted-0-0']]);
  assert.equal(rows.length, 1);
  assert.deepEqual(await page.evaluate(() => ({ error: window.auditView().importError, loading: window.auditView().importLoading })), {
    error: 'Dodano: 1. fixture second batch failure', loading: false,
  });
  failSecondInsert = false;
  emptyInsert = true;
  assert.deepEqual(await recordPsnBatch(), []);
  assert.equal(rows.length, 1);
  assert.deepEqual(await page.evaluate(() => ({ error: window.auditView().importError, loading: window.auditView().importLoading })), {
    error: 'Dodano: 0. Spremanje nije potvrđeno. Osvježi popis prije ponavljanja.', loading: false,
  });
  emptyInsert = false;
  catalogBatches.length = 0;
  const retryEvents = await recordPsnBatch();
  assert.deepEqual(catalogBatches.flat(), source.slice(1).map((_, i) => 1001 + i));
  assert.equal(catalogBatches.length, 2);
  assert.equal(rows.length, 30);
  assert.deepEqual(retryEvents, [rows.slice(1).map(row => row.id)]);
  const syncEvents = await page.evaluate(async () => {
    window.savedMoments = [];
    const view = window.auditView();
    view.updateMap = Object.fromEntries(view.psnGames.map(game => [game._key, true]));
    await view.updateSelected();
    return window.savedMoments;
  });
  assert.deepEqual(syncEvents, [rows.map(row => row.id)]);
  findings.push({
    fixed: 'psn-partial-retry-without-duplicates',
    uniqueGames: 30,
    storedRows: rows.length,
  });
  rows = [0, 1, 0].map((index, i) => ({
    ...base, id: 'migrate-' + i, user_id: 'user-a', title: 'Fixture ' + index,
    game_api_id: String(800 + index), image_url: 'saved', screenshot_urls: '["saved"]',
    website_url: 'https://store.steampowered.com/app/220/', notes: 'Bilješka', play_time: 12,
  }));
  rows[1].screenshot_urls = '["old-hero","shot","shot"]';
  rows.splice(1, 0, { ...rows[0], id: 'bad', title: 'Bad fixture', game_api_id: '999' });
  catalogBatches.length = 0;
  matchCalls = 0;
  await page.evaluate(async () => {
    const view = window.auditView();
    await view.scanMigration();
    await view.runMigration();
  });
  assert.equal(rows.splice(1, 1)[0].game_api_id, '999');
  for (const row of rows) {
    row.title = 'Isti naslov';
    row.description = 'Stari opis';
  }
  const refreshStart = writes.length;
  await page.evaluate(async () => {
    await window.auditView().runRefresh();
  });
  assert.equal(matchCalls, 3);
  assert.deepEqual(catalogBatches, [[1000, 1001], [1000, 1001]]);
  assert.deepEqual(rows.map(row => row.game_api_id), ['1000', '1001', '1000']);
  assert.deepEqual(rows.map(row => row.description), ['IGDB 1000', 'IGDB 1001', 'IGDB 1000']);
  assert.deepEqual(writes.slice(refreshStart).filter(w => w.table === 'games').map(w => w.catalogFilter), ['eq.1000', 'eq.1001', 'eq.1000']);
  for (const row of rows) {
    assert.equal(row.image_url, 'saved');
    assert.equal(row.screenshot_urls, row.game_api_id === '1001' ? '["new-hero","shot"]' : '["saved"]');
    assert.equal(row.website_url, 'https://store.steampowered.com/app/220/');
    assert.equal(row.notes, 'Bilješka');
    assert.equal(row.play_time, 12);
  }
  rows = Array.from({ length: 1005 }, (_, i) => ({
    ...base,
    id: 'backup-' + i,
  }));
  await page.evaluate(async () => {
    URL.createObjectURL = (blob) => {
      window.auditBlob = blob;
      return 'blob:fixture';
    };
    await window.auditView().exportBackup();
  });
  const backupCount = await page.evaluate(
    async () => JSON.parse(await window.auditBlob.text()).games.length,
  );
  assert.equal(backupCount, 1005);
  findings.push({
    fixed: 'backup-includes-all-pages',
    source: rows.length,
    exported: backupCount,
  });
  const backupFailures = await page.evaluate(async () => {
    const v = window.auditView(), rpc = window.auditDb.rpc, states = [];
    try {
      for (const mode of ['empty', 'error', 'rejected']) {
        window.auditDb.rpc = async () => mode === 'error' ? { error: { message: 'Testna greška backupa' } } : { data: { ok: false, error: 'Testna greška backupa' }, error: null };
        v.importFileData = { version: 1, games: mode === 'empty' ? [] : [{ id: 'test-game', title: 'Testna igra' }], groups: [], gameGroups: [] };
        v.showImportModal = true;
        await v.confirmImport();
        states.push({ mode, importing: v.importing, draft: v.importFileData, modal: v.showImportModal, message: v.toast.message, type: v.toast.type });
      }
    } finally { window.auditDb.rpc = rpc; v.toast.show = false; }
    return states;
  });
  for (const failure of backupFailures) {
    assert.deepEqual({ importing: failure.importing, draft: failure.draft, modal: failure.modal, type: failure.type }, { importing: false, draft: null, modal: false, type: 'error' });
    assert.equal(failure.message, failure.mode === 'empty' ? 'Backup datoteka ne sadrži podatke (svi nizovi su prazni).' : 'Testna greška backupa');
  }
  await page.evaluate(async () => {
    const recovery = await import('/src/services/recoveryState.js');
    recovery.handleRecoveryEvent('PASSWORD_RECOVERY', window.auditSession);
  });
  await navigate('/reset-password');
  await expect(page.getByLabel('Nova lozinka', { exact: true })).toBeVisible();
  findings.push({ fixed: 'recovery-event-before-mount-shows-form' });
  await page.evaluate(async () => {
    const { stripHtml } = await import('/src/services/safeContent.js');
    window.auditXss = false;
    const payload = '<img alt="" src="https://audit.invalid/image" onerror="window.auditXss=true"><script>window.auditXss=true</script><b>Opis</b>';
    const text = stripHtml(payload);
    if (text !== 'Opis') throw new Error('Nesiguran opis');
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
  });
  assert.equal(await page.evaluate(() => window.auditXss), false);
  findings.push({ fixed: 'rss-html-is-inert' });
  await navigate('/login');
  await page.evaluate(async () => {
    const { clearRecovery } = await import('/src/services/recoveryState.js');
    clearRecovery();
    window.auditSession = null;
    window.auditStore.clearUser();
  });
  await navigate('/reset-password');
  await expect(page.getByText(/Poveznica je neispravna/)).toBeVisible();
  rows = [{ ...base, id: 'a', status: 'paused' }];
  await page.goto(server.resolvedUrls.local[0] + '__audit?smoke=1');
  await page.waitForFunction(() => window.auditReady);
  for (const path of [
    '/library',
    '/groups',
    '/profile',
    '/stats',
    '/theme-settings',
    '/importers',
    '/add-game',
  ]) {
    await navigate(path);
    await page.waitForLoadState('networkidle');
  }
  await navigate('/game/a');
  const collectionViewport = page.viewportSize();
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const picker = page.locator('.game-details .join select').first();
    const selectBox = await picker.boundingBox();
    const addBox = await picker.locator('..').getByRole('button').boundingBox();
    assert.ok(selectBox.height >= 44 && selectBox.height === addBox.height);
    assert.ok(selectBox.y === addBox.y && addBox.x + addBox.width <= width);
  }
  await page.setViewportSize(collectionViewport);
  const statusButton = page.locator('.game-details button.badge').first();
  await navigate('/theme-settings');
  const statusAnimations = page.getByRole('checkbox', { name: 'Animacije statusa', exact: true });
  await expect(statusAnimations).not.toBeChecked();
  await statusAnimations.check();
  await navigate('/game/a');
  const saveAnnouncement = page.locator('.game-details > [role="status"]');
  const ribbon = statusButton.locator('.local-effect');
  const editDialog = page.locator('dialog.game-dialog[open]');
  const effectDuration = () => ribbon.evaluate(node => parseFloat(getComputedStyle(node).animationDuration));
  const checkRibbon = async () => {
    const result = await ribbon.evaluate(node => {
      const accent = getComputedStyle(node).color;
      const shell = node.querySelector('.shell');
      const disc = node.querySelector('.medallion');
      const badge = node.parentElement.cloneNode(false);
      node.parentElement.after(badge);
      const badgeColor = getComputedStyle(badge).backgroundColor;
      badge.remove();
      const spark = node.querySelector('.burst i:nth-child(2)');
      const colorsMatch = badgeColor === accent && getComputedStyle(shell).backgroundColor === accent &&
        getComputedStyle(disc).backgroundColor === accent &&
        getComputedStyle(node.querySelector('.glyph')).color === accent &&
        (!spark || getComputedStyle(spark).color === accent) &&
        getComputedStyle(node.querySelector('.title')).color !== accent;
      for (const element of [node, disc, shell]) {
        const animation = element.getAnimations()[0];
        animation.currentTime = animation.effect.getTiming().duration * .21;
      }
      const kick = disc.getBoundingClientRect().width / node.offsetHeight;
      const fits = disc.getBoundingClientRect().left > node.parentElement.previousElementSibling.getBoundingClientRect().right &&
        shell.getBoundingClientRect().right <= innerWidth;
      return { colorsMatch, kick, fits };
    });
    assert.ok(result.colorsMatch);
    assert.ok(result.fits);
    await expect(ribbon.locator('circle, [stroke-dasharray]')).toHaveCount(0);
    return result.kick;
  };
  const checkRibbonEnd = async () => {
    await expect(ribbon.locator('.shell > *')).toHaveCount(1);
    assert.ok(await ribbon.evaluate(node => {
      const title = node.querySelector('.title');
      const shell = title.parentElement;
      const gap = shell.clientWidth - title.offsetLeft - title.offsetWidth;
      return title.scrollWidth <= title.clientWidth && gap > 0 && gap <= 18 &&
        shell.getBoundingClientRect().right <= innerWidth;
    }));
  };
  await page.setViewportSize({ width: 320, height: 900 });
  await statusButton.click();
  await editDialog.locator('select[id$="-4"]').selectOption('wishlist');
  await editDialog.locator('button[type="submit"]').click();
  await expect(ribbon.locator('.title')).toHaveText('Wishlist');
  const wishDuration = await effectDuration();
  const wishSize = await ribbon.evaluate(node => node.offsetHeight);
  const wishKick = await checkRibbon();
  await expect(ribbon.locator('.burst i')).toHaveCount(5);
  await expect(saveAnnouncement).toHaveText('Izmjene su spremljene.');
  await expect(saveAnnouncement).toHaveClass(/sr-only/);
  await page.evaluate(async () => {
    const { getCachedGames } = await import('/src/services/libraryCache.js');
    await getCachedGames(window.auditDb, window.auditStore.user.id);
  });
  const libraryReads = [];
  function recordLibraryRead(request) {
    const url = new URL(request.url());
    if (request.method() === 'GET' && url.pathname.endsWith('/rest/v1/games') && !url.searchParams.has('id')) {
      libraryReads.push([url.searchParams.get('user_id'), url.searchParams.get('select')]);
    }
  }
  page.on('request', recordLibraryRead);
  await statusButton.click();
  await editDialog.locator('select[id$="-4"]').selectOption('playing');
  await editDialog.locator('input[id$="-3"]').fill('100');
  await editDialog.locator('button[type="submit"]').click();
  await expect(editDialog).toHaveCount(0);
  await expect(statusButton.locator('[data-moment="playing"]')).toBeVisible();
  await expect(saveAnnouncement).toHaveText('Izmjene su spremljene.');
  await expect(page.locator('[popover] .award')).toHaveText('Brzinski');
  assert.deepEqual(libraryReads, []);
  const playingDuration = await effectDuration();
  const playingSize = await ribbon.evaluate(node => node.offsetHeight);
  const playingKick = await checkRibbon();
  assert.ok(playingKick > wishKick);
  assert.ok(playingDuration > wishDuration && playingSize > wishSize);
  await checkRibbonEnd();
  await expect(ribbon.locator('.burst i')).toHaveCount(16);
  await expect(statusButton.locator('.burst svg')).toHaveCount(0);
  await expect(page.locator('[popover] [data-moment]')).toHaveCount(0);
  await statusButton.click();
  await editDialog.locator('select[id$="-4"]').selectOption('completed');
  await expect(saveAnnouncement).toBeEmpty();
  await editDialog.locator('button[type="submit"]').click();
  await expect(statusButton.locator('[data-moment="completed"] .burst i')).toHaveCount(24);
  await expect(saveAnnouncement).toHaveText('Izmjene su spremljene.');
  await expect.poll(() => libraryReads).toEqual([['eq.user-a', 'id,status,play_time,rating']]);
  page.off('request', recordLibraryRead);
  await expect(statusButton).toContainText('Completed');
  const completedDuration = await effectDuration();
  assert.ok(await checkRibbon() > playingKick);
  assert.ok(completedDuration > playingDuration);
  await expect(statusButton.locator('.burst svg')).toHaveCount(8);
  await expect(ribbon.locator('.title')).toHaveText('Completed');
  await expect(ribbon.locator('.shell')).toHaveCSS('background-image', 'none');
  await expect(statusButton).toHaveClass(/badge-success/);
  await expect(ribbon.locator('.glyph')).toBeVisible();
  await checkRibbonEnd();
  assert.ok(await ribbon.evaluate(node => node.offsetHeight) > playingSize);
  await expect.poll(() => ribbon.evaluate(node => {
    const button = node.parentElement;
    const label = button.previousElementSibling;
    const badge = button.getBoundingClientRect();
    const rect = node.getBoundingClientRect();
    const disc = node.querySelector('.medallion').getBoundingClientRect();
    const title = node.querySelector('.title');
    const letters = title.children;
    return Number(getComputedStyle(label).opacity) > 0 &&
      label.getBoundingClientRect().right < rect.left && rect.right <= innerWidth &&
      Math.abs(rect.left - badge.left) <= 1 && rect.width > badge.width &&
      Math.abs(disc.y + disc.height / 2 - badge.y - badge.height / 2) < 1 &&
      title.scrollWidth <= title.clientWidth &&
      parseFloat(getComputedStyle(letters[0]).animationDelay) < parseFloat(getComputedStyle(letters[1]).animationDelay) &&
      node.querySelector('.shell').getAnimations()[0]?.effect.getComputedTiming().progress >= .3;
  })).toBe(true);
  await statusButton.click();
  await editDialog.locator('input[id$="-9"]').fill('4');
  await editDialog.locator('button[type="submit"]').click();
  await expect(statusButton.locator('[data-moment="perfect"] .burst i')).toHaveCount(32);
  await expect(saveAnnouncement).toHaveText('Izmjene su spremljene.');
  assert.ok(await effectDuration() > completedDuration);
  await expect(ribbon.locator('.title')).toHaveText('100%');
  await checkRibbonEnd();
  await expect(ribbon.locator('.emblem svg path')).toHaveCount(1);
  await expect(ribbon.locator('.shell')).toHaveCSS('background-image', /linear-gradient/);
  await statusButton.click();
  await editDialog.locator('select[id$="-4"]').selectOption('paused');
  await editDialog.locator('button[type="submit"]').click();
  await expect(ribbon.locator('.title')).toHaveText('Paused');
  await checkRibbon();
  await expect(ribbon.locator('.shell')).toHaveCSS('background-image', 'none');
  await page.setViewportSize(collectionViewport);
  await expect(page.locator('.completion-banner')).toBeVisible();
  await navigate('/add-game');
  const headerLogo = page.locator('header .navbar-start a').first();
  const logo = page.locator('footer aside a').first();
  await headerLogo.click();
  await navigate('/groups');
  await page.waitForTimeout(550);
  assert.equal(await page.evaluate(() => location.pathname), '/groups');
  await headerLogo.click();
  await expect.poll(() => page.evaluate(() => location.pathname)).toBe('/');
  await navigate('/add-game');
  await logo.click();
  await page.keyboard.press('Tab');
  await expect.poll(() => page.evaluate(() => location.pathname)).toBe('/');
  await navigate('/add-game');
  await headerLogo.click({ clickCount: 3 });
  await expect(page).toHaveURL(server.resolvedUrls.local[0]);
  await expect(page.locator('header .hello, header .hint')).toHaveCount(0);
  await navigate('/add-game');
  const sticker = page.getByText('Lea was here!', { exact: true });
  await expect(sticker).toHaveCount(0);
  await logo.click({ clickCount: 4 });
  await expect(page.locator('footer .hint')).toBeVisible();
  await expect(logo.locator('.hint svg')).toHaveCount(5);
  await expect(sticker).toHaveCount(0);
  await logo.click();
  await expect(sticker).toBeVisible();
  await logo.click({ clickCount: 6 });
  await expect(sticker).toBeVisible();
  const ride = page.locator('footer canvas.ride');
  await expect(ride).toBeVisible();
  await expect(ride).toHaveCSS('animation-name', 'none');
  await expect(ride).toHaveCSS('pointer-events', 'none');
  const track = await ride.boundingBox();
  const edge = (await page.locator('footer.footer').boundingBox()).y - track.y;
  assert.ok(edge > 100 && edge < track.height);
  const pixels = (from, to) => ride.evaluate((canvas, [from, to]) => {
    const ratio = canvas.height / canvas.clientHeight;
    const data = canvas.getContext('2d').getImageData(0, from * ratio, canvas.width, (to - from) * ratio).data;
    return data.some((value, i) => i % 4 === 3 && value > 150);
  }, [from, to]);
  await expect.poll(() => pixels(edge - 10, edge)).toBe(true);
  await expect.poll(() => pixels(edge - 20, edge), { intervals: [60] }).toBe(false);
  await expect.poll(() => pixels(edge - 10, edge)).toBe(true);
  await expect.poll(() => pixels(edge + 15, edge + 50)).toBe(true);
  await expect(logo.locator('.tag')).toHaveCSS('clip-path', 'none');
  assert.equal(await pixels(edge - 12, edge), true);
  await expect.poll(() => pixels(edge + 60, edge + 100)).toBe(true);
  await expect(logo.locator('.tag')).toHaveCount(0, { timeout: 5000 });
  await expect(ride).toHaveCount(0);
  assert.equal(await page.evaluate(() => location.pathname), '/add-game');
  await logo.press('Enter');
  await expect.poll(() => page.evaluate(() => location.pathname)).toBe('/');
  await navigate('/add-game');
  await logo.click();
  await expect.poll(() => page.evaluate(() => location.pathname)).toBe('/');
  await expect(sticker).toHaveCount(0, { timeout: 5000 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await logo.evaluate(link => {
    window.logoAnimations = 0;
    const animate = link.animate.bind(link);
    link.animate = (...args) => {
      window.logoAnimations++;
      return animate(...args);
    };
  });
  await logo.click({ clickCount: 5 });
  assert.equal(await page.evaluate(() => window.logoAnimations), 0);
  await logo.evaluate(link => { delete link.animate; });
  await expect(sticker).toBeVisible();
  await expect(ride).toBeHidden();
  await expect(ride).toHaveCount(0);
  await expect(sticker).toHaveCSS('animation-name', 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(async () => {
    const { celebrateGames } = await import('/src/services/gameMoments.js');
    celebrateGames(window.auditStore.user.id, [{ game: { status: 'paused' }, previous: { status: 'playing' } }]);
  });
  await expect(page.locator('[data-moment="paused"]')).toBeVisible();
  await expect(page.locator('[data-moment="paused"] .burst')).toHaveCount(0);
  await page.setViewportSize({ width: 320, height: 640 });
  for (const [locale, message] of [['en', 'Game added to your library.'], ['hr', 'Igra je dodana u zbirku.']]) {
    await page.evaluate(async locale => {
      const { setLocale } = await import('/src/i18n/index.js');
      const { celebrateGames } = await import('/src/services/gameMoments.js');
      await setLocale(locale);
      celebrateGames(window.auditStore.user.id, [{ game: { id: 'new', status: 'playing' } }], []);
    }, locale);
    const added = page.locator('[popover] [data-moment="added"] .title');
    await expect(added).toHaveText(message);
    await expect.poll(() => added.evaluate(title => {
      const shell = title.parentElement;
      const rect = shell.getBoundingClientRect();
      return shell.getAnimations()[0]?.effect.getComputedTiming().progress >= .35 &&
        rect.left >= 0 && rect.right <= innerWidth && title.scrollWidth <= title.clientWidth;
    })).toBe(true);
  }
  await page.setViewportSize(collectionViewport);
  for (const effect of ['dropped', 'completed', 'playing', 'perfect']) {
    await page.evaluate(async effect => {
      const { celebrateGames } = await import('/src/services/gameMoments.js');
      const game = { status: effect === 'perfect' ? 'completed' : effect, progress_total: 5, progress_value: effect === 'perfect' ? 5 : 2 };
      celebrateGames(window.auditStore.user.id, [{ game, previous: { status: 'paused' } }], []);
    }, effect);
    const badge = page.locator('[data-moment="' + effect + '"]');
    await expect(badge.locator('.emblem svg path')).toHaveCount(1);
    await expect(badge.locator('.burst i')).toHaveCount({ dropped: 0, completed: 24, playing: 16, perfect: 32 }[effect]);
    await expect.poll(() => badge.evaluate(node => {
      const rect = node.getBoundingClientRect();
      return rect.left > innerWidth / 2 && rect.top > innerHeight / 2 &&
        rect.right <= innerWidth && rect.bottom <= innerHeight;
    })).toBe(true);
  }
  await expect(page.locator('[data-moment]')).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(async () => {
    const { celebrateGames } = await import('/src/services/gameMoments.js');
    celebrateGames(window.auditStore.user.id, [{ game: { status: 'backlog' }, previous: { status: 'playing' } }]);
  });
  const quiet = page.locator('[data-moment="backlog"]');
  await expect(quiet.locator('.title')).toHaveText('Backlog');
  assert.equal(await quiet.evaluate(node => node.getAnimations({ subtree: true }).length), 0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await navigate('/theme-settings');
  const animations = page.getByRole('checkbox', { name: 'Animacije', exact: true });
  await expect(statusAnimations).toBeChecked();
  await statusAnimations.press('Space');
  await expect(statusAnimations).not.toBeChecked();
  await expect(animations).toBeChecked();
  await expect(page.locator('[data-moment]')).toHaveCount(0);
  const finishGame = (progress = 4) => page.evaluate(async progress => {
    const { celebrateGames } = await import('/src/services/gameMoments.js');
    const game = { id: 'test', status: 'completed', play_time: 100, progress_value: progress, progress_total: 4 };
    celebrateGames(window.auditStore.user.id, [{ game, previous: { status: 'playing', play_time: 99 } }], []);
  }, progress);
  await finishGame(3);
  await expect(page.locator('.award')).toHaveText('Brzinski');
  await expect(page.locator('[data-moment]')).toHaveCount(0);
  await navigate('/game/a');
  await statusButton.click();
  await editDialog.locator('select[id$="-4"]').selectOption('playing');
  await editDialog.locator('button[type="submit"]').click();
  await expect(page.locator('.toast[role="status"]')).toContainText('Izmjene su spremljene.');
  await expect(page.locator('[data-moment]')).toHaveCount(0);
  await navigate('/theme-settings');
  await statusAnimations.check();
  await animations.uncheck();
  await expect(statusAnimations).toBeChecked();
  await finishGame();
  await expect(page.locator('[data-moment="perfect"]')).toBeVisible();
  await expect(page.locator('.award')).toHaveCount(0);
  await statusAnimations.uncheck();
  await expect(page.locator('[data-moment="perfect"]')).toBeVisible();
  await expect(page.locator('[data-moment]')).toHaveCount(0);
  await navigate('/game/a');
  await statusButton.click();
  await editDialog.locator('select[id$="-4"]').selectOption('completed');
  await editDialog.locator('button[type="submit"]').click();
  await expect(page.locator('[data-moment="perfect"] .title')).toHaveText('100%');
  await expect(saveAnnouncement).toHaveText('Izmjene su spremljene.');
  await expect(page.locator('.award')).toHaveCount(0);
  await expect(page.locator('[data-moment]')).toHaveCount(0);
  await navigate('/theme-settings');
  await page.evaluate(async () => {
    const { celebrateGames } = await import('/src/services/gameMoments.js');
    celebrateGames(window.auditStore.user.id, [{ game: { status: 'playing' }, previous: { status: 'paused' } }], []);
  });
  await logo.click({ clickCount: 5 });
  await expect.poll(() => page.evaluate(() => location.pathname)).toBe('/');
  await expect(page.locator('.hello, .ride, .tag, [data-moment]')).toHaveCount(0);
  await navigate('/theme-settings');
  await expect(animations).not.toBeChecked();
  await expect(statusAnimations).not.toBeChecked();
  await animations.check();
  await expect(statusAnimations).not.toBeChecked();
  await statusAnimations.check();
  const desktopNav = page.getByRole('navigation', { name: 'Glavna navigacija', exact: true });
  await expect(desktopNav).toBeVisible();
  for (const label of ['Moje igre', 'Statistika', 'Grupe']) {
    await desktopNav.getByRole('link', { name: label, exact: true }).click();
    await page.mouse.move(0, 0);
    await expect(desktopNav.locator('a[aria-current="page"]')).toHaveText(label);
    await expect(desktopNav.locator('a[aria-current="page"]')).toHaveCSS('box-shadow', 'none');
    const styles = await desktopNav.locator('a').evaluateAll(links => links.map(link => {
      const style = getComputedStyle(link);
      return { background: style.backgroundColor, weight: style.fontWeight, padding: style.padding };
    }));
    assert.ok(styles.every(style => style.background === 'rgba(0, 0, 0, 0)' && style.weight === styles[0].weight && style.padding === styles[0].padding), 'Aktivna poveznica čuva pozadinu i dimenzije');
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await navigate('/library');
  const nativeSort = page.getByRole('combobox', { name: 'Sortiranje igara', exact: true });
  await expect(nativeSort).toBeVisible();
  await expect(nativeSort).toHaveCSS('appearance', 'none');
  await nativeSort.selectOption('title:asc');
  await expect(nativeSort).toHaveValue('title:asc');
  await navigate('/stats');
  for (const select of await page.locator('select').filter({ visible: true }).all()) {
    await expect(select).toHaveCSS('appearance', 'auto');
    assert.ok((await select.boundingBox()).height >= 44);
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await navigate('/library');
  await expect(page.getByText('Game A', { exact: true })).toBeVisible();
  await page.evaluate(() => {
    window.auditSession = { user: { id: 'user-b' }, access_token: 'fixture-b' };
    window.emitAuth('SIGNED_IN');
  });
  await expect(page.getByText('Game A', { exact: true })).toBeHidden();
  await page.evaluate(() => {
    window.auditSession = null;
    window.emitAuth('SIGNED_OUT');
  });
  await expect
    .poll(() => page.evaluate(() => window.auditRouter.currentRoute.value.path))
    .toBe('/login');
  await navigate('/game/a');
  assert.equal(
    await page.evaluate(() => window.auditRouter.currentRoute.value.path),
    '/login',
  );
  await navigate('/register');
  await page.getByLabel('Prikazno ime', { exact: true }).fill('CatWarrior99');
  await page
    .getByLabel('E-mail adresa', { exact: true })
    .fill('fixture@example.test');
  await page.getByLabel('Lozinka', { exact: true }).fill('FixturePassword!1');
  await page
    .getByLabel('Potvrdi lozinku', { exact: true })
    .fill('FixturePassword!1');
  await page.getByRole('button', { name: 'Stvori račun', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'potvrdi adresu' })).toBeVisible();
  assert.equal(await page.evaluate(() => window.auditStore.isLoggedIn), false);
  webAuthReply = route => route.abort();
  await page.getByRole('button', { name: 'Stvori račun', exact: true }).click();
  await expect(
    page.getByText('Registracija nije uspjela. Pokušaj ponovno.', { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Stvori račun', exact: true }),
  ).toBeEnabled();
  webAuthReply = route => {
    const body = route.request().postDataJSON();
    if (body.token === 'fixture-transport-error') return route.abort();
    return route.fulfill({
      status: body.action === 'login' ? 401 : 422,
      json: { error: body.action === 'login' ? 'invalid_credentials' : 'user_already_exists' },
    });
  };
  const authFailures = await page.evaluate(async () => {
    const { useAuth } = await import('/src/services/useAuth.js');
    const auth = window.auditApp.runWithContext(useAuth);
    const cases = [
      ['signIn', null, ['fixture@example.test', 'FixturePassword!1'], 'Prijava nije uspjela. Pokušaj ponovno.', 'Pogrešna e-mail adresa ili lozinka.'],
      ['signUp', null, ['fixture@example.test', 'FixturePassword!1', 'Igrač'], 'Registracija nije uspjela. Pokušaj ponovno.', 'Korisnik s tom e-mail adresom već postoji.'],
      ['resetPassword', 'resetPasswordForEmail', ['fixture@example.test'], 'Email not confirmed', 'E-mail adresa nije potvrđena. Provjerite inbox.'],
      ['updatePassword', 'updateUser', ['FixturePassword!1'], 'Signup requires a valid password', 'Unesite valjanu lozinku.'],
    ];
    const results = [];
    for (const [action, method, args, message, expected] of cases) {
      const original = window.auditDb.auth[method];
      try {
        for (const rejected of [false, true]) {
          if (method) {
            window.auditDb.auth[method] = async () => {
              if (rejected) throw new Error(message);
              return { data: null, error: { message } };
            };
          }
          const callArgs = method ? args : [...args, rejected ? 'fixture-transport-error' : 'fixture-auth-error'];
          const result = await auth[action](...callArgs);
          results.push({
            action, rejected, expected: rejected && !method ? message : expected, result,
            error: action === 'signIn' || action === 'signUp' ? auth.errorMessage.value : result.error,
            loading: auth.loading.value, loggedIn: window.auditStore.isLoggedIn,
            path: window.auditRouter.currentRoute.value.path,
          });
        }
      } finally { if (method) window.auditDb.auth[method] = original; }
    }
    return results;
  });
  for (const failure of authFailures) {
    assert.equal(failure.error, failure.expected, `${failure.action}: ${failure.rejected ? 'exception' : 'returned error'}`);
    assert.equal(failure.loading, false);
    assert.equal(failure.loggedIn, false);
    assert.equal(failure.path, '/register');
    if (failure.action === 'signIn' || failure.action === 'signUp') assert.equal(failure.result, false);
    else assert.deepEqual(failure.result, { success: false, error: failure.expected });
  }
  await navigate('/shared?id=1');
  await expect(page.locator('a[href="https://gamenote.eu"] svg')).toHaveAttribute('viewBox', '0 0 896 722');
  await expect(page.locator('img[src="/apple-touch-icon.png"]')).toHaveCount(0);
  const sharedBrand = page.locator('a[href="https://gamenote.eu"]');
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    if (width < 1024) {
      await expect(sharedBrand.locator('svg')).toBeVisible();
      await expect(sharedBrand.locator('img')).toBeHidden();
    } else {
      await expect(sharedBrand.locator('img')).toBeVisible();
      await expect(sharedBrand.locator('svg')).toBeHidden();
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await sharedBrand.screenshot({ path: join(cardArtifacts, `share-brand-${width}.png`) });
  }
  await page.evaluate(async () => {
    const { useThemeStore } = await import('/src/stores/theme.js');
    useThemeStore().setTheme('dark');
  });
  await expect(sharedBrand.locator('img')).toHaveAttribute('src', /GamenoteBannerDarkMode/);

  assert.deepEqual(pageErrors, []);
  console.log(
    `✓ ${findings.length + 6} provjera aplikacije: obrasci, napredak, grupe, sesije, PSN ponavljanje, backup, reset lozinke, RSS`,
  );
  await context.close();
  await checkAuthStartup(browser, server.resolvedUrls.local[0], cardArtifacts);
  await checkMfa(browser, server.resolvedUrls.local[0]);
  await checkAdmin(browser, server.resolvedUrls.local[0]);
  await checkWebAuth(browser, server.resolvedUrls.local[0]);
  await checkRecap(browser, server.resolvedUrls.local[0]);
  await checkLibraryPerformance(browser, server.resolvedUrls.local[0]);
  await checkLibrarySharing(browser, server.resolvedUrls.local[0], cardArtifacts);
  await checkLoadingSkeletons(browser, server.resolvedUrls.local[0], cardArtifacts);
  await checkFrontend(browser, server.resolvedUrls.local[0], cardArtifacts);
  await checkLibraryComparison(browser, server.resolvedUrls.local[0], cardArtifacts);
} finally {
  await browser?.close();
  await server.close();
  await rm(cacheDir, { recursive: true, force: true });
}
