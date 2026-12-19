# Lisboa field guide

Point your phone down a street in Lisbon and see a label for the building, garden or notable tree in front of you. Pilot area: Estrela · Lapa · Príncipe Real.

Data: Câmara Municipal de Lisboa open data (green spaces, tree inventory, heritage and Valmor prize layers). Map: © OpenStreetMap contributors, © CARTO.

- `index.html`, `src/` — the app (no build step)
- `build/build_data.py` — merges `raw/` + `curated/` into `data/places.json`
- Tests: `node --test tests/*.test.js` and `python3 -m pytest tests/`
