import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { expect } from '@playwright/test';

const require = createRequire(import.meta.url);
const { createHandler } = require('../../netlify/functions/web-auth.js');
const scriptUrl = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
export const webAuthPath = '/.netlify/functions/web-auth';

export async function mockTurnstile(context, { automatic = true, failFirstLoad = false, stallSecondLoad = false } = {}) {
  let scriptLoads = 0;
  await context.route(url => url.origin + url.pathname === scriptUrl, route => {
    scriptLoads++;
    if (failFirstLoad && scriptLoads === 1) return route.abort();
    if (stallSecondLoad && scriptLoads === 2) return route.fulfill({ contentType: 'application/javascript', body: '' });
    const params = new URL(route.request().url()).searchParams;
    const callback = params.get('onload');
    assert.equal(params.get('render'), 'explicit');
    assert.ok(callback);
    return route.fulfill({ contentType: 'application/javascript', body: `
      let count = 0;
      let removedOptions;
      const widgets = new Map();
      const control = window.turnstileFixture = {
        actions: [], siteKeys: [], appearances: [], sizes: [], languages: [], resizeErrors: [], resets: 0,
        activeWidgets: () => widgets.size,
        bounds() {
          return [...widgets.values()].at(-1)?.frame.getBoundingClientRect();
        },
        emit(event, removed = false) {
          const options = removed ? removedOptions : [...widgets.values()].at(-1).options;
          if (event === 'callback') options.callback('fixture-' + options.action + '-' + ++count);
          else options[event]();
        },
      };
      window.addEventListener('error', event => {
        if (event.message?.startsWith('ResizeObserver loop')) control.resizeErrors.push(event.message);
      });
      function solve() {
        if (${automatic}) queueMicrotask(() => { if (widgets.size) control.emit('callback'); });
      }
      window.turnstile = {
        render(container, options) {
          control.actions.push(options.action);
          control.siteKeys.push(options.sitekey);
          control.appearances.push(options.appearance);
          control.sizes.push(options.size);
          control.languages.push(options.language);
          const id = 'widget-' + control.actions.length;
          const host = document.createElement('div');
          const frame = document.createElement('iframe');
          const compact = options.size === 'compact';
          frame.style.display = 'block';
          frame.style.border = '0';
          frame.style.width = compact ? '150px' : '100%';
          frame.style.minWidth = compact ? '150px' : '300px';
          frame.style.height = compact ? '140px' : '65px';
          host.attachShadow({ mode: 'closed' }).append(frame);
          container.append(host);
          widgets.set(id, { options, host, frame });
          solve();
          return id;
        },
        reset() { control.resets++; solve(); },
        remove(id) {
          const widget = widgets.get(id);
          removedOptions = widget?.options;
          widget?.host.remove();
          widgets.delete(id);
        },
      };
      window.timedOutTurnstileScript?.dispatchEvent(new Event('error'));
      window[${JSON.stringify(callback)}]();
    ` });
  });
  return () => scriptLoads;
}

async function checkWidgetLayout(form, size) {
  await expect.poll(() => form.evaluate((element, size) => {
    const widget = window.turnstileFixture?.bounds();
    if (!widget) return null;
    const form = element.getBoundingClientRect();
    const expectedWidth = size === 'compact' ? 150 : form.width;
    return {
      expectedWidth: Math.abs(widget.width - expectedWidth) < 1,
      height: widget.height,
      centered: Math.abs(widget.x + widget.width / 2 - (form.x + form.width / 2)) < 1,
      fits: widget.left >= form.left && widget.right <= form.right,
    };
  }, size), { message: `Turnstile viewport layout (${size})` }).toEqual({
    expectedWidth: true,
    height: size === 'compact' ? 140 : 65,
    centered: true,
    fits: true,
  });
}

