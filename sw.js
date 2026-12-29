// Network-first with an offline fallback: online you always get fresh data, offline you get the last copy you saw.
const CACHE = "nihongo-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

// one entry per path: a new ?v= replaces the old one, so offline never mixes a new page with an old script
const save = async (r, res) => {
  const c = await caches.open(CACHE);
  await c.put(r, res);  // first: a download that breaks halfway must not cost the old copy
  for (const old of await c.keys(r, { ignoreSearch: true })) if (old.url !== r.url) await c.delete(old);
};
const offline = async r => {
  const hit = await caches.match(r) || await caches.match(r, { ignoreSearch: true });
  if (hit || r.mode !== "navigate") return hit;
  // Vercel redirects / to /home and x.html to /x; redirects are not cached, so look up the page they lead to
  return await caches.match(r.url.replace(/\.html$/, "")) || await caches.match("home") || caches.match("index.html");
};

self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;  // fonts etc. stay on the network
  e.respondWith(
    fetch(r).then(res => {
      if (res.ok) e.waitUntil(save(r, res.clone()));
      return res;
    }).catch(() => offline(r)));
});
