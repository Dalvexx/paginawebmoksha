// Guitarra en afinación estándar. Los trastes de las posiciones son relativos a la cejilla.
export const SHARP=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
export const FLAT=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
export const PITCH=Object.fromEntries([...SHARP,...FLAT].map((note,index)=>[note,index%12]));
export const OPEN_MIDI=[40,45,50,55,59,64];
const parse=/^([A-G](?:#|b)?)(.*?)(?:\/([A-G](?:#|b)?))?$/;
const templates={
  major:{E:[0,2,2,1,0,0],A:[-1,0,2,2,2,0]},
  minor:{E:[0,2,2,0,0,0],A:[-1,0,2,2,1,0]},
  '7':{E:[0,2,0,1,0,0],A:[-1,0,2,0,2,0]},
  m7:{E:[0,2,0,0,0,0],A:[-1,0,2,0,1,0]},
  maj7:{E:[0,2,1,1,0,0],A:[-1,0,2,1,2,0]},
  sus2:{E:[0,2,4,4,0,0],A:[-1,0,2,2,0,0]},
  sus4:{E:[0,2,2,2,0,0],A:[-1,0,2,2,3,0]},
  dim:{E:[0,1,2,0,-1,-1],A:[-1,0,1,2,1,-1]},
  aug:{E:[0,3,2,1,1,0],A:[-1,0,3,2,2,1]},
  add9:{E:[0,2,2,1,0,2],A:[-1,0,2,4,2,0]},
  '6':{E:[0,2,2,1,2,0],A:[-1,0,4,2,2,2]},
  m6:{E:[0,2,2,0,2,0],A:[-1,0,4,2,1,2]},
  '9':{E:[0,2,0,1,0,2],A:[-1,0,2,4,2,3]},
  m9:{E:[0,2,0,0,0,2],A:[-1,0,2,4,1,3]},
};
const open={C:[-1,3,2,0,1,0],Cm:[-1,3,5,5,4,3],D:[-1,-1,0,2,3,2],Dm:[-1,-1,0,2,3,1],E:[0,2,2,1,0,0],Em:[0,2,2,0,0,0],F:[1,3,3,2,1,1],Fm:[1,3,3,1,1,1],Fmaj7:[-1,-1,3,2,1,0],Cmaj7:[-1,3,2,0,0,0],Gmaj7:[3,2,0,0,0,2],Dmaj7:[-1,-1,0,2,2,2],Amaj7:[-1,0,2,1,2,0],Emaj7:[0,2,1,1,0,0],G:[3,2,0,0,0,3],Gm:[3,5,5,3,3,3],A:[-1,0,2,2,2,0],Am:[-1,0,2,2,1,0],B:[-1,2,4,4,4,2],Bm:[-1,2,4,4,3,2],B7:[-1,2,1,2,0,2],Am7:[-1,0,2,0,1,0],C7:[-1,3,2,3,1,0],D7:[-1,-1,0,2,1,2],E7:[0,2,0,1,0,0],Em7:[0,2,0,0,0,0],G7:[3,2,0,0,0,1],A7:[-1,0,2,0,2,0],'D/F#':[2,-1,0,2,3,2],'Em/B':[-1,2,2,0,0,0]};
const mod=n=>(n%12+12)%12;
export function parseChord(chord){const match=parse.exec(chord||'');if(!match||PITCH[match[1]]==null)return null;return {root:match[1],quality:match[2],bass:match[3]||null};}
export function transposeChord(chord,semitones){const parsed=parseChord(chord);if(!parsed)return chord;const names=chord.includes('b')?FLAT:SHARP;const note=n=>names[mod(PITCH[n]+semitones)];return note(parsed.root)+parsed.quality+(parsed.bass?'/'+note(parsed.bass):'');}
export function soundingChord(chord,capo){return transposeChord(chord,Number(capo)||0);}
export function chordQuality(quality){if(!quality)return 'major';if(quality==='m'||quality==='min')return 'minor';if(quality==='M'||quality==='maj')return 'major';if(quality==='m7'||quality==='min7')return 'm7';if(quality==='M7'||quality==='maj7'||quality==='7M')return 'maj7';if(quality==='sus')return 'sus4';if(quality==='o'||quality==='dim7')return 'dim';if(quality==='+')return 'aug';return templates[quality]?quality:null;}
const pitchAt=(string,fret)=>mod(OPEN_MIDI[string]+fret);
function bassPosition(frets,bass){if(!bass)return frets;const desired=PITCH[bass];if(desired==null)return frets;const originalBass=frets.findIndex(value=>value>=0);if(originalBass>=0&&pitchAt(originalBass,frets[originalBass])===desired)return frets;for(let string=0;string<=2;string++){for(let fret=0;fret<=12;fret++){if(pitchAt(string,fret)!==desired)continue;const copy=frets.map((value,index)=>index<string?-1:value);copy[string]=fret;const sounding=copy.map((value,index)=>value<0?null:OPEN_MIDI[index]+value);const played=sounding.filter(value=>value!=null);if(played[0]%12===desired&&played.every(value=>value>=played[0]))return copy;}}return frets;}
export function chordVoicings(chord){const parsed=parseChord(chord);if(!parsed)return [];const quality=chordQuality(parsed.quality);if(!quality)return [];const choices=[];const add=(frets,name)=>{if(frets.some(f=>f>16))return;const result=bassPosition(frets,parsed.bass);if(!choices.some(item=>item.frets.join(',')===result.join(',')))choices.push({frets:result,name});};
  if(open[chord])add(open[chord],'Abierta');
  for(const [shape,root] of [['E',4],['A',9]]){const template=templates[quality]?.[shape];if(!template)continue;const offset=mod(PITCH[parsed.root]-root);for(const fret of [offset,offset+12]){if(fret>12)continue;add(template.map(value=>value<0?-1:value+fret),`Forma de ${shape} · traste ${fret}`);}}
  return choices.sort((a,b)=>(Math.max(...a.frets)-Math.max(...b.frets))||a.name.localeCompare(b.name));
}
export function frettedMidi(voicing,capo=0){return voicing.frets.map((fret,string)=>fret<0?null:OPEN_MIDI[string]+fret+Number(capo));}
export function diagramSvg(voicing,label='Acorde'){const frets=voicing.frets;const positives=frets.filter(f=>f>0);const base=positives.length&&Math.min(...positives)>3?Math.min(...positives):1;let svg=`<svg viewBox="0 0 85 100" role="img" aria-label="Posición de ${label.replaceAll('"','&quot;')}">`;
  for(let string=0;string<6;string++){const x=23+string*10;svg+=`<line x1="${x}" y1="14" x2="${x}" y2="84" stroke="#8d8d8d" stroke-width="1"/>`;}
  for(let fret=0;fret<6;fret++){const y=14+fret*14;svg+=`<line x1="23" y1="${y}" x2="73" y2="${y}" stroke="#8d8d8d" stroke-width="${fret===0&&base===1?3:1}"/>`;}
  const first=Math.min(...positives),barred=first>0&&frets.filter(fret=>fret===first).length>=2;const firstString=barred?frets.indexOf(first):-1,lastString=barred?frets.lastIndexOf(first):-1;const hasBarre=barred&&lastString-firstString>=2;
  const fingers=frets.map((fret,string)=>({fret,string})).filter(({fret})=>fret>0&&!(hasBarre&&fret===first)).sort((a,b)=>a.fret-b.fret||a.string-b.string);
  const fingerNumbers=new Map(fingers.map(({string},index)=>[string,index+1+(hasBarre?1:0)]));
  if(hasBarre){const y=14+(first-base+.5)*14;svg+=`<rect class="music-barre" x="${19+firstString*10}" y="${y-4.5}" width="${8+(lastString-firstString)*10}" height="9" rx="4.5"/><text class="music-finger" x="${23+Math.round((firstString+lastString)/2)*10}" y="${y+2.5}" text-anchor="middle" font-size="7">1</text>`;}
  frets.forEach((fret,string)=>{const x=23+string*10;if(fret>0){if(!(hasBarre&&fret===first)){const y=14+(fret-base+.5)*14;svg+=`<circle cx="${x}" cy="${y}" r="5"/>`;const finger=fingerNumbers.get(string);if(finger<=4)svg+=`<text class="music-finger" x="${x}" y="${y+2.5}" text-anchor="middle" font-size="7">${finger}</text>`;}}else svg+=`<text x="${x}" y="10" text-anchor="middle" font-size="9">${fret<0?'×':'○'}</text>`;});
  if(base>1)svg+=`<text x="11" y="25" text-anchor="middle" font-size="9">${base}</text>`;return svg+'</svg>';
}
