import test from 'node:test';
import assert from 'node:assert/strict';
import { placesFromWikidata, countryOf } from '../src/wikidata.js';
import { foodPlaces } from '../src/food.js';
import { dishRegion, dishesFor, REGIONS } from '../src/dishes.js';

const b = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }]));

test('Wikidata places carry an English name when one exists, and their country', () => {
  const [p] = placesFromWikidata([b({ item: 'http://www.wikidata.org/entity/Q99', itemLabel: 'Panteão', labelEn: 'Pantheon', coord: 'Point(12.4769 41.8986)', kind: 'building', cc: 'IT' })]);
  assert.deepEqual(p.name, { pt: 'Panteão', en: 'Pantheon' });
  assert.equal(p.cc, 'IT');
});

test('country is the most common one among places near you', () => {
  const at = { lat: 41.9, lon: 12.48 };
  const P = [{ lat: 41.9, lon: 12.48, cc: 'IT' }, { lat: 41.901, lon: 12.481, cc: 'IT' }, { lat: 41.9, lon: 12.479, cc: 'VA' }, { lat: 45, lon: 7, cc: 'FR' }];
  assert.equal(countryOf(P, at), 'IT');
  assert.equal(countryOf([], at), null);
});

test('local food is recognised in many languages', () => {
  const names = ['Trattoria da Enzo', 'Osteria del Sole', 'Bistrot Paul Bert', 'Bouchon Les Lyonnais', 'Gasthaus zum Adler', 'Wirtshaus Ayingers', 'Taverna Saita', 'Izakaya Kanpai', 'Mesón del Champiñón', 'Bodega La Ardosa', 'Casa de Comidas Lucio', 'Lokanta Maya', 'Beiz zum Kreuz'];
  const out = foodPlaces(names.map((n, i) => ({ lat: 1, lon: i, tags: { food: 'restaurant', name: n } })));
  assert.deepEqual(out.filter((p) => !p.local).map((p) => p.name.pt), []);
});

test('more international chains are left out', () => {
  const out = foodPlaces(["Nando's", 'Vapiano', 'Hard Rock Cafe', 'Wagamama', "Papa John's", 'Pret A Manger', 'Trattoria Vera']
    .map((n, i) => ({ lat: 1, lon: i, tags: { food: 'restaurant', name: n } })));
  assert.deepEqual(out.map((p) => p.name.pt), ['Trattoria Vera']);
});

test('dishes: Portuguese regions inside Portugal, the country elsewhere', () => {
  assert.equal(dishRegion({ lat: 38.0151, lon: -7.8632 }, 'PT'), 'alentejo');
  assert.equal(dishRegion({ lat: 38.0151, lon: -7.8632 }, null), 'alentejo');
  assert.equal(dishRegion({ lat: 41.9, lon: 12.48 }, 'IT'), 'IT');
  assert.equal(dishRegion({ lat: 47.37, lon: 8.54 }, 'CH'), 'CH');
  assert.equal(dishRegion({ lat: 35.68, lon: 139.76 }, 'JP'), null);   // not written yet
});

test('each new country has dishes in both languages', () => {
  for (const cc of ['ES', 'IT', 'FR', 'GR', 'DE', 'GB', 'CH']) {
    assert.ok(REGIONS[cc], cc);
    const d = dishesFor(cc);
    assert.ok(d.length >= 6, cc);
    for (const x of d) assert.ok(x.id && x.name && x.en && x.pt && x.q, `${cc}/${x.id}`);
  }
});