export async function checkWebAuth(browser, origin, deviceOptions = {}) {
  const context = await browser.newContext({ ...deviceOptions, locale: 'en-US' });
  const page = await context.newPage();
  await page.clock.install();
  await page.setViewportSize({ width: 1440, height: 900 });
  const authRequests = [];
  const supabaseRequests = [];
  const usedTokens = new Set();
  const supabaseOrigin = 'https://supabase.audit.test';
  const hostname = new URL(origin).hostname;
  const user = { id: 'web-auth-fixture', email: 'player@example.test', user_metadata: { name: 'Test Player' }, factors: [] };
  const payload = Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600, aal: 'aal1' })).toString('base64url');
  const accessToken = `eyJhbGciOiJIUzI1NiJ9.${payload}.c2ln`;
  const session = { access_token: accessToken, refresh_token: 'fixture-refresh' };
  let allowLogin;
  let expireNextToken = false;
  let userLookups = 0;
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  const handleWebAuth = createHandler({
    TURNSTILE_SECRET_KEY: 'fixture-turnstile-secret',
    TURNSTILE_ALLOWED_HOSTNAMES: hostname,
    VITE_SUPABASE_URL: supabaseOrigin,
    VITE_SUPABASE_ANON_KEY: 'fixture',
  }, async (url, options) => {
    const target = new URL(url);
    const body = JSON.parse(options.body);
    if (target.href === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      assert.equal(body.secret, 'fixture-turnstile-secret');
      const action = /^fixture-(login|signup)-\d+$/.exec(body.response)?.[1];
      assert.ok(action);
      const expired = expireNextToken || usedTokens.has(body.response);
      expireNextToken = false;
      usedTokens.add(body.response);
      if (expired) return Response.json({ success: false, 'error-codes': ['timeout-or-duplicate'] });
      return Response.json({ success: true, action, hostname });
    }

    assert.equal(target.origin, supabaseOrigin);
    supabaseRequests.push(target.pathname);
    assert.equal(body.email, user.email);
    if (target.pathname === '/auth/v1/signup') {
      assert.deepEqual(body.data, user.user_metadata);
      return Response.json(user);
    }
    assert.equal(target.pathname, '/auth/v1/token');
    if (body.password !== 'fixture-password') {
      return Response.json({ error_code: 'invalid_credentials' }, { status: 400 });
    }
    await new Promise(resolve => { allowLogin = resolve; });
    return Response.json({ ...session, expires_in: 3600, token_type: 'bearer', user });
  });

  async function routeFixtures(route) {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname === webAuthPath) {
      authRequests.push(request.postDataJSON());
      const response = await handleWebAuth({
        httpMethod: request.method(),
        headers: request.headers(),
        body: request.postData(),
      });
      return route.fulfill({ status: response.statusCode, headers: response.headers, body: response.body });
    }
    if (url.origin === supabaseOrigin) {
      if (url.pathname === '/auth/v1/user') {
        assert.equal(request.headers().authorization, `Bearer ${accessToken}`);
        userLookups++;
        return route.fulfill({ json: user });
      }
      assert.ok(!url.pathname.startsWith('/auth/'), url.pathname);
      return route.fulfill({ json: [], headers: { 'content-range': '*/0' } });
    }
    if (url.origin === new URL(origin).origin && !url.pathname.startsWith('/.netlify/functions/')) return route.continue();
    return route.fulfill({ json: { results: [], items: [] } });
  }

  try {
    await context.route('**/*', routeFixtures);
    const scriptLoads = await mockTurnstile(context, { automatic: false, failFirstLoad: true, stallSecondLoad: true });

    await page.goto(new URL('/privacy', origin).href);
    await expect(page.getByRole('heading', { name: 'Privacy Policy – Gamenote' })).toBeVisible();
    assert.equal(scriptLoads(), 0);

    await page.goto(new URL('/login?redirect=/library', origin).href);
    const email = page.locator('#signin-email');
    const password = page.locator('#signin-password');
    const form = page.locator('form').filter({ has: password });
    const submit = form.getByRole('button', { name: 'Sign in', exact: true });
    const retry = form.getByRole('button', { name: 'Retry security check' });
    await expect(form.getByRole('alert')).toHaveText('The security check is temporarily unavailable.');
    await email.fill(user.email);
    await password.fill('wrong-password');
    await expect(submit).toBeDisabled();
    await form.evaluate(element => element.requestSubmit());
    assert.equal(authRequests.length, 0);

    await retry.click();
    await expect.poll(scriptLoads).toBe(2);
    const script = page.locator(`script[src^="${scriptUrl}"]`);
    const timedOutCallback = await script.evaluate(element => {
      window.timedOutTurnstileScript = element;
      return new URL(element.src).searchParams.get('onload');
    });
    await page.clock.fastForward(15000);
    await expect(form.getByRole('alert')).toHaveText('The security check is temporarily unavailable.');
    await retry.click();
    await expect(form.getByRole('status')).toHaveText('Security check in progress.');
    const retryCallback = await script.evaluate(element => new URL(element.src).searchParams.get('onload'));
    assert.notEqual(retryCallback, timedOutCallback);
    assert.deepEqual(await page.evaluate(() => window.turnstileFixture.appearances), ['always']);
    assert.deepEqual(await page.evaluate(() => window.turnstileFixture.sizes), ['flexible']);
    await checkWidgetLayout(form, 'flexible');
    await page.setViewportSize({ width: 390, height: 900 });
    await checkWidgetLayout(form, 'flexible');
    assert.deepEqual(await page.evaluate(() => window.turnstileFixture.sizes), ['flexible']);

    await page.evaluate(() => window.turnstileFixture.emit('callback'));
    await expect(submit).toBeEnabled();
    await page.setViewportSize({ width: 320, height: 900 });
    assert.equal(await page.evaluate(() => window.turnstileFixture.siteKeys[0]), '1x00000000000000000000AA');
    await expect.poll(() => page.evaluate(() => window.turnstileFixture.sizes)).toEqual(['flexible', 'compact']);
    await checkWidgetLayout(form, 'compact');
    assert.equal(await page.evaluate(() => window.turnstileFixture.activeWidgets()), 1);
    await expect(submit).toBeDisabled();
    await form.evaluate(element => element.requestSubmit());
    assert.equal(authRequests.length, 0);

    await page.setViewportSize({ width: 1440, height: 900 });
    await expect.poll(() => page.evaluate(() => window.turnstileFixture.sizes)).toEqual(['flexible', 'compact', 'flexible']);
    await checkWidgetLayout(form, 'flexible');
    assert.equal(scriptLoads(), 3);

    const language = page.locator('footer').getByRole('combobox');
    await page.evaluate(() => window.turnstileFixture.emit('callback'));
    await expect(submit).toBeEnabled();
    await language.selectOption('hr');
    await expect.poll(() => page.evaluate(() => window.turnstileFixture.languages.at(-1))).toBe('hr');
    await page.evaluate(() => window.turnstileFixture.emit('callback', true));
    await expect(form.locator('button[type="submit"]')).toBeDisabled();
    await language.selectOption('en');
    await expect.poll(() => page.evaluate(() => window.turnstileFixture.languages.at(-1))).toBe('en');
    assert.equal(await page.evaluate(() => window.turnstileFixture.activeWidgets()), 1);
    assert.equal(scriptLoads(), 3);
    await page.evaluate(() => window.turnstileFixture.emit('error-callback'));
    await expect(form.getByRole('alert')).toContainText('ran into a problem');
    await retry.click();
    await page.evaluate(() => window.turnstileFixture.emit('callback'));
    await expect(submit).toBeEnabled();
    await page.evaluate(() => window.turnstileFixture.emit('expired-callback'));
    await expect(form.getByRole('alert')).toContainText('expired');
    await expect(submit).toBeDisabled();

    await retry.click();
    await page.evaluate(() => window.turnstileFixture.emit('callback'));
    await submit.click();
    await expect(page.getByRole('alert')).toHaveText('Incorrect email address or password.');
    await expect(submit).toBeDisabled();
    assert.equal(await page.evaluate(() => window.turnstileFixture.resets), 3);

    await password.fill('fixture-password');
    expireNextToken = true;
    await page.evaluate(() => window.turnstileFixture.emit('callback'));
    await submit.click();
    await expect(page.getByRole('alert')).toContainText('expired');
    await expect(submit).toBeDisabled();
    assert.equal(authRequests.length, 2);
    assert.deepEqual(supabaseRequests, ['/auth/v1/token']);

    await page.evaluate(() => window.turnstileFixture.emit('callback'));
    await form.evaluate(element => {
      element.requestSubmit();
      element.requestSubmit();
    });
    await expect.poll(() => !!allowLogin).toBe(true);
    assert.equal(authRequests.length, 3);
    assert.equal(authRequests[2].action, 'login');
    assert.match(authRequests[2].token, /^fixture-login-/);
    assert.notEqual(authRequests[2].token, authRequests[1].token);
    await expect(submit).toBeDisabled();
    allowLogin();
    await expect(page).toHaveURL(new URL('/library', origin).href);
    assert.equal(userLookups, 1);
    await expect.poll(() => page.evaluate(() => window.turnstileFixture.activeWidgets())).toBe(0);
    assert.deepEqual(await page.evaluate(() => window.turnstileFixture.resizeErrors), []);

    const registerContext = await browser.newContext({ ...deviceOptions, locale: 'en-US' });
    try {
      await registerContext.route('**/*', routeFixtures);
      await mockTurnstile(registerContext);
      const register = await registerContext.newPage();
      await register.setViewportSize({ width: 320, height: 900 });
      await register.goto(new URL('/register', origin).href);
      await expect.poll(() => register.evaluate(() => window.turnstileFixture?.appearances)).toEqual(['always']);
      assert.deepEqual(await register.evaluate(() => window.turnstileFixture.sizes), ['compact']);
      const registerForm = register.locator('form').filter({ has: register.locator('#signup-password') });
      await checkWidgetLayout(registerForm, 'compact');
      await register.setViewportSize({ width: 390, height: 900 });
      await checkWidgetLayout(registerForm, 'flexible');
      assert.deepEqual(await register.evaluate(() => window.turnstileFixture.sizes), ['compact', 'flexible']);
      await register.locator('#signup-username').fill('Test Player');
      await register.locator('#signup-email').fill(user.email);
      await register.locator('#signup-password').fill('fixture-password');
      await register.locator('#signup-confirm-password').fill('fixture-password');
      await expect(registerForm.getByRole('button', { name: 'Create account', exact: true })).toBeEnabled();
      await registerForm.evaluate(element => {
        element.requestSubmit();
        element.requestSubmit();
      });
      await expect(register.getByRole('status').filter({ hasText: /confirm your/i })).toBeVisible();
      assert.equal(authRequests.length, 4);
      assert.equal(authRequests[3].action, 'signup');
      assert.equal(authRequests[3].name, 'Test Player');
      assert.match(authRequests[3].token, /^fixture-signup-/);
      assert.deepEqual(supabaseRequests, ['/auth/v1/token', '/auth/v1/token', '/auth/v1/signup']);
      assert.deepEqual(await register.evaluate(() => window.turnstileFixture.resizeErrors), []);
      assert.equal(await register.evaluate(async () => {
        const { supabase } = await import('/src/supabase.js');
        return !!(await supabase.auth.getSession()).data.session;
      }), false);

      const confirmation = new URL('/', origin);
      confirmation.hash = new URLSearchParams({ ...session, expires_in: '3600', token_type: 'bearer', type: 'signup' });
      await register.goto(confirmation.href);
      await expect.poll(() => register.evaluate(async () => {
        const { supabase } = await import('/src/supabase.js');
        return (await supabase.auth.getSession()).data.session?.user?.id;
      })).toBe(user.id);
    } finally {
      await registerContext.close();
    }

    assert.deepEqual(pageErrors, []);
    console.log('✓ Turnstile: dimenzije, jezik, retry nakon timeouta, istek, novi token, dvostruki submit i potvrda registracije');
  } finally {
    allowLogin?.();
    await context.close();
  }
}
