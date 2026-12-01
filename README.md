# Moksha

En macOS, abre **apps/web/Abrir Moksha.command** con doble clic para iniciar la web y el CMR y abrir Safari. Deja Terminal abierta mientras uses la plataforma.

Abre **ABRIR MOKSHA.cmd** con doble clic. Es el acceso principal: inicia la página y el CMR conectados y reutiliza la misma instancia si ya está abierta.

- Página: http://127.0.0.1:4174/
- CMR: http://127.0.0.1:4310/
- El acceso anterior por 4173 redirige a la página actual.

## Qué hay en esta carpeta

- `apps/web`: página, Journal, cancionero y panel editorial.
- `apps/cmr`: centro de mando y sus servicios.
- `.local-data/cmr`: datos y cuentas actuales. No borrar.
- `originales`: fotos, videos, fuentes y materiales originales conservados fuera de la página pública.
- `.local-data/organizacion-2026-11-20`: respaldo privado, archivos históricos únicos, bases anteriores e inventario de organización. No es otra instalación ni se usa para arrancar.
- `artifacts`: comprobaciones y capturas de la aplicación actual.

Los accesos internos del CMR y la web también pasan por el mismo iniciador. No es necesario abrir otros proyectos ni otras bases.

## Desarrollo

Instala Git LFS antes de clonar para descargar los tres videos grandes de la web. Si ya clonaste el repositorio, ejecuta `git lfs pull` después de instalarlo.

Requiere Node.js 24 o posterior. `npm start` inicia en segundo plano; `npm run dev` inicia en primer plano; `npm test` ejecuta las pruebas; `npm run build` genera las páginas. La web conserva sus fuentes editables en `apps/web/dist`; no borres esa carpeta como si fuera solo una salida desechable.
