"""Subset bundled Montserrat fonts without changing glyph outlines or metrics."""

import hashlib
import json
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FONTS = ROOT / "dist/assets/fonts"
BACKUP = ROOT / "media-originals/fonts"
UNICODES = "U+0000-024F,U+1E00-1EFF,U+2000-206F,U+20AC,U+2190-21FF,U+25A0-25FF"


def main():
    BACKUP.mkdir(parents=True, exist_ok=True)
    results = []
    originals=sorted(FONTS.glob("*.ttf")) or sorted(BACKUP.glob("*.ttf"))
    for source in originals:
        backup = BACKUP / source.name
        if not backup.exists():
            shutil.copy2(source, backup)
        elif hashlib.sha256(source.read_bytes()).digest() != hashlib.sha256(backup.read_bytes()).digest():
            raise RuntimeError(f"El respaldo de fuente difiere: {source.name}")
        target = FONTS / source.with_suffix(".woff2").name
        subprocess.run([
            sys.executable, "-m", "fontTools.subset", str(source),
            f"--output-file={target}", "--flavor=woff2", f"--unicodes={UNICODES}",
            "--layout-features=*", "--name-IDs=*", "--name-languages=*",
        ], check=True, capture_output=True, text=True)
        results.append({"font": source.name, "ttf_bytes": source.stat().st_size, "woff2_bytes": target.stat().st_size})
        print(f"{source.name}: {source.stat().st_size // 1024} → {target.stat().st_size // 1024} KiB")
    css = ROOT / "dist/styles.css"
    content = css.read_text(encoding="utf-8")
    css.write_text(content.replace(".ttf') format('truetype')", ".woff2') format('woff2')"), encoding="utf-8")
    (BACKUP / "manifest.json").write_text(json.dumps(results, indent=2) + "\n", encoding="utf-8")
    print("total", round(sum(x["ttf_bytes"] for x in results) / 1048576, 2), "→", round(sum(x["woff2_bytes"] for x in results) / 1048576, 2), "MiB")


if __name__ == "__main__":
    main()
