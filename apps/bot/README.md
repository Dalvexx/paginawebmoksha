# Bot de WhatsApp de Moksha (fase 1)

Atiende el WhatsApp de Moksha a través de Evolution API. Usa DeepSeek para conversar con la voz de Moksha, y el CMR como única fuente de agenda, precios y cupos.

Se basa en *Moksha - Base de ventas y atención IA.xlsx* (hojas Flujo, Respuestas, Oferta y recursos, y Guía). El conocimiento y los textos fijos están en `knowledge.mjs`.

## Qué hace (fase 1)
- **Información:** responde sobre experiencias, precios, horarios y cupos en vivo (`consultar_agenda`), ubicación, primera vez, comunidad y YouTube.
- **Inscripción:** acuerda la sesión, pide nombre completo, cédula y teléfono de cada participante y crea la **prerreserva** en el CMR (`registrar_prereserva`). Queda una solicitud pendiente por persona en *Web y publicaciones*, con la etiqueta "WhatsApp".
  - La ficha de cliente se reutiliza por cédula o celular; si la persona es nueva, se crea.
  - Después explica el abono de $10.000 y envía los métodos de pago en un mensaje aparte.
- **Avisos al equipo por WhatsApp** (`avisar_equipo`): comprobante recibido, pide una persona, salud, empresas, sesiones personalizadas, cambio de fecha, quejas y errores.
- **Contacto reconocido:** si quien escribe ya es cliente, lo saluda por su nombre y solo le pide confirmar sus datos.

No hace: verificar pagos, confirmar cupos, mover o cancelar inscripciones en el CMR, ni enviar seguimientos programados. Esas tareas quedan en manos del equipo y de fases siguientes.

## Seguridad y pruebas
- **Modo pruebas:** mientras `BOT_ALLOWED` tenga números, el bot solo responde a esos. Si se deja vacío, responde a todos (salida a producción).
- **Comando de prueba:** `/reiniciar` borra la conversación de ese número.
- **Freno anti-bucle:** máximo `BOT_MAX_TURNS_PER_HOUR` respuestas por contacto por hora (20 por defecto). Si se supera, el bot se calla y avisa al equipo una sola vez.
- **Ignora:** grupos, estados, mensajes propios, reacciones y eventos repetidos.
- **Acceso al CMR:** solo por la API interna con la llave de servicio. El CMR nunca devuelve datos de clientes a la web.

## Variables de entorno
| Variable | Ejemplo |
|---|---|
| `BOT_WEBHOOK_TOKEN` | token largo y aleatorio; va en la URL del webhook |
| `EVOLUTION_URL` / `EVOLUTION_KEY` / `EVOLUTION_INSTANCE` | `http://evolution_api:8080` / apikey / `finabotnumber` |
| `BOT_ALLOWED` | `573187440021,573214373957` (vacío = todos) |
| `BOT_TEAM_NOTIFY` | números que reciben los avisos |
| `CMR_URL` / `CMR_HOST` | `http://moksha-crm-app-1:4310` / `127.0.0.1:4310` (Host que acepta el CMR) |
| `MOKSHA_PLATFORM_SERVICE_KEY` | llave de servicio web↔CMR |
| `DEEPSEEK_API_KEY` / `DEEPSEEK_MODEL` | llave / `deepseek-flash` |
| `BOT_DATA_DIR` | carpeta del SQLite con el historial (`/data`) |

Webhook de Evolution (evento `MESSAGES_UPSERT`): `http://moksha-bot:4320/webhook/evolution?token=<BOT_WEBHOOK_TOKEN>`.

## Desarrollo
`npm test` corre pruebas sin red: parseo del webhook, agenda, flujo de prerreserva, modo pruebas, errores y freno anti-bucle.
