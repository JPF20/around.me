# Lisboa app v1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A shareable, phone-first web page for the Estrela / Lapa / Príncipe Real area. It uses GPS and the compass to show a museum-label card for the building, garden or notable tree in front of you.

**Architecture:** A static site with no backend. A Python build script turns open datasets plus a hand-curated JSON file into one `data/places.json`. The page loads it and runs pure JS functions (geometry, picking, text) that are unit-tested in Node, plus a thin UI layer (Leaflet map + card sheet).

**Tech Stack:** HTML/CSS/vanilla JS (ES modules), Leaflet 1.9 from cdnjs, Node `node:test` for unit tests, Python 3 for the data build, Playwright for a smoke test at phone size.

**Spec:** `docs/superpowers/specs/2026-12-19-lisboa-app-design.md`

## Global Constraints

- Phone first: layout designed at 390 × 844 px. Desktop is secondary.
- Language: English by default; the EN/PT toggle switches every UI string and every card text.
- Every fact on a card has a `source` link. A field with no source is shown with the tag "unverified" or left out.
- Pilot zone bounding box: lat 38.706–38.722, lon −9.166 to −9.143 (Estrela, Lapa, Príncipe Real).
- Trees in v1: only notable or classified trees (curated). Each garden lists its main species. No full street-tree layer.
- Look: museum label. Off-white `#F7F5F0` card on a neutral light map, black text `#111`, small type (13–15 px body, 11 px tags), tag line at top (`TYPE · YEAR`), lots of empty space. Gardens get a green accent `#2F6B3A`; buildings stay black; trees get a line drawing. Original identity, not a copy of wacomo.
- "In front of you": the nearest item within a ±30° cone of the compass heading, up to 150 m. With no heading, fall back to the nearest item within 150 m. Beyond that, show "Nothing mapped here yet".
- No accounts, no live API calls at runtime, no tracking.

## Review Focus

1. Location permission denied or unavailable → the page must still work by tapping the map, with one clear line explaining why (test in Task 4).
2. iOS compass needs `DeviceOrientationEvent.requestPermission()` from a user tap → a "Enable compass" button; if refused, fall back to nearest (test in Task 4).
3. Standing outside the pilot zone → "Nothing mapped here yet. Pilot area: Estrela · Lapa · Príncipe Real", never an empty card (test in Task 2).
4. Garden polygons: being *inside* a garden must pick that garden, even if a building centroid is nearer (test in Task 2).
5. Missing PT translation for a field → fall back to EN, never show `undefined` (test in Task 3).

---

### Task 0: Hosting check (spike, throwaway)

Find out whether a published artifact page gets geolocation, device orientation and map tiles. Location is essential to the spec.

- [ ] Publish a one-file test page that shows `navigator.geolocation` results, the `deviceorientation` alpha/`webkitCompassHeading`, and one Leaflet map with CARTO light tiles (`https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png`).
- [ ] João opens it on his phone and reports what he sees for each of the three.
- [ ] Decision: if all three work, host as an artifact. Otherwise host on GitHub Pages, and the artifact only links to it. Record the decision in the spec under "Riscos".

### Task 1: Mockup (design checkpoint with João)

**Files:** Create: `mockup/index.html` (static, no data)

- [ ] Build three static phone screens: (a) map + card sheet for a building, (b) garden card, (c) tree card with line drawing. Use real example content from the pilot zone (Jardim da Estrela, Basílica da Estrela, one notable tree), marked as sample.
- [ ] Publish and send it to João; collect his changes.
- [ ] Update the Global Constraints "Look" line with what he decided, then commit.

### Task 2: Geometry and picking

**Files:**
- Create: `src/geo.js`
- Test: `tests/geo.test.js`

**Interfaces:**
- Produces:
  - `distanceM(a: {lat,lon}, b: {lat,lon}) -> number` (haversine, metres)
  - `bearingDeg(a, b) -> number` (0–360, 0 = north)
  - `pointInPolygon(p: {lat,lon}, ring: [lon,lat][]) -> boolean`
  - `pickInFront(pos: {lat,lon}, headingDeg: number|null, places: Place[], opts?: {coneDeg=30, maxM=150}) -> Place|null`
  - `Place = { id, type: "building"|"garden"|"tree", lat, lon, polygon?: [lon,lat][], name: {en,pt}, ... }`

- [ ] **Step 1: Write failing tests**

