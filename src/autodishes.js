// Automatic dishes for countries without a curated list: Wikidata dishes whose
// country of origin (P495) is that country, most-linked first. Free, but rougher.
import { REGIONS } from './dishes.js';

const KEY = 'auto1:';
const id = (b) => b.d.value.split('/').pop();
const sentence = (s) => (s ? s[0].toUpperCase() + s.slice(1).replace(/\.?$/, '.') : '');

export const autoQuery = (cc) => `SELECT ?d ?en ?pt ?den ?dpt ?cen ?cpt ?sl WHERE {
  { SELECT ?d ?sl WHERE {
      ?c wdt:P297 "${cc}" .
      ?d wdt:P495 ?c ; wdt:P279|wdt:P31 wd:Q746549 ; wikibase:sitelinks ?sl .
    } ORDER BY DESC(?sl) LIMIT 12 }
  ?c wdt:P297 "${cc}" .
  OPTIONAL { ?d rdfs:label ?en FILTER(lang(?en) = "en") }
  OPTIONAL { ?d rdfs:label ?pt FILTER(lang(?pt) = "pt") }
  OPTIONAL { ?d schema:description ?den FILTER(lang(?den) = "en") }
  OPTIONAL { ?d schema:description ?dpt FILTER(lang(?dpt) = "pt") }
  OPTIONAL { ?c rdfs:label ?cen FILTER(lang(?cen) = "en") }
  OPTIONAL { ?c rdfs:label ?cpt FILTER(lang(?cpt) = "pt") }
} ORDER BY DESC(?sl) LIMIT 12`;

export function parseAuto(cc, json) {
  const rows = json?.results?.bindings ?? [];
  const seen = new Set(); const dishes = [];
  for (const b of rows) {
    const q = id(b);
    const name = (b.pt?.value || b.en?.value || '').replace(/\s*\(.*\)\s*$/, '');
    if (seen.has(q) || !name || /^Q\d+$/.test(name)) continue;
    seen.add(q);
    const en = sentence(b.den?.value) || name;
    dishes.push({ id: `auto-${cc}:${q}`, name, q: b.en?.value || name, en, pt: sentence(b.dpt?.value) || en });
    if (dishes.length === 8) break;
  }
  if (dishes.length < 3) return null;
  const c = rows[0];
  return { en: c.cen?.value || cc, pt: c.cpt?.value || c.cen?.value || cc, auto: true, dishes };
}

/** Loads (or reuses) the automatic list for a country; returns its region key, or null. */
export async function autoDishes(cc, { fetchFn = fetch, storage = globalThis.localStorage } = {}) {
  const key = `auto-${cc}`;
  if (REGIONS[key]) return key;
  let region = null;
  try { const hit = storage?.getItem(KEY + cc); if (hit) region = JSON.parse(hit); } catch {}
  if (!region) {
    const url = 'https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(autoQuery(cc));
    for (let i = 0; i < 2 && !region; i++) {
      try { const r = await fetchFn(url, { headers: { Accept: 'application/sparql-results+json' }, signal: AbortSignal.timeout(20000) }); if (r.ok) region = parseAuto(cc, await r.json()) ?? false; } catch {}
    }
    if (region === false) region = null;
    try { storage?.setItem(KEY + cc, JSON.stringify(region)); } catch {}
  }
  if (!region) return null;
  REGIONS[key] = region;
  return key;
}
