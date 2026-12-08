#!/usr/bin/env bash
# Recreates a scratch database and runs migrations + behaviour tests.
set -euo pipefail
P="psql -h ${PGHOST:-/tmp/pgtest} -p ${PGPORT:-5433} -U postgres -v ON_ERROR_STOP=1 -q"
$P -c "drop database if exists wc_test" -c "create database wc_test"
for f in supabase/tests/supabase_stub.sql supabase/migrations/*.sql supabase/tests/behaviour_test.sql; do
  $P -d wc_test -f "$f"
done
