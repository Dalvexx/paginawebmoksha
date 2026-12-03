# Moksha CRM · versión 0.10

Aplicación independiente de WordPress. Interfaz en español con amarillo **#FFC700**, panel gris oscuro, páginas blancas y el imagotipo original de Moksha. Utiliza Node.js 24 y admite MySQL 8.4 LTS, además de SQLite para las instalaciones anteriores.

Para recibir el proyecto y continuar su desarrollo, comenzar por [ENTREGA-PROGRAMADOR.md](ENTREGA-PROGRAMADOR.md). Este repositorio contiene código y ejemplos ficticios; no contiene las bases locales ni credenciales.

**MySQL:** comenzar por [la guía de MySQL](docs/MYSQL.md), con instalación, migración y verificación. Ejecutar `npm ci` para instalar el controlador. El backend selecciona el motor con `MOKSHA_DB` en `.env`.

**VPS con Docker:** usar [la instalación completa para `crm.mokshauniversal.com`](docs/VPS-DOCKER.md). Incluye la aplicación, MySQL privado, configuración para el proxy existente, creación del administrador y respaldos.

**Backend y base de datos incluidos:** consulta [la guía de instalación, tablas y API](docs/BACKEND-Y-BASE-DE-DATOS.md). `npm run db:init` prepara las bases; `npm run db:check` comprueba su integridad. Los esquemas SQL sin datos están en `docs/database/`.

Las referencias a archivos `.sqlite` de las secciones siguientes corresponden al modo SQLite. En MySQL, esos registros viven en las tablas descritas en la guía MySQL.

## Acceso, perfiles e historial

La primera apertura pide **crear el administrador inicial**: nombre, usuario y una contraseña de al menos 10 caracteres. No existe ninguna contraseña predeterminada. Luego se inicia sesión con esas credenciales.

- **Administrador:** trabaja en el CRM, crea/edita perfiles de acceso, desactiva cuentas, restablece contraseñas de otros usuarios, modifica identidad, descarga respaldos y consulta el historial de todo el equipo.
- **Operador:** trabaja en clientes, eventos, inscripciones, abonos, asistencia, tiqueteras y recordatorios. Consulta su propia actividad. No gestiona usuarios, identidad ni respaldos completos.
- Los usuarios son comunes a las bases real y demostración. Son independientes de los perfiles de clientes del CRM.
- El historial registra creación del administrador, ingresos correctos, intentos fallidos, cierre/expiración de sesión, consultas a secciones y registros, cambios de datos, inscripciones, asistencia, abonos, tiqueteras, recordatorios, gestión de usuarios y exportaciones. Incluye usuario, fecha/hora, base utilizada, identificador y campos modificados; los abonos y cambios de precio incluyen sus valores. No registra cada tecla, búsqueda, scroll o interacción puramente visual.
- El registro de cambios de negocio y su entrada de auditoría se guardan en una misma transacción: una operación fallida no queda como cambio exitoso.
- El historial tiene búsqueda, filtro por usuario (administrador), fechas y paginación. Se muestra en hora de Colombia. No ofrece borrar registros desde el panel. Un administrador del computador con acceso directo a SQLite puede modificarlos: no es un registro inviolable o certificado.
- Las contraseñas se almacenan con scrypt y sal aleatoria, sin texto plano. Las sesiones usan cookies HttpOnly / SameSite=Strict, token aleatorio guardado como hash, protección CSRF, máximo de 8 horas e inactividad de 30 minutos. Tras 5 intentos fallidos por usuario en 15 minutos, el acceso se limita temporalmente.
- Cambiar contraseña/rol o desactivar una cuenta revoca sus sesiones. Siempre debe quedar un administrador activo; no se puede desactivar la cuenta propia.

`data/access.sqlite` conserva usuarios, hashes de contraseñas, sesiones y auditoría de accesos. Los cambios sobre las bases real y demostración se registran en sus propias tablas `activity_log`. El historial consulta conjuntamente las tres bases. Ninguna contraseña ni token se devuelve en listas, historial o respaldos JSON.

El respaldo descargable incluye la actividad de la base de negocio elegida, pero no incluye cuentas, sesiones ni el historial global de accesos. Para trasladar toda la instalación, el programador debe respaldar los **tres archivos SQLite con el servidor detenido** y tratarlos como privados. La restauración JSON conserva el historial del negocio; la base de acceso se conserva aparte. No borrar `access.sqlite` durante las actualizaciones.

