# Backend y base de datos de Moksha

Para la instalación solicitada en **MySQL**, comenzar por [MYSQL.md](MYSQL.md). Las rutas de API descritas aquí se mantienen en ambos motores; las instrucciones SQLite sirven para la versión anterior y para la migración.

El repositorio incluye la aplicación completa: el frontend en `public/`, la API HTTP en `server.mjs` y los módulos de negocio y persistencia en la raíz. La interfaz hace solicitudes a esta API; los datos se guardan en SQLite, no solamente en el navegador.

## Instalar la base e iniciar

Requiere Node.js 24 o superior. No necesita MySQL ni instalar paquetes npm.

```sh
npm run db:init
npm run db:check
npm start
```

Abrir http://127.0.0.1:4310/ y crear el administrador. No existen credenciales predeterminadas. En Ajustes, seleccionar **Usar base real** para trabajar con los datos del negocio. La primera apertura muestra la demostración.

También se pueden ejecutar los comandos directamente con `node scripts/database.mjs init`, `node scripts/database.mjs check` y `node server.mjs`. El servidor ya crea/actualiza las tablas al iniciar; `db:init` permite hacer esa preparación por separado, sin arrancarlo. Ejecutar la preparación con el servidor detenido. Repetirla conserva los registros existentes; los ejemplos se insertan solamente en la base de demostración.

Para usar otro directorio, definir `MOKSHA_DATA_DIR` tanto en la preparación como al iniciar el servidor. Los comandos de base también aceptan `--dir RUTA`; esa opción no cambia la configuración posterior del servidor. En PowerShell:

```powershell
$env:MOKSHA_DATA_DIR = 'C:\MokshaDatos'
node scripts/database.mjs init
node scripts/database.mjs check
node server.mjs
```

`db:check` abre las tres bases en modo de solo lectura y comprueba integridad y relaciones. Si falta una base, devuelve error sin crearla. No imprime personas, contraseñas ni pagos.

## Archivos de datos

| Archivo | Contenido |
| --- | --- |
| `data/moksha.sqlite` | Personas, encuentros, inscripciones, pagos, contabilidad e historial reales |
| `data/demo.sqlite` | Mismo modelo, con datos ficticios para pruebas |
| `data/access.sqlite` | Usuarios del panel, contraseñas protegidas, sesiones e historial de acceso |

La integración con Google crea adicionalmente `google-sync.sqlite` y archivos privados para OAuth. No son necesarios para usar el CRM sin Google. Las bases y credenciales se excluyen de Git; cada instalación crea sus propios archivos.

## Modelo de negocio

| Tablas | Función |
| --- | --- |
| `clients` | Perfiles de personas e intereses |
| `events`, `session_series` | Fechas concretas y programación semanal |
| `enrollments` | Relación persona–evento, precio acordado, asistencia y estado |
| `payments`, `payment_revisions`, `refunds` | Abonos, correcciones y devoluciones |
| `enrollment_history`, `closure_issues` | Traslados, cambios y decisiones pendientes del cierre |
| `tickets`, `participations`, `reminders` | Tiqueteras, historial previo y recordatorios |
| `facilitators`, `event_templates`, `contraindication_options`, `activity_catalog` | Perfiles y catálogos del encuentro, plantillas y colores |
| `accounting_entries`, `accounting_revisions`, `monthly_statements` | Movimientos, correcciones y extractos mensuales versionados |
| `activity_log`, `settings`, `legacy_archive` | Auditoría, configuración y contenido conservado de WordPress |
| `users`, `sessions`, `login_attempts` (base de acceso) | Autenticación, roles y control de intentos |

Los esquemas SQL completos están en [database/business.sql](database/business.sql) y [database/access.sql](database/access.sql). Son referencias sin datos, generadas desde las mismas funciones que instala el backend. Regenerarlos con `npm run db:schema` cuando se modifique el modelo. Para instalar, usar `db:init`, que incluye los catálogos y valores iniciales; no importar únicamente estos esquemas. Las actualizaciones existentes son incrementales e idempotentes dentro de `openDatabase`/`openAuth` y los módulos `upgrade*`; no hay todavía un gestor de migraciones numeradas.

