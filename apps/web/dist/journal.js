const menus = document.querySelectorAll('.j-header details');
for (const menu of menus) {
  menu.addEventListener('toggle', () => {
    if (!menu.open) return;
    for (const other of menus) if (other !== menu) other.open = false;
    menu.querySelector('input')?.focus();
  });
  menu.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) menu.open = false;
  });
}

const form = document.querySelector('[data-journal-filters]');
if (form) {
  const archive = document.querySelector('#lecturas');
  const cards = [...archive.querySelectorAll('.j-card')];
  const count = archive.querySelector('[data-journal-count]');
  const heading = archive.querySelector('[data-journal-heading]');
  const normalize = value => value.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLocaleLowerCase('es');
  const keywords = cards.map(card => normalize(card.textContent + ' ' + card.dataset.keywords));
  const params = new URLSearchParams(location.search);
  form.elements.query.value = params.get('query') || '';
  form.elements.format.value = params.get('format') || '';

  function filter() {
    const query = normalize(form.elements.query.value.trim());
    const format = form.elements.format.value;
    const searching = Boolean(query || format);
    let visible = 0;
    cards.forEach((card,index) => {
      // La lectura de portada también debe aparecer en las búsquedas.
      card.hidden = (!searching && index === 0) || !keywords[index].includes(query) ||
        Boolean(format && card.dataset.format !== format);
      if (!card.hidden) visible++;
    });
    archive.hidden = cards.length === 1 && !searching;
    heading.textContent = searching ? 'Resultados' : 'Últimas lecturas';
    count.textContent = !searching ? '' : visible ? visible + (visible === 1 ? ' lectura' : ' lecturas') :
      'No encontramos lecturas. Prueba con otro tema o formato.';
  }
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('input', () => {
    filter();
    const url = new URL(location.href);
    for (const [key, value] of new FormData(form)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    history.replaceState(null, '', url);
  });
  filter();
}

const reading = document.querySelector('.j-reading');
if (reading) {
  const index = document.querySelector('.j-index');
  if (index) {
    const compact = matchMedia('(max-width: 900px)');
    const adaptIndex = () => { index.open = !compact.matches; };
    compact.addEventListener('change', adaptIndex);
    adaptIndex();
  }
  const bar = document.querySelector('.j-progress');
  const links = [...document.querySelectorAll('.j-index a')];
  const sections = links.map(link => document.getElementById(link.hash.slice(1)));
  let frame;
  function measure() {
    frame = null;
    const end = reading.getBoundingClientRect().bottom + window.scrollY - window.innerHeight;
    const fraction = Math.max(0, Math.min(1, window.scrollY / Math.max(1,end)));
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
    const current = atEnd ? sections.length - 1 : sections.findLastIndex(node => node?.getBoundingClientRect().top <= 85);
    bar.style.transform = 'scaleX(' + fraction + ')';
    links.forEach((link,i) => {
      if (i === Math.max(0,current)) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(measure);
  }
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  new ResizeObserver(schedule).observe(reading);
  measure();
}

const copy=document.querySelector('[data-journal-copy]');
if(copy){
  const status=document.querySelector('[data-journal-copy-status]');
  copy.addEventListener('click',async()=>{
    try{
      await navigator.clipboard.writeText(location.origin + location.pathname);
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
      if(navigator.share){await navigator.share({title:document.title,url:location.origin + location.pathname});}
      else{await navigator.clipboard.writeText(location.origin + location.pathname);status.textContent='Enlace copiado para compartir';}
    }catch(error){
      if(error.name!=='AbortError')status.textContent='Copia la dirección desde el navegador';
    }
  });
}

document.addEventListener('click',e=>{const button=e.target.closest('[data-editorial-youtube]');if(!button)return;const frame=document.createElement('iframe');frame.src='https://www.youtube-nocookie.com/embed/'+button.dataset.editorialYoutube+'?autoplay=1';frame.title='Video del artículo';frame.allow='autoplay; fullscreen';frame.allowFullscreen=true;button.replaceWith(frame);});
