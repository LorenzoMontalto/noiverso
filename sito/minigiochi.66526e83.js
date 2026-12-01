// ============================================================
//  MINIGIOCHI (dic 2026): 6 giochi veloci per qualche moneta e un po' di XP.
//  Ogni gioco ha alcune partite "premiate" al giorno; finite quelle si può giocare per divertimento, senza premio.
//  La partita premiata si conta quando INIZIA (chiudere a metà non la restituisce: niente "riprova finché va bene").
//  Conto delle monete (valori base, poi × PIU_MONETE come gli altri premi): con premi tutti presi e un risultato medio
//  slot ~5 × 20, ruota ~100, memory 2 × 35, più o meno 2 × 30, acchiappa 2 × 45, chi è 2 × 40 ≈ 500 monete base al
//  giorno (≈ 750 con 1,5): circa un sesto di quello che dà un'ora di gioco normale (vedi controlli/economia.js).
// ============================================================
const Minigiochi = (() => {
  const GIOCHI = [
    { id: "slot", ico: "🎰", nome: "Slot del Noiverso", desc: "Tira la leva: tre simboli uguali e vinci", premi: 5, unita: "giri" },
    { id: "ruota", ico: "🎡", nome: "Ruota della fortuna", desc: "Un giro al giorno: monete, XP o una bustina", premi: 1, unita: "giro" },
    { id: "memory", ico: "🧠", nome: "Memory", desc: "Trova le 8 coppie con meno mosse possibile", premi: 2, unita: "partite" },
    { id: "piuomeno", ico: "⚖️", nome: "Più o meno", desc: "La prossima carta ha più o meno PV? Incassa quando vuoi", premi: 2, unita: "partite" },
    { id: "acchiappa", ico: "👆", nome: "Acchiappa la carta", desc: "Tocca le carte che spuntano, evita le bombe: 20 secondi", premi: 2, unita: "partite" },
    { id: "chi", ico: "❓", nome: "Chi è?", desc: "Riconosci la carta da un pezzetto della foto", premi: 2, unita: "partite" },
  ];
  const PER_ID_G = Object.fromEntries(GIOCHI.map(g => [g.id, g]));
  const XP_PASS = 50, PUNTI_LIV = 5;   // ogni partita premiata: 10 XP del pass (ridotti come gli altri) e 5 punti livello

  const giorno = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  function stato() {
    if (!S.mini || typeof S.mini !== "object") S.mini = { g: "", n: {}, rec: {} };
    if (S.mini.g !== giorno()) S.mini = { g: giorno(), n: {}, rec: S.mini.rec || {} };
    S.mini.rec = S.mini.rec || {};
    return S.mini;
  }
  const quante = (g, r) => r === 1 ? ({ giri: "giro", giro: "giro", partite: "partita" })[g.unita] : g.unita;
  const rimasti = id => Math.max(0, PER_ID_G[id].premi - (stato().n[id] || 0));
  const rimastiTot = () => GIOCHI.reduce((n, g) => n + rimasti(g.id), 0);
  // una partita premiata comincia: si conta subito
  function inizia(id) { const st = stato(); if (rimasti(id) <= 0) return false; st.n = Object.assign({}, st.n, { [id]: (st.n[id] || 0) + 1 }); salva(); return true; }
  // il premio di una partita premiata (monete base → × PIU_MONETE, come tutti gli altri premi del gioco)
  function paga(base, extra = {}) {
    const m = piuMonete(base);
    if (!S.admin) S.monete += m;
    aggiungiXP(ridXP(XP_PASS)); try { Livello.guadagna(PUNTI_LIV); } catch (e) {}
    if (extra.bustina) S.inventario[extra.bustina] = (S.inventario[extra.bustina] || 0) + 1;
    salva(); aggiornaTesta();
    return m;
  }
  const record = (id, v, meglioAlto = true) => { const r = stato().rec; const vec = r[id]; const nuovo = vec === undefined || (meglioAlto ? v > vec : v < vec); if (nuovo) r[id] = v; return nuovo; };
  const mescola = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // le carte da usare: solo le tue (le foto delle carte che non hai restano un segreto)
  const mie = () => possedute().filter(c => c.rarita !== "jolly");
  const scoppio = (el, colori = ["#f2c14e", "#ffffff", "#ff2e46"], n = 40) => { if (!el) return; const [x, y] = FX.centro(el); FX.esplosione(x, y, { n, forma: "stella", colori, velocita: 7, dimensione: 6, gravita: .1 }); };
  const suono = (f, ...a) => { try { Suoni[f](...a); } catch (e) {} };

  // ---------------- la pagina dei minigiochi (in Gioca) ----------------
  function html() {
    stato();
    const tot = rimastiTot(), max = GIOCHI.reduce((n, g) => n + g.premi, 0);
    return `<section class="mini-pagina">
      <div class="mini-testa"><div class="mini-luci" aria-hidden="true">${"<i></i>".repeat(18)}</div>
        <span class="mini-ico" aria-hidden="true">🕹️</span><div><h2>Minigiochi</h2><p>${tot ? `Premi rimasti oggi: <b>${tot}</b> su ${max}` : "Premi di oggi presi tutti: puoi giocare per divertimento, domani si ricomincia"}</p></div></div>
      <div class="mini-griglia">${GIOCHI.map(g => { const r = rimasti(g.id), rec = stato().rec[g.id];
        return `<button class="mini-tessera mt-${g.id}" data-fx="spinta" data-mini-apri="${g.id}">
          <span class="mt-ico" aria-hidden="true">${g.ico}</span><b>${esc(g.nome)}</b><small>${esc(g.desc)}</small>
          <em class="${r ? "" : "finiti"}">${r ? `${r} ${quante(g, r)} con premio` : g.id === "ruota" ? "Torna domani" : "Per divertimento"}</em>
          ${rec !== undefined ? `<span class="mt-rec">Record: ${testoRecord(g.id, rec)}</span>` : ""}${r ? `<span class="badge">${r}</span>` : ""}</button>`; }).join("")}</div>
      <p class="nota mini-nota">Ogni partita con premio dà monete, 10 XP del pass e 5 punti livello. La partita con premio si conta quando la inizi.</p>
    </section>`;
  }
  const testoRecord = (id, v) => id === "memory" ? `${v} mosse` : id === "piuomeno" ? `${v} di fila` : id === "acchiappa" ? `${v} punti` : id === "chi" ? `${v}/5` : id === "slot" ? `${v} monete` : `${v}`;
  const banner = () => { stato(); const r = rimastiTot();
    return `<button class="mini-banner" data-fx="spinta" data-vista="minigiochi"><span class="mb-luci" aria-hidden="true">${"<i></i>".repeat(16)}</span>
      <span class="mb-icone" aria-hidden="true">🎰🎡🧠</span><span class="mb-testo"><b>Minigiochi</b><small>6 giochi veloci per monete e XP${r ? ` · ${r} premi da prendere oggi` : " · premi di oggi presi"}</small></span>
      <span class="mb-vai">Gioca ›</span>${r ? `<span class="badge">${r}</span>` : ""}</button>`; };

  // ---------------- finestra comune ----------------
  function finestra(id, corpo) {
    const g = PER_ID_G[id], r = rimasti(id);
    apriModale(`<div class="mini-gioco mg-${id}"><div class="mg-testa"><span>${g.ico}</span><div><h2>${esc(g.nome)}</h2><small class="mg-premi">${r ? `${r} ${quante(g, r)} con premio oggi` : id === "ruota" ? "Il giro di oggi l'hai fatto" : "Per divertimento: i premi di oggi li hai già presi"}</small></div></div>${corpo}</div>`, { tipo: "mini" });
  }
  const aggiornaPremi = id => { const el = $(".mg-premi"), g = PER_ID_G[id], r = rimasti(id); if (el) el.textContent = r ? `${r} ${quante(g, r)} con premio oggi` : "Per divertimento: i premi di oggi li hai già presi"; };
  // il riquadro finale con il premio e «Gioca ancora»
  function fine(id, titolo, premiata, base, sotto = "", extra = {}) {
    const box = $(".mg-fine"); if (!box) return;
    let premio = "";
    if (premiata) { const m = paga(base, extra); premio = `<p class="mg-premio">+${m} 🪙 · +${ridXP(XP_PASS)} XP${extra.bustina ? ` · +1 ${TIPI_BUSTINA[extra.bustina].nome}` : ""}</p>`; suono("effetto", "energia"); }
    else premio = `<p class="nota">Partita per divertimento: niente premio.</p>`;
    box.innerHTML = `<b>${titolo}</b>${sotto ? `<small>${sotto}</small>` : ""}${premio}<div class="azioni centro"><button class="btn" data-mini-esci>Tutti i minigiochi</button>${id === "ruota" ? "" : `<button class="btn primario" data-fx="spinta" data-mini-apri="${id}">Gioca ancora</button>`}</div>`;
    box.hidden = false; box.classList.remove("entra"); void box.offsetWidth; box.classList.add("entra");
    if (premiata) scoppio(box.querySelector(".mg-premio"));
  }

  // ================= 1. SLOT =================
  // 3 rulli indipendenti; ogni simbolo ha il suo peso. Tre uguali: 50-300 monete base; due uguali 25; niente 10.
  // Media di un giro: circa 20 monete base (le tre uguali escono circa 1 volta su 19, le due uguali 1 su 2).
  const SIMBOLI = [["🃏", 30, 50], ["🍀", 25, 60], ["🔔", 20, 70], ["⭐", 13, 100], ["7️⃣", 8, 150], ["💎", 4, 300]];
  const pescaSimbolo = () => { let x = Math.random() * 100; for (const s of SIMBOLI) { x -= s[1]; if (x < 0) return s; } return SIMBOLI[0]; };
  const ALTEZZA = 84;
  function apriSlot() {
    finestra("slot", `<div class="slot-macchina"><div class="slot-luci" aria-hidden="true">${"<i></i>".repeat(12)}</div>
      <div class="slot-rulli">${[0, 1, 2].map(i => `<div class="slot-rullo"><div class="slot-striscia" data-rullo="${i}"><span>${SIMBOLI[(i * 2) % 6][0]}</span></div></div>`).join("")}<i class="slot-linea"></i></div>
      <button class="slot-leva" data-mini-slot aria-label="Tira la leva"><i></i></button></div>
      <button class="btn oro grande slot-gira" data-mini-slot>Tira la leva</button>
      <table class="slot-tabella">${SIMBOLI.slice().reverse().map(s => `<tr><td>${s[0]}${s[0]}${s[0]}</td><td>${piuMonete(s[2])} 🪙</td></tr>`).join("")}<tr><td>2 uguali</td><td>${piuMonete(25)} 🪙</td></tr><tr><td>Niente</td><td>${piuMonete(10)} 🪙</td></tr></table>
      <div class="mg-fine slot-esito" hidden></div>`);
  }
  let slotGira = false;
  async function giraSlot() {
    if (slotGira) return; slotGira = true;
    const premiata = inizia("slot"); aggiornaPremi("slot");
    const box = $(".mg-fine"); if (box) box.hidden = true;
    const leva = $(".slot-leva"); if (leva) { leva.classList.remove("tira"); void leva.offsetWidth; leva.classList.add("tira"); }
    $$(".slot-gira, .slot-leva").forEach(b => b.disabled = true);
    const usciti = [pescaSimbolo(), pescaSimbolo(), pescaSimbolo()];
    suono("carica", 1900, 2);
    $$(".slot-striscia").forEach((st, i) => {
      const n = 18 + i * 7, lista = Array.from({ length: n }, () => SIMBOLI[Math.floor(Math.random() * 6)][0]);
      lista.push(usciti[i][0]);
      st.style.transition = "none"; st.style.transform = "translateY(0)";
      st.innerHTML = lista.map(s => `<span>${s}</span>`).join("");
      void st.offsetWidth;
      st.style.transition = `transform ${1.1 + i * .45}s cubic-bezier(.15, .7, .25, 1.04)`;
      st.style.transform = `translateY(-${n * ALTEZZA}px)`;
      setTimeout(() => suono("tocco", true), (1.1 + i * .45) * 1000);
    });
    await attesa(2100);
    const [a, b, c] = usciti, tre = a === b && b === c, due = !tre && (a === b || b === c || a === c);
    const base = tre ? a[2] : due ? 25 : 10;
    if (tre) { $(".slot-macchina").classList.add("vinto"); suono("gira", base >= 150 ? "leggendaria" : "epica"); scoppio($(".slot-rulli"), ["#f2c14e", "#fff3c4", "#ff2e46"], 80); setTimeout(() => { const m = $(".slot-macchina"); if (m) m.classList.remove("vinto"); }, 2000); }
    if (premiata) record("slot", piuMonete(base));
    fine("slot", tre ? `${a[0]}${a[0]}${a[0]} Tris!` : due ? "Due uguali!" : "Niente stavolta", premiata, base);
    $$(".slot-gira, .slot-leva").forEach(b => b.disabled = false);
    slotGira = false;
  }

  // ================= 2. RUOTA =================
  // 8 spicchi con pesi diversi: media circa 100 monete base. Un giro al giorno.
  const SPICCHI = [
    { t: "50", m: 50, p: 25, c: "#3a6ad8" }, { t: "150", m: 150, p: 14, c: "#d8283e" }, { t: "80", m: 80, p: 20, c: "#28a050" }, { t: "500", m: 500, p: 2, c: "#e8b44a", top: true },
    { t: "100", m: 100, p: 18, c: "#8a4ad8" }, { t: "XP", m: 40, xp: true, p: 8, c: "#16a6b6" }, { t: "250", m: 250, p: 8, c: "#e86a2a" }, { t: "🎴", m: 40, bustina: "normale", p: 5, c: "#c8288a" },
  ];
  let ruotaAngolo = 0, ruotaGira = false;
  function svgRuota() {
    const n = SPICCHI.length, R = 150, a = 2 * Math.PI / n;
    return `<svg viewBox="-160 -160 320 320" class="ruota-svg">${SPICCHI.map((s, i) => {
      const a0 = -Math.PI / 2 + i * a - a / 2, a1 = a0 + a, x0 = Math.cos(a0) * R, y0 = Math.sin(a0) * R, x1 = Math.cos(a1) * R, y1 = Math.sin(a1) * R, am = (a0 + a1) / 2;
      return `<path d="M0,0 L${x0.toFixed(1)},${y0.toFixed(1)} A${R},${R} 0 0 1 ${x1.toFixed(1)},${y1.toFixed(1)}Z" fill="${s.c}" stroke="#fff3" stroke-width="2"/>
        <text x="${(Math.cos(am) * R * .66).toFixed(1)}" y="${(Math.sin(am) * R * .66).toFixed(1)}" transform="rotate(${(am * 180 / Math.PI + 90).toFixed(1)} ${(Math.cos(am) * R * .66).toFixed(1)} ${(Math.sin(am) * R * .66).toFixed(1)})" text-anchor="middle" dominant-baseline="middle" class="${s.top ? "top" : ""}">${s.t}</text>`; }).join("")}
      <circle r="${R}" fill="none" stroke="#f2c14e" stroke-width="8"/>${Array.from({ length: 16 }, (_, k) => `<circle cx="${(Math.cos(k * Math.PI / 8) * R).toFixed(1)}" cy="${(Math.sin(k * Math.PI / 8) * R).toFixed(1)}" r="4.5" fill="#fff6d0"/>`).join("")}
      <circle r="26" fill="#1a1020" stroke="#f2c14e" stroke-width="5"/><text y="2" text-anchor="middle" dominant-baseline="middle" class="centro">★</text></svg>`;
  }
  function apriRuota() {
    const r = rimasti("ruota");
    finestra("ruota", `<div class="ruota-box"><i class="ruota-punta" aria-hidden="true"></i><div class="ruota-giro" style="transform:rotate(${ruotaAngolo}deg)">${svgRuota()}</div></div>
      <button class="btn oro grande" data-mini-ruota ${r ? "" : "disabled"}>${r ? "Gira la ruota" : "Torna domani"}</button>
      <p class="nota centro">Spicchi: 50 · 80 · 100 · 150 · 250 · 500 monete (× ${String(PIU_MONETE).replace(".", ",")}), XP doppi oppure una Bustina.</p>
      <div class="mg-fine" hidden></div>`);
  }
  async function giraRuota() {
    if (ruotaGira || !rimasti("ruota")) return; ruotaGira = true;
    inizia("ruota"); aggiornaPremi("ruota");
    const b = $("[data-mini-ruota]"); if (b) b.disabled = true;
    let x = Math.random() * 100, k = 0; for (let i = 0; i < SPICCHI.length; i++) { x -= SPICCHI[i].p; if (x < 0) { k = i; break; } }
    const s = SPICCHI[k], passo = 360 / SPICCHI.length, sbando = (Math.random() - .5) * passo * .6;
    // lo spicchio k è in alto quando la ruota è girata di −k·passo (più qualche giro intero)
    const meta = ruotaAngolo - (ruotaAngolo % 360) + 360 * 5 + (360 - k * passo) + sbando;
    ruotaAngolo = meta;
    const el = $(".ruota-giro"); if (el) { el.style.transition = "transform 4.2s cubic-bezier(.12, .7, .15, 1)"; el.style.transform = `rotate(${meta}deg)`; }
    suono("carica", 3800, 2);
    for (let t = 0; t < 22; t++) setTimeout(() => suono("tocco"), 120 + t * t * 8);
    await attesa(4400);
    if (s.xp) { aggiungiXP(ridXP(XP_PASS)); }   // XP doppi: un secondo pacchetto di XP del pass oltre a quello normale
    const titolo = s.bustina ? "Una Bustina!" : s.xp ? "XP doppi!" : s.top ? "JACKPOT!" : `${piuMonete(s.m)} monete!`;
    if (s.top || s.bustina) { suono("gira", "leggendaria"); scoppio($(".ruota-box"), ["#f2c14e", "#fff3c4", "#ff2e46"], 90); } else suono("gira", "rara");
    fine("ruota", titolo, true, s.m, s.xp ? `+${ridXP(XP_PASS)} XP in più` : "", s.bustina ? { bustina: s.bustina } : {});
    ruotaGira = false;
  }

  // ================= 3. MEMORY =================
  // 8 coppie. Premio base: 90 − 4 a mossa (una mossa = due carte girate), da 15 a 60. Perfetto: 8 mosse.
  let mem = null;
  function apriMemory() {
    const premiata = inizia("memory");
    const pool = mescola(mie()), simboli = ["🐉", "🦊", "🐙", "🦁", "🐸", "🦄", "🐼", "🐝"];
    const facce = pool.length >= 8 ? pool.slice(0, 8).map(c => ({ k: c.id, img: imgCarta(c.id) })) : simboli.map(s => ({ k: s, emo: s }));
    mem = { premiata, carte: mescola([...facce, ...facce]), girate: [], prese: 0, mosse: 0, blocco: false };
    finestra("memory", `<div class="mem-barra"><span>Mosse: <b class="mem-mosse">0</b></span><span>Coppie: <b class="mem-coppie">0</b>/8</span></div>
      <div class="mem-griglia">${mem.carte.map((f, i) => `<button class="mem-carta" data-mini-mem="${i}" aria-label="Carta coperta"><span class="mem-dorso">✦</span><span class="mem-faccia">${f.img ? `<img src="${f.img}" alt="">` : `<b>${f.emo}</b>`}</span></button>`).join("")}</div>
      <div class="mg-fine" hidden></div>`);
    aggiornaPremi("memory");
  }
  async function giraMemory(i) {
    if (!mem || mem.blocco) return;
    const el = $(`[data-mini-mem="${i}"]`); if (!el || el.classList.contains("su")) return;
    el.classList.add("su"); suono("tocco"); mem.girate.push(i);
    if (mem.girate.length < 2) return;
    mem.mosse++; $(".mem-mosse").textContent = mem.mosse;
    const [a, b] = mem.girate; mem.girate = [];
    if (mem.carte[a].k === mem.carte[b].k) {
      mem.prese++; $(".mem-coppie").textContent = mem.prese;
      [a, b].forEach(k => { const x = $(`[data-mini-mem="${k}"]`); x.classList.add("presa"); }); scoppio($(`[data-mini-mem="${b}"]`), ["#5adc8c", "#ffffff"], 18); suono("effetto", "potenzia");
      if (mem.prese === 8) {
        await attesa(500);
        const base = Math.max(15, Math.min(60, 90 - 4 * mem.mosse)), rec = record("memory", mem.mosse, false);
        fine("memory", `Fatto in ${mem.mosse} mosse!`, mem.premiata, base, rec ? "Nuovo record!" : `Record: ${stato().rec.memory} mosse`);
      }
    } else {
      mem.blocco = true; await attesa(750);
      [a, b].forEach(k => { const x = $(`[data-mini-mem="${k}"]`); if (x) x.classList.remove("su"); }); mem.blocco = false;
    }
  }

  // ================= 4. PIÙ O MENO =================
  // Quanti PV (al livello 1) ha la prossima carta rispetto a quella scoperta? A parità vale come giusto.
  // Premio base: 8 a risposta giusta (al massimo 10 di fila = 80); se sbagli tieni la metà.
  let pm = null;
  const pvBase = c => statistiche(c, 1, false, c.rarita).pv;
  function apriPiuMeno() {
    const pool = mie(); if (pool.length < 2) { mostraAvviso("Ti servono almeno 2 carte per giocare."); return; }
    pm = { premiata: inizia("piuomeno"), pool, ora: pool[Math.floor(Math.random() * pool.length)], fila: 0, finita: false };
    finestra("piuomeno", `<div class="pm-tavolo"><div class="pm-carta pm-ora"></div><div class="pm-vs">VS</div><div class="pm-carta pm-dopo"></div></div>
      <div class="pm-barra"><span>Di fila: <b class="pm-fila">0</b>/10</span><span>Vale: <b class="pm-vale">0</b> 🪙</span></div>
      <div class="azioni centro pm-scelte"><button class="btn primario grande" data-mini-pm="su">⬆ Più PV</button><button class="btn primario grande" data-mini-pm="giu">⬇ Meno PV</button></div>
      <div class="azioni centro"><button class="btn oro" data-mini-pm="incassa" disabled>Incassa</button></div>
      <div class="mg-fine" hidden></div>`);
    aggiornaPremi("piuomeno"); disegnaPm();
  }
  const cartaPm = (c, coperta) => coperta ? `<div class="pm-dorso">?</div><b>???</b><small>PV ?</small>` : `<img src="${imgCarta(c.id)}" alt=""><b>${esc(c.nome)}</b><small>${pvBase(c)} PV</small>`;
  function disegnaPm() { $(".pm-ora").innerHTML = cartaPm(pm.ora); $(".pm-dopo").innerHTML = cartaPm(null, true); $(".pm-fila").textContent = pm.fila; $(".pm-vale").textContent = piuMonete(8 * pm.fila); const b = $('[data-mini-pm="incassa"]'); if (b) b.disabled = pm.fila === 0; }
  async function sceltaPm(v) {
    if (!pm || pm.finita || pm.blocco) return;
    if (v === "incassa") { if (!pm.fila) return; pm.finita = true; record("piuomeno", pm.fila); return fine("piuomeno", `Incassato: ${pm.fila} di fila`, pm.premiata, 8 * pm.fila); }
    pm.blocco = true;
    let dopo; do { dopo = pm.pool[Math.floor(Math.random() * pm.pool.length)]; } while (dopo.id === pm.ora.id && pm.pool.length > 1);
    const a = pvBase(pm.ora), b = pvBase(dopo), giusto = v === "su" ? b >= a : b <= a;
    const el = $(".pm-dopo"); el.innerHTML = cartaPm(dopo); el.classList.add("rivela", giusto ? "giusto" : "sbagliato"); suono(giusto ? "cura" : "ko");
    await attesa(1100); el.classList.remove("rivela", "giusto", "sbagliato");
    if (!giusto) { pm.finita = true; const base = Math.floor(8 * pm.fila / 2); record("piuomeno", pm.fila); return fine("piuomeno", "Sbagliato!", pm.premiata, base, pm.fila ? `Ne avevi ${pm.fila} di fila: tieni la metà` : ""); }
    pm.fila++; pm.ora = dopo; pm.blocco = false;
    if (pm.fila >= 10) { pm.finita = true; record("piuomeno", 10); scoppio($(".pm-tavolo"), undefined, 70); return fine("piuomeno", "10 di fila: perfetto!", pm.premiata, 80); }
    disegnaPm();
  }

  // ================= 5. ACCHIAPPA LA CARTA =================
  // 20 secondi su 9 buchi: carta toccata +1, bomba toccata −2. Premio base: 2 a punto, al massimo 70.
  let ac = null;
  function apriAcchiappa() {
    const pool = mie();
    ac = { premiata: inizia("acchiappa"), pool, punti: 0, fine: 0, timer: [], attivo: false };
    finestra("acchiappa", `<div class="ac-barra"><span>Punti: <b class="ac-punti">0</b></span><span class="ac-tempo-box"><i class="ac-tempo"></i></span></div>
      <div class="ac-campo">${Array.from({ length: 9 }, (_, i) => `<button class="ac-buco" data-mini-ac="${i}" aria-label="Buco ${i + 1}"><span class="ac-cosa"></span></button>`).join("")}
        <div class="ac-via"><button class="btn oro grande" data-mini-ac-via>Via!</button><small>Tocca le carte, non le bombe 💣</small></div></div>
      <div class="mg-fine" hidden></div>`);
    aggiornaPremi("acchiappa");
  }
  function viaAcchiappa() {
    if (!ac || ac.attivo) return;
    ac.attivo = true; $(".ac-via").remove(); ac.fine = performance.now() + 20000;
    const t = $(".ac-tempo"); if (t) { t.style.transition = "none"; t.style.width = "100%"; void t.offsetWidth; t.style.transition = "width 20s linear"; t.style.width = "0%"; }
    const spunta = () => {
      if (!ac || !ac.attivo) return;
      const resta = ac.fine - performance.now(); if (resta <= 0) return finisciAcchiappa();
      const liberi = $$(".ac-buco:not(.su)"); if (liberi.length) {
        const b = liberi[Math.floor(Math.random() * liberi.length)], bomba = Math.random() < .22, c = ac.pool.length ? ac.pool[Math.floor(Math.random() * ac.pool.length)] : null;
        b.dataset.cosa = bomba ? "bomba" : "carta"; b.classList.add("su"); b.classList.remove("preso");
        b.querySelector(".ac-cosa").innerHTML = bomba ? "💣" : c ? `<img src="${imgCarta(c.id)}" alt="">` : "🃏";
        const dura = 600 + resta / 20000 * 500;   // sempre più veloce
        ac.timer.push(setTimeout(() => b.classList.remove("su"), dura));
      }
      ac.timer.push(setTimeout(spunta, 380 + Math.random() * 260 * (ac.fine - performance.now()) / 20000));
    };
    spunta();
  }
  function toccaAcchiappa(i) {
    if (!ac || !ac.attivo) return;
    const b = $(`[data-mini-ac="${i}"]`); if (!b || !b.classList.contains("su") || b.classList.contains("preso")) return;
    b.classList.add("preso"); setTimeout(() => b.classList.remove("su"), 160);
    if (b.dataset.cosa === "bomba") { ac.punti = Math.max(0, ac.punti - 2); suono("ko"); $(".ac-campo").classList.remove("trema"); void $(".ac-campo").offsetWidth; $(".ac-campo").classList.add("trema"); }
    else { ac.punti++; suono("tocco", true); scoppio(b, ["#f2c14e", "#ffffff"], 10); }
    $(".ac-punti").textContent = ac.punti;
  }
  function finisciAcchiappa() {
    if (!ac || !ac.attivo) return; ac.attivo = false; ac.timer.forEach(clearTimeout);
    const rec = record("acchiappa", ac.punti);
    fine("acchiappa", `${ac.punti} punti!`, ac.premiata, Math.min(70, 2 * ac.punti), rec ? "Nuovo record!" : `Record: ${stato().rec.acchiappa} punti`);
  }

  // ================= 6. CHI È? =================
  // 5 domande: un pezzetto ingrandito della foto e 4 nomi. Premio base: 10 a risposta giusta, +20 se fai 5 su 5.
  let chi = null;
  function apriChi() {
    const pool = mie(); if (pool.length < 4) { mostraAvviso("Ti servono almeno 4 carte per giocare a «Chi è?»."); return; }
    chi = { premiata: inizia("chi"), pool, giuste: 0, n: 0, blocco: false, usate: [] };
    finestra("chi", `<div class="chi-barra"><span>Domanda <b class="chi-n">1</b>/5</span><span>Giuste: <b class="chi-giuste">0</b></span></div>
      <div class="chi-foto"><div class="chi-zoom"></div></div><div class="chi-opzioni"></div><div class="mg-fine" hidden></div>`);
    aggiornaPremi("chi"); domandaChi();
  }
  function domandaChi() {
    const libere = chi.pool.filter(c => !chi.usate.includes(c.id)), giusta = (libere.length ? libere : chi.pool)[Math.floor(Math.random() * (libere.length || chi.pool.length))];
    chi.usate.push(giusta.id); chi.giusta = giusta;
    const altre = mescola(chi.pool.filter(c => c.id !== giusta.id)).slice(0, 3), opz = mescola([giusta, ...altre]);
    const z = $(".chi-zoom"); z.classList.remove("tutta"); z.style.backgroundImage = `url("${imgCarta(giusta.id)}")`;
    z.style.backgroundPosition = `${(15 + Math.random() * 70).toFixed(0)}% ${(10 + Math.random() * 55).toFixed(0)}%`;
    $(".chi-opzioni").innerHTML = opz.map(c => `<button class="btn chi-opz" data-mini-chi="${c.id}">${esc(c.nome)}</button>`).join("");
    $(".chi-n").textContent = chi.n + 1;
  }
  async function rispostaChi(id) {
    if (!chi || chi.blocco) return; chi.blocco = true;
    const giusto = id === chi.giusta.id; if (giusto) chi.giuste++;
    $$(".chi-opz").forEach(b => { b.disabled = true; if (b.dataset.miniChi === chi.giusta.id) b.classList.add("giusta"); else if (b.dataset.miniChi === id) b.classList.add("sbagliata"); });
    $(".chi-zoom").classList.add("tutta"); $(".chi-giuste").textContent = chi.giuste; suono(giusto ? "cura" : "ko");
    if (giusto) scoppio($(".chi-foto"), ["#5adc8c", "#ffffff"], 24);
    await attesa(1400); chi.n++; chi.blocco = false;
    if (chi.n >= 5) { const rec = record("chi", chi.giuste); return fine("chi", `${chi.giuste} su 5!`, chi.premiata, 10 * chi.giuste + (chi.giuste === 5 ? 20 : 0), rec && chi.giuste ? "Nuovo record!" : ""); }
    domandaChi();
  }

  // ---------------- tocchi ----------------
  function apri(id) {
    if (ac) { ac.attivo = false; ac.timer.forEach(clearTimeout); }
    ({ slot: apriSlot, ruota: apriRuota, memory: apriMemory, piuomeno: apriPiuMeno, acchiappa: apriAcchiappa, chi: apriChi }[id] || (() => {}))();
  }
  document.addEventListener("click", e => {
    const t = e.target.closest && e.target.closest("[data-mini-apri],[data-mini-slot],[data-mini-ruota],[data-mini-mem],[data-mini-pm],[data-mini-ac],[data-mini-ac-via],[data-mini-chi],[data-mini-esci]");
    if (!t) return;
    if (t.dataset.miniApri) return apri(t.dataset.miniApri);
    if (t.hasAttribute("data-mini-esci")) { chiudiModale(); if (typeof vista !== "undefined" && vista === "minigiochi") disegnaQuieto(); return; }
    if (t.hasAttribute("data-mini-slot")) return giraSlot();
    if (t.hasAttribute("data-mini-ruota")) return giraRuota();
    if (t.dataset.miniMem !== undefined) return giraMemory(+t.dataset.miniMem);
    if (t.dataset.miniPm) return sceltaPm(t.dataset.miniPm);
    if (t.hasAttribute("data-mini-ac-via")) return viaAcchiappa();
    if (t.dataset.miniAc !== undefined) return toccaAcchiappa(+t.dataset.miniAc);
    if (t.dataset.miniChi) return rispostaChi(t.dataset.miniChi);
  });
  // le carte dell'acchiappa si toccano appena il dito scende (sul telefono il clic arriva tardi)
  document.addEventListener("pointerdown", e => { const t = e.target.closest && e.target.closest("[data-mini-ac]"); if (t) { e.preventDefault(); toccaAcchiappa(+t.dataset.miniAc); } });
  // chiudendo la finestra a metà l'acchiappa si ferma
  const ferma = () => { if (ac && ac.attivo) { ac.attivo = false; ac.timer.forEach(clearTimeout); } };

  return { GIOCHI, html, banner, apri, rimastiTot, ferma, stato };
})();
