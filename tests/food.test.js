import test from 'node:test';
import assert from 'node:assert/strict';
import { foodPlaces, FOOD_KINDS } from '../src/food.js';
import { cardModel, renderCard } from '../src/card.js';

const els = [
  { type: 'node', id: 'p1', lat: 38.015, lon: -7.863, tags: { food: 'restaurant', name: 'A Muralha' } },
  { type: 'node', id: 'p2', lat: 38.015, lon: -7.863, tags: { food: 'restaurant', name: 'A Muralha' } },   // same place in two tiles
  { type: 'node', id: 'p3', lat: 38.016, lon: -7.864, tags: { food: 'cafe', name: 'Café de Santo Amaro' } },
  { type: 'node', id: 'p4', lat: 38.016, lon: -7.864, tags: { food: 'pub', name: 'Tasca' } },
  { type: 'node', id: 'p5', lat: 38.016, lon: -7.864, tags: { food: 'restaurant' } },                      // no name
  { type: 'node', id: 'p6', lat: 38.016, lon: -7.865, tags: { amenity: 'fast_food', name: 'Love Burger' } }, // raw OSM
  { type: 'way', id: 'w1', tags: { building: 'yes' }, geometry: [] },
];
const F = foodPlaces(els);

test('named food places become places of type food, one per spot', () => {
  assert.deepEqual(F.map((p) => p.name.pt).sort(), ['A Muralha', 'Café de Santo Amaro', 'Tasca']);
  assert.ok(F.every((p) => p.type === 'food'));
});
test('kinds are grouped: pubs count as bars, raw OSM amenity tags work', () => {
  assert.equal(foodPlaces([{ lat: 1, lon: 1, tags: { amenity: 'pub', name: 'O Zé' } }])[0].kind, 'bar');
  assert.ok(FOOD_KINDS.includes('cafe'));
});

test('fast food and chains are left out', () => {
  const out = foodPlaces([
    { lat: 1, lon: 1, tags: { food: 'fast_food', name: 'Love Burger' } },
    { lat: 1, lon: 2, tags: { food: 'restaurant', name: 'Burger King' } },
    { lat: 1, lon: 3, tags: { food: 'restaurant', name: 'Telepizza Beja' } },
    { lat: 1, lon: 4, tags: { food: 'cafe', name: 'Starbucks' } },
    { lat: 1, lon: 5, tags: { food: 'restaurant', name: "McDonald's" } },
    { lat: 1, lon: 6, tags: { food: 'restaurant', name: 'O Árbitro' } },
  ]);
  assert.deepEqual(out.map((p) => p.name.pt), ['O Árbitro']);
});

test('tascas, tabernas, adegas and the like are marked as local food', () => {
  const out = foodPlaces([
    { lat: 1, lon: 1, tags: { food: 'cafe', name: 'Taberna Sheilla' } },
    { lat: 1, lon: 2, tags: { food: 'bar', name: 'Tascas e Petiscos' } },
    { lat: 1, lon: 3, tags: { food: 'restaurant', name: 'Adega 25 de Abril' } },
    { lat: 1, lon: 4, tags: { food: 'restaurant', name: 'Casa de Pasto O Zé' } },
    { lat: 1, lon: 5, tags: { food: 'restaurant', name: 'Churrasqueira Frango Dourado' } },
    { lat: 1, lon: 6, tags: { food: 'restaurant', name: 'Sushi Place' } },
  ]);
  assert.deepEqual(out.filter((p) => p.local).map((p) => p.name.pt).length, 5);
  assert.equal(out.find((p) => p.name.pt === 'Sushi Place').local, false);
});
test('a food card links to OpenStreetMap and to Google Maps for reviews', () => {
  const m = cardModel(F.find((p) => p.name.pt === 'A Muralha'), 'en');
  assert.equal(m.tag, 'RESTAURANT');
  const html = renderCard(m, 'en');
  assert.ok(html.includes('https://www.openstreetmap.org/?mlat=38.015&amp;mlon=-7.863'));
  assert.ok(html.includes('https://www.google.com/maps/search/?api=1&amp;query=A%20Muralha%2038.015%2C-7.863'));
  assert.ok(html.includes('Google Maps'));
});
