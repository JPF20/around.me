// Heritage, gardens and protected trees anywhere in Portugal, from Wikidata.
const ENDPOINT = 'https://query.wikidata.org/sparql';
const NOT_PROTECTED = /sem protec/i;

const query = (o, km) => `SELECT ?item ?itemLabel ?labelEn ?cc ?coord ?kind ?inception ?architectLabel ?heritageLabel WHERE {
  SERVICE wikibase:around { ?item wdt:P625 ?coord. bd:serviceParam wikibase:center "Point(${o.lon} ${o.lat})"^^geo:wktLiteral; wikibase:radius "${km}". }
  { ?item wdt:P1435 ?h. BIND("building" AS ?kind) } UNION { ?item wdt:P31/wdt:P279* wd:Q22698. BIND("garden" AS ?kind) } UNION { ?item wdt:P31/wdt:P279* wd:Q1107656. BIND("garden" AS ?kind) }
  OPTIONAL { ?item wdt:P571 ?inception. } OPTIONAL { ?item wdt:P84 ?architect. } OPTIONAL { ?item wdt:P1435 ?heritage. }
  OPTIONAL { ?item rdfs:label ?labelEn. FILTER(LANG(?labelEn) = "en") }
  OPTIONAL { ?item wdt:P17/wdt:P297 ?cc. }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "pt,en,mul,es,fr,it,de". }
}`;

/** SPARQL result rows → Place[] (one per item). */
export function placesFromWikidata(rows) {
  const byId = new Map();
  for (const r of rows) {
    const q = r.item.value.split('/').pop();
    const label = r.itemLabel?.value ?? '';
    if (!label || label === q) continue;
    const m = /Point\(([-\d.]+) ([-\d.]+)\)/.exec(r.coord?.value ?? '');
    if (!m) continue;
    const src = { label: 'Wikidata', url: `https://www.wikidata.org/wiki/${q}` };
    let p = byId.get(q);
    if (!p) {
      p = { id: 'wd-' + q, type: r.kind?.value === 'garden' ? 'garden' : 'building', lat: +m[2], lon: +m[1], name: { pt: label }, fields: {} };
      byId.set(q, p);
    }
    if (r.labelEn?.value && !p.name.en) p.name.en = r.labelEn.value;
    if (r.cc?.value && !p.cc) p.cc = r.cc.value;
    const her = r.heritageLabel?.value;
    if (her && /arvoredo/i.test(her)) p.type = 'tree';
    if (her && !NOT_PROTECTED.test(her) && !p.fields.status) p.fields.status = { value: her, source: src };
    if (r.architectLabel?.value && !p.fields.author) p.fields.author = { value: r.architectLabel.value, source: src };
    const y = /^-?\d{1,4}/.exec(r.inception?.value ?? '');
    if (y && !p.year) p.year = String(+y[0]);
  }
  return [...byId.values()];
}

const cache = new Map();
export async function fetchWikidataPlaces(o, km = 1.5, prec = 2) {
  const key = `${o.lat.toFixed(prec)},${o.lon.toFixed(prec)},${km}`;
  if (cache.has(key)) return cache.get(key);
  try { const saved = JSON.parse(localStorage.getItem('wd2:' + key) || 'null'); if (saved && Date.now() - saved.t < 7 * 864e5) { cache.set(key, saved.p); return saved.p; } } catch {}
  const centre = { lat: +o.lat.toFixed(prec), lon: +o.lon.toFixed(prec) };
  const res = await fetch(`${ENDPOINT}?format=json&query=${encodeURIComponent(query(centre, km))}`,
    { headers: { Accept: 'application/sparql-results+json' }, signal: AbortSignal.timeout(40000) });
  if (!res.ok) throw new Error(String(res.status));
  const places = placesFromWikidata((await res.json()).results.bindings);
  cache.set(key, places);
  try { localStorage.setItem('wd2:' + key, JSON.stringify({ t: Date.now(), p: places })); } catch {}
  return places;
}

/** The most common country code among places within ~2 km of `at`, or null. */
export function countryOf(places, at) {
  const n = {};
  for (const p of places) {
    if (!p.cc) continue;
    const d = Math.hypot((p.lat - at.lat) * 111, (p.lon - at.lon) * 111 * Math.cos((at.lat * Math.PI) / 180));
    if (d <= 2) n[p.cc] = (n[p.cc] || 0) + 1;
  }
  const best = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
  return best ? best[0] : null;
}
