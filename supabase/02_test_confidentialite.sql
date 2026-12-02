-- =====================================================================
-- Zina — script 2 : test de confidentialité
-- À coller dans Supabase › SQL Editor APRÈS le script 1, puis « Run ».
--
-- Il crée deux utilisatrices FICTIVES (A et B) et simule un visiteur non
-- connecté, vérifie que personne ne peut lire, modifier ou supprimer les
-- données d'une autre personne, puis efface les utilisatrices fictives.
-- Aucune donnée réelle n'est lue ni modifiée.
--
-- Résultat attendu : toutes les lignes « RÉUSSI ». Une seule ligne
-- « ÉCHEC » signifie que la synchronisation NE DOIT PAS être activée.
-- =====================================================================

create temp table if not exists zina_rls_results (num int, verification text, resultat text, detail text);
truncate zina_rls_results;

delete from auth.users where id in ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-00000000000b');
insert into auth.users (id, email, aud, role)
values ('00000000-0000-4000-8000-00000000000a', 'zina-test-a@example.invalid', 'authenticated', 'authenticated'),
       ('00000000-0000-4000-8000-00000000000b', 'zina-test-b@example.invalid', 'authenticated', 'authenticated');

do $test$
declare
  a constant uuid := '00000000-0000-4000-8000-00000000000a';
  b constant uuid := '00000000-0000-4000-8000-00000000000b';
  results text[][] := array[]::text[][];
  n integer;
  v text;
  ok boolean;

