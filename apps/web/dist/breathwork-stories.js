import {mokshaTestimonials} from './data/testimonials.js';

const safe=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

export function breathworkStoriesView(){
  const cards=mokshaTestimonials.map(item=>`<article class="bw-story-sample">
    <div class="bw-story-sample__profile"><img src="${safe(item.avatar)}" alt="" width="46" height="46" loading="lazy"><div><a class="bw-story-handle" href="${safe(item.profileUrl)}" target="_blank" rel="noopener noreferrer nofollow">${safe(item.attribution)}</a><span>${item.kind==='reply'?'Respuesta en Instagram':'Comentario en Instagram'}</span></div></div>
    <blockquote>${safe(item.text)}</blockquote>
    <div class="bw-story-card-actions"><button type="button" data-bw-story-open="${safe(item.id)}" aria-haspopup="dialog" aria-controls="bw-story-reader">Leer completo</button><a class="bw-story-source" href="${safe(item.sourceUrl)}" target="_blank" rel="noopener noreferrer nofollow">Ver publicación <span aria-hidden="true">↗</span></a></div>
  </article>`).join('');
  return `<aside class="bw-stories" data-bw-stories aria-labelledby="bw-stories-title">
    <div class="bw-stories__header"><h3 id="bw-stories-title">Historias de transformación</h3></div>
    <p class="bw-stories__context">Experiencias compartidas por personas que han participado en diferentes procesos de Moksha. Cada historia y experiencia es única.</p>
    <div class="bw-stories__viewport" id="bw-stories-list" tabindex="0" role="region" aria-label="Testimonios de la comunidad Moksha, desplazamiento vertical">
      <div class="bw-stories__group" data-bw-stories-group>${cards}</div>
      <div class="bw-stories__group" aria-hidden="true">${cards.replaceAll('<a ','<a tabindex="-1" ').replaceAll('<button ','<button tabindex="-1" ')}</div>
    </div>
    <div class="bw-stories__navigation">
      <button type="button" data-bw-stories-prev aria-label="Testimonio anterior" aria-controls="bw-stories-list">←</button>
      <span aria-live="polite"><b data-bw-stories-current>01</b> / ${mokshaTestimonials.length}</span>
      <button type="button" data-bw-stories-next aria-label="Siguiente testimonio" aria-controls="bw-stories-list">→</button>
    </div>
    <dialog class="bw-level-dates bw-story-reader" id="bw-story-reader" data-bw-story-reader aria-labelledby="bw-story-reader-title">
      <div class="bw-level-dates__header"><button class="bw-level-dates__back" type="button" data-bw-story-close autofocus><span aria-hidden="true">←</span> Volver a testimonios</button></div>
      <div class="bw-story-reader__content"><h2 id="bw-story-reader-title">Su experiencia en Moksha.</h2><div class="bw-story-sample__profile"><img data-story-avatar alt="" width="46" height="46"><div><a class="bw-story-handle" data-story-profile target="_blank" rel="noopener noreferrer nofollow"></a><span data-story-kind></span></div></div><blockquote data-story-text></blockquote><a class="bw-story-source" data-story-source target="_blank" rel="noopener noreferrer nofollow">Ver publicación original en Instagram <span aria-hidden="true">↗</span></a></div>
    </dialog>
  </aside>`;
}

