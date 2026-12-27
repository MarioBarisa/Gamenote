const { createClient } = require('@supabase/supabase-js');
const { allowRequest } = require('./lib/_requestSafety.js');
const { createSampler } = require('./lib/_adminMetrics.js');

const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const actions = ['grant', 'revoke', 'ban', 'unban', 'reset', 'delete'];
const freshMfa = ['grant', 'revoke', 'delete'];

function reply(statusCode, body) {
  return {
    statusCode,
    headers: {
      'content-type': 'application/json; charset=utf-8', 'cache-control': 'private, no-store',
      'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex',
    },
    body: JSON.stringify(body),
  };
}

function optionsFor(payload) {
  const { action, days = 30, search = '', filter = 'all', page = 0, target, confirmation, hours } = payload;
  if (!['access', 'overview', 'users', 'admins', 'account', 'database', ...actions].includes(action)) return null;
  const options = {};
  if (action === 'overview' || action === 'account') {
    if (![7, 30, 90].includes(days)) return null;
    options.days = days;
  }
  if (action === 'users' || action === 'admins') {
    if (typeof search !== 'string' || search.length > 254 || /[\x00-\x1f]/.test(search)) return null;
    if (!Number.isInteger(page) || page < 0 || page > 100000) return null;
    if (!['all', 'banned', 'pending', 'sessions'].includes(filter)) return null;
    Object.assign(options, { search: search.trim(), page, filter });
  }
  if (action === 'account' || actions.includes(action)) {
    if (typeof target !== 'string' || !uuid.test(target)) return null;
    options.target = target;
  }
  if (action === 'delete') {
    if (typeof confirmation !== 'string' || !confirmation.trim() || confirmation.length > 254) return null;
    options.confirmation = confirmation;
  }
  if (action === 'ban') {
    if (![24, 168, 720].includes(hours)) return null;
    options.hours = hours;
  }
  if (Object.keys(payload).some(key => key !== 'action' && !Object.hasOwn(options, key))) return null;
  return options;
}

function recentlyVerified(amr) {
  const now = Math.floor(Date.now() / 1000);
  return Array.isArray(amr) && amr.some(entry => entry?.method === 'totp' &&
    Number.isInteger(entry.timestamp) && entry.timestamp <= now + 5 && entry.timestamp >= now - 120);
}

function createHandler(env = process.env, connect = createClient, request = fetch, log = console.info) {
  const sample = createSampler(request);
  return async event => {
    if (event.httpMethod !== 'POST') return reply(405, { error: 'method' });
    const jwt = event.headers?.authorization?.match(/^Bearer ([\w-]+\.[\w-]+\.[\w-]+)$/i)?.[1];
    if (!jwt) return reply(401, { error: 'session' });
    if (event.isBase64Encoded || typeof event.body !== 'string' || Buffer.byteLength(event.body) > 2048 ||
        !/^application\/json(?:;|$)/i.test(event.headers['content-type'] || '')) return reply(400, { error: 'request' });
    let payload;
    try { payload = JSON.parse(event.body); } catch { return reply(400, { error: 'request' }); }
    const options = payload && optionsFor(payload);
    if (!options) return reply(400, { error: 'request' });
    const { action } = payload;
    const mutation = actions.includes(action);
    const finish = (status, body) => {
      if (mutation) log('[admin]', action, status, body.error || 'ok');
      return reply(status, body);
    };
    const url = env.SUPABASE_URL?.trim() || env.VITE_SUPABASE_URL?.trim();
    const key = env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    if (!url || !key) return finish(503, { error: 'unavailable' });
    const ip = event.headers['x-nf-client-connection-ip'];
    if (ip && !allowRequest('admin-ip:' + ip, 100)) return finish(429, { error: 'rate' });

    try {
      const client = connect(url, key, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        global: { fetch: (input, init) => request(input, {
          ...init, redirect: 'error', signal: AbortSignal.timeout(7000),
        }) },
      });
      const start = performance.now();
      const { data: identity, error: authError } = await client.auth.getUser(jwt);
      const user = identity?.user;
      if (authError?.status === 429) return finish(429, { error: 'rate' });
      if (authError?.status >= 500) return finish(503, { error: 'unavailable' });
      if (authError || !user?.id) return finish(401, { error: 'session' });
      // Čitaj tvrdnje tek nakon provjere potpisa.
      const claims = JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url').toString('utf8'));
      if (claims.sub !== user.id || !uuid.test(claims.session_id) || claims.aal !== 'aal2' ||
          !user.factors?.some(factor => factor.factor_type === 'totp' && factor.status === 'verified')) {
        return finish(403, { error: 'denied' });
      }
      if (!allowRequest('admin:' + user.id, 60) || (mutation && !allowRequest('admin-write:' + user.id, 10))) {
        return finish(429, { error: 'rate' });
      }
      if (freshMfa.includes(action) && !recentlyVerified(claims.amr)) return finish(403, { error: 'verify' });
      const verified = performance.now();
      const { data, error } = await client.rpc('gamenote_admin_request', {
        p_actor: user.id, p_session: claims.session_id, p_action: action, p_options: options,
      });
      if (error?.code === '42501') return finish(403, { error: 'denied' });
      if (error?.code === '23503') return finish(409, { error: 'linked' });
      if (error || !['owner', 'admin'].includes(data?.role)) return finish(503, { error: 'unavailable' });
      if (data.error) return finish(409, { error: data.error === 'ineligible' ? 'ineligible' : 'changed' });
      if (action === 'reset') {
        if (!data.email) return finish(409, { error: 'ineligible' });
        const result = await client.auth.resetPasswordForEmail(data.email, {
          redirectTo: 'https://gamenote.eu/reset-password',
        });
        if (result.error?.status === 429) return finish(429, { error: 'rate' });
        if (result.error) return finish(503, { error: 'unavailable' });
        return finish(200, { done: true });
      }
      if (mutation) return data.done === true ? finish(200, { done: true }) : finish(503, { error: 'unavailable' });
      if (action === 'database' || action === 'overview') {
        const mb = Number(env.ADMIN_DATABASE_LIMIT_MB || 500);
        data.limitBytes = Number.isFinite(mb) && mb > 0 ? mb * 1000000 : null;
        data.timings = { auth: Math.round(verified - start), rpc: Math.round(performance.now() - verified) };
        if (action === 'database') data.resources = await sample(url, key);
      }
      return reply(200, data);
    } catch {
      return finish(503, { error: 'unavailable' });
    }
  };
}

exports.createHandler = createHandler;
exports.handler = createHandler();
