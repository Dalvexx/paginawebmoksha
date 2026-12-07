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

Funciona con la conexión interna WEB → CMR ya existente. En SQLite añade exclusivamente la tabla `medita_moksha_waitlist` en la base compartida `.local-data/cmr/moksha.sqlite`. No crea una base paralela, no mezcla la lista con clientes ni sustituye datos previos.

El correo normalizado es único. El primer paso debe confirmar su guardado antes de abrir el modal. Los datos opcionales actualizan ese mismo registro. Nombre y teléfono son independientes; un teléfono requiere autorización diferenciada de WhatsApp. Los consentimientos incluyen versión y fecha. Versión actual: `medita-2026-12-07-v1`.

Solo el primer registro devuelve un token aleatorio, guardado como hash SHA-256, con 30 minutos de vigencia y un único uso. Un correo duplicado no permite editar al contacto. Omitir/cerrar el segundo paso conserva el correo. No existe una API pública de lectura. El endpoint no envía correos ni mensajes de WhatsApp. Esas campañas deberán ejecutarse mediante los canales autorizados de la organización.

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

El encabezado y el pie usan el símbolo celeste aportado por el usuario en «Logo Moksha.png», convertido a WebP sin pérdida (sin regenerar ni redibujar el símbolo). El lienzo original se conserva; una ventana CSS permite mostrar únicamente el área del símbolo. La composición textual sigue la referencia suministrada: «MEDITA CON» arriba en Montserrat Light (300), con espaciado, y «MOKSHA» debajo en Montserrat ExtraBold (800). La ruta del recurso está centralizada en `medita-config.js`. Revisado en escritorio y móvil sin desbordamientos.

## Navegación y entrada compartidas — 7 de diciembre de 2026

La cabecera reutiliza `header(path)` de Moksha Universal: misma distribución, enlaces, menú lateral, acceso a ingresar, botón Hablemos y transición a la cápsula flotante al desplazarse. El adaptador de Medita cambia únicamente el símbolo, el acceso del logo y las clases que encapsulan su color. Ya no se muestra la navegación secundaria anterior. El pie mantiene el nombre «MEDITA CON / MOKSHA» en Montserrat 300 y 800.

Color oficial de Medita: **#00c7fb**, centralizado como `brandColor` y aplicado a los acentos y botones de esta página. `assets/medita/simbolo-moksha.svg` contiene el recurso original, con una ventana y un filtro SVG que eliminan el blanco del lienzo y aplican el color oficial; no se redibujó la silueta ni se generó otro logotipo. Este recurso se usa también en el favicon de la landing.

Se reutilizan `home-intro.js` y `home-intro.css`: mismo pulso, aparición del símbolo y desplazamiento hacia su posición en el encabezado. El estado de visita `medita-home-intro-v1` es independiente de `moksha-home-intro-v1`. Se respeta movimiento reducido, visitas repetidas, enlaces con ancla, errores de recursos y tiempo máximo de salida. La variante original conserva su comportamiento. Las 14 pruebas de navegación, rutas, captación e introducción pasan; la comparación del HTML no muestra modificaciones en otras páginas. Menú y cabecera comprobados en escritorio y móvil sin overflow ni errores de consola.
