// ============================================================
//  REGALI TRA AMICI · ENIGMA DEL GIORNO   (nov 2026)
// ============================================================

// ---------------- REGALI TRA AMICI ----------------
// Ogni giorno puoi mandare un regalo gratis a un amico: 3 potenziatori universali ✪. Il server tiene il conto
// (uno al giorno per chi lo manda, giorno di Roma) e chi lo riceve lo riscuote dalla home.
const Regali = (() => {
  const VALORE = 3;   // ✪ per regalo
  let stato = { mandato: null, arrivati: [] }, caricato = false;
  async function carica() {
    if (!socialeAttivo() || S.admin) return;
    try { const d = await rpcSociale("regali_stato"); stato = { mandato: d && d.mandato || null, arrivati: Array.isArray(d && d.arrivati) ? d.arrivati : [] }; caricato = true; aggiornaTesta(); if (vista === "strada") disegnaQuieto(); }
    catch (e) { /* schema vecchio o offline: niente regali per ora */ }
  }
  const mandatoOggi = () => stato.mandato;
  const arrivati = () => stato.arrivati.length;
  async function manda(id, nome) {
    if (stato.mandato) { mostraAvviso("Hai già mandato il regalo di oggi: domani puoi mandarne un altro."); return; }
    try { await rpcSociale("manda_regalo", { amico: id }); stato.mandato = id; chiudiModale(); mostraAvviso(`🎁 Regalo mandato a ${nome}: riceverà ${VALORE} potenziatori universali ✪.`); disegnaQuieto(); }
    catch (e) { mostraAvviso(String(e.message || e).includes("già") ? "Hai già mandato il regalo di oggi." : `Non riesco a mandare il regalo: ${e.message || e}`); }
  }
  async function riscuoti() {
    try {
      const n = await rpcSociale("riscuoti_regali"); const q = Math.max(0, Math.min(30, +n || 0));
      const da = [...new Set(stato.arrivati.map(x => x.nome))].slice(0, 3).join(", ");
      stato.arrivati = [];
      if (q) { S.jolly = Math.max(0, Math.floor(S.jolly || 0)) + q * VALORE; salva(); mostraAvviso(`🎁 ${q} ${q === 1 ? "regalo" : "regali"}${da ? ` da ${da}` : ""}: +${q * VALORE} potenziatori universali ✪`); }
      aggiornaTesta(); disegna();
    } catch (e) { mostraAvviso("Non riesco a riscuotere i regali adesso. Riprova tra poco."); }
  }
  // il tasto nel profilo di un amico
  const htmlTasto = r => !socialeAttivo() || S.admin || !r || !r.id || r.id === Archivio.uid ? "" :
    stato.mandato === r.id ? `<button class="btn piccolo" disabled>🎁 Regalo di oggi mandato</button>`
    : stato.mandato ? `<button class="btn piccolo" disabled title="Uno al giorno">🎁 Hai già mandato il regalo di oggi</button>`
    : `<button class="btn oro" data-fx="coriandoli" data-regalo="${esc(r.id)}" data-regalo-nome="${esc(String(r.nome || "Giocatore"))}">🎁 Manda un regalo (${VALORE} ✪)</button>`;
  return { carica, mandatoOggi, arrivati, manda, riscuoti, htmlTasto, VALORE, get caricato() { return caricato; } };
})();