## Abrir en este PC

En el Escritorio: `CMR moksha\moksha-app\INICIAR-CRM.cmd`.

Dirección: http://127.0.0.1:4310/

El lanzador inicia el servidor en segundo plano. Se guarda información en `moksha-app/data/`. El cierre del navegador no borra los datos. El proceso se apaga al reiniciar el computador; abre nuevamente el lanzador para continuar.

En otro sistema o para desarrollo:

```sh
node server.mjs
```

## Qué funciona

- Resumen con cifras calculadas desde la base, próximos eventos y abonos por día.
- Un único registro de evento, mostrado en calendario semanal (vista inicial), mensual, agenda y lista.
- Crear, editar y duplicar eventos con inicio/fin, categoría, actividad, lugar, dirección, precio, reserva, cupos, estado y notas.
- Crear y editar personas con nombre, cédula, teléfono, correo, nacimiento, ocupación, contacto inicial, intereses y observaciones.
- Inscribir personas y validar cupos e inscripciones repetidas. Ajustar el precio acordado y notas de cada inscripción.
- Abonos ilimitados, con fecha, medio y referencia. Saldos derivados del precio acordado y la suma de pagos. Rechazo de sobrepagos nuevos.
- Asistencia enlazada al perfil. Marcar/desmarcar sin generar historial duplicado.
- Perfil con historial de encuentros, pagos y tiqueteras.
- Tiqueteras: paquetes con vigencia y saldo de clases. Descuento atómico al inscribir. Meditación, respiración y gong comparten grupo de actividad.
- Contabilidad de ingresos, gastos y devoluciones, filtros, gráficos, movimientos, CSV y extractos con cierres mensuales versionados. No constituye contabilidad fiscal ni facturación electrónica.
- Analítica e indicadores de fidelidad con los umbrales del plugin original.
- Recordatorios internos, completar y reabrir.
- Identidad editable, cambio entre demostración y base real y respaldo JSON descargable.

## Datos de ejemplo y base real

Después de iniciar sesión, el panel muestra por defecto **Datos de demostración**: personas ficticias y experiencias de ejemplo en `data/demo.sqlite`. Sirve para revisar el diseño y recorrer funciones.

En **Ajustes → Usar base real** se cambia a `data/moksha.sqlite`, inicialmente vacía. La base real no recibe los ejemplos. La preferencia del modo se guarda en el navegador; los datos de negocio viven en SQLite.

El proyecto de GitHub no trae la base del sitio original. Por eso no se ha migrado ningún cliente real. El plugin PHP original se conserva en la carpeta superior de la copia del Escritorio, sin cambios, y en https://github.com/JhonBermudezz/moksha-crm.

## Migración y entrega al programador

1. Respaldar la instalación WordPress y su base. Mantenerla disponible hasta finalizar conciliación.
2. Desde WP-CLI, ejecutar el exportador de sólo lectura:

   ```sh
   wp eval-file /ruta/migration/export-wordpress.php > /ruta/privada/moksha-wordpress.json
   ```

3. En la aplicación nueva, importar a un archivo **nuevo**:

   ```sh
   node migration/import.mjs /ruta/moksha-wordpress.json /ruta/nueva-base.sqlite
   ```

4. Revisar `nueva-base.sqlite.informe.json`. Comparar conteos, abonos, inscritos, cupos, asistencias y saldo total con WordPress. La operación revierte ante vínculos rotos o ambigüedades que puedan perder relaciones.

   El plugin de WordPress no borraba en cascada: al eliminar una persona o un evento quedaban sus tiqueteras, inscripciones o participaciones sin dueño. Si el informe de la reversión muestra solo ese caso, `--omitir-huerfanos` los excluye y los lista en el informe como `huerfano_omitido`; siguen en `legacy_archive`. Un evento existente pero sin fechas válidas sigue abortando la importación.
5. Con servidor detenido, respaldar la base local actual y usar el archivo revisado como `data/moksha.sqlite`. No reemplazar una base en uso ni copiar únicamente un `.sqlite` mientras haya archivos WAL pendientes.

La unión utiliza vínculos explícitos: `cpt_post_id`, `_crm_event_id` y el identificador de Google. No se unen eventos sólo por parecerse sus títulos. Las publicaciones sin vínculo permanecen separadas para revisión. Inscripciones duplicadas tras una unión requieren resolver sus pagos antes de importar.

