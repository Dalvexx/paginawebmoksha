import {weeklyClasses} from './data/weekly.js';
import {practicePlansView} from './practice-plans-view.js';
import {breathworkEvents} from './data/breathwork-events.js';
import {breathworkStoriesView} from './breathwork-stories.js';
import {breathworkFaq as faq} from './breathwork-faq.js';

const [weeklySession,deepeningSession,workshop]=breathworkEvents;

const levels=[
  {
    label:'Nivel 1',name:'Sesión semanal',price:weeklySession.priceCOP,period:'sesión',slug:weeklySession.slug,
    iconImage:'/assets/breathwork/nivel-1-icono.lossless.webp',
    benefits:['Todos los viernes en Villavicencio','Alivio emocional','Ideal para practica recurrente'],
    duration:'3 horas'
  },
  {
    label:'Nivel 2',name:'Experiencia de profundización',price:deepeningSession.priceCOP,period:'experiencia',slug:deepeningSession.slug,
    iconImage:'/assets/breathwork/nivel-2-icono.lossless.webp',
    benefits:['Profundiza en Personal Breathwork','Desinflama y regula tu sistema','Aprende mas sobre tu respiración'],
    duration:'4 horas'
  },
  {
    label:'Nivel 3',name:'Taller de liberación somática',price:workshop.priceCOP,period:'taller',slug:workshop.slug,featured:true,
    iconImage:'/assets/breathwork/nivel-3-icono.lossless.webp',
    benefits:['Taller completo de liberación somática','Trabajo con emociones reprimidas','Práctica acompañada e integración'],
    duration:'7 a 9 horas'
  }
];

const levelBenefits=[
  ['Tres niveles','Elige la experiencia para tu momento'],
  ['Respiración consciente','Practica con la técnica Personal Breathwork'],
  ['Acompañamiento humano','Nuestro equipo te guía durante la práctica']
];

function levelAction(level){
  const number=Number(level.label.slice(-1));
  const href=number===1?'/clases?clase=respiracion':'/agenda?type=events&technique=breathwork';
  return `<a class="meditation-plan__action" href="${href}" ${number===1?'':`data-bw-level="${number}" aria-haspopup="dialog" aria-controls="breathwork-fechas"`}>Ver y reservar ${level.label.toLowerCase()}</a><a class="bw-level-question" href="#preguntas-breathwork" aria-label="Tengo una pregunta sobre ${level.label.toLowerCase()}: ver preguntas frecuentes">Tengo una pregunta</a>`;
}