// ---------------- ENIGMA DEL GIORNO ----------------
// Ogni giorno una partita uguale per tutti: stesso mazzo, stesso avversario, stesse zone e stesse carte pescate (tutto esce dal
// seme del giorno, anche le scelte del computer). Vince chi arriva in fondo con più vantaggio: si può riprovare quanto si vuole,
// conta il risultato migliore. La prima vittoria del giorno dà monete.
// Il server tiene un numero dove il più basso è il migliore (una volta erano i turni): ci scrivo 200 − vantaggio.
// Esempio: 48 a 35 = vantaggio 13 → 187.
const Enigma = (() => {
  const VISTA = "modo-enigma";
  const oggi = () => { const d = new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Rome" })); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const semeDi = s => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const inNumero = v => 200 - Math.max(1, Math.min(195, v)), vantaggio = n => 200 - n;
  let cache = null;
  function delGiorno() {
    const g = oggi(); if (cache && cache.giorno === g) return cache;
    const seme = semeDi("enigma:" + g), r = mulberry32(seme), M = ZONE_MAZZI, a = Math.floor(r() * M.length), b = (a + 1 + Math.floor(r() * (M.length - 1))) % M.length;
    const z = Object.keys(ZM.CAMPI_Z), campi = []; while (campi.length < 3) campi.push(z.splice(Math.floor(r() * z.length), 1)[0]);
    return cache = { giorno: g, seme, mio: M[a], suo: M[b], campi };
  }
  const mio = () => (S.enigma && S.enigma.giorno === oggi() && S.enigma.z) ? S.enigma : null;   // { giorno, z: 1 (battaglia a zone), migliore (200 − vantaggio), inviato, tentativi, premiato }
  let classifica = null, ultimo = null, erroreInvio = "", inCorso = false, caricataAlle = 0;
  async function caricaClassifica(controlla = true) {
    if (!socialeAttivo()) return;
    try { classifica = { giorno: oggi(), righe: await rpcSociale("classifica_enigma", { giorno: oggi() }) || [] }; }
    catch (e) { classifica = { giorno: oggi(), righe: classifica && classifica.righe || [], errore: String(e.message || e) }; }
    caricataAlle = Date.now();
    // controllo finale: ho un risultato di oggi ma in classifica non ci sono (e non è piena)? Allora il server non
    // l'ha salvato davvero: lo rimando subito, una volta sola per apertura (niente giri infiniti)
    const m = mio();
    if (controlla && m && m.migliore && !S.admin && !classifica.errore && Array.isArray(classifica.righe) && classifica.righe.length < 50
        && !classifica.righe.some(r => r.id === Archivio.uid)) { m.inviato = 0; return invia(false); }
    if (vista === VISTA && !B) disegnaQuieto();
  }
  // manda al server il risultato migliore di oggi se non l'ha ancora ricevuto (anche se un invio prima era fallito,
  // per esempio offline o prima di aggiornare il database), poi ricarica la classifica.
  // Vale come ricevuto solo se il server risponde con il numero di turni che ha salvato (una versione vecchia
  // del database poteva rispondere «niente» senza salvare).
  async function invia(controlla = true) {
    const m = mio();
    if (inCorso || !m || !m.migliore || m.inviato === m.migliore || !socialeAttivo() || S.admin) return caricaClassifica(controlla);
    inCorso = true;
    try {
      const salvato = await rpcSociale("registra_enigma", { giorno: m.giorno, turni: m.migliore });
      if (Number.isFinite(+salvato) && +salvato > 0 && +salvato <= m.migliore) { m.inviato = m.migliore; erroreInvio = ""; salva(); }
      else erroreInvio = "il server non ha salvato il risultato (esegui di nuovo schema.sql su Supabase)";
    } catch (e) { erroreInvio = String(e.message || e); }
    inCorso = false;
    return caricaClassifica(controlla);
  }
  function gioca() {
    const E = delGiorno();
    avviaSfida({ id: "enigma", nome: E.suo.nome, sotto: "Enigma del giorno", sottoMio: "Mazzo " + E.mio.nome, ia: 2, premio: 0, punti: 0, xp: 0, modo: Enigma, pari: true,
      mazzoMio: E.mio.carte.slice(), mazzoNemico: E.suo.carte.slice(), semePartita: E.seme & 0x7fffffff, caso: mulberry32(E.seme ^ 0x5bd1e995), regole: { campi: E.campi } });
  }
  function chiudi() {
    const vinto = B.vincitore === 0, vant = Math.max(1, B.potenza[0] - B.potenza[1]), turni = inNumero(vant), g = delGiorno().giorno;
    const m = mio() || { giorno: g, z: 1, migliore: 0, tentativi: 0, premiato: false };
    m.tentativi++;
    let premio = 0, record = false;
    if (vinto) {
      if (!m.migliore || turni < m.migliore) { m.migliore = turni; record = true; }
      if (!m.premiato && !S.admin) { premio = piuMonete(150); S.monete += premio; m.premiato = true; aggiungiXP(ridXP(80)); }
    }
    S.enigma = m; ultimo = { vinto, vant, premio, record };
    salva(); aggiornaBattaglia();
    if (vinto) invia();
  }
  function htmlFine() {
    const e = ultimo || { vinto: B.vincitore === 0, vant: 1 };
    return `<div class="fine ${e.vinto ? "vinto" : "perso"}"><b>${e.vinto ? `Vinto con +${e.vant}!` : "Non questa volta"}</b>
      <span>${e.vinto ? `${e.record ? "È il tuo risultato migliore di oggi. " : `Il tuo migliore di oggi resta +${mio() ? vantaggio(mio().migliore) : e.vant}. `}${e.premio ? `+${e.premio} monete per la prima vittoria del giorno.` : ""}` : "Riprova: le carte arrivano nello stesso ordine, quindi ora sai già cosa pescherai."}</span>
      <div class="azioni centro"><button class="btn primario" data-fx="onda" data-azione="enigma-gioca">Riprova</button><button class="btn" data-azione="esci-battaglia">Classifica</button></div></div>`;
  }
  const fila = ids => `<div class="zp-fila">${ids.slice().sort((a, b) => Zone.dati()[a].c - Zone.dati()[b].c).map(id => `<button class="zc" data-zona="info" data-id="${id}" data-l="enigma" aria-label="${esc(PER_ID[id].nome)}: apri">${Zone.htmlCartaZ(id)}</button>`).join("")}</div>`;
  function htmlPagina() {
    const E = delGiorno(), m = mio();
    // a ogni apertura della pagina: rimanda il risultato se serve e ricarica la classifica (gli amici giocano nel frattempo)
    if (!classifica || classifica.giorno !== oggi()) classifica = { giorno: oggi(), righe: null };
    // (al massimo ogni 10 secondi: ridisegnare la pagina dopo il caricamento non fa ripartire un altro caricamento)
    if (!inCorso && Date.now() - caricataAlle > 10000) { caricataAlle = Date.now(); invia(); }
    const righe = classifica.righe && classifica.righe.filter(r => num(r.turni) >= 100);
    return `<div class="enigma">
      <p class="nota">Ogni giorno la stessa partita per tutti: mazzi, zone e carte pescate sono già decisi. Vinci con <b>più vantaggio</b> che puoi (la tua potenza totale meno la sua): puoi riprovare quanto vuoi, conta il migliore. La prima vittoria del giorno dà ${piuMonete(150)} monete.</p>
      <div class="en-riga"><span class="en-tit">Il tuo mazzo · ${esc(E.mio.nome)}</span>${fila(E.mio.carte)}</div>
      <div class="en-riga"><span class="en-tit">L'avversario · ${esc(E.suo.nome)}</span>${fila(E.suo.carte)}</div>
      <div class="en-riga"><span class="en-tit">Le zone</span><p class="nota">${E.campi.map(c => `<b>${esc(ZM.CAMPI_Z[c].nome)}</b>: ${esc(ZM.CAMPI_Z[c].desc)}`).join("<br>")}</p></div>
      <div class="azioni centro"><button class="btn oro grande" data-fx="spinta" data-azione="enigma-gioca">${m && m.migliore ? `Riprova (il tuo migliore: +${vantaggio(m.migliore)})` : m ? "Riprova" : "Gioca l'enigma"}</button></div>
      <div class="cm-box en-classifica"><h3>🧩 Classifica di oggi</h3>${!socialeAttivo() ? `<p class="nota">La classifica si vede solo giocando online.</p>` : righe === null ? `<p class="nota">Carico…</p>` : righe.length
        ? `<ol>${righe.slice(0, 15).map((r, i) => `<li class="${r.id === Archivio.uid ? "io" : ""}"><span>${["🥇", "🥈", "🥉"][i] || i + 1 + "."}</span><b>${esc(String(r.nome || "Giocatore"))}</b><em>+${vantaggio(num(r.turni))}</em></li>`).join("")}</ol>`
        : `<p class="nota">${classifica.errore ? "" : "Nessuno l'ha ancora risolto oggi: il primo posto è libero."}</p>`}
        ${S.admin ? `<p class="nota">Sei nello slot admin: i risultati di qui non vanno in classifica.</p>` : ""}
        ${socialeAttivo() && (classifica.errore || erroreInvio) ? `<p class="nota errore">Non riesco ${erroreInvio ? "a mandare il tuo risultato" : "a leggere la classifica"}: ${esc(erroreInvio || classifica.errore)}. Riprovo da solo quando riapri questa pagina.</p>` : ""}
        ${m && m.migliore && m.inviato !== m.migliore && socialeAttivo() && !S.admin && !erroreInvio ? `<p class="nota">Sto mandando il tuo risultato…</p>` : ""}</div>
    </div>`;
  }
  const fattoOggi = () => !!(mio() && mio().migliore);
  return { vista: VISTA, vantaggio, invia, delGiorno, gioca, chiudi, htmlFine, htmlPagina, fattoOggi, oggi, mio };
})();