Se importa clientes, eventos, asistentes, pagos, tiqueteras, participaciones previas y recordatorios. Se guarda **toda la exportación original** dentro de `legacy_archive`; incluye metadatos, plantillas, borradores, fechas tentativas, contenido público y campos aún sin pantalla propia. Los informes conservan las correspondencias de IDs. No implica que cada campo archivado ya tenga funcionalidad en la interfaz.

Los datos antiguos sin fecha de abono usan una fecha provisional señalada en el informe, incluidos los abonos del formato anterior (`{"abono1":…}`), que se importan con método Otro. Los eventos sin capacidad, o con capacidad 0 (sin límite en WordPress), usan una capacidad provisional y requieren revisión. Los conflictos de documentos, vínculos o fechas de eventos con inscritos abortan la importación. Valores monetarios nuevos son pesos enteros; importaciones con centavos requieren acordar su tratamiento explícito. Los sobrepagos históricos se preservan y señalan.

No exportar las credenciales de Google / Evolution API: se configuran de nuevo en el servicio definitivo. El exportador no las recopila. Mantener las configuraciones y plantillas del sitio original hasta implementar sus equivalentes.

Restaurar un respaldo nativo en otro archivo nuevo:

```sh
node migration/restore.mjs Moksha-respaldo.json base-restaurada.sqlite
```

## Correspondencia con el plugin

| Origen WordPress | Nueva aplicación | Estado |
|---|---|---|
| Eventos / Eventos Moksha | Calendario, agenda y listado sobre `events` | Implementado |
| Clientes / historial | Perfiles, inscripciones y participaciones | Implementado |
| `price_paid`, `abonos`, `total_abono` | Precio acordado y registros individuales de pago | Implementado; totales derivados |
| Asistencia | Indicador en inscripción y perfil | Implementado |
| Tiqueteras | Paquetes y consumo por inscripción | Implementado |
| Contabilidad | Ingresos, saldos y exportación CSV | Implementado |
| Recordatorios | Pendientes internos | Implementado; envío automático pendiente |
| Google Calendar | Calendario propio e IDs conservados | OAuth y sincronización pendientes |
| Flujos WhatsApp / Evolution | Sin envíos desde la aplicación local | Adaptación pendiente |
| Seguimiento automático, notificaciones, kiosco | Historial/campos archivados durante importación | Interfaces y automatismos pendientes |
| Página pública de evento, flyers, plantillas | Metadatos y contenido archivados | Editor público y medios pendientes |

## Antes de alojar en Moksha

Esta entrega es una base funcional para revisar localmente, **no un despliegue público terminado**. El servidor escucha únicamente `127.0.0.1` y exige autenticación, permisos por perfil y sesiones válidas para acceder a los datos. Antes de alojarlo, revisar los permisos del equipo, configurar dominio, HTTPS y cookies Secure, protección de datos personales, restauración probada, copias programadas y operación del servicio. El soporte MySQL y su migración están descritos en `docs/MYSQL.md`. SQLite puede servir para una instancia pequeña con disco persistente; no usar discos efímeros.

Integrar Google Calendar mediante OAuth del servidor y política explícita de conflictos. El registro local de eventos debe continuar como fuente de verdad; la sincronización externa no debe crear una segunda versión del evento. Implementar tareas programadas e integración Evolution antes de habilitar WhatsApp. Conservar sus credenciales fuera del código.

## Validación

```sh
node --test tests/*.test.mjs
```

Los tests cubren coherencia de eventos, cupos, duplicados, abonos/saldos, asistencia, descuento de tiqueteras, validaciones y migración transaccional de un evento vinculado a WordPress. También ejecutan el servidor en una base temporal para validar login, bloqueo de datos sin sesión, CSRF, permisos, revocación/expiración, limitación de intentos e identificación de acciones en auditoría. Una importación real todavía necesita la base original y conciliación con el programador.

Archivos principales: `server.mjs` (servidor local), `db.mjs` y `finance.mjs` (reglas y SQLite), `auth.mjs` (usuarios y sesiones), `audit.mjs` (trazabilidad), `public/` (interfaz y logo original), `migration/` (exportación, importación y restauración), `tests/` (verificación). MySQL utiliza la dependencia mysql2, fijada en package-lock.json.

## Control financiero y traslados · versión 0.3

