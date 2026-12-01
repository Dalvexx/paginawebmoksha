import {config} from './config.js';
import {meditationBookingView} from './meditation-booking-view.js';
import {whatsappHref,formatCOP} from './weekly-booking.js';
import {weeklyStartingPrice} from './data/weekly.js';

const booking='#reservar-meditacion';
const youtube=config.youtube;
const classQuestion=whatsappHref('Hola, equipo Moksha. Tengo una pregunta sobre las clases presenciales de meditación. ¿Me pueden ayudar?');
const eyebrow=text=>`<p class="bw-eyebrow"><span></span>${text}</p>`;
const link=(label,href,kind='primary',external=false)=>`<a class="bw-btn bw-btn--${kind}" href="${href}"${external?' target="_blank" rel="noopener noreferrer"':''}>${label}<span aria-hidden="true">↗</span></a>`;

const benefits=[
  ['Claridad mental','Reduce el ruido mental y observa tus pensamientos con mayor perspectiva.'],
  ['Regulación emocional','Reconoce lo que sientes y desarrolla respuestas más conscientes.'],
  ['Gestión del estrés','Entrena tu capacidad de recuperar la calma ante las exigencias cotidianas.'],
  ['Concentración','Fortalece tu atención y conecta con el momento presente.'],
  ['Mejores decisiones','Desarrolla claridad para actuar desde la consciencia, no desde el impulso.'],
  ['Autoconocimiento','Reconoce los patrones que influyen en tu manera de vivir.']
];

const benefitIcons=[
  '<path d="M19 32V10c-4-5-11-1-10 5-5 1-5 8-1 10-1 5 4 9 9 6M21 32V10c4-5 11-1 10 5 5 1 5 8 1 10 1 5-4 9-9 6M15 15c3 1 4 3 4 6m-8 2c3-2 6-1 8 2m6-10c-3 1-4 3-4 6m8 2c-3-2-6-1-8 2"/>',
  '<path d="M20 32c-8-3-11-10-11-17 5 1 9 5 11 10 2-5 6-9 11-10 0 7-3 14-11 17Zm0-7c-4-6-4-11 0-17 4 6 4 11 0 17ZM7 22c-3 0-5 0-6 1 4 7 10 10 19 9 9 1 15-2 19-9-1-1-3-1-6-1"/>',
  '<path d="M9 32h22M13 29c-4 0-6-2-6-4s4-4 13-4 13 2 13 4-2 4-6 4H13Zm3-9c-3 0-5-2-5-4s3-3 9-3 9 1 9 3-2 4-5 4h-8Zm4-8c-3 0-5-2-5-4s2-3 5-3 5 1 5 3-2 4-5 4Z"/>',
  '<circle cx="20" cy="20" r="16"/><circle cx="20" cy="20" r="10"/><circle cx="20" cy="20" r="4"/>',
  '<path d="m20 2 3.6 14.4L38 20l-14.4 3.6L20 38l-3.6-14.4L2 20l14.4-3.6L20 2Zm0 8v20M10 20h20"/>',
  '<circle cx="15" cy="15" r="9"/><circle cx="25" cy="15" r="9"/><circle cx="20" cy="24" r="9"/>'
];
const benefitIcon=index=>`<svg class="meditation-benefit-icon" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${benefitIcons[index]}</svg>`;

const steps=[
  ['Conocimiento y orientación','Comenzamos comprendiendo el propósito de la práctica y las herramientas de la sesión.'],
  ['Círculo de palabra y focalización','Creamos un espacio de encuentro y reflexión para reconocer nuestro estado emocional y establecer una intención consciente.'],
  ['Meditación guiada','Integramos atención plena, respiración, visualización y recursos sonoros según el enfoque de cada clase.'],
  ['Integración','Cerramos con herramientas y reflexiones para llevar lo aprendido a la vida diaria.']
];

const methodIcons=[
  '<circle cx="20" cy="20" r="15"/><circle cx="20" cy="20" r="6"/>',
  '<circle cx="14" cy="14" r="4"/><circle cx="26" cy="14" r="4"/><path d="M5 31c0-7 4-11 9-11s9 4 9 11M22 21c1-.6 2.5-1 4-1 5 0 9 4 9 11"/>',
  '<path d="M20 33c-8-1-13-5-14-13 7 0 12 3 14 9 2-6 7-9 14-9-1 8-6 12-14 13ZM20 29c-5-5-6-11 0-19 6 8 5 14 0 19Z"/>',
  '<path d="M32 14a13 13 0 1 0 2 10M32 7v8h-8"/>'
];

