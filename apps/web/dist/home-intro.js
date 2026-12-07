// One coordinated handoff: decoded assets, logo to header, then a quiet reveal.
export async function startHomeIntro({document:doc=document,window:win=window}={}) {
  const root=doc.documentElement,intro=doc.querySelector('[data-home-intro]');
  const target=doc.querySelector('.site-header .centered-brand img');
  const medita=intro?.dataset?.brand==='medita';
  const hero=doc.querySelector(medita?'.mc-hero':'.moksha-hero'),logo=intro?.querySelector('.home-intro__logo');
  const preference=win.matchMedia('(prefers-reduced-motion: reduce)');
  const key=medita?'medita-home-intro-v1':'moksha-home-intro-v1';
  let seen=false,finished=false,deadline,animations=[];
  const trackAnimation=animation=>{animations.push(animation);animation.finished.catch(()=>{});};
  try{seen=win.sessionStorage.getItem(key)==='seen';if(medita&&new URLSearchParams(win.location.search||'').get('intro')==='1')seen=false;}catch{}
  const finish=()=>{
    if(finished)return;finished=true;
    win.clearTimeout(deadline);
    animations.forEach(animation=>animation.cancel());
    intro?.remove();
    root.classList.remove('home-intro-pending','home-intro-revealing');
    root.classList.add('home-intro-complete');
    preference.removeEventListener?.('change',onPreference);
    win.removeEventListener('pagehide',finish);
    try{win.sessionStorage.setItem(key,'seen');}catch{}
  };
  const onPreference=()=>{if(preference.matches)finish();};
  if(!intro||!target||!logo||!hero||seen||preference.matches||win.scrollY>40||win.location.hash){finish();return;}
  root.classList.add('home-intro-pending');
  preference.addEventListener?.('change',onPreference);
  win.addEventListener('pagehide',finish,{once:true});
  deadline=win.setTimeout(finish,6000);
  const readyImage=async image=>{
    try{
      if(!image)return false;
      if(image.decode)await image.decode();
      else if(!image.complete)await new Promise(resolve=>{image.onload=resolve;image.onerror=resolve;});
      return image.naturalWidth>0;
    }catch{return false;}
  };
  const background=new win.Image();background.src=medita?(hero.querySelector('.mc-hero-landscape')?.currentSrc||hero.querySelector('.mc-hero-landscape')?.getAttribute('src')):'/assets/hero/moksha-fondo.jpg';
  let backgroundReady=false;
  const backgroundLoad=readyImage(background).then(ok=>{backgroundReady=ok;if(ok)hero.classList.remove('hero-fallback');return ok;});
  let loadTimer;
  try{
    await Promise.race([
      Promise.all([backgroundLoad,readyImage(logo),readyImage(target),readyImage(hero.querySelector(medita?'.mc-hero-landscape':'h1 img')),
        ...(doc.fonts?['400','500','600'].map(weight=>doc.fonts.load(`${weight} 16px Montserrat`).catch(()=>[])):[])]),
      new Promise(resolve=>{loadTimer=win.setTimeout(resolve,4200);})
    ]);
    win.clearTimeout(loadTimer);
    if(finished)return;
    if(!backgroundReady)hero.classList.add('hero-fallback');
    await new Promise(resolve=>win.requestAnimationFrame(resolve));
    if(finished)return;
    const from=logo.getBoundingClientRect(),to=target.getBoundingClientRect();
    if(!from.width||!to.width||!logo.animate){finish();return;}
    const x=to.left+to.width/2-from.left-from.width/2;
    const y=to.top+to.height/2-from.top-from.height/2;
    root.classList.add('home-intro-revealing');
    const handoff=logo.animate([
      {transform:'translate3d(0,0,0) scale(1)',opacity:1},
      {transform:`translate3d(${x}px,${y}px,0) scale(${to.width/from.width})`,opacity:1}
    ],{duration:900,easing:'cubic-bezier(.22,1,.36,1)',fill:'forwards'});
    trackAnimation(handoff);
    // Opacity and transform only. No page-wide blur, layout animation or fixed wait.
    const veil=intro.querySelector('.home-intro__veil');
    if(veil)trackAnimation(veil.animate([{opacity:1},{opacity:0}],{duration:700,delay:140,easing:'ease',fill:'forwards'}));
    intro.classList.add('is-ready');
    const elements=[...hero.querySelectorAll(medita?'h1,.mc-lead,.mc-hero-description,.mc-signup,.mc-founder-note,.mc-hero-copy>.mc-link,.mc-hero-product':'h1,.moksha-hero-tagline,.moksha-hero-description,.moksha-hero-actions')];
    const ribbon=doc.querySelector(medita?'.mc-hero-bottom':'.home-photo-ribbon');if(ribbon)elements.push(ribbon);
    elements.forEach((element,index)=>trackAnimation(element.animate([
      {opacity:0,transform:`translate3d(0,${index===4?20:14}px,0)`},
      {opacity:1,transform:'translate3d(0,0,0)'}
    ],{duration:700,delay:180+index*70,easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'})));
    // The header receives the logo at its exact resting position.
    await handoff.finished;
    intro.remove();
    root.classList.remove('home-intro-pending');
    await Promise.allSettled(animations.map(animation=>animation.finished));
  }catch{/* A failed image or animation must never leave the page covered. */}
  finally{win.clearTimeout(loadTimer);finish();}
}
if(typeof document!=='undefined')startHomeIntro();
