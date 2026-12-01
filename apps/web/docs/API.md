# API local y contrato de evolución

El servidor `server.mjs` expone dos endpoints GET/HEAD de solo lectura. No hay servicios externos ni escritura de datos. El servidor escucha únicamente en 127.0.0.1:4173 por defecto. Los filtros del navegador y la API reutilizan `dist/repository.js`.

| Endpoint | Estado | Datos |
|---|---|---|
| `/api/v1/events` | Operativo localmente | Solo `published: true` y `demo: false`. Actualmente lista vacía, porque no se entregaron eventos reales. |
| `/api/demo/v1/events` | Operativo localmente | Seis ejemplos, siempre `demo: true`; nunca aptos para reserva. |
| `/widget/moksha` | Vista local operativa | Agenda de ejemplo de Moksha. Se puede usar como vista integrable en un iframe local. |
| Suscripciones, cuentas, altas, administración | No implementados | No reciben datos ni simulan éxitos. |

Ejemplo: `http://127.0.0.1:4173/api/demo/v1/events?organization=moksha&technique=breathwork`.

Filtros independientes: `organization` (ID estable; acepta el alias documentado `moksha`), `facilitator` (ID), `technique` (ID, principal o secundaria), `modality` (`presencial`, `virtual`, `hibrida`), `format` (`sesion`, `taller`, `retiro`, `seminario`, `otro`), `from`, `to` (fechas inclusivas YYYY-MM-DD en America/Bogota). Un filtro desconocido produce 400; IDs válidos en formato pero no encontrados producen una lista vacía.

`page` comienza en 1, `page_size` predeterminado 20 y máximo 100. `sort=starts_at` (ascendente) o `-starts_at`. En orden ascendente las fechas nulas aparecen al final; en descendente al principio. Desempate por ID estable. Fechas nulas se excluyen cuando se especifica rango. Los horarios se almacenan con desplazamiento UTC explícito; zona inicial America/Bogota. Se prohíben parámetros duplicados.

Respuesta 200:

```json
{"data":[],"meta":{"page":1,"page_size":20,"total":0,"total_pages":0,"sort":"starts_at","timezone":"America/Bogota","demo":false}}
```

Campos públicos del evento: `id`, `slug`, `title`, `summary`, `organization_id`, `main_facilitator_id`, `additional_facilitator_ids`, `technique_id`, `secondary_technique_ids`, `experience_id`, `starts_at`, `ends_at`, `timezone`, `modality`, `format`, `location`, `price_cop`, `price_type`, `status`, `demo`. Fechas, precio y datos ausentes se mantienen `null`. Nunca contiene identidad legal, documentos, correo de suscriptores ni certificados privados.

Error 400:

```json
{"error":{"code":"INVALID_QUERY","field":"page_size","message":"Paginación inválida. El tamaño máximo es 100."}}
```

404 para endpoints inexistentes; 405 y cabecera Allow para métodos distintos de GET/HEAD. No se configura CORS abierto: la integración local es del mismo origen. Un servicio externo real requiere definir orígenes permitidos, límites de consulta, caché y dominio HTTPS.

## Multi-tenant futuro

La API actual es pública, de lectura y sin cuentas. La separación entre organizaciones NO es un sistema de autorización implementado. No hay datos privados en `dist/`. Antes de permitir edición: autenticar en servidor, resolver membresías, comprobar tenant propietario en cada operación y limitar proyecciones públicas. Un administrador de organización no debe poder consultar, mutar ni inferir registros privados de otra. Aplicar pruebas de aislamiento en consultas directas, búsquedas, exportaciones y archivos; filtros visuales no cuentan como autorización.

## Suscripciones futuras

La interfaz actual no hace petición de red. Contrato previsto: POST `/api/v1/event-subscriptions` con event_id, email y consentimiento específico; validación en servidor, persistencia real, verificación de correo y respuesta que evite revelar suscriptores ajenos. UNIQUE(event_id, normalized_email); alta repetida idempotente, token de baja y confirmación almacenados solo como hash. Estados futuros pending/confirmed/unsubscribed. Vincular `account_id` opcional en otra fase. Confirmar en pantalla únicamente después de persistencia y respuesta real. Configurar conservación, responsable y política antes de activar.

## Exportación estática

`node scripts/build.mjs` genera HTML por ruta. Al servir solo `dist` siguen funcionando navegación y filtros locales, pero no los endpoints anteriores. El widget utiliza la capa local de datos del prototipo; en producción se conectará al endpoint público. No existe despliegue remoto.