export const meditationFaq=[
  ['¿Necesito experiencia previa para meditar?',[
    'No. En Moksha nuestras sesiones están diseñadas tanto para personas que nunca han meditado como para quienes ya tienen experiencia. Te acompañamos y guiamos durante todo el proceso, para que puedas disfrutar de la experiencia a tu propio ritmo.'
  ]],
  ['¿Cómo es una sesión de meditación en Moksha?',[
    'Comenzamos con una bienvenida y un círculo de palabra para conectar con el propósito de la experiencia. Después, explicamos la práctica, resolvemos tus preguntas y damos inicio a la meditación correspondiente al día. Finalmente, compartimos un espacio de integración acompañado de una aromática.'
  ]],
  ['¿Todas las sesiones de meditación son iguales?',[
    'No. Cada día exploramos una práctica diferente: visualización, sonoterapia, mindfulness o técnicas de respiración. En Sábados de Conexión combinamos técnicas y exploramos nuevas estructuras. Aunque las modalidades se repiten semanalmente, cada sesión tiene un enfoque y una experiencia únicos. Siempre encontrarás algo nuevo por descubrir.'
  ]],
  ['¿Cuánto dura cada sesión?',[
    'Las clases semanales duran entre 2 y 3 horas, según la práctica. Sábados de Conexión dura 2 horas y media, de 4:30 a 7:00 p. m. Este tiempo incluye la bienvenida, la preparación, la práctica guiada y el espacio de integración final. En la reserva de cada clase encontrarás su horario completo.'
  ]],
  ['¿Qué debo llevar a mi sesión de meditación?',[
    'Solo necesitas ropa cómoda y disposición para disfrutar de la experiencia. En Moksha facilitamos todos los elementos necesarios para que puedas concentrarte en lo más importante: conectar contigo mismo y disfrutar de tu espacio.'
  ]],
  ['¿Qué beneficios puedo obtener al practicar meditación?',[
    'La práctica constante de meditación puede ayudarte a gestionar el estrés, encontrar mayor tranquilidad mental, mejorar tu concentración, desarrollar el autoconocimiento y relacionarte de una manera más consciente con tus pensamientos y emociones.',
    'Más que una experiencia de un solo día, buscamos que desarrolles herramientas que puedas incorporar a tu vida cotidiana.'
  ]],
  ['¿Qué tipo de meditación me recomiendan para comenzar?',[
    'Puedes comenzar con cualquiera de nuestras modalidades. Sin embargo, si buscas una experiencia tranquila, relajante y profunda, te recomendamos nuestras sesiones de sonoterapia de los miércoles.',
    'Si prefieres una experiencia más intensa, enfocada en explorar tus emociones y conectar profundamente contigo, puedes conocer nuestras sesiones de técnicas de respiración de los viernes, siempre que no presentes contraindicaciones.'
  ]],
  ['¿Qué hace diferente meditar en Moksha?',[
    'En Moksha no se trata simplemente de seguir una meditación. Cada encuentro es una experiencia acompañada, donde encontrarás orientación personalizada, un ambiente preparado para tu bienestar y una comunidad con la que puedes conectar.',
    'Queremos que encuentres un espacio al que puedas regresar, sentirte parte y desarrollar tu práctica con confianza.'
  ]],
  ['¿Necesito tener alguna creencia religiosa o espiritual para asistir?',[
    'No. La meditación es una práctica abierta a todas las personas, independientemente de sus creencias, religión o filosofía de vida.',
    'En Moksha respetamos las diferentes formas de comprender el mundo. Nuestro propósito es brindarte herramientas para cultivar tu bienestar, conocerte mejor y conectar contigo mismo.'
  ]],
  ['¿Quiénes pueden participar en las sesiones?',[
    'Nuestras experiencias están abiertas a personas de diferentes edades y niveles de experiencia. No necesitas conocimientos previos ni habilidades especiales.',
    'Únicamente debes tener presente que algunas prácticas, especialmente las técnicas de respiración, cuentan con contraindicaciones específicas que deben revisarse antes de participar.'
  ]],
  ['¿Las sesiones de técnicas de respiración tienen contraindicaciones?',[
    'Sí. A diferencia de las demás modalidades, las sesiones de técnicas de respiración tienen algunas restricciones por seguridad.',
    'No se recomienda participar en esta modalidad durante el embarazo o si tienes epilepsia, antecedentes de psicosis, enfermedades cardíacas o diabetes sin una valoración médica previa que confirme que la práctica es adecuada para ti.',
    'Si tienes alguna condición de salud, te recomendamos consultarnos antes de reservar para recibir orientación sobre las modalidades disponibles.'
  ]],
  ['¿Cómo puedo reservar una sesión?',[
    'Puedes reservar directamente desde nuestra página web. Solo necesitas elegir la modalidad de meditación que deseas experimentar, seleccionar la sesión disponible y seguir los pasos para realizar tu reserva.'
  ]],
  ['¿Qué paquetes y membresías tienen disponibles?',[
    'Contamos con tres opciones para que puedas elegir la que mejor se adapte a tus necesidades:'
  ],[
    ['Sesión individual — desde '+formatCOP(weeklyStartingPrice)+' COP','ideal para conocer la experiencia o asistir ocasionalmente. El valor depende de la práctica y el horario que elijas.'],
    ['Paquete de 4 sesiones — $135.000 COP','pensado para mantener una práctica constante, aproximadamente una vez por semana. Tienes 30 días desde la compra para utilizarlas.'],
    ['Membresía Moksha — $197.000 COP','disfruta de sesiones ilimitadas durante 30 días desde la compra, con acceso a todas nuestras modalidades, incluidas las técnicas de respiración, siempre que puedas participar de forma segura.']
  ]],
  ['¿Qué sucede si reservo y no puedo asistir?',[
    'Entendemos que pueden surgir imprevistos. Si no puedes asistir a una sesión que ya reservaste, puedes solicitar una reprogramación avisándonos con anticipación.',
    'Te recomendamos comunicarte con nuestro equipo lo antes posible para ayudarte a gestionar el cambio.'
  ]]
];

