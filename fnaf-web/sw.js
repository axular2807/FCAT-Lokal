var CACHE_NAME = 'lokal-andoni-v28';
var ASSETS = [
  './',
  './index.html',
  './style.css',
  './audio.js',
  './ai.js',
  './three.module.js',
  './models3d.js',
  './scene3d.js',
  './camera3d.js',
  './engine.js',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './screenshot-wide.png',
  './screenshot-narrow.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return Promise.all(
        ASSETS.map(function (url) {
          return cache.add(new Request(url, { cache: 'reload' }));
        })
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (key) {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
          return null;
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;
  if (new URL(event.request.url).origin !== self.location.origin) return;

  var req = event.request.mode === 'navigate'
    ? fetch(event.request.url, { cache: 'no-cache' })
    : fetch(event.request);

  event.respondWith(
    req.then(function (networkRes) {
      if (networkRes && networkRes.status === 200 && networkRes.type === 'basic') {
        var copy = networkRes.clone();
        caches.open(CACHE_NAME).then(function (cache) {
          cache.put(event.request, copy);
        });
      }
      return networkRes;
    }).catch(function () {
      return caches.match(event.request, { ignoreSearch: true }).then(function (cached) {
        if (cached) return cached;
        if (event.request.mode === 'navigate') {
          return caches.match('./index.html');
        }
        return undefined;
      });
    })
  );
});
