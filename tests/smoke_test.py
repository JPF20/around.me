# Playwright smoke tests at phone size. Overpass is mocked. Run: python3 -m pytest tests/smoke_test.py -q
import http.server, threading, functools, os, json, pytest
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ESTRELA = {"latitude": 38.7148, "longitude": -9.1592}       # inside Jardim da Estrela
BASILICA = {"latitude": 38.71300, "longitude": -9.16070}     # pavement by the Basílica
OUTSIDE = {"latitude": 38.75, "longitude": -9.10}

def sq(lat, lon, d=0.00012):
    return [{"lat": lat - d, "lon": lon - d}, {"lat": lat - d, "lon": lon + d}, {"lat": lat + d, "lon": lon + d},
            {"lat": lat + d, "lon": lon - d}, {"lat": lat - d, "lon": lon - d}]
FIXTURE = {"elements": [
    {"type": "way", "id": 1, "tags": {"building": "church"}, "geometry": sq(38.71317, -9.16060)},
    {"type": "way", "id": 2, "tags": {"building": "yes"}, "geometry": sq(38.71270, -9.16110, 0.00006)},
    {"type": "way", "id": 3, "tags": {"highway": "secondary", "name": "Calçada da Estrela"},
     "geometry": [{"lat": 38.7128, "lon": -9.1615}, {"lat": 38.7140, "lon": -9.1590}]},
]}

@pytest.fixture(scope="module")
def url():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    h.log_message = lambda *a: None
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), h)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{s.server_port}/index.html"
    s.shutdown()

@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        b = p.chromium.launch()
        yield b
        b.close()

CML_B = {"features": [{"id": 1, "properties": {"OBJECTID": 1, "MORADA": "Praça da Estrela, 12"},
          "geometry": {"type": "Polygon", "coordinates": [[[g["lon"], g["lat"]] for g in sq(38.71317, -9.16060)]]}}]}
CML_V = {"features": [{"properties": {"OBJECTID": 9, "DESIGNACAO": "Rua de João de Deus"},
          "geometry": {"type": "MultiLineString", "coordinates": [[[-9.1615, 38.7128], [-9.1590, 38.7140]]]}}]}

BEJA = {"latitude": 38.0151, "longitude": -7.8632}
def wd(q, label, lon, lat, **extra):
    row = {"item": {"value": f"http://www.wikidata.org/entity/{q}"}, "itemLabel": {"value": label},
           "coord": {"value": f"Point({lon} {lat})"}, "kind": {"value": extra.pop("kind", "building")}}
    row.update({k: {"value": v} for k, v in extra.items()})
    return row
WIKIDATA = {"results": {"bindings": [
    wd("Q1", "Castelo de Beja", -7.8634, 38.0153, inception="1310-01-01T00:00:00Z", heritageLabel="Monumento Nacional"),
    wd("Q3", "Jardim Público de Beja", -7.8700, 38.0100, kind="garden"),
]}}

def page(browser, geo=None, overpass="ok", cml="down"):
    ctx = browser.new_context(viewport={"width": 390, "height": 844},
                              geolocation=geo, permissions=["geolocation"] if geo else [])
    pg = ctx.new_page()
    pg.set_default_timeout(8000)
    if overpass == "ok":
        pg.route("**/overpass-api.de/**", lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps(FIXTURE)))
    else:
        pg.route("**/overpass-api.de/**", lambda r: r.fulfill(status=504, body="busy"))
    if cml == "ok":
        pg.route("**/Edificado_e_Vias/FeatureServer/0/**", lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps(CML_B)))
        pg.route("**/Edificado_e_Vias/FeatureServer/1/**", lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps(CML_V)))
    else:
        pg.route("**/services.arcgis.com/**", lambda r: r.abort())
    pg.route("**/fonts.googleapis.com/**", lambda r: r.abort())
    pg.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
    pg.route("**/tiles.openfreemap.org/**", lambda r: r.abort())
    pg.route("**/query.wikidata.org/**", lambda r: r.fulfill(status=200, content_type="application/sparql-results+json", body=json.dumps(WIKIDATA)))
    return pg

def first_name(pg):
    pg.wait_for_selector("#list li")
    return pg.inner_text("#list li:first-child .nm")

def test_inside_garden_lists_garden_first(browser, url):
    pg = page(browser, ESTRELA); pg.goto(url)
    assert first_name(pg) == "Jardim da Estrela"

