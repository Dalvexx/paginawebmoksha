import {config} from './config.js';

const photo='/assets/experiencias/meditacion-virtual.lossless.webp';
const youtube=config.youtube;
const message=text=>`https://wa.me/${config.whatsapp}?text=${encodeURIComponent(text)}`;
const sessionLink=message('Hola, equipo Moksha. Quiero reservar una sesión de meditación virtual en vivo el miércoles de 8:00 a 9:00 p. m. (hora Colombia), por $37.000 COP. ¿Me confirman disponibilidad y medios de pago?');
const monthlyLink=message('Hola, equipo Moksha. Quiero reservar la mensualidad de meditación virtual en vivo: cuatro sesiones los miércoles de 8:00 a 9:00 p. m. (hora Colombia), por $108.000 COP. ¿Me confirman disponibilidad y medios de pago?');
const inquiryLink=message('Hola, equipo Moksha. Quiero conocer más sobre la meditación virtual en vivo de los miércoles. ¿Me orientan?');
const eyebrow=text=>`<p class="bw-eyebrow"><span></span>${text}</p>`;
const button=(label,href,kind='primary',external=false)=>`<a class="bw-btn bw-btn--${kind}" href="${href}"${external?' target="_blank" rel="noopener noreferrer"':''}>${label}<span aria-hidden="true">↗</span></a>`;

const pillars=[
  ['Mente','Entrena tu atención, reconoce tus pensamientos y aprende a dirigir tu enfoque.'],
  ['Emociones','Identifica lo que sientes y desarrolla recursos para responder con mayor claridad.'],
  ['Cuerpo','La respiración y la presencia corporal te ayudan a sostener la práctica.']
];
const practical=[
  ['01','Día','Todos los miércoles','Sesión semanal'],
  ['02','Horario','8:00–9:00 p. m.','Hora Colombia (COT)'],
  ['03','Modalidad','100 % virtual','En vivo por Zoom'],
  ['04','Duración','60 minutos','Enseñanza y práctica']
];
const stages=[
  ['0–5 min','Apertura y conexión','Llegamos al espacio y dejamos atrás el ritmo del día.'],
  ['5–20 min','Enseñanza','Exploramos herramientas para comprender la mente, las emociones y el cuerpo.'],
  ['20–40 min','Meditación guiada','Entrenamos la atención mediante una práctica clara y acompañada.'],
  ['40–50 min','Integración','Reconocemos lo vivido y lo conectamos con situaciones cotidianas.'],
  ['50–60 min','Cierre','Resolvemos preguntas y elegimos una herramienta para continuar.']
];
const situations=[
  'Sientes que tu mente no para y te cuesta estar en el presente.',
  'El estrés y la ansiedad ocupan parte de tu semana.',
  'Quieres crear un hábito de bienestar con acompañamiento.',
  'Buscas claridad mental y herramientas para gestionar tus emociones.',
  'Notas que vives en piloto automático y quieres dirigir tu atención.',
  'Quieres practicar junto a otras personas desde donde estés.'
];

