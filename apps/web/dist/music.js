import {musicIndex} from './music-index.js';
import {setupGuitar} from './music-guitar-ui.js';
import {setupMusicExtras} from './music-extras.js';
import {knownVersions,creditFor} from './music-versions.js';
const page=document.querySelector('.music-song-page');
const search=document.querySelector('#music-search');
const normalize=s=>(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
if(search&&document.querySelector('.music-home-new')){
  const grid=document.querySelector('#music-song-grid');
  const more=document.querySelector('[data-music-more]');
  const count=document.querySelector('[data-music-count]');
  const empty=document.querySelector('.music-empty');
  const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let limit=20,versions={...knownVersions};
  const markup=(song,index)=>{const credit=creditFor(song,versions[song.slug]),cover=versions[song.slug]?.cover,href=`/musica-medicina/acordes/${song.slug}`;return `<article class="music-row" data-song-slug="${escape(song.slug)}"><span class="music-row-number">${String(index+1).padStart(2,'0')}</span><div class="music-row-main"><a class="music-row-art" href="${href}" aria-label="Abrir ${escape(song.title)}">${cover?`<img src="${escape(cover)}" alt="" width="44" height="44" loading="lazy">`:`<span aria-hidden="true">${escape(song.title.charAt(0).toUpperCase())}</span>`}</a><div><a class="music-row-title" href="${href}">${escape(song.title)}</a><a class="music-row-artist" href="${escape(credit.href)}" ${credit.external?'target="_blank" rel="noopener noreferrer"':''} title="${escape(credit.full)}">${escape(credit.name)}</a></div></div><span class="music-row-key">${escape(song.key||'—')}</span><span class="music-row-state">${song.hasChords?'Acordes':'Letra · acordes pendientes'}</span><a class="music-row-arrow" href="${href}" aria-label="Abrir ${escape(song.title)}">↗</a></article>`;};
  const paint=()=>{const q=normalize(search.value.trim());const matches=musicIndex.filter(song=>normalize([song.title,song.artist,creditFor(song,versions[song.slug]).full,song.key||''].join(' ')).includes(q));grid.innerHTML=matches.slice(0,limit).map(markup).join('');count.textContent=`Mostrando ${Math.min(limit,matches.length)} de ${matches.length}`;more.hidden=matches.length<=limit;empty.hidden=matches.length!==0;};
  search.value=new URLSearchParams(location.search).get('q')||'';
  if(search.value)paint();
  fetch('/api/local/music-versions').then(response=>response.ok?response.json():null).then(value=>{if(!value)return;versions={...versions,...value};paint();document.querySelectorAll('.music-trend[data-song-slug]').forEach(card=>{const song=musicIndex.find(item=>item.slug===card.dataset.songSlug),version=versions[card.dataset.songSlug];if(!song||!version)return;card.querySelector('[data-song-credit]').textContent=creditFor(song,version).name;const art=card.querySelector('.music-mini-art');if(art&&version.cover){art.innerHTML='';const img=document.createElement('img');img.src=version.cover;img.alt='';img.loading='lazy';img.width=42;img.height=42;art.append(img);}});}).catch(()=>{});
  search.addEventListener('input',()=>{limit=20;paint();const url=new URL(location.href);if(search.value.trim())url.searchParams.set('q',search.value.trim());else url.searchParams.delete('q');history.replaceState(null,'',url);});
  search.closest('form')?.addEventListener('submit',event=>{event.preventDefault();paint();document.querySelector('#cancionero')?.scrollIntoView({behavior:'smooth'});});
  more?.addEventListener('click',()=>{limit+=20;paint();});
  document.addEventListener('keydown',event=>{if(event.key==='/'&&!/input|textarea/i.test(document.activeElement?.tagName)){event.preventDefault();search.focus();}});
}
if(document.querySelector('.music-artist-page'))fetch('/api/local/music-versions').then(response=>response.ok?response.json():null).then(versions=>{if(!versions)return;document.querySelectorAll('.music-artist-page .music-row[data-song-slug]').forEach(row=>{const song=musicIndex.find(item=>item.slug===row.dataset.songSlug),version=versions[row.dataset.songSlug];if(!song||!version)return;const credit=creditFor(song,version),link=row.querySelector('.music-row-artist'),art=row.querySelector('.music-row-art');link.textContent=credit.name;link.href=credit.href;link.title=credit.full;if(credit.external){link.target='_blank';link.rel='noopener noreferrer';}if(version.cover){art.replaceChildren();const img=document.createElement('img');img.src=version.cover;img.alt='';img.loading='lazy';img.width=44;img.height=44;art.append(img);}});}).catch(()=>{});
if(page){
  const tools=page.querySelector('.music-tools-collapse');
  const mobileTools=matchMedia('(max-width: 750px)');
  const syncTools=()=>{if(mobileTools.matches)tools?.removeAttribute('open');else tools?.setAttribute('open','');};
  syncTools();mobileTools.addEventListener('change',syncTools);
  const {score,capo}=setupGuitar(page);
  setupMusicExtras(page,score,capo);
  let scoreSize=100,scrollId=0,scrollSpeed=55,lastTime=0,scrollTarget=0;
  const baseScoreSize=parseFloat(getComputedStyle(score).fontSize);
  page.querySelectorAll('[data-text-size]').forEach(button=>button.addEventListener('click',()=>{scoreSize=Math.min(150,Math.max(75,scoreSize+Number(button.dataset.textSize)*10));score.style.setProperty('--score-size',`${baseScoreSize*scoreSize/100}px`);page.querySelector('[data-text-label]').textContent=scoreSize+'%';}));
  page.querySelector('[data-columns]')?.addEventListener('click',event=>{const active=score.classList.toggle('is-columns');event.currentTarget.setAttribute('aria-pressed',String(active));});
  const scrollButton=page.querySelector('[data-scroll-toggle]');
  const scrollPanel=page.querySelector('[data-scroll-controller]');
  const scrollPlay=page.querySelector('[data-scroll-play]');
  function pauseScroll(){cancelAnimationFrame(scrollId);scrollId=0;lastTime=0;if(scrollPlay){scrollPlay.textContent='▶';scrollPlay.setAttribute('aria-label','Reanudar desplazamiento');}}
  function step(time){if(!scrollId)return;if(!lastTime)lastTime=time;const elapsed=Math.min(100,Math.max(0,time-lastTime));lastTime=time;const current=window.scrollY;if(Math.abs(current-scrollTarget)>4)scrollTarget=current;const bottom=Math.max(0,document.documentElement.scrollHeight-window.innerHeight);scrollTarget=Math.min(bottom,scrollTarget+elapsed*scrollSpeed/1000);window.scrollTo({top:Math.floor(scrollTarget),behavior:'instant'});if(scrollTarget>=bottom-1){pauseScroll();return;}scrollId=requestAnimationFrame(step);}
  function startScroll(){if(scrollId)return;const bottom=Math.max(0,document.documentElement.scrollHeight-window.innerHeight);if(window.scrollY>=bottom-3){const start=score.getBoundingClientRect().top+window.scrollY-120;window.scrollTo({top:Math.max(0,start),behavior:'instant'});}scrollTarget=window.scrollY;lastTime=0;scrollPlay.textContent='❚❚';scrollPlay.setAttribute('aria-label','Pausar desplazamiento');scrollId=requestAnimationFrame(step);}
  function closeScroll(){pauseScroll();scrollPanel.hidden=true;scrollButton?.setAttribute('aria-expanded','false');}
  scrollButton?.addEventListener('click',()=>{if(!scrollPanel.hidden){closeScroll();return;}scrollPanel.hidden=false;scrollButton.setAttribute('aria-expanded','true');if(!matchMedia('(prefers-reduced-motion: reduce)').matches)startScroll();scrollPlay.focus();});
  scrollPlay?.addEventListener('click',()=>scrollId?pauseScroll():startScroll());
  page.querySelector('[data-scroll-close]')?.addEventListener('click',closeScroll);
  page.querySelector('[data-scroll-speed]')?.addEventListener('input',event=>{scrollSpeed=Number(event.target.value);page.querySelector('[data-speed-label]').textContent=scrollSpeed+' px/s';});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){pauseScroll();stopMetronome();stopTuner();}});
  page.querySelector('[data-share]')?.addEventListener('click',async()=>{try{if(navigator.share)await navigator.share({title:page.dataset.songTitle,url:location.href});else{await navigator.clipboard.writeText(location.href);alert('Enlace copiado.');}}catch(error){if(error.name!=='AbortError')alert('No se pudo compartir el enlace.');}});
  page.querySelector('[data-show-diagrams]')?.addEventListener('click',()=>page.querySelector('[data-diagrams]')?.scrollIntoView({behavior:'smooth',block:'center'}));
  const saveButton=page.querySelector('[data-save]');
  if(saveButton){const key='moksha-saved-music';const read=()=>{try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return []}};const paint=()=>{const saved=read().includes(page.dataset.songSlug);saveButton.setAttribute('aria-pressed',String(saved));saveButton.setAttribute('aria-label',saved?'Quitar de guardadas':'Guardar canción');saveButton.title=saved?'Quitar de guardadas':'Guardar canción';};paint();saveButton.addEventListener('click',()=>{const saved=new Set(read());if(saved.has(page.dataset.songSlug))saved.delete(page.dataset.songSlug);else saved.add(page.dataset.songSlug);localStorage.setItem(key,JSON.stringify([...saved]));paint();});}
  const tuner=page.querySelector('[data-tuner-dialog]'),metro=page.querySelector('[data-metronome-dialog]');
  let tunerStream,tunerContext,tunerFrame,metroContext,metroTimer,beat=0,lastPitchCheck=0;
  function stopTuner(){cancelAnimationFrame(tunerFrame);tunerStream?.getTracks().forEach(track=>track.stop());tunerContext?.close();tunerStream=null;tunerContext=null;}
  function detectPitch(buffer,sampleRate){
    let rms=0;for(const value of buffer)rms+=value*value;rms=Math.sqrt(rms/buffer.length);if(rms<.015)return null;
    const min=Math.floor(sampleRate/1100),max=Math.min(Math.floor(sampleRate/65),buffer.length/2);let best=0,bestScore=0;
    for(let lag=min;lag<max;lag++){let sum=0;for(let i=0;i<buffer.length-lag;i++)sum+=buffer[i]*buffer[i+lag];const score=sum/(buffer.length-lag);if(score>bestScore){bestScore=score;best=lag;}}
    return best?sampleRate/best:null;
  }
  async function startTuner(){try{stopTuner();tunerStream=await navigator.mediaDevices.getUserMedia({audio:true});tunerContext=new AudioContext();const source=tunerContext.createMediaStreamSource(tunerStream),analyser=tunerContext.createAnalyser();analyser.fftSize=4096;source.connect(analyser);const buffer=new Float32Array(analyser.fftSize);const notes=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];const tick=time=>{if(time-lastPitchCheck>100){lastPitchCheck=time;analyser.getFloatTimeDomainData(buffer);const hz=detectPitch(buffer,tunerContext.sampleRate);if(hz){const midi=Math.round(69+12*Math.log2(hz/440));const target=440*2**((midi-69)/12);const cents=Math.round(1200*Math.log2(hz/target));page.querySelector('[data-tuner-note]').textContent=notes[(midi+1200)%12]+(Math.floor(midi/12)-1);page.querySelector('[data-tuner-cents]').textContent=Math.abs(cents)<5?'Afinada':`${cents>0?'+':''}${cents} cents`;}}tunerFrame=requestAnimationFrame(tick);};tunerFrame=requestAnimationFrame(tick);page.querySelector('[data-tuner-status]').textContent='Micrófono activo.';}catch{page.querySelector('[data-tuner-status]').textContent='No se pudo acceder al micrófono.';stopTuner();}}
  page.querySelector('[data-tuner-start]')?.addEventListener('click',startTuner);
  function stopMetronome(){clearInterval(metroTimer);metroTimer=null;metroContext?.close();metroContext=null;const button=page.querySelector('[data-metronome-toggle]');if(button)button.textContent='▶ Iniciar';}
  function clickBeat(){if(!metroContext)return;const osc=metroContext.createOscillator(),gain=metroContext.createGain(),time=metroContext.currentTime;osc.frequency.value=beat%4===0?1150:820;gain.gain.setValueAtTime(.18,time);gain.gain.exponentialRampToValueAtTime(.001,time+.05);osc.connect(gain).connect(metroContext.destination);osc.start(time);osc.stop(time+.06);beat++;}
  function startMetronome(){stopMetronome();metroContext=new AudioContext();beat=0;clickBeat();metroTimer=setInterval(clickBeat,60000/Number(page.querySelector('[data-bpm-input]').value));page.querySelector('[data-metronome-toggle]').textContent='■ Detener';}
  page.querySelector('[data-metronome-toggle]')?.addEventListener('click',()=>metroTimer?stopMetronome():startMetronome());
  page.querySelector('[data-bpm-input]')?.addEventListener('input',event=>{page.querySelector('[data-bpm]').textContent=event.target.value;if(metroTimer)startMetronome();});
  page.querySelector('[data-open-tuner]')?.addEventListener('click',()=>tuner.showModal());page.querySelector('[data-open-metronome]')?.addEventListener('click',()=>metro.showModal());
  page.querySelectorAll('[data-close-dialog]').forEach(button=>button.addEventListener('click',()=>button.closest('dialog').close()));
  tuner?.addEventListener('close',stopTuner);metro?.addEventListener('close',stopMetronome);
  async function loadAudio(){if(location.pathname.startsWith('/panel/vista-previa/')||page.querySelector('[data-music-audio-slot] audio'))return;try{const response=await fetch('/api/local/music-audio?slug='+encodeURIComponent(page.dataset.songSlug));if(!response.ok)return;const data=await response.json();if(data.audio){const slot=page.querySelector('[data-music-audio-slot]');if(slot){slot.innerHTML='';const audio=document.createElement('audio');audio.controls=true;audio.preload='none';audio.src=data.audio;slot.append(audio);}}}catch{}}
  loadAudio();
  page.querySelector('[data-audio-upload]')?.addEventListener('click',async()=>{const file=page.querySelector('[data-audio-file]')?.files[0],status=page.querySelector('[data-audio-status]');if(!file){status.textContent='Selecciona un archivo de audio.';return;}status.textContent='Subiendo audio…';try{const response=await fetch('/api/local/music-audio?slug='+encodeURIComponent(page.dataset.songSlug),{method:'POST',headers:{'Content-Type':file.type,'X-Moksha-Editor':'1'},body:file});const data=await response.json();if(!response.ok)throw Error(data.error||'No se pudo guardar el audio.');status.textContent='Audio guardado en esta instalación local.';loadAudio();}catch(error){status.textContent=error.message;}});
  page.dataset.ready='true';
}

