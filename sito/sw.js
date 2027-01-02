// Service worker di Noiverso: fa partire il gioco in fretta e tiene in memoria codice e immagini.
// La pagina principale arriva sempre dalla rete (così gli aggiornamenti arrivano subito);
// i file con il codice hanno nel nome un'impronta, quindi una volta scaricati non cambiano più.
const VERSIONE = "49c78b7a";
const CACHE = "noiverso-" + VERSIONE;
const BASE = ["./", "installa.html", "manifest.webmanifest", "icone/icona-192.png", "icone/icona-512.png", "icone/apple-touch-icon.png", "carte.1bd50870.js", "zone-motore.be8f4aff.js", "zone-carte.8319eece.js", "varianti.dd0df075.js", "effetti.fa63d771.js", "suoni.48664f04.js", "scena3d.c0c1488e.js", "finali.0c897ac2.js", "mappe.c5ee2638.js", "storia.1daaae0c.js", "leggenda.a6e651cb.js", "tutorial.919ec714.js", "missioni.3433fe69.js", "sociale.2983a7f1.js", "collezione.50495285.js", "diretta.5eab080e.js", "online.88e40700.js", "reazioni.acf3ac5a.js", "eventi.134a3148.js", "progressi.fb782711.js", "extra.cc791f73.js", "telaio.a84140cf.js", "stili.c17ce032.js", "sfondi.db764662.js", "arredi.ce90452d.js", "pannelli.071c6162.js", "schermate.ba91d6fd.js", "blocco.fa2b91a8.js", "gara.e49c6946.js", "coppa.2f439481.js", "banco.e8d9243d.js", "lobby.e65af5e7.js", "stagioni.3f26c2ac.js", "giorno.6ce887f5.js", "minigiochi.e8d98a76.js", "zone.9f366247.js", "chat.02424de9.js", "soglia.7a15a7bb.js", "app.19936af1.js", "supabase-ponte.3aa8eb27.js", "immagini.4049f28f.js", "three.min.9274bbce.js", "supabase.min.8816af04.js"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith("noiverso-") && n !== CACHE && !["noiverso-suoni", "noiverso-immagini", "noiverso-miniature", "noiverso-foto", "noiverso-foto-cifrate", "noiverso-chiave"].includes(n)).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const url = new URL(r.url);
  // dic 2026: foto cifrate sul sito. La pagina chiede foto/<nome>.webp; io scarico foto/<nome>.bin (una volta, poi resta
  // in memoria), lo decifro con la chiave (che la pagina ha messo in memoria dopo l'accesso) e rispondo con la foto.
  if (url.origin === self.location.origin && /\/foto\/[^/]+\.webp$/.test(url.pathname)) {
    e.respondWith(fotoCifrata(url));
    return;
  }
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
  const deposito = url.pathname.includes("/img/") || url.pathname.includes("/arene/") ? "noiverso-immagini" : url.pathname.includes("/suoni/") ? "noiverso-suoni" : CACHE;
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

const CIFRATE = "noiverso-foto-cifrate";
let chiaveMem = null;
async function chiaveFoto() {
  if (chiaveMem) return chiaveMem;
  const r = await (await caches.open("noiverso-chiave")).match("/__chiave-foto");
  if (!r) return null;
  const raw = Uint8Array.from(atob((await r.text()).trim()), c => c.charCodeAt(0));
  chiaveMem = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
  return chiaveMem;
}
async function fotoCifrata(url) {
  try {
    const chiave = await chiaveFoto();
    if (!chiave) return new Response("", { status: 404 });
    const bin = url.origin + url.pathname.replace(/\.webp$/, ".bin");
    const k = await caches.open(CIFRATE);
    let r = await k.match(bin);
    if (!r) { r = await fetch(bin); if (!r.ok) return new Response("", { status: 404 }); await k.put(bin, r.clone()); }
    const buf = await r.arrayBuffer();
    const chiaro = await crypto.subtle.decrypt({ name: "AES-GCM", iv: buf.slice(0, 12) }, chiave, buf.slice(12));
    return new Response(chiaro, { headers: { "Content-Type": "image/webp" } });
  } catch (err) { return new Response("", { status: 404 }); }
}
