// Lets the bingo card open without a signal after one online visit.
const CACHE = "bingo-offline:" + self.registration.scope;

self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.add(new Request("./", { cache: "reload" }))));
});
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", e => {
  if (e.request.mode !== "navigate") return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match("./");
    const online = fetch(e.request.url, { cache: "no-cache" }).then(async r => {
      if (r.ok) await cache.put("./", r.clone());
      return r;
    });
    if (!saved) return online;
    online.catch(() => {});
    // On a weak signal, stop waiting after 3 seconds and use the saved copy.
    const slow = new Promise(done => setTimeout(done, 3000, saved.clone()));
    return Promise.race([online.then(r => r.ok ? r : saved.clone(), () => saved.clone()), slow]);
  })());
});
