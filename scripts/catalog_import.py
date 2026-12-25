#!/usr/bin/env python3
"""Convert a rights-reviewed OpenSong ZIP into a static, versioned Repertoriu catalog.

No network calls. Does not publish to GitHub or change the Pages configuration.
Use --approved-list to select exact ZIP member names, or --all-reviewed when the
whole archive has been reviewed for redistribution. Retains source attribution.
"""
import argparse
import hashlib
import json
import re
import sys
import unicodedata
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path
from tempfile import TemporaryDirectory

SOURCE = "https://www.resursecrestine.ro/programe-crestine/136877/cantarile-de-pe-resurse-crestine-in-format-open-song-24-603-cantari"
TERMS = "https://www.resursecrestine.ro/index.php/termeni-si-conditii"
LICENSE = "https://creativecommons.org/licenses/by-nc-sa/3.0/"
MAX_ARCHIVE = 160 * 1024 * 1024
MAX_ENTRY = 512 * 1024
MAX_TOTAL = 320 * 1024 * 1024
MAX_COUNT = 50000
MAX_CHUNK = 2 * 1024 * 1024
MAX_INDEX = 32 * 1024 * 1024

def encoded(value):
    return (json.dumps(value, ensure_ascii=False, separators=(",", ":"), sort_keys=True) + "\n").encode("utf-8")

def digest(value):
    return hashlib.sha256(value).hexdigest()

def norm(s):
    return re.sub(r"\s+", " ", "".join(c for c in unicodedata.normalize("NFD", s) if not "\u0300" <= c <= "\u036f").lower()).strip()

def trim(s, n):
    return s.encode("utf-16-le")[:2*n].decode("utf-16-le", errors="ignore")

def label(tag):
    s = tag.strip()
    m = re.fullmatch(r"([VCBPT])\s*(\d*)", s, re.I)
    if m:
        name = {"V":"Strofa","C":"Refren","B":"Punte","P":"Punte – Pre-refren","T":"Final"}[m[1].upper()]
        return name + (" " + m[2] if m[2] else "")
    if re.fullmatch(r"\d+", s):
        return "Strofa " + s
    return s if re.match(r"^(refren|strofa|punte|intro|final)", s, re.I) else "Strofa – " + s

def convert_lyrics(raw):
    blocks, lines, title, chords = [], [], "", ""
    def flush():
        nonlocal lines, title, chords
        if any(s.strip() for s in lines):
            blocks.append((title, lines))
        lines, title, chords = [], "", ""
    for line in raw.replace("\r\n","\n").replace("\r","\n").split("\n"):
        m = re.fullmatch(r"\[([^\]]+)\]", line.strip())
        if m:
            flush()
            title = label(m[1])
            continue
        if not line.strip() or line.startswith(";"):
            continue
        if line.startswith("."):
            chords = line[1:]
            continue
        text = re.sub(r"\|\|?", "\n", line[1:] if line.startswith(" ") else line)
        if chords:
            for m in reversed(list(re.finditer(r"\S+", chords))):
                i = min(len(text), m.start())
                chord = m.group().replace("{","").replace("}","")
                if chord:
                    text = text[:i] + "{" + chord + "}" + text[i:]
            chords = ""
        lines.append(text.rstrip(" \t"))
    flush()
    return "\n\n".join("["+(name or f"Strofa {i}")+"]\n"+"\n".join(ls) for i,(name,ls) in enumerate(blocks,1)).strip()

def parse_song(raw, name):
    # Prohibit DTD/entity declarations even in UTF-16 input.
    if re.search(br"<!DOCTYPE|<!ENTITY", raw.replace(b"\x00", b""), re.I):
        raise ValueError("DTD/entity declaration")
    root = ET.fromstring(raw)
    if root.tag.split("}")[-1].lower() != "song":
        raise ValueError("not OpenSong")
    fields = {}
    for child in root:
        fields.setdefault(child.tag.split("}")[-1].lower(), "".join(child.itertext()).strip())
    def field(key, maximum=1000000):
        return trim(fields.get(key, ""), maximum)
    title = trim(field("title") or re.sub(r"\.xml$", "", name.replace("\\", "/").rsplit("/",1)[-1], flags=re.I), 400)
    lyrics = convert_lyrics(field("lyrics"))
    if not title.strip() or not lyrics or len(lyrics.encode("utf-16-le")) > 400000:
        raise ValueError("empty or oversized song")
    cats = list(dict.fromkeys(trim(x.strip(),100) for x in re.split(r"[;\n,|]",field("theme")+";"+field("alttheme")) if x.strip()))[:40]
    r = dict(title=title,lyrics=lyrics,key=field("key",100),author=field("author",1000),
             copyright=field("copyright",2000),presentation=field("presentation",1000),
             number=field("hymn_number",100),ccli=field("ccli",100),categories=cats,
             filename=trim(name[-500:],500))
    r["id"] = digest((norm(title)+"\0"+unicodedata.normalize("NFC",lyrics.strip())).encode("utf-8"))
    return r

