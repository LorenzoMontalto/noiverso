/* Amici: chi è collegato adesso, guardare una partita, sfide sullo stesso schema.
   Il canale «noiverso-online» è lo stesso di Noiverso: chi è in uno dei due giochi si vede anche dall'altro. */
{
  const N = window.NOIDOKU, { $, D, NOVE, LING, V, M, F, R, foglio, avviso, faccia, viva, esc, mille, tanti, mmss, vista, anima } = N, stato = () => N.stato();
  const MISURE = { 6: [6, "Veloce", "circa 1 minuto"], 7: [13, "Normale", "1 o 2 minuti"], 8: [27, "Tosta", "3 o 4 minuti"], 9: [52, "Da maestri", "5 minuti e oltre"] };
  const DANNO = { 6: 5, 7: 3, 8: 2, 9: 1 }, volto = v => D[v] ? v : "rojo", daNome = t => NOVE[[...String(t)].reduce((a, c) => a + c.charCodeAt(0), 0) % 9];
  let io = null, canale = null, presenti = {}, lista = null, errore = "", ultimaMeta = "", ultimoGiro = 0, nascosto = 0, guardo = null, aspetto = null, corsa = {}, spettatori = [], carica_ = null;
  const nomeMio = () => (stato().ST && stato().ST.nome) || (io && io.nome) || "Giocatore", dopo = ms => new Promise(f => setTimeout(f, ms));
  const manda = (ev, d) => { if (canale) try { canale.send({ type: "broadcast", event: ev, payload: { ...d, da: io.id, nome: nomeMio(), volto: stato().S.inf.volto } }); } catch (e) {} };

  /* ---------- presenza ---------- */
  function meta() {
    const { G, S } = stato(), g = N.inGioco() ? G : null, o = { gioco: "noidoku", nome: nomeMio(), volto: S.inf.volto, livello: S.inf.livello, stato: g ? "gioca" : guardo ? "guarda" : "libero", cosa: g ? N.titolo(g) : guardo ? `Guarda ${guardo.nome}` : "", no: S.opz.guarda === false ? 1 : 0 };
    if (g && g.modo === "giorno") o.giorno = g.data; if (g && g.modo === "sfida") o.sfida = g.id; return o;
  }
  // si annuncia solo quando cambia qualcosa (e ogni 2 minuti, per sicurezza): pochi messaggi, così Supabase resta nel piano gratuito
  function annuncia(forza) { if (!canale || document.hidden && !forza) return; const m = meta(), k = JSON.stringify(m); if (!forza && k === ultimaMeta && Date.now() - ultimoGiro < 120000) return; ultimaMeta = k; ultimoGiro = Date.now(); try { canale.track({ ...m, t: Date.now() }); } catch (e) {} }
  async function avvia() {
    if (canale || !R.attiva || !window.Diretta || !await R.dentro()) return; const chi = await R.io(); if (!chi || canale) return; io = chi;
    const c = canale = R.sb.channel("noiverso-online", { config: { presence: { key: io.id }, broadcast: { self: false } } }), mio = f => ({ payload: p }) => { if (p && p.a === io.id) f(p); };
    c.on("presence", { event: "sync" }, leggi).on("presence", { event: "join" }, leggi).on("presence", { event: "leave" }, leggi)
      .on("broadcast", { event: "guarda" }, mio(p => p.gioco === "noidoku" && diretta.richiesta(p))).on("broadcast", { event: "guarda-no" }, mio(p => guardo && guardo.d.no(p)))
      .on("broadcast", { event: "nd-sfida" }, mio(ricevuta)).on("broadcast", { event: "nd-si" }, mio(p => { if (aspetto && aspetto.id === p.id) { aspetto = null; via(p.id, true); } }))
      .on("broadcast", { event: "nd-corsa" }, mio(p => { corsa[p.id] = p; mostraCorsa(); if (p.fine) carica(); }))
      .subscribe(s => { if (s === "SUBSCRIBED") annuncia(true); });
    carica();
  }
  function spegni() { const c = canale; canale = null; presenti = {}; try { c && R.sb.removeChannel(c); } catch (e) {} }
  function leggi() {
    const st = canale ? canale.presenceState() : {}, n = {};
    for (const [k, l] of Object.entries(st)) { if (!io || k === io.id || !l.length) continue; const x = l.find(q => q.gioco === "noidoku") || l[l.length - 1]; n[k] = { id: k, gioco: x.gioco || "noiverso", nome: String(x.nome || "Giocatore").slice(0, 24), volto: D[x.volto] ? x.volto : daNome(k), stato: x.stato, cosa: String(x.cosa || "").slice(0, 60), no: x.no, giorno: x.giorno, sfida: x.sfida }; }
    presenti = n; tasto(); if ($("amici").classList.contains("on")) disegna();
  }
  addEventListener("beforeunload", () => { try { canale && canale.untrack(); } catch (e) {} });
  document.addEventListener("visibilitychange", () => { clearTimeout(nascosto); if (document.hidden) nascosto = setTimeout(() => { try { canale && canale.untrack(); ultimaMeta = ""; } catch (e) {} }, 120000); else if (canale && canale.state && !["joined", "joining"].includes(canale.state)) { spegni(); avvia(); } else { annuncia(true); if (canale) carica(); } });
  setInterval(() => { if (!canale) return avvia(); if (canale.state && !["joined", "joining"].includes(canale.state)) { spegni(); return avvia(); } annuncia(); }, 15000);

  /* ---------- le mie sfide, dal server ---------- */
  function carica() { return carica_ = carica_ || (async () => { try { await spedisci(); lista = await R.amici(); errore = ""; } catch (e) { errore = e.code === "manca" ? "manca" : "rete"; } carica_ = null; tasto(); if ($("amici").classList.contains("on")) disegna(); return lista; })(); }
  const mieSfide = () => (lista && lista.sfide) || [], daGiocare = s => !s.finita && !s.io, daVedere = s => s.finita && !s.vista && s.esito !== "niente", conto = () => mieSfide().filter(s => (daGiocare(s) && !s.mia) || daVedere(s)).length;
  function tasto() { const n = Object.keys(presenti).length, c = conto(); $("am-n").textContent = n ? `${n} online` : "Sfide"; $("b-amici").classList.toggle("ce", !!n); $("am-c").textContent = c || ""; $("am-c").hidden = !c; }
  // risultati rimasti in tasca per mancanza di rete: si rimandano
  async function spedisci() { const { S } = stato(); while ((S.esiti || []).length) { const x = S.esiti[0]; try { await R.sfidaChiudi(x); } catch (e) { if (e.code !== "server") throw e; } S.esiti.shift(); N.salva(); } }

  /* ---------- la pagina ---------- */
  const uguale = s => s.lato + "×" + s.lato, quando = d => { const m = Math.max(1, Math.round((new Date(d) - Date.now()) / 6e4)); return m >= 60 ? `${Math.floor(m / 60)} ore` : `${m} minuti`; };
  // si guarda solo se non rovina il gioco a nessuno: il colpo del giorno dopo averlo fatto, una sfida solo se non è la tua ancora da giocare
  const vietato = x => x.no === 1 ? "Non vuole essere guardato" : x.giorno && !stato().S.giorni[x.giorno] ? "Fai prima il tuo colpo del giorno: è lo stesso schema" : x.sfida && mieSfide().some(s => s.id === x.sfida && !s.io) ? "È la vostra sfida: prima gioca tu" : "";
  const cosaFa = x => x.gioco === "noiverso" ? (x.stato === "in-battaglia" ? `Su Noiverso${x.cosa ? ", " + x.cosa : ", in battaglia"}` : "Su Noiverso") : x.stato === "gioca" ? x.cosa || "Sta giocando" : x.stato === "guarda" ? x.cosa : "Collegato";
  function disegna() {
    const el = $("am-l"), y = el.scrollTop; if (!R.attiva) return vuoto("reina", "Si gioca con gli amici", "Gli amici si vedono sul sito del gioco.");
    if (!io) { vuoto("reina", "Entra per vedere gli amici", "Usa lo stesso nickname e la stessa password di Noiverso.", "Entra"); $("am-e").onclick = () => vista("gara"); return; }
    const on = Object.values(presenti), altri = ((lista && lista.amici) || []).filter(a => !presenti[a.id]), sf = mieSfide(), ord = s => daVedere(s) ? 0 : daGiocare(s) ? 1 : !s.finita ? 2 : 3;
    const riga = (v, a, b, t, cl = "") => `<div class="rg am ${cl}">${faccia(v)}<div><b>${esc(a)}</b><small>${b}</small></div><span class="am-t">${t}</span></div>`;
    const rs = s => { const p = x => x ? `<b class="pt">${x.punti}</b>` : ""; const [b, t, c] = daVedere(s) ? ["È finita: guarda com'è andata", `<button class="pic oro" data-esito="${s.id}">Vedi</button>`, "nuova"] : daGiocare(s) ? [s.lui ? `${uguale(s)}, ha fatto ${s.lui.punti} punti` : `${uguale(s)}, scade tra ${quando(s.scade)}`, `<button class="pic rosso" data-via="${s.id}">${s.iniziata ? "Riprendi" : "Gioca"}</button>`, "tocca"] : !s.finita ? [`${uguale(s)}, tocca a ${esc(s.chi.nome)}`, p(s.io)] : s.esito === "niente" ? [`${uguale(s)}, scaduta`, ""] : [s.esito === "vinta" ? "Hai vinto" : s.esito === "pari" ? "Pari" : "Hai perso", s.io && s.lui ? `<b class="pt ${s.esito}">${s.io.punti}</b><i>a</i><b class="pt">${s.lui.punti}</b>` : `<b class="pt ${s.esito}">${s.io ? s.io.punti : "–"}</b>`]; return riga(volto(s.chi.volto), s.chi.nome, b, t, c); };
    el.innerHTML = (errore === "manca" ? `<p class="am-av">Per le sfide manca l'ultimo passo: va eseguito il file SQL nuovo su Supabase. Vedere e guardare gli amici funziona già.</p>` : errore ? `<p class="am-av">Non riesco a caricare le sfide. Riprovo appena torna la rete.</p>` : "")
      + `<h3 class="am-h">Adesso online</h3>` + (on.length ? on.map(x => { const v = x.gioco === "noidoku" && x.stato === "gioca" ? vietato(x) : ""; return riga(x.volto, x.nome, cosaFa(x) + (v ? `<br>${v}` : ""), (x.gioco === "noidoku" && x.stato === "gioca" && !v ? `<button class="pic" data-guarda="${esc(x.id)}">Guarda</button>` : "") + `<button class="pic rosso" data-sfida="${esc(x.id)}">Sfida</button>`, "on"); }).join("") : `<p class="am-n">Nessuno, per ora. Una sfida però la puoi lanciare lo stesso: l'altro la trova quando entra.</p>`)
      + (sf.length ? `<h3 class="am-h">Le tue sfide<small>${lista.vinte} vinte, ${lista.perse} perse</small></h3>` + sf.slice().sort((a, b) => ord(a) - ord(b)).slice(0, 14).map(rs).join("") : "")
      + (altri.length ? `<h3 class="am-h">Tutti gli altri</h3>` + altri.map(a => riga(volto(a.volto), a.nome, `Livello ${+a.livello}`, `<button class="pic" data-sfida="${a.id}">Sfida</button>`)).join("") : "");
    el.scrollTop = y;
  }
  const vuoto = (v, a, b, t) => { $("am-l").innerHTML = `<div class="vuoto">${viva(v)}<h3>${a}</h3><p>${b}</p>${t ? `<button class="tasto rosso" id="am-e"><b>${t}</b></button>` : ""}</div>`; };
  $("am-l").onclick = e => { const b = e.target.closest("button"); if (!b) return; const { sfida, via: v, esito, guarda } = b.dataset; if (sfida) scegli(sfida); else if (v) via(v); else if (esito) mostraEsito(mieSfide().find(s => s.id === esito)); else if (guarda) apriGuarda(guarda); };
  $("b-amici").onclick = () => vista("amici");

  /* ---------- sfide ---------- */
  const chiE = id => presenti[id] || ((lista && lista.amici) || []).find(a => a.id === id) || (mieSfide().find(s => s.chi.id === id) || {}).chi || { id, nome: "Amico", volto: "rojo" };
  function scegli(id) {
    const a = chiE(id); N.blocca(false);
    foglio(`<h2>Sfida ${esc(a.nome)}</h2><p>Stesso schema per tutti e due. Vince chi fa più punti.</p><div class="misure">${Object.entries(MISURE).map(([n, [, t, d]], i) => `<button data-n="${n}" style="--c:${D[["chapo", "tigre", "reina", "rojo"][i]].colore}"><b>${n}×${n}</b><span>${t}<small>${d}</small></span></button>`).join("")}</div>
      <div class="gesti"><p>Parti da <b>1000 punti</b>. Scendono ogni secondo, e di <b>150</b> a ogni errore. Niente Spiega e Rivela.</p><p>Esempio su un 7×7: 90 secondi e un errore fanno 1000 − 270 − 150 = <b>580</b>.</p><p>Il tempo parte quando apri lo schema e non si ferma più.</p></div>`);
    document.querySelectorAll(".misure button").forEach(b => b.onclick = () => lancia(a, +b.dataset.n));
  }
  async function lancia(a, n) {
    foglio(`<h2>Preparo lo schema…</h2>`); await dopo(60);
    try {
      const testo = M.scrivi(F.infinito(MISURE[n][0], `sfida|${io.id}|${Date.now()}|${Math.random()}`)), s = await R.sfidaNuova(a.id, n, testo); carica(); const x = presenti[a.id], libero = x && x.gioco === "noidoku" && x.stato !== "gioca"; manda("nd-sfida", { a: a.id, id: s.id, lato: n }); N.blocca(false);
      if (libero) { aspetto = { id: s.id }; foglio(`<div class="grande">${viva(volto(x.volto))}</div><h2>Aspetto ${esc(a.nome)}…</h2><p id="asp-t">Gli è arrivata la sfida. Appena accetta partite insieme.</p><div class="tasti"><button class="tasto rosso" id="s-ora"><b>Parto senza aspettare</b></button><button class="tasto" id="s-poi"><b>Più tardi</b></button></div>`, "vinto"); setTimeout(() => { const e = $("asp-t"); if (e && aspetto && aspetto.id === s.id) e.textContent = "Non ha ancora risposto. Puoi giocare la tua parte: lui trova la sfida quando vuole."; }, 25000); }
      else foglio(`<div class="grande fel">${viva(volto(a.volto))}</div><h2>Sfida mandata</h2><p>${esc(a.nome)} ha due giorni per giocarla. Tu puoi fare la tua parte anche subito.</p><div class="tasti"><button class="tasto rosso" id="s-ora"><b>Gioco adesso</b></button><button class="tasto" id="s-poi"><b>Più tardi</b></button></div>`, "vinto");
      $("s-ora").onclick = () => { aspetto = null; via(s.id); }; $("s-poi").onclick = () => { aspetto = null; N.chiudi(); };
    } catch (e) { N.blocca(false); foglio(`<h2>Non è partita</h2><p>${e.code === "manca" ? "Per le sfide va eseguito il file SQL nuovo su Supabase." : e.code === "rete" ? "Non riesco a collegarmi. Riprova tra poco." : esc(e.message)}</p><div class="tasti"><button class="tasto" id="s-poi"><b>Va bene</b></button></div>`); $("s-poi").onclick = N.chiudi; }
  }
  function ricevuta(p) {
    carica(); const nome = String(p.nome || "Un amico").slice(0, 24), n = +p.lato; if (!MISURE[n]) return; N.suono.arriva(); N.vibra([60, 40, 60]);
    if (N.inGioco() || $("velo").classList.contains("on") || guardo) return avviso(`${nome} ti ha sfidato: la trovi in Amici`);
    N.blocca(false); foglio(`<div class="grande fel">${viva(volto(p.volto))}</div><h2>${esc(nome)} ti sfida</h2><p>Un ${n}×${n}, lo stesso per tutti e due. Vince chi fa più punti.</p><div class="tasti"><button class="tasto rosso" id="s-ora"><b>Gioca adesso</b></button><button class="tasto" id="s-poi"><b>Più tardi</b></button></div>`, "vinto");
    $("s-ora").onclick = () => { manda("nd-si", { a: p.da, id: p.id }); via(p.id, true); }; $("s-poi").onclick = N.chiudi;
  }
  let partendo = false;
  async function via(id, insieme) {
    if (partendo) return; partendo = true; smetti(); N.blocca(true);
    try {
      const { S } = stato(), mia = S.sfida && S.sfida.id === id && !S.sfida.fine ? S.sfida : null;
      if (!mia) for (const k of [3, 2, 1]) { foglio(`<div class="conta">${k}</div><p>${insieme ? "Partite insieme" : "Il tempo parte adesso"}</p>`, "vinto"); N.suono.x(); await dopo(700); }
      const s = await R.sfidaApri(id), dal = Date.now() - s.passati * 1000; if (s.lui) corsa[id] = { id, fine: 1, punti: s.lui.punti, m: s.lui.piazzati, err: s.lui.errori }; N.blocca(false);
      if (mia) { mia.da = dal; N.inizia(mia, true); } else N.inizia({ modo: "sfida", id, testo: s.testo, lato: s.lato, nome: s.chi.nome, lui: s.chi.id, volto: volto(s.chi.volto), da: dal });
      mostraCorsa();
    } catch (e) { N.blocca(false); N.chiudi(); avviso(e.code === "manca" ? "Va eseguito il file SQL nuovo su Supabase" : e.code === "rete" ? "Non riesco a collegarmi" : e.message); carica(); }
    partendo = false;
  }
  // la riga con le due corse: io sopra, l'altro sotto
  function mostraCorsa() {
    const { G, S } = stato(), e = $("corsa"); if (!G || G.modo !== "sfida") return; const c = corsa[G.id], n = G.lato, b = (v, m, t, cl) => `<div class="${cl}">${faccia(v)}<i><u style="width:${m / n * 100}%"></u></i><b>${t}</b></div>`;
    e.innerHTML = b(S.inf.volto, G.messi.length, `${G.messi.length} su ${n}`, "io") + b(volto(G.volto), c ? c.m : 0, c ? c.fine ? `${c.punti} punti` : `${c.m} su ${n}` : presenti[G.lui] ? "Non ancora" : "Giocherà poi", "");
    const f = $("f-lui"); if (f && c && !c.fine) f.textContent = `${G.nome} sta giocando: ${c.m} su ${n}.`;
  }
  N.sfidaFinita = async (g, n, ms) => {
    const { S } = stato(), x = { id: g.id, t: g.t, err: g.err, n }, punti = n >= g.lato ? Math.max(200, 1000 - g.t * DANNO[g.lato] - g.err * 150) : n * 20; S.sfida = null; S.esiti = [...(S.esiti || []), x]; N.salva(); manda("nd-corsa", { a: g.lui, id: g.id, m: n, err: g.err, punti });
    const spedita = (async () => { for (let k = 0; k < 4; k++) { try { const s = await R.sfidaChiudi(x); S.esiti = (S.esiti || []).filter(q => q.id !== x.id); N.salva(); manda("nd-corsa", { a: g.lui, id: g.id, m: n, err: g.err, fine: 1, punti: s.io.punti }); return s; } catch (e) { if (e.code === "server") return null; await dopo(1500 * (k + 1)); } } return null; })();
    await dopo(ms); if (stato().G !== g) return; N.blocca(true);
    foglio(`<div class="grande ${n >= g.lato ? "fel" : "sto"}">${viva(volto(S.inf.volto))}</div><h2>${n >= g.lato ? "Schema finito" : "Ti hanno preso"}</h2><p class="tot"><span id="tot-n">0</span><small>punti</small></p><p id="f-lui">Un attimo…</p><div class="tasti"><button class="tasto" id="s-poi"><b>Torna agli amici</b></button></div>`, "vinto");
    N.contaSu($("tot-n"), 0, punti); $("s-poi").onclick = () => { N.blocca(false); N.chiudi(); vista("amici"); };
    const s = await spedita, e = $("f-lui"); await carica(); if (!e || !e.isConnected) return; if (!s) { e.textContent = "Non riesco a mandare il risultato. Resta sul telefono e parte appena torna la rete."; return; }
    if (s.io.punti !== punti) $("tot-n").textContent = mille(s.io.punti); if (s.finita) { await dopo(900); if (e.isConnected) mostraEsito(s); } else { e.textContent = s.lui_gioca ? `${g.nome} sta ancora giocando: resta qui per il risultato.` : `Ora tocca a ${g.nome}. Ha tempo fino a domani, poi vinci tu.`.replace("fino a domani", quando(s.scade)); aspettaEsito(g.id, e); }
  };
  async function aspettaEsito(id, e) { for (let k = 0; k < 150 && e.isConnected && $("velo").classList.contains("on"); k++) { await dopo(1000); const s = mieSfide().find(x => x.id === id); if (s && s.finita && e.isConnected && $("velo").classList.contains("on")) return mostraEsito(s); } }
  async function mostraEsito(s) {
    if (!s) return; const { S } = stato(), v = s.esito, col = (vo, n, x, w) => `<div class="${w ? "ha" : ""}">${viva(vo)}<b>${esc(n)}</b><strong>${x ? mille(x.punti) : "–"}</strong><small>${x ? `${x.piazzati >= s.lato ? mmss(x.secondi) : `${x.piazzati} su ${s.lato}`}, ${x.errori} error${x.errori === 1 ? "e" : "i"}` : "Non ha giocato"}</small></div>`; N.blocca(true);
    foglio(`<h2>${v === "vinta" ? "Hai vinto tu" : v === "persa" ? `Vince ${esc(s.chi.nome)}` : "Pari"}</h2><div class="duello">${col(volto(S.inf.volto), "Tu", s.io, v === "vinta")}${col(volto(s.chi.volto), s.chi.nome, s.lui, v === "persa")}</div><p class="sale" id="s-pr" hidden></p><div class="tasti"><button class="tasto rosso" id="s-riv"><b>Rivincita</b></button><button class="tasto" id="s-poi"><b>Chiudi</b></button></div>`, "vinto");
    [...document.querySelectorAll(".duello > div")].forEach(e => e.classList.contains("ha") ? e.classList.add("fel") : v !== "pari" && e.classList.add("sto")); v === "vinta" ? N.suono.vinto() : v === "persa" && N.suono.perso();
    $("s-riv").onclick = () => { N.blocca(false); scegli(s.chi.id); }; $("s-poi").onclick = () => { N.blocca(false); N.chiudi(); vista("amici"); };
    if (s.vista) return; try { const p = await R.sfidaVista(s.id); s.vista = true; if (p) { N.borsa({ lingotti: p }); N.suono.moneta(); if ($("s-pr")) { $("s-pr").textContent = `+${tanti(p)} in cassaforte`; $("s-pr").hidden = false; } } carica(); } catch (e) {}
  }

  /* ---------- farsi guardare: manda la partita solo se c'è qualcuno ---------- */
  const mossa = G => ({ x: G.x, m: G.messi, no: G.no, e: G.err, t: G.t, f: G.fine ? 1 : 0 });
  const diretta = window.Diretta ? Diretta.trasmetti({ gioco: "noidoku", sb: () => R.sb, comune: () => canale, io: () => io.id,
    foto: () => { const { G, sc, chi, S } = stato(); if (S.opz.guarda === false) return "In questo momento non vuole essere guardato."; if (!G || !sc || !$("partita").classList.contains("on")) return diretta.guardato ? { fermo: 1 } : "Adesso non sta giocando."; const m = meta(); return { titolo: N.titolo(G), schema: M.scrivi(sc), chi, sp: sc.speciale || "", vite: sc.vite, limite: sc.limite || 0, giorno: G.modo === "giorno" ? G.data : "", sfida: m.sfida || "", ...mossa(G) }; },
    spettatori: n => { if (n.length > spettatori.length) avviso(`${n[n.length - 1]} ti sta guardando`); spettatori = n; $("occhi").hidden = !n.length; $("occhi").textContent = n.length === 1 ? `Ti guarda ${n[0]}` : `Ti guardano in ${n.length}`; } }) : null;
  let ultimaG = null, inCoda = 0, ultimoInvio = "", ultimaCorsa = "";
  N.spia = v => { // chiamata dal gioco a ogni cambiamento
    const { G, S } = stato(); if (v === "amici") { disegna(); if (canale) carica(); else avvia().then(disegna); } if (v && v !== "guarda") smetti(); if (v) { mostraOcchi(); }
    if (canale) setTimeout(annuncia, 0);
    if (G && G.modo === "sfida" && !G.fine) { const k = G.id + G.messi.length + "." + G.err; if (k !== ultimaCorsa) { ultimaCorsa = k; mostraCorsa(); manda("nd-corsa", { a: G.lui, id: G.id, m: G.messi.length, err: G.err }); } }
    if (!diretta || !diretta.guardato) return; if (S.opz.guarda === false) return diretta.chiudi(); if (G !== ultimaG || v) { ultimaG = G; ultimoInvio = ""; return void setTimeout(diretta.foto, 0); }
    if (!inCoda) inCoda = setTimeout(() => { inCoda = 0; const g = stato().G; if (!g) return; const d = mossa(g), k = JSON.stringify([d.x, d.m, d.no, d.f]); if (k === ultimoInvio) return; ultimoInvio = k; diretta.manda("cambio", d); }, 320);   // al massimo 3 messaggi al secondo, anche trascinando il dito
  };
  const mostraOcchi = () => { $("occhi").hidden = !spettatori.length; };

  /* ---------- guardare ---------- */
  function apriGuarda(id) {
    const x = presenti[id]; if (!x) return avviso("Non è più collegato"); const v = vietato(x); if (v) return avviso(v); smetti();
    guardo = { id, nome: x.nome, volto: x.volto, f: null, t: 0 }; $("g-nome").textContent = x.nome; $("g-sotto").textContent = "Mi collego…"; $("g-vite").innerHTML = $("g-banda").innerHTML = $("g-tavolo").innerHTML = ""; $("g-vis").innerHTML = viva(x.volto); testoG("Un attimo, arriva la sua partita."); vista("guarda");
    guardo.d = Diretta.guarda({ gioco: "noidoku", sb: () => R.sb, comune: () => canale, io: () => io.id, nome: nomeMio, chi: id, foto: fotoG, cambio: cambioG, fine: () => {}, collegato: si => { if (guardo) testoG(si ? "" : `${guardo.nome} si è scollegato. Aspetto che torni…`); }, niente: m => { if (guardo) { avviso(m); smetti(); vista("amici"); } } });
    annuncia();
  }
  function smetti() { if (!guardo) return; try { guardo.d && guardo.d.chiudi(); } catch (e) {} clearInterval(guardo.or); guardo = null; }
  const testoG = t => { $("g-testo").textContent = t; $("g-testo").hidden = !t; };
  function fotoG(f) {
    if (!guardo) return; const no = f.fermo ? "" : vietato(f); if (f.fermo || no) { guardo.f = null; $("g-tavolo").innerHTML = $("g-banda").innerHTML = $("g-vite").innerHTML = ""; $("g-sotto").textContent = f.fermo ? "È nel menu" : f.titolo || ""; return testoG(f.fermo ? `${guardo.nome} non sta giocando. Se comincia un livello lo vedi qui.` : no + "."); }
    let sc; try { sc = M.leggi(f.schema); } catch (e) { return; } const chi = (f.chi || []).map(volto), nuovo = !guardo.f || guardo.f.schema !== f.schema; guardo.f = f; guardo.sc = sc; guardo.chi = chi; testoG("");
    if (nuovo) { const n = sc.n, t = $("g-tavolo"); t.className = "tav entra"; setTimeout(() => t.classList.remove("entra"), 800); t.style.gridTemplateColumns = t.style.gridTemplateRows = `repeat(${n}, minmax(0, 1fr))`; t.innerHTML = sc.z.map((z, i) => `<div class="c${z < 0 ? " muro" : ""}" style="--r:${i / n | 0};--q:${(i / n | 0) + i % n}${z >= 0 ? `;--k:${D[chi[z]].colore}` : ""}"></div>`).join(""); $("g-banda").innerHTML = chi.slice(0, n).map((c, k) => `<span style="--c:${D[c].colore};--k:${k}">${V.sagoma(c)}${faccia(c)}<i></i></span>`).join(""); $("g-vite").innerHTML = f.vite === 1 ? `<span class="oro">${LING}<b>5</b></span>` : LING.repeat(3); }
    clearInterval(guardo.or); guardo.or = setInterval(() => { if (guardo && guardo.f && !guardo.f.f) { guardo.f.t++; tempoG(); } }, 1000); cambioG(f, nuovo);
  }
  const tempoG = () => { const f = guardo.f; $("g-sotto").textContent = `${f.titolo}, ${f.limite ? `restano ${mmss(Math.max(0, f.limite - f.t))}` : mmss(f.t)}`; };
  function cambioG(d, muto) {
    if (!guardo || !guardo.f || !Array.isArray(d.m)) return; const { sc, chi, f } = guardo, prima = new Set(f.visti || []), errP = f.no_ || 0; Object.assign(f, d); tempoG(); const X = new Set(d.x), P = new Set(d.m), Q = new Set(d.no);
    [...$("g-tavolo").children].forEach((e, c) => { if (sc.z[c] < 0) return; e.className = "c" + (X.has(c) ? " x" : "") + (Q.has(c) ? " no" : ""); if (P.has(c) !== !!e.firstChild) e.innerHTML = P.has(c) ? viva(chi[sc.z[c]]) : ""; });
    const tr = new Set(d.m.map(c => sc.z[c])); [...$("g-banda").children].forEach((e, k) => e.classList.toggle("trovato", tr.has(k))); [...$("g-vite").children].forEach((e, k) => e.classList.toggle("persa", k >= f.vite - d.e));
    if (muto !== true) { if (d.m.some(c => !prima.has(c))) N.suono.piazza(d.m.length - 1); else if (d.no.length > errP) N.suono.no(); } f.visti = d.m.slice(); f.no_ = d.no.length;
    if (d.f) { const ok = d.m.length === sc.n; $("g-tavolo").classList.toggle("festa", ok); $("g-tavolo").classList.toggle("fel", ok); testoG(ok ? `${guardo.nome} ce l'ha fatta in ${mmss(d.t)}.` : `Preso: ${guardo.nome} riprova.`); }
  }
  $("g-esci").onclick = () => { smetti(); vista("amici"); };

  N.entrato = () => { spegni(); io = null; lista = null; avvia(); }; tasto(); setTimeout(avvia, 900);
  if (location.hash.startsWith("#guarda=")) { const id = location.hash.slice(8); history.replaceState(null, "", location.pathname); let k = 0; const p = setInterval(() => { if (presenti[id]) { clearInterval(p); apriGuarda(id); } else if (++k > 20) { clearInterval(p); vista("amici"); } }, 400); }
}
