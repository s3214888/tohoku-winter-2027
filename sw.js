/* Offline-ready Service Worker (Network-First with Cache Fallback + Encrypted Proof & Shop Precache) */
const CACHE_NAME = 'tohoku-winter-2027-v31';
const VER = '20261227-mail';
const SHOP_VER = '20261228-shop';
const PRECACHE_URLS = [
  './',
  './index.html',
  './styles.css?v=' + SHOP_VER,
  './data.js?v=' + SHOP_VER,
  './state.js?v=' + VER,
  './vault.js?v=' + SHOP_VER,
  './app.js?v=' + SHOP_VER,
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
  './proofs/res-kaku.enc?v=' + VER,
  './shop-img/strawberry-mouikko.enc?v=' + SHOP_VER,
  './shop-img/strawberry-nikoniko.enc?v=' + SHOP_VER,
  './shop-img/strawberry-migaki.enc?v=' + SHOP_VER,
  './shop-img/strawberry-awayuki.enc?v=' + SHOP_VER,
  './shop-img/snack-oranda.enc?v=' + SHOP_VER,
  './shop-img/snack-milkcake.enc?v=' + SHOP_VER,
  './shop-img/snack-denroku.enc?v=' + SHOP_VER,
  './shop-img/snack-shimikarisen.enc?v=' + SHOP_VER,
  './shop-img/snack-jyuhyo.enc?v=' + SHOP_VER,
  './shop-img/snack-haginotsuki.enc?v=' + SHOP_VER,
  './shop-img/snack-kikufuku.enc?v=' + SHOP_VER,
  './shop-img/noodle-bagoon.enc?v=' + SHOP_VER,
  './shop-img/noodle-torichuka.enc?v=' + SHOP_VER,
  './shop-img/noodle-ryushanghai.enc?v=' + SHOP_VER,
  './shop-img/noodle-konpiraso.enc?v=' + SHOP_VER,
  './shop-img/ice-zundashake.enc?v=' + SHOP_VER,
  './shop-img/ice-fromzao.enc?v=' + SHOP_VER,
  './shop-img/pudding-yamagata.enc?v=' + SHOP_VER,
  './shop-img/pudding-tamagoya.enc?v=' + SHOP_VER,
  './shop-img/pudding-ohayo.enc?v=' + SHOP_VER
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
