# Medita con Moksha — primera versión de prelanzamiento

Ruta existente: `/medita-con-moksha`. No es una aplicación publicada ni ofrece descargas o suscripciones.

## Organización

- `dist/medita-view.js`: diez secciones, navegación, pie y modal.
- `dist/medita-content.js`: contenido editorial.
- `dist/medita-config.js`: PayPal, YouTube, Spotify, Instagram, sesiones destacadas, fotografías, testimonios y referencias.
- `dist/medita-mockups.js`: seis pantallas conceptuales en HTML/CSS. Los controles de audio son ilustrativos y no interactivos.
- `dist/medita.css`: identidad y responsive encapsulados.
- `dist/medita.js`: formularios compartidos, modal accesible, pestañas, navegación móvil y animaciones.
- `dist/medita-countries.js`: países e indicativos internacionales, derivados de los metadatos de Google libphonenumber. Búsqueda por país, ISO o indicativo; nombres en español y banderas mediante Unicode.
- `medita-waitlist-api.mjs`: endpoint público de escritura, límites de tamaño y frecuencia, origen y honeypot.
- `../cmr/medita-waitlist.mjs`: persistencia y validación en el CMR existente.

## Estado real de captación

Funciona con la conexión interna WEB → CMR ya existente. En SQLite añade exclusivamente la tabla `medita_moksha_waitlist` en la base compartida `.local-data/cmr/moksha.sqlite`. No crea una base paralela, no mezcla la lista con clientes ni sustituye datos previos. Cada registro lleva la etiqueta persistente `medita-con-moksha`, presentada como «Medita con Moksha · Lista de espera». El CMR ofrece un apartado propio `/#medita`, búsqueda por nombre/correo/celular, filtros de datos completos o pendientes, autorizaciones por canal y paginación. Su API de lectura `/api/medita-waitlist` exige una sesión con acceso al CMR; no incluye tokens ni modifica inscripciones, clientes o contabilidad.

El correo normalizado es único. El primer paso debe confirmar su guardado antes de abrir el modal. Los datos opcionales actualizan ese mismo registro. Nombre y teléfono son independientes; un teléfono requiere autorización diferenciada de WhatsApp. Los consentimientos incluyen versión y fecha. Versión actual: `medita-2026-12-07-v1`.

El registro inicial y el reingreso de un correo incompleto devuelven un token aleatorio, guardado como hash SHA-256, con 30 minutos de vigencia y un único uso. El reingreso comunica que el correo ya está inscrito e invita a completar únicamente nombre y/o celular pendientes. Solo se devuelven indicadores de datos faltantes, nunca los datos personales existentes. La actualización solo rellena campos vacíos y conserva los datos y consentimientos anteriores; un contacto completo no recibe un nuevo token. Omitir/cerrar el segundo paso conserva el correo. No existe una API pública de lectura. El endpoint no envía correos ni mensajes de WhatsApp. Esas campañas deberán ejecutarse mediante los canales autorizados de la organización.

Los teléfonos se normalizan a E.164 cuando es posible, respetando el cero significativo de países como Italia. Se valida estructura, país e indicativo; no se comprueba que una línea exista ni que tenga WhatsApp.

MySQL: tabla y modelo incluidos en `database/mysql-schema.sql` y `database/mysql-model.json`. Antes de habilitar esta versión en una instalación MySQL, aplicar el proceso existente `apps/cmr/scripts/mysql-init.mjs` en el entorno correspondiente. No se ha aplicado ni probado contra un servidor MySQL de producción. Ante falta de configuración o almacenamiento, la API devuelve error y no simula un registro.

Detrás de un proxy, habilitar `MOKSHA_TRUST_PROXY=1` únicamente cuando ese proxy sobrescriba de forma confiable `X-Real-IP`; así el límite de solicitudes se aplica por visitante. Sin esa configuración se usa la dirección de conexión, nunca una cabecera arbitraria.

