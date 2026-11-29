// ============================================================
//  GRAFFITI
//  Prima della battaglia spruzzi un graffito sul campo: vale per tutta la partita.
//  Gli effetti sono fissi (motore.js, per tenere il gioco bilanciato); nome, scritta, colore e simbolo
//  li decide l'admin dal pannello (salvati in config/graffiti), così diventano le battute del gruppo.
//  Si trovano nelle bombolette (negozio, bustine, boss). Ogni copia in più alza il livello, fino al 5.
// ============================================================
const Graffiti = (() => {
  const LIV_MAX = 5, PREZZO = 250, MONETE_EXTRA = 60, PROB_IN_BUSTINA = .08;
  const PREZZI = { comune: 300, rara: 600, epica: 1200 };   // per comprare un graffito preciso nel negozio
  const BASE = {
    fiamma:   { rarita: "comune", nome: "Fuoco",            scritta: "BRUCIA TUTTO", colore: "#ff5a2e", simbolo: "🔥" },
    muro:     { rarita: "comune", nome: "Muro",             scritta: "NON SI PASSA", colore: "#a9b4c4", simbolo: "🧱" },
    cuore:    { rarita: "comune", nome: "Cuore di strada",  scritta: "CI SIAMO",     colore: "#ff4f8b", simbolo: "❤️" },
    fulmine:  { rarita: "rara",   nome: "Scossa",           scritta: "ZAP!",         colore: "#ffe14a", simbolo: "⚡" },
    spina:    { rarita: "rara",   nome: "Spine",            scritta: "NON TOCCARE",  colore: "#3ccf6e", simbolo: "🌵" },
    fortuna:  { rarita: "rara",   nome: "Colpo di fortuna", scritta: "JACKPOT",      colore: "#f2c14e", simbolo: "🍀" },
    blackout: { rarita: "epica",  nome: "Blackout",         scritta: "LUCI SPENTE",  colore: "#8c6bff", simbolo: "🌑" },
    specchio: { rarita: "epica",  nome: "Specchio",         scritta: "RIMBALZA",     colore: "#6ccaff", simbolo: "🪞" },
    // 29 nov 2026
    motorino: { rarita: "comune", nome: "Motorino",         scritta: "SGOMMA!",      colore: "#2ec4b6", simbolo: "🛵" },
    mirino:   { rarita: "comune", nome: "Mirino",           scritta: "TI VEDO",      colore: "#ff3b3b", simbolo: "🎯" },
    vampiro:  { rarita: "rara",   nome: "Vampiro",          scritta: "SLURP!",       colore: "#b3122e", simbolo: "🧛" },
    aglio:    { rarita: "rara",   nome: "Aglio",            scritta: "STAI LONTANO", colore: "#e8e0c8", simbolo: "🧄" },
  };
  const ORDINE = Object.keys(BASE).sort((a, b) => ["comune", "rara", "epica"].indexOf(BASE[a].rarita) - ["comune", "rara", "epica"].indexOf(BASE[b].rarita));   // comuni, rare, epiche
  const PESI = { comune: 70, rara: 25, epica: 5 };
  let personali = {};   // modifiche dell'admin: { id: { nome, scritta, colore, simbolo } }

  const info = id => Object.assign({ id }, BASE[id], personali[id] || {});
  const copie = id => (S.graffiti || {})[id] || 0;
  const liv = id => Math.min(LIV_MAX, copie(id));
  const posseduti = () => ORDINE.filter(id => copie(id) > 0);
  // ogni squadra ha il suo graffito: si sceglie quando la componi
  const graffitoDi = i => { const q = (S.squadre || [])[i]; return q && q.graffito && copie(q.graffito) ? q.graffito : null; };
  const scelto = () => graffitoDi(S.attiva);
  function impostaSuSquadra(i, id) { S.squadre = S.squadre.map((q, k) => k === i ? Object.assign({}, q, { graffito: id || null }) : q); }
  let perSquadra = null;   // squadra per cui si sta scegliendo nella finestra

  function descrivi(id, l = 1) {
    const v = valoreGraffito(id, l), n = x => String(Math.round(x * 10) / 10).replace(".", ",");
    return {
      fiamma: `+${n(v)}% ai danni di tutta la tua squadra.`,
      muro: `−${n(v)}% ai danni che subisce la tua squadra.`,
      cuore: `A fine turno la tua carta in campo recupera il ${n(v)}% dei PV.`,
      fulmine: `Parti con ${v} energia in più e ne ricevi 1 in più a inizio turno 4.`,
      spina: `Chi colpisce la tua carta perde il ${n(v)}% del danno che fa.`,
      fortuna: `+${n(v)}% di probabilità di colpo critico.`,
      blackout: `Il nemico parte con ${v} energia in meno e ne riceve 1 in meno a inizio turno 4.`,
      specchio: `I critici del nemico diventano colpi normali e ti danno +${v} energia.`,
      motorino: `La tua carta in campo schiva il ${n(v)}% dei colpi (sgomma via in motorino).`,
      mirino: `Le schivate e le parate del nemico riescono il ${n(v)}% delle volte in meno, e i tuoi colpi fanno il ${n(v / 20)}% di danni in più.`,
      vampiro: `Quando la tua carta colpisce recupera il ${n(v)}% dei danni che fa.`,
      aglio: `Le cure del nemico (mosse, graffiti, sinergie, oggetti) valgono il ${n(v)}% in meno.`,
    }[id];
  }
  const nomeOpposto = id => info(GRAFFITI_COPPIE[id]).nome;
  // la stessa descrizione, ma vista da chi subisce il graffito del nemico
  function descriviNemico(id, l = 1) {
    const v = valoreGraffito(id, l), n = x => String(Math.round(x * 10) / 10).replace(".", ",");
    return {
      fiamma: `la sua squadra fa il ${n(v)}% di danni in più.`,
      muro: `la sua squadra subisce il ${n(v)}% di danni in meno.`,
      cuore: `a fine turno la sua carta in campo recupera il ${n(v)}% dei PV.`,
      fulmine: `parte con ${v} energia in più e ne riceve 1 in più a inizio turno 4.`,
      spina: `se colpisci la sua carta perdi il ${n(v)}% del danno che fai.`,
      fortuna: `ha il ${n(v)}% di probabilità in più di fare un critico.`,
      blackout: `parti con ${v} energia in meno e ne ricevi 1 in meno a inizio turno 4.`,
      specchio: `i tuoi critici diventano colpi normali e gli danno +${v} energia.`,
      motorino: `la sua carta in campo schiva il ${n(v)}% dei tuoi colpi.`,
      mirino: `le tue schivate e parate riescono il ${n(v)}% delle volte in meno, e i suoi colpi fanno il ${n(v / 20)}% di danni in più.`,
      vampiro: `quando la sua carta colpisce recupera il ${n(v)}% dei danni che fa.`,
      aglio: `le tue cure valgono il ${n(v)}% in meno.`,
    }[id];
  }

  // ---------------- disegno a bomboletta ----------------
  const cache = {};
  function rng(seme) { let h = 2166136261; for (const ch of seme) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
  function chiaro(hex, k) { const n = parseInt(hex.slice(1), 16); const c = [n >> 16, (n >> 8) & 255, n & 255].map(x => Math.round(x + (255 - x) * k)); return `rgb(${c.join(",")})`; }
  function tela(id, W = 512, H = 256, sovr) {
    const g = sovr ? Object.assign({ id }, BASE[id], sovr) : info(id), chiave = `${id}|${W}|${g.nome}|${g.scritta}|${g.colore}|${g.simbolo}`;
    if (cache[chiave]) return cache[chiave];
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const x = cv.getContext("2d"), r = rng(chiave), col = /^#[0-9a-f]{6}$/i.test(g.colore) ? g.colore : "#ff2e46";
    x.translate(W / 2, H / 2); x.rotate(-.07);
    // nuvola di vernice dietro
    for (let k = 0; k < 260; k++) {
      const a = r() * Math.PI * 2, d = Math.pow(r(), .6) * W * .44;
      x.globalAlpha = .05 + r() * .12; x.fillStyle = r() < .7 ? col : "#ffffff";
      x.beginPath(); x.arc(Math.cos(a) * d, Math.sin(a) * d * .42, 1 + r() * 3.2, 0, Math.PI * 2); x.fill();
    }
    x.globalAlpha = 1;
    // simbolo grande a sinistra
    x.textAlign = "center"; x.textBaseline = "middle";
    x.font = `${Math.round(H * .5)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
    x.save(); x.rotate(-.12); x.shadowColor = col; x.shadowBlur = 18; x.fillText(String(g.simbolo || "★").slice(0, 4), -W * .34, -H * .02); x.restore();
    // scritta: su una o due righe, con contorno scuro, bagliore e colature
    const testo = String(g.scritta || g.nome || "").toUpperCase().slice(0, 20), maxW = W * .6, cx = W * .12;
    let righe = [testo], fs = Math.round(H * .3);
    const font = s => `${s}px "Bungee", Impact, sans-serif`;
    x.font = font(fs);
    if (x.measureText(testo).width > maxW && testo.includes(" ")) {
      const p = testo.split(" "), meta = Math.ceil(p.length / 2);
      righe = [p.slice(0, meta).join(" "), p.slice(meta).join(" ")];
    }
    while (fs > 18 && righe.some(t => (x.font = font(fs), x.measureText(t).width > maxW))) fs -= 2;
    x.font = font(fs);
    const alt = fs * 1.02, y0 = -(righe.length - 1) * alt / 2;
    righe.forEach((t, i) => {
      const y = y0 + i * alt;
      x.lineJoin = "round"; x.lineWidth = fs * .22; x.strokeStyle = "#0b0709"; x.strokeText(t, cx, y);
      const gr = x.createLinearGradient(0, y - fs / 2, 0, y + fs / 2); gr.addColorStop(0, chiaro(col, .55)); gr.addColorStop(.55, col); gr.addColorStop(1, col);
      x.shadowColor = col; x.shadowBlur = 16; x.fillStyle = gr; x.fillText(t, cx, y); x.shadowBlur = 0;
      x.lineWidth = Math.max(1.5, fs * .05); x.strokeStyle = "rgba(255,255,255,.55)"; x.strokeText(t, cx - 1, y - 1);
    });
    // colature
    x.strokeStyle = col; x.lineCap = "round";
    const fondo = y0 + (righe.length - 1) * alt + fs * .42, larg = Math.min(maxW, x.measureText(righe[righe.length - 1]).width);
    for (let k = 0; k < 7; k++) {
      const px = cx - larg / 2 + r() * larg, l = 10 + r() * H * .2;
      x.globalAlpha = .85; x.lineWidth = 2.5 + r() * 3.5;
      x.beginPath(); x.moveTo(px, fondo); x.lineTo(px, fondo + l); x.stroke();
      x.beginPath(); x.arc(px, fondo + l, x.lineWidth * .7, 0, Math.PI * 2); x.fillStyle = col; x.fill();
    }
    x.globalAlpha = 1;
    return (cache[chiave] = cv);
  }
  const urlCache = {};
  // immagine del graffito: quella caricata dall'admin (se c'è) oppure il disegno a bomboletta
  function url(id, sovr) {
    const g = sovr ? Object.assign({ id }, BASE[id], sovr) : info(id);
    if (g.immagine && firmate[g.immagine]) return firmate[g.immagine];
    const k = `${id}|${g.nome}|${g.scritta}|${g.colore}|${g.simbolo}`;
    return urlCache[k] || (urlCache[k] = tela(id, 512, 256, sovr).toDataURL());
  }
  // per il pavimento 3D serve un canvas: se c'è un'immagine la carico (servono i permessi CORS dello spazio privato)
  function telaPer(id) {
    const g = info(id);
    if (!g.immagine || !firmate[g.immagine]) return Promise.resolve(tela(id));
    return new Promise(ok => {
      const im = new Image(); im.crossOrigin = "anonymous";
      im.onload = () => { const W = 512, H = 256, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
        const x = cv.getContext("2d"), r = Math.min(W / im.width, H / im.height), w = im.width * r, h = im.height * r;
        x.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); ok(cv); };
      im.onerror = () => ok(tela(id));
      im.src = firmate[g.immagine];
    });
  }

  // ---------------- immagini nello spazio privato (bucket "carte", cartella graffiti/) ----------------
  const firmate = {};
  const sb = () => window.NOIVERSO_SUPABASE && window.NoiversoAccesso && window.NoiversoAccesso.sb;
  async function firma(percorsi) {
    const da = [...new Set(percorsi.filter(p => p && !firmate[p]))];
    if (!da.length || !sb()) return;
    try {
      const { data } = await sb().storage.from("carte").createSignedUrls(da, 7 * 24 * 3600);
      for (const x of data || []) if (x.signedUrl) firmate[x.path] = x.signedUrl;
    } catch (e) { /* resta il disegno */ }
  }
  async function caricaImmagine(id, file) {
    const bmp = await createImageBitmap(file);
    const r = Math.min(1, 640 / Math.max(bmp.width, bmp.height)), cv = document.createElement("canvas");
    cv.width = Math.round(bmp.width * r); cv.height = Math.round(bmp.height * r);
    cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height);
    const blob = await new Promise(ok => cv.toBlob(ok, "image/webp", .88));
    const percorso = `graffiti/${id}-${Date.now()}.webp`;
    const { error } = await sb().storage.from("carte").upload(percorso, blob, { contentType: "image/webp", cacheControl: "604800" });
    if (error) throw error;
    await firma([percorso]);
    return percorso;
  }

  // ---------------- ottenere graffiti ----------------
  function pesca() {
    const tot = ORDINE.reduce((s, id) => s + PESI[BASE[id].rarita], 0);
    let n = Math.random() * tot;
    for (const id of ORDINE) { n -= PESI[BASE[id].rarita]; if (n < 0) return id; }
    return ORDINE[0];
  }
  function dai(id) {
    const prima = copie(id);
    S.graffiti = Object.assign({}, S.graffiti, { [id]: prima + 1 });
    let extra = 0;
    if (prima >= LIV_MAX) { extra = MONETE_EXTRA; S.monete += extra; }
    if (S.squadre && S.squadre[S.attiva] && !scelto()) impostaSuSquadra(S.attiva, id);
    return { id, nuovo: prima === 0, liv: liv(id), extra };
  }
  function apriBombolette(n) {
    const esiti = Array.from({ length: n }, () => dai(pesca()));
    salva(); aggiornaTesta();
    mostraRivelazione(esiti);
    return esiti;
  }
  function mostraRivelazione(esiti) {
    const uno = esiti.length === 1;
    apriModale(`<div class="graffiti-rivela">
      <span class="codice-tag">${uno ? "Bomboletta" : `${esiti.length} bombolette`}</span>
      <div class="graffiti-usciti ${uno ? "uno" : ""}">${esiti.map((e, i) => { const g = info(e.id);
        return `<div class="graffito-uscito r-${g.rarita}" style="--c:${g.colore};--i:${i}">
          <img src="${url(e.id)}" alt="${esc(g.nome)}">
          <b>${esc(g.nome)}</b>
          <small>${e.nuovo ? "Nuovo!" : e.extra ? `Già al massimo: +${e.extra} monete` : `Sale al livello ${e.liv}!`}</small>
        </div>`; }).join("")}</div>
      <div class="azioni centro"><button class="btn primario" data-azione="chiudi">Grande!</button><button class="btn" data-azione="graffiti-collezione">Vedi i tuoi graffiti</button></div>
    </div>`);
    if (!ridotto) setTimeout(() => { const el = $(".graffiti-usciti"); if (el) { const [x, y] = FX.centro(el); FX.esplosione(x, y, { n: 60, forma: "coriandolo", colori: esiti.map(e => info(e.id).colore).concat("#ffffff"), velocita: 8, dimensione: 5 }); } }, 250);
  }
  function compra(n, el) {
    const costo = n === 5 ? PREZZO * 5 - 100 : PREZZO * n;
    if (!S.admin && S.monete < costo) { mostraAvviso("Non hai abbastanza monete."); return; }
    if (!S.admin) S.monete -= costo;
    apriBombolette(n);
    if (vista === "negozio" || vista === "sfida") setTimeout(disegna, 50);
  }
  // ogni bustina aperta ha una piccola probabilità di contenere anche una bomboletta
  function forseInBustina(tipo) {
    if (tipo === "benvenuto" || Math.random() >= PROB_IN_BUSTINA) return null;
    const e = dai(pesca()); salva();
    return e;   // la bomboletta si vede insieme alle carte, nell'apertura della bustina
  }
  // il primo graffito è un regalo
  function regaloIniziale() {
    if (S.admin || S.graffitiRegalo) return;
    S.graffitiRegalo = true;
    if (!posseduti().length) { dai("fiamma"); salva(); setTimeout(() => mostraAvviso(`Novità: i graffiti! Te ne regalo uno, «${info("fiamma").nome}»: è già nella tua squadra, lo cambi dalla pagina Squadre.`), 2200); }
  }

  // ---------------- in battaglia ----------------
  function mio() { const id = scelto(); return id ? { id, liv: liv(id) } : null; }
  function aCaso(l) { const id = ORDINE[Math.floor(Math.random() * ORDINE.length)]; return { id, liv: Math.max(1, Math.min(LIV_MAX, l)) }; }
  // graffito del nemico per i livelli contro il computer
  function nemico(L) {
    if (L.graffitoNemico !== undefined) return L.graffitoNemico;
    const i = LIVELLI_SFIDA.findIndex(x => x.id === L.id);
    return i >= 1 ? aCaso(i + 1) : null;
  }
  function htmlChip(g, lato) {
    if (!g) return "";
    const x = info(g.id);
    return `<span class="graffito-chip ${lato ? "nemico" : ""}" style="--c:${x.colore}" title="${esc(lato ? "Nemico: " + descriviNemico(g.id, g.liv) : descrivi(g.id, g.liv))}">${esc(x.simbolo)} ${esc(x.nome)} <small>Lv ${g.liv}</small></span>`;
  }
  // in battaglia: chi usa quale graffito e cosa fa, scritto in piccolo (per chi non se lo ricorda)
  function htmlBattaglia(Bt) {
    const righe = [];
    if (Bt.graffitiAnnullati) {
      const [x, y] = Bt.graffitiAnnullati;
      righe.push(`<div class="graffito-riga-b annullati" title="Si annullano: nessuno dei due ha effetto.">${htmlChip(x, 0)}${htmlChip(y, 1)}<small>Si annullano: nessuno dei due ha effetto.</small></div>`);
    } else {
      const [a, b] = [Bt.lati[0].graffito, Bt.lati[1].graffito];
      if (a) righe.push(`<div class="graffito-riga-b" title="${esc(descrivi(a.id, a.liv))}">${htmlChip(a, 0)}<small>${esc(descrivi(a.id, a.liv))}</small></div>`);
      if (b) righe.push(`<div class="graffito-riga-b" title="Nemico: ${esc(descriviNemico(b.id, b.liv))}">${htmlChip(b, 1)}<small>Nemico: ${esc(descriviNemico(b.id, b.liv))}</small></div>`);
    }
    return righe.length ? `<div class="graffiti-riga">${righe.join("")}</div>` : "";
  }
  function annunciaInBattaglia(Bt) {
    const [a, b] = [Bt.lati[0].graffito, Bt.lati[1].graffito];
    if (Bt.graffitiAnnullati) {
      const [x, y] = Bt.graffitiAnnullati;
      aggiungiRegistro({ testo: `I graffiti «${info(x.id).nome}» e «${info(y.id).nome}» si annullano: nessuno dei due ha effetto.`, avviso: true });
    } else {
      if (a) aggiungiRegistro({ testo: `Hai spruzzato «${info(a.id).nome}» (Lv ${a.liv}): ${descrivi(a.id, a.liv)}`, avviso: true });
      if (b) aggiungiRegistro({ testo: `${Bt.lati[1].nome} ha spruzzato «${info(b.id).nome}» (Lv ${b.liv}): ${descriviNemico(b.id, b.liv)}`, avviso: true });
    }
    if (arena && arena.mettiGraffito) {
      const g = Bt.graffitiAnnullati || [a, b], ar = arena;
      g.forEach((x, l) => { if (x) telaPer(x.id).then(t => { if (arena === ar && ar.mettiGraffito) ar.mettiGraffito(l, t, !!Bt.graffitiAnnullati); }); });
    }
  }

  // ---------------- pagina Sfida: il tuo graffito ----------------
  function htmlPannello() {
    if (S.admin && !posseduti().length) S.graffiti = Object.fromEntries(ORDINE.map(id => [id, LIV_MAX]));
    const id = scelto();
    if (!id) return `<div class="graffito-pannello vuoto"><div><b>Nessun graffito in ${esc(squadraAttiva().nome)}</b><span class="nota">Un graffito si spruzza sul campo e vale per tutta la partita. Sceglilo tu, o compralo nel negozio.</span></div>
      <button class="btn oro" data-fx="salto" data-azione="graffiti-collezione">${posseduti().length ? "Scegli" : "Vai al negozio"}</button></div>`;
    const g = info(id), l = liv(id);
    return `<div class="graffito-pannello" style="--c:${g.colore}">
      <img src="${url(id)}" alt="">
      <div class="graffito-info"><small>Graffito di ${esc(squadraAttiva().nome)}</small><b>${esc(g.nome)} <span class="graffito-liv">Lv ${l}</span></b><span class="nota">${esc(descrivi(id, l))}</span>
        <span class="nota piccola">Si annulla contro «${esc(nomeOpposto(id))}».</span></div>
      <div class="graffito-azioni"><button class="btn" data-fx="salto" data-azione="graffiti-collezione">Cambia</button><button class="btn piccolo" data-fx="salto" data-azione="vai-negozio" data-scheda="battaglia">Negozio</button></div>
    </div>`;
  }
  function htmlCollezione() {
    const i = perSquadra ?? S.attiva, q = S.squadre[i], sel = graffitoDi(i);
    return `<div class="graffiti-modale"><h2>Graffito per ${esc(q.nome)}</h2>
      <p class="nota">Lo spruzzi sul campo ogni volta che giochi con questa squadra. Ogni copia in più alza il livello (massimo ${LIV_MAX}). I graffiti della stessa coppia si annullano a vicenda. Quelli che non hai li trovi nel negozio.</p>
      <div class="graffiti-griglia">${ORDINE.map(id => { const g = info(id), c = copie(id), l = liv(id), usato = sel === id;
        return c ? `<button type="button" class="graffito-carta r-${g.rarita} ${usato ? "sel" : ""}" style="--c:${g.colore}" data-scegli-graffito="${id}">
            <img src="${url(id)}" alt=""><b>${esc(g.nome)}</b><span class="graffito-liv">Lv ${l}${l < LIV_MAX ? ` · ${c}/${LIV_MAX}` : " · max"}</span>
            <small>${esc(descrivi(id, l))}</small>${usato ? `<span class="graffito-inuso">✓ In questa squadra</span>` : ""}</button>`
          : `<div class="graffito-carta bloccato r-${g.rarita}"><div class="graffito-ombra">?</div><b>???</b><span class="graffito-liv">${RARITA[g.rarita] ? RARITA[g.rarita].nome : g.rarita}</span><small>Ancora da trovare</small></div>`; }).join("")}</div>
      <div class="azioni centro"><button class="btn" data-scegli-graffito="">Nessun graffito</button><button class="btn oro" data-fx="salto" data-azione="vai-negozio" data-scheda="battaglia">Compra graffiti</button></div>
    </div>`;
  }
  function apriCollezione(i) { perSquadra = i ?? S.attiva; apriModale(htmlCollezione()); }
  function scegli(id) {
    const i = perSquadra ?? S.attiva;
    impostaSuSquadra(i, id || null); salva();
    if (!$("#modale").hidden) chiudiModale();
    mostraAvviso(id ? `«${info(id).nome}» assegnato a ${S.squadre[i].nome}.` : `${S.squadre[i].nome} gioca senza graffito.`);
    if (vista === "sfida" || vista === "squadra") disegna();
  }
  // riquadro nella pagina Squadre
  function htmlSquadra() {
    const id = scelto();
    if (!id) return `<div class="graffito-squadra vuoto"><span><b>Graffito</b> <span class="nota">nessuno: ${posseduti().length ? "sceglilo per questa squadra" : "compralo nel negozio"}</span></span>
      <button class="btn piccolo" data-fx="salto" data-azione="${posseduti().length ? "graffiti-collezione" : "vai-negozio"}">${posseduti().length ? "Scegli" : "Negozio"}</button></div>`;
    const g = info(id), l = liv(id);
    return `<div class="graffito-squadra" style="--c:${g.colore}"><img src="${url(id)}" alt="">
      <span><b>${esc(g.nome)}</b> <span class="graffito-liv">Lv ${l}</span><br><span class="nota">${esc(descrivi(id, l))}</span></span>
      <button class="btn piccolo" data-fx="salto" data-azione="graffiti-collezione">Cambia</button></div>`;
  }
  // negozio: ogni graffito si compra singolarmente; ogni copia in più alza il livello
  function compraUno(id, el) {
    const g = info(id), p = PREZZI[g.rarita];
    if (!p) return;
    if (copie(id) >= LIV_MAX && !S.admin) { mostraAvviso("Questo graffito è già al livello massimo."); return; }
    if (!S.admin && S.monete < p) { mostraAvviso("Non hai abbastanza monete."); return; }
    if (!S.admin) S.monete -= p;
    const e = dai(id); salva(); aggiornaTesta();
    if (el) { const [x, y] = FX.centro(el); FX.esplosione(x, y, { n: 40, forma: "coriandolo", colori: [g.colore, "#ffffff"], velocita: 7, dimensione: 5 }); }
    mostraAvviso(e.nuovo ? `Hai comprato «${g.nome}»! Assegnalo a una squadra nella pagina Squadre.` : `«${g.nome}» sale al livello ${e.liv}.`);
    disegna();
  }

  // ---------------- negozio ----------------
  function htmlNegozio() {
    const tutti = ORDINE.slice(0, 3);
    return `<div class="titolo-riga piccola"><h3>Graffiti</h3><p class="nota">Si spruzzano sul campo e valgono per tutta la battaglia. Ogni copia in più alza il livello (massimo ${LIV_MAX}). Poi li assegni alle tue squadre.</p></div>
      <div class="vetrina graffiti-vetrina">${ORDINE.map(id => { const g = info(id), c = copie(id), l = liv(id), p = PREZZI[g.rarita], max = c >= LIV_MAX;
        return `<div class="prodotto prodotto-graffito r-${g.rarita}" style="--c:${g.colore}">
          <img src="${url(id)}" alt="" class="graffito-vetrina-img">
          <b>${esc(g.nome)}</b>
          <span class="nota">${esc(descrivi(id, Math.min(LIV_MAX, l + (max ? 0 : 1))))}</span>
          <span class="ne-hai">${c ? `Lv ${l}` : RARITA[g.rarita] ? RARITA[g.rarita].nome : g.rarita}</span>
          <div class="prodotto-prezzi">${max && !S.admin ? `<span class="nota">Al massimo</span>` : `<button class="btn primario" data-fx="monete" data-compra-graffito="${id}" ${S.admin || S.monete >= p ? "" : "disabled"}>${c ? "Lv " + (l + 1) : "Compra"} · ${p} <i class="moneta-ico"></i></button>`}</div>
        </div>`; }).join("")}
      <div class="prodotto" style="--c:#ff5a2e">
        <div class="bomboletta-ico">${tutti.map(id => `<img src="${url(id)}" alt="">`).join("")}</div>
        <b>Bomboletta a sorpresa</b><span class="nota">Un graffito a caso, costa meno: comune 70%, raro 25%, epico 5%.</span>
        <div class="prodotto-prezzi"><button class="btn primario" data-fx="monete" data-bomboletta="1" ${S.admin || S.monete >= PREZZO ? "" : "disabled"}>${PREZZO} <i class="moneta-ico"></i></button>
          <button class="btn" data-fx="monete" data-bomboletta="5" ${S.admin || S.monete >= PREZZO * 5 - 100 ? "" : "disabled"}>×5 · ${PREZZO * 5 - 100}</button></div>
      </div></div>`;
  }

  // ---------------- admin: nomi, scritte, colori, simboli e immagini ----------------
  // Le modifiche restano una BOZZA nel salvataggio admin (le vedi solo tu) finché non premi «Pubblica per tutti».
  // caricato: ho letto davvero quelli pubblicati (finché non lo so, l'editor non si apre e non si pubblica niente)
  let caricato = false, erroreCarica = false;
  async function carica() {
    if (Archivio.modo !== "cloud" || !Archivio.db) { caricato = true; return; }
    try { const snap = await Archivio.db.doc("config/graffiti").get(); personali = snap && snap.exists ? copiaLibera(snap.data()) || {} : {}; caricato = true; erroreCarica = false; }
    catch (e) { erroreCarica = true; }
    await firma(Object.values(personali).map(x => x && x.immagine));
    // le pagine già disegnate con i nomi di partenza si aggiornano con quelli veri
    if (!B && ["admin", "sfida", "squadra", "negozio"].includes(vista) && $("#modale").hidden) disegna();
  }
  const CAMPI = ["nome", "scritta", "colore", "simbolo", "immagine"];
  const pubblicato = id => Object.assign({}, BASE[id], personali[id] || {});
  const bozza = () => S.graffitiBozza || null;
  const inBozza = id => Object.assign({}, pubblicato(id), (bozza() || {})[id] || {});
  const diverso = id => CAMPI.some(k => (inBozza(id)[k] || "") !== (pubblicato(id)[k] || ""));
  let timerBozza = null;
  function htmlAdmin() {
    if (!caricato) { setTimeout(() => carica(), 0); return `<h3>Graffiti</h3><p class="nota">${erroreCarica ? "Non riesco a leggere i graffiti pubblicati: riprovo…" : "Carico i graffiti pubblicati…"}</p>`; }
    const modifiche = ORDINE.filter(diverso).length;
    firma(ORDINE.map(id => inBozza(id).immagine)).then(() => { for (const id of ORDINE) { const im = document.querySelector(`.graffito-admin[data-id="${id}"] .graffito-anteprima`); if (im) im.src = url(id, inBozza(id)); } });
    return `<h3>Graffiti</h3>
      <p class="nota">Qui decidi nome, scritta, colore e simbolo di ogni graffito, oppure un'immagine al posto del disegno: mettici le vostre battute! L'effetto in battaglia resta quello scritto sotto, così il gioco rimane bilanciato.</p>
      <p class="stato-bozza ${modifiche ? "attiva" : ""}" id="stato-bozza">${modifiche ? `<b>Bozza:</b> ${modifiche} ${modifiche === 1 ? "graffito modificato" : "graffiti modificati"}. La vedi solo tu finché non pubblichi.` : "Nessuna modifica in sospeso: tutti vedono quello che vedi qui."}</p>
      <form id="form-graffiti" class="form-graffiti" autocomplete="off">${ORDINE.map(id => { const g = inBozza(id);
        return `<fieldset class="graffito-admin ${diverso(id) ? "modificato" : ""}" data-id="${id}">
          <div class="graffito-anteprima-box"><img src="${url(id, g)}" alt="" class="graffito-anteprima">${diverso(id) ? `<span class="chip">bozza</span>` : ""}</div>
          <div class="campi-graffito">
            <label>Nome <input name="${id}.nome" maxlength="24" value="${esc(g.nome)}"></label>
            <label>Scritta sul muro <input name="${id}.scritta" maxlength="20" value="${esc(g.scritta)}" ${g.immagine ? "disabled" : ""}></label>
            <div class="campi-2">
              <label>Colore <input type="color" name="${id}.colore" value="${esc(g.colore)}"></label>
              <label>Simbolo <span class="emoji-campo"><input type="hidden" name="${id}.simbolo" value="${esc(g.simbolo)}"><button type="button" class="btn emoji-btn" data-emoji-per="${id}" ${g.immagine ? "disabled" : ""}><span>${esc(g.simbolo)}</span> Scegli</button></span></label>
            </div>
            <input type="hidden" name="${id}.immagine" value="${esc(g.immagine || "")}">
            <div class="graffito-img-azioni">${window.NOIVERSO_SUPABASE ? `<label class="btn piccolo">${g.immagine ? "Cambia immagine…" : "Usa un'immagine al posto del disegno…"}<input type="file" accept="image/*" data-immagine-per="${id}" hidden></label>${g.immagine ? `<button type="button" class="btn piccolo" data-admin="graffito-disegno:${id}">Torna al disegno</button>` : ""}` : ""}</div>
            <small class="nota">${RARITA[g.rarita] ? RARITA[g.rarita].nome : g.rarita} · ${esc(descrivi(id, 1))}</small>
          </div></fieldset>`; }).join("")}
        <div class="azioni">
          <button class="btn primario" type="submit" ${modifiche ? "" : "disabled"}>Pubblica per tutti</button>
          ${modifiche ? `<button class="btn" type="button" data-admin="graffiti-scarta">Scarta la bozza</button>` : ""}
          <button class="btn" type="button" data-admin="graffiti-reset">Torna ai nomi di partenza</button>
        </div>
      </form>`;
  }
  function leggiForm() {
    const f = new FormData($("#form-graffiti")), b = {};
    for (const id of ORDINE) { const v = {}; for (const k of CAMPI) v[k] = String(f.get(`${id}.${k}`) ?? inBozza(id)[k] ?? "").slice(0, k === "nome" ? 24 : k === "scritta" ? 20 : 200); b[id] = v; }
    return b;
  }
  function salvaBozza(tutti) {
    const b = {};
    for (const id of ORDINE) { const v = tutti[id] || {}, p = pubblicato(id); if (CAMPI.some(k => (v[k] || "") !== (p[k] || ""))) b[id] = v; }
    S.graffitiBozza = b;
    clearTimeout(timerBozza); timerBozza = setTimeout(() => salva(), 500);
    const n = ORDINE.filter(diverso).length, st = $("#stato-bozza");
    if (st) { st.className = `stato-bozza ${n ? "attiva" : ""}`; st.innerHTML = n ? `<b>Bozza:</b> ${n} ${n === 1 ? "graffito modificato" : "graffiti modificati"}. La vedi solo tu finché non pubblichi.` : "Nessuna modifica in sospeso."; }
    const pub = $('#form-graffiti button[type=submit]'); if (pub) pub.disabled = !n;
  }
  function anteprimaAdmin(input) {
    const fs = input.closest(".graffito-admin"); if (!fs || !$("#form-graffiti")) return;
    const b = leggiForm(); salvaBozza(b);
    const id = fs.dataset.id;
    fs.querySelector(".graffito-anteprima").src = url(id, b[id]);
    fs.classList.toggle("modificato", diverso(id));
    const box = fs.querySelector(".graffito-anteprima-box"), chip = box && box.querySelector(".chip");
    if (box && diverso(id) && !chip) box.insertAdjacentHTML("beforeend", `<span class="chip">bozza</span>`);
    if (chip && !diverso(id)) chip.remove();
  }
  function ridisegnaAdmin() { const box = $("#admin-graffiti"); if (box) box.innerHTML = htmlAdmin(); }
  async function pubblica() {
    if (!caricato) { mostraAvviso("Aspetta un attimo: sto ancora caricando i graffiti pubblicati."); return; }
    const nuovi = {};
    for (const id of ORDINE) { const v = inBozza(id), d = {}; for (const k of CAMPI) if (v[k] && v[k] !== BASE[id][k]) d[k] = v[k]; if (Object.keys(d).length) nuovi[id] = d; }
    try { await Archivio.db.doc("config/graffiti").set(nuovi); personali = nuovi; delete S.graffitiBozza; salva(); mostraAvviso("Graffiti pubblicati: ora li vedono tutti."); }
    catch (e) { mostraAvviso("Non sono riuscito a pubblicare i graffiti."); }
    ridisegnaAdmin();
  }
  function azioneAdmin(cosa, el) {
    const [az, id] = cosa.split(":");
    if (az === "graffiti-scarta") { delete S.graffitiBozza; salva(); ridisegnaAdmin(); mostraAvviso("Bozza scartata."); }
    if (az === "graffiti-reset") { if (el.dataset.conferma !== "1") { el.dataset.conferma = "1"; el.textContent = "Sicuro? Tocca di nuovo"; return; }
      S.graffitiBozza = Object.fromEntries(ORDINE.map(i => [i, Object.assign({}, BASE[i], { immagine: "" })])); salva(); ridisegnaAdmin(); mostraAvviso("Nomi di partenza messi nella bozza: pubblica per renderli effettivi."); }
    if (az === "graffito-disegno") { const b = leggiForm(); b[id] = Object.assign({}, b[id], { immagine: "" }); salvaBozza(b); ridisegnaAdmin(); }
  }
  async function immagineScelta(input) {
    const id = input.dataset.immaginePer, file = input.files && input.files[0]; if (!file) return;
    const fs = input.closest(".graffito-admin"); if (fs) fs.classList.add("carico");
    try {
      const percorso = await caricaImmagine(id, file);
      const b = Object.assign({}, leggiForm()); b[id] = Object.assign({}, b[id], { immagine: percorso });
      salvaBozza(b); ridisegnaAdmin(); mostraAvviso("Immagine caricata nella bozza.");
    } catch (e) { mostraAvviso("Non sono riuscito a caricare l'immagine."); if (fs) fs.classList.remove("carico"); }
  }

  // ---------------- scelta dell'emoji: centinaia, per categoria, con la ricerca in italiano ----------------
  let emojiDati = null, emojiPer = null, emojiGruppo = 0;
  const RECENTI = "noiverso-emoji-recenti";
  const recenti = () => { try { return JSON.parse(localStorage.getItem(RECENTI)) || []; } catch (e) { return []; } };
  async function apriEmoji(id) {
    emojiPer = id;
    apriModale(`<div class="emoji-scelta"><h2>Scegli il simbolo</h2><p class="nota">Carico le emoji…</p></div>`);
    if (!emojiDati) { try { emojiDati = await (await fetch("emoji-it.json")).json(); } catch (e) { $("#modale-corpo").innerHTML = `<div class="emoji-scelta"><h2>Scegli il simbolo</h2><p class="errore">Non riesco a caricare le emoji.</p></div>`; return; } }
    disegnaEmoji("");
  }
  function disegnaEmoji(cerca) {
    const corpo = $("#modale-corpo"); if (!corpo || !emojiDati) return;
    const q = cerca.trim().toLowerCase();
    let lista;
    if (q) { lista = []; for (const g of emojiDati.gruppi) for (const [e, n] of g.e) if (n.includes(q)) { lista.push([e, n]); if (lista.length >= 300) break; } }
    else lista = emojiDati.gruppi[emojiGruppo].e;
    const rec = recenti();
    const primaVolta = !corpo.querySelector(".emoji-scelta");
    if (primaVolta || !corpo.querySelector("#emoji-cerca") || corpo.querySelector(".emoji-scelta").dataset.pronto !== "1") {
      corpo.innerHTML = `<div class="emoji-scelta" data-pronto="1">
        <h2>Scegli il simbolo</h2>
        <input id="emoji-cerca" class="emoji-cerca" placeholder="Cerca: pizza, fuoco, corona, gatto…" autocomplete="off" value="${esc(cerca)}">
        <div class="emoji-schede"></div>
        <div class="emoji-griglia"></div>
        <p class="nota piccola">${emojiDati.gruppi.reduce((s, g) => s + g.e.length, 0)} emoji · nomi e categorie da ${esc(emojiDati.fonte)}</p>
      </div>`;
      corpo.querySelector("#emoji-cerca").addEventListener("input", ev => disegnaEmoji(ev.target.value));
      corpo.querySelector(".emoji-scelta").addEventListener("click", ev => {
        const b = ev.target.closest("[data-emoji]"), t = ev.target.closest("[data-emoji-gruppo]");
        if (t) { emojiGruppo = +t.dataset.emojiGruppo; corpo.querySelector("#emoji-cerca").value = ""; disegnaEmoji(""); }
        if (b) sceltaEmoji(b.dataset.emoji);
      });
    }
    corpo.querySelector(".emoji-schede").innerHTML = (rec.length ? `<span class="emoji-recenti">${rec.map(e => `<button type="button" data-emoji="${e}" title="Usata di recente">${e}</button>`).join("")}</span>` : "")
      + emojiDati.gruppi.map((g, i) => `<button type="button" class="emoji-scheda ${!q && i === emojiGruppo ? "sel" : ""}" data-emoji-gruppo="${i}" title="${esc(g.nome)}">${g.icona}</button>`).join("");
    corpo.querySelector(".emoji-griglia").innerHTML = lista.length ? lista.map(([e, n]) => `<button type="button" data-emoji="${e}" title="${esc(n.split(" ").slice(0, 4).join(" "))}">${e}</button>`).join("") : `<p class="nota">Nessuna emoji trovata. Prova con un'altra parola.</p>`;
  }
  function sceltaEmoji(e) {
    const id = emojiPer, campo = document.querySelector(`#form-graffiti [name="${id}.simbolo"]`);
    try { localStorage.setItem(RECENTI, JSON.stringify([e, ...recenti().filter(x => x !== e)].slice(0, 16))); } catch (er) {}
    chiudiModale();
    if (!campo) return;
    campo.value = e;
    const bt = document.querySelector(`[data-emoji-per="${id}"] span`); if (bt) bt.textContent = e;
    anteprimaAdmin(campo);
  }

  // la bomboletta trovata in una bustina, da girare come una carta
  function htmlInBustina(e) {
    const g = info(e.id);
    return `<div class="bomboletta-faccia" style="--c:${g.colore}"><img src="${url(e.id)}" alt=""><b>${esc(g.nome)}</b><small>${e.nuovo ? "Graffito nuovo!" : e.extra ? `Già al massimo: +${e.extra} monete` : `Graffito · sale al livello ${e.liv}`}</small><span class="nota">${esc(descrivi(e.id, e.liv))}</span></div>`;
  }
  return { htmlInBustina, pesca, info, liv, copie, posseduti, scelto, descrivi, url, tela, mio, nemico, aCaso, htmlChip, htmlBattaglia, annunciaInBattaglia, htmlPannello, apriCollezione, scegli, compra, apriBombolette, forseInBustina, regaloIniziale, htmlNegozio, htmlSquadra, compraUno, carica, htmlAdmin, anteprimaAdmin, pubblica, azioneAdmin, immagineScelta, apriEmoji, dai, ORDINE };
})();
