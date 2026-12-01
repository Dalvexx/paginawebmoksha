const assets='/assets/metodologia/';
const booking='/experiencias/meditacion-presencial#reservar-meditacion';
const paths={
  eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  focus:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3"/>',
  connection:'<circle cx="6" cy="7" r="3"/><circle cx="18" cy="7" r="3"/><path d="M1 21v-3a5 5 0 0 1 10 0v3m2 0v-3a5 5 0 0 1 10 0v3M9 7h6"/>',
  chat:'<path d="M21 11a9 9 0 0 1-9 9H5l-4 3V11a10 10 0 1 1 20 0Z"/><path d="M7 9h9m-9 5h6"/>',
  lotus:'<path d="M12 21C7 19 4 15 4 9c4 1 7 4 8 8 1-4 4-7 8-8 0 6-3 10-8 12Zm0-4c-4-4-4-8 0-14 4 6 4 10 0 14ZM4 14H1c2 5 6 8 11 7 5 1 9-2 11-7h-3"/>',
  breath:'<path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h6a3 3 0 1 1-3 3"/>',
  sound:'<path d="M3 10v4m4-8v12m5-16v20m5-16v12m4-8v4"/>',
  snow:'<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3M3 10l4-1-1-4m15 9-4 1 1 4M3 14l4 1-1 4m15-9-4-1 1-4"/>',
  compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5L16 8Z"/>',
  hand:'<path d="M3 12h4l3 3h5a2 2 0 0 1 0 4h-5l-4-2H3m12-2 5-5a2 2 0 0 1 3 3l-5 6-4 2H9M12 9s-5-3-5-6a3 3 0 0 1 5-2 3 3 0 0 1 5 2c0 3-5 6-5 6Z"/>',
  circle:'<circle cx="12" cy="12" r="9"/><path d="m7 12 3 3 7-7"/>',
  repeat:'<path d="M20 8a9 9 0 1 0 1 8M20 2v7h-7"/>',
  leaf:'<path d="M20 3C8 1 1 7 5 16c9 4 16-1 15-13ZM4 21 16 9"/>'
};
const icon=name=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
const eyebrow=text=>`<p class="mp-eyebrow"><span></span>${text}</p>`;
const cta=(text,href,secondary=false)=>`<a class="mp-button${secondary?' mp-button--outline':''}" href="${href}">${text}<span aria-hidden="true">↗</span></a>`;

export const methodologyPillars=[
  {name:'Reconocer',verb:'Ver lo que sucede en mí',icon:'eye',text:'Todo comienza por observar. Reconocer nuestras emociones, pensamientos, sensaciones y patrones es abrir la posibilidad de comprender aspectos de nosotros mismos que muchas veces pasan desapercibidos.',question:'¿Qué está sucediendo dentro de mí?'},
  {name:'Consciencia',verb:'Observar y comprender',icon:'focus',text:'Aprendemos a observar lo que sucede en nuestro interior con mayor claridad, desarrollando la capacidad de estar presentes y responder de manera más consciente a nuestras experiencias.',question:'¿Cómo me relaciono con lo que siento?'},
  {name:'Conexión',verb:'Integrar y actuar',icon:'connection',text:'Llevamos lo aprendido a nuestra relación con nosotros mismos, con los demás y con la vida. Integramos nuestras reflexiones en decisiones, hábitos y acciones que nos permitan vivir de una manera más consciente.',question:'¿Qué llevo de esta experiencia a mi vida?'}
];
const moments=[
  ['Escucha y orientación','Comprendemos qué buscas, cómo llegas y qué experiencia tiene sentido para tu momento.'],
  ['Apertura y focalización','Abrimos un espacio de confianza, explicamos la práctica y reconocemos aquello que quieres trabajar.'],
  ['Experiencia consciente','Guiamos la herramienta elegida con presencia, orientación y acompañamiento humano.'],
  ['Integración','Damos espacio para expresar, comprender lo vivido y relacionarlo con tu realidad cotidiana.'],
  ['Continuidad','Compartimos herramientas para practicar fuera de Moksha y sostener lo aprendido con autonomía.']
];
const tools=[
  ['Meditación y mindfulness','Atención · Presencia','Entrenar la mente, reconocer los pensamientos y desarrollar una relación más consciente con lo que vivimos.','meditacion.webp','Participantes en una práctica de meditación en Moksha','/experiencias/meditacion-presencial','lotus'],
  ['Personal Breathwork','Cuerpo · Emoción','Explorar la respiración, reconocer la carga corporal y abrir un espacio para la expresión emocional y la integración.','breathwork.webp','Acompañamiento durante una experiencia de Personal Breathwork','/experiencias/breathwork','breath'],
  ['Sonoterapia','Sonido · Escucha','Un encuentro con el gong y los cuencos en vivo para hacer una pausa, escuchar el cuerpo y cultivar el descanso.','sonoterapia.webp','Gong y cuencos durante una sesión de sonoterapia','/clases?clase=sonoterapia','sound'],
  ['Inmersión en hielo','Presencia · Respuesta','Observar nuestra relación con la incomodidad y practicar una respuesta consciente en una experiencia guiada de exposición al frío.','hielo.webp','Inmersión en hielo guiada en Moksha','/experiencias/inmersion-en-hielo','snow']
];

