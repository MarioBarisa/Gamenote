set plpgsql.check_asserts = on;

do $permissions$
declare
  rpc regprocedure := 'public.get_gamenote_recap(text)'::regprocedure;
begin
  assert to_regprocedure('public.get_year_in_review(text)') is null, 'Migracija mora preimenovati postojeći RPC';
  assert (select prosecdef and 'search_path=""' = any(proconfig) from pg_proc where oid = rpc),
    'RPC mora ograničiti SECURITY DEFINER search_path';
  assert has_function_privilege('authenticated', rpc, 'execute'), 'Authenticated mora moći pozvati RPC';
  assert not has_function_privilege('anon', rpc, 'execute'), 'Anon ne smije imati EXECUTE';
  assert not has_function_privilege('service_role', rpc, 'execute'), 'Service role ne smije imati EXECUTE';
end;
$permissions$;

set role anon;
do $guest$
begin
  perform public.get_gamenote_recap('full');
  raise exception 'Gost je pozvao privatni RPC';
exception when insufficient_privilege then
  null;
end;
$guest$;

reset role;
set role authenticated;
do $recap$
declare
  owner_id constant text := '00000000-0000-0000-0000-000000000001';
  younger_id constant text := '00000000-0000-0000-0000-000000000002';
  empty_id constant text := '00000000-0000-0000-0000-000000000003';
  single_id constant text := '00000000-0000-0000-0000-000000000004';
  opening constant text := '2026-12-14T23:00:00Z';
  boundary record;
  mode text;
  unavailable_owner text;
  review jsonb;
