import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRegion, regionAt } from '../src/regions.js';
import { dishRegionFor, dishesFor, REGIONS } from '../src/dishes.js';

const ROME = { lat: 41.8986, lon: 12.4769 };
const nomRome = { address: { country_code: 'it', 'ISO3166-2-lvl4': 'IT-62', 'ISO3166-2-lvl6': 'IT-RM' } };

test('parseRegion reads the country and every ISO subdivision code', () => {
  assert.deepEqual(parseRegion(nomRome), { cc: 'IT', iso: ['IT-62', 'IT-RM'] });
  assert.equal(parseRegion({ error: 'x' }), null);
});

test('in Rome the dishes are those of Lazio, not of Italy in general', () => {
  const r = dishRegionFor(ROME, { cc: 'IT', iso: ['IT-62'] });
  assert.equal(REGIONS[r].pt, 'Lácio');
  const names = dishesFor(r).map((d) => d.name);
  assert.ok(names.includes('Carbonara') && names.includes('Carciofi alla giudia'));
});

test('regional detail in all seven countries', () => {
  const cases = { 'IT-82': 'Sicília', 'ES-PV': 'País Basco', 'FR-BRE': 'Bretanha', 'DE-BY': 'Baviera', 'GB-SCT': 'Escócia', 'GR-M': 'Creta', 'CH-GR': 'Grisões', 'CH-GE': 'Suíça romanda' };
  for (const [code, pt] of Object.entries(cases)) {
    const r = dishRegionFor(ROME, { cc: code.slice(0, 2), iso: [code] });
    assert.equal(REGIONS[r]?.pt, pt, code);
  }
});

test('Portugal keeps its own regions; unknown region falls back to the country; elsewhere nothing', () => {
  assert.equal(dishRegionFor({ lat: 38.0151, lon: -7.8632 }, { cc: 'PT', iso: ['PT-02'] }), 'alentejo');
  assert.equal(dishRegionFor(ROME, { cc: 'IT', iso: ['IT-99'] }), 'IT');
  assert.equal(dishRegionFor(ROME, { cc: 'JP', iso: ['JP-13'] }), null);
  assert.equal(dishRegionFor(ROME, null), null);
});

test('every dish id is unique and every region has at least three dishes in both languages', () => {
  const ids = Object.values(REGIONS).flatMap((r) => r.dishes.map((d) => d.id));
  assert.equal(new Set(ids).size, ids.length);
  for (const [k, r] of Object.entries(REGIONS)) {
    assert.ok(r.dishes.length >= 3, k);
    assert.ok(r.en && r.pt, k);
    for (const d of r.dishes) assert.ok(d.name && d.q && d.en && d.pt, `${k} ${d.id}`);
  }
});

test('regionAt asks the free OSM geocoder once per area and caches it', async () => {
  const store = new Map(); let calls = 0;
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  const fetchFn = async (url) => { calls++; assert.match(url, /nominatim\.openstreetmap\.org\/reverse/); return { ok: true, json: async () => nomRome }; };
  assert.deepEqual(await regionAt(ROME, { fetchFn, storage }), { cc: 'IT', iso: ['IT-62', 'IT-RM'] });
  await regionAt({ lat: 41.899, lon: 12.477 }, { fetchFn, storage });
  assert.equal(calls, 1);
});
