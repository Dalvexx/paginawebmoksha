"""Remove only verified, superseded copies from dist; keep originals outside it."""
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parents[1]
DIST = (ROOT / "dist").resolve()
BACKUP = ROOT / "media-originals"
manifest = json.loads((BACKUP / "manifest.json").read_text(encoding="utf-8"))
sources = [p for p in DIST.rglob("*") if p.suffix in {".js",".css",".json",".html",".svg"} and p.is_file()]
contents = [p.read_text(encoding="utf-8") for p in sources]

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def within_dist(path):
    resolved = path.resolve()
    if not resolved.is_relative_to(DIST):
        raise RuntimeError(f"Outside dist: {resolved}")
    return resolved

removed = []
for original_url, entry in manifest.items():
    source = within_dist(DIST / original_url.lstrip("/"))
    backup = BACKUP / original_url.lstrip("/")
    optimized = within_dist(DIST / entry["optimized"].lstrip("/"))
    if not source.exists():
        continue
    if not backup.exists() or sha(source) != sha(backup) or sha(source) != entry["sha256"]:
        raise RuntimeError(f"Original backup mismatch: {original_url}")
    if any(original_url in content for content in contents):
        raise RuntimeError(f"Still referenced: {original_url}")
    with Image.open(source) as a, Image.open(optimized) as b:
        left,right = a.convert("RGBA"),b.convert("RGBA")
        if left.size != right.size or ImageChops.difference(left,right).getbbox():
            raise RuntimeError(f"Pixels differ: {original_url}")
    source.unlink()
    removed.append(original_url)

for source in sorted((DIST / "assets/fonts").glob("*.ttf")):
    backup = BACKUP / "fonts" / source.name
    target = source.with_suffix(".woff2")
    if not backup.exists() or sha(source) != sha(backup) or not target.exists():
        raise RuntimeError(f"Font backup mismatch: {source.name}")
    if any(source.name in content for content in contents):
        raise RuntimeError(f"Still referenced font: {source.name}")
    within_dist(source).unlink()
    removed.append(source.name)

video_backups = {
    "cynthia-moreno":ROOT/"TESTIMONIOS PAGINA DE INICIO/CYNTHIA-TESTIMONIOS.1.mp4",
    "gemalucia-gonzales":ROOT/"TESTIMONIOS PAGINA DE INICIO/testimonio-gemalucia.1.mp4",
    "santiago-fernandez":ROOT/"TESTIMONIOS PAGINA DE INICIO/SANTIAGO-TESTIMONIO.1.mp4",
}
for stem, backup in video_backups.items():
    source = within_dist(DIST / f"assets/testimonios/{stem}.mp4")
    optimized = within_dist(DIST / f"assets/testimonios/{stem}.optimized.mp4")
    if not source.exists():
        continue
    if not backup.exists() or sha(source) != sha(backup) or not optimized.exists():
        raise RuntimeError(f"Video backup mismatch: {stem}")
    if any(f"/assets/testimonios/{stem}.mp4" in content for content in contents):
        raise RuntimeError(f"Still referenced video: {stem}")
    source.unlink()
    removed.append(source.name)

print(f"Removed {len(removed)} superseded public files; backups remain outside dist.")
