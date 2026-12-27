import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { expect } from '@playwright/test';
import { mockTurnstile } from './turnstile.browser.mjs';

const active = {
  version: 1, available: true, year: 2026, rangeStart: '2026-01-01', rangeEndExclusive: '2026-12-15',
  opensAt: '2026-12-14T23:00:00Z', expiresAt: '2027-01-01T23:00:00Z',
};
const cover = 'https://recap-cover.fixture.test/blocked.png';
const delayedCover = new URL('/delayed.svg', cover).href;
const avatarUrl = 'https://recap-avatar.fixture.test/photo.png';
const avatarImage = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGO4Z9sLAAOlAakQobvWAAAAAElFTkSuQmCC';
const favorite = { id: 'a', title: 'Neon Garden', image: cover, rating: 5, date: '2026-12-01', platform: 'PlayStation 5', hours: 73, achievements: 24, achievementKind: 'trophies_psn' };
const review = {
  ...active,
  totals: { games: 14, added: 12, started: 12, finished: 8, finishedStarted: 7, hours: 237 },
  first: { id: 'b', title: 'Little Orbit', image: cover, date: '2026-01-05', kind: 'started' },
  firstFinished: { id: 'c', title: 'Late Orbit', image: cover, date: '2026-02-05', platform: 'PC' },
  months: Array.from({ length: 12 }, (_, index) => ({
    month: index + 1, active: index === 1 ? 6 : 1, started: index === 1 ? 5 : 1, finished: index === 1 ? 4 : 0,
  })),
  topMonth: 2,
  genres: [
    { name: 'RPG', count: 6, hours: 127 }, { name: 'Puzzle', count: 3, hours: 38 },
    { name: 'Action', count: 2, hours: 23 }, { name: 'Simulation', count: 1, hours: 17 },
    { name: 'Strategy', count: 1, hours: 10 },
  ],
  platforms: [
    { name: 'PC', count: 8, hours: 142 }, { name: 'PlayStation 5', count: 3, hours: 73 },
    { name: 'Nintendo Switch', count: 1, hours: 22 },
  ],
  tasteShift: { first: 'RPG', second: 'Puzzle' },
  tasteProfile: { genreCount: 6, blend: { first: 'Action', second: 'RPG', count: 2 } },
  favorites: [
    favorite,
    { id: 'b', title: 'Little Orbit', image: new URL('/little-orbit.svg', cover).href, rating: 4, date: '2026-01-05' },
    { id: 'c', title: 'Late Orbit', image: new URL('/late-orbit.svg', cover).href, rating: 3, date: '2026-11-02' },
  ],
  finale: null,
  surprises: [
    { ...favorite, kind: 'gem', value: 74 },
    { id: 'c', title: 'Late Orbit', kind: 'journey', value: 61, date: '2026-11-02' },
  ],
};
const singleReview = {
  ...review,
  totals: { games: 1, added: 1, started: 0, finished: 0, finishedStarted: 0, hours: 0 },
  first: { id: 'x', title: 'Second Player', image: null, date: '2026-10-25', kind: 'added' },
  firstFinished: null, topMonth: null, genres: [], platforms: [], favorites: [], surprises: [], tasteShift: null, tasteProfile: null,
};

function session(id, avatar = '') {
  const expiry = Math.floor(Date.UTC(2027, 0, 3) / 1000);
  const claims = Buffer.from(JSON.stringify({ sub: id, exp: expiry, aal: 'aal1' })).toString('base64url');
  return {
    access_token: `eyJhbGciOiJIUzI1NiJ9.${claims}.c2ln`, refresh_token: 'fixture-refresh', expires_at: expiry,
    user: { id, email: `${id}@example.test`, created_at: '2026-01-01T00:00:00Z', user_metadata: { name: id, avatar_url: avatar } },
  };
}

