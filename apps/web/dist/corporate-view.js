import {config} from './config.js';
import {whatsappHref} from './weekly-booking.js';

const assets='/assets/empresas/';
const quote='#propuesta-empresarial';
const question=whatsappHref('Hola, equipo Moksha. Tengo una pregunta sobre las experiencias de bienestar para empresas. ¿Podrían asesorarme?');
const eyebrow=text=>`<p class="bw-eyebrow"><span></span>${text}</p>`;
const cta=(text,href=quote,style='primary',external=false)=>`<a class="bw-btn bw-btn--${style}" href="${href}"${external?' target="_blank" rel="noopener noreferrer"':''}>${text}<span aria-hidden="true">↗</span></a>`;
const paths={
  people:'<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 5a3 3 0 0 1 0 6m2 4a5 5 0 0 1 3 5"/>',
  breath:'<path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h6a3 3 0 1 1-3 3"/>',
  lotus:'<path d="M12 21C7 19 4 15 4 9c4 1 7 4 8 8 1-4 4-7 8-8 0 6-3 10-8 12Zm0-4c-4-4-4-8 0-14 4 6 4 10 0 14ZM4 14H1c2 5 6 8 11 7 5 1 9-2 11-7h-3"/>',
  sound:'<path d="M3 10v4m4-8v12m5-16v20m5-16v12m4-8v4"/>',
  snow:'<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3M3 10l4-1-1-4m15 9-4 1 1 4M3 14l4 1-1 4m15-9-4-1 1-4"/>',
  movement:'<circle cx="12" cy="4" r="2"/><path d="m4 9 8 3 8-3m-8 3v6m0 0-7 4m7-4 7 4"/>',
  heart:'<path d="m12 21-8-8C-3 5 7 0 12 7c5-7 15-2 8 6Z"/>',
  focus:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3"/>',
  chat:'<path d="M21 11a9 9 0 0 1-9 9H4l-3 3V11a10 10 0 1 1 20 0Z"/><path d="M7 10h9m-9 4h6"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  pin:'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6m10-6v6M3 11h18m-14 4h3m4 0h3m-10 3h3"/>',
  design:'<path d="m3 17 13-13 4 4L7 21H3v-4ZM13 7l4 4M3 4h6M3 8h3m15 9v4h-4"/>',
  integrate:'<path d="M20 8a9 9 0 1 0 1 8M20 2v7h-7"/>',
  check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>'
};
const icon=name=>`<svg class="cp-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]||paths.lotus}</svg>`;

export const corporateExperiences=[
  {id:'meditacion',name:'Meditación y mindfulness',image:'meditacion.webp',icon:'lotus',focus:'Atención · Presencia',description:'Entrenamos la atención para bajar el ritmo, observar la mente y desarrollar recursos que acompañan la vida cotidiana.'},
  {id:'respiracion',name:'Técnicas de respiración',image:'respiracion.webp',icon:'breath',focus:'Cuerpo · Conexión emocional',description:'Exploramos la respiración, la conciencia corporal y la gestión del estrés con prácticas adaptadas a las características del grupo.'},
  {id:'sonoterapia',name:'Sonoterapia',image:'sonoterapia.webp',icon:'sound',focus:'Escucha · Descanso',description:'Un encuentro con el sonido del gong y los cuencos en vivo para hacer una pausa, escuchar y entrar en un espacio de relajación.'},
  {id:'hielo',name:'Inmersión en hielo',image:'inmersion-hielo-sonrisa.webp',icon:'snow',focus:'Presencia · Respuesta consciente',description:'Una experiencia guiada de exposición al frío para participantes aptos. Trabajamos la atención y la respuesta ante la incomodidad.'},
  {id:'movimiento',name:'Yoga y movimiento consciente',image:'yoga-movimiento-horizontal.webp',icon:'movement',focus:'Movimiento · Conciencia corporal',description:'Integramos movimiento, respiración y atención para reconectar con el cuerpo y abrir un espacio de bienestar compartido.'}
];

