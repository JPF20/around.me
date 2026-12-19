// Building outlines, park outlines and street names anywhere, from OpenFreeMap
// vector tiles (OpenStreetMap data). The tile decoder loads only when needed.
import { isFoodTag } from './food.js';
const TILEJSON = 'https://tiles.openfreemap.org/planet';
const Z = 14;

/** Tile pixel → {lat, lon}. */
export function tileToLatLon(z, tx, ty, px, py, extent) {
  const n = 2 ** z, x = tx + px / extent, y = ty + py / extent;
  const lon = (x / n) * 360 - 180;
  const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI;
  return { lat, lon };
}

const area = (r) => r.slice(1).reduce((s, p, i) => s + (r[i].x * p.y - p.x * r[i].y), 0);

/** Rings in tile pixels → plan elements; holes (negative area) are skipped. */
export function ringsToElements(rings, t, kind, prefix, name = '', cls = '') {
  const out = [];
  const isLine = kind === 'line' || kind === 'road';
  rings.forEach((ring, i) => {
    if (!isLine && area(ring) <= 0) return;
    const geometry = ring.map((p) => tileToLatLon(t.z, t.x, t.y, p.x, p.y, t.extent));
    const tags = kind === 'building' ? { building: 'yes' } : kind === 'park' ? { leisure: 'park', name }
      : kind === 'road' ? { road: cls || 'road' } : { highway: 'yes', name };
    out.push({ type: 'way', id: `${prefix}${i}`, tags, geometry, bbox: bboxOf(geometry) });
  });
  return out;
}

export function bboxOf(geometry) {
  let s = 90, n = -90, w = 180, e = -180;
  for (const g of geometry) { if (g.lat < s) s = g.lat; if (g.lat > n) n = g.lat; if (g.lon < w) w = g.lon; if (g.lon > e) e = g.lon; }
  return { s, n, w, e };
}

let libs, tileUrl;
async function load() {
  if (!libs) {
    const [vt, pbf] = await Promise.all([
      import('https://cdn.jsdelivr.net/npm/@mapbox/vector-tile@2.0.3/+esm'),
      import('https://cdn.jsdelivr.net/npm/pbf@4.0.1/+esm'),
    ]);
    libs = { VectorTile: vt.VectorTile, Pbf: pbf.default };
  }
  if (!tileUrl) tileUrl = (await fetch(TILEJSON, { signal: AbortSignal.timeout(8000) }).then((r) => r.json())).tiles[0];
}

const tileOf = (lat, lon) => {
  const n = 2 ** Z;
  return [Math.floor(((lon + 180) / 360) * n), Math.floor(((1 - Math.log(Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180)) / Math.PI) / 2) * n)];
};

/** Tile keys "x/y" covering a box of r metres around o. */
export function tilesAround(o, r) {
  const dy = r / 111320, dx = r / (111320 * Math.cos((o.lat * Math.PI) / 180));
  const [x0, y0] = tileOf(o.lat + dy, o.lon - dx), [x1, y1] = tileOf(o.lat - dy, o.lon + dx);
  const keys = [];
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) keys.push(`${x}/${y}`);
  return keys;
}

const tileCache = new Map(); // "x/y" -> Promise<elements>
const tileDone = new Map(); // "x/y" -> elements, once decoded
/** Every element of every tile decoded so far. */
export const loadedTileElements = () => [...tileDone.values()].flat();

/** Elements for the tiles covering a box of r metres around o (tiles are cached). */
export async function fetchTileElements(o, r = 110) {
  await load();
  const parts = await Promise.all(tilesAround(o, r).map((k) => {
    if (!tileCache.has(k)) tileCache.set(k, decodeTile(k).then((els) => { tileDone.set(k, els); onTile?.(); return els; }).catch((e) => { tileCache.delete(k); throw e; }));
    return tileCache.get(k);
  }));
  return parts.flat();
}

let onTile = null;
/** Called whenever a new tile has been decoded. */
export const onTileLoaded = (fn) => { onTile = fn; };
/** Start loading the tiles around o in the background. */
export function prefetchTiles(o, r = 600) { fetchTileElements(o, r).catch(() => {}); }

async function decodeTile(k) {
  const out = [];
  {
    const [x, y] = k.split('/').map(Number);
    const buf = await fetch(tileUrl.replace('{z}', Z).replace('{x}', x).replace('{y}', y), { signal: AbortSignal.timeout(10000) }).then((res) => res.arrayBuffer());
    const vt = new libs.VectorTile(new libs.Pbf(buf));
    const add = (layer, kind, named) => {
      const L = vt.layers[layer];
      if (!L) return;
      for (let i = 0; i < L.length; i++) {
        const f = L.feature(i);
        const name = f.properties['name:pt'] || f.properties.name || '';
        if (named && !name) continue;
        out.push(...ringsToElements(f.loadGeometry(), { z: Z, x, y, extent: L.extent }, kind, `${layer}-${k}-${i}-`, name));
      }
    };
    add('building', 'building', false);
    add('transportation_name', 'line', true);
    add('park', 'park', false);
    const POI = vt.layers.poi;
    if (POI) for (let i = 0; i < POI.length; i++) {
      const f = POI.feature(i), pr = f.properties;
      const kind = isFoodTag(pr.subclass) ? pr.subclass : isFoodTag(pr.class) ? pr.class : null;
      const name = pr['name:pt'] || pr.name;
      if (!kind || !name || f.type !== 1) continue;
      const pt = f.loadGeometry()[0][0], ll = tileToLatLon(Z, x, y, pt.x, pt.y, POI.extent);
      out.push({ type: 'node', id: `poi-${k}-${i}`, lat: ll.lat, lon: ll.lon, tags: { food: kind, name }, bbox: { s: ll.lat, n: ll.lat, w: ll.lon, e: ll.lon } });
    }
    const T = vt.layers.transportation;
    if (T) for (let i = 0; i < T.length; i++) {
      const f = T.feature(i), cls = f.properties.class;
      if (f.type !== 2 || !ROAD.has(cls)) continue;
      out.push(...ringsToElements(f.loadGeometry(), { z: Z, x, y, extent: T.extent }, 'road', `road-${k}-${i}-`, '', cls));
    }
  }
  return out;
}
const ROAD = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor', 'service', 'pedestrian', 'path']);
