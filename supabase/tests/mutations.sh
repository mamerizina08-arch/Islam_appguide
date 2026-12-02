#!/bin/bash
cd /var/lib/postgresql/zina-test
PSQL=(psql -h /var/lib/postgresql/zina-test -p 54329 -U zina_admin -d postgres -q -t -A -F '|')
run() {
  local label="$1" mutation="$2"
  "${PSQL[@]}" -v ON_ERROR_STOP=1 -c 'drop table if exists public.oubli; drop table if exists public.user_records cascade' -f 01_zina_schema.sql >/dev/null 2>&1
  [ -n "$mutation" ] && "${PSQL[@]}" -c "$mutation" >/dev/null 2>&1
  local out
  out=$("${PSQL[@]}" -f 02_test_confidentialite.sql 2>&1 | grep '|')
  echo "$label"
  echo "   échecs détectés : $(echo "$out" | awk -F'|' '$3 ~ /ÉCHEC/ && $1 != 99 {printf "%s ", $1}')"
  echo "   bilan : $(echo "$out" | awk -F'|' '$1 == 99 {print $3 " (" $4 ")"}')"
}
run "Faille 1 — une autre utilisatrice peut tout lire" "drop policy zina_select_own on public.user_records; create policy leak on public.user_records for select to authenticated using (true);"
run "Faille 2 — sécurité par ligne désactivée" "alter table public.user_records disable row level security;"
run "Faille 3 — visiteurs non connectés autorisés à lire" "grant select on public.user_records to anon; create policy anon_leak on public.user_records for select to anon using (true);"
run "Faille 4 — transfert vers une autre personne permis" "drop policy zina_update_own on public.user_records; create policy upd on public.user_records for update to authenticated using (user_id = auth.uid()) with check (true);"
run "Faille 5 — une autre table publique sans protection" "create table public.oubli (x int);"
run "Faille 6 — modification par une autre utilisatrice permise" "drop policy zina_update_own on public.user_records; create policy upd2 on public.user_records for update to authenticated using (true) with check (true);"
run "Version correcte (aucune faille)" ""
echo "Après les tests : $("${PSQL[@]}" -c "select count(*) from auth.users") utilisatrice(s) fictive(s), $("${PSQL[@]}" -c "select count(*) from public.user_records") ligne(s) restante(s)"
run "Faille 7 — lecture et modification ouvertes à toutes" "drop policy zina_select_own on public.user_records; drop policy zina_update_own on public.user_records; create policy s on public.user_records for select to authenticated using (true); create policy u on public.user_records for update to authenticated using (true) with check (true);"
run "Faille 8 — lecture et suppression ouvertes à toutes" "drop policy zina_select_own on public.user_records; drop policy zina_delete_own on public.user_records; create policy s on public.user_records for select to authenticated using (true); create policy d on public.user_records for delete to authenticated using (true);"
run "Faille 9 — écriture au nom d'une autre permise" "drop policy zina_insert_own on public.user_records; create policy i on public.user_records for insert to authenticated with check (true);"
run "Version correcte, de nouveau" ""