export const corporateFaq=[
  ['¿Las experiencias de Moksha tienen algún enfoque religioso?','No. Nuestras experiencias no requieren pertenecer a ninguna religión, filosofía o creencia. Utilizamos herramientas como la meditación, las técnicas de respiración y el movimiento consciente desde un enfoque de bienestar, autoconocimiento y desarrollo humano.'],
  ['¿Pueden participar personas que nunca han meditado?','Sí. Nuestras experiencias están diseñadas para acompañar a personas con diferentes niveles de experiencia. No es necesario haber practicado meditación, yoga o técnicas de respiración anteriormente.'],
  ['¿Todos los colaboradores pueden participar en las actividades?','La mayoría de las experiencias pueden adaptarse a diferentes condiciones y necesidades. Algunas prácticas, como las técnicas de respiración intensas y la inmersión en hielo, requieren precauciones específicas. Por eso, revisamos las características del grupo y contemplamos alternativas cuando una actividad no sea adecuada para algún participante.'],
  ['¿Cuánto duran las experiencias?','Ofrecemos sesiones de una a dos horas y experiencias de medio día. La duración se define según los objetivos, la disponibilidad y el formato elegido por la organización.'],
  ['¿Las experiencias se realizan en nuestra empresa o en las instalaciones de Moksha?','Ambas alternativas son posibles. Contamos con una sede en Villavicencio para grupos de 3 a 18 personas, según la actividad, y también podemos desplazarnos a espacios empresariales u otras ubicaciones acordadas previamente.'],
  ['¿Pueden atender grupos grandes?','Sí. Para grupos de hasta 18 personas podemos utilizar nuestra sede, según la actividad. Para cantidades superiores, coordinamos un espacio y una logística adecuados con la organización. Podemos desplazarnos a Bogotá y otras ciudades de Colombia, sujeto a la logística correspondiente.'],
  ['¿Podemos adaptar la experiencia a nuestro presupuesto?','Sí. Diseñamos propuestas considerando el número de participantes, la duración, las herramientas, la ubicación y los recursos disponibles. Esto nos permite ofrecer diferentes alternativas de acuerdo con las necesidades de cada organización.'],
  ['¿Cómo sabemos qué experiencia es la indicada para nuestro equipo?','Nuestro equipo puede asesorarte. Primero conversamos sobre las características de tu organización y el objetivo que deseas alcanzar. A partir de allí, recomendamos las herramientas y el formato más adecuados.']
];

const benefits=[
  ['breath','Gestión del estrés','Herramientas de respiración, atención y autorregulación para responder a las exigencias cotidianas.'],
  ['people','Conexión humana','Espacios de escucha para encontrarse con los compañeros más allá de sus funciones laborales.'],
  ['focus','Autoconocimiento','Reconocer emociones, identificar necesidades y comprender cómo nos relacionamos con lo que vivimos.'],
  ['heart','Relaciones más conscientes','Encuentros que cultivan la empatía, el cuidado mutuo y el sentido de pertenencia.']
];
const method=[
  ['chat','Escuchamos a tu organización','Conocemos el equipo, sus características y el propósito del encuentro.'],
  ['design','Diseñamos la propuesta','Elegimos herramientas, duración y logística de acuerdo con tus objetivos y presupuesto.'],
  ['people','Facilitamos la experiencia','Acompañamos las prácticas y adaptamos la jornada a las necesidades de sus participantes.'],
  ['integrate','Integramos lo vivido','Abrimos un espacio de reflexión para llevar los aprendizajes a la vida cotidiana.']
];

