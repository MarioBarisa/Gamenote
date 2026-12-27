import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { createAppI18n } from '../src/i18n/index.js';
import { parse, formatHex } from 'culori';
import GamerCard from '../src/components/GamerCard.vue';
import ComparisonSocialCard from '../src/components/ComparisonSocialCard.vue';

import GroupSocialCard from '../src/components/GroupSocialCard.vue';

export function renderGroupCard(username, name, count, posters, background) {
  return renderSocialCard(GroupSocialCard, { username, name, count, posters, background });
}

export function renderComparisonCard(left, right) {
  return renderSocialCard(ComparisonSocialCard, { left, right });
}

async function renderSocialCard(component, props) {
  const app = createSSRApp({ render: () => h(component, props) });
  app.use(createAppI18n());
  const html = await renderToString(app);
  const svg = html.match(/<svg\b[\s\S]*<\/svg>/)?.[0];
  if (!svg) throw new Error('Karticu nije moguće pripremiti.');
  return svg.replace(/viewbox=/g, 'viewBox=').replace(/ data-v-[a-z0-9-]+(?:="")?/g, '');
}

export async function renderLibraryCard(header, avatar = '') {
  const app = createSSRApp({ render: () => h(GamerCard, {
    name: header.name, username: header.username, createdAt: header.created_at,
    cardStats: header.card, color: 'signature', preparedAvatar: avatar,
  }) });
  app.use(createAppI18n());
  const html = await renderToString(app);
  const svg = html.match(/<svg\b[\s\S]*<\/svg>/)?.[0];
  if (!svg) throw new Error('Karticu nije moguće pripremiti.');
  return svg.replace(/viewbox=/g, 'viewBox=').replace(/ data-v-[a-z0-9-]+(?:="")?/g, '').replace(/oklch\([^)]*\)/g, color => formatHex(parse(color)))
    .replace('font-family="Arial, sans-serif"', 'font-family="Lato, sans-serif"');
}
