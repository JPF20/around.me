// Plan drawing model: local metres around an origin, OSM footprints and streets,
// our places numbered by distance. Pure functions, no DOM.
import { pointInPolygon, distanceM } from './geo.js';

const M_LAT = 111320;
const mLon = (lat) => 111320 * Math.cos((lat * Math.PI) / 180);

/** {lat,lon} → {x,y} metres east/north of origin. */
export const toXY = (p, o) => ({ x: (p.lon - o.lon) * mLon(o.lat), y: (p.lat - o.lat) * M_LAT });
/** {x,y} metres → {lat,lon}. */
export const toLatLon = (p, o) => ({ lat: o.lat + p.y / M_LAT, lon: o.lon + p.x / mLon(o.lat) });

const centroid = (pts) => {
  const n = pts.length - (pts.length > 1 && pts[0][0] === pts.at(-1)[0] && pts[0][1] === pts.at(-1)[1] ? 1 : 0);
  let x = 0, y = 0;
  for (let i = 0; i < n; i++) { x += pts[i][0]; y += pts[i][1]; }
  return { x: x / n, y: y / n };
};
const length = (pts) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);

// Label on the longest segment inside the drawing (segment midpoint within r); null if none.
function streetLabel(pts, r) {
  let best = null;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]];
    // clip the segment to the square view by sampling, keep the visible run
    const vis = [];
    for (let k = 0; k <= 20; k++) {
      const x = a[0] + ((b[0] - a[0]) * k) / 20, y = a[1] + ((b[1] - a[1]) * k) / 20;
      if (Math.hypot(x, y) <= r) vis.push([x, y]);
    }
    if (vis.length < 2) continue;
    const [p, q] = [vis[0], vis.at(-1)];
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (!best || L > best.L) best = { L, a: p, b: q };
  }
  if (!best) return null;
  let angle = (Math.atan2(best.b[1] - best.a[1], best.b[0] - best.a[0]) * 180) / Math.PI;
  if (angle > 90) angle -= 180;
  if (angle <= -90) angle += 180;
  return { x: (best.a[0] + best.b[0]) / 2, y: (best.a[1] + best.b[1]) / 2, angle, len: best.L };
}
const segLen = (l) => l.len;


/**
 * Build the drawing for one spot.
 * osm: Overpass elements with geometry. places: Place[] from data/places.json.
 */
/** Elements whose bbox touches a box of r metres around o (elements without bbox are kept). */
export function withinBox(els, o, r) {
  const dy = r / M_LAT, dx = r / mLon(o.lat);
  const s = o.lat - dy, n = o.lat + dy, w = o.lon - dx, e = o.lon + dx;
  return els.filter((el) => !el.bbox || (el.bbox.n >= s && el.bbox.s <= n && el.bbox.e >= w && el.bbox.w <= e));
}

export function buildPlan(origin, osm, places, { radius = 70, max = 9, me = null } = {}) {
  const xyRing = (geom) => geom.map((g) => { const p = toXY({ lat: g.lat, lon: g.lon }, origin); return [p.x, p.y]; });
  const buildingPlaces = places.filter((p) => p.type === 'building');

  const buildings = osm.filter((e) => e.tags?.building && e.geometry).map((e) => {
    const ring = e.geometry.map((g) => [g.lon, g.lat]);
    const hit = buildingPlaces.find((p) => pointInPolygon(p, ring));
    return { id: e.id, pts: xyRing(e.geometry), placeId: hit ? hit.id : null };
  });

  const ways = osm.filter((e) => e.tags?.highway && e.tags?.name && e.geometry)
    .map((e) => ({ id: e.id, name: e.tags.name, pts: xyRing(e.geometry) }));
  const withLabel = ways.map((w) => ({ ...w, cand: streetLabel(w.pts, radius) }));
  const best = {};
  for (const w of withLabel) {
    if (!w.cand) continue;
    const vl = segLen(w.cand);
    if (!best[w.name] || vl > best[w.name].vl || (vl === best[w.name].vl && length(w.pts) > length(best[w.name].w.pts))) best[w.name] = { w, vl };
  }
  const streets = withLabel.map(({ cand, ...w }) => (best[w.name]?.w.id === w.id ? { ...w, label: cand } : w));

  const inGarden = (p) => !!p.polygon && pointInPolygon(origin, p.polygon);
  const gardensNear = places.filter((p) => p.type === 'garden' && (inGarden(p) || distanceM(origin, p) <= radius * 2));
  const gardens = gardensNear.filter((p) => p.polygon).map((p) => ({ placeId: p.id, pts: p.polygon.map(([lon, lat]) => { const q = toXY({ lat, lon }, origin); return [q.x, q.y]; }) }));
  for (const e of osm) if (e.tags?.leisure === 'park' && e.geometry) gardens.push({ placeId: null, pts: xyRing(e.geometry) });

  const items = places
    .map((p) => {
      const fp = p.type === 'building' && buildings.find((b) => b.placeId === p.id);
      const at = fp ? centroid(fp.pts) : toXY(p, origin);
      const d = inGarden(p) ? 0 : Math.hypot(at.x, at.y);
      return { place: p, x: at.x, y: at.y, d };
    })
    .filter((i) => i.d <= radius)
    .sort((a, b) => a.d - b.d)
    .slice(0, max)
    .map((i, k) => ({ ...i, n: k + 1 }));

  const trees = items.filter((i) => i.place.type === 'tree').map((i) => ({ x: i.x, y: i.y, placeId: i.place.id }));
  const roads = osm.filter((e) => e.tags?.road && e.geometry).map((e) => ({ cls: e.tags.road, pts: xyRing(e.geometry) }));
  return { radius, buildings, streets, gardens, trees, items, roads, me: me ? toXY(me, origin) : null };
}

const norm = (a) => ((a + 540) % 360) - 180; // → (-180, 180]

/** Label angle (degrees, counter-clockwise) that stays upright once the plan is turned by rot degrees CCW. */
export function readableAngle(angle, rot) {
  const onScreen = norm(angle + rot);
  return onScreen > -90 && onScreen <= 90 ? angle : norm(angle + 180);
}

/** A finger drag (dx, dy in svg units, y down) → the same drag in the plan's own svg frame, when the plan is turned so `heading` is up. */
export function screenToMap(dx, dy, heading) {
  const r = (heading * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
  const x = dx * c - dy * s, y = dx * s + dy * c;
  return { x: Math.abs(x) < 1e-12 ? 0 : x, y: Math.abs(y) < 1e-12 ? 0 : y };
}
