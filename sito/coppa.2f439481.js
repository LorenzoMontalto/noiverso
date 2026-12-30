// ============================================================
//  30 dic 2026: LA COPPA DELLA SETTIMANA. Cinque partite uguali per tutti: stesso mazzo, stesse carte pescate, stesse zone e
//  stesso avversario. Escono dalla data del lunedì, quindi non serve mandarle in giro. Ognuna si gioca una volta sola.
//  Punti (li conta il server, supabase/schema.sql «Coppa della settimana»): 10 per ogni zona vinta, più il vantaggio di
//  potenza se vinci, al massimo 20. Esempio: 2 zone e 48 a 35 = 20 + 13 = 33.
//  Le mosse si salvano a ogni turno su questo dispositivo: se il gioco si chiude a metà, la partita riprende da lì.
// ============================================================
const Coppa = (() => {
  const VISTA = "modo-coppa", QUANTE = 5, n = v => Number(v || 0), attiva = () => socialeAttivo() && !S.admin;
  let st = null, errore = "", manca = false, alle = 0, inCorso = null, ultima = null, occupato = false, cache = null, sc = 0;
  const chiave = () => "nv-coppa-" + Archivio.uid;
  const leggi = () => { try { return JSON.parse(localStorage.getItem(chiave()) || "{}"); } catch (e) { return {}; } }, scrivi = d => { try { localStorage.setItem(chiave(), JSON.stringify(d)); } catch (e) {} };
  // le mie partite cominciate qui: { settimana, p: { 1: { st: [mosse di ogni turno], esito } } }
  const locale = () => { const d = leggi(); return st && d.settimana === st.settimana ? d : { settimana: st ? st.settimana : "", p: {} }; };
  const segnaLocale = (k, v) => { const d = locale(); d.p[k] = Object.assign(d.p[k] || {}, v); scrivi(d); };
  function partite() {
    const l = Gara.lunedi(); if (cache && cache.l === l) return cache.p;
    const r = mulberry32(Zone.semeDi("coppa:" + l)), mesc = a => { a = a.slice(); for (let i = a.length; i-- > 1;) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, miei = mesc(ZONE_MAZZI), suoi = mesc(ZONE_MAZZI);
    cache = { l, p: Array.from({ length: QUANTE }, (_, i) => { const mio = miei[i % miei.length]; let k = i; while (suoi[k % suoi.length].id === mio.id) k += QUANTE; return { n: i + 1, mio, suo: suoi[k % suoi.length], campi: mesc(Object.keys(ZM.CAMPI_Z)).slice(0, 3), seme: Zone.semeDi(`coppa:${l}:${i}`) }; }) };
    return cache.p;
  }
  const mie = () => st ? Object.fromEntries(st.mie.map(x => [x.n, x])) : {}, fatte = () => st ? st.mie.filter(x => x.punti !== null).length : null, punti = () => st ? st.mie.reduce((t, x) => t + n(x.punti), 0) : 0;
  const prossima = () => { const m = mie(); return partite().find(p => !m[p.n] || m[p.n].punti === null); };
  function metti(d) { if (!d || !Array.isArray(d.mie)) return; st = d; errore = ""; manca = false; alle = Date.now(); sc = Date.parse(d.adesso) - Date.now() || 0; premia(); }
  const erroreDi = e => { const t = String(e && e.message || e); if (/coppa_|schema cache|could not find|does not exist/i.test(t)) { manca = true; return "La Coppa non è ancora accesa sul server."; } return /fetch|network|timeout/i.test(t) ? "non c'è rete" : t; };
  // chi le finisce tutte e cinque prende un premio, qualunque sia il punteggio
  function premia() { if (fatte() < QUANTE || S.coppa === st.settimana) return; S.coppa = st.settimana; const m = piuMonete(200); S.monete += m; salva(); aggiornaTesta(); mostraAvviso(`Coppa finita: +${m} monete`); }
  async function carica(forza) {
    if (!attiva() || inCorso || (!forza && Date.now() - alle < 20000)) return inCorso; alle = Date.now();
    return inCorso = (async () => {
      const prima = JSON.stringify(st && [st.mie, st.righe]);
      try { metti(await rpcSociale("coppa_stato")); for (const [k, x] of Object.entries(locale().p)) { const m = mie()[k]; if (x.esito && m && m.punti === null) metti(await rpcSociale("coppa_chiudi", { settimana: st.settimana, n: +k, ...x.esito })); } } catch (e) { errore = erroreDi(e); }
      inCorso = null; if ([VISTA, "sfida"].includes(vista) && !B && (errore || JSON.stringify([st.mie, st.righe]) !== prima)) disegnaQuieto();
    })();
  }

  async function gioca() {
    if (occupato) return; if (B) { if (Zone.fase !== "finita") return; esciBattaglia(); await new Promise(f => setTimeout(f, 150)); }
    if (!attiva()) { mostraAvviso("La Coppa si gioca online, con il tuo profilo."); return; } if (!st) await carica(true); const p = st && prossima(); if (!p) { disegnaQuieto(); return; }
    occupato = true; let d; try { d = await rpcSociale("coppa_inizia", { settimana: st.settimana, n: p.n }); } catch (e) { occupato = false; mostraAvviso(erroreDi(e)); if (manca) disegnaQuieto(); return; } occupato = false;
    if (d.chiusa) return carica(true); const x = locale().p[p.n];
    if (!d.nuova && !x) { apriModale(`<div class="modo-conferma"><h2>Partita già cominciata</h2><p>La partita ${p.n} l'hai cominciata su un altro dispositivo, e le mosse sono salvate lì. Riprendila da quello, oppure chiudila con 0 punti e passa alla prossima.</p><div class="azioni centro"><button class="btn oro" data-azione="chiudi">La riprendo di là</button><button class="btn" data-azione="coppa-zero">Chiudila con 0 punti</button></div></div>`); return; }
    if (!x) segnaLocale(p.n, { st: [] });
    const L = { id: "coppa", modo: Coppa, n: p.n, settimana: st.settimana, nome: p.suo.nome, sotto: `Coppa · partita ${p.n} di ${QUANTE}`, sottoMio: "Mazzo " + p.mio.nome, ia: 3, premio: 0, punti: 0, xp: 0, pari: true, mazzoMio: p.mio.carte.slice(), mazzoNemico: p.suo.carte.slice(), semePartita: p.seme & 0x7fffffff,
      regole: { campi: p.campi }, storico: x && x.st && x.st.length ? x.st : null, casoTurno: t => mulberry32(p.seme ^ t * 0x9e3779b9), segna: s => segnaLocale(p.n, { st: s }) };
    schermoIntero(true); avviaSfida(L); if (L.storico) mostraAvviso("Riprendo da dove eri rimasto");
  }
  async function aZero() { chiudiModale(); const p = prossima(); if (!p) return; try { metti(await rpcSociale("coppa_chiudi", { settimana: st.settimana, n: p.n, vinta: false, zone: 0, vantaggio: 0 })); } catch (e) { mostraAvviso(erroreDi(e)); } disegnaQuieto(); }
  async function chiudi() {
    const L = livelloAttuale, vinta = B.vincitore === 0, zone = L.resa ? 0 : B.zone.filter(x => x > 0).length, vantaggio = vinta ? Math.max(0, Math.round(B.potenza[0] - B.potenza[1])) : 0, mon = piuMonete(vinta ? 60 : 15), xp = vinta ? ridXP(80) : XP_SCONFITTA;
    const esito = { vinta, zone, vantaggio }; segnaLocale(L.n, { esito }); S.monete += mon; const su = aggiungiXP(xp); salva(); aggiornaTesta(); if (su) setTimeout(() => mostraAvviso(`Pass: livello ${su} raggiunto!`), 900);
    ultima = { n: L.n, vinta, pari: B.pari, zone, vantaggio, mon, xp, punti: zone * 10 + (vinta ? Math.min(20, vantaggio) : 0), stato: "invio" }; aggiornaBattaglia(); const u = ultima;
    try { metti(await rpcSociale("coppa_chiudi", { settimana: L.settimana, n: L.n, ...esito })); u.stato = "ok"; } catch (e) { u.stato = "no"; u.errore = erroreDi(e); }
    aggiornaBattaglia();
  }
  const posto = () => { const i = st ? st.righe.findIndex(r => r.id === Archivio.uid) : -1; return i + 1; };
  function htmlFine() {
    const u = ultima || {}, f = fatte();
    return `<div class="fine ${u.vinta ? "vinto" : "perso"}"><b>${titoloFine()}</b><div class="ga-prese"><strong>${u.punti} punti</strong></div>
      <span>${u.zone} ${u.zone === 1 ? "zona" : "zone"} × 10${u.vinta ? ` + ${Math.min(20, u.vantaggio)} di vantaggio` : ""}</span><span>${u.stato === "invio" ? "Mando il risultato…" : u.stato === "no" ? `Il risultato non è partito: ${esc(u.errore)}. Lo rimando io appena possibile.` : `${f} ${f === 1 ? "partita" : "partite"} su ${QUANTE} · ${punti()} punti in tutto · ${posto()}° posto`}</span><span>+${u.mon} monete · +${u.xp} XP</span>
      <div class="azioni centro">${u.stato === "ok" && f < QUANTE ? `<button class="btn primario" data-fx="onda" data-azione="coppa-gioca">Partita ${f + 1}</button>` : ""}<button class="btn" data-azione="coppa-pagina">Classifica</button></div></div>`;
  }
  const fila = ids => `<div class="zp-fila">${ids.slice().sort((a, b) => Zone.dati()[a].c - Zone.dati()[b].c).map(id => `<button class="zc" data-zona="info" data-id="${id}" data-l="enigma" aria-label="${esc(PER_ID[id].nome)}: apri">${Zone.htmlCartaZ(id)}</button>`).join("")}</div>`;
  function html() {
    const testa = `<div class="modo-testa"><span class="t-ico" aria-hidden="true">${emblemaModo("coppa")}</span><div><h2>Coppa della settimana</h2><p class="nota">Cinque partite uguali per tutti. Le tue carte non contano: conta come le giochi.</p></div></div>`;
    if (!attiva()) return `<section class="modo-pagina ga">${testa}<p class="nx-nota">La Coppa si gioca online, con il tuo profilo.</p></section>`;
    if (!st) { setTimeout(() => carica(), 0); return `<section class="modo-pagina ga">${testa}<p class="nx-nota">${manca && Archivio.proprietario ? "Manca un passo: esegui <b>aggiorna-30-dic-sera.sql</b> su Supabase e la Coppa si accende." : errore ? esc(errore) : "Carico…"}</p></section>`; }
    if (Date.now() - alle > 60000) setTimeout(() => carica(), 0);
    const m = mie(), p = prossima(), f = fatte(), via = p && m[p.n];
    return `<section class="modo-pagina ga cp">${testa}
      <ol class="cp-passi">${partite().map(x => { const q = m[x.n], ok = q && q.punti !== null; return `<li class="${ok ? q.vinta ? "si" : "no" : p && p.n === x.n ? "ora" : ""}"><small>Partita ${x.n}</small><b>${ok ? q.punti : "–"}</b><span>${ok ? q.vinta ? "Vinta" : "Persa" : esc(x.mio.nome)}</span></li>`; }).join("")}</ol>
      ${p ? `<div class="cp-ora"><div class="nx-tit"><h3>Partita ${p.n}</h3></div><p class="nota">Si gioca una volta sola. Guarda bene i due mazzi qui sotto prima di cominciare.</p>
        <div class="azioni centro"><button class="btn oro grande" data-fx="spinta" data-azione="coppa-gioca">${via ? "Riprendi" : "Gioca"} la partita ${p.n}</button></div>
        <div class="en-riga"><span class="en-tit">Il tuo mazzo · ${esc(p.mio.nome)}</span>${fila(p.mio.carte)}</div><div class="en-riga"><span class="en-tit">L'avversario · ${esc(p.suo.nome)}</span>${fila(p.suo.carte)}</div>
        <div class="en-riga"><span class="en-tit">Le zone</span><p class="nota">${p.campi.map(c => `<b>${esc(ZM.CAMPI_Z[c].nome)}</b>: ${esc(ZM.CAMPI_Z[c].desc)}`).join("<br>")}</p></div>
</div>`
        : `<p class="nx-nota">Le hai giocate tutte: <b>${punti()} punti</b>. Lunedì ne arrivano altre cinque.</p>`}
      <div class="nx-tit"><h3>Classifica</h3></div>${st.righe.length ? `<ol class="ga-primi">${st.righe.slice(0, 20).map((r, i) => `<li class="${r.id === Archivio.uid ? "io" : ""}"><i>${i + 1}</i>${htmlAvatar(String(r.avatar || ""))}<b>${esc(String(r.nome || "Giocatore"))}</b><span>${n(r.punti)} <small>${n(r.fatte)}/${QUANTE}</small></span></li>`).join("")}</ol>` : `<p class="nx-nota">Non ha ancora giocato nessuno: il primo posto è libero.</p>`}
      ${st.scorsa.length ? `<p class="nx-nota">La settimana scorsa: ${st.scorsa.map((x, i) => `${i + 1}° <b>${esc(String(x.nome))}</b> ${n(x.punti)}`).join(" · ")}</p>` : ""}
      <details class="nx-info"><summary>Come funziona</summary><ul><li>Tutti giocano le stesse cinque partite, con lo <b>stesso mazzo</b>, le <b>stesse carte pescate</b> e lo stesso avversario, guidato dal computer al massimo livello.</li><li>Prendi <b>10 punti per ogni zona vinta</b> e, se vinci, il <b>vantaggio di potenza</b> (al massimo 20). Esempio: 2 zone e 48 a 35 sono 20 + 13 = <b>33 punti</b>.</li><li>Ogni partita si gioca <b>una volta sola</b>. Se il gioco si chiude a metà la riprendi dallo stesso turno, sullo stesso dispositivo.</li><li>Il lunedì a mezzanotte i primi tre ricevono: 1° 900 monete + Bustina Epica, 2° 500 monete + Bustina, 3° 300 monete. Chi le finisce tutte e cinque prende comunque ${piuMonete(200)} monete.</li></ul></details></section>`;
  }
  return { vista: VISTA, partite, gioca, aZero, chiudi, htmlFine, html, carica, fatte: () => { if (attiva() && !st) setTimeout(() => carica(), 0); return fatte(); }, punti, get stato() { return st; } };
})();
