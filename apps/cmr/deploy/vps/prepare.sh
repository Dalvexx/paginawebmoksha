#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
umask 077
mkdir -p deploy/vps/secrets deploy/vps/backups
if [ ! -f deploy/vps/secrets/mysql-root-password ]; then openssl rand -hex 32 > deploy/vps/secrets/mysql-root-password; fi
if [ ! -f deploy/vps/secrets/mysql-app-password ]; then openssl rand -hex 32 > deploy/vps/secrets/mysql-app-password; fi
if [ ! -f deploy/vps/vps.env ]; then cp deploy/vps/vps.env.example deploy/vps/vps.env; fi
chmod 600 deploy/vps/secrets/mysql-root-password deploy/vps/secrets/mysql-app-password deploy/vps/vps.env
# Compose mounts these files as-is and the app runs as the image's node user (uid 1000):
# without this the installer fails with EACCES. The secrets folder stays 700, so only root reaches them on the host.
if [ "$(id -u)" = 0 ]; then chown 1000:1000 deploy/vps/secrets/mysql-root-password deploy/vps/secrets/mysql-app-password; fi
printf 'Configuración privada preparada. Revisa deploy/vps/vps.env antes de iniciar.\n'
