// OpenStreetMap footprints and named streets around a point, via Overpass.
const ENDPOINT = 'https://overpass-api.de/api/interpreter';
const cache = new Map();

export async function fetchOSM(o, r = 110) {
  const key = `${o.lat.toFixed(4)},${o.lon.toFixed(4)}`;
  if (cache.has(key)) return cache.get(key);
  const q = `[out:json][timeout:20];(way["building"](around:${r},${o.lat},${o.lon});way["highway"]["name"](around:${r + 40},${o.lat},${o.lon}););out geom;`;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 15000);
  try {
    const res = await fetch(ENDPOINT, { method: 'POST', body: 'data=' + encodeURIComponent(q), signal: ctl.signal,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
    if (!res.ok) throw new Error(res.status);
    const els = (await res.json()).elements ?? [];
    cache.set(key, els);
    return els;
  } finally { clearTimeout(timer); }
}
