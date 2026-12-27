import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const { PGlite } = await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const db = new PGlite();
const id = n => '00000000-0000-0000-0000-' + String(n).padStart(12, '0');
const rpc = async (action, options = {}, actor = 1, session = actor) =>
  (await db.query('select public.gamenote_admin_request($1,$2,$3,$4) as result',
    [id(actor), id(session), action, JSON.stringify(options)])).rows[0].result;
const forbidden = promise => assert.rejects(promise, { code: '42501' });
const target = { target: id(3) };

try {
  for (const path of ['./admin.fixture.sql', '../../supabase/sql/admin_dashboard.sql']) {
    await db.exec(await readFile(new URL(path, import.meta.url), 'utf8'));
  }
  const seed = `
    insert into gamenote_admin.members (user_id, role)
    select u.id, 'owner'
    from auth.users u
    where u.id = $1::uuid
      and u.email_confirmed_at is not null and u.deleted_at is null
      and (u.banned_until is null or u.banned_until <= now())
      and exists (
        select 1 from auth.mfa_factors f
        where f.user_id = u.id and f.factor_type = 'totp' and f.status = 'verified'
      )
      and not exists (select 1 from gamenote_admin.members where role = 'owner')
    returning role;
  `;
  assert.equal((await db.query(seed, [id(5)])).rows.length, 0);
  assert.deepEqual((await db.query(seed, [id(1)])).rows, [{ role: 'owner' }]);
  assert.equal((await db.query(seed, [id(2)])).rows.length, 0);
  await db.query("insert into gamenote_admin.members values ($1,'admin')", [id(2)]);
  await assert.rejects(db.query("insert into gamenote_admin.members values ($1,'owner')", [id(3)]), { code: '23505' });
  for (const role of ['anon', 'authenticated', 'service_role']) {
    await db.exec('set role ' + role);
    await forbidden(db.exec('select * from gamenote_admin.members'));
    await forbidden(db.exec('select gamenote_admin.overview(current_date)'));
    if (role !== 'service_role') await forbidden(rpc('overview'));
    await db.exec('reset role');
  }
  await db.exec('set role service_role');
  await forbidden(rpc('overview', {}, 3));
  await forbidden(rpc('overview', {}, 1, 2));
  await forbidden(rpc('unknown'));
  const overview = await rpc('overview', { days: 7 });
  assert.equal(overview.series.length, 7);
  assert.equal(overview.users, 23);
  assert.equal(overview.active, 2);
  assert.equal(overview.sessions, 5);
  assert.equal(overview.sessionUsers, 4);
  assert.equal(overview.signedIn, 4);
  assert.equal(overview.series.at(-1).active, 1);
  assert.equal(overview.series.at(-1).sessions, 4);
  assert.equal(overview.registered, overview.series.reduce((n, d) => n + d.registrations, 0));
  assert.equal(overview.statuses.completed, 1);
  assert.equal(overview.shared, 1);
  const database = await rpc('database');
  assert.equal(database.slow, null);
  assert.ok(database.databaseBytes > 0 && database.tables.some(t => t.name === 'public.games'));
  await db.exec(`reset role;
    create view extensions.pg_stat_statements as
      select oid as dbid, n as queryid, n as calls, 'sensitive-query' as query,
        n * 25 as mean_exec_time, n * 100 as max_exec_time
      from pg_database, generate_series(1,5) n where datname = current_database();
    set role service_role`);
  assert.deepEqual((await rpc('database')).slow, [
    { id: '5', calls: 5, mean: 125, peak: 500 },
    { id: '4', calls: 4, mean: 100, peak: 400 },
  ]);
  assert.equal((await rpc('users')).accounts.length, 20);
  assert.equal((await rpc('users', { page: 1 })).accounts.length, 3);
  assert.equal((await rpc('users', { search: '%' })).total, 0);
  assert.equal((await rpc('users', { filter: 'pending' })).total, 1);
  assert.equal((await rpc('users', { filter: 'sessions' })).total, 4);
  const users = await rpc('users', { search: 'TEST123' });
  assert.equal(users.accounts[0].sessions, 2);
  const detail = await rpc('account', { ...target, days: 7 });
  assert.equal(detail.starts, 1);
  assert.equal(detail.games, 2);
  assert.ok(detail.bytes > 0);
  assert.doesNotMatch(JSON.stringify([users, overview, detail, database]), /private-note|private-metadata/);
  assert.equal((await rpc('admins')).total, 2);
  for (const action of ['delete','reset','ban','unban','grant']) {
    await forbidden(rpc(action, { target: id(1) }, 2));
    await forbidden(rpc(action, { target: id(2) }));
    await forbidden(rpc(action, { target: id(1) }));
  }
  await forbidden(rpc('grant', target, 2));
  await forbidden(rpc('revoke', { target: id(1) }, 2));
  assert.equal((await rpc('grant', { target: id(5) })).error, 'ineligible');
  assert.equal((await rpc('grant', target)).done, true);
  assert.equal((await rpc('access', {}, 3)).role, 'admin');
  await forbidden(rpc('delete', { ...target, confirmation: 'account3@example.test' }));
  assert.equal((await rpc('revoke', target)).done, true);
  await forbidden(rpc('access', {}, 3));
  assert.equal((await rpc('reset', target)).email, 'account3@example.test');
  assert.equal((await rpc('ban', { ...target, hours: 24 }, 2)).done, true);
  assert.equal((await rpc('users', { filter: 'banned' })).total, 1);
  assert.equal((await rpc('reset', target)).error, 'ineligible');
  assert.equal((await rpc('unban', target)).done, true);
  assert.equal((await rpc('delete', { ...target, confirmation: 'wrong' })).error, 'changed');
  const deletion = { ...target, confirmation: 'account3@example.test' };
  await assert.rejects(rpc('delete', deletion, 2), { code: '23503' });
  assert.equal((await rpc('account', target)).games, 2);
  await db.exec('reset role; delete from public.restrict_delete; set role service_role');
  assert.equal((await rpc('delete', deletion, 2)).done, true);
  assert.equal((await rpc('account', target)).error, 'changed');
  assert.equal((await rpc('overview')).games, 1);
  await db.exec("reset role; update auth.sessions set aal='aal1'; set role service_role");
  await forbidden(rpc('access'));
  await db.exec("reset role; update auth.sessions set aal='aal2'; delete from auth.mfa_factors; set role service_role");
  await forbidden(rpc('access'));
  console.log('✓ Admin SQL: ovlasti, sesije, izolacija, agregati, radnje i rollback');
} finally {
  await db.close();
}
