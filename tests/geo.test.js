import test from 'node:test';
import assert from 'node:assert/strict';
import { distanceM, bearingDeg, pointInPolygon, pickInFront } from '../src/geo.js';

const basilica = { lat: 38.71335, lon: -9.16033 };
const gardenGate = { lat: 38.71195, lon: -9.15985 };

test('distance basilica → garden gate is 120–200 m', () => {
  const d = distanceM(basilica, gardenGate);
  assert.ok(d > 120 && d < 200, `got ${d}`);
});

test('bearing due east is 90', () => {
  assert.equal(Math.round(bearingDeg({ lat: 38.71, lon: -9.16 }, { lat: 38.71, lon: -9.15 })), 90);
});

test('bearing due north is 0', () => {
  assert.equal(Math.round(bearingDeg({ lat: 38.71, lon: -9.16 }, { lat: 38.72, lon: -9.16 })) % 360, 0);
});

const square = [[-9.161, 38.711], [-9.159, 38.711], [-9.159, 38.713], [-9.161, 38.713], [-9.161, 38.711]];
test('pointInPolygon inside and outside', () => {
  assert.equal(pointInPolygon({ lat: 38.712, lon: -9.160 }, square), true);
  assert.equal(pointInPolygon({ lat: 38.714, lon: -9.160 }, square), false);
});

const pos = { lat: 38.712, lon: -9.160 };
const garden = { id: 'g', type: 'garden', lat: 38.7125, lon: -9.1600, polygon: square };
const nearBuilding = { id: 'b', type: 'building', lat: 38.71205, lon: -9.16000 };

test('inside garden polygon picks garden over nearer building', () => {
  assert.equal(pickInFront(pos, 90, [nearBuilding, garden]).id, 'g');
});

// items ~100 m away from an origin outside the garden
const o = { lat: 38.700, lon: -9.150 };
const north = { id: 'n', type: 'building', lat: 38.7009, lon: -9.1500 };          // ~100 m, 0°
const offAxis40 = { id: 'x', type: 'building', lat: 38.70069, lon: -9.14925 };    // ~40°
const offAxis10 = { id: 'y', type: 'building', lat: 38.70089, lon: -9.14980 };    // ~10°
const close = { id: 'c', type: 'tree', lat: 38.7000, lon: -9.1494 };              // ~52 m, east

test('heading null → nearest within 150 m', () => {
  assert.equal(pickInFront(o, null, [north, close]).id, 'c');
});

test('heading 0 ignores item 40° off-axis, picks one 10° off-axis', () => {
  assert.equal(pickInFront(o, 0, [offAxis40, offAxis10]).id, 'y');
});

test('heading 0 with nothing in cone falls back to nearest', () => {
  assert.equal(pickInFront(o, 0, [close]).id, 'c');
});

test('nothing within 150 m → null', () => {
  assert.equal(pickInFront({ lat: 38.80, lon: -9.10 }, 0, [north, close]), null);
});

test('strict mode returns null when nothing is inside the cone', () => {
  assert.equal(pickInFront(o, 0, [close], { strict: true }), null);
  assert.equal(pickInFront(o, 0, [offAxis10], { strict: true }).id, 'y');
});
