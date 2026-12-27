const { avatarImage } = require('./_avatarImage.js');
const { prepareGroupPosters, groupBackground } = require('./_groupPosters.js');
const { join } = require('node:path');
const { allowRequest } = require('./_requestSafety.js');
const headers = { 'cache-control': 'no-store', 'content-type': 'application/json; charset=utf-8', 'x-content-type-options': 'nosniff' };

function renderPng(svg) {
  const { Resvg } = require('@resvg/resvg-js');
  const image = new Resvg(svg, {
    fitTo: { mode: 'width', value: 1200 },
    font: { fontFiles: [join(process.cwd(), 'netlify/functions/lib/fonts/Lato-Regular.ttf'), join(process.cwd(), 'netlify/functions/lib/fonts/Lato-Bold.ttf')], loadSystemFonts: false, defaultFontFamily: 'Lato' },
  }).render().asPng();
  return { status: 200, headers: { ...headers, 'content-type': 'image/png' }, body: Buffer.from(image).toString('base64'), binary: true };
}

async function libraryCard(method, username, options = {}) {
  const fail = (status, message) => ({ status, headers, body: JSON.stringify({ error: message }) });
  if (method !== 'GET') return fail(405, 'Metoda nije dopuštena.');
  if (typeof username !== 'string' || !/^[a-z0-9][a-z0-9_-]{2,29}$/.test(username)) return fail(404, 'Zbirka nije dostupna.');
  const { compare, group } = options;
  if (group != null && (compare != null || typeof group !== 'string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(group))) return fail(404, 'Grupa nije dostupna.');
  if (compare != null && (typeof compare !== 'string' || !/^[a-z0-9][a-z0-9_-]{2,29}$/.test(compare) || compare === username)) return fail(404, 'Usporedba nije dostupna.');
  if (options.ip && !allowRequest(`library-card:${options.ip}`, 30)) return fail(429, 'Pričekaj prije ponovnog dohvata kartice.');
  const env = options.env || process.env;
  const url = env.VITE_SUPABASE_URL;
  const key = env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return fail(503, 'Kartica trenutačno nije dostupna.');
  const request = options.fetch || fetch;
  const signal = group ? AbortSignal.timeout(4500) : null;
  async function loadPublic(name = username, section = 'header', params) {
    const response = await request(`${url}/rest/v1/rpc/get_public_library`, {
      method: 'POST', headers: { apikey: key, authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ p_username: name, p_section: section, p_options: params }), signal: signal || AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error('Dohvat nije uspio.');
    return response.json();
  }
  async function groupImages() {
    const result = await loadPublic(username, 'games', { group, sort: 'rating' });
    return (result?.items || []).map(game => game.image_url || game.background_image).filter(Boolean).slice(0, 5);
  }
  async function findGroup() {
    for (let page = 1; ; page++) {
      const result = await loadPublic(username, 'groups', { page });
      if (!result) return null;
      const item = result.items.find(row => row.id === group);
      if (item) return { name: item.name, count: item.game_count, page };
      if (!(page * 48 < result.total)) return null;
    }
  }
  try {
    const [header, other] = await Promise.all(compare ? [loadPublic(), loadPublic(compare)] : [loadPublic()]);
    if (!header) return fail(404, 'Zbirka nije dostupna.');
    if (group) {
      if (header.username !== username || !['library', 'all'].includes(header.share_scope)) return fail(404, 'Grupa nije dostupna.');
      const item = await findGroup();
      if (!item) return fail(404, 'Grupa nije dostupna.');
      if (options.metadata) return { status: 200, headers, body: JSON.stringify({ username, name: item.name, count: item.count }) };
      const renderGroupCard = options.renderGroup || require('./card-renderer/_renderCard.cjs').renderGroupCard;
      const urls = item.count ? await groupImages() : [];
      const posters = await prepareGroupPosters(urls, options.fetchImage, signal);
      const background = await groupBackground(posters);
      const png = renderPng(await renderGroupCard(username, item.name, item.count, posters, background));
      // Provjeri i zamjene unutar iste grupe.
      const [refreshed, current] = await Promise.all([
        loadPublic(username, 'groups', { page: item.page }),
        posters.length ? groupImages() : [],
      ]);
      if (posters.length && urls.some((url, i) => url !== current[i])) return fail(404, 'Grupa nije dostupna.');
      if (!refreshed?.items.some(row => row.id === group && row.name === item.name && row.game_count === item.count)) return fail(404, 'Grupa nije dostupna.');
      return png;
    }
    if (compare) {
      if (!other || header.username !== username || other.username !== compare || !['library', 'all'].includes(header.share_scope) || !['library', 'all'].includes(other.share_scope)) return fail(404, 'Usporedba nije dostupna.');
      if (options.metadata) return { status: 200, headers, body: JSON.stringify({ left: username, right: compare }) };
      const render = options.renderComparison || require('./card-renderer/_renderCard.cjs').renderComparisonCard;
      const svg = await render(username, compare);
      const png = renderPng(svg);
      const refreshed = await Promise.all([loadPublic(), loadPublic(compare)]);
      if (refreshed.some((item, index) => !item || item.username !== [username, compare][index] || !['library', 'all'].includes(item.share_scope))) return fail(404, 'Usporedba nije dostupna.');
      return png;
    }
    if (options.metadata) return { status: 200, headers, body: JSON.stringify({ name: header.name, username: header.username }) };
    let avatar = '';
    if (header.avatar_url) {
      try {
        const result = await avatarImage(header.avatar_url, options.fetchImage);
        if (result.status === 200) avatar = result.data.image;
      } catch { /* Nedostupnu sliku zamjenjuju inicijali. */ }
    }
    const render = options.render || require('./card-renderer/_renderCard.cjs').renderLibraryCard;
    const svg = await render(header, avatar);
    const png = renderPng(svg);
    // Provjera nakon sporijeg renderiranja slike.
    if (!await loadPublic()) return fail(404, 'Zbirka nije dostupna.');
    return png;
  } catch { return fail(503, 'Kartica trenutačno nije dostupna.'); }
}
module.exports = { libraryCard };
