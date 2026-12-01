const form=document.querySelector('[data-journal-filters]');
if(form){
  const cards=[...document.querySelectorAll('[data-journal-results] .j-card')];
  const count=document.querySelector('[data-journal-count]');
  const empty=document.querySelector('[data-journal-empty]');
  const normalize=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es');
  const update=()=>{
    const query=normalize(form.elements.query.value.trim());
    const topic=form.elements.topic.value;
    const format=form.elements.format.value;
    let visible=0;
    for(const card of cards){
      const match=(!query||normalize(card.textContent).includes(query))&&(!topic||card.dataset.topic===topic)&&(!format||card.dataset.format===format);
      card.hidden=!match;
      if(match)visible++;
    }
    count.textContent=`${visible} ${visible===1?'lectura':'lecturas'} de muestra`;
    empty.hidden=visible!==0;
  };
  form.addEventListener('input',update);
  form.addEventListener('change',update);
}

const copy=document.querySelector('[data-journal-copy]');
if(copy){
  const status=document.querySelector('[data-journal-copy-status]');
  copy.addEventListener('click',async()=>{
    try{
      await navigator.clipboard.writeText(location.href);
      status.textContent='Enlace copiado';
    }catch{
      status.textContent='Copia la dirección desde el navegador';
    }
  });
}

const share=document.querySelector('[data-journal-share]');
if(share){
  const status=document.querySelector('[data-journal-copy-status]');
  share.addEventListener('click',async()=>{
    try{
      if(navigator.share){await navigator.share({title:document.title,url:location.href});}
      else{await navigator.clipboard.writeText(location.href);status.textContent='Enlace copiado para compartir';}
    }catch(error){
      if(error.name!=='AbortError')status.textContent='Copia la dirección desde el navegador';
    }
  });
}

document.addEventListener('click',e=>{const button=e.target.closest('[data-editorial-youtube]');if(!button)return;const frame=document.createElement('iframe');frame.src='https://www.youtube-nocookie.com/embed/'+button.dataset.editorialYoutube+'?autoplay=1';frame.title='Video del artículo';frame.allow='autoplay; fullscreen';frame.allowFullscreen=true;button.replaceWith(frame);});
