// Highlights ranking and walking directions (OSRM foot routing).
import { distanceM } from './geo.js';

const ENDPOINT = 'https://routing.openstreetmap.de/routed-foot/route/v1/foot/';

/** Score a place by its standing: national monuments first. */
function score(p) {
  const s = p.fields?.status?.value?.en ?? p.fields?.status?.value ?? '';
  const st = String(s).toLowerCase();
  if (/nacional|national|património mundial|world heritage/.test(st)) return 4;
  if (/interesse público|public interest|arvoredo/.test(st)) return 3;
  if (p.type === 'garden') return 2.5;
  if (/municipal|interesse municipal/.test(st) || p.fields?.award) return 2;
  if (p.type === 'tree') return 2;
  return 0;
}

/** Main attractions within maxM of `from`, best first, then nearest. */
export function highlights(places, from, { maxM = 3000, max = 8 } = {}) {
  return places
    .map((p) => ({ p, s: score(p), d: distanceM(from, p) }))
    .filter((x) => x.s > 0 && x.d <= maxM)
    .sort((a, b) => b.s - a.s || a.d - b.d)
    .slice(0, max)
    .map((x) => x.p);
}

// --- geometry on the route (lon/lat pairs)
const ll = ([lon, lat]) => ({ lat, lon });
function project(p, a, b) {
  // nearest point on segment a-b to p, in a local metric frame
  const k = Math.cos((p.lat * Math.PI) / 180);
  const ax = a.lon * k, ay = a.lat, bx = b.lon * k, by = b.lat, px = p.lon * k, py = p.lat;
  const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
  const t = L2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L2)) : 0;
  return { t, q: { lat: ay + t * dy, lon: (ax + t * dx) / k } };
}

/** Metres from p to the nearest point of the route line. */
export function distanceToRoute(route, p) {
  let best = Infinity;
  for (let i = 1; i < route.coords.length; i++) {
    const { q } = project(p, ll(route.coords[i - 1]), ll(route.coords[i]));
    best = Math.min(best, distanceM(p, q));
  }
  return best;
}

/** The next manoeuvre ahead of p along the route, and metres to it. */
export function nextStep(route, p) {
  const c = route.coords.map(ll);
  let seg = 0, bestD = Infinity, at = c[0];
  for (let i = 1; i < c.length; i++) {
    const { q } = project(p, c[i - 1], c[i]);
    const d = distanceM(p, q);
    if (d < bestD) { bestD = d; seg = i; at = q; }
  }
  // distance along the route from `at` to each later vertex
  const along = [];
  let acc = distanceM(at, c[seg]);
  along[seg] = acc;
  for (let i = seg + 1; i < c.length; i++) { acc += distanceM(c[i - 1], c[i]); along[i] = acc; }
  for (const s of route.steps) {
    if (s.type === 'depart') continue;
    const L = ll(s.loc);
    let vi = 0, vd = Infinity;
    c.forEach((v, i) => { const d = distanceM(v, L); if (d < vd) { vd = d; vi = i; } });
    if (vi >= seg) return { step: s, inM: along[vi] };
  }
  const last = route.steps.at(-1);
  return { step: last, inM: acc };
}

const DIR = {
  en: { left: 'left', right: 'right', 'slight left': 'slightly left', 'slight right': 'slightly right', 'sharp left': 'sharp left', 'sharp right': 'sharp right', straight: 'straight on', uturn: 'back' },
  pt: { left: 'à esquerda', right: 'à direita', 'slight left': 'ligeiramente à esquerda', 'slight right': 'ligeiramente à direita', 'sharp left': 'bem à esquerda', 'sharp right': 'bem à direita', straight: 'em frente', uturn: 'para trás' },
};

/** One plain sentence for a manoeuvre. */
export function stepText(s, lang, target) {
  const pt = lang === 'pt';
  const dir = DIR[pt ? 'pt' : 'en'][s.modifier] ?? '';
  const onto = s.name ? (pt ? ` para ${s.name}` : ` onto ${s.name}`) : '';
  if (s.type === 'arrive') return pt ? `Chegas a ${target}` : `Arrive at ${target}`;
  if (s.type === 'roundabout' || s.type === 'rotary') return pt ? `Na rotunda, sai${onto}` : `At the roundabout, exit${onto}`;
  if (!s.name && /slight/.test(s.modifier ?? '')) return pt ? `Mantém-te ${dir}` : `Keep ${dir}`;
  if (s.modifier === 'straight' || s.type === 'continue' || s.type === 'new name') return pt ? `Segue em frente${onto}` : `Go straight on${onto}`;
  return pt ? `Vira ${dir}${onto}` : `Turn ${dir}${onto}`;
}

/** Fetch a walking route from a to b. */
export async function fetchRoute(a, b) {
  const url = `${ENDPOINT}${a.lon},${a.lat};${b.lon},${b.lat}?overview=full&geometries=geojson&steps=true`;
  const j = await fetch(url, { signal: AbortSignal.timeout(15000) }).then((r) => r.json());
  if (j.code !== 'Ok' || !j.routes?.length) throw new Error(j.code || 'no route');
  const r = j.routes[0];
  return {
    coords: r.geometry.coordinates,
    distance: r.distance,
    duration: r.distance / 1.25, // ~4.5 km/h
    steps: r.legs.flatMap((l) => l.steps).map((s) => ({ type: s.maneuver.type, modifier: s.maneuver.modifier ?? '', name: s.name ?? '', loc: s.maneuver.location })),
  };
}

/** "Turn right · in 40 m" / "· now" when it's right here. */
export function stepLine(n, lang, target) {
  const text = stepText(n.step, lang, target);
  if (n.step.type === 'arrive') return text;
  if (n.inM < 10) return `${text} · ${lang === 'pt' ? 'agora' : 'now'}`;
  const m = n.inM < 1000 ? `${Math.round(n.inM / 10) * 10} m` : `${(n.inM / 1000).toFixed(1)} km`;
  return `${text} · ${lang === 'pt' ? 'daqui a' : 'in'} ${m}`;
}