- Medios de pago: Bancolombia, Nequi, Davivienda, Efectivo, Nu Bank, ARQ (DollarApp) y PayPal. Los métodos antiguos permanecen identificados tal como estaban; una “Transferencia” histórica no se atribuye automáticamente a ningún banco.
- “Quién recibió el dinero” admite Jose David Guarin, Maria Teresa Calvo y Tomas Guarin Calvo. “Digitado por” se toma automáticamente del usuario autenticado; no puede reemplazarse enviando otro nombre. El administrador debe crear las cuentas individuales desde Usuarios para que cada miembro ingrese con su propia identidad. El responsable declarado y el usuario de la sesión son campos distintos y se muestran juntos en contabilidad.
- Correcciones de abonos: requieren motivo y conservan antes/después, autor y fecha en `payment_revisions`, además del historial de actividad. Los totales usan el valor corregido y no suman las versiones anteriores. El autor original permanece intacto.
- Acuerdos: parten del precio general del evento. Cambiar el valor requiere responsable; diferencias con la tarifa requieren motivo. Los descuentos aparecen en el evento y en contabilidad. Cambiar posteriormente la tarifa del evento actualiza la referencia base de sus inscritos y conserva los acuerdos individuales. Las tiqueteras se muestran como cobertura, sin confundirse con descuentos.
- Los saldos muestran rojo sin abonos, naranja con pago parcial y verde cuando están saldados. La asistencia marcada muestra botón, celda y fila verdes.
- Las tarjetas Abonos recibidos y Saldo pendiente en eventos y contabilidad abren el desglose de métodos o la lista de deudores. Contabilidad discrimina por método y responsable, muestra descuentos y permite corregir pagos o consultar sus cambios. Sus fechas filtran pagos por fecha del abono, y acuerdos/saldos/descuentos por inicio del evento.
- Traslados: mantienen la inscripción y sus abonos, registran origen/destino, responsable del acuerdo, motivo, autor y fecha en `enrollment_history`. La persona muestra el número total de traslados y su historial, incluso si tiene varias inscripciones. Se valida cupo, duplicados, estado del destino, precio suficiente para cubrir los abonos y compatibilidad de tiquetera. Una persona con asistencia marcada requiere corregirla antes de trasladarse. Trasladar una tiquetera no consume otra clase. El destino toma su propia tarifa por defecto; un acuerdo distinto se elige explícitamente.
- El evento actual recibe los abonos vinculados a la persona trasladada. Contabilidad y CSV muestran también el evento original de recepción del dinero para preservar su procedencia. Los totales por medio describen abonos registrados, no saldos bancarios conciliados.
- Eliminar del evento equivale a un retiro: libera cupo, excluye a la persona de la lista activa y de cuentas por cobrar, conserva su perfil, asistencia pasada, abonos y motivo del retiro. La sección de retirados permite consultar estos registros y restaurar una inscripción si hay cupo. Restaurar no duplica sus abonos ni consume otra clase de tiquetera. No equivale a un reembolso; una clase reservada de tiquetera permanece consumida. No se crean devoluciones de dinero automáticas.
- Las bases existentes se amplían automáticamente conservando usuarios y registros. Los responsables y autores históricos ausentes aparecen como “Sin identificar (histórico)”. Los respaldos JSON incluyen correcciones y traslados; el restaurador conserva esas tablas. El CSV agrega responsables, autores, correcciones, descuentos, estado y evento original.

Las pruebas adicionales cubren medios/responsables válidos, correcciones con trazabilidad, descuentos sin alterar asistencia, cuatro traslados consecutivos, retiro con abonos, validaciones de destino, consumo de tiquetera y auditoría/exportación autenticadas.


## Programaciones, sesiones y eventos · versión 0.4

