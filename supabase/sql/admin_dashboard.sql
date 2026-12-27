-- Samostalna migracija, bez početnih ovlasti.
begin;
set local lock_timeout = '3s';

create schema gamenote_admin;
revoke all on schema gamenote_admin from public, anon, authenticated, service_role;

create table gamenote_admin.members (
  user_id uuid primary key references auth.users(id) on delete restrict,
  role text not null check (role in ('owner', 'admin')),
  granted_at timestamptz not null default now()
);
create unique index members_one_owner on gamenote_admin.members (role) where role = 'owner';
alter table gamenote_admin.members enable row level security;
revoke all on gamenote_admin.members from public, anon, authenticated, service_role;

-- Sesije nisu pokazatelj prisutnosti.
create view gamenote_admin.sessions as
select s.user_id, s.created_at
from auth.sessions s
join auth.users u on u.id = s.user_id
where (s.not_after is null or s.not_after > now())
  and u.deleted_at is null and (u.banned_until is null or u.banned_until <= now());
revoke all on gamenote_admin.sessions from public, anon, authenticated, service_role;

create function gamenote_admin.overview(since_date date)
returns jsonb language sql stable set search_path = '' set timezone = 'UTC' as $$
  with activity as (
    select user_id, created_at as happened from public.games where created_at between since_date and now()
    union all
    select user_id, updated_at from public.games where updated_at between since_date and now()
    union all
    select user_id, created_at from public.groups where created_at between since_date and now()
  ), daily as (
    select happened::date as day, count(distinct user_id) as active from activity group by 1
  ), signups as (
    select created_at::date as day, count(*) as registrations from auth.users
    where deleted_at is null and created_at between since_date and now() group by 1
  ), starts as (
    select created_at::date as day, count(*) as sessions from gamenote_admin.sessions
    where created_at between since_date and now() group by 1
  ), series as (
    select day::date, coalesce(registrations, 0) as registrations, coalesce(active, 0) as active,
      coalesce(sessions, 0) as sessions
    from generate_series(since_date, current_date, interval '1 day') days(day)
    left join signups using(day) left join daily using(day) left join starts using(day)
  )
  select jsonb_build_object(
    'users', (select count(*) from auth.users where deleted_at is null),
    'registered', (select count(*) from auth.users where deleted_at is null and created_at between since_date and now()),
    'signedIn', (select count(*) from auth.users where deleted_at is null and last_sign_in_at between since_date and now()),
    'active', (select count(distinct user_id) from activity),
    'sessions', (select count(*) from gamenote_admin.sessions),
    'sessionUsers', (select count(distinct user_id) from gamenote_admin.sessions),
    'games', (select count(*) from public.games),
    'groups', (select count(*) from public.groups),
    'catalog', (select count(*) from public.game_catalog),
    'shared', (select count(*) from public.library_shares where share_scope in ('library', 'all')),
    'statuses', (select coalesce(jsonb_object_agg(status, n), '{}') from (
      select status, count(*) as n from public.games
      where status = any(array['backlog','playing','completed','paused','dropped','wishlist']) group by status
    ) counts),
    'series', (select jsonb_agg(series order by day) from series)
  )
$$;

create function gamenote_admin.database_stats()
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'databaseBytes', pg_database_size(current_database()),
    'maxConnections', current_setting('max_connections')::int,
    'connections', count(*),
    'busy', count(*) filter (where state = 'active' and pid <> pg_backend_pid()),
    'waiting', count(*) filter (where wait_event_type = 'Lock'),
    'longRunning', count(*) filter (where state = 'active' and query_start < now() - interval '30 seconds'
      and pid <> pg_backend_pid())
  ) from pg_stat_activity where backend_type = 'client backend'
$$;

