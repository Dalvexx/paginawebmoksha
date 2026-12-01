# Entrega del CRM de Moksha

Versión 0.10.0. Aplicación web independiente de WordPress, desarrollada y probada localmente. El código original del plugin se conserva en https://github.com/JhonBermudezz/moksha-crm y en la copia del Escritorio; esta entrega contiene la aplicación nueva y las herramientas de migración.

## Ejecutar

La entrega incluye frontend, backend y soporte MySQL 8.4 LTS. Comenzar por [la guía MySQL](docs/MYSQL.md). SQLite se conserva como opción y origen de migración. Consulta [Backend y base de datos](docs/BACKEND-Y-BASE-DE-DATOS.md) para preparar las tablas, comprobarlas y utilizar la API. Las bases privadas no se publican; se crean al iniciar o mediante `npm run db:init`.

Para la VPS que ya usa Docker, comenzar por [VPS-DOCKER.md](docs/VPS-DOCKER.md): incluye contenedores separados para la aplicación y MySQL, conexión con el proxy existente, creación privada del administrador y respaldos. El dominio configurado es `crm.mokshauniversal.com`.

1. Instalar Node.js 24 o superior.
2. En la carpeta del proyecto, ejecutar `npm ci`, configurar `.env` e instalar MySQL según la guía; luego `npm start`.
3. Abrir http://127.0.0.1:4310/ y crear el administrador inicial. No hay usuario ni contraseña predeterminados.
4. Revisar con la base de demostración. En Ajustes se cambia a la base real.

En Windows también se puede abrir `INICIAR-CRM.cmd`. Para ejecutar las pruebas: `npm test`.

## Contenido y datos

- `public/`: interfaz, estilos y logo de Moksha.
- Los módulos `.mjs`: servidor, persistencia SQLite, acceso y auditoría, eventos/sesiones, abonos, contabilidad, catálogo de colores y conexión con Google Calendar.
- `migration/`: exportación desde WordPress, importación y restauración de respaldos. El procedimiento y sus validaciones están en `README.md`.
- `tests/`: pruebas de los flujos y las reglas de negocio.

Las bases de datos, cuentas, sesiones, respaldos y credenciales **no se incluyen en GitHub**. Al arrancar se crea `data/` con una instalación nueva. Para trasladar los datos existentes, acordar una entrega privada y respaldar con el servidor detenido. No reemplazar las bases locales al actualizar el código. `MOKSHA_DATA_DIR` permite conservar los datos fuera del directorio de la aplicación; `PORT` permite cambiar el puerto.

## Antes de alojar en Moksha

La instalación local escucha en `127.0.0.1`. En Docker, la aplicación escucha dentro de su red privada y se publica solo en el loopback de la VPS o en la red del proxy. `MOKSHA_PUBLIC_ORIGIN` habilita el dominio HTTPS autorizado y las cookies seguras. Verificar DNS, certificado, proxy, copias externas y recuperación antes de abrir el acceso. La vista pública de eventos es una previsualización: falta integrar su publicación con la web de Moksha.

Google Calendar requiere configurar el cliente OAuth, autorizar la cuenta y revisar la URL de retorno del dominio definitivo. No incluir secretos en el repositorio. La sincronización refleja los encuentros del CRM en un calendario dedicado y requiere que el servidor permanezca funcionando con internet. La configuración completa está en `README.md`.

Antes de sustituir WordPress, importar en una base nueva, conciliar personas, eventos, inscripciones, pagos y saldos con los informes de migración, y conservar el respaldo del sistema original.
