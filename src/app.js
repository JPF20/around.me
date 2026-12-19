// UI: a drawn plan you can drag around + numbered list + label card.
import { pickInFront, distanceM } from './geo.js';
import { buildPlan, toLatLon, toXY, withinBox, readableAngle, screenToMap } from './plan.js';
import { highlights, nextStep, stepLine, distanceToRoute, fetchRoute, SPEED, reachKm, transitLink } from './route.js';
import { fetchOSM } from './osm.js';
import { prefetchTiles, loadedTileElements, onTileLoaded } from './tiles.js';
import { fetchWikidataPlaces, countryOf } from './wikidata.js';
import { regionAt } from './regions.js';
import { autoDishes } from './autodishes.js';
import { cardModel, renderCard } from './card.js';
import { foodPlaces, FOOD_KINDS } from './food.js';
import { placeInfo } from './wiki.js';
import { dishRegion, dishRegionFor, dishesFor, findDish, mapsSearch, REGIONS } from './dishes.js';
import { applyPicks, askGemsUrl, cityOf } from './picks.js';
import { t } from './i18n.js';

const $ = (id) => document.getElementById(id);
const ESTRELA = { lat: 38.7148, lon: -9.1592 };
const BBOX = [38.706, 38.722, -9.166, -9.143];
const inZone = (p) => p.lat >= BBOX[0] - 0.002 && p.lat <= BBOX[1] + 0.002 && p.lon >= BBOX[2] - 0.002 && p.lon <= BBOX[3] + 0.002;
const inLisbonCity = (p) => p.lat >= 38.69 && p.lat <= 38.80 && p.lon >= -9.24 && p.lon <= -9.08;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const state = {
  lisbon: [], wd: new Map(), wdCells: new Set(), lang: 'en',
  pos: null, acc: null, heading: null,
  view: null, mode: 'follow', // 'follow' keeps the view on you; 'free' after a drag or a pinned link
  osm: [], plan: null, note: '', busy: '', route: null, wdTries: {},
};
state.hungry = false; state.travel = 'walk';
try { state.hungry = localStorage.getItem('mode') === 'food'; state.travel = localStorage.getItem('travel') === 'bike' ? 'bike' : 'walk'; state.lang = localStorage.getItem('lang') || ((navigator.language || 'en').toLowerCase().startsWith('pt') ? 'pt' : 'en'); state.rotate = localStorage.getItem('rotate') === '1'; } catch {}
const rotDeg = () => (state.rotate && state.heading != null ? state.heading : 0);

const R = 70;
let foodMemo = { src: null, list: [] };
let tileStamp = 0;
onTileLoaded(() => { tileStamp++; if (state.hungry && allOpen()) renderAll(); });
const food = () => {
  const at = state.view || ESTRELA;
  const key = `${tileStamp}|${state.osm.length}|${at.lat.toFixed(1)},${at.lon.toFixed(1)}|${state.place?.cc}|${state.wd.size}`;
  if (foodMemo.src !== key) {
    const sights = highlights(heritage(), at, { maxM: 2000 });
    const { places, unplaced } = applyPicks(foodPlaces([...state.osm, ...loadedTileElements()], { cc: state.place?.cc, sights }), at);
    foodMemo = { src: key, list: places, unplaced };
  }
  return foodMemo.list;
};
const unplacedPicks = () => { food(); return foodMemo.unplaced || []; };
const heritage = () => [...state.lisbon, ...state.wd.values()];
const places = () => (state.hungry ? food() : heritage());
const anyPlace = (id) => [...heritage(), ...food(), ...unplacedPicks()].find((p) => p.id === id);

// ---- drawing
const P = (x, y) => `${x.toFixed(1)} ${(-y).toFixed(1)}`;
const pathD = (pts) => 'M' + pts.map(([x, y]) => P(x, y)).join('L') + 'Z';
const lineD = (pts) => 'M' + pts.map(([x, y]) => P(x, y)).join('L');
const MAJOR = new Set(['motorway', 'trunk', 'primary', 'secondary']);