export function methodologyPage(){
  return `<div class="methodology-page">
    <section class="mp-hero" aria-labelledby="methodology-title">
      <img class="mp-hero__background" src="${assets}fondo.webp" alt="" width="1920" height="800" fetchpriority="high">
      <div class="mp-shell mp-hero__grid">
        <div class="mp-hero__copy" data-mp-reveal><nav class="mp-breadcrumb" aria-label="Migas de pan"><a href="/">Inicio</a><span>/</span><span>Nuestra metodología</span></nav>${eyebrow('El fundamento de cada experiencia')}<h1 id="methodology-title">Nuestra<br>metodología<span>.</span></h1><p class="mp-hero__statement">La experiencia es el comienzo.<br><strong>Lo que haces con ella es lo que importa.</strong></p><div class="mp-actions">${cta('Conoce nuestro camino','#pilares-moksha')}${cta('Vive una experiencia',booking,true)}</div></div>
        <figure class="mp-hero__photo" data-mp-reveal><img src="${assets}encuentro.webp" alt="Círculo de palabra y encuentro entre participantes en Moksha" width="1400" height="788"><figcaption>El método permanece,<br>aunque la herramienta cambie.</figcaption></figure>
      </div>
    </section>

    <section class="mp-section mp-pillars" id="pilares-moksha" aria-labelledby="pillars-title"><div class="mp-shell">
      <div class="mp-heading" data-mp-reveal><div>${eyebrow('Reconocer · Consciencia · Conexión')}<h2 id="pillars-title">Un camino para<br><em>volver a ti.</em></h2></div><div><p>En Moksha creemos que el bienestar va más allá de sentirse bien por un momento. Es aprender a comprendernos, reconocer lo que sucede dentro de nosotros y desarrollar herramientas para vivir con mayor consciencia, equilibrio y sentido.</p><p>Nuestra metodología integra conocimientos contemporáneos sobre el bienestar humano, prácticas contemplativas y herramientas experienciales.</p></div></div>
      <div class="mp-pillar-grid">${methodologyPillars.map((p,i)=>`<article class="mp-pillar" data-mp-reveal><div class="mp-card-top"><span class="mp-number">0${i+1}</span><span class="mp-icon">${icon(p.icon)}</span></div><p class="mp-overline">${p.verb}</p><h3>${p.name}</h3><p>${p.text}</p><div class="mp-pillar__question">${p.question}</div></article>`).join('')}</div>
      <p class="mp-pillar-note" data-mp-reveal>No buscamos ofrecer respuestas universales. <strong>Creamos espacios para que cada persona pueda descubrir, comprender y construir las suyas.</strong></p>
    </div></section>

    <section class="mp-section mp-accompany mp-dark" id="como-te-acompanamos" aria-labelledby="accompany-title"><div class="mp-shell">
      <div class="mp-heading" data-mp-reveal><div>${eyebrow('Cómo te acompañamos')}<h2 id="accompany-title">Cada experiencia<br>tiene un <em>propósito.</em></h2></div><p>Integramos orientación, espacios de expresión, prácticas guiadas y momentos de reflexión. Estos momentos se adaptan a la naturaleza de cada actividad y a las personas que la viven.</p></div>
      <div class="mp-accompany__grid"><figure class="mp-accompany__photo" data-mp-reveal><img src="${assets}circulo.webp" alt="Personas compartiendo un círculo de palabra en el espacio de Moksha" width="800" height="960" loading="lazy"><figcaption>${icon('chat')}<span><strong>El círculo de palabra</strong>Un espacio para escucharnos. Compartir es una invitación, nunca una obligación.</span></figcaption></figure><ol class="mp-journey">${moments.map(([name,text],i)=>`<li data-mp-reveal><span class="mp-number">0${i+1}</span><div><h3>${name}</h3><p>${text}</p></div></li>`).join('')}</ol></div>
    </div></section>

    <section class="mp-section mp-tools" aria-labelledby="tools-title"><div class="mp-shell">
      <div class="mp-heading" data-mp-reveal><div>${eyebrow('Más que una técnica')}<h2 id="tools-title">Diferentes caminos.<br><em>Un mismo fundamento.</em></h2></div><p>La meditación, el breathwork, la sonoterapia y nuestras demás herramientas no son el destino. Son diferentes caminos para explorar el cuerpo, la mente y las emociones.</p></div>
      <div class="mp-tools-grid">${tools.map(([name,kicker,text,img,alt,href,shape])=>`<article class="mp-tool" data-mp-reveal><img src="${assets}${img}" alt="${alt}" width="700" height="440" loading="lazy"><div><span class="mp-tool__icon">${icon(shape)}</span><p class="mp-overline">${kicker}</p><h3>${name}</h3><p>${text}</p>${cta('Conoce la experiencia',href)}</div></article>`).join('')}</div>
      <div class="mp-tools-note" data-mp-reveal>${icon('leaf')}<p><strong>El sentido está en cómo las integramos.</strong> Emoción, simbología, naturaleza, regulación y repetición dan forma a un recorrido que continúa en tu vida cotidiana.</p></div>
      <div class="mp-organizations" data-mp-reveal><p>Este mismo fundamento guía nuestras experiencias para equipos y organizaciones.</p>${cta('Bienestar para empresas','/experiencias/procesos-para-empresas')}</div>
    </div></section>

    <section class="mp-section mp-integration mp-dark" aria-labelledby="integration-title"><div class="mp-shell mp-integration__grid">
      <figure class="mp-integration__photo" data-mp-reveal><img src="${assets}integracion.webp" alt="Escritura y reflexión personal como parte de la integración" loading="lazy" width="317" height="380"><figcaption>Comprender. Dar sentido. Actuar.</figcaption></figure>
      <div class="mp-integration__copy" data-mp-reveal>${eyebrow('La integración transforma')}<h2 id="integration-title">No se trata solamente<br>de lo que <em>sientes.</em></h2><p>Una experiencia puede despertar emociones profundas, generar tranquilidad, abrir nuevas preguntas o simplemente ofrecer un momento de presencia. No existe una única manera de vivirla.</p><p><strong>La intensidad emocional no determina el valor de una experiencia.</strong> Por eso damos tanta importancia a la integración: el espacio donde comprendemos lo vivido y descubrimos cómo llevar esos aprendizajes a nuestra realidad cotidiana.</p><div class="mp-reflections"><span>¿Qué reconocí?</span><span>¿Qué comprendí?</span><span>¿Qué haré diferente?</span></div><p class="mp-integration__closing">La experiencia revela.<br><em>La integración transforma.</em></p>${cta('Comienza tu práctica',booking)}</div>
    </div></section>

    <section class="mp-section mp-commitment" aria-labelledby="commitment-title"><div class="mp-shell">
      <div class="mp-heading" data-mp-reveal><div>${eyebrow('Acompañamiento humano')}<h2 id="commitment-title">Acompañamos<br><em>tu proceso.</em></h2></div><div><p>Creemos en un acompañamiento humano, respetuoso y responsable. Nuestros facilitadores orientan las experiencias, cuidan los espacios de participación y promueven la escucha, el autoconocimiento y la autonomía.</p><p>Cada proceso es diferente. Y cada persona merece ser escuchada desde su propia historia, sus necesidades y su momento de vida.</p></div></div>
      <div class="mp-commitment-grid">${[
        ['eye','Escuchar sin imponer','Te ayudamos a observar tu experiencia sin imponer interpretaciones, respuestas o creencias.'],
        ['hand','Respetar tu ritmo','Cuidamos los límites y las condiciones de participación de cada práctica. La profundidad comienza por la escucha.'],
        ['compass','Cultivar tu autonomía','Compartimos herramientas para tu vida. El propósito es que desarrolles tus propios recursos y decisiones.']
      ].map(([shape,name,text])=>`<article data-mp-reveal><span class="mp-icon">${icon(shape)}</span><h3>${name}</h3><p>${text}</p></article>`).join('')}</div>
      <div class="mp-commitment__footer" data-mp-reveal><p>El acompañamiento reconoce sus alcances. Las experiencias de bienestar complementan el cuidado personal y no sustituyen la atención médica o psicológica.</p><a href="/facilitadores">Conoce a nuestros facilitadores <span aria-hidden="true">↗</span></a></div>
    </div></section>

    <section class="mp-final mp-dark" aria-labelledby="methodology-final-title"><img src="${assets}fondo.webp" alt="" loading="lazy" width="1920" height="800"><div class="mp-shell" data-mp-reveal>${eyebrow('De la experiencia a tu vida')}<h2 id="methodology-final-title">La transformación comienza <br>en cómo te relacionas <em>contigo.</em></h2><p>La transformación no consiste en convertirte en alguien diferente, sino en aprender a relacionarte de otra manera contigo mismo y con la vida.</p><div class="mp-actions">${cta('Encuentra tu próxima clase',booking)}${cta('Quiero un proceso personalizado','/procesos-personalizados',true)}</div><p class="mp-final__signature">Moksha no somos nosotros. <strong>Moksha eres tú.</strong></p></div></section>
  </div>`;
}