create function gamenote_admin.diagnostics()
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  slow jsonb;
begin
  -- Bez SQL teksta i parametara.
  if to_regclass('extensions.pg_stat_statements') is not null then
    begin
      select coalesce(jsonb_agg(q), '[]') into slow from (
        select queryid::text as id, calls, round(mean_exec_time::numeric, 2) as mean,
          round(max_exec_time::numeric, 2) as peak
        from extensions.pg_stat_statements
        where dbid = (select oid from pg_database where datname = current_database())
          and queryid is not null and calls >= 3 and mean_exec_time >= 100
        order by mean_exec_time desc limit 8
      ) q;
    exception when insufficient_privilege or undefined_table or undefined_column or object_not_in_prerequisite_state then
      slow := null;
    end;
  end if;
  return jsonb_build_object(
    'slow', slow,
    'tables', (select coalesce(jsonb_agg(t order by bytes desc), '[]') from (
      select schemaname || '.' || relname as name, n_live_tup as estimate,
        pg_total_relation_size(relid) as bytes, pg_indexes_size(relid) as indexes
      from pg_stat_user_tables where schemaname in ('public', 'auth', 'storage', 'gamenote_admin')
    ) t),
    'stats', (select jsonb_build_object('hits', blks_hit, 'reads', blks_read,
      'commits', xact_commit, 'rollbacks', xact_rollback, 'deadlocks', deadlocks, 'reset', stats_reset)
      from pg_stat_database where datname = current_database())
  );
end
$$;

create function gamenote_admin.accounts(options jsonb, members_only boolean)
returns jsonb language sql stable set search_path = '' as $$
  with candidates as (
    select u.id, u.email, left(u.raw_user_meta_data->>'name', 80) as name, l.username,
      u.created_at as registered, u.last_sign_in_at as "lastSignIn", u.email_confirmed_at is not null as confirmed,
      case when u.banned_until > now() then u.banned_until end as "bannedUntil", m.role, m.granted_at as "grantedAt"
    from auth.users u
    left join public.library_shares l on l.user_id = u.id
    left join gamenote_admin.members m on m.user_id = u.id
    where u.deleted_at is null and (not members_only or m.user_id is not null)
  ), matches as (
    select * from candidates c
    where (coalesce(options->>'search','') = '' or
      strpos(lower(concat_ws(' ', c.email, c.name, c.username, c.id)), lower(options->>'search')) > 0)
    and case options->>'filter'
      when 'banned' then c."bannedUntil" is not null
      when 'pending' then not c.confirmed
      when 'sessions' then exists(select 1 from gamenote_admin.sessions s where s.user_id = c.id)
      else true end
  ), page as (
    select * from matches order by registered desc, id
    limit 20 offset (coalesce((options->>'page')::int, 0) * 20)
  ), results as (
    select p.*, (select count(*) from gamenote_admin.sessions s where s.user_id = p.id) as sessions,
      exists(select 1 from auth.mfa_factors f where f.user_id = p.id and f.factor_type = 'totp' and f.status = 'verified') as mfa
    from page p
  )
  select jsonb_build_object('total', (select count(*) from matches),
    'accounts', (select coalesce(jsonb_agg(results order by registered desc, id), '[]') from results))
$$;

create function gamenote_admin.account_details(target uuid, since_date date)
returns jsonb language sql stable set search_path = '' set timezone = 'UTC' as $$
  with games as (
    select count(*) as n, sum(pg_column_size(g)) as bytes,
      max(greatest(g.created_at,g.updated_at)) as latest,
      count(*) filter (where g.created_at between since_date and now()) as added
    from public.games g where user_id = target
  ), collections as (
    select count(*) as n, sum(pg_column_size(c)) as bytes, max(c.created_at) as latest
    from public.groups c where user_id = target
  )
  select jsonb_build_object(
    'games', games.n, 'groups', collections.n, 'added', games.added,
    'lastChange', greatest(games.latest, collections.latest),
    'bytes', coalesce(games.bytes,0) + coalesce(collections.bytes,0) +
      coalesce((select sum(pg_column_size(l)) from public.game_groups l where user_id = target), 0),
    'starts', (select count(*) from gamenote_admin.sessions where user_id = target and created_at between since_date and now()),
    'lastStart', (select max(created_at) from gamenote_admin.sessions where user_id = target)
  ) from games, collections where exists(select 1 from auth.users where id = target and deleted_at is null)
$$;
-- Zaključavanje sprječava istovremenu dodjelu i brisanje.
create function gamenote_admin.manage(actor uuid, actor_role text, action text, target uuid, options jsonb)
returns jsonb language plpgsql set search_path = '' as $$
declare
  account record;
  target_role text;
