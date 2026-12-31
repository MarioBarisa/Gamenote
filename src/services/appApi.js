import { t, translateServiceError } from '../i18n/index.js';
export async function requestAppApi(payload, options = {}) {
  const response = await fetch('/.netlify/functions/app-api', {
    method: 'POST',
    priority: payload.work === 'import' ? 'low' : 'auto',
    headers: { 'content-type': 'application/json', ...(options.token ? { authorization: `Bearer ${options.token}` } : {}) },
    body: JSON.stringify(payload),
    signal: options.signal || AbortSignal.timeout(20000),
  });
  const data = await response.json().catch(() => { throw new Error(t('appApi.theServiceIsUnavailableTry')); });
  if (!response.ok) {
    const error = new Error(translateServiceError(data.error) || t('appApi.couldntFetchTheDataTry'));
    error.status = response.status;
    const delay = Number(response.headers.get('Retry-After'));
    if (Number.isSafeInteger(delay) && delay > 0 && delay <= 86400) error.retryAfter = delay;
    throw error;
  }
  return data;
}
