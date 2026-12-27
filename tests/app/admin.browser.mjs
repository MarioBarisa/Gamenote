import { expect } from '@playwright/test';
import assert from 'node:assert/strict';

export function dashboardFixture(action, days = 30) {
  const at = '2026-09-10T12:15:00Z';
  const base = { role: 'owner', at, databaseBytes: 186000000, limitBytes: 500000000, connections: 14,
    busy: 2, maxConnections: 60, waiting: 0, longRunning: 0, timings: { auth: 54, rpc: 36 } };
  if (action === 'overview') return {
    ...base, users: 164, registered: 27, active: 89, signedIn: 76, sessions: 142, sessionUsers: 120,
    games: 1498, groups: 103, catalog: 920, shared: 31,
    statuses: { backlog: 215, playing: 313, completed: 528, paused: 95, dropped: 113, wishlist: 234 },
    series: Array.from({ length: days }, (_, i) => ({
      day: new Date(Date.parse(at) - (days - i - 1) * 86400000).toISOString().slice(0, 10),
      registrations: [1, 0, 2, 1, 3, 0, 0][i % 7], active: [6, 12, 8, 10, 5, 14, 11, 9][i % 8],
      sessions: [2, 6, 4, 5, 3, 5][i % 6],
    })),
  };
  if (action === 'database') return {
    ...base, stats: { hits: 800, reads: 12, commits: 2921, rollbacks: 7, deadlocks: 0, reset: at },
    slow: [{ id: '-1111222233334444555', mean: 145, peak: 172, calls: 14 }],
    tables: ['public.games', 'public.game_catalog', 'auth.users', 'auth.sessions'].map((name, i) => ({
      name, bytes: 45000000 / (i + 1), indexes: 2048000 / (i + 1), estimate: 1498 - 163 * i,
    })), resources: { cpu: { cores: 1, seconds: 100, idle: 20 }, load: 0.6, memory: { total: 500000000, used: 120000000 }, sampledAt: 123 },
  };
  if (action === 'account') return { role: 'owner', at, games: 42, added: 5, groups: 7, bytes: 2123456, starts: 3, lastStart: at, lastChange: at };
  if (action === 'users' || action === 'admins') {
    const accounts = [
      { id: 'target', email: 'alex@example.test', name: 'Alex', sessions: 3, username: 'alex001' },
      { id: 'user-a', email: 'owner@example.test', name: 'Owner', sessions: 1, role: 'owner', grantedAt: at },
      { id: 'admin-b', email: 'admin@example.test', name: 'Administrator', sessions: 1, role: 'admin', grantedAt: at },
      { id: 'long', email: 'an-unusually-long-email-address-for-a-test-account@example.test', name: 'Name'.repeat(20), sessions: 0 },
    ].map(row => ({ registered: at, lastSignIn: at, mfa: true, confirmed: true, ...row })).filter(row => action === 'users' || row.role);
    return { at, role: 'owner', accounts, total: accounts.length };
  }
  return action === 'access' ? { role: 'owner', at } : { done: true };
}

