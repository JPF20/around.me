// Which country and region you are in, from OpenStreetMap's free geocoder (Nominatim).
// One request per ~5 km area, kept in localStorage.

const KEY = 'rg2:';

/** { cc: 'IT', iso: ['IT-62', 'IT-RM'] } from a Nominatim reverse answer, or null. */
export function parseRegion(json) {
  const a = json?.address;
  if (!a?.country_code) return null;
  const iso = Object.keys(a).filter((k) => k.startsWith('ISO3166-2')).sort().map((k) => a[k]);
  const city = a.city || a.town || a.village || a.municipality;
  return { cc: a.country_code.toUpperCase(), iso, ...(city ? { city } : {}) };
}

export async function regionAt({ lat, lon }, { fetchFn = fetch, storage = globalThis.localStorage } = {}) {
  const cell = `${KEY}${(Math.round(lat * 20) / 20).toFixed(2)},${(Math.round(lon * 20) / 20).toFixed(2)}`;
  try { const hit = storage?.getItem(cell); if (hit) return JSON.parse(hit); } catch {}
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&addressdetails=1&lat=${lat}&lon=${lon}`;
  const r = await fetchFn(url);
  if (!r.ok) throw new Error(`nominatim ${r.status}`);
  const out = parseRegion(await r.json());
  if (out) try { storage?.setItem(cell, JSON.stringify(out)); } catch {}
  return out;
}
