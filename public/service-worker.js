// Wildwoodrose service worker.
// Deliberately minimal: it makes the site installable and shows a friendly page when
// the phone is offline. It does NOT cache app pages or API responses, so logged-in
// data is always fresh. Bump VERSION when offline.html or the icons change.
const VERSION = "v1";
const CACHE = `wildwoodrose-${VERSION}`;
const OFFLINE_URL = "/offline.html";
const PRECACHE = [OFFLINE_URL, "/icons/icon-192.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Only page navigations are handled: try the network, fall back to the offline page.
// Everything else (scripts, images, API calls) goes straight to the network as usual.
self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    fetch(event.request).catch(() => caches.match(OFFLINE_URL))
  );
});