function draw() {
  const p = state.plan, svg = $('plan');
  if (!p) { svg.innerHTML = ''; return; }
  const front = frontItem();
  const rot = rotDeg();
  const bits = [`<defs><pattern id="dots" width="3" height="3" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r=".35" fill="#3f6b4a" opacity=".55"/></pattern>
<clipPath id="clip"><rect x="-75" y="-75" width="150" height="150"/></clipPath></defs><g clip-path="url(#clip)"><g id="pan"><g id="rot"${rot ? ` transform="rotate(${(-rot).toFixed(0)})"` : ''}>`];
  for (const r of p.roads) bits.push(`<path class="road${MAJOR.has(r.cls) ? ' major' : ''}${r.cls === 'path' ? ' path' : ''}" d="${lineD(r.pts)}"/>`);
  for (const g of p.gardens) bits.push(`<path class="gdn" d="${pathD(g.pts)}"/>`);
  for (const b of p.buildings) bits.push(`<path class="bld${b.placeId ? ' on' : ''}"${b.placeId ? ` data-id="${esc(b.placeId)}"` : ''} d="${pathD(b.pts)}"/>`);
  for (const s of p.streets) {
    if (!s.label) continue;
    const { x, y } = s.label, angle = readableAngle(s.label.angle, rot);
    bits.push(`<text class="sname" transform="translate(${P(x, y)}) rotate(${(-angle).toFixed(1)})" text-anchor="middle" dominant-baseline="central">${esc(s.name)}</text>`);
  }
  if (state.route) {
    const pts = state.route.coords.map(([lon, lat]) => { const q = toXY({ lat, lon }, state.view); return [q.x, q.y]; });
    bits.push(`<path class="route" d="${lineD(pts)}"/>`);
    const tq = toXY(state.route.target, state.view);
    if (Math.max(Math.abs(tq.x), Math.abs(tq.y)) <= 72) bits.push(`<g class="target"><circle cx="${tq.x.toFixed(1)}" cy="${(-tq.y).toFixed(1)}" r="4.2"/><circle cx="${tq.x.toFixed(1)}" cy="${(-tq.y).toFixed(1)}" r="1.4"/></g>`);
  }
  for (const tr of p.trees) bits.push(`<g class="tree"><circle cx="${tr.x.toFixed(1)}" cy="${(-tr.y).toFixed(1)}" r="3.2"/><path d="M${(tr.x - 1.4).toFixed(1)} ${(-tr.y).toFixed(1)}h2.8M${tr.x.toFixed(1)} ${(-tr.y - 1.4).toFixed(1)}v2.8"/></g>`);
  if (p.me) {
    const { x, y } = p.me;
    if (state.heading != null) {
      const a = ((state.heading - 90) * Math.PI) / 180, w = (30 * Math.PI) / 180, L = 40;
      const pt = (ang) => `${(x + Math.cos(ang) * L).toFixed(1)} ${(-y + Math.sin(ang) * L).toFixed(1)}`;
      bits.push(`<path class="facing" d="M${P(x, y)}L${pt(a - w)}A${L} ${L} 0 0 1 ${pt(a + w)}Z"/>`);
    }
    const acc = Math.max(6, Math.min(30, state.acc || 8));
    bits.push(`<circle class="me-ring" cx="${x.toFixed(1)}" cy="${(-y).toFixed(1)}" r="${acc}"/><circle class="me" cx="${x.toFixed(1)}" cy="${(-y).toFixed(1)}" r="1.3"/>`);
  }
  for (const it of p.items) {
    const g = it.place.type === 'food' ? ' f' : it.place.type !== 'building' ? ' g' : '';
    bits.push(`<g class="num${g}" data-id="${esc(it.place.id)}"><circle cx="${it.x.toFixed(1)}" cy="${(-it.y).toFixed(1)}" r="${front && front.place.id === it.place.id ? 3.6 : 3}"/><text x="${it.x.toFixed(1)}" y="${(-it.y).toFixed(1)}"${rot ? ` transform="rotate(${rot.toFixed(0)} ${it.x.toFixed(1)} ${(-it.y).toFixed(1)})"` : ''}>${it.n}</text></g>`);
  }
  bits.push('</g></g></g>');
  if (state.route) {
    const t0 = toXY(state.route.target, state.view), rr = (rot * Math.PI) / 180;
    const tq = { x: t0.x * Math.cos(rr) - t0.y * Math.sin(rr), y: t0.x * Math.sin(rr) + t0.y * Math.cos(rr) };
    if (Math.max(Math.abs(tq.x), Math.abs(tq.y)) > 72) {
      const k = 66 / Math.max(Math.abs(tq.x), Math.abs(tq.y));
      const ax = tq.x * k, ay = -tq.y * k, ang = (Math.atan2(ay, ax) * 180) / Math.PI;
      bits.push(`<g class="edge" transform="translate(${ax.toFixed(1)} ${ay.toFixed(1)}) rotate(${ang.toFixed(1)})"><path d="M-3 -2.4L2 0L-3 2.4Z"/></g>`);
    }
  }
  bits.push(`<g id="north" class="meta compass"${rot ? ` transform="rotate(${(-rot).toFixed(0)} 68.2 -68.2)"` : ''}><circle cx="68.2" cy="-68.2" r="6.3"/><text x="68.2" y="-70.3" text-anchor="middle">N</text><path class="scale" d="M68.2 -68.7v5M66.8 -66.8l1.4-2.1l1.4 2.1"/></g>`);
  bits.push(`<g><path class="scale" d="M-68 68h10M-68 66.8v2.4M-58 66.8v2.4"/><text class="meta" x="-68" y="64.5">10 M</text></g>`);
  svg.innerHTML = bits.join('');
}

