"""Verify literal public asset references across generated pages and styles."""
import re
import json
from pathlib import Path
from PIL import Image, ImageChops

root=Path(__file__).resolve().parents[1]/"dist"
pattern=re.compile(r"/assets/[A-Za-z0-9_./-]+\.(?:png|jpe?g|webp|svg|mp4|woff2)")
checked=set()
missing=[]
for path in root.rglob("*"):
    if not path.is_file() or path.suffix not in {".html",".js",".css",".json"}:
        continue
    for url in pattern.findall(path.read_text(encoding="utf-8")):
        checked.add(url)
        if not (root/url.lstrip("/")).is_file():
            missing.append((str(path.relative_to(root)),url))
if missing:
    raise SystemExit("Missing assets:\n"+"\n".join(f"{page}: {url}" for page,url in missing[:30]))
print(f"{len(checked)} asset paths exist across generated pages and source files.")
manifest=json.loads((root.parent/"media-originals/manifest.json").read_text(encoding="utf-8"))
for original_url,item in manifest.items():
    original=root.parent/"media-originals"/original_url.lstrip("/")
    optimized=root/item["optimized"].lstrip("/")
    with Image.open(original) as a,Image.open(optimized) as b:
        left,right=a.convert("RGBA"),b.convert("RGBA")
        if left.size!=right.size or ImageChops.difference(left,right).getbbox():
            raise SystemExit(f"Pixels changed: {original_url}")
print(f"{len(manifest)} converted images match their original pixels and dimensions.")
