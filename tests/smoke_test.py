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
    {"type": "node", "id": 50, "lat": 38.71305, "lon": -9.16080, "tags": {"amenity": "restaurant", "name": "Tasca do Largo"}},
    {"type": "node", "id": 51, "lat": 38.71290, "lon": -9.16050, "tags": {"amenity": "cafe", "name": "Café da Estrela"}},
    {"type": "node", "id": 52, "lat": 38.71330, "lon": -9.16120, "tags": {"amenity": "restaurant", "name": "Café de São Bento"}},
    {"type": "way", "id": 4, "tags": {"road": "secondary"}, "geometry": [{"lat": 38.7128, "lon": -9.1615}, {"lat": 38.7140, "lon": -9.1590}]},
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
    wd("Q6", "Ermida de Santo André", -7.8200, 38.0000, heritageLabel="Monumento Nacional"),
]}}

OSRM = {"code": "Ok", "routes": [{"distance": 420, "duration": 300,
    "geometry": {"coordinates": [[-7.8632, 38.0151], [-7.8632, 38.0152], [-7.8634, 38.0153]]},
    "legs": [{"steps": [
        {"maneuver": {"type": "depart", "location": [-7.8632, 38.0151]}, "name": "Largo de Santa Maria"},
        {"maneuver": {"type": "turn", "modifier": "left", "location": [-7.8632, 38.0152]}, "name": "Rua do Castelo"},
        {"maneuver": {"type": "arrive", "location": [-7.8634, 38.0153]}, "name": ""}]}]}]}

import base64
PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==")
ROUTED = []
SUMMARY = {"type": "standard", "extract": "A Basílica da Estrela é uma basílica em Lisboa. Foi mandada construir por D. Maria I. Tem uma cúpula visível do rio. Esta quarta frase não deve aparecer.",
           "thumbnail": {"source": "https://upload.wikimedia.org/x/thumb.jpg"}, "content_urls": {"mobile": {"page": "https://pt.m.wikipedia.org/wiki/Bas%C3%ADlica_da_Estrela"}}}
ENTITY = {"entities": {"Q1": {"sitelinks": {"ptwiki": {"title": "Castelo de Beja"}},
          "claims": {"P18": [{"mainsnak": {"datavalue": {"value": "Castelo de Beja.jpg"}}}]}}}}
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
    def osrm(r):
        ROUTED.append(r.request.url)
        r.fulfill(status=200, content_type="application/json", body=json.dumps(OSRM))
    pg.route("**/routing.openstreetmap.de/**", osrm)
    pg.route("**/*.wikipedia.org/w/api.php**", lambda r: r.fulfill(status=200, content_type="application/json",
        body=json.dumps({"query": {"geosearch": [{"title": "Basílica da Estrela", "dist": 20}] if "pt.wikipedia" in r.request.url else []}})))
    pg.route("**/*.wikipedia.org/api/rest_v1/page/summary/**", lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps(SUMMARY)))
    pg.route("**/www.wikidata.org/wiki/Special:EntityData/**", lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps(ENTITY)))
    pg.route("**/upload.wikimedia.org/**", lambda r: r.fulfill(status=200, content_type="image/png", body=PNG))
    pg.route("**/commons.wikimedia.org/**", lambda r: r.fulfill(status=200, content_type="image/png", body=PNG))
    pg.route("**/query.wikidata.org/**", lambda r: r.fulfill(status=200, content_type="application/sparql-results+json", body=json.dumps(WIKIDATA)))
    pg.route("**/nominatim.openstreetmap.org/**", lambda r: r.abort())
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


def drag(pg, dx_frac, dy_frac):
    box = pg.locator("#plan").bounding_box()
    cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    pg.mouse.move(cx, cy); pg.mouse.down()
    pg.mouse.move(cx + box["width"] * dx_frac / 2, cy + box["height"] * dy_frac / 2, steps=6)
    pg.mouse.move(cx + box["width"] * dx_frac, cy + box["height"] * dy_frac, steps=6)
    pg.mouse.up()

