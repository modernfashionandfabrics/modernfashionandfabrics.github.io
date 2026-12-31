// Makes the site installable and lets it open without internet after one visit
const CACHE = "mff-v1";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((names) => Promise.all(names.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});
function save(request, response) {
  if (response.ok) {
    const copy = response.clone();
    caches.open(CACHE).then((c) => c.put(request, copy));
  }
  return response;
}
self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/__/")) return;
  const picture = /\.(webp|png|jpe?g)$/i.test(url.pathname);
  e.respondWith(picture
    // pictures rarely change: use the saved copy first
    ? caches.match(req).then((hit) => hit || fetch(req).then((res) => save(req, res)))
    // pages and code: newest from the internet, saved copy only when offline
    : fetch(req).then((res) => save(req, res)).catch(() =>
        caches.match(req).then((hit) => hit || (req.mode === "navigate" ? caches.match("/") : Response.error()))));
});
