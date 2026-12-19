import test from 'node:test';
import assert from 'node:assert/strict';
import { regionOf, dishesFor, mapsSearch, REGIONS } from '../src/dishes.js';

test('regions of Portugal from a position', () => {
  assert.equal(regionOf({ lat: 38.0151, lon: -7.8632 }), 'alentejo');   // Beja
  assert.equal(regionOf({ lat: 38.7148, lon: -9.1592 }), 'lisboa');     // Estrela
  assert.equal(regionOf({ lat: 41.1496, lon: -8.6110 }), 'norte');      // Porto
  assert.equal(regionOf({ lat: 40.2033, lon: -8.4103 }), 'centro');     // Coimbra
  assert.equal(regionOf({ lat: 37.0194, lon: -7.9304 }), 'algarve');    // Faro
  assert.equal(regionOf({ lat: 32.6669, lon: -16.9241 }), 'madeira');   // Funchal
  assert.equal(regionOf({ lat: 37.7412, lon: -25.6756 }), 'acores');    // Ponta Delgada
  assert.equal(regionOf({ lat: 48.85, lon: 2.35 }), null);              // Paris
});

test('every region has dishes with a name and one line in both languages', () => {
  for (const r of Object.keys(REGIONS)) {
    const d = dishesFor(r);
    assert.ok(d.length >= 6, r);
    for (const x of d) assert.ok(x.id && x.name && x.en && x.pt && x.q, `${r}/${x.id}`);
  }
});

test('Alentejo starts with migas and açorda', () => {
  const ids = dishesFor('alentejo').map((d) => d.id);
  assert.ok(ids.includes('migas') && ids.includes('acorda'));
});

test('the Google Maps search link is free to open and centred on you', () => {
  assert.equal(mapsSearch('migas', { lat: 38.0151, lon: -7.8632 }),
    'https://www.google.com/maps/search/migas/@38.0151,-7.8632,16z');
});
