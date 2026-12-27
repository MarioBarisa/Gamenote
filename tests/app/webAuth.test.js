import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { createHandler, MAX_BODY_BYTES } = require('../../netlify/functions/web-auth.js');
const env = {
  TURNSTILE_SECRET_KEY: 'fixture-secret',
  TURNSTILE_ALLOWED_HOSTNAMES: ' gamenote.eu, staging.gamenote.eu ',
  VITE_SUPABASE_URL: 'https://supabase.fixture.test',
  VITE_SUPABASE_ANON_KEY: 'public-fixture-key',
};
const login = { action: 'login', email: 'person@example.test', password: 'fixture-password', token: 'fixture-challenge' };
const signup = { ...login, action: 'signup', name: ' Igrač ' };
const verified = { success: true, action: 'login', hostname: 'gamenote.eu' };
const user = { id: 'fixture-user', email: login.email };
const session = { access_token: 'fixture-access', refresh_token: 'fixture-refresh' };

function event(payload, options = {}) {
  return {
    httpMethod: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
    ...options,
  };
}

function fixture(verify, auth, settings = env, options = {}) {
  const calls = [];
  const handler = createHandler(settings, async (url, options) => {
    const target = new URL(url);
    calls.push({ target, options, body: JSON.parse(options.body) });
    if (target.hostname === 'challenges.cloudflare.com') return verify();
    assert.equal(target.origin, env.VITE_SUPABASE_URL);
    return auth();
  }, options);
  return { handler, calls };
}

function check(response, status, body) {
  assert.equal(response.statusCode, status);
  assert.equal(response.headers['cache-control'], 'no-store');
  assert.deepEqual(JSON.parse(response.body), body);
}

