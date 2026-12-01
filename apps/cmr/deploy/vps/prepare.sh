#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
umask 077
mkdir -p deploy/vps/secrets deploy/vps/backups
if [ ! -f deploy/vps/secrets/mysql-root-password ]; then openssl rand -hex 32 > deploy/vps/secrets/mysql-root-password; fi
if [ ! -f deploy/vps/secrets/mysql-app-password ]; then openssl rand -hex 32 > deploy/vps/secrets/mysql-app-password; fi
if [ ! -f deploy/vps/vps.env ]; then cp deploy/vps/vps.env.example deploy/vps/vps.env; fi
chmod 600 deploy/vps/secrets/mysql-root-password deploy/vps/secrets/mysql-app-password deploy/vps/vps.env
printf 'Configuración privada preparada. Revisa deploy/vps/vps.env antes de iniciar.\n'