begin
  -- Helper blocks: each check switches identity at its start, so an error
  -- inside a check never leaks a role into the next one.

  -- 1. RLS enabled and forced
  begin
    select c.relrowsecurity and c.relforcerowsecurity into ok from pg_class c where c.oid = 'public.user_records'::regclass;
    results := results || array[['1', 'La sécurité par ligne (RLS) est activée et imposée', case when ok then 'RÉUSSI' else 'ÉCHEC' end, '']];
  exception when others then
    results := results || array[['1', 'La sécurité par ligne (RLS) est activée et imposée', 'ÉCHEC', sqlerrm]];
  end;

  -- 2. A writes her own record
  begin
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
    insert into public.user_records (table_name, record_id, data, updated_at) values ('journal', 'test-a', '{"body":"secret A"}', now());
    results := results || array[['2', 'Une utilisatrice peut enregistrer ses propres données', 'RÉUSSI', '']];
  exception when others then
    results := results || array[['2', 'Une utilisatrice peut enregistrer ses propres données', 'ÉCHEC', sqlerrm]];
  end;

  -- 3. A reads her own record
  begin
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
    select count(*) into n from public.user_records;
    results := results || array[['3', 'Une utilisatrice retrouve ses propres données', case when n = 1 then 'RÉUSSI' else 'ÉCHEC' end, n || ' ligne(s) visible(s)']];
  exception when others then
    results := results || array[['3', 'Une utilisatrice retrouve ses propres données', 'ÉCHEC', sqlerrm]];
  end;

  -- 4. B cannot read A
  begin
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
    select count(*) into n from public.user_records;
    results := results || array[['4', 'Une autre utilisatrice ne voit RIEN de ces données', case when n = 0 then 'RÉUSSI' else 'ÉCHEC' end, n || ' ligne(s) visible(s)']];
  exception when others then
    results := results || array[['4', 'Une autre utilisatrice ne voit RIEN de ces données', 'ÉCHEC', sqlerrm]];
  end;

  -- 5. B cannot modify A
  begin
    -- Remet en place la donnée de test de A, pour que cette vérification ne dépende pas des précédentes.
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
    insert into public.user_records (table_name, record_id, data, updated_at) values ('journal', 'test-a', '{"body":"secret A"}', now())
      on conflict (user_id, table_name, record_id) do update set data = excluded.data, updated_at = excluded.updated_at, deleted_at = null;
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
    perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
    update public.user_records set data = '{"body":"modifié par B"}' where record_id = 'test-a';
    get diagnostics n = row_count;
    results := results || array[['5', 'Une autre utilisatrice ne peut PAS modifier ces données', case when n = 0 then 'RÉUSSI' else 'ÉCHEC' end, n || ' ligne(s) modifiée(s)']];
  exception when others then
    results := results || array[['5', 'Une autre utilisatrice ne peut PAS modifier ces données', 'ÉCHEC', sqlerrm]];
  end;

  -- 6. B cannot delete A
  begin
    -- Remet en place la donnée de test de A, pour que cette vérification ne dépende pas des précédentes.
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
    insert into public.user_records (table_name, record_id, data, updated_at) values ('journal', 'test-a', '{"body":"secret A"}', now())
      on conflict (user_id, table_name, record_id) do update set data = excluded.data, updated_at = excluded.updated_at, deleted_at = null;
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
    perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
    delete from public.user_records where record_id = 'test-a';
    get diagnostics n = row_count;
    results := results || array[['6', 'Une autre utilisatrice ne peut PAS supprimer ces données', case when n = 0 then 'RÉUSSI' else 'ÉCHEC' end, n || ' ligne(s) supprimée(s)']];
  exception when others then
    results := results || array[['6', 'Une autre utilisatrice ne peut PAS supprimer ces données', 'ÉCHEC', sqlerrm]];
  end;

  -- 7. B cannot write a record in A's name
  begin
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
    insert into public.user_records (user_id, table_name, record_id, data, updated_at) values (a, 'journal', 'test-b-as-a', '{}', now());
    results := results || array[['7', 'Personne ne peut écrire au nom d’une autre utilisatrice', 'ÉCHEC', 'insertion acceptée']];
  exception when others then
    results := results || array[['7', 'Personne ne peut écrire au nom d’une autre utilisatrice', 'RÉUSSI', 'refusé par la base']];
  end;

  -- 8. A cannot hand her record over to B
  begin
    -- Remet en place la donnée de test de A, pour que cette vérification ne dépende pas des précédentes.
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
    insert into public.user_records (table_name, record_id, data, updated_at) values ('journal', 'test-a', '{"body":"secret A"}', now())
      on conflict (user_id, table_name, record_id) do update set data = excluded.data, updated_at = excluded.updated_at, deleted_at = null;
    update public.user_records set user_id = b where record_id = 'test-a' and user_id = a;
    get diagnostics n = row_count;
    results := results || array[['8', 'Une donnée ne peut pas être transférée à une autre utilisatrice', 'ÉCHEC', case when n > 0 then 'transfert accepté' else 'vérification impossible : donnée de test absente' end]];
  exception when others then
    results := results || array[['8', 'Une donnée ne peut pas être transférée à une autre utilisatrice', 'RÉUSSI', 'refusé par la base']];
  end;

  -- 9. Synchronisation by B never overwrites A
  begin
    -- Remet en place la donnée de test de A, pour que cette vérification ne dépende pas des précédentes.
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
    insert into public.user_records (table_name, record_id, data, updated_at) values ('journal', 'test-a', '{"body":"secret A"}', now())
      on conflict (user_id, table_name, record_id) do update set data = excluded.data, updated_at = excluded.updated_at, deleted_at = null;
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
    perform public.zina_push_records(jsonb_build_array(jsonb_build_object('table_name', 'journal', 'record_id', 'test-a', 'data', '{"body":"écrasé par B"}'::jsonb, 'updated_at', now() + interval '1 day', 'deleted_at', null)));
    perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
    select data ->> 'body' into v from public.user_records where record_id = 'test-a' and user_id = a;
    results := results || array[['9', 'La synchronisation d’une autre utilisatrice n’écrase jamais ces données', case when v = 'secret A' then 'RÉUSSI' else 'ÉCHEC' end, 'contenu : ' || coalesce(v, 'absent')]];
  exception when others then
    results := results || array[['9', 'La synchronisation d’une autre utilisatrice n’écrase jamais ces données', 'ÉCHEC', sqlerrm]];
  end;

  -- 10. Most recent version wins
  begin
    -- Remet en place la donnée de test de A, pour que cette vérification ne dépende pas des précédentes.
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
    insert into public.user_records (table_name, record_id, data, updated_at) values ('journal', 'test-a', '{"body":"secret A"}', now())
      on conflict (user_id, table_name, record_id) do update set data = excluded.data, updated_at = excluded.updated_at, deleted_at = null;
    perform public.zina_push_records(jsonb_build_array(jsonb_build_object('table_name', 'journal', 'record_id', 'test-a', 'data', '{"body":"ancienne version"}'::jsonb, 'updated_at', now() - interval '1 day', 'deleted_at', null)));
    select data ->> 'body' into v from public.user_records where record_id = 'test-a' and user_id = a;
    ok := v = 'secret A';
    perform public.zina_push_records(jsonb_build_array(jsonb_build_object('table_name', 'journal', 'record_id', 'test-a', 'data', '{"body":"nouvelle version"}'::jsonb, 'updated_at', now() + interval '1 day', 'deleted_at', null)));
    select data ->> 'body' into v from public.user_records where record_id = 'test-a' and user_id = a;
    ok := ok and v = 'nouvelle version';
    results := results || array[['10', 'Pour un même élément, la version la plus récente l’emporte', case when ok then 'RÉUSSI' else 'ÉCHEC' end, 'contenu final : ' || coalesce(v, 'absent')]];
  exception when others then
    results := results || array[['10', 'Pour un même élément, la version la plus récente l’emporte', 'ÉCHEC', sqlerrm]];
  end;

  -- 11. Server time is set by the server
  begin
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
    insert into public.user_records (table_name, record_id, data, updated_at, server_updated_at) values ('goals', 'test-time', '{}', now(), now() + interval '10 years');
    select count(*) into n from public.user_records where record_id = 'test-time' and server_updated_at <= now() + interval '1 minute';
    results := results || array[['11', 'La date serveur ne peut pas être falsifiée par un appareil', case when n = 1 then 'RÉUSSI' else 'ÉCHEC' end, '']];
  exception when others then
    results := results || array[['11', 'La date serveur ne peut pas être falsifiée par un appareil', 'ÉCHEC', sqlerrm]];
  end;

  -- 12. A visitor who is not signed in cannot read anything
  begin
    perform set_config('role', 'anon', true);
    perform set_config('request.jwt.claims', '{"role":"anon"}', true);
    select count(*) into n from public.user_records;
    results := results || array[['12', 'Un visiteur non connecté ne peut rien lire', case when n = 0 then 'RÉUSSI' else 'ÉCHEC' end, n || ' ligne(s) visible(s)']];
  exception when insufficient_privilege then
    results := results || array[['12', 'Un visiteur non connecté ne peut rien lire', 'RÉUSSI', 'accès refusé par la base']];
  when others then
    results := results || array[['12', 'Un visiteur non connecté ne peut rien lire', 'ÉCHEC', sqlerrm]];
  end;

  -- 13. A visitor who is not signed in cannot write anything
  begin
    perform set_config('role', 'anon', true);
    perform set_config('request.jwt.claims', '{"role":"anon"}', true);
    perform public.zina_push_records(jsonb_build_array(jsonb_build_object('table_name', 'journal', 'record_id', 'anon', 'data', '{}'::jsonb, 'updated_at', now(), 'deleted_at', null)));
    results := results || array[['13', 'Un visiteur non connecté ne peut rien écrire', 'ÉCHEC', 'écriture acceptée']];
  exception when others then
    results := results || array[['13', 'Un visiteur non connecté ne peut rien écrire', 'RÉUSSI', 'refusé par la base']];
  end;

  execute 'reset role';
  perform set_config('request.jwt.claims', '', true);

  -- 14. No other table of the public schema lacks RLS
  begin
    select string_agg(c.relname, ', ') into v
    from pg_class c join pg_namespace ns on ns.oid = c.relnamespace
    where ns.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity;
    results := results || array[['14', 'Aucune autre table publique sans sécurité par ligne', case when v is null then 'RÉUSSI' else 'ÉCHEC' end, coalesce('tables sans RLS : ' || v, '')]];
  exception when others then
    results := results || array[['14', 'Aucune autre table publique sans sécurité par ligne', 'ÉCHEC', sqlerrm]];
  end;

  for i in 1 .. array_length(results, 1) loop
    insert into zina_rls_results values (results[i][1]::int, results[i][2], results[i][3], results[i][4]);
  end loop;
end
$test$;

reset role;

-- Effacement des utilisatrices fictives (leurs données de test sont supprimées avec elles).
delete from auth.users where id in ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-00000000000b');

select num as "N°", verification as "Vérification", resultat as "Résultat", detail as "Détail"
from zina_rls_results
union all
select 99, 'BILAN',
  case when (select count(*) from zina_rls_results where resultat <> 'RÉUSSI') = 0 and (select count(*) from zina_rls_results) = 14
       then 'TOUT EST RÉUSSI' else 'ÉCHEC — ne pas activer la synchronisation' end,
  (select count(*) from zina_rls_results where resultat = 'RÉUSSI') || ' / 14 réussies'
order by 1;
