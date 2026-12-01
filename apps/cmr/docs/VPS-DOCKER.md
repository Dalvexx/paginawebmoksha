# Instalar Moksha CRM en una VPS con Docker

Esta instalación sirve **frontend y backend en un mismo contenedor Node.js** y guarda usuarios, eventos, abonos, contabilidad y auditoría en **MySQL 8.4**. El dominio acordado es `https://crm.mokshauniversal.com`. Los contenedores se llaman mediante el proyecto Compose `moksha-crm` y no modifican los proyectos de n8n ni sus bases de datos.

La configuración deja MySQL sin puerto público. La aplicación solo publica `127.0.0.1:4310` en la VPS; el puerto se puede cambiar en `deploy/vps/vps.env`. El proxy inverso existente debe recibir HTTPS en el dominio y reenviar a ese puerto o, si también está en Docker, a `http://moksha-crm:4310` mediante una red Docker externa compartida. No se instala otro proxy ni se ocupan los puertos 80 y 443.

## Requisitos

- VPS Linux con Docker Engine y el complemento `docker compose`.
- Acceso SSH, Git y OpenSSL en la VPS.
- Un registro DNS `A` (y `AAAA` solo si IPv6 funciona) de `crm.mokshauniversal.com` hacia la VPS.
- Proxy inverso existente con certificado TLS válido para ese subdominio.
- Espacio suficiente para la base, datos privados y respaldos. Conservar copias fuera de la VPS también.

No se incluyen contraseñas ni registros de clientes en GitHub. `deploy/vps/prepare.sh` genera dos contraseñas aleatorias en archivos privados, ignorados por Git. El usuario MySQL de la aplicación recibe solo `SELECT`, `INSERT`, `UPDATE` y `DELETE` en la base exclusiva de Moksha; el secreto root de MySQL se monta únicamente en los contenedores de base e instalación.

## Primera instalación

En la VPS, desde una carpeta nueva que no pertenezca a otro proyecto Docker:

```sh
git clone https://github.com/Dalvexx/moksha-crm.git moksha-crm
cd moksha-crm
bash deploy/vps/prepare.sh
```

Revisar `deploy/vps/vps.env`. La dirección debe ser `MOKSHA_PUBLIC_ORIGIN=https://crm.mokshauniversal.com`, sin barra final. Si otro servicio usa el puerto 4310, cambiar solo `MOKSHA_HOST_PORT` por un puerto libre de la VPS y usar ese mismo puerto en el proxy. Preparar y arrancar:

```sh
bash deploy/vps/install.sh
bash deploy/vps/create-admin.sh
```

El instalador crea las tablas una vez y prepara la cuenta limitada de MySQL. `create-admin.sh` solicita nombre, usuario y contraseña sin mostrar esta última; no la guarda en el repositorio. La creación del primer administrador por la web está deshabilitada en Docker para impedir que un visitante se adelante al equipo.

Comprobar desde la propia VPS:

```sh
curl -fsS http://127.0.0.1:4310/api/health
docker compose --env-file deploy/vps/vps.env -f compose.yaml exec -T app node scripts/mysql-check.mjs
docker compose --env-file deploy/vps/vps.env -f compose.yaml ps
```

El primer comando debe indicar `database: "mysql"`. Si se eligió otro puerto, sustituir `4310` en el comando. El segundo comprueba el esquema y las relaciones. Para revisar errores: `docker compose --env-file deploy/vps/vps.env -f compose.yaml logs --tail=100 app db`.

## Conectar el proxy existente

Configurar un **sitio independiente** para `crm.mokshauniversal.com` con HTTPS. Reenviar todas las rutas, incluidas `/api/*`, a `http://127.0.0.1:4310` si el proxy corre en el host. Debe preservar el encabezado `Host` original y enviar al navegador el origen `https://crm.mokshauniversal.com`; no reescribir el cuerpo ni la ruta. Por ejemplo, en Nginx instalado en el host, dentro del bloque HTTPS de ese dominio:

```nginx
location / {
    proxy_pass http://127.0.0.1:4310;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto https;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
}
```

Si el proxy es otro contenedor, averiguar el **nombre real de su red** con `docker network ls`, agregar `MOKSHA_PROXY_NETWORK=nombre_de_la_red` a `deploy/vps/vps.env` y recrear solo la aplicación con la segunda configuración:

```sh
docker compose --env-file deploy/vps/vps.env -f compose.yaml -f compose.proxy.yaml up -d app
```

