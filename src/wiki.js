// A short Wikipedia summary and a small Commons image for a place card.
const STOP = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'a', 'o', 'as', 'os', 'na', 'no', 'em', 'the', 'of', 'and']);
const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const tokens = (s) => norm(s).replace(/\(.*?\)/g, ' ').split(/[^a-z0-9]+/).filter((w) => w && !STOP.has(w));

/** The candidate article whose title best matches the place name, or null. */
export function bestArticle(name, candidates) {
  const have = new Set(tokens(name));
  let best = null;
  for (const c of candidates) {
    const tt = tokens(c.title);
    if (!tt.length) continue;
    const hit = tt.filter((w) => have.has(w)).length;
    const score = hit / tt.length;
    const ok = score >= 0.75 && (hit >= 2 || (tt.length === 1 && have.size <= 2));
    if (!ok) continue;
    if (!best || score > best.score || (score === best.score && (hit > best.hit || (hit === best.hit && c.dist < best.c.dist)))) best = { c, score, hit };
  }
  return best ? best.c : null;
}

/** First sentences of an extract, about three sentences or 360 characters. */
export function trimExtract(text) {
  const t = (text || '').replace(/\s+/g, ' ').trim();
  const sentences = t.match(/[^.!?]+[.!?]+(\s|$)/g) || [t];
  let out = '';
  for (const s of sentences.slice(0, 3)) {
    if ((out + s).length > 360) break;
    out += s;
  }
  out = out.trim();
  if (!out) out = t.slice(0, 359).trim() + '…';
  return out;
}

export const commonsThumb = (file, width = 480) =>
  `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file).replace(/%28/g, '(').replace(/%29/g, ')')}?width=${width}`;

const J = (url) => fetch(url, { signal: AbortSignal.timeout(10000) }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
const cache = new Map();

async function summary(lang, title) {
  const s = await J(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`);
  if (s.type === 'disambiguation' || !s.extract) return null;
  return {
    text: trimExtract(s.extract), lang,
    url: s.content_urls?.mobile?.page || `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title)}`,
    image: s.thumbnail?.source || null,
    imagePage: s.originalimage?.source ? `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title)}#/media/` : null,
  };
}

async function fromWikidata(q, lang) {
  const e = (await J(`https://www.wikidata.org/wiki/Special:EntityData/${q}.json`)).entities[q];
  const titles = { pt: e.sitelinks?.ptwiki?.title, en: e.sitelinks?.enwiki?.title };
  const file = e.claims?.P18?.[0]?.mainsnak?.datavalue?.value;
  let s = null;
  for (const l of [lang, lang === 'pt' ? 'en' : 'pt']) if (titles[l] && (s = await summary(l, titles[l]).catch(() => null))) break;
  const image = file ? commonsThumb(file) : s?.image ?? null;
  const imagePage = file ? `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replace(/ /g, '_'))}` : s?.imagePage ?? null;
  return s || image ? { ...(s || {}), image, imagePage } : null;
}

async function fromNearby(place, lang) {
  const name = place.name?.pt || place.name?.en || '';
  for (const l of [lang, lang === 'pt' ? 'en' : 'pt']) {
    const g = await J(`https://${l}.wikipedia.org/w/api.php?action=query&list=geosearch&gscoord=${place.lat}%7C${place.lon}&gsradius=250&gslimit=15&format=json&origin=*`);
    const hit = bestArticle(name, g.query?.geosearch ?? []);
    if (hit) { const s = await summary(l, hit.title).catch(() => null); if (s) return s; }
  }
  return null;
}

/** {text, lang, url, image, imagePage} for a place, or null. Cached. */
export async function placeInfo(place, lang = 'en') {
  const key = `${place.id}|${lang}`;
  if (cache.has(key)) return cache.get(key);
  const p = (place.id.startsWith('wd-') ? fromWikidata(place.id.slice(3), lang) : fromNearby(place, lang)).catch(() => null);
  cache.set(key, p);
  return p;
}
