import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { cpuUsage } from '../../src/services/adminMetrics.js';

const require = createRequire(import.meta.url);
const { createHandler } = require('../../netlify/functions/admin.js');
const { parseMetrics } = require('../../netlify/functions/lib/_adminMetrics.js');
const actor = '00000000-0000-0000-0000-000000000001';
const target = '00000000-0000-0000-0000-000000000002';
const session = '00000000-0000-0000-0000-000000000003';
const env = { SUPABASE_URL: 'https://fixture.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'test-secret' };
const recent = [{ method: 'totp', timestamp: Math.floor(Date.now() / 1000) }];
const metrics = [
  'node_cpu_seconds_total{cpu="0",mode="user",service_type="db"} 20',
  'node_cpu_seconds_total{cpu="0",mode="idle",service_type="db"} 80',
  'node_cpu_seconds_total{cpu="0",mode="guest",service_type="db"} 4',
  'node_load1{service_type="db"} 0.125',
  'node_memory_MemTotal_bytes 1e6',
  'node_memory_MemAvailable_bytes 4e5',
  'node_memory_MemTotal_bytes{service_type="other"} 99',
  'sensitive_metric{user="private"} 123',
].join('\n');

function setup() {
  const calls = [];
  const logs = [];
  const factors = [{ factor_type: 'totp', status: 'verified' }];
  const client = {
    auth: {
      getUser: async () => ({ data: { user: { id: actor, factors } } }),
      resetPasswordForEmail: async (...args) => { calls.push(args); return {}; },
    },
    rpc: async (name, args) => {
      calls.push({ name, ...args });
      return { data: { role: 'owner', email: args.p_action === 'reset' ? 'user@example.test' : undefined } };
    },
  };
  const handler = createHandler(env, () => client, async (url, init) => {
    calls.push({ url: String(url), redirect: init.redirect });
    return new Response(metrics);
  }, (...args) => logs.push(args));
  const send = async (payload, claims = {}, event = {}) => {
    const data = { sub: actor, aal: 'aal2', session_id: session, ...claims };
    const token = 'header.' + Buffer.from(JSON.stringify(data)).toString('base64url') + '.signature';
    const result = await handler({
      httpMethod: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
      body: JSON.stringify(payload), ...event,
    });
    assert.match(result.headers['cache-control'], /no-store/);
    return { status: result.statusCode, ...JSON.parse(result.body) };
  };
  return { calls, logs, client, factors, send };
}

test('admin API provjerava prijavu, MFA i vlasnika sesije prije RPC-a', async () => {
  const { calls, client, factors, send } = setup();
  const body = { action: 'overview' };
  assert.equal((await send(body, {}, { httpMethod: 'GET' })).status, 405);
  assert.equal((await send(body, {}, { headers: {} })).status, 401);
  assert.equal((await send(body, { sub: target })).status, 403);
  assert.equal((await send(body, { aal: 'aal1' })).status, 403);
  assert.equal((await send(body, { session_id: null })).status, 403);
  factors[0].status = 'unverified';
  assert.equal((await send(body)).status, 403);
  client.auth.getUser = async () => ({ error: { status: 401 } });
  assert.equal((await send(body)).status, 401);
  assert.deepEqual(calls, []);
});

test('admin API ograničava ulaze i ne prosljeđuje lažne ovlasti', async () => {
  const { send, calls } = setup();
  for (const body of [
    { action: 'sql' }, { action: 'users', page: -1 }, { action: 'users', filter: 'raw' },
    { action: 'account', target: 'x' }, { action: 'overview', days: 0 }, { action: 'access', role: 'owner' },
    { action: 'reset', target, email: 'fake@example.test' }, { action: 'ban', target, hours: 9999 },
    { action: 'delete', target }, { action: 'access', p_actor: target },
  ]) assert.equal((await send(body)).status, 400);
  assert.equal(calls.length, 0);
  assert.equal((await send({ action: 'users', search: ' text ', page: 2 })).status, 200);
  assert.deepEqual(calls[0], { name: 'gamenote_admin_request', p_actor: actor, p_session: session,
    p_action: 'users', p_options: { page: 2, search: 'text', filter: 'all' } });
});

test('admin API traži svježi TOTP, provjerava završetak i ne otkriva sadržaj greške', async () => {
  const { send, calls, client, logs } = setup();
  for (const action of ['delete', 'grant', 'revoke']) {
    const body = action === 'delete' ? { action, target, confirmation: 'user@example.test' } : { action, target };
    assert.equal((await send(body)).error, 'verify');
    assert.equal((await send(body, { amr: [{ method: 'totp', timestamp: 1 }] })).error, 'verify');
  }
  assert.equal(calls.length, 0);
  const grant = { action: 'grant', target };
  assert.equal((await send(grant, { amr: recent })).status, 503);
  client.rpc = async () => ({ data: { role: 'owner', done: true } });
  assert.deepEqual(await send(grant, { amr: recent }), { status: 200, done: true });
  client.rpc = async () => ({ error: { code: '42501', message: 'private' } });
  assert.deepEqual(await send({ action: 'database' }), { status: 403, error: 'denied' });
  assert.equal(calls.length, 1);
  assert.doesNotMatch(JSON.stringify(logs), /private|example|0000|secret|signature/);
});

test('oporavak šalje zahtjev samo na potvrđeni e-mail s poslužitelja', async () => {
  const { send, calls, logs, client } = setup();
  const body = { action: 'reset', target };
  assert.deepEqual(await send(body), { status: 200, done: true });
  assert.deepEqual(calls[1], ['user@example.test', { redirectTo: 'https://gamenote.eu/reset-password' }]);
  client.auth.resetPasswordForEmail = async () => ({ error: { status: 429 } });
  assert.equal((await send(body)).status, 429);
  assert.doesNotMatch(JSON.stringify(logs), /private|example|0000|secret|signature/);
});

test('dijagnostika koristi jedan uzorak u minuti nakon autorizacije i izostavlja privatne oznake', async () => {
  const { send, calls } = setup();
  const results = await Promise.all([send({ action: 'database' }), send({ action: 'database' })]);
  assert.equal(calls.filter(call => call.url).length, 1);
  assert.equal(calls.filter(call => call.name).length, 2);
  assert.doesNotMatch(JSON.stringify(results), /private|secret|sensitive/);
  const sample = results[0].resources;
  assert.equal(sample.memory.used, 600000);
  assert.equal(sample.load, 0.125);
  assert.deepEqual(sample.cpu, { cores: 1, seconds: 100, idle: 80 });
  assert.equal(cpuUsage(sample, sample), null);
  const next = { ...sample, cpu: { cores: 1, seconds: 160, idle: 125 }, sampledAt: sample.sampledAt + 60000 };
  assert.equal(cpuUsage(sample, next), 25);
  assert.equal(cpuUsage(next, sample), null);
  assert.equal(parseMetrics('').memory, null);
  assert.equal(parseMetrics('node_load1 NaN').load, null);
});
test('stvarni Supabase klijent razdvaja korisničku prijavu od serverskog RPC-a i oporavka', async () => {
  const owner = '00000000-0000-0000-0000-000000000004';
  const calls = [];
  const claims = { sub: owner, session_id: session, aal: 'aal2' };
  const jwt = 'header.' + Buffer.from(JSON.stringify(claims)).toString('base64url') + '.signature';
  const handler = createHandler(env, undefined, async (input, init) => {
    const url = new URL(input);
    const headers = new Headers(init.headers);
    const body = init.body ? JSON.parse(init.body) : {};
    calls.push({ path: url.pathname, redirect: url.searchParams.get('redirect_to'), body,
      user: headers.get('authorization') === 'Bearer ' + jwt,
      service: headers.get('authorization') === 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY });
    if (url.pathname === '/auth/v1/user') {
      return Response.json({ id: owner, factors: [{ factor_type: 'totp', status: 'verified' }] });
    }
    if (url.pathname === '/rest/v1/rpc/gamenote_admin_request') {
      return Response.json({ role: 'owner', email: 'account@example.test' });
    }
    return Response.json({});
  }, () => {});
  const result = await handler({
    httpMethod: 'POST', headers: { authorization: 'Bearer ' + jwt, 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'reset', target }),
  });
  assert.equal(result.statusCode, 200);
  assert.deepEqual(calls.map(c => c.path), ['/auth/v1/user', '/rest/v1/rpc/gamenote_admin_request', '/auth/v1/recover']);
  assert.ok(calls[0].user && calls[1].service && calls[2].service);
  assert.deepEqual(calls[1].body, { p_actor: owner, p_session: session, p_action: 'reset', p_options: { target } });
  assert.equal(calls[2].redirect, 'https://gamenote.eu/reset-password');
  assert.equal(calls[2].body.email, 'account@example.test');
  assert.deepEqual(JSON.parse(result.body), { done: true });
});