const schema = {
  '@context':'https://schema.org','@graph':[
    {'@type':'BreadcrumbList',itemListElement:[
      {'@type':'ListItem',position:1,name:'Inicio',item:'https://mokshauniversal.com/'},
      {'@type':'ListItem',position:2,name:'Experiencias',item:'https://mokshauniversal.com/experiencias'},
      {'@type':'ListItem',position:3,name:'Breathwork',item:'https://mokshauniversal.com/experiencias/breathwork'}
    ]},
    {'@type':'FAQPage',mainEntity:faq.map(([name,text])=>({'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text:text.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim()}}))},
    {'@type':'LocalBusiness',name:'Moksha',url:'https://mokshauniversal.com',areaServed:'Villavicencio, Colombia',address:{'@type':'PostalAddress',addressLocality:'Villavicencio',addressCountry:'CO'},description:'Experiencias de respiración consciente, meditación, bienestar y autoconocimiento.'}
  ]
};

const cta=(label,href='#reservar',kind='primary')=>`<a class="bw-btn bw-btn--${kind}" href="${href}">${label}<span aria-hidden="true">↗</span></a>`;
const eyebrow=text=>`<p class="bw-eyebrow"><span></span>${text}</p>`;
const lineIcon=shape=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">${shape}</svg>`;
const calendarIcon=lineIcon('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>');
const clockIcon=lineIcon('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>');
const locationIcon=lineIcon('<path d="M19 10c0 5-7 10-7 10S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.25"/>');

export function breathworkPage({whatsapp}){
  levels[0].price=weeklyClasses.find(item=>item.id==='respiracion')?.prices[0]??null;
  const whats=`${whatsapp}`;
  const faqQuestionUrl=new URL(whats);
  faqQuestionUrl.searchParams.set('text','Hola, equipo Moksha. Leí las preguntas frecuentes y tengo una pregunta sobre Personal Breathwork. ¿Me pueden ayudar?');
  const personalizedUrl=new URL(whats);
  personalizedUrl.searchParams.set('text','Hola, equipo Moksha. Quiero conocer el proceso de Personal Breathwork 1 a 1, guiado por Tomás Guarin Calvo. Me interesa una sesión enfocada en mi proceso, con cuestionario de focalización. ¿Podrían orientarme sobre la modalidad virtual o presencial en Villavicencio y los pasos para agendar?');
  return `<div class="bw-page breathwork-page">
    <script type="application/ld+json">${JSON.stringify(schema).replace(/</g,'\\u003c')}</script>

    <section class="bw-hero" aria-labelledby="bw-title">
      <img class="bw-hero__image" src="/assets/breathwork/banner-respiracion-iridiscente.lossless.webp" alt="Participantes recostados con antifaces durante una sesión de Breathwork" width="1920" height="700" fetchpriority="high">
      <div class="bw-hero__veil"></div>
      <div class="bw-shell bw-hero__content bw-reveal">
        <nav class="bw-crumb" aria-label="Migas de pan"><a href="/">Inicio</a><span>/</span><a href="/experiencias">Experiencias</a><span>/</span><b>Breathwork</b></nav>
        ${eyebrow('Respiración consciente · Villavicencio')}
        <h1 id="bw-title"><span>BREATH</span><em class="bw-prism-text">WORK</em></h1>
        <p class="bw-hero__tagline">Respira profundo. Libera lo que tu cuerpo ha cargado.</p>
        <p class="bw-hero__lead">Personal Breathwork es nuestra experiencia de liberación somática: respiración circular, música medicina y acompañamiento para atravesar emociones, recuperar claridad mental y conectar con tu cuerpo.</p>
        <div class="bw-actions">${cta('Quiero vivir Breathwork')}${cta('Hablar por WhatsApp',whats,'outline')}</div>
      </div>
      <div class="bw-hero__facts bw-shell">
        <div><b>Respiración guiada</b><span>Una experiencia acompañada de principio a fin.</span></div>
        <div><b>Experiencias de 3 a 9 horas</b><span>Según el taller y su enfoque.</span></div>
        <div><b>Presencial en Villavicencio</b><span>Grupos pequeños y procesos personalizados.</span></div>
      </div>
    </section>

    <section class="bw-proof" aria-label="Trayectoria de Moksha"><div class="bw-shell bw-proof__grid">
      <div><strong>Más de 5 años</strong><span>guiando experiencias de respiración</span></div>
      <div><strong>Personal Breathwork</strong><span>nuestra técnica de respiración profunda</span></div>
      <div><strong>Villavicencio</strong><span>nuestra casa y punto de partida</span></div>
      <div><strong>Experiencias humanas</strong><span>cuerpo, mente y consciencia</span></div>
    </div></section>

    <section class="bw-section bw-benefits bw-reveal"><div class="bw-shell">
      <div class="bw-intro-grid"><div>${eyebrow('Liberación somática')}<h2>Respirar para liberar.<br><em class="bw-prism-text bw-prism-text--vivid">Vivir con más claridad.</em></h2></div><p>Una sesión completa abre un espacio para expresar emociones contenidas, soltar carga corporal y escuchar lo que necesitas transformar. Enseñamos a usar la respiración tanto en momentos intensos como en la vida cotidiana.</p></div>
      <div class="bw-benefit-grid">
        ${[
          ['<path d="M12 20.5 4.3 13a4.5 4.5 0 0 1 6.4-6.4L12 8l1.3-1.4A4.5 4.5 0 0 1 19.7 13Z"/><path d="M8 12h2l1-2 2 4 1-2h2"/>','Liberación emocional','Expresa emociones y descarga tensiones que venías sosteniendo en el cuerpo.'],
          ['<circle cx="12" cy="4.5" r="2"/><path d="M4 9l8 2 8-2M12 11v5m-4 5 4-5 4 5"/>','Conexión corporal','Reconoce lo que sientes y recupera una relación más presente con tu cuerpo.'],
          ['<path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m8 0h3a2 2 0 0 0 2-2v-3"/><circle cx="12" cy="12" r="4"/>','Claridad mental','Sal del ruido de pensamientos repetitivos y enfoca tu atención.'],
          ['<path d="M12 6C9 4 5 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-2-1-6-1-9 1Zm0 0v14M6 9h2m8 0h2M6 13h2m8 0h2"/>','Recursos para tu vida','Aprende mecánica respiratoria y formas de regular tu ritmo cada día.']
        ].map(([icon,t,p])=>`<article class="bw-benefit"><span class="bw-benefit__icon">${lineIcon(icon)}</span><div><h3>${t}</h3><p>${p}</p></div></article>`).join('')}
      </div>
      <div class="bw-inline-cta"><p>Tu próxima transformación comienza con una respiración.</p>${cta('Ver próximas experiencias','#reservar','text')}</div>
    </div></section>

    ${practicePlansView({
      id:'niveles-breathwork',
      kicker:'Experiencias de Personal Breathwork',
      title:'Elige tu nivel de Breathwork',
      description:'Tres experiencias para explorar la respiración y profundizar a tu ritmo.',
      plans:levels,
      benefits:levelBenefits,
      renderAction:levelAction,
      afterCards:`<div class="bw-personal-invite"><div><strong>¿Te gustaría un proceso personalizado?</strong><p>Breathwork 1 a 1, enfocado en ti y guiado directamente por Tomás Guarin Calvo.</p></div><button class="bw-btn bw-btn--prism" type="button" data-personal-open aria-haspopup="dialog" aria-controls="breathwork-personalizado">Conoce la sesión 1 a 1 <span aria-hidden="true">↗</span></button></div>`
    })}

    <dialog class="bw-personal-modal" id="breathwork-personalizado" aria-labelledby="bw-personal-title" aria-describedby="bw-personal-description" data-personal-modal>
      <button class="bw-personal-modal__close" type="button" data-personal-close aria-label="Cerrar información de Breathwork personalizado" autofocus>×</button>
      <div class="bw-personal-modal__layout">
        <div class="bw-personal-modal__visual"><img src="/assets/breathwork/breathwork-personalizado-ondas.webp" alt="Una mano crea ondas luminosas sobre agua esmeralda" width="870" height="1158" loading="lazy" decoding="async"><span>Tu historia.<br> Tu intención.<br> Tu proceso.</span></div>
        <div class="bw-personal-modal__content">
          ${eyebrow('Personal Breathwork · Sesión 1 a 1')}
          <h2 id="bw-personal-title">Toda la experiencia,<br><span class="bw-prism-text bw-prism-text--vivid">enfocada en ti.</span></h2>
          <p id="bw-personal-description">Un espacio individual guiado directamente por <a href="/tomas-guarin-calvo">Tomás Guarin Calvo</a>, creado alrededor de lo que necesitas trabajar y del momento que estás viviendo.</p>
          <ul class="bw-personal-modal__features">
            <li>${lineIcon('<path d="M9 5H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-4"/><rect x="9" y="2" width="6" height="6" rx="1"/><path d="m8 15 3 3 5-6"/>')}<div><h3>Primero, comprendemos tu proceso</h3><p>Un cuestionario de focalización nos permite conocer tu historia, tu intención y lo que necesitas abordar antes de la sesión.</p></div></li>
            <li>${lineIcon('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>')}<div><h3>Una sesión hecha a tu medida</h3><p>Ajustamos el enfoque, la práctica y el acompañamiento a tus necesidades. Cada parte de la experiencia tiene un propósito dentro de tu proceso.</p></div></li>
            <li>${lineIcon('<circle cx="12" cy="7" r="3"/><path d="M5 21v-3a7 7 0 0 1 14 0v3M3 11l2 2 3-3m10 2 2 2 3-3"/>')}<div><h3>Acompañamiento directo de Tomás</h3><p>Atención individual para focalizar, vivir e integrar la experiencia, con espacio para lo que necesitas expresar y comprender.</p></div></li>
          </ul>
          <div class="bw-personal-modal__modalities"><span>${locationIcon}Presencial en Villavicencio</span><span>${lineIcon('<rect x="2" y="5" width="14" height="14" rx="2"/><path d="m16 10 6-4v12l-6-4"/>')}Virtual, desde donde estés</span></div>
          <a class="bw-btn bw-btn--prism bw-personal-modal__cta" href="${personalizedUrl.toString().replace(/&/g,'&amp;')}" target="_blank" rel="noopener noreferrer">Quiero mi sesión 1 a 1 <span aria-hidden="true">↗</span></a>
          <p class="bw-personal-modal__note">Conversemos sobre tu proceso para definir el enfoque, la modalidad y los detalles de tu sesión.</p>
        </div>
      </div>
    </dialog>

    <dialog class="bw-level-dates" id="breathwork-fechas" aria-labelledby="bw-level-dates-title" data-bw-level-dates>
      <div class="bw-level-dates__header"><button type="button" class="bw-level-dates__back" data-bw-level-close autofocus><span aria-hidden="true">←</span> Cambiar nivel</button><span class="bw-level-dates__label" data-bw-level-label></span></div>
      <div class="bw-level-dates__intro">${eyebrow('Tu próxima experiencia')}<h2 id="bw-level-dates-title">Elige tu próxima fecha.</h2><p data-bw-level-description></p></div>
      <p class="bw-level-dates__status" data-bw-level-status role="status"></p>
      <div class="bw-level-dates__list" data-bw-level-list></div>
      <template data-bw-level-date-template><article class="bw-level-date"><time><strong data-day></strong><span data-month></span></time><div class="bw-level-date__info"><h3></h3><p data-date-label></p><p data-time></p><small data-location></small></div><div class="bw-level-date__action"><strong data-price></strong><a class="bw-btn" data-reserve>Ver detalles y reservar <span aria-hidden="true">→</span></a><small data-status></small></div></article></template>
      <div class="bw-level-dates__footer"><p>Elige una fecha para conocer todos los detalles y solicitar tu cupo.</p><a href="${whats}" data-bw-level-consult>¿Tienes una pregunta? Escríbenos <span aria-hidden="true">↗</span></a></div>
    </dialog>

    <section class="bw-section bw-definition"><div class="bw-shell bw-editorial">
      <div class="bw-copy bw-reveal">
        ${eyebrow('Nuestra técnica')}
        <h2>¿Qué es Personal <span class="bw-prism-text bw-prism-text--vivid">Breathwork?</span></h2>
        <p><strong>Personal Breathwork</strong> es una tecnica de respiración enfocada en liberación somática de emociones reprimidas que guiamos en Moksha. Su núcleo es un proceso de hiperventilación circular ascendente: un flujo conectado que intensifica la atención corporal y abre espacio para trabajar con emociones y memorias, es una hiperventilación controlada y medida.</p>
        <p>Integramos recursos de distintas tradiciones/enfoques de respiración intensa, como la respiración holotrópica, la respiración de fuego, las respiraciones martillo y el método Wim Hof. Los reunimos dentro de un proceso propio con focalización, música medicina, acompañamiento terapeutico e integración.</p>
        <p>Es ciencia, no es magia, aunque el proceso sea mágico, tenemos una <a class="text-link" href="/metodologia">metodología propia</a> detrás de cada experiencia.</p>
        <p>Dentro de los talleres enseñamos la mecánica de la respiración: cómo cambia nuestro estado corporal, cómo reconocer la activación del sistema nervioso y cómo usar patrones más tranquilos para recuperar equilibrio en el día a día, o patrones mas acelerados para energía y liberación.</p>
        <div class="bw-combination"><b>Así construimos la experiencia</b><div>${['Respiración circular','Focalización','Música medicina','Liberación somática','Acompañamiento','Expresión emocional','circulos de palabra','Integración'].map(x=>`<span>${x}</span>`).join('')}</div></div>
        <blockquote>La respiración abre la puerta para que lo que esta reprimido pueda salir y ser liberado, desde allí tienes la consciencia de cambiar los patrones y liberar tu sistema nervioso de manera progresiva.<br>(ningún proceso es mágico, ni instantáneo, si estas buscando eso, no es aquí)</blockquote>
      </div>
      <figure class="bw-photo-card bw-reveal">
        <img src="/assets/breathwork/nuestra-tecnica.lossless.webp" alt="Facilitador acompañando a una participante con antifaz durante una sesión de Personal Breathwork" width="941" height="1672" loading="lazy" decoding="async">
        <figcaption>${['Personal Breathwork','Respiración circular','Liberación somática','Expresión emocional','Integración'].map(x=>`<span>${x}</span>`).join('')}</figcaption>
      </figure>
    </div></section>

    <section class="bw-section bw-five" aria-labelledby="bw-dimensions-title"><div class="bw-shell">
      <div class="bw-section-head bw-reveal">
        <div>${eyebrow('Lo que trabajamos')}<h2 id="bw-dimensions-title">Una respiración que<br><span class="bw-prism-text">mueve mucho más que aire.</span></h2></div>
        <div class="bw-five__intro"><p>Una experiencia para conectar con tu cuerpo, explorar tus emociones y encontrar nuevas formas de relacionarte contigo mismo.</p>${cta('Quiero vivir la experiencia','#reservar','prism')}</div>
      </div>
      <div class="bw-five__divider"><h3>Cinco dimensiones de la experiencia</h3><span aria-hidden="true">01 — 05</span></div>
      <div class="bw-five__grid">${[
        ['cuerpo','Cuerpo','Reconoce las tensiones y aprende a liberar lo que tu cuerpo sostiene.'],
        ['emocion','Emoción','Dale espacio a lo que sientes y descubre nuevas formas de expresarlo.'],
        ['claridad','Claridad','Silencia el ruido mental y contempla tu experiencia desde nuevas perspectivas.'],
        ['conexion','Conexión','Regresa al presente y profundiza en la relación contigo mismo.'],
        ['integracion','Integración','Lleva lo descubierto a tus decisiones, relaciones y vida cotidiana.']
      ].map(([icon,title,description],index)=>`<article>
        <svg class="bw-five__symbol" viewBox="0 0 180 132" aria-hidden="true" focusable="false"><use href="/assets/breathwork/dimensiones-prismaticas.svg#${icon}"/></svg>
        <div><span class="bw-five__number">0${index+1}</span><h3>${title}</h3><p>${description}</p></div>
      </article>`).join('')}</div>
    </div></section>

    <section class="bw-section bw-process"><div class="bw-shell">
      <div class="bw-section-head bw-reveal"><div>${eyebrow('Tu proceso paso a paso')}<h2>Así se vive Personal<br><span class="bw-prism-text bw-prism-text--vivid">Breathwork.</span></h2></div><p>La experiencia completa dura aproximadamente entre 3 y 9 horas, según el taller. Cada etapa tiene un propósito y cuenta con acompañamiento de nuestro equipo.</p></div>
      <div class="bw-process__line">${[
        ['01','<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>','Focalización y aprendizaje','Comprendemos tu intención, la mecánica respiratoria y la respuesta del sistema nervioso.'],
        ['02','<path d="M3 8h11a2 2 0 1 0-2-2m-9 6h16a2 2 0 1 0-2-2M3 16h9a2 2 0 1 1-2 2"/>','Respiración profunda guiada','Entramos en la respiración circular ascendente, con música medicina y acompañamiento cercano.'],
        ['03','<path d="M20 11a8 8 0 0 1-8 8H4l1.9-3.8A8 8 0 1 1 20 11Z"/><path d="m12 14-2.6-2.4a1.7 1.7 0 0 1 2.6-2.2 1.7 1.7 0 0 1 2.6 2.2Z"/>','Expresión e integración','Damos espacio a emociones y recuerdos, y conversamos sobre lo que la experiencia revela.'],
        ['04','<path d="M12 7c-2-2-5-3-9-3v14c4 0 7 1 9 3 2-2 5-3 9-3V4c-4 0-7 1-9 3Zm0 0v14M6 9l3 1m-3 3 3 1m9-5-3 1m3 3-3 1"/>','Recursos para la vida','Aprendes respiraciones más tranquilas y herramientas para aplicar lo vivido cada día.']
      ].map(([n,icon,t,p])=>`<article><div class="bw-process__top"><span class="bw-prism-text bw-prism-text--vivid">${n}</span><span class="bw-benefit__icon">${lineIcon(icon)}</span></div><h3>${t}</h3><p>${p}</p></article>`).join('')}</div>
      <div class="bw-center">${cta('Consultar próxima experiencia')}</div>
    </div></section>

    <section class="bw-founder-quote" aria-label="Una reflexión de Tomas Guarin Calvo">
      <div class="bw-shell bw-founder-quote__layout">
      <figure class="bw-founder-quote__content bw-reveal">
        ${eyebrow('En palabras de nuestro fundador')}
        <blockquote>
          <p>En más de cinco años acompañando estos procesos he visto liberaciones emocionales profundas, procesos de duelo, perdida de familiares, hijos, parejas, de personas que llevan años cargando dolor, momentos de gran claridad, y respuestas muy reveladoras, he visto personas que lograr conectar profundamente con Dios, la naturaleza, e incluso ver como la existencia hace lo que nosotros llamamos, milagros... sin embargo, todos tienen experiencias muy diferentes, lo unico que podria decir al respecto, seria que es indescriptible lo que pasa en una sesión de breathwork (por mas que entienda fisiologicamente que sucede).</p>
          <p>Como siempre le digo a las personas, no me crean nada... yo llegue a todo este camino, sin creer nisiquiera en Dios... asi que simplemente les digo, permitanse el espacio, lo peor que puede pasar, es que no pase nada... lo mejor que puede pasar es que ocurra una transformación muy significativa, tenemos mucho mas por ganar, que por perder.</p>
        </blockquote>
        <figcaption>
          <span class="bw-founder-photo"><img src="/assets/breathwork/tomas-guarin-fundador.webp" alt="Tomás Guarín Calvo, mentor y fundador de Moksha" width="640" height="962" loading="lazy" decoding="async"></span>
          <span class="bw-founder-identity"><a href="/tomas-guarin-calvo">— Tomas Guarin Calvo.</a><span>Mentor y fundador de Moksha</span></span>
        </figcaption>
      </figure>
      ${breathworkStoriesView()}
      </div>
    </section>

    <section class="bw-philosophy" aria-labelledby="bw-transformation-title">
      <div class="bw-shell bw-philosophy__grid">
        <div class="bw-philosophy__feature bw-reveal">
          <img class="bw-philosophy__image" src="/assets/breathwork/nebulosa-integracion.lossless.webp" alt="Nebulosa líquida con destellos iridiscentes" width="1024" height="1536" loading="lazy">
        </div>
        <div class="bw-philosophy__copy bw-reveal">
          ${eyebrow('Transformación e integración')}
          <h2 id="bw-transformation-title">Hay experiencias que marcan<br><em class="bw-prism-text">un antes y un después.</em></h2>
          <p>En moksha hemos visto como personas describen recuerdos de la infancia o de seres queridos, gratitud, paz y conexión con Dios, con la naturaleza o con su esencia interior.</p>
          <p>También hay quienes comprenden de otra manera la relación entre su historia, sus emociones y el dolor que cargan en el cuerpo como el de enfermedades. Esos momentos significativos no son una meta que haya que perseguir: nuestro trabajo es sostener la experiencia y ayudar a integrarla.</p>
          <p><strong>La sesión tiene profundidad y dirección.</strong> Focalizamos antes de respirar, acompañamos durante la práctica y llevamos lo aprendido a la vida cotidiana.</p>
        </div>
      </div>
    </section>

    <section class="bw-booking" id="reservar" aria-labelledby="bw-booking-title"><div class="bw-shell">
      <div class="bw-section-head bw-reveal"><div>${eyebrow('Tu próxima experiencia')}<h2 id="bw-booking-title">Vive Personal <span class="bw-prism-text bw-prism-text--vivid">Breathwork</span> en Moksha.</h2></div><p>Consulta los próximos encuentros de Breathwork. Elige una fecha para ver los detalles y solicitar tu cupo.</p></div>
      <div data-bw-events>
        <p class="bw-events__status" data-bw-events-status role="status">Consulta las fechas en la agenda de Moksha.</p>
        <div class="bw-events__grid" data-bw-events-list role="region" aria-label="Próximas fechas de Breathwork" tabindex="0"></div>
        <template data-bw-event-card>
          <article class="bw-upcoming-event">
            <img class="bw-upcoming-event__photo" alt="" loading="lazy" decoding="async">
            <div class="bw-upcoming-event__body">
              <small class="bw-upcoming-event__label"></small>
              <h3></h3>
              <p class="bw-upcoming-event__summary"></p>
              <div class="bw-upcoming-event__details">
                <div>${calendarIcon}<time class="bw-upcoming-event__date"></time></div>
                <div>${locationIcon}<span class="bw-upcoming-event__location"></span></div>
                <div class="bw-upcoming-event__rate">${clockIcon}<span class="bw-upcoming-event__time"></span><strong class="bw-upcoming-event__price"></strong></div>
              </div>
              <a class="bw-btn bw-btn--primary"><span data-bw-event-action></span><span aria-hidden="true">→</span></a>
              <small class="bw-upcoming-event__status"></small>
            </div>
          </article>
        </template>
        <div class="bw-actions bw-events__actions">
          ${cta('Consultar por WhatsApp',whats)}
          ${cta('Ver agenda completa','/agenda','outline-dark')}
          ${cta('Tengo una pregunta','#preguntas-breathwork','outline-dark')}
        </div>
      </div>
    </div></section>

    <section class="bw-section bw-local"><div class="bw-shell bw-local__layout">
      <div class="bw-local__visual bw-reveal"><img src="/assets/breathwork/personal-breathwork-villavicencio.lossless.webp" alt="Participantes recostados durante una práctica grupal en la sede de Moksha en Villavicencio" width="927" height="1238" loading="lazy" decoding="async"><span>Respirar · sentir · observar · integrar</span></div>
      <article class="bw-local__article bw-reveal">${eyebrow('Personal Breathwork en Villavicencio')}<h2>Más de cinco años abriendo espacios de <span class="bw-prism-text bw-prism-text--vivid">transformación.</span></h2>
        <h3>Una técnica profunda, una experiencia acompañada</h3>
        <p>En Moksha guiamos <strong>Personal Breathwork</strong>, nuestro mentor y fundador <a href="/tomas-guarin-calvo">Tomas Guarin Calvo</a> durante 7 años practicando tecnicas de respiración ha creado una estructura clara: focalización, enseñanza, respiración circular ascendente, expresión emocional e integración.</p>
        <p>Desde hace 5 años guiamos estos espacios en moksha, la práctica se desarrolla con música medicina y acompañamiento terapeutico. Trabajamos con la carga que se siente en el cuerpo, las emociones que necesitan expresión y las improntas somáticas de experiencias difíciles, incluidas las traumáticas o emocionalmente desbordantes como los procesos de duelo o perdida. La práctica constante ayuda a reconocer y liberar patrones de activación para construir nuevas respuestas.</p>
        <h3>Entender tu respiración cambia tu día a día</h3>
        <p>Te enseñamos cómo funciona la mecánica respiratoria y cómo reconocer diferentes estados de activación y regulación. Aprendes a usar la respiración como una herramienta concreta para recuperar presencia, regular tu ritmo y responder con más claridad en tu vida, no solo en el espacio.</p>
        <h3>Focalización, experiencia e integración</h3>
        <p>La duración de cada taller o experiencia es de aproximadamente <strong>3 a 9 horas</strong>, según su propósito y depende del nivel de respiración. Dedicamos ese tiempo a conocer tu intención, focalizar tu experiencia, resolver tus dudas, acompañar la práctica y darle sentido a lo vivido. Así la sesión no se queda en un momento intenso: se convierte en aprendizaje aplicable a tu vida, de nada sirve una experiencia intensa o emocionalmente fuerte si no le damos forma y proposito.</p>
        <p>Conoce <a href="/metodologia">la metodología Moksha</a>, explora nuestras clases de <a href="/experiencias/meditacion-presencial">meditación</a> o pregunta por <a href="/procesos-personalizados">una experiencia personalizada</a>.</p>
        <div class="bw-article-cta">${cta('Consultar próxima experiencia')}${cta('Hablar con nosotros',whats,'outline-dark')}</div>
      </article>
    </div></section>

    <section class="bw-section bw-faq" id="preguntas-breathwork" aria-labelledby="bw-faq-title" tabindex="-1"><div class="bw-shell bw-faq__layout">
      <div class="bw-faq__intro bw-reveal">${eyebrow('Antes de tu experiencia')}<h2 id="bw-faq-title">Preguntas<br><span class="bw-prism-text">frecuentes.</span></h2><p>Todo lo que necesitas saber antes de vivir tu experiencia de Breathwork en Moksha.</p><div class="bw-faq__actions">${cta('Ver próximas experiencias','#niveles-breathwork','prism')}${cta('Tengo una pregunta',faqQuestionUrl.toString().replace(/&/g,'&amp;'),'outline')}</div></div>
      <div class="bw-accordions">${faq.map(([q,a],i)=>`<details class="bw-faq-item" name="breathwork-faq" ${i===0?'open':''}><summary><span class="bw-prism-text">${String(i+1).padStart(2,'0')}</span><b>${q}</b><i aria-hidden="true"></i></summary><div class="bw-faq-answer">${a}${i===faq.length-1?cta('Haz clic aquí y elige tu experiencia','#niveles-breathwork','prism'):''}</div></details>`).join('')}</div>
    </div></section>

    <section class="bw-closing"><img src="/assets/breathwork/revelacion-cosmica-valle.lossless.webp" alt="Una persona contempla un cielo cósmico sobre un valle" loading="lazy"><div class="bw-closing__shade"></div><div class="bw-shell bw-closing__content bw-reveal">${eyebrow('Tu próxima experiencia')}<h2>Respira distinto.<br><em class="bw-prism-text">Vive distinto.</em></h2><p>A veces no necesitas entender un poco más lo que te ocurre. Necesitas experimentar algo diferente.</p><div class="bw-actions">${cta('Consultar próxima experiencia')}${cta('Hablar por WhatsApp',whats,'outline')}</div></div></section>

    <a class="bw-mobile-sticky" href="#reservar">Reservar Breathwork <span>↗</span></a>

  </div>`;
}