begin
  if actor = target or target is null or (action in ('grant','revoke') and actor_role <> 'owner') then
    raise insufficient_privilege;
  end if;
  select email, email_confirmed_at, banned_until into account
    from auth.users where id = target and deleted_at is null for update;
  if not found then return jsonb_build_object('error', 'changed'); end if;
  select role into target_role from gamenote_admin.members where user_id = target;
  if action = 'revoke' then
    if target_role is distinct from 'admin' then raise insufficient_privilege; end if;
    delete from gamenote_admin.members where user_id = target and role = 'admin';
  elsif target_role is not null then
    raise insufficient_privilege;
  elsif action = 'grant' then
    if account.email_confirmed_at is null or account.banned_until > now() or not exists(
      select 1 from auth.mfa_factors where user_id = target and status = 'verified' and factor_type = 'totp'
    ) then return jsonb_build_object('error', 'ineligible'); end if;
    insert into gamenote_admin.members(user_id, role) values (target, 'admin');
  elsif action = 'reset' then
    if account.email_confirmed_at is null or nullif(account.email, '') is null or account.banned_until > now()
      then return jsonb_build_object('error', 'ineligible'); end if;
    return jsonb_build_object('email', account.email);
  elsif action = 'ban' then
    if account.banned_until > now() or (options->>'hours') is null or options->>'hours' not in ('24','168','720')
      then return jsonb_build_object('error', 'changed'); end if;
    update auth.users set banned_until = now() + make_interval(hours => (options->>'hours')::int) where id = target;
  elsif action = 'unban' then
    if account.banned_until is null or account.banned_until <= now()
      then return jsonb_build_object('error', 'changed'); end if;
    update auth.users set banned_until = null where id = target;
  elsif action = 'delete' then
    if nullif(account.email,'') is null or (options->>'confirmation') is distinct from account.email
      then return jsonb_build_object('error', 'changed'); end if;
    -- Isti redoslijed kao delete_user_account.
    delete from public.game_groups where user_id = target;
    delete from public.groups where user_id = target;
    delete from public.games where user_id = target;
    delete from public.follows where follower_id = target or following_id = target;
    delete from auth.users where id = target;
    if not found then raise exception 'account_changed'; end if;
  else
    raise insufficient_privilege;
  end if;
  return jsonb_build_object('done', true);
end
$$;

revoke all on all functions in schema gamenote_admin from public, anon, authenticated, service_role;

-- Samo server prosljeđuje provjereni identitet.
create function public.gamenote_admin_request(p_actor uuid, p_session uuid, p_action text, p_options jsonb)
returns jsonb language plpgsql security definer set search_path = '' set timezone = 'UTC' as $$
declare
  actor_role text;
  period_days int := coalesce((p_options->>'days')::int, 30);
  since_date date;
  target uuid := (p_options->>'target')::uuid;
  result jsonb;
begin
  select m.role into actor_role from gamenote_admin.members m
  join auth.users u on u.id = m.user_id
  join auth.sessions s on s.user_id = u.id
  join auth.mfa_factors f on f.user_id = u.id and f.id = s.factor_id
  where m.user_id = p_actor and s.id = p_session and s.aal = 'aal2'
    and (s.not_after is null or s.not_after > now())
    and f.factor_type = 'totp' and f.status = 'verified'
    and u.deleted_at is null and (u.banned_until is null or u.banned_until <= now());
  if actor_role is null then raise insufficient_privilege; end if;
  if period_days not in (7,30,90) then raise invalid_parameter_value; end if;
  since_date := current_date - (period_days - 1);

  case
    when p_action = 'access' then result := '{}'::jsonb;
    when p_action = 'overview' then
      result := gamenote_admin.overview(since_date) || gamenote_admin.database_stats();
    when p_action = 'database' then
      result := gamenote_admin.database_stats() || gamenote_admin.diagnostics();
    when p_action in ('users','admins') then
      result := gamenote_admin.accounts(p_options, p_action = 'admins');
    when p_action = 'account' then
      result := coalesce(gamenote_admin.account_details(target, since_date), jsonb_build_object('error','changed'));
    when p_action in ('grant','revoke','delete','reset','ban','unban') then
      perform 1 from gamenote_admin.members where user_id = p_actor and role = actor_role for share;
      if not found then raise insufficient_privilege; end if;
      result := gamenote_admin.manage(p_actor, actor_role, p_action, target, p_options);
    else raise insufficient_privilege;
  end case;
  return result || jsonb_build_object('role',actor_role,'at',statement_timestamp());
end
$$;
revoke all on function public.gamenote_admin_request(uuid,uuid,text,jsonb) from public, anon, authenticated;
grant execute on function public.gamenote_admin_request(uuid,uuid,text,jsonb) to service_role;
commit;
