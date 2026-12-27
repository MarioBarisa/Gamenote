import { supabase } from '../supabase.js';
import { t } from '../i18n/index.js';

const errors = ['denied', 'session', 'verify', 'changed', 'ineligible', 'linked', 'rate', 'unavailable'];

export function adminError(error) {
  const key = errors.includes(error?.message) ? error.message : 'unavailable';
  return t(`admin.${key}`);
}

export async function requestAdmin(userId, action, options = {}, signal) {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error || !session || session.user.id !== userId) throw new Error('session');
  signal?.throwIfAborted();
  const controller = new AbortController();
  const cancel = () => controller.abort();
  const timer = setTimeout(cancel, 22_000);
  signal?.addEventListener('abort', cancel, { once: true });
  try {
    const response = await fetch('/.netlify/functions/admin', {
      method: 'POST', cache: 'no-store', redirect: 'error', signal: controller.signal,
      headers: { authorization: 'Bearer ' + session.access_token, 'content-type': 'application/json' },
      body: JSON.stringify({ action, ...options }),
    });
    const data = await response.json();
    if (!response.ok || data?.error) throw new Error(data?.error || 'unavailable');
    if (!data || (!data.done && !['owner', 'admin'].includes(data.role))) throw new Error('unavailable');
    return data;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}
