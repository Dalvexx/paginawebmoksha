import {initMeditaStory} from './medita-story.js';
import {meditaCountries} from './medita-countries.js';
const page=document.querySelector('.mc-page');
if(page){
 const $=(s,root=document)=>root.querySelector(s),$$=(s,root=document)=>[...root.querySelectorAll(s)];
 // A local, data-free event hook. No external analytics, cookies or personal data are sent.
 const events=new Set(['medita_page_view','waitlist_form_started','waitlist_signup_success','waitlist_signup_error','optional_details_opened','optional_details_completed','optional_details_skipped','paypal_support_clicked','youtube_clicked','spotify_clicked']);
 const track=name=>{if(events.has(name))document.dispatchEvent(new CustomEvent('medita:analytics',{detail:{event:name}}));};
 track('medita_page_view');
 initMeditaStory();
 const faqItems=$$('.mc-faq .mc-accordion details');
 const faqMotion=matchMedia('(prefers-reduced-motion: reduce)'),faqStates=new WeakMap();
 function animateFaq(item,expand){
  const state=faqStates.get(item);if(state.wanted===expand&&!state.animation)return;
  const start=item.getBoundingClientRect().height;
  state.animation?.cancel();state.animation=null;state.wanted=expand;
  if(faqMotion.matches||!item.animate){item.open=expand;return;}
  item.open=true;
  const summary=item.querySelector('summary');
  const end=expand?item.getBoundingClientRect().height:summary.getBoundingClientRect().height+2;
  // Reversals begin at the current painted height, including rapid clicks mid-animation.
  const animation=item.animate([{height:start+'px'},{height:end+'px'}],{duration:600,easing:'cubic-bezier(.4,0,.2,1)',fill:'both'});
  state.animation=animation;
  animation.onfinish=()=>{if(state.animation!==animation)return;item.open=state.wanted;animation.cancel();state.animation=null;};
 }
 faqItems.forEach(item=>{
  faqStates.set(item,{wanted:item.open,animation:null});
  item.querySelector('summary').addEventListener('click',event=>{
   event.preventDefault();const expand=!faqStates.get(item).wanted;
   if(expand)faqItems.forEach(other=>{if(other!==item&&faqStates.get(other).wanted)animateFaq(other,false);});
   animateFaq(item,expand);
  });
 });
 const testimonials=$('.mc-testimonial-track');
 if(testimonials){
  const carousel=testimonials.closest('.mc-testimonial-carousel'),cards=[...testimonials.children],count=cards.length;
  const previous=$('[data-testimonial-prev]'),next=$('[data-testimonial-next]'),position=$('.mc-testimonial-position');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0,lastTime=0,offset=0,visible=false,touching=false,manualUntil=0;
  // Copies are visually identical at the wrap point and excluded from accessibility navigation.
  for(const card of cards.slice(0,3)){const copy=card.cloneNode(true);copy.setAttribute('aria-hidden','true');copy.inert=true;copy.dataset.carouselCopy='';testimonials.append(copy);}
  const cycle=()=>testimonials.children[count].offsetLeft-cards[0].offsetLeft;
  const current=()=>Math.round(testimonials.scrollLeft/(cards[1]?.offsetLeft-cards[0].offsetLeft||1));
  const feedback=()=>{position.textContent=(current()%count+1)+' / '+count;};
  const canRun=()=>visible&&!document.hidden&&!touching&&!reduced.matches&&count>1;
  function tick(time){
   frame=0;if(!canRun()){lastTime=0;return;}
   const elapsed=lastTime?Math.min(48,time-lastTime):0;lastTime=time;
   const width=cycle();
   if(time<manualUntil)offset=testimonials.scrollLeft;
   else{
    offset+=elapsed*.028;
    if(width>0)offset=((offset%width)+width)%width;
    testimonials.scrollTo({left:offset,behavior:'instant'});
   }
   feedback();frame=requestAnimationFrame(tick);
  }
  const schedule=()=>{
   cancelAnimationFrame(frame);frame=0;lastTime=0;offset=testimonials.scrollLeft;
   position.setAttribute('aria-live','off');
   if(canRun())frame=requestAnimationFrame(tick);
  };
  const move=direction=>{
   const index=current()%count,target=(index+direction+count)%count;
   manualUntil=performance.now()+700;
   testimonials.scrollTo({left:cards[target].offsetLeft-cards[0].offsetLeft,behavior:reduced.matches?'instant':'smooth'});
   schedule();
  };
  previous.addEventListener('click',()=>move(-1));next.addEventListener('click',()=>move(1));
  testimonials.addEventListener('scroll',()=>{if(!frame)offset=testimonials.scrollLeft;feedback();},{passive:true});
  testimonials.addEventListener('touchstart',()=>{touching=true;schedule();},{passive:true});
  testimonials.addEventListener('touchend',()=>{touching=false;manualUntil=performance.now()+900;schedule();},{passive:true});
  testimonials.addEventListener('touchcancel',()=>{touching=false;schedule();},{passive:true});
  testimonials.addEventListener('wheel',()=>{manualUntil=performance.now()+900;},{passive:true});
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;schedule();},{threshold:.15}).observe(testimonials);
  document.addEventListener('visibilitychange',schedule);
  reduced.addEventListener('change',schedule);addEventListener('resize',()=>{feedback();schedule();},{passive:true});feedback();
 }

 let scrollFrame=0;
 const stopScroll=()=>{cancelAnimationFrame(scrollFrame);scrollFrame=0;};
 addEventListener('wheel',stopScroll,{passive:true});addEventListener('touchstart',stopScroll,{passive:true});addEventListener('keydown',e=>{if(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End','Escape'].includes(e.key))stopScroll();});
 document.addEventListener('click',e=>{
  const a=e.target.closest('a[href]');if(!a||a.closest('#site-menu')||a.hasAttribute('download')||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target)return;
  const url=new URL(a.href,location.href);if(url.origin!==location.origin||url.pathname!==location.pathname||url.search!==location.search||!url.hash)return;
  let target;try{target=document.getElementById(decodeURIComponent(url.hash.slice(1)));}catch{return;}if(!target)return;
  e.preventDefault();e.stopImmediatePropagation();stopScroll();
  const start=scrollY,top=Math.max(0,Math.min(target.getBoundingClientRect().top+start-110,document.documentElement.scrollHeight-innerHeight)),distance=top-start;
  history.pushState(null,'',url.pathname+url.search+url.hash);
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){scrollTo({top,behavior:'instant'});return;}
  const began=performance.now(),duration=Math.min(1900,Math.max(950,Math.abs(distance)*.22));
  const tick=now=>{const t=Math.min(1,(now-began)/duration),ease=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;scrollTo({top:start+distance*ease,behavior:'instant'});if(t<1)scrollFrame=requestAnimationFrame(tick);else scrollFrame=0;};scrollFrame=requestAnimationFrame(tick);
 },true);

 const dialog=$('#mc-registration'),optional=$('[data-mc-optional]'),confirmation=$('[data-mc-confirmation]'),details=$('[data-mc-details]');let registrationToken='',lastTrigger=null,pending=false,registeredEmail='',reviewPayload=null;
 const setBusy=(form,busy)=>{form.setAttribute('aria-busy',String(busy));$$('button,input,select',form).forEach(e=>e.disabled=busy);};
 const message=(form,text,error=false)=>{const el=$('.mc-form-status',form);el.textContent=text;el.toggleAttribute('data-error',error);};
 async function send(body){const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),15000);try{const response=await fetch('/api/medita-waitlist',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:controller.signal});let result;try{result=await response.json();}catch{throw Error('No pudimos confirmar el guardado. Inténtalo nuevamente.');}if(!response.ok)throw Error(result.error||'No pudimos guardar tu registro. Inténtalo nuevamente.');return result;}catch(e){if(e.name==='AbortError'||e instanceof TypeError)throw Error('No pudimos conectar. Revisa tu conexión y vuelve a intentar.');throw e;}finally{clearTimeout(timer);}}
 const review=$('[data-mc-review]');
 const emailPanel=$('[data-mc-email]'),downloads=$$('[data-mc-download]');
 downloads.forEach(download=>download.addEventListener('click',()=>{if(pending)return;lastTrigger=download;registrationToken='';review.hidden=true;emailPanel.hidden=false;optional.hidden=true;confirmation.hidden=true;dialog.setAttribute('aria-labelledby','mc-email-dialog-title');dialog.showModal();$('input[name=email]',emailPanel).focus();}));
 function confirm(name='',existing=false){review.hidden=true;emailPanel.hidden=true;optional.hidden=true;confirmation.hidden=false;$('[data-mc-thanks]').textContent=name?'Gracias por estar aquí, '+name+'.':'Gracias por estar aquí.';$('[data-mc-existing]').hidden=!existing;dialog.setAttribute('aria-labelledby','mc-thanks');$('[data-mc-thanks]').id='mc-thanks';if(!dialog.open)dialog.showModal();$('[data-mc-close]',confirmation).focus();registrationToken='';}
 function close(){if(pending)return;dialog.close();registrationToken='';if(!optional.hidden)track('optional_details_skipped');lastTrigger?.focus();}
 $$('[data-mc-close]').forEach(button=>button.addEventListener('click',close));
 dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}});
 $('[data-mc-skip]').addEventListener('click',()=>{if(pending)return;track('optional_details_skipped');showReview(true);});
 const initialDetailsMessage=$('[data-mc-details-message]').textContent;
 function openDetails(result){
  review.hidden=true;emailPanel.hidden=true;
  const missing=result.missing||{name:true,phone:true},existing=result.status==='existing';registrationToken=result.token;details.reset();message(details,'');fillCountries();country.value='CO';
  $('[data-mc-name-field]').hidden=!missing.name;$('[data-mc-phone-fields]').hidden=!missing.phone;$('[data-mc-phone-consent]').hidden=!missing.phone;
  $('[data-mc-details-message]').textContent=existing?'Tu correo ya está registrado en la lista de espera de Medita con Moksha. '+(missing.name&&missing.phone?'Nos faltan tu nombre y tu celular.':missing.name?'Nos falta tu nombre.':'Nos falta tu celular.')+' Si lo deseas, puedes completar '+(missing.name&&missing.phone?'estos datos':'este dato')+' ahora.':initialDetailsMessage;
  $('[data-mc-skip]').textContent=existing?'Prefiero completar después':'Prefiero continuar solo con mi correo';optional.hidden=false;confirmation.hidden=true;dialog.setAttribute('aria-labelledby','mc-dialog-title');if(!dialog.open)dialog.showModal();track('optional_details_opened');$(missing.name?'input[name=name]':'input[name=phone]',details).focus();
 }
 const display=new Intl.DisplayNames(['es'],{type:'region'});
 const flag=iso=>[...iso].map(c=>String.fromCodePoint(c.charCodeAt(0)+127397)).join('');
 const countries=meditaCountries.map(c=>({...c,name:display.of(c.iso)})).sort((a,b)=>a.name.localeCompare(b.name,'es'));
 const country=$('select[name=country]',details),search=$('input[name=countrySearch]',details);
 function fillCountries(query=''){const selected=country.value||'CO',clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();const visible=countries.filter(c=>clean(c.name+' '+c.iso+' '+c.dial).includes(clean(query)));country.replaceChildren(...visible.map(c=>new Option(flag(c.iso)+' '+c.name+' '+c.dial,c.iso)));if(visible.some(c=>c.iso===selected))country.value=selected;}
 fillCountries();country.value='CO';search.addEventListener('input',()=>fillCountries(search.value));
 $$('[data-mc-signup]').forEach(form=>{
  let started=false;form.addEventListener('focusin',()=>{if(!started){started=true;track('waitlist_form_started');}});
  form.addEventListener('submit',async e=>{e.preventDefault();if(pending||!form.reportValidity())return;if(form.dataset.source!=='header')lastTrigger=$('button[type=submit]',form);pending=true;setBusy(form,true);message(form,'Guardando tu correo…');
   try{const params=new URLSearchParams(location.search),ref=document.referrer;let referrer='';try{referrer=ref?new URL(ref).origin:'';}catch{}const result=await send({email:form.elements.email.value,email_consent:form.elements.email_consent.checked,website:form.elements.website.value,source:form.dataset.source,referrer,...Object.fromEntries(['utm_source','utm_medium','utm_campaign','utm_content','utm_term'].map(k=>[k,(params.get(k)||'').slice(0,150)]))});
    if(!['created','existing'].includes(result.status)||(result.status==='created'&&!result.token))throw Error('No pudimos confirmar el guardado. Inténtalo nuevamente.');
    message(form,result.status==='existing'?'Tu correo ya forma parte de la lista de espera.':'Tu correo quedó guardado. ¡Gracias por ser parte!');track('waitlist_signup_success');
    registeredEmail=form.elements.email.value.trim();
    if(result.token){openDetails(result);}else{confirm('',true);}
   }catch(error){message(form,error.message,true);track('waitlist_signup_error');}
   finally{pending=false;setBusy(form,false);}
  });
 });
 details.addEventListener('submit',async e=>{e.preventDefault();if(pending||!details.reportValidity())return;const phone=details.elements.phone.value.trim(),selected=countries.find(c=>c.iso===country.value);if(phone&&!details.elements.whatsapp_consent.checked){message(details,'Autoriza las comunicaciones por WhatsApp o deja el teléfono vacío.',true);details.elements.whatsapp_consent.focus();return;}if(phone&&!selected){message(details,'Selecciona tu país e indicativo.',true);return;}showReview(false);
 });
 function showReview(skip){
  const selected=countries.find(c=>c.iso===country.value);
  reviewPayload={action:'details',token:registrationToken,name:skip?'':details.elements.name.value.trim(),country:selected?.iso||'',phone_country_code:selected?.dial||'',phone:skip?'':details.elements.phone.value.trim(),whatsapp_consent:!skip&&details.elements.whatsapp_consent.checked};
  $('[data-mc-review-email]').textContent=registeredEmail;
  $('[data-mc-review-name]').textContent=$('[data-mc-name-field]').hidden?'Ya guardado':reviewPayload.name||'No indicado (opcional)';
  $('[data-mc-review-phone]').textContent=$('[data-mc-phone-fields]').hidden?'Ya guardado':reviewPayload.phone?(selected?.dial||'')+' '+reviewPayload.phone:'No indicado (opcional)';
  optional.hidden=true;review.hidden=false;message(review,'');dialog.setAttribute('aria-labelledby','mc-review-title');$('#mc-review-title').focus();dialog.scrollTop=0;
 }
 $('[data-mc-edit-details]').addEventListener('click',()=>{if(pending)return;review.hidden=true;optional.hidden=false;dialog.setAttribute('aria-labelledby','mc-dialog-title');$(!$('[data-mc-name-field]').hidden?'input[name=name]':'input[name=phone]',details).focus();});
 $('[data-mc-confirm-details]').addEventListener('click',async()=>{
  if(pending||!reviewPayload)return;pending=true;setBusy(review,true);message(review,'Guardando tus datos…');
  try{const result=await send(reviewPayload);if(result.status!=='completed')throw Error('No pudimos confirmar tus datos.');track('optional_details_completed');confirm(result.name||'');}
  catch(error){message(review,error.message+' Tu correo permanece guardado. Puedes editar tus datos y volver a intentarlo.',true);}
  finally{pending=false;setBusy(review,false);}
 });

 $$('[data-mc-event]').forEach(a=>a.addEventListener('click',()=>track(a.dataset.mcEvent)));
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&'IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('is-visible');observer.unobserve(e.target);}}),{threshold:.08});document.documentElement.classList.add('mc-motion');$$('[data-mc-reveal]').forEach(el=>observer.observe(el));}
}
