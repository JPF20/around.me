// Places to eat and drink, from map data (OpenFreeMap POIs or raw OSM tags).
const KIND = {
  restaurant: 'restaurant', food_court: 'restaurant',
  cafe: 'cafe',
  bar: 'bar', pub: 'bar', beer: 'bar', biergarten: 'bar', wine_bar: 'bar',
  bakery: 'bakery', pastry: 'bakery', confectionery: 'bakery', ice_cream: 'bakery',
};
export const FOOD_KINDS = ['local', 'restaurant', 'cafe', 'bar', 'bakery'];

// International chains: never what this mode is for.
const CHAINS = /\b(burger king|mc ?donald'?s|kfc|telepizza|pizza hut|domino'?s|starbucks|subway|h3|vitaminas|pans ?& ?company|taco bell|five guys|popeyes|wok to walk|ibo|costa coffee|tim hortons|dunkin'?|nando'?s|vapiano|hard rock|wagamama|papa john'?s|pret a manger|carl'?s jr|chipotle|wendy'?s|tgi friday'?s|100 montaditos|vips|foster'?s hollywood|goiko|la tagliatella|autogrill|nordsee|ditsch|le pain quotidien|bagel ?brothers|sushi shop|cojean|big mamma|hippopotamus|buffalo grill|courtepaille|flunch|campanile|del arte)\b/i;
// Names that usually mean regional, everyday food.
const LOCAL = /\b(tasca|tascas|taberna|tabernas|adega|adegas|casa de pasto|petisco|petiscos|petiscaria|churrasqueira|marisqueira|cervejaria|tasquinha|venda|mercearia|casa de comidas|cozinha alentejana|alentejan[oa]|tradicional|típic[oa]|trattoria|osteria|hostaria|locanda|enoteca|bacaro|fiaschetteria|bistrot|bistro|bouchon|estaminet|auberge|winstub|crêperie|creperie|gasthaus|gasthof|wirtshaus|brauhaus|bräuhaus|weinstube|stube|beisl|beisel|heuriger|beiz|taverna|tavern|ouzeri|ouzerie|mezedopoleio|psistaria|lokanta|meyhane|ocakbaşı|izakaya|shokudo|mesón|meson|bodega|asador|sidrería|sidreria|marisquería|venta|casa de comidas|eetcafé|eetcafe|hospoda|pivnice|bar mleczny|gostilna|konoba|kafana|pub)\b/i;
export const isFoodTag = (v) => v in KIND;

// A free, automatic guess at "where locals eat", for places nobody has researched yet.
// Signals: a typical name, regional cooking, an old house; against: right beside a top sight, tourist-bait names.
const REGIONAL = /\b(regional|local|traditional|roman|romana|neapolitan|napoletana|sicilian|tuscan|toscana|venetian|ligurian|apulian|pugliese|sardinian|emilian|piedmontese|basque|vasca|catalan|galician|gallega|andalusian|asturian|castilian|valencian|bavarian|bayerisch|swabian|schwäbisch|franconian|alsatian|alsacienne|lyonnaise|lyonnais|provencal|provençale|breton|bretonne|savoyard|cretan|alentejan[oa]?|transmontan[oa]?|minhot[oa]?|beir[ãa]|algarvi[oa]|madeiren[sc]e|açorian[oa]|swiss|schweizer|tyrolean|tiroler)\b/i;
const BAIT = /\b(authentic|best|real|original|tourist|homemade food|typical (?:food|cuisine)|traditional (?:food|cuisine)|menu turistico|menù turistico|tourist menu)\b/i;
const ENGLISH = new Set(['GB', 'IE', 'US', 'CA', 'AU', 'NZ']);
const near = (a, b, m) => Math.hypot((a.lat - b.lat) * 111320, (a.lon - b.lon) * 111320 * Math.cos((a.lat * Math.PI) / 180)) <= m;

export function localGuess(name, tags = {}, lat, lon, { cc, sights = [] } = {}) {
  const why = []; let score = 0;
  if (LOCAL.test(name)) { why.push('name'); score += 2; }
  if (tags.cuisine && REGIONAL.test(tags.cuisine.replace(/[;_]/g, ' '))) { why.push('cuisine'); score += 2; }
  const year = parseInt(String(tags.start_date ?? '').slice(0, 4), 10);
  if (year && year < 1980) { why.push('old'); score += 1; }
  if (sights.some((s) => near({ lat, lon }, s, 120))) { why.push('tourist'); score -= 2; }
  if (cc && !ENGLISH.has(cc) && (BAIT.test(name) || /\bfood\b/i.test(name))) { why.push('bait'); score -= 2; }
  return { score, why };
}

/** Map elements → food places (named only, one per name and spot). */
export function foodPlaces(elements, ctx = {}) {
  const seen = new Map();
  for (const e of elements) {
    const raw = e.tags?.food ?? e.tags?.amenity ?? e.tags?.shop;
    const kind = KIND[raw];
    const name = e.tags?.name;
    if (!kind || !name || e.lat == null || CHAINS.test(name)) continue;
    const key = `${name}|${e.lat.toFixed(4)}|${e.lon.toFixed(4)}`;
    if (seen.has(key)) continue;
    const osm = { label: 'OpenStreetMap', url: `https://www.openstreetmap.org/?mlat=${e.lat}&mlon=${e.lon}#map=19/${e.lat}/${e.lon}` };
    const guess = localGuess(name, e.tags, e.lat, e.lon, ctx);
    seen.set(key, {
      id: `food-${key}`, type: 'food', kind, local: guess.score >= 2, guess, lat: e.lat, lon: e.lon, name: { pt: name },
      fields: { kind: { value: { en: KIND_EN[kind], pt: KIND_PT[kind] }, source: osm } },
      links: [{ label: 'Google Maps', url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${e.lat},${e.lon}`)}` }],
    });
  }
  return [...seen.values()];
}
const KIND_EN = { restaurant: 'Restaurant', cafe: 'Café', bar: 'Bar / tasca', bakery: 'Bakery / ice cream' };
const KIND_PT = { restaurant: 'Restaurante', cafe: 'Café', bar: 'Bar / tasca', bakery: 'Pastelaria / gelados' };
