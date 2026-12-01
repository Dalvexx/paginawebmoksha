# Proyecto consolidado

La aplicación actual está completa en esta carpeta. El acceso principal es **ABRIR MOKSHA.cmd**: abre la web y mantiene conectado el CMR. Los accesos internos y `npm start` usan el mismo inicio y la misma base actual.

## Material conservado

- 115 originales únicos están en `originales/web`, `originales/testimonios` y `originales/tienda`.
- Los archivos históricos únicos de ambas instalaciones anteriores están archivados privadamente en `.local-data/organizacion-2026-11-20/historico-unico.zip`.
- `respaldo-plataforma.zip`, en esa misma carpeta privada, conserva la versión actual previa a retirar las otras instalaciones.
- Siete bases SQLite fueron respaldadas y comprobadas en `bases/actual` y `bases/anterior`. Las configuraciones históricas, incluida la de MySQL, se conservaron en el archivo privado; no se mezclaron con los datos actuales.
- `manifest.json` relaciona cada archivo anterior con su copia verificada mediante SHA-256. Los 4.539 archivos no regenerables de las carpetas anteriores están contemplados; los perfiles temporales de navegador usados para pruebas se conservan en su estado de respaldo y se consideran caché generada.
- Las dependencias repetidas de las instalaciones antiguas se retiraron; se mantienen las dependencias de la aplicación actual y los archivos necesarios para reinstalarlas.

## Limpieza

Se identificaron 2.623 archivos repetidos por contenido. Las dos copias de trabajo antiguas, tras respaldar y verificar el material único, se enviaron a la Papelera. No hay otro proyecto activo en ellas.

La carpeta vacía `Pagina web moksha` del escritorio puede seguir visible mientras Codex mantiene abierto este chat. No contiene archivos. Hay un auxiliar que comprueba que siga vacía y la traslada al respaldo cuando Windows la libera; su estado queda en `retiro-pendiente.json`. El auxiliar nunca borra archivos nuevos que aparezcan en esa carpeta y deja de esperar después de siete días.

## Comprobación

- Compilación correcta de las 138 rutas.
- 107 pruebas aprobadas, también tras retirar todos los archivos de las ubicaciones antiguas.
- Arranque desde cero mediante el acceso principal, web y CMR conectados.
- Revisión visual del cancionero actual y del acceso privado al CMR.
- Se comprobó que los datos actuales coincidían con el respaldo tras el reinicio. Se conservaron además las nuevas ediciones realizadas durante la organización y se guardó un respaldo final íntegro en `bases/estado-final`, sin reemplazar ni restaurar la base activa.

Para abrir o seguir editando el proyecto, selecciona **Moksha plataforma**. No uses la carpeta vacía anterior.
