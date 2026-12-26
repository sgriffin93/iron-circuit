/* Iron Circuit offline pack. Same-origin only. The Grok mark stays a network request. */
const CACHE = "iron-circuit-offline-2";

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

function isArt(pathname) {
  return (
    pathname.startsWith("/assets/") ||
    pathname.startsWith("/portraits/") ||
    pathname.startsWith("/logos/") ||
    pathname.startsWith("/orgs/") ||
    pathname.startsWith("/belts/") ||
    pathname.startsWith("/posters/") ||
    pathname.startsWith("/studios/") ||
    pathname.startsWith("/sprites/") ||
    pathname.startsWith("/maps/") ||
    pathname.startsWith("/__grok/") ||
    /\.(?:jpg|jpeg|png|gif|webp|svg|woff2?|ico)$/.test(pathname)
  );
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (url.pathname === "/sw.js") return;
  if (req.mode === "navigate" || !isArt(url.pathname)) {
    event.respondWith(networkFirst(req));
    return;
  }
  event.respondWith(cacheFirst(req));
});

self.addEventListener("message", (event) => {
  if (!event.data || event.data.type !== "PACK") return;
  const urls = Array.isArray(event.data.urls) ? event.data.urls : [];
  event.waitUntil(pack(event.source, urls));
});

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res.ok && res.type === "basic") await cache.put(req, res.clone());
    return res;
  } catch {
    return (await cache.match(req)) || (await cache.match("/")) || Response.error();
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  try {
    const res = await fetch(req);
    if (res.ok && res.type === "basic") await cache.put(req, res.clone());
    return res;
  } catch {
    return hit || Response.error();
  }
}

async function pack(client, urls) {
  const cache = await caches.open(CACHE);
  const total = urls.length;
  let done = 0;
  let stored = 0;
  for (const url of urls) {
    try {
      const res = await fetch(url, { cache: "reload" });
      if (res.ok && (res.type === "basic" || res.type === "default")) {
        await cache.put(url, res);
        stored += 1;
      }
    } catch {
      /* one missing picture should not sink the pack */
    }
    done += 1;
    if (done === total || done % 12 === 0) {
      client?.postMessage({ type: "PACK_PROGRESS", done, total, stored });
    }
  }
  client?.postMessage({ type: "PACK_DONE", done, total, stored });
}
