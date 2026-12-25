/* Offline-ready Service Worker (Network-First with Cache Fallback) */
const CACHE_NAME = 'tohoku-winter-2027-v3';
const PRECACHE_URLS = [
  './',
  './index.html',
  './styles.css?v=20261226-vault2',
  './data.js?v=20261226-vault2',
  './state.js?v=20261226-vault2',
  './vault.js?v=20261226-vault2',
  './app.js?v=20261226-vault2',
  './vault.enc.json?v=20261226-vault2',
  './favicon.svg',
  './manifest.webmanifest'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: false }).then(hit => hit || caches.match(req, { ignoreSearch: true })))
  );
});
