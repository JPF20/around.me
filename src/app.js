// UI layer: map, location, compass, card sheet. Logic lives in geo.js / card.js.
import { pickInFront, bearingDeg } from './geo.js';
import { cardModel, renderCard } from './card.js';
import { t } from './i18n.js';

const $ = (id) => document.getElementById(id);
const state = {
  places: [], lang: 'en', filter: 'all',
  pos: null, heading: null, mode: 'gps', // 'gps' follows you; 'tap' shows a tapped point
  tap: null, gps: 'waiting', current: null,
};
try { state.lang = localStorage.getItem('lang') || 'en'; } catch {}

// ---- map
const map = L.map('map', { zoomControl: false, attributionControl: true }).setView([38.7135, -9.155], 16);
L.tileLayer('https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png', {
  maxZoom: 20, subdomains: 'abcd',
  attribution: '© <a href="https://www.openstreetmap.org/copyright">OSM</a> · © <a href="https://carto.com/">CARTO</a>',
}).addTo(map);
const layer = L.layerGroup().addTo(map);
const me = L.circleMarker([0, 0], { radius: 7, color: '#fff', weight: 3, fillColor: '#2a6bff', fillOpacity: 1 });
const wedge = L.polygon([], { stroke: false, fillColor: '#2a6bff', fillOpacity: 0.14, interactive: false });

const styleFor = (p, on) => p.type === 'garden'
  ? { color: '#2F6B3A', weight: on ? 2 : 1, fillColor: '#2F6B3A', fillOpacity: on ? 0.18 : 0.08 }
  : { radius: p.type === 'tree' ? 5 : 6, color: '#111', weight: on ? 2.5 : 1, fillColor: on ? '#111' : (p.type === 'tree' ? '#fff' : '#c9c5bd'), fillOpacity: 1 };

function drawPlaces() {
  layer.clearLayers();
  for (const p of visible()) {
    const on = state.current?.id === p.id;
    const shape = p.polygon
      ? L.polygon(p.polygon.map(([lon, lat]) => [lat, lon]), styleFor(p, on))
      : L.circleMarker([p.lat, p.lon], styleFor(p, on));
    shape.on('click', (e) => { L.DomEvent.stopPropagation(e); show(p, 'tap', { lat: p.lat, lon: p.lon }); });
    shape.addTo(layer);
  }
}

// ---- picking + rendering
const visible = () => state.places.filter((p) => state.filter === 'all' || p.type === state.filter);

function update() {
  const origin = state.mode === 'tap' ? state.tap : state.pos;
  if (!origin) return render();
  const heading = state.mode === 'tap' ? null : state.heading;
  state.current = pickInFront(origin, heading, visible());
  render();
}

function show(p, mode, at) { state.mode = mode; state.tap = at; state.current = p; render(); }

function render() {
  const body = $('sheet-body');
  if (state.current) body.innerHTML = renderCard(cardModel(state.current, state.lang), state.lang);
  else body.innerHTML = `<div class="empty"><p>${t('nothing', state.lang)}</p><p class="sub">${t('pilot', state.lang)}</p></div>`;
  $('status').textContent = statusText();
  $('locate').hidden = !(state.mode === 'tap' && state.pos);
  document.documentElement.style.setProperty('--sheet-h', $('sheet').offsetHeight + 'px');
  drawPlaces();
}

function statusText() {
  if (state.gps === 'denied') return t('noLocation', state.lang);
  if (!state.current) return 'Lisboa';
  const origin = state.mode === 'tap' ? state.tap : state.pos;
  if (state.mode === 'gps' && origin && state.current.polygon) return state.current.name?.[state.lang] ?? state.current.name?.en;
  return 'Lisboa';
}

function applyLang() {
  document.documentElement.lang = state.lang;
  $('lang').textContent = state.lang === 'en' ? 'EN · pt' : 'PT · en';
  for (const o of $('filter').options) o.textContent = t('filter.' + o.value, state.lang);
  $('compass').textContent = t('compass', state.lang);
}

// ---- throttled re-pick (max 4/s)
let pending = false;
const schedule = () => { if (pending) return; pending = true; setTimeout(() => { pending = false; update(); }, 250); };

// ---- location
function onPos(g) {
  state.gps = 'ok';
  state.pos = { lat: g.coords.latitude, lon: g.coords.longitude };
  me.setLatLng([state.pos.lat, state.pos.lon]).addTo(map);
  if (!state.centered) { map.setView([state.pos.lat, state.pos.lon], 17); state.centered = true; }
  drawWedge();
  if (state.mode === 'gps') schedule();
}
function onPosError() { state.gps = 'denied'; render(); }
if ('geolocation' in navigator) {
  navigator.geolocation.watchPosition(onPos, onPosError, { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 });
} else onPosError();

// ---- compass
function drawWedge() {
  if (!state.pos || state.heading == null) { wedge.remove(); return; }
  const pts = [[state.pos.lat, state.pos.lon]];
  for (let a = -30; a <= 30; a += 10) {
    const b = ((state.heading + a) * Math.PI) / 180, d = 60 / 111320;
    pts.push([state.pos.lat + d * Math.cos(b), state.pos.lon + (d * Math.sin(b)) / Math.cos((state.pos.lat * Math.PI) / 180)]);
  }
  wedge.setLatLngs(pts).addTo(map);
}
function onOrient(e) {
  const h = e.webkitCompassHeading ?? (e.absolute && e.alpha != null ? 360 - e.alpha : null);
  if (h == null) return;
  state.heading = h;
  drawWedge();
  if (state.mode === 'gps') schedule();
}
function listenCompass() {
  addEventListener('deviceorientationabsolute', onOrient, true);
  addEventListener('deviceorientation', onOrient, true);
}
const DOE = window.DeviceOrientationEvent;
if (DOE) {
  listenCompass();
  // iOS sends nothing until asked from a tap: offer the button only if no heading arrives
  if (typeof DOE.requestPermission === 'function') {
    setTimeout(() => { if (state.heading == null) $('compass').hidden = false; }, 1500);
    $('compass').onclick = async () => {
      try { await DOE.requestPermission(); } catch {}
      $('compass').hidden = true;
    };
  }
}

// ---- controls
map.on('click', (e) => tapAt(e.latlng.lat, e.latlng.lng));
function tapAt(lat, lon) { state.mode = 'tap'; state.tap = { lat, lon }; update(); }
$('locate').onclick = () => { state.mode = 'gps'; if (state.pos) map.setView([state.pos.lat, state.pos.lon]); update(); };
$('filter').onchange = (e) => { state.filter = e.target.value; update(); };
$('lang').onclick = () => {
  state.lang = state.lang === 'en' ? 'pt' : 'en';
  try { localStorage.setItem('lang', state.lang); } catch {}
  applyLang(); render();
};

// ---- data
const src = new URLSearchParams(location.search).get('data') || 'data/places.json';
applyLang();
render();
fetch(src).then((r) => r.json()).then((d) => { state.places = d; update(); }).catch(() => render());

window.app = { tapAt, state, bearingDeg };