function proposalForm(){
  return `<form class="cp-form" id="corporate-proposal" data-corporate-form>
    <div class="cp-form__heading"><span>Hablemos de tu equipo</span><h3>Solicitar asesoría empresarial</h3><p>Completa lo esencial. Construimos los detalles contigo.</p></div>
    <div class="cp-form-grid">
      <label>Nombre de la empresa <span>*</span><input name="company" autocomplete="organization" maxlength="140" required placeholder="Tu organización"></label>
      <label>¿A qué se dedica?<input name="industry" maxlength="160" placeholder="Sector o actividad"></label>
      <label>Tu nombre <span>*</span><input name="contact" autocomplete="name" maxlength="120" required placeholder="Nombre y apellido"></label>
      <label>Tu cargo<input name="role" autocomplete="organization-title" maxlength="100" placeholder="Cargo en la organización"></label>
      <label>Participantes<input name="participants" type="number" inputmode="numeric" min="1" step="1" placeholder="Cantidad aproximada"></label>
      <label>Ciudad <span>*</span><input name="city" autocomplete="address-level2" maxlength="100" required placeholder="¿Dónde nos encontramos?"></label>
      <label>Fecha aproximada<input name="date" maxlength="120" placeholder="Una fecha, un mes o por definir"></label>
      <label>Presupuesto estimado<select name="budget"><option value="Por definir">Aún por definir</option><option>$350.000 a $700.000</option><option>$700.000 a $1.500.000</option><option>Más de $1.500.000</option></select></label>
      <label class="cp-form-wide">¿Qué te gustaría trabajar con el equipo? <span>*</span><textarea name="goal" rows="3" maxlength="1600" required placeholder="Cuéntanos el propósito de este encuentro."></textarea></label>
    </div>
    <fieldset class="cp-interests"><legend>¿Qué les gustaría explorar? <span>Opcional</span></legend><div>${corporateExperiences.map(item=>`<label><input type="checkbox" name="interests" value="${item.name}" data-cp-interest="${item.id}"><span>${item.name}</span></label>`).join('')}<label><input type="checkbox" name="interests" value="Quiero asesoría para elegir"><span>Quiero asesoría para elegir</span></label></div></fieldset>
    <label class="cp-consent"><input name="consent" type="checkbox" required><span>Autorizo el tratamiento de mis datos para atender esta solicitud, según la <a href="/privacidad#solicitudes-empresariales" target="_blank" rel="noopener noreferrer">política de privacidad de Moksha</a>.</span></label>
    <button type="submit" class="bw-btn cp-form-submit">Solicitar propuesta por WhatsApp <span aria-hidden="true">↗</span></button>
    <p class="cp-form-note">Podrás revisar y editar tu solicitud en WhatsApp antes de enviarla.</p><p class="cp-form-status" role="status" aria-live="polite" data-cp-status></p>
    <noscript><p>También puedes <a href="${question}" target="_blank" rel="noopener noreferrer">solicitar asesoría directamente por WhatsApp</a>.</p></noscript>
  </form>`;
}

