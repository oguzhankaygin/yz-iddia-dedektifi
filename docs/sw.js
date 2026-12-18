const CACHE = 'yz-iddia-dedektifi-v4';
const DOSYALAR = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './manifest.webmanifest',
  './ikon.svg',
  './ikon-192.png',
  './ikon-512.png',
  './lib/iddia.js',
  './lib/kanit.js',
  './lib/claude.js',
  './lib/ornekler.js',
  './lib/alistirma.js',
  './lib/paylas.js',
  './lib/arama.js'
];

self.addEventListener('install', olay => {
  olay.waitUntil(caches.open(CACHE).then(onbellek => onbellek.addAll(DOSYALAR)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', olay => {
  olay.waitUntil(caches.keys().then(anahtarlar => Promise.all(anahtarlar
    .filter(anahtar => anahtar.startsWith('yz-iddia-dedektifi-') && anahtar !== CACHE)
    .map(anahtar => caches.delete(anahtar)))).then(() => self.clients.claim()));
});

const adresler = new Set(DOSYALAR.map(dosya => new URL(dosya, self.registration.scope).href));
self.addEventListener('fetch', olay => {
  const { request } = olay;
  if (request.method !== 'GET') return;
  const adres = new URL(request.url);
  if (adres.origin !== self.location.origin || !adres.href.startsWith(self.registration.scope)) return;
  if (request.mode === 'navigate') {
    olay.respondWith(fetch(request).catch(async () => {
      const onbellek = await caches.open(CACHE);
      return onbellek.match('./index.html');
    }));
  } else if (adresler.has(adres.href)) {
    olay.respondWith(caches.open(CACHE).then(async onbellek => (await onbellek.match(request)) || fetch(request)));
  }
});