export async function checkAdmin(browser, origin) {
  const context = await browser.newContext({ locale: 'hr-HR', viewport: { width: 1440, height: 980 }, reducedMotion: 'reduce' });
  const calls = [];
  let denied = true;
  let unavailable = false;
  let chartRequests = 0;
  let owner = true;
  let target = {};
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== new URL(origin).origin) return route.abort();
    if (url.pathname === '/src/services/chartSetup.js') chartRequests++;
    if (url.pathname !== '/.netlify/functions/admin') return url.pathname.startsWith('/.netlify/') ? route.abort() : route.continue();
    const input = route.request().postDataJSON();
    calls.push(input);
    if (denied) return route.fulfill({ status: 403, json: { error: 'denied' } });
    if (unavailable) return route.fulfill({ status: 503, json: { error: 'unavailable' } });
    const data = dashboardFixture(input.action, input.days);
    if (input.action === 'users') {
      if (target) Object.assign(data.accounts[0], target);
      else data.accounts.shift();
      data.total = data.accounts.length;
    }
    if (!owner && !data.done) data.role = 'admin';
    if (input.search === 'nobody') return route.fulfill({ json: { ...data, total: 0, accounts: [] } });
    return route.fulfill({ json: data });
  });
  const main = page.locator('main');
  const dialog = page.locator('dialog[open]');
  const checkWidth = async () => {
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'Širina admin prikaza');
  };
  try {
    await page.goto(origin + '__audit?smoke');
    await page.waitForFunction(() => window.auditReady);
    await page.locator('header summary').click();
    await expect(page.locator('header a[href="/admin"]')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await page.evaluate(() => window.auditRouter.push('/admin'));
    await expect(main.getByRole('alert')).toContainText('Pristup');
    await expect(main.locator('canvas')).toHaveCount(0);
    assert.equal(chartRequests, 0);
    denied = false;
    await page.evaluate(() => {
      window.auditSession = {
        user: { ...window.auditSession.user, factors: [{ id: 'factor', factor_type: 'totp', status: 'verified' }] },
        access_token: 'fixture.' + btoa(JSON.stringify({ aal: 'aal2' })) + '.test',
      };
      window.emitAuth('SIGNED_IN');
      window.auditDb.auth.mfa.challenge = async () => ({ data: { id: 'challenge' } });
      window.auditDb.auth.mfa.verify = async ({ code }) => code === '123456' ? { data: window.auditSession } : { error: new Error('test') };
      return window.auditRouter.push('/theme-settings');
    });
    await page.locator('header summary').click();
    await page.locator('header a[href="/admin"]').click();
    await expect(main.locator('canvas')).toBeVisible();
    await expect.poll(() => main.locator('canvas').evaluate(canvas =>
      canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data.some(value => value > 0))).toBe(true);
    await expect(main.locator('table tbody tr')).toHaveCount(30);
    await main.getByRole('combobox').selectOption('7');
    await expect(main.locator('table tbody tr')).toHaveCount(7);
    await checkWidth();
    await page.setViewportSize({ width: 320, height: 720 });
    await checkWidth();
    await main.getByRole('link', { name: 'Baza i resursi' }).click();
    await expect(main.getByText('public.games', { exact: true })).toBeVisible();
    await main.getByRole('searchbox').fill('users');
    await expect(main.getByText('public.games', { exact: true })).toHaveCount(0);
    await checkWidth();
    await main.getByRole('link', { name: 'Korisnici' }).click();
    await main.getByRole('searchbox').fill('nobody');
    await expect(main.getByRole('status')).toContainText('Nema');
    await main.getByRole('searchbox').clear();
    await expect(main.locator('tbody tr')).toHaveCount(4);
    await main.getByRole('combobox').selectOption('pending');
    await expect.poll(() => calls.at(-1)?.filter).toBe('pending');
    await main.getByRole('combobox').selectOption('all');
    await expect.poll(() => calls.at(-1)?.filter).toBe('all');
    await checkWidth();
    const open = () => main.getByRole('button', { name: 'Detalji računa alex@example.test' }).click();
    await open();
    await expect(dialog).toContainText('2,12 MB');
    await dialog.getByRole('combobox').selectOption('90');
    await expect.poll(() => calls.at(-1)?.days).toBe(90);
    await checkWidth();
    await dialog.getByRole('button', { name: 'Izbriši račun' }).click();
    const submit = dialog.locator('button[type="submit"]');
    await expect(submit).toBeDisabled();
    await dialog.locator('input[autocomplete="off"]').fill('alex@example.test');
    await dialog.locator('[name="totp"]').fill('111111');
    await submit.click();
    await expect(dialog.getByRole('alert')).toBeVisible();
    assert.equal(calls.some(c => c.action === 'delete'), false);
    await dialog.locator('[name="totp"]').fill('123456');
    await submit.dblclick();
    await expect(dialog).toHaveCount(0);
    assert.deepEqual(calls.filter(c => c.action === 'delete'), [{ action: 'delete', target: 'target', confirmation: 'alex@example.test' }]);
    await open();
    await dialog.getByRole('button', { name: 'Blokiraj prijavu' }).click();
    await dialog.getByRole('combobox').selectOption('168');
    await submit.click();
    await expect(dialog).toHaveCount(0);
    assert.ok(calls.some(c => c.action === 'ban' && c.hours === 168));
    await open();
    await dialog.getByRole('button', { name: 'Pošalji oporavak lozinke' }).click();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    assert.equal(calls.some(c => c.action === 'reset'), false);
    await open();
    await dialog.getByRole('button', { name: 'Dodijeli ovlasti' }).click();
    await dialog.locator('[name="totp"]').fill('123456');
    await submit.click();
    await expect(dialog).toHaveCount(0);
    assert.ok(calls.some(c => c.action === 'grant' && c.target === 'target'));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(async () => {
      const { setLocale } = await import('/src/i18n/index.js');
      const { useThemeStore } = await import('/src/stores/theme.js');
      useThemeStore().setTheme('light');
      await setLocale('en');
    });
    await main.getByRole('link', { name: 'Administrators' }).click();
    await expect(main.locator('tbody tr')).toHaveCount(2);
    await main.getByRole('button', { name: 'Account details for owner@example.test' }).click();
    await expect(dialog).toContainText('Library size');
    await expect(dialog.getByRole('button', { name: 'Delete account' })).toHaveCount(0);
    await page.keyboard.press('Escape');
    await main.getByRole('button', { name: 'Account details for admin@example.test' }).click();
    await dialog.getByRole('button', { name: 'Revoke admin access' }).click();
    await dialog.locator('[name="totp"]').fill('123456');
    await submit.click();
    await expect(dialog).toHaveCount(0);
    assert.ok(calls.some(c => c.action === 'revoke' && c.target === 'admin-b'));
    owner = false;
    await main.getByRole('link', { name: 'Users' }).click();
    await main.getByRole('button', { name: 'Account details for alex@example.test' }).click();
    await expect(dialog.getByRole('button', { name: 'Delete account' })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Grant admin access' })).toHaveCount(0);
    const refreshAccounts = async changes => {
      target = changes;
      await page.clock.setFixedTime(new Date(await page.evaluate(() => Date.now()) + 61_000));
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    };
    await refreshAccounts({ name: 'Updated Alex' });
    await expect(dialog).toContainText('Updated Alex');
    await dialog.getByRole('button', { name: 'Delete account' }).click();
    await refreshAccounts({ role: 'admin' });
    await expect(dialog).toHaveCount(0);
    await main.getByRole('button', { name: 'Account details for alex@example.test' }).click();
    await expect(dialog).toContainText('Library size');
    await expect(dialog.getByRole('button', { name: 'Delete account' })).toHaveCount(0);
    await refreshAccounts(null);
    await expect(dialog).toHaveCount(0);
    await expect(main.locator('tbody tr')).toHaveCount(3);
    await checkWidth();
    unavailable = true;
    await main.getByRole('link', { name: 'Overview' }).click();
    await expect(main.getByRole('alert')).toContainText('unavailable');
    unavailable = false;
    await main.getByRole('alert').getByRole('button').click();
    await expect(main.locator('canvas')).toBeVisible();
    denied = true;
    await main.getByRole('button', { name: 'Refresh data' }).click();
    await expect(main.getByRole('alert')).toContainText('Access');
    await expect(main.locator('canvas')).toHaveCount(0);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}
