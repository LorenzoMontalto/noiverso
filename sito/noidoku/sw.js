// Noidoku: la pagina arriva sempre dalla rete (così gli aggiornamenti arrivano subito) e si usa la copia solo senza rete;
// i file con il codice hanno nel nome un'impronta, quindi una volta scaricati non cambiano più.
const CACHE = "noidoku-1830cb9c", BASE = ["./", "../config.js", "../supabase.min.8816af04.js", "../diretta.5eab080e.js", "manifest.webmanifest", "icone/icona-192.png", "motore.57beae2f.js", "fabbrica.3329e039.js", "livelli.abaf530a.js", "volti.00491219.js", "rete.38966f14.js", "lavoratore.cdace3c1.js", "gioco.52b2fb05.js", "amici.38121536.js"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith("noidoku-") && n !== CACHE && n !== "noidoku-font").map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url); if (r.method !== "GET") return;
  const font = u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com"; if (u.origin !== location.origin && !font) return;   // il database mai dalla memoria
  if (r.mode === "navigate") return e.respondWith(fetch(r.url, { cache: "no-store" }).then(x => { if (x.ok) { const c = x.clone(); caches.open(CACHE).then(k => k.put("./", c)); } return x; }).catch(() => caches.open(CACHE).then(k => k.match("./"))));
  if (u.pathname.endsWith("config.js")) return e.respondWith(fetch(r, { cache: "no-store" }).catch(() => caches.match(r)));
  e.respondWith(caches.match(r).then(c => c || fetch(r).then(x => { if (font && x.ok) { const y = x.clone(); caches.open("noidoku-font").then(k => k.put(r, y)); } return x; })));
});
