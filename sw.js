/* Offline-ready Service Worker (Network-First with Cache Fallback + Encrypted Proof Precache) */
const CACHE_NAME = 'tohoku-winter-2027-v15';
const VER = '20261226-tenkai';
const PRECACHE_URLS = [
  './',
  './index.html',
  './styles.css?v=20261226-allmaps',
  './data.js?v=20261226-allmaps',
  './state.js?v=' + VER,
  './vault.js?v=' + VER,
  './app.js?v=20261226-allmaps',
  './vault.enc.json?v=' + VER,
  './favicon.svg',
  './manifest.webmanifest',
  './proofs/flight-go.enc?v=' + VER,
  './proofs/flight-back.enc?v=' + VER,
  './proofs/hotel-grandbach.enc?v=' + VER,
  './proofs/hotel-richmond.enc?v=' + VER,
  './proofs/hotel-tsukioka.enc?v=' + VER,
  './proofs/hotel-dormy.enc?v=' + VER,
  './proofs/res-kotora.enc?v=' + VER,
  './proofs/res-niomaru.enc?v=' + VER,
  './proofs/res-osashimi.enc?v=' + VER,
  './proofs/res-tsukasa.enc?v=' + VER,
  './proofs/res-shinonome.enc?v=' + VER,
  './proofs/res-zaotaxi.enc?v=' + VER,
  './proofs/res-uokigaruni.enc?v=' + VER,
  './proofs/res-kyosen.enc?v=' + VER,
  './proofs/res-tenkai.enc?v=' + VER,
  './proofs/res-kaku.enc?v=' + VER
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