def test_drag_pans_the_view_and_home_returns(browser, url):
    pg = page(browser, ESTRELA); pg.goto(url); pg.wait_for_selector("#list li")
    assert pg.is_hidden("#home")
    drag(pg, 0.4, 0)
    pg.wait_for_selector("#home", state="visible")
    v = pg.evaluate("window.app.state.view")
    assert v["lon"] < ESTRELA["longitude"] - 0.0002          # dragged east → looking west
    assert pg.is_hidden("#sheet")                              # a drag is not a tap
    pg.click("#home")
    pg.wait_for_selector("#home", state="hidden")
    v = pg.evaluate("window.app.state.view")
    assert abs(v["lon"] - ESTRELA["longitude"]) < 1e-6

def test_gps_updates_do_not_yank_a_panned_view(browser, url):
    pg = page(browser, ESTRELA); pg.goto(url); pg.wait_for_selector("#list li")
    drag(pg, 0, 0.4)
    v1 = pg.evaluate("window.app.state.view")
    pg.context.set_geolocation({"latitude": 38.7149, "longitude": -9.1593})
    pg.wait_for_timeout(1200)
    assert pg.evaluate("window.app.state.view") == v1

def test_roads_are_drawn_as_reference_lines(browser, url):
    pg = page(browser, BASILICA); pg.goto(url)
    pg.wait_for_selector("#plan path.road")

def test_list_tab_shows_all_places_grouped_and_sorted(browser, url):
    pg = page(browser, ESTRELA); pg.goto(url); pg.wait_for_selector("#list li")
    pg.click("#see-all")
    pg.wait_for_selector("#all li")
    assert pg.is_visible("#allsheet")
    heads = pg.locator("#all h3").all_inner_texts()
    assert heads[0].startswith("HIGHLIGHTS") and heads[1].startswith("GARDENS")
    assert pg.locator("#all li").count() > 100               # the whole Lisbon pilot set
    first_garden = pg.locator("#all section.garden li .nm").first.inner_text()
    assert first_garden == "Jardim da Estrela"               # nearest garden first

def test_show_on_plan_pans_to_the_place(browser, url):
    pg = page(browser, ESTRELA); pg.goto(url); pg.wait_for_selector("#list li")
    pg.click("#see-all"); pg.wait_for_selector("#all li")
    pg.click("#all li[data-id='ficus-principe-real']")
    pg.wait_for_selector("#sheet .card"); pg.click("#show-on-plan")
    pg.wait_for_selector("#allsheet", state="hidden")
    assert pg.is_hidden("#sheet")
    v = pg.evaluate("window.app.state.view")
    assert abs(v["lat"] - 38.71675) < 1e-6 and abs(v["lon"] + 9.14911) < 1e-6
    pg.wait_for_selector("#home", state="visible")


def test_list_tab_starts_with_highlights(browser, url):
    pg = page(browser, BEJA, overpass="down"); pg.goto(url); pg.wait_for_selector("#list li")
    pg.click("#see-all"); pg.wait_for_selector("#all section.highlights li")
    assert pg.locator("#all section").first.get_attribute("class") == "highlights"
    assert pg.inner_text("#all section.highlights li:first-child .nm") == "Castelo de Beja"

def test_take_me_there_draws_route_and_directions(browser, url):
    pg = page(browser, BEJA, overpass="down"); pg.goto(url); pg.wait_for_selector("#list li")
    pg.click("#list li:first-child"); pg.wait_for_selector("#sheet .card")
    pg.click("#go")
    pg.wait_for_selector("#routebar", state="visible")
    bar = pg.inner_text("#routebar")
    assert "Castelo de Beja" in bar and "420 M" in bar and "Turn left onto Rua do Castelo" in bar
    pg.wait_for_selector("#plan path.route")
    assert pg.is_hidden("#sheet")
    pg.click("#route-end")
    pg.wait_for_selector("#routebar", state="hidden")
    assert pg.locator("#plan path.route").count() == 0

def test_list_only_shows_places_nearby(browser, url):
    pg = page(browser, BEJA, overpass="down"); pg.goto(url); pg.wait_for_selector("#list li")
    pg.click("#see-all"); pg.wait_for_selector("#all li")
    assert "Jardim da Estrela" not in pg.inner_text("#all")

