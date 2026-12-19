import test from 'node:test';
import assert from 'node:assert/strict';
import { toXY, toLatLon, buildPlan } from '../src/plan.js';

const o = { lat: 38.7135, lon: -9.1600 };

test('0.001° of longitude east at Lisbon is about 87 m', () => {
  const p = toXY({ lat: o.lat, lon: o.lon + 0.001 }, o);
  assert.ok(Math.abs(p.x - 86.9) < 1, `x=${p.x}`);
  assert.ok(Math.abs(p.y) < 0.01);
});

test('toLatLon inverts toXY', () => {
  const q = { lat: 38.7141, lon: -9.1591 };
  const back = toLatLon(toXY(q, o), o);
  assert.ok(Math.abs(back.lat - q.lat) < 1e-7 && Math.abs(back.lon - q.lon) < 1e-7);
});

// a 20 m square building north of the origin, with a heritage point inside it
const sq = (lat, lon, d = 0.0001) => [[lat, lon], [lat, lon + d], [lat + d, lon + d], [lat + d, lon], [lat, lon]];
const way = (id, tags, ll) => ({ type: 'way', id, tags, geometry: ll.map(([lat, lon]) => ({ lat, lon })) });
const osm = [
  way(1, { building: 'yes' }, sq(38.7137, -9.1601)),
  way(2, { building: 'yes' }, sq(38.7130, -9.1605)),
  way(3, { highway: 'residential', name: 'Rua A' }, [[38.7133, -9.1610], [38.7133, -9.1590]]),
  way(4, { highway: 'residential', name: 'Rua A' }, [[38.7133, -9.1590], [38.7133, -9.1589]]),
];
const heritage = { id: 'h', type: 'building', lat: 38.71375, lon: -9.16005, name: { pt: 'H' } };
const far = { id: 'far', type: 'building', lat: 38.7200, lon: -9.1600, name: { pt: 'Far' } };
const tree = { id: 't', type: 'tree', lat: 38.7134, lon: -9.1602, name: { pt: 'T' } };
const garden = { id: 'g', type: 'garden', lat: 38.7200, lon: -9.1700, name: { pt: 'G' },
  polygon: [[-9.1605, 38.7130], [-9.1595, 38.7130], [-9.1595, 38.7140], [-9.1605, 38.7140], [-9.1605, 38.7130]] };

test('footprint containing a heritage point is linked to that place', () => {
  const p = buildPlan(o, osm, [heritage]);
  assert.equal(p.buildings.find((b) => b.id === 1).placeId, 'h');
  assert.equal(p.buildings.find((b) => b.id === 2).placeId, null);
});

test('a linked item sits at its footprint centroid', () => {
  const p = buildPlan(o, osm, [heritage]);
  const it = p.items.find((i) => i.place.id === 'h');
  const c = toXY({ lat: 38.71375, lon: -9.16005 }, o);
  assert.ok(Math.abs(it.x - c.x) < 1 && Math.abs(it.y - c.y) < 1);
});

test('items are numbered by distance and stay inside the radius', () => {
  const p = buildPlan(o, osm, [heritage, far, tree], { radius: 70 });
  assert.deepEqual(p.items.map((i) => [i.n, i.place.id]), [[1, 't'], [2, 'h']]);
});

test('at most 9 items are numbered', () => {
  const many = Array.from({ length: 15 }, (_, i) => ({ id: 'p' + i, type: 'tree', lat: o.lat + i * 0.00002, lon: o.lon, name: { pt: 'x' } }));
  assert.equal(buildPlan(o, [], many).items.length, 9);
});

test('standing inside a garden lists it even when its centre is far', () => {
  const p = buildPlan(o, [], [garden]);
  assert.equal(p.items[0].place.id, 'g');
  assert.equal(p.gardens.length, 1);
});

test('one readable label per street name, on its longest way', () => {
  const p = buildPlan(o, osm, []);
  const labels = p.streets.filter((s) => s.label);
  assert.equal(labels.length, 1);
  assert.equal(labels[0].id, 3);
  assert.ok(labels[0].label.angle > -90 && labels[0].label.angle <= 90);
});

test('a long street gets its label inside the drawing, not on a far segment', () => {
  const longWay = way(9, { highway: 'yes', name: 'Avenida Longa' }, [[38.7135, -9.1700], [38.7135, -9.1650], [38.7136, -9.1600], [38.7137, -9.1598]]);
  const p = buildPlan(o, [longWay], [], { radius: 70 });
  const l = p.streets.find((s) => s.label).label;
  assert.ok(Math.hypot(l.x, l.y) <= 70, `label at ${l.x},${l.y}`);
});

test('a street that never enters the drawing gets no label', () => {
  const away = way(10, { highway: 'yes', name: 'Longe' }, [[38.7200, -9.1700], [38.7200, -9.1690]]);
  assert.equal(buildPlan(o, [away], []).streets.filter((s) => s.label).length, 0);
});

test('park outlines from the map data are drawn as gardens', () => {
  const park = way(11, { leisure: 'park', name: 'Jardim Público' }, sq(38.7134, -9.1601, 0.0003));
  const p = buildPlan(o, [park], []);
  assert.equal(p.gardens.length, 1);
  assert.equal(p.gardens[0].placeId, null);
});

test('road centre lines are kept as plain reference lines', () => {
  const road = way(12, { road: 'residential' }, [[38.7130, -9.1610], [38.7140, -9.1590]]);
  const p = buildPlan(o, [road], []);
  assert.equal(p.roads.length, 1);
  assert.equal(p.roads[0].cls, 'residential');
});

test('"me" is placed relative to the view centre', () => {
  const p = buildPlan(o, [], [], { me: { lat: o.lat, lon: o.lon + 0.0005 } });
  assert.ok(Math.abs(p.me.x - 43.4) < 1 && Math.abs(p.me.y) < 0.01);
});

import { readableAngle, screenToMap } from '../src/plan.js';

test('labels stay readable after the plan is rotated', () => {
  // a label at 10° on a plan rotated by 180° would read upside down: flip it
  const a = readableAngle(10, 180);
  const onScreen = ((a + 180 + 540) % 360) - 180;
  assert.ok(onScreen > -90 && onScreen <= 90, `on screen ${onScreen}`);
  assert.equal(readableAngle(10, 0), 10);
});

test('a drag on a rotated plan moves the map the way the finger went', () => {
  // plan rotated so heading east (90°) is up: dragging the finger down (screen +y)
  // pulls the map toward the user, i.e. the view moves east
  const d = screenToMap(0, 10, 90);
  assert.ok(Math.abs(d.x + 10) < 1e-9 && Math.abs(d.y) < 1e-9, JSON.stringify(d));
  const n = screenToMap(0, 10, 0); // north-up: finger down → map delta (0,-10) in svg y-down
  assert.ok(Math.abs(n.x) < 1e-9 && Math.abs(n.y - 10) < 1e-9);
});
