// UI: a drawn plan of the street around you + numbered list + label card.
import { pickInFront } from './geo.js';
import { buildPlan, toLatLon } from './plan.js';
import { fetchOSM } from './osm.js';
import { fetchWikidataPlaces } from './wikidata.js';
import { cardModel, renderCard } from './card.js';
import { t } from './i18n.js';

const $ = (id) => document.getElementById(id);
const ESTRELA = { lat: 38.7148, lon: -9.1592 };
const BBOX = [38.706, 38.722, -9.166, -9.143];
const inZone = (p) => p.lat >= BBOX[0] - 0.002 && p.lat <= BBOX[1] + 0.002 && p.lon >= BBOX[2] - 0.002 && p.lon <= BBOX[3] + 0.002;
const inLisbonCity = (p) => p.lat >= 38.69 && p.lat <= 38.80 && p.lon >= -9.24 && p.lon <= -9.08;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const state = { places: [], lisbon: [], wd: [], wdFor: null, busy: '', lang: 'en', pos: null, acc: null, heading: null, origin: null, mode: 'gps',
  gps: 'waiting', osm: [], osmFor: null, plan: null, note: '' };
try { state.lang = localStorage.getItem('lang') || 'en'; } catch {}

// ---- drawing
const R = 70;
const pathD = (pts) => 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${(-y).toFixed(1)}`).join('L') + 'Z';
const lineD = (pts) => 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${(-y).toFixed(1)}`).join('L');

function draw() {
  const p = state.plan;
  const svg = $('plan');
  if (!p) { svg.innerHTML = ''; return; }
  const front = frontItem();
  const acc = Math.max(6, Math.min(30, state.mode === 'gps' && state.acc ? state.acc : 8));
  const bits = [];
  bits.push(`<defs><pattern id="dots" width="3" height="3" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r=".35" fill="#3f6b4a" opacity=".55"/></pattern>
<clipPath id="clip"><rect x="-75" y="-75" width="150" height="150"/></clipPath></defs><g clip-path="url(#clip)">`);
  for (const g of p.gardens) bits.push(`<path class="gdn" d="${pathD(g.pts)}"/>`);
  for (const b of p.buildings) bits.push(`<path class="bld${b.placeId ? ' on' : ''}"${b.placeId ? ` data-id="${esc(b.placeId)}"` : ''} d="${pathD(b.pts)}"/>`);
  for (const s of p.streets) {
    if (!s.label) continue;
    const { x, y, angle } = s.label;
    bits.push(`<text class="sname" transform="translate(${x.toFixed(1)} ${(-y).toFixed(1)}) rotate(${(-angle).toFixed(1)})" text-anchor="middle" dominant-baseline="central">${esc(s.name)}</text>`);
  }
  for (const tr of p.trees) bits.push(`<g class="tree"><circle cx="${tr.x.toFixed(1)}" cy="${(-tr.y).toFixed(1)}" r="3.2"/><path d="M${(tr.x - 1.4).toFixed(1)} ${(-tr.y).toFixed(1)}h2.8M${tr.x.toFixed(1)} ${(-tr.y - 1.4).toFixed(1)}v2.8"/></g>`);
  if (state.heading != null && state.mode === 'gps') {
    const a = ((state.heading - 90) * Math.PI) / 180, w = (30 * Math.PI) / 180, L = 40;
    const pt = (ang) => `${(Math.cos(ang) * L).toFixed(1)} ${(Math.sin(ang) * L).toFixed(1)}`;
    bits.push(`<path class="facing" d="M0 0L${pt(a - w)}A${L} ${L} 0 0 1 ${pt(a + w)}Z"/>`);
  }
  bits.push(`<circle class="me-ring" r="${acc}"/><circle class="me" r="1.3"/>`);
  for (const it of p.items) {
    const g = it.place.type !== 'building' ? ' g' : '';
    bits.push(`<g class="num${g}" data-id="${esc(it.place.id)}"><circle cx="${it.x.toFixed(1)}" cy="${(-it.y).toFixed(1)}" r="${front && front.place.id === it.place.id ? 3.6 : 3}"/><text x="${it.x.toFixed(1)}" y="${(-it.y).toFixed(1)}">${it.n}</text></g>`);
  }
  bits.push('</g>');
  // north arrow + scale bar
  bits.push(`<g class="meta"><text x="68" y="-66" text-anchor="middle">N</text><path class="scale" d="M68 -64v6M66.3 -61.5l1.7-2.5l1.7 2.5"/></g>`);
  bits.push(`<g><path class="scale" d="M-68 68h10M-68 66.8v2.4M-58 66.8v2.4"/><text class="meta" x="-68" y="64.5">10 M</text></g>`);
  svg.innerHTML = bits.join('');
}

// ---- list + card
function frontItem() {
  const p = state.plan;
  if (!p || !p.items.length || state.mode !== 'gps' || state.heading == null) return null;
  const pick = pickInFront(state.origin, state.heading, p.items.map((i) => i.place), { maxM: R });
  return p.items.find((i) => i.place.id === pick?.id) ?? null;
}

function renderList() {
  const p = state.plan, front = frontItem();
  $('list').innerHTML = (p?.items ?? []).map((it) => {
    const m = cardModel(it.place, state.lang);
    const year = it.place.year ? `· ${esc(it.place.year)}` : '';
    const tag = front && front.place.id === it.place.id ? `<span class="front">${esc(t('front', state.lang))}</span>` : '';
    return `<li tabindex="0" class="${esc(it.place.type)}" data-id="${esc(it.place.id)}"><span class="n">${it.n}.</span><span class="nm">${esc(m.title)}</span><span class="yr">${year}${tag}</span></li>`;
  }).join('');
}

