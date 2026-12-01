import {config} from './config.js';
import {whatsappHref} from './weekly-booking.js';

const email='universal.moksha1111@gmail.com';
const address='Calle 18 #41-32, Villavicencio, Meta, Colombia';
const directions='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(address);
const whatsapp=whatsappHref('Hola, equipo Moksha. Quisiera recibir orientación sobre sus experiencias.');
export const contactTopics=['Quiero orientación','Clases de meditación','Personal Breathwork','Meditación virtual','Experiencia personalizada','Bienestar para empresas','Otra consulta'];
const icons={
  phone:'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10 5h4m-3 14h2"/>',
  mail:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m3 6 9 7 9-7"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  pin:'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  spark:'<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z"/>'
};
const icon=name=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;

export function contactPage(){
  return `<div class="contact-page experience-landing">
    <section class="ct-hero" aria-labelledby="contact-title"><img src="/assets/contacto/guacamaya-banner.webp" alt="Guacamaya roja con plumaje de colores" width="2172" height="724" fetchpriority="high"><div class="ct-hero__veil"></div><div class="container ct-hero__content"><p>Moksha Universal</p><h1 id="contact-title">Contáctanos<span>.</span></h1><nav aria-label="Migas de pan"><a href="/">Inicio</a><span aria-hidden="true">/</span><span>Contacto</span></nav></div></section>
    <section class="ct-main" aria-label="Información de contacto y formulario"><div class="container ct-layout">
      <aside class="ct-info"><p class="ct-kicker">Hablemos</p><h2>Estamos cerca.</h2><p>Elige tu canal y cuéntanos qué buscas. Te orientamos para encontrar tu experiencia en Moksha.</p>
        <dl class="ct-details"><div>${icon('phone')}<dt>Teléfono y WhatsApp</dt><dd><a href="https://wa.me/${config.whatsapp}" target="_blank" rel="noopener noreferrer">+57 311 397 0708</a></dd></div><div>${icon('mail')}<dt>Correo electrónico</dt><dd><a href="mailto:${email}">${email}</a></dd></div><div>${icon('clock')}<dt>Atención y visitas</dt><dd>Escríbenos para coordinar tu visita y consultar disponibilidad.</dd></div><div>${icon('pin')}<dt>Nuestro espacio</dt><dd><a href="${directions}" target="_blank" rel="noopener noreferrer">Calle 18 #41-32<br>Villavicencio, Meta, Colombia</a></dd></div></dl>
        <a class="ct-button" href="${whatsapp}" target="_blank" rel="noopener noreferrer">Escríbenos por WhatsApp <span aria-hidden="true">↗</span></a>
      </aside>
      <div class="ct-form-card"><p class="ct-form-kicker">${icon('spark')}Tu próximo paso</p><h2>Empecemos por<br>una conversación.</h2><p>Déjanos tu consulta. Nuestro equipo te orientará sobre clases, experiencias y procesos personalizados.</p>
        <form data-contact-form id="contact-form"><div class="ct-fields"><label>Tu nombre <span>*</span><input name="name" autocomplete="name" maxlength="120" placeholder="Nombre y apellido" required></label><label>Correo electrónico <span>*</span><input name="email" type="email" autocomplete="email" maxlength="254" placeholder="Tu correo electrónico" required></label><label>Teléfono <small>Opcional</small><input name="phone" type="tel" autocomplete="tel" maxlength="40" placeholder="Tu número de contacto"></label><label>¿Qué te interesa?<select name="topic">${contactTopics.map(topic=>`<option>${topic}</option>`).join('')}</select></label><label class="ct-fields__wide">Tu mensaje <span>*</span><textarea name="message" rows="4" maxlength="2000" placeholder="Cuéntanos cómo podemos ayudarte." required></textarea></label></div>
          <label class="ct-consent"><input type="checkbox" name="consent" required><span>Autorizo el tratamiento de mis datos para atender esta consulta, según la <a href="/privacidad#solicitudes-empresariales" target="_blank" rel="noopener noreferrer">política de privacidad de Moksha</a>.</span></label>
          <button class="ct-button" type="submit">Continuar por WhatsApp <span aria-hidden="true">↗</span></button><p class="ct-form-note">Revisa y envía tu mensaje en WhatsApp. Este formulario no te suscribe a publicidad.</p><p class="ct-status" data-contact-status role="status" aria-live="polite"></p>
          <noscript><p><a href="${whatsapp}" target="_blank" rel="noopener noreferrer">Abrir WhatsApp para hacer mi consulta ↗</a></p></noscript>
        </form>
      </div>
    </div></section>
    <section class="ct-location" aria-labelledby="contact-location-title"><div class="container"><div class="ct-location-heading"><p class="ct-kicker">${icon('pin')}Nuestra ubicación</p><h2 id="contact-location-title">Nos encontramos<br><em>en Villavicencio.</em></h2><p>Un espacio para practicar, compartir y vivir tu próxima experiencia de bienestar.</p></div><div class="ct-map"><iframe title="Mapa de Villavicencio, Meta, Colombia" src="https://maps.google.com/maps?q=Villavicencio%2C%20Meta%2C%20Colombia&amp;z=13&amp;output=embed" width="1200" height="380" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe></div><div class="ct-location-footer"><div><strong>Moksha Universal</strong><p>Calle 18 #41-32 · Villavicencio, Meta</p></div><a class="ct-button" href="${directions}" target="_blank" rel="noopener noreferrer">Ver ubicación en Google Maps <span aria-hidden="true">↗</span></a></div></div></section>
  </div>`;
}
