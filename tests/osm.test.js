import test from 'node:test';
import assert from 'node:assert/strict';
import { fromCML } from '../src/osm.js';

test('CML footprints and street lines become plan elements', () => {
  const b = { features: [{ id: 5, properties: { OBJECTID: 5, MORADA: 'Rua X, 1' }, geometry: { type: 'Polygon', coordinates: [[[-9.16, 38.71], [-9.159, 38.71], [-9.159, 38.711], [-9.16, 38.71]]] } }] };
  const v = { features: [{ properties: { OBJECTID: 7, DESIGNACAO: 'Rua X' }, geometry: { type: 'MultiLineString', coordinates: [[[-9.16, 38.71], [-9.15, 38.71]], [[-9.15, 38.71], [-9.14, 38.71]]] } }] };
  const els = fromCML(b, v);
  const bld = els.filter((e) => e.tags.building);
  const st = els.filter((e) => e.tags.highway);
  assert.equal(bld.length, 1);
  assert.deepEqual(bld[0].geometry[0], { lat: 38.71, lon: -9.16 });
  assert.equal(bld[0].tags.address, 'Rua X, 1');
  assert.equal(st.length, 2);
  assert.ok(st.every((s) => s.tags.name === 'Rua X'));
  assert.notEqual(st[0].id, st[1].id);
});
