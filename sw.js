// Service worker for balis199.github.io.
// Network-first for all same-origin GET requests: every load revalidates
// with the server (ETag/304 keeps it fast), so pushed changes show up
// immediately instead of after the Pages cache (max-age=600) expires.
// Falls back to the cache when offline.
var CACHE = "ms-portfolio-v1";

self.addEventListener("install", function (event) {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    clients
      .claim()
      .then(function () {
        return caches.keys();
      })
      .then(function (keys) {
        return Promise.all(
          keys
            .filter(function (key) { return key !== CACHE; })
            .map(function (key) { return caches.delete(key); })
        );
      })
  );
});

self.addEventListener("fetch", function (event) {
  var url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== location.origin) return;
  event.respondWith(
    fetch(event.request, { cache: "no-cache" })
      .then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(event.request, copy); });
        }
        return res;
      })
      .catch(function () {
        return caches.match(event.request);
      })
  );
});