```js
test('distance Estrela basilica → garden gate ≈ 120–200 m', ...)
test('bearing due east is 90', () => assert.equal(Math.round(bearingDeg({lat:38.71,lon:-9.16},{lat:38.71,lon:-9.15})), 90))
test('inside garden polygon picks garden over nearer building', ...)
test('heading null → nearest within 150 m', ...)
test('heading 0 ignores item 40° off-axis, picks one 10° off-axis', ...)
test('nothing within 150 m → null', ...)
```

- [ ] **Step 2:** `node --test tests/` → FAIL (module missing)
- [ ] **Step 3:** Implement in `src/geo.js`. In `pickInFront`, check polygons containing `pos` first, then the cone, then the nearest.
- [ ] **Step 4:** `node --test tests/` → PASS
- [ ] **Step 5:** Commit `add geometry and in-front picking`

### Task 3: Card text and language

**Files:**
- Create: `src/card.js`, `src/i18n.js`
- Test: `tests/card.test.js`

**Interfaces:**
- Consumes: `Place` from Task 2
- Produces:
  - `t(key: string, lang: "en"|"pt") -> string`
  - `cardModel(place: Place, lang) -> { tag: string, title: string, lines: string[], species?: string[], blurb?: string, sources: {label,url}[], unverified: string[] }`
  - `renderCard(model) -> string` (HTML)

- [ ] **Step 1: Failing tests:** garden tag is `"GARDEN · 1852"`; building lines include author and style; a PT request with `name.pt` missing returns `name.en`; a field with no source is listed in `unverified`; `renderCard` escapes `<` in text.
- [ ] **Step 2:** run → FAIL
- [ ] **Step 3:** Implement. The tag is the uppercase type label from `i18n.js` + `· year` when present.
- [ ] **Step 4:** run → PASS
- [ ] **Step 5:** Commit `add card model and EN/PT strings`

### Task 4: Page (map, location, compass, sheet)

**Files:**
- Create: `index.html`, `src/app.js`, `src/style.css`
- Test: `tests/smoke.spec.py` (Playwright, 390×844)

**Interfaces:**
- Consumes: `pickInFront` (Task 2), `cardModel`, `renderCard`, `t` (Task 3), `data/places.json` (Task 5; use `data/sample.json` until then)

- [ ] **Step 1: Failing smoke tests:** with mocked geolocation inside the Jardim da Estrela the sheet shows the garden title; with geolocation denied the explanation line shows and tapping the map opens a card; with a position outside the zone it shows "Nothing mapped here yet"; the EN/PT toggle changes the tag text.
- [ ] **Step 2:** run → FAIL
- [ ] **Step 3:** Implement: Leaflet map with CARTO light tiles; the user's dot and a heading wedge; `watchPosition`; an "Enable compass" button that calls `DeviceOrientationEvent.requestPermission` where it exists; re-pick on position or heading change, throttled to 4 per second; the card sheet slides up from the bottom; the type filter (All / Buildings / Gardens / Trees). The style follows the Look constraint and the Task 1 decisions.
- [ ] **Step 4:** run → PASS
- [ ] **Step 5:** Commit `add map page with location and compass`

### Task 5: Data build for the pilot zone

**Files:**
- Create: `build/build_data.py`, `curated/places_curated.json`, `data/places.json` (output)
- Test: `tests/test_build.py`

**Interfaces:**
- Produces: `data/places.json` = `Place[]` (Task 2 shape) with `sources` on every field.

- [ ] **Step 1: Fetch sources** into `raw/` (untrusted, own folder): CML Arvoredo (`.../Ambiente_DMEVAE/FeatureServer/0/query?...&f=geojson`, clipped by bbox), the CML principais áreas verdes layer, Prémios Valmor, Imóveis de interesse municipal and património layers, and OSM buildings via Overpass for the bbox. If the workspace network blocks a host, get the file through the browser and note it in the commit.
- [ ] **Step 2: Failing tests:** every place is inside the bbox; every non-empty field has a source; there are no duplicate ids; curated values override raw ones; trees appear only if `notable: true` in curated or classified in the source.
- [ ] **Step 3:** Implement `build_data.py` (merge raw + curated, clip, normalise names, write JSON).
- [ ] **Step 4:** Draft the curated entries for the zone's gardens and notable buildings (author, year, idea of the project, main species) with a source link each. Mark each draft `"review": "pending"`.
- [ ] **Step 5:** Tests PASS, then commit `add pilot data build`.

### Task 6: João's review and publish

- [ ] Send João the list of curated texts with `"review": "pending"`; apply his corrections; set `"review": "ok"`.
- [ ] Publish (artifact or GitHub Pages, as decided in Task 0); João tests it walking around Estrela.
- [ ] Fix what he finds, then republish.
