import {config} from './config.js';
import {weeklyClasses} from './data/weekly.js';
import {classPrice,formatCOP} from './weekly-booking.js';
import {practiceIcon,benefitIcon,whatsappIcon} from './meditation-booking-icons.js';
import {meditationPlansView} from './meditation-plans-view.js';

const safe=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const highlights=item=>item.highlights.map((label,index)=>`<span class="meditation-booking-highlights__card">${benefitIcon(item.id,index)}<span>${safe(label)}</span></span>`).join('');
const calendarIcon='<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/></svg>';
const clockIcon='<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
const classOption=item=>`<button class="meditation-booking-option" type="button" data-mb-class="${safe(item.id)}"><img data-src="${item.image}" alt="" loading="lazy">${['respiracion','sonoterapia'].includes(item.id)?`<span class="meditation-booking-option__badge${item.id==='sonoterapia'?' meditation-booking-option__badge--yellow':''}">Más vendido</span>`:''}<span class="meditation-booking-option__copy"><small class="meditation-booking-option__day">${safe(item.day)}</small><strong>${safe(item.title)}</strong><small class="meditation-booking-option__benefit">${safe(item.benefit)}</small><span class="meditation-booking-option__chips">${item.highlights.slice(0,2).map(label=>`<small>✦ ${safe(label)}</small>`).join('')}</span><span class="meditation-booking-option__next">${calendarIcon}<small data-mb-next-session>Próxima fecha</small></span><span class="meditation-booking-option__rates">${item.hours.map((hour,index)=>`<span>${clockIcon}<small>${safe(hour)}</small><b>${formatCOP(classPrice(item,index))}${item.promotions?.[index]==='2x1'?' · 2×1':''}</b></span>`).join('')}</span>${item.promotions?.includes('2x1')?'<small class="meditation-booking-option__offer">2×1 en el horario de la tarde. Una persona paga $30.000.</small>':''}<span class="meditation-booking-option__cta">Reservar <span aria-hidden="true">→</span></span><small class="meditation-booking-option__availability">Disponibilidad por confirmar</small></span></button>`;
const virtualBenefit=(icon,title,description)=>`<div class="meditation-booking-virtual__benefit"><span aria-hidden="true">${icon}</span><strong>${title}</strong><small>${description}</small></div>`;