No se registran correos, teléfonos, nombres ni tokens en analítica. La adquisición guarda UTM y el origen del referrer dentro del contacto. Sin plataforma de analítica global, `medita:analytics` emite únicamente eventos locales sin datos personales. No envía información a terceros ni introduce cookies. Una futura integración deberá respetar el consentimiento de analítica. Un clic de PayPal nunca confirma un aporte.

La política existente `/privacidad` cubre novedades y comunicaciones por los canales autorizados. Los formularios informan expresamente de la finalidad específica de esta lista; las solicitudes de derechos se atienden por los canales ya publicados allí.

## Configuración pendiente

- PayPal: sin enlace confirmado para este proyecto. No se reutilizó el enlace del cancionero (su finalidad es diferente). CTA de apoyo desactivado con explicación; CTA del hero lleva a la sección informativa.
- Spotify e Instagram: perfiles no confirmados. No se inventaron URLs. La FAQ menciona YouTube y deja Spotify pendiente para evitar afirmar una disponibilidad sin enlace verificado.
- Tres meditaciones: temas propuestos, con portadas provisionales. Sin URL específica, se indica que falta seleccionar la grabación y se ofrece explorar el canal oficial de YouTube. No hay un reproductor falso.
- Lanzamiento, beta y beneficios: sin fecha, precio o promesa inventada.

## Recursos visuales

Todos los recursos públicos están en `dist/assets/medita/` en WebP. Se generaron cinco paisajes conceptuales: lago alpino al amanecer, bosque con árbol monumental, océano nocturno, colinas con camino al amanecer y costa luminosa. De ellos se prepararon seis portadas de necesidades y prácticas, más las composiciones de apoyo y cierre. El hero incluye variantes responsive de 768 y 1536 px. Los originales generados se conservan fuera del árbol público en la carpeta de imágenes generadas de Codex.

Los dispositivos son HTML/CSS, con textos editables y una indicación visible de producto conceptual. Los paisajes y portadas son provisionales y pueden sustituirse manteniendo los nombres de archivo o modificando la configuración.

La fotografía de Tomás y la de la experiencia presencial se reutilizaron del proyecto. No se generaron personas para representar al fundador o a participantes. Los tres testimonios proceden del banco público existente `data/testimonials.js`; conservan texto, @, fotografía y fuente, y se identifican como experiencias de Moksha Universal, no de la app.