def generate(archive, output, approved=None):
    if archive.stat().st_size > MAX_ARCHIVE:
        raise ValueError("Archive exceeds 160 MiB")
    records, report, seen = {}, {"read":0,"valid":0,"duplicates":0,"skipped":0,"errors":[]}, set()
    with zipfile.ZipFile(archive) as z:
        files = [x for x in z.infolist() if not x.is_dir()]
        if len(files)>MAX_COUNT or sum(x.file_size for x in files)>MAX_TOTAL:
            raise ValueError("Archive exceeds safety limits")
        if approved is not None:
            missing = approved - {x.filename for x in files}
            if missing:
                raise ValueError("Approved list contains nonexistent archive entries")
        for entry in files:
            name = entry.filename
            if approved is not None and name not in approved:
                report["skipped"] += 1
                continue
            if name in seen:
                raise ValueError("Duplicate archive member path: "+name)
            seen.add(name)
            if name.startswith("__MACOSX/") or name.rsplit("/",1)[-1]==".DS_Store":
                report["skipped"] += 1
                continue
            report["read"] += 1
            try:
                if entry.file_size>MAX_ENTRY or entry.flag_bits&1:
                    raise ValueError("oversized or encrypted entry")
                r = parse_song(z.read(entry),name)
                report["valid"] += 1
                if r["id"] in records:
                    report["duplicates"] += 1
                    continue
                records[r["id"]] = r
            except (ValueError,ET.ParseError,UnicodeError,RuntimeError,zipfile.BadZipFile) as e:
                report["errors"].append({"file":name,"error":str(e)})
    rows = sorted(records.values(),key=lambda x:(norm(x["title"]),x["id"]))
    if not rows:
        raise ValueError("No valid approved songs; existing manifest unchanged")
    report["unique"] = len(rows)
    version = digest(encoded(rows))[:16]
    prefix = "catalog/"+version+"/"
    shards, index = [], []
    output.mkdir(parents=True,exist_ok=True)
    with TemporaryDirectory(dir=output) as tmp:
        staging = Path(tmp)
        i = 0
        while i<len(rows):
            batch, size = [], 3
            while i<len(rows) and len(batch)<200:
                r = rows[i]
                length = len(encoded(r))+1
                if batch and size+length>MAX_CHUNK:
                    break
                batch.append(r)
                size += length
                i += 1
            shard = len(shards)
            filename = f"part-{shard:04d}.json"
            content = encoded(batch)
            if len(content)>MAX_CHUNK:
                raise ValueError("Oversized shard")
            (staging/filename).write_bytes(content)
            shards.append(dict(path=prefix+filename,sha256=digest(content),count=len(batch)))
            for r in batch:
                index.append({**{k:r[k] for k in ("id","title","author","key","number","categories")},"shard":shard})
        content = encoded(index)
        if len(content)>MAX_INDEX:
            raise ValueError("Oversized index")
        (staging/"index.json").write_bytes(content)
        manifest = dict(schema=1,state="ready",version=version,count=len(rows),source=SOURCE,terms=TERMS,
                        license=LICENSE,changes="Converted from OpenSong XML to JSON; normalized display formatting; deduplicated.",
                        index=dict(path=prefix+"index.json",sha256=digest(content)),shards=shards)
        destination = output/version
        if not destination.exists():
            staging.rename(destination)
        else:
            for p in staging.iterdir():
                if not (destination/p.name).exists() or (destination/p.name).read_bytes()!=p.read_bytes():
                    raise ValueError("Version collision or incomplete existing version")
        next_manifest = output/"manifest.tmp"
        next_manifest.write_bytes(encoded(manifest))
        next_manifest.replace(output/"manifest.json")
    return report

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive",type=Path)
    parser.add_argument("--output",type=Path,default=Path("web/catalog"))
    rights = parser.add_mutually_exclusive_group(required=True)
    rights.add_argument("--approved-list",type=Path,help="UTF-8 list of exact ZIP member names reviewed for public redistribution")
    rights.add_argument("--all-reviewed",action="store_true",help="All included source entries have been reviewed and authorized for public redistribution")
    args = parser.parse_args()
    approved = None if args.all_reviewed else set(x for x in args.approved_list.read_text(encoding="utf-8").splitlines() if x)
    report = generate(args.archive,args.output,approved)
    print(json.dumps(report,ensure_ascii=False,indent=2))
    if report["errors"]:
        print("Review excluded files before publication.",file=sys.stderr)

if __name__=="__main__":
    main()
