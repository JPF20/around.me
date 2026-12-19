// Building outlines, park outlines and street names anywhere, from OpenFreeMap
// vector tiles (OpenStreetMap data). The tile decoder loads only when needed.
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
export function ringsToElements(rings, t, kind, prefix, name = '') {
  const out = [];
  rings.forEach((ring, i) => {
    if (kind !== 'line' && area(ring) <= 0) return;
    const geometry = ring.map((p) => tileToLatLon(t.z, t.x, t.y, p.x, p.y, t.extent));
    const tags = kind === 'building' ? { building: 'yes' } : kind === 'park' ? { leisure: 'park', name } : { highway: 'yes', name };
    out.push({ type: 'way', id: `${prefix}${i}`, tags, geometry });
  });
  return out;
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

/** Elements for the tiles covering a box of r metres around o. */
export async function fetchTileElements(o, r = 110) {
  await load();
  const dy = r / 111320, dx = r / (111320 * Math.cos((o.lat * Math.PI) / 180));
  const keys = new Set();
  for (const [la, lo] of [[o.lat - dy, o.lon - dx], [o.lat - dy, o.lon + dx], [o.lat + dy, o.lon - dx], [o.lat + dy, o.lon + dx]]) keys.add(tileOf(la, lo).join('/'));
  const out = [];
  await Promise.all([...keys].map(async (k) => {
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
  }));
  return out;
}
