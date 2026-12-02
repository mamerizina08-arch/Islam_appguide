-- Imitation of the parts of Supabase that matter for these scripts.
create role anon nologin noinherit;
create role authenticated nologin noinherit;
create role service_role nologin noinherit bypassrls;
-- In Supabase, SQL Editor runs as "postgres", which is NOT a superuser and can switch to anon/authenticated.
create role zina_admin login createrole;
grant anon, authenticated to zina_admin;
create schema auth authorization zina_admin;
create table auth.users (id uuid primary key, email text, aud varchar(255), role varchar(255), instance_id uuid, created_at timestamptz default now());
alter table auth.users owner to zina_admin;
create or replace function auth.uid() returns uuid language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claim.sub', true), ''), (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'))::uuid
$$;
grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
alter schema public owner to zina_admin;
grant usage on schema public to anon, authenticated, service_role;
-- Supabase's permissive defaults: every new table/function in public is granted to anon and authenticated.
alter default privileges for role zina_admin in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges for role zina_admin in schema public grant all on functions to anon, authenticated, service_role;
