// ============================================================
//  EXTRA (nov 2026): maestria delle carte, Arena, gradi della stagione, vetrina e statistiche,
//  frammenti, offerte speciali del negozio e cosmetici.
// ============================================================

const attivoExtra = () => typeof S !== "undefined" && S && !S.admin && S.profilo && S.profilo.nome;
const num = x => Number(x) || 0;

// ---------------- Cosmetici ----------------
// Non cambiano la forza: cornici per l'avatar, colore del nome, sfondo della vetrina. Si vedono anche in classifica.
const Cosmetici = (() => {
  const capitoloFatto = k => STORIA.length > k && k >= 0 && stelleTappa(k, STORIA[k].tappe.length - 1) > 0;
  const CAT = {
    // cornici dell'avatar
    "cornice-neon":      { tipo: "cornice", nome: "Cornice Neon", prezzo: 800 },
    "cornice-fiamme":    { tipo: "cornice", nome: "Cornice di Fiamme", prezzo: 1200 },
    "cornice-ghiaccio":  { tipo: "cornice", nome: "Cornice di Ghiaccio", prezzo: 1200 },
    "cornice-oro":       { tipo: "cornice", nome: "Cornice d'Oro", da: "Livello giocatore 30" },
    "cornice-arcobaleno":{ tipo: "cornice", nome: "Cornice Arcobaleno", da: "Livello giocatore 50" },
    "cornice-numero1":   { tipo: "cornice", nome: "Cornice del Numero Uno", da: "Livello giocatore 100" },
    "cornice-maestro":   { tipo: "cornice", nome: "Cornice del Maestro (vecchia)", da: "Non si sblocca più: ora la maestria dà la cornice alla carta" },
    "cornice-diamante":  { tipo: "cornice", nome: "Cornice Diamante", da: "Grado Diamante in una stagione" },
    "cornice-leggenda":  { tipo: "cornice", nome: "Cornice Leggenda", da: "Grado Leggenda in una stagione" },
    "cornice-neve":      { tipo: "cornice", nome: "Cornice di Neve", da: "Calendario dell'Avvento (8 dicembre)" },
    // dic 2026: esclusivi del pass «Natale in città» (stagione 2): solo a dicembre 2026, poi non si trovano più
    "cornice-ghirlanda": { tipo: "cornice", nome: "Cornice Ghirlanda", da: "Pass «Natale in città», livello 25 (dicembre 2026)" },
    "nome-cometa":       { tipo: "nome", nome: "Nome Stella Cometa", da: "Pass «Natale in città», livello 45 (dicembre 2026)" },
    "sfondo-villaggio":  { tipo: "sfondo", nome: "Sfondo Villaggio innevato", da: "Pass «Natale in città», livello 85 (dicembre 2026)" },
    // 28 dic 2026: premi esclusivi per i pass creati dal pannello admin (stagioni.js): non si comprano
    "cornice-ologramma": { tipo: "cornice", nome: "Cornice Ologramma", da: "Premio esclusivo di un pass battaglia" },
    "cornice-plasma":    { tipo: "cornice", nome: "Cornice Plasma", da: "Premio esclusivo di un pass battaglia" },
    "nome-cyber":        { tipo: "nome", nome: "Nome Cyber", da: "Premio esclusivo di un pass battaglia" },
    "nome-glitch":       { tipo: "nome", nome: "Nome Glitch", da: "Premio esclusivo di un pass battaglia" },
    "sfondo-arena":      { tipo: "sfondo", nome: "Sfondo Metropoli 2099", da: "Premio esclusivo di un pass battaglia" },
    "sfondo-base":       { tipo: "sfondo", nome: "Sfondo Base spaziale", da: "Premio esclusivo di un pass battaglia" },
    "cc-circuito":       { tipo: "carta", nome: "Cornice carta Circuito", da: "Premio esclusivo di un pass battaglia", desc: "Piste di luce azzurra che corrono lungo il bordo." },
    "cc-ologramma":      { tipo: "carta", nome: "Cornice carta Ologramma", da: "Premio esclusivo di un pass battaglia", desc: "Azzurro e magenta che scorrono come un ologramma." },
    // colore del nome
    "nome-neon":         { tipo: "nome", nome: "Nome Neon", prezzo: 900 },
    "nome-dorato":       { tipo: "nome", nome: "Nome Dorato", prezzo: 1500 },
    "nome-fuoco":        { tipo: "nome", nome: "Nome di Fuoco", da: "Livello giocatore 40" },
    "nome-arcobaleno":   { tipo: "nome", nome: "Nome Arcobaleno", da: "Livello giocatore 70" },
    "nome-arena":        { tipo: "nome", nome: "Nome del Campione d'Arena", da: "7 vittorie nell'Arena" },
    "nome-natale":       { tipo: "nome", nome: "Nome Natalizio", da: "Calendario dell'Avvento (14 dicembre)" },
    // sfondo della vetrina
    "sfondo-tramonto":   { tipo: "sfondo", nome: "Sfondo Tramonto", prezzo: 600 },
    "sfondo-citta":      { tipo: "sfondo", nome: "Sfondo Città di Notte", prezzo: 600 },
    "sfondo-galassia":   { tipo: "sfondo", nome: "Sfondo Galassia", prezzo: 1000 },
    "sfondo-oro":        { tipo: "sfondo", nome: "Sfondo d'Oro", da: "Livello giocatore 60" },
    "sfondo-noiverso":   { tipo: "sfondo", nome: "Sfondo Noiverso", da: "Livello giocatore 90" },
    "sfondo-natale":     { tipo: "sfondo", nome: "Sfondo Notte di Natale", da: "Calendario dell'Avvento (21 dicembre)" },
    // cornici delle carte: una volta sbloccate si mettono su tutte le carte che vuoi (dal dettaglio della carta)
    "cc-neon":           { tipo: "carta", nome: "Cornice carta Neon", prezzo: 700 },
    "cc-ghiaccio":       { tipo: "carta", nome: "Cornice carta di Ghiaccio", prezzo: 1000 },
    "cc-sakura":         { tipo: "carta", nome: "Cornice carta Sakura", prezzo: 1200 },
    "cc-oro":            { tipo: "carta", nome: "Cornice carta d'Oro", prezzo: 1600 },
    // nov 2026: tante cornici nuove nel negozio (Cosmetici.htmlNegozio)
    "cc-legno":          { tipo: "carta", nome: "Cornice carta di Legno", prezzo: 500, desc: "Legno scuro con i chiodini agli angoli." },
    "cc-argento":        { tipo: "carta", nome: "Cornice carta d'Argento", prezzo: 800, desc: "Argento lucidato che luccica." },
    "cc-caramella":      { tipo: "carta", nome: "Cornice carta Caramella", prezzo: 900, desc: "Strisce bianche e rosse che girano." },
    "cc-pixel":          { tipo: "carta", nome: "Cornice carta Pixel", prezzo: 1000, desc: "A scacchi come un videogioco a 8 bit." },
    "cc-smeraldo":       { tipo: "carta", nome: "Cornice carta Smeraldo", prezzo: 1100, desc: "Verde gemma, con due smeraldi incastonati." },
    "cc-rubino":         { tipo: "carta", nome: "Cornice carta Rubino", prezzo: 1100, desc: "Rosso gemma, con due rubini incastonati." },
    "cc-zaffiro":        { tipo: "carta", nome: "Cornice carta Zaffiro", prezzo: 1100, desc: "Blu gemma, con due zaffiri incastonati." },
    "cc-veleno":         { tipo: "carta", nome: "Cornice carta Veleno", prezzo: 1200, desc: "Verde tossico che cola dall'alto." },
    "cc-oceano":         { tipo: "carta", nome: "Cornice carta Oceano", prezzo: 1300, desc: "Onde che scorrono tutto intorno." },
    "cc-notte":          { tipo: "carta", nome: "Cornice carta Notte stellata", prezzo: 1300, desc: "Blu notte con le stelline che brillano." },
    "cc-lava":           { tipo: "carta", nome: "Cornice carta di Lava", prezzo: 1400, desc: "Roccia scura e lava che pulsa." },
    "cc-tempesta":       { tipo: "carta", nome: "Cornice carta Tempesta", prezzo: 1500, desc: "Scariche elettriche e fulmini agli angoli." },
    "cc-ombra":          { tipo: "carta", nome: "Cornice carta Ombra", prezzo: 1700, desc: "Fumo viola e nero che respira." },
    "cc-aurora":         { tipo: "carta", nome: "Cornice carta Aurora boreale", prezzo: 2000, desc: "Verde e viola che girano come l'aurora." },
    "cc-prisma":         { tipo: "carta", nome: "Cornice carta Prisma", prezzo: 2400, desc: "Arcobaleno che gira e un riflesso che attraversa la carta." },
    "cc-reale":          { tipo: "carta", nome: "Cornice carta Reale", prezzo: 3000, desc: "Velluto viola, filo d'oro e la corona in cima." },
    "cc-natale":         { tipo: "carta", nome: "Cornice carta di Natale", da: "Calendario dell'Avvento (24 dicembre)" },
    "cc-lucine":         { tipo: "carta", nome: "Cornice carta Lucine", da: "Pass «Natale in città», livello 65 (dicembre 2026)", desc: "Un filo di lucine colorate che si accendono a turno." },
    "cc-leggenda":       { tipo: "carta", nome: "Cornice carta Leggenda", da: "Storia · Livello Leggenda (boss finale)", desc: "Oro e porpora, con la corona: per chi ha finito il Livello Leggenda." },
    "cc-fiamme":         { tipo: "carta", nome: "Cornice carta di Fiamme", da: "Livello giocatore 35" },
    "cc-galassia":       { tipo: "carta", nome: "Cornice carta Galassia", da: "Livello giocatore 55" },
    "cc-arcobaleno":     { tipo: "carta", nome: "Cornice carta Arcobaleno", da: "Livello giocatore 80" },
    "cc-diamante":       { tipo: "carta", nome: "Cornice carta Diamante", da: "Grado Platino in una stagione" },
    // 29 dic 2026: i retri delle carte (disegni in stili.js). Mai nelle bustine: negozio, livelli del giocatore o un traguardo (se = quando si sblocca da solo)
    "rt-griglia":        { tipo: "retro", nome: "Dorso Tramonto 8-bit", prezzo: 400 },
    "rt-esagoni":        { tipo: "retro", nome: "Dorso Alveare", prezzo: 600 },
    "rt-tigre":          { tipo: "retro", nome: "Dorso Tigre", prezzo: 800 },
    "rt-onde":           { tipo: "retro", nome: "Dorso Onde", prezzo: 900 },
    "rt-graffiti":       { tipo: "retro", nome: "Dorso Graffiti", prezzo: 1100 },
    "rt-drago":          { tipo: "retro", nome: "Dorso Drago", prezzo: 1400 },
    "rt-colosseo":       { tipo: "retro", nome: "Dorso Colosseo", prezzo: 1700 },
    "rt-oro":            { tipo: "retro", nome: "Dorso Oro puro", prezzo: 2500 },
    // 30 dic 2026: pezzi di lusso (animati): si comprano solo nella settimana in cui sono in vetrina (arredi.js)
    "rt-lx-nero":        { tipo: "retro", nome: "Dorso Buco nero", prezzo: 25000, lusso: true, desc: "La luce gli gira intorno e non esce più." },
    "rt-lx-ologramma":   { tipo: "retro", nome: "Dorso Ologramma", prezzo: 30000, lusso: true, desc: "Cambia colore di continuo, come un ologramma vero." },
    "rt-lx-abisso":      { tipo: "retro", nome: "Dorso Abisso", prezzo: 35000, lusso: true, desc: "Le onde si muovono una sopra l'altra." },
    "rt-lx-ingranaggi":  { tipo: "retro", nome: "Dorso Ingranaggi d'oro", prezzo: 40000, lusso: true, desc: "Un orologio aperto, con le ruote che girano." },
    "rt-lx-fenice":      { tipo: "retro", nome: "Dorso Fenice", prezzo: 45000, lusso: true, desc: "Le fiamme salgono e non si spengono." },
    "rt-lx-supernova":   { tipo: "retro", nome: "Dorso Supernova", prezzo: 60000, lusso: true, desc: "Una stella che esplode senza finire mai." },
    "cc-lx-plasma":      { tipo: "carta", nome: "Cornice carta Plasma", prezzo: 30000, lusso: true, desc: "Cornice: la luce viola e azzurra gira tutto intorno." },
    "cc-lx-vuoto":       { tipo: "carta", nome: "Cornice carta del Vuoto", prezzo: 35000, lusso: true, desc: "Cornice: nera come lo spazio, con un filo bianco che corre." },
    "cc-lx-fenice":      { tipo: "carta", nome: "Cornice carta Fenice", prezzo: 45000, lusso: true, desc: "Cornice: ali di fuoco ai lati e fiamme vive." },
    "cc-lx-imperiale":   { tipo: "carta", nome: "Cornice carta Imperiale", prezzo: 60000, lusso: true, desc: "Cornice: oro pieno, corona, ali e diamanti." },
    // tavoli di battaglia
    "tv-smeraldo":       { tipo: "tavolo", nome: "Tavolo Smeraldo", prezzo: 5000, desc: "Neon verde gemma" },
    "tv-sakura":         { tipo: "tavolo", nome: "Tavolo Sakura", prezzo: 6000, desc: "Neon rosa e petali che cadono" },
    "tv-ghiaccio":       { tipo: "tavolo", nome: "Tavolo Ghiaccio", prezzo: 7000, desc: "Neon bianchi e neve" },
    "tv-matrice":        { tipo: "tavolo", nome: "Tavolo Matrice", prezzo: 8000, desc: "Codice verde che piove" },
    "tv-tempesta":       { tipo: "tavolo", nome: "Tavolo Tempesta", prezzo: 9000, desc: "Pioggia e fulmini" },
    "tv-abisso":         { tipo: "tavolo", nome: "Tavolo Abisso", prezzo: 10000, desc: "In fondo al mare, con le bolle" },
    "tv-lava":           { tipo: "tavolo", nome: "Tavolo Lava", prezzo: 12000, desc: "Crepe di lava e braci" },
    "tv-cosmo":          { tipo: "tavolo", nome: "Tavolo Cosmo", prezzo: 13500, desc: "Nebulose e stelle" },
    "tv-reale":          { tipo: "tavolo", nome: "Tavolo Reale", prezzo: 15000, desc: "Neon d'oro e polvere d'oro" },
    // animazioni di vittoria
    "vt-coriandoli":     { tipo: "vittoria", nome: "Vittoria Coriandoli", prezzo: 3000, desc: "Due cannoni dai lati" },
    "vt-petali":         { tipo: "vittoria", nome: "Vittoria Petali", prezzo: 3500, desc: "Il vento dei ciliegi" },
    "vt-oro":            { tipo: "vittoria", nome: "Vittoria Pioggia d'oro", prezzo: 4000, desc: "Monete dappertutto" },
    "vt-fuochi":         { tipo: "vittoria", nome: "Vittoria Fuochi d'artificio", prezzo: 5000, desc: "Razzi e botti" },
    "vt-disco":          { tipo: "vittoria", nome: "Vittoria Discoteca", prezzo: 5500, desc: "Palla a specchi e fari" },
    "vt-tempesta":       { tipo: "vittoria", nome: "Vittoria Tempesta", prezzo: 6000, desc: "Fulmini sul campo" },
    "vt-cosmo":          { tipo: "vittoria", nome: "Vittoria Supernova", prezzo: 7000, desc: "Un viaggio tra le stelle" },
    "vt-fenice":         { tipo: "vittoria", nome: "Vittoria Fenice", prezzo: 7500, desc: "Vola e lascia il fuoco" },
    "vt-trionfo":        { tipo: "vittoria", nome: "Vittoria Trionfo", prezzo: 8000, desc: "La tua carta più forte che esulta" },
    "rt-scintilla":      { tipo: "retro", nome: "Dorso Scintilla", da: "Livello giocatore 10" },
    "rt-vortice":        { tipo: "retro", nome: "Dorso Vortice", da: "Livello giocatore 25" },
    "rt-tempesta":       { tipo: "retro", nome: "Dorso Tempesta", da: "Livello giocatore 45" },
    "rt-galassia":       { tipo: "retro", nome: "Dorso Galassia", da: "Livello giocatore 65" },
    "rt-diamante":       { tipo: "retro", nome: "Dorso Diamante", da: "Livello giocatore 85" },
    "rt-strada":         { tipo: "retro", nome: "Dorso Notte in città", da: "Finisci il capitolo 5 della storia", se: () => capitoloFatto(4) },
    "rt-corona":         { tipo: "retro", nome: "Dorso Corona", da: "Finisci tutta la storia", se: () => capitoloFatto(STORIA.length - 1) },
    "rt-duello":         { tipo: "retro", nome: "Dorso Duello", da: "Vinci 10 partite dal vivo", se: () => (S.stats.vinteVivo || 0) >= 10 },
    "rt-boss":           { tipo: "retro", nome: "Dorso Teschio", da: "Batti 10 boss del giorno", se: () => (S.stats.bossGiorno || 0) >= 10 },
    "rt-album":          { tipo: "retro", nome: "Dorso Collezionista", da: "Trova 300 carte diverse", se: () => possedute().length >= 300 },
    "rt-firma":          { tipo: "retro", nome: "Dorso Firma", da: "Porta una carta allo stile 10", se: () => Object.values(S.stile || {}).some(x => x && x.n >= 10) },
  };
  // la Cornice del Maestro è unica: non si compra e non si trova, la ha solo la carta con 5 stelle di maestria
  const MAESTRO = "cc-maestro";
  const NOMI_CARTA = Object.assign({ [MAESTRO]: "Cornice del Maestro" }, Object.fromEntries(Object.entries(CAT).filter(([, v]) => v.tipo === "carta").map(([k, v]) => [k, v.nome.replace(/^Cornice carta (d'|di )?/, "").replace(/^./, x => x.toUpperCase())])));
  const TIPI = { cornice: "Cornice dell'avatar", nome: "Colore del nome", sfondo: "Sfondo della vetrina" };
  const stato = () => { if (!S.cosm || typeof S.cosm !== "object") S.cosm = { have: {}, cornice: "", nome: "", sfondo: "" }; return S.cosm; };
  const ha = id => !!stato().have[id];
  function sblocca(id, avvisa = true) {
    if (!CAT[id] || ha(id)) return false;
    const s = stato(); S.cosm = Object.assign({}, s, { have: Object.assign({}, s.have, { [id]: true }) });
    if (CAT[id].tipo !== "carta" && !S.cosm[CAT[id].tipo]) S.cosm[CAT[id].tipo] = id;   // il primo di un tipo si mette da solo
    if (avvisa) setTimeout(() => mostraAvviso(CAT[id].tipo === "carta" ? `Nuova ${CAT[id].nome}! La metti dal dettaglio di ogni carta.` : CAT[id].tipo === "retro" ? `Sbloccato: ${CAT[id].nome}! Lo metti aprendo un mazzo, tasto «Icona e dorso».` : `Nuovo cosmetico: ${CAT[id].nome}! Lo trovi nel profilo.`), 900);
    return true;
  }
  function usa(tipo, id) { const s = stato(); if (id && (!(ha(id) || S.admin) || !CAT[id] || CAT[id].tipo !== tipo)) return; S.cosm = Object.assign({}, s, { [tipo]: id || "" }); salva(); Archivio.pubblicaClassifica(); aggiornaTesta(); }
  // classi CSS (anche per gli altri giocatori, dai dati della classifica)
  const classeCornice = id => CAT[id] && CAT[id].tipo === "cornice" ? `cosm-${id}` : "";
  const classeNome = id => CAT[id] && CAT[id].tipo === "nome" ? `cosm-${id}` : "";
  const classeSfondo = id => CAT[id] && CAT[id].tipo === "sfondo" ? `cosm-${id}` : "";
  // cornice di una carta (solo se valida: quella del Maestro solo con 5 stelle su quella carta)
  const valida = (cartaId, cc) => Stili.FIRMA[cc] ? Stili.ha(cartaId, cc) : S.admin ? !!NOMI_CARTA[cc] : cc === MAESTRO ? typeof Maestria !== "undefined" && Maestria.stelle(cartaId) >= 5 : !!(CAT[cc] && CAT[cc].tipo === "carta" && ha(cc));
  function corniceCarta(cartaId) { const cc = (stato().carte || {})[cartaId]; return cc && valida(cartaId, cc) ? cc : ""; }
  function mettiCarta(cartaId, cc) {
    const s = stato(), carte = Object.assign({}, s.carte); if (cc) carte[cartaId] = cc; else delete carte[cartaId];
    S.cosm = Object.assign({}, s, { carte });
  }
  function usaCarta(cartaId, cc) { if (cc && !valida(cartaId, cc)) return; mettiCarta(cartaId, cc); salva(); apriDettaglio(cartaId); disegnaQuieto(); }
  // il "telaio" sopra l'immagine della carta (anche per le carte degli amici, con la loro cornice)
  const htmlTelaio = (cc, cartaId) => Stili.FIRMA[cc] ? cartaId && PER_ID[cartaId] ? `<i class="cc-telaio ${Telai.classeFirma(PER_ID[cartaId].serie, +cc.slice(-1))}" aria-hidden="true"></i>` : "" : cc && NOMI_CARTA[cc] ? `<i class="cc-telaio ${cc}" aria-hidden="true"></i>${cc === MAESTRO ? `<i class="cc-deco" aria-hidden="true"><span>MAESTRO</span></i>` : ""}` : "";
  function htmlSceltaCarta(cartaId) {
    if (!S.carte[cartaId]) return "";
    const attuale = corniceCarta(cartaId), maestro = valida(cartaId, MAESTRO), firme = Object.keys(Stili.FIRMA).filter(k => valida(cartaId, k));
    const mie = Object.keys(CAT).filter(id => CAT[id].tipo === "carta" && valida(cartaId, id)), b = (k, n) => `<button class="st-b" data-cc-usa="${cartaId}:${k}" aria-pressed="${attuale === k}">${n}</button>`;
    return `<div class="st-fila"><b>Cornice</b><div>${b("", "Senza")}${firme.map(k => b(k, Stili.FIRMA[k])).join("")}${maestro ? b(MAESTRO, "★ Maestro") : ""}${mie.map(id => b(id, esc(NOMI_CARTA[id]))).join("")}</div>
      ${mie.length ? "" : `<p class="nota piccola">Le altre cornici si comprano nel negozio (Stile) o si prendono salendo di livello, e vanno su qualsiasi carta. Quella del Maestro arriva con 5 stelle di maestria.</p>`}</div>`;
  }
  // ---- negozio: tutte le cornici delle carte (e gli altri cosmetici in vendita), sempre lì ----
  function compra(id, el) {
    const x = CAT[id]; if (!attivoExtra() || !x || !x.prezzo || ha(id) || S.monete < x.prezzo || (x.lusso && !Arredi.settimana().includes(id))) return;
    S.monete -= x.prezzo; sblocca(id, false); salva(); aggiornaTesta(); Archivio.pubblicaClassifica(); disegna();
    if (el) { const [px, py] = FX.centro(el); FX.esplosione(px, py, { n: 40, forma: "moneta", colori: ["#f2c14e", "#fff3c4"], velocita: 7, dimensione: 6 }); }
    if (x.tipo === "retro") Zone.mettiRetro(id);
    mostraAvviso(x.tipo === "carta" ? `Comprata: ${x.nome}! La metti dal dettaglio di ogni carta.` : x.tipo === "retro" ? `Comprato: ${x.nome}! È già sul mazzo in uso.` : x.tipo === "tavolo" || x.tipo === "vittoria" ? `Comprato: ${x.nome}! È già in uso.` : `Comprato: ${x.nome}! Lo metti dal tuo profilo.`);
  }
  // tutti i retri: in uso, tuoi, in vendita, da sbloccare. Si usa nel negozio e nel foglio dei Mazzi
  function htmlRetri() {
    const uso = Stili.mioRetro(), CR = id => CAT[id] || { nome: "Dorso Noiverso" }, mio = id => id === "rt-noi" || ha(id) || S.admin, ord = id => mio(id) ? 0 : CR(id).prezzo ? 1 : 2;
    return `<div class="rt-griglia-lista">${Object.keys(Stili.RETRI).filter(id => !CR(id).lusso || mio(id)).sort((a, b) => ord(a) - ord(b) || (CR(a).prezzo || 0) - (CR(b).prezzo || 0)).map(id => `<div class="rt-voce${id === uso ? " usa" : ""}${mio(id) ? "" : " no"}">${Stili.htmlRetro(id)}<b>${esc(CR(id).nome.replace("Dorso ", ""))}</b>${id === uso ? `<em>In uso</em>` : mio(id) ? `<button class="btn piccolo" data-retro="${id}">Usa</button>` : CR(id).prezzo ? `<button class="btn piccolo oro" data-fx="monete" data-retro="${id}" ${S.monete >= CR(id).prezzo ? "" : "disabled"}>${CR(id).prezzo} <i class="moneta-ico"></i></button>` : `<small>🔒 ${esc(CR(id).da)}</small>`}</div>`).join("")}</div>`;
  }
  addEventListener("click", e => { const t = e.target.closest && e.target.closest("[data-retro]"); if (!t || t.disabled) return; const id = t.dataset.retro; if (id !== "rt-noi" && !ha(id) && !S.admin) compra(id, t); else Zone.mettiRetro(id); Zone.aggiornaRetri(); });
  function htmlNegozio() {
    if (!attivoExtra()) return "";
    const sq = squadraAttiva().carte.filter(Boolean), prova = PER_ID[sq[0]] || possedute()[0] || CARTE[0];
    const carte = Object.keys(CAT).filter(id => CAT[id].tipo === "carta" && !CAT[id].lusso), inVendita = carte.filter(id => CAT[id].prezzo).sort((a, b) => CAT[a].prezzo - CAT[b].prezzo), altre = carte.filter(id => !CAT[id].prezzo);
    const bottone = id => ha(id) ? `<span class="cc-tua">✓ Già tua</span>` : `<button class="btn primario" data-fx="monete" data-cosm-compra="${id}" ${S.monete >= CAT[id].prezzo ? "" : "disabled"}>${CAT[id].prezzo} <i class="moneta-ico"></i></button>`;
    const profilo = Object.keys(CAT).filter(id => CAT[id].prezzo && TIPI[CAT[id].tipo]);
    const zc = (cc) => `<div class="zc cc-prova">${Zone.htmlCartaZ(prova.id, { subito: 1, st: { c: cc } })}</div>`;
    const anteprima = id => CAT[id].tipo === "cornice" ? avatar(S.profilo.avatar, id, "grande") : CAT[id].tipo === "nome" ? `<b class="cosm-prova-nome ${classeNome(id)}">${esc(S.profilo.nome || "Nome")}</b>` : `<i class="cosm-prova-sfondo ${classeSfondo(id)}"></i>`;
    return `<div class="titolo-riga piccola"><h3>Dorsi delle carte</h3><p class="nota">Il disegno dietro le carte coperte: lo vede anche l'avversario. «Usa» lo mette sul mazzo in uso; per gli altri apri il mazzo in Carte › Mazzi.</p></div>${htmlRetri()}
      <div class="titolo-riga piccola"><h3>Cornici delle carte</h3><p class="nota">Le compri una volta e le metti su tutte le carte che vuoi, dal dettaglio della carta. Le vedono anche gli amici, in classifica e in battaglia. Non cambiano la forza.</p></div>
      <div class="vetrina cc-vetrina">${inVendita.map(id => `<div class="prodotto cc-prodotto ${ha(id) ? "cc-mia" : ""}">
          ${zc(id)}
          <b>${esc(NOMI_CARTA[id])}</b><span class="nota">${esc(CAT[id].desc || "")}</span>
          <div class="prodotto-prezzi">${bottone(id)}</div></div>`).join("")}</div>
      <details class="cc-altre"><summary>Cornici che non si comprano (${altre.length + 1})</summary><div class="vetrina cc-vetrina">
        ${altre.map(id => `<div class="prodotto cc-prodotto ${ha(id) ? "cc-mia" : "cc-chiusa"}">${zc(id)}<b>${esc(NOMI_CARTA[id])}</b><span class="nota">${ha(id) ? "✓ Già tua" : "🔒 " + esc(CAT[id].da)}</span></div>`).join("")}
        <div class="prodotto cc-prodotto cc-chiusa">${zc(MAESTRO)}<b>Maestro</b><span class="nota">🔒 Solo sulla carta che arriva a 5 stelle di maestria (una per carta)</span></div>
      </div></details>
      <div class="titolo-riga piccola"><h3>Per il tuo profilo</h3><p class="nota">Cornice dell'avatar, colore del nome e sfondo della vetrina: li scegli dal tuo profilo e li vedono tutti in classifica.</p></div>
      <div class="vetrina cosm-vetrina">${profilo.map(id => `<div class="prodotto cosm-prodotto ${ha(id) ? "cc-mia" : ""}">
          <div class="cosm-prova">${anteprima(id)}</div><b>${esc(CAT[id].nome)}</b><span class="nota">${TIPI[CAT[id].tipo]}</span>
          <div class="prodotto-prezzi">${bottone(id)}</div></div>`).join("")}</div>`;
  }
  const avatar = (avatarId, corniceId, cls = "") => `<span class="cornice-avatar ${classeCornice(corniceId)}">${htmlAvatar(avatarId, cls)}</span>`;
  function htmlProfilo() {
    const s = stato();
    return Object.entries(TIPI).map(([tipo, nomeTipo]) => {
      const miei = Object.keys(CAT).filter(id => CAT[id].tipo === tipo && ha(id));
      return `<div class="cosm-riga"><b>${nomeTipo}</b><div class="filtri">
        <button class="chip" data-cosm-usa="${tipo}:" aria-pressed="${!s[tipo]}">Nessuno</button>
        ${miei.map(id => `<button class="chip cosm-chip" data-cosm-usa="${tipo}:${id}" aria-pressed="${s[tipo] === id}">${tipo === "nome" ? `<span class="${classeNome(id)}">${esc(CAT[id].nome)}</span>` : esc(CAT[id].nome)}</button>`).join("")}
        ${miei.length ? "" : `<span class="nota">Ancora nessuno: si trovano nel negozio, con i livelli, i gradi e l'Arena.</span>`}</div></div>`;
    }).join("") + (() => { const n = Object.keys(CAT).filter(id => CAT[id].tipo === "carta" && ha(id)).length, m = possedute().filter(c => Maestria.stelle(c.id) >= 5).length;
      return `<div class="cosm-riga"><b>Cornici delle carte</b><p class="nota">Ne hai ${n}${m ? `, più ${m} ${m === 1 ? "Cornice del Maestro" : "Cornici del Maestro"} (una per ogni carta con 5 stelle)` : ""}. Si mettono dal dettaglio di ogni carta.</p></div>`; })();
  }
  return { CAT, MAESTRO, compra, htmlNegozio, htmlRetri, corniceCarta, usaCarta, mettiCarta, htmlTelaio, htmlSceltaCarta, ha, sblocca, usa, stato, classeCornice, classeNome, classeSfondo, avatar, htmlProfilo };
})();

// ---------------- Maestria delle carte ----------------
// Ogni carta ha 5 obiettivi suoi. Ogni obiettivo raggiunto è una stella: monete, potenziatori, punti Fama e, alla quinta, la Cornice del Maestro per quella carta.
const Maestria = (() => {
  const OBIETTIVI = [
    { k: "v", n: 3,    testo: "Vinci 3 battaglie giocando questa carta", breve: "Vinci 3 battaglie", monete: piuMonete(25),  pot: 5,  fama: 10 },
    { k: "p", n: 100, testo: "Accumula 100 di potenza a fine partita con questa carta in campo", breve: "100 di potenza in tutto", monete: piuMonete(50), pot: 10, fama: 20 },
    { k: "o", n: 10,   testo: "Vinci 10 zone con questa carta dentro", breve: "Vinci 10 zone", monete: piuMonete(75), pot: 15, fama: 30 },
    { k: "f", n: 15,   testo: "Giocala in 15 partite", breve: "Giocala in 15 partite", monete: piuMonete(100), pot: 20, fama: 40 },
    { k: "v", n: 25,   testo: "Vinci 25 battaglie giocando questa carta", breve: "Vinci 25 battaglie", monete: piuMonete(150), pot: 30, fama: 60, frammenti: 30 },
  ];
  // p = potenza accumulata; chi aveva i «danni» della battaglia vecchia (1.500 = obiettivo) se li ritrova in proporzione: 750 danni = 50
  const dati = id => { const m = (S.maestria && S.maestria[id]) || { v: 0, p: 0, o: 0, f: 0, presi: [] }; return m.p === undefined ? Object.assign({}, m, { p: Math.round((+m.d || 0) / 15) }) : m; };
  const stelle = id => dati(id).presi.length;
  const totaleStelle = () => Object.values(S.maestria || {}).reduce((a, m) => a + ((m && m.presi) || []).length, 0);
  function fineBattaglia(vinto) {
    const L = typeof livelloAttuale !== "undefined" ? livelloAttuale : null;
    if (!attivoExtra() || !L || !B) return;
    const avvisi = [];
    for (const x of B.lati[0].squadra) {
      if (!x.usata || !S.carte[x.id]) continue;
      const st = x.st || {}, m = Object.assign({ v: 0, o: 0, f: 0, presi: [] }, dati(x.id));
      m.v += vinto ? 1 : 0; m.p += num(st.p); m.o += num(st.z); m.f += 1; delete m.d;
      OBIETTIVI.forEach((ob, i) => {
        if (m.presi.includes(i) || m[ob.k] < ob.n) return;
        m.presi = m.presi.concat(i);
        // potenziatori per questa carta; se è già al 30 non servono più e valgono 5 monete l'uno
        const al30 = infoCarta(x.id).liv >= LIVELLO_MAX, extra = al30 ? ob.pot * 5 : 0;
        daiPremio({ monete: ob.monete + extra });
        if (!al30) S.pot = Object.assign({}, S.pot, { [x.id]: num((S.pot || {})[x.id]) + ob.pot });
        if (ob.frammenti) Frammenti.aggiungi(ob.frammenti, false);
        Livello.guadagna(ob.fama);
        avvisi.push(`Maestria ${PER_ID[x.id].nome} ${"★".repeat(m.presi.length)}: ${al30 ? `+${ob.monete + extra} monete (è già al 30)` : `+${ob.pot} potenziatori ▲ e +${ob.monete} monete`}${ob.frammenti ? ` e ${ob.frammenti} frammenti` : ""}`);
        if (m.presi.length >= OBIETTIVI.length) {   // quinta stella: la Cornice del Maestro, solo per questa carta (e la mette subito)
          const s = Cosmetici.stato(); S.cosm = Object.assign({}, s, { carte: Object.assign({}, s.carte, { [x.id]: Cosmetici.MAESTRO }) });
          avvisi.push(`${PER_ID[x.id].nome} ha 5 stelle: sblocca la Cornice del Maestro, solo sua!`);
        }
      });
      S.maestria = Object.assign({}, S.maestria, { [x.id]: m });
    }
    avvisi.slice(0, 3).forEach((t, i) => setTimeout(() => mostraAvviso(t), 2600 + i * 2200));
  }
  // dic 2026: compatta, sotto la foto della carta: ogni obiettivo su una riga con la barra di avanzamento come sfondo
  function htmlDettaglio(id) {
    if (!S.carte[id] || S.admin) return "";
    const m = dati(id);
    return `<div class="maestria-box"><div class="mae-testa"><b>Maestria</b><span>${"★".repeat(m.presi.length)}<i>${"★".repeat(OBIETTIVI.length - m.presi.length)}</i></span></div>
      <ul>${OBIETTIVI.map((ob, i) => { const v = Math.min(ob.n, m[ob.k] || 0), ok = m.presi.includes(i), p = ok ? 100 : Math.round(v / ob.n * 100);
        return `<li class="${ok ? "fatto" : ""}" style="--p:${p}%" title="${esc(ob.testo)}"><span>${ok ? "★" : "☆"} ${esc(ob.breve)}</span>
          <small>+${ob.pot}▲ +${ob.monete}🪙${ob.frammenti ? ` +${ob.frammenti}◈` : ""}</small><em>${ok ? "✓ fatto" : `${v.toLocaleString("it-IT")}/${ob.n.toLocaleString("it-IT")}`}</em></li>`; }).join("")}</ul>
      <p class="nota">Si prendono giocando con questa carta in campo. I ▲ sono per lei (al 30 diventano monete). 5 stelle: Cornice del Maestro, solo sua.</p></div>`;
  }
  return { OBIETTIVI, stelle, totaleStelle, fineBattaglia, htmlDettaglio };
})();

// ---------------- Frammenti ◈ ----------------
// Dosati: arrivano solo dai doppioni di carte già al 30 (oltre alle monete di sempre), dall'Arena e dalla maestria.
// Servono a creare una carta che NON hai ancora (non copie in più): così l'album si completa anche senza fortuna,
// ma resta un traguardo da giocatore che ha già tanto.
// Esempio: una bustina normale con tutte le carte al 30 dà in media circa 16 ◈; una leggendaria a scelta ne costa 1500 (circa 90 bustine).
const Frammenti = (() => {
  const DA_DOPPIONE = { comune: 2, rara: 4, epica: 10, leggendaria: 25, jolly: 12 };
  const COSTO = { comune: 100, rara: 250, epica: 600, leggendaria: 1500, jolly: 2000 };   // nov 2026: Jolly 900→2000 (non si comprano e nelle bustine sono rarissimi: i frammenti sono l'unica strada sicura)
  const quanti = () => num(S.framm);
  function aggiungi(n, avvisa = true) { if (!attivoExtra() || !(n > 0)) return; S.framm = quanti() + Math.round(n); if (avvisa) setTimeout(() => mostraAvviso(`+${n} frammenti ◈ (ne hai ${S.framm}).`), 1200); }
  function daEsiti(esiti) { const n = (esiti || []).reduce((a, e) => a + num(e.framm), 0); aggiungi(n); }
  function crea(id, el) {
    const c = PER_ID[id]; if (!c || S.carte[id] || !attivoExtra()) return;
    const costo = COSTO[c.rarita]; if (quanti() < costo) { mostraAvviso(`Servono ${costo} frammenti.`); return; }
    S.framm = quanti() - costo; S.carte[id] = 1; S.liv[id] = S.liv[id] || 1; S.stats.create = num(S.stats.create) + 1;
    Livello.carteNuove([{ id, nuova: true }]);
    salva(); aggiornaTesta(); Archivio.pubblicaClassifica();
    if (el) { const [x, y] = FX.centro(el); FX.esplosione(x, y, { n: 70, forma: "stella", colori: ["#9ad8ff", "#ffffff", "#c9a4ff"], velocita: 8, dimensione: 6 }); }
    mostraAvviso(`${c.nome} creata con ${costo} frammenti!`); apriDettaglio(id);
  }
  // carta coperta dell'album: resta una sorpresa (vedi solo rarità e serie) finché non la crei
  function apriMistero(id) {
    const c = PER_ID[id]; if (!c || S.carte[id] || S.admin) return;
    const costo = COSTO[c.rarita], ok = quanti() >= costo;
    apriModale(`<div class="crea-box grande"><div class="crea-carta">${htmlCarta(c, { coperta: true })}</div>
      <div><span class="codice-tag">${esc(SERIE[c.serie].simbolo)} ${esc(SERIE[c.serie].nome)}${SERIE[c.serie].nome === RARITA[c.rarita].nome ? "" : ` · ${esc(RARITA[c.rarita].nome)}`}</span><h2>Carta da scoprire</h2>
      <p>Puoi crearla con i <b>frammenti ◈</b>: costa <b>${costo}</b> e ne hai <b>${quanti()}</b>.</p>
      <p class="nota">I frammenti arrivano dai doppioni delle carte già al livello 30 (comune 2, rara 4, epica 10, leggendaria 25, jolly 12), dall'Arena e dalla maestria. Si possono usare solo per le carte che non hai ancora.</p>
      <div class="azioni"><button class="btn ${ok ? "oro" : ""}" data-fx="stelle" data-crea="${id}" ${ok ? "" : "disabled"}>${ok ? `Crea con ${costo} ◈` : `Ti mancano ${costo - quanti()} ◈`}</button><button class="btn" data-azione="chiudi">Chiudi</button></div></div></div>`);
  }
  // toccando ◈ in alto: quanti ne hai, come si prendono e quanto costa ogni carta
  function apriInfo() {
    const q = quanti(), mancano = CARTE.filter(c => !S.carte[c.id]), creabili = mancano.filter(c => q >= COSTO[c.rarita]).length;
    apriModale(`<div class="framm-info"><div class="fi-ico">◈</div><h2>${q.toLocaleString("it-IT")} frammenti</h2>
      <p>Servono a <b>creare le carte che ti mancano</b>: nell'album tocca una carta coperta. Su ognuna c'è scritto quanti frammenti costa.</p>
      <table class="fi-tab"><thead><tr><th>Rarità</th><th>Costa</th><th>Doppione al 30 dà</th></tr></thead><tbody>
        ${[...ORDINE_RARITA, "jolly"].map(r => `<tr><td>${esc(RARITA[r].nome)}</td><td><b>◈ ${COSTO[r].toLocaleString("it-IT")}</b></td><td>+${DA_DOPPIONE[r]} ◈</td></tr>`).join("")}</tbody></table>
      <p class="nota">Arrivano dai doppioni delle carte già al livello 30, dall'Arena, dalla Leggenda e dalla quinta stella di maestria. Ti mancano ${mancano.length} carte${creabili ? `: <b>${creabili}</b> le puoi già creare` : ""}.</p>
      <div class="fi-cambio"><h3>Cambia in potenziatori universali ✪</h3>
        <p class="nota">Ogni <b>${PER_CAMBIO} ◈</b> diventano <b>1 ✪</b>, che vale come un potenziatore per <b>qualsiasi</b> carta. Utile se ti mancano poche carte e i frammenti avanzano.</p>
        <div class="azioni centro">${[1, 5, 25].map(n => `<button class="btn piccolo ${q >= n * PER_CAMBIO ? "oro" : ""}" data-fx="stelle" data-azione="framm-cambia" data-n="${n}" ${q >= n * PER_CAMBIO ? "" : "disabled"}>${n} ✪ · ${(n * PER_CAMBIO).toLocaleString("it-IT")} ◈</button>`).join("")}
          ${Math.floor(q / PER_CAMBIO) > 25 ? `<button class="btn piccolo oro" data-fx="stelle" data-azione="framm-cambia" data-n="${Math.floor(q / PER_CAMBIO)}">Tutti: ${Math.floor(q / PER_CAMBIO)} ✪</button>` : ""}</div></div>
      <div class="azioni centro"><button class="btn primario" data-azione="vai-album">Vai all'album</button><button class="btn" data-azione="chiudi">Chiudi</button></div></div>`);
  }
  // nov 2026: frammenti → potenziatori universali ✪ (20 a 1). Esempio: 500 ◈ diventano 25 ✪.
  const PER_CAMBIO = 20;
  function cambia(n, el) {
    n = Math.max(1, Math.floor(+n || 0));
    if (!attivoExtra() || S.admin) return;
    if (quanti() < n * PER_CAMBIO) { mostraAvviso(`Servono ${n * PER_CAMBIO} frammenti.`); return; }
    S.framm = quanti() - n * PER_CAMBIO; S.jolly = Math.max(0, Math.floor(S.jolly || 0)) + n;
    salva(); aggiornaTesta();
    if (el) { const [x, y] = FX.centro(el); FX.esplosione(x, y, { n: 40, forma: "stella", colori: ["#c9a4ff", "#ffffff", "#9ad8ff"], velocita: 6, dimensione: 5 }); }
    mostraAvviso(`${n * PER_CAMBIO} ◈ → ${n} potenziatori universali ✪ (ora ne hai ${S.jolly}).`); apriInfo();
  }
  return { DA_DOPPIONE, COSTO, quanti, aggiungi, daEsiti, crea, apriMistero, apriInfo, cambia, PER_CAMBIO };
})();

// ---------------- Statistiche e vetrina ----------------
const Vetrina = (() => {
  // dopo ogni battaglia: quante volte usi ogni carta e le ultime 10 partite
  function fineBattaglia(vinto) {
    const L = typeof livelloAttuale !== "undefined" ? livelloAttuale : null;
    if (!attivoExtra() || !L || !B) return;
    const usate = B.lati[0].squadra.filter(x => x.usata).map(x => x.id);
    if (!L.arena) { const usi = Object.assign({}, S.usi); for (const id of usate) usi[id] = num(usi[id]) + 1; S.usi = usi; }   // in Arena le carte non sono tue
    const tipo = L.storia ? "Storia" : L.vivo ? "Dal vivo" : L.amico ? "Amico" : L.bossGruppo ? "Boss di gruppo" : L.bossGiorno ? "Boss del giorno" : L.settimana ? "Settimana" : L.arena ? "Arena" : "Computer";
    const voce = { t: Date.now(), tipo, nome: String(L.nome || "").replace(/^Arena · /, "").slice(0, 40), vinto: !!vinto, sq: B.lati[0].squadra.map(x => x.id) };
    S.storico = [voce].concat(Array.isArray(S.storico) ? S.storico : []).slice(0, 10);
  }
  const preferita = () => { const e = Object.entries(S.usi || {}).filter(([id]) => PER_ID[id]).sort((a, b) => b[1] - a[1]); return e.length ? e[0][0] : ""; };
  const seriePreferita = () => { const t = {}; for (const [id, n] of Object.entries(S.usi || {})) if (PER_ID[id]) t[PER_ID[id].serie] = num(t[PER_ID[id].serie]) + n; const e = Object.entries(t).sort((a, b) => b[1] - a[1]); return e.length ? e[0][0] : ""; };
  const lista = () => (Array.isArray(S.vetrina) ? S.vetrina : []).filter(id => PER_ID[id] && S.carte[id]).slice(0, 3);
  function metti(i, id) { const v = lista().concat(["", "", ""]).slice(0, 3); v[i] = id && S.carte[id] ? id : ""; S.vetrina = v.filter(Boolean).filter((x, k, a) => a.indexOf(x) === k); salva(); Archivio.pubblicaClassifica(); apriProfilo(); }
  const pct = (v, p) => v + p ? Math.round(v / (v + p) * 100) : 0;
  const quando = t => { const m = Math.round((Date.now() - t) / 60000); return m < 60 ? `${Math.max(1, m)} min fa` : m < 1440 ? `${Math.round(m / 60)} h fa` : `${Math.round(m / 1440)} g fa`; };
  // nov 2026: le carte della vetrina come sono nella collezione (livello, lode, rarità dopo le ascese, olografica, Ultra,
  // cornice e stelle di maestria). Le mie le leggo dal salvataggio, quelle di un amico arrivano dal server.
  function cartaVetrina(id, d) {
    const c = PER_ID[id];
    if (d.mio) return htmlCarta(c, { piccola: true });
    const x = (Array.isArray(d.dett) ? d.dett : []).find(y => y && y.id === id);
    if (!x) return htmlCarta(c, { piccola: true, liv: 0, lode: false });
    return htmlCarta(c, { piccola: true, liv: Math.min(LIVELLO_MAX, num(x.liv) || 1), lode: !!x.lode, olo: !!x.olo, ultra: !!x.ultra && !!c.ultra,
      rar: rarDopo(c.rarita, num(x.asc)), stelle: Math.min(5, num(x.stelle)), cc: typeof x.cc === "string" && (Cosmetici.CAT[x.cc] || x.cc === Cosmetici.MAESTRO) ? x.cc : "" });
  }
  // il riquadro (anche per gli amici, dai dati della classifica)
  function htmlRiquadro(d) {
    const v = (d.vetrina || []).filter(id => PER_ID[id]);
    return `<div class="vetrina-profilo ${Cosmetici.classeSfondo(d.sfondo)}">
      <div class="vp-carte">${[0, 1, 2].map(i => v[i] ? cartaVetrina(v[i], d) : `<div class="vp-vuota">${d.mio ? "Scegli una carta" : "—"}</div>`).join("")}</div>
      <div class="vp-numeri">
        <div><b>${d.livello ? Livello.badge(d.livello, "mini") : "–"}</b><span>Livello</span></div>
        <div><b>${esc(Gradi.nome(num(d.punti)))}</b><span>Grado</span></div>
        <div><b>${pct(num(d.vittorie), num(d.sconfitte))}%</b><span>Vittorie (${num(d.vittorie)}/${num(d.vittorie) + num(d.sconfitte)})</span></div>
        <div><b>${num(d.stelle)} ★</b><span>Maestria</span></div>
        <div><b>${d.preferita && PER_ID[d.preferita] ? esc(PER_ID[d.preferita].nome) : "–"}</b><span>Carta più usata</span></div>
        <div><b>${d.serie && SERIE[d.serie] ? `${SERIE[d.serie].simbolo} ${esc(SERIE[d.serie].nome)}` : "–"}</b><span>Serie preferita</span></div>
      </div>
      <div class="vp-record"><span class="vp-record-tit">Record</span>
        <div><b>⚔️ ${d.arenaMax != null && (num(d.arenaMax) || num(d.arene)) ? `${num(d.arenaMax)} vittorie` : "–"}</b><span>Arena (su 7)</span></div>
      </div></div>`;
  }
  const miei = () => ({ mio: true, vetrina: lista(), sfondo: Cosmetici.stato().sfondo, livello: S.lv ? Livello.info().liv : 1, punti: Gradi.mieiPunti(), vittorie: S.stats.vittorie, sconfitte: S.stats.sconfitte, stelle: Maestria.totaleStelle(), preferita: preferita(), serie: seriePreferita(),
     arenaMax: S.stats.arenaMax, arene: S.stats.arene });
  function htmlProfilo() {
    if (S.admin) return "";
    const v = lista(), mie = possedute().slice().sort((a, b) => a.nome.localeCompare(b.nome));
    const scelta = i => `<select data-vetrina="${i}"><option value="">— vuoto —</option>${mie.map(c => `<option value="${c.id}" ${v[i] === c.id ? "selected" : ""}>${esc(c.nome)}</option>`).join("")}</select>`;
    const st = Array.isArray(S.storico) ? S.storico : [];
    return `<h3>La tua vetrina</h3><p class="nota">Le 3 carte che vuoi mostrare: le vedono gli amici toccando il tuo nome in classifica.</p>
      ${htmlRiquadro(miei())}
      <div class="vp-scelte">${[0, 1, 2].map(scelta).join("")}</div>
      <h3>Ultime partite</h3>
      ${st.length ? `<ul class="storico">${st.map(p => `<li class="${p.vinto ? "vinta" : "persa"}"><b>${p.vinto ? "Vinta" : "Persa"}</b><span>${esc(p.tipo)}${p.nome ? ` · ${esc(p.nome)}` : ""}</span><small>${quando(p.t)}</small></li>`).join("")}</ul>` : `<p class="nota">Ancora nessuna partita registrata.</p>`}
      <h3>Cosmetici</h3>${Cosmetici.htmlProfilo()}`;
  }
  // profilo di un amico (dalla riga della classifica)
  function apriAmico(r) {
    if (!r) return;
    apriModale(`<div class="profilo-modale"><div class="profilo-testa">${Cosmetici.avatar(String(r.avatar || ""), r.cornice, "grande")}<div><small>Giocatore</small>
      <h2 class="${Cosmetici.classeNome(r.stileNome)}">${esc(String(r.nome || "Giocatore"))}</h2>${r.titolo ? `<span class="nota">«${esc(r.titolo)}»</span>` : ""}</div></div>
      ${htmlRiquadro({ vetrina: r.vetrina || [], sfondo: r.sfondo, livello: num(r.livello), punti: num(r.punti), vittorie: num(r.vittorie), sconfitte: num(r.sconfitte), stelle: num(r.stelle), preferita: r.preferita, serie: r.seriePref,
        arenaMax: r.arenaMax, arene: r.arene, dett: r.vetrinaDett })}
      <div class="azioni centro">${r.id && r.id !== Archivio.uid ? `<button class="btn primario" data-fx="spinta" data-album-amico="${esc(r.id)}">📒 Vedi il suo album</button>${Chat.htmlTastoScrivi(r)}${Regali.htmlTasto(r)}` : ""}<button class="btn" data-azione="chiudi">Chiudi</button></div></div>`);
  }
  // nov 2026: l'album di un amico, letto dal server (album_amico): tutte le carte, con quanto le ha potenziate
  let albumA = null;
  async function apriAlbumAmico(id) {
    apriModale(`<div class="album-amico"><p class="nota">Apro l'album…</p></div>`);
    let d;
    try { d = await rpcSociale("album_amico", { amico: id }); }
    catch (e) { const el = $("#modale-corpo .album-amico"); if (el) el.innerHTML = `<p class="nota">Non riesco a leggere il suo album adesso. ${String(e && e.message || "").includes("function") ? "Hai eseguito di nuovo schema.sql su Supabase?" : "Riprova tra poco."}</p><div class="azioni centro"><button class="btn" data-azione="chiudi">Chiudi</button></div>`; return; }
    const carte = d && d.carte && typeof d.carte === "object" ? d.carte : {};
    const serie = ORDINE_ALBUM.filter(s => CARTE.some(c => c.serie === s));
    const conta = s => CARTE.filter(c => c.serie === s && carte[c.id]).length;
    albumA = { id, nome: String(d && d.nome || "Giocatore"), carte, serie: serie.find(s => conta(s)) || serie[0], solo: false };
    disegnaAlbumAmico();
  }
  function disegnaAlbumAmico() {
    const el = $("#modale-corpo .album-amico"); if (!el || !albumA) return;
    const A = albumA, C = A.carte, ids = Object.keys(C).filter(k => PER_ID[k]);
    const al30 = ids.filter(k => num(C[k][0]) >= LIVELLO_MAX).length, lode = ids.filter(k => C[k][1]).length;
    const nSerie = s => CARTE.filter(c => c.serie === s).length, hSerie = s => CARTE.filter(c => c.serie === s && C[c.id]).length;
    const lista = CARTE.filter(c => c.serie === A.serie && (!A.solo || C[c.id])).sort((a, b) => rangoRarita(b.rarita) - rangoRarita(a.rarita));
    const carta = c => { const x = C[c.id];
      if (!x) return `<div class="aa-carta">${htmlCarta(c, { piccola: true, coperta: true })}</div>`;
      const cc = typeof x[6] === "string" && (Cosmetici.CAT[x[6]] || x[6] === Cosmetici.MAESTRO) ? x[6] : "";
      return `<div class="aa-carta">${htmlCarta(c, { piccola: true, liv: Math.min(LIVELLO_MAX, num(x[0]) || 1), lode: !!x[1], olo: !!x[2], ultra: !!x[3] && !!c.ultra, rar: rarDopo(c.rarita, num(x[4])), stelle: Math.min(5, num(x[5])), cc })}</div>`; };
    el.innerHTML = `<span class="codice-tag">Album</span><h2>L'album di ${esc(A.nome)}</h2>
      <div class="aa-numeri"><div><b>${ids.length}<small>/${CARTE.length}</small></b><span>carte</span></div><div><b>${al30}</b><span>al livello 30</span></div><div><b>${lode}</b><span>con la lode</span></div></div>
      <div class="aa-filtri"><label class="filtro-ruolo"><span class="filtri-etichetta">Serie</span><select data-aa-serie aria-label="Serie">
        ${ORDINE_ALBUM.filter(s => nSerie(s)).map(s => `<option value="${s}" ${s === A.serie ? "selected" : ""}>${SERIE[s].simbolo} ${esc(SERIE[s].nome)} · ${hSerie(s)}/${nSerie(s)}</option>`).join("")}</select></label>
        <label class="aa-solo"><input type="checkbox" data-aa-solo ${A.solo ? "checked" : ""}> Solo quelle che ha</label></div>
      <div class="aa-griglia">${lista.length ? lista.map(carta).join("") : `<p class="nota">Di questa serie non ha ancora nessuna carta.</p>`}</div>
      <div class="azioni centro"><button class="btn" data-azione="chiudi">Chiudi</button></div>`;
  }
  document.addEventListener("change", e => {
    if (!albumA || !e.target.closest(".album-amico")) return;
    if (e.target.matches("[data-aa-serie]")) { albumA.serie = e.target.value; disegnaAlbumAmico(); }
    else if (e.target.matches("[data-aa-solo]")) { albumA.solo = e.target.checked; disegnaAlbumAmico(); }
  });
  return { fineBattaglia, preferita, seriePreferita, lista, metti, htmlProfilo, apriAmico, htmlRiquadro, apriAlbumAmico };
})();

// ---------------- Gradi della stagione ----------------
// Dai punti dal vivo del mese (quelli della classifica, calcolati dal server): Bronzo → Leggenda.
// A fine stagione (quando l'admin azzera la classifica) si riscuote il premio del grado più alto raggiunto.
const Gradi = (() => {
  const GRADI = [
    { nome: "Bronzo", da: 0, ico: "🥉", premio: null },
    { nome: "Argento", da: 9, ico: "🥈", premio: { monete: piuMonete(300) } },
    { nome: "Oro", da: 21, ico: "🥇", premio: { monete: piuMonete(600), bustine: { epica: 1 } } },
    { nome: "Platino", da: 36, ico: "💠", premio: { monete: piuMonete(1000), bustine: { epica: 2 } }, cosm: "cc-diamante" },
    { nome: "Diamante", da: 54, ico: "💎", premio: { monete: piuMonete(1500), bustine: { leggendaria: 1 } }, cosm: "cornice-diamante" },
    { nome: "Leggenda", da: 75, ico: "👑", premio: { monete: piuMonete(2500), bustine: { leggendaria: 1, ultra: 1 } }, cosm: "cornice-leggenda" },
  ];
  const indice = p => { let i = 0; GRADI.forEach((g, k) => { if (p >= g.da) i = k; }); return i; };
  const nome = p => `${GRADI[indice(p)].ico} ${GRADI[indice(p)].nome}`;
  const mieiPunti = () => { const r = typeof classificaDati !== "undefined" && classificaDati ? classificaDati.find(x => x.id === Archivio.uid) : null; return r ? num(r.punti) : 0; };
  // tiene il grado più alto visto nella stagione; quando cambia stagione propone il premio
  function controlla() {
    if (!attivoExtra() || typeof albo === "undefined") return;
    if (!albo && !controlla.chiesto && typeof socialeAttivo === "function" && socialeAttivo()) { controlla.chiesto = true; caricaAlbo(); }   // la data d'inizio della stagione
    if (!albo) return;
    const stagione = albo.dal || "inizio";   // prima del primo azzeramento la stagione non ha una data
    let g = S.gradi && typeof S.gradi === "object" ? S.gradi : null;
    if (!g) { S.gradi = { stagione, max: indice(mieiPunti()), premi: [] }; return; }
    // 29 nov 2026: rimedio al premio ridato a ogni accesso (vedi caricaAlbo). Una stagione dà il premio solo se è
    // davvero finita, cioè se è nell'albo d'oro (le stagioni azzerate dall'admin), e una volta sola.
    // I premi finti non ancora presi spariscono; le monete già prese restano (non tolgo niente a nessuno), e quelli finti
    // della stagione in corso non bloccano il premio vero che arriverà quando finisce.
    const finita = st => (albo.storico || []).some(x => x && (st === "inizio" ? !x.dal : x.dal === st));
    const visti = new Set(), puliti = (g.premi || []).filter(p => { if (!p || p.stagione === stagione || visti.has(p.stagione) || (!p.preso && !finita(p.stagione))) return false; visti.add(p.stagione); return true; });
    if (puliti.length !== (g.premi || []).length) { g = S.gradi = Object.assign({}, g, { premi: puliti }); salva(); }
    if (g.stagione !== stagione) {   // nuova stagione: il grado della vecchia si può riscuotere (una volta sola)
      const gia = (g.premi || []).some(p => p.stagione === g.stagione);
      const premi = (g.premi || []).concat(g.max > 0 && !gia && finita(g.stagione) ? [{ stagione: g.stagione, grado: g.max, preso: false }] : []);
      S.gradi = { stagione, max: 0, premi }; salva(); return;
    }
    const ora = indice(mieiPunti());
    if (ora > g.max) { S.gradi = Object.assign({}, g, { max: ora }); salva(); setTimeout(() => mostraAvviso(`Nuovo grado: ${GRADI[ora].ico} ${GRADI[ora].nome}! A fine stagione riscuoti il premio.`), 800); }
  }
  const daRiscuotere = () => ((S.gradi && S.gradi.premi) || []).filter(p => !p.preso);
  function riscuoti() {
    const lista = daRiscuotere(); if (!lista.length) return;
    const parti = [];
    for (const p of lista) { const G = GRADI[p.grado]; if (G.premio) { daiPremio(JSON.parse(JSON.stringify(G.premio))); parti.push(`${G.nome}: ${testoPremio(G.premio)}`); } if (G.cosm) Cosmetici.sblocca(G.cosm); p.preso = true; }
    S.gradi = Object.assign({}, S.gradi, { premi: S.gradi.premi.slice() }); salva(); aggiornaTesta(); disegna();
    mostraAvviso(`Premio di fine stagione · ${parti.join(" · ")}`);
  }
  return { GRADI, indice, nome, mieiPunti, controlla, riscuoti, daRiscuotere };
})();

// ---------------- Arena ----------------
// Paghi l'ingresso, componi un mazzo da 12 (ogni volta una carta tra 3), poi giochi contro il computer finché non perdi 3 volte o vinci 7.
// I livelli non contano, né per te né per lui: conta come scegli e come giochi, non la collezione.
const Arena = (() => {
  const INGRESSO = 300, MAX_VINTE = 7, MAX_PERSE = 3;
  const GIRI = [2, 3, 1, 4, 2, 5, 3, 2, 4, 1, 3, 6], N = GIRI.length;   // il costo delle 3 carte proposte a ogni scelta: alla fine la curva viene giusta da sola
  // nov 2026 (27): premi alzati, circa il doppio al minuto (prima 100 · 150 · 250 · 350+N · 450+E · 600+E · 800+L · 1000+L)
  // nov 2026 (29): monete +50%; dic 2026: tolto quel +50% (le monete erano troppe, vedi PIU_MONETE in carte.js)
  const PREMI = [{ monete: 220 }, { monete: 330 }, { monete: 480 }, { monete: 620, bustine: { normale: 1 } }, { monete: 780, bustine: { epica: 1 } },
    { monete: 1000, bustine: { epica: 1 }, frammenti: 40 }, { monete: 1300, bustine: { leggendaria: 1 }, frammenti: 80 }, { monete: 1700, bustine: { leggendaria: 1 }, frammenti: 160 }];
  const ABILITA = [.6, .68, .75, .82, .88, .93, .96];
  const stato = () => { const a = S.arena && typeof S.arena === "object" ? S.arena : null; if (a && !a.finita && a.scelte.length < N && !(a.proposta || []).length) a.proposta = proponi(a.scelte); return a; };   // (chi aveva scelto 5 carte per l'Arena vecchia continua da lì)
  // 3 carte del costo giusto: una a caso, le altre due preferite se stanno bene con quelle già scelte (stessa serie o stessa abilità)
  function proponi(scelte) {
    const D = Zone.dati(), costo = GIRI[scelte.length], pool = CARTE.filter(c => D[c.id].c === costo && !scelte.includes(c.id)).map(c => c.id), g = Zone.gruppi(scelte), k = new Set(scelte.flatMap(id => Zone.chiavi(id, D[id])).filter(x => x !== "S")), out = [];
    const bene = id => (g[PER_ID[id].serie] ? 2 : 0) + (Zone.chiavi(id, Zone.dati()[id]).some(x => k.has(x)) ? 1 : 0);
    while (out.length < 3 && pool.length) { const l = out.length ? pool.map(id => [id, bene(id) + Math.random() * 2.5]).sort((a, b) => b[1] - a[1]).map(x => x[0]) : [pool[Math.floor(Math.random() * pool.length)]]; out.push(l[0]); pool.splice(pool.indexOf(l[0]), 1); }
    return out;
  }
  const testoPremio2 = p => testoPremio(p);   // i frammenti ora li scrive testoPremio
  function entra() {
    if (!attivoExtra() || stato()) return;
    if (S.monete < INGRESSO) { mostraAvviso(`L'ingresso costa ${INGRESSO} monete.`); return; }
    S.monete -= INGRESSO;
    S.arena = { scelte: [], proposta: proponi([]), vinte: 0, perse: 0, finita: false };
    salva(); aggiornaTesta(); apriScelta();
  }
  function apriScelta() {
    const a = stato(); if (!a || a.scelte.length >= N) return;
    const ord = a.scelte.slice().sort((x, y) => Zone.dati()[x].c - Zone.dati()[y].c);
    apriModale(`<div class="arena-scelta"><span class="codice-tag">Arena · carta ${a.scelte.length + 1} di ${N}</span><h2>Scegli una carta</h2>
      <p class="nota">Costano tutte ${GIRI[a.scelte.length]}. Guarda se stanno bene con quelle che hai già: 4 carte della stessa serie danno +1.</p>
      <div class="arena-carte">${a.proposta.map(id => `<button class="arena-opzione zona" data-arena-scegli="${id}"><span class="zc">${Zone.htmlCartaZ(id, { subito: 1 })}</span><b>${esc(PER_ID[id].nome)}</b><small class="ar-serie">${esc(SERIE[PER_ID[id].serie].nome)}</small><span class="ar-testo">${Zone.htmlTesto(Zone.dati()[id].a)}</span></button>`).join("")}</div>
      ${ord.length ? `<p class="serie-nome">Il tuo mazzo · ${ord.length}/${N}</p><div class="zp-fila">${ord.map(id => `<button class="zc" data-zona="info" data-id="${id}" data-l="arena" aria-label="${esc(PER_ID[id].nome)}: apri">${Zone.htmlCartaZ(id)}</button>`).join("")}</div>` : ""}</div>`);
  }
  function scegli(id) {
    const a = stato(); if (!a || !a.proposta.includes(id) || a.scelte.length >= N) return;
    const scelte = a.scelte.concat(id), i = scelte.length;
    S.arena = Object.assign({}, a, { scelte, proposta: i < N ? proponi(scelte) : [] });
    salva();
    if (i < N) apriScelta(); else { chiudiModale(); mostraAvviso("Mazzo dell'Arena pronto: gioca la prima partita!"); disegna(); }
  }
  function gioca() {
    const a = stato(); if (!a || a.scelte.length < N || a.finita) return;
    const serie = ORDINE_SERIE.filter(k => !SERIE[k].jolly && CARTE.filter(c => c.serie === k).length >= 8), se = serie[Math.floor(Math.random() * serie.length)], suoi = CARTE.filter(c => c.serie === se).sort(() => Math.random() - .5).slice(0, 4 + Math.min(4, a.vinte));
    const L = { id: "arena", nome: SERIE[se].nome, sotto: `Arena · partita ${a.vinte + a.perse + 1}`, sottoMio: "Mazzo dell'Arena", pari: true, mazzoMio: a.scelte.slice(), serieNemico: se, abilita: ABILITA[Math.min(a.vinte, ABILITA.length - 1)], liv: [20, 20], premio: 0, punti: 0, xp: 60, xpCarte: 1.5,
      arena: true, rifai: () => gioca() };
    L.dopoVittoria = () => esito(true);
    L.dopoSconfitta = () => esito(false);
    schermoIntero(true);
    setTimeout(() => avviaSfida(L, suoi.map(c => ({ id: c.id, liv: 1 }))), ridotto ? 0 : 200);
  }
  function esito(vinto) {
    const a = stato(); if (!a || a.finita) return "";
    const n = Object.assign({}, a, vinto ? { vinte: a.vinte + 1 } : { perse: a.perse + 1 });
    n.finita = n.vinte >= MAX_VINTE || n.perse >= MAX_PERSE;
    S.arena = n; salva();
    if (n.vinte >= MAX_VINTE) Cosmetici.sblocca("nome-arena");
    return n.finita ? `Arena finita: ${n.vinte} vittorie! Riscuoti il premio nella pagina Sfida (${testoPremio2(PREMI[n.vinte])}).` : `Arena: ${n.vinte} vittorie, ${n.perse} sconfitte (ne puoi perdere ancora ${MAX_PERSE - n.perse}).`;
  }
  function riscuoti(el) {
    const a = stato(); if (!a || !a.finita) return;
    const p = PREMI[Math.min(a.vinte, PREMI.length - 1)];
    daiPremio({ monete: p.monete, bustine: p.bustine });
    if (p.frammenti) Frammenti.aggiungi(p.frammenti, false);
    S.stats.arene = num(S.stats.arene) + 1; S.stats.arenaMax = Math.max(num(S.stats.arenaMax), a.vinte);
    S.arena = null; salva(); aggiornaTesta(); disegna();
    if (el) { const [x, y] = FX.centro(el); FX.esplosione(x, y, { n: 70, forma: "stella", colori: ["#f2c14e", "#ffffff", "#ff2e46"], velocita: 8, dimensione: 6 }); }
    mostraAvviso(`Premio dell'Arena (${a.vinte} ${a.vinte === 1 ? "vittoria" : "vittorie"}): ${testoPremio2(p)}!`);
  }
  function htmlSfida() {
    if (!attivoExtra()) return "";
    const a = stato();
    const premi = `<details class="arena-premi"><summary>Premi</summary><ul>${PREMI.map((p, i) => `<li><b>${i} vittorie</b> ${esc(testoPremio2(p))}</li>`).join("")}</ul></details>`;
    if (!a) return `<section class="arena-box"><div class="ab-testa"><span class="ab-ico">⚔</span><div><b>Arena</b><span class="nota">Componi un mazzo da 12 scegliendo una carta tra 3 (anche se non le hai) e gioca finché non perdi 3 volte. Massimo ${MAX_VINTE} vittorie: più ne fai, più è ricco il premio.</span></div>
      <button class="btn primario" data-fx="onda" data-azione="arena-entra" ${S.monete >= INGRESSO ? "" : "disabled"}>Entra · ${INGRESSO} monete</button></div>${premi}</section>`;
    if (a.scelte.length < N) return `<section class="arena-box"><div class="ab-testa"><span class="ab-ico">⚔</span><div><b>Arena · scelta in corso</b><span class="nota">Hai scelto ${a.scelte.length} carte su ${N}.</span></div>
      <button class="btn primario" data-azione="arena-scelta">Continua a scegliere</button></div></section>`;
    return `<section class="arena-box"><div class="ab-testa"><span class="ab-ico">⚔</span><div><b>Arena · ${a.vinte} ${a.vinte === 1 ? "vittoria" : "vittorie"} · ${a.perse} sconfitte</b>
      <span class="nota">${a.finita ? `Finita! Premio: ${esc(testoPremio2(PREMI[a.vinte]))}` : `Prossima vittoria: premio ${esc(testoPremio2(PREMI[a.vinte + 1]))}. Ne puoi perdere ancora ${MAX_PERSE - a.perse}.`}</span></div>
      ${a.finita ? `<button class="btn oro" data-fx="coriandoli" data-azione="arena-riscuoti">Riscuoti il premio</button>` : `<button class="btn primario" data-fx="spinta" data-azione="arena-gioca">Gioca la partita ${a.vinte + a.perse + 1}</button>`}</div>
      <div class="zp-fila">${a.scelte.slice().sort((x, y) => Zone.dati()[x].c - Zone.dati()[y].c).map(id => `<button class="zc" data-zona="info" data-id="${id}" data-l="arena" aria-label="${esc(PER_ID[id].nome)}: apri">${Zone.htmlCartaZ(id)}</button>`).join("")}</div>
      <div class="ab-pallini">${Array.from({ length: MAX_VINTE }, (_, i) => `<i class="${i < a.vinte ? "v" : ""}"></i>`).join("")}<span>·</span>${Array.from({ length: MAX_PERSE }, (_, i) => `<i class="p ${i < a.perse ? "x" : ""}"></i>`).join("")}</div>${premi}</section>`;
  }
  return { INGRESSO, PREMI, entra, apriScelta, scegli, gioca, riscuoti, htmlSfida, stato };
})();

// ---------------- Offerte speciali del negozio ----------------
// Le bustine restano tutte come prima. In più, ogni giorno 3 offerte diverse per ogni giocatore:
// una carta che ti manca (mai leggendaria), potenziatori per una tua carta, un cosmetico.
const Offerte = (() => {
  const PREZZO_CARTA = { comune: 400, rara: 900, epica: 2000, jolly: 2500 }, POT = 20, PREZZO_POT = 300;
  const giorno = () => chiaveGiorno(new Date());
  const sorteggia = (lista, chiave) => lista.length ? lista[hashTesto(chiave) % lista.length] : null;
  // le offerte si decidono una volta al giorno e restano quelle (anche dopo aver comprato la carta)
  function elenco() {
    const g = giorno(), os = S.offerteSpeciali;
    if (os && os.giorno === g && Array.isArray(os.lista)) return os.lista.filter(o => o.k === "cosm" ? Cosmetici.CAT[o.id] : PER_ID[o.id]);
    const lista = calcola(g);
    S.offerteSpeciali = { giorno: g, presi: [], lista };
    return lista;
  }
  function calcola(g) {
    const seme = g + ":" + (S.profilo && S.profilo.nome || "");
    const out = [];
    const mancanti = CARTE.filter(c => !S.carte[c.id] && c.rarita !== "leggendaria" && c.rarita !== "jolly");   // i Jolly non si comprano: solo bustine (rarissimi) o frammenti
    const carta = sorteggia(mancanti, seme + ":carta");
    if (carta) out.push({ k: "carta", id: carta.id, prezzo: PREZZO_CARTA[carta.rarita], titolo: `Carta ${RARITA[carta.rarita].nome.toLowerCase()} da scoprire · ${SERIE[carta.serie].nome}`, desc: "Una carta che non hai ancora: scopri chi è quando la compri." });
    const salgono = possedute().filter(c => infoCarta(c.id).liv < LIVELLO_MAX);
    const pot = sorteggia(salgono.filter(c => squadreDi(c.id).length).length ? salgono.filter(c => squadreDi(c.id).length) : salgono, seme + ":pot");
    if (pot) out.push({ k: "pot", id: pot.id, prezzo: PREZZO_POT, titolo: `${POT} potenziatori per ${pot.nome}`, desc: "Per farla salire di livello prima." });
    const cosm = sorteggia(Object.keys(Cosmetici.CAT).filter(id => Cosmetici.CAT[id].prezzo && !Cosmetici.CAT[id].lusso && !["tavolo", "vittoria"].includes(Cosmetici.CAT[id].tipo) && !Cosmetici.ha(id)), seme + ":cosm");
    if (cosm) out.push({ k: "cosm", id: cosm, prezzo: Cosmetici.CAT[cosm].prezzo, titolo: Cosmetici.CAT[cosm].nome, desc: "Cosmetico: non cambia la forza." });
    return out;
  }
  const preso = k => !!(S.offerteSpeciali && S.offerteSpeciali.giorno === giorno() && (S.offerteSpeciali.presi || []).includes(k));
  function compra(k, el) {
    if (!attivoExtra() || preso(k)) return;
    const o = elenco().find(x => x.k === k); if (!o || S.monete < o.prezzo) return;
    S.monete -= o.prezzo;
    if (o.k === "carta") { S.carte[o.id] = 1; S.liv[o.id] = S.liv[o.id] || 1; Livello.carteNuove([{ id: o.id, nuova: true }]); setTimeout(() => apriDettaglio(o.id), 300); }
    if (o.k === "pot") S.pot = Object.assign({}, S.pot, { [o.id]: num((S.pot || {})[o.id]) + POT });
    if (o.k === "cosm") Cosmetici.sblocca(o.id, false);
    S.offerteSpeciali = Object.assign({}, S.offerteSpeciali, { presi: S.offerteSpeciali.presi.concat(k) });
    salva(); aggiornaTesta(); Archivio.pubblicaClassifica(); disegna();
    if (el) { const [x, y] = FX.centro(el); FX.esplosione(x, y, { n: 40, forma: "moneta", colori: ["#f2c14e", "#fff3c4"], velocita: 7, dimensione: 6 }); }
    mostraAvviso(`Comprato: ${o.titolo}!`);
  }
  function html() {
    if (!attivoExtra()) return "";
    const l = elenco(); if (!l.length) return "";
    return `<div class="titolo-riga piccola"><h3>Offerte speciali di oggi</h3><p class="nota">Cambiano ogni giorno e sono diverse per ognuno. Le bustine restano qui sotto come sempre.</p></div>
      <div class="offerte-speciali">${l.map(o => `<div class="off-sp ${preso(o.k) ? "presa" : ""}">
        ${o.k === "carta" ? htmlCarta(PER_ID[o.id], { piccola: true, coperta: !preso(o.k) }) : o.k === "pot" ? htmlCarta(PER_ID[o.id], { piccola: true }) : ["carta", "retro"].includes(Cosmetici.CAT[o.id].tipo) ? Cosmetici.CAT[o.id].tipo === "retro" ? Stili.htmlRetro(o.id) : `<div class="zc cc-prova">${Zone.htmlCartaZ((possedute()[0] || CARTE[0]).id, { subito: 1, st: { c: o.id } })}</div>` : `<div class="off-cosm"><span class="cornice-avatar ${Cosmetici.classeCornice(o.id)}">${htmlAvatar(S.profilo.avatar)}</span><b class="${Cosmetici.classeNome(o.id)}">${esc(S.profilo.nome || "")}</b></div>`}
        <b>${esc(o.titolo)}</b><span class="nota">${esc(o.desc)}</span>
        ${preso(o.k) ? `<span class="nota">Comprato! Domani nuove offerte.</span>` : `<button class="btn oro" data-fx="monete" data-offerta-sp="${o.k}" ${S.monete >= o.prezzo ? "" : "disabled"}>${o.prezzo} <i class="moneta-ico"></i></button>`}
      </div>`).join("")}</div>`;
  }
  return { elenco, compra, html };
})();

// Cosmetici dei livelli giocatore (si sbloccano riscuotendo quei livelli)
if (typeof Livello !== "undefined" && Livello.premiExtra) {
  const PER_LIVELLO = { 10: "rt-scintilla", 25: "rt-vortice", 45: "rt-tempesta", 65: "rt-galassia", 85: "rt-diamante", 30: "cornice-oro", 35: "cc-fiamme", 40: "nome-fuoco", 50: "cornice-arcobaleno", 55: "cc-galassia", 60: "sfondo-oro", 70: "nome-arcobaleno", 80: "cc-arcobaleno", 90: "sfondo-noiverso", 100: "cornice-numero1" };
  for (const [L, id] of Object.entries(PER_LIVELLO)) Livello.premiExtra[L] = { id, testo: Cosmetici.CAT[id].nome, dai: () => Cosmetici.sblocca(id) };
}

// Controlli leggeri a ogni aggiornamento della testata: cosmetici dei livelli già riscossi (per chi li aveva presi prima) e grado della stagione
const Extra = {
  controlla() {
    if (!attivoExtra()) return;
    if (S.lv && Livello.sistema()) for (const L of Object.keys(Livello.premiExtra).map(Number)) { const x = Livello.premiExtra[L]; if (L <= S.lv.fino && x && x.id && !Cosmetici.ha(x.id)) Cosmetici.sblocca(x.id, false); }
    for (const [id, x] of Object.entries(Cosmetici.CAT)) if (x.se && !Cosmetici.ha(id) && x.se()) Cosmetici.sblocca(id);   // i retri dei traguardi
    Gradi.controlla();
    Jolly.sistema();
    if (!Extra.nv) { Extra.nv = true; setTimeout(Novita.controlla, 2500); setTimeout(() => { try { Leggenda.moneteArretrate(); } catch (e) { console.error(e); } }, 4000); }
  },
};

// ---------------- I tuoi progressi (un solo posto) ----------------
// In cima alla Strada: un riquadro per ogni cosa che avanza, con il puntino rosso dove c'è qualcosa da riscuotere.
const Progressi = (() => {
  function voci() {
    const lv = Livello.info(), sp = SfidePass.stato(), a = Arena.stato();
    const mie = possedute().length, stelleMax = mie * Maestria.OBIETTIVI.length, st = Maestria.totaleStelle();
    const gr = Gradi.indice(Gradi.mieiPunti()), G = Gradi.GRADI[gr];
    const passR = daRiscuotere();
    const sfideTot = sp.gIds.length + sp.sIds.length, sfideFatte = sp.gFatte.length + sp.sFatte.length;
    return [
      { ico: "⬆", nome: "Livello giocatore", valore: `Lv ${lv.liv}`, barra: lv.max ? 100 : Math.round(lv.dentro / lv.serve * 100), sotto: lv.max ? "Massimo!" : `${lv.dentro}/${lv.serve} punti`, pronti: Livello.daRiscuotere().length, azione: "livello-pagina" },
      { ico: "🎟", nome: "Pass", valore: `Lv ${livelloPass()}`, barra: (S.pass.xp % PASS.xpLivello) / PASS.xpLivello * 100, sotto: passR ? `${passR} premi da prendere` : "Sfide del pass per salire", pronti: passR, azione: "vai-pass" },
      { fuori: true, ico: "🎯", nome: "Sfide del pass", valore: `${sfideFatte}/${sfideTot}`, barra: sfideTot ? sfideFatte / sfideTot * 100 : 0, sotto: "Oggi e questa settimana", pronti: 0, azione: "vai-pass" },
      { fuori: true, ico: "📋", nome: "Missioni di oggi", valore: Missioni.pronte() ? `${Missioni.pronte()} ${Missioni.pronte() === 1 ? "pronta" : "pronte"}` : "In corso", sotto: "Le trovi qui sotto", pronti: Missioni.pronte(), azione: "vai-missioni" },
      { ico: "★", nome: "Maestria", valore: `${st} ★`, barra: stelleMax ? st / stelleMax * 100 : 0, sotto: `su ${stelleMax} possibili`, pronti: 0, azione: "vai-album" },
      { fuori: true, gioca: true, ico: "⚔", nome: "Arena", valore: !a ? "Libera" : a.finita ? "Finita!" : `${a.vinte} V · ${a.perse} S`, sotto: !a ? `Ingresso ${Arena.INGRESSO} monete` : a.finita ? "Riscuoti il premio" : a.scelte.length < 12 ? "Scelta in corso" : "Partita in corso", pronti: a && a.finita ? 1 : 0, azione: "vai-sfida" },
      { ico: G.ico, nome: "Grado della stagione", valore: G.nome, sotto: Gradi.GRADI[gr + 1] ? `${Gradi.GRADI[gr + 1].nome} a ${Gradi.GRADI[gr + 1].da} punti` : "Grado massimo", pronti: Gradi.daRiscuotere().length, azione: "vai-classifica" },
      { ico: "🏆", nome: "Trofei", valore: Trofei.pronti() ? `${Trofei.pronti()} ${Trofei.pronti() === 1 ? "pronto" : "pronti"}` : "Collezione", sotto: "Nell'album, scheda Trofei", pronti: Trofei.pronti(), azione: "vai-trofei" },
      { ico: "📖", nome: "Album", valore: `${mie}/${CARTE.length}`, barra: mie / CARTE.length * 100, sotto: `◈ ${Frammenti.quanti()} frammenti`, pronti: 0, azione: "vai-album" },
    ];
  }
  // il pallino di Home conta anche le missioni (sono in home); l'Arena conta nel pallino di Gioca
  const totale = () => attivoExtra() ? voci().filter(v => !v.gioca).reduce((n, v) => n + (v.pronti || 0), 0) : 0;
  return { totale, voci };
})();

// ---------------- Novità (una volta sola per ogni aggiornamento) ----------------
const Novita = (() => {
  const VERSIONE = "2026-12-arredi";
  const NUOVE = [
    { ico: "🎲", titolo: "Gli stili sono a sorpresa", testo: "Quando fai salire lo stile di una leggendaria non sai cosa esce: finiture, effetti e cornici, anche in colori diversi. Servono sempre i potenziatori." },
    { ico: "✪", titolo: "Potenziatori con le monete", testo: "Nel Negozio, scheda Offerte, compri i potenziatori universali: valgono per qualsiasi carta." },
    { ico: "🏟", titolo: "Tavoli e animazioni di vittoria", testo: "Nel Negozio, scheda Battaglia: scegli i neon della tua metà del campo e lo spettacolo quando vinci. Li vede anche il tuo avversario. I graffiti non ci sono più: chi ne aveva ha riavuto le monete." },
    { ico: "💎", titolo: "Pezzi di lusso", testo: "Dorsi e cornici animati, tre diversi ogni settimana, nelle Offerte del Negozio." },
    { ico: "🌆", titolo: "Tutto più bello", testo: "Sfondi in alta definizione che si muovono, pass e pannelli della home rifatti. Le sfide del pass adesso stanno in Missioni." },
    { ico: "💥", titolo: "Tornano le mosse finali", testo: "Ogni carta entra in campo con la sua vecchia mossa finale: il fulmine di Zeu Tiz, l'onda di Gokiele e tutte le altre. Se preferisci partite più rapide le spegni dal profilo, alla voce Mosse all'entrata." },
    { ico: "🌟", titolo: "Lo stile delle leggendarie", testo: "Una carta al livello 30 e leggendaria continua a salire, da stile 1 a 10. Sblocchi finiture, effetti e cornici che ha solo lei, e li combini come vuoi. Li trovi toccando la carta, scheda Stile." },
    { ico: "🂠", titolo: "Dorsi e icone dei mazzi", testo: "Ogni mazzo ha la sua icona e il suo dorso, quello che si vede quando le carte sono coperte. I dorsi si comprano nel negozio o si sbloccano con i livelli e i traguardi. Mai nelle bustine." },
    { ico: "🖼", titolo: "Le cornici si vedono dappertutto", testo: "Quelle che hai comprato o vinto adesso ci sono anche nei mazzi e in battaglia." },
    { ico: "⚔️", titolo: "Costo e potenza in 3D", testo: "Sulle carte il costo adesso è un portale blu e la potenza uno scudo rosso con le spade. Numero verde: la carta è più forte del normale. Scudo grigio: le hanno tolto potenza." },
    { ico: "🗂", titolo: "La Collezione è nuova", testo: "In alto i tuoi mazzi, sotto tutte le carte. Tocca un mazzo per aprirlo: ogni carta ha il suo +. La freccia verde vuol dire che puoi potenziarla. Ordine e filtri sono nei due tasti in basso." },
    { ico: "✂️", titolo: "Via Forza, Difesa e Velocità", testo: "Non servivano a niente. Le carte e le zone che ne parlavano adesso guardano il costo o l'abilità. Se avevi bustine «per stile», ti sono tornate 150 monete l'una." },
    { ico: "🎬", titolo: "Adesso si capisce chi fa cosa", testo: "Quando le carte si girano, si accende solo quella che sta agendo: sopra vedi il segno della sua abilità, poi il colpo arriva alle carte colpite. Dal profilo scegli il ritmo: calmo, normale o veloce." },
    { ico: "🃏", titolo: "Nuova pagina dei mazzi", testo: "Livello grande sotto ogni carta, e se è verde lo tocchi per potenziarla. Filtri per costo e rarità. Sotto ogni carta leggi livello e rarità; Ultra e Olografica sono scritte ai lati dell'immagine." },
    { ico: "◆", titolo: "Le Ultra si fanno notare", testo: "Quando una carta Ultra si gira, la partita si ferma e la carta entra a schermo intero tra raggi neri e oro. La vedono anche l'avversario e chi guarda." },
    { ico: "✦", titolo: "Le olografiche crescono il doppio", testo: "Quando vinci, le carte olografiche prendono il doppio dei potenziatori e dei punti lode. In battaglia adesso brillano davvero." },
    { ico: "⬆", titolo: "L'Ascesa cambia come si gioca", testo: "Ogni volta che una carta sale di rarità sblocca due varianti: Leggera, Pesante, Agile, Corazzata, Furba e Pura. La prima scelta è gratis; se non ti piace cambi, o torni all'originale, per 300 monete." },
    { ico: "▲", titolo: "Ogni 5 livelli succede qualcosa", testo: "Al 5 si accende il bordo, al 10 si muove lo sfondo, al 20 la carta entra in campo con un effetto, al 25 si anima il nome. Al 15 e al 30 guadagna potenza, come prima." },
    { ico: "👁", titolo: "Guarda gli amici giocare", testo: "Negli amici online trovi il tasto Guarda: vedi la loro partita in diretta. Nelle sfide dal vivo le carte in mano restano coperte." },
    { ico: "⚔️", titolo: "Una battaglia sola", testo: "La battaglia vecchia va in pensione: adesso si gioca sempre con il mazzo da 12, tre zone e sei turni. Storia, Leggenda, boss, Arena, enigma, sfide agli amici e partite dal vivo sono tutte così. Il tuo primo mazzo è già pronto in Carte › Mazzi." },
    { ico: "🟢", titolo: "Dal vivo, tutti alla pari", testo: "Contro un amico il livello delle carte non conta più: giocate nello stesso momento, di nascosto, con 60 secondi a turno. Vince chi gioca meglio." },
    { ico: "🎒", titolo: "Cosa è cambiato", testo: "Zaino, Lunga Notte e Scalata non ci sono più: gli oggetti che avevi sono tornati monete. I graffiti restano, ma come firma: si spruzzano sul tavolo quando vinci." },
    { ico: "🌌", titolo: "Una schermata d'apertura nuova", testo: "Quando apri il gioco ti accolgono le tue carte dentro il portale del Noiverso." },
    { ico: "✦", titolo: "Carte, cornici e bustine nuove", testo: "Le carte hanno una forma nuova e cornici disegnate da capo: più la carta è rara, più la cornice è ricca, e anche tutte quelle che avevi comprato o vinto sono rifatte. Le bustine si aprono in un tunnel di luce: si caricano salendo di colore fino alla carta migliore che c'è dentro, poi un laser le taglia. Rifatti anche stadio, lava e tempio." },
    { ico: "∞", titolo: "Livello giocatore senza fine", testo: "Il livello giocatore non si ferma più a 200. Da Progressi apri la strada dei premi: un percorso che va avanti per sempre, con una bustina epica ogni 5 livelli, una leggendaria ogni 10 e una Ultra ogni 25. Dal 100 in su costo e monete restano uguali. Lo stemma cambia colore al 50, 100, 200, 300 e 500." },
    { ico: "🛸", titolo: "Noiverso cambia faccia", testo: "La Home adesso è una base futuristica: al centro c'è la tua carta (scorrila di lato, o usa le frecce, per cambiarla), in basso GIOCA riparte dall'ultima modalità che hai usato, e ai lati trovi cose da fare, missioni, progressi, pass, eventi e amici online. E i cinque campi di battaglia sono diventati posti veri: metropoli sotto la pioggia, tetto sotto la luna, stadio, vulcano e tempio." },
    { ico: "💬", titolo: "La chat del Noiverso", testo: "Tocca 💬 in basso a destra (in battaglia è in alto a destra): c'è la chat pubblica, che leggono tutti, e le chat private con un amico solo. Per scrivere in privato a qualcuno usa «Private» → «Nuovo messaggio», oppure 💬 nella classifica o «Scrivi» nel suo profilo. Funziona anche durante la battaglia, che intanto resta lì. Il pallino rosso ti dice quanti messaggi non hai ancora letto." },
    { ico: "🎄", titolo: "Pass di Natale: «Natale in città»", testo: "Da dicembre il pass battaglia cambia ogni mese. Questa è la stagione 2, a tema natalizio: villaggio sotto la neve, premi impacchettati come regali e 4 premi esclusivi che ci sono solo questo mese (livello 25 Cornice Ghirlanda, 45 Nome Stella Cometa, 65 Cornice carta Lucine, 85 Sfondo Villaggio innevato). Il pass riparte dal livello 0: i premi della stagione 1 che avevi raggiunto ma non preso te li ho dati in automatico." },
    { ico: "🃏", titolo: "Dettaglio delle carte in una schermata", testo: "Il dettaglio di una carta ora si vede tutto senza scorrere: su computer in tre colonne, con la maestria subito sotto la foto; su telefono la foto in alto e sotto le schede Info, Mosse, Livello, Maestria e Cornice." },
    { ico: "🕹️", titolo: "Minigiochi", testo: "In Gioca c'è il banner dei Minigiochi: Slot del Noiverso, Ruota della fortuna, Memory, Più o meno, Acchiappa la carta e Chi è?. Ogni giorno alcune partite danno monete, XP del pass e punti livello; finite quelle puoi continuare a giocare per divertimento e battere i tuoi record." },
    { ico: "🪙", titolo: "Monete ricalibrate", testo: "Le monete ora sono tarate su quanto costa davvero il gioco: giocando un'ora al giorno trovi tutte le carte e le porti al 30 in circa 4 mesi, e le fai salire tutte a leggendaria in circa 10. I premi in monete sono un po' più bassi, ma le Ascese costano la metà: 500, 1.000 e 2.000 monete. E il doppione di una carta già al 30 dà 6, 8, 15 o 40 monete: aprire bustine con tutte le carte al massimo non fa più guadagnare, ma resta il modo per trovare le olografiche." },
    { ico: "✦", titolo: "Olografiche più facili al livello 30", testo: "Quando una carta è al livello massimo e non ce l'hai ancora olografica, ritrovarla in una bustina ha molte più possibilità di dartela olografica: 1 volta su 10 invece di 1 su 50. Nel dettaglio della carta trovi scritto a che punto sei." },
    { ico: "⬆", titolo: "Livello giocatore fino al 200", testo: "Il livello giocatore ora arriva al 200: 100 livelli nuovi, ognuno con le sue monete, una bustina epica ogni 5, una leggendaria e un titolo nuovo ogni 10 (fino a «Re del Noiverso») e una Bustina Ultra ogni 25. Dal 100 in su ogni livello costa sempre gli stessi punti. E ora i titoli del livello giocatore si vedono anche nel profilo che guardano gli amici." },
    { ico: "🎁", titolo: "Regali tra amici", testo: "Ogni giorno puoi mandare un regalo gratis a un amico: tocca il suo nome in classifica e «Manda un regalo». Vale 3 potenziatori universali ✪. I regali che ricevi li trovi nella Home." },
    { ico: "◈", titolo: "Frammenti in potenziatori", testo: "Ti avanzano frammenti? Tocca ◈ in alto: ogni 20 frammenti diventano 1 potenziatore universale ✪, che vale per qualsiasi carta." },
  ];
  let SCHEDE = [];
  const VECCHIE = [
    { ico: "🪙", titolo: "Più monete per tutti", testo: "Battaglie, storia, missioni, premi di accesso, pass, eventi, boss e sfide con gli amici danno il 50% di monete in più: per esempio battere il Boss dà 180 monete invece di 120. Così portare le carte al livello 30 è molto più alla portata." },
    { ico: "📒", titolo: "L'album degli amici", testo: "Tocca il nome di un amico in classifica e poi «Vedi il suo album»: vedi tutte le carte che ha, a che livello, con la lode, olografiche, Ultra e con le cornici." },
    { ico: "👑", titolo: "Storia · Livello Leggenda", testo: "Hai finito la storia? Ricomincia da capo al Livello Leggenda: stessi capitoli, nemici al 30 con la lode e una regola speciale diversa in ogni capitolo. Dà frammenti, potenziatori universali, tre titoli e, alla fine, la cornice delle carte «Leggenda». La trovi in Gioca, sotto la Storia." },
  ];
  let i = 0;
  function controlla() {
    if (!attivoExtra() || S.novita === VERSIONE) return;
    if (typeof Tutorial !== "undefined" && Tutorial.attivo) { setTimeout(controlla, 20000); return; }
    if (!$("#modale").hidden || (typeof B !== "undefined" && B) || Zone.attiva) return;
    if (!(S.stats.vittorie + S.stats.sconfitte)) { S.novita = VERSIONE; return; }   // chi è appena arrivato le scopre col tutorial
    // chi aveva già visto quelle dell'Enigma vede solo il boss; chi non aveva visto le novità di prima le vede dopo queste
    SCHEDE = NUOVE.slice(0, 4);   // solo quelle dell'ultimo aggiornamento; le altre si rileggono da «Le novità»
    i = 0; mostra();
  }
  function mostra() {
    const s = SCHEDE[i];
    apriModale(`<div class="novita"><span class="codice-tag">Novità · ${i + 1} di ${SCHEDE.length}</span>
      <div class="nv-ico">${s.ico}</div><h2>${esc(s.titolo)}</h2><p>${esc(s.testo)}</p>
      <div class="nv-punti">${SCHEDE.map((_, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("")}</div>
      <div class="azioni centro">${i > 0 ? `<button class="btn" data-azione="novita-indietro">Indietro</button>` : ""}
      <button class="btn primario" data-azione="${i < SCHEDE.length - 1 ? "novita-avanti" : "novita-fine"}">${i < SCHEDE.length - 1 ? "Avanti" : "Ho capito"}</button></div></div>`);
  }
  const avanti = () => { i = Math.min(SCHEDE.length - 1, i + 1); mostra(); };
  const indietro = () => { i = Math.max(0, i - 1); mostra(); };
  const fine = () => { S.novita = VERSIONE; salva(); chiudiModale(); };
  const rivedi = () => { SCHEDE = NUOVE.concat(VECCHIE); i = 0; mostra(); };
  return { controlla, avanti, indietro, fine, rivedi };
})();


// ---------------- Potenziatori jolly ----------------
// I potenziatori che restano su una carta arrivata al livello 30 non servono più a quella carta: diventano jolly.
// I jolly stanno da parte (S.jolly) finché decidi tu su quale carta usarli e quanti: si mettono sulla carta scelta
// come normali potenziatori, poi la potenzi come sempre (con le monete). Non si scambiano.
const Jolly = (() => {
  const n = () => Math.max(0, Math.floor(S.jolly || 0));
  // quanti potenziatori mancano a una carta per arrivare al 30 (contando quelli che ha già)
  function mancanoAl30(id) {
    const inf = infoCarta(id); if (!inf.liv || inf.liv >= LIVELLO_MAX) return 0;
    let tot = 0; for (let l = inf.liv; l < LIVELLO_MAX; l++) tot += potPerLivello(l);
    return Math.max(0, tot - inf.pot);
  }
  const mancaProssimo = id => { const inf = infoCarta(id); return inf.liv && inf.liv < LIVELLO_MAX ? Math.max(0, inf.servePot - inf.pot) : 0; };

  // le carte al 30 cedono i potenziatori avanzati (tranne quelli promessi in uno scambio aperto)
  function sistema(avvisa = true) {
    if (typeof S === "undefined" || !S || !S.pot || !S.carte || S.admin) return 0;
    let tot = 0; const nomi = [];
    for (const id of Object.keys(S.pot)) {
      if (!S.carte[id] || !PER_ID[id] || livello(id) < LIVELLO_MAX || Stili.cresce(id)) continue;   // chi sale di stile se li tiene
      const ris = typeof Scambi !== "undefined" ? Scambi.riservati(id) : 0;
      const q = Math.floor((S.pot[id] || 0) - ris); if (q <= 0) continue;
      S.pot = Object.assign({}, S.pot, { [id]: S.pot[id] - q }); tot += q; nomi.push(PER_ID[id].nome);
    }
    if (!tot) return 0;
    S.jolly = n() + tot; salva();
    if (avvisa) mostraAvviso(`✪ ${tot} potenziatori avanzati (${nomi.slice(0, 3).join(", ")}${nomi.length > 3 ? "…" : ""}, già al 30) sono diventati universali: li usi su qualsiasi carta da Mazzi.`);
    return tot;
  }

  function usa(id, quanti) {
    const max = Math.min(n(), mancanoAl30(id)), q = Math.max(0, Math.min(Math.floor(quanti), max));
    if (!q) return 0;
    S.jolly = n() - q; S.pot = Object.assign({}, S.pot, { [id]: ((S.pot || {})[id] || 0) + q });
    salva(); aggiornaTesta();
    return q;
  }

  // nel dettaglio di una carta
  function htmlDettaglio(id) {
    const j = n(), m = mancanoAl30(id); if (!j || !m) return "";
    const p = mancaProssimo(id);
    return `<div class="jolly-dett"><span>✪ Hai <b>${j}</b> potenziatori universali</span>
      ${p ? `<button class="btn piccolo" data-jolly-usa="${id}:${p}" ${p <= j ? "" : "disabled"}>+${p} per il prossimo livello</button>` : ""}
      <button class="btn piccolo" data-jolly-usa="${id}:${Math.min(j, m)}">Metti ${Math.min(j, m) === m ? `i ${m} che servono fino al 30` : `tutti i ${j}`}</button></div>`;
  }

  // la finestra per scegliere la carta
  function apri() {
    const j = n();
    const mie = possedute().filter(c => livello(c.id) < LIVELLO_MAX);
    const inSq = id => squadreDi(id).length ? 0 : 1;
    mie.sort((a, b) => inSq(a.id) - inSq(b.id) || mancaProssimo(a.id) - mancaProssimo(b.id) || livello(b.id) - livello(a.id));
    const riga = c => {
      const inf = infoCarta(c.id), p = mancaProssimo(c.id), sq = squadreDi(c.id);
      return `<div class="jolly-riga"><img src="${imgMini(c.id)}" alt="">
        <span class="jolly-testo"><b>${esc(c.nome)}</b><small>Lv ${inf.liv} · potenziatori ${inf.pot}/${inf.servePot}${sq.length ? ` · mazzo ${sq.join(", ")}` : ""}</small></span>
        <span class="jolly-btn">${inf.pronta ? `<button class="btn piccolo primario" data-jolly-potenzia="${c.id}" ${inf.puoi ? "" : "disabled"} title="${inf.serveMon} monete">Potenzia ▲</button>` : ""}
        <button class="btn piccolo" data-jolly-usa="${c.id}:1" ${j ? "" : "disabled"}>+1</button>
        ${p > 1 ? `<button class="btn piccolo" data-jolly-usa="${c.id}:${p}" ${p <= j ? "" : "disabled"}>+${p}</button>` : ""}</span></div>`;
    };
    apriModale(`<div class="jolly-fin"><h2>✪ Potenziatori universali</h2>
      <p class="jolly-conto">Ne hai <b>${j}</b></p>
      <p class="nota">Arrivano dalle carte che hanno raggiunto il livello 30 (i potenziatori che avanzavano non servivano più) e dalle carte <b>30 e lode</b>: ognuna che giochi in una battaglia vinta dà da 1 a 4 universali (quanti i potenziatori normali di quella battaglia) e ${JOLLY_MONETE} monete (non nell'Arena). Scegli tu su quale carta metterli e quanti: poi la potenzi come sempre, con le monete. <b>+N</b> mette quelli che mancano per il prossimo livello.</p>
      ${mie.length ? `<div class="jolly-lista">${mie.map(riga).join("")}</div>` : `<p class="nota">Tutte le tue carte sono già al livello 30!</p>`}</div>`);
  }

  document.addEventListener("click", e => {
    const t = e.target.closest && e.target.closest("[data-jolly-usa],[data-jolly-potenzia]"); if (!t) return;
    const inFinestra = !!t.closest(".jolly-fin");
    if (t.dataset.jollyPotenzia) { potenziaCarta(t.dataset.jollyPotenzia, null, true); if (inFinestra) apri(); return; }
    const [id, q] = t.dataset.jollyUsa.split(":"), fatti = usa(id, +q);
    if (!fatti) return;
    const [x, y] = FX.centro(t); FX.esplosione(x, y, { n: 26, forma: "stella", colori: ["#c9a4ff", "#ffffff", "#3fd8ff"], velocita: 6, dimensione: 5 });
    mostraAvviso(`✪ ${fatti} potenziatori universali messi su ${PER_ID[id].nome}.${infoCarta(id).pronta ? " Ora puoi potenziarla!" : ""}`);
    if (inFinestra) apri(); else { disegna(); apriDettaglio(id); }
  });

  return { n, sistema, usa, apri, htmlDettaglio, mancanoAl30 };
})();
