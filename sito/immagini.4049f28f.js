// ============================================================
//  IMMAGINI DELLE CARTE
//  Nella versione pubblicata le immagini stanno in uno spazio privato di Supabase (bucket "carte"):
//  le vede solo chi ha fatto l'accesso. Per mostrarle il gioco chiede a Supabase dei link firmati
//  che valgono 7 giorni e li tiene in memoria, così il browser può riusare le immagini già scaricate.
//  Nella versione su Claude (senza Supabase) restano nella cartella img/.
// ============================================================
const ImmaginiCarte = (() => {
  const BUCKET = "carte", DURATA = 7 * 24 * 3600, CHIAVE = "noiverso-immagini";
  // segnaposto scuro (prima dell'accesso, o se un'immagine manca)
  const VUOTA = "data:image/svg+xml;charset=utf-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 5 7"><rect width="5" height="7" fill="#1d151b"/></svg>');
  let mappa = {};
  const supa = () => window.NOIVERSO_SUPABASE && window.NoiversoAccesso && window.NoiversoAccesso.sb;
  // dic 2026: le foto stanno anche sul sito (GitHub Pages), cifrate: così non consumano il traffico di Supabase.
  // CIFRATE = i nomi dei file che ci sono (lo scrive costruisci.py). La chiave la dà il server dopo l'accesso
  // (chiave_foto) e la tengo nella memoria del dispositivo; il service worker (sw.js) la usa per decifrare
  // foto/<nome>.bin e rispondere come se fosse una normale foto foto/<nome>.webp.
  // Se il service worker non c'è ancora (primissima apertura) o manca la chiave, uso i link di Supabase come prima.
  const CIFRATE = new Set(["adelrizio", "aleadme", "alebella", "aleghilterra", "alenessia", "alesmusa", "alessabella", "alessandy", "alessante", "alessay", "alesshack", "alesshogun", "alessiai", "alessiallo-v1", "alessiaracne", "alessiastro", "alessiatomica", "alessieno", "alessietra", "alessikors", "alessiologa", "alessmione", "alessoutlaw", "alesspark-v1", "alessylor", "alice9000", "alicebrio-v1", "aliceperla", "alicex", "alicircuit", "alicolt", "alicorsara", "alicronos", "alidior", "aliena", "aliglitch", "aligorgona", "alihsoka", "alikami", "alinya", "aliottina", "alire", "alirtogallo", "alisa", "alisombra", "alispia", "alissith", "alistaroth", "alistella", "aliverde-v1", "alizombie", "alledna", "aphroalessia", "arciulo", "aresorenzo", "artalice", "atharita", "aurakita", "auranshee", "aurante", "auraren", "auraria", "aurassurda", "aurera", "aurisha", "aurobrava", "aurocket", "aurocometa", "aurofatua", "aurofenrir", "aurokitsune", "auroradar", "auroraermellino", "auroraider", "auroravive", "auroray-v1", "aurorbit", "aurorcler", "aurorecia", "auroressa", "aurorillager", "aurormo-v1", "auroroide", "auroronfla", "aurorrigan", "aurorsummer", "aurorum", "auroruna", "aurothma", "aurrerri", "babbolollo", "baldovico", "bandita", "befane", "bellambrita", "bonaparte", "brolymone", "bulsene", "c18ora", "cannonessia", "capbarbaludo", "caulifrita", "cervellone", "chapo", "chichice", "colalice", "colombalice", "comora", "criliziano", "cuscinrita", "cypips", "damaalessiott", "dejalessia", "demviky", "dentalice", "diablo", "diegallo", "diegami", "dieganger", "diegannus", "diegaqua", "diegarmadon", "diegarman", "diegazzo", "dieggum", "dieghunter", "diegial", "diegidas", "diegigante", "diegirius", "diegkeye", "diego17", "diegobass", "diegoblin", "diegobot", "diegobussola", "diegofumo-v1", "diegolo", "diegombie", "diegombra", "diegopa", "diegoren", "diegorenna", "diegosa-v1", "diegozombie", "diegspagna", "diesquanch", "dinoludovico", "dionpips", "discopips", "efesamuele", "elcuervo", "ellobo", "eltigre", "esamuele", "fiesta", "fioccoviky", "freezovico", "fuego", "ginice", "giudella", "giueia", "giulabirinto", "giulancia", "giulanzona", "giulasso", "giuliaga", "giulialla", "giulibilla", "giuliboss", "giulibyte", "giulifana", "giulifleur", "giuliflora", "giulight-v1", "giulilla-v1", "giulimaah", "giulimbuto", "giulimort", "giulinorna", "giulipper", "giulisirena", "giulistrega", "giulitron", "giullia", "giulperla", "giulyokai", "giupatty", "giutecna", "giuvania", "giuvlass", "giuvv21", "giuvvsage", "gohanlollo", "gokiele", "gossip", "heimpips", "herdiego", "ironlus", "janaviky", "labruja", "lasombra", "ligulk", "loca", "lokiessia", "lollakin", "lollante", "lollapa", "lollart", "lollawless", "lollendigo", "lollifer", "lollimpo", "lollinista", "lollirlanda", "lollivor", "lollkai", "lolloberserk", "lolloblitz-v1", "lolloblob", "lolloborg", "lollocallo", "lollocambusa", "lolloculture", "lollon", "lollonova", "lollorochi", "lollostorm-v1", "lollother", "lollotor", "lollover", "lollovni", "lollucido", "ludasso", "ludecchino", "ludhacker", "ludobrine", "ludobunty", "ludocontinue", "ludogargo", "ludohouse", "ludolandese", "ludomagma", "ludomodeus", "ludonator", "ludoninja", "ludopa", "ludorally-v1", "ludorco", "ludoriven", "ludormania", "ludorro", "ludosbadiglio", "ludostein", "ludostone", "ludosveglia", "ludovirde-v1", "ludovirus", "ludovolo", "ludovolt", "ludowalker", "ludraco", "maurareth", "maurialpinista", "mauriba", "mauribaccello", "mauribandit", "mauribau", "mauribecca", "mauriborg", "mauriboss-v1", "mauricoin", "mauricore", "mauridunn", "mauriface", "maurigamba", "maurighella", "maurigitto", "maurigolem", "maurilanders", "maurilarry", "maurimmia", "maurioni", "mauriphomet", "maurire", "maurivolo", "maurix", "maurizampogna", "maurizap", "mauriziano", "mauriziente", "maurizomb", "maurizord", "mauthor", "mauzzurro-v1", "meteogiulia", "michele", "mieloki", "monaciellollo", "monnarita", "morgalessia", "mortesimons", "nevalessia", "nikulia", "odiego", "ombra", "panky", "pattinalice", "pausalessia", "pecorella", "pedroviky", "pelado", "persene", "pimoe", "pipagallo", "pipblaze", "pipciatore", "pipdark", "pipgelo", "pipkenstein", "piplauren", "pipmon", "pippoopy", "pipposeidon", "pipsante", "pipsccolo", "pipscience", "pipscozia", "pipscuro-v1", "pipsfighter", "pipsgothic", "pipsmammone", "pipsman", "pipsoba", "pipsobafett", "pipsonnambulo", "pipster-v1", "pipsterello", "pipstolero", "pipstronauta", "pipsuki", "pipthor", "piptron", "pipverus", "poseludovico", "pulcinziano", "pupazzene", "reina", "ricaos", "rickollo", "riessica", "ritachino", "ritaconfetto", "ritacrobata", "ritacrys", "ritacubus", "ritadora", "ritafora", "ritageddon", "ritaknight", "ritalia", "ritaloon", "ritamiko", "ritamma", "ritanimatrice", "ritapuff", "ritarazzo", "ritare", "ritarena", "ritavola-v1", "ritaxal", "ritellite", "ritey", "ritimone", "ritron", "ritruck-v1", "ritwitch", "rojo", "samannaro", "samasso", "sambrandon", "samiesel", "samozzo", "samtrick", "samuarancio-v1", "samuba", "samubrasil", "samucartuccia", "samudead", "samuero", "samufi", "samufo", "samugantino", "samulett", "samulex", "samulmine", "samulupo", "samupick-v1", "samurobot", "samuruele", "samusty", "samutografo", "samuwan", "samuymir", "samuzebub", "samuzenzero", "samuzilla", "samve", "samwu", "scaramollo", "scazzadiego", "schiaccialudo", "scroopips", "selmene", "seneberta", "senebottino", "senebroker", "senebula", "senecallo", "senecate", "senedoodle", "senefebbre", "seneforte", "seneghino", "seneko", "senelagoon", "seneleton", "seneloon", "senemune", "senendulla", "seneocra-v1", "seneseeks", "senesia", "senesprint-v1", "senesuono", "senetron", "seneturbo", "seneverr", "senevolta", "senevuitton", "senpheera", "senroxy", "simalpatine", "simanguana", "simarney", "simarshal", "simender", "simoborg-v1", "simocallo", "simokrabs", "simokrampus", "simoldemort", "simoluce", "simonator-v1", "simonauta", "simondo", "simonducer", "simonex", "simonfantasma", "simoninna", "simonstro", "simontalone", "simonusa", "simoonauta", "simopa", "simopter", "simorty", "simospirit", "simotengu", "simothan", "simoyd", "simsky", "simunin", "smeraldita", "solmone", "spaventaurora", "spidertoto", "sponalice", "squillollo", "stellascura", "suprimo", "surtalice", "tartadiego", "thorsene", "tizcole", "tizgeria", "tiziamma", "tizianator", "tiziancora", "tizianverde-v1", "tiziariffo", "tiziazel", "tiziclown", "tizidrac", "tiziegista", "tizielfo", "tizievil", "tizifone", "tiziformica", "tizigary", "tiziglin", "tizike", "tizimmy", "tizincubo", "tizinja", "tizire", "tizirune", "tizitank-v1", "tizitron", "tiziuccello", "tizoba", "tizomer", "tizunagi", "tizvader", "tizzamurello", "tomm", "undercut", "urlalice", "urlosamu", "vaggie", "valchirita", "vedovagreca", "vegerizio", "venusviky", "verdiego", "vidalessia", "vikamashtu", "vikante", "vikappone", "vikatrix", "vikbloom", "vikfuchsia-v1", "vikith", "vikitsune", "vikyber", "vikyblock", "vikybyte", "vikydead", "vikyeletro", "vikyerso", "vikylalla", "vikylasso", "vikyplankton", "vikyrobata", "vikyrumi", "vikyrush-v1", "vikysciabola", "vikytal", "vikytosk", "vikyventura", "vikyvoid", "vikyvuoto", "vikywhite", "vikyzombie", "wandessia", "waspy", "wonderrita", "yaska", "zeutiz"]);
  const DEPOSITO_CHIAVE = "noiverso-chiave", URL_CHIAVE = "/__chiave-foto";
  let cifrateOk = false;
  const daSito = f => cifrateOk && CIFRATE.has(f);
  async function preparaChiave() {
    if (!CIFRATE.size || !("caches" in window) || !navigator.serviceWorker || !navigator.serviceWorker.controller) return false;
    try {
      const dep = await caches.open(DEPOSITO_CHIAVE);
      if (await dep.match(URL_CHIAVE)) return true;
      const sb = supa(); if (!sb) return false;
      const { data, error } = await sb.rpc("chiave_foto");
      if (error || !data) return false;
      await dep.put(URL_CHIAVE, new Response(String(data)));
      return true;
    } catch (e) { return false; }
  }

  // nome del file di una carta: di solito è il suo codice, ma una carta può averne uno suo (campo img) quando cambia foto
  const file = id => (typeof PER_ID !== "undefined" && PER_ID[id] && PER_ID[id].img) || id;
  function url(id) {
    if (!window.NOIVERSO_SUPABASE) return `img/${file(id)}.webp`;
    const f = file(id);
    if (daSito(f)) return `foto/${f}.webp`;
    return mappa[f] || VUOTA;
  }

  // Prepara i link firmati (dopo l'accesso). Riusa quelli salvati finché mancano più di 2 giorni alla scadenza.
  async function prepara(ids, forza) {
    ids = [...new Set(ids.map(file))];
    const sb = supa();
    if (!sb || !(await window.NoiversoAccesso.sessione())) return;
    cifrateOk = await preparaChiave();
    if (cifrateOk) ids = ids.filter(f => !CIFRATE.has(f));   // per queste niente link di Supabase
    if (!ids.length) return;
    let salvate = null;
    try { salvate = JSON.parse(localStorage.getItem(CHIAVE)); } catch (e) {}
    const ancoraBuone = salvate && salvate.scade - Date.now() > 2 * 24 * 3600 * 1000 && ids.every(id => salvate.mappa[id]);
    if (ancoraBuone && !forza) { mappa = salvate.mappa; return; }
    try {
      const { data, error } = await sb.storage.from(BUCKET).createSignedUrls(ids.map(id => `${id}.webp`), DURATA);
      if (error) throw error;
      const nuova = {};
      for (const x of data || []) if (x.signedUrl && !x.error) nuova[x.path.replace(/\.webp$/, "")] = x.signedUrl;
      mappa = nuova;
      try { localStorage.setItem(CHIAVE, JSON.stringify({ scade: Date.now() + DURATA * 1000, mappa: nuova })); } catch (e) {}
    } catch (e) { if (salvate) mappa = salvate.mappa; }
  }

  // ---------- strumenti admin: elenco e caricamento ----------
  async function elenco() {
    const sb = supa(); if (!sb) return [];
    const { data, error } = await sb.storage.from(BUCKET).list("", { limit: 1000 });
    if (error) throw error;
    return (data || []).map(f => f.name.replace(/\.webp$/, ""));
  }
  // Porta un'immagine qualsiasi al formato delle carte: 520×728 (5:7), ritagliata al centro, in webp
  async function inFormatoCarta(blob) {
    const bmp = await createImageBitmap(blob);
    const W = 520, H = 728, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const g = cv.getContext("2d"), r = Math.max(W / bmp.width, H / bmp.height);
    const w = bmp.width * r, h = bmp.height * r;
    g.drawImage(bmp, (W - w) / 2, Math.min(0, (H - h) * .25), w, h);   // un po' spostata in alto: lì ci sono i volti
    return await new Promise(ok => cv.toBlob(ok, "image/webp", .85));
  }
  // nuova = true (foto cambiate dal pannello admin): la carico in un file nuovo "<nome>-v<n>" e restituisco n; poi chi
  // chiama salva la versione nella configurazione delle carte, così tutti passano alla foto nuova.
  async function carica(id, blob, giaPronta, nuova) {
    const sb = supa();
    const dati = giaPronta ? blob : await inFormatoCarta(blob);
    if (nuova) {
      const v = ((PER_ID[id] && PER_ID[id].foto) || 0) + 1, base = (typeof CARTE_ORIGINALI !== "undefined" && CARTE_ORIGINALI[id] && CARTE_ORIGINALI[id].img) || id;
      const { error } = await sb.storage.from(BUCKET).upload(`${base}-v${v}.webp`, dati, { upsert: true, contentType: "image/webp", cacheControl: String(DURATA) });
      if (error) throw error;
      return v;
    }
    const { error } = await sb.storage.from(BUCKET).upload(`${file(id)}.webp`, dati, { upsert: true, contentType: "image/webp", cacheControl: String(DURATA) });
    if (error) throw error;
    dimenticaMini(file(id));
    try { const k = await caches.open("noiverso-foto"); for (const q of await k.keys()) if (q.url.endsWith(`/${file(id)}.webp`)) await k.delete(q); } catch (e) {}
  }
  function dimentica() { try { localStorage.removeItem(CHIAVE); } catch (e) {} }
  // ---------- esportazione (admin, dic 2026) ----------
  // Scarica in un file zip tutte le foto attuali delle carte dallo spazio di Supabase, per metterle (cifrate) sul sito.
  // Zip "senza compressione" (le webp sono già compresse): intestazioni + dati + indice finale, con il CRC32 di ognuna.
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zip(file) {
    const parti = [], indice = []; let pos = 0;
    const u16 = v => [v & 255, (v >>> 8) & 255], u32 = v => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
    for (const { nome, dati } of file) {
      const n = new TextEncoder().encode(nome), c = crc32(dati);
      const testa = new Uint8Array([...u32(0x04034b50), ...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(dati.length), ...u32(dati.length), ...u16(n.length), ...u16(0), ...n]);
      indice.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(dati.length), ...u32(dati.length), ...u16(n.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(pos), ...n]));
      parti.push(testa, dati); pos += testa.length + dati.length;
    }
    const lung = indice.reduce((a, x) => a + x.length, 0);
    const fine = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(file.length), ...u16(file.length), ...u32(lung), ...u32(pos), ...u16(0)]);
    return new Blob([...parti, ...indice, fine], { type: "application/zip" });
  }
  async function esporta(avanza) {
    const sb = supa(); if (!sb) throw new Error("Serve la versione online");
    const nomi = [...new Set(CARTE.map(c => file(c.id)))], file_ = [], mancano = [];
    for (let i = 0; i < nomi.length; i += 100) {
      const { data, error } = await sb.storage.from(BUCKET).createSignedUrls(nomi.slice(i, i + 100).map(n => `${n}.webp`), 3600);
      if (error) throw error;
      for (const x of data || []) {
        const nome = x.path.replace(/\.webp$/, "");
        if (avanza) avanza(file_.length + mancano.length + 1, nomi.length, nome);
        try { if (!x.signedUrl) throw 0; const r = await fetch(x.signedUrl, { cache: "no-store" }); if (!r.ok) throw 0; file_.push({ nome: x.path, dati: new Uint8Array(await r.arrayBuffer()) }); }
        catch (e) { mancano.push(nome); }
      }
    }
    return { blob: zip(file_), n: file_.length, mancano };
  }
  // toglie dal server i file delle foto vecchie (dopo che tutti sono passati a quelle nuove): occupano spazio e basta
  async function cancellaFile(nomi) { const sb = supa(); if (!sb || !nomi.length) return; try { await sb.storage.from(BUCKET).remove(nomi.map(n => `${n}.webp`)); } catch (e) {} }

  // ---------- miniature (nov 2026) ----------
  // Squadre, album e negozio mostrano tante carte piccole. Con le immagini intere (520×728), ogni volta che
  // rientri in una pagina il telefono le deve ricaricare e ridecodificare tutte, e per un paio di secondi le
  // carte restano vuote. Così invece ne faccio una copia piccola (300×420) una volta sola, la tengo nella
  // memoria del dispositivo e la uso da lì: compare subito. Le immagini intere restano per il dettaglio e la battaglia.
  const MINI_W = 300, MINI_H = 420, DEPOSITO = "noiverso-miniature";
  const mini = {}, coda = [], inCoda = new Set();
  let deposito = null, inCorso = 0;
  const chiaveMini = f => `https://miniature.noiverso/v1/${encodeURIComponent(f)}.jpg`;
  function urlMini(id) {
    const f = file(id);
    if (mini[f]) return mini[f];
    const u = url(id);
    if (u !== VUOTA && window.NOIVERSO_SUPABASE) accoda(f, u);
    return u;
  }
  async function apriMiniature() {
    if (!window.NOIVERSO_SUPABASE || !("caches" in window)) return;
    try {
      deposito = await caches.open(DEPOSITO);
      for (const r of await deposito.keys()) {
        const nome = decodeURIComponent(new URL(r.url).pathname.split("/").pop().replace(/\.jpg$/, ""));
        if (mini[nome]) continue;
        const res = await deposito.match(r); if (res) mini[nome] = URL.createObjectURL(await res.blob());
      }
    } catch (e) { deposito = null; }
    for (const f of coda.splice(0)) inCoda.delete(f.f), accoda(f.f, f.u);
  }
  function accoda(f, u) {
    if (mini[f] || inCoda.has(f)) return;
    inCoda.add(f); coda.push({ f, u });
    if (deposito) avanti();
  }
  function avanti() {
    while (inCorso < 2 && coda.length) {
      const x = coda.shift(); inCorso++;
      crea(x.f, x.u).catch(() => {}).finally(() => { inCorso--; inCoda.delete(x.f); setTimeout(avanti, 30); });
    }
  }
  async function crea(f, u) {
    if (mini[f] || !deposito) return;
    const res = await fetch(u); if (!res.ok) return;
    const bmp = await createImageBitmap(await res.blob());
    const cv = document.createElement("canvas"); cv.width = MINI_W; cv.height = MINI_H;
    const g = cv.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(bmp, 0, 0, MINI_W, MINI_H);
    if (bmp.close) bmp.close();
    const piccola = await new Promise(ok => cv.toBlob(ok, "image/jpeg", .85)); if (!piccola) return;
    try { await deposito.put(chiaveMini(f), new Response(piccola, { headers: { "Content-Type": "image/jpeg" } })); } catch (e) {}
    mini[f] = URL.createObjectURL(piccola);
  }
  // dopo l'accesso: carico quelle già pronte e preparo, con calma, quelle delle carte che hai
  async function preparaMiniature(ids) {
    await apriMiniature();
    for (const id of ids) { const u = url(id); if (u !== VUOTA) accoda(file(id), u); }
  }
  async function dimenticaMini(f) { delete mini[f]; try { if (deposito) await deposito.delete(chiaveMini(f)); } catch (e) {} }

  return { url, urlMini, file, prepara, preparaMiniature, dimenticaMini, elenco, carica, cancellaFile, dimentica, esporta, VUOTA, get cifrate() { return CIFRATE.size; } };
})();
function imgCarta(id) { return ImmaginiCarte.url(id); }
function imgMini(id) { return ImmaginiCarte.urlMini(id); }   // carte piccole nelle liste
