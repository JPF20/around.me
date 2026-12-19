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

/** Map elements → food places (named only, one per name and spot). */
export function foodPlaces(elements) {
  const seen = new Map();
  for (const e of elements) {
    const raw = e.tags?.food ?? e.tags?.amenity ?? e.tags?.shop;
    const kind = KIND[raw];
    const name = e.tags?.name;
    if (!kind || !name || e.lat == null || CHAINS.test(name)) continue;
    const key = `${name}|${e.lat.toFixed(4)}|${e.lon.toFixed(4)}`;
    if (seen.has(key)) continue;
    const osm = { label: 'OpenStreetMap', url: `https://www.openstreetmap.org/?mlat=${e.lat}&mlon=${e.lon}#map=19/${e.lat}/${e.lon}` };
    seen.set(key, {
      id: `food-${key}`, type: 'food', kind, local: LOCAL.test(name), lat: e.lat, lon: e.lon, name: { pt: name },
      fields: { kind: { value: { en: KIND_EN[kind], pt: KIND_PT[kind] }, source: osm } },
      links: [{ label: 'Google Maps', url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${e.lat},${e.lon}`)}` }],
    });
  }
  return [...seen.values()];
}
const KIND_EN = { restaurant: 'Restaurant', cafe: 'Café', bar: 'Bar / tasca', bakery: 'Bakery / ice cream' };
const KIND_PT = { restaurant: 'Restaurante', cafe: 'Café', bar: 'Bar / tasca', bakery: 'Pastelaria / gelados' };
