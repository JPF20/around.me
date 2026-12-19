# Playwright smoke tests at phone size. Run: python3 -m pytest tests/smoke_test.py -q
import http.server, threading, functools, os, pytest
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GARDEN = {"latitude": 38.7117, "longitude": -9.1607}
OUTSIDE = {"latitude": 38.75, "longitude": -9.10}

@pytest.fixture(scope="module")
def url():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    h.log_message = lambda *a: None
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), h)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{s.server_port}/index.html?data=data/sample.json"
    s.shutdown()

@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        b = p.chromium.launch()
        yield b
        b.close()

def page(browser, geo=None):
    ctx = browser.new_context(viewport={"width": 390, "height": 844},
                              geolocation=geo, permissions=["geolocation"] if geo else [])
    pg = ctx.new_page()
    pg.set_default_timeout(8000)
    return pg

def test_inside_garden_shows_garden(browser, url):
    pg = page(browser, GARDEN); pg.goto(url)
    pg.wait_for_selector("#sheet .card h2")
    assert pg.inner_text("#sheet h2") == "Jardim da Estrela"

def test_location_denied_explains_and_tap_opens_card(browser, url):
    pg = page(browser); pg.goto(url)
    pg.wait_for_selector("#status:has-text('Location is off')")
    pg.evaluate("window.app.tapAt(38.71335,-9.16033)")
    pg.wait_for_selector("#sheet .card h2")
    assert pg.inner_text("#sheet h2") == "Basílica da Estrela"

def test_outside_zone_shows_nothing_mapped(browser, url):
    pg = page(browser, OUTSIDE); pg.goto(url)
    pg.wait_for_selector("#sheet:has-text('Nothing mapped here yet')")
    assert "Pilot area" in pg.inner_text("#sheet")

def test_lang_toggle_changes_tag(browser, url):
    pg = page(browser, GARDEN); pg.goto(url)
    pg.wait_for_selector("#sheet .card .tag")
    assert "GARDEN" in pg.inner_text("#sheet .tag")
    pg.click("#lang")
    assert "JARDIM" in pg.inner_text("#sheet .tag")

def test_filter_trees_hides_garden(browser, url):
    pg = page(browser, GARDEN); pg.goto(url)
    pg.wait_for_selector("#sheet .card")
    pg.select_option("#filter", "tree")
    pg.wait_for_selector("#sheet:has-text('Nothing mapped here yet')")

def test_no_console_errors(browser, url):
    pg = page(browser, GARDEN); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(url); pg.wait_for_selector("#sheet .card")
    assert errs == []

def test_hidden_buttons_stay_hidden_in_gps_mode(browser, url):
    pg = page(browser, GARDEN); pg.goto(url)
    pg.wait_for_selector("#sheet .card")
    assert not pg.is_visible("#locate")
    # a working compass sends a heading: the button must not appear
    pg.evaluate("""() => { const e = new Event('deviceorientation'); Object.defineProperty(e, 'webkitCompassHeading', {value: 90}); dispatchEvent(e); }""")
    pg.wait_for_timeout(2000)
    assert not pg.is_visible("#compass")

def test_ios_compass_button_shows_and_hides_after_tap(browser, url):
    pg = page(browser, GARDEN)
    pg.add_init_script("window.DeviceOrientationEvent = class{}; DeviceOrientationEvent.requestPermission = async () => 'denied';")
    pg.goto(url); pg.wait_for_selector("#sheet .card")
    pg.wait_for_selector("#compass", state="visible")
    pg.click("#compass")
    pg.wait_for_selector("#compass", state="hidden")
    assert pg.inner_text("#sheet h2") == "Jardim da Estrela"  # falls back to nearest/inside

def test_real_data_inside_estrela_garden(browser, url):
    pg = page(browser, {"latitude": 38.7148, "longitude": -9.1592})
    pg.goto(url.split("?")[0])
    pg.wait_for_selector("#sheet .card h2")
    assert pg.inner_text("#sheet h2") == "Jardim da Estrela"

def test_status_chip_never_blank_or_undefined(browser, url):
    pg = page(browser, {"latitude": 38.7148, "longitude": -9.1592})
    pg.goto(url.split("?")[0]); pg.wait_for_selector("#sheet .card h2")
    txt = pg.inner_text("#status").strip()
    assert txt and "undefined" not in txt
