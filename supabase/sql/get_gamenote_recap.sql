begin;

do $rename$
begin
  if to_regprocedure('public.get_year_in_review(text)') is not null then
    alter function public.get_year_in_review(text) rename to get_gamenote_recap;
  end if;
end;
$rename$;

create or replace function public.get_gamenote_recap(p_mode text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $recap$
declare
  owner_id uuid := auth.uid();
  season_zone constant text := 'Europe/Zagreb';
  current_time_utc timestamptz := statement_timestamp();
  local_day date := (current_time_utc at time zone season_zone)::date;
  edition integer := extract(year from local_day)::integer;
  first_day date;
  opening_day date;
  opens_at timestamptz;
  expires_at timestamptz;
  first_at timestamptz;
  response jsonb;
  review jsonb;
begin
  if p_mode is null or p_mode not in ('availability', 'full') then
    raise exception 'Invalid Recap mode' using errcode = '22023';
  end if;

  if local_day = make_date(edition, 1, 1) then
    edition := edition - 1;
  end if;
  first_day := make_date(edition, 1, 1);
  opening_day := make_date(edition, 12, 15);
  first_at := first_day::timestamp at time zone season_zone;
  opens_at := opening_day::timestamp at time zone season_zone;
  expires_at := make_date(edition + 1, 1, 2)::timestamp at time zone season_zone;
  response := jsonb_build_object(
    'version', 1, 'available', false, 'year', edition,
    'rangeStart', first_day, 'rangeEndExclusive', opening_day,
    'opensAt', opens_at, 'expiresAt', expires_at
  );

  if owner_id is null or current_time_utc < opens_at or current_time_utc >= expires_at then
    return response;
  end if;

  if not exists (
    select 1 from auth.users as u
    where u.id = owner_id
      and u.created_at <= (opening_day - interval '3 months') at time zone season_zone
  ) then
    return response;
  end if;

  if p_mode = 'availability' then
    return response || jsonb_build_object('available', exists (
      select 1 from public.games as g
      where g.user_id = owner_id and (
        (g.created_at >= first_at and g.created_at < opens_at)
        or (g.start_date >= first_day and g.start_date < opening_day)
        or (g.status = 'completed' and g.end_date >= first_day and g.end_date < opening_day
          and (g.start_date is null or not isfinite(g.start_date) or g.end_date >= g.start_date))
      )
    ));
  end if;

  with dated as (
    select g.id, g.title, coalesce(nullif(btrim(g.image_url), ''), nullif(btrim(g.background_image), '')) as image,
      g.created_at, g.start_date, g.end_date, g.status, g.genre, g.platform, g.rating,
      g.metacritic_score, g.release_date, g.game_api_id, g.catalog_id, g.progress_mode,
      g.progress_value, g.progress_total, g.play_time,
      g.created_at >= first_at and g.created_at < opens_at as added,
      g.start_date >= first_day and g.start_date < opening_day as started,
      g.status = 'completed' and g.end_date >= first_day and g.end_date < opening_day
        and (g.start_date is null or not isfinite(g.start_date) or g.end_date >= g.start_date) as finished
    from public.games as g where g.user_id = owner_id
  ),
  relevant as materialized (
    select d.*,
      jsonb_build_object('id', id, 'title', title, 'image', image) as card,
      greatest(play_time, 0) as saved_hours,
      greatest(case when started then start_date end, case when finished then end_date end) as latest,
      case lower(btrim(platform))
        when 'pc' then 'PC' when 'steam' then 'PC' when 'windows' then 'PC' when 'pc (microsoft windows)' then 'PC'
        when 'ps4' then 'PlayStation 4' when 'playstation 4' then 'PlayStation 4'
        when 'ps5' then 'PlayStation 5' when 'playstation 5' then 'PlayStation 5'
        when 'ps3' then 'PlayStation 3' when 'playstation 3' then 'PlayStation 3'
        when 'ps2' then 'PlayStation 2' when 'playstation 2' then 'PlayStation 2'
        when 'ps1' then 'PlayStation' when 'playstation' then 'PlayStation'
        when 'ps vita' then 'PS Vita' when 'playstation vita' then 'PS Vita'
        when 'psp' then 'PSP' when 'xbox' then 'Xbox' when 'xbox one' then 'Xbox One'
        when 'xbox 360' then 'Xbox 360'
        when 'xbox series x/s' then 'Xbox Series X/S' when 'xbox series s/x' then 'Xbox Series X/S'
        when 'xbox series x' then 'Xbox Series X/S' when 'xbox series s' then 'Xbox Series X/S'
        when 'switch' then 'Nintendo Switch' when 'nintendo switch' then 'Nintendo Switch'
        when 'switch 2' then 'Nintendo Switch 2' when 'nintendo switch 2' then 'Nintendo Switch 2'
        when 'wii' then 'Wii' when 'wii u' then 'Wii U' when 'gamecube' then 'GameCube'
        when 'nintendo ds' then 'Nintendo DS' when 'nintendo 3ds' then 'Nintendo 3DS'
        when 'ios' then 'iOS' when 'android' then 'Android' when 'macos' then 'macOS'
        when 'mac' then 'macOS' when 'linux' then 'Linux'
      end as known_platform
    from dated as d where added or started or finished
  ),
  played as materialized (select * from relevant where started or finished),
  favorite_metrics as (
    select id, card, latest, finished, saved_hours, play_time,
      nullif(btrim(platform), '') as platform,
      case when rating between 1 and 5 then rating end as rating,
      case when progress_mode in ('achievements_steam', 'achievements_xbox', 'achievements_gamecentre', 'trophies_psn')
        and progress_value > 0
        then progress_value end as achievements,
      progress_mode
    from played
  ),
  favorite_scores as (
    select *,
      (rating is not null and rating = max(rating) over ())::int
      + (saved_hours > 0 and saved_hours = max(saved_hours) over ())::int
      + (achievements is not null and achievements = max(achievements) over ())::int as wins
    from favorite_metrics
    where rating is not null or saved_hours > 0 or achievements is not null
  ),
  favorites as (
    select *, row_number() over (
      order by wins desc, saved_hours desc, rating desc nulls last, achievements desc nulls last,
        (finished is true) desc, latest desc, id
    ) as rank
    from favorite_scores
  ),
  totals as (
    select count(*) as relevant_count, count(*) filter (where added) as added,
      count(*) filter (where started) as started, count(*) filter (where finished) as finished,
      count(*) filter (where started and finished) as finished_started
    from relevant
  ),
  month_events as (
    select id, extract(month from start_date)::int as month, true as started from played where started
    union all
    select id, extract(month from end_date)::int, false from played where finished
  ),
  month_counts as (
    select month, count(distinct id) as active, count(*) filter (where started) as started,
      count(*) filter (where not started) as finished
    from month_events group by month
  ),
  genre_names as (
    select p.id, p.started, p.finished, p.start_date, p.end_date,
      case lower(btrim(part))
        when 'role-playing' then 'rpg' when 'role playing' then 'rpg'
        when 'roleplaying' then 'rpg' when 'role-playing (rpg)' then 'rpg'
        when 'first-person shooter' then 'fps' when 'first person shooter' then 'fps'
        when 'massively multiplayer' then 'mmo'
        else lower(btrim(part))
      end as genre
    from played as p
    cross join lateral regexp_split_to_table(p.genre, '[,;|]') as part
    where btrim(part) <> ''
  ),
  genres as (
    select distinct id, started, finished, start_date, end_date,
      case when genre in ('rpg','fps','mmo','jrpg') then upper(genre) else initcap(genre) end as name
    from genre_names
  ),
  genre_blend as (
    select a.name as first, b.name as second, count(*) as count
    from genres as a join genres as b on a.id = b.id and a.name < b.name
    group by a.name, b.name
    order by count desc, a.name, b.name limit 1
  ),
  genre_periods as (
    select distinct g.id, g.name, case when m.month < 7 then 1 else 2 end as half
    from genres as g join month_events as m on m.id = g.id
  ),
  period_leads as (
    select distinct on (half) half, name
    from genre_periods
    group by half, name
    order by half, count(*) desc, name
  ),
  platform_matches as (
    select distinct on (identities.key, known_platform) identities.key, known_platform, p.id, p.card, p.latest
    from played as p
    cross join lateral (values (
      case when p.game_api_id ~ '^[1-9][0-9]*$' then 'api:' || p.game_api_id end
    ), ('catalog:' || p.catalog_id::text)) as identities(key)
    where identities.key is not null and known_platform is not null
    order by identities.key, known_platform, p.latest desc, p.id
  ),
  platform_pairs as (
    select key, array_agg(known_platform order by latest desc, id) as platforms,
      (array_agg(id order by latest desc, id))[1] as id
    from platform_matches group by key having count(*) >= 2
  ),
  stories as (
    select 1 as priority, 'oldSave'::text as kind, id, card, end_date::date as date,
      end_date::date - start_date::date as value, null::text as detail,
      end_date::date - start_date::date as score, latest
    from played where finished and isfinite(start_date) and start_date < first_day
    union all
    select 2, 'gem', id, card, latest::date, metacritic_score, null, -metacritic_score, latest from played
    where rating = 5 and metacritic_score between 0 and 75
    union all
    select 3, 'journey', id, card, end_date::date, end_date::date - start_date::date, null,
      end_date::date - start_date::date, latest from played
    where started and finished and end_date::date - start_date::date >= 30
    union all
    select 4, 'quick', id, card, end_date::date, null, null, 0, latest from played
    where started and finished and end_date::date = start_date::date
    union all
    select 5, 'oldest', id, card, release_date, null, null, opening_day - release_date, latest from played
    where isfinite(release_date) and release_date <= (opening_day - interval '10 years')::date
    union all
    select 6, 'devices', p.id, p.card, p.latest::date, null, array_to_string(pair.platforms[1:2], ' · '), 0, p.latest
    from platform_pairs as pair join played as p on p.id = pair.id
    union all
    select 7, 'unlocked', id, card, latest::date, progress_total, progress_mode, progress_total, latest from played
    where progress_mode in ('achievements_steam', 'trophies_psn') and progress_total > 0 and progress_value = progress_total
    union all
    select 8, 'hours', id, card, latest::date, play_time, null, play_time, latest from played where play_time > 0
  ),
  ranked_stories as (
    select s.*, p.catalog_id,
      case when p.game_api_id ~ '^[1-9][0-9]*$' then p.game_api_id end as api_id,
      row_number() over (partition by s.kind order by s.score desc, s.latest desc, s.id, s.detail) as rank
    from (select distinct * from stories) as s
    join played as p on p.id = s.id
  ),
  first_story as (
    select * from ranked_stories order by priority, rank limit 1
  ),
  next_story as (
    select s.priority, s.rank
    from ranked_stories as s cross join first_story as first
    where s.kind <> first.kind and s.id <> first.id
      and (s.api_id is null or s.api_id is distinct from first.api_id)
      and (s.catalog_id is null or s.catalog_id is distinct from first.catalog_id)
      and (s.rank = 1 or s.kind not in ('oldest', 'journey', 'hours'))
    order by s.priority, s.rank limit 1
  )
  select jsonb_build_object(
    'totals', jsonb_build_object('games', t.relevant_count, 'added', t.added, 'started', t.started, 'finished', t.finished,
      'finishedStarted', t.finished_started, 'hours', (select coalesce(sum(saved_hours), 0) from played)),
    'first', coalesce(
      (select card || jsonb_build_object('date', start_date::date, 'kind', 'started')
       from relevant where started order by start_date, id limit 1),
      (select card || jsonb_build_object('date', (created_at at time zone season_zone)::date, 'kind', 'added')
       from relevant where added order by created_at, id limit 1)
    ),
    'firstFinished', (
      select card || jsonb_build_object('date', end_date::date, 'platform', nullif(btrim(platform), ''))
      from played where finished order by end_date, id limit 1
    ),
    'months', coalesce((
      select jsonb_agg(to_jsonb(m) order by month) from (
        select n.month, coalesce(c.active, 0) as active, coalesce(c.started, 0) as started, coalesce(c.finished, 0) as finished
        from generate_series(1, 12) as n(month) left join month_counts as c using (month)
      ) as m
    ), '[]'::jsonb),
    'topMonth', (select month from month_counts order by active desc, month limit 1),
    'genres', coalesce((
      select jsonb_agg(to_jsonb(g) order by count desc, name)
      from (
        select g.name, count(*) as count, sum(p.saved_hours) as hours
        from genres as g join played as p on p.id = g.id
        group by g.name order by count desc, g.name limit 5
      ) as g
    ), '[]'::jsonb),
    'platforms', coalesce((
      select jsonb_agg(to_jsonb(p) order by count desc, name) from (
        select coalesce(known_platform, min(btrim(platform))) as name, count(*), sum(saved_hours) as hours
        from played where nullif(btrim(platform), '') is not null
        group by known_platform, lower(coalesce(known_platform, btrim(platform)))
        order by count(*) desc, name
      ) as p
    ), '[]'::jsonb),
    'tasteShift', (
      select jsonb_build_object('first', a.name, 'second', b.name)
      from period_leads as a join period_leads as b on a.half = 1 and b.half = 2 and a.name <> b.name
      where (select count(distinct id) from genre_periods where half = 1) >= 3
        and (select count(distinct id) from genre_periods where half = 2) >= 3
    ),
    'tasteProfile', jsonb_build_object(
      'genreCount', (select count(distinct name) from genres),
      'blend', (select to_jsonb(b) from genre_blend as b)
    ),
    'favorites', coalesce((
      select jsonb_agg(f.card || jsonb_build_object('rating', f.rating, 'date', f.latest::date,
        'platform', f.platform, 'hours', f.play_time, 'achievements', f.achievements,
        'achievementKind', case when f.achievements is not null then f.progress_mode end) order by f.rank)
      from favorites as f where f.rank <= 3
    ), '[]'::jsonb),
    'finale', (
      select card || jsonb_build_object('date', end_date::date,
        'platform', nullif(btrim(platform), ''), 'hours', play_time) from played
      where finished order by end_date desc, id limit 1
    ),
    'surprises', coalesce((
      select jsonb_agg(card || jsonb_build_object('kind', kind, 'date', date, 'value', value, 'detail', detail,
        'apiId', api_id, 'catalogId', catalog_id) order by priority, rank)
      from ranked_stories
      where rank = 1 or (priority, rank) = (select priority, rank from next_story)
    ), '[]'::jsonb)
  ) into review
  from totals as t where t.relevant_count > 0;

  if review is null then
    return response;
  end if;
  return response || jsonb_build_object('available', true) || review;
end;
$recap$;

revoke all on function public.get_gamenote_recap(text) from public, anon, authenticated, service_role;
grant execute on function public.get_gamenote_recap(text) to authenticated;

commit;