def test_wikidata_failure_is_retried(browser, url):
    pg = page(browser, BEJA, overpass="down")
    calls = {"n": 0}
    def flaky(r):
        calls["n"] += 1
        if calls["n"] == 1: r.fulfill(status=503, body="busy")
        else: r.fulfill(status=200, content_type="application/sparql-results+json", body=json.dumps(WIKIDATA))
    pg.unroute("**/query.wikidata.org/**"); pg.route("**/query.wikidata.org/**", flaky)
    pg.goto(url)
    pg.wait_for_selector("#list li", timeout=15000)
    assert first_name(pg) == "Castelo de Beja"

HEADING_90 = """() => { const e = new Event('deviceorientation'); Object.defineProperty(e, 'webkitCompassHeading', {value: 90}); dispatchEvent(e); }"""

def test_rotate_toggle_turns_the_plan_with_the_phone(browser, url):
    pg = page(browser, BASILICA); pg.goto(url); pg.wait_for_selector("#plan path.bld")
    pg.evaluate(HEADING_90)
    assert "rotate" not in (pg.get_attribute("#rot", "transform") or "")
    pg.click("#north")
    pg.wait_for_timeout(300)
    assert pg.get_attribute("#rot", "transform") == "rotate(-90)"
    assert pg.get_attribute("#north", "transform") == "rotate(-90 68.2 -68.2)"
    pg.click("#north")
    pg.wait_for_timeout(300)
    assert "rotate" not in (pg.get_attribute("#rot", "transform") or "")

def test_rotate_choice_is_remembered(browser, url):
    pg = page(browser, BASILICA); pg.goto(url); pg.wait_for_selector("#plan path.bld")
    pg.click("#north"); pg.reload(); pg.wait_for_selector("#plan path.bld")
    assert pg.evaluate("window.app.state.rotate") is True

def test_drag_on_rotated_plan_moves_view_the_right_way(browser, url):
    pg = page(browser, ESTRELA); pg.goto(url); pg.wait_for_selector("#list li")
    pg.evaluate(HEADING_90); pg.click("#north"); pg.wait_for_timeout(300)
    drag(pg, 0, 0.4)                                   # finger down while facing east
    v = pg.evaluate("window.app.state.view")
    # facing east, screen-up is east; a finger dragged down reveals what is ahead → view moves east
    assert v["lon"] > ESTRELA["longitude"] + 0.0002


def test_hungry_mode_lists_places_to_eat(browser, url):
    pg = page(browser, BASILICA); pg.goto(url); pg.wait_for_selector("#plan path.bld")
    pg.click("#mode-food")
    assert pg.get_attribute("#mode-food", "aria-pressed") == "true"
    pg.wait_for_selector("#list li.food")
    assert pg.inner_text("#title") == "FOOD AROUND YOU"
    names = pg.locator("#list li .nm").all_inner_texts()
    assert set(names) == {"Tasca do Largo", "Café da Estrela", "Café de São Bento"}
    assert pg.locator("#plan .num.f").count() == 3
    assert pg.locator("#plan path.bld.on").count() == 0            # heritage is not highlighted when hungry

def test_hungry_list_tab_groups_by_kind_and_card_links_google(browser, url):
    pg = page(browser, BASILICA); pg.goto(url); pg.wait_for_selector("#plan path.bld")
    pg.click("#mode-food"); pg.wait_for_selector("#list li.food")
    pg.click("#see-all"); pg.wait_for_selector("#all h3")
    heads = pg.locator("#all h3").all_inner_texts()
    assert heads[0].startswith("★ LOCAL PICKS")
    # "Tasca do Largo" sits 15 m from the Basílica (a national monument): the automatic guess drops it to plain RESTAURANT
    assert heads[1].startswith("RESTAURANT")
    pg.click("#all li.food >> nth=0"); pg.wait_for_selector("#sheet .card")
    assert pg.locator("#sheet a[href*='google.com/maps/search']").count() == 1
    assert pg.is_visible("#go")

