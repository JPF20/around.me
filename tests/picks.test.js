import test from 'node:test';
import assert from 'node:assert/strict';
import { cityOf, applyPicks, PICKS } from '../src/picks.js';

test('city from position', () => {
  assert.equal(cityOf({ lat: 38.0151, lon: -7.8632 }), 'beja');
  assert.equal(cityOf({ lat: 38.7148, lon: -9.1592 }), 'lisboa');
  assert.equal(cityOf({ lat: 41.15, lon: -8.61 }), null);
});

test('every pick has a note in both languages and at least one source link', () => {
  for (const p of PICKS) {
    assert.ok(p.id && p.city && p.name && p.note.en && p.note.pt, p.id);
    assert.ok(p.sources.length && p.sources.every((s) => s.url.startsWith('https://')), p.id);
  }
});

const food = [
  { id: 'f1', type: 'food', kind: 'restaurant', name: { pt: 'Adega Típica 25 de Abril' }, lat: 38.0153, lon: -7.8640, fields: {}, links: [] },
  { id: 'f2', type: 'food', kind: 'restaurant', name: { pt: 'Restaurante Qualquer' }, lat: 38.0150, lon: -7.8630, fields: {}, links: [] },
  { id: 'f3', type: 'food', kind: 'cafe', name: { pt: 'Luiz da Rocha' }, lat: 38.0149, lon: -7.8629, fields: {}, links: [] },
];

test('map places that match a pick get the star, the note and the sources', () => {
  const { places } = applyPicks(food, { lat: 38.0151, lon: -7.8632 });
  const adega = places.find((p) => p.id === 'f1');
  assert.equal(adega.pick.id, 'adega-25-abril');
  assert.ok(adega.local);
  assert.equal(places.find((p) => p.id === 'f2').pick, undefined);
  assert.equal(places.find((p) => p.id === 'f3').pick.id, 'luiz-da-rocha');
});

test('picks not found on the map are still offered, with a Google Maps link and no position', () => {
  const { unplaced } = applyPicks(food, { lat: 38.0151, lon: -7.8632 });
  const ids = unplaced.map((p) => p.pick.id);
  assert.ok(ids.includes('maria-papoila') && !ids.includes('adega-25-abril'));
  const mp = unplaced.find((p) => p.pick.id === 'maria-papoila');
  assert.equal(mp.lat, undefined);
  assert.ok(mp.links[0].url.startsWith('https://www.google.com/maps/search/'));
});

test('picks of another city are not mixed in', () => {
  const { unplaced } = applyPicks([], { lat: 38.0151, lon: -7.8632 });
  assert.ok(unplaced.every((p) => p.pick.city === 'beja'));
});
