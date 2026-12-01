# Verificación del boceto · 19 de septiembre de 2026

## Resultado

45 páginas generadas. Ocho pruebas automatizadas aprobadas, cero fallos. Boceto local navegable; no se ha publicado ni se considera listo para producción.

## Pruebas automáticas ejecutadas

Comando: `node --test tests/site.test.mjs`, con servidor local abierto. Construcción: `node scripts/build.mjs`.

1. 45 rutas con respuesta de render correcta, título único, un H1 y vínculos internos resolubles; página 404 real.
2. Relaciones de todos los eventos con organización, facilitador principal, experiencia y técnica; autores de artículos enlazados a perfiles existentes.
3. Filtros independientes y combinados por técnica, modalidad, formato, fecha, facilitador, organización y ubicación; técnicas secundarias, resultados vacíos.
4. Todos los eventos demo rechazan enlaces de envío/reserva; estados agotado, cancelado, aplazado y finalizado bloquean reserva; fecha ausente y experiencia de sustancias también la bloquean. La prueba de evento elegible usa un fixture interno, no una actividad publicada.
5. Número de WhatsApp 573113970708, codificación Unicode y contexto de cada experiencia; las categorías de sustancias no generan CTA contextual de acceso.
6. API pública vacía excluyendo demos; API demo con paginación y filtros; fechas inválidas, parámetros repetidos y desconocidos, modalidades/orden/paginación inválidos producen 400. Proyección sin correos ni identidad legal.
7. Respuestas HTTP 200 de todas las rutas, JavaScript, CSS y fotografías locales; respuestas 404/405 donde corresponde.
8. El formulario de novedades exige correo válido y consentimiento, registra una sola entrada por correo mediante `/api/newsletter` y no expone la lista desde el navegador.

Validaciones adicionales: sintaxis JavaScript, sintaxis PowerShell del lanzador, generación de HTML estático y comprobación del directorio final. No se ejecutó el lanzador con doble clic durante la prueba para evitar abrir otra instancia del navegador; el servidor usado por él sí se inició y comprobó directamente.

## Navegador: recorridos comprobados

- Portada en escritorio 1440 × 1000: estilos, imagen colombiana, jerarquía, navegación y CTA.
- Inicio → Agenda; filtro virtual devuelve un evento; combinar con hielo devuelve estado vacío; restablecimiento devuelve seis; vista calendario de octubre 2026 y actividad sin fecha.
- Calendario → evento de meditación; diálogo muestra nombre, fecha, hora, zona y modalidad. No existe envío desde el diálogo.
- Formulario de ejemplo con `prueba@example.com` y consentimiento: estado de comprobación seguido de explicación explícita de que no se creó una suscripción. No se enviaron correos.
- Blog: búsqueda sin resultados y restablecimiento; categoría Meditación devuelve un borrador.
- Portada y agenda en móvil 390 × 844; menú abre, navegación funciona; lista es la vista inicial. Calendario también conserva ancho de página sin desbordamiento horizontal.
- Landing de meditación en tablet 768 × 1024: fotografía, texto, estructura y ancho verificados.
- Portada de 320 px: ancho del documento 305 px frente a viewport 320 px (espacio de scrollbar), sin desbordamiento horizontal.
- Pregunta frecuente se expande mostrando su respuesta.
- Tecla Tab desde inicio alcanza «Saltar al contenido», con contorno de foco visible.

Las imágenes diferidas fuera de pantalla se cargan cuando se aproximan al viewport; las dos fotografías locales se comprobaron por HTTP y visualmente en portada/landing.

## Contraste de colores calculado

| Combinación | Relación |
|---|---:|
| Texto principal / papel | 11.46:1 |
| Texto secundario / papel | 5.91:1 |
| Texto del botón amarillo / amarillo | 8.04:1 |
| Blanco / verde profundo | 11.97:1 |
| Texto claro de sección / verde profundo | 8.68:1 |
| Cursiva grande / papel | 3.86:1 |
| Indicador de foco / papel | 4.92:1 |

La cursiva indicada se usa en titulares grandes; supera 3:1 para texto grande. Se respetan preferencias de movimiento reducido; la transición de tarjetas se activa solo cuando no se solicita reducir movimiento. Formularios con etiquetas y validación nativa; diálogo nativo con cierre y manejo de foco del navegador. Fotografías con texto alternativo y explicaciones de stock.

## Límites de la auditoría

No es una certificación completa WCAG 2.2 AA. No se hizo auditoría exhaustiva con lector de pantalla, zoom de texto al 200%, todos los navegadores, todos los dispositivos ni contraste de cada píxel de fotografías. No se revisó entregabilidad de correos, autenticación ni aislamiento multi-tenant porque esos servicios no existen todavía. No se enviaron mensajes de WhatsApp ni solicitudes reales. Las afirmaciones de trayectoria, condiciones de actividad y documentos profesionales requieren revisión humana independiente.
