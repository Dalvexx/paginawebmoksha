#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
read -r -p 'Nombre del administrador: ' admin_name
read -r -p 'Usuario para iniciar sesión: ' admin_user
read -r -s -p 'Contraseña (mínimo 10 caracteres): ' admin_password
printf '\n'
printf '%s\n%s\n%s\n' "$admin_name" "$admin_user" "$admin_password" | docker compose --env-file deploy/vps/vps.env -f compose.yaml run --rm -T --no-deps app node scripts/vps-admin.mjs
unset admin_password