def test_mode_is_remembered(browser, url):
    pg = page(browser, BASILICA); pg.goto(url); pg.wait_for_selector("#plan path.bld")
    pg.click("#mode-food"); pg.reload(); pg.wait_for_selector("#list li.food")
    pg.click("#mode-look"); pg.wait_for_selector("#list li.building")


def test_bike_mode_reaches_the_whole_town(browser, url):
    pg = page(browser, BEJA, overpass="down"); pg.goto(url); pg.wait_for_selector("#list li")
    pg.click("#see-all"); pg.wait_for_selector("#all li")
    assert "Ermida de Santo André" not in pg.inner_text("#all")     # ~4.5 km: too far on foot
    pg.click("#travel")
    assert pg.get_attribute("#travel", "aria-pressed") == "true"
    pg.wait_for_selector("#all li:has-text('Ermida de Santo André')")
    assert "MIN" in pg.inner_text("#all li:has-text('Ermida de Santo André')")

def test_bike_route_uses_bike_profile_and_offers_transit(browser, url):
    ROUTED.clear()
    pg = page(browser, BEJA, overpass="down"); pg.goto(url); pg.wait_for_selector("#list li")
    pg.click("#travel")
    pg.click("#list li:first-child"); pg.wait_for_selector("#sheet .card"); pg.click("#go")
    pg.wait_for_selector("#routebar", state="visible"); pg.wait_for_selector("#plan path.route")
    assert any("/routed-bike/" in u for u in ROUTED)
    assert pg.locator("#routebar a[href*='travelmode=transit']").count() == 1


def test_one_hand_controls_sit_in_the_bottom_dock(browser, url):
    pg = page(browser, BASILICA); pg.goto(url); pg.wait_for_selector("#plan path.bld")
    h = pg.viewport_size["height"]
    for sel in ["#mode-look", "#mode-food", "#travel"]:
        box = pg.locator(sel).bounding_box()
        assert box["y"] > h * 0.8, sel                       # within thumb reach
        assert box["height"] >= 44, sel
    assert pg.locator("#refresh").count() == 0
    assert pg.locator(".tabs").count() == 0

def test_card_opens_as_bottom_sheet_with_go_at_the_bottom(browser, url):
    pg = page(browser, BASILICA); pg.goto(url); pg.wait_for_selector("#list li")
    pg.click("#list li:first-child"); pg.wait_for_selector("#sheet .card")
    h = pg.viewport_size["height"]
    sheet, go = pg.locator("#sheet").bounding_box(), pg.locator("#go").bounding_box()
    assert sheet["y"] > h * 0.2                               # does not cover the whole screen
    assert go["y"] + go["height"] > h * 0.85                  # big button where the thumb is

def test_route_directions_show_in_the_dock(browser, url):
    pg = page(browser, BEJA, overpass="down"); pg.goto(url); pg.wait_for_selector("#list li")
    pg.click("#list li:first-child"); pg.wait_for_selector("#sheet .card"); pg.click("#go")
    pg.wait_for_selector("#routebar", state="visible")
    assert pg.locator("#routebar").bounding_box()["y"] > pg.viewport_size["height"] * 0.6

def test_no_emoji_icons(browser, url):
    import re
    pg = page(browser, BASILICA); pg.goto(url); pg.wait_for_selector("#plan path.bld")
    assert not re.search("[\U0001F300-\U0001FAFF]", pg.inner_text("body"))


def test_card_shows_wikipedia_summary_and_a_small_image(browser, url):
    pg = page(browser, BASILICA); pg.goto(url); pg.wait_for_selector("#list li")
    pg.click("#list li:has-text('Basílica')"); pg.wait_for_selector("#sheet .wiki p")
    txt = pg.inner_text("#sheet .wiki p")
    assert "mandada construir por D. Maria I" in txt and "quarta frase" not in txt
    assert pg.locator("#sheet .wiki a[href*='wikipedia.org']").count() >= 1
    assert pg.get_attribute("#sheet .wiki img", "src") == "https://upload.wikimedia.org/x/thumb.jpg"

