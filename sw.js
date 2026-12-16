/* Nail'd it — service worker (PWA) */
var CACHE = 'nailedit-v1';
var ASSETS = [
  'index.html', 'style.css', 'script.js', 'config.js', 'favicon.svg',
  'icon-192.png', 'icon-512.png',
  'hero-nude.jpg', 'hero-set.jpg', 'storefront.jpg', 'studio-chair.jpg',
  'work-burgundy.jpg', 'work-colors.jpg', 'work-dark-red.jpg',
  'work-gloves.jpg', 'work-white-french.jpg'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var u = new URL(e.request.url);
  // الـAPI بتاع الحجز لازم يفضل لايف — مش من الكاش
  if (u.hostname.indexOf('script.google.com') !== -1) return;
  if (u.origin !== self.location.origin) return;
  e.respondWith(
    caches.match(e.request).then(function (hit) {
      return hit || fetch(e.request).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
        return res;
      }).catch(function () { return caches.match('index.html'); });
    })
  );
});
