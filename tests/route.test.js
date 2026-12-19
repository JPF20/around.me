import test from 'node:test';
import assert from 'node:assert/strict';
import { highlights, nextStep, stepText, distanceToRoute } from '../src/route.js';

const me = { lat: 38.0118, lon: -7.8700 };
const P = (id, type, lat, lon, status) => ({ id, type, lat, lon, name: { pt: id }, fields: status ? { status: { value: status } } : {} });
const places = [
  P('casa', 'building', 38.0120, -7.8701, 'Monumento de Interesse Municipal'),
  P('castelo', 'building', 38.0153, -7.8634, 'Monumento Nacional'),
  P('igreja', 'building', 38.0140, -7.8650, 'Imóvel de Interesse Público'),
  P('jardim', 'garden', 38.0125, -7.8690),
  P('arvore', 'tree', 38.0126, -7.8691, 'Arvoredo de Interesse Público'),
  P('longe', 'building', 38.20, -7.50, 'Monumento Nacional'),
  P('banal', 'building', 38.0119, -7.8700),
];

test('highlights rank national monuments first, then public interest, gardens and trees', () => {
  const h = highlights(places, me).map((p) => p.id);
  assert.equal(h[0], 'castelo');
  assert.ok(h.indexOf('igreja') < h.indexOf('casa'));
  assert.ok(h.includes('jardim') && h.includes('arvore'));
});
test('highlights skip places that are far away or have no standing', () => {
  const h = highlights(places, me).map((p) => p.id);
  assert.ok(!h.includes('longe') && !h.includes('banal'));
});

// route along a straight street east, then north
const route = {
  coords: [[-7.8700, 38.0118], [-7.8680, 38.0118], [-7.8680, 38.0138]],
  steps: [
    { type: 'depart', modifier: '', name: 'Rua A', loc: [-7.8700, 38.0118] },
    { type: 'turn', modifier: 'left', name: 'Rua B', loc: [-7.8680, 38.0118] },
    { type: 'arrive', modifier: '', name: '', loc: [-7.8680, 38.0138] },
  ],
};

test('next step is the first turn ahead, with metres to it', () => {
  const s = nextStep(route, { lat: 38.0118, lon: -7.8690 });
  assert.equal(s.step.type, 'turn');
  assert.ok(s.inM > 80 && s.inM < 95, `inM=${s.inM}`);
});
test('after the turn, the next step is arrival', () => {
  assert.equal(nextStep(route, { lat: 38.0128, lon: -7.8680 }).step.type, 'arrive');
});
test('step text in both languages', () => {
  assert.equal(stepText({ type: 'turn', modifier: 'left', name: 'Rua B' }, 'en', 'Castelo'), 'Turn left onto Rua B');
  assert.equal(stepText({ type: 'turn', modifier: 'right', name: 'Rua B' }, 'pt', 'Castelo'), 'Vira à direita para Rua B');
  assert.equal(stepText({ type: 'arrive' }, 'pt', 'Castelo'), 'Chegas a Castelo');
  assert.equal(stepText({ type: 'turn', modifier: 'slight left', name: '' }, 'en', 'X'), 'Keep slightly left');
});
test('distance to the route detects going off course', () => {
  assert.ok(distanceToRoute(route, { lat: 38.0118, lon: -7.8690 }) < 2);
  assert.ok(distanceToRoute(route, { lat: 38.0130, lon: -7.8700 }) > 100);
});

import { stepLine } from '../src/route.js';
test('a manoeuvre right here says "now", otherwise "in N m"', () => {
  const s = { type: 'turn', modifier: 'right', name: '' };
  assert.equal(stepLine({ step: s, inM: 3 }, 'en', 'X'), 'Turn right · now');
  assert.equal(stepLine({ step: s, inM: 3 }, 'pt', 'X'), 'Vira à direita · agora');
  assert.equal(stepLine({ step: s, inM: 42 }, 'en', 'X'), 'Turn right · in 40 m');
  assert.equal(stepLine({ step: { type: 'arrive' }, inM: 42 }, 'en', 'X'), 'Arrive at X');
});

import { routeUrl, SPEED, reachKm, transitLink } from '../src/route.js';
test('walking and cycling use their own routing profiles', () => {
  const a = { lat: 38.01, lon: -7.87 }, b = { lat: 38.02, lon: -7.86 };
  assert.ok(routeUrl(a, b, 'walk').includes('/routed-foot/route/v1/foot/-7.87,38.01;-7.86,38.02'));
  assert.ok(routeUrl(a, b, 'bike').includes('/routed-bike/route/v1/bike/'));
  assert.ok(SPEED.bike > SPEED.walk * 2);
});
test('reach: walking stays close, cycling covers the city', () => {
  assert.equal(reachKm('walk', false), 2);
  assert.equal(reachKm('walk', true), 1.5);
  assert.equal(reachKm('bike', false), 8);
  assert.equal(reachKm('bike', true), 6);
});
test('public transport hands over to Google Maps with travelmode=transit', () => {
  const u = transitLink({ lat: 38.01, lon: -7.87 }, { lat: 38.02, lon: -7.86 });
  assert.equal(u, 'https://www.google.com/maps/dir/?api=1&origin=38.01%2C-7.87&destination=38.02%2C-7.86&travelmode=transit');
});
