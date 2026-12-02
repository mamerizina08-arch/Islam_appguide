-- =====================================================================
-- Zina — script 1 : table des données et règles de sécurité (RLS)
-- À coller dans Supabase › SQL Editor, puis « Run ».
-- Il peut être exécuté plusieurs fois sans risque (idempotent).
--
-- Principe :
--   * une seule table, public.user_records ;
--   * chaque ligne appartient à une utilisatrice (user_id) ;
--   * la base REFUSE toute lecture ou modification d'une ligne
--     qui n'appartient pas à la personne connectée (Row Level Security) ;
--   * les visiteurs non connectés (rôle « anon ») n'ont aucun accès.
-- =====================================================================

create table if not exists public.user_records (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  table_name text not null,
  record_id text not null,
  data jsonb not null,
  -- Date de modification venant de l'appareil (la plus récente l'emporte).
  updated_at timestamptz not null,
  deleted_at timestamptz,
  -- Date d'enregistrement sur le serveur (sert à récupérer les nouveautés).
  server_updated_at timestamptz not null default now(),
  primary key (user_id, table_name, record_id),
  constraint user_records_table_name check (table_name in (
    'settings', 'prayerLogs', 'challenges', 'challengeLogs', 'goals', 'dhikrCounters', 'dhikrLogs',
    'journal', 'favorites', 'ramadanDays', 'notificationPrefs', 'ramadanPlans', 'ramadanGoals'
  )),
  constraint user_records_record_id check (char_length(record_id) between 1 and 200),
  constraint user_records_data_object check (jsonb_typeof(data) = 'object'),
  constraint user_records_data_size check (pg_column_size(data) <= 100000)
);

create index if not exists user_records_pull on public.user_records (user_id, server_updated_at);

-- Sécurité au niveau des lignes : activée ET imposée.
alter table public.user_records enable row level security;
alter table public.user_records force row level security;

-- Aucun droit pour les visiteurs non connectés ; seulement le nécessaire pour les comptes connectés.
revoke all on table public.user_records from anon, public;
grant select, insert, update, delete on table public.user_records to authenticated;

drop policy if exists "zina_select_own" on public.user_records;
drop policy if exists "zina_insert_own" on public.user_records;
drop policy if exists "zina_update_own" on public.user_records;
drop policy if exists "zina_delete_own" on public.user_records;

create policy "zina_select_own" on public.user_records
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "zina_insert_own" on public.user_records
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "zina_update_own" on public.user_records
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "zina_delete_own" on public.user_records
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- La date serveur est toujours fixée par le serveur, jamais par l'appareil.
create or replace function public.zina_set_server_time()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.server_updated_at := now();
  return new;
end;
$$;

drop trigger if exists zina_server_time on public.user_records;
create trigger zina_server_time
  before insert or update on public.user_records
  for each row execute function public.zina_set_server_time();

-- Envoi groupé depuis l'appareil : pour chaque élément, la version la plus récente l'emporte.
-- « security invoker » : la fonction s'exécute avec les droits de la personne connectée,
-- donc toutes les règles de sécurité ci-dessus s'appliquent.
create or replace function public.zina_push_records(records jsonb)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  affected integer;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  if jsonb_typeof(records) <> 'array' or jsonb_array_length(records) > 500 then
    raise exception 'records must be an array of at most 500 items';
  end if;

  insert into public.user_records as r (user_id, table_name, record_id, data, updated_at, deleted_at)
  select auth.uid(), x.table_name, x.record_id, x.data, x.updated_at, x.deleted_at
  from jsonb_to_recordset(records) as x(table_name text, record_id text, data jsonb, updated_at timestamptz, deleted_at timestamptz)
  on conflict (user_id, table_name, record_id) do update
    set data = excluded.data,
        updated_at = excluded.updated_at,
        deleted_at = excluded.deleted_at
    where excluded.updated_at > r.updated_at;

  get diagnostics affected = row_count;
  return affected;
end;
$$;

revoke execute on function public.zina_push_records(jsonb) from public, anon;
grant execute on function public.zina_push_records(jsonb) to authenticated;
revoke execute on function public.zina_set_server_time() from public, anon, authenticated;