export function meditationBookingView(){
  const first=weeklyClasses[0];
  if(!first)return `<section class="bw-section meditation-booking" id="reservar-meditacion"><div class="bw-shell"><p class="bw-eyebrow">Clases semanales</p><h2>Estamos preparando los próximos encuentros.</h2><p>Consulta la agenda para conocer las fechas disponibles.</p><a class="bw-btn bw-btn--primary" href="/agenda">Ver agenda →</a></div></section>`;
  return `<section class="bw-section meditation-booking" id="reservar-meditacion" data-meditation-booking data-mb-step="choose" aria-label="Reserva tu clase semanal">
    <div class="bw-shell"><div class="meditation-booking-grid">
      <div class="meditation-booking-main bw-reveal">
        <div class="meditation-booking-intro"><p class="bw-eyebrow"><span></span>PASO 1 DE 2 · ELIGE TU PRÁCTICA</p><h2 id="meditation-booking-title" tabindex="-1">Tu próxima clase de meditación comienza aquí.</h2><p>Explora nuestras clases de meditación, sonoterapia y respiración consciente en Villavicencio. Encuentra tu práctica y reserva tu lugar.</p></div>
        <div class="meditation-booking-classes">
          <div class="meditation-booking-heading">
            <span>Clases semanales de meditación y bienestar</span>
            <div class="meditation-booking-heading__actions">
              <a href="/clases">Ver todas las clases <span aria-hidden="true">↗</span></a>
              <a class="bw-btn bw-btn--outline-dark meditation-booking-faq-link" href="#preguntas-meditacion">Tengo una pregunta <span aria-hidden="true">↓</span></a>
              <button type="button" data-mb-plans aria-controls="planes-meditacion">Planes y membresías <span aria-hidden="true">→</span></button>
            </div>
          </div>
          <div class="meditation-booking-filters" role="group" aria-label="Filtrar prácticas"><button type="button" data-mb-filter="all" aria-pressed="true">Todas</button><button type="button" data-mb-filter="meditacion" aria-pressed="false">Meditación</button><button type="button" data-mb-filter="sonoterapia" aria-pressed="false">Sonoterapia</button><button type="button" data-mb-filter="respiracion" aria-pressed="false">Respiración</button></div>
          <div class="meditation-booking-carousel"><div class="meditation-booking-options" role="group" aria-label="Elige una clase semanal">${weeklyClasses.map(classOption).join('')}</div><button class="meditation-booking-carousel__nav meditation-booking-carousel__nav--prev" type="button" data-mb-carousel="prev" aria-label="Ver clases anteriores"><span aria-hidden="true">←</span></button><button class="meditation-booking-carousel__nav meditation-booking-carousel__nav--next" type="button" data-mb-carousel="next" aria-label="Ver más clases"><span aria-hidden="true">→</span></button></div>
          <p class="meditation-booking-list-note">Los horarios son semanales. La disponibilidad y el lugar exacto se confirman por WhatsApp.</p>
        </div>
      </div>
      <div class="meditation-booking-panel bw-reveal" id="panel-reserva-meditacion">
        <div class="meditation-booking-panel__head"><button class="meditation-booking-back" type="button" data-mb-back><span class="meditation-booking-back__arrow" aria-hidden="true">←</span><span>Volver a elegir práctica</span></button><p class="meditation-booking-panel-label">Paso 2 de 2 · Tu reserva</p><h2>Completa tu reserva.</h2></div>
        <div class="meditation-booking-panel__intro"><div class="meditation-booking-selected"><img data-mb-image data-src="${first.image}" alt="" width="640" height="430" loading="lazy"><div><small data-mb-day>${safe(first.day)}</small><h3 data-mb-title>${safe(first.title)}</h3><span data-mb-selected-benefit>${safe(first.benefit)}</span></div></div><div class="meditation-booking-explainer" aria-live="polite"><span class="meditation-booking-explainer__icon" data-mb-practice-icon>${practiceIcon(first.id)}</span><p data-mb-description>${safe(first.description)}</p></div><div class="meditation-booking-highlights" data-mb-highlights>${highlights(first)}</div><p class="meditation-booking-intro-note"><span class="meditation-booking-intro-note__icon">${whatsappIcon}</span><span>Selecciona tu horario, fecha y asistentes. Tu cupo se confirma con nuestro equipo por WhatsApp.</span></p></div>
        <div class="meditation-booking-panel__form"><div class="meditation-booking-field"><div class="meditation-booking-field-heading">${clockIcon}<div><p>Horario de la sesión</p><small>Elige el horario que mejor se adapte a tu día.</small></div></div><div class="meditation-booking-slots" data-mb-hours role="group" aria-label="Elige un horario"></div></div>
          <div class="meditation-booking-field"><div class="meditation-booking-date-head"><div class="meditation-booking-field-heading">${calendarIcon}<div><p>¿Cuándo quieres venir?</p><small>Selecciona una fecha para continuar.</small></div></div><div class="meditation-booking-date-nav"><button type="button" data-mb-prev aria-label="Fechas anteriores">←</button><span data-mb-date-range></span><button type="button" data-mb-next aria-label="Más fechas">→</button></div></div><div class="meditation-booking-dates" data-mb-dates role="group" aria-label="Próximas fechas del horario semanal"></div><p class="meditation-booking-summary" data-mb-summary aria-live="polite"></p></div>
          <div class="meditation-booking-details"><div><span>Duración</span><strong data-mb-duration></strong></div><div><span>Tarifa</span><strong data-mb-value></strong></div><div><span>Ubicación</span><strong>Moksha · Villavicencio</strong></div></div>
          <div class="meditation-booking-quantity"><div><strong>Número de asistentes</strong><small>Conservaremos esta cantidad si cambias de práctica.</small></div><div class="meditation-booking-stepper"><button type="button" data-mb-decrease aria-label="Quitar una persona">−</button><output data-mb-quantity>1</output><button type="button" data-mb-increase aria-label="Agregar una persona">+</button></div></div>
          <div class="meditation-booking-total" aria-live="polite"><div><span>Total estimado</span><small data-mb-offer-note></small></div><strong data-mb-total></strong></div>
          <div class="meditation-booking-actions"><a class="bw-btn bw-btn--primary meditation-booking-submit" data-mb-reserve aria-disabled="true" target="_blank" rel="noopener noreferrer">Continuar por WhatsApp <span aria-hidden="true">↗</span></a><a class="bw-btn bw-btn--outline meditation-booking-personalized" data-mb-personalized href="#reservar-meditacion" target="_blank" rel="noopener noreferrer">Quiero una experiencia personalizada <span aria-hidden="true">↗</span></a></div>
          <p class="meditation-booking-note">Tu solicitud no confirma el cupo. Nuestro equipo te responderá con disponibilidad y los detalles para reservar.</p>
        </div>
      </div>
      ${meditationPlansView()}
      <article class="meditation-booking-virtual bw-reveal" aria-labelledby="meditation-booking-virtual-title">
        <img src="/assets/experiencias/medita-con-moksha-online.lossless.webp" alt="Medita con Moksha: práctica de meditación virtual desde casa" loading="lazy">
        <div class="meditation-booking-virtual__content"><span class="meditation-booking-virtual__accent" aria-hidden="true"></span><h3 id="meditation-booking-virtual-title">Meditación virtual</h3><p>Practica desde casa con sesiones guiadas y meditaciones disponibles online.</p><div class="meditation-booking-virtual__actions"><a class="bw-btn bw-btn--primary" href="/experiencias/meditacion-virtual">Ver sesiones en vivo <span aria-hidden="true">→</span></a><a class="bw-btn bw-btn--outline" href="${config.youtube}" target="_blank" rel="noopener noreferrer">Medita con Moksha en YouTube <span aria-hidden="true">→</span></a></div></div>
        <div class="meditation-booking-virtual__benefits">${virtualBenefit('⌂','Desde donde estés','Conecta sin límites.')}${virtualBenefit('◷','Sesiones en vivo','Guiadas por nuestro equipo.')}${virtualBenefit('▷','Contenido grabado','Meditaciones a tu ritmo.')}</div>
      </article>
    </div></div>
  </section>`;
}


