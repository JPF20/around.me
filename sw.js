// Keeps the app itself on the phone so it opens with weak or no signal.
// App files: network first (updates arrive at once), cache as fallback.
// Map tiles and the free data services are cached as they are used, so places already seen still draw offline.
const APP = 'app-v1', DATA = 'data-v1';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'src/style.css', 'src/app.js', 'src/autodishes.js', 'src/card.js',
  'src/dishes.js', 'src/dishes_world.js', 'src/food.js', 'src/geo.js', 'src/i18n.js', 'src/osm.js', 'src/picks.js', 'src/plan.js',
  'src/regions.js', 'src/route.js', 'src/tiles.js', 'src/wiki.js', 'src/wikidata.js', 'data/places.json', 'icons/icon-192.png'];
const KEEP = /tiles\.openfreemap\.org|cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com|upload\.wikimedia\.org/;

self.addEventListener('install', (e) => e.waitUntil(caches.open(APP).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== APP && k !== DATA).map((k) => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    e.respondWith(fetch(req).then((r) => { if (r.ok) caches.open(APP).then((c) => c.put(req, r.clone())); return r; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
  } else if (KEEP.test(url.host)) {
    e.respondWith(caches.open(DATA).then((c) => c.match(req).then((hit) => hit || fetch(req).then((r) => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }))));
  }
});
