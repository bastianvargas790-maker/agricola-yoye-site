const CACHE = 'yoye-mobile-v23';
const SHELL = [
  './',
  './index.html',
  './propuesta.css?v=20260818-25',
  './propuesta.js?v=20260817-23',
  './aforo-uniformidad.js?v=20260818-1',
  './aforo-calculations.mjs?v=20260818-1',
  './vendor/chart.umd.js?v=4.5.0',
  './technical-data.js?v=20260811-7',
  './panel-snapshot.js?v=20260811-10',
  './fichas/cerezo.html',
  './manifest.webmanifest',
  '../assets/private-app.css?v=20260811-5',
  '../assets/shared-auth.js?v=20260811-6',
  '../assets/yoye-logo-green.png',
  '../assets/icons/favicon.svg',
  '../assets/icons/apple-touch-icon.png',
  '../assets/icons/pwa-192.png',
  '../assets/icons/pwa-512.png',
  '../assets/icons/maskable-512.png',
  '../assets/img/portada/cerezo.webp',
  '../assets/img/portada/nogal.webp',
  '../assets/img/portada/ciruelo.webp',
  '../assets/img/portada/naranjo.webp',
  '../assets/img/portada/duraznero.webp',
  '../assets/img/portada/nectarino.webp'
];
const OPTIONAL_VENDOR = [
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.112.2/dist/umd/supabase.min.js'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(async cache => {
    await cache.addAll(SHELL);
    await Promise.allSettled(OPTIONAL_VENDOR.map(url => cache.add(url)));
  }).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.hostname.includes('supabase.co') || url.pathname.includes('/auth/')) return;
  if (url.origin !== self.location.origin && url.hostname !== 'cdn.jsdelivr.net') return;
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).then(response => {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put(event.request, copy));
      return response;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  const isFreshAppFile = url.pathname.endsWith('/propuesta.js') || url.pathname.endsWith('/panel-snapshot.js') || url.pathname.endsWith('/shared-auth.js') || url.pathname.endsWith('/aforo-uniformidad.js') || url.pathname.endsWith('/aforo-calculations.mjs');
  if (isFreshAppFile) {
    event.respondWith(fetch(event.request).then(response => {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put(event.request, copy));
      return response;
    }).catch(() => caches.match(event.request)));
    return;
  }
  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
    const copy = response.clone();
    caches.open(CACHE).then(cache => cache.put(event.request, copy));
    return response;
  })));
});