## API que utiliza el frontend

Base local: `http://127.0.0.1:4310/api`. JSON. Excepto salud, estado de acceso, creación del primer administrador, login y retorno OAuth, las rutas requieren sesión. La API usa la cookie HttpOnly de acceso; no utiliza un token estático público.

- `GET /auth/me` devuelve el usuario, el token CSRF y si hace falta crear el administrador.
- `POST /auth/setup` crea únicamente el administrador inicial; `POST /auth/login` inicia sesión y `POST /auth/logout` la cierra.
- En los cambios enviar `Content-Type: application/json`, `x-moksha-request: local` y `x-moksha-csrf` con el valor de la sesión. Setup/login requieren `x-moksha-request` pero aún no token de sesión.
- En las solicitudes de negocio enviar `x-moksha-mode: real` para usar la base real. Si se omite, se usa demostración. Las cuentas de acceso son comunes; Google sincroniza exclusivamente la base real.
- Los errores devuelven `{ "error": "descripción" }` con el estado HTTP correspondiente. Los cambios se validan en el servidor y registran actor y auditoría.

| Función | Rutas principales (relativas a `/api`) |
| --- | --- |
| Estado de negocio | `GET /state` |
| Personas | `POST /clients`, `PUT /clients/:id` |
| Encuentros y programación | `POST /events`, `PUT /events/:id`, `POST /series`, `PUT /series/:id` |
| Inscripciones y asistencia | `POST /enrollments`, `PATCH /enrollments/:id` |
| Traslado/retiro/restauración | `POST /enrollments/:id/move`, `/remove`, `/restore` |
| Abonos y devoluciones | `POST /payments`, `PATCH /payments/:id`, `POST /refunds` |
| Contabilidad | `GET /accounting/report`, `POST /accounting-entries`, `PUT /accounting-entries/:id`, `POST /accounting-entries/:id/void` |
| Extractos | `POST /accounting/statements`, `GET /accounting/statements/:id` |
| Facilitadores y etiquetas | `POST /facilitators`, `PUT /facilitators/:id`, `POST /catalog`, `PUT /catalog/:id` |
| Usuarios (administrador) | `GET /users`, `POST /users`, `PUT /users/:id` |
| Auditoría y respaldo | `GET /activity`, `GET /backup` (respaldo solo administrador) |
| Google (administrador) | `GET /google/status`, `POST /google/config`, `/connect`, `/sync`, `/pause`, `/disconnect` |

Las listas se obtienen de `/state`; no se deben suponer rutas GET individuales que no están implementadas. Los cuerpos de solicitud y los casos de validación se muestran en `tests/access.test.mjs`, `tests/programming-api.test.mjs` y los módulos de negocio. Para una inscripción con precio y tiquetera automáticos, enviar a `/enrollments` `{ "event_id": 1, "client_id": 1, "automatic": true }`, usando identificadores que existan en la base seleccionada.

## Comprobar y trasladar

`npm test` ejecuta las pruebas de acceso, persistencia, API, pagos, contabilidad, sesiones, catálogos e integración simulada con Google. No acredita una conexión real con Google hasta configurar y autorizar la cuenta.

Para trasladar datos existentes, detener el servidor y respaldar el directorio privado completo, incluidos los archivos SQLite auxiliares si existen. El respaldo JSON de Ajustes es de negocio: no reemplaza el respaldo de las cuentas y credenciales. Ver los procedimientos de migración y restauración en `README.md`.

La configuración entregada es local. Para alojar en internet hace falta adaptar dominio, HTTPS, cookies y validación de origen, configurar almacenamiento persistente y copias de seguridad y revisar el despliegue con el programador. Si el alojamiento exige MySQL/PostgreSQL, se requiere adaptar las consultas, transacciones y migrar datos; cambiar una dirección de conexión no basta.