def test_heritage_footprint_is_drawn_dark(browser, url):
    pg = page(browser, BASILICA); pg.goto(url)
    pg.wait_for_selector("#plan path.bld.on")
    assert pg.locator("#plan path.bld").count() >= 2

def test_street_name_is_drawn(browser, url):
    pg = page(browser, BASILICA); pg.goto(url)
    pg.wait_for_selector("#plan text.sname")
    assert "Calçada da Estrela".upper() in pg.text_content("#plan text.sname").upper()

def test_tap_list_opens_card_and_back_closes(browser, url):
    pg = page(browser, BASILICA); pg.goto(url)
    pg.wait_for_selector("#list li"); pg.click("#list li:first-child")
    pg.wait_for_selector("#sheet .card h2")
    pg.click("#back")
    pg.wait_for_selector("#sheet", state="hidden")

def test_location_denied_falls_back_to_estrela(browser, url):
    pg = page(browser); pg.goto(url)
    pg.wait_for_selector("#status:has-text('Location is off')")
    assert pg.locator("#list li").count() > 0

def test_outside_zone_shows_nothing_mapped(browser, url):
    pg = page(browser, OUTSIDE); pg.goto(url)
    pg.wait_for_selector("#status:has-text('Nothing mapped here yet')")
    assert pg.locator("#list li").count() == 0

def test_city_plan_source_is_used_first(browser, url):
    pg = page(browser, BASILICA, overpass="down", cml="ok"); pg.goto(url)
    pg.wait_for_selector("#plan path.bld.on")
    assert "JOÃO DE DEUS" in pg.text_content("#plan text.sname").upper()

def test_overpass_down_still_lists_places(browser, url):
    pg = page(browser, ESTRELA, overpass="down"); pg.goto(url)
    assert first_name(pg) == "Jardim da Estrela"
    pg.wait_for_selector("#status:has-text('Street plan unavailable')")

def test_lang_toggle_changes_header(browser, url):
    pg = page(browser, ESTRELA); pg.goto(url); pg.wait_for_selector("#list li")
    pg.click("#lang")
    assert pg.inner_text("#title") == "À TUA VOLTA"

def test_compass_button_hidden_when_heading_arrives(browser, url):
    pg = page(browser, ESTRELA); pg.goto(url); pg.wait_for_selector("#list li")
    pg.evaluate("""() => { const e = new Event('deviceorientation'); Object.defineProperty(e, 'webkitCompassHeading', {value: 90}); dispatchEvent(e); }""")
    pg.wait_for_timeout(2000)
    assert not pg.is_visible("#compass")

def test_ios_compass_button_shows_then_hides(browser, url):
    pg = page(browser, ESTRELA)
    pg.add_init_script("window.DeviceOrientationEvent = class{}; DeviceOrientationEvent.requestPermission = async () => 'denied';")
    pg.goto(url); pg.wait_for_selector("#compass", state="visible")
    pg.click("#compass"); pg.wait_for_selector("#compass", state="hidden")

def test_no_console_errors_and_no_undefined(browser, url):
    pg = page(browser, BASILICA); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(url); pg.wait_for_selector("#plan path.bld")
    assert errs == []
    assert "undefined" not in pg.inner_text("body")

def test_tapping_garden_fill_moves_the_plan(browser, url):
    pg = page(browser, ESTRELA); pg.goto(url); pg.wait_for_selector("#plan path.gdn")
    box = pg.locator("#plan").bounding_box()
    pg.mouse.click(box["x"] + box["width"] * 0.2, box["y"] + box["height"] * 0.8)
    pg.wait_for_selector("#status:has-text('Showing the spot you tapped')")
    assert pg.is_hidden("#sheet")


def test_beja_lists_heritage_from_wikidata(browser, url):
    pg = page(browser, BEJA, overpass="down"); pg.goto(url)
    assert first_name(pg) == "Castelo de Beja"
    assert "1310" in pg.inner_text("#list li:first-child")
    pg.click("#list li:first-child"); pg.wait_for_selector("#sheet .card")
    assert "Monumento Nacional" in pg.inner_text("#sheet")
    assert pg.locator("#sheet a[href='https://www.wikidata.org/wiki/Q1']").count() == 1

def test_at_link_opens_that_spot(browser, url):
    pg = page(browser, ESTRELA, overpass="down"); pg.goto(url + "?at=38.0151,-7.8632")
    assert first_name(pg) == "Castelo de Beja"
