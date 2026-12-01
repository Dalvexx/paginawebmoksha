# Panel editorial Moksha

Acceso local: http://127.0.0.1:4174/panel. Utiliza la cuenta y los permisos editoriales del CMR.

## Uso

- Cada perfil ve únicamente sus áreas autorizadas.
- Las listas muestran 20 piezas por página, búsqueda, estado, fechas de Bogotá y orden. Administración general puede asignar piezas y filtrar por autor editorial.
- Los editores acceden a piezas propias y asignadas; los administradores de categoría revisan y publican.
- El autoguardado y el guardado manual muestran su estado. El número de revisión impide sobrescrituras concurrentes.
- Editar una publicación crea una revisión separada. La comparación incluye documento y ajustes; se puede devolver con observación o confirmar «Publicar esta revisión».
- El historial registra editor, aprobación y fecha. Restaurar prepara un borrador sujeto a la misma confirmación.

## Journal

Tiptap se carga al abrir el editor. Incluye formato, encabezados H2–H4, fuentes autorizadas, enlaces, listas, separadores, imágenes con pie y texto alternativo, YouTube diferido, CTA y dos columnas sin anidación. La vista previa privada utiliza el artículo público en móvil, tableta y escritorio.

Las imágenes se recortan y procesan con FFmpeg: orientación automática, eliminación de metadatos, WebP calidad 90 y límite de 1920 px sin ampliar originales. El original se conserva fuera de la carpeta pública para otros recortes. Los archivos de borradores e históricos requieren permiso sobre el contenido; los originales siempre requieren sesión.

## Música medicina

El lienzo conserva gris oscuro y amarillo. La letra admite secciones y acordes anclados al texto. La inserción y eliminación ajustan las anclas; las ambiguas se señalan para recolocarlas. Incluye deshacer/rehacer, transposición, posiciones, sonido de guitarra y capotraste 0–12. La tonalidad sugerida se confirma o corrige. No se generan rasgueos.

Spotify aporta título, portada e intérpretes. YouTube aporta título, portada y canal, con crédito provisional para confirmar. Los datos extraídos no establecen composición. Los créditos manuales tienen prioridad; un perfil puede participar en varios roles. Se mantienen MP3, WAV, OGG y M4A, reproducción parcial y PDF privado.

El catálogo, buscador, perfiles y PDF públicos utilizan versiones publicadas. El índice del buscador no descarga todas las letras. Las escrituras directas antiguas de medios remiten al panel.

## Migración

- Respaldos previos: `.local-data/backups/editorial-before-*.sqlite`.
- Conservados 8 artículos de muestra como borradores y 61 canciones publicadas, con URLs y medios.
- Cifrados originales en `lyrics.original`. Hay 46 anclas ambiguas por revisar antes de volver a publicar esas canciones; sus versiones públicas continúan intactas.
- Se distinguen las fechas históricas desconocidas, la importación y la asignación pendiente.

## Verificación

`npm test`: integración HTTP web/CMR, 59 pruebas CMR y 41 web. Comprueba formatos tras guardar, recargar, previsualizar y publicar; permisos, paginación, conflictos, revisiones, historial, perfiles, recorte WebP, recuperación privada del original, audio parcial, PDF y sitemap.

`npm run build --workspace apps/web` compila el editor y genera páginas estáticas de apoyo. La aplicación integrada se sirve con `npm run dev`; los contenidos actuales proceden de las APIs compartidas.

Revisión visual en 390, 768 y 1440 px. Capturas en `artifacts/editorial/`. La extensión del navegador limitó la prueba visual del selector de archivos por su permiso de archivos locales; subida, procesamiento y recuperación se comprobaron por HTTP en una base temporal aislada.

Validación local en SQLite. El esquema MySQL de entrega se actualizó, pero no se migró un servidor MySQL real ni se desplegó públicamente.
