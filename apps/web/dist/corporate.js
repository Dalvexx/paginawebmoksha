import {whatsappHref} from './weekly-booking.js';

export function corporateProposalMessage(data){
  const value=key=>String(data.get(key)||'').trim();
  const interests=data.getAll('interests').map(item=>String(item).trim()).filter(Boolean);
  return [
    'Hola, equipo Moksha. Quiero solicitar una propuesta de bienestar para mi organización.',
    '',
    `Empresa: ${value('company')}`,
    `Actividad: ${value('industry')||'Por definir'}`,
    `Nombre de contacto: ${value('contact')}`,
    `Cargo: ${value('role')||'Por definir'}`,
    `Participantes aproximados: ${value('participants')||'Por definir'}`,
    `Ciudad: ${value('city')}`,
    `Fecha aproximada: ${value('date')||'Por definir'}`,
    `Presupuesto estimado: ${value('budget')||'Por definir'}`,
    `Formato: ${value('format')||'Quisiera asesoría para elegir'}`,
    `Experiencias de interés: ${interests.length?interests.join(', '):'Quisiera asesoría para elegir'}`,
    '',
    `Objetivo del encuentro: ${value('goal')}`,
    '',
    'Autorizo el tratamiento de mis datos para atender esta solicitud, según la política de privacidad de Moksha.'
  ].join('\n');
}

if(typeof document!=='undefined'){
  const page=document.querySelector('.corporate-page');
  if(page){
    const form=page.querySelector('[data-corporate-form]');
    const status=form.querySelector('[data-cp-status]');
    // Una selección de herramienta acompaña a la persona hasta la solicitud.
    page.querySelectorAll('[data-cp-select]').forEach(link=>link.addEventListener('click',()=>{
      const input=form.querySelector(`[data-cp-interest="${link.dataset.cpSelect}"]`);
      if(input)input.checked=true;
    }));
    page.querySelectorAll('[data-cp-format]').forEach(link=>link.addEventListener('click',()=>{
      let input=form.querySelector('[name="format"]');
      if(!input){input=document.createElement('input');input.type='hidden';input.name='format';form.append(input);}
      input.value=link.dataset.cpFormat;
      status.textContent=`Formato seleccionado: ${input.value}.`;
    }));
    form.addEventListener('submit',event=>{
      event.preventDefault();
      // Los espacios por sí solos no constituyen un nombre, una ciudad o un objetivo.
      for(const input of form.querySelectorAll('[required]:not([type="checkbox"])')){
        input.setCustomValidity(input.value.trim()?'':'Completa este campo para preparar tu propuesta.');
      }
      if(!form.reportValidity())return;
      const href=whatsappHref(corporateProposalMessage(new FormData(form)));
      window.open(href,'_blank','noopener,noreferrer');
      status.replaceChildren('Tu solicitud está preparada. Revísala y envíala en WhatsApp. ');
      const retry=document.createElement('a');retry.href=href;retry.target='_blank';retry.rel='noopener noreferrer';retry.textContent='Abrir WhatsApp';status.append(retry);
    });
    form.querySelectorAll('input,textarea').forEach(input=>input.addEventListener('input',()=>input.setCustomValidity('')));

    const track=page.querySelector('[data-cp-track]');
    const prev=page.querySelector('[data-cp-prev]'),next=page.querySelector('[data-cp-next]');
    const updateButtons=()=>{prev.disabled=track.scrollLeft<3;next.disabled=track.scrollLeft+track.clientWidth>=track.scrollWidth-3;};
    for(const [button,direction] of [[prev,-1],[next,1]])button.addEventListener('click',()=>{
      const step=track.children[1].offsetLeft-track.children[0].offsetLeft;
      track.scrollBy({left:direction*step,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    });
    track.addEventListener('scroll',updateButtons,{passive:true});
    new ResizeObserver(updateButtons).observe(track);updateButtons();

    const sticky=page.querySelector('.cp-mobile-cta');
    let heroVisible=true,proposalVisible=false;
    const updateSticky=()=>{const active=!heroVisible&&!proposalVisible;sticky.classList.toggle('is-active',active);sticky.inert=!active;};
    updateSticky();
    new IntersectionObserver(([entry])=>{heroVisible=entry.isIntersecting;updateSticky();}).observe(page.querySelector('.cp-hero'));
    new IntersectionObserver(([entry])=>{proposalVisible=entry.isIntersecting;updateSticky();}).observe(page.querySelector('.cp-proposal'));
  }
}
