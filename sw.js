/* Offline-ready Service Worker (Network-First with Cache Fallback + Encrypted Proof & 88 V3.0 Shop Precache + Budget v37) */
const CACHE_NAME = 'tohoku-winter-2027-v37';
const VER = '20261227-mail';
const STATE_VER = '20261228-v2shop';
const SHOP_VER = '20261231-v3enc';
const UI_VER = '20261231-v3enc';
const PRECACHE_URLS = [
  './',
  './index.html',
  './styles.css?v=' + UI_VER,
  './data.js?v=' + UI_VER,
  './state.js?v=' + STATE_VER,
  './vault.js?v=' + SHOP_VER,
  './app.js?v=' + UI_VER,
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
  './shop-img/bakery-711-ichigo.enc?v=' + SHOP_VER,
  './shop-img/bakery-famima-ichigo.enc?v=' + SHOP_VER,
  './shop-img/bakery-itagaki.enc?v=' + SHOP_VER,
  './shop-img/bakery-kikufuku.enc?v=' + SHOP_VER,
  './shop-img/bakery-lawson-ichigo.enc?v=' + SHOP_VER,
  './shop-img/bakery-lopia-dessert.enc?v=' + SHOP_VER,
  './shop-img/bakery-pariroru.enc?v=' + SHOP_VER,
  './shop-img/bakery-shiraishi.enc?v=' + SHOP_VER,
  './shop-img/bakery-tohoku-meika.enc?v=' + SHOP_VER,
  './shop-img/candy-denroku-choco.enc?v=' + SHOP_VER,
  './shop-img/candy-look-zunda.enc?v=' + SHOP_VER,
  './shop-img/candy-nipponyell.enc?v=' + SHOP_VER,
  './shop-img/candy-noshiume.enc?v=' + SHOP_VER,
  './shop-img/candy-winter-choco.enc?v=' + SHOP_VER,
  './shop-img/cookie-karinto.enc?v=' + SHOP_VER,
  './shop-img/cookie-makoron.enc?v=' + SHOP_VER,
  './shop-img/cookie-peanut.enc?v=' + SHOP_VER,
  './shop-img/drink-yamagata-daihyo.enc?v=' + SHOP_VER,
  './shop-img/ice-711-ichigo.enc?v=' + SHOP_VER,
  './shop-img/ice-daiginjo.enc?v=' + SHOP_VER,
  './shop-img/ice-fromzao.enc?v=' + SHOP_VER,
  './shop-img/ice-haagen-ichigo.enc?v=' + SHOP_VER,
  './shop-img/ice-rakuo.enc?v=' + SHOP_VER,
  './shop-img/ice-yamagata-gelato.enc?v=' + SHOP_VER,
  './shop-img/ice-yamagata-sorbet.enc?v=' + SHOP_VER,
  './shop-img/jelly-kirara.enc?v=' + SHOP_VER,
  './shop-img/jelly-kitano.enc?v=' + SHOP_VER,
  './shop-img/jelly-tarami.enc?v=' + SHOP_VER,
  './shop-img/jelly-zaofactory.enc?v=' + SHOP_VER,
  './shop-img/milk-beko.enc?v=' + SHOP_VER,
  './shop-img/milk-beko-coffee.enc?v=' + SHOP_VER,
  './shop-img/milk-chokai.enc?v=' + SHOP_VER,
  './shop-img/milk-fromzao-lowtemp.enc?v=' + SHOP_VER,
  './shop-img/milk-hiruzen.enc?v=' + SHOP_VER,
  './shop-img/milk-koiwai37.enc?v=' + SHOP_VER,
  './shop-img/milk-kuzumaki.enc?v=' + SHOP_VER,
  './shop-img/milk-rakuo-cafe.enc?v=' + SHOP_VER,
  './shop-img/milk-tajiri.enc?v=' + SHOP_VER,
  './shop-img/milk-yamabe.enc?v=' + SHOP_VER,
  './shop-img/milk-yasuda.enc?v=' + SHOP_VER,
  './shop-img/milk-yotsuba40.enc?v=' + SHOP_VER,
  './shop-img/noodle-7p-sendaimiso.enc?v=' + SHOP_VER,
  './shop-img/noodle-7p-torichuka.enc?v=' + SHOP_VER,
  './shop-img/noodle-ajiyoshi.enc?v=' + SHOP_VER,
  './shop-img/noodle-aomori-curry.enc?v=' + SHOP_VER,
  './shop-img/noodle-bagoon.enc?v=' + SHOP_VER,
  './shop-img/noodle-daikyu.enc?v=' + SHOP_VER,
  './shop-img/noodle-imoni.enc?v=' + SHOP_VER,
  './shop-img/noodle-konpiraso.enc?v=' + SHOP_VER,
  './shop-img/noodle-ryushanghai.enc?v=' + SHOP_VER,
  './shop-img/noodle-shinshunya.enc?v=' + SHOP_VER,
  './shop-img/noodle-sugomen.enc?v=' + SHOP_VER,
  './shop-img/otsumami-ajiman.enc?v=' + SHOP_VER,
  './shop-img/otsumami-cheeseball.enc?v=' + SHOP_VER,
  './shop-img/otsumami-dondon.enc?v=' + SHOP_VER,
  './shop-img/otsumami-gyutan-roast.enc?v=' + SHOP_VER,
  './shop-img/otsumami-karupasu.enc?v=' + SHOP_VER,
  './shop-img/otsumami-omizuke.enc?v=' + SHOP_VER,
  './shop-img/otsumami-sasakama.enc?v=' + SHOP_VER,
  './shop-img/otsumami-smocchi.enc?v=' + SHOP_VER,
  './shop-img/otsumami-tamakon.enc?v=' + SHOP_VER,
  './shop-img/pudding-fromzao-cheese.enc?v=' + SHOP_VER,
  './shop-img/pudding-fromzao-nameraka.enc?v=' + SHOP_VER,
  './shop-img/pudding-namazunda.enc?v=' + SHOP_VER,
  './shop-img/pudding-rakuo.enc?v=' + SHOP_VER,
  './shop-img/pudding-tamagoya.enc?v=' + SHOP_VER,
  './shop-img/pudding-yamagata.enc?v=' + SHOP_VER,
  './shop-img/pudding-zao-spread.enc?v=' + SHOP_VER,
  './shop-img/snack-betachoco.enc?v=' + SHOP_VER,
  './shop-img/snack-calbee-tohoku.enc?v=' + SHOP_VER,
  './shop-img/snack-cybele.enc?v=' + SHOP_VER,
  './shop-img/snack-denroku.enc?v=' + SHOP_VER,
  './shop-img/snack-milkcake.enc?v=' + SHOP_VER,
  './shop-img/snack-oranda.enc?v=' + SHOP_VER,
  './shop-img/snack-papakonomi.enc?v=' + SHOP_VER,
  './shop-img/snack-pinecider.enc?v=' + SHOP_VER,
  './shop-img/snack-shimikarisen.enc?v=' + SHOP_VER,
  './shop-img/strawberry-migaki.enc?v=' + SHOP_VER,
  './shop-img/strawberry-mouikko.enc?v=' + SHOP_VER,
  './shop-img/strawberry-nikoniko.enc?v=' + SHOP_VER,
  './shop-img/strawberry-tochiaika.enc?v=' + SHOP_VER,
  './shop-img/strawberry-tochiotome.enc?v=' + SHOP_VER,
  './shop-img/strawberry-yogurt-chokai.enc?v=' + SHOP_VER,
  './shop-img/strawberry-yogurt-iwaizumi.enc?v=' + SHOP_VER,
  './shop-img/strawberry-yogurt-yamada.enc?v=' + SHOP_VER,
  './shop-img/strawberry-yogurt-yuda.enc?v=' + SHOP_VER,
  './shop-img/strawberry-yogurt-zao.enc?v=' + SHOP_VER,
  './shop-img/strawberry-yuyake.enc?v=' + SHOP_VER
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
