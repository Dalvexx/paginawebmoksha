"""Create pixel-identical WebP copies of referenced PNGs and update source URLs.

Requires Pillow. Originals are copied outside dist before any reference changes.
Run: python scripts/optimize_media.py --apply
"""

import argparse
import hashlib
import json
import re
import shutil
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
BACKUP = ROOT / "media-originals"
MANIFEST = BACKUP / "manifest.json"
ASSET_RE = re.compile(r"/assets/[A-Za-z0-9_./-]+\.png")


def sha256(path):
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def source_files():
    for suffix in ("*.js", "*.css", "*.json", "*.html"):
        for path in DIST.rglob(suffix):
            if "assets" not in path.relative_to(DIST).parts:
                yield path


def candidates():
    paths = set()
    for path in source_files():
        paths.update(ASSET_RE.findall(path.read_text(encoding="utf-8")))
    # This gallery uses a template variable, so its URLs are not literal.
    paths.update("/assets/home-gallery/" + item.name for item in (DIST / "assets/home-gallery").glob("*.png"))
    return sorted(path for path in paths if (DIST / path.lstrip("/")).is_file())


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--apply", action="store_true", help="Replace references and save copies")
    args = parser.parse_args()
    previous = json.loads(MANIFEST.read_text(encoding="utf-8")) if MANIFEST.exists() else {}
    entries = dict(previous)
    total_before = total_after = 0
    for original_url in sorted(set(candidates()) | set(previous)):
        backup = BACKUP / original_url.lstrip("/")
        source = backup if backup.exists() else DIST / original_url.lstrip("/")
        if original_url in previous and sha256(source) != previous[original_url]["sha256"]:
            raise RuntimeError(f"El respaldo difiere: {original_url}")
        with Image.open(source) as opened:
            original = opened.convert("RGBA")
        output = BytesIO()
        original.save(output, "WEBP", lossless=True, exact=True, method=6)
        encoded = output.getvalue()
        with Image.open(BytesIO(encoded)) as decoded:
            if decoded.size != original.size or ImageChops.difference(original, decoded.convert("RGBA")).getbbox():
                raise RuntimeError(f"La imagen cambió: {original_url}")
        if len(encoded) >= source.stat().st_size * 0.95:
            continue
        target_url = original_url[:-4] + ".lossless.webp"
        target = DIST / target_url.lstrip("/")
        if args.apply:
            backup.parent.mkdir(parents=True, exist_ok=True)
            if backup.exists():
                if sha256(backup) != sha256(source):
                    raise RuntimeError(f"El respaldo difiere: {original_url}")
            else:
                shutil.copy2(source, backup)
            target.write_bytes(encoded)
        entries[original_url] = {"optimized": target_url, "sha256": sha256(source), "original_bytes": source.stat().st_size, "optimized_bytes": len(encoded), "width": original.width, "height": original.height}
        total_before += source.stat().st_size
        total_after += len(encoded)
        print(f"{original_url}: {source.stat().st_size // 1024} → {len(encoded) // 1024} KiB")
    if args.apply:
        for path in source_files():
            content = path.read_text(encoding="utf-8")
            updated = content
            for original_url, item in entries.items():
                updated = updated.replace(original_url, item["optimized"])
            if path.name == "home-view.js":
                updated = updated.replace("/assets/home-gallery/${file}.png", "/assets/home-gallery/${file}.lossless.webp")
            if updated != content:
                path.write_text(updated, encoding="utf-8")
        BACKUP.mkdir(parents=True, exist_ok=True)
        MANIFEST.write_text(json.dumps(entries, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"{len(entries)} archivos: {total_before / 1048576:.1f} → {total_after / 1048576:.1f} MiB; apply={args.apply}")


if __name__ == "__main__":
    main()
