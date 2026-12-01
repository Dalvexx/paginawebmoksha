"""Convierte las muestras CC0 de FreePats a MP3 cortos para reproducción bajo demanda.

Fuente: https://freepats.zenvoid.org/Guitar/acoustic-guitar.html
Archivo original: SpanishClassicalGuitar-SFZ+FLAC-20190618.7z
"""
from pathlib import Path
import re
import subprocess

root=Path(__file__).resolve().parents[1]
source=root/'work'/'SpanishClassicalGuitar-SFZ+FLAC-20190618'/'samples'
target=root/'dist'/'assets'/'music-guitar'
target.mkdir(parents=True,exist_ok=True)
pitch={'C':0,'C#':1,'D':2,'D#':3,'E':4,'F':5,'F#':6,'G':7,'G#':8,'A':9,'A#':10,'B':11}
for sample in source.glob('*.flac'):
    match=re.fullmatch(r'([A-G]#?)(\d)',sample.stem)
    if not match:continue
    midi=(int(match[2])+1)*12+pitch[match[1]]
    subprocess.run(['ffmpeg','-v','error','-y','-i',str(sample),'-t','3','-ar','44100','-ac','1','-b:a','128k',str(target/f'{midi}.mp3')],check=True)
(target/'SOURCE.txt').write_text('Spanish classical guitar recordings by roberto@zenvoid.org for FreePats.\nCC0 1.0. Source: https://freepats.zenvoid.org/Guitar/acoustic-guitar.html\nOriginal archive: SpanishClassicalGuitar-SFZ+FLAC-20190618.7z\n',encoding='utf-8')
(root/'dist'/'music-guitar-samples.js').write_text('export const guitarSampleMidis='+str(sorted(int(path.stem) for path in target.glob('*.mp3')))+';\n',encoding='utf-8')
print(f'{len(list(target.glob("*.mp3")))} muestras, {sum(p.stat().st_size for p in target.glob("*.mp3"))/1_000_000:.2f} MB')