def test_wikidata_place_uses_its_own_article_and_commons_photo(browser, url):
    pg = page(browser, BEJA, overpass="down"); pg.goto(url); pg.wait_for_selector("#list li")
    pg.click("#list li:first-child"); pg.wait_for_selector("#sheet .wiki img")
    assert "Castelo%20de%20Beja.jpg" in pg.get_attribute("#sheet .wiki img", "src")
    assert pg.locator("#sheet .wiki a[href*='commons.wikimedia.org/wiki/File:']").count() == 1

def test_tapping_the_photo_shows_it_in_colour(browser, url):
    pg = page(browser, BASILICA); pg.goto(url); pg.wait_for_selector("#list li")
    pg.click("#list li:has-text('Basílica')"); pg.wait_for_selector("#sheet .wiki img")
    pg.click("#sheet .wiki .wimg")
    assert "colour" in pg.get_attribute("#sheet .wiki .wimg", "class")

def test_dish_row_appears_only_when_hungry_and_matches_the_region(browser, url):
    pg = page(browser, BEJA, overpass="down"); pg.goto(url); pg.wait_for_selector("#list li")
    assert pg.is_hidden("#dishes")
    pg.click("#mode-food"); pg.wait_for_selector("#dishes button")
    names = pg.locator("#dishes button").all_inner_texts()
    assert "Migas" in names and "Açorda alentejana" in names
    assert "ALENTEJO" in pg.inner_text("#dishes .dish-head").upper()

def test_tapping_a_dish_shows_where_to_eat_it_and_a_google_maps_search(browser, url):
    pg = page(browser, BASILICA); pg.goto(url); pg.wait_for_selector("#plan path.bld")
    pg.click("#mode-food"); pg.wait_for_selector("#dishes button")
    pg.click("#dishes button:has-text('Bacalhau à Brás')")
    pg.wait_for_selector("#sheet .dish")
    assert "Salt cod" in pg.inner_text("#sheet .dish")
    assert pg.inner_text("#sheet .dish li:first-child .nm") in ("Tasca do Largo", "Café de São Bento")  # local first
    href = pg.get_attribute("#sheet .dish a.maps", "href")
    assert href.startswith("https://www.google.com/maps/search/bacalhau+%C3%A0+br%C3%A1s/@")
    assert pg.is_hidden("#go")                                                       # a dish is not a destination
    pg.click("#sheet .dish li:first-child"); pg.wait_for_selector("#sheet .card")
    assert pg.is_visible("#go")


def test_local_picks_are_starred_explained_and_sourced(browser, url):
    pg = page(browser, BASILICA); pg.goto(url); pg.wait_for_selector("#plan path.bld")
    pg.click("#mode-food"); pg.wait_for_selector("#list li.food")
    assert "★" in pg.inner_text("#list li:has-text('Café de São Bento')")
    pg.click("#see-all"); pg.wait_for_selector("#all section.picks li")
    picks = pg.locator("#all section.picks li .nm").all_inner_texts()
    assert picks[0] == "Café de São Bento"                     # on the map and nearest first
    assert "Zé da Mouraria" in picks                           # not on the map, still offered
    pg.click("#all section.picks li:has-text('Café de São Bento')"); pg.wait_for_selector("#sheet .pick")
    assert "35 years" in pg.inner_text("#sheet .pick")
    assert pg.locator("#sheet .pick a[href*='hotels.com']").count() == 1
    assert pg.is_visible("#go")

def test_pick_without_a_map_position_offers_google_maps_not_a_route(browser, url):
    pg = page(browser, BASILICA); pg.goto(url); pg.wait_for_selector("#plan path.bld")
    pg.click("#mode-food"); pg.wait_for_selector("#list li.food")
    pg.click("#see-all"); pg.click("#all section.picks li:has-text('Zé da Mouraria')")
    pg.wait_for_selector("#sheet .pick")
    assert pg.is_hidden("#go")
    assert pg.locator("#sheet a[href^='https://www.google.com/maps/search/Z%C3%A9+da+Mouraria']").count() == 1

