// ============================================================
//  PANNELLI (30 dic 2026): come sono disegnati Da fare, Missioni, Progressi, Eventi, Amici online, Classifica e Pass.
//  Qui c'è solo la grafica: i conti stanno dove stavano (missioni.js, progressi.js, extra.js, online.js, app.js).
//  Un pezzo solo per tutte le righe: icona nell'esagono, testo, barra spessa, premio o tasto a destra.
// ============================================================
const Pannelli = (() => {
  const pct = (a, b) => Math.max(0, Math.min(100, Math.round(b ? a / b * 100 : 0))), num = n => Number(n).toLocaleString("it-IT");
  const esa = (dentro, k = "#35b6ff", cl = "") => `<span class="nx-esa ${cl}" style="--k:${k}">${dentro}</span>`;
  const barra = (v, n, txt) => `<span class="nx-barra"><i style="--p:${pct(v, n)}%"></i><em>${txt ?? `${num(Math.min(v, n))} / ${num(n)}`}</em></span>`;
  // i premi: monete, bustine, XP, potenziatori… come targhette con il disegno
  const targhe = (p, xp) => { const o = [], b = p && p.bustine || {}; if (p && p.monete) o.push(`<span class="nx-tg"><i class="moneta-ico"></i>${num(p.monete)}</span>`); for (const t in b) if (b[t]) o.push(`<span class="nx-tg bu b-${["epica", "leggendaria", "ultra"].includes(t) ? t : "normale"}"><i></i>${b[t] > 1 ? "×" + b[t] + " " : ""}${esc((TIPI_BUSTINA[t] || {}).nome || "Bustina").replace(/^Bustina /, "")}</span>`); if (p && p.pot) o.push(`<span class="nx-tg">+${p.pot} ▲</span>`); if (p && p.frammenti) o.push(`<span class="nx-tg">${p.frammenti} ◈</span>`); if (p && p.serieCaso) o.push(`<span class="nx-tg bu b-normale"><i></i>Una serie</span>`); if (xp) o.push(`<span class="nx-tg xp">+${xp} XP</span>`); return `<span class="nx-tgs">${o.join("")}</span>`; };
  const riga = ({ i, k, t, v, n, premi, stato, tasto }) => `<li class="nx-riga ${stato || ""}">${esa(stato === "fatta" ? "✓" : i, stato === "fatta" ? "#4fd38a" : k)}<div class="nx-corpo"><b>${t}</b>${premi || ""}${n ? barra(v, n) : ""}</div>${tasto ? `<div class="nx-dx">${tasto}</div>` : ""}</li>`;
  const titolo = (t, s = "") => `<div class="nx-tit"><h3>${t}</h3>${s ? `<span>${s}</span>` : ""}</div>`;
  const vuoto = (i, t, s, tasto = "") => `<div class="nx-vuoto">${esa(ico(i), "#6a7ad8", "grande")}<b>${t}</b><p>${s}</p>${tasto}</div>`;

  // ---------- da fare ----------
  const FARE = { "vai-bustine": ["carte", "#ff4a6a"], "adesso-potenzia": ["progressi", "#4fd38a"], "vai-trofei": ["trofeo", "#ffc83a"], "vai-missioni": ["missioni", "#35b6ff"], "vai-pass": ["pass", "#b46bff"], "regali-riscuoti": ["amici", "#ff7ac8"], "vai-enigma": ["enigma", "#ff9a3a"], "jolly-apri": ["fare", "#ffd76a"] };
  function daFare() {
    const v = coseDaFare(); if (!v.length) return vuoto("fare", "Hai fatto tutto", "Gioca una partita: vincendo arrivano monete e XP.", `<button class="btn primario" data-lobby="gioca">Gioca</button>`);
    return `<div class="nx-fare">${v.map(x => { const [i, k] = FARE[x.az] || ["fare", "#8fa4ff"], m = String(x.t).match(/^(\d+) (.*)$/); return `<button type="button" class="nx-cosa" style="--k:${k}" data-fx="spinta" data-azione="${x.az}"><span class="nx-cosa-i">${ico(i)}</span>${m ? `<strong>${m[1]}</strong><b>${esc(m[2])}</b>` : `<b class="solo">${esc(x.t)}</b>`}</button>`; }).join("")}</div>`;
  }

  // ---------- missioni e sfide ----------
  let scheda = "oggi";
  const ore = () => { const d = new Date(); d.setHours(24, 0, 0, 0); const h = Math.max(0, Math.round((d - new Date()) / 36e5)); return h <= 1 ? "meno di un'ora" : `${h} ore`; }, giorni = () => { const g = Math.ceil((lunediDi().getTime() + 7 * 864e5 - Date.now()) / 864e5); return g <= 1 ? "un giorno" : `${g} giorni`; };
  const rigaMissione = (m, i, sett) => { const X = Missioni, fin = m.prog >= m.n; return riga({ i: ico("missioni"), k: sett ? "#b46bff" : "#35b6ff", t: esc(X.testo(m, sett)), v: m.prog, n: m.n, premi: targhe(X.premio(m, sett), sett ? X.XP_SETT : X.XP_GIORNO), stato: m.riscossa ? "fatta" : fin ? "pronta" : "", tasto: !m.riscossa && fin ? `<button class="btn oro" data-fx="coriandoli" data-missione="${sett ? "s" : "g"}:${i}">Riscuoti</button>` : "" }); };
  const rigaSfida = x => riga({ i: ico("pass"), k: "#ff7ac8", t: esc(x.testo), v: x.v, n: x.n, premi: targhe(null, x.xp), stato: x.ok ? "fatta" : "" });
  function missioni() {
    if (S.admin) return vuoto("missioni", "Solo con il profilo normale", "Le missioni si vedono quando giochi con il tuo profilo.");
    const M = Missioni.aggiorna(), a = Missioni.accesso(), X = Missioni, sf = SfidePass.elenco(), pr = { oggi: M.lista.filter(m => m.prog >= m.n && !m.riscossa).length + (X.bonusPronto(M) ? 1 : 0) + (a.pronto ? 1 : 0), settimana: M.sett.filter(m => m.prog >= m.n && !m.riscossa).length, pass: 0 };
    const corpo = scheda === "settimana" ? `${titolo("Della settimana", `cambiano tra ${giorni()}`)}<ul class="nx-lista">${M.sett.map((m, i) => rigaMissione(m, i, true)).join("")}</ul>`
      : scheda === "pass" ? `<p class="nx-nota">Le battaglie danno pochi XP: il pass sale soprattutto con queste. Gli XP arrivano da soli appena le completi.</p>${titolo("Di oggi", `cambiano tra ${ore()}`)}<ul class="nx-lista">${sf.oggi.map(rigaSfida).join("")}</ul>${titolo("Della settimana", `cambiano tra ${giorni()}`)}<ul class="nx-lista">${sf.settimana.map(rigaSfida).join("")}</ul><button class="btn nx-largo" data-azione="vai-pass">Vai al pass</button>`
      : `${titolo("Premio di accesso", a.pronto ? a.persa ? "si riparte dal primo" : `giorno ${a.giorno} di 7` : "torna domani")}
        <ol class="nx-giorni">${X.ACCESSI.map((p, k) => { const n = k + 1, preso = a.pronto ? n < a.giorno : n <= a.giorno, ora = a.pronto && n === a.giorno; return `<li class="${preso ? "preso" : ora ? "ora" : ""}${n === 7 ? " sette" : ""}"><small>${n}</small>${preso ? `<span class="nx-ok">✓</span>` : p.serieCaso ? `${iconaPremio({ serieCaso: 1 })}` : iconaPremio(p)}<b>${p.monete && !p.bustine ? num(p.monete) : esc(X.nomeAccesso(p).replace(/^Bustina( di una serie)?/, (t, s) => s ? "Serie" : "Bustina"))}</b></li>`; }).join("")}</ol>
        ${a.pronto ? `<button class="btn oro nx-largo" data-fx="coriandoli" data-azione="riscuoti-accesso">Riscuoti il giorno ${a.giorno}</button>` : ""}
        ${titolo("Di oggi", `cambiano tra ${ore()}`)}<ul class="nx-lista">${M.lista.map((m, i) => rigaMissione(m, i, false)).join("")}${riga({ i: ico("trofeo"), k: "#ffc83a", t: "Completa tutte e 3", v: M.lista.filter(m => m.prog >= m.n).length, n: 3, premi: targhe(X.BONUS), stato: M.bonus ? "fatta" : X.bonusPronto(M) ? "pronta" : "bonus", tasto: X.bonusPronto(M) ? `<button class="btn oro" data-fx="coriandoli" data-missione="bonus">Riscuoti</button>` : "" })}</ul>`;
    return `<div class="nx-schede" role="tablist">${[["oggi", "Oggi"], ["settimana", "Settimana"], ["pass", "Pass"]].map(([k, t]) => `<button role="tab" data-nx-scheda="${k}" aria-selected="${scheda === k}">${t}${pr[k] ? `<em>${pr[k]}</em>` : ""}</button>`).join("")}</div>${corpo}`;
  }
  addEventListener("click", e => { const t = e.target.closest && e.target.closest("[data-nx-scheda]"); if (t) { scheda = t.dataset.nxScheda; Lobby.rifai(); } const p = e.target.closest && e.target.closest("[data-nx-sfide]"); if (p) { scheda = "pass"; Lobby.apri("missioni"); } });

  // ---------- progressi ----------
  const anello = (v, dentro, k) => `<span class="nx-anello" style="--k:${k}"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34"/><circle class="su" cx="40" cy="40" r="34" pathLength="100" stroke-dasharray="${Math.max(0, Math.min(100, v))} 100"/></svg><b>${dentro}</b></span>`;
  const COLP = { "Livello giocatore": ["#7df0ff", "progressi"], Pass: ["#b46bff", "pass"], Maestria: ["#ffc83a", "settimana"], "Grado della stagione": ["#ff9a5a", "leggenda"], Trofei: ["#ffd76a", "trofeo"], Album: ["#ff6a8a", "carte"] };
  function progressi() {
    if (!attivoExtra() || !S.lv) return ""; const i = Livello.info(), r = Livello.daRiscuotere();
    return `<section class="nx-eroe"><div class="nx-liv">${Livello.badge(i.liv, "grande")}</div><div class="nx-eroe-t"><small>Livello giocatore</small><h3>Livello ${num(i.liv)}</h3>${barra(i.dentro, i.serve, `${num(i.dentro)} / ${num(i.serve)} ✦`)}<p>Al ${i.liv + 1}: ${esc(Livello.testoPremioLv(i.liv + 1))}</p></div>
        <div class="nx-eroe-a">${r.length ? `<button class="btn oro" data-fx="coriandoli" data-azione="livello-riscuoti">Riscuoti ${r.length === 1 ? "il premio" : `${r.length} premi`}</button>` : ""}<button class="btn" data-azione="livello-pagina">La strada dei premi</button></div></section>
      <div class="nx-griglia">${Progressi.voci().filter(v => !v.fuori && v.nome !== "Livello giocatore").map(v => { const [k, ic] = COLP[v.nome] || ["#8fa4ff", "fare"]; return `<button class="nx-prog${v.pronti ? " pronta" : ""}" style="--k:${k}" data-azione="${v.azione}">${v.pronti ? `<em>${v.pronti}</em>` : ""}${anello(v.barra ?? 100, ico(ic), k)}<span><small>${esc(v.nome)}</small><b>${esc(v.valore)}</b><i>${esc(v.sotto)}</i></span></button>`; }).join("")}</div>
      <div class="nx-piede"><button class="btn" data-azione="come-si-gioca">Come si gioca</button><button class="btn" data-azione="rifai-tutorial">Rifai il tutorial</button><button class="btn" data-azione="novita-rivedi">Le novità</button></div>`;
  }

  // ---------- eventi ----------
  function eventi() {
    const se = SERIE[Settimana.serie()], c = CARTE.filter(x => x.serie === Settimana.serie()).slice(0, 5);
    return `${Torneo.htmlStrada()}<section class="nx-evento" style="--c:${se.colore}"><div class="nx-ev-carte" aria-hidden="true">${c.map((x, i) => `<img src="${imgMini(x.id)}" alt="" style="--i:${i}">`).join("")}</div><div class="nx-ev-t"><small>Serie della settimana · ${Settimana.testoFine()}</small><h3>${se.simbolo} ${esc(se.nome)}</h3><p>Bustina ${esc(se.nome)} a −${Math.round(Settimana.SCONTO * 100)}%, tre sfide e missioni speciali con premi.</p><button class="btn primario" data-vista="modo-settimana">Vai alle sfide</button></div></section>`;
  }

  // ---------- amici online ----------
  function amici() {
    if (!socialeAttivo() || S.admin) return ""; const l = Online.elenco();
    return `<div class="nx-amici" id="amici-strada">${!Online.collegato() ? vuoto("amici", "Mi collego…", "Un momento.") : !l.length ? vuoto("amici", "Nessuno online adesso", "Quando un amico apre il gioco compare qui: potete sfidarvi dal vivo o guardare le partite.", `<button class="btn primario" data-vista="classifica">Tutti gli amici</button>`) : `${titolo(`${l.length} ${l.length === 1 ? "amico online" : "amici online"}`)}<ul class="nx-lista">${l.map(x => `<li class="nx-amico ${x.stato}">${htmlAvatar(x.avatar, "grande")}<div class="nx-corpo"><b>${esc(x.nome)}</b><small><i></i>${x.fa}</small></div><div class="nx-dx">${x.guarda}${x.stato === "libero" ? `<button class="btn primario" data-fx="spinta" data-sfida-vivo="${esc(x.id)}">Sfida</button>` : ""}</div></li>`).join("")}</ul>`}</div>`;
  }

  // ---------- classifica ----------
  function classifica(righe) {
    const io = Archivio.uid, soc = socialeAttivo(), nome = r => esc(String(r.nome || "") || nomiCache[r.id] || (r.id === io ? "Tu" : "Giocatore")), pt = r => Number(r.punti) || 0;
    const azioni = r => !soc || r.id === io ? "" : `<div class="cl-az"><button class="btn piccolo" data-chat-con="${esc(r.id)}" aria-label="Scrivi in privato a ${nome(r)}">Scrivi</button>${Online.partitaDi(r.id) && Online.partitaDi(r.id).guarda ? `<button class="btn piccolo" data-guarda-vivo="${esc(r.id)}">Guarda</button>` : Online.eOnline(r.id) && !Online.partitaDi(r.id) ? `<button class="btn piccolo primario" data-fx="spinta" data-sfida-vivo="${esc(r.id)}">Dal vivo</button>` : ""}<button class="btn piccolo" data-fx="spinta" data-sfida-amico="${esc(r.id)}">Sfida</button></div>`;
    const chi = (r, cl) => `<button class="cl-chi" data-profilo-amico="${esc(r.id)}" aria-label="Vedi il profilo di ${nome(r)}">${Cosmetici.avatar(String(r.avatar || ""), r.cornice, cl)}${r.id !== io && Online.eOnline(r.id) ? `<i class="cl-on" title="Online adesso"></i>` : ""}</button>`;
    const primi = righe.slice(0, 3), podio = [1, 0, 2].filter(i => primi[i]);
    return `<section class="cl"><div class="cl-podio n${primi.length}">${podio.map(i => { const r = primi[i]; return `<div class="cl-p p${i + 1}${r.id === io ? " io" : ""}" style="--l:${(String(r.nome || "") || nomiCache[r.id] || "Giocatore").length}">${i === 0 ? `<svg class="cl-corona" viewBox="0 0 60 40" aria-hidden="true"><path d="M6 34 2 10l16 11L30 3l12 18L58 10l-4 24z" fill="#ffd24a" stroke="#7a4a04" stroke-width="3" stroke-linejoin="round"/></svg>` : ""}${chi(r, "grande")}<b class="${Cosmetici.classeNome(r.stileNome)}">${nome(r)}</b><small>${Gradi.nome(pt(r))}</small><div class="cl-base"><strong>${i + 1}</strong><span>${pt(r)} punti</span></div></div>`; }).join("")}</div>
      ${gradi()}
      <ol class="cl-lista">${righe.map((r, i) => { const g = Online.partitaDi(r.id); return `<li class="cl-r${r.id === io ? " io" : ""}" style="--i:${Math.min(i, 14)}"><span class="cl-n">${i + 1}</span>${chi(r, "")}<div class="cl-t"><b class="${Cosmetici.classeNome(r.stileNome)}">${nome(r)}</b>${r.titolo ? `<small>${esc(String(r.titolo).slice(0, 30))}</small>` : ""}${r.id !== io && g ? `<small class="gioca">${esc(g.cosa || (g.contro ? "Contro " + g.contro : "Sta giocando"))}</small>` : ""}<span class="cl-dati"><span>${Number(r.vinte_vivo) || 0} vinte su ${Number(r.giocate_vivo) || 0}</span><span>${Number(r.carte) || 0} carte</span><span>Livello ${Number(r.livello) || "–"}</span></span></div><div class="cl-pt"><strong>${pt(r)}</strong><small>punti</small></div>${azioni(r)}</li>`; }).join("")}</ol>
      ${arena(righe)}
      <details class="nx-info"><summary>Come funziona</summary><p>Contano solo le sfide dal vivo: +3 punti per ogni vittoria, 0 per le sconfitte. A pari punti sta sopra chi ha il livello giocatore più alto, poi il pass, poi più carte, poi più partite giocate.</p><p>A fine mese i primi tre ricevono: ${PREMI_CLASSIFICA.map((p, i) => `<b>${i + 1}°</b> ${esc(p)}`).join(" · ")}.</p></details></section>`;
  }
  // la scala dei gradi: dove sei e quanto manca al prossimo
  function gradi() {
    if (!attivoExtra()) return ""; const G = Gradi.GRADI, p = Gradi.mieiPunti(), i = Gradi.indice(p), d = G[i + 1], r = Gradi.daRiscuotere(), max = (S.gradi && S.gradi.max) || 0;
    return `<div class="cl-gradi">${titolo(`Il tuo grado: ${G[i].nome}`, d ? `${d.nome} tra ${d.da - p} punti` : "il massimo!")}<ol style="--n:${G.length}">${G.map((g, k) => `<li class="${k <= i ? "si" : ""}${k === i ? " qui" : ""}"><i>${g.ico}</i><b>${g.nome}</b><small>${g.da}</small></li>`).join("")}</ol>${barra(d ? p - G[i].da : 1, d ? d.da - G[i].da : 1, d ? `${p} / ${d.da} punti` : `${p} punti`)}
      <details class="nx-info"><summary>I premi di fine stagione</summary><ul>${G.filter(g => g.premio).map((g, k) => `<li class="${k + 1 <= max ? "si" : ""}">${g.ico} <b>${g.nome}</b> ${esc(testoPremio(g.premio))}${g.cosm ? " + cornice" : ""}</li>`).join("")}</ul></details>${r.length ? `<button class="btn oro nx-largo" data-fx="coriandoli" data-azione="gradi-riscuoti">Riscuoti il premio della stagione</button>` : ""}</div>`;
  }
  function arena(righe) {
    const ar = righe.filter(r => Number(r.arenaMax) > 0).sort((a, b) => Number(b.arenaMax) - Number(a.arenaMax)).slice(0, 6); if (!ar.length) return "";
    return `${titolo("Record dell'Arena", "vittorie in un ingresso")}<ul class="cl-arena">${ar.map((r, i) => `<li class="${r.id === Archivio.uid ? "io" : ""}"><span class="cl-n">${i + 1}</span><b data-profilo-amico="${esc(r.id)}" role="button" tabindex="0">${esc(String(r.nome || "Giocatore"))}</b><span class="cl-tacche" aria-label="${Number(r.arenaMax)} su 7">${Array.from({ length: 7 }, (_, k) => `<i class="${k < Number(r.arenaMax) ? "si" : ""}"></i>`).join("")}</span></li>`).join("")}</ul>`;
  }

  // ---------- pass ----------
  function pass() {
    const lv = livelloPass(), tot = PASS.livelli * PASS.xpLivello, max = lv >= PASS.livelli, dentro = max ? (S.pass.xp - tot) % PASS.xpBonus : S.pass.xp % PASS.xpLivello, serve = max ? PASS.xpBonus : PASS.xpLivello, r = daRiscuotere(), bonus = bonusDisponibili(), scelte = Object.keys(SCELTE_PASS).map(Number).filter(l => l <= lv && !S.pass.riscossi.includes(l)), n = r - bonus - scelte.length;
    const nat = PASS.tema === "natale", sf = S.admin ? null : SfidePass.elenco(), fatte = sf ? [...sf.oggi, ...sf.settimana].filter(x => x.ok).length : 0, quante = sf ? sf.oggi.length + sf.settimana.length : 0, img = Stagioni.tema() ? "" : `--pimg:url(${Ambienti.url("notte-largo")});--p1:#ff5a6a;--p2:#4fd38a`;
    const nodo = (l, cl, dentro) => `<div class="pz ${cl}${l === lv + 1 ? " prossimo" : ""}">${dentro}<span class="pz-n">${l}</span></div>`;   // l = numero del livello
    const premio = l => {
      const p = premioPass(l), preso = S.pass.riscossi.includes(l), libero = l <= lv, st = preso ? "preso" : libero ? "pronto" : "chiuso";
      if (p.scelta) { const sc = S.pass.scelte ? S.pass.scelte[l] : undefined; return nodo(l, `scelta ${st}`, `<div class="pz-c"><small>${preso ? "Hai scelto" : libero ? "Scegli il premio" : "A scelta"}</small><div class="pz-due">${p.scelta.map((o, j) => `<button class="${preso ? sc === j ? "mia" : "altra" : ""}" ${libero && !preso ? `data-fx="coriandoli" data-pass-scelta="${l}:${j}"` : "disabled"} aria-label="Livello ${l}, opzione ${j ? "B" : "A"}: ${esc(testoPremio(o))}">${iconaPremio(o)}<b>${esc(testoPremio(o))}</b></button>`).join("<i>o</i>")}</div></div>`); }
      return nodo(l, `${st}${p.cosm ? " esclusivo" : p.bustine && (p.bustine.leggendaria || p.bustine.epica) ? " grande" : ""}`, `<button class="pz-c" data-inclina ${st === "pronto" ? `data-fx="coriandoli" data-riscuoti="${l}"` : "disabled"} aria-label="Livello ${l}: ${esc(testoPremio(p))}${preso ? ", già riscosso" : libero ? ", da riscuotere" : ", bloccato"}">${p.cosm ? `<small>Esclusivo</small>` : ""}<span class="pz-i">${iconaPremio(p)}</span><b>${esc(testoPremio(p))}</b><em>${preso ? "✓ Preso" : libero ? "Riscuoti" : ico("chiuso")}</em></button>`);
    };
    return `<section class="pass ps ${nat ? "tema-natale" : ""}" style="${Stagioni.stile()}${img}">
      <header class="ps-testa"><div class="ps-cielo" aria-hidden="true">${nat ? Array.from({ length: 26 }, (_, k) => `<i style="--k:${k}"></i>`).join("") : ""}</div>
        <div class="ps-liv" aria-label="Livello ${lv}">${Premi3D.medaglia(lv, [15, 30, 45, 60])}<small>Livello</small></div>
        <div class="ps-t"><p>Stagione ${PASS.stagione}${PASS.mese ? ` · ${esc(PASS.mese)}` : ""}</p><h2>${esc(PASS.nome)}</h2>${barra(dentro, serve, max ? `${dentro} / ${serve} XP allo scrigno` : `${dentro} / ${serve} XP al livello ${lv + 1}`)}</div>
        <div class="ps-az">${n > 0 ? `<button class="btn oro" data-fx="coriandoli" data-azione="riscuoti-tutto">Riscuoti tutto (${n})</button>` : ""}${sf ? `<button class="ps-sfide" data-nx-sfide>${ico("missioni")}<span><b>Sfide del pass</b><small>${fatte} di ${quante} fatte</small></span></button>` : ""}</div></header>
      ${scelte.length ? `<p class="ps-avviso">Hai ${scelte.length === 1 ? "un premio" : scelte.length + " premi"} da scegliere: livello ${scelte.join(", ")}.</p>` : ""}
      <div class="pass-pista ps-pista" id="pass-pista"><div class="ps-fila"><div class="ps-dietro"><div class="pista-cielo" id="pista-cielo">${nat ? villaggio() : skyline()}</div></div><div class="ps-binario"><i id="strada-luce"></i></div>${Array.from({ length: PASS.livelli }, (_, k) => premio(k + 1)).join("")}
        <div class="pz senzafine ${max ? bonus ? "pronto" : "" : "chiuso"}"><div class="pz-c"><small>Senza fine</small><span class="pz-i"><span class="ic3">${Premi3D.img("scrigno")}</span></span><b>Scrigno a sorpresa</b><p>${max ? `Uno ogni ${PASS.xpBonus} XP` : `Dopo il livello ${PASS.livelli}`}</p><button class="btn ${bonus ? "oro" : ""} piccolo" data-fx="coriandoli" data-azione="pass-bonus" ${bonus ? "" : "disabled"}>${bonus ? `Apri (${bonus})` : max ? `${dentro}/${PASS.xpBonus}` : "Chiuso"}</button></div><span class="pz-n">∞</span></div></div></div>
      <details class="nx-info"><summary>Come si sale</summary><p>Il pass sale soprattutto con le sfide. Una vittoria dà da ${ridXP(60)} a ${ridXP(200)} XP in base all'avversario, una sconfitta ${XP_SCONFITTA}, una bustina aperta ${XP_BUSTINA}. Ogni 10 livelli scegli tu il premio.</p>${PASS.esclusivi ? `<p>Ai livelli ${Object.keys(PASS.esclusivi).join(", ")} ci sono premi che non si trovano da nessun'altra parte. Quando arriva la stagione nuova il pass riparte da 0, e i premi raggiunti che non hai preso te li do io.</p>` : ""}</details></section>`;
  }
  return { daFare, missioni, progressi, eventi, amici, classifica, pass };
})();