function faqItem([question,paragraphs,plans],index){
  return `<details class="bw-faq-item bw-reveal" name="meditation-faq" ${index===0?'open':''}>
    <summary><span>${String(index+1).padStart(2,'0')}</span><b>${question}</b><i aria-hidden="true"></i></summary>
    <div class="meditation-faq-answer">
      ${paragraphs.map(paragraph=>`<p>${paragraph}</p>`).join('')}
      ${plans?`
        <ul>${plans.map(([name,description])=>`<li><strong>${name}:</strong> ${description}</li>`).join('')}</ul>
        <a class="bw-btn bw-btn--primary" href="${booking}" data-mb-plans aria-controls="planes-meditacion">Ver planes y reservar <span aria-hidden="true">↗</span></a>
      `:''}
    </div>
  </details>`;
}

export function meditationPage(){
  return `<div class="bw-page experience-landing meditation-page">
    <section class="bw-hero" aria-labelledby="meditation-title">
      <img class="bw-hero__image" src="/assets/experiencias/meditacion-banner-real.jpg" alt="Grupo en una clase presencial de meditación guiada en Moksha" width="1920" height="700" fetchpriority="high">
      <div class="bw-hero__veil"></div><div class="bw-shell bw-hero__content bw-reveal">
        <nav class="bw-crumb" aria-label="Migas de pan"><a href="/">Inicio</a><span>/</span><a href="/experiencias">Prácticas</a><span>/</span><b>Meditación</b></nav>
        ${eyebrow('Meditación presencial en Villavicencio')}<h1 id="meditation-title" class="experience-title">MEDITACIÓN.</h1>
        <p class="bw-hero__tagline">Un espacio para pausar, reconectar y transformar tu manera de vivir.</p>
        <p class="bw-hero__lead">Clases presenciales de meditación guiada en Villavicencio.</p>
        <div class="bw-actions">${link('Ver horarios y reservar',booking)}</div>
      </div><div class="bw-hero__facts bw-shell"><div><b>Clases semanales</b><span>Encuentra un horario para tu semana.</span></div><div><b>Acompañamiento guiado</b><span>Puedes comenzar sin experiencia previa.</span></div><div><b>En Villavicencio</b><span>Practica en un espacio compartido.</span></div></div>
    </section>

    ${meditationBookingView()}

    <section class="bw-section bw-five meditation-benefits" id="beneficios-meditacion" aria-labelledby="meditation-benefits-title"><div class="bw-shell"><div class="bw-section-head bw-reveal"><div>${eyebrow('Beneficios de meditar')}<h2 id="meditation-benefits-title">¿Qué cambia cuando<br>comienzas a meditar?</h2></div><p>No se trata de dejar de pensar. Se trata de aprender a relacionarte de otra manera con <em>tu mente, tus emociones y tu vida.</em></p></div><div class="bw-five__grid experience-benefit-grid">${benefits.map(([title,description],index)=>`<article class="meditation-benefit-card meditation-benefit-card--${index+1} bw-reveal"><span>0${index+1}</span><h3>${title}</h3><p>${description}</p>${benefitIcon(index)}</article>`).join('')}</div><div class="meditation-section-action">${link('Comienza a meditar en Moksha',booking)}</div></div></section>

    <section class="bw-section bw-definition" id="que-es-la-meditacion" aria-labelledby="meditation-definition-title"><div class="bw-shell bw-editorial"><div class="bw-copy bw-reveal">${eyebrow('Comprender la práctica')}<figure class="bw-photo-card meditation-definition-photo-mobile"><img src="/assets/experiencias/meditacion-practica-exterior.jpg" alt="Hombre practicando meditación al aire libre" loading="lazy" width="540" height="500"><figcaption><span>Atención</span><span>Consciencia</span><span>Práctica cotidiana</span></figcaption></figure><h2 id="meditation-definition-title">¿Qué es la meditación?</h2><p>La meditación es una práctica milenaria de entrenamiento mental que desarrolla la atención, la consciencia y la capacidad de observar nuestros pensamientos y emociones.</p><p>Meditar no significa dejar la mente en blanco. Significa reconocer lo que sucede dentro de nosotros, comprender nuestras reacciones y cultivar una relación más consciente con nuestra experiencia.</p><p>En Moksha acercamos la meditación guiada a la vida cotidiana con herramientas sencillas, acompañamiento y espacios de aprendizaje en Villavicencio.</p><div class="meditation-section-action">${link('Ver horarios disponibles',booking)}</div></div><figure class="bw-photo-card bw-reveal"><img src="/assets/experiencias/meditacion-practica-exterior.jpg" alt="Hombre practicando meditación al aire libre" loading="lazy" width="540" height="500"><figcaption><span>Atención</span><span>Consciencia</span><span>Práctica cotidiana</span></figcaption></figure></div></section>

    <section class="bw-section bw-process meditation-method" id="metodologia-meditacion" aria-labelledby="meditation-method-title">
      <div class="bw-shell">
        <div class="bw-section-head bw-reveal">
          <div>${eyebrow('Nuestra experiencia')}<h2 id="meditation-method-title">Así vivimos la<br><em>meditación</em> en Moksha.</h2></div>
          <p>Más que sentarte y cerrar los ojos, es un espacio para aprender, practicar e integrar el bienestar en tu vida cotidiana.</p>
        </div>
        <div class="meditation-method-cards">
          ${steps.map(([title,description],index)=>`<article class="meditation-method-card meditation-method-card--${index+1} bw-reveal"><div class="meditation-method-card__top"><span class="meditation-method-card__number">0${index+1}</span><span class="meditation-method-card__icon" aria-hidden="true"><svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${methodIcons[index]}</svg></span></div><h3>${title}</h3><p>${description}</p></article>`).join('')}
        </div>
        <div class="meditation-philosophy bw-reveal"><p>Si crees que la meditación no es para ti,<br>es porque todavía <strong>no has encontrado tu meditación.</strong></p><span>Trabajamos con diferentes técnicas y caminos para ayudarte a encontrar una práctica que puedas integrar a tu vida.</span></div>
        <div class="meditation-section-action">${link('Reserva tu próxima sesión',booking)}</div>
      </div>
    </section>
    <section class="bw-section meditation-community" id="comunidad-meditacion" aria-labelledby="meditation-community-title"><div class="bw-shell"><div class="bw-section-head bw-reveal"><div>${eyebrow('Espacio y comunidad')}<h2 id="meditation-community-title">Aquí la práctica<br>se vuelve comunidad.</h2></div><p>En Moksha no vienes solo a meditar. Encuentras un espacio donde podemos escucharnos, aprender juntos y acompañarnos en lo que vivimos.</p></div><div class="meditation-community-grid"><figure class="meditation-community-photo bw-reveal"><img src="/assets/experiencias/meditacion-comunidad-sesion.jpg" alt="Grupo reunido en una clase de meditación guiada en el espacio de Moksha" loading="lazy" width="4000" height="4761"><figcaption>Una práctica que se vive en compañía.</figcaption></figure><div class="meditation-community-copy bw-reveal"><span class="meditation-community-overline">Más que una clase</span><h3>Hay un lugar para tu historia.</h3><p>Durante años, miles de historias han pasado por nuestros espacios. Cada persona llega con algo distinto; aquí encuentra orientación, escucha y otras personas con quienes compartir el camino.</p><div class="meditation-community-values"><div><span>01</span><strong>Nos escuchamos</strong><small>El círculo de palabra abre un espacio para expresar y reconocer lo que vivimos.</small></div><div><span>02</span><strong>Practicamos juntos</strong><small>Compartimos herramientas que ayudan a sostener la práctica semana a semana.</small></div><div><span>03</span><strong>Nos acompañamos</strong><small>La experiencia continúa en los vínculos que nacen dentro de la comunidad.</small></div></div><div class="meditation-community-actions">${link('Conoce las próximas clases',booking)}<a href="/comunidad" class="meditation-community-link">Explora nuestra comunidad <span aria-hidden="true">↗</span></a></div></div></div></div></section>

    <section class="bw-section meditation-modalities" id="formas-de-meditar" aria-labelledby="meditation-modalities-title"><div class="bw-shell"><div class="bw-section-head bw-reveal"><div>${eyebrow('Medita desde cualquier lugar')}<h2 id="meditation-modalities-title">También puedes meditar<br>desde donde estés.</h2></div><p>El bienestar puede acompañarte donde estés. Conoce las sesiones virtuales guiadas o comienza gratis con Medita con Moksha.</p></div><div class="meditation-modalities-grid"><article class="meditation-modality bw-reveal"><img src="/assets/experiencias/meditacion-virtual-serena-panoramica.lossless.webp" alt="Meditación virtual desde casa" loading="lazy"><div><span class="meditation-modality-kicker">En vivo por Zoom</span><h3>Meditación virtual en vivo</h3><p>Un espacio de práctica guiada en tiempo real desde donde te encuentres.</p>${link('Conocer la modalidad','/experiencias/meditacion-virtual')}</div></article><article class="meditation-modality meditation-modality--youtube bw-reveal"><img src="/assets/experiencias/medita-con-moksha-online.lossless.webp" alt="Medita con Moksha: meditación online gratuita desde casa" loading="lazy"><div><span class="meditation-modality-kicker">Gratis · A tu ritmo</span><h3>Medita con Moksha</h3><p>Meditaciones gratuitas para acompañar tu bienestar y practicar a tu ritmo.</p>${link('Meditar gratis en YouTube',youtube,'primary',true)}<a class="meditation-modality-link" href="/medita-con-moksha">Conoce Medita con Moksha <span aria-hidden="true">↗</span></a></div></article></div><div class="meditation-section-action">${link('Prefiero una clase presencial',booking)}</div></div></section>


    <section class="bw-section bw-faq" id="preguntas-meditacion" aria-labelledby="meditation-faq-title" tabindex="-1">
      <div class="bw-shell bw-faq__layout">
        <div class="bw-faq__intro bw-reveal">
          <div class="meditation-faq-intro-content">
            ${eyebrow('Antes de tu primera clase')}
            <h2 id="meditation-faq-title">Preguntas <em>frecuentes</em></h2>
            <p>Todo lo que necesitas saber antes de vivir tu experiencia en Moksha.</p>
            <div class="meditation-faq-actions">
              ${link('Ver próximas clases',booking)}
              ${link('Tengo una pregunta',classQuestion,'outline-dark',true)}
            </div>
          </div>
        </div>
        <div class="bw-accordions">${meditationFaq.map(faqItem).join('')}</div>
      </div>
    </section>


    <section class="bw-closing" aria-labelledby="meditation-closing-title"><img src="/assets/experiencias/meditacion-comienza-practica.jpg" alt="Espacio de meditación de Moksha" loading="lazy"><div class="bw-closing__shade"></div><div class="bw-shell bw-closing__content bw-reveal">${eyebrow('Comienza tu práctica')}<h2 id="meditation-closing-title">Tu momento de<br><em>comenzar es ahora.</em></h2><p>Un espacio de tu semana puede convertirse en el inicio de una nueva relación contigo. Te esperamos en nuestras clases presenciales de meditación en Villavicencio.</p><div class="bw-actions">${link('Ver próximas clases y reservar',booking)}</div></div></section>
    <a class="bw-mobile-sticky" href="${booking}">Ver horarios y reservar<span aria-hidden="true">↗</span></a>
  </div>`;
}
