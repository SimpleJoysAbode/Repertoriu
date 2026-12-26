#!/usr/bin/env python3
"""Compare original OpenSong ZIP and the published pack, without printing lyrics."""
import argparse, collections, gzip, hashlib, html, json, re, xml.etree.ElementTree as ET, zipfile
from pathlib import Path

def blocks(text, source=False):
    out, tag, lines = [], None, []
    for line in text.replace("\r\n", "\n").replace("\r", "\n").split("\n"):
        marker = re.fullmatch(r"\[([^\]]+)\]", line.strip())
        if marker:
            if tag is not None or lines:
                out.append((tag, "\n".join(lines)))
            tag, lines = marker[1], []
            continue
        if not line.strip() or source and line.startswith((";", ".")):
            continue
        if source:
            line = re.sub(r"\|\|?", "\n", (line[1:] if line.startswith(" ") else line).rstrip(" \t"))
        lines.append(line)
    if tag is not None or lines:
        out.append((tag, "\n".join(lines)))
    return out

def heading(tag):
    if tag is None:
        return None
    m = re.fullmatch(r"([VCBPT])\s*(\d*)", tag.strip(), re.I)
    if m:
        return {"V":"Strofa","C":"Refren","B":"Punte","P":"Punte – Pre-refren","T":"Final"}[m[1].upper()] + (" " + m[2] if m[2] else "")
    if tag.isdigit():
        return "Strofa " + tag
    return "Strofa - " + tag

def audit(archive, pack, manifest):
    assert hashlib.sha256(archive.read_bytes()).hexdigest() == manifest["sourceArchive"]["sha256"], "ZIP hash mismatch"
    assert hashlib.sha256(pack.read_bytes()).hexdigest() == manifest["packed"]["sha256"], "Pack hash mismatch"
    with gzip.open(pack, "rt", encoding="utf-8") as stream:
        songs = json.load(stream)["songs"]
    stats, differences = collections.Counter(), []
    with zipfile.ZipFile(archive) as z:
        assert len(z.infolist()) == manifest["sourceArchive"]["files"]
        assert len(songs) == manifest["packed"]["count"]
        assert len({r["filename"] for r in songs}) == len(songs)
        for r in songs:
            data = z.read(r["filename"])
            try:
                raw = ET.fromstring(data).find("lyrics").text or ""
            except ET.ParseError:
                match = re.search(rb"<lyrics>(.*?)</lyrics>", data, re.S | re.I)
                if match is None:
                    raise ValueError("Missing source lyrics for " + r["sourceId"])
                raw = html.unescape(match[1].decode("utf-8-sig"))
                stats["malformed_xml_recovered"] += 1
            a, b = blocks(raw, True), blocks(r["lyrics"])
            stats["sections"] += len(a)
            if len(a) != len(b):
                differences.append((r["sourceId"], "section count"))
                continue
            exact = True
            for (tag, original), (label, packed) in zip(a, b):
                if heading(tag) != label or re.sub(r"\s+", " ", original).strip() != re.sub(r"\s+", " ", packed).strip():
                    differences.append((r["sourceId"], "section label or text"))
                    break
                exact = exact and original == packed
            else:
                stats["exact" if exact else "whitespace_only"] += 1
    print(json.dumps({"songs": len(songs), **stats, "differences": differences}, indent=2))
    assert not differences, "Source comparison failed"
    return stats

if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("archive", type=Path);p.add_argument("pack", type=Path)
    p.add_argument("--manifest", type=Path, default=Path("web/catalog/manifest.json"))
    a = p.parse_args()
    audit(a.archive, a.pack, json.loads(a.manifest.read_text(encoding="utf-8")))
