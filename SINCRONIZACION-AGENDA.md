# Agenda y CMR

La base activa es `.local-data/cmr/moksha.sqlite`. La web integrada (4174) consulta al CMR (4310) por una conexión interna autenticada. El acceso anterior (4173) redirige a 4174 al ejecutar `npm run dev` desde esta carpeta.

- Los eventos especiales se crean en CMR → Programaciones → Eventos activos. Se publican desde Web y publicaciones. Tentativos, cancelados, eliminados y pasados no se ofrecen para reservar.
- Las clases se gestionan en Programaciones → Programación habitual activa. Una programación activa ofrece sus fechas confirmadas en la web. Pausarla retira sus fechas; reanudarla recupera las futuras. Editar próximas actualiza el conjunto; editar una fecha conserva una excepción.
- Los precios base se editan en Servicios. Las siete programaciones importadas siguen su servicio correspondiente. Los acuerdos de inscripciones existentes se conservan.
- Las solicitudes hechas mediante «Solicitar cupo en Moksha» llegan a Web y publicaciones. Confirmarlas crea el cliente/inscripción y descuenta disponibilidad. WhatsApp conserva su flujo de conversación y no crea una inscripción por sí mismo.

Se importaron los seis tipos de clase existentes con siete horarios (dos de Mindfulness), precios, descripciones y fotografías. Se conservaron los valores iniciales del formulario CMR para cupos (12) y facilitador (Tomás); reserva inicial sin anticipo. Estos campos pueden ajustarse desde Programaciones. La promoción 2×1 corresponde al jueves por la tarde.

No quedaron eventos especiales ni solicitudes de prueba en la base activa. Las pruebas HTTP usan bases temporales independientes.

Verificación: `node --test tests/platform-http.test.mjs apps/cmr/tests/platform.test.mjs apps/cmr/tests/programming.test.mjs apps/cmr/tests/lifecycle.test.mjs apps/cmr/tests/services.test.mjs`.

El respaldo previo está en `.local-data/backups/moksha-before-weekly-sync-20261116-114606.sqlite`. Las carpetas originales de los proyectos se conservan como antecedentes; el trabajo integrado está en esta carpeta.
