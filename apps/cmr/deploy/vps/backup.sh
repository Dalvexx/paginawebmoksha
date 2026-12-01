#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
umask 077
mkdir -p deploy/vps/backups
stamp="$(date -u +%Y%m%dT%H%M%SZ)"
sql="deploy/vps/backups/moksha-${stamp}.sql"
data="deploy/vps/backups/moksha-data-${stamp}.tar"
compose() { docker compose --env-file deploy/vps/vps.env -f compose.yaml "$@"; }
compose stop app
restart() { compose start app >/dev/null; }
trap 'rm -f "$sql.tmp" "$data.tmp"; restart' EXIT
compose exec -T db sh -ec 'export MYSQL_PWD="$(cat /run/secrets/mysql_root_password)"; exec mysqldump -h 127.0.0.1 -u root --single-transaction --routines --triggers --no-tablespaces --hex-blob "$MYSQL_DATABASE"' > "$sql.tmp"
compose run --rm -T --no-deps app tar -C /app/data -cf - . > "$data.tmp"
test -s "$sql.tmp" && test -s "$data.tmp"
mv "$sql.tmp" "$sql"
mv "$data.tmp" "$data"
chmod 600 "$sql" "$data"
printf 'Respaldos privados: %s y %s\n' "$sql" "$data"
