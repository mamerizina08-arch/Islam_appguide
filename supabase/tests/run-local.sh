#!/bin/bash
# Tests the Supabase scripts on a local PostgreSQL (16) that imitates Supabase:
# same roles (anon, authenticated), same auth.uid(), same permissive default grants.
# Then breaks the security rules on purpose to check that the test script detects each leak.
# Usage (as root, from the repository): bash supabase/tests/run-local.sh
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
PGBIN=/usr/lib/postgresql/16/bin
D=/var/lib/postgresql/zina-test
su postgres -c "$PGBIN/pg_ctl -D $D/data stop >/dev/null 2>&1 || true; rm -rf $D && mkdir -p $D && $PGBIN/initdb -D $D/data -A trust -U postgres >/dev/null && $PGBIN/pg_ctl -D $D/data -o '-p 54329 -k $D' -l $D/log.txt start >/dev/null"
sleep 2
cp "$ROOT"/0*.sql "$ROOT"/tests/supabase-like.sql "$ROOT"/tests/mutations.sh "$D"/ && chown postgres "$D"/*
su postgres -c "psql -h $D -p 54329 -U postgres -q -v ON_ERROR_STOP=1 -f $D/supabase-like.sql"
su postgres -c "bash $D/mutations.sh"
su postgres -c "$PGBIN/pg_ctl -D $D/data stop >/dev/null"
