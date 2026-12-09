/*
 * TechVerse service worker (spec §3: installable shell, sensible offline states).
 * The same file ships in every app; caches are per origin, so apps never share them.
 *
 * - Pages always come from the network. If the network is down, the offline page is shown.
 *   Pages are never cached: they can hold tenant, payment or ledger data.
 * - Build assets, fonts, icons and brand images are cache-first (their URLs are versioned or stable).
 * - Everything else (API, receipts, evidence, downloads, video) passes straight through.
 */
const VERSION = "v1";
const STATIC = `static-${VERSION}`;
const OFFLINE = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC)
      .then((c) => c.addAll([OFFLINE, "/icons/icon-192.png"]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== STATIC).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const CACHEABLE = ["/_next/static/", "/icons/", "/assets/brand/"];

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.match(OFFLINE)));
    return;
  }

  if (req.headers.has("range")) return; // video and partial content stream from the network
  if (!CACHEABLE.some((p) => url.pathname.startsWith(p))) return;

  event.respondWith(
    caches.open(STATIC).then(async (cache) => {
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok && res.type === "basic") cache.put(req, res.clone());
      return res;
    }),
  );
});
