import test from 'node:test';
import assert from 'node:assert/strict';
import { activeRecapYear, recapDismissalKey, recapHue, recapSlug, recapSurprises } from '../../src/services/recap.js';

test('Recap prati ponoć u Zagrebu i izdanje prethodne godine 1. siječnja', () => {
  for (const [instant, year] of [
    ['2026-12-14T22:59:59.999Z', null],
    ['2026-12-14T23:00:00.000Z', 2026],
    ['2026-12-31T22:59:59.999Z', 2026],
    ['2026-12-31T23:00:00.000Z', 2026],
    ['2027-01-01T22:59:59.999Z', 2026],
    ['2027-01-01T23:00:00.000Z', null],
    ['2027-12-14T23:00:00.000Z', 2027],
  ]) assert.equal(activeRecapYear(new Date(instant)), year, instant);
});

test('Recap koristi boju izdanja, kanonski slug i zatvaranje po računu', () => {
  assert.equal(recapHue(2026), 205);
  assert.notEqual(recapHue(2026), recapHue(2027));
  assert.equal(recapSlug({ username: 'igrac' }), 'igrac');
  assert.equal(recapSlug({ username: null }), 'me');
  assert.notEqual(recapDismissalKey('a', 2026), recapDismissalKey('b', 2026));
  assert.notEqual(recapDismissalKey('a', 2026), recapDismissalKey('a', 2027));
});

test('Recap bira različite igre i vrste iznenađenja', () => {
  const oldest = { id: 'a', kind: 'oldSave', apiId: '123', catalogId: 'catalog-123' };
  const duplicate = { id: 'b', kind: 'oldSave' };
  const gem = { id: 'a', kind: 'gem' };
  const journey = { id: 'c', kind: 'journey' };
  assert.deepEqual(recapSurprises([oldest, duplicate, gem, journey]), [oldest, journey]);
  assert.deepEqual(recapSurprises([oldest, gem]), [oldest]);
  const pcGem = { id: 'pc', kind: 'gem', apiId: oldest.apiId };
  const ps4Gem = { id: 'ps4', kind: 'gem', catalogId: oldest.catalogId };
  assert.deepEqual(recapSurprises([oldest, pcGem, ps4Gem, journey]), [oldest, journey]);
});

test('Recap RPC provjerava sezonu, vlasništvo, ovlasti i agregate u izoliranoj bazi', {
  skip: process.env.GITHUB_ACTIONS !== 'true' && !process.env.RECAP_POSTGRES_BIN && !process.env.PGLITE_MODULE
    ? 'Za lokalni SQL test postavi RECAP_POSTGRES_BIN ili PGLITE_MODULE.'
    : false,
}, async () => {
  await import('./recap.database.mjs');
});