function openCard(id) {
  const place = [...state.lisbon, ...state.wd].find((p) => p.id === id);
  if (!place) return;
  $('sheet-body').innerHTML = renderCard(cardModel(place, state.lang), state.lang);
  $('sheet').hidden = false;
  $('back').focus();
}

function render() {
  $('title').textContent = t('around', state.lang);
  $('caption').textContent = t('fig', state.lang);
  $('refresh').textContent = t('refresh', state.lang);
  $('back').textContent = t('back', state.lang);
  $('compass').textContent = t('compass', state.lang);
  $('lang').textContent = state.lang === 'en' ? 'EN · pt' : 'PT · en';
  document.documentElement.lang = state.lang;
  $('acc').textContent = state.mode === 'gps' && state.acc ? `±${Math.round(state.acc)} M` : '';
  let status = state.busy || state.note;
  if (!state.busy && state.plan && !state.plan.items.length) status = t('nothing', state.lang);
  $('status').textContent = status;
  draw();
  renderList();
}

// ---- data flow
function rebuild() {
  if (!state.origin) return;
  state.places = inZone(state.origin) ? state.lisbon : state.wd;
  state.plan = buildPlan(state.origin, state.osm, state.places, { radius: R });
  render();
}

async function loadWikidata() {
  const o = state.origin;
  if (!o || inZone(o)) return;
  const key = `${o.lat.toFixed(2)},${o.lon.toFixed(2)}`;
  if (state.wdFor === key) return;
  state.wdFor = key;
  state.busy = t('lookingUp', state.lang); render();
  try { state.wd = await fetchWikidataPlaces(o); if (state.note === t('noHeritage', state.lang)) state.note = ''; }
  catch { state.wd = []; state.wdFor = null; state.note = t('noHeritage', state.lang); }
  state.busy = '';
  rebuild();
}

async function loadOSM() {
  const o = state.origin;
  if (!o) return;
  loadWikidata();
  const key = `${o.lat.toFixed(4)},${o.lon.toFixed(4)}`;
  if (state.osmFor === key) return rebuild();
  state.osmFor = key;
  const keepNote = state.note;
  try {
    state.osm = await fetchOSM(o, 110, { lisbon: inLisbonCity(o) });
    if (state.note === t('noPlan', state.lang)) state.note = keepNote;
  } catch {
    state.osm = [];
    state.osmFor = null;
    state.note = t('noPlan', state.lang);
  }
  rebuild();
}

let pending = false;
const schedule = () => { if (pending) return; pending = true; setTimeout(() => { pending = false; loadOSM(); }, 300); };

function setOrigin(o, mode) { state.origin = o; state.mode = mode; rebuild(); schedule(); }

// ---- location (a ?at=lat,lon link pins the spot)
const at = /^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/.exec(new URLSearchParams(location.search).get('at') || '');
if (at) setOrigin({ lat: +at[1], lon: +at[2] }, 'tap');
navigator.geolocation?.watchPosition((g) => {
  state.gps = 'ok';
  state.pos = { lat: g.coords.latitude, lon: g.coords.longitude };
  state.acc = g.coords.accuracy;
  if (state.mode === 'gps' && !at) { if (state.note === t('fallback', state.lang)) state.note = ''; setOrigin(state.pos, 'gps'); }
}, () => {
  state.gps = 'denied';
  if (!state.origin) { state.note = t('fallback', state.lang); setOrigin(ESTRELA, 'tap'); }
}, { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 });
if (!navigator.geolocation) { state.note = t('fallback', state.lang); setOrigin(ESTRELA, 'tap'); }

// ---- compass
function onOrient(e) {
  const h = e.webkitCompassHeading ?? (e.absolute && e.alpha != null ? 360 - e.alpha : null);
  if (h == null) return;
  state.heading = h;
  $('compass').hidden = true;
  if (state.plan) { draw(); renderList(); }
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

// ---- interaction
$('plan').addEventListener('click', (e) => {
  const hit = e.target.closest('[data-id]');
  if (hit) return openCard(hit.dataset.id);
  const svg = $('plan'), r = svg.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * 150 - 75, y = -(((e.clientY - r.top) / r.height) * 150 - 75);
  state.note = t('tapped', state.lang);
  setOrigin(toLatLon({ x, y }, state.origin), 'tap');
});
$('list').addEventListener('click', (e) => { const li = e.target.closest('li[data-id]'); if (li) openCard(li.dataset.id); });
$('list').addEventListener('keydown', (e) => { if (e.key === 'Enter') { const li = e.target.closest('li[data-id]'); if (li) openCard(li.dataset.id); } });
$('back').onclick = () => { $('sheet').hidden = true; };
addEventListener('keydown', (e) => { if (e.key === 'Escape') $('sheet').hidden = true; });
$('refresh').onclick = () => {
  state.osmFor = null;
  if (state.pos) { state.note = ''; setOrigin(state.pos, 'gps'); } else schedule();
};
$('lang').onclick = () => {
  state.lang = state.lang === 'en' ? 'pt' : 'en';
  try { localStorage.setItem('lang', state.lang); } catch {}
  for (const k of ['fallback', 'tapped', 'noPlan', 'noHeritage']) if (state.note === t(k, state.lang === 'en' ? 'pt' : 'en')) state.note = t(k, state.lang);
  render();
};

// ---- data
fetch('data/places.json').then((r) => r.json()).then((d) => { state.lisbon = d; rebuild(); }).catch(() => {});
render();
window.app = { state };
