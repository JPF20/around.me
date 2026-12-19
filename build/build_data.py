"""Merge raw CML open data + curated layer into data/places.json (pilot zone)."""
import json, math, os, re, unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BBOX = (38.706, 38.722, -9.166, -9.143)
SRC = {
    "gardens": {"label": "CML · Espaços verdes", "url": "https://gisapps.cm-lisboa.pt/arcgis/rest/services/Arcgis_Online/OP_Total/MapServer/12"},
    "trees": {"label": "CML · Arvoredo", "url": "https://dados.cm-lisboa.pt/dataset/arvoredo"},
    "mn": {"label": "CML · Monumentos Nacionais", "url": "https://services.arcgis.com/1dSrzEWVQn5kHHyK/arcgis/rest/services/Patrimonio/FeatureServer/12"},
    "iip": {"label": "CML · Imóveis de Interesse Público", "url": "https://services.arcgis.com/1dSrzEWVQn5kHHyK/arcgis/rest/services/Patrimonio/FeatureServer/11"},
    "valmor": {"label": "CML · Prémios Valmor", "url": "https://dados.cm-lisboa.pt/dataset/premio-valmor-cml"},
    "im": {"label": "CML · Interesse Municipal", "url": "https://dados.cm-lisboa.pt/dataset/imoveis-e-conjuntos-de-interesse-municipal"},
}
STATUS = {"mn": {"en": "National Monument", "pt": "Monumento Nacional"},
          "iip": {"en": "Monument of Public Interest", "pt": "Monumento de Interesse Público"},
          "im": {"en": "Municipal Interest", "pt": "Interesse Municipal"}}
ABBR = re.compile(r"(\b(arq|arqs|D|séc|Sra|eng|Av|S|B|A|Nª|Sta)\.)$")

def load(name):
    return json.load(open(os.path.join(ROOT, name), encoding="utf-8"))

def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")[:60]

def inside(lat, lon):
    return BBOX[0] <= lat <= BBOX[1] and BBOX[2] <= lon <= BBOX[3]

def dist(a, b):
    k = 111320
    return math.hypot((a[0] - b[0]) * k, (a[1] - b[1]) * k * math.cos(math.radians(a[0])))

def blurb_pt(d):
    d = (d or "").strip()
    if not d or not d.endswith((".", ";")) or ABBR.search(d):
        return None
    d = re.sub(r",(?=\S)", ", ", d).rstrip(";").strip()
    return d if d.endswith(".") else d + "."

def f(value, src):
    return {"value": value, "source": SRC[src]}

def gardens():
    trees = {t["n"]: t for t in load("raw/garden_trees.json")}
    out = []
    for g in load("raw/gardens.json"):
        lat, lon = g["c"]
        if not inside(lat, lon):
            continue
        parts = [p.strip() for p in re.split(r"\s+-\s+|\s+/\s+", g["n"]) if p.strip()]
        title = parts[-1]
        fields = {"area": f(f"{g['a'] / 10000:.2f} ha" if g["a"] >= 10000 else f"{g['a']:,} m²".replace(",", " "), "gardens"),
                  "address": f(g["m"], "gardens")}
        if len(parts) > 1:
            fields["official"] = f(" · ".join(parts[:-1]), "gardens")
        t = trees.get(g["n"], {})
        species = [s.split("|")[0] for s in t.get("top", []) if not s.startswith("Não identificada")]
        if t.get("trees"):
            fields["recorded"] = f({"en": f"{t['trees']} trees in the city inventory", "pt": f"{t['trees']} árvores no inventário municipal"}, "trees")
        out.append({"id": slug(title), "type": "garden", "lat": lat, "lon": lon, "polygon": g["r"],
                    "name": {"pt": title}, "fields": fields, "species": species[:4]})
    return out

def buildings():
    merged = []
    for n, lat, lon, layers, award, addr, desc in load("raw/buildings.json"):
        if not inside(lat, lon):
            continue
        layer = layers.split("+")[0]
        hit = next((m for m in merged if dist((m["lat"], m["lon"]), (lat, lon)) < 5), None)
        if hit is None:
            hit = {"id": slug(n.split(",")[0]), "type": "building", "lat": lat, "lon": lon,
                   "name": {"pt": re.sub(r"[«»]", "", n).split(" ( ver")[0].strip()}, "fields": {}}
            merged.append(hit)
        fl = hit["fields"]
        if layer in STATUS and "status" not in fl:
            fl["status"] = f(STATUS[layer], layer)
        if award:
            yr = re.search(r"(18|19|20)\d\d", award)
            fl["award"] = f(re.sub(r"\s+", " ", award).strip().rstrip("."), "valmor")
            if yr and "year" not in hit:
                hit["year"] = yr.group(0)
        if addr and "address" not in fl:
            fl["address"] = f(addr.strip().rstrip(";"), layer)
        b = blurb_pt(desc)
        if b and "blurb" not in hit:
            hit["blurb"] = {"pt": b}
            hit["blurb_source"] = SRC[layer]
    ids = {}
    for m in merged:
        ids[m["id"]] = ids.get(m["id"], 0) + 1
        if ids[m["id"]] > 1:
            m["id"] += f"-{ids[m['id']]}"
    return merged

def trees(cur):
    out = []
    for t in cur["trees"]:
        if not t.get("notable") or not inside(t["lat"], t["lon"]):
            continue
        fields = {"species": f(t["species"], "trees"), "common": f(t["common"], "trees")}
        if t.get("trunk_cm"):
            fields["trunk"] = f({"en": f"{t['trunk_cm']} cm around", "pt": f"{t['trunk_cm']} cm de perímetro"}, "trees")
        fields["garden"] = f(t["garden"], "trees")
        out.append({"id": t["id"], "type": "tree", "lat": t["lat"], "lon": t["lon"],
                    "name": t["name"], "fields": fields, "review": t.get("review", "pending")})
    return out

def main():
    cur = load("curated/places_curated.json")
    places = gardens() + buildings() + trees(cur)
    by_id = {p["id"]: p for p in places}
    for pid, o in cur.get("overrides", {}).items():
        if pid in by_id:
            by_id[pid].update(o)
    with open(os.path.join(ROOT, "data", "places.json"), "w", encoding="utf-8") as fh:
        json.dump(places, fh, ensure_ascii=False, separators=(",", ":"))
    print(f"{len(places)} places: " + ", ".join(f"{t} {sum(p['type'] == t for p in places)}" for t in ("building", "garden", "tree")))

if __name__ == "__main__":
    main()
