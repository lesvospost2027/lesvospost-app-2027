const CACHE = "lesvospost-pwa-v29-install-repair";
const CORE = ["./", "./index.html", "./app.js", "./ads-config.js", "./pwa-install.js", "./manifest.webmanifest", "./assets/icon-192.png", "./assets/icon-512.png", "./assets/lesvospost-app-header.webp"];
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(CORE.map(async path => { try { await cache.add(path); } catch (error) { console.warn("Precache skipped:", path, error); } }));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith("lesvospost-pwa-") && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).then(response => { if (response.ok) caches.open(CACHE).then(cache => cache.put("./index.html", response.clone())); return response; }).catch(() => caches.match("./index.html")));
    return;
  }
  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => { if (response.ok) caches.open(CACHE).then(cache => cache.put(request, response.clone())); return response; }).catch(() => caches.match("./index.html"))));
});
