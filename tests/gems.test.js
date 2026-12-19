import test from 'node:test';
import assert from 'node:assert/strict';
import { foodPlaces } from '../src/food.js';
import { parseRegion } from '../src/regions.js';
import { askGemsUrl, cityOf } from '../src/picks.js';

const n = (name, lat, lon, tags = {}) => ({ type: 'node', lat, lon, tags: { amenity: 'restaurant', name, ...tags } });
const PANTHEON = { lat: 41.8986, lon: 12.4769, status: 'patrimonio', type: 'building', heritage: 4 };

test('regional cuisine and an old opening date make a place a likely local, with reasons', () => {
  const [p] = foodPlaces([n('Da Enzo', 41.889, 12.475, { cuisine: 'roman;regional', start_date: '1975' })], { cc: 'IT' });
  assert.equal(p.local, true);
  assert.deepEqual(p.guess.why, ['cuisine', 'old']);
});

test('a typical name alone is enough, but right beside a top sight it is not', () => {
  const [far] = foodPlaces([n('Osteria del Sole', 41.892, 12.47)], { cc: 'IT', sights: [PANTHEON] });
  assert.equal(far.local, true);
  const [near] = foodPlaces([n('Osteria del Pantheon', 41.8988, 12.4771)], { cc: 'IT', sights: [PANTHEON] });
  assert.equal(near.local, false);
  assert.ok(near.guess.why.includes('tourist'));
});

test('tourist-bait names in a non-English country count against', () => {
  const [p] = foodPlaces([n('Authentic Italian Food & Pizza', 41.892, 12.47, { cuisine: 'italian' })], { cc: 'IT' });
  assert.equal(p.local, false);
  assert.ok(p.guess.why.includes('bait'));
});

test('an ordinary place with no signals stays unmarked', () => {
  const [p] = foodPlaces([n('Bar Centrale', 41.892, 12.47)], { cc: 'IT' });
  assert.equal(p.local, false);
  assert.deepEqual(p.guess.why, []);
});

test('the geocoder answer also names the town', () => {
  assert.equal(parseRegion({ address: { country_code: 'it', city: 'Roma', 'ISO3166-2-lvl4': 'IT-62' } }).city, 'Roma');
  assert.equal(parseRegion({ address: { country_code: 'pt', town: 'Moura' } }).city, 'Moura');
});

test('asking for gems opens a filled-in request on the app’s GitHub', () => {
  const u = new URL(askGemsUrl({ city: 'Bologna', cc: 'IT' }, { lat: 44.4949, lon: 11.3426 }));
  assert.equal(u.origin + u.pathname, 'https://github.com/JPF20/around.me/issues/new');
  assert.equal(u.searchParams.get('title'), 'Gemas: Bologna (IT)');
  assert.match(u.searchParams.get('body'), /44\.4949, ?11\.3426/);
});

test('cities with picks are known; others are not', () => {
  assert.equal(cityOf({ lat: 38.0151, lon: -7.8632 }), 'beja');
  assert.equal(cityOf({ lat: 44.4949, lon: 11.3426 }), null);
});
