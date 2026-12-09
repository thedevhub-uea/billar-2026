#!/usr/bin/env bash
# Puts back the previous web build. Usage: rollback.sh /srv/pocketchaos
set -euo pipefail
BASE="${1:?base path required}"
cd "$BASE"
[ -d web-prev ] || { echo "No previous build to restore"; exit 1; }
mv web web-broken && mv web-prev web && rm -rf web-broken
echo "Rolled back web build"
