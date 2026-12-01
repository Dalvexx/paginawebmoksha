#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
test -s deploy/vps/vps.env
test -s deploy/vps/secrets/mysql-root-password
test -s deploy/vps/secrets/mysql-app-password
compose() { docker compose --env-file deploy/vps/vps.env -f compose.yaml "$@"; }
compose config --quiet
compose build
compose up -d db
compose --profile setup run --rm installer
compose up -d app
compose exec -T app node scripts/mysql-check.mjs
printf '\nAplicación y MySQL preparados. Ejecuta: bash deploy/vps/create-admin.sh\n'