begin
  perform set_config('fixture.recap_user', owner_id, false);
  for boundary in
    select * from (values
      ('2026-12-14T22:59:59.999Z', false, 2026),
      (opening, true, 2026),
      ('2026-12-31T22:59:59.999Z', true, 2026),
      ('2026-12-31T23:00:00Z', true, 2026),
      ('2027-01-01T22:59:59.999Z', true, 2026),
      ('2027-01-01T23:00:00Z', false, 2027)
    ) as cases(instant, available, year)
  loop
    perform set_config('fixture.recap_now', boundary.instant, false);
    foreach mode in array array['availability', 'full'] loop
      review := public.get_gamenote_recap(mode);
      assert (review->>'version')::int = 1, 'Neočekivana verzija ugovora';
      assert (review->>'available')::boolean = boundary.available
        and (review->>'year')::int = boundary.year, format('Pogrešna granica sezone: %s (%s)', boundary.instant, mode);
      assert (review ? 'totals') = (boundary.available and mode = 'full'),
        format('Krivi opseg odgovora: %s (%s)', boundary.instant, mode);
    end loop;
  end loop;

  perform set_config('fixture.recap_now', opening, false);
  begin
    perform public.get_gamenote_recap('invalid');
    raise exception 'RPC je prihvatio nepoznat način rada';
  exception when invalid_parameter_value then
    null;
  end;

  foreach unavailable_owner in array array['', younger_id, empty_id] loop
    perform set_config('fixture.recap_user', unavailable_owner, false);
    foreach mode in array array['availability', 'full'] loop
      review := public.get_gamenote_recap(mode);
      assert (review->>'available')::boolean = false and not (review ?| array['totals', 'favorites', 'surprises']),
        format('Nedostupan račun dobio je pregled: %s (%s)', unavailable_owner, mode);
    end loop;
  end loop;

  perform set_config('fixture.recap_user', owner_id, false);
  review := public.get_gamenote_recap('full');
  assert review->'totals' = '{"games":7,"added":5,"started":5,"finished":3,"finishedStarted":2,"hours":275}'::jsonb, 'Pogrešni agregati';
  assert review->>'rangeStart' = '2026-01-01' and review->>'rangeEndExclusive' = '2026-12-15', 'Pogrešan raspon podataka';
  assert review->'first' = '{"id":"00000000-0000-0000-0000-000000000012","title":"Old Hollow PC","image":null,"date":"2026-02-02","kind":"started"}'::jsonb, 'Pogrešan prvi početak';
  assert review->'firstFinished' @> '{"title":"Old Hollow","date":"2026-02-02","platform":"PS5"}'::jsonb,
    'Pogrešan prvi završetak';
  assert review->'finale' @> '{"title":"Expedition","platform":"Switch"}'::jsonb, 'Završna špica mora zadržati izvorni naziv platforme';
  assert review->>'topMonth' = '2', 'Pogrešan najaktivniji mjesec';
  assert review#>'{months,7}' = '{"month":8,"started":1,"finished":1,"active":1}'::jsonb, 'Mjesec mora brojati različite unose';
  assert review#>'{platforms,0}' = '{"name":"PC","count":3,"hours":180}'::jsonb, 'Pogrešno grupiranje platformi';
  assert review#>'{genres,0}' = '{"name":"RPG","count":3,"hours":210}'::jsonb, 'Pogrešno grupiranje žanrova';
  assert review->'tasteProfile' = '{"genreCount":3,"blend":{"first":"Action","second":"RPG","count":2}}'::jsonb,
    'Spoj žanrova mora brojati normalizirane parove po igri';
  assert jsonb_path_query_array(review, '$.favorites[*].title') = '["Gem","Old Hollow PC","Expedition"]'::jsonb,
    'Dva prva mjesta pobjeđuju, nakon toga odlučuju sati';
  assert review#>'{favorites,0}' @> '{"platform":"PC (Microsoft Windows)","achievements":100,"achievementKind":"achievements_steam"}'::jsonb,
    'Favorit mora zadržati platformu i postignuća';
  assert review->'surprises' @> '[
    {"kind":"oldSave","id":"00000000-0000-0000-0000-000000000011"},
    {"kind":"gem","value":74}, {"kind":"journey","value":74},
    {"kind":"quick","id":"00000000-0000-0000-0000-000000000013"}, {"kind":"oldest","date":"2002-04-20"},
    {"kind":"unlocked","value":100}, {"kind":"hours","value":180}
  ]'::jsonb, 'Nedostaju očekivana iznenađenja';
  assert exists (
    select from jsonb_array_elements(review->'surprises') as story
    where story->>'kind' = 'devices' and story->>'detail' like '%PlayStation 5%' and story->>'detail' like '%PC%'
  ), 'Povezani kataloški ID-jevi moraju zadržati različite platforme';
  assert review::text !~ 'Other private game|After cutoff|Undated import|Last year champion', 'Pregled sadrži podatke izvan opsega';

  perform set_config('fixture.recap_user', single_id, false);
  review := public.get_gamenote_recap('full');
  assert review->'totals' = '{"games":1,"added":1,"started":0,"finished":0,"finishedStarted":0,"hours":0}'::jsonb, 'Drugi vlasnik ima pogrešne agregate';
  assert review#>>'{first,kind}' = 'added' and review#>>'{first,date}' = '2026-01-01'
    and review#>>'{first,title}' = 'Only addition', 'Uvoz bez datuma mora ostati dodatak vlastitoj knjižnici';
  assert review->'favorites' = '[]'::jsonb and review->'topMonth' = 'null'::jsonb, 'Nedostajući događaji moraju ostati prazni';
end;
$recap$;

reset role;
update public.games
set rating = 5, metacritic_score = 60, release_date = '2010-04-20'
where id = '00000000-0000-0000-0000-000000000012';

set role authenticated;
do $stories$
declare
  review jsonb;
begin
  perform set_config('fixture.recap_user', '00000000-0000-0000-0000-000000000001', false);
  review := public.get_gamenote_recap('full');
  assert review#>>'{favorites,0,title}' = 'Old Hollow PC', 'Kod dva prva mjesta odlučuje playtime';
  assert review#>>'{surprises,0,apiId}' = '123', 'Stari save mora sadržavati kataloški identitet';
  assert jsonb_path_query_array(review, '$.surprises[*] ? (@.kind == "gem").title') = '["Old Hollow PC","Gem"]'::jsonb,
    'Dragulj mora ponuditi alternativu s drugom igrom';
  assert jsonb_path_query_array(review, '$.surprises[*] ? (@.kind == "oldest").title') = '["Old Hollow"]'::jsonb,
    'Rekord za najstarije izdanje dopušta samo pobjednika';
end;
$stories$;