- Al crear un encuentro se elige **Evento** o **Sesión**. La sesión puede ser extraordinaria o repetirse semanalmente. Programaciones muestra una fila por serie; Calendario y Agenda muestran cada fecha. Las fechas se generan progresivamente, inicialmente hasta un año por delante; consultar meses posteriores amplía la programación. Un límite opcional permite indicar hasta cuándo repetir.
- Editar desde una fecha del calendario cambia únicamente esa fecha y la conserva como excepción. Editar desde Programaciones cambia las próximas fechas generales, conservando el pasado, las excepciones, las inscripciones y sus acuerdos de precio. Desactivar una serie cancela sus próximas fechas generales sin borrar sus registros.
- El catálogo para nuevas creaciones e intereses contiene las seis categorías solicitadas. Meditación admite visualización, mindfulness, sonoterapia y técnicas de respiración. Los datos históricos importados conservan sus etiquetas originales.
- Las sesiones presenciales usan **Moksha · Sede Villa María, Villavicencio**, **Calle 18 # 41-32**. Los eventos pueden usar esta sede u otro lugar; la modalidad puede ser Presencial o Virtual.
- Se seleccionan uno o varios facilitadores: Tomas Guarin Calvo y Jose David Guarin. Sus presentaciones para la página web se editan desde Programaciones. Incluye casillas de contraindicaciones y la posibilidad de agregar nuevas.
- Las plantillas se crean, editan, borran y reutilizan. Modificar una plantilla no cambia los encuentros que ya se crearon con ella.
- La inscripción busca por nombre, cédula o teléfono y permite crear una persona nueva. El precio y la tiquetera válida para la sesión se detectan automáticamente. El acuerdo se puede ajustar después conservando su responsable e historial. Los intereses se seleccionan entre categorías.
- Personas inscritas abre una lista de asistencia sin datos financieros. El teléfono abre WhatsApp con el número registrado.

## Cierre y decisiones sobre reservas

Seis días después de la hora de fin, según la hora de Colombia, se coloca un candado. El servidor comprueba los cierres al arrancar, periódicamente mientras está funcionando y al consultar los datos. Si estaba apagado, procesa los cierres pendientes al volver a abrirse.

Quien no asistió y no abonó queda como no asistió. Los asistentes con deuda y las reservas con dinero sin asistencia confirmada aparecen en **Pendientes de cierre** y en el resumen. Son avisos dentro del panel; no envían mensajes externos. Se puede corregir la asistencia, cobrar, trasladar, registrar una devolución o dejar constancia de que perdió el abono. Trasladar conserva la cadena de movimientos y el origen de los abonos.

Modificar un encuentro con candado, su asistencia o su dinero exige confirmar y escribir un motivo. El historial conserva la persona responsable, el motivo y los cambios. El candado permanece después de la corrección.

Una devolución registra una salida contable con medio, responsable, autor y motivo; **no transfiere dinero al banco**. Conserva los abonos originales, reduce el ingreso neto y aparece en la contabilidad y el CSV. Una reserva perdida conserva el ingreso, el acuerdo original y la decisión en el historial; deja de mostrar un saldo por cobrar. Una devolución total de una reserva sin asistencia también resuelve su alerta.

## Información para la futura página de Moksha

Cada encuentro guarda descripción, qué incluye, actividades, facilitadores, indicaciones, preparación, qué traer y contraindicaciones, además de precio, reserva, cupos, lugar y horario. **Vista previa web** presenta estos datos con estructuras distintas para eventos y sesiones semanales. La vista previa requiere acceso al CRM y excluye participantes, documentos, teléfonos, abonos y notas internas.

La vista previa es local. La sincronización y reserva pública en el sitio de Moksha se conectarán al desplegar el proyecto; las fotografías y retratos deben agregarse con los archivos definitivos de la marca. No se ha publicado ni modificado la página actual de Moksha.

Los respaldos de la versión 0.4 incluyen series, plantillas, facilitadores, contraindicaciones, devoluciones y pendientes de cierre, además de los datos e historial anteriores. La restauración acepta también respaldos anteriores. Las cuentas de acceso continúan en su base independiente.


## Facilitadores, vista semanal y ejemplo de cierre · versión 0.5

Programaciones permite agregar facilitadores y abrir su perfil pulsando el nombre. El perfil guarda descripción, contacto de referencia, teléfono, correo y notas internas, además de una presentación pública separada. Sólo el nombre y la presentación pública se incluyen en la vista previa web; el resto pertenece al panel privado. Crear y editar facilitadores deja registro de autor y cambios. Un perfil de facilitador no crea una cuenta de acceso.

El calendario incluye Mes, Semana y Agenda. Semana muestra de lunes a domingo los encuentros por hora, incluidos los que abarcan varios días, con navegación por semanas, botón Hoy y los mismos filtros y acciones del calendario mensual.

La base **Demostración** incluye “Encuentro de ejemplo · pendientes de cierre”, con personas ficticias para probar traslado, devolución, deuda de asistente y ausencia sin abono. Se agrega una vez, no se repone tras resolverlo y no se crea en la base real.


