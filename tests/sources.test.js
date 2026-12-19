import test from 'node:test';
import assert from 'node:assert/strict';
import { placesFromWikidata } from '../src/wikidata.js';
import { tileToLatLon, ringsToElements } from '../src/tiles.js';

const b = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }]));
const rows = [
  b({ item: 'http://www.wikidata.org/entity/Q1', itemLabel: 'Castelo de Beja', coord: 'Point(-7.8632 38.0151)', kind: 'building', inception: '1310-01-01T00:00:00Z', heritageLabel: 'Monumento Nacional' }),
  b({ item: 'http://www.wikidata.org/entity/Q1', itemLabel: 'Castelo de Beja', coord: 'Point(-7.8632 38.0151)', kind: 'building', heritageLabel: 'Monumento Nacional' }),
  b({ item: 'http://www.wikidata.org/entity/Q2', itemLabel: 'Liceu Diogo de Gouveia', coord: 'Point(-7.86 38.01)', kind: 'building', architectLabel: 'Luís Cristino da Silva', heritageLabel: 'Monumento de Interesse Público' }),
  b({ item: 'http://www.wikidata.org/entity/Q3', itemLabel: 'Jardim Público de Beja', coord: 'Point(-7.861 38.012)', kind: 'garden', heritageLabel: 'sem protecção legal' }),
  b({ item: 'http://www.wikidata.org/entity/Q4', itemLabel: 'Árvore isolada em Jardim Público', coord: 'Point(-7.8612 38.0121)', kind: 'building', heritageLabel: 'Arvoredo de Interesse Público' }),
  b({ item: 'http://www.wikidata.org/entity/Q5', itemLabel: 'Q5', coord: 'Point(-7.86 38.01)', kind: 'building' }),
];
const P = placesFromWikidata(rows);

test('one place per Wikidata item', () => {
  assert.equal(P.filter((p) => p.id === 'wd-Q1').length, 1);
});
test('coordinates, year and status come through with a Wikidata source', () => {
  const c = P.find((p) => p.id === 'wd-Q1');
  assert.deepEqual([c.lat, c.lon, c.year], [38.0151, -7.8632, '1310']);
  assert.equal(c.fields.status.value, 'Monumento Nacional');
  assert.equal(c.fields.status.source.url, 'https://www.wikidata.org/wiki/Q1');
});
test('architect becomes the author field', () => {
  assert.equal(P.find((p) => p.id === 'wd-Q2').fields.author.value, 'Luís Cristino da Silva');
});
test('protected trees become trees, parks become gardens', () => {
  assert.equal(P.find((p) => p.id === 'wd-Q4').type, 'tree');
  assert.equal(P.find((p) => p.id === 'wd-Q3').type, 'garden');
});
test('"sem protecção legal" is not shown as a status', () => {
  assert.equal(P.find((p) => p.id === 'wd-Q3').fields.status, undefined);
});
test('items with no label are dropped', () => {
  assert.equal(P.find((p) => p.id === 'wd-Q5'), undefined);
});

test('tile pixel (0,0) of tile 0/0/0 is the north-west corner of the world', () => {
  const p = tileToLatLon(0, 0, 0, 0, 0, 4096);
  assert.ok(Math.abs(p.lon + 180) < 1e-9 && p.lat > 85);
});
test('tile centre maps back near the tile centre', () => {
  const p = tileToLatLon(14, 7834, 6318, 2048, 2048, 4096);
  assert.ok(Math.abs(p.lat - 38.01) < 0.02 && Math.abs(p.lon + 7.86) < 0.02);
});
test('outer rings become buildings, holes are skipped', () => {
  const outer = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }, { x: 0, y: 0 }];
  const hole = [...outer].reverse();
  const els = ringsToElements([outer, hole], { z: 14, x: 7834, y: 6318, extent: 4096 }, 'building', 'b');
  assert.equal(els.length, 1);
  assert.equal(els[0].tags.building, 'yes');
  assert.equal(els[0].geometry.length, 5);
});