// ---- list + card
function frontItem() {
  const p = state.plan;
  if (!p || !p.items.length || state.mode !== 'follow' || state.heading == null || !state.pos) return null;
  const pick = pickInFront(state.pos, state.heading, p.items.map((i) => i.place), { maxM: R, strict: true });
  return p.items.find((i) => i.place.id === pick?.id) ?? null;
}

function renderList() {
  const p = state.plan, front = frontItem();
  $('list').innerHTML = (p?.items ?? []).map((it) => {
    const m = cardModel(it.place, state.lang);
    const year = it.place.pick ? '★' : it.place.year ? `· ${esc(it.place.year)}` : '';
    const tag = front && front.place.id === it.place.id ? `<span class="front">${esc(t('front', state.lang))}</span>` : '';
    return `<li tabindex="0" class="${esc(it.place.type)}" data-id="${esc(it.place.id)}"><span class="n">${it.n}.</span><span class="nm">${esc(m.title)}</span><span class="yr">${year}${tag}</span></li>`;
  }).join('');
}

const fmtDist = (m) => (m < 1000 ? `${Math.round(m / 10) * 10} M` : `${(m / 1000).toFixed(1)} KM`);
// straight-line distance plus a typical detour, at the current way of moving
const fmtWay = (m) => `${fmtDist(m)} · ${Math.max(1, Math.round((m * 1.3) / SPEED[state.travel] / 60))} MIN`;

function renderAll() {
  const from = state.pos || state.view;
  if (!from) return;
  const reach = reachKm(state.travel, state.hungry);
  const all = places().map((p) => ({ p, d: distanceM(from, p) })).filter((x) => x.d <= reach * 1000).sort((a, b) => a.d - b.d);
  $('all-note').textContent = `${t('withinKm', state.lang).replace('{km}', String(reach).replace('.', state.lang === 'pt' ? ',' : '.'))} ${state.hungry ? t('localHint', state.lang) : ''}`.trim();
  if (state.hungry) {
    const groupOf = (p) => (p.local ? 'local' : p.kind);
    const pickRows = all.filter((x) => x.p.pick).map(({ p, d }) => `<li tabindex="0" class="food" data-id="${esc(p.id)}"><span class="nm">${esc(p.name.pt)}</span><span class="yr">★ ${fmtWay(d)}</span></li>`)
      .concat(unplacedPicks().map((p) => `<li tabindex="0" class="food" data-id="${esc(p.id)}"><span class="nm">${esc(p.name.pt)}</span><span class="yr">★ ↗</span></li>`));
    const picksHtml = pickRows.length ? `<section class="food picks"><h3>${esc(t('kind.picks', state.lang))} <span>${pickRows.length}</span></h3><ol class="list">${pickRows.join('')}</ol></section>` : '';
    const rest = all.filter((x) => !x.p.pick);
    $('all').innerHTML = picksHtml + FOOD_KINDS.map((k) => {
      const rows = rest.filter((x) => groupOf(x.p) === k);
      if (!rows.length) return '';
      return `<section class="food ${k}"><h3>${esc(t('kind.' + k, state.lang))} <span>${rows.length}</span></h3><ol class="list">${rows.map(({ p, d }) =>
        `<li tabindex="0" class="food" data-id="${esc(p.id)}"><span class="nm">${esc(p.name.pt)}</span><span class="yr">${fmtWay(d)}</span></li>`).join('')}</ol></section>`;
    }).join('') || `<p class="status">${esc(t('noFood', state.lang))}</p>`;
    return;
  }
  const hi = highlights(places(), from, { maxM: reach * 1000 });
  const row = (p, d) => `<li tabindex="0" class="${esc(p.type)}" data-id="${esc(p.id)}"><span class="nm">${esc(cardModel(p, state.lang).title)}</span><span class="yr">${p.year ? esc(p.year) + ' · ' : ''}${fmtWay(d)}</span></li>`;
  const hiHtml = hi.length ? `<section class="highlights"><h3>${esc(t('highlights', state.lang))} <span>★</span></h3><ol class="list">${hi.map((p) => row(p, distanceM(from, p))).join('')}</ol></section>` : '';
  $('all').innerHTML = hiHtml + ['garden', 'tree', 'building'].map((type) => {
    const rows = all.filter((x) => x.p.type === type);
    if (!rows.length) return '';
    return `<section class="${type}"><h3>${esc(t('group.' + type, state.lang))} <span>${rows.length}</span></h3><ol class="list">${rows.map(({ p, d }) =>
      row(p, d)).join('')}</ol></section>`;
  }).join('');
}