## Contabilidad y extractos mensuales · versión 0.6

Contabilidad abre con el **mes actual en hora de Colombia**. Permite consultar otros meses, fechas personalizadas o todos los periodos, y filtrar por medio, responsable, tipo de movimiento, encuentro y búsqueda. Los gráficos y exportaciones siguen la selección. La tabla muestra entradas, salidas y saldo acumulado, con paginación. Los saldos filtrados corresponden a la selección; las cuentas por cobrar y acuerdos se calculan por la fecha del encuentro y se muestran aparte.

Los abonos y devoluciones se incorporan automáticamente. Registrar movimiento permite guardar ingresos adicionales y gastos con descripción, categoría, medio, responsable, fecha, referencia y encuentro opcional. Un gasto no altera los abonos de una inscripción. Corregir o anular requiere motivo; la anulación conserva el registro y las revisiones, y lo excluye de los saldos. Cuando se asocia a un encuentro cerrado también se exige su confirmación de candado.

El saldo anterior suma los movimientos registrados antes del periodo; el saldo al cierre es anterior + entradas − salidas. Son saldos de los registros del CRM, no una consulta al banco. No se han importado datos de las imágenes de extractos proporcionadas como referencia visual.

Al terminar cada mes se guarda un extracto completo **sin los filtros de la pantalla**. Si el servidor estaba apagado, procesa los cierres al arrancar o consultar el panel. También guarda meses sin movimientos desde el inicio de la contabilidad. Los extractos contienen saldo anterior, entradas, salidas, cierre, discriminación por medio y todos los movimientos con su saldo acumulado.

Una versión guardada conserva sus datos y no se edita ni se borra desde el panel. Corregir movimientos de meses cerrados actualiza el libro de movimientos y marca los extractos afectados como “Cambios posteriores”. Se puede generar una nueva versión con motivo, conservando la anterior y dejando historial. Las versiones siguientes también pueden requerir actualización si cambió su saldo anterior. El archivo permite consultar versiones, abrir el extracto e imprimirlo o guardarlo como PDF desde el navegador. CSV exporta los movimientos según los filtros actuales.

Los respaldos incluyen movimientos adicionales, revisiones y todas las versiones de los extractos. El acceso a extractos y su impresión requiere iniciar sesión, al igual que Contabilidad.

## Google Calendar · versión 0.7

Integración de la **base real** hacia un calendario separado creado por la aplicación, `Moksha · Encuentros`. La demostración nunca se envía a Google. Se sincronizan cada evento y cada fecha generada de las sesiones semanales, incluidos cambios y excepciones. Cancelar una fecha la retira de Google; reactivarla crea un identificador nuevo. No se importan cambios hechos directamente en Google. No se envían inscritos, documentos, teléfonos, abonos, asistencia ni notas internas.

### Activación local por un administrador

1. Abrir Ajustes → Google Calendar. La guía está incluida en esa pantalla.
2. Crear un proyecto en https://console.cloud.google.com/ y habilitar Google Calendar API.
3. Configurar Google Auth Platform (nombre Moksha CRM y correo de contacto). Para Gmail, audiencia Externa y agregar el correo autorizado en Usuarios de prueba; para Workspace, Interna sólo cuando corresponda a la organización.
4. Crear un cliente OAuth de tipo **Aplicación web**. Registrar exactamente `http://127.0.0.1:4310/api/google/callback` como URI de redireccionamiento autorizada. Si se abre el CRM como localhost, usar `http://localhost:4310/api/google/callback` tanto en Cloud como en el formulario. No mezclar hosts.
5. El usuario introduce ID y secreto del cliente en el CRM, guarda y pulsa Conectar con Google. Selecciona su cuenta y concede el permiso. El servidor crea el calendario separado y comienza a sincronizar. El scope solicitado es exclusivamente `https://www.googleapis.com/auth/calendar.app.created`.
6. El panel muestra conexión, errores, fechas pendientes y última revisión. Permite pausa, reanudación, sincronización manual y desconexión (revoca el token; conserva los eventos ya creados en Google).

OAuth usa state aleatorio con vigencia de diez minutos, PKCE y vinculación a la sesión del administrador. El retorno se completa mediante una página del mismo origen y una solicitud autenticada con CSRF; no se debilita la cookie SameSite=Strict del CRM. Sólo administradores pueden ver/configurar la conexión. El código de autorización se retira de la dirección visible al cargar la página de retorno.

