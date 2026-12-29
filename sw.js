/* 3D Maker zonder internet: de app staat na de eerste keer openen op het toestel.
   Openen gaat altijd uit die opslag; op de achtergrond wordt gekeken of er een nieuwe versie is. */
const OPSLAG = "3dmaker";
const LOS = ["manifest.webmanifest", "icoon-180.png", "icoon-192.png", "icoon-512.png"];
const url = n => new URL(n, self.registration.scope).href;

async function haalApp(v, vers) {
  const r = await fetch(url("./"), vers ? {cache: "reload"} : {});
  if (!r.ok) throw new Error("app " + r.status);
  const b = await r.blob();
  /* een inlogpagina van een wifi-netwerk of een oude tussenkopie nooit bewaren */
  if (!(await b.slice(0, 4000).text()).includes('name="app-versie" content="' + v + '"')) {
    if (!vers) return haalApp(v, true);
    throw new Error("andere versie");
  }
  const c = await caches.open(OPSLAG);
  await c.put(url("app"), new Response(b, {headers: {"Content-Type": "text/html; charset=utf-8", "X-Versie": v}}));
}
async function nieuwste() {
  const r = await fetch(url("versie.json"), {cache: "no-store"});
  if (!r.ok) throw new Error("versie " + r.status);
  return (await r.json()).v;
}
async function werkBij() {
  const v = await nieuwste(), c = await caches.open(OPSLAG), oud = await c.match(url("app"));
  if (!oud || oud.headers.get("X-Versie") !== v) await haalApp(v, false);
  await Promise.all(LOS.map(async n => {
    if (!(await c.match(url(n)))) { const r = await fetch(url(n)); if (r.ok) await c.put(url(n), r); }
  }));
}
self.addEventListener("install", e => e.waitUntil(werkBij().then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== "GET" || u.origin !== location.origin) return;
  const p = u.origin + u.pathname;
  if (q.mode === "navigate") {
    if (p !== url("./") && p !== url("index.html")) return;
    e.waitUntil(werkBij().catch(() => {}));
    e.respondWith(caches.open(OPSLAG).then(c => c.match(url("app"))).then(r => r || fetch(q)));
  } else if (LOS.some(n => url(n) === p)) {
    e.respondWith(caches.open(OPSLAG).then(c => c.match(p)).then(r => r || fetch(q)));
  }
});
