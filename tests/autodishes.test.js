import test from 'node:test';
import assert from 'node:assert/strict';
import { autoDishes, parseAuto } from '../src/autodishes.js';
import { REGIONS, findDish, dishRegionFor } from '../src/dishes.js';

const v = (value) => ({ value });
const row = (q, en, pt, den, dpt) => ({ d: v(`http://www.wikidata.org/entity/${q}`), en: v(en), ...(pt ? { pt: v(pt) } : {}), ...(den ? { den: v(den) } : {}), ...(dpt ? { dpt: v(dpt) } : {}), cen: v('Poland'), cpt: v('Polónia') });
const PL = { results: { bindings: [
  row('Q1', 'bigos', 'bigos', 'hunter’s stew', 'guisado do caçador'),
  row('Q2', 'sour rye soup', 'żurek', 'soup'),
  row('Q2', 'sour rye soup', 'żurek', 'soup'),            // duplicate rows collapse
  row('Q3', 'pierogi', null, 'filled dumplings'),
  row('Q5', 'Menemen (alimento)', 'Menemen (alimento)'),
  row('Q4', 'Q4', null),                                  // label missing → skipped
] } };

test('parseAuto turns Wikidata rows into a dish region marked automatic', () => {
  const r = parseAuto('PL', PL);
  assert.equal(r.auto, true);
  assert.deepEqual([r.en, r.pt], ['Poland', 'Polónia']);
  assert.deepEqual(r.dishes.map((d) => d.name), ['bigos', 'żurek', 'pierogi', 'Menemen']);
  assert.equal(r.dishes[0].pt, 'Guisado do caçador.');
  assert.equal(r.dishes[2].pt, 'Filled dumplings.');    // falls back to English
  assert.equal(r.dishes[0].id, 'auto-PL:Q1');
});

test('fewer than three dishes is not enough to show a row', () => {
  assert.equal(parseAuto('XX', { results: { bindings: [row('Q1', 'a'), row('Q2', 'b')] } }), null);
});

test('autoDishes registers the region so dishes open and a cached answer is reused', async () => {
  const store = new Map(); let calls = 0;
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, x) => store.set(k, x) };
  const fetchFn = async (url) => { calls++; assert.match(decodeURIComponent(url), /P297 "PL"/); return { ok: true, json: async () => PL }; };
  const key = await autoDishes('PL', { fetchFn, storage });
  assert.equal(key, 'auto-PL');
  assert.equal(findDish('auto-PL:Q1').name, 'bigos');
  delete REGIONS['auto-PL'];
  assert.equal(await autoDishes('PL', { fetchFn, storage }), 'auto-PL');
  assert.equal(calls, 1);
  assert.equal(dishRegionFor({ lat: 52.23, lon: 21.01 }, { cc: 'PL', iso: ['PL-14'] }), 'auto-PL');
});

test('curated lists still win over automatic ones', () => {
  assert.equal(dishRegionFor({ lat: 41.9, lon: 12.48 }, { cc: 'IT', iso: ['IT-62'] }), 'it-lazio');
});

test('the query ranks dishes before fetching labels, so big countries answer fast', async () => {
  const { autoQuery } = await import('../src/autodishes.js');
  assert.match(autoQuery('MX'), /\{\s*SELECT \?d \?sl[\s\S]*LIMIT 12\s*\}/);
});
