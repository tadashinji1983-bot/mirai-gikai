#!/usr/bin/env bash
# Neon（普通の PostgreSQL）に設計図（supabase/migrations）を順番に流す。
# 使い方: DATABASE_URL=postgresql://... scripts/neon-migrate.sh
# 流し済みの設計図は _neon_migrations に記録され、2回目以降は新しいものだけ流す。
set -euo pipefail

: "${DATABASE_URL:?DATABASE_URL を環境変数で渡してください}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PSQL=(psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -X -q)

"${PSQL[@]}" -f "$ROOT/neon/bootstrap.sql"
"${PSQL[@]}" -c "create table if not exists public._neon_migrations (
  version text primary key, applied_at timestamptz not null default now());"

applied=0
for f in "$ROOT"/supabase/migrations/*.sql; do
  v="$(basename "$f" .sql)"
  done_flag="$("${PSQL[@]}" -tA -c "select 1 from public._neon_migrations where version = '$v'")"
  [ -n "$done_flag" ] && continue
  echo "→ $v"
  "${PSQL[@]}" --single-transaction -f "$f" \
    -c "insert into public._neon_migrations (version) values ('$v')"
  applied=$((applied + 1))
done
echo "完了: ${applied} 件を反映しました"
