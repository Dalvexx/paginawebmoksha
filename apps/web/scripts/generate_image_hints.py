"""Generate intrinsic dimensions for original-size image markup."""
import json
from pathlib import Path
from PIL import Image

root=Path(__file__).resolve().parents[1]
assets=root/"dist/assets"
dimensions={}
for path in assets.rglob("*"):
    if path.suffix.lower() not in {".png",".jpg",".jpeg",".webp"} or not path.is_file():
        continue
    try:
        with Image.open(path) as image:
            dimensions["/assets/"+path.relative_to(assets).as_posix()]=[image.width,image.height]
    except Exception:
        pass
out=root/"dist/image-hints.js"
out.write_text("const dimensions="+json.dumps(dimensions,separators=(",",":"))+";\n"+
"""export function addImageHints(html){
  return html.replace(/<img\\b[^>]*>/g,tag=>{
    if(/\\bwidth=/.test(tag)&&/\\bheight=/.test(tag))return tag;
    const match=/(?:src|data-src)="(\\/assets\\/[^"]+)"/.exec(tag);
    const size=match&&dimensions[match[1].split('?')[0]];
    if(!size)return tag;
    const close=tag.endsWith('/>')?2:1;
    return tag.slice(0,-close)+( /\\bwidth=/.test(tag)?'':` width="${size[0]}"`)+( /\\bheight=/.test(tag)?'':` height="${size[1]}"`)+(close===2?'/>':'>');
  });
}
""",encoding="utf-8")
print(f"{len(dimensions)} image dimensions saved")
