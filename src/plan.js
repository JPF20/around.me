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

function streetLabel(pts) {
  let best = null;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!best || L > best.L) best = { L, a, b };
  }
  let angle = (Math.atan2(best.b[1] - best.a[1], best.b[0] - best.a[0]) * 180) / Math.PI;
  if (angle > 90) angle -= 180;
  if (angle <= -90) angle += 180;
  return { x: (best.a[0] + best.b[0]) / 2, y: (best.a[1] + best.b[1]) / 2, angle };
}

/**
 * Build the drawing for one spot.
 * osm: Overpass elements with geometry. places: Place[] from data/places.json.
 */
export function buildPlan(origin, osm, places, { radius = 70, max = 9 } = {}) {
  const xyRing = (geom) => geom.map((g) => { const p = toXY({ lat: g.lat, lon: g.lon }, origin); return [p.x, p.y]; });
  const buildingPlaces = places.filter((p) => p.type === 'building');

  const buildings = osm.filter((e) => e.tags?.building && e.geometry).map((e) => {
    const ring = e.geometry.map((g) => [g.lon, g.lat]);
    const hit = buildingPlaces.find((p) => pointInPolygon(p, ring));
    return { id: e.id, pts: xyRing(e.geometry), placeId: hit ? hit.id : null };
  });

  const ways = osm.filter((e) => e.tags?.highway && e.tags?.name && e.geometry)
    .map((e) => ({ id: e.id, name: e.tags.name, pts: xyRing(e.geometry) }));
  const longest = {};
  for (const w of ways) if (!longest[w.name] || length(w.pts) > length(longest[w.name].pts)) longest[w.name] = w;
  const streets = ways.map((w) => (longest[w.name] === w ? { ...w, label: streetLabel(w.pts) } : w));

  const inGarden = (p) => p.polygon && pointInPolygon(origin, p.polygon);
  const gardensNear = places.filter((p) => p.type === 'garden' && (inGarden(p) || distanceM(origin, p) <= radius * 2));
  const gardens = gardensNear.map((p) => ({ placeId: p.id, pts: p.polygon.map(([lon, lat]) => { const q = toXY({ lat, lon }, origin); return [q.x, q.y]; }) }));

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
  return { radius, buildings, streets, gardens, trees, items };
}
