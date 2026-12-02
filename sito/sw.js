// Service worker di Noiverso: fa partire il gioco in fretta e tiene in memoria codice e immagini.
// La pagina principale arriva sempre dalla rete (così gli aggiornamenti arrivano subito);
// i file con il codice hanno nel nome un'impronta, quindi una volta scaricati non cambiano più.
const VERSIONE = "991f0679";
const CACHE = "noiverso-" + VERSIONE;
const BASE = ["./", "installa.html", "manifest.webmanifest", "icone/icona-192.png", "icone/icona-512.png", "icone/apple-touch-icon.png", "carte.c4688045.js", "motore.3a0649ba.js", "effetti.9fb9bc7f.js", "suoni.48664f04.js", "scena3d.60e58502.js", "mappe.d33c5270.js", "storia.ee9a5cef.js", "leggenda.ffcf4409.js", "tutorial.ab2d40b7.js", "missioni.6364ec7a.js", "sociale.df617be0.js", "collezione.1afa5369.js", "graffiti.533ff509.js", "zaino.ba1e8b12.js", "online.d6b0d3ac.js", "reazioni.4a0e6db8.js", "eventi.8baa8784.js", "progressi.f149e498.js", "extra.bc6ef19a.js", "avvento.9724c2e2.js", "notte.a4bbb3c7.js", "scalata.19826e99.js", "giorno.0f249344.js", "minigiochi.f609bd35.js", "chat.bed96f6b.js", "app.b1094076.js", "supabase-ponte.3aa8eb27.js", "immagini.d14e9cca.js", "three.min.9274bbce.js", "supabase.min.8816af04.js"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith("noiverso-") && n !== CACHE && !["noiverso-suoni", "noiverso-immagini", "noiverso-miniature", "noiverso-foto"].includes(n)).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const url = new URL(r.url);
  // dic 2026: le foto delle carte (link firmati di Supabase). Il link cambia ogni pochi giorni (il "token" dopo il ?),
  // e il browser per un link nuovo riscaricava tutte le foto: tanto traffico. Qui le tengo per nome del file, senza il
  // token: ogni foto si scarica una volta per dispositivo. Dopo 7 giorni chiedo al server se è cambiata (If-None-Match):
  // se no risponde "304" senza rimandarla, se sì (l'admin ha cambiato la foto) arriva quella nuova.
  if (url.hostname.endsWith("supabase.co") && url.pathname.includes("/storage/v1/object/sign/")) {
    e.respondWith(fotoCarta(r, url));
    return;
  }
  // database e accesso (Supabase): mai dalla memoria
  if (url.hostname.endsWith("supabase.co") || url.hostname.endsWith("supabase.in")) return;
  const font = url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
  if (url.origin !== location.origin && !font) return;
  const pagina = r.mode === "navigate" || url.pathname.endsWith("/") || url.pathname.endsWith(".html") || url.pathname.endsWith("config.js") || url.pathname.endsWith(".webmanifest");
  if (pagina) {
    // prima la rete (saltando anche la memoria del browser, che GitHub Pages farebbe durare 10 minuti),
    // la copia in memoria solo se sei offline
    const daRete = r.mode === "navigate" ? fetch(r.url, { cache: "no-store", credentials: "same-origin" }) : fetch(r, { cache: "no-store" });
    e.respondWith(daRete.then(res => { const c = res.clone(); caches.open(CACHE).then(k => k.put(r, c)); return res; }).catch(() => caches.match(r).then(m => m || caches.match("./"))));
    return;
  }
  // immagini e suoni non cambiano a ogni versione: stanno in un deposito a parte che non si svuota
  const deposito = url.pathname.includes("/img/") ? "noiverso-immagini" : url.pathname.includes("/suoni/") ? "noiverso-suoni" : CACHE;
  e.respondWith(caches.open(deposito).then(k => k.match(r).then(m => m || fetch(r).then(res => { if (res.ok || res.type === "opaque") k.put(r, res.clone()); return res; }))));
});

const FOTO = "noiverso-foto", FOTO_GIORNI = 7;
async function fotoCarta(r, url) {
  const k = await caches.open(FOTO), chiave = new Request(url.origin + url.pathname);
  const vecchia = await k.match(chiave);
  const eta = vecchia ? Date.now() - Number(vecchia.headers.get("x-presa") || 0) : Infinity;
  if (vecchia && eta < FOTO_GIORNI * 86400000) return vecchia;
  try {
    const h = {}; const tag = vecchia && vecchia.headers.get("etag"); if (tag) h["If-None-Match"] = tag;
    const res = await fetch(r.url, { mode: "cors", credentials: "omit", headers: h });
    if (res.status === 304 && vecchia) { const b = await vecchia.blob(), hh = new Headers(vecchia.headers); hh.set("x-presa", String(Date.now()));
      const di = new Response(b, { status: 200, headers: hh }); k.put(chiave, di.clone()); return di; }
    if (!res.ok) return vecchia || res;
    const b = await res.blob(), hh = new Headers(res.headers); hh.set("x-presa", String(Date.now()));
    const nuova = new Response(b, { status: 200, headers: hh }); k.put(chiave, nuova.clone()); return nuova;
  } catch (err) {
    if (!vecchia) return fetch(r);
    try { const b = await vecchia.clone().blob(), hh = new Headers(vecchia.headers); hh.set("x-presa", String(Date.now())); k.put(chiave, new Response(b, { status: 200, headers: hh })); } catch (e) {}
    return vecchia;   // il controllo non è riuscito: tengo questa e riprovo tra 7 giorni
  }
}
