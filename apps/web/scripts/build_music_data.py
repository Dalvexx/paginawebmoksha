"""Turn Moksha's supplied repertoire notes into local guitar catalog data."""
import json
import re
import unicodedata
from pathlib import Path

root=Path(__file__).resolve().parents[1]
lines=(root/"content/canciones-ceremonias.md").read_text(encoding="utf-8").splitlines()
metadata=json.loads((root/"content/music-links.json").read_text(encoding="utf-8"))
generic={"verso 1","verso 2","verso","coro","intro","outro"}
chord_pattern=r"[A-G](?:#|b)?(?:maj|min|sus|dim|aug|add|m|M)?\d*(?:M)?(?:/[A-G](?:#|b)?)?"
chord_line=re.compile(r"^[\s|:.,-]*(?:(?:"+chord_pattern+r")[\s|:.,-]*)+$")
def slug(text):
    text=unicodedata.normalize("NFKD",text).encode("ascii","ignore").decode().lower()
    return re.sub(r"-+","-",re.sub(r"[^a-z0-9]+","-",text)).strip("-")
def clean(text):
    return re.sub(r"\s+"," ",text.replace("**","").replace(" "," ")).strip()

raw=[]
current=None
in_somos=False
for line in lines[4:]:
    heading=re.match(r"^#\s+(.*)$",line)
    if heading:
        title=clean(heading.group(1))
        lowered=title.lower()
        if title=="Somos": in_somos=True
        elif title in {"Con Mi Tabaco","Flor de la mañana"}: in_somos=False
        elif in_somos:
            if current: current["lines"].append(title if title else "")
            continue
        if not title or lowered in generic or chord_line.fullmatch(title):
            if current: current["lines"].append(title if title else "")
            continue
        if current: raw.append(current)
        current={"heading":title,"lines":[]}
    elif current:
        current["lines"].append(line)
if current: raw.append(current)

artist_overrides={
    "Estrellita divina - Grupo Putumayo":"Grupo Putumayo",
    "Decisión de amor/gracias por existir - Oscar valdez":"Oscar Valdez",
    "Amigo del alma Oscar Valdez":"Oscar Valdez",
    "Bendito fuego - Kirtan Reggae":"Kirtan Reggae",
}
title_overrides={
    "Estrellita divina - Grupo Putumayo":"Estrellita divina",
    "Decisión de amor/gracias por existir - Oscar valdez":"Decisión de amor / Gracias por existir",
    "Amigo del alma Oscar Valdez":"Amigo del alma",
    "Bendito fuego - Kirtan Reggae":"Bendito fuego",
}
capo_re=re.compile(r"(?:capo|cejilla)\s*(\d+)|(\d+)\s*capo",re.I)
result=[]
seen=set()
for item in raw:
    heading=item["heading"]
    body="\n".join(item["lines"]).replace(chr(96)*3,"").strip()
    if not body or heading=="Magia de tu ser - Tsanda U'fa":
        continue
    capo_match=capo_re.search(heading)
    capo=int(next((part for part in capo_match.groups() if part),0)) if capo_match else None
    title=title_overrides.get(heading,heading)
    title=re.sub(r"\s*[-–]?\s*(?:capo|cejilla)\s*\d+.*$","",title,flags=re.I)
    title=re.sub(r"\s*[-–]?\s*\d+\s*capo.*$","",title,flags=re.I)
    title=re.sub(r"\s*[-–]\s*(?:tambor ceremonial|huevito).*$","",title,flags=re.I)
    title=re.sub(r"\s*\(.*?(?:guitarra|equipo|sahumerios).*?\)","",title,flags=re.I)
    title=clean(title).strip("-– ()")
    artist=artist_overrides.get(heading,"Autor por identificar")
    key=slug(title)
    if key in seen:
        key+="-2"
        title+=" (segunda versión del archivo)"
    seen.add(key)
    chord_tokens=[]
    for line in body.splitlines():
        if chord_line.fullmatch(line.strip()):
            chord_tokens+=re.findall(chord_pattern,line)
    unique=list(dict.fromkeys(chord_tokens))
    extra=metadata.get("songs",{}).get(key,{})
    result.append({"slug":key,"title":title,"artist":artist,"artistSlug":slug(artist),
                   "capo":capo,"key":unique[0] if unique else None,"chords":unique[:18],
                   "chart":body,"hasChords":bool(unique),"youtube":extra.get("youtube"),
                   "spotify":extra.get("spotify"),"audio":extra.get("audio"),"strum":extra.get("strum")})

# La ficha sin acordes fue retirada. La versión cifrada conserva la URL principal.
for song in result:
    if song["slug"] == "fuerza-y-voluntad-2":
        song["slug"] = "fuerza-y-voluntad"
        song["title"] = "Fuerza y voluntad"
        break
result = [song for song in result if song["slug"] != "fuerza-y-voluntad" or song["hasChords"]]

out=root/"dist/music-data.js"
out.write_text("export const songs="+json.dumps(result,ensure_ascii=False,separators=(",",":"))+";\n"+
               "export const songBySlug=slug=>songs.find(song=>song.slug===slug);\n"+
               "export const artists=[...new Set(songs.map(song=>song.artist))].map(name=>({name,slug:songs.find(song=>song.artist===name).artistSlug,..."+json.dumps(metadata.get("artists",{}),ensure_ascii=False,separators=(",",":"))+"[songs.find(song=>song.artist===name).artistSlug]}));\n"+
               "export const artistBySlug=slug=>artists.find(artist=>artist.slug===slug);\n",encoding="utf-8")
(root/"dist/music-index.js").write_text("export const musicIndex="+json.dumps([{key:item[key] for key in ("slug","title","artist","artistSlug","key","hasChords")} for item in result],ensure_ascii=False,separators=(",",":"))+";\n",encoding="utf-8")
print(f"{len(result)} songs, {len(set(x['artist'] for x in result))} artist labels, {sum(x['hasChords'] for x in result)} with chord lines")
