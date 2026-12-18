const zagrebDate = new Intl.DateTimeFormat('en', {
  timeZone: 'Europe/Zagreb', year: 'numeric', month: 'numeric', day: 'numeric',
});

export function activeRecapYear(now = new Date()) {
  const parts = Object.fromEntries(zagrebDate.formatToParts(now).map(({ type, value }) => [type, Number(value)]));
  if (parts.month === 12 && parts.day >= 15) return parts.year;
  return parts.month === 1 && parts.day === 1 ? parts.year - 1 : null;
}

export function recapHue(year) {
  return ((205 + (year - 2026) * 137.508) % 360 + 360) % 360;
}

export function recapYearColors(year, foreground = 'var(--color-base-content)') {
  const hue = recapHue(year);
  return [
    `color-mix(in oklab, ${foreground} 46%, hsl(${hue} 100% 47%))`,
    `color-mix(in oklab, ${foreground} 45%, hsl(${hue - 27} 98% 55%))`,
    `color-mix(in oklab, ${foreground} 42%, hsl(${hue + 24} 97% 60%))`,
    `color-mix(in oklab, ${foreground} 50%, hsl(${hue + 53} 96% 48%))`,
  ];
}

export function recapSurprises(candidates) {
  const stories = [];
  for (const candidate of candidates) {
    if (stories.some(story =>
      story.kind === candidate.kind || story.id === candidate.id ||
      (candidate.apiId && story.apiId === candidate.apiId) ||
      (candidate.catalogId && story.catalogId === candidate.catalogId)
    )) continue;
    stories.push(candidate);
    if (stories.length === 2) break;
  }
  return stories;
}

export function recapDismissalKey(userId, year) {
  return `gamenote.recap.dismissed.${userId}.${year}`;
}

export function recapSlug(settings) {
  return settings?.username || 'me';
}

export function recapAccountLabel(settings, email) {
  return settings?.username ? `@${settings.username}` : email || '';
}

export function visibleRecapCover(value) {
  if (!value) return '';
  try {
    const url = new URL(value, window.location.origin);
    if (['http:', 'https:'].includes(url.protocol)) return url.href;
  } catch {
    return '';
  }
  return '';
}

export function recapCalendarDate(value) {
  return new Date(`${value.slice(0, 10)}T00:00:00Z`);
}
