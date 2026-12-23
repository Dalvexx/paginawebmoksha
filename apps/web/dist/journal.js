const header = document.querySelector('.j-header');
const stage = document.querySelector('.j-stage');
const motion = matchMedia('(prefers-reduced-motion: no-preference)');
if (header && stage) {
  let queued = false;
  function position() {
    queued = false;
    const scrolled = header.classList.contains('scrolled');
    header.classList.toggle('scrolled', scrolled ? window.scrollY > 24 : window.scrollY > 96);
    const resting = window.scrollY > stage.offsetHeight;
    stage.classList.toggle('resting', resting);
    if (!resting) stage.style.setProperty('--zoom', motion.matches ? 1 + Math.max(0, window.scrollY) * .00015 : 1);
  }
  function schedulePosition() {
    if (!queued) requestAnimationFrame(position);
    queued = true;
  }
  window.addEventListener('scroll',schedulePosition,{passive:true});
  window.addEventListener('resize',schedulePosition);
  motion.addEventListener('change',schedulePosition);
  position();
}

const controls = document.querySelector('.j-switch');
if (controls) {
  const slides = [...stage.querySelectorAll('.j-slide')];
  const indicators = controls.querySelectorAll('i');
  let active = 0;
  function change(direction) {
    const next = (active + direction + slides.length) % slides.length;
    slides[active].inert = true;
    slides[active].setAttribute('aria-hidden','true');
    indicators[active].classList.remove('current');
    slides[next].inert = false;
    slides[next].removeAttribute('aria-hidden');
    indicators[next].classList.add('current');
    active = next;
  }
  controls.hidden = false;
  const [previous,next] = controls.querySelectorAll('button');
  previous.addEventListener('click',()=>change(-1));
  next.addEventListener('click',()=>change(1));
  let start;
  stage.addEventListener('touchstart',e=>{
    start = e.touches.length === 1 ? e.touches[0] : null;
  },{passive:true});
  stage.addEventListener('touchend',e=>{
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 55 && Math.abs(dx) > 2 * Math.abs(dy)) change(dx < 0 ? 1 : -1);
    start = null;
  },{passive:true});
}

const activeTopic = document.querySelector('.j-topics [aria-current]');
if (activeTopic) {
  const rail = activeTopic.parentElement;
  rail.scrollLeft = activeTopic.offsetLeft - (rail.clientWidth - activeTopic.offsetWidth) / 2;
}

if (motion.matches && 'IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      reveal.unobserve(entry.target);
      entry.target.classList.add('entering');
    }
  });
  document.querySelectorAll('.j-card').forEach(card => reveal.observe(card));
}

const menus = document.querySelectorAll('.j-header details');
const menuStates = new WeakMap();
function showMenu(menu, open) {
  const panel = menu.querySelector('nav, form');
  const previous = menuStates.get(menu);
  if ((previous?.open ?? menu.open) === open) return;
  const wasOpen = menu.open;
  const current = getComputedStyle(panel);
  const from = wasOpen ? {opacity: current.opacity, transform: current.transform} :
    {opacity: 0, transform: 'translateY(-10px) scale(.975)'};
  previous?.animation?.cancel();
  menuStates.set(menu, {open});
  panel.inert = !open;
  if (open) {
    for (const other of menus) if (other !== menu) showMenu(other, false);
    menu.open = true;
  }
  if (!motion.matches || !panel.animate) {
    menu.open = open;
    if (open) panel.querySelector('input')?.focus();
    return;
  }
  const animation = panel.animate([from, open ? {opacity: 1, transform: 'none'} :
    {opacity: 0, transform: 'translateY(-6px) scale(.985)'}], {
    duration: open ? 450 : 260, easing: 'cubic-bezier(.22,1,.36,1)'
  });
  const state = {open, animation};
  menuStates.set(menu, state);
  if (open && !wasOpen) {
    [...panel.children].forEach((item, i) => item.animate([
      {opacity: 0, transform: 'translateY(7px)'}, {opacity: 1, transform: 'none'}
    ], {duration: 400, delay: 45 + i * 35, fill: 'backwards', easing: 'cubic-bezier(.22,1,.36,1)'}));
  }
  animation.onfinish = () => {
    if (menuStates.get(menu) !== state) return;
    menu.open = open;
    state.animation = null;
    if (open) panel.querySelector('input')?.focus();
  };
}
for (const menu of menus) {
  const summary = menu.querySelector('summary');
  summary.addEventListener('click', event => {
    event.preventDefault();
    showMenu(menu, !(menuStates.get(menu)?.open ?? menu.open));
  });
  menu.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      showMenu(menu, false);
      summary.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) showMenu(menu, false);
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

  for(const key of ['autor','etiqueta'])if(params.has(key))form.elements[key].value=params.get(key);
  function filter() {
    const query = normalize(form.elements.query.value.trim());
    const format = form.elements.format.value;
    const {autor,etiqueta}=form.elements;
    const searching = Boolean(query || format || autor.value || etiqueta.value);
    archive.querySelector('.j-grid').classList.toggle('filtered',searching);
    let visible = 0;
    cards.forEach((card,index) => {
      // La lectura de portada también debe aparecer en las búsquedas.
      card.hidden = (!searching && index === 0) || !keywords[index].includes(query) ||
        Boolean(format && card.dataset.format !== format || autor.value && card.dataset.autor!==autor.value ||
          etiqueta.value && !JSON.parse(card.dataset.tags).includes(etiqueta.value));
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
    const current = atEnd ? sections.length - 1 : sections.findLastIndex(node => node?.getBoundingClientRect().top <= 110);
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
