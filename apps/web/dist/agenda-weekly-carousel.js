export function setupWeeklyCarousel(section){
  const track=section?.querySelector('[data-weekly-track]');
  if(!track)return;
  const cards=[...track.querySelectorAll('.agenda-class-tile')];
  const controls=section.querySelector('[data-weekly-controls]');
  const previous=section.querySelector('[data-weekly-prev]');
  const next=section.querySelector('[data-weekly-next]');
  const status=section.querySelector('[data-weekly-position]');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0;
  function update(){
    frame=0;
    const bounds=track.getBoundingClientRect();
    const visible=cards.map((card,index)=>({index,rect:card.getBoundingClientRect()})).filter(({rect})=>Math.min(rect.right,bounds.right)-Math.max(rect.left,bounds.left)>rect.width*.55);
    previous.disabled=track.scrollLeft<=2;
    next.disabled=track.scrollLeft+track.clientWidth>=track.scrollWidth-2;
    controls.hidden=track.scrollWidth<=track.clientWidth+2;
    if(visible.length){
      const first=visible[0].index+1,last=visible.at(-1).index+1;
      status.textContent=(first===last?first:first+'–'+last)+' de '+cards.length+' clases';
    }
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(update);}
  function move(direction){
    const width=cards[0]?.getBoundingClientRect().width||track.clientWidth;
    const gap=parseFloat(getComputedStyle(track).columnGap)||0;
    const max=Math.max(0,track.scrollWidth-track.clientWidth);
    const left=Math.max(0,Math.min(max,track.scrollLeft+direction*(width+gap)));
    track.scrollTo({left,behavior:reduced.matches?'instant':'smooth'});
  }
  previous.addEventListener('click',()=>move(-1));
  next.addEventListener('click',()=>move(1));
  track.addEventListener('scroll',schedule,{passive:true});
  track.addEventListener('keydown',event=>{
    // Let links retain their normal keyboard behavior.
    if(event.target!==track)return;
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();move(event.key==='ArrowLeft'?-1:1);}
    if(event.key==='Home'||event.key==='End'){
      event.preventDefault();track.scrollTo({left:event.key==='Home'?0:track.scrollWidth,behavior:reduced.matches?'instant':'smooth'});
    }
  });
  new ResizeObserver(schedule).observe(track);
  update();
}
