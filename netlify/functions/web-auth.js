const { isIP } = require('node:net');
const { createClient } = require('@supabase/supabase-js');

const MAX_BODY_BYTES = 8192;
const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const PREVIEW_HOST = 'deploy-preview-:pr.preview.gamenote.eu';
const AUTH_ERRORS = {
  invalid_credentials: 401,
  email_not_confirmed: 403,
  email_exists: 422,
  user_already_exists: 422,
  weak_password: 422,
  email_address_invalid: 422,
};
const AUTH_REFUSALS = new Set([
  'user_banned', 'signup_disabled', 'email_provider_disabled', 'email_address_not_authorized', 'user_sso_managed',
]);

function respond(statusCode, body, extraHeaders) {
  return {
    statusCode,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...extraHeaders,
    },
    body: JSON.stringify(body),
  };
}

function failure(status, error) {
  console.info('[web-auth]', error);
  return respond(status, { error });
}

function validFields(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return false;
  const { action, email, password, name } = payload;
  if (action !== 'login' && action !== 'signup') return false;
  const fields = ['action', 'email', 'password', 'token'];
  if (action === 'signup') fields.push('name');
  if (Object.keys(payload).some(key => !fields.includes(key))) return false;
  if (typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+$/.test(email.trim())) return false;
  if (typeof password !== 'string' || !password.length || password.length > 1024) return false;
  return action === 'login' || (
    typeof name === 'string' && name.trim().length > 0 && name.length <= 256 && password.length >= 6
  );
}

function allowedHostname(hostnames, hostname, headers, siteName) {
  if (typeof hostname !== 'string') return false;
  const host = hostname.toLowerCase();
  const requestHost = headers?.host ?? headers?.Host;
  const current = typeof requestHost === 'string' ? requestHost.toLowerCase() : '';
  const netlifyPreview = /^deploy-preview-[1-9]\d*--([a-z0-9-]+)\.netlify\.app$/;
  const preview = netlifyPreview.exec(host);

  // Token vrijedi samo na istom previewu.
  if (preview || netlifyPreview.test(current)) {
    if (!preview || current !== host || preview[1] !== siteName) return false;
    return hostnames.includes(`deploy-preview-:pr--${siteName}.netlify.app`) || hostnames.includes(host);
  }
  const customPreview = /^deploy-preview-[1-9]\d*\.preview\.gamenote\.eu$/;
  if (customPreview.test(host) || customPreview.test(current)) {
    return current === host && (hostnames.includes(PREVIEW_HOST) || hostnames.includes(host));
  }
  return hostnames.includes(host);
}

function createHandler(env = process.env, request = fetch, { forwardClientIp = false, localDev = false } = {}) {
  return async (event, clientIp) => {
    if (event.httpMethod !== 'POST') return respond(405, { error: 'invalid_request' }, { allow: 'POST' });
    const body = event.body;
    if (event.isBase64Encoded || (typeof body === 'string' && Buffer.byteLength(body) > MAX_BODY_BYTES)) {
      return failure(413, 'invalid_request');
    }
    if (typeof body !== 'string') return failure(400, 'invalid_request');
    const contentType = event.headers?.['content-type'] || event.headers?.['Content-Type'] || '';
    if (contentType.split(';', 1)[0].trim().toLowerCase() !== 'application/json') {
      return failure(415, 'invalid_request');
    }
    let payload;
    try { payload = JSON.parse(body); }
    catch { return failure(400, 'invalid_request'); }
    if (!validFields(payload)) return failure(400, 'invalid_request');

    const { action, email, password, name, token } = payload;
    if (typeof token !== 'string' || token.length > 2048 || !token || /\s/.test(token)) {
      return failure(400, 'challenge_required');
    }
    const hostnames = (env.TURNSTILE_ALLOWED_HOSTNAMES || '').split(',').map(host => host.trim().toLowerCase()).filter(Boolean);
    // Testni par vrijedi samo na localhostu.
    const local = localDev && !forwardClientIp && /^(localhost|127\.0\.0\.1|\[::1])(:\d+)?$/i.test(event.headers?.host);
    const secret = local ? '1x0000000000000000000000000000000AA' : env.TURNSTILE_SECRET_KEY;
    if (!secret || (!local && !hostnames.length)) {
      return failure(503, 'challenge_unavailable');
    }
    const authKey = forwardClientIp ? env.SUPABASE_WEB_AUTH_SECRET_KEY?.trim() : env.VITE_SUPABASE_ANON_KEY;
    if (!env.VITE_SUPABASE_URL || !authKey) return failure(503, 'auth_unavailable');
    if (forwardClientIp && (!authKey.startsWith('sb_secret_') || !isIP(clientIp))) {
      return failure(503, 'auth_unavailable');
    }

    let verification;
    try {
      const response = await request(SITEVERIFY, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ secret, response: token }),
        redirect: 'error',
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) return failure(503, 'challenge_unavailable');
      verification = await response.json();
    } catch {
      return failure(503, 'challenge_unavailable');
    }
    if (verification?.success === false) {
      const codes = Array.isArray(verification['error-codes']) ? verification['error-codes'] : [];
      if (codes.includes('timeout-or-duplicate')) return failure(400, 'challenge_expired');
      if (codes.some(code => ['internal-error', 'missing-input-secret', 'invalid-input-secret'].includes(code))) {
        return failure(503, 'challenge_unavailable');
      }
      return failure(400, 'challenge_failed');
    }
    if (verification?.success !== true) return failure(503, 'challenge_unavailable');
    // Testni token nema stvarnu akciju i domenu.
    if (!local && (verification.action !== action || !allowedHostname(hostnames, verification.hostname, event.headers, env.SITE_NAME))) {
      return failure(403, 'challenge_failed');
    }

    try {
      const client = createClient(env.VITE_SUPABASE_URL, authKey, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        global: {
          headers: forwardClientIp ? { 'Sb-Forwarded-For': clientIp } : {},
          fetch: (url, options) => request(url, {
            ...options, redirect: 'error', signal: AbortSignal.timeout(7000),
          }),
        },
      });
      const credentials = { email: email.trim(), password };
      const { data, error } = action === 'login'
        ? await client.auth.signInWithPassword(credentials)
        : await client.auth.signUp({ ...credentials, options: { data: { name: name.trim() } } });
      if (error?.status === 429) return failure(429, 'rate_limited');
      if (error && Object.hasOwn(AUTH_ERRORS, error.code)) return failure(AUTH_ERRORS[error.code], error.code);
      if (AUTH_REFUSALS.has(error?.code)) return failure(403, 'auth_refused');
      if (error) return failure(503, 'auth_unavailable');

      const session = data.session;
      if (!session && action === 'signup' && data.user) return respond(200, { session: null });
      if (!session || typeof session.access_token !== 'string' || !session.access_token ||
          typeof session.refresh_token !== 'string' || !session.refresh_token) {
        return failure(503, 'auth_unavailable');
      }
      return respond(200, { session: { access_token: session.access_token, refresh_token: session.refresh_token } });
    } catch {
      return failure(503, 'auth_unavailable');
    }
  };
}

exports.MAX_BODY_BYTES = MAX_BODY_BYTES;
exports.createHandler = createHandler;
const localDev = process.env.NETLIFY_DEV === 'true';
const handle = createHandler(process.env, fetch, { forwardClientIp: !localDev, localDev });
exports.handler = event => handle(event, event.headers?.['x-nf-client-connection-ip']);