Los tokens y el secreto se guardan cifrados con AES-256-GCM en `data/google-private.enc`; la clave local es `data/google-private.key`. Ambos son material privado y deben mantenerse fuera del repositorio, ZIP de entrega y respaldos de negocio. La clave está en el mismo equipo, por lo que también se deben proteger los permisos y respaldos completos de su carpeta `data`. El JSON del CRM no contiene tokens ni secretos. `data/google-sync.sqlite` guarda los identificadores externos y las huellas para evitar duplicados. No se reutilizan los identificadores importados de WordPress.

La sincronización se solicita al guardar cambios de la base real, al arrancar el servidor y cada minuto. Se procesan lotes de 25 fechas con continuación automática; se renueva el access token sin intervención y se reintentan fallos con espera de 30 segundos a 15 minutos. Un permiso revocado detiene la conexión y pide reconectar. Los movimientos sin confirmar conservan su identificador para recuperarse incluso si Google guardó un evento y luego falló la respuesta. El historial registra sincronizaciones, cancelaciones y cambios de conexión sin credenciales.

**Para funcionar, el servidor local debe estar encendido y con internet.** Mientras está apagado se puede seguir consultando lo ya sincronizado en Google, pero no enviar nuevos cambios. Al alojarlo, adaptar la URL de retorno a HTTPS y la restricción de host/origen del servidor. En modo Externo/Pruebas Google puede hacer vencer el refresh token en siete días; configurar correctamente la publicación/consentimiento con el programador para uso continuo. No se solicita facturación ni se publica la aplicación automáticamente.

Documentación oficial: https://developers.google.com/identity/protocols/oauth2/web-server y https://developers.google.com/workspace/calendar/api/auth .

Pruebas específicas con un servidor Google simulado: privacidad del payload, OAuth/sesión/CSRF, secretos excluidos, persistencia cifrada, reintentos tras respuesta perdida, renovación, pausa, cancelación/reactivación, repetición semanal y excepciones. La autorización y sincronización contra la cuenta real sólo pueden verificarse después de que el usuario configure su cliente OAuth y autorice Google.




## Etiquetas y colores · versión 0.8

Actividades/categorías y técnicas de meditación forman un catálogo editable con colores hexadecimales. El botón Editar junto a los selectores abre un editor adicional que conserva el borrador del encuentro y las casillas seleccionadas. Permite crear, renombrar, recolorear, eliminar y restaurar opciones. Los cambios quedan en el historial del usuario y los catálogos se guardan por base real/demostración.

Eliminar una opción la retira de nuevas selecciones; no borra las referencias de eventos, sesiones, personas, tiqueteras ni plantillas anteriores. Las sesiones semanales existentes siguen generando sus fechas. Los nombres anteriores se conservan como alias: mantienen el vínculo con su color sin reescribir eventos cerrados. No pueden crearse nombres que colisionen con otra etiqueta o sus alias. Se puede consultar/restaurar una opción con Mostrar etiquetas eliminadas. Debe quedar al menos una categoría activa.

Colores iniciales: Meditación violeta, Ceremonia de Hongos terracota, Sesión empresarial azul, Taller de breathwork ámbar, Ceremonia de rapé verde e Inmersión en hielo turquesa. Cada técnica tiene su propio color. Todas las tonalidades son editables.

En el calendario del CRM, un evento toma el color principal de su categoría; una sesión de meditación toma el de la primera técnica seleccionada (si no tiene técnicas, usa su categoría). En encuentros con varias actividades se muestran etiquetas individuales. Los colores aparecen en las vistas semanal y mensual, lista/agenda, programaciones y detalle del encuentro, con una leyenda. La vista inicial continúa siendo semanal. Esta paleta corresponde al calendario del CRM; Google Calendar mantiene su color de sincronización independiente.

El respaldo completo incluye activity_catalog y sus alias/estado; el restaurador conserva todo el catálogo. Las pruebas cubren creación, validación, duplicados, renombrado, retiro, referencias antiguas y continuidad semanal.


## Programación, pausa e historial · versión 0.9.1

Programaciones separa la programación habitual activa, los eventos activos y el historial de encuentros. La clasificación de fechas pasadas utiliza la hora de Bogotá y no espera al candado de seis días. El historial incluye las fechas individuales de sesiones semanales; las programaciones pausadas se consultan con Ver pausadas.

