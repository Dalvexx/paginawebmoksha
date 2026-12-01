Estado actual: proyecto consolidado en esta carpeta. Usa ABRIR MOKSHA.cmd; consulta README.md y ORGANIZACION.md. Las referencias siguientes a otras carpetas son historial previo a la consolidación.

# Inicio y cancionero — ajustes de noviembre de 2026

La versión integrada está en `Moksha plataforma`. Iniciarla desde esta carpeta con `npm run dev`: levanta la web en 4174, el CMR en 4310 y la redirección del acceso anterior en 4173. Ejecutar el servidor de la copia antigua `Pagina web moksha` no inicia el CMR ni comparte su conexión.

Cambios:
- Apertura de Inicio ligada a imágenes decodificadas y fuentes visibles, con entrega del logo a la cabecera y entrada escalonada del contenido. Liberación segura ante errores, navegación con ancla y movimiento reducido.
- Pausa y reanudación de las animaciones al salir de pantalla o cambiar de pestaña.
- Perfiles musicales resueltos desde la base compartida en las lecturas públicas y editoriales. La actualización de Spotify conserva los perfiles internos y los créditos manuales.
- Tarjeta breve bajo el banner del cancionero y sección de escucha tras Journal, con la portada real y el enlace aportado. Imagen WebP de 996 bytes; sin reproductor externo en la carga inicial.
- Botones de acceso en amarillo Moksha, con reflejo sutil y foco de teclado visible.

Validación: 107 pruebas aprobadas (1 de integración HTTP, 61 del CMR, 45 de la web); compilación de 138 rutas correcta. Comprobación visual en escritorio, tableta de 820 px y móvil de 390 px. Búsqueda por artista, enlaces internos y paginación comprobados. Los documentos públicos y borradores de la base real conservan la misma huella antes y después; sigue pendiente la revisión de Colibrí dorado.

Capturas y registros: `artifacts/inicio-musica/`.

El acceso `ABRIR MOKSHA.cmd` de la carpeta anterior ahora delega al lanzador compartido `scripts/abrir.ps1`. Lo mismo ocurre con `node server.mjs` y `npm start` en esa carpeta. El lanzador verifica `/api/platform/health`, que confirma la conexión autenticada entre web y CMR, y reutiliza los procesos existentes. Una apertura antigua que haya registrado su PID se retira de forma controlada; no se detienen procesos desconocidos por ocupar un puerto.
