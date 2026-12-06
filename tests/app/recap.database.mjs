import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const [fixture, migration, assertions] = await Promise.all([
  readFile(new URL('./recap.fixture.sql', import.meta.url), 'utf8'),
  readFile(new URL('../../supabase/sql/get_gamenote_recap.sql', import.meta.url), 'utf8'),
  readFile(new URL('./recap.assertions.sql', import.meta.url), 'utf8'),
]);
const clock = 'statement_timestamp()';
assert.equal(migration.split(clock).length, 2, 'Očekivan je jedan serverski sat za Recap');
const statements = [
  fixture,
  migration.replace(clock, "current_setting('fixture.recap_now')::timestamptz"),
  assertions,
];

function postgresBin() {
  if (process.env.RECAP_POSTGRES_BIN) return process.env.RECAP_POSTGRES_BIN;
  const root = '/usr/lib/postgresql';
  const versions = existsSync(root) ? readdirSync(root) : [];
  for (const version of versions.filter(name => /^\d+$/.test(name)).sort((a, b) => Number(b) - Number(a))) {
    const bin = join(root, version, 'bin');
    if (['initdb', 'pg_ctl', 'psql'].every(name => existsSync(join(bin, name)))) return bin;
  }
  throw new Error('PostgreSQL alati nisu pronađeni. Postavi RECAP_POSTGRES_BIN na mapu s initdb, pg_ctl i psql.');
}

function testWithPostgres() {
  const bin = postgresBin();
  const directory = mkdtempSync('/tmp/gamenote-recap-');
  const data = join(directory, 'data');
  const username = 'recap_fixture';
  const port = '5432';
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('PG')));
  const run = (name, args, input) => execFileSync(join(bin, name), args, { env, input, encoding: 'utf8', timeout: 20000 });

  try {
    run('initdb', ['-D', data, '--no-locale', '--encoding=UTF8', '--auth=trust', '--username', username]);
    // Socket pripada samo ovom testu.
    run('pg_ctl', ['-D', data, '-l', join(directory, 'server.log'), '-o', `-h '' -k ${directory} -p ${port}`, '-w', '-t', '10', 'start']);
    run('psql', ['-X', '-q', '-w', '-h', directory, '-p', port, '-U', username, '-d', 'postgres',
      '-v', 'ON_ERROR_STOP=1', '-f', '-'], statements.join('\n'));
  } finally {
    try {
      if (existsSync(join(data, 'postmaster.pid'))) run('pg_ctl', ['-D', data, '-m', 'fast', '-w', '-t', '10', 'stop']);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }
}

if (process.env.GITHUB_ACTIONS === 'true' || process.env.RECAP_POSTGRES_BIN) {
  testWithPostgres();
} else {
  const { PGlite } = await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
  const db = new PGlite();
  try {
    for (const statement of statements) await db.exec(statement);
  } finally {
    await db.close();
  }
}

console.log('✓ Recap SQL: granice, dob računa, zasebni vlasnici, agregati, iznenađenja i efektivne ovlasti');
