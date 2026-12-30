// ============================================================
//  30 dic 2026: LA CLASSIFICATA. La classifica della settimana si fa con le corone, giocando da soli quando si vuole.
//  L'avversario è il mazzo vero di un amico (o uno fatto dal gioco), guidato dal computer; i livelli delle carte non contano.
//  Corone = zone vinte × serie di vittorie (da ×1 a ×5). Le conta il server (supabase/schema.sql, «le corone»), qui si vedono e basta.
//  Riparte da sola ogni lunedì a mezzanotte, ora italiana.
// ============================================================
const Gara = (() => {
  let st = null, errore = "", manca = false, alle = 0, inCorso = null, cerca = false, ultima = null, scarto = 0;
  const CODA = "nv-gara-coda", n = v => Number(v || 0), attiva = () => socialeAttivo() && !S.admin;
  const mia = () => (st && st.righe.find(r => r.id === Archivio.uid)) || { corone: 0, vinte: 0, giocate: 0 };
  // la posizione vera: conta solo chi ha almeno una corona
  const posto = (righe = st ? st.righe : []) => { const i = righe.filter(r => n(r.corone) > 0).findIndex(r => r.id === Archivio.uid); return i < 0 ? 0 : i + 1; };
  const corona = (cl = "") => `<img class="cor${cl ? " " + cl : ""}" src="${Ambienti.url("pr-corona")}" alt="" draggable="false">`;
  const corone = v => `${n(v).toLocaleString("it-IT")} ${n(v) === 1 ? "corona" : "corone"}`;
  function metti(d) {
    if (!d || !Array.isArray(d.righe)) return; st = d; errore = ""; manca = false; alle = Date.now(); scarto = Date.parse(d.adesso) - Date.now() || 0;
    if (typeof classificaDati !== "undefined" && classificaDati) classificaDati = ordinaClassifica(unisci(classificaDati));
    try { Gradi.controlla(); } catch (e) {}
  }
  // le righe della classifica (nomi, avatar, livelli) con le corone di questa settimana
  function unisci(righe) {
    if (!st) return righe; const m = Object.fromEntries(st.righe.map(r => [r.id, r]));
    return righe.map(r => { const g = m[r.id]; return Object.assign({}, r, { punti: g ? n(g.corone) : 0, vinte_gara: g ? n(g.vinte) : 0, giocate_gara: g ? n(g.giocate) : 0 }); });
  }
  const erroreDi = e => { const t = String(e && e.message || e); if (/gara_|schema cache|could not find|does not exist/i.test(t)) { manca = true; return "La classifica nuova non è ancora accesa sul server."; } return /fetch|network|timeout/i.test(t) ? "non c'è rete" : t; };
  async function carica(forza) {
    if (!socialeAttivo() || inCorso || (!forza && Date.now() - alle < 20000)) return inCorso;
    alle = Date.now();
    return inCorso = (async () => {
      const prima = JSON.stringify(st && [st.righe, st.serie, st.oggi, st.settimana]);
      try { await svuotaCoda(); metti(await rpcSociale("gara_stato")); } catch (e) { errore = erroreDi(e); }
      inCorso = null;
      if (["classifica", "modo-gara", "strada", "sfida"].includes(vista) && !B && (errore || JSON.stringify([st.righe, st.serie, st.oggi, st.settimana]) !== prima)) disegnaQuieto();
    })();
  }
  // un risultato che non è partito (rete caduta a fine partita) si rimanda appena si può: il server lo accetta per 3 ore
  const leggi = () => { try { return JSON.parse(localStorage.getItem(CODA) || "[]"); } catch (e) { return []; } }, scrivi = l => { try { localStorage.setItem(CODA, JSON.stringify(l)); } catch (e) {} };
  async function svuotaCoda() { for (const x of leggi()) { if (x.u !== Archivio.uid) continue; try { await rpcSociale("gara_chiudi", { partita: x.id, esito: x.esito, zone: x.zone }); } catch (e) { if (/fetch|network|rete|timeout/i.test(String(e && e.message || e))) return; } scrivi(leggi().filter(y => y.id !== x.id)); } }

  // quanto manca al lunedì: «4 giorni e 12 ore», «3 ore e 5 minuti»
  function manca_() { if (!st) return ""; const m = Math.max(0, Math.floor((Date.parse(st.fine) - Date.now() - scarto) / 60000)), g = Math.floor(m / 1440), o = Math.floor(m % 1440 / 60), k = m % 60, p = (v, a, b) => `${v} ${v === 1 ? a : b}`;
    return g ? `${p(g, "giorno", "giorni")}${o ? ` e ${p(o, "ora", "ore")}` : ""}` : o ? `${p(o, "ora", "ore")}${k ? ` e ${p(k, "minuto", "minuti")}` : ""}` : p(Math.max(1, k), "minuto", "minuti"); }
  setInterval(() => { document.querySelectorAll("[data-gara-manca]").forEach(e => { e.textContent = manca_(); }); if (st && Date.now() + scarto > Date.parse(st.fine) + 1500 && !B) carica(true); }, 30000);   // allo scoccare del lunedì si ricarica da sola

  // ---------- partita ----------
  async function gioca() {
    if (cerca) return; if (B) { if (Zone.fase !== "finita") return; esciBattaglia(); await new Promise(f => setTimeout(f, 150)); }
    if (!socialeAttivo()) { mostraAvviso("La Classificata funziona nella versione online del gioco."); return; }
    if (S.admin) { mostraAvviso("Con il profilo admin non si entra in classifica: torna al tuo profilo per giocarla."); return; }
    cerca = true; ricerca();
    const minimo = new Promise(f => setTimeout(f, ridotto ? 0 : 1700)); let d;
    try { await svuotaCoda(); d = await rpcSociale("gara_inizia"); } catch (e) { cerca = false; errore = erroreDi(e); chiudiModale(); mostraAvviso(errore); if (manca) disegnaQuieto(); return; }
    await minimo; if ($("#modale").hidden || !$(".ga-cerca")) { cerca = false; return; }
    const A = d.amico, suo = l => (Array.isArray(l) ? l : []).filter(x => x && PER_ID[x.id]), sp = A ? Object.fromEntries(suo(A.squadra).map(x => [x.id, x])) : {}, sq = A ? suo(A.mazzo).map(x => Object.assign({ olo: (sp[x.id] || {}).olo, ultra: (sp[x.id] || {}).ultra }, x)) : [], amico = sq.length === 12;
    // più la serie sale, meglio gioca il computer: a ×1 e ×2 fa qualche errore, a ×5 gioca da campione
    const L = { id: "gara", modo: Gara, pari: true, premio: 0, punti: 0, xp: 0, da: "modo-gara", ia: [1, 1, 2, 2, 3][Math.max(0, Math.min(4, n(d.serie) - 1))], garaId: d.id, serie: n(d.serie) || 1, piena: d.piena !== false, sotto: "Mazzo guidato dal computer" };
    let volto = "";
    if (amico) { L.nome = `Mazzo di ${A.nome}`; volto = String(A.avatar || ""); L.mazzoNemico = sq.map(x => x.id); }
    else { const m = ZONE_MAZZI[Math.floor(Math.random() * ZONE_MAZZI.length)]; L.nome = m.nome; L.mazzoNemico = m.carte.slice(); }
    volto = PER_ID[volto] ? volto : L.mazzoNemico.slice().sort((a, b) => rangoRarita(PER_ID[b].rarita) - rangoRarita(PER_ID[a].rarita))[0]; L.volto = volto;
    trovato(L, volto, amico);
    await new Promise(f => setTimeout(f, ridotto ? 500 : 1500)); cerca = false; if ($("#modale").hidden || !$(".ga-cerca")) return;
    schermoIntero(true); avviaSfida(L, sq);
  }
  // la ricerca: gli avatar degli amici girano finché non si ferma su chi ti tocca
  function ricerca() {
    const v = [...new Set((classificaDati || []).filter(r => r.id !== Archivio.uid && PER_ID[r.avatar]).map(r => r.avatar))], altri = ZONE_MAZZI.map(m => m.carte[0]); while (v.length < 8) v.push(altri[v.length % altri.length]);
    apriModale(`<div class="ga-cerca"><small>Classificata</small><h2>Cerco un avversario…</h2><div class="ga-vs"><div class="ga-lato io">${Cosmetici.avatar(S.profilo.avatar, Cosmetici.stato().cornice, "grande")}<b>${esc(S.profilo.nome || "Tu")}</b></div><i>VS</i><div class="ga-lato lui"><span class="ga-rullo"><span>${v.concat(v).map(a => `<img src="${imgMini(a)}" alt="">`).join("")}</span></span><b>…</b></div></div><p>${st ? `Serie <b>×${st.serie}</b>` : ""}</p></div>`, { bloccata: true, tipo: "gara" });
  }
  function trovato(L, volto, amico) {
    const e = $(".ga-cerca"); e.classList.add("preso"); $("h2", e).textContent = amico ? "Avversario trovato!" : "Mazzo misterioso!"; $(".ga-rullo", e).outerHTML = `<img class="ga-volto" src="${imgMini(volto)}" alt="">`; $(".ga-lato.lui b", e).textContent = L.nome;
    $("p", e).innerHTML = L.piena ? `Se vinci 2 zone: <b>${corone(2 * L.serie)}</b>${L.serie > 1 ? ` · serie ×${L.serie}` : ""}` : "Hai già fatto le 10 di oggi: una vittoria vale 1 corona"; Suoni.gira("epica");
  }
  async function chiudi() {
    const L = livelloAttuale, vinto = B.vincitore === 0, esito = vinto ? "vinta" : B.pari ? "pari" : "persa", presi = B.zone.filter(x => x > 0).length, zone = esito === "persa" ? L.resa ? 0 : Math.min(1, presi) : presi;
    L.espCarte = premiaCarte(1.6, vinto); const mon = piuMonete(vinto ? 80 : 10), xp = vinto ? ridXP(110) : XP_SCONFITTA; S.monete += mon; if (vinto) S.stats.vittorie++; else if (!B.pari) S.stats.sconfitte++;
    const su = aggiungiXP(xp); if (vinto) Missioni.evento("vittoria", { squadra: B.lati[0].squadra.map(x => x.id) });
    ultima = { id: L.garaId, esito, zone, mon, xp, serie: L.serie, piena: L.piena, prima: posto(), stato: "invio" };
    scrivi(leggi().concat({ id: L.garaId, esito, zone, u: Archivio.uid })); salva(); aggiornaTesta(); aggiornaBattaglia(); if (su) setTimeout(() => mostraAvviso(`Pass: livello ${su} raggiunto!`), 900);
    const u = ultima;
    try { const d = await rpcSociale("gara_chiudi", { partita: L.garaId, esito, zone }); scrivi(leggi().filter(x => x.id !== L.garaId)); metti(d); Object.assign(u, { stato: "ok", prese: n(d.prese), nuova: n(d.serie), dopo: posto() }); }
    catch (e) { u.stato = "no"; u.errore = erroreDi(e); }
    aggiornaBattaglia(); if (u.stato === "ok" && u.prese) { const c = $(".ga-prese"); if (c) { const [x, y] = FX.centro(c); FX.esplosione(x, y, { n: 50, forma: "stella", colori: ["#ffd24a", "#ffffff", "#ff2e6a"], velocita: 8 }); } }
    Archivio.pubblicaClassifica();
  }
  const pallini = s => `<span class="ga-serie" aria-label="Serie per ${s}">${[1, 2, 3, 4, 5].map(k => `<i class="${k <= s ? "si" : ""}">×${k}</i>`).join("")}</span>`;
  function htmlFine() {
    const u = ultima || {}, vinto = u.esito === "vinta", righe = [];
    if (u.stato === "ok") {
      if (vinto && u.piena) righe.push(`${Math.max(1, u.zone)} ${u.zone > 1 ? "zone" : "zona"} × serie ${u.serie}`); else if (vinto) righe.push("Oggi hai già fatto le 10 partite piene"); else if (u.esito === "pari") righe.push("Pareggio: la serie resta com'è"); else righe.push(u.prese ? "Una zona l'hai vinta" : "Nessuna corona questa volta");
      if (u.dopo && u.prima && u.dopo < u.prima) righe.push(`<b>Sali al ${u.dopo}° posto!</b>`); else if (u.dopo) righe.push(`Sei al ${u.dopo}° posto con ${corone(mia().corone)}`);
    }
    return `<div class="fine ${vinto ? "vinto" : "perso"}"><b>${titoloFine()}</b>
      <div class="ga-prese">${corona()}<strong>${u.stato === "ok" ? `+${u.prese}` : "…"}</strong></div>
      <span>${u.stato === "invio" ? "Conto le corone…" : u.stato === "no" ? `Il risultato non è partito: ${esc(u.errore)}. Lo rimando io appena possibile.` : righe.join("<br>")}</span>
      ${u.stato === "ok" ? pallini(u.nuova) : ""}<span>+${u.mon} monete · +${u.xp} XP</span>${htmlEspCarte()}
      <div class="azioni centro"><button class="btn primario" data-fx="onda" data-azione="gara-gioca">Un'altra</button><button class="btn" data-fx="salto" data-azione="gara-classifica">Classifica</button></div></div>`;
  }

  // ---------- pagine ----------
  const regole = () => `<details class="nx-info"><summary>Come funziona</summary><ul>
    <li>Giochi quando vuoi contro il <b>mazzo di un amico</b> o uno fatto dal gioco: lo guida il computer, e più sale la tua serie meglio gioca. I livelli delle carte non contano.</li>
    <li>Se vinci prendi <b>una corona per ogni zona vinta, moltiplicata per la serie</b>. Esempio: 2 zone con la serie a ×3 sono 6 corone, e la prossima vale ×4 (massimo ×5).</li>
    <li>Se perdi la serie torna a ×1, ma una zona vinta vale comunque 1 corona. Il pareggio dà 1 corona e non tocca la serie. Se chiudi il gioco a metà, la partita è persa.</li>
    <li>Le <b>prime 10 partite del giorno</b> valgono così. Dopo puoi continuare, ma ogni vittoria vale 1 corona: chi ha meno tempo non resta indietro.</li>
    <li>Una vittoria <b>dal vivo</b> contro un amico vale 10 corone, fino a 5 al giorno.</li>
    <li>Ogni <b>lunedì a mezzanotte</b> si riparte da zero. I primi tre ricevono: ${PREMI_CLASSIFICA.map((p, i) => `${i + 1}° ${p}`).join(", ")}.</li></ul></details>`;
  function riquadro(conTasto = true) {
    if (!socialeAttivo()) return ""; if (S.admin) return `<p class="nx-nota">Il profilo admin non entra in classifica.</p>`;
    if (!st) { setTimeout(() => carica(), 0); return manca ? `<div class="ga-eroe"><div><h2>Classifica della settimana</h2><p>${Archivio.proprietario ? "Manca un passo: esegui <b>aggiorna-30-dic.sql</b> su Supabase e la classifica con le corone si accende." : "La nuova classifica con le corone si accende a breve."}</p></div></div>` : `<div class="ga-eroe"><div><h2>Classifica della settimana</h2><p>${errore ? esc(errore) : "Carico…"}</p></div></div>`; }
    if (Date.now() - alle > 60000) setTimeout(() => carica(), 0);
    const m = mia(), p = posto(), sopra = p > 1 ? st.righe[p - 2] : null, resta = Math.max(0, st.piene - st.oggi);
    return `<div class="ga-eroe">${corona("grande")}<div class="ga-mio"><small>Questa settimana</small><h2><b>${n(m.corone).toLocaleString("it-IT")}</b> ${n(m.corone) === 1 ? "corona" : "corone"}</h2><p>${p === 1 ? "Sei in testa alla classifica!" : p ? `Sei al ${p}° posto, ${n(sopra.corone) > n(m.corone) ? `a ${corone(n(sopra.corone) - n(m.corone))} dal ${p - 1}°` : `a pari corone con il ${p - 1}°`}.` : "Vinci una partita per entrare in classifica."}</p>${pallini(st.serie)}</div>
      <div class="ga-lato2">${conTasto ? `<button class="btn oro grande" data-fx="spinta" data-azione="gara-gioca">Gioca Classificata</button>` : ""}<p>${resta ? `<b>${resta}</b> partite piene per oggi` : "Le 10 di oggi sono fatte: ora 1 corona a vittoria"}</p><p>Si riparte tra <b data-gara-manca>${manca_()}</b></p></div></div>`;
  }
  function albo() {
    if (!st || !st.albo.length) return ""; const dal = d => new Date(d + "T12:00:00").toLocaleDateString("it-IT", { day: "numeric", month: "long" });
    return `<div class="nx-tit"><h3>Le settimane passate</h3></div><ul class="ga-albo">${st.albo.map(a => `<li><small>Dal ${dal(a.settimana)}</small>${a.podio.map((x, i) => `<span class="p${i + 1}o"><i>${i + 1}</i><b>${esc(String(x.nome))}</b>${n(x.corone)}</span>`).join("")}</li>`).join("")}</ul>`;
  }
  function html() {
    const primi = classificaDati ? classificaDati.filter(r => n(r.punti) > 0).slice(0, 5) : []; if (!classificaDati && socialeAttivo()) setTimeout(avviaClassifica, 0);
    return `<section class="modo-pagina ga"><div class="modo-testa"><span class="t-ico" aria-hidden="true">${emblemaModo("gara")}</span><div><h2>Classificata</h2><p class="nota">Vinci partite, prendi corone, scala la classifica della settimana.</p></div></div>
      ${socialeAttivo() ? riquadro() : `<p class="nx-nota">La Classificata funziona nella versione online del gioco, con il tuo account.</p>`}${Zone.htmlScelta()}
      ${primi.length ? `<div class="nx-tit"><h3>In testa adesso</h3></div><ol class="ga-primi">${primi.map((r, i) => `<li class="${r.id === Archivio.uid ? "io" : ""}"><i>${i + 1}</i>${htmlAvatar(String(r.avatar || ""))}<b>${esc(String(r.nome || "Giocatore"))}</b><span>${corona()}${n(r.punti)}</span></li>`).join("")}</ol><button class="btn nx-largo" data-vista="classifica">Tutta la classifica</button>` : ""}${regole()}</section>`;
  }
  return { gioca, chiudi, htmlFine, html, riquadro, albo, regole, carica, unisci, corona, corone, posto, mia, get settimana() { return st ? st.settimana : ""; }, get stato() { return st; }, get manca() { return manca; } };
})();
