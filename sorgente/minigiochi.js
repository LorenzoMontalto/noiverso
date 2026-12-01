// ============================================================
//  MINIGIOCHI (dic 2026): 6 giochi veloci per qualche moneta e un po' di XP.
//  Ogni gioco ha alcune partite "premiate" al giorno; finite quelle si può giocare per divertimento, senza premio.
//  La partita premiata si conta quando INIZIA (chiudere a metà non la restituisce: niente "riprova finché va bene").
//  Conto delle monete (valori base, poi × PIU_MONETE come gli altri premi): con premi tutti presi e un risultato medio
//  slot ~5 × 20, ruota ~100, memory 2 × 35, più o meno 2 × 30, acchiappa 2 × 45, chi è 2 × 40 ≈ 500 monete base al
//  giorno (≈ 750 con 1,5): circa un sesto di quello che dà un'ora di gioco normale (vedi controlli/economia.js).
//  Ogni gioco si apre a schermo intero, con il suo sfondo animato.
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
  const scoppio = (el, colori = ["#f2c14e", "#ffffff", "#ff2e46"], n = 40, forma = "stella") => { if (!el) return; const [x, y] = FX.centro(el); FX.esplosione(x, y, { n, forma, colori, velocita: 7, dimensione: 6, gravita: .1 }); };
  const coriandoli = (el, n = 70) => { if (!el) return; const [x, y] = FX.centro(el); FX.esplosione(x, y, { n, forma: "coriandolo", colori: ["#ff2e46", "#f2c14e", "#3fd8ff", "#5adc8c", "#ffffff", "#b866ff"], velocita: 9, dimensione: 6, gravita: .22, attrito: .97, durata: 1700 }); };
  const suono = (f, ...a) => { try { Suoni[f](...a); } catch (e) {} };
  // una scritta che sale e sparisce (es. «+1», «Coppia!»)
  function fluttua(el, testo, classe = "") {
    if (!el) return;
    const [x, y] = FX.centro(el), s = document.createElement("span");
    s.className = `mg-fluttua ${classe}`; s.textContent = testo; s.style.left = `${x}px`; s.style.top = `${y}px`;
    document.body.appendChild(s);
    s.animate([{ transform: "translate(-50%, -50%) scale(.4)", opacity: 0 }, { transform: "translate(-50%, -110%) scale(1.15)", opacity: 1, offset: .25 }, { transform: "translate(-50%, -260%) scale(1)", opacity: 0 }],
      { duration: 1000, easing: "cubic-bezier(.2,.7,.3,1)" }).finished.then(() => s.remove()).catch(() => s.remove());
  }
  const riavvia = (el, cl) => { if (!el) return; el.classList.remove(cl); void el.offsetWidth; el.classList.add(cl); };
  const stelline = (n, seme) => { let s = seme; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    return Array.from({ length: n }, () => `<i style="left:${(r() * 100).toFixed(1)}%;top:${(r() * 100).toFixed(1)}%;--d:${(2 + r() * 5).toFixed(1)}s;--r:${(-r() * 6).toFixed(1)}s;--s:${(.5 + r()).toFixed(2)}"></i>`).join(""); };

  // ---------------- la pagina dei minigiochi (in Gioca) ----------------
  function html() {
    stato();
    const tot = rimastiTot(), max = GIOCHI.reduce((n, g) => n + g.premi, 0);
    return `<section class="mini-pagina">
      <div class="mini-testa"><div class="mini-luci" aria-hidden="true">${"<i></i>".repeat(18)}</div><div class="mini-stelle" aria-hidden="true">${stelline(30, 11)}</div>
        <span class="mini-ico" aria-hidden="true">🕹️</span><div><h2>Minigiochi</h2><p>${tot ? `Premi rimasti oggi: <b>${tot}</b> su ${max}` : "Premi di oggi presi tutti: puoi giocare per divertimento, domani si ricomincia"}</p></div></div>
      <div class="mini-griglia">${GIOCHI.map((g, i) => { const r = rimasti(g.id), rec = stato().rec[g.id];
        return `<button class="mini-tessera mt-${g.id}" style="--i:${i}" data-fx="spinta" data-mini-apri="${g.id}"><span class="mt-sfondo" aria-hidden="true"></span>
          <span class="mt-ico" aria-hidden="true">${g.ico}</span><b>${esc(g.nome)}</b><small>${esc(g.desc)}</small>
          <em class="${r ? "" : "finiti"}">${r ? `${r} ${quante(g, r)} con premio` : g.id === "ruota" ? "Torna domani" : "Per divertimento"}</em>
          ${rec !== undefined ? `<span class="mt-rec">🏆 ${testoRecord(g.id, rec)}</span>` : ""}${r ? `<span class="badge">${r}</span>` : ""}</button>`; }).join("")}</div>
      <p class="nota mini-nota">Ogni partita con premio dà monete, 10 XP del pass e 5 punti livello. La partita con premio si conta quando la inizi.</p>
    </section>`;
  }
  const testoRecord = (id, v) => id === "memory" ? `${v} mosse` : id === "piuomeno" ? `${v} di fila` : id === "acchiappa" ? `${v} punti` : id === "chi" ? `${v}/5` : id === "slot" ? `${v} monete` : `${v}`;
  const banner = () => { stato(); const r = rimastiTot();
    return `<button class="mini-banner" data-fx="spinta" data-vista="minigiochi"><span class="mb-luci" aria-hidden="true">${"<i></i>".repeat(16)}</span>
      <span class="mb-icone" aria-hidden="true"><i>🎰</i><i>🎡</i><i>🧠</i></span><span class="mb-testo"><b>Minigiochi</b><small>6 giochi veloci per monete e XP${r ? ` · ${r} premi da prendere oggi` : " · premi di oggi presi"}</small></span>
      <span class="mb-vai">Gioca ›</span>${r ? `<span class="badge">${r}</span>` : ""}</button>`; };

  // ---------------- la finestra a schermo intero ----------------
  // sfondo animato diverso per ogni gioco, barra in alto (indietro, nome, premi, monete), il gioco al centro
  const FONDI = {
    slot: () => `<span class="f-raggi"></span><span class="f-stelle">${stelline(40, 3)}</span>`,
    ruota: () => `<span class="f-sole"></span><span class="f-stelle">${stelline(30, 7)}</span>`,
    memory: () => `<span class="f-carte">${Array.from({ length: 10 }, (_, k) => `<i style="--k:${k}"></i>`).join("")}</span>`,
    piuomeno: () => `<span class="f-faro"></span><span class="f-feltro"></span>`,
    acchiappa: () => `<span class="f-cielo"></span><span class="f-nuvole"><i></i><i></i><i></i></span><span class="f-prato"></span>`,
    chi: () => `<span class="f-faro2"></span><span class="f-punti">${"<i>?</i>".repeat(14)}</span>`,
  };
  function finestra(id, corpo) {
    const g = PER_ID_G[id];
    apriModale(`<div class="mini-gioco mg-${id}"><div class="mg-fondo" aria-hidden="true">${FONDI[id]()}</div>
      <div class="mg-barra"><button class="mg-indietro" data-mini-esci aria-label="Torna ai minigiochi">‹ <span>Minigiochi</span></button>
        <div class="mg-titolo"><span>${g.ico}</span><div><h2>${esc(g.nome)}</h2><small class="mg-premi">${testoPremi(id)}</small></div></div>
        <span class="mg-borsa"><i class="moneta-ico"></i><b data-valore="${S.monete}">${S.monete}</b></span></div>
      <div class="mg-palco">${corpo}</div><div class="mg-fine" hidden></div></div>`, { tipo: "mini" });
    schermoIntero(true);
  }
  const testoPremi = id => { const g = PER_ID_G[id], r = rimasti(id); return r ? `${r} ${quante(g, r)} con premio oggi` : id === "ruota" ? "Il giro di oggi l'hai fatto: torna domani" : "Per divertimento: i premi di oggi li hai già presi"; };
  const aggiornaPremi = id => { const el = $(".mg-premi"); if (el) el.textContent = testoPremi(id); };
  // il riquadro finale: titolo, monete che contano fino al premio e volano nella borsa, «Gioca ancora»
  function fine(id, titolo, premiata, base, sotto = "", extra = {}) {
    const box = $(".mg-fine"); if (!box) return;
    const m = premiata ? paga(base, extra) : 0;
    box.innerHTML = `<div class="mgf-carta"><span class="mgf-raggi" aria-hidden="true"></span><b class="mgf-titolo">${titolo}</b>${sotto ? `<small>${sotto}</small>` : ""}
      ${premiata ? `<div class="mgf-premio"><span class="mgf-monete"><i class="moneta-ico"></i>+<b>0</b></span><span class="mgf-xp">+${ridXP(XP_PASS)} XP</span>${extra.bustina ? `<span class="mgf-xp">+1 ${esc(TIPI_BUSTINA[extra.bustina].nome)}</span>` : ""}</div>`
        : `<p class="mgf-nota">Partita per divertimento: niente premio</p>`}
      <div class="mgf-azioni"><button class="btn" data-mini-esci>Tutti i minigiochi</button>${id === "ruota" ? "" : `<button class="btn oro" data-fx="spinta" data-mini-apri="${id}">Gioca ancora</button>`}</div></div>`;
    box.hidden = false; riavvia(box, "entra");
    if (premiata) {
      suono("effetto", "energia");
      const n = box.querySelector(".mgf-monete b"), t0 = performance.now() + 350, dur = 900;
      const passo = t => { const k = Math.max(0, Math.min(1, (t - t0) / dur)); if (n.isConnected) n.textContent = Math.round(m * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(passo); };
      requestAnimationFrame(passo);
      setTimeout(() => {
        scoppio(box.querySelector(".mgf-monete"), ["#f2c14e", "#fff3c4"], 30);
        FX.volaMonete(box.querySelector(".mgf-monete"), $(".mg-borsa"), Math.min(12, 4 + Math.round(m / 40))).then(() => { const b = $(".mg-borsa b"); if (b) FX.contatore(b, S.monete); });
      }, 350);
    }
  }

  // ================= 1. SLOT =================
  // 3 rulli indipendenti; ogni simbolo ha il suo peso. Tre uguali: 50-300 monete base; due uguali 25; niente 10.
  // Media di un giro: circa 20 monete base (le tre uguali escono circa 1 volta su 19, le due uguali 1 su 2).
  const SIMBOLI = [["🃏", 30, 50], ["🍀", 25, 60], ["🔔", 20, 70], ["⭐", 13, 100], ["7️⃣", 8, 150], ["💎", 4, 300]];
  const pescaSimbolo = () => { let x = Math.random() * 100; for (const s of SIMBOLI) { x -= s[1]; if (x < 0) return s; } return SIMBOLI[0]; };
  const casuale = () => SIMBOLI[Math.floor(Math.random() * SIMBOLI.length)][0];
  function apriSlot() {
    finestra("slot", `<div class="slot-macchina">
        <div class="slot-insegna"><span class="slot-lampadine" aria-hidden="true">${"<i></i>".repeat(14)}</span><b>NOIVERSO</b><small>★ SLOT ★</small></div>
        <div class="slot-rulli">${[0, 1, 2].map(i => `<div class="slot-rullo" data-rullo-box="${i}"><div class="slot-striscia" data-rullo="${i}"><span>${casuale()}</span><span>${SIMBOLI[(i * 2 + 1) % 6][0]}</span><span>${casuale()}</span></div></div>`).join("")}<i class="slot-linea"></i></div>
        <div class="slot-scritta" aria-live="polite"></div>
        <button class="slot-leva" data-mini-slot aria-label="Tira la leva"><span class="slot-asta"><i></i></span><span class="slot-perno"></span></button>
        <div class="slot-base"><span class="slot-feritoia"></span></div></div>
      <button class="btn oro grande slot-gira" data-mini-slot>🎰 Tira la leva</button>
      <div class="slot-tabella">${SIMBOLI.slice().reverse().map(s => `<span><b>${s[0]}${s[0]}${s[0]}</b>${piuMonete(s[2])}</span>`).join("")}<span><b>2 uguali</b>${piuMonete(25)}</span><span><b>Niente</b>${piuMonete(10)}</span></div>`);
  }
  let slotGira = false;
  const ALTEZZA = () => { const s = $(".slot-striscia span"); return s ? s.getBoundingClientRect().height : 84; };
  async function giraSlot() {
    if (slotGira) return; slotGira = true;
    const premiata = inizia("slot"); aggiornaPremi("slot");
    const box = $(".mg-fine"); if (box) box.hidden = true;
    const mac = $(".slot-macchina"); mac.classList.remove("vinto", "tris", "jackpot"); $(".slot-scritta").textContent = "";
    riavvia($(".slot-leva"), "tira");
    $$(".slot-gira, .slot-leva").forEach(b => b.disabled = true);
    mac.classList.add("in-giro");
    const usciti = [pescaSimbolo(), pescaSimbolo(), pescaSimbolo()], h = ALTEZZA();
    suono("carica", 2000, 2);
    $$(".slot-striscia").forEach((st, i) => {
      const n = 20 + i * 8, lista = [casuale(), ...Array.from({ length: n - 1 }, casuale), usciti[i][0], casuale()];   // l'uscito resta nella riga di mezzo
      st.style.transition = "none"; st.style.transform = "translateY(0)";
      st.innerHTML = lista.map(s => `<span>${s}</span>`).join("");
      void st.offsetWidth; st.classList.add("sfoca");
      const dur = 1.2 + i * .5;
      st.style.transition = `transform ${dur}s cubic-bezier(.2, .65, .25, 1.06)`;
      st.style.transform = `translateY(-${(n - 1) * h}px)`;
      setTimeout(() => st.classList.remove("sfoca"), dur * 1000 - 380);
      setTimeout(() => { suono("tocco", true); riavvia($(`[data-rullo-box="${i}"]`), "ferma"); }, dur * 1000);
    });
    await attesa(2300);
    if (!mac.isConnected) { slotGira = false; return; }
    mac.classList.remove("in-giro");
    const [a, b, c] = usciti, tre = a === b && b === c, due = !tre && (a === b || b === c || a === c);
    const base = tre ? a[2] : due ? 25 : 10;
    // i simboli vincenti si accendono
    const vince = [0, 1, 2].filter(i => tre || (due && usciti.filter(x => x === usciti[i]).length === 2));
    vince.forEach(i => $(`[data-rullo-box="${i}"]`).classList.add("vincente"));
    const scr = $(".slot-scritta");
    if (tre) {
      const jack = base >= 150; mac.classList.add("vinto", jack ? "jackpot" : "tris"); scr.textContent = jack ? "JACKPOT!" : "TRIS!"; riavvia(scr, "esplode");
      suono("gira", jack ? "ultra" : "leggendaria"); coriandoli($(".slot-rulli"), jack ? 140 : 90); scoppio($(".slot-rulli"), ["#f2c14e", "#fff3c4", "#ff2e46"], 80);
      if (jack) for (let k = 0; k < 5; k++) setTimeout(() => { const r = $(".slot-rulli"); if (r) { const [x, y] = FX.centro(r); FX.esplosione(x + (Math.random() - .5) * 200, y - 120, { n: 20, forma: "punto", colori: ["#f2c14e", "#fff3c4"], velocita: 6, dimensione: 7, gravita: .3, durata: 1400 }); } }, 200 * k);
      await attesa(1300);
    } else if (due) { scr.textContent = "COPPIA!"; riavvia(scr, "esplode"); suono("gira", "rara"); scoppio($(".slot-rulli"), ["#f2c14e", "#ffffff"], 30); await attesa(700); }
    if (premiata) record("slot", piuMonete(base));
    fine("slot", tre ? `${a[0]}${a[0]}${a[0]} ${base >= 150 ? "Jackpot!" : "Tris!"}` : due ? "Due uguali!" : "Niente stavolta", premiata, base);
    $$(".slot-rullo").forEach(r => r.classList.remove("vincente"));
    $$(".slot-gira, .slot-leva").forEach(b => b.disabled = false);
    slotGira = false;
  }

  // ================= 2. RUOTA =================
  // 8 spicchi con pesi diversi: media circa 100 monete base. Un giro al giorno.
  const SPICCHI = [
    { t: "50", m: 50, p: 25, c: ["#4a7ae8", "#1a3a9a"] }, { t: "150", m: 150, p: 14, c: ["#ff4a5e", "#9a0f22"] }, { t: "80", m: 80, p: 20, c: ["#3ac068", "#0f5a2a"] }, { t: "500", m: 500, p: 2, c: ["#fff0a0", "#d8981a"], top: true },
    { t: "100", m: 100, p: 18, c: ["#a86af8", "#4a1a8a"] }, { t: "XP", m: 40, xp: true, p: 8, c: ["#3ad8e8", "#0a6a7a"] }, { t: "250", m: 250, p: 8, c: ["#ff9a4a", "#a8420a"] }, { t: "🎴", m: 40, bustina: "normale", p: 5, c: ["#ff6ac8", "#8a0f5a"] },
  ];
  const PASSO = 360 / SPICCHI.length;
  let ruotaAngolo = 0, ruotaGira = false;
  function svgRuota() {
    const n = SPICCHI.length, R = 150, a = 2 * Math.PI / n;
    return `<svg viewBox="-170 -170 340 340" class="ruota-svg"><defs>${SPICCHI.map((s, i) => `<radialGradient id="sp${i}" cx="0" cy="0" r="150" gradientUnits="userSpaceOnUse"><stop offset=".15" stop-color="${s.c[1]}"/><stop offset=".95" stop-color="${s.c[0]}"/></radialGradient>`).join("")}
      <radialGradient id="ruotaLuce" cx="-40" cy="-60" r="200" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
      <circle r="166" fill="#2a1408" stroke="#f2c14e" stroke-width="4"/>
      ${SPICCHI.map((s, i) => {
        const a0 = -Math.PI / 2 + i * a - a / 2, a1 = a0 + a, x0 = Math.cos(a0) * R, y0 = Math.sin(a0) * R, x1 = Math.cos(a1) * R, y1 = Math.sin(a1) * R, am = (a0 + a1) / 2, tx = Math.cos(am) * R * .68, ty = Math.sin(am) * R * .68;
        return `<path d="M0,0 L${x0.toFixed(1)},${y0.toFixed(1)} A${R},${R} 0 0 1 ${x1.toFixed(1)},${y1.toFixed(1)}Z" fill="url(#sp${i})" stroke="#f2c14e" stroke-width="2.5"/>
          <text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" transform="rotate(${(am * 180 / Math.PI + 90).toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)})" text-anchor="middle" dominant-baseline="middle" class="${s.top ? "top" : ""}">${s.t}</text>`; }).join("")}
      <circle r="150" fill="url(#ruotaLuce)"/>
      ${Array.from({ length: 24 }, (_, k) => `<circle class="lamp${k % 2}" cx="${(Math.cos(k * Math.PI / 12) * 158).toFixed(1)}" cy="${(Math.sin(k * Math.PI / 12) * 158).toFixed(1)}" r="5"/>`).join("")}
      <circle r="30" fill="#1a1020" stroke="#f2c14e" stroke-width="5"/></svg>`;
  }
  function apriRuota() {
    const r = rimasti("ruota");
    finestra("ruota", `<div class="ruota-box"><span class="ruota-alone" aria-hidden="true"></span><span class="ruota-piede" aria-hidden="true"></span>
        <div class="ruota-giro" style="transform:rotate(${ruotaAngolo}deg)">${svgRuota()}</div>
        <span class="ruota-punta" aria-hidden="true"></span>
        <button class="ruota-centro" data-mini-ruota ${r ? "" : "disabled"}>${r ? "GIRA" : "★"}</button></div>
      <button class="btn oro grande" data-mini-ruota ${r ? "" : "disabled"}>${r ? "🎡 Gira la ruota" : "Torna domani"}</button>
      <p class="mg-legenda">Spicchi: ${[50, 80, 100, 150, 250, 500].map(v => piuMonete(v)).join(" · ")} monete, XP doppi oppure una Bustina</p>`);
  }
  async function giraRuota() {
    if (ruotaGira || !rimasti("ruota")) return; ruotaGira = true;
    inizia("ruota"); aggiornaPremi("ruota");
    $$("[data-mini-ruota]").forEach(b => b.disabled = true);
    let x = Math.random() * 100, k = 0; for (let i = 0; i < SPICCHI.length; i++) { x -= SPICCHI[i].p; if (x < 0) { k = i; break; } }
    const s = SPICCHI[k], sbando = (Math.random() - .5) * PASSO * .6;
    // lo spicchio k è in alto quando la ruota è girata di −k·passo (più qualche giro intero)
    const meta = ruotaAngolo - (ruotaAngolo % 360) + 360 * 6 + (360 - k * PASSO) + sbando;
    ruotaAngolo = meta;
    const box = $(".ruota-box"), el = $(".ruota-giro"), punta = $(".ruota-punta");
    box.classList.add("in-giro"); box.classList.remove("fermo");
    el.style.transition = "transform 5s cubic-bezier(.12, .7, .12, 1)"; el.style.transform = `rotate(${meta}deg)`;
    suono("carica", 4600, 2);
    // la linguetta in alto scatta ogni volta che passa uno spicchio
    let ultimo = null;
    const segui = () => {
      if (!el.isConnected || !box.classList.contains("in-giro")) return;
      const m = new DOMMatrix(getComputedStyle(el).transform), ang = (Math.atan2(m.b, m.a) * 180 / Math.PI + 360) % 360;
      const sp = Math.floor((ang + PASSO / 2) / PASSO);
      if (ultimo !== null && sp !== ultimo) { riavvia(punta, "scatta"); suono("tocco"); }
      ultimo = sp; requestAnimationFrame(segui);
    };
    requestAnimationFrame(segui);
    await attesa(5150);
    if (!box.isConnected) { ruotaGira = false; return; }
    box.classList.remove("in-giro"); box.classList.add("fermo");
    if (s.xp) aggiungiXP(ridXP(XP_PASS));   // XP doppi: un secondo pacchetto di XP del pass oltre a quello normale
    const titolo = s.bustina ? "Una Bustina!" : s.xp ? "XP doppi!" : s.top ? "JACKPOT!" : `${piuMonete(s.m)} monete!`;
    if (s.top || s.bustina) { suono("gira", "ultra"); coriandoli(box, 140); scoppio(box, ["#f2c14e", "#fff3c4", "#ff2e46"], 90); } else { suono("gira", "epica"); coriandoli(box, 60); }
    await attesa(900);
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
    mem = { premiata, carte: mescola([...facce, ...facce]), girate: [], prese: 0, mosse: 0, blocco: false, fila: 0 };
    finestra("memory", `<div class="mg-contatori"><span><small>Mosse</small><b class="mem-mosse">0</b></span><span><small>Coppie</small><b class="mem-coppie">0/8</b></span><span><small>Record</small><b>${stato().rec.memory ?? "–"}</b></span></div>
      <div class="mem-griglia">${mem.carte.map((f, i) => `<button class="mem-carta" style="--i:${i}" data-mini-mem="${i}" aria-label="Carta coperta"><span class="mem-dorso"><i>N</i></span><span class="mem-faccia">${f.img ? `<img src="${f.img}" alt="">` : `<b>${f.emo}</b>`}</span></button>`).join("")}</div>`);
    aggiornaPremi("memory");
  }
  async function giraMemory(i) {
    if (!mem || mem.blocco) return;
    const el = $(`[data-mini-mem="${i}"]`); if (!el || el.classList.contains("su")) return;
    el.classList.add("su"); suono("esce"); mem.girate.push(i);
    if (mem.girate.length < 2) return;
    mem.mosse++; const mm = $(".mem-mosse"); mm.textContent = mem.mosse; riavvia(mm, "salta");
    const [a, b] = mem.girate; mem.girate = [];
    const ea = $(`[data-mini-mem="${a}"]`), eb = $(`[data-mini-mem="${b}"]`);
    if (mem.carte[a].k === mem.carte[b].k) {
      mem.prese++; mem.fila++; const mc = $(".mem-coppie"); mc.textContent = `${mem.prese}/8`; riavvia(mc, "salta");
      await attesa(380); if (!ea.isConnected) return;
      [ea, eb].forEach(x => x.classList.add("presa")); scoppio(ea, ["#5adc8c", "#ffffff", "#f2c14e"], 16); scoppio(eb, ["#5adc8c", "#ffffff", "#f2c14e"], 16);
      fluttua(eb, mem.fila >= 3 ? `Combo ×${mem.fila}!` : "Coppia!", "verde"); suono("effetto", "potenzia");
      if (mem.prese === 8) {
        await attesa(600);
        $$(".mem-carta").forEach(x => x.classList.add("onda")); coriandoli($(".mem-griglia"), 110); suono("gira", "leggendaria");
        await attesa(1000);
        const base = Math.max(15, Math.min(60, 90 - 4 * mem.mosse)), rec = record("memory", mem.mosse, false);
        fine("memory", `Fatto in ${mem.mosse} mosse!`, mem.premiata, base, rec ? "🏆 Nuovo record!" : `Record: ${stato().rec.memory} mosse`);
      }
    } else {
      mem.fila = 0; mem.blocco = true; await attesa(650);
      [ea, eb].forEach(x => riavvia(x, "no"));
      await attesa(450);
      [ea, eb].forEach(x => { x.classList.remove("su", "no"); }); mem.blocco = false;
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
    finestra("piuomeno", `<div class="pm-fila-barra" aria-label="Risposte giuste di fila">${Array.from({ length: 10 }, (_, k) => `<i data-pm-pip="${k}"></i>`).join("")}</div>
      <div class="pm-tavolo"><div class="pm-carta pm-ora"></div><div class="pm-vs">VS</div><div class="pm-carta pm-dopo"><div class="pm-gira"><div class="pm-fronte"></div><div class="pm-retro"><span>?</span></div></div></div></div>
      <div class="mg-contatori"><span><small>Di fila</small><b class="pm-fila">0</b></span><span><small>Vale</small><b class="pm-vale">0</b></span><span><small>Record</small><b>${stato().rec.piuomeno ?? "–"}</b></span></div>
      <div class="pm-scelte"><button class="pm-bottone su" data-mini-pm="su"><b>▲</b>Più PV</button><button class="pm-bottone giu" data-mini-pm="giu"><b>▼</b>Meno PV</button></div>
      <button class="btn oro pm-incassa" data-mini-pm="incassa" disabled>💰 Incassa</button>`);
    aggiornaPremi("piuomeno"); disegnaPm(true);
  }
  const facciaPm = c => `<img src="${imgCarta(c.id)}" alt=""><span class="pm-nome">${esc(c.nome)}</span><span class="pm-pv">${pvBase(c)} <small>PV</small></span>`;
  function disegnaPm(prima) {
    const o = $(".pm-ora"); o.innerHTML = facciaPm(pm.ora); if (!prima) riavvia(o, "arriva");
    const d = $(".pm-dopo"); d.classList.remove("girata", "giusto", "sbagliato"); d.querySelector(".pm-fronte").innerHTML = "";
    $(".pm-fila").textContent = pm.fila; $(".pm-vale").textContent = piuMonete(8 * pm.fila);
    $$("[data-pm-pip]").forEach((p, k) => p.classList.toggle("acceso", k < pm.fila));
    const b = $('[data-mini-pm="incassa"]'); if (b) b.disabled = pm.fila === 0;
    $$(".pm-bottone").forEach(x => x.disabled = false);
  }
  async function sceltaPm(v) {
    if (!pm || pm.finita || pm.blocco) return;
    if (v === "incassa") { if (!pm.fila) return; pm.finita = true; record("piuomeno", pm.fila); $$(".pm-bottone, .pm-incassa").forEach(x => x.disabled = true); return fine("piuomeno", `Incassato: ${pm.fila} di fila`, pm.premiata, 8 * pm.fila); }
    pm.blocco = true; $$(".pm-bottone").forEach(x => x.disabled = true);
    let dopo; do { dopo = pm.pool[Math.floor(Math.random() * pm.pool.length)]; } while (dopo.id === pm.ora.id && pm.pool.length > 1);
    const a = pvBase(pm.ora), b = pvBase(dopo), giusto = v === "su" ? b >= a : b <= a;
    const el = $(".pm-dopo"); el.querySelector(".pm-fronte").innerHTML = facciaPm(dopo); el.classList.add("girata"); suono("esce");
    await attesa(650); if (!el.isConnected) return;
    el.classList.add(giusto ? "giusto" : "sbagliato"); suono(giusto ? "cura" : "ko");
    if (giusto) { scoppio(el, ["#5adc8c", "#ffffff"], 26); fluttua(el, `+${piuMonete(8)}`, "oro"); } else { riavvia($(".mini-gioco"), "trema"); fluttua(el, b < a ? "Meno!" : "Più!", "rosso"); }
    await attesa(900); if (!el.isConnected) return;
    if (!giusto) { pm.finita = true; $$(".pm-incassa").forEach(x => x.disabled = true); const base = Math.floor(8 * pm.fila / 2); record("piuomeno", pm.fila); return fine("piuomeno", "Sbagliato!", pm.premiata, base, pm.fila ? `Ne avevi ${pm.fila} di fila: tieni la metà` : ""); }
    pm.fila++; pm.ora = dopo; pm.blocco = false;
    if (pm.fila >= 10) { pm.finita = true; record("piuomeno", 10); coriandoli($(".pm-tavolo"), 120); suono("gira", "leggendaria"); disegnaPm(); $$(".pm-bottone, .pm-incassa").forEach(x => x.disabled = true); return fine("piuomeno", "10 di fila: perfetto!", pm.premiata, 80); }
    disegnaPm();
  }

  // ================= 5. ACCHIAPPA LA CARTA =================
  // 20 secondi su 9 buchi: carta toccata +1, bomba toccata −2. Premio base: 2 a punto, al massimo 70.
  let ac = null;
  function apriAcchiappa() {
    const pool = mie();
    ac = { premiata: inizia("acchiappa"), pool, punti: 0, fine: 0, timer: [], attivo: false };
    finestra("acchiappa", `<div class="mg-contatori"><span><small>Punti</small><b class="ac-punti">0</b></span><span class="ac-tempo-box"><small>Tempo</small><span class="ac-tempo-barra"><i class="ac-tempo"></i></span></span><span><small>Record</small><b>${stato().rec.acchiappa ?? "–"}</b></span></div>
      <div class="ac-campo">${Array.from({ length: 9 }, (_, i) => `<button class="ac-buco" data-mini-ac="${i}" aria-label="Buco ${i + 1}"><span class="ac-terra"></span><span class="ac-cosa"></span><span class="ac-bordo"></span></button>`).join("")}
        <div class="ac-via"><button class="btn oro grande" data-mini-ac-via>▶ Via!</button><small>Tocca le carte, non le bombe 💣</small></div><div class="ac-conto" aria-live="polite"></div></div>`);
    aggiornaPremi("acchiappa");
  }
  async function viaAcchiappa() {
    if (!ac || ac.attivo || ac.partito) return;
    ac.partito = true; const v = $(".ac-via"); if (v) v.remove();
    const conto = $(".ac-conto");
    for (const n of ["3", "2", "1", "VIA!"]) { if (!conto || !conto.isConnected) return; conto.textContent = n; riavvia(conto, "batte"); n === "VIA!" ? suono("effetto", "energia") : suono("tocco", true); await attesa(n === "VIA!" ? 450 : 600); }
    if (!conto.isConnected) return; conto.textContent = "";
    ac.attivo = true; ac.fine = performance.now() + 20000;
    const t = $(".ac-tempo"); if (t) { t.style.transition = "none"; t.style.width = "100%"; void t.offsetWidth; t.style.transition = "width 20s linear"; t.style.width = "0%"; }
    ac.timer.push(setTimeout(() => { const b = $(".ac-tempo-box"); if (b) b.classList.add("ultimi"); }, 15000));
    const spunta = () => {
      if (!ac || !ac.attivo) return;
      const resta = ac.fine - performance.now(); if (resta <= 0) return finisciAcchiappa();
      const liberi = $$(".ac-buco:not(.su)"); if (liberi.length) {
        const b = liberi[Math.floor(Math.random() * liberi.length)], bomba = Math.random() < .22, c = ac.pool.length ? ac.pool[Math.floor(Math.random() * ac.pool.length)] : null;
        b.dataset.cosa = bomba ? "bomba" : "carta"; b.classList.remove("preso", "boom"); b.classList.add("su");
        b.querySelector(".ac-cosa").innerHTML = bomba ? `<span class="ac-bomba">💣</span>` : c ? `<img src="${imgCarta(c.id)}" alt="">` : `<span class="ac-bomba">🃏</span>`;
        const dura = 650 + resta / 20000 * 550;   // sempre più veloce
        ac.timer.push(setTimeout(() => b.classList.remove("su"), dura));
      }
      ac.timer.push(setTimeout(spunta, 360 + Math.random() * 300 * (ac.fine - performance.now()) / 20000));
    };
    spunta();
  }
  function toccaAcchiappa(i) {
    if (!ac || !ac.attivo) return;
    const b = $(`[data-mini-ac="${i}"]`); if (!b || !b.classList.contains("su") || b.classList.contains("preso")) return;
    b.classList.add("preso"); setTimeout(() => b.classList.remove("su"), 220);
    if (b.dataset.cosa === "bomba") {
      ac.punti = Math.max(0, ac.punti - 2); b.classList.add("boom"); b.querySelector(".ac-cosa").innerHTML = `<span class="ac-bomba">💥</span>`;
      suono("ko"); riavvia($(".mini-gioco"), "trema"); riavvia($(".ac-campo"), "lampo"); fluttua(b, "−2", "rosso");
    } else { ac.punti++; suono("tocco", true); scoppio(b, ["#f2c14e", "#ffffff"], 12); fluttua(b, "+1", "oro"); }
    const p = $(".ac-punti"); p.textContent = ac.punti; riavvia(p, "salta");
  }
  async function finisciAcchiappa() {
    if (!ac || !ac.attivo) return; ac.attivo = false; ac.timer.forEach(clearTimeout);
    $$(".ac-buco").forEach(b => b.classList.remove("su"));
    const conto = $(".ac-conto"); if (conto) { conto.textContent = "TEMPO!"; riavvia(conto, "batte"); }
    suono("fine", true); await attesa(900); if (conto) conto.textContent = "";
    const rec = record("acchiappa", ac.punti);
    if (rec && ac.punti) coriandoli($(".ac-campo"), 90);
    fine("acchiappa", `${ac.punti} punti!`, ac.premiata, Math.min(70, 2 * ac.punti), rec ? "🏆 Nuovo record!" : `Record: ${stato().rec.acchiappa} punti`);
  }

  // ================= 6. CHI È? =================
  // 5 domande: un pezzetto ingrandito della foto e 4 nomi. Premio base: 10 a risposta giusta, +20 se fai 5 su 5.
  let chi = null;
  function apriChi() {
    const pool = mie(); if (pool.length < 4) { mostraAvviso("Ti servono almeno 4 carte per giocare a «Chi è?»."); return; }
    chi = { premiata: inizia("chi"), pool, giuste: 0, n: 0, blocco: false, usate: [] };
    finestra("chi", `<div class="chi-domande">${Array.from({ length: 5 }, (_, k) => `<i data-chi-pip="${k}"></i>`).join("")}</div>
      <div class="chi-lente"><div class="chi-foto"><div class="chi-zoom"></div><span class="chi-riflesso"></span><span class="chi-scan"></span></div><span class="chi-manico"></span></div>
      <div class="chi-opzioni"></div>`);
    aggiornaPremi("chi"); domandaChi();
  }
  function domandaChi() {
    const libere = chi.pool.filter(c => !chi.usate.includes(c.id)), giusta = (libere.length ? libere : chi.pool)[Math.floor(Math.random() * (libere.length || chi.pool.length))];
    chi.usate.push(giusta.id); chi.giusta = giusta;
    const altre = mescola(chi.pool.filter(c => c.id !== giusta.id)).slice(0, 3), opz = mescola([giusta, ...altre]);
    const lente = $(".chi-lente"); lente.classList.remove("giusto", "sbagliato", "svela"); riavvia(lente, "arriva");
    const z = $(".chi-zoom"); z.style.backgroundImage = `url("${imgCarta(giusta.id)}")`;
    z.style.backgroundPosition = `${(15 + Math.random() * 70).toFixed(0)}% ${(10 + Math.random() * 55).toFixed(0)}%`;
    $(".chi-opzioni").innerHTML = opz.map((c, k) => `<button class="chi-opz" style="--k:${k}" data-mini-chi="${c.id}"><span>${"ABCD"[k]}</span>${esc(c.nome)}</button>`).join("");
    $$("[data-chi-pip]").forEach((p, k) => p.classList.toggle("ora", k === chi.n));
  }
  async function rispostaChi(id) {
    if (!chi || chi.blocco) return; chi.blocco = true;
    const giusto = id === chi.giusta.id; if (giusto) chi.giuste++;
    $$(".chi-opz").forEach(b => { b.disabled = true; if (b.dataset.miniChi === chi.giusta.id) b.classList.add("giusta"); else if (b.dataset.miniChi === id) b.classList.add("sbagliata"); });
    const lente = $(".chi-lente"); lente.classList.add("svela", giusto ? "giusto" : "sbagliato");
    const pip = $(`[data-chi-pip="${chi.n}"]`); if (pip) { pip.classList.remove("ora"); pip.classList.add(giusto ? "si" : "no"); }
    suono(giusto ? "cura" : "ko");
    if (giusto) { scoppio(lente, ["#5adc8c", "#ffffff", "#f2c14e"], 34); fluttua(lente, `+${piuMonete(10)}`, "oro"); } else riavvia($(".mini-gioco"), "trema");
    await attesa(1500); if (!lente.isConnected) return; chi.n++; chi.blocco = false;
    if (chi.n >= 5) {
      const rec = record("chi", chi.giuste); if (chi.giuste === 5) { coriandoli(lente, 120); suono("gira", "leggendaria"); }
      return fine("chi", `${chi.giuste} su 5!`, chi.premiata, 10 * chi.giuste + (chi.giuste === 5 ? 20 : 0), chi.giuste === 5 ? "Tutte giuste: +20 di bonus" : rec && chi.giuste ? "🏆 Nuovo record!" : "");
    }
    domandaChi();
  }

  // ---------------- tocchi ----------------
  function ferma() { if (ac) { ac.attivo = false; ac.timer.forEach(clearTimeout); } }
  function apri(id) {
    ferma();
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

  return { GIOCHI, html, banner, apri, rimastiTot, ferma, stato };
})();
