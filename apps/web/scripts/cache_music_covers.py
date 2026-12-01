import io
import json
from pathlib import Path

from PIL import Image, ImageOps

root = Path(__file__).resolve().parents[1]
manifest = json.loads((root / 'scripts/music-version-links.json').read_text(encoding='utf-8'))
versions = json.loads((root / 'work/music-version-resolved.json').read_text(encoding='utf-8'))['resolved']
cover_map = json.loads((root / 'work/music-cover-map.json').read_text(encoding='utf-8'))
output_dir = root / 'dist/assets/music/covers'
output_dir.mkdir(parents=True, exist_ok=True)

for url, name in cover_map.items():
    data = (root / 'work/music-covers-original' / f'{name}.img').read_bytes()
    with Image.open(io.BytesIO(data)) as source:
        cover = ImageOps.exif_transpose(source).convert('RGB')
        cover.thumbnail((360, 360), Image.Resampling.LANCZOS)
        cover.save(output_dir / f'{name}.webp', 'WEBP', quality=90, method=6)

used_covers = {f'{name}.webp' for name in cover_map.values()}
for cover_file in output_dir.glob('*.webp'):
    if cover_file.name not in used_covers:
        cover_file.unlink()

ordered = {}
for entry in manifest:
    version = versions[entry['slug']]
    if version.get('cover'):
        version['cover'] = '/assets/music/covers/' + cover_map[version['cover']] + '.webp'
    if entry['slug'] == 'recuerda':
        version['release'] = 'Sencillo · 1 canción'
    ordered[entry['slug']] = version

target = root / 'dist/music-versions-data.js'
target.write_text('export const catalogVersions=' + json.dumps(ordered, ensure_ascii=False, indent=2) + ';\n', encoding='utf-8')
print(f'{len(ordered)} versiones y {len(cover_map)} portadas guardadas.')