Pausar detiene la generación semanal y cancela las fechas futuras, incluidas excepciones editadas, conservando inscripciones y abonos. Las fechas pasadas o bloqueadas no se modifican. Ver fechas permite gestionar las reservas futuras conservadas. Reanudar recupera únicamente las fechas futuras canceladas por esa pausa, sin recrear clases retroactivas ni reabrir cancelaciones anteriores a la pausa. Los cambios requieren motivo y se auditan.

Eliminar solo se admite en eventos futuros sin inscripciones ni movimientos asociados, incluidas personas retiradas o trasladadas. Es una eliminación lógica: queda la cancelación para sincronizar Google y el registro para auditoría y respaldos; se oculta del calendario y las listas operativas. Los encuentros pasados, cerrados o con datos se conservan y pueden cancelarse o corregirse mediante las funciones existentes y sus candados. No hay borrado físico de datos históricos. Los metadatos de pausa y eliminación se conservan en settings, sin cambios de esquema MySQL.


## Servicios y tiqueteras · versión 0.10.0

- Servicios incluye las cuatro meditaciones y sus precios base. Al crear o editar una sesión, selecciona su servicio. Las programaciones anteriores sin servicio se vinculan desde «Editar próximas»; no se adivina su técnica ni se altera su historial.
- Los cambios de precio del servicio actualizan únicamente próximas fechas vinculadas que siguen el precio base; conservan excepciones, pasado y acuerdos de inscripciones existentes.
- Tiqueteras separa personas con tiquetera y edición de planes. Un plan permite cantidades por servicio o clases ilimitadas. La asignación busca por cédula, teléfono o nombre y guarda una copia del plan con su vigencia.
- Se consume una clase al marcar asistencia. Desmarcarla devuelve la clase; reservar, retirar sin asistencia o trasladar no consume clases.
- Mindfulness cobra la promoción en la persona principal: $30.000 sola o con acompañante. Se puede agregar el acompañante al inscribir o después; tiene asistencia independiente y precio cero identificado como promoción, no descuento. La promoción con acompañante no se combina con tiquetera; una inscripción individual sí puede consumir una clase de tiquetera.
- Asignar una tiquetera guarda el valor convenido; no afirma que ya se haya pagado. Los cobros efectivamente recibidos por venta de tiqueteras se registran como ingreso en Contabilidad.
- Eliminar servicios o planes los retira de nuevas selecciones y conserva sus referencias históricas.

### Persistencia para el programador

`services.mjs` usa documentos JSON versionados en las tablas transaccionales `real_settings` / `demo_settings` de MySQL (o `settings` en SQLite). Claves: `servicesV1`, `ticketPlansV1`, `eventService:<id>`, `assignedPlan:<id>`, `enrollmentOffer:<id>` y `pair:<id>`. Las inscripciones y pagos continúan en sus tablas relacionales. Los respaldos y la restauración incluyen los documentos junto con los registros. No se requiere cambiar el esquema MySQL v1 para esta actualización. Los cambios y asignaciones se auditan con el usuario autenticado.

Pruebas: `node --test tests/*.test.mjs`; escenario de servicios, cuotas, snapshots, traslados y 2×1 también incluido en la integración MySQL sobre una base desechable terminada en `_test`.


### Consumo por asistencia
La inscripción cubierta por tiquetera no genera saldo ni ofrece cobro. El descuento se realiza al marcar asistencia, de forma idempotente; desmarcar devuelve una clase. La actualización reintegra una sola vez los consumos anteriores de inscripciones sin asistencia. Las sesiones antiguas con una técnica que identifica inequívocamente un servicio pueden reconocerlo sin alterar su precio. Las reservas abiertas sin pagos previos se vinculan a la tiquetera válida; los registros con pagos o candado conservan sus condiciones para revisión explícita.

### Edición individual e historial
Cada tiquetera asignada permite corregir nombre, valor, vigencia y cobertura con un motivo obligatorio. Se conservan consumos y condiciones anteriores; no se pueden reducir cuotas por debajo de las asistencias usadas ni excluir sesiones vinculadas. El perfil consulta un historial por persona con fecha, responsable, asignaciones, correcciones, pagos y asistencia mediante GET /api/clients/:id/history. PUT /api/tickets/:id realiza la edición transaccional y registra valores anteriores y nuevos.
