import {whatsappHref} from './weekly-booking.js';

export function contactMessage(data){
  const value=key=>String(data.get(key)||'').trim();
  return [
    'Hola, equipo Moksha. Quisiera recibir orientación.',
    '',
    `Nombre: ${value('name')}`,
    `Correo: ${value('email')}`,
    `Teléfono: ${value('phone')||'No indicado'}`,
    `Interés: ${value('topic')||'Quiero orientación'}`,
    '',
    value('message'),
    '',
    'Autorizo el tratamiento de mis datos para atender esta consulta, según la política de privacidad de Moksha.'
  ].join('\n');
}

if(typeof document!=='undefined'){
  const form=document.querySelector('[data-contact-form]');
  if(form){
    form.addEventListener('submit',event=>{
      event.preventDefault();
      for(const input of form.querySelectorAll('[required]:not([type="checkbox"])'))input.setCustomValidity(input.value.trim()?'':'Completa este campo para preparar tu consulta.');
      if(!form.reportValidity())return;
      const href=whatsappHref(contactMessage(new FormData(form)));
      window.open(href,'_blank','noopener,noreferrer');
      const status=form.querySelector('[data-contact-status]');
      status.replaceChildren('Tu consulta está preparada. Revísala y envíala en WhatsApp. ');
      const link=document.createElement('a');link.href=href;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Abrir WhatsApp';status.append(link);
    });
    form.querySelectorAll('input,textarea').forEach(input=>input.addEventListener('input',()=>input.setCustomValidity('')));
  }
}
