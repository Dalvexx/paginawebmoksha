# Editar el hero desde la página

1. En el inicio, pulsa **Editar carrusel**, abajo a la derecha de la fotografía.
2. Selecciona una diapositiva o pulsa **Añadir fotografía**. Se admiten de 1 a 12.
3. Sube un JPG, PNG o WebP de hasta 8 MB. Puede llevar su titular integrado: la web no añade texto superior.
4. Escribe la descripción accesible, incluyendo el texto que esté dentro de la foto para quienes usan lector de pantalla.
5. Edita el texto inferior y los nombres/enlaces de los dos botones. Usa rutas como `/experiencias` o enlaces completos `https://…`.
6. Ajusta posición horizontal, distancia desde abajo, ancho y tamaño del bloque. Texto y botones se mueven juntos. Puedes modificar encuadre, ajuste completo/recortado y sombra inferior por cada imagen.
7. **Ver en la página** cierra el editor conservando la vista previa sin guardar. Vuelve a abrirlo para continuar.
8. **Guardar carrusel** conserva la configuración realmente en el proyecto. El mensaje confirma la escritura solo después de la respuesta del servidor.

Las flechas inferiores cambian fotografía, texto, enlaces y ajustes a la vez. No hay avance automático que interrumpa la lectura. En móvil el bloque se acomoda abajo para evitar salir de pantalla; el encuadre de la foto sigue siendo configurable. Una fotografía con letras integradas puede recortarse en vertical: utiliza «Ver la imagen completa» si necesitas conservar todo el diseño.

Recomendación: prepara cada banner en 1920 × 800 px (proporción 12:5) y deja espacio inferior para los botones. No uses datos privados en imágenes para la web. Se mantienen dos fotografías de stock como ejemplo, sin titular integrado, hasta que cargues tus piezas.

## Archivos y límites

- Configuración persistente: `dist/data/hero.json`.
- Fotografías cargadas: `dist/assets/hero/` (copias; no se modifica el archivo original).
- Al quitar una diapositiva no se borra físicamente su fotografía, para evitar pérdida accidental.
- El editor funciona con el servidor local y guarda en disco, no en una cuenta externa ni en el almacenamiento del navegador.
- API local: GET/PUT `/api/local/hero`, POST `/api/local/hero-image`. Escrituras JSON limitadas al origen local y cabecera del editor; imágenes con tamaño y formato validados.
- No es un CMS público con autenticación. Antes de publicar, retirar el editor y sus endpoints o añadir autenticación y permisos adecuados.
- Para regenerar una exportación estática después de editar: `node scripts/build.mjs`. La vista local utiliza la configuración guardada inmediatamente, sin reiniciar.

Verificado: cambio de diapositiva y enlace, editor por fotografía, carga de una imagen local de prueba, guardado real y lectura desde disco. La imagen de prueba es una copia de la fotografía de stock ya incluida en el proyecto.