const allOpen = () => !$('allsheet').hidden;
function showTab(which) {
  const list = which === 'list';
  $('allsheet').hidden = !list;
  if (list) renderAll();
}

let cardId = null;

async function fillWiki(place, id) {
  const card = $('sheet-body').querySelector('.card');
  const slot = document.createElement('div');
  slot.className = 'wiki loading';
  card.querySelector('h2').after(slot);
  const info = await placeInfo(place, state.lang);
  if (cardId !== id || !slot.isConnected) return;
  slot.classList.remove('loading');
  if (!info) { slot.remove(); return; }
  const other = info.lang && info.lang !== state.lang ? ` <span class="pt">(${esc(info.lang.toUpperCase())})</span>` : '';
  slot.innerHTML = (info.image ? `<figure class="wimg"><img src="${esc(info.image)}" alt="" loading="lazy" decoding="async"><figcaption>${info.imagePage ? `<a href="${esc(info.imagePage)}" target="_blank" rel="noopener">${esc(t('photo', state.lang))} ↗</a>` : esc(t('photo', state.lang))}</figcaption></figure>` : '')
    + (info.text ? `<p>${esc(info.text)}${other} <a href="${esc(info.url)}" target="_blank" rel="noopener">Wikipedia ↗</a></p>` : '');
  const fig = slot.querySelector('.wimg');
  if (fig) {
    fig.querySelector('img').addEventListener('error', () => fig.remove());
    fig.addEventListener('click', (e) => { if (e.target.closest('a')) return; fig.classList.toggle('colour'); });
  }
  if (info.text) card.querySelector('.blurb')?.remove(); // the city's one-liner gives way to the article
}
function openCard(id) {
  const place = anyPlace(id);
  if (!place) return;
  cardId = id;
  $('sheet-body').innerHTML = renderCard(cardModel(place, state.lang), state.lang);
  const placed = place.lat != null;
  $('go').hidden = !placed;
  $('show-on-plan').hidden = !placed;
  if (place.pick) {
    const card = $('sheet-body').querySelector('.card');
    const box = document.createElement('div');
    box.className = 'pick';
    box.innerHTML = `<p><b>★ ${esc(t('kind.picksShort', state.lang))}</b> — ${esc(place.pick.note[state.lang] || place.pick.note.en)}</p><p class="src">${place.pick.sources.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)} ↗</a>`).join(' · ')}</p>`;
    card.querySelector('h2').after(box);
  }
  if (!place.pick && place.local && place.guess?.why.length) {
    const why = place.guess.why.filter((w) => w !== 'tourist' && w !== 'bait').map((w) => t('why.' + w, state.lang)).join(' · ');
    const p = document.createElement('p'); p.className = 'note'; p.textContent = `${t('guess', state.lang)} ${why}.`;
    $('sheet-body').querySelector('h2').after(p);
  }
  if (place.type !== 'food') fillWiki(place, id);
  $('sheet').hidden = false;
  $('back').focus();
}

function routeRemaining() {
  const r = state.route;
  const from = state.pos || r.from;
  const geomLen = r.coords.slice(1).reduce((s, c, i) => s + distanceM({ lat: r.coords[i][1], lon: r.coords[i][0] }, { lat: c[1], lon: c[0] }), 0) || 1;
  const along = nextStep({ coords: r.coords, steps: [r.steps.at(-1)] }, from).inM;
  return Math.min(r.distance, (r.distance * along) / geomLen);
}

function renderRouteBar() {
  const r = state.route, bar = $('routebar');
  bar.hidden = !r;
  if (!r) return;
  const tl = $('rb-transit');
  tl.hidden = r.travel !== 'bike';
  tl.textContent = t('transit', state.lang);
  tl.href = transitLink(state.pos || r.from, r.target);
  const title = cardModel(r.place, state.lang).title;
  $('rb-target').textContent = '→ ' + title;
  $('route-end').textContent = t('end', state.lang);
  if (r.busy) { $('rb-next').textContent = t('routing', state.lang); $('rb-meta').textContent = ''; return; }
  const here = state.pos || r.from;
  if (state.pos && distanceM(state.pos, r.target) < 25) { $('rb-next').textContent = t('arrived', state.lang); $('rb-meta').textContent = ''; return; }
  const left = routeRemaining();
  const n = nextStep(r, here);
  $('rb-next').textContent = stepLine(n, state.lang, title);
  $('rb-meta').textContent = `${fmtDist(left)} · ${Math.max(1, Math.round(left / SPEED[r.travel] / 60))} ${t('min', state.lang)}`;
}

async function startRoute(place) {
  const from = state.pos || state.view;
  if (!from) return;
  state.route = { place, target: { lat: place.lat, lon: place.lon }, from, coords: [], steps: [], distance: 0, busy: true, travel: state.travel };
  $('sheet').hidden = true;
  showTab('plan');
  if (state.pos) setView(state.pos, 'follow'); else render();
  try {
    const r = await fetchRoute(from, state.route.target, state.route.travel);
    if (state.route?.place.id !== place.id) return;
    Object.assign(state.route, r, { busy: false, at: Date.now() });
  } catch {
    state.route = null;
    state.note = t('noRoute', state.lang);
  }
  render();
}

let rerouting = false;
async function maybeReroute() {
  const r = state.route;
  if (!r || r.busy || rerouting || !state.pos || Date.now() - r.at < 20000) return;
  if (distanceToRoute(r, state.pos) < (r.travel === 'bike' ? 60 : 40)) return;
  rerouting = true;
  try { Object.assign(r, await fetchRoute(state.pos, r.target, r.travel), { at: Date.now(), from: state.pos }); } catch { r.at = Date.now(); }
  rerouting = false;
  render();
}

function renderDishes() {
  const box = $('dishes');
  if (state.hungry && state.view) lookUpRegion(state.view);
  const region = !state.hungry || !state.view ? null
    : state.place ? dishRegionFor(state.view, state.place)
    : dishRegion(state.view, countryOf([...state.wd.values()], state.view));
  box.hidden = !region;
  if (!region) return;
  const key = region + state.lang;
  if (box.dataset.key === key) return;
  box.dataset.key = key;
  box.querySelector('.dish-head').textContent = `${t('whatToEat', state.lang)} · ${REGIONS[region][state.lang].toUpperCase()}${REGIONS[region].auto ? ` · ${t('auto', state.lang)}` : ''}`;
  box.querySelector('.dish-row').innerHTML = dishesFor(region).map((d) => `<button data-dish="${esc(d.id)}">${esc(d.name)}</button>`).join('');
}

// Region of the view, from OSM's free geocoder — asked again only after moving ~3 km.
let regionAsk = null;
function lookUpRegion(o) {
  if (regionAsk && distanceM(regionAsk, o) < 3000) return;
  regionAsk = { lat: o.lat, lon: o.lon };
  regionAt(o).then((p) => {
    if (!p) return;
    state.place = p; render();
    if (!dishRegionFor(o, p)) autoDishes(p.cc).then((k) => { if (k) renderDishes(); });
  }).catch(() => setTimeout(() => { regionAsk = null; }, 30000));
}

function openDish(id) {
  const d = findDish(id);
  if (!d) return;
  const from = state.pos || state.view;
  cardId = null;
  const near = food().map((p) => ({ p, dd: distanceM(from, p) })).filter((x) => x.dd <= reachKm(state.travel, true) * 1000)
    .sort((a, b) => ((b.p.pick?.dishes?.includes(d.id) ? 2 : b.p.pick ? 1 : 0) - (a.p.pick?.dishes?.includes(d.id) ? 2 : a.p.pick ? 1 : 0)) || (b.p.local - a.p.local) || (a.dd - b.dd)).slice(0, 6);
  $('sheet-body').innerHTML = `<article class="card food dish">
