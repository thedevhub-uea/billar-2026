#!/usr/bin/env bash
# Daily database backup (cron). Keeps 14 days. Usage: backup.sh /srv/pocketchaos
# Test a restore at least once per term (RNF-18): copy a backup to db.sqlite3 on a test machine.
set -euo pipefail
BASE="${1:?base path required}"
DEST="$BASE/backups"
mkdir -p "$DEST"
STAMP="$(date +%Y%m%d-%H%M)"
set -a; [ -f "$BASE/backend/.env" ] && . "$BASE/backend/.env"; set +a
if [ -n "${POSTGRES_DB:-}" ]; then
  PGPASSWORD="$POSTGRES_PASSWORD" pg_dump -h "${POSTGRES_HOST:-127.0.0.1}" -U "$POSTGRES_USER" \
    "$POSTGRES_DB" | gzip > "$DEST/db-$STAMP.sql.gz"
else
  sqlite3 "$BASE/backend/db.sqlite3" ".backup '$DEST/db-$STAMP.sqlite3'"
  gzip "$DEST/db-$STAMP.sqlite3"
fi
find "$DEST" -name 'db-*' -mtime +14 -delete
