#!/usr/bin/env python3
"""Import public legal-entity church names, not a register of confirmed affiliations.
Accept CSV/TXT files with named denomination, locality and county columns.
Only explicit Pentecostal churches/branches are exported, never contact details or individuals.
"""
import argparse
import collections
import csv
import datetime
import io
import json
import pathlib
import re
import tempfile
import unicodedata
import urllib.parse
import urllib.request
import zipfile

DATASET = "74d13a1a-8a0c-4ffe-805c-c9795672df83"
SOURCE = "https://data.europa.eu/data/datasets/" + DATASET
COUNTIES = "Alba|Arad|Argeș|Bacău|Bihor|Bistrița-Năsăud|Botoșani|Brașov|Brăila|București|Buzău|Călărași|Caraș-Severin|Cluj|Constanța|Covasna|Dâmbovița|Dolj|Galați|Giurgiu|Gorj|Harghita|Hunedoara|Ialomița|Iași|Ilfov|Maramureș|Mehedinți|Mureș|Neamț|Olt|Prahova|Satu Mare|Sălaj|Sibiu|Suceava|Teleorman|Timiș|Tulcea|Vaslui|Vâlcea|Vrancea".split("|")
ABBR = "AB AR AG BC BH BN BT BV BR B BZ CL CS CJ CT CV DB DJ GL GR GJ HR HD IL IS IF MM MH MS NT OT PH SM SJ SB SV TR TM TL VS VL VN".split()

def norm(value):
    return " ".join(re.sub(r"[^a-z0-9]+", " ", "".join(c for c in unicodedata.normalize("NFD", str(value or "").lower()) if not unicodedata.combining(c))).split())

COUNTY_MAP = {norm(c): c for c in COUNTIES}
COUNTY_MAP.update({norm(a): c for a, c in zip(ABBR, COUNTIES)})

def county(value):
    n = re.sub(r"^(judetul|judet|jud|municipiul|mun)\s+", "", norm(value))
    if n.startswith("sector ") or n == "bucuresti si ilfov":
        return "București" if n.startswith("sector ") else ""
    return COUNTY_MAP.get(n, "")

def church_name(value):
    n = norm(value)
    if not re.search(r"\bpenticostal(?:a|e|i|ului|elor)?\b", n):
        return False
    # Restrict to clearly named congregations or branches, not foundations,
    # regional administrations, schools, media, charities or individuals.
    if not re.match(r"^(?:cultul crestin penticostal\s+)?(?:biserica|filiala|adunarea)\b", n):
        return False
    if re.search(r"\b(?:asociatia|fundatia|comunitatea regionala|societatea|srl|pfa|seminarul|institutul|liceul|scoala)\b", n):
        return False
    return True

def column(headers, aliases):
    return next((i for i, h in enumerate(headers) if norm(h) in aliases), None)

NAME = {"denumire", "denumirea", "denumire contribuabil", "denumire platitor", "denumire agent economic", "nume firma", "denumire firma", "denumire operator economic"}
LOC = {"localitate", "localitatea", "denumire localitate", "nume localitate", "localitate sediu", "localitate domiciliu fiscal", "loc", "localit", "localitate fiscala"}
COUNTY = {"judet", "judetul", "denumire judet", "nume judet", "judet sediu", "judet domiciliu fiscal", "cod judet", "jud", "judet fiscal"}

def find_schema(sample):
    for delimiter in ["^", "|", ";", "\t", ","]:
        for i, row in enumerate(csv.reader(sample.splitlines()[:8], delimiter=delimiter)):
            a, b, c = column(row, NAME), column(row, LOC), column(row, COUNTY)
            if a is not None and b is not None and c is not None:
                return delimiter, i, a, b, c
    raise ValueError("Unknown fiscal file header; no positional guessing permitted.")

def decode_stream(stream):
    sample = stream.read(65536)
    stream.seek(0)
    for enc in ["utf-8-sig", "cp1250", "iso-8859-2"]:
        try:
            sample.decode(enc)
            return io.TextIOWrapper(stream, encoding=enc, errors="strict", newline="")
        except UnicodeDecodeError:
            continue
    raise ValueError("Unknown character encoding")

def clean(value, limit):
    return " ".join(str(value).split())[:limit]

