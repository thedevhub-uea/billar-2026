#!/usr/bin/env bash
# Runs ON the club server, called by .github/workflows/deploy.yml.
# Usage: remote-deploy.sh /srv/pocketchaos
set -euo pipefail
BASE="${1:?base path required}"
cd "$BASE"

# --- backend
if [ ! -d venv ]; then python3 -m venv venv; fi
venv/bin/pip install --quiet -r backend/requirements.txt
cd backend
../venv/bin/python manage.py migrate --noinput
../venv/bin/python manage.py collectstatic --noinput
cd ..
sudo systemctl restart pocketchaos-api
sleep 2
curl -fsS http://127.0.0.1:8001/api/v1/health > /dev/null

# --- web: swap the new build in atomically and keep the previous one for rollback
rm -rf web-prev
if [ -d web ]; then mv web web-prev; fi
mv web-new web
echo "Deployed $(date -Iseconds)"
