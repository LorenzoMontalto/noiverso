// ============================================================
//  CALENDARIO DELL'AVVENTO (dicembre 2026)
//  Dal 1° al 24 dicembre una casella al giorno, il 25 il regalo di Natale.
//  Prima del via, sulla Strada c'è il conto alla rovescia. Le caselle dei giorni passati si possono
//  recuperare con le monete fino all'Epifania. Chi le apre tutte e 25 riceve un regalo in più.
//  I premi restano sotto i limiti dei controlli del server (niente salti di monete o frammenti sospetti).
// ============================================================
const Avvento = (() => {
  const ANNO = 2026, RECUPERO = 200, GIORNO = 864e5;
  // mezzanotte italiana del giorno g di dicembre (a dicembre l'Italia è sempre a UTC+1); g = 32 è il 1° gennaio
  const mezzanotte = g => Date.UTC(ANNO, 11, g, -1);
  const INIZIO = mezzanotte(1), NATALE = mezzanotte(25);
  const MOSTRA_DA = Date.UTC(ANNO, 10, 20, -1);      // il conto alla rovescia si vede dal 20 novembre
  const FINE = Date.UTC(ANNO + 1, 0, 7, -1);         // dopo l'Epifania il calendario sparisce
  const ora = () => Date.now();

  // ---- i premi, giorno per giorno (le domeniche e le feste valgono di più) ----
  const PREMI = {
    1:  { ico: "🪙", testo: "300 monete", monete: 300 },
    2:  { ico: "🎴", testo: "1 Bustina", bustine: { normale: 1 } },
    3:  { ico: "🥤", testo: "3 Lattine al neon", zaino: { lattina: 3 } },
    4:  { ico: "◈", testo: "60 frammenti", framm: 60 },
    5:  { ico: "⬆", testo: "5 potenziatori per una tua carta", pot: 5 },
    6:  { ico: "💜", testo: "1 Bustina Epica", bustine: { epica: 1 } },
    7:  { ico: "🪙", testo: "400 monete", monete: 400 },
    8:  { ico: "❄", testo: "Cornice di Neve (avatar)", cosm: "cornice-neve", monete: 150 },
    9:  { ico: "🥙", testo: "2 Kebab di mezzanotte e 2 Caschi", zaino: { kebab: 2, casco: 2 } },
    10: { ico: "◈", testo: "100 frammenti", framm: 100 },
    11: { ico: "🎴", testo: "2 Bustine", bustine: { normale: 2 } },
    12: { ico: "⬆", testo: "10 potenziatori per una tua carta", pot: 10 },
    13: { ico: "💜", testo: "1 Bustina Epica e 300 monete", bustine: { epica: 1 }, monete: 300 },
    14: { ico: "🎅", testo: "Nome Natalizio (colore del nome)", cosm: "nome-natale", monete: 150 },
    15: { ico: "🪙", testo: "600 monete", monete: 600 },
    16: { ico: "📻", testo: "1 Radio pirata e 2 Fumogeni", zaino: { radio: 1, fumogeno: 2 } },
    17: { ico: "◈", testo: "150 frammenti", framm: 150 },
    18: { ico: "🎴", testo: "3 Bustine", bustine: { normale: 3 } },
    19: { ico: "⬆", testo: "15 potenziatori per una tua carta", pot: 15 },
    20: { ico: "🧡", testo: "1 Bustina Leggendaria", bustine: { leggendaria: 1 } },
    21: { ico: "🌨", testo: "Sfondo Notte di Natale (vetrina)", cosm: "sfondo-natale", monete: 200 },
    22: { ico: "🪙", testo: "800 monete", monete: 800 },
    23: { ico: "💜", testo: "2 Bustine Epiche e 250 frammenti", bustine: { epica: 2 }, framm: 250 },
    24: { ico: "🎄", testo: "Cornice carta di Natale e 1000 monete", cosm: "cc-natale", monete: 1000 },
    25: { ico: "🎁", testo: "2 Bustine Leggendarie e 1500 monete", bustine: { leggendaria: 2 }, monete: 1500 },
  };
  const COMPLETO = { ico: "🌟", testo: "1 Bustina Ultra", bustine: { ultra: 1 } };   // tutte e 25 aperte
  // le caselle sono mescolate come in un vero calendario (sempre nello stesso ordine per tutti)
  const ORDINE = [7, 18, 3, 24, 12, 1, 20, 9, 15, 5, 22, 14, 25, 10, 2, 17, 6, 21, 11, 23, 4, 16, 8, 19, 13];
  const GIORNI_SETT = ["dom", "lun", "mar", "mer", "gio", "ven", "sab"];

  const attivo = () => typeof S !== "undefined" && S && !S.admin && S.profilo && S.profilo.nome;
  const stato = () => { if (!S.avvento || S.avvento.anno !== ANNO) S.avvento = { anno: ANNO, aperte: [] }; return S.avvento; };
  const aperta = g => stato().aperte.includes(g);
  // che giorno del calendario è oggi: 0 = non è ancora iniziato, 1..25 = dicembre, 26 = dopo Natale
  const oggi = () => { const t = ora(); if (t < INIZIO) return 0; return Math.min(26, Math.floor((t - INIZIO) / GIORNO) + 1); };
  const visibile = () => attivo() && ora() >= MOSTRA_DA && ora() < FINE;
  const daRecuperare = () => { const o = Math.min(oggi(), 26); const out = []; for (let g = 1; g <= Math.min(o - 1, 24); g++) if (!aperta(g)) out.push(g); return out; };
  const oggiPronta = () => { const o = oggi(); if (o >= 1 && o <= 24) return !aperta(o); if (o >= 25) return !aperta(25); return false; };
  const prossimaApertura = () => { const o = oggi(); return o >= 25 ? null : mezzanotte(o + 1); };

  // ---- conto alla rovescia: "5g 11:14:03" ----
  function durata(ms) {
    ms = Math.max(0, ms); const s = Math.floor(ms / 1000), g = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
    const due = n => String(n).padStart(2, "0");
    return (g ? `${g}g ` : "") + `${due(h)}:${due(m)}:${due(x)}`;
  }
  const htmlConto = quando => `<b class="av-conto" data-conto="${quando}">${durata(quando - ora())}</b>`;
  let scaduto = false;
  setInterval(() => {
    const el = document.querySelectorAll("[data-conto]"); if (!el.length) return;
    let finito = false;
    el.forEach(e => { const r = +e.dataset.conto - ora(); e.textContent = durata(r); if (r <= 0) finito = true; });
    // al momento giusto (mezzanotte) la Strada e il calendario si aggiornano da soli
    if (finito && !scaduto) { scaduto = true; setTimeout(() => { scaduto = false; if ($("#modale-corpo .avvento")) apri(); if (typeof vista !== "undefined" && vista === "strada" && typeof B !== "undefined" && !B) disegna(); }, 1200); }
  }, 1000);

  // ---- dare i premi ----
  function dai(p) {
    const fatto = [];
    if (p.monete) { S.monete += p.monete; }
    for (const [t, n] of Object.entries(p.bustine || {})) S.inventario[t] = (S.inventario[t] || 0) + n;
    if (p.framm) Frammenti.aggiungi(p.framm, false);
    if (p.zaino) { if (!S.zaino) S.zaino = { oggetti: {}, porta: [] }; S.zaino.oggetti = S.zaino.oggetti || {}; for (const [id, n] of Object.entries(p.zaino)) S.zaino.oggetti[id] = (S.zaino.oggetti[id] || 0) + n; }
    if (p.cosm) Cosmetici.sblocca(p.cosm, false);
    if (p.pot) { const q = { pot: p.pot, casuale: true }; daiPremio(q); if (q.carta) fatto.push(`${p.pot} potenziatori a ${PER_ID[q.carta].nome}`); }
    Livello.guadagna(40);   // ogni casella dà anche un po' di punti livello
    return fatto;
  }

  async function apriCasella(g, el) {
    if (!attivo()) return;
    const o = oggi();
    if (aperta(g) || g > Math.min(o, 25) || (g === 25 && o < 25)) return;
    const recupero = g < Math.min(o, 25) && g !== 25;
    if (recupero) {
      if (ora() >= FINE) return;
      if (S.monete < RECUPERO) { mostraAvviso(`Per recuperare la casella del ${g} dicembre servono ${RECUPERO} monete.`); return; }
      S.monete -= RECUPERO;
    }
    const p = PREMI[g], extra = dai(p);
    stato().aperte.push(g);
    let completo = false;
    if (stato().aperte.length >= 25 && !stato().completo) { stato().completo = true; dai(COMPLETO); completo = true; }
    salva(); aggiornaTesta(); if (p.cosm) Archivio.pubblicaClassifica();
    // 1) la porta trema, 2) si spalanca e da dentro esce la luce, 3) a tutto schermo arriva il pacco regalo che si apre
    const casella = el && el.closest(".av-casella"), forza = g === 25 ? 3 : (p.bustine && (p.bustine.leggendaria || p.bustine.ultra)) || p.cosm ? 2 : 1;
    if (casella) {
      casella.classList.add("trema"); try { Suoni.carica(520, forza); } catch (e) {}
      await attesa(520);
      casella.classList.remove("trema"); casella.classList.add("si-apre"); try { Suoni.strappo(); } catch (e) {}
      const [x, y] = FX.centro(casella); FX.esplosione(x, y, { n: 26, forma: "stella", colori: ["#ffd27a", "#ffffff", "#fff3c4"], velocita: 5, dimensione: 5, gravita: .05 });
      await attesa(520);
    }
    ultima = g; apri();
    rivela(g, p, extra, completo, forza);
    if (typeof vista !== "undefined" && vista === "strada") disegnaQuieto();
  }

  // ---- il regalo a tutto schermo ----
  let ultima = 0;
  function rivela(g, p, extra, completo, forza) {
    const vecchio = document.querySelector(".av-rivela"); if (vecchio) vecchio.remove();
    const natale = g === 25, d = document.createElement("div");
    d.className = `av-rivela${natale ? " natale" : ""} forza-${forza}`;
    d.setAttribute("role", "dialog"); d.setAttribute("aria-label", `${natale ? "Buon Natale" : `${g} dicembre`}: ${p.testo}`);
    d.innerHTML = `<div class="av-raggi"></div><div class="av-fiocchi">${fiocchi(36, 99)}</div>
      <div class="av-rivela-centro">
        <div class="av-pacco"><i class="av-coperchio"></i><i class="av-scatola"></i></div>
        <div class="av-premio-grande">${p.ico}</div>
        <small class="av-rivela-giorno">${natale ? "🎄 Buon Natale!" : `${GIORNI_LUNGHI[new Date(mezzanotte(g) + 3600e3).getUTCDay()]} ${g} dicembre`}</small>
        <b class="av-rivela-testo">${esc(p.testo)}</b>
        ${extra.length ? `<span class="av-rivela-extra">${esc(extra.join(", "))}</span>` : ""}
        <span class="av-rivela-extra">+40 punti livello</span>
        ${completo ? `<div class="av-rivela-completo"><span>${COMPLETO.ico}</span><div><b>Tutte e 25 le caselle!</b><small>Regalo extra: ${COMPLETO.testo}</small></div></div>` : ""}
        <button class="btn primario av-rivela-ok">Che bello!</button>
      </div>`;
    document.body.appendChild(d);
    const ridotto = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = [];
    // quando il coperchio salta: luce, stelle, coriandoli e la musichetta
    const scoppio = () => {
      const [x, y] = FX.centro(d.querySelector(".av-pacco"));
      FX.esplosione(x, y - 30, { n: 70, forma: "stella", colori: natale ? ["#ffd27a", "#ffffff", "#fff3c4", "#ff4a5a"] : ["#ff4a5a", "#ffffff", "#3adc7a", "#f2c14e"], velocita: 9, dimensione: 7, gravita: .1 });
      FX.esplosione(x, y - 30, { n: 50, forma: "coriandolo", colori: ["#ff2e46", "#f2c14e", "#3adc7a", "#ffffff"], velocita: 8, dimensione: 5, gravita: .22, attrito: .97, durata: 1600 });
      FX.anello(x, y - 30, "#ffd27a", 160);
      try { Suoni.gira(forza >= 3 ? "ultra" : forza === 2 ? "leggendaria" : "epica"); } catch (e) {}
      if (completo) timer.push(setTimeout(() => { const c = d.querySelector(".av-rivela-completo"); if (c) { const [a, b] = FX.centro(c); FX.esplosione(a, b, { n: 40, forma: "stella", colori: ["#fff3c4", "#ffd27a"], velocita: 6, dimensione: 6, gravita: .08 }); } }, 900));
    };
    if (ridotto) d.classList.add("subito");
    else { try { Suoni.carica(1300, forza); } catch (e) {} timer.push(setTimeout(scoppio, 1450)); }
    const chiudi = () => { timer.forEach(clearTimeout); d.classList.add("esce"); setTimeout(() => d.remove(), 300); };
    // un tocco durante l'animazione la salta, quando è finita chiude
    d.addEventListener("click", e => {
      if (!d.classList.contains("subito") && !e.target.closest(".av-rivela-ok")) { timer.forEach(clearTimeout); timer.length = 0; d.classList.add("subito"); scoppio(); return; }
      chiudi();
    });
  }
  const GIORNI_LUNGHI = ["Domenica", "Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato"];
  // fiocchi di neve sempre uguali (niente Math.random: il calendario non "salta" a ogni apertura)
  function fiocchi(n, seme) {
    let r = seme; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
    let out = "";
    for (let k = 0; k < n; k++) out += `<i style="left:${(rnd() * 100).toFixed(1)}%;--d:${(6 + rnd() * 8).toFixed(1)}s;--r:${(-rnd() * 14).toFixed(1)}s;--s:${(.5 + rnd() * .9).toFixed(2)};--x:${((rnd() - .5) * 60).toFixed(0)}px"></i>`;
    return out;
  }
  const lucine = n => Array.from({ length: n }, (_, k) => `<i style="--k:${k}"></i>`).join("");

  // ---- il calendario (finestra) ----
  const PALETTE = ["rosso", "verde", "blu", "oro", "rosso", "verde", "blu"];
  const DECORI = ["❄", "✦", "❅", "★", "❆", "✧"];
  function htmlCasella(g, pos) {
    const o = oggi(), p = PREMI[g], fatta = aperta(g);
    const data = new Date(mezzanotte(g) + 3600e3), gs = GIORNI_SETT[data.getUTCDay()];
    const col = g === 25 ? "natale" : PALETTE[(pos * 3 + g) % PALETTE.length], deco = DECORI[(g * 5) % DECORI.length];
    const cl = `av-casella c-${col}${g === 25 ? " natale" : ""}`;
    const dentro = `<span class="av-dentro"><span class="av-premio-ico">${p.ico}</span></span>`;
    const anta = (sotto, extraCl = "") => `<span class="av-anta${extraCl}"><i class="av-deco">${deco}</i>${g === 25 ? `<i class="av-fiocco">🎀</i>` : `<i class="av-pomello"></i>`}<span class="av-num">${g}</span><small>${sotto}</small></span>`;
    if (fatta) return `<button class="${cl} aperta${ultima === g ? " appena" : ""}" data-avvento-info="${g}" title="${esc(p.testo)}" aria-label="${g} dicembre: ${esc(p.testo)}"><i class="av-porta-aperta"></i><span class="av-num">${g}</span><span class="av-premio-ico">${p.ico}</span><small>${esc(p.testo)}</small></button>`;
    const oggiQui = (g === o && g <= 24) || (g === 25 && o >= 25);
    if (oggiQui) return `<button class="${cl} oggi" data-avvento-apri="${g}" aria-label="Apri la casella del ${g} dicembre">${dentro}${anta("Aprila!")}<i class="av-brilla">✦</i><i class="av-brilla b2">✦</i><i class="av-brilla b3">✧</i></button>`;
    if (g < o && g <= 24) return ora() < FINE ? `<button class="${cl} persa" data-avvento-apri="${g}" aria-label="Recupera la casella del ${g} dicembre per ${RECUPERO} monete">${dentro}${anta(`<span class="av-rec-parola">Recupera<br></span>${RECUPERO} <i class="moneta-ico"></i>`)}</button>`
      : `<div class="${cl} chiusa persa-def"><span class="av-num">${g}</span><small>persa</small></div>`;
    return `<div class="${cl} chiusa">${anta(gs)}</div>`;
  }
  function apri() {
    if (!attivo()) return;
    const o = oggi(), prossima = prossimaApertura(), n = stato().aperte.length, rec = daRecuperare();
    const testa = o === 0 ? `Apre il <b>1° dicembre</b> a mezzanotte: mancano ${htmlConto(INIZIO)}`
      : o <= 24 ? (aperta(o) ? `Casella di oggi aperta ✓ · la prossima tra ${htmlConto(prossima)}` : `Oggi è il <b>${o} dicembre</b>: apri la tua casella!`)
      : o === 25 ? (aperta(25) ? "Buon Natale! 🎄" : "È Natale: apri il regalo grande!") : "Il calendario è finito: buone feste!";
    apriModale(`<div class="avvento">
      <div class="av-scena">
        <div class="av-fiocchi">${fiocchi(28, 7)}</div>
        <div class="av-luci" aria-hidden="true">${lucine(17)}</div>
        <div class="av-testa"><span class="av-albero">🎄</span><div><small>Noiverso · dicembre ${ANNO}</small><h2>Calendario dell'Avvento</h2><p class="av-stato">${testa}</p></div></div>
        <div class="av-progresso" title="${n} caselle aperte su 25"><div class="av-barra"><i style="width:${n * 4}%"></i></div><span>${n}<small>/25</small></span><b>${COMPLETO.ico}</b></div>
        <div class="av-griglia">${ORDINE.map(htmlCasella).join("")}</div>
        <div class="av-terra"></div>
      </div>
      <div class="av-piede">
        <p class="nota">Una casella al giorno dal 1° al 24 dicembre, il 25 c'è il regalo di Natale. Dentro ci sono monete, bustine, frammenti, potenziatori, oggetti dello zaino e <b>4 cosmetici di Natale</b> che non si trovano da nessun'altra parte.
        Se salti un giorno puoi recuperare la casella con ${RECUPERO} monete, fino al 6 gennaio. Ogni casella dà anche 40 punti livello.</p>
        <div class="av-completo ${stato().completo ? "fatto" : ""}"><span>${COMPLETO.ico}</span><div><b>Apri tutte e 25 le caselle</b><small>${stato().completo ? "Fatto! Hai ricevuto " + COMPLETO.testo + "." : `Regalo extra: ${COMPLETO.testo} · ne hai aperte ${n}/25${rec.length ? ` · ${rec.length} da recuperare` : ""}`}</small></div></div>
      </div>
    </div>`, { tipo: "avvento" });
    ultima = 0;
  }

  // ---- sulla Strada ----
  function htmlStrada() {
    if (!visibile()) return "";
    const o = oggi(), n = stato().aperte.length, rec = daRecuperare();
    let sotto, bottone, acceso = false;
    if (o === 0) { sotto = `Apre il 1° dicembre: mancano ${htmlConto(INIZIO)}`; bottone = "Sbircia"; }
    else if (oggiPronta()) { sotto = o >= 25 ? "È Natale: il regalo grande ti aspetta!" : `Oggi è il ${o} dicembre: la tua casella è pronta!`; bottone = o >= 25 ? "Apri il regalo" : "Apri la casella"; acceso = true; }
    else if (o <= 24) { sotto = `Casella di oggi aperta ✓ · prossima tra ${htmlConto(prossimaApertura())}${rec.length ? ` · ${rec.length} da recuperare` : ""}`; bottone = "Calendario"; }
    else { sotto = `Buone feste! Hai aperto ${n}/25 caselle${rec.length ? ` · ${rec.length} si recuperano fino al 6 gennaio` : ""}`; bottone = "Calendario"; }
    return `<div class="avvento-strada ${acceso ? "pronto" : ""}"><div class="av-luci" aria-hidden="true">${lucine(14)}</div><span class="av-albero">🎄</span><div><small>Calendario dell'Avvento${o ? ` · ${n}/25 aperte` : ""}</small><b>${o === 0 ? "Sta per arrivare dicembre!" : "Calendario dell'Avvento"}</b><span class="nota">${sotto}</span></div>
      <button class="btn piccolo ${acceso ? "primario" : ""}" data-avvento-vedi>${bottone}</button>${acceso ? `<i class="av-punto"></i>` : ""}</div>`;
  }

  document.addEventListener("click", e => {
    const t = e.target.closest && e.target.closest("[data-avvento-vedi],[data-avvento-apri],[data-avvento-info]");
    if (!t) return;
    if (t.dataset.avventoInfo) { const g = +t.dataset.avventoInfo; mostraAvviso(`${g === 25 ? "Natale" : `${g} dicembre`}: ${PREMI[g].testo}.`); return; }
    if (t.dataset.avventoApri) apriCasella(+t.dataset.avventoApri, t); else apri();
  });

  return { ANNO, PREMI, COMPLETO, oggi, oggiPronta, apri, apriCasella, htmlStrada, visibile, _mezzanotte: mezzanotte };
})();
