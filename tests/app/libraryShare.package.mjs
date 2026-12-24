import assert from 'node:assert/strict';
import { zipFunction } from '@netlify/zip-it-and-ship-it';
import { createRequire } from 'node:module';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const require = createRequire(import.meta.url);
const artifacts = await mkdtemp(join(tmpdir(), 'gamenote-share-package-'));
const result = await zipFunction('netlify/functions/library-card.js', artifacts, {
  basePath: process.cwd(), archiveFormat: 'none',
  config: { 'library-card': { nodeBundler: 'esbuild', externalNodeModules: ['@resvg/resvg-js'], includedFiles: ['netlify/functions/lib/fonts/**', 'netlify/functions/lib/card-renderer/**'] } },
});
const previousCwd = process.cwd();
const previousFetch = globalThis.fetch;
const previousUrl = process.env.VITE_SUPABASE_URL;
const previousKey = process.env.VITE_SUPABASE_ANON_KEY;
try {
  process.chdir(result.path);
  process.env.VITE_SUPABASE_URL = 'https://fixture.test';
  process.env.VITE_SUPABASE_ANON_KEY = 'fixture-public-key';
  globalThis.fetch = async (url, init) => Response.json({ name: 'Testni igrač', username: JSON.parse(init.body).p_username, share_scope: 'all', created_at: '2025-01-01', card: { hours: 25, total: 3, completed: 1, playing: 1, favoriteGame: { title: 'Test igra', play_time: 25 }, favoriteGenre: { name: 'RPG' } } });
  const { handler } = require(join(result.path, 'netlify/functions/library-card.js'));
  const response = await handler({ httpMethod: 'GET', queryStringParameters: { username: 'fixture-player' }, headers: {} });
  assert.equal(response.statusCode, 200);
  const png = Buffer.from(response.body, 'base64');
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 750);
  assert.ok(png.length > 25000, 'PNG mora sadržavati tekst i karticu.');
  await writeFile(join(artifacts, 'card.png'), png);
  const group = '00000000-0000-4000-8000-0123456789ab';
  const original = globalThis.fetch;
  globalThis.fetch = async (url, init) => JSON.parse(init.body).p_section === 'groups'
    ? Response.json({ items: [{ id: group, name: 'Forza & Friends', game_count: 6 }], total: 1 })
    : original(url, init);
  const groupCard = await handler({ httpMethod: 'GET', queryStringParameters: { username: 'fixture-player', group }, headers: {} });
  assert.equal(groupCard.statusCode, 200);
  const groupPng = Buffer.from(groupCard.body, 'base64');
  assert.equal(groupPng.readUInt32BE(16), 1200);
  assert.equal(groupPng.readUInt32BE(20), 630);
  await writeFile(join(artifacts, 'group.png'), groupPng);
  globalThis.fetch = original;
  const comparison = await handler({ httpMethod: 'GET', queryStringParameters: { username: 'fixture-player', compare: 'fixture-opponent' }, headers: {} });
  assert.equal(comparison.statusCode, 200);
  const comparisonPng = Buffer.from(comparison.body, 'base64');
  assert.equal(comparisonPng.readUInt32BE(16), 1200);
  assert.equal(comparisonPng.readUInt32BE(20), 630);
  assert.ok(comparisonPng.length > 18000, 'Usporedba sadrži usernameove i logotipe.');
  await writeFile(join(artifacts, 'comparison.png'), comparisonPng);
  const longComparison = await handler({ httpMethod: 'GET', queryStringParameters: { username: 'a'.repeat(30), compare: 'b'.repeat(30) }, headers: {} });
  assert.equal(longComparison.statusCode, 200);
  await writeFile(join(artifacts, 'comparison-long.png'), Buffer.from(longComparison.body, 'base64'));
  console.log(`✓ Zapakirana funkcija: native modul, SVG, fontovi i PNG; datoteke: ${artifacts}`);
} finally {
  process.chdir(previousCwd);
  globalThis.fetch = previousFetch;
  if (previousUrl === undefined) delete process.env.VITE_SUPABASE_URL; else process.env.VITE_SUPABASE_URL = previousUrl;
  if (previousKey === undefined) delete process.env.VITE_SUPABASE_ANON_KEY; else process.env.VITE_SUPABASE_ANON_KEY = previousKey;
}