En Nginx Proxy Manager, Traefik o Caddy, crear allí el host `crm.mokshauniversal.com`, activar HTTPS y usar el destino `http://moksha-crm:4310` en esa red. La base `db` permanece fuera de la red del proxy. Mantener el proxy que ya usa n8n; no crear otro listener en 80/443. Comprobar `https://crm.mokshauniversal.com/api/health` y luego entrar al panel con el administrador creado.

El servidor valida `Host` y `Origin` contra el dominio configurado. La cookie de sesión lleva `Secure`, `HttpOnly` y `SameSite=Strict` bajo HTTPS. El proxy debe reenviar el `Host` original; de lo contrario el CRM responderá 403. Para Google Calendar, registrar en Google Cloud exactamente `https://crm.mokshauniversal.com/api/google/callback` como URI de redirección. Si la conexión anterior estaba configurada para `localhost`, desconectarla y volver a autorizarla en el dominio nuevo.

## Trasladar los datos que ya existen en el PC

La instalación nueva inicia con base real vacía y ejemplos en demostración. Para llevar usuarios, personas, abonos, sesiones, contabilidad y auditoría desde el MySQL local, hacer una migración privada **antes de usar la nueva base en producción**:

1. Detener la aplicación de la VPS (`docker compose --env-file deploy/vps/vps.env -f compose.yaml stop app`). Hacer un respaldo del MySQL local con `mysqldump --single-transaction --routines --triggers --no-tablespaces --hex-blob moksha_crm` y transferir el `.sql` cifrado o por SSH/SFTP directamente a una carpeta privada de la VPS. Nunca agregarlo a Git.
2. En la VPS, con la base ya inicializada por el instalador, importar el SQL mediante el contenedor `db`: `docker compose --env-file deploy/vps/vps.env -f compose.yaml exec -T db sh -ec 'export MYSQL_PWD="$(cat /run/secrets/mysql_root_password)"; exec mysql -u root "$MYSQL_DATABASE"' < /ruta/privada/respaldo.sql`.
3. Si Google Calendar ya estaba conectado, copiar en privado **ambos** archivos `google-private.enc` y `google-private.key` del directorio `data` local al volumen `app_data` de la VPS. Copiar juntos los demás archivos privados del directorio si existen. No publicarlos. El servidor debe estar detenido durante esta copia.
4. Ejecutar `docker compose --env-file deploy/vps/vps.env -f compose.yaml exec -T app node scripts/mysql-check.mjs`, arrancar `app` y comparar conteos y saldos con el PC. Iniciar sesión con los usuarios existentes. Si se importó `access_users`, el administrador temporal creado en la VPS será reemplazado por los usuarios del respaldo; usar la credencial local original.

**Importante:** una importación completa de MySQL reemplaza las tablas del destino. Hacerla solo antes de crear datos propios en la VPS y después de conservar una copia del destino. El esquema de origen y destino debe ser la misma versión de este repositorio. El programador debe coordinar la detención de la instalación local para que no entren abonos durante el corte. El respaldo JSON del panel no incluye usuarios ni secretos y por eso no sustituye esta migración.

## Respaldos y actualizaciones

`bash deploy/vps/backup.sh` detiene brevemente la aplicación y crea un SQL coherente y un archivo del volumen privado en `deploy/vps/backups/`, con permisos solo para el propietario. Después vuelve a arrancar la aplicación. El SQL incluye usuarios, actividad, pagos y extractos. El archivo del volumen incluye secretos cifrados de Google; conservar **ambos** respaldos juntos y fuera de Git. Programar el script con `cron` o un temporizador del sistema, copiar los archivos a otro destino seguro y probar una restauración. No confiar solo en los volúmenes de la misma VPS.

Antes de actualizar, ejecutar el respaldo. Luego:

```sh
git pull --ff-only
docker compose --env-file deploy/vps/vps.env -f compose.yaml build app
docker compose --env-file deploy/vps/vps.env -f compose.yaml up -d app
docker compose --env-file deploy/vps/vps.env -f compose.yaml exec -T app node scripts/mysql-check.mjs
```

Si se usa `compose.proxy.yaml`, incluir `-f compose.proxy.yaml` también en el comando `up -d app`. No ejecutar `docker compose down -v`: `-v` elimina los volúmenes con la base y los archivos privados. Para restaurar, detener `app`, recuperar el SQL y el archivo del volumen de la misma fecha, importar el SQL en `db` y extraer el archivo en `app_data` con una sesión temporal, verificar integridad y arrancar `app`.

Esta entrega prepara los contenedores y la configuración. El cambio de DNS, la emisión del certificado y la conexión al proxy requieren acceso a la VPS y a sus ajustes actuales.