export async function checkRecap(browser, origin, deviceOptions = {}) {
  const ownerSession = session('recap-owner', avatarUrl);
  const secondSession = session('recap-second');
  const site = new URL(origin).origin;
  const start = new Date('2026-12-15T10:00:00Z');
  const context = await browser.newContext({ ...deviceOptions, locale: 'en-US', reducedMotion: 'reduce', acceptDownloads: true });
  const calls = [];
  let failedAvailability = false;
  let ownerHasEntries = false;
  let ownerReview = review;
  let failedFull = true;
  let coverRequests = 0;
  let holdCover = false;
  let releaseCover;
  const pageErrors = [];
  try {
    await context.route('**/*', route => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin === site && url.pathname === '/.netlify/functions/app-api' && request.method() === 'POST') {
        const body = request.postDataJSON();
        if (body.action === 'avatar-image') {
          assert.equal(body.url, avatarUrl);
          assert.equal(request.headers().authorization, `Bearer ${ownerSession.access_token}`);
          return route.fulfill({ json: { image: avatarImage } });
        }
      }
      if (url.href === avatarUrl) return route.abort();
      if (url.hostname === 'recap-cover.fixture.test') {
        coverRequests++;
        if (url.href === cover) return route.abort();
        const reply = () => route.fulfill({
          contentType: 'image/svg+xml',
          headers: { 'access-control-allow-origin': site },
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="60" height="40"><rect width="60" height="40" fill="#284a71"/></svg>',
        });
        if (url.href === delayedCover && holdCover) {
          holdCover = false;
          return new Promise(resolve => { releaseCover = resolve; }).then(reply);
        }
        return reply();
      }
      if (url.origin === site && !url.pathname.startsWith('/.netlify/functions/')) return route.continue();
      if (url.origin === 'https://supabase.audit.test') {
        const headers = {
          'access-control-allow-origin': site,
          'access-control-allow-methods': 'GET, POST, OPTIONS',
          'access-control-allow-headers': request.headers()['access-control-request-headers'] || 'authorization, apikey, content-type, x-client-info',
          'access-control-expose-headers': 'content-range',
        };
        const reply = options => route.fulfill({ ...options, headers: { ...headers, ...options.headers } });
        if (request.method() === 'OPTIONS') return reply({ status: 204 });
        const bearer = request.headers().authorization;
        const owner = bearer === `Bearer ${ownerSession.access_token}`;
        if (url.pathname === '/rest/v1/rpc/get_gamenote_recap') {
          assert.ok(owner || bearer === `Bearer ${secondSession.access_token}`);
          const { p_mode: mode } = request.postDataJSON();
          assert.deepEqual(request.postDataJSON(), { p_mode: mode });
          calls.push({ owner, mode });
          if (mode === 'availability') {
            if (!failedAvailability) {
              failedAvailability = true;
              return reply({ status: 503, json: { message: 'Fixture Recap availability failure' } });
            }
            return reply({ json: { ...active, available: !owner || ownerHasEntries } });
          }
          if (failedFull) {
            failedFull = false;
            return reply({ status: 503, json: { message: 'Fixture Recap failure' } });
          }
          return reply({ json: owner ? ownerReview : singleReview });
        }
        if (url.pathname === '/rest/v1/library_shares') {
          const user = url.searchParams.get('user_id');
          assert.equal(user, `eq.${owner ? ownerSession.user.id : secondSession.user.id}`);
          return reply({ json: owner ? [{ username: 'owner-slug', share_scope: 'none' }] : [] });
        }
        if (url.pathname === '/rest/v1/games' && url.searchParams.get('id') === 'eq.a') {
          assert.ok(owner);
          assert.equal(url.searchParams.get('user_id'), 'eq.recap-owner');
          return reply({ json: { ...favorite, user_id: ownerSession.user.id, status: 'completed', play_time: favorite.hours } });
        }
        if (url.pathname === '/auth/v1/user') return reply({ json: owner ? ownerSession.user : secondSession.user });
        if (url.pathname.startsWith('/rest/v1/')) return reply({ json: [], headers: { 'content-range': '*/0' } });
      }
      return route.fulfill({ json: { items: [], results: [] } });
    });
    await mockTurnstile(context);
    const guest = await context.newPage();
    await guest.clock.install({ time: start });
    await guest.goto(site + '/recap/owner-slug');
    await expect(guest).toHaveURL(url => url.pathname === '/login' && url.searchParams.get('redirect') === '/recap/owner-slug');
    await expect(guest.locator('#signin-password')).toBeVisible();
    assert.deepEqual(calls, []);
    await guest.close();

    await context.addInitScript(({ session, site }) => {
      if (location.origin !== site) return;
      if (!sessionStorage.getItem('recap-fixture-initialized')) {
        localStorage.setItem('sb-supabase-auth-token', JSON.stringify(session));
        sessionStorage.setItem('recap-fixture-initialized', '1');
      }
    }, { session: ownerSession, site });
    const page = await context.newPage();
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.clock.install({ time: start });
    await page.setViewportSize({ width: 1440, height: 900 });
    const invalidateOwner = () => page.evaluate(async () => {
      const { invalidateGames } = await import('/src/services/libraryCache.js');
      invalidateGames('recap-owner');
    });
    const returnToTab = async () => {
      await page.clock.fastForward(61_000);
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    };

    await page.goto(site);
    const open = page.getByRole('button', { name: 'Open Recap' });
    await expect.poll(() => page.evaluate(async () => {
      const { useRecapStore } = await import('/src/stores/recap.js');
      return useRecapStore().availabilityState;
    })).toBe('error');
    await expect(open).toHaveCount(0);
    await page.evaluate(async () => {
      const { default: router } = await import('/src/router/index.js');
      await router.push('/profile');
      await router.push('/');
    });
    await expect.poll(() => page.evaluate(async () => {
      const { useRecapStore } = await import('/src/stores/recap.js');
      return useRecapStore().availabilityState;
    })).toBe('ready');
    await expect(open).toHaveCount(0);
    ownerHasEntries = true;
    await returnToTab();
    await expect(page.getByText('Your Gamenote Recap 2026 is ready')).toBeVisible();
    await expect(open.locator('.edition text')).toHaveText(['2026', 'Recap']);
    await expect(open.locator('.edition g path').first()).toHaveCSS('animation-name', 'none');
    const currents = open.locator('.edition g path');
    const readWaves = () => currents.evaluateAll(paths => paths.map(path => path.getAttribute('d')));
    const still = await readWaves();
    assert.equal(still.length, 2);
    assert.ok(still.every(path => path.split(' Q').length === 22));
    await open.scrollIntoViewIfNeeded();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect.poll(async () => (await readWaves()).every((path, i) => path !== still[i])).toBe(true);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect.poll(readWaves).toEqual(still);
    assert.deepEqual(calls, Array.from({ length: 3 }, () => ({ owner: true, mode: 'availability' })));
    await open.click();
    const modal = page.getByRole('dialog', { name: 'Gamenote Recap 2026' });
    await expect(modal.getByRole('alert')).toHaveText(/Recap could not be loaded/);
    await modal.getByRole('button', { name: 'Try again' }).click();
    await expect.poll(() => calls.filter(call => call.mode === 'full').length).toBe(2);
    await expect(modal.getByRole('heading', { name: 'Gamenote Recap 2026' })).toBeVisible();
    await expect(modal.getByText(/January 1, 2026.*December 14, 2026/)).toHaveCount(0);
    await expect(modal.locator('.sky .row')).toHaveCount(7);
    await expect(modal.locator('.sky .row').first()).toHaveCSS('animation-name', 'none');
    const year = modal.locator('.recap-year');
    const yearFont = element => {
      const style = getComputedStyle(element);
      return [style.fontFamily, style.fontWeight, (parseFloat(style.letterSpacing) / parseFloat(style.fontSize)).toFixed(3)];
    };
    const introFont = await year.evaluate(yearFont);
    const surface = () => year.evaluate(element => {
      const style = getComputedStyle(element);
      return {
        animation: style.animationName, position: style.backgroundPosition,
        iterations: style.animationIterationCount,
      };
    });
    assert.equal((await surface()).animation, 'none');
    const stage = modal.locator('.year-stage');
    await expect(stage).toHaveCSS('animation-name', 'none');
    for (const theme of ['light', 'dark']) {
      await page.evaluate(value => document.documentElement.setAttribute('data-theme', value), theme);
      await expect(modal.locator('.recap-hero')).toHaveCSS('background-image', 'none');
      assert.equal(await modal.locator('.recap-year').evaluate(element => getComputedStyle(element).backgroundClip), 'text');
      const contrast = await modal.locator('.recap-hero').evaluate(hero => {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        const probe = document.createElement('span');
        hero.append(probe);
        function luminance(color) {
          context.clearRect(0, 0, 1, 1);
          context.fillStyle = color;
          context.fillRect(0, 0, 1, 1);
          const rgb = Array.from(context.getImageData(0, 0, 1, 1).data).slice(0, 3);
          const channels = rgb.map(value => {
            const s = value / 255;
            return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
          });
          return .2126 * channels[0] + .7152 * channels[1] + .0722 * channels[2];
        }
        const background = luminance(getComputedStyle(hero.closest('.recap')).backgroundColor);
        const ratio = light => (Math.max(light, background) + .05) / (Math.min(light, background) + .05);
        const body = ratio(luminance(getComputedStyle(hero).color));
        const year = Math.min(...[0, 1, 2, 3].map(i => {
          probe.style.color = `var(--recap-ink-${i})`;
          return ratio(luminance(getComputedStyle(probe).color));
        }));
        probe.remove();
        return { body, year };
      });
      assert.ok(Number.isFinite(contrast.body) && contrast.body >= 4.5, theme);
      assert.ok(Number.isFinite(contrast.year) && contrast.year >= 3, theme);
    }
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect.poll(async () => (await surface()).animation).toMatch(/^recap-color-drift(?:-[a-f0-9]+)?$/);
    assert.equal((await surface()).iterations, 'infinite');
    await expect(stage).toHaveCSS('animation-name', /^year-pop/);
    await expect(modal.locator('.sky .row').first()).toHaveCSS('animation-name', /^travel/);
    await expect(stage).toHaveCSS('animation-iteration-count', '1');
    const firstPosition = (await surface()).position;
    await expect.poll(async () => (await surface()).position).not.toBe(firstPosition);
    const yearFrames = [];
    for (const time of [180, 2670]) {
      await year.evaluate((element, phase) => {
        const [animation] = element.getAnimations();
        animation.pause();
        animation.currentTime = phase;
      }, time);
      yearFrames.push(await year.screenshot());
    }
    assert.ok(!yearFrames[0].equals(yearFrames[1]), 'Gradijent mora mijenjati boju vidljivih znamenki');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.keyboard.press('ArrowDown');
    await expect(modal.getByRole('heading', { name: 'Press Start' })).toBeVisible();
    await expect(modal.getByText('Your first game this year')).toBeVisible();
    await expect(modal.getByText('First game finished this year')).toBeVisible();
    await expect(modal.getByRole('link', { name: 'Late Orbit' })).toHaveAttribute('href', '/game/c');
    await modal.getByRole('button', { name: 'Next', exact: true }).click();
    await expect(modal.getByText(/finished 7 of the 12/)).toBeVisible();
    await page.setViewportSize({ width: 390, height: 500 });
    await modal.getByRole('button', { name: 'close', exact: true }).focus();
    await page.keyboard.press('Tab');
    const numbersPane = modal.getByRole('region', { name: 'Your year in numbers' });
    await expect(numbersPane).toBeFocused();
    await page.keyboard.press('PageDown');
    await expect.poll(() => numbersPane.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
    await expect(modal.getByRole('heading', { name: 'Your year in numbers' })).toBeVisible();
    await page.setViewportSize({ width: 1440, height: 768 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const nextInModal = modal.getByRole('button', { name: 'Next', exact: true });
    for (let step = 0; step < 5; step++) await nextInModal.click();
    await expect(modal.getByRole('heading', { name: 'Recap Collectible' })).toBeVisible();
    await expect(modal.locator('.recap-poster-fallback')).toBeVisible();
    await expect(modal.locator('.recap-card-avatar')).toHaveAttribute('href', /^data:image\/png;base64,/);
    assert.ok((await modal.locator('.modal-box').boundingBox()).width > 800, 'Desktop modal mora imati više prostora');
    const geometry = await modal.locator('.recap-confetti').evaluate(field => {
      const scroller = field.closest('.recap-scroll');
      const pane = scroller.getBoundingClientRect();
      const sparks = [...field.children];
      let originsOutside = 0;
      const durations = new Set();
      for (const spark of sparks) {
        if (spark.offsetLeft < 0 || spark.offsetLeft > field.clientWidth
          || spark.offsetTop < 0 || spark.offsetTop > field.clientHeight) originsOutside++;
        const [animation] = spark.getAnimations();
        durations.add(animation.effect.getTiming().duration);
        animation.pause();
        animation.currentTime = animation.effect.getTiming().delay + animation.effect.getTiming().duration * .46;
      }
      const outsidePane = sparks.filter(spark => {
        if (Number(getComputedStyle(spark).opacity) < .25) return false;
        const box = spark.getBoundingClientRect();
        return box.top < pane.top || box.bottom > pane.bottom || box.left < pane.left || box.right > pane.right;
      }).length;
      return { outsidePane, originsOutside, durations: durations.size };
    });
    assert.equal(geometry.outsidePane, 0, 'Konfeti moraju stati u vidljivo područje modala');
    assert.equal(geometry.originsOutside, 72, 'Svaki konfet kreće izvan kartice');
    assert.ok(geometry.durations > 1, 'Trajanja konfeta moraju se razlikovati');
    assert.deepEqual(await modal.locator('.recap-card-year').evaluate(yearFont), introFont);
    const tilt = modal.locator('hover-tilt.recap-tilt');
    if (await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches)) {
      const tiltSurface = tilt.locator('[part="tilt"]');
      await expect(tiltSurface).toBeVisible();
      await tilt.hover({ position: { x: 65, y: 120 } });
      await expect.poll(() => tiltSurface.evaluate(element => Number(getComputedStyle(element).getPropertyValue('--hover-tilt-x')))).toBeLessThan(.35);
      await expect.poll(() => modal.locator('.card-arrival').evaluate(element => getComputedStyle(element, '::after').opacity)).toBe('0');
      await expect.poll(() => tilt.locator('.recap-foil').evaluate(element => Number(getComputedStyle(element).opacity))).toBeGreaterThan(.1);
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(tilt).toHaveCount(0);
    const shareButton = modal.getByRole('button', { name: 'Share PNG' });
    await expect(shareButton).toBeEnabled();
    const sharedDuringClick = await shareButton.evaluate(button => {
      Object.defineProperty(navigator, 'canShare', { configurable: true, value: data => data.files[0].type === 'image/png' });
      Object.defineProperty(navigator, 'share', { configurable: true, value: async ({ files }) => {
        window.sharedFile = files[0];
        const image = await createImageBitmap(files[0]);
        window.sharedCard = [files[0].name, image.width, image.height];
        image.close();
      } });
      button.click();
      return window.sharedFile instanceof File;
    });
    assert.equal(sharedDuringClick, true);
    await expect.poll(() => page.evaluate(() => window.sharedCard)).toEqual(['gamenote-recap-2026.png', 1440, 1440]);
    await expect(shareButton).toBeEnabled();
    await page.evaluate(async () => {
      const { useThemeStore } = await import('/src/stores/theme.js');
      useThemeStore().setTheme('light');
    });
    await page.evaluate(() => {
      delete navigator.share;
      Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => false });
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
        write: async items => {
          const image = await items[0].getType('image/png');
          window.copiedCard = image.size;
          window.previousSize = window.sharedFile.size;
        },
      } });
    });
    await shareButton.click();
    await expect(modal.getByText('PNG copied. Paste it into a message.')).toBeVisible();
    assert.ok(await page.evaluate(() => window.copiedCard > 0 && window.copiedCard !== window.previousSize));
    await page.keyboard.press('Escape');
    await expect(modal).toHaveCount(0);
    await expect(open).toBeFocused();
    await page.getByRole('button', { name: 'Dismiss the Recap notice' }).click();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Currently playing' })).toBeVisible();
    await expect(page.getByText('Your Gamenote Recap 2026 is ready')).toHaveCount(0);

    await page.goto(site + '/profile');
    await expect(open).toBeVisible();
    const resources = await page.evaluate(() => performance.getEntriesByType('resource').map(entry => entry.name));
    assert.ok(!resources.some(url => url.includes('/chartSetup')));
    await page.setViewportSize({ width: 390, height: 720 });
    await open.click();
    await expect(modal.getByRole('heading', { name: 'Gamenote Recap 2026' })).toBeVisible();
    await modal.getByRole('button', { name: 'Resume recap', exact: true }).click();
    await expect(modal.getByRole('heading', { name: 'Recap Collectible' })).toBeVisible();
    await modal.getByRole('button', { name: 'Watch again', exact: true }).click();
    await modal.getByRole('button', { name: 'Chapter 2', exact: true }).click();
    await expect(modal.locator('.recap-segment.current')).toHaveAttribute('aria-label', 'Chapter 2');
    await modal.getByRole('button', { name: 'Final card', exact: true }).click();
    await modal.getByRole('button', { name: 'Watch again', exact: true }).click();
    const box = await modal.locator('.modal-box').boundingBox();
    assert.ok(box.width <= 391 && box.height <= 721);
    assert.ok(box.width >= 380 && box.height >= 705);
    await modal.getByRole('link', { name: 'Open full view' }).click();
    await expect(page).toHaveURL(site + '/recap/owner-slug');
    await expect(page.getByRole('heading', { name: 'Recap 2026' })).toBeVisible();
    await expect(page).toHaveTitle('Gamenote Recap 2026');
    ownerReview = { ...review, favorites: [{ ...favorite, image: delayedCover }, ...review.favorites.slice(1)] };
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Recap 2026' })).toBeVisible();
    const [controls, appNav] = await Promise.all([
      page.locator('.recap-controls').boundingBox(), page.locator('.btm-nav').boundingBox(),
    ]);
    assert.ok(controls.y + controls.height <= appNav.y, 'Recap kontrole moraju biti iznad mobilne navigacije');
    async function next(name) {
      await page.getByRole('button', { name: 'Next', exact: true }).click();
      await expect(page.getByRole('heading', { name })).toBeVisible();
    }
    await next('Press Start');
    await next('Your year in numbers');
    await expect(page.getByRole('heading', { name: 'Hours by platform' })).toBeVisible();
    await expect(page.getByText('142 h', { exact: true })).toBeVisible();
    await expect(page.getByText('Strategy', { exact: true })).toBeVisible();
    await expect(page.locator('.recap-ranking-row.recap-gold svg')).toHaveCount(2);
    await expect(page.locator('.recap-ranking-row.recap-silver svg')).toHaveCount(2);
    await expect(page.locator('.recap-ranking-row.recap-bronze svg')).toHaveCount(2);
    await next('The month that defined your year');
    await expect(page.locator('.recap-chart-line').last()).toHaveText('0');
    await expect(page.locator('.recap-chart-line').first()).toHaveText('6');
    await expect(page.locator('.recap-month-label').first()).toHaveText('1 Jan');
    await expect(page.locator('.recap-month-label').last()).toHaveText('12 Dec');
    await page.getByText('View monthly totals').click();
    await expect(page.getByRole('row', { name: /February 5 4/ })).toBeVisible();
    await next('Your taste in games');
    await expect(page.getByRole('heading', { name: 'Most common genre pairing' })).toBeVisible();
    await expect(page.getByText('Games with this pairing · 2')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'How your taste changed' })).toBeVisible();
    await expect(page.getByText('142 h', { exact: true })).toHaveCount(0);
    await next('Surprise of the year');
    await expect(page.getByRole('link', { name: 'Neon Garden' })).toHaveAttribute('href', '/game/a');
    await expect(page.getByRole('link', { name: 'Late Orbit' })).toHaveAttribute('href', '/game/c');
    await next('Your game of the year');
    await expect(page.locator('.winner-award')).toBeVisible();
    await expect(page.locator('.recap-segment.current')).toHaveCount(1);
    await expect(page.getByText('PlayStation 5', { exact: true })).toBeVisible();
    await expect(page.getByText('73 h', { exact: true })).toBeVisible();
    await expect(page.getByText('Saved trophies', { exact: true })).toBeVisible();
    await expect(page.getByText('24', { exact: true })).toBeVisible();
    await expect(page.locator('.recap-favorite-cover img')).toHaveCount(2);
    await expect.poll(() => page.locator('.recap-favorite-cover img').evaluateAll(images =>
      images.filter(image => image.naturalWidth > 0).length,
    )).toBe(2);
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(page.getByRole('link', { name: 'Little Orbit' })).toBeInViewport();
    await expect(page.getByRole('link', { name: 'Late Orbit' })).toBeInViewport();
    await page.setViewportSize({ width: 390, height: 720 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    holdCover = true;
    await next('Recap Collectible');
    const card = page.getByRole('img', { name: 'Recap Collectible' });
    await expect(card).toBeVisible();
    await expect(card.getByText('@owner-slug', { exact: true })).toBeVisible();
    for (const value of ['Playtime', '237 h', 'Started', '12', 'Finished', '8', 'Favorite game', 'Neon Garden',
      'Favorite genre', 'RPG', 'Favorite platform', 'PC', 'Busiest month', 'February']) {
      await expect(card.getByText(value, { exact: true })).toBeVisible();
    }
    await expect(card).toHaveAccessibleName(/Favorite platform PC/);
    const mark = card.locator('.recap-card-watermark');
    await expect(mark).toHaveAttribute('width', '472');
    await expect(mark).toHaveAttribute('opacity', '.11');
    await expect(card.locator('.recap-card-brand svg')).toHaveAttribute('width', '18');
    await expect(card.locator('.recap-card-brand text')).toHaveText('gamenote.eu');
    await expect(card.locator('.recap-card-avatar')).toHaveAttribute('href', /^data:image\/png;base64,/);
    await expect(card.locator('path[d^="M40 131"]')).toHaveCount(0);
    await expect(card.locator('svg.recap-card-genre')).toHaveAttribute('width', '30');
    await expect(card.locator('svg.platform-icon')).toHaveCount(0);
    await expect(page.locator('hover-tilt.recap-tilt')).toHaveCount(0);
    const arrival = page.locator('.recap-tilt');
    await expect(arrival).toHaveCSS('animation-name', /^land/);
    await arrival.evaluate(element => Promise.all(element.getAnimations().map(animation => animation.finished)));
    const mobileSize = await card.boundingBox();
    assert.ok(mobileSize.width <= 390 && Math.abs(mobileSize.width - mobileSize.height) < 1);
    const confetti = page.locator('.recap-confetti');
    await expect(confetti).toBeVisible();
    await expect(confetti.locator('.recap-spark')).toHaveCount(72);
    assert.ok(await confetti.locator('.recap-spark').first().evaluate(spark => spark.offsetWidth) < 15);
    await expect(confetti.locator('.recap-spark').first()).toHaveCSS('animation-iteration-count', '1');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(confetti).toBeHidden();
    await expect(arrival).toHaveCSS('animation-name', 'none');
    await page.setViewportSize({ width: 1440, height: 900 });
    const desktopSize = await card.boundingBox();
    assert.ok(desktopSize.width > mobileSize.width && desktopSize.width <= 528, 'Desktop kartica mora stati u manji kvadrat');
    await page.setViewportSize({ width: 390, height: 720 });
    await expect(card.locator('.recap-poster-fallback')).toBeVisible();
    assert.ok(coverRequests > 0);
    await expect.poll(() => Boolean(releaseCover)).toBe(true);
    const pendingShare = page.getByRole('button', { name: 'Share PNG' });
    await expect(pendingShare).toBeDisabled();
    const download = page.waitForEvent('download');
    const downloadButton = page.getByRole('button', { name: 'Download PNG' });
    await downloadButton.click();
    await expect(downloadButton).toBeDisabled();
    releaseCover();
    const file = await download;
    await expect(pendingShare).toBeEnabled();
    assert.equal(file.suggestedFilename(), 'gamenote-recap-2026.png');
    const bytes = await readFile(await file.path());
    assert.equal(bytes.readUInt32BE(16), 1440);
    assert.equal(bytes.readUInt32BE(20), 1440);
    const exportedArt = await page.evaluate(async png => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + png;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext('2d');
      context.drawImage(image, 0, 0);
      const exported = context.getImageData(28, 28, 1, 1).data;
      context.fillStyle = getComputedStyle(document.querySelector('.recap')).backgroundColor;
      context.fillRect(0, 0, 1, 1);
      const theme = context.getImageData(0, 0, 1, 1).data;
      function hasInk(x, y, size) {
        const pixels = context.getImageData(x * 2, y * 2, size * 2, size * 2).data;
        for (let i = 0; i < pixels.length; i += 4) {
          if (pixels[i + 3] && [0, 1, 2].some(channel => Math.abs(pixels[i + channel] - theme[channel]) > 25)) return true;
        }
        return false;
      }
      return {
        backgroundMatches: exported.every((channel, i) => Math.abs(channel - theme[i]) <= 2),
        avatar: Array.from(context.getImageData(152, 148, 1, 1).data).slice(0, 3),
        watermark: context.getImageData(464, 360, 1, 1).data.some((channel, i) => Math.abs(channel - theme[i]) > 5),
        brand: hasInk(548, 679, 18),
        genre: hasInk(40, 602, 30),
        platformName: hasInk(336, 602, 64),
        cover: context.getImageData(1130, 802, 1, 1).data.slice(0, 3)
          .every((channel, index) => Math.abs(channel - [40, 74, 113][index]) <= 4),
      };
    }, bytes.toString('base64'));
    assert.deepEqual(exportedArt, { backgroundMatches: true, avatar: [222, 61, 141], watermark: true, brand: true, genre: true, platformName: true, cover: true },
      'PNG mora sadržavati naslovnicu, profilnu sliku, vodeni žig, potpis, ikonu žanra i naziv platforme');

    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await page.getByRole('link', { name: 'Neon Garden' }).click();
    await expect(page).toHaveURL(site + '/game/a');
    await expect(page.getByRole('heading', { name: 'Neon Garden' })).toBeVisible();

    const fullCount = calls.filter(call => call.mode === 'full').length;
    await page.goto(site + '/recap/not-the-owner');
    await expect(page.getByText('This edition of Recap is currently unavailable.')).toBeVisible();
    assert.equal(calls.filter(call => call.mode === 'full').length, fullCount);
    await expect(page.getByText('Neon Garden')).toHaveCount(0);

    await page.goto(site + '/rewind/owner-slug');
    await expect(page).toHaveURL(site + '/recap/owner-slug');
    await expect(page.getByRole('heading', { name: 'Recap 2026' })).toBeVisible();
    ownerReview = { ...review, totals: { ...review.totals, hours: review.totals.hours + 10 } };
    await invalidateOwner();
    await next('Press Start');
    await next('Your year in numbers');
    await expect(page.getByText(`${ownerReview.totals.hours} h`, { exact: true })).toBeVisible();
    ownerReview = { ...review, totals: { ...review.totals, hours: review.totals.hours + 20 } };
    await returnToTab();
    await expect(page.getByRole('heading', { name: 'Recap 2026' })).toBeVisible();
    await next('Press Start');
    await next('Your year in numbers');
    await expect(page.getByText(`${ownerReview.totals.hours} h`, { exact: true })).toBeVisible();
    await page.evaluate(async data => {
      localStorage.setItem('sb-supabase-auth-token', JSON.stringify(data));
      const { useUserStore } = await import('/src/stores/user.js');
      useUserStore().setSession(data);
    }, secondSession);
    await expect(page.getByText('This edition of Recap is currently unavailable.')).toBeVisible();
    assert.equal(await page.evaluate(async () => {
      const { useRecapStore } = await import('/src/stores/recap.js');
      return useRecapStore().review;
    }), null);
    await page.goto(site + '/recap/me');
    await expect(page.getByRole('heading', { name: 'Recap 2026' })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await expect(page.getByText('Second Player')).toBeVisible();
    await expect(page.getByText('First game added this year')).toBeVisible();
    await next('Your year in numbers');
    await next('Recap Collectible');
    const secondCard = page.getByRole('img', { name: 'Recap Collectible' });
    await expect(secondCard.getByText(secondSession.user.email, { exact: true })).toBeVisible();
    await expect(secondCard.locator('.recap-card-avatar')).toHaveCount(0);
    await expect(secondCard.locator('.recap-card-avatar-fallback')).toHaveText('R');

    await page.clock.setSystemTime(new Date('2027-01-01T23:00:00Z'));
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await expect(page.getByText('This edition of Recap is currently unavailable.')).toBeVisible();
    assert.equal(await page.evaluate(async () => {
      const { useRecapStore } = await import('/src/stores/recap.js');
      return useRecapStore().review;
    }), null);
    await page.goto(site + '/profile');
    await expect(page.locator('#profile-security-title')).toBeVisible();
    await expect(open).toHaveCount(0);
    await page.goto(site);
    await expect(page.getByRole('heading', { name: 'Currently playing' })).toBeVisible();
    await expect(page.getByText('Your Gamenote Recap 2026 is ready')).toHaveCount(0);

    await page.goto('about:blank');
    await page.clock.setSystemTime(start);
    await page.goto(site + '/recap/me');
    await expect(page.getByRole('heading', { name: 'Recap 2026' })).toBeVisible();
    await page.evaluate(async () => {
      localStorage.removeItem('sb-supabase-auth-token');
      const { useUserStore } = await import('/src/stores/user.js');
      useUserStore().clearUser();
    });
    await expect(page.locator('#signin-password')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Recap 2026' })).toHaveCount(0);
    assert.equal(await page.evaluate(async () => {
      const { useRecapStore } = await import('/src/stores/recap.js');
      return useRecapStore().review;
    }), null);
    assert.deepEqual(pageErrors, []);
    console.log('✓ Recap: gost, dva računa, modal, fokus, slug, sezona, animacija, taste, konfeti i kvadratni PNG');
  } finally {
    await context.close();
  }
}