def parse(stream, source="mf"):
    text = decode_stream(stream)
    try:
        schema = find_schema(text.read(65536))
        text.seek(0)
        delimiter, header, a, b, c = schema
        records = []
        for i, row in enumerate(csv.reader(text, delimiter=delimiter)):
            if i <= header or len(row) <= max(a, b, c):
                continue
            name = clean(row[a], 300)
            if not church_name(name):
                continue
            co = county(row[c])
            loc = clean(row[b], 150)
            if not co or not loc or not re.search(r"[A-Za-z]", norm(loc)):
                continue
            records.append({"name": name, "locality": loc, "county": co, "source": source})
        return records
    finally:
        text.detach()

def import_file(path):
    if zipfile.is_zipfile(path):
        out = []
        with zipfile.ZipFile(path) as z:
            for item in z.infolist():
                if item.is_dir() or not item.filename.lower().endswith((".csv", ".txt")):
                    continue
                if item.file_size > 2_000_000_000:
                    raise ValueError("Excessive archive member")
                with z.open(item) as stream:
                    out.extend(parse(stream))
        return out
    with open(path, "rb") as stream:
        return parse(stream)

def fetch(url):
    parsed = urllib.parse.urlparse(url)
    if parsed.scheme != "https" or parsed.hostname not in {"data.gov.ro", "www.data.gov.ro", "mfinante.gov.ro", "www.mfinante.gov.ro", "static.anaf.ro"}:
        raise ValueError("Unapproved official data host")
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Repertoriu/1.0 public church directory research"}), timeout=90)

def get_resources():
    url = "https://data.gov.ro/api/3/action/package_show?id=" + DATASET
    with fetch(url) as response:
        metadata = json.load(response)
    if not metadata.get("success"):
        raise ValueError("Official dataset unavailable")
    resources = metadata["result"]["resources"]
    selected = []
    for part in ("a", "b"):
        def match(r):
            n = r.get("name", "").lower()
            return re.search(r"2026_" + part + r"(?:_|\.|\s)", n)
        candidates = [r for r in resources if match(r)]
        # Prefer July updates over June only where the updated resource exists.
        candidates.sort(key=lambda r: ("iulie" not in r["name"].lower(), "csv" not in r.get("format", "").lower()))
        if not candidates:
            raise ValueError("Missing official fiscal partition " + part)
        selected.append(candidates[0]["url"])
    return selected

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--fetch", action="store_true")
    parser.add_argument("--output", type=pathlib.Path, required=True)
    parser.add_argument("files", nargs="*", type=pathlib.Path)
    a = parser.parse_args()
    if not a.fetch and not a.files:
        parser.error("Provide public fiscal CSV/TXT files or --fetch")
    rows = []
    for p in a.files:
        rows.extend(import_file(p))
    if a.fetch:
        with tempfile.TemporaryDirectory() as tmp:
            for i, url in enumerate(get_resources()):
                p = pathlib.Path(tmp) / str(i)
                with fetch(url) as stream, p.open("wb") as output:
                    total = 0
                    while chunk := stream.read(1024 * 1024):
                        total += len(chunk)
                        if total > 1_500_000_000:
                            raise ValueError("Download exceeds safety limit")
                        output.write(chunk)
                rows.extend(import_file(p))
    unique = {}
    for row in rows:
        key = tuple(norm(row[x]) for x in ("name", "locality", "county"))
        unique.setdefault(key, row)
    records = sorted(unique.values(), key=lambda r: (norm(r["county"]), norm(r["locality"]), norm(r["name"])))
    coverage = collections.Counter(r["county"] for r in records)
    if len(records) < 300 or len(records) > 15000 or len(coverage) < 25:
        raise ValueError("Insufficient or anomalous national coverage; do not replace the existing directory")
    pack = {"schema": 1, "complete": False, "updated": datetime.date.today().isoformat(),
            "sources": {"mf": {"label": "Ministerul Finanțelor · denumire fiscală, afiliere neconfirmată", "url": SOURCE, "official": False}},
            "records": records}
    a.output.parent.mkdir(parents=True, exist_ok=True)
    a.output.write_text(json.dumps(pack, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"records": len(records), "county_coverage": dict(coverage)}, ensure_ascii=False))

if __name__ == "__main__":
    main()
