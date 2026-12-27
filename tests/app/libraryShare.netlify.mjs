import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { open, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const artifacts = await mkdtemp(join(tmpdir(), 'gamenote-share-netlify-'));
const log = await open(join(artifacts, 'netlify.log'), 'w');
const group = '00000000-0000-4000-8000-0123456789ab';
let active = true;
let child;
const fixture = createServer(async (req, res) => {
  res.setHeader('content-type', 'application/json');
  let raw = '';
  for await (const chunk of req) raw += chunk;
  const username = raw ? JSON.parse(raw).p_username : 'fixture-player';
  if (active && raw && JSON.parse(raw).p_section === 'games') return res.end(JSON.stringify({ items: [], total: 0 }));
  if (active && raw && JSON.parse(raw).p_section === 'groups') {
    return res.end(JSON.stringify({ items: [{ id: group, name: 'Forza & Friends', game_count: 6 }], total: 1 }));
  }
  res.end(JSON.stringify(active ? { username, name: 'Testni igrač', created_at: '2025-01-01', avatar_url: '', share_scope: 'library', card: { hours: 25, total: 3, completed: 1, playing: 1, favoriteGame: { title: 'Test igra', play_time: 25 }, favoriteGenre: { name: 'RPG' } } } : null));
});
await new Promise(resolve => fixture.listen(0, '127.0.0.1', resolve));
const fixtureUrl = `http://127.0.0.1:${fixture.address().port}`;
const probe = createServer();
await new Promise(resolve => probe.listen(0, '127.0.0.1', resolve));
const targetPort = probe.address().port;
await new Promise(resolve => probe.close(resolve));
const origin = 'http://localhost:8891';
try {
  child = spawn(process.execPath, ['node_modules/netlify-cli/bin/run.js', 'dev', '--offline', '--port', '8891', '--no-open', '--command', `npm run dev -- --port ${targetPort} --strictPort`, '--target-port', String(targetPort)], {
    env: { ...process.env, VITE_SUPABASE_URL: fixtureUrl, VITE_SUPABASE_ANON_KEY: 'fixture-public-key' },
    stdio: ['ignore', log.fd, log.fd], detached: true,
  });
  const deadline = Date.now() + 90000;
  let ready = false;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`Netlify je završio: ${child.exitCode}; log: ${artifacts}`);
    try {
      const response = await fetch(`${origin}/.netlify/functions/library-card?username=fixture-player`, { signal: AbortSignal.timeout(2000) });
      if (response.status === 200 && response.headers.get('content-type')?.includes('image/png')) { ready = true; break; }
    } catch { /* Poslužitelj se još priprema. */ }
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  assert.ok(ready, `Netlify nije spreman; log: ${artifacts}`);
  const page = await fetch(`${origin}/fixture-player`, { redirect: 'manual', headers: { 'user-agent': 'Twitterbot', accept: 'text/html' } });
  const html = await page.text();
  assert.equal(page.status, 200);
  assert.match(html, /Gamenote · Testni igrač/);
  assert.match(html, /library-card\?username=fixture-player/);
  const botPage = await fetch(`${origin}/fixture-player`);
  assert.match(await botPage.text(), /Gamenote · Testni igrač/);
  const groupPage = await fetch(`${origin}/fixture-player?tab=groups&group=${group}`, { headers: { 'user-agent': 'Twitterbot' } });
  const groupHtml = await groupPage.text();
  assert.ok(groupHtml.includes('Gamenote · Forza &amp; Friends'));
  assert.ok(groupHtml.includes(`library-card?username=fixture-player&amp;group=${group}`));
  assert.ok(groupHtml.includes(`fixture-player?tab=groups&amp;group=${group}`));
  const comparisonPage = await fetch(`${origin}/compare/fixture-player/fixture-opponent`, { headers: { 'user-agent': 'Twitterbot' } });
  assert.equal(comparisonPage.status, 200);
  assert.match(await comparisonPage.text(), /Gamenote: fixture-player vs fixture-opponent/);
  const comparisonPng = await fetch(`${origin}/.netlify/functions/library-card?username=fixture-player&compare=fixture-opponent`);
  assert.equal(comparisonPng.status, 200);
  const comparisonBytes = Buffer.from(await comparisonPng.arrayBuffer());
  assert.equal(comparisonBytes.readUInt32BE(20), 630);
  const groupImage = `${origin}/.netlify/functions/library-card?username=fixture-player&group=${group}`;
  const groupPreview = await fetch(groupImage);
  assert.equal(groupPreview.status, 200);
  assert.equal(groupPreview.headers.get('content-type'), 'image/png');
  active = false;
  assert.equal((await fetch(groupImage)).status, 404);
  const hiddenGroup = await fetch(`${origin}/fixture-player?tab=groups&group=${group}`, { headers: { 'user-agent': 'Twitterbot' } });
  assert.doesNotMatch(await hiddenGroup.text(), /Forza|library-card\?username/);
  const card = await fetch(`${origin}/.netlify/functions/library-card?username=fixture-player`);
  assert.equal(card.status, 404);
  const hidden = await fetch(`${origin}/fixture-player`);
  // Netlify Dev zamjenjuje SPA 404 odgovor.
  assert.ok([200, 404].includes(hidden.status));
  assert.doesNotMatch(await hidden.text(), /Gamenote · Testni igrač|library-card\?username/);
  const hiddenComparison = await fetch(`${origin}/compare/fixture-player/fixture-opponent`);
  assert.doesNotMatch(await hiddenComparison.text(), /<title>Gamenote: fixture-player vs fixture-opponent/);
  assert.equal((await fetch(`${origin}/.netlify/functions/library-card?username=fixture-player&compare=fixture-opponent`)).status, 404);
  console.log(`✓ Netlify: pravi PNG endpoint, Edge OG i opoziv dijeljenja; log: ${artifacts}`);
} finally {
  if (child?.pid) { try { process.kill(-child.pid, 'SIGTERM'); } catch { /* Proces je već završio. */ } }
  await new Promise(resolve => fixture.close(resolve));
  await log.close();
}
