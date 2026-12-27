create role anon;
create role authenticated;
create role service_role;
create schema auth;
create schema extensions;
create table auth.users(
  id uuid primary key, email text, raw_user_meta_data jsonb, created_at timestamptz, email_confirmed_at timestamptz,
  last_sign_in_at timestamptz, banned_until timestamptz, deleted_at timestamptz
);
create table auth.mfa_factors(id uuid primary key, user_id uuid references auth.users on delete cascade, factor_type text, status text);
create table auth.sessions(id uuid primary key, user_id uuid references auth.users on delete cascade,
  created_at timestamptz, not_after timestamptz, aal text, factor_id uuid);
create table public.games(user_id uuid references auth.users, created_at timestamptz, updated_at timestamptz, status text, notes text);
create table public.groups(user_id uuid references auth.users, created_at timestamptz);
create table public.game_groups(user_id uuid references auth.users);
create table public.game_catalog(id uuid);
create table public.follows(follower_id uuid references auth.users, following_id uuid references auth.users);
create table public.library_shares(user_id uuid primary key references auth.users on delete cascade, username text, share_scope text);
create table public.restrict_delete(user_id uuid references auth.users);

insert into auth.users(id, email, raw_user_meta_data, created_at, email_confirmed_at, last_sign_in_at)
select lpad(i::text,32,'0')::uuid, 'account' || i || '@example.test',
  jsonb_build_object('name','Player ' || i, 'role','owner', 'secret','private-metadata'),
  now() - i * interval '1 day', case when i < 23 then now() end, case when i < 5 then now() end
from generate_series(1,23) i;
insert into auth.mfa_factors select id,id,'totp','verified' from auth.users where id <= lpad('4',32,'0')::uuid;
insert into auth.sessions
select id,user_id,now(),null,'aal2',id from auth.mfa_factors;
insert into auth.sessions values
  (lpad('10',32,'0')::uuid, lpad('3',32,'0')::uuid, now()-interval '10 days', null, 'aal1', null),
  (lpad('11',32,'0')::uuid, lpad('3',32,'0')::uuid, now(), now()-interval '1 hour', 'aal2', lpad('3',32,'0')::uuid);
insert into public.games values
  (lpad('3',32,'0')::uuid, now(), now(), 'playing', 'private-note'),
  (lpad('3',32,'0')::uuid, now()-interval '1 month', now(), 'completed', 'private-note'),
  (lpad('4',32,'0')::uuid, now()-interval '3 days', null, 'backlog', 'private-note');
insert into public.library_shares values (lpad('3',32,'0')::uuid,'test123','library');
insert into public.groups values (lpad('3',32,'0')::uuid,now());
insert into public.game_groups values (lpad('3',32,'0')::uuid);
insert into public.follows values (lpad('4',32,'0')::uuid,lpad('3',32,'0')::uuid);
insert into public.restrict_delete values (lpad('3',32,'0')::uuid);
