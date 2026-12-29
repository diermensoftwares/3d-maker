/* 3D Maker zonder internet. Deze hulp geeft alleen terug wat bewaard is; ophalen doet de pagina zelf
   (Instellingen > Zonder internet gebruiken), zodat de voortgang te zien is. */
const OPSLAG = "3dmaker";
const LOS = ["manifest.webmanifest", "icoon-180.png", "icoon-192.png", "icoon-512.png"];
const url = n => new URL(n, self.registration.scope).href;
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== "GET" || u.origin !== location.origin) return;
  const p = u.origin + u.pathname, nav = q.mode === "navigate";
  if (nav && (p === url("./") || p === url("index.html"))) {
    e.respondWith(caches.open(OPSLAG).then(c => c.match(url("app"))).then(async r => {
      if (!r) return fetch(q);
      /* bewaard door de eerste uitgave, die zichzelf niet kan bijwerken: met internet de nieuwe pagina geven */
      if ((await r.clone().blob().then(b => b.slice(0, 20000).text())).includes("3dm-offline")) return r;
      return fetch(q).then(n => n.ok ? n : r, () => r);
    }));
  } else if (!nav && LOS.some(n => url(n) === p)) {
    e.respondWith(caches.open(OPSLAG).then(c => c.match(p)).then(r => r || fetch(q)));
  }
});
