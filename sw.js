/* Nail'd it — service worker (PWA)
   v2: network-first للصفحة والسكربت والستايل، عشان أي تحديث يوصل على طول.
   الكاش للصور بس (أسرع تحميل)، والـAPI بتاع الحجز دايماً من الشبكة. */
var CACHE = 'nailedit-v4';
var IMAGES = [
  'favicon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png',
  'hero-nude.jpg', 'hero-set.jpg', 'storefront.jpg', 'studio-chair.jpg',
  'work-burgundy.jpg', 'work-colors.jpg', 'work-dark-red.jpg',
  'work-gloves.jpg', 'work-white-french.jpg'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(IMAGES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;                    // الحجز POST — مفيش تدخل
  var u = new URL(req.url);
  if (u.origin !== self.location.origin) return;        // script.google.com وغيره — من الشبكة

  // الصور: من الكاش الأول
  if (req.destination === 'image' || /\.(png|jpg|jpeg|svg|webp|ico)$/i.test(u.pathname)) {
    e.respondWith(caches.match(req).then(function (hit) {
      return hit || fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
        return res;
      });
    }));
    return;
  }

  // الصفحة/السكربت/الستايل: من الشبكة الأول، والكاش احتياطي
  e.respondWith(fetch(req).then(function (res) {
    var copy = res.clone();
    caches.open(CACHE).then(function (c) { c.put(req, copy); });
    return res;
  }).catch(function () { return caches.match(req).then(function (hit) { return hit || caches.match('index.html'); }); }));
});
