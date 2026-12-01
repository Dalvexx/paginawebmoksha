import test from 'node:test';
import assert from 'node:assert/strict';
import {SHARP,PITCH,OPEN_MIDI,chordVoicings,diagramSvg,frettedMidi,soundingChord,transposeChord} from '../dist/music-guitar.js';

test('la cejilla cambia la altura audible y conserva la forma',()=>{
  assert.equal(soundingChord('C',5),'F');
  assert.equal(soundingChord('Am',5),'Dm');
  assert.equal(transposeChord('D/F#',2),'E/G#');
  const open=chordVoicings('C')[0];
  assert.deepEqual(frettedMidi(open,5).map((note,index)=>note==null?null:note-OPEN_MIDI[index]),[-1,8,7,5,6,5].map(value=>value<0?null:value));
});

test('las posiciones comunes contienen notas del acorde en las doce tonalidades',()=>{
  const formulas={major:[0,4,7],minor:[0,3,7],'7':[0,4,7,10],m7:[0,3,7,10],maj7:[0,4,7,11],sus2:[0,2,7],sus4:[0,5,7],dim:[0,3,6],aug:[0,4,8],add9:[0,2,4,7],'6':[0,4,7,9],m6:[0,3,7,9],'9':[0,2,4,7,10],m9:[0,2,3,7,10]};
  const suffix={major:'',minor:'m'};
  for(const root of SHARP)for(const [quality,intervals] of Object.entries(formulas)){
    const chord=root+(suffix[quality]??quality),voicings=chordVoicings(chord);
    assert.ok(voicings.length>0,chord);
    const allowed=new Set(intervals.map(interval=>(PITCH[root]+interval)%12));
    for(const voicing of voicings){
      const notes=frettedMidi(voicing).filter(note=>note!=null).map(note=>note%12);
      assert.ok(notes.every(note=>allowed.has(note)),`${chord}: ${voicing.frets}`);
      assert.equal(notes[0],PITCH[root],`${chord}: bajo de ${voicing.frets}`);
    }
  }
});

test('las inversiones conservan el bajo declarado',()=>{
  for(const chord of ['D/F#','Em/B','C/E','G/B']){
    const bass=chord.split('/')[1];
    const voicing=chordVoicings(chord)[0];
    assert.ok(voicing,chord);
    assert.equal(frettedMidi(voicing).find(note=>note!=null)%12,PITCH[bass],chord);
  }
});

test('los acordes con cejilla muestran la barra entre cuerdas',()=>{
  for(const chord of ['F','Bm','Gm','Bb7']){const svg=diagramSvg(chordVoicings(chord)[0],chord);assert.match(svg,/class="music-barre"/,chord);assert.match(svg,/class="music-finger"/,chord);}
  assert.doesNotMatch(diagramSvg(chordVoicings('C')[0],'C'),/class="music-barre"/);
});