export function corporatePage(){
  const service={"@context":"https://schema.org","@type":"Service",name:'Experiencias Moksha para organizaciones',serviceType:'Bienestar empresarial',description:'Experiencias personalizadas de meditación, respiración, sonoterapia y movimiento para empresas y equipos de trabajo.',areaServed:[{'@type':'City',name:'Villavicencio'},{'@type':'Country',name:'Colombia'}],provider:{'@type':'Organization',name:config.name,url:'https://mokshauniversal.com',telephone:'+'+config.whatsapp}};
  return `<div class="bw-page experience-landing corporate-page">
    <script type="application/ld+json">${JSON.stringify(service).replace(/</g,'\\u003c')}</script>
    <section class="bw-hero cp-hero" aria-labelledby="cp-title">
      <img class="bw-hero__image" src="${assets}encuentro.webp" alt="Participantes en una práctica grupal guiada en Moksha" width="1800" height="1000" fetchpriority="high"><div class="bw-hero__veil"></div>
      <div class="bw-shell cp-hero__content"><nav class="bw-crumb" aria-label="Migas de pan"><a href="/">Inicio</a><span>/</span><b>Bienestar para empresas</b></nav>${eyebrow('Moksha para organizaciones')}
        <h1 id="cp-title">¿Quieres darle bienestar<br> <em>a tu equipo?</em></h1>
        <ul class="cp-hero-benefits" aria-label="Lo que trabajamos con tu equipo"><li>${icon('breath')}Menos estrés</li><li>${icon('people')}Mejor comunicación</li><li>${icon('focus')}Más enfoque y rendimiento</li></ul>
        <p class="bw-hero__lead"><strong>Tu equipo sostiene la productividad y la facturación de tu empresa.</strong> Invierte en las personas que hacen posibles tus resultados: un espacio para descargar tensión, fortalecer relaciones y desarrollar herramientas para trabajar con más claridad.</p>
        <div class="bw-actions">${cta('Quiero una propuesta para mi equipo')}${cta('Ver experiencias para empresas','#experiencias-empresas')}</div>
      </div>
      <div class="bw-hero__facts bw-shell"><div><b>6 años de trayectoria</b><span>Bienestar con sentido y experiencia.</span></div><div><b>Encuentros personalizados</b><span>Diseñados para tu organización.</span></div><div><b>Villavicencio y otras ciudades</b><span>Nos encontramos donde esté tu equipo.</span></div></div>
    </section>

    <section class="cp-section cp-context" aria-labelledby="cp-context-title"><div class="bw-shell cp-editorial">
      <div class="cp-copy bw-reveal">${eyebrow('Detrás de cada equipo, hay personas')}<h2 id="cp-context-title">Compartir todos los días.<br><em>Conectar de verdad.</em></h2><p>El ritmo laboral, las responsabilidades y las exigencias cotidianas dejan poco espacio para detenerse y escuchar.</p><p>En Moksha creamos ese espacio: un encuentro para reconocer lo que sentimos, conocernos más allá de un cargo y desarrollar herramientas para la vida personal y laboral.</p><div class="cp-situations"><span>${icon('breath')}Agotamiento y estrés</span><span>${icon('people')}Desconexión entre personas</span><span>${icon('chat')}Espacios para la comunicación</span></div>${cta('Diseñemos un encuentro',''+quote,'outline-dark')}</div>
      <figure class="cp-context-photo bw-reveal"><img src="${assets}equipo-yoga.webp" alt="Participantes sentados en colchonetas durante una experiencia de bienestar en grupo" loading="lazy" width="1024" height="1536"><figcaption>Una pausa compartida. Una conversación diferente.</figcaption></figure>
    </div></section>

    <section class="cp-section cp-value" aria-labelledby="cp-value-title"><div class="bw-shell"><div class="cp-section-head bw-reveal"><div>${eyebrow('Bienestar que se lleva a la vida')}<h2 id="cp-value-title">Cuidar a las personas.<br><em>Fortalecer los equipos.</em></h2></div><p>Detrás de cada responsabilidad hay una persona con emociones, necesidades e historias propias. Ahí comienza nuestra experiencia.</p></div>
      <div class="cp-benefits">${benefits.map(([symbol,title,text],index)=>`<article class="cp-benefit bw-reveal"><div class="cp-benefit__top"><span>0${index+1}</span>${icon(symbol)}</div><h3>${title}</h3><p>${text}</p></article>`).join('')}</div>
      <div class="cp-value__bottom">${cta('Quiero esto para mi equipo')}<p>Las experiencias complementan las acciones de bienestar de tu organización y el cuidado de sus condiciones de trabajo. <a href="https://www.who.int/es/news-room/fact-sheets/detail/mental-health-at-work" target="_blank" rel="noopener noreferrer">Conoce el contexto de la OMS ↗</a></p></div>
    </div></section>

    <section class="cp-section cp-community" aria-labelledby="cp-community-title"><div class="bw-shell"><div class="cp-section-head bw-reveal"><div>${eyebrow('Encuentros que construyen trayectoria')}<h2 id="cp-community-title">También crecemos<br><em>junto a las organizaciones.</em></h2></div><p>Hemos compartido experiencias con instituciones educativas, organizaciones y equipos en diferentes contextos.</p></div><ul class="cp-organizations" aria-label="Organizaciones con las que hemos compartido experiencias"><li><img class="cp-logo cp-logo--uniminuto" src="/assets/empresas/logos/uniminuto.webp" alt="UNIMINUTO" loading="lazy" width="240" height="110"></li><li><img class="cp-logo cp-logo--unillanos" src="/assets/empresas/logos/unillanos.webp" alt="Universidad de los Llanos" loading="lazy" width="240" height="110"></li><li><img class="cp-logo cp-logo--unimeta" src="/assets/empresas/logos/unimeta.webp" alt="Unimeta" loading="lazy" width="240" height="110"></li><li><img class="cp-logo cp-logo--cofrem" src="/assets/empresas/logos/cofrem.webp" alt="COFREM" loading="lazy" width="240" height="110"></li><li><img class="cp-logo cp-logo--fuerza-aeroespacial" src="/assets/empresas/logos/fuerza-aeroespacial.webp" alt="Fuerza Aeroespacial Colombiana" loading="lazy" width="240" height="110"></li><li><img class="cp-logo cp-logo--sendas-nuevas" src="/assets/empresas/logos/sendas-nuevas.webp" alt="Fundación Sendas Nuevas" loading="lazy" width="240" height="110"></li></ul><p class="cp-community-note">Experiencias compartidas a lo largo de nuestra trayectoria; no implican una relación comercial vigente ni un aval institucional.</p></div></section>

    <section class="cp-section cp-experiences" id="experiencias-empresas" aria-labelledby="cp-experiences-title"><div class="bw-shell"><div class="cp-section-head bw-reveal"><div>${eyebrow('Nuestras herramientas')}<h2 id="cp-experiences-title">Diferentes prácticas.<br><em>Un propósito compartido.</em></h2></div><p>Combinamos las herramientas que tu equipo necesita. Cada práctica tiene un lugar y un propósito dentro de la experiencia.</p></div>
      <div class="cp-experience-track" data-cp-track tabindex="0" aria-label="Experiencias para equipos, desliza para explorar">${corporateExperiences.map(item=>`<article class="cp-experience"><figure><img src="${assets+item.image}" alt="${item.name} en Moksha" loading="lazy" width="700" height="480"><span>${icon(item.icon)}</span></figure><div class="cp-experience__body"><small>${item.focus}</small><h3>${item.name}</h3><p>${item.description}</p><a href="${quote}" data-cp-select="${item.id}">Incluir en mi propuesta <span aria-hidden="true">↗</span></a></div></article>`).join('')}</div>
      <div class="cp-track-footer"><p>Tu equipo no necesita experiencia previa. Nosotros guiamos el proceso.</p><div><button type="button" data-cp-prev aria-label="Ver experiencias anteriores">←</button><button type="button" data-cp-next aria-label="Ver más experiencias">→</button></div></div>
    </div></section>

    <section class="cp-section cp-formats" aria-labelledby="cp-formats-title"><div class="bw-shell"><div class="cp-section-head bw-reveal"><div>${eyebrow('El encuentro, a su medida')}<h2 id="cp-formats-title">Cada equipo es diferente.<br><em>Su experiencia también.</em></h2></div><p>El objetivo, las personas, el tiempo, el lugar y el presupuesto dan forma a cada propuesta.</p></div>
      <div class="cp-format-grid"><article class="cp-format bw-reveal"><span class="cp-format__icon">${icon('clock')}</span><div><small>01 · Una pausa con propósito</small><h3>Sesiones de bienestar</h3><span class="cp-duration">De 1 a 2 horas</span><p>Una o varias herramientas para jornadas empresariales, encuentros de autocuidado y actividades especiales.</p><a href="${quote}" data-cp-format="Sesión de bienestar de 1 a 2 horas">Consultar este formato ↗</a></div></article><article class="cp-format bw-reveal"><span class="cp-format__icon">${icon('calendar')}</span><div><small>02 · Más tiempo para profundizar</small><h3>Experiencias de medio día</h3><span class="cp-duration">Hasta media jornada</span><p>Prácticas de bienestar, conexión grupal e integración en un encuentro con mayor profundidad.</p><a href="${quote}" data-cp-format="Experiencia de medio día">Consultar este formato ↗</a></div></article></div>
      <p class="cp-formats__occasions">Encuentros de equipo · Jornadas de bienestar · Integración organizacional · Cierres de año</p>
      <div class="cp-logistics"><article>${icon('people')}<div><h3>De 3 a 18 personas en Moksha</h3><p>En nuestra sede de Villavicencio, según la actividad. Para grupos más grandes coordinamos otro espacio.</p></div></article><article>${icon('pin')}<div><h3>También vamos a tu organización</h3><p>Villavicencio, Bogotá y otras ciudades de Colombia, con logística y desplazamiento acordados.</p></div></article><article>${icon('design')}<div><h3>Flexibilidad desde el diseño</h3><p>Adaptamos horarios, facilitadores, actividades y recursos al alcance de la propuesta.</p></div></article></div>
    </div></section>

    <section class="cp-section cp-method" id="metodologia-empresas" aria-labelledby="cp-method-title"><div class="bw-shell"><div class="cp-section-head bw-reveal"><div>${eyebrow('Nuestra metodología')}<h2 id="cp-method-title">El encuentro comienza<br><em>mucho antes de vivirlo.</em></h2></div><p>Así construimos una experiencia Moksha para tu equipo. De la primera conversación a lo que se llevan después.</p></div><div class="cp-method-grid">${method.map(([symbol,title,text],index)=>`<article class="bw-reveal"><div class="cp-method__number"><span>0${index+1}</span>${icon(symbol)}</div><h3>${title}</h3><p>${text}</p></article>`).join('')}</div><div class="cp-method__footer"><p>Participar, compartir y expresar siempre parte de una elección. Acompañamos sin forzar la exposición personal.</p>${cta('Conoce la metodología Moksha','/metodologia','outline')}</div></div></section>

    <section class="cp-section cp-difference" aria-labelledby="cp-difference-title"><div class="bw-shell cp-editorial"><figure class="cp-difference-photo bw-reveal"><img src="${assets}encuentro.webp" alt="Participantes y facilitador compartiendo una práctica en Moksha" loading="lazy" width="900" height="750"><figcaption>${icon('people')}Conocimiento, práctica y acompañamiento humano.</figcaption></figure><div class="cp-copy bw-reveal">${eyebrow('Experiencias Moksha para organizaciones')}<h2 id="cp-difference-title">Un encuentro que<br><em>tenga sentido.</em></h2><p>Llevamos seis años creando experiencias de bienestar que integran prácticas contemplativas, herramientas concretas y acompañamiento humano.</p><p>Diseñamos cada encuentro para que las personas se detengan, se comprendan y conecten de una manera diferente con quienes las rodean. El valor está en lo que viven y en las herramientas que se llevan.</p><div class="cp-difference-facts"><div><b>6 años</b><span>de trayectoria</span></div><div><b>A tu medida</b><span>desde la primera conversación</span></div><div><b>Personas</b><span>en el centro del encuentro</span></div></div>${cta('Hablemos de tu equipo')}</div></div></section>

    <section class="cp-section cp-faq" id="preguntas-empresas" aria-labelledby="cp-faq-title"><div class="bw-shell cp-faq-layout"><div class="cp-faq-intro">${eyebrow('Antes de encontrarnos')}<h2 id="cp-faq-title">Preguntas<br><em>frecuentes.</em></h2><p>Respuestas claras para construir la experiencia de tu equipo.</p><div class="cp-faq-actions">${cta('Solicitar propuesta')}${cta('Tengo una pregunta',question,'outline-dark',true)}</div></div><div class="cp-accordions">${corporateFaq.map(([title,text],index)=>`<details class="cp-faq-item" name="corporate-faq"${index===0?' open':''}><summary><span>0${index+1}</span><b>${title}</b><i aria-hidden="true"></i></summary><div class="cp-faq-answer"><p>${text}</p></div></details>`).join('')}</div></div></section>

    <section class="cp-section cp-proposal" id="propuesta-empresarial" aria-labelledby="cp-proposal-title"><div class="bw-shell cp-proposal-layout"><div class="cp-proposal-copy">${eyebrow('Construyamos la experiencia')}<h2 id="cp-proposal-title">Más que una actividad.<br><em>Un equipo que conecta.</em></h2><p>Cuéntanos qué te gustaría ofrecer a tu organización. Diseñamos una propuesta con sentido, de acuerdo con sus necesidades.</p><div class="cp-investment"><span class="cp-investment-kicker">Experiencias empresariales</span><p>Propuestas personalizadas desde</p><div class="cp-investment-price">$350.000 <span>COP</span></div><ul><li>${icon('check')}Asesoría para definir la experiencia</li><li>${icon('check')}Diseño según las necesidades del equipo</li><li>${icon('check')}Acompañamiento de facilitadores</li></ul><p class="cp-investment-note">Valor inicial de referencia. El precio final depende de participantes, duración, desplazamiento, facilitadores, actividades y requerimientos logísticos. El alcance y las condiciones se acuerdan en cada propuesta.</p></div><a class="cp-direct-contact" href="${question}" target="_blank" rel="noopener noreferrer">¿Prefieres conversar primero? Hablemos por WhatsApp ↗</a></div>${proposalForm()}</div></section>
    <a class="cp-mobile-cta" href="${quote}">Solicitar asesoría empresarial <span aria-hidden="true">↗</span></a>
  </div>`;
}