Referencias científicas: [Goyal et al., 2014](https://pubmed.ncbi.nlm.nih.gov/24395196/) y [NCCIH](https://www.nccih.nih.gov/health/tips/8-things-to-know-about-meditation-and-mindfulness). Son referencias generales; no se afirma validación clínica de la metodología Moksha.

## Verificación

- Pruebas de persistencia en SQLite aislado: duplicados, separación de consentimientos, token, vencimiento, validación, ausencia de falso éxito y nombre/teléfono independientes.
- API: origen, honeypot, límites, método, errores, lista blanca de campos.
- Página: diez secciones, un H1, seis vistas conceptuales, ocho FAQ, recursos y SEO.
- Navegador: desktop 1280 px, tablet 768 px, móvil 390 px; sin overflow horizontal. Registro real y duplicado comprobados; contacto de prueba eliminado de la base compartida.
- Comparación del HTML con HEAD anterior: ninguna otra página cambió.
- Suite CMR: 68/68. Suite WEB: 50/51; el fallo anterior de meditación espera la frase antigua «Aquí la práctica…» y no pertenece a esta intervención.
- Compilación completa del editor: dependencia esbuild existente para Windows; no se reinstalaron dependencias. La exportación estática de esta landing y las comprobaciones de sintaxis funcionan.

## Ajuste de escala y jerarquía — 7 de diciembre de 2026

Se compactó el recorrido inicial a aproximadamente la mitad de su altura anterior en escritorio (comparación en 1280 × 720). Se redujeron espaciados, tamaño de titulares, fotografías y dispositivos; los textos del documento se conservan. Se retiró únicamente el mensaje decorativo «Menos ruido. Más espacio para ti.» de la antigua tercera columna.

Las necesidades se ordenan en filas con miniaturas. La presentación de la app reúne título, pestañas y mockup en una composición; su descripción completa se despliega a petición. El catálogo distingue una práctica principal de seis opciones compactas. Los fundamentos, metodología, referencias, biografía y testimonios se pueden ampliar mediante elementos details nativos, accesibles con teclado, sin eliminar su contenido. Apoyo, FAQ y cierre tienen proporciones más contenidas.

Verificado en escritorio, tablet y móvil: sin overflow horizontal ni textos cortados. Pestañas y nuevos desplegables probados en navegador, sin errores de consola. Las tres pruebas específicas de la landing/API pasan. Esta revisión modifica únicamente la vista, sus estilos, la exportación HTML de esta ruta y esta documentación; no cambia captación, datos, enlaces ni otras páginas.

## Identidad oficial — 7 de diciembre de 2026

El logo oficial es la figura completa meditando con el diamante celeste, suministrada en «Logo Moksha.png», con transparencia original. Se utiliza una copia idéntica del PNG original en `assets/medita/logo-medita-con-moksha.png`, sin filtros, recortes, recoloreado, fondo añadido ni extracción del diamante. La figura blanca se conserva íntegra; el pie usa el azul oscuro de la marca para que también sea legible allí. Se muestra completo con `object-fit: contain` en cabecera, menú lateral, animación y pie. La pestaña usa `favicon-medita-con-moksha.svg`, que incrusta el mismo PNG intacto y añade un contorno azul oscuro a la figura blanca para conservar su legibilidad sobre fondos claros, sin añadir un fondo al logo. La composición textual del pie sigue la referencia: «MEDITA CON» en Montserrat Light (300) y «MOKSHA» en ExtraBold (800). Las rutas están centralizadas en `medita-config.js`.

## Navegación y entrada compartidas — 7 de diciembre de 2026

La cabecera reutiliza `header(path)` de Moksha Universal y su transición a la cápsula flotante. En Medita muestra únicamente la hamburguesa y el logo: se retiran de la franja superior los enlaces institucionales, Ingresar y Hablemos, conservando las secciones dentro del menú lateral. El cambio está encapsulado en el adaptador de Medita; otras páginas conservan sus cabeceras. El adaptador de Medita cambia únicamente el símbolo, el acceso del logo y las clases que encapsulan su color. Ya no se muestra la navegación secundaria anterior. El pie mantiene el nombre «MEDITA CON / MOKSHA» en Montserrat 300 y 800.

Color oficial de Medita: **#00c7fb**, centralizado como `brandColor` y aplicado a los acentos y botones de esta página. El PNG completo se conserva con todos sus colores originales; se retiraron los derivados anteriores que mostraban únicamente el diamante.

Se reutilizan `home-intro.js` y `home-intro.css`: mismo pulso, aparición del símbolo y desplazamiento hacia su posición en el encabezado. El estado de visita `medita-home-intro-v1` es independiente de `moksha-home-intro-v1`. Se respeta movimiento reducido, visitas repetidas, enlaces con ancla, errores de recursos y tiempo máximo de salida. La variante original conserva su comportamiento. Las 14 pruebas de navegación, rutas, captación e introducción pasan; la comparación del HTML no muestra modificaciones en otras páginas. Menú y cabecera comprobados en escritorio y móvil sin overflow ni errores de consola.

## Corrección de logo y reingreso a la lista

Se reemplaza la copia anterior de Icono Estudio (con fondo) por el PNG transparente completo de Logo Moksha. Los registros anteriores reciben la etiqueta sin duplicados; se corrigen los estados que marcaban como completos contactos sin nombre o celular. MySQL incluye la misma migración repetible en `mysql-init.mjs`; no se ejecuta contra producción durante esta intervención.

Verificación de esta corrección: suite CMR 71/71, seguida por 9/9 comprobaciones de persistencia y API tras el ajuste final de detección de duplicados; WEB 14/14. Navegador: logo completo sin fondo, reingreso con ambos datos pendientes, reingreso con solo celular pendiente y registro completo. Una sola fila etiquetada en la base compartida; contacto de prueba retirado. El acceso anónimo a la lista del CMR devuelve 401. No se publican ni despliegan cambios.

## Identidad general y lista de interés — revisión pendiente de decisión

La lista y los clientes comparten almacenamiento, pero no existe todavía un vínculo `client_id` entre sus registros. El correo es único en cada tabla por separado; no se valida su propiedad. La captación no crea cuentas de la app ni inscripciones a eventos.

La revisión de la base local encontró un correo presente en ambas tablas y ningún correo duplicado dentro de clientes al normalizar espacios y mayúsculas. Los teléfonos de clientes no tienen una restricción de unicidad y pueden representar formatos diferentes o números compartidos. Estas comprobaciones no describen la base de producción.

Recomendación: mantener la lista de interés con sus datos opcionales y autorizaciones, y vincularla con la ficha general cuando exista verificación de correo. Un contacto puede tener varios intereses sin duplicar su ficha ni mezclar asistencia, reservas o consentimientos. Tras la verificación, una coincidencia única permite confirmar los datos; conflictos de identidad o solicitudes de cambio de correo/teléfono deben pasar por soporte. No revelar datos existentes ni sobrescribir clientes a partir del correo escrito en un formulario público. La integración con la ficha general queda sin implementar hasta acordar el flujo.

Cabecera e icono comprobados en escritorio de 1440 px: solo hamburguesa y logo, apertura/cierre del menú lateral y ausencia de overflow o errores de consola. El icono conserva la figura completa con contorno legible y una URL nueva. Pasan las 14 comprobaciones de rutas, navegación, introducción y captación; las otras 136 páginas generan exactamente el mismo HTML que antes. No se modifica la lógica de registros ni se fusionan contactos en esta revisión.

## Footer institucional y lista de espera confirmada

Se mantiene la lista de interés actual y se pospone la vinculación con las fichas generales al registro verificado de la futura app. No se modifican datos ni lógica del CMR. La cabecera conserva hamburguesa, logo y Hablemos; Ingresar y enlaces institucionales superiores permanecen retirados.

El footer adapta la composición institucional compartida: panel de marca izquierdo, dos columnas de anclas locales, emblema completo arriba a la derecha con base azul, redes y contacto. Acentos y botones usan #00c7fb. Se incorpora un identificador al bloque FAQ para su enlace. Verificados destinos de todas las anclas, desplazamiento desde el footer y ausencia de overflow en 1440 y 390 px. Las 14 pruebas de rutas, captación e introducción pasan.

Corrección de compatibilidad del icono: la pestaña y apple-touch-icon usan ahora `medita-app-icon-v3.png`, copia del icono completo Icono Estudio proporcionado por el usuario. Es una variante con fondo para asegurar contraste en la interfaz del navegador; el logo de la página permanece transparente. La ruta nueva evita reutilizar la URL del icono previo. Se sustituye el SVG como favicon activo.

## Tarjetas de bienestar sobre blanco

El bloque «Un espacio para cada momento» usa los seis PNG originales suministrados, con su transparencia, en tarjetas de bordes discretos y sombras suaves sobre fondo blanco. Distribución de tres columnas en escritorio, dos en tablet y una en móvil. Se conservan los seis textos y se resalta «espacio para ti» con el degradado de la marca. Los iconos son decorativos (alt vacío) porque el título de cada tarjeta ya comunica su significado. Revisado en 1440 y 390 px, seis imágenes cargadas y sin desbordamiento; las tres pruebas específicas de la landing y captación pasan.