test('web auth provjerava Siteverify prije Supabase prijave i vraća samo tokene', async () => {
  const { handler, calls } = fixture(
    () => Response.json(verified),
    () => Response.json({ ...session, expires_in: 3600, token_type: 'bearer', user }),
  );
  check(await handler(event(login)), 200, { session });
  assert.equal(calls.length, 2);
  assert.equal(calls[0].target.href, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
  assert.deepEqual(calls[0].body, { secret: env.TURNSTILE_SECRET_KEY, response: login.token });
  assert.equal(calls[0].options.redirect, 'error');
  assert.equal(calls[1].target.pathname, '/auth/v1/token');
  assert.equal(calls[1].target.searchParams.get('grant_type'), 'password');
  assert.equal(new Headers(calls[1].options.headers).get('apikey'), env.VITE_SUPABASE_ANON_KEY);
  assert.equal(calls[1].body.email, login.email);
  assert.equal(calls[1].body.password, login.password);
});

test('web registracija zadržava ime i zadani Supabase tok potvrde', async () => {
  for (const withSession of [false, true]) {
    const { handler, calls } = fixture(
      () => Response.json({ ...verified, action: 'signup', hostname: 'staging.gamenote.eu' }),
      () => Response.json(withSession ? { ...session, expires_in: 3600, user } : user),
    );
    check(await handler(event(signup)), 200, { session: withSession ? session : null });
    assert.equal(calls.length, 2);
    assert.equal(calls[1].target.pathname, '/auth/v1/signup');
    assert.equal(calls[1].target.search, '');
    assert.deepEqual(calls[1].body.data, { name: 'Igrač' });
    assert.equal(calls[1].body.email, signup.email);
    assert.equal(calls[1].body.password, signup.password);
  }
});

test('Turnstile zadržava produkciju uz preview uzorak i odvaja tokene', async () => {
  const preview = 'deploy-preview-42.preview.gamenote.eu';
  const settings = { ...env, TURNSTILE_ALLOWED_HOSTNAMES: 'gamenote.eu, deploy-preview-:pr.preview.gamenote.eu' };
  for (const payload of [login, signup]) {
    for (const host of ['gamenote.eu', preview]) {
      const { handler, calls } = fixture(
        () => Response.json({ ...verified, action: payload.action }),
        () => Response.json({ ...session, expires_in: 3600, token_type: 'bearer', user }),
        settings,
      );
      const result = await handler(event(payload, { headers: { 'content-type': 'application/json', host } }));
      if (host === preview) {
        check(result, 403, { error: 'challenge_failed' });
        assert.equal(calls.length, 1);
      } else check(result, 200, { session });
    }
  }
});

test('Turnstile dopušta samo host aktivnog Deploy Previewa', async context => {
  context.mock.method(console, 'info', () => {});
  const host = 'deploy-preview-42.preview.gamenote.eu';
  const preview = { ...env, TURNSTILE_ALLOWED_HOSTNAMES: 'deploy-preview-:pr.preview.gamenote.eu' };
  for (const payload of [login, signup]) {
    const { handler, calls } = fixture(
      () => Response.json({ ...verified, action: payload.action, hostname: host }),
      () => Response.json({ ...session, expires_in: 3600, token_type: 'bearer', user }),
      preview,
    );
    check(await handler(event(payload, { headers: { 'content-type': 'application/json', host } })), 200, { session });
    assert.equal(calls.length, 2);
  }
  for (const [hostname, requestHost, settings = preview, action = 'login'] of [
    [host, host, env],
    [host, host, preview, 'signup'],
    [host, 'deploy-preview-43.preview.gamenote.eu'],
    [host, undefined],
    ['gamenote.eu', 'gamenote.eu'],
    ['preview.gamenote.eu', 'preview.gamenote.eu'],
    ['other.preview.gamenote.eu', 'other.preview.gamenote.eu'],
    [host + '.example.test', host + '.example.test'],
    ['deploy-preview-42--fixture.netlify.app', 'deploy-preview-42--fixture.netlify.app'],
  ]) {
    const { handler, calls } = fixture(
      () => Response.json({ ...verified, hostname, action }), () => assert.fail('Supabase'), settings,
    );
    const headers = { 'content-type': 'application/json', host: requestHost, 'x-forwarded-host': host };
    check(await handler(event(login, { headers })), 403, { error: 'challenge_failed' });
    assert.equal(calls.length, 1);
  }
});

test('Netlify Turnstile veže token uz projekt, PR i radnju', async context => {
  context.mock.method(console, 'info', () => {});
  const host = 'deploy-preview-42--my-site.netlify.app';
  const preview = { ...env, SITE_NAME: 'my-site', TURNSTILE_ALLOWED_HOSTNAMES: 'deploy-preview-:pr--my-site.netlify.app' };
  const headers = { 'content-type': 'application/json', host };
  for (const payload of [login, signup]) {
    const { handler, calls } = fixture(
      () => Response.json({ ...verified, action: payload.action, hostname: host }),
      () => Response.json({ ...session, expires_in: 3600, token_type: 'bearer', user }),
      preview,
    );
    check(await handler(event(payload, { headers })), 200, { session });
    assert.equal(calls.length, 2);
  }
  const other = 'deploy-preview-42--other.netlify.app';
  for (const [hostname, requestHost, settings = preview, action = 'login'] of [
    [host, host, { ...preview, SITE_NAME: undefined }],
    [host, host, { ...preview, SITE_NAME: 'other' }],
    [host, host, { ...env, SITE_NAME: 'my-site' }],
    [host, host, preview, 'signup'],
    [host, 'deploy-preview-43--my-site.netlify.app'],
    [host, undefined],
    [other, other],
    ['gamenote.eu', host, { ...env, SITE_NAME: 'my-site' }],
    [host + '.invalid', host + '.invalid'],
    ['deploy-preview-0--my-site.netlify.app', 'deploy-preview-0--my-site.netlify.app'],
    ['branch--my-site.netlify.app', 'branch--my-site.netlify.app'],
  ]) {
    const { handler, calls } = fixture(
      () => Response.json({ ...verified, hostname, action }), () => assert.fail('Supabase'), settings,
    );
    const request = { ...headers, host: requestHost, 'x-forwarded-host': host };
    check(await handler(event(login, { headers: request })), 403, { error: 'challenge_failed' });
    assert.equal(calls.length, 1);
  }
});

test('Netlify web auth odvaja IP limite prijave i registracije', async () => {
  const secretKey = 'sb_secret_auth_fixture';
  const outbound = [];
  const handler = createHandler({ ...env, SUPABASE_WEB_AUTH_SECRET_KEY: secretKey }, async (url, options) => {
    const target = new URL(url);
    const headers = new Headers(options.headers);
    const body = JSON.parse(options.body);
    if (target.href === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      assert.equal(headers.has('sb-forwarded-for'), false);
      assert.equal(headers.has('apikey'), false);
      return Response.json({ ...verified, action: body.response });
    }
    assert.equal(target.origin, env.VITE_SUPABASE_URL);
    assert.equal(headers.get('apikey'), secretKey);
    outbound.push([target.pathname, headers.get('sb-forwarded-for')]);
    if (target.pathname === '/auth/v1/signup') {
      assert.deepEqual(body.data, { name: 'Igrač' });
      return Response.json(user);
    }
    return Response.json({ ...session, expires_in: 3600, token_type: 'bearer', user });
  }, { forwardClientIp: true });

  const headers = {
    'content-type': 'application/json',
    'x-forwarded-for': '203.0.113.200',
    'sb-forwarded-for': '203.0.113.201',
  };
  const [signedIn, signedUp] = await Promise.all([
    handler(event({ ...login, token: 'login' }, { headers }), '192.0.2.1'),
    handler(event({ ...signup, token: 'signup' }, { headers }), '2001:db8::2'),
  ]);
  check(signedIn, 200, { session });
  check(signedUp, 200, { session: null });
  assert.deepEqual(outbound.sort(), [['/auth/v1/signup', '2001:db8::2'], ['/auth/v1/token', '192.0.2.1']]);
});

test('Netlify web auth traži serverski ključ i valjanu adresu', async context => {
  context.mock.method(console, 'info', () => {});
  for (const [key, ip] of [
    [undefined, '192.0.2.1'],
    ['sb_publishable_wrong', '192.0.2.1'],
    ['sb_secret_auth_fixture', undefined],
    ['sb_secret_auth_fixture', '192.0.2.1, 192.0.2.2'],
  ]) {
    const handler = createHandler({ ...env, SUPABASE_WEB_AUTH_SECRET_KEY: key },
      () => assert.fail('Nedostaje pouzdana konfiguracija'), { forwardClientIp: true });
    check(await handler(event(login), ip), 503, { error: 'auth_unavailable' });
  }
});

test('web auth odbija neispravne zahtjeve prije vanjskog poziva', async context => {
  context.mock.method(console, 'info', () => {});
  const { handler, calls } = fixture(() => assert.fail('Siteverify'), () => assert.fail('Supabase'));
  const cases = [
    [event(login, { httpMethod: 'GET' }), 405, 'invalid_request'],
    [event(login, { headers: { 'content-type': 'text/plain' } }), 415, 'invalid_request'],
    [event(login, { body: '{invalid' }), 400, 'invalid_request'],
    [event(login, { body: 'é'.repeat(MAX_BODY_BYTES / 2 + 1) }), 413, 'invalid_request'],
    [event(login, { isBase64Encoded: true }), 413, 'invalid_request'],
    [event(null), 400, 'invalid_request'],
    [event([login]), 400, 'invalid_request'],
    [event({ ...login, action: 'reset' }), 400, 'invalid_request'],
    [event({ ...login, email: 'not-an-email' }), 400, 'invalid_request'],
    [event({ ...login, password: 123 }), 400, 'invalid_request'],
    [event({ ...signup, name: ' ' }), 400, 'invalid_request'],
    [event({ ...signup, emailRedirectTo: 'https://example.test' }), 400, 'invalid_request'],
    [event({ ...login, token: undefined }), 400, 'challenge_required'],
    [event({ ...login, token: 'x'.repeat(2049) }), 400, 'challenge_required'],
  ];
  for (const [request, status, error] of cases) check(await handler(request), status, { error });
  assert.deepEqual(calls, []);
});

test('istekao, iskorišten, pogrešno vezan i nedostupan Turnstile ne poziva Supabase', async context => {
  context.mock.method(console, 'info', () => {});
  const denied = code => () => Response.json({ success: false, 'error-codes': [code] });
  const cases = [
    ['istekao', denied('timeout-or-duplicate'), 400, 'challenge_expired'],
    ['nevaljan', denied('invalid-input-response'), 400, 'challenge_failed'],
    ['pogrešna radnja', () => Response.json({ ...verified, action: 'signup' }), 403, 'challenge_failed'],
    ['pogrešan hostname', () => Response.json({ ...verified, hostname: 'gamenote.eu.example.test' }), 403, 'challenge_failed'],
    ['nepotpun', () => Response.json({ success: true }), 403, 'challenge_failed'],
    ['neispravan success', () => Response.json({ ...verified, success: 'true' }), 503, 'challenge_unavailable'],
    ['kvar Cloudflarea', denied('internal-error'), 503, 'challenge_unavailable'],
    ['HTTP kvar', () => new Response(null, { status: 503 }), 503, 'challenge_unavailable'],
    ['prekoračeno vrijeme', () => { throw new DOMException('timeout', 'TimeoutError'); }, 503, 'challenge_unavailable'],
  ];
  for (const [name, outcome, status, error] of cases) {
    const { handler, calls } = fixture(outcome, () => assert.fail('Supabase'));
    check(await handler(event(login)), status, { error });
    assert.equal(calls.length, 1, name);
  }
  let first = true;
  const { handler, calls } = fixture(
    () => {
      if (!first) return denied('timeout-or-duplicate')();
      first = false;
      return Response.json(verified);
    },
    () => Response.json({ ...session, expires_in: 3600, user }),
  );
  check(await handler(event(login)), 200, { session });
  check(await handler(event(login)), 400, { error: 'challenge_expired' });
  assert.deepEqual(calls.map(call => call.target.hostname), [
    'challenges.cloudflare.com', 'supabase.fixture.test', 'challenges.cloudflare.com',
  ]);
});

test('web auth bez potrebne serverske konfiguracije odbija prijavu i registraciju', async context => {
  context.mock.method(console, 'info', () => {});
  for (const [variable, value, error] of [
    ['TURNSTILE_SECRET_KEY', undefined, 'challenge_unavailable'],
    ['TURNSTILE_ALLOWED_HOSTNAMES', ' , ', 'challenge_unavailable'],
    ['VITE_SUPABASE_URL', undefined, 'auth_unavailable'],
    ['VITE_SUPABASE_ANON_KEY', undefined, 'auth_unavailable'],
  ]) {
    const { handler, calls } = fixture(
      () => assert.fail('Siteverify'),
      () => assert.fail('Supabase'),
      { ...env, [variable]: value },
    );
    check(await handler(event(login)), 503, { error });
    check(await handler(event(signup)), 503, { error });
    assert.deepEqual(calls, [], variable);
  }
});

test('web auth vraća poznate kategorije bez zapisa osjetljivih vrijednosti', async context => {
  const log = context.mock.method(console, 'info', () => {});
  for (const [providerStatus, providerCode, status, error] of [
    [400, 'invalid_credentials', 401, 'invalid_credentials'],
    [400, 'email_not_confirmed', 403, 'email_not_confirmed'],
    [400, 'user_banned', 403, 'auth_refused'],
    [422, 'signup_disabled', 403, 'auth_refused'],
    [429, 'over_request_rate_limit', 429, 'rate_limited'],
    [500, 'unexpected_failure', 503, 'auth_unavailable'],
  ]) {
    const { handler } = fixture(
      () => Response.json(verified),
      () => Response.json({ error_code: providerCode, message: login.password }, { status: providerStatus }),
    );
    check(await handler(event(login)), status, { error });
    assert.deepEqual(log.mock.calls.at(-1).arguments, ['[web-auth]', error]);
  }
});

test('Turnstile dopušta testni par samo u lokalnom razvoju', async context => {
  context.mock.method(console, 'info', () => {});
  const payload = { ...login, token: 'XXXX.DUMMY.TOKEN.XXXX' };
  const local = event(payload);
  const verify = () => Response.json({ success: true, hostname: 'example.com', action: 'test' });
  const auth = () => Response.json({ ...session, expires_in: 3600, user });
  for (const host of ['localhost:5173', '127.0.0.1:8888', '[::1]:5173']) {
    local.headers.host = host;
    const { handler, calls } = fixture(verify, auth, env, { localDev: true });
    check(await handler(local), 200, { session });
    assert.equal(calls[0].body.secret, '1x0000000000000000000000000000000AA');
    assert.equal(calls.length, 2);
  }
  for (const [host, localDev] of [['localhost:5173', false], ['localhost.example.com', true], ['gamenote.eu', true]]) {
    local.headers.host = host;
    const { handler, calls } = fixture(verify, () => assert.fail('Supabase'), env, { localDev });
    check(await handler(local), 403, { error: 'challenge_failed' });
    assert.equal(calls[0].body.secret, env.TURNSTILE_SECRET_KEY);
  }
});

test('Vite prosljeđuje lokalnu prijavu tek nakon uspješne provjere', async context => {
  const { createServer } = await import('vite');
  const post = globalThis.fetch;
  const previousEnv = process.env;
  process.env = { ...previousEnv, ...env };
  context.after(() => { process.env = previousEnv; });
  const calls = [];
  context.mock.method(globalThis, 'fetch', async (url, options) => {
    const target = new URL(url);
    const body = JSON.parse(options.body);
    calls.push(target.pathname);
    if (target.hostname === 'challenges.cloudflare.com') {
      assert.equal(body.secret, '1x0000000000000000000000000000000AA');
      return Response.json({ success: body.response === login.token });
    }
    assert.equal(target.pathname, '/auth/v1/token');
    assert.equal(target.origin, env.VITE_SUPABASE_URL);
    assert.equal(body.email, login.email);
    assert.equal(body.password, login.password);
    return Response.json({ ...session, expires_in: 3600, user });
  });
  const server = await createServer({
    server: { host: '127.0.0.1', port: 0, hmr: false },
    optimizeDeps: { noDiscovery: true },
  });
  context.after(() => server.close());
  await server.listen();
  const url = new URL('/.netlify/functions/web-auth', server.resolvedUrls.local[0]);
  for (const token of ['rejected', login.token]) {
    const response = await post(url, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...login, token }),
    });
    assert.equal(response.status, token === login.token ? 200 : 400);
    assert.deepEqual(await response.json(), token === login.token ? { session } : { error: 'challenge_failed' });
  }
  assert.deepEqual(calls, ['/turnstile/v0/siteverify', '/turnstile/v0/siteverify', '/auth/v1/token']);
});
