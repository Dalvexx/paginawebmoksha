# Actualización visual de marca

Esta revisión reemplaza la paleta provisional verde del primer boceto.

- Amarillo: **#FFC700**, medido directamente en los píxeles opacos del isotipo original.
- Base: gris muy oscuro **#202020**, blanco **#FFFFFF** y grises neutros para superficies y textos.
- El verde queda reservado para acentos especiales y fotografías; no se utiliza como base de la interfaz.
- Isotipo original centrado en la cabecera, sin letras ni deformaciones. Tres enlaces a la izquierda: Experiencias, Agenda y Metodología; menú lateral izquierdo con el resto. Botón amarillo a la derecha.
- Footer basado en la referencia aportada: panel de marca oscuro, panel de enlaces claro, emblema destacado y conversación por WhatsApp. No se añadió una suscripción de correo ficticia.

## Archivos de identidad utilizados

Copias intactas de `isotipo amarillo.png` y `imagotipov2.png`, aportadas por el propietario desde `E:/INFORMACIÓN/Moksha/PRODUCCIÓN/moksha/logos/`. Se sirven como `dist/assets/isotipo-amarillo.png` y `dist/assets/moksha-blanco.png`. Los originales no se modificaron. La transparencia conserva la estrella al mostrarla sobre fondo oscuro.

Estilos nuevos de cabecera, menú y footer: `dist/brand.css`. Paleta global neutralizada en `dist/styles.css`. Configuración de identidad: `dist/config.js`. Cabecera y footer: `dist/render.js`.

## Comprobación

Generadas nuevamente 45 páginas. Ocho pruebas existentes aprobadas. Revisión visual en escritorio (1440 px) y móvil (390 px), sin desbordamiento horizontal en la portada, footer y blog examinados. Apertura del menú, cierre con Escape, retorno del foco al botón y navegación al blog verificados. Modal nativo para mantener foco y bloquear interacción con el fondo; movimiento reducido respetado.

El logo ya fue recibido y aplicado: este punto sustituye cualquier mención histórica a logo pendiente en la documentación inicial. Permanecen los pendientes de agenda, perfiles, fotografías propias e integraciones del boceto.
