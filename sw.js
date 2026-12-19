// Keeps the app itself on the phone so it opens with weak or no signal.
// App files: network first (updates arrive at once), cache as fallback.
// Requests to other sites (map tiles, data services) are left alone: Safari can break them through a worker.
const APP = 'app-v6';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'src/style.css', 'src/app.js', 'src/autodishes.js', 'src/card.js',
  'src/dishes.js', 'src/dishes_world.js', 'src/food.js', 'src/geo.js', 'src/i18n.js', 'src/osm.js', 'src/picks.js', 'src/plan.js',
  'src/regions.js', 'src/route.js', 'src/tiles.js', 'src/wiki.js', 'src/wikidata.js', 'data/places.json', 'icons/icon-192.png'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(APP).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== APP).map((k) => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    e.respondWith(fetch(req).then((r) => { if (r.ok) caches.open(APP).then((c) => c.put(req, r.clone())); return r; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
  }
});
