import json, os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "places.json")
BBOX = (38.706, 38.722, -9.166, -9.143)

def build():
    subprocess.run([sys.executable, "-I", os.path.join(ROOT, "build", "build_data.py")], check=True, cwd=ROOT)
    return json.load(open(OUT, encoding="utf-8"))

P = build()

def test_has_all_three_types():
    types = {p["type"] for p in P}
    assert types == {"building", "garden", "tree"}

def test_every_place_inside_bbox():
    for p in P:
        assert BBOX[0] <= p["lat"] <= BBOX[1] and BBOX[2] <= p["lon"] <= BBOX[3], p["id"]

def test_every_field_has_a_source():
    for p in P:
        for k, f in p.get("fields", {}).items():
            assert f.get("source", {}).get("url", "").startswith("https://"), (p["id"], k)

def test_no_duplicate_ids():
    ids = [p["id"] for p in P]
    assert len(ids) == len(set(ids))

def test_duplicate_heritage_records_are_merged():
    # Casa Ventura Terra appears in two layers at the same spot
    near = [p for p in P if p["type"] == "building" and abs(p["lat"] - 38.72049) < 1e-4 and abs(p["lon"] + 9.15317) < 1e-4]
    assert len(near) == 1

def test_curated_overrides_raw():
    g = next(p for p in P if p["id"] == "jardim-da-estrela")
    assert g["name"]["en"] == "Jardim da Estrela"

def test_trees_only_from_curated_notable_list():
    cur = json.load(open(os.path.join(ROOT, "curated", "places_curated.json"), encoding="utf-8"))
    notable = {t["id"] for t in cur["trees"] if t.get("notable")}
    assert {p["id"] for p in P if p["type"] == "tree"} == notable

def test_garden_species_exclude_unidentified():
    for p in P:
        if p["type"] == "garden":
            assert "Não identificada" not in p.get("species", [])

def test_blurbs_never_end_mid_abbreviation():
    for p in P:
        b = (p.get("blurb") or {}).get("pt", "")
        assert not b.endswith((" arq.", " arqs.", " D.", " séc.", " Sra.", " eng.", " B.", " A.")), p["id"]
