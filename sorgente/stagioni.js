// ============================================================
//  STAGIONI DEL PASS (28 dic 2026)
//  L'admin crea un pass battaglia nuovo dal pannello: nome, giorno di inizio, ambientazione, premi esclusivi.
//  Le stagioni create stanno sul server in config/pass (le leggono tutti, le scrive solo l'admin) e una copia sul
//  dispositivo, così il gioco parte già con quella giusta. Le prime due stagioni restano scritte in app.js.
// ============================================================
const Stagioni = (() => {
  const TEMI = {
    neon:   { nome: "Metropoli al neon", c1: "#35d6ff", c2: "#ff2e9a", img: "pioggia" },
    notte:  { nome: "Notte sui tetti",   c1: "#a98bff", c2: "#5fd0ff", img: "notte" },
    stadio: { nome: "Grande arena",      c1: "#ffb13d", c2: "#ff5a2a", img: "stadio" },
    lava:   { nome: "Cuore di lava",     c1: "#ff7a22", c2: "#ff2e2e", img: "lava" },
    tempio: { nome: "Tempio perduto",    c1: "#2dffa0", c2: "#ffcf6a", img: "tempio" },
    base:   { nome: "Base spaziale",     c1: "#9b6bff", c2: "#ff2e55", img: "lobby" },
  };
  const NUOVI = ["cornice-ologramma", "nome-cyber", "cc-circuito", "sfondo-arena", "cornice-plasma", "nome-glitch", "cc-ologramma", "sfondo-base"], POSTI = [25, 45, 65, 85], K = "noiverso-stagioni";
  const giorno = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, oggiQui = () => giorno(new Date());
  // tiene solo dati nella forma giusta (arrivano dalla rete)
  function pulisci(v) {
    const l = Array.isArray(v) ? v : v && Array.isArray(v.stagioni) ? v.stagioni : [];
    return l.map(x => x && Number.isInteger(x.stagione) && x.stagione > 2 && x.stagione < 1000 && typeof x.nome === "string" && x.nome.trim() && /^\d{4}-\d{2}-\d{2}$/.test(x.da) ? { stagione: x.stagione, da: x.da, nome: x.nome.trim().slice(0, 32), tema: TEMI[x.tema] ? x.tema : "neon", mese: String(x.mese || "").slice(0, 24), ricco: [1, 1.5, 2].includes(x.ricco) ? x.ricco : 1,
      esclusivi: Object.fromEntries(Object.entries(x.esclusivi || {}).filter(([k, c]) => POSTI.includes(+k) && typeof c === "string" && /^[a-z0-9-]{3,40}$/.test(c))) } : null).filter(Boolean).sort((a, b) => a.stagione - b.stagione);
  }
  const salvate = () => { try { return pulisci(JSON.parse(localStorage.getItem(K) || "[]")); } catch (e) { return []; } };
  // vale l'ultima stagione già cominciata
  const corrente = tutte => tutte.filter(x => x.da <= oggiQui()).sort((a, b) => a.stagione - b.stagione).pop();
  function applica(lista) {
    try { localStorage.setItem(K, JSON.stringify(lista)); } catch (e) {}
    for (let i = STAGIONI_PASS.length; i--;) if (STAGIONI_PASS[i].stagione > 2) STAGIONI_PASS.splice(i, 1);
    STAGIONI_PASS.push(...lista); const n = corrente(STAGIONI_PASS), prima = PASS.stagione, firma = JSON.stringify(PASS);
    for (const k of ["stagione", "da", "nome", "tema", "mese", "esclusivi", "ricco"]) delete PASS[k]; Object.assign(PASS, n);
    if (JSON.stringify(PASS) === firma) return false;
    if (PASS.stagione > prima && S.profilo && S.profilo.nome) { cambioStagionePass(); salva(); }
    return true;
  }
  let caricato = false;
  async function carica() {
    if (Archivio.modo !== "cloud" || !Archivio.db) return;
    try { const snap = await Archivio.db.doc("config/pass").get(); const cambiato = applica(pulisci(snap && snap.exists ? snap.data() : null)); caricato = true; if ((cambiato || vista === "admin") && !B && ["strada", "pass", "admin"].includes(vista) && $("#modale").hidden) disegnaQuieto(); } catch (e) { /* resta quella salvata sul dispositivo */ }
  }
  // se a mezzanotte comincia una stagione, il pass cambia senza ricaricare
  setInterval(() => { try { if (typeof S !== "undefined" && S && S.profilo && S.profilo.nome && !B && corrente(STAGIONI_PASS).stagione > PASS.stagione) { applica(salvate()); disegnaQuieto(); } } catch (e) {} }, 60000);

  const tema = (st = PASS) => TEMI[st.tema] || null;
  // colori e immagine dell'ambientazione, da mettere nello style della pagina del pass
  const stile = (st = PASS) => { const t = tema(st); if (!t) return ""; const u = Ambienti.url(t.img + "-largo"); return `--p1:${t.c1};--p2:${t.c2};${u ? `--pimg:url(${u})` : ""}`; };

  // ---------- pannello admin ----------
  let bozza = null;
  const data = s => new Date(s + "T12:00:00").toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" });
  function nuova() { const usati = new Set(STAGIONI_PASS.flatMap(x => Object.values(x.esclusivi || {}))), liberi = [...NUOVI.filter(x => !usati.has(x)), ...NUOVI.filter(x => usati.has(x))], c = [["cornice-", 0], ["nome-", 1], ["cc-", 2], ["sfondo-", 3]].map(([p]) => liberi.find(x => x.startsWith(p)) || ""); const t = Object.keys(TEMI), n = Math.max(...STAGIONI_PASS.map(x => x.stagione)) + 1; return { stagione: n, nome: "", da: oggiQui(), tema: t[(n - 3) % t.length], ricco: 1, esclusivi: Object.fromEntries(POSTI.map((p, i) => [p, c[i]])) }; }
  function htmlAdmin() {
    const sue = STAGIONI_PASS.filter(x => x.stagione > 2), qui = PASS.stagione;
    if (!bozza) return `<h3>Pass battaglia: le stagioni</h3>
      <p class="nota">Adesso è in corso <b>${esc(PASS.nome)}</b> (stagione ${qui}).${sue.length ? "" : " Quando ne crei una nuova, per tutti il pass riparte dal livello 0; i premi già raggiunti e non presi arrivano da soli."}</p>
      <div class="azioni"><button class="btn primario grande" data-fx="coriandoli" data-pass-admin="nuovo">Crea un nuovo pass battaglia</button></div>
      ${sue.length ? `<ul class="ps-lista">${sue.slice().reverse().map(x => `<li style="${stile(x)}"><span class="ps-img"></span><div><b>${esc(x.nome)}</b><small>Stagione ${x.stagione} · ${TEMI[x.tema].nome} · ${x.da > oggiQui() ? "comincia il " : "dal "}${data(x.da)}</small></div><em>${x.stagione === qui ? "In corso" : x.da > oggiQui() ? "In arrivo" : "Finita"}</em>${x.stagione >= qui ? `<button class="btn piccolo" data-pass-admin="modifica:${x.stagione}">Modifica</button>` : ""}${x.da > oggiQui() ? `<button class="btn piccolo" data-pass-admin="elimina:${x.stagione}">Elimina</button>` : ""}</li>`).join("")}</ul>` : ""}`;
    const b = bozza, CAT = Cosmetici.CAT, scelte = Object.entries(CAT).filter(([k, v]) => !v.prezzo && !/Avvento|Natale in città/.test(v.da || "")), TIPI = { cornice: "Cornici dell'avatar", nome: "Colori del nome", carta: "Cornici delle carte", sfondo: "Sfondi della vetrina" }, vecchia = STAGIONI_PASS.some(x => x.stagione === b.stagione);
    const partita = vecchia && b.stagione === qui;
    return `<h3>${vecchia ? `Modifica la stagione ${b.stagione}` : `Nuovo pass battaglia · stagione ${b.stagione}`}</h3>
      <form id="form-pass" class="ps-form" autocomplete="off">
        <div class="ps-anteprima" style="${stile(b)}"><small>Stagione ${b.stagione}</small><b>${esc(b.nome || "Il nome del pass")}</b><i><i></i></i></div>
        <label>Nome del pass<input name="nome" maxlength="32" required value="${esc(b.nome)}" placeholder="Es. Metropoli 2099"></label>
        <label>Comincia il<input name="da" type="date" required min="${partita ? "" : oggiQui()}" value="${b.da}" ${partita ? "disabled" : ""}></label>
        <fieldset><legend>Ambientazione</legend><div class="ps-temi">${Object.entries(TEMI).map(([k, t]) => `<label style="${stile({ tema: k })}"><input type="radio" name="tema" value="${k}" ${b.tema === k ? "checked" : ""}><span>${t.nome}</span></label>`).join("")}</div></fieldset>
        <label>Premi in monete<select name="ricco">${[[1, "Normali"], [1.5, "Più ricchi (una volta e mezza)"], [2, "Doppi"]].map(([v, t]) => `<option value="${v}" ${b.ricco === v ? "selected" : ""}>${t}</option>`).join("")}</select></label>
        <fieldset><legend>Premi esclusivi (uno per ciascuno di questi livelli)</legend><div class="ps-escl">${POSTI.map(p => `<label>Livello ${p}<select name="e${p}"><option value="">Nessuno (Bustina Epica)</option>${Object.entries(TIPI).map(([tp, nm]) => `<optgroup label="${nm}">${scelte.filter(([, v]) => v.tipo === tp).map(([k, v]) => `<option value="${k}" ${b.esclusivi[p] === k ? "selected" : ""}>${esc(v.nome)}${NUOVI.includes(k) ? " (nuovo)" : ""}</option>`).join("")}</optgroup>`).join("")}</select></label>`).join("")}</div></fieldset>
        <p class="nota">Gli altri premi (bustine, monete, potenziatori, una scelta ogni 10 livelli) sono quelli di sempre: ${PASS.livelli} livelli da ${PASS.xpLivello} XP.</p>
        <div class="azioni"><button class="btn primario" type="submit">${vecchia ? "Salva per tutti" : "Crea il pass"}</button><button class="btn" type="button" data-pass-admin="annulla">Annulla</button></div></form>`;
  }
  const ridisegna = () => { const el = $("#admin-stagioni"); if (el) el.innerHTML = htmlAdmin(); };
  function leggiForm() { const f = $("#form-pass"); if (!f) return; const g = new FormData(f); Object.assign(bozza, { nome: String(g.get("nome") || "").trim(), tema: g.get("tema") || bozza.tema, ricco: +g.get("ricco") || 1, esclusivi: Object.fromEntries(POSTI.map(p => [p, g.get("e" + p) || ""]).filter(x => x[1])) }); if (g.get("da")) bozza.da = g.get("da"); }
  async function scrivi(lista, detto) {
    const l = pulisci(lista);
    try { await Archivio.db.doc("config/pass").set({ stagioni: l }); } catch (e) { mostraAvviso("Non sono riuscito a salvare: riprova tra poco."); return false; }
    bozza = null; applica(l); mostraAvviso(detto); disegna(); const el = $("#admin-stagioni"); if (el) el.scrollIntoView({ block: "start" }); return true;
  }
  const sueStagioni = () => STAGIONI_PASS.filter(x => x.stagione > 2);
  document.addEventListener("click", async e => {
    const t = e.target.closest("[data-pass-admin]"); if (!t || !S.admin) return; const [a, n] = t.dataset.passAdmin.split(":");
    if (a === "nuovo") { bozza = nuova(); ridisegna(); const i = $("#form-pass input[name=nome]"); if (i) i.focus(); }
    if (a === "modifica") { const x = STAGIONI_PASS.find(q => q.stagione === +n); if (x) { bozza = { ricco: 1, ...x, esclusivi: { ...(x.esclusivi || {}) } }; ridisegna(); } }
    if (a === "annulla") { bozza = null; ridisegna(); }
    if (a === "elimina") scrivi(sueStagioni().filter(x => x.stagione !== +n), "Stagione eliminata.");
    if (a === "si") { chiudiModale(); const b = bozza; if (b) scrivi([...sueStagioni().filter(x => x.stagione !== b.stagione), b], b.da <= oggiQui() ? `«${b.nome}» è partito per tutti!` : `«${b.nome}» comincerà il ${data(b.da)}.`); }
  });
  document.addEventListener("change", e => { if (bozza && e.target.closest("#form-pass") && e.target.name === "tema") { leggiForm(); const a = $(".ps-anteprima"); if (a) a.style.cssText = stile(bozza); } });
  document.addEventListener("input", e => { if (bozza && e.target.name === "nome" && e.target.closest("#form-pass")) { const a = $(".ps-anteprima b"); if (a) a.textContent = e.target.value || "Il nome del pass"; } });
  document.addEventListener("submit", e => {
    if (e.target.id !== "form-pass") return; e.preventDefault(); leggiForm(); const b = bozza; if (!b.nome) return;
    const altre = STAGIONI_PASS.filter(x => x.stagione !== b.stagione), prec = altre.filter(x => x.stagione < b.stagione).sort((a, c) => a.stagione - c.stagione).pop();
    if (prec && prec.stagione > 2 && b.da < prec.da) { mostraAvviso(`Deve cominciare dopo «${prec.nome}» (${data(prec.da)}).`); return; }
    b.mese = new Date(b.da + "T12:00:00").toLocaleDateString("it-IT", { month: "long", year: "numeric" });
    const subito = b.da <= oggiQui() && b.stagione > PASS.stagione;
    apriModale(`<div class="risultato"><h2>${subito ? "Lo faccio partire adesso?" : "Salvo per tutti?"}</h2><p class="nota">${subito ? `«${esc(PASS.nome)}» finisce subito per tutto il gruppo e comincia <b>«${esc(b.nome)}»</b> dal livello 0. I premi già raggiunti e non presi arrivano a ciascuno da soli. Non si può tornare indietro.` : `<b>«${esc(b.nome)}»</b>, dal ${data(b.da)}.`}</p><div class="azioni centro"><button class="btn primario" data-fx="coriandoli" data-pass-admin="si">${subito ? "Sì, fallo partire" : "Salva"}</button><button class="btn" data-azione="chiudi">Annulla</button></div></div>`);
  });
  return { TEMI, NUOVI, salvate, corrente, carica, tema, stile, htmlAdmin, pulisci, applica };
})();
