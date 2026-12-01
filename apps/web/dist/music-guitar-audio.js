import {guitarSampleMidis} from './music-guitar-samples.js';

let context;
const buffers=new Map();
const nearest=midi=>guitarSampleMidis.reduce((best,candidate)=>Math.abs(candidate-midi)<Math.abs(best-midi)?candidate:best,guitarSampleMidis[0]);
async function sampleFor(midi){const recorded=nearest(midi);if(!buffers.has(recorded))buffers.set(recorded,fetch(`/assets/music-guitar/${recorded}.mp3`).then(response=>{if(!response.ok)throw Error('Muestra de guitarra no disponible');return response.arrayBuffer();}).then(bytes=>context.decodeAudioData(bytes)));return {buffer:await buffers.get(recorded),recorded};}

export async function playGuitarChord(notes){
  if(!notes?.some(note=>note!=null))return;
  context??=new (window.AudioContext||window.webkitAudioContext)();
  await context.resume();
  const played=notes.filter(note=>note!=null);
  const samples=await Promise.all(played.map(sampleFor));
  const start=context.currentTime+.025;
  samples.forEach(({buffer,recorded},index)=>{
    const source=context.createBufferSource(),gain=context.createGain(),when=start+index*.055;
    source.buffer=buffer;
    source.playbackRate.value=2**((played[index]-recorded)/12);
    gain.gain.setValueAtTime(.0001,when);
    gain.gain.linearRampToValueAtTime(.32,when+.015);
    gain.gain.exponentialRampToValueAtTime(.001,when+2.8);
    source.connect(gain).connect(context.destination);
    source.start(when);
    source.stop(when+Math.min(2.9,buffer.duration/source.playbackRate.value));
    source.addEventListener('ended',()=>{source.disconnect();gain.disconnect();},{once:true});
  });
}