<div class="tag"><span class="t">${esc(t('whatToEat', state.lang))}</span><span></span></div>
<h2>${esc(d.name)}</h2>
<p class="blurb">${esc(d[state.lang] || d.en)}</p>${d.id.startsWith('auto-') ? `<p class="note">${esc(t('autoNote', state.lang))}</p>` : ''}
<h3 class="sub">${esc(t('whereToEat', state.lang))}</h3>
${near.length ? `<ol class="list">${near.map(({ p, dd }) => `<li tabindex="0" class="food" data-id="${esc(p.id)}"><span class="nm">${esc(p.name.pt)}</span><span class="yr">${p.local ? '★ ' : ''}${fmtWay(dd)}</span></li>`).join('')}</ol>` : `<p class="status">${esc(t('noLocalFor', state.lang))}</p>`}
<a class="maps" href="${esc(mapsSearch(d.q, from))}" target="_blank" rel="noopener">${esc(t('mapsSearch', state.lang))}</a>
</article>`;
  $('go').hidden = true;
  $('show-on-plan').hidden = true;
  $('sheet').hidden = false;
  $('back').focus();
}

function render() {
  $('title').textContent = t(state.hungry ? 'aroundFood' : 'around', state.lang);
  $('mode-look').textContent = t('mode.look', state.lang);
  $('mode-food').textContent = t('mode.food', state.lang);
  $('mode-look').setAttribute('aria-pressed', String(!state.hungry));
  $('mode-food').setAttribute('aria-pressed', String(state.hungry));
  const bike = state.travel === 'bike';
  $('travel').setAttribute('aria-pressed', String(bike));
  $('travel').classList.toggle('bike', bike);
  $('travel-label').textContent = t(bike ? 'travel.bikeShort' : 'travel.walkShort', state.lang);
  $('travel').setAttribute('aria-label', t(bike ? 'travel.bikeAria' : 'travel.walkAria', state.lang));
  $('caption').textContent = t('fig', state.lang);
  $('back').textContent = t('back', state.lang);
  $('compass').textContent = t('compass', state.lang);
  $('home').setAttribute('aria-label', t('home', state.lang));
  $('see-all').textContent = t('seeAll', state.lang);
  $('all-title').textContent = t(state.hungry ? 'allFood' : 'allTitle', state.lang);
  $('show-on-plan').textContent = t('showOnPlan', state.lang);
  if (allOpen()) renderAll();
  $('lang').textContent = state.lang === 'en' ? 'EN · pt' : 'PT · en';
  document.documentElement.lang = state.lang;
  $('home').hidden = !(state.mode === 'free' && state.pos);
  $('acc').textContent = state.mode === 'follow' && state.acc ? `±${Math.round(state.acc)} M` : '';
  let status = state.busy || state.note;
  if (!state.busy && state.plan && !state.plan.items.length && !status) status = t(state.hungry ? 'noFood' : 'nothing', state.lang);
  $('status').textContent = status;
  $('go').textContent = t('go', state.lang);
  renderRouteBar();
  renderDishes();
  const ask = $('ask-gems'), at = state.view;
  ask.hidden = !(state.hungry && at && state.place?.city && !cityOf(at));
  if (!ask.hidden) { ask.textContent = t('askGems', state.lang).replace('{city}', state.place.city); ask.href = askGemsUrl(state.place, at); }
  document.documentElement.style.setProperty('--dock-h', document.querySelector('.dock').offsetHeight + 'px');
  draw();
  renderList();
}

// ---- data flow
function rebuild() {
  if (!state.view) return;
  const near = withinBox(state.osm, state.view, R * 1.6);
  state.plan = buildPlan(state.view, near, places(), { radius: R, me: state.pos });
  render();
}

async function loadWikidata(o) {
  if (inZone(o)) return;
  const km = state.travel === 'bike' ? 8 : 1.5, prec = state.travel === 'bike' ? 1 : 2;
  const cell = `${o.lat.toFixed(prec)},${o.lon.toFixed(prec)},${km}`;
  if (state.wdCells.has(cell)) return;
  state.wdCells.add(cell);
  state.busy = t('lookingUp', state.lang); render();
  try {
    for (const p of await fetchWikidataPlaces(o, km, prec)) state.wd.set(p.id, p);
    if (state.note === t('noHeritage', state.lang)) state.note = '';
  } catch {
    state.wdCells.delete(cell);
    state.note = t('noHeritage', state.lang);
    const tries = (state.wdTries[cell] = (state.wdTries[cell] || 0) + 1);
    if (tries < 4) setTimeout(() => state.view && loadWikidata(state.view), 3000 * tries);
  }
  state.busy = '';
  rebuild();
}

let loading = 0;
async function loadArea() {
  const o = state.view;
  if (!o) return;
  loadWikidata(o);
  const ticket = ++loading;
  try {
    const els = await fetchOSM(o, 250, { lisbon: inLisbonCity(o) });
    if (ticket !== loading) return;
    state.osm = els;
    if (state.note === t('noPlan', state.lang)) state.note = '';
    prefetchTiles(o, state.travel === 'bike' ? 3000 : 1500);
  } catch {
    if (ticket !== loading) return;
    state.note = t('noPlan', state.lang);
  }
  rebuild();
}

let pending = false;
const schedule = () => { if (pending) return; pending = true; setTimeout(() => { pending = false; loadArea(); }, 250); };
function setView(o, mode) { state.view = o; state.mode = mode; rebuild(); schedule(); }

// ---- location (a ?at=lat,lon link pins the spot)
const at = /^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/.exec(new URLSearchParams(location.search).get('at') || '');
if (at) setView({ lat: +at[1], lon: +at[2] }, 'free');
// Start at the last spot this phone was, while the GPS warms up.
let last = null;
try { last = JSON.parse(localStorage.getItem('lastPos')); } catch {}
if (!state.view && last && Number.isFinite(last.lat) && Number.isFinite(last.lon)) setView({ lat: last.lat, lon: last.lon }, 'follow');
// A GPS that never answers (an iPhone app waiting on permission) must not leave the plan empty.
setTimeout(() => { if (!state.view) { state.note = t('fallback', state.lang); setView(ESTRELA, 'free'); } }, 6000);
navigator.geolocation?.watchPosition((g) => {
  state.pos = { lat: g.coords.latitude, lon: g.coords.longitude };
  try { localStorage.setItem('lastPos', JSON.stringify(state.pos)); } catch {}
  state.acc = g.coords.accuracy;
  if (state.note === t('fallback', state.lang)) state.note = '';
  if (state.mode === 'follow') setView(state.pos, 'follow'); else rebuild();
  maybeReroute();
}, () => {
  if (!state.view) { state.note = t('fallback', state.lang); setView(ESTRELA, 'free'); }
}, { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 });
if (!navigator.geolocation && !state.view) { state.note = t('fallback', state.lang); setView(ESTRELA, 'free'); }

// ---- compass
function onOrient(e) {
  const h = e.webkitCompassHeading ?? (e.absolute && e.alpha != null ? 360 - e.alpha : null);
  if (h == null) return;
  state.heading = h;
  $('compass').hidden = true;
  if (state.plan && !frame) frame = requestAnimationFrame(() => { frame = 0; if (!drag) draw(); renderList(); });
}
let frame = 0;

function toggleRotate() {
  state.rotate = !state.rotate;
  try { localStorage.setItem('rotate', state.rotate ? '1' : '0'); } catch {}
  if (state.rotate && state.heading == null && typeof window.DeviceOrientationEvent?.requestPermission === 'function') {
    DeviceOrientationEvent.requestPermission().catch(() => {});
  }
  render();
}
const DOE = window.DeviceOrientationEvent;
if (DOE) {
  addEventListener('deviceorientationabsolute', onOrient, true);
  addEventListener('deviceorientation', onOrient, true);
  if (typeof DOE.requestPermission === 'function') {
    setTimeout(() => { if (state.heading == null) $('compass').hidden = false; }, 1500);
    $('compass').onclick = async () => { try { await DOE.requestPermission(); } catch {} $('compass').hidden = true; };
  }
}

// ---- drag to pan, tap to open
const svg = $('plan');
let drag = null;
const units = () => 150 / svg.getBoundingClientRect().width; // svg units (metres) per css pixel
svg.addEventListener('pointerdown', (e) => {
  drag = { x: e.clientX, y: e.clientY, dx: 0, dy: 0, moved: false, id: e.pointerId, target: e.target };
  svg.setPointerCapture(e.pointerId);
});
svg.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const k = units();
  drag.dx = (e.clientX - drag.x) * k; drag.dy = (e.clientY - drag.y) * k;
  if (!drag.moved && Math.hypot(drag.dx, drag.dy) > 2) { drag.moved = true; svg.classList.add('dragging'); }
  if (drag.moved) document.getElementById('pan')?.setAttribute('transform', `translate(${drag.dx.toFixed(1)} ${drag.dy.toFixed(1)})`);
});
const endDrag = (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag; drag = null; svg.classList.remove('dragging');
  if (d.moved) {
    state.note = state.note === t('fallback', state.lang) ? state.note : '';
    const m = screenToMap(d.dx, d.dy, rotDeg());
    setView(toLatLon({ x: -m.x, y: m.y }, state.view), 'free');
  } else {
    if (d.target.closest?.('#north')) return toggleRotate();
    const hit = d.target.closest?.('[data-id]');
    if (hit) openCard(hit.dataset.id);
  }
};
svg.addEventListener('pointerup', endDrag);
svg.addEventListener('pointercancel', (e) => { if (drag && e.pointerId === drag.id) { drag = null; svg.classList.remove('dragging'); rebuild(); } });

const setMode = (hungry) => { state.hungry = hungry; try { localStorage.setItem('mode', hungry ? 'food' : 'look'); } catch {} rebuild(); if (allOpen()) renderAll(); };
$('mode-look').onclick = () => setMode(false);
const setTravel = (tr) => {
  state.travel = tr;
  try { localStorage.setItem('travel', tr); } catch {}
  if (state.view) { loadWikidata(state.view); prefetchTiles(state.view, tr === 'bike' ? 3000 : 1500); }
  render();
  if (allOpen()) renderAll();
};
$('travel').onclick = () => setTravel(state.travel === 'bike' ? 'walk' : 'bike');
$('mode-food').onclick = () => setMode(true);
$('home').onclick = () => { if (state.pos) setView(state.pos, 'follow'); };
$('list').addEventListener('click', (e) => { const li = e.target.closest('li[data-id]'); if (li) openCard(li.dataset.id); });
$('list').addEventListener('keydown', (e) => { if (e.key === 'Enter') { const li = e.target.closest('li[data-id]'); if (li) openCard(li.dataset.id); } });
$('back').onclick = () => { $('sheet').hidden = true; };
$('see-all').onclick = () => showTab('list');
$('dishes').addEventListener('click', (e) => { const b = e.target.closest('[data-dish]'); if (b) openDish(b.dataset.dish); });
$('sheet-body').addEventListener('click', (e) => { const li = e.target.closest('.dish li[data-id]'); if (li) openCard(li.dataset.id); });
$('all-close').onclick = () => showTab('plan');
$('all').addEventListener('click', (e) => { const li = e.target.closest('li[data-id]'); if (li) openCard(li.dataset.id); });
$('all').addEventListener('keydown', (e) => { if (e.key === 'Enter') { const li = e.target.closest('li[data-id]'); if (li) openCard(li.dataset.id); } });
$('go').onclick = () => { const p = anyPlace(cardId); if (p) startRoute(p); };
$('route-end').onclick = () => { state.route = null; render(); };
$('show-on-plan').onclick = () => {
  const p = anyPlace(cardId);
  if (!p) return;
  $('sheet').hidden = true;
  showTab('plan');
  state.note = '';
  setView({ lat: p.lat, lon: p.lon }, 'free');
};
addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (!$('sheet').hidden) $('sheet').hidden = true; else showTab('plan'); } });
$('lang').onclick = () => {
  state.lang = state.lang === 'en' ? 'pt' : 'en';
  try { localStorage.setItem('lang', state.lang); } catch {}
  for (const k of ['fallback', 'noPlan', 'noHeritage']) if (state.note === t(k, state.lang === 'en' ? 'pt' : 'en')) state.note = t(k, state.lang);
  render();
};

// ---- data
fetch('data/places.json').then((r) => r.json()).then((d) => { state.lisbon = d; rebuild(); }).catch(() => {});
render();
window.app = { state };

// Installable app: keep the app on the phone for weak signal.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
