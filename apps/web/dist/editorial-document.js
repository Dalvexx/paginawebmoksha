export const escapeHtml=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const safeLink=v=>typeof v==='string'&&(/^(https?:\/\/|mailto:)/i.test(v)||/^\/(?!\/)/.test(v)||/^#[\w-]+$/.test(v));
export const mediaPath=v=>typeof v==='string'&&/^\/(assets|uploads)\/[\w/.-]+$/.test(v)&&!v.split('/').some(s=>s==='..'||s==='.');
const nodeTypes=new Set(['doc','paragraph','text','heading','bulletList','orderedList','listItem','horizontalRule','hardBreak','blockquote','image','youtube','cta','columns','column']);
const markTypes=new Set(['bold','italic','underline','highlight','link','textStyle','strike']);
export function validateDocument(doc){
 const blocks=new Set(['paragraph','heading','bulletList','orderedList','horizontalRule','blockquote','image','youtube','cta','columns']);
 let count=0;function walk(n,columns=false,depth=0){if(!n||!nodeTypes.has(n.type)||depth>30||++count>15000)throw Error('Documento no admitido.');
 if(n.content&&!Array.isArray(n.content))throw Error('Estructura del documento inválida.');
 const children=n.content||[];if(['paragraph','heading'].includes(n.type)&&children.some(c=>!['text','hardBreak'].includes(c.type)))throw Error('El párrafo solo admite texto y formatos.');if(['doc','column','blockquote','listItem'].includes(n.type)&&children.some(c=>!blocks.has(c.type)))throw Error('Bloque fuera de su lugar.');if(['bulletList','orderedList'].includes(n.type)&&children.some(c=>c.type!=='listItem'))throw Error('Lista inválida.');if(['text','hardBreak','horizontalRule','image','youtube','cta'].includes(n.type)&&children.length)throw Error('Este bloque no admite contenido anidado.');
 if(n.type==='columns'&&columns)throw Error('No se pueden anidar columnas.');
 if(n.type==='columns'&&(n.content?.length!==2||n.content.some(c=>c.type!=='column')))throw Error('Se requieren dos columnas.');
 if(n.type==='heading'&&![2,3,4].includes(n.attrs?.level))throw Error('Título no admitido.');
 if(n.type==='text'&&typeof n.text!=='string')throw Error('Texto inválido.');
 if(n.type==='image'&&(!mediaPath(n.attrs?.src)||!String(n.attrs?.alt||'').trim()))throw Error('Completa la imagen y su texto alternativo.');
 if(n.type==='youtube'&&!youtubeId(n.attrs?.src))throw Error('Enlace de YouTube inválido.');
 if(n.type==='cta'&&(!safeLink(n.attrs?.href)||!n.attrs?.label))throw Error('Completa el texto y enlace del botón.');
 for(const m of n.marks||[]){if(!markTypes.has(m.type))throw Error('Formato no admitido.');if(m.type==='link'&&!safeLink(m.attrs?.href))throw Error('Enlace inválido.');if(m.type==='textStyle'){if(m.attrs?.fontFamily&&!['Montserrat','Georgia','Arial'].includes(m.attrs.fontFamily))throw Error('Fuente no admitida.');if(m.attrs?.fontSize&&!['14px','16px','18px','20px','24px','32px','40px'].includes(m.attrs.fontSize))throw Error('Tamaño no admitido.');}}
 if(n.attrs?.textAlign&&!['left','center','right'].includes(n.attrs.textAlign))throw Error('Alineación inválida.');
 for(const child of n.content||[])walk(child,columns||n.type==='columns',depth+1);
 }walk(doc);if(doc.type!=='doc')throw Error('Documento inválido.');return doc;
}
export function youtubeId(url){try{const u=new URL(url);const id=u.hostname==='youtu.be'?u.pathname.slice(1):['youtube.com','www.youtube.com','www.youtube-nocookie.com'].includes(u.hostname)?u.searchParams.get('v')||u.pathname.match(/\/(?:embed|shorts)\/([\w-]+)/)?.[1]:null;return /^[\w-]{11}$/.test(id||'')?id:null;}catch{return null;}}
export function renderDocument(doc){validateDocument(doc);let index=0;const e=escapeHtml;
 const render=n=>{const a=n.attrs||{},children=(n.content||[]).map(render).join(''),align=a.textAlign?` style="text-align:${a.textAlign}"`:'';
 if(n.type==='text'){let text=e(n.text);for(const m of n.marks||[]){const x=m.attrs||{};if(['bold','italic','underline','strike'].includes(m.type)){const t={bold:'strong',italic:'em',underline:'u',strike:'s'}[m.type];text=`<${t}>${text}</${t}>`;}if(m.type==='highlight')text=`<mark>${text}</mark>`;if(m.type==='link')text=`<a href="${e(x.href)}" rel="noopener noreferrer">${text}</a>`;if(m.type==='textStyle')text=`<span style="${x.fontFamily?'font-family:'+x.fontFamily+';':''}${x.fontSize?'font-size:'+x.fontSize:''}">${text}</span>`;}return text;}
 if(n.type==='doc')return children;if(n.type==='paragraph')return `<p${align}>${children||'<br>'}</p>`;
 if(n.type==='heading')return `<h${a.level} id="seccion-${++index}"${align}>${children}</h${a.level}>`;
 if(n.type==='hardBreak')return '<br>';if(n.type==='horizontalRule')return '<hr>';
 if(n.type==='image')return `<figure><img src="${e(a.src)}" alt="${e(a.alt)}" loading="lazy">${a.caption?`<figcaption>${e(a.caption)}</figcaption>`:''}</figure>`;
 if(n.type==='youtube')return `<button type="button" class="editorial-video" data-editorial-youtube="${youtubeId(a.src)}">▶ Reproducir video de YouTube</button>`;
 if(n.type==='cta')return `<p><a class="editorial-cta" href="${e(a.href)}">${e(a.label)} ↗</a></p>`;
 if(n.type==='columns')return `<div class="editorial-columns">${children}</div>`;if(n.type==='column')return `<div>${children}</div>`;
 const tag={bulletList:'ul',orderedList:'ol',listItem:'li',blockquote:'blockquote'}[n.type];return tag?`<${tag}>${children}</${tag}>`:'';};return render(doc);
}
export function documentText(doc){return doc?.type==='text'?doc.text:(doc?.content||[]).map(documentText).join(' ');}
export function legacyDocument(article){return {type:'doc',content:(article.sections||[]).flatMap(([h,p])=>[{type:'heading',attrs:{level:2},content:[{type:'text',text:String(h)}]},{type:'paragraph',content:p?[{type:'text',text:String(p)}]:[]}])};}
export function remapAnchors(before,after,anchors){let start=0;while(start<before.length&&start<after.length&&before[start]===after[start])start++;let end=before.length,nextEnd=after.length;while(end>start&&nextEnd>start&&before[end-1]===after[nextEnd-1]){end--;nextEnd--;}const delta=nextEnd-end;
 return anchors.map(a=>{if(a.orphaned)return a;const intersects=end>start&&start<a.offset+(a.length||1)&&end>a.offset;return {...a,offset:Math.max(0,intersects?start:a.offset>=end?a.offset+delta:a.offset),orphaned:intersects};});}
export function importChart(chart=''){const input=chart.split('\n'),lines=[],anchors=[];let text='';const pattern=/[A-G](?:#|b)?(?:maj|min|sus|dim|aug|add|m|M)?\d*(?:M)?(?:\/[A-G](?:#|b)?)?/g;
 for(let i=0;i<input.length;i++){const line=input[i],tokens=[...line.matchAll(pattern)],only=tokens.length&&!line.replace(pattern,'').replace(/[\s|:.,-]/g,'');
 if(only&&input[i+1]&&/[a-záéíóúñ]/i.test(input[i+1])&&!/^[A-G\s#bm0-9|-]+$/.test(input[i+1])){const lyric=input[++i];for(const t of tokens)anchors.push({id:'import-'+anchors.length,offset:text.length+Math.min(t.index,lyric.length),length:lyric.slice(t.index).match(/^\S+/)?.[0].length||1,chord:t[0],orphaned:t.index>lyric.length});text+=lyric+'\n';}
 else if(only){for(const t of tokens)anchors.push({id:'import-'+anchors.length,offset:text.length+t.index,length:0,chord:t[0],orphaned:false});text+=' '.repeat(Math.max(1,line.length))+'\n';}
 else text+=line+'\n';}
 return {version:1,text:text.replace(/\n$/,''),anchors,original:chart};
}
export function chartFromLyrics(doc){let offset=0;return doc.text.split('\n').map(line=>{const list=doc.anchors.filter(a=>!a.orphaned&&a.offset>=offset&&a.offset<=offset+line.length).sort((a,b)=>a.offset-b.offset);let row='';for(const a of list){const pos=a.offset-offset;row+= ' '.repeat(Math.max(row.length?1:0,pos-row.length))+a.chord;}offset+=line.length+1;return row?row+'\n'+line:line;}).join('\n');}
export function suggestKey(anchors,capo=0){const pitch={C:0,'C#':1,Db:1,D:2,'D#':3,Eb:3,E:4,F:5,'F#':6,Gb:6,G:7,'G#':8,Ab:8,A:9,'A#':10,Bb:10,B:11},names=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];const roots=anchors.filter(a=>!a.orphaned).map(a=>a.chord.match(/^([A-G][#b]?)(m(?!aj))?/)).filter(Boolean);if(roots.length<3||new Set(roots.map(x=>x[1])).size<3)return null;const scores=[];for(let root=0;root<12;root++)for(const minor of [false,true]){const scale=minor?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11];let score=0;for(const c of roots){const d=(pitch[c[1]]-root+12)%12;score+=scale.includes(d)?2:-4;if(d===0)score+=c[2]===undefined!==minor?2:0;}scores.push({shape:names[root]+(minor?'m':''),sounding:names[(root+Number(capo))%12]+(minor?'m':''),score});}scores.sort((a,b)=>b.score-a.score);return {...scores[0],ambiguous:scores[0].score-scores[1].score<2};}