ROME = {"latitude": 41.8986, "longitude": 12.4769}
WD_ROME = {"results": {"bindings": [
    dict(wd("Q99", "Panteão", 12.4768, 41.8987, heritageLabel="patrimonio"), labelEn={"value": "Pantheon"}, cc={"value": "IT"}),
    dict(wd("Q98", "Fontana di Trevi", 12.4833, 41.9009), labelEn={"value": "Trevi Fountain"}, cc={"value": "IT"}),
]}}

def test_abroad_names_follow_the_app_language_and_dishes_follow_the_country(browser, url):
    pg = page(browser, ROME, overpass="down")
    pg.unroute("**/query.wikidata.org/**")
    pg.route("**/query.wikidata.org/**", lambda r: r.fulfill(status=200, content_type="application/sparql-results+json", body=json.dumps(WD_ROME)))
    pg.add_init_script("localStorage.setItem('lang','en')")
    pg.goto(url); pg.wait_for_selector("#list li")
    assert first_name(pg) == "Pantheon"
    pg.click("#lang"); pg.wait_for_selector("#list li:has-text('Panteão')")
    pg.click("#mode-food"); pg.wait_for_selector("#dishes button")
    assert "ITÁLIA" in pg.inner_text("#dishes .dish-head").upper()   # geocoder down: country dishes

def test_abroad_dishes_are_those_of_the_region_you_are_in(browser, url):
    pg = page(browser, ROME, overpass="down")
    pg.unroute("**/nominatim.openstreetmap.org/**")
    pg.route("**/nominatim.openstreetmap.org/**", lambda r: r.fulfill(status=200, content_type="application/json",
        body=json.dumps({"address": {"country_code": "it", "ISO3166-2-lvl4": "IT-62", "ISO3166-2-lvl6": "IT-RM"}})))
    pg.add_init_script("localStorage.setItem('lang','pt')")
    pg.goto(url); pg.click("#mode-food")
    pg.wait_for_selector("#dishes .dish-head:has-text('LÁCIO')")
    names = pg.locator("#dishes button").all_inner_texts()
    assert "Carbonara" in names and "Carciofi alla giudia" in names
    pg.click("#dishes button:has-text('Carbonara')"); pg.wait_for_selector("#sheet:not([hidden])")
    assert "guanciale" in pg.inner_text("#sheet-body")


WD_PL = {"results": {"bindings": [
    {"d": {"value": "http://www.wikidata.org/entity/Q%d" % i}, "en": {"value": n}, "pt": {"value": n}, "den": {"value": "Polish dish"}, "cen": {"value": "Poland"}, "cpt": {"value": "Polónia"}}
    for i, n in enumerate(["bigos", "żurek", "pierogi", "kotlet schabowy"], 1)]}}

def test_country_without_a_list_gets_automatic_dishes_marked_as_such(browser, url):
    pg = page(browser, {"latitude": 52.2297, "longitude": 21.0122}, overpass="down")
    pg.unroute("**/nominatim.openstreetmap.org/**")
    pg.route("**/nominatim.openstreetmap.org/**", lambda r: r.fulfill(status=200, content_type="application/json",
        body=json.dumps({"address": {"country_code": "pl", "ISO3166-2-lvl4": "PL-14"}})))
    pg.unroute("**/query.wikidata.org/**")
    def wd_route(r):
        body = WD_PL if "P495" in r.request.url or "P495" in (r.request.post_data or "") else {"results": {"bindings": []}}
        r.fulfill(status=200, content_type="application/sparql-results+json", body=json.dumps(body))
    pg.route("**/query.wikidata.org/**", wd_route)
    pg.add_init_script("localStorage.setItem('lang','pt')")
    pg.goto(url); pg.click("#mode-food")
    pg.wait_for_selector("#dishes .dish-head:has-text('POLÓNIA')")
    assert "AUTOMÁTICO" in pg.inner_text("#dishes .dish-head")
    assert "bigos" in pg.locator("#dishes button").all_inner_texts()
    pg.click("#dishes button:has-text('bigos')"); pg.wait_for_selector("#sheet:not([hidden])")
    assert "não verificada" in pg.inner_text("#sheet-body")