export function virtualMeditationPage(){
  return `<div class="bw-page virtual-meditation-page">
    <section class="virtual-hero" aria-labelledby="virtual-title">
      <img class="virtual-hero__image" src="${photo}" alt="Mujer meditando en casa junto a su computador durante una sesión virtual" width="1536" height="1024" fetchpriority="high">
      <div class="virtual-hero__shade"></div>
      <div class="bw-shell virtual-hero__content bw-reveal">
        <nav class="bw-crumb" aria-label="Migas de pan"><a href="/">Inicio</a><span>/</span><a href="/experiencias/meditacion-presencial">Meditación</a><span>/</span><b>Virtual en vivo</b></nav>
        ${eyebrow('Meditación guiada en directo')}
        <h1 id="virtual-title">Meditación<br><em>virtual en vivo.</em></h1>
        <p class="virtual-hero__tagline">Un espacio para entrenar tu mente y recuperar presencia.</p>
        <p class="virtual-hero__lead">Aprende, medita e integra herramientas para tu vida en un encuentro grupal por Zoom, acompañado por Moksha desde donde estés.</p>
        <div class="bw-actions">${button('Quiero reservar mi cupo','#planes')}${button('Ver detalles','#informacion','outline')}</div>
      </div>
    </section>

    <div class="virtual-next"><div class="bw-shell virtual-next__inner"><div><small>Próxima sesión semanal</small><strong>Miércoles</strong></div><div><strong>8:00–9:00 p. m.</strong><small>Hora Colombia · Zoom</small></div>${button('Reservar cupo',sessionLink,'primary',true)}</div></div>

    <section class="bw-section virtual-space" id="espacio" aria-labelledby="virtual-space-title"><div class="bw-shell virtual-space__grid"><div class="bw-reveal">
      ${eyebrow('El espacio')}<h2 id="virtual-space-title">Más que meditación:<br><em>bienestar que se practica.</em></h2>
      <p>Cada miércoles haces una pausa para salir del piloto automático. Aprendes a reconocer tus pensamientos y emociones, diriges tu atención y practicas con una guía que convierte la meditación en una herramienta para la semana.</p>
      ${button('Hablemos por WhatsApp',inquiryLink,'outline-dark',true)}
    </div><div class="virtual-space__cards">${pillars.map(([title,description],i)=>`<article class="bw-reveal"><span>0${i+1}</span><div><h3>${title}</h3><p>${description}</p></div></article>`).join('')}</div></div></section>

    <section class="bw-section virtual-info" id="informacion" aria-labelledby="virtual-info-title"><div class="bw-shell"><div class="virtual-center-heading bw-reveal">${eyebrow('Información práctica')}<h2 id="virtual-info-title">Todo lo que necesitas saber.</h2><p>Un encuentro semanal en vivo, con enseñanza, práctica guiada e integración.</p></div><div class="virtual-info__grid">${practical.map(([number,label,value,note])=>`<article class="bw-reveal"><span>${number}</span><small>${label}</small><strong>${value}</strong><p>${note}</p></article>`).join('')}</div><div class="virtual-center-action">${button('Reservar mi cupo',sessionLink,'primary',true)}<p>¿Tienes preguntas? <a href="${inquiryLink}" target="_blank" rel="noopener noreferrer">Escríbenos por WhatsApp.</a></p></div></div></section>

    <section class="bw-section virtual-journey" id="como-funciona" aria-labelledby="virtual-journey-title"><div class="bw-shell virtual-journey__grid"><div class="virtual-journey__intro bw-reveal">${eyebrow('La sesión')}<h2 id="virtual-journey-title">¿Qué sucede en los<br><em>60 minutos?</em></h2><p>Cada sesión tiene una estructura clara y progresiva. Sabes qué esperar y para qué sirve cada momento.</p>${button('Quiero unirme',sessionLink,'primary',true)}</div><ol class="virtual-journey__steps">${stages.map(([time,title,description],i)=>`<li class="bw-reveal"><span class="virtual-journey__number">${String(i+1).padStart(2,'0')}</span><div><small>${time}</small><h3>${title}</h3><p>${description}</p></div></li>`).join('')}</ol></div></section>

    <section class="bw-section virtual-audience" aria-labelledby="virtual-audience-title"><div class="bw-shell"><div class="virtual-center-heading bw-reveal">${eyebrow('Es para ti')}<h2 id="virtual-audience-title">Este espacio es para ti si...</h2><p>Reconócete en alguna de estas situaciones.</p></div><div class="virtual-audience__grid">${situations.map(item=>`<article class="bw-reveal"><span aria-hidden="true">✓</span><p>${item}</p></article>`).join('')}</div><div class="virtual-center-action">${button('Sí, este espacio es para mí','#planes')}</div></div></section>

    <section class="bw-section virtual-youtube" aria-labelledby="virtual-youtube-title"><div class="bw-shell"><div class="virtual-youtube__panel bw-reveal"><span class="virtual-youtube__icon" aria-hidden="true">▶</span>${eyebrow('También puedes practicar gratis')}<h2 id="virtual-youtube-title">Contenido gratuito en <em>YouTube.</em></h2><p>Medita con Moksha reúne prácticas guiadas y herramientas de bienestar para acompañarte entre sesiones.</p><div class="virtual-youtube__topics"><span>Meditaciones guiadas</span><span>Técnicas de respiración</span><span>Herramientas para tu día</span></div><div class="bw-actions">${button('Ver canal de YouTube',youtube,'primary',true)}${button('Quiero el espacio en vivo','#planes','outline')}</div></div></div></section>

    <section class="bw-section virtual-pricing" id="planes" aria-labelledby="virtual-pricing-title"><div class="bw-shell"><div class="virtual-center-heading bw-reveal">${eyebrow('Inversión')}<h2 id="virtual-pricing-title">Regálate este espacio.</h2><p>Elige una sesión o crea continuidad con cuatro encuentros durante el mes.</p></div><div class="virtual-pricing__grid"><article class="virtual-plan bw-reveal"><span class="virtual-plan__kicker">Por sesión</span><div class="virtual-plan__price"><strong>$37.000</strong><span>COP · una sesión</span></div><p>Una sesión grupal de 60 minutos en vivo.</p><ul><li>Acceso por Zoom</li><li>Meditación guiada</li><li>Enseñanza e integración</li><li>Confirmación de cupo por WhatsApp</li></ul>${button('Reservar sesión',sessionLink,'primary',true)}</article><article class="virtual-plan virtual-plan--featured bw-reveal"><span class="virtual-plan__badge">Mejor continuidad</span><span class="virtual-plan__kicker">Mensualidad · 4 sesiones</span><div class="virtual-plan__price"><strong>$108.000</strong><span>COP · cuatro sesiones</span></div><p>Un encuentro en vivo cada miércoles para sostener tu práctica.</p><ul><li>Cuatro sesiones por Zoom</li><li>Meditación guiada en vivo</li><li>Enseñanza e integración</li><li>Continuidad semanal</li></ul>${button('Quiero la mensualidad',monthlyLink,'primary',true)}</article></div><p class="virtual-pricing__note">Nuestro equipo confirma disponibilidad, medios de pago y acceso a Zoom por WhatsApp.</p></div></section>

    <section class="virtual-closing" aria-labelledby="virtual-closing-title"><div class="bw-shell virtual-closing__content bw-reveal">${eyebrow('Listo para empezar')}<h2 id="virtual-closing-title">Regálate este espacio.<br><em>Nos vemos el miércoles.</em></h2><p>Entrena tu mente en compañía y lleva herramientas concretas a tu semana. Escríbenos para confirmar tu cupo.</p>${button('Reservar mi cupo ahora',sessionLink,'primary',true)}<small>También puedes <a href="${monthlyLink}" target="_blank" rel="noopener noreferrer">consultar la mensualidad</a>.</small></div></section>
  </div>`;
}