export function mountBreathworkStories(section){
  const viewport=section.querySelector('.bw-stories__viewport');
  const group=section.querySelector('[data-bw-stories-group]');
  const cards=[...group.children];
  // Mezcla una sola vez al cargar y repite el mismo orden en la copia del bucle.
  for(let index=cards.length-1;index>0;index--){
    const randomIndex=Math.floor(Math.random()*(index+1));
    [cards[index],cards[randomIndex]]=[cards[randomIndex],cards[index]];
  }
  group.replaceChildren(...cards);
  const loopGroup=group.nextElementSibling;
  loopGroup.replaceChildren(...cards.map(card=>{
    const clone=card.cloneNode(true);
    clone.querySelectorAll('a,button').forEach(control=>control.tabIndex=-1);
    return clone;
  }));
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const mobile=matchMedia('(max-width:820px)');
  const current=section.querySelector('[data-bw-stories-current]');
  const reader=section.querySelector('[data-bw-story-reader]');
  let readerTrigger;
  let visible=false,hovered=false,focused=false,dragging=false;
  let frame=0,previous=0,position=0,manualUntil=0,lastWidth=0;
  const distance=()=>mobile.matches?group.getBoundingClientRect().width:group.offsetHeight;
  const coordinate=()=>mobile.matches?viewport.scrollLeft:viewport.scrollTop;
  const updateIndex=()=>{
    if(!mobile.matches)return;
    const step=cards[1].offsetLeft-cards[0].offsetLeft;
    const length=distance();
    const index=step&&length?Math.round(((viewport.scrollLeft%length)+length)%length/step)%cards.length:0;
    current.textContent=String(index+1).padStart(2,'0');
  };
  const running=()=>visible&&!reader.open&&!reducedMotion.matches&&!hovered&&!focused&&!dragging&&!document.hidden;
  const advance=now=>{
    frame=0;
    if(!running())return;
    const elapsed=previous?Math.min(now-previous,64):0;
    previous=now;
    const length=distance();
    if(now<manualUntil)position=coordinate();
    else if(length){
      // Un avance continuo muestra las siguientes tarjetas hacia la izquierda.
      position=(position+elapsed*(mobile.matches ? .032 : .024))%length;
      if(mobile.matches)viewport.scrollLeft=position;
      else viewport.scrollTop=position;
    }
    frame=requestAnimationFrame(advance);
  };
  const update=()=>{
    if(running()&&!frame){position=coordinate();previous=0;frame=requestAnimationFrame(advance);}
    else if(!running()&&frame){cancelAnimationFrame(frame);frame=0;}
  };
  const showRelative=direction=>{
    const step=cards[1].offsetLeft-cards[0].offsetLeft;
    const length=distance();
    const value=Math.round(viewport.scrollLeft/step)*step+direction*step;
    manualUntil=performance.now()+1200;
    viewport.scrollTo({left:((value%length)+length)%length,behavior:reducedMotion.matches?'instant':'smooth'});
  };
  section.addEventListener('click',event=>{
    const button=event.target.closest('[data-bw-story-open]');
    if(!button)return;
    const item=mokshaTestimonials.find(item=>item.id===button.dataset.bwStoryOpen);
    if(!item)return;
    readerTrigger=button.closest('[aria-hidden="true"]')?viewport:button;
    reader.querySelector('[data-story-avatar]').src=item.avatar;
    const profile=reader.querySelector('[data-story-profile]');
    profile.href=item.profileUrl;profile.textContent=item.attribution;
    reader.querySelector('[data-story-kind]').textContent=item.kind==='reply'?'Respuesta en Instagram':'Comentario en Instagram';
    reader.querySelector('[data-story-text]').textContent=item.text;
    reader.querySelector('[data-story-source]').href=item.sourceUrl;
    reader.showModal();reader.scrollTop=0;
    document.documentElement.classList.add('bw-story-reader-open');
    update();
  });
  reader.querySelector('[data-bw-story-close]').addEventListener('click',()=>reader.close());
  reader.addEventListener('click',event=>{
    if(event.target!==reader)return;
    const rect=reader.getBoundingClientRect();
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)reader.close();
  });
  reader.addEventListener('close',()=>{
    document.documentElement.classList.remove('bw-story-reader-open');
    readerTrigger?.focus({preventScroll:true});
    manualUntil=performance.now()+1200;update();
  });
  reader.addEventListener('keydown',event=>{
    if(event.key!=='Tab')return;
    const controls=[...reader.querySelectorAll('button,a[href]')];
    if(event.shiftKey&&document.activeElement===controls[0]){event.preventDefault();controls.at(-1).focus();}
    else if(!event.shiftKey&&document.activeElement===controls.at(-1)){event.preventDefault();controls[0].focus();}
  });
  viewport.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse'){hovered=true;update();}});
  viewport.addEventListener('pointerleave',()=>{hovered=false;update();});
  const updateFocus=()=>{focused=viewport.matches(':focus-visible')||Boolean(viewport.querySelector(':focus-visible'));update();};
  viewport.addEventListener('focusin',updateFocus);
  viewport.addEventListener('focusout',()=>queueMicrotask(updateFocus));
  viewport.addEventListener('pointerdown',()=>{dragging=true;focused=false;update();});
  const release=()=>{if(dragging){dragging=false;manualUntil=performance.now()+1200;update();}};
  window.addEventListener('pointerup',release);
  window.addEventListener('pointercancel',release);
  viewport.addEventListener('wheel',()=>{manualUntil=performance.now()+1200;},{passive:true});
  viewport.addEventListener('scroll',updateIndex,{passive:true});
  viewport.addEventListener('keydown',event=>{
    if(!mobile.matches||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    event.preventDefault();
    if(event.key==='Home'||event.key==='End'){
      const step=cards[1].offsetLeft-cards[0].offsetLeft;
      viewport.scrollLeft=event.key==='Home'?0:step*(cards.length-1);
    }else showRelative(event.key==='ArrowRight'?1:-1);
  });
  section.querySelector('[data-bw-stories-prev]').addEventListener('click',()=>showRelative(-1));
  section.querySelector('[data-bw-stories-next]').addEventListener('click',()=>showRelative(1));
  document.addEventListener('visibilitychange',update);
  reducedMotion.addEventListener('change',update);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update();}).observe(section);
  const updateLayout=()=>{
    lastWidth=viewport.clientWidth;
    const cardWidth=Math.max(220,lastWidth-28);
    viewport.style.setProperty('--bw-story-card-width',cardWidth+'px');
    viewport.style.setProperty('--bw-story-group-width',((cardWidth+14)*cards.length)+'px');
    viewport.scrollTop=0;
    position=0;
    viewport.scrollLeft=position;
    viewport.setAttribute('aria-label',mobile.matches?'Testimonios de la comunidad Moksha, desplazamiento horizontal continuo':'Testimonios de la comunidad Moksha, desplazamiento vertical continuo');
    previous=0;
    updateIndex();
    update();
  };
  new ResizeObserver(()=>{if(viewport.clientWidth!==lastWidth)updateLayout();}).observe(viewport);
  mobile.addEventListener('change',updateLayout);
  updateLayout();
}
