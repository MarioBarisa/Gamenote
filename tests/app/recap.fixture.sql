set timezone = 'America/Los_Angeles';

create role anon;
create role authenticated;
create role service_role;
create schema auth;
create table auth.users (id uuid primary key, created_at timestamptz not null);

create function auth.uid() returns uuid language sql stable as $uid$
  select nullif(current_setting('fixture.recap_user', true), '')::uuid
$uid$;

create function public.get_year_in_review(p_mode text)
returns jsonb language sql as $$ select '{"version": 1, "available": false}'::jsonb $$;

create table public.games (
  id uuid primary key,
  user_id uuid not null,
  title text not null,
  image_url text,
  background_image text,
  created_at timestamptz,
  start_date timestamp,
  end_date timestamp,
  status text,
  genre text,
  platform text,
  rating smallint,
  metacritic_score smallint,
  release_date date,
  game_api_id text,
  catalog_id uuid,
  progress_mode text,
  progress_value integer,
  progress_total integer,
  play_time integer
);

alter table public.games enable row level security;
grant select on public.games to authenticated;
grant usage on schema auth to authenticated;
create policy own_games on public.games for select to authenticated using (auth.uid() = user_id);

insert into auth.users values
  ('00000000-0000-0000-0000-000000000001', '2026-09-14T22:00:00Z'),
  ('00000000-0000-0000-0000-000000000002', '2026-09-15T22:00:00Z'),
  ('00000000-0000-0000-0000-000000000003', '2025-01-01T00:00:00Z'),
  ('00000000-0000-0000-0000-000000000004', '2025-01-01T00:00:00Z');

insert into public.games
  (id, user_id, title, created_at, start_date, end_date, status, platform, genre, rating,
    game_api_id, release_date, metacritic_score, progress_mode, progress_value, progress_total, play_time)
values
  ('00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000001', 'Old Hollow',
    '2025-01-01T00:00:00Z', '2025-10-10', '2026-02-02', 'completed', 'PS5',
    'Role-playing (RPG)', 5, '123', '2002-04-20', null, null, null, null, 30),
  ('00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'Old Hollow PC',
    '2026-01-01T00:00:00Z', '2026-02-02', null, 'playing', 'steam',
    'RPG; Action; RPG', 4, '123', null, null, null, null, null, 180),
  ('00000000-0000-0000-0000-000000000013', '00000000-0000-0000-0000-000000000001', 'Gem',
    '2026-06-01T00:00:00Z', '2026-08-03', '2026-08-03', 'completed', 'PC (Microsoft Windows)',
    'Action, role playing', 5, '234', null, 74, 'achievements_steam', 100, 100, null),
  ('00000000-0000-0000-0000-000000000014', '00000000-0000-0000-0000-000000000001', 'Expedition',
    '2026-10-01T00:00:00Z', '2026-10-01', '2026-12-14 23:59:59', 'completed', 'Switch',
    'Puzzle', 5, null, null, null, null, null, null, 65),
  ('00000000-0000-0000-0000-000000000015', '00000000-0000-0000-0000-000000000001', 'Date reversed',
    '2026-12-03T00:00:00Z', '2026-12-03', '2026-12-01', 'completed', 'Nintendo Switch',
    null, null, null, null, null, null, null, null, null),
  ('00000000-0000-0000-0000-000000000016', '00000000-0000-0000-0000-000000000001', 'Undated import',
    '2026-12-14T22:59:59Z', null, null, 'backlog', 'PC',
    null, 5, null, null, null, 'achievements_steam', 999, 1000, 1000),
  ('00000000-0000-0000-0000-000000000017', '00000000-0000-0000-0000-000000000001', 'After cutoff',
    '2026-12-14T23:00:00Z', '2026-12-15', '2026-12-15', 'completed', 'PC',
    null, 5, null, null, null, 'achievements_steam', 999, 1000, 1000),
  ('00000000-0000-0000-0000-000000000018', '00000000-0000-0000-0000-000000000001', 'Not finished',
    '2025-01-01T00:00:00Z', '2026-11-05', '2026-11-06', 'playing', 'PC',
    null, null, null, null, null, null, null, null, null),
  ('00000000-0000-0000-0000-000000000019', '00000000-0000-0000-0000-000000000002', 'Other private game',
    '2026-11-01T00:00:00Z', '2026-11-03', '2026-11-03', 'completed', 'PS4',
    null, 5, null, null, null, null, null, null, null),
  ('00000000-0000-0000-0000-000000000020', '00000000-0000-0000-0000-000000000004', 'Only addition',
    '2025-12-31T23:00:00Z', null, null, 'backlog', 'PC',
    null, null, null, null, null, null, null, null, null),
  ('00000000-0000-0000-0000-000000000021', '00000000-0000-0000-0000-000000000001', 'Last year champion',
    '2025-10-01T00:00:00Z', '2025-10-02', '2025-11-02', 'completed', 'PC',
    'RPG', 5, null, null, null, 'achievements_steam', 999, 1000, 1000);
