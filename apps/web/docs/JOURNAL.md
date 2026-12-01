# MOKSHA / JOURNAL

## Primera etapa implementada

Portada editorial, cinco archivos temáticos, sección de Ciencia del bienestar y siete artículos de muestra navegables. Los tres borradores anteriores conservan ese estado; los cuatro textos nuevos también son borradores de diseño. Ninguno tiene fecha de publicación aprobada ni entra al sitemap. Los enlaces llevan a una sola URL por artículo, incluso cuando figura en Ciencia y en su tema.

La suscripción se muestra como próxima. El formulario general existente solo guarda solicitudes y no envía la revista; no se usa aquí para prometer avisos automáticos.

## Modelo editorial para la siguiente etapa

Cada artículo necesitará: identificador estable, slug único, título, resumen, cuerpo por bloques, fotografía o ilustración con texto alternativo, tema principal, tipo, etiquetas, indicador de Ciencia del bienestar, firma personal o colectiva, fuentes, revisor, siguiente paso, estado, fecha de publicación y fecha de actualización. Las cuentas serán individuales. El equipo podrá redactar y revisar; solo los administradores del blog podrán publicar.

El flujo previsto es **borrador → revisión → aprobado → publicado**. Solo el estado publicado generará HTML indexable, metadatos `Article` o `BlogPosting` y entrada en el sitemap. Las previsualizaciones y los borradores seguirán excluidos de la indexación. Elegiremos el gestor de contenidos, gestionado o propio, antes de implementar esa etapa.

## Correo editorial posterior

Cuando haya proveedor de correo, la suscripción requerirá consentimiento y baja. Una transición inicial a `publicado` creará un solo aviso por artículo. Las correcciones y cambios posteriores de un artículo ya publicado no dispararán otro envío.
