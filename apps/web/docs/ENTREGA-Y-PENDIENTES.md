# Mapa, decisiones y pendientes

## Recorridos principales

- Inicio → Experiencias → landing individual → consulta contextual por WhatsApp.
- Inicio / experiencia / perfil / organización → Agenda → evento → perfil principal y organización → vista previa de consulta demo.
- Inicio → Blog → artículo → autor enlazado → otros artículos.
- Inicio → Medita con Moksha → canal oficial o meditación virtual.
- Inicio / metodología → procesos personalizados → conversación humana.
- Academia → ficha de programa de ejemplo → perfiles / Centro para Facilitadores.
- Pie de página → Ecosistema → área personal, paneles, administración e integraciones.

Rutas base: `/`, `/moksha`, `/metodologia`, `/experiencias`, `/experiencias/[slug]`, `/procesos-personalizados`, `/agenda`, `/eventos/[slug]`, `/comunidad`, `/facilitadores`, `/facilitadores/[slug]`, `/organizaciones/moksha`, `/blog`, `/blog/[slug]`, `/medita-con-moksha`, `/academia`, `/academia/como-sera-un-programa`, `/ecosistema`, `/ecosistema/[slug]`, `/widget/moksha`, `/contacto`, `/privacidad`, `/creditos`. Ruta desconocida: 404 real.

## Estado de funciones

Operativas: páginas, relaciones, filtros, calendario, búsqueda, preguntas frecuentes, menú móvil, enlaces WhatsApp, acceso YouTube, API de lectura local y generación HTML. No se envía ningún mensaje automáticamente.

Demostrativas: agenda/fechas/estados, asignaciones de facilitadores, perfiles sin identidades inventadas y artículos borrador. El formulario de novedades ya persiste registros y controla duplicados en el servidor local. La entrega de campañas, la confirmación por correo y la baja automática siguen pendientes de un proveedor de email marketing.

Futuras: Academia comercial, cuentas, gestión de perfiles, paneles de organizaciones, administración, CMS, categorías editables y herramientas de marketing/IA. Su propósito está representado mediante pantallas. Letras de canciones previstas solo como posible tipo de contenido futuro; no se construyó biblioteca musical.

## Dirección visual

Composición editorial con titulares grandes en Georgia, navegación/cuerpo Manrope y DM Sans, verde profundo #203C32, papel #FBFAF6 y amarillo #EFD169. El arco de la fotografía principal y el ritmo de espacios abiertos representan una pausa. Colores provisionales, al no haberse recibido logo. Imagen colombiana de Guatapé, explícitamente sin atribuirla a la sede de Villavicencio. Foto humana ilustrativa para meditación y comunidad; no se usa stock como identidad de profesionales.

## Modelo de datos

Persona privada → perfil público; persona ↔ organización mediante membresías y roles. Evento pertenece a organización (`tenantId`) y exige facilitador principal, organización y técnica; admite acompañantes y técnicas secundarias. Artículo enlaza autor, que puede no ser facilitador. Curso pertenece a tenant y vincula perfiles. Suscripción futura pertenece a evento/tenant, con cuenta opcional. Categorías tienen nombre, slug, descripción, estado y criterios de revisión.

La implementación usa IDs estables y una capa común; no realiza comparaciones de nombres para asignar propiedad. `docs/modelo.ts` separa contratos públicos y privados. NO hay acceso privado implementado ni permisos activos. NOA y Primeros Auxilios permanecen como menciones del brief pendientes de aclaración documental; no se inventó su significado ni se adjudicaron como credenciales.

## Pendientes concretos antes de publicar

1. Recibir logo original y confirmar colores; reemplazar fotos de stock por propias con permisos.
2. Confirmar dirección exacta, fechas, horas de inicio/fin, precios, cupos, modalidades y condiciones de cada encuentro.
3. Recibir nombres públicos, bios, especialidades, fotos y evidencias de formación de facilitadores; aprobar autorías y aviso de independencia.
4. Documentar los antecedentes declarados y evitar duplicar participaciones institucionales. Definir metodología de conteo antes de cualquier cifra agregada de impacto.
5. Revisar con profesionales competentes los alcances y requisitos de las actividades, particularmente prácticas intensas y páginas de sustancias; revisión independiente del marco aplicable y actividad concreta antes de cualquier activación comercial.
6. Aprobar textos editoriales, metadatos por página y fuentes. Revisar el lenguaje general y la distinción entre bienestar y atención clínica.
7. Configurar servicio de correo, persistencia, consentimiento, duplicados, baja, protección de datos y política definitiva antes de activar seguimiento.
8. Para paneles: autenticación real, roles, permisos en servidor, aislamiento por tenant, seguridad de evidencias privadas y pruebas específicas.
9. Definir dominio y alojamiento solo con autorización; separar datos de revisión de oferta aprobada. Eliminar noindex únicamente de páginas públicas definitivas. No publicar los ejemplos ni contratos privados como datos de perfiles.

Ninguno de estos materiales faltantes impide evaluar y navegar el boceto local. Sí impiden declararlo listo para producción.
