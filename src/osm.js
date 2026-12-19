// Building outlines and street axes around a point. Primary source: the city's
// own map server (CML "Edificado e Vias") inside Lisbon; elsewhere, or if that fails,
// OpenFreeMap vector tiles; last resort, OpenStreetMap Overpass.
import { fetchTileElements, bboxOf } from './tiles.js';
const CML = 'https://services.arcgis.com/1dSrzEWVQn5kHHyK/arcgis/rest/services/Edificado_e_Vias/FeatureServer/';
const OVERPASS = 'https://overpass-api.de/api/interpreter';
const cache = new Map();

/** Convert CML GeoJSON (buildings, streets) into the plan's element shape. */
export function fromCML(buildings, streets) {
  const ll = ([lon, lat]) => ({ lat, lon });
  const out = [];
  for (const f of buildings.features ?? []) {
    const g = f.geometry;
    if (!g) continue;
    const ring = g.type === 'Polygon' ? g.coordinates[0] : g.type === 'MultiPolygon' ? g.coordinates[0][0] : null;
    if (!ring) continue;
    out.push({ type: 'way', id: 'b' + (f.properties?.OBJECTID ?? f.id), tags: { building: 'yes', address: f.properties?.MORADA ?? '' }, geometry: ring.map(ll) });
  }
  for (const f of streets.features ?? []) {
    const g = f.geometry;
    if (!g) continue;
    const lines = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : [];
    lines.forEach((line, i) => out.push({ type: 'way', id: `v${f.properties?.OBJECTID}-${i}`, tags: { highway: 'yes', name: f.properties?.DESIGNACAO ?? '' }, geometry: line.map(ll) }));
  }
  return out;
}

const envelope = (o, r) => {
  const dy = r / 111320, dx = r / (111320 * Math.cos((o.lat * Math.PI) / 180));
  return `${o.lon - dx},${o.lat - dy},${o.lon + dx},${o.lat + dy}`;
};

async function getJSON(url, init, ms) {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(ms) });
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

async function fromCity(o, r) {
  const q = (id, f) => `${CML}${id}/query?where=1%3D1&geometry=${envelope(o, r)}&geometryType=esriGeometryEnvelope&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=${f}&outSR=4326&geometryPrecision=6&f=geojson`;
  const [b, v] = await Promise.all([getJSON(q(0, 'OBJECTID,MORADA'), {}, 10000), getJSON(q(1, 'OBJECTID,DESIGNACAO'), {}, 10000)]);
  if (b.error || v.error) throw new Error('cml');
  return fromCML(b, v);
}

async function fromOverpass(o, r) {
  const q = `[out:json][timeout:20];(way["building"](around:${r},${o.lat},${o.lon});way["highway"]["name"](around:${r + 40},${o.lat},${o.lon});node["amenity"~"^(restaurant|cafe|bar|pub|ice_cream)$"]["name"](around:2000,${o.lat},${o.lon}););out geom;`;
  const j = await getJSON(OVERPASS, { method: 'POST', body: 'data=' + encodeURIComponent(q) }, 20000);
  return j.elements ?? [];
}

const fn_isTiles = (els) => els.length && String(els[0].id).match(/^(building|transportation_name|park|road|poi)-/);

export async function fetchOSM(o, r = 110, { lisbon = true } = {}) {
  const key = `${o.lat.toFixed(4)},${o.lon.toFixed(4)}`;
  if (cache.has(key)) return cache.get(key);
  const tries = [fetchTileElements, ...(lisbon ? [fromCity] : []), fromOverpass];
  let els, err;
  for (const fn of tries) {
    try { els = await fn(o, r); break; } catch (e) { err = e; }
  }
  if (!els) throw err;
  for (const e of els) if (!e.bbox && e.geometry) e.bbox = bboxOf(e.geometry);
  if (fn_isTiles(els)) return els; // tiles are cached per tile, not per spot
  cache.set(key, els);
  return els;
}
