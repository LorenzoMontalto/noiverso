// ============================================================
//  ONLINE: chi è connesso adesso e sfide dal vivo tra amici
//
//  Presenza: un canale in tempo reale di Supabase dove ognuno dice "ci sono" (pallino verde).
//  Sfida dal vivo (29 dic 2026, battaglia a zone): i due telefoni calcolano LA STESSA partita (stesso seme, stessi mazzi,
//  stesse mosse). Per ognuno il lato 0 è il suo, ma i conti si fanno nello stesso ordine (vedi «ordine» in zone-motore.js).
//  A ogni turno ci si scambiano le mosse, e nessuno vede quelle dell'altro finché non ha mandato le sue; dopo ogni turno
//  ci si scambia una "firma" dello stato: se non coincide, qualcuno ha una versione diversa e la partita si annulla.
//  I messaggi hanno una conferma di ricezione: finché non arriva, vengono rimandati.
// ============================================================

// numeri casuali ripetibili: stesso seme → stessa sequenza su tutti e due i telefoni
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const Online = (() => {
  const TEMPO_TURNO = 60, TEMPO_RIENTRO = 90, TEMPO_INVITO = 30;   // nov 2026: 90 s per rientrare (era 60)
  let canale = null, presenti = {}, attivo = false;
  let invitoFuori = null, invitoDentro = null;
  const risposte = {};   // inviti a cui ho già risposto: se l'invito arriva di nuovo, rimando la stessa risposta
  let P = null;   // la partita in corso
  const sb = () => window.NoiversoAccesso && window.NoiversoAccesso.sb;
  const io = () => Archivio.uid;
  const mioNome = () => (S.profilo.nome || "Giocatore").slice(0, 22);

  // ---------------- presenza ----------------
  function avvia() {
    if (attivo || !socialeAttivo() || S.admin || !sb()) return;
    attivo = true;
    canale = sb().channel("noiverso-online", { config: { presence: { key: io() }, broadcast: { self: false } } });
    canale
      .on("presence", { event: "sync" }, () => { leggiPresenti(); })
      .on("presence", { event: "join" }, () => { leggiPresenti(); })
      .on("presence", { event: "leave" }, () => { leggiPresenti(); })
      .on("broadcast", { event: "invito" }, ({ payload }) => { if (payload && payload.a === io()) riceviInvito(payload); })
      .on("broadcast", { event: "risposta" }, ({ payload }) => { if (payload && payload.a === io()) rispostaInvito(payload); })
      .on("broadcast", { event: "annulla" }, ({ payload }) => { if (payload && payload.a === io() && invitoDentro && invitoDentro.id === payload.id) { invitoDentro = null; chiudiModale(); mostraAvviso(`${payload.nome} ha annullato la sfida.`); } })
      .subscribe(stato => { if (stato === "SUBSCRIBED") annuncia(); });
    addEventListener("beforeunload", () => { try { canale && canale.untrack(); } catch (e) {} });
  }
  function riavvia() {
    const vecchio = canale; canale = null; attivo = false; presenti = {};
    try { if (vecchio) sb().removeChannel(vecchio); } catch (e) {}
    avvia();
  }
  let timerNascosto = null;
  setInterval(() => {
    if (!attivo) { if (typeof S !== "undefined" && S && socialeAttivo() && !S.admin && sb()) avvia(); return; }
    // canale caduto (rete persa, telefono in sottofondo a lungo): mi ricollego
    if (canale && canale.state && !["joined", "joining"].includes(canale.state)) { riavvia(); return; }
    annuncia();   // ogni tanto mi rifaccio vedere, così chi è appena arrivato mi trova
  }, 20000);
  document.addEventListener("visibilitychange", () => {
    if (!attivo || !canale) return;
    clearTimeout(timerNascosto);
    if (document.visibilityState === "visible") {
      if (canale.state && !["joined", "joining"].includes(canale.state)) riavvia(); else annuncia();
      if (P && P.ch && !["joined", "joining"].includes(P.ch.state)) { P.perso = P.perso || Date.now() - 3000; ricollega(); }
    } else if (!P) {
      // app in sottofondo da più di 2 minuti: non risulto più online (torno appena riapri)
      timerNascosto = setTimeout(() => { try { canale && canale.untrack(); } catch (e) {} }, 120000);
    }
  });
  function annuncia() {
    if (!canale) return;
    try { canale.track({ nome: mioNome(), avatar: S.profilo.avatar || "", stato: P || Zone.attiva ? "in-battaglia" : "libero",
      contro: P ? P.avv.nome : null, t: Date.now() }); } catch (e) {}
  }
  function leggiPresenti() {
    const st = canale ? canale.presenceState() : {}, nuovi = {};
    for (const [k, lista] of Object.entries(st || {})) { const x = (lista || [])[lista.length - 1]; if (x && k !== io()) nuovi[k] = { nome: x.nome, avatar: x.avatar, stato: x.stato, contro: x.contro }; }
    presenti = nuovi;
    if (!B) {
      if (vista === "classifica") disegna();
      const box = $("#amici-online"); if (box) box.outerHTML = htmlAmici();
      const st = $("#amici-strada"); if (st) st.outerHTML = htmlStrada();
    }
  }
  // Riquadro "Amici online" nella Strada (a destra sui computer, in alto sul telefono)
  function htmlStrada() {
    if (!socialeAttivo() || S.admin) return "";
    const lista = Object.entries(presenti).sort((a, b) => (a[1].stato === "libero" ? 0 : 1) - (b[1].stato === "libero" ? 0 : 1));
    return `<aside class="amici-strada" id="amici-strada" aria-label="Amici online">
      <div class="online-testa"><b><span class="pallino-online"></span> Amici online</b><span class="badge-online">${lista.length}</span></div>
      ${!attivo ? `<p class="nota">Mi collego…</p>` : lista.length ? `<ul>${lista.map(([id, x]) => `<li>
        ${htmlAvatar(String(x.avatar || ""), "mini")}
        <span class="amico-info"><b>${esc(String(x.nome || "Giocatore"))}</b><small>${x.stato === "libero" ? "Online" : x.contro ? `Contro ${esc(String(x.contro))}` : "Sta giocando"}</small></span>
        ${x.stato === "libero" ? `<button class="btn primario piccolo" data-sfida-vivo="${esc(id)}">Sfida</button>` : ""}</li>`).join("")}</ul>`
        : `<p class="nota">Nessuno online adesso. Quando un amico apre il gioco compare qui.</p>`}
    </aside>`;
  }
  const eOnline = id => !!presenti[id];
  // sta giocando adesso? (per la scritta in classifica)
  const partitaDi = id => { const x = presenti[id]; return x && x.stato === "in-battaglia" ? { contro: String(x.contro || "") } : null; };
  const quantiOnline = () => Object.keys(presenti).length;

  function htmlAmici() {
    if (!socialeAttivo() || S.admin) return "";
    const lista = Object.entries(presenti).sort((a, b) => (a[1].stato === "libero" ? 0 : 1) - (b[1].stato === "libero" ? 0 : 1));
    return `<div class="amici-online" id="amici-online">
      <div class="online-testa"><b><span class="pallino-online"></span> Amici online</b><span class="nota">${lista.length ? `${lista.length} ${lista.length === 1 ? "connesso" : "connessi"} adesso` : "Nessuno connesso in questo momento"}</span></div>
      ${lista.length ? `<ul class="amici-lista">${lista.map(([id, x]) => `<li>
        ${htmlAvatar(String(x.avatar || ""), "mini")}
        <div class="amico-info"><b>${esc(String(x.nome || "Giocatore"))}</b><small>${x.stato === "libero" ? "Online" : x.contro ? `Sta giocando contro ${esc(String(x.contro))}` : "Sta giocando"}</small></div>
        <button class="btn primario piccolo" data-fx="spinta" data-sfida-vivo="${esc(id)}" ${x.stato === "libero" ? "" : "disabled"}>Sfida dal vivo</button></li>`).join("")}</ul>`
        : `<p class="nota">Quando un amico apre il gioco compare qui: potrete sfidarvi dal vivo.</p>`}
    </div>`;
  }

  // ---------------- inviti ----------------
  function sfida(id) {
    if (!attivo || !presenti[id]) { mostraAvviso("Questo amico non è più online."); return; }
    if (B || P) return;
    const inv = { id: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random()), da: io(), a: id, nome: mioNome(), avatar: S.profilo.avatar || "", seme: Math.floor(Math.random() * 2 ** 31), scade: Date.now() + TEMPO_INVITO * 1000 };
    invitoFuori = { ...inv, nomeAvv: presenti[id].nome };
    canale.send({ type: "broadcast", event: "invito", payload: inv });
    let giri = 0;
    const aggiorna = () => {
      if (!invitoFuori || invitoFuori.id !== inv.id) return;
      const s = Math.max(0, Math.ceil((inv.scade - Date.now()) / 1000));
      if (s <= 0) { annullaInvito(true); return; }
      if (++giri % 4 === 0) try { canale.send({ type: "broadcast", event: "invito", payload: inv }); } catch (e) {}   // nel caso si sia perso per strada
      const el = $("#invito-secondi"); if (el) el.textContent = s; else return;
      setTimeout(aggiorna, 500);
    };
    apriModale(`<div class="invito-vivo"><span class="codice-tag">Sfida dal vivo</span><h2>Aspetto ${esc(invitoFuori.nomeAvv)}…</h2>
      <div class="invito-anello"><b id="invito-secondi">${TEMPO_INVITO}</b><small>secondi</small></div>
      <p class="nota">Gli è arrivata la tua sfida. Appena accetta, si parte.</p>
      <div class="azioni centro"><button class="btn" data-azione="annulla-invito">Annulla</button></div></div>`, { bloccata: true });
    setTimeout(aggiorna, 500);
  }
  function annullaInvito(scaduto) {
    if (!invitoFuori) return;
    try { canale.send({ type: "broadcast", event: "annulla", payload: { id: invitoFuori.id, a: invitoFuori.a, nome: mioNome() } }); } catch (e) {}
    const n = invitoFuori.nomeAvv; invitoFuori = null; chiudiModale();
    if (scaduto) mostraAvviso(`${n} non ha risposto.`);
  }
  function riceviInvito(p) {
    if (risposte[p.id]) { try { canale.send({ type: "broadcast", event: "risposta", payload: risposte[p.id] }); } catch (e) {} return; }
    if (invitoDentro && invitoDentro.id === p.id) return;
    if (p.scade < Date.now()) return;
    const occupato = B || P || Zone.attiva || Tutorial.attivo || invitoDentro || invitoFuori || (!$("#apertura").hidden);
    if (occupato) { risposte[p.id] = { id: p.id, a: p.da, ok: false, motivo: "occupato", nome: mioNome() }; canale.send({ type: "broadcast", event: "risposta", payload: risposte[p.id] }); return; }
    invitoDentro = p;
    const aggiorna = () => {
      if (!invitoDentro || invitoDentro.id !== p.id) return;
      const s = Math.max(0, Math.ceil((p.scade - Date.now()) / 1000));
      if (s <= 0) { invitoDentro = null; chiudiModale(); return; }
      const el = $("#invito-secondi"); if (el) el.textContent = s; else return;
      setTimeout(aggiorna, 500);
    };
    apriModale(`<div class="invito-vivo arrivo"><span class="codice-tag">Sfida dal vivo</span>
      ${htmlAvatar(String(p.avatar || ""), "grande")}
      <h2>${esc(p.nome)} ti sfida!</h2>
      <p class="nota">Giochi con il <b>Mazzo ${Zone.stato().a + 1}</b>, quello scelto in Carte › Mazzi. Il livello delle carte non conta: si parte tutti uguali.</p>
      <div class="invito-anello piccolo"><b id="invito-secondi">${Math.ceil((p.scade - Date.now()) / 1000)}</b><small>secondi</small></div>
      <div class="azioni centro"><button class="btn primario" data-fx="onda" data-azione="accetta-invito">Accetta</button><button class="btn" data-azione="rifiuta-invito">Rifiuta</button></div></div>`, { bloccata: true });
    setTimeout(aggiorna, 500);
    if (navigator.vibrate) try { navigator.vibrate([120, 60, 120]); } catch (e) {}
  }
  // se dalla scelta della squadra vai a modificarle, l'invito si rifiuta (l'amico non resta ad aspettare)
  function rifiutaSeInvito() { if (invitoDentro) rispondi(false); }
  function rispondi(ok) {
    const p = invitoDentro; if (!p) return;
    invitoDentro = null; chiudiModale();
    risposte[p.id] = { id: p.id, a: p.da, ok, nome: mioNome(), motivo: ok ? "" : "rifiuta" };
    canale.send({ type: "broadcast", event: "risposta", payload: risposte[p.id] });
    if (ok) entraPartita({ id: p.id, seme: p.seme, avv: { id: p.da, nome: p.nome, avatar: p.avatar }, host: false });
  }
  function rispostaInvito(r) {
    if (!invitoFuori || invitoFuori.id !== r.id) return;
    const inv = invitoFuori; invitoFuori = null; chiudiModale();
    if (!r.ok) { mostraAvviso(r.motivo === "occupato" ? `${r.nome} è occupato in questo momento.` : `${r.nome} ha rifiutato la sfida.`); return; }
    entraPartita({ id: inv.id, seme: inv.seme, avv: { id: inv.a, nome: inv.nomeAvv, avatar: presenti[inv.a] ? presenti[inv.a].avatar : "" }, host: true });
  }

  // il canale della partita: lo apro all'inizio e lo riapro se cade (rete persa, telefono in sottofondo)
  function apriCanale() {
    const ch = sb().channel(`noiverso-vivo-${P.id}`, { config: { presence: { key: io() }, broadcast: { self: false } } });
    P.ch = ch;
    ch.on("broadcast", { event: "m" }, ({ payload }) => ricevi(payload))
      .on("broadcast", { event: "r" }, ({ payload }) => { if (!P || !payload) return; if (payload.da === P.avv.id) Reazioni.ricevi(payload.r); })
      .on("presence", { event: "sync" }, () => controllaAvversario())
      .on("presence", { event: "join" }, () => controllaAvversario())
      .on("presence", { event: "leave" }, () => controllaAvversario())
      .subscribe(stato => {
        if (stato !== "SUBSCRIBED" || !P || P.ch !== ch) return;
        try { ch.track({ t: Date.now() }); } catch (e) {}
        if (P.prontoMio) return;
        P.prontoMio = true;
        manda({ tipo: "pronto", nome: mioNome(), avatar: S.profilo.avatar || "", mazzo: P.mazzo, v: VERSIONE });
        provaInizio();
      });
  }
  function ricollega() {
    if (!P || P.finita || !P.ch) return;
    const stato = P.ch.state;
    if (["joined", "joining"].includes(stato)) { P.perso = 0; return; }
    if (!P.perso) { P.perso = Date.now(); Zone.avviso("<b>Connessione persa.</b> <span class=\"zt\">Mi ricollego, la partita ti aspetta…</span>"); return; }
    if (Date.now() - P.perso < 3000) return;   // a volte torna da solo in un attimo
    if (P.ricollego) return;
    const p = P, vecchio = P.ch; P.perso = Date.now(); P.ricollego = true;
    try { if (sb().realtime && !sb().realtime.isConnected()) sb().realtime.connect(); } catch (e) {}
    // prima tolgo il canale vecchio (supabase ridarebbe lo stesso), poi lo riapro con lo stesso nome:
    // l'avversario mi ritrova e i messaggi non ancora confermati si rimandano da soli
    const togli = Promise.resolve().then(() => sb().removeChannel(vecchio)).catch(() => {});
    Promise.race([togli, new Promise(r => setTimeout(r, 1500))]).then(() => {
      try { const rt = sb().realtime; if (rt && Array.isArray(rt.channels) && rt.channels.includes(vecchio)) rt.channels = rt.channels.filter(c => c !== vecchio); } catch (e) {}
      p.ricollego = false;
      if (P === p && !p.finita) apriCanale();
    });
  }

  // ---------------- la partita: messaggi con conferma ----------------
  function entraPartita(dati) {
    // mie/loro = le mosse di ogni turno; aspetta = il tavolo che attende quelle dell'altro
    P = Object.assign(dati, { ch: null, mazzo: Zone.daGioco(), mie: {}, loro: {}, aspetta: null, turno: 0, firmeMie: {}, firmeLoro: {}, visti: new Set(), inAttesa: {}, prontoLoro: null, prontoMio: null,
      scadenza: 0, attesaDa: 0, rientro: 0, finita: false, motivo: "", avvPresente: false, iniziata: false, seq: 0 });
    annuncia();
    apriModale(`<div class="invito-vivo"><span class="codice-tag">Sfida dal vivo</span><h2>Mi collego con ${esc(P.avv.nome)}…</h2><p class="nota">Un attimo: prepariamo i mazzi.</p></div>`, { bloccata: true });
    apriCanale();
    const p = P;
    P.timerRete = setInterval(() => rimanda(p), 1500);
    P.timerOrologio = setInterval(orologio, 500);
    // se entro 20 secondi non riusciamo a parlarci, si lascia perdere
    setTimeout(() => { if (P && !P.iniziata && !P.finita) { mostraAvviso("Non riesco a collegarmi con il tuo amico. Riprovate tra poco."); esci(); chiudiModale(); } }, 20000);
  }
  function manda(msg) {
    if (!P) return;
    const k = `${io()}:${++P.seq}`;
    const m = Object.assign({ k, da: io() }, msg);
    P.inAttesa[k] = m;
    try { P.ch.send({ type: "broadcast", event: "m", payload: m }); } catch (e) {}
  }
  function rimanda(p) { for (const m of Object.values(p.inAttesa)) try { p.ch.send({ type: "broadcast", event: "m", payload: m }); } catch (e) {} }
  function ricevi(m) {
    if (!P || !m || m.da !== P.avv.id) return;
    if (m.tipo === "ack") { delete P.inAttesa[m.rif]; return; }
    try { P.ch.send({ type: "broadcast", event: "m", payload: { tipo: "ack", rif: m.k, da: io() } }); } catch (e) {}
    if (P.visti.has(m.k)) return;
    P.visti.add(m.k);
    if (m.tipo === "pronto") { P.prontoLoro = m; provaInizio(); }
    else if (m.tipo === "azione") { if (!P.loro[m.t]) P.loro[m.t] = pulite(m.mosse); consegna(); }
    else if (m.tipo === "firma") { P.firmeLoro[m.t] = m.h; controllaFirme(); }
    else if (m.tipo === "resa") { P.motivo = "resa"; if (P.aspetta) { const f = P.aspetta.f; P.aspetta = null; f(null); } Zone.finisci(0, "ritiro-ne"); }
    else if (m.tipo === "esci") { P.avvUscito = true; }
  }
  function controllaAvversario() {
    if (!P || !P.ch) return;
    const st = P.ch.presenceState() || {}, c = !!st[P.avv.id];
    P.avvPresente = c;
    if (c && P.rientro) Zone.avviso(Zone.fase === "aspetta" ? `<b>${esc(P.avv.nome)} è tornato.</b> <span class="zt">Aspetto la sua mossa…</span>` : `<b>${esc(P.avv.nome)} è tornato.</b>`);
    P.rientro = c ? 0 : (P.rientro || (P.iniziata && !P.finita ? Date.now() + TEMPO_RIENTRO * 1000 : 0));
  }

  // ---------------- inizio e turni ----------------
  function provaInizio() {
    if (!P || P.iniziata || !P.prontoLoro || P.prontoMio !== true) return;
    const avv = P.prontoLoro, lui = Array.isArray(avv.mazzo) ? avv.mazzo.filter((x, i, l) => PER_ID[x] && l.indexOf(x) === i) : [];
    const annulla = t => { mostraAvviso(t); esci(); chiudiModale(); };
    if (avv.v !== VERSIONE) return annulla("Uno dei due ha una versione vecchia del gioco: ricaricate la pagina tutti e due e riprovate.");
    if (lui.length !== 12) return annulla("Il mazzo dell'altro non è completo: la sfida non può partire.");
    P.iniziata = true; P.avv.nome = avv.nome || P.avv.nome; P.avv.avatar = avv.avatar || P.avv.avatar;
    annuncia(); schermoIntero(true);
    avviaSfida({ id: "vivo", nome: P.avv.nome, sotto: "Dal vivo", premio: 0, punti: 0, xp: 0, pari: true, mazzoMio: P.mazzo, mazzoNemico: lui, semePartita: P.seme, ordine: P.host ? [0, 1] : [1, 0], vivo: { id: P.id, avatar: P.avv.avatar } });
    Reazioni.monta();
  }
  // dal telefono dell'altro arrivano solo carte e zone: il motore controlla da solo se si possono giocare
  const pulite = l => (Array.isArray(l) ? l : []).slice(0, 12).filter(m => m && Number.isInteger(m.u) && [0, 1, 2].includes(m.z)).map(m => m.sposta ? { u: m.u, z: m.z, sposta: true } : { u: m.u, z: m.z });
  // il tavolo dice che è cominciato un turno: parte il tempo
  function nuovoTurno(t) { if (!P) return; P.turno = t; P.scadenza = Date.now() + TEMPO_TURNO * 1000; P.attesaDa = 0; }
  // il tavolo consegna le mie mosse e aspetta quelle dell'altro (null = la partita è finita prima)
  function scambia(t, mosse) {
    if (!P) return Promise.resolve(null);
    P.scadenza = 0; P.mie[t] = mosse; P.attesaDa = Date.now(); manda({ tipo: "azione", t, mosse });
    return new Promise(f => { P.aspetta = { t, f }; consegna(); });
  }
  function consegna() { if (!P || !P.aspetta || !P.loro[P.aspetta.t]) return; const { t, f } = P.aspetta; P.aspetta = null; P.attesaDa = 0; f(P.loro[t]); }
  function firmaTurno(t, h) { if (!P) return; P.firmeMie[t] = P.ultima = h; manda({ tipo: "firma", t, h }); controllaFirme(); }
  function controllaFirme() {
    if (!P || P.finita) return;
    for (const t of Object.keys(P.firmeLoro)) if (P.firmeMie[t] && P.firmeMie[t] !== P.firmeLoro[t]) {
      P.finita = true; P.motivo = "contestata";
      apriModale(`<div class="conferma"><h2>Partita annullata</h2><p>I due telefoni non sono d'accordo su come è andato il turno ${t}: di solito vuol dire che uno dei due ha una versione diversa (o modificata) del gioco. Ricaricate la pagina e riprovate.</p><div class="azioni centro"><button class="btn primario" data-azione="esci-vivo">Ok</button></div></div>`, { bloccata: true });
      registra(null, "contestata");
      return;
    }
  }
  // ---------------- orologio: tempo per scegliere e per rientrare ----------------
  function orologio() {
    if (!P || !B || P.finita || B.vincitore >= 0) return;
    ricollega();
    const perAbbandono = () => { P.motivo = "abbandono"; if (P.aspetta) { const f = P.aspetta.f; P.aspetta = null; f(null); } Zone.finisci(0, "abbandono"); };
    if (P.rientro) { if (Date.now() > P.rientro) return perAbbandono(); if (Zone.fase === "gioca" || Zone.fase === "aspetta") Zone.avviso(`<b>${esc(P.avv.nome)} si è disconnesso.</b> <span class="zt">Ha ${Math.ceil((P.rientro - Date.now()) / 1000)} s per tornare.</span>`); }
    // connesso ma fermo (telefono bloccato, scheda in secondo piano): dopo un minuto e mezzo oltre il suo tempo, vinci tu
    if (P.attesaDa && Date.now() - P.attesaDa > (TEMPO_TURNO + TEMPO_RIENTRO) * 1000) return perAbbandono();
    const s = P.scadenza ? Math.max(0, Math.ceil((P.scadenza - Date.now()) / 1000)) : 0;
    Zone.tempo(P.scadenza && Zone.fase === "gioca" ? s : null);
    if (P.scadenza && !s && Zone.fase === "gioca") { P.scadenza = 0; Zone.passa(); }   // tempo finito: parte quello che hai messo in campo
  }

  // ---------------- fine ----------------
  // reazioni: niente conferma di ricezione, se una si perde pazienza
  function mandaReazione(i) { if (P && P.ch) try { P.ch.send({ type: "broadcast", event: "r", payload: { da: io(), r: i } }); } catch (e) {} }

  function resa() {
    if (!P || !B) return;
    manda({ tipo: "resa" });
    P.motivo = "resa";
  }
  async function registra(vincitore, motivo) {
    if (!P || P.registrata) return;
    P.registrata = true;
    try {
      const r = await rpcSociale("chiudi_partita_vivo", { partita: P.id, avversario: P.avv.id, sono_a: P.host, chi_vince: vincitore, firma: P.ultima || "", motivo });
      P.esitoServer = r && r.stato; P.puntiServer = r ? Number(r.punti) || 0 : 0;
    } catch (e) { P.esitoServer = "errore"; P.erroreServer = e.message; }
    try { Torneo.carica(true); } catch (e) { /* il torneo è un extra */ }
    if (B && B.vincitore >= 0) aggiornaBattaglia();
  }
  function chiudi() {
    const L = livelloAttuale, vinto = B.vincitore === 0;
    L.espCarte = premiaCarte(1.8, vinto);
    const e = { vinto, monete: piuMonete(vinto ? 100 : 30), xp: ridXP(vinto ? 130 : 50) };
    if (vinto) { S.stats.vittorie++; S.stats.vinteVivo = (S.stats.vinteVivo || 0) + 1; } else if (!B.pari) S.stats.sconfitte++;
    S.monete += e.monete;
    const su = aggiungiXP(e.xp);
    L.esito = e;
    Missioni.evento("amico", { vinto });
    if (vinto) Missioni.evento("vittoria", { squadra: B.lati[0].squadra.map(x => x.id) });
    salva(); aggiornaTesta(); aggiornaBattaglia();
    if (su) setTimeout(() => mostraAvviso(`Pass: livello ${su} raggiunto!`), 900);
    if (P) {
      P.finita = true; P.scadenza = 0; P.rientro = 0;
      registra(B.pari ? null : vinto ? io() : P.avv.id, B.pari ? "pari" : P.motivo || "normale");
      if (vinto) setTimeout(() => { const el = $(".fine b"); if (el) { const [x, y] = FX.centro(el); FX.esplosione(x, y, { n: 80, forma: "coriandolo", colori: ["#f2c14e", "#ff2e46", "#3fd8ff", "#ffffff"], velocita: 8, dimensione: 5 }); } }, 250);
    }
  }
  function htmlFine() {
    const e = livelloAttuale.esito || {}, nome = P ? P.avv.nome : livelloAttuale.nome;
    const motivo = P && P.motivo === "abbandono" ? `${esc(nome)} ha abbandonato la partita.` : P && P.motivo === "resa" ? (e.vinto ? `${esc(nome)} si è arreso.` : "Ti sei arreso.") : "";
    const srv = !P ? "" : P.esitoServer === "ok" ? (e.vinto ? `<span class="punti-amico">+3 punti classifica</span>` : `<span class="nota">Risultato registrato.</span>`)
      : P.esitoServer === "attesa" ? `<small class="nota">Aspetto che anche ${esc(nome)} confermi il risultato…</small>`
      : P.esitoServer === "abbandono" ? (P.puntiServer ? `<span class="punti-amico">+3 punti classifica (vittoria per abbandono)</span>` : `<small class="nota">Vittoria per abbandono: oggi contro ${esc(nome)} l'hai già avuta, questa non dà punti.</small>`)
      : B.pari ? `<small class="nota">Pareggio: nessun punto.</small>`
      : P.esitoServer === "contestata" ? `<small class="errore">Risultato contestato: nessun punto.</small>`
      : P.esitoServer === "errore" ? `<small class="errore">${esc(P.erroreServer || "Non riesco a registrare il risultato.")}</small>` : `<small class="nota">Registro il risultato…</small>`;
    return `<div class="fine ${e.vinto ? "vinto" : "perso"}">
      <b>${titoloFine()}</b>
      <span>${e.vinto ? `Hai battuto ${esc(nome)} dal vivo!` : B.pari ? "Siete finiti pari in tutto." : `${esc(nome)} ha vinto questa volta.`}</span>
      ${motivo ? `<span class="nota">${motivo}</span>` : ""}
      ${srv}
      <span>+${e.monete} monete · +${e.xp} XP</span>
      ${htmlEspCarte()}
      <div class="azioni centro">${P && eOnline(P.avv.id) ? `<button class="btn primario" data-fx="onda" data-sfida-vivo="${esc(P.avv.id)}">Rivincita</button>` : ""}<button class="btn" data-fx="salto" data-azione="esci-vivo">Torna alle sfide</button></div>
    </div>`;
  }
  // ascolta le conferme del server mentre si guarda il risultato (l'altro può confermare dopo)
  async function aggiornaEsito() {
    if (!P || P.esitoServer !== "attesa") return;
    try { const { data } = await sb().from("partite_vivo").select("stato,punti").eq("id", P.id); const st = data && data[0] && data[0].stato; if (st && st !== "attesa") { P.esitoServer = st; P.puntiServer = Number(data[0].punti) || 0; aggiornaBattaglia(); } } catch (e) {}
  }
  setInterval(aggiornaEsito, 3000);
  function esci() {
    if (!P) return;
    const p = P;
    try { manda({ tipo: "esci" }); } catch (e) {}
    clearInterval(p.timerOrologio);
    setTimeout(() => { clearInterval(p.timerRete); try { sb().removeChannel(p.ch); } catch (e) {} }, 5000);   // il tempo di far arrivare le ultime conferme
    if (P === p) P = null;
    annuncia();
  }

  return { htmlStrada, partitaDi, mandaReazione, avvia, htmlAmici, eOnline, quantiOnline, sfida, annullaInvito, rispondi, rifiutaSeInvito, nuovoTurno, scambia, firmaTurno, resa, chiudi, htmlFine, esci,
    get inPartita() { return !!P; } };
})();
