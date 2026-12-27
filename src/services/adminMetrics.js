import { formatLocale } from '../i18n/index.js';

export function number(value, decimals = 0) {
  if (!Number.isFinite(value)) return '—';
  return value.toLocaleString(formatLocale.value, { maximumFractionDigits: decimals });
}

export function bytes(value) {
  if (!Number.isFinite(value)) return '—';
  const unit = value >= 1e9 ? 3 : value >= 1e6 ? 2 : value >= 1e3 ? 1 : 0;
  return number(value / 1000 ** unit, 2) + ' ' + ['B', 'kB', 'MB', 'GB'][unit];
}

export function dateTime(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString(formatLocale.value, { dateStyle: 'medium', timeStyle: 'short' });
}

export function cpuUsage(before, current) {
  if (!before?.cpu || !current?.cpu || before.cpu.cores !== current.cpu.cores) return null;
  const seconds = current.cpu.seconds - before.cpu.seconds;
  const idle = current.cpu.idle - before.cpu.idle;
  const elapsed = current.sampledAt - before.sampledAt;
  if (seconds <= 0 || idle < 0 || idle > seconds || elapsed < 10000 || elapsed > 180000) return null;
  return 100 * (1 - idle / seconds);
}
