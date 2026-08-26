const CACHE = 'yoye-mobile-v29-offline-panels';
const SHELL = [
  './',
  './index.html',
  './propuesta.css?v=20260826-1',
  './propuesta.js?v=20260826-1',
  './vendor/chart.umd.js?v=4.5.0',
  './technical-data.js?v=20260811-7',
  './crop-guides.js?v=20260811-1',
  './cuartel-equivalencias.js?v=20260823-1',
  './aforo-formulas.js?v=20260823-1',
  './panel-snapshot.js?v=20260811-10',
  './fichas/cerezo.html',
  './manifest.webmanifest',
  '../assets/private-app.css?v=20260811-5',
  '../assets/shared-auth.js?v=20260826-1',
  '../assets/yoye-logo-green.png',
  '../assets/icons/yoye-shortcut-192.png',
  '../assets/icons/yoye-shortcut-512.png',
  '../assets/icons/yoye-shortcut-maskable-512.png',
  '../assets/icons/yoye-apple-touch-180.png',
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
  const isFreshAppFile = url.pathname.endsWith('/propuesta.js') || url.pathname.endsWith('/panel-snapshot.js') || url.pathname.endsWith('/shared-auth.js');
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
