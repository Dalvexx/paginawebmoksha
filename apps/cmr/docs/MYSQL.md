# Moksha CRM 0.9 · backend con MySQL

El backend ahora admite MySQL **8.4 LTS** mediante `mysql2`. Se conservan las rutas de la API, las reglas de negocio y la interfaz. SQLite continúa disponible para instalaciones anteriores. No se ha probado compatibilidad con MariaDB ni MySQL 5.7.

## Instalación nueva

1. Instalar Node.js 24 y MySQL 8.4 LTS.
2. Ejecutar `npm ci` en la carpeta del proyecto.
3. El administrador de MySQL debe crear una base exclusiva para Moksha, con UTF-8:

   ```sql
   CREATE DATABASE moksha_crm CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin;
   ```

4. Copiar `.env.example` a `.env` y completar host, puerto, base, usuario y contraseña. La variable `MOKSHA_DB=mysql` activa MySQL. Para conexiones remotas que requieran TLS, configurar `MYSQL_SSL_CA` con la ruta del certificado de confianza.
5. Ejecutar `npm run mysql:init` con una cuenta de instalación con permisos para crear tablas, índices y triggers. Si el servidor tiene binary logging y restringe la creación de triggers, debe ejecutar la instalación el administrador de MySQL; no se debe desactivar esa protección para el usuario cotidiano.
6. Cambiar en `.env` a una cuenta de aplicación con `SELECT, INSERT, UPDATE, DELETE` sobre esta base. El servidor no necesita permisos de creación/borrado de tablas ni privilegios globales. No utilizar root como usuario de la aplicación.
7. Ejecutar `npm run mysql:check` y `npm start`. Abrir http://127.0.0.1:4310/ y crear el administrador del CRM.

El esquema está en [`database/mysql-schema.sql`](../database/mysql-schema.sql). Todas las tablas usan InnoDB, claves foráneas e índices. En una sola base hay cuatro grupos: `real_` (negocio), `demo_` (demostración), `access_` (usuarios y auditoría de acceso) y `google_` (sincronización). Esto evita exigir cuatro bases diferentes al proveedor de alojamiento. `moksha_schema` registra la versión instalada.

`mysql:init` se puede repetir y conserva los registros; no es una herramienta para vaciar la base ni para migrar versiones futuras automáticamente. Las futuras modificaciones del esquema MySQL deben entregarse como migraciones explícitas y actualizar su versión. El generador `node scripts/mysql-schema.mjs` sirve al desarrollador para producir el esquema inicial desde el modelo, no para actualizar una instalación con datos.

## Migrar la instalación SQLite existente

Detener el CRM y respaldar su directorio `data` completo. Mantener la copia original para recuperación. Crear una base MySQL nueva como arriba y preparar sus tablas **sin insertar demostración**, para poder importar también los ejemplos personalizados existentes:

```sh
npm ci
npm run mysql:init -- --no-demo
npm run mysql:import -- "C:/ruta/moksha-app/data" --confirm-empty-target
npm run mysql:check
npm start
```

La importación abre SQLite solo para lectura y traslada la base real, las cuentas, la demostración si existe y los vínculos de Google si existen. Mantiene los IDs, relaciones, precios, abonos, responsables, asistencia, catálogos, series, extractos e historiales. Conserva los hashes y sales de las contraseñas: se usan las mismas credenciales. Las sesiones e intentos de acceso antiguos no se trasladan; se debe volver a iniciar sesión.

Todos los registros se comparan tabla por tabla antes de confirmar una única transacción MySQL; una discrepancia revierte la importación. El destino debe estar recién inicializado: se rechaza si ya contiene personas, eventos, usuarios, extractos, sincronización u otros datos de negocio. Los catálogos de instalación se sustituyen por los del origen. No iniciar ningún servidor contra el destino durante la migración.

Los archivos cifrados `google-private.enc` y `google-private.key` permanecen en el directorio privado `MOKSHA_DATA_DIR`. Conservarlos juntos si se traslada la instalación a otro equipo y revisar la URL OAuth. No publicarlos ni agregar `.env` a Git.

Para importar WordPress, primero usar el exportador e importador SQLite descritos en `README.md`, conciliar el resultado y después ejecutar este traslado a MySQL. No se ha extraído automáticamente la base del WordPress alojado.

## Funcionamiento y comprobación

- `GET /api/health` informa `database: "mysql"` cuando el servidor usa MySQL.
- `npm run mysql:check` verifica la versión del esquema, las columnas y las relaciones sin modificar datos.
- `npm test` verifica la compatibilidad SQLite y las reglas de negocio.
- `npm run test:mysql` prueba una base MySQL desechable. Requiere variables de conexión, nombre terminado en `_test` y `MOKSHA_TEST_RESET=1`. **Borra las tablas Moksha de esa base de pruebas** entre escenarios; nunca usar una base de trabajo.

Las pruebas MySQL abarcan la API autenticada, permisos y vencimiento de sesiones; encuentros, series, plantillas, abonos y devoluciones; cierres protegidos, historial, CSV y extractos; transacciones anidadas, unicidad, relaciones y sobrepagos; migración completa y conservación de contraseñas.

Para conservar las transacciones síncronas del backend existente, cada conexión MySQL funciona en un worker dedicado y mantiene su conexión durante BEGIN/COMMIT y savepoints. Los valores se envían parametrizados; las tablas y sus prefijos proceden del modelo versionado. Un tiempo de espera agota y cierra esa conexión: requiere reiniciar el servidor y revisar el resultado antes de repetir una operación de dinero. Esta versión está diseñada para una sola instancia del backend; no está validada para múltiples réplicas ni alta concurrencia. El instalador aplica DDL por separado de las transacciones de negocio.

## Respaldo y alojamiento

Con MySQL, copiar los antiguos `.sqlite` no respalda los cambios nuevos. Usar una cuenta autorizada de respaldo y, por ejemplo, `mysqldump --single-transaction --no-tablespaces --triggers -u USUARIO -p moksha_crm > respaldo.sql`; guardar ese archivo de forma privada junto con las claves de Google y probar su restauración. El respaldo JSON del panel sigue disponible para negocio, pero no incluye cuentas ni secretos de conexión.

Para una VPS, [`VPS-DOCKER.md`](VPS-DOCKER.md) configura dominio HTTPS, cookies seguras, origen autorizado, contenedores y respaldos. La base MySQL por sí sola no publica el CRM ni la web de eventos.

Referencias de implementación: [controlador mysql2](https://sidorares.github.io/node-mysql2/docs), [instalación de MySQL](https://dev.mysql.com/doc/refman/8.4/en/windows-install-archive.html).
