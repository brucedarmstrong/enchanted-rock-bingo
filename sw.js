// Lets the bingo card open without a signal after one online visit.
const CACHE = "bingo-offline:" + self.registration.scope;
const PHOTO = "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b1/Enchanted_Rock_Panorama_2012.jpg/1280px-Enchanted_Rock_Panorama_2012.jpg";

self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(async c => {
    await c.add(new Request("./", { cache: "reload" }));
    await c.add(new Request(PHOTO, { mode: "cors" })).catch(() => {}); // the game works without it
  }));
});
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", e => {
  if (e.request.url === PHOTO) {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE), saved = await cache.match(PHOTO);
      if (saved) return saved;
      const r = await fetch(PHOTO, { mode: "cors" });
      if (r.ok) await cache.put(PHOTO, r.clone());
      return r;
    })());
    return;
  }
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