def test_original_design_only_even_for_phones_that_tried_apple(browser, url):
    pg = page(browser)
    pg.add_init_script("localStorage.setItem('theme','apple')")
    pg.goto(url + "?tema=apple"); pg.wait_for_selector("#list li")
    assert not pg.evaluate("document.documentElement.classList.contains('apple')")
    assert pg.evaluate("localStorage.getItem('theme')") is None

def test_installable_with_manifest_and_icons(browser, url):
    pg = page(browser)
    pg.goto(url); pg.wait_for_selector("#list li")
    href = pg.get_attribute("link[rel=manifest]", "href")
    m = pg.evaluate("(h) => fetch(h).then(r => r.json())", href)
    assert m["display"] == "standalone" and m["start_url"] and m["name"] == "Around me"
    sizes = {i["sizes"] for i in m["icons"]}
    assert {"192x192", "512x512"} <= sizes
    for i in m["icons"]:
        assert pg.evaluate("(s) => fetch(s).then(r => r.ok && r.headers.get('content-type').startsWith('image/png'))", i["src"])
    assert pg.get_attribute("link[rel=apple-touch-icon]", "href")
    assert pg.get_attribute("meta[name=apple-mobile-web-app-capable]", "content") == "yes"

def test_opens_offline_after_first_visit(browser, url):
    pg = page(browser)
    pg.goto(url); pg.wait_for_selector("#list li")
    assert pg.evaluate("Promise.race([navigator.serviceWorker.ready.then(() => true), new Promise(r => setTimeout(() => r(false), 5000))])")
    pg.reload(); pg.wait_for_selector("#list li")          # now controlled by the worker
    assert pg.evaluate("!!navigator.serviceWorker.controller")
    pg.context.set_offline(True)
    pg.reload(); pg.wait_for_selector("#plan", timeout=5000)
    assert "Around me" in pg.title()

def test_location_that_never_answers_still_draws_a_plan(browser, url):
    pg = page(browser)
    pg.add_init_script("navigator.geolocation.watchPosition = () => 1")   # like an iPhone app waiting on GPS forever
    pg.goto(url)
    pg.wait_for_selector("#list li", timeout=12000)

def test_opens_at_the_last_known_spot_while_gps_warms_up(browser, url):
    pg = page(browser)
    pg.add_init_script("navigator.geolocation.watchPosition = () => 1; localStorage.setItem('lastPos', JSON.stringify({lat: 38.0151, lon: -7.8632}))")
    pg.goto(url)
    pg.wait_for_selector("#list li:has-text('Castelo de Beja')", timeout=4000)

BOLOGNA = {"latitude": 44.4949, "longitude": 11.3426}

def test_new_city_offers_to_ask_for_gems(browser, url):
    pg = page(browser, BOLOGNA, overpass="down")
    pg.unroute("**/nominatim.openstreetmap.org/**")
    pg.route("**/nominatim.openstreetmap.org/**", lambda r: r.fulfill(status=200, content_type="application/json",
        body=json.dumps({"address": {"country_code": "it", "city": "Bologna", "ISO3166-2-lvl4": "IT-45"}})))
    pg.add_init_script("localStorage.setItem('lang','pt')")
    pg.goto(url); pg.click("#mode-food")
    pg.wait_for_selector("#ask-gems:not([hidden])")
    assert "Bologna" in pg.inner_text("#ask-gems")
    href = pg.get_attribute("#ask-gems", "href")
    assert href.startswith("https://github.com/JPF20/around.me/issues/new") and "Gemas%3A+Bologna" in href
    pg.click("#mode-look")
    assert pg.is_hidden("#ask-gems")

def test_cities_with_picks_do_not_ask(browser, url):
    pg = page(browser, {"latitude": 38.0151, "longitude": -7.8632})
    pg.unroute("**/nominatim.openstreetmap.org/**")
    pg.route("**/nominatim.openstreetmap.org/**", lambda r: r.fulfill(status=200, content_type="application/json",
        body=json.dumps({"address": {"country_code": "pt", "city": "Beja", "ISO3166-2-lvl4": "PT-02"}})))
    pg.goto(url); pg.click("#mode-food"); pg.wait_for_timeout(1500)
    assert pg.is_hidden("#ask-gems")
