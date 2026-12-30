// ---------------- CHAT (dic 2026) ----------------
// Una chat pubblica (la leggono tutti i giocatori) e le chat private tra due giocatori. Si apre dal tasto 💬 in basso a
// destra, che c'è sempre: nei menu e anche in battaglia (la battaglia continua sotto). In privato si scrive anche dal
// profilo di un amico o dalla classifica.
// I messaggi stanno sul server (schema.sql: scrivi_chat, leggi_chat, chat_conversazioni...): il gioco non può scriverli
// a nome di altri, al massimo 400 caratteri e 5 messaggi ogni 10 secondi. Quando qualcuno scrive, manda un "bip" sul
// canale in tempo reale noiverso-chat: chi lo riceve rilegge dal server (il bip non contiene il messaggio, quindi un bip
// finto non può far vedere niente). Se il tempo reale non va, ogni tanto ricontrolla da solo.
const Chat = (() => {
  const MAX = 400, PUB = "pubblica";
  const EMOJI = ["👍", "😂", "🔥", "🎉", "😮", "😢", "😡", "❤️", "👏", "🤝", "🎄", "💪"];
  let avviato = false, canaleRT = null, aperta = false, scheda = PUB;   // scheda: PUB, "private" (elenco) o l'id di un giocatore
  let conv = { pubblica: 0, private: [] }, msg = {}, tutti = {}, invio = false, scelta = false, errore = "";
  const sb = () => window.NoiversoAccesso && window.NoiversoAccesso.sb;
  const io = () => Archivio.uid;
  const attiva = () => typeof socialeAttivo === "function" && socialeAttivo() && !!sb() && !!io();
  const nonLetti = () => (conv.pubblica || 0) + conv.private.reduce((a, c) => a + (c.nuovi || 0), 0);
  // Fin dove ho letto, ricordato anche qui oltre che sul server: se il server non riesce a segnarlo, i messaggi già visti non
  // tornano «nuovi» lo stesso. Per ogni chat: i = ultimo messaggio letto, n = quanti il server ne contava ancora come nuovi.
  const chiaveL = () => "noiverso-chat-letti-" + io();
  const letti = () => { try { return JSON.parse(localStorage.getItem(chiaveL())) || {}; } catch (e) { return {}; } };
  const ricorda = (dove, i, n) => { try { const l = letti(); l[dove] = { i: Math.max(i, (l[dove] || {}).i || 0), n }; localStorage.setItem(chiaveL(), JSON.stringify(l)); } catch (e) {} };
  const ridetto = {};   // se il server è rimasto indietro glielo ridico, una volta per apertura del gioco
  async function ridillo(dove, i) { if (ridetto[dove] === i) return; ridetto[dove] = i; try { await rpcSociale("segna_chat_letta", { canale: dove, ultimo: i }); ricorda(dove, i, 0); aggiornaConv(); } catch (e) {} }
  function davvero(dove, contati, ultimo) {
    const l = letti()[dove]; if (!l || !contati) return contati;
    if (ultimo && ultimo <= l.i) { if (l.n !== contati) ricorda(dove, l.i, contati); ridillo(dove, l.i); return 0; }   // già visti tutti
    if (contati < l.n) { ricorda(dove, l.i, 0); return contati; }   // il server è andato avanti (letto da un altro dispositivo): vale il suo conto
    if (l.n) ridillo(dove, l.i);
    return contati - l.n;
  }
  const nomeDi = id => { const c = conv.private.find(x => x.id === id); if (c) return c.nome;
    const r = (typeof classificaDati !== "undefined" && classificaDati || []).find(x => x.id === id); return r ? r.nome || "Giocatore" : "Giocatore"; };
  const ora = t => { const d = new Date(t), oggiD = new Date(); const hh = d.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
    return d.toDateString() === oggiD.toDateString() ? hh : `${d.toLocaleDateString("it-IT", { day: "numeric", month: "short" })} ${hh}`; };

  // ---------- avvio, tempo reale e controlli periodici ----------
  function avvia() {
    if (avviato || !attiva()) return;
    avviato = true;
    disegnaTasto();
    try {
      canaleRT = sb().channel("noiverso-chat", { config: { broadcast: { self: false } } });
      canaleRT.on("broadcast", { event: "bip" }, ({ payload }) => bip(payload || {})).subscribe();
    } catch (e) { canaleRT = null; }
    aggiornaConv();
  }
  let ultimoControllo = 0, utente = null;
  setInterval(() => {
    if (!avviato) { if (typeof S !== "undefined" && S && attiva()) { utente = io(); avvia(); } return; }
    if (io() !== utente) { utente = io(); conv = { pubblica: 0, private: [] }; msg = {}; tutti = {}; scheda = PUB; chiudi(); }   // cambio account
    if (!attiva()) { disegnaTasto(); return; }
    if (document.visibilityState !== "visible") return;
    const ogni = aperta ? 15000 : 60000;   // con la chat aperta ricontrolla più spesso (se il tempo reale non arriva)
    if (Date.now() - ultimoControllo >= ogni) { if (aperta && scheda !== "private") carica(scheda, true); aggiornaConv(); }
  }, 5000);
  document.addEventListener("visibilitychange", () => { if (avviato && document.visibilityState === "visible") { aggiornaConv(); if (aperta && scheda !== "private") carica(scheda, true); } });

  // un bip dal canale: qualcuno ha scritto in pubblica (a: null) o a me
  let attesaBip = null;
  function bip(p) {
    if (p.a && p.a !== io()) return;
    const dove = p.a ? p.da : PUB;
    clearTimeout(attesaBip);
    attesaBip = setTimeout(async () => {
      if (aperta && scheda === dove) await carica(dove, true);
      await aggiornaConv();
      if (p.a && !(aperta && scheda === dove)) {   // messaggio privato mentre non stai guardando quella chat: avviso
        const c = conv.private.find(x => x.id === p.da);
        if (c && c.nuovi && !c.mio) try { mostraAvviso(`💬 ${c.nome}: ${c.testo || "nuovo messaggio"}`); } catch (e) {}
      }
    }, 250 + Math.random() * 400);
  }
  function suona() { try { canaleRT && canaleRT.send({ type: "broadcast", event: "bip", payload: { a: scheda === PUB ? null : scheda, da: io() } }); } catch (e) {} }

  async function aggiornaConv() {
    if (!attiva()) return;
    ultimoControllo = Date.now();
    try {
      const d = await rpcSociale("chat_conversazioni");
      const pub = Number(d && d.pubblica) || 0;
      conv = { pubblica: davvero(PUB, pub, Number(d && d.ultima_pubblica) || 0), grezza: pub, private: (Array.isArray(d && d.private) ? d.private : []).map(c => Object.assign(c, { grezzi: Number(c.nuovi) || 0, nuovi: davvero(c.id, Number(c.nuovi) || 0, Number(c.ultimo) || 0) })) };
      errore = "";
    } catch (e) { errore = String(e.message || e); }
    disegnaTasto();
    if (aperta && scheda === "private") disegnaCorpo();
    if (aperta) disegnaSchede();
    if (aperta && scheda !== "private" && msg[scheda]) segnaLetto(scheda);   // la stai guardando: è già letta
  }
  // legge gli ultimi messaggi di una conversazione (o, con «vecchi», quelli prima)
  async function carica(dove, quieto, vecchi) {
    if (!attiva()) return;
    try {
      const prima = vecchi && msg[dove] && msg[dove].length ? msg[dove][0].id : null;
      const righe = await rpcSociale("leggi_chat", { canale: dove, prima }) || [];
      const tutte = new Map((msg[dove] || []).map(m => [m.id, m]));
      for (const m of righe) tutte.set(m.id, m);
      msg[dove] = [...tutte.values()].sort((a, b) => a.id - b.id);
      if (vecchi) tutti[dove] = righe.length < 60; else if (!(dove in tutti)) tutti[dove] = righe.length < 60;
      errore = "";
    } catch (e) { errore = String(e.message || e); if (!msg[dove]) msg[dove] = []; }
    if (aperta && scheda === dove) { disegnaCorpo(!vecchi); segnaLetto(dove); }
  }
  async function segnaLetto(dove) {
    const l = msg[dove] || []; if (!l.length) return;
    const ultimo = l[l.length - 1].id;
    const c = dove === PUB ? null : conv.private.find(x => x.id === dove);
    if (dove === PUB ? !conv.pubblica : !(c && c.nuovi)) return;
    ricorda(dove, ultimo, dove === PUB ? conv.grezza || 0 : c.grezzi || 0);
    if (dove === PUB) conv.pubblica = 0; else c.nuovi = 0;
    disegnaTasto(); disegnaSchede();
    try { await rpcSociale("segna_chat_letta", { canale: dove, ultimo }); ricorda(dove, ultimo, 0); } catch (e) { console.warn("chat: il server non ha segnato i messaggi come letti", e.message || e); }
  }

  // ---------- scrivere ----------
  async function manda() {
    const ta = document.querySelector("#chat-testo"); if (!ta || invio) return;
    const testo = ta.value.trim(); if (!testo) return;
    if (testo.length > MAX) { mostraAvviso(`Massimo ${MAX} caratteri.`); return; }
    const dove = scheda; invio = true; ta.disabled = true;
    try {
      const m = await rpcSociale("scrivi_chat", { testo, a: dove === PUB ? null : dove });
      ta.value = ""; contaCaratteri();
      if (m) { msg[dove] = (msg[dove] || []).filter(x => x.id !== m.id).concat(m).sort((a, b) => a.id - b.id); }
      suona(); disegnaCorpo(true);
      if (dove !== PUB) aggiornaConv();
    } catch (e) { mostraAvviso(String(e.message || e)); }
    invio = false; ta.disabled = false; ta.focus();
  }
  async function cancella(id) {
    try { await rpcSociale("cancella_chat", { id }); } catch (e) { mostraAvviso(String(e.message || e)); return; }
    for (const l of Object.values(msg)) { const m = l.find(x => x.id === id); if (m) { m.cancellato = true; m.testo = ""; } }
    suona(); disegnaCorpo();
  }
  async function silenzia(u, ore) {
    try { await rpcSociale("silenzia_chat", { u, ore }); mostraAvviso(ore ? `Non potrà scrivere in chat per ${ore} ore.` : "Può di nuovo scrivere in chat."); }
    catch (e) { mostraAvviso(String(e.message || e)); }
  }

  // ---------- disegno ----------
  function disegnaTasto() {
    let b = document.querySelector("#chat-tasto");
    if (!attiva()) { if (b) b.hidden = true; return; }
    if (!b) {
      b = document.createElement("button");
      b.id = "chat-tasto"; b.type = "button"; b.setAttribute("aria-label", "Apri la chat");
      b.addEventListener("click", () => aperta ? chiudi() : apri());
      document.body.appendChild(b);
    }
    const n = nonLetti();
    b.hidden = false;
    b.classList.toggle("ha-nuovi", n > 0);
    b.innerHTML = `<span class="chat-ico" aria-hidden="true">💬</span>${n ? `<b class="chat-num">${n > 99 ? "99+" : n}</b>` : ""}`;
    b.title = n ? `Chat: ${n} ${n === 1 ? "messaggio nuovo" : "messaggi nuovi"}` : "Chat";
  }
  function pannello() {
    let p = document.querySelector("#chat-pannello");
    if (p) return p;
    p = document.createElement("aside");
    p.id = "chat-pannello"; p.setAttribute("role", "dialog"); p.setAttribute("aria-label", "Chat"); p.hidden = true;
    p.innerHTML = `<header class="chat-testa"><b>💬 Chat</b><nav class="chat-schede"></nav><button type="button" class="chat-x" aria-label="Chiudi la chat">✕</button></header>
      <div class="chat-sotto"></div><div class="chat-corpo"></div><footer class="chat-piede"></footer>`;
    p.addEventListener("click", clicPannello);
    p.addEventListener("keydown", e => {
      if (e.key === "Escape") { e.stopPropagation(); chiudi(); }
      if (e.target.id === "chat-testo" && e.key === "Enter" && !e.shiftKey) { e.preventDefault(); manda(); }
    });
    p.addEventListener("input", e => { if (e.target.id === "chat-testo") contaCaratteri(); });
    document.body.appendChild(p);
    return p;
  }
  function disegnaSchede() {
    const p = document.querySelector("#chat-pannello"); if (!p) return;
    const priv = conv.private.reduce((a, c) => a + (c.nuovi || 0), 0), inPrivato = scheda !== PUB;
    p.querySelector(".chat-schede").innerHTML = `<button type="button" data-chat-scheda="${PUB}" aria-pressed="${scheda === PUB}">Pubblica${conv.pubblica ? `<i>${conv.pubblica}</i>` : ""}</button>
      <button type="button" data-chat-scheda="private" aria-pressed="${inPrivato}">Private${priv ? `<i>${priv}</i>` : ""}</button>`;
    p.querySelector(".chat-sotto").innerHTML = inPrivato && scheda !== "private"
      ? `<button type="button" class="chat-indietro" data-chat-scheda="private">‹ Private</button><span class="chat-con">con <b>${esc(nomeDi(scheda))}</b></span>`
      : scheda === PUB ? `<span class="chat-con">La leggono tutti i giocatori del Noiverso</span>` : "";
  }
  function htmlMsg(m, prec) {
    const mio = m.da === io(), stesso = prec && prec.da === m.da && new Date(m.creato) - new Date(prec.creato) < 5 * 60000 && !prec.cancellato;
    const puoi = !m.cancellato && (mio || S.admin);
    const nomeCl = typeof Cosmetici !== "undefined" ? Cosmetici.classeNome(m.colore) : "";
    return `<div class="chat-msg${mio ? " mio" : ""}${stesso ? " segue" : ""}${m.cancellato ? " cancellato" : ""}" data-id="${m.id}">
      ${!mio && !stesso ? `<span class="chat-av">${Cosmetici.avatar(String(m.avatar || ""), "", "mini")}</span>` : !mio ? `<span class="chat-av"></span>` : ""}
      <div class="chat-bolla">${!mio && !stesso ? `<button type="button" class="chat-nome ${nomeCl}" data-chat-chi="${esc(m.da)}" data-chat-nome="${esc(m.nome)}">${esc(m.nome)}${m.admin ? ` <em class="chat-admin">admin</em>` : ""}</button>` : ""}
        <p>${m.cancellato ? "<i>messaggio cancellato</i>" : esc(m.testo)}</p>${!m.cancellato && /NV/i.test(m.testo) && Banco.leggi(m.testo) ? `<button type="button" class="btn piccolo oro" data-banco="da-chat" data-k="${esc(m.testo.match(/NV[A-Z2-9]{49}/i) ? m.testo.match(/NV[A-Z2-9]{49}/i)[0] : m.testo)}">Vedi il mazzo</button>` : ""}
        <small>${ora(m.creato)}${puoi ? ` · <button type="button" class="chat-canc" data-chat-canc="${m.id}" aria-label="Cancella il messaggio">cancella</button>` : ""}</small></div></div>`;
  }
  function disegnaCorpo(inFondo) {
    const p = document.querySelector("#chat-pannello"); if (!p || p.hidden) return;
    const corpo = p.querySelector(".chat-corpo"), piede = p.querySelector(".chat-piede");
    disegnaSchede();
    if (scheda === "private") {
      piede.innerHTML = "";
      if (scelta) {   // nuovo messaggio: scegli a chi
        if (typeof Archivio !== "undefined") Archivio.ricaricaClassifica();
        const gente = (typeof classificaDati !== "undefined" && classificaDati || []).filter(r => r.id && r.id !== io()).sort((a, b) => String(a.nome).localeCompare(String(b.nome)));
        corpo.innerHTML = `<div class="chat-elenco"><p class="nota">A chi vuoi scrivere?</p>${gente.length ? gente.map(r => `<button type="button" class="chat-conv" data-chat-apri="${esc(r.id)}">
          ${Cosmetici.avatar(String(r.avatar || ""), r.cornice, "mini")}<span><b class="${Cosmetici.classeNome(r.stileNome)}">${esc(r.nome || "Giocatore")}</b><small>${Online.eOnline(r.id) ? "🟢 online" : "scrivi in privato"}</small></span></button>`).join("")
          : `<p class="nota">Apri la classifica (Amici) per vedere l'elenco dei giocatori, poi torna qui.</p>`}
          <button type="button" class="btn piccolo" data-chat-nuovo="0">‹ Indietro</button></div>`;
        return;
      }
      corpo.innerHTML = `<div class="chat-elenco"><button type="button" class="btn piccolo primario chat-nuovo" data-chat-nuovo="1">✏️ Nuovo messaggio privato</button>
        ${conv.private.length ? conv.private.map(c => `<button type="button" class="chat-conv${c.nuovi ? " nuovi" : ""}" data-chat-apri="${esc(c.id)}">
          ${Cosmetici.avatar(String(c.avatar || ""), "", "mini")}<span><b>${esc(c.nome)}</b><small>${c.mio ? "Tu: " : ""}${c.testo ? esc(c.testo) : "<i>messaggio cancellato</i>"}</small></span>
          <em>${ora(c.creato)}</em>${c.nuovi ? `<i class="chat-num">${c.nuovi}</i>` : ""}</button>`).join("")
          : `<p class="nota">Ancora nessuna chat privata. Scrivi a un amico con il tasto qui sopra, dal suo profilo o dalla classifica.</p>`}
        ${errore ? `<p class="nota">${esc(errore)}</p>` : ""}</div>`;
      return;
    }
    const l = msg[scheda];
    if (!l) { corpo.innerHTML = `<p class="nota centro chat-carico">Carico i messaggi…</p>`; }
    else {
      const giu = inFondo || corpo.scrollHeight - corpo.scrollTop - corpo.clientHeight < 60, alto = corpo.scrollHeight - corpo.scrollTop;
      corpo.innerHTML = `${tutti[scheda] ? "" : `<button type="button" class="btn piccolo chat-vecchi" data-chat-vecchi="1">Messaggi precedenti</button>`}
        ${l.length ? l.map((m, i) => htmlMsg(m, l[i - 1])).join("") : `<p class="nota centro chat-vuota">${scheda === PUB ? "Nessun messaggio ancora: scrivi tu il primo!" : `Scrivi il primo messaggio a ${esc(nomeDi(scheda))}.`}</p>`}
        ${errore ? `<p class="nota centro">${esc(errore)}</p>` : ""}`;
      corpo.scrollTop = giu ? corpo.scrollHeight : corpo.scrollHeight - alto;
    }
    if (!piede.querySelector("#chat-testo")) {
      piede.innerHTML = `<div class="chat-emoji">${EMOJI.map(e => `<button type="button" data-chat-emoji="${e}">${e}</button>`).join("")}</div>
        <div class="chat-scrivi"><textarea id="chat-testo" rows="1" maxlength="${MAX}" placeholder="Scrivi un messaggio…" aria-label="Messaggio"></textarea>
        <button type="button" class="btn primario chat-manda" data-chat-manda="1" aria-label="Manda">➤</button></div><small class="chat-conta"></small>`;
    }
    const ta = piede.querySelector("#chat-testo"); ta.placeholder = scheda === PUB ? "Scrivi a tutti…" : `Scrivi a ${nomeDi(scheda)}…`;
    contaCaratteri();
  }
  function contaCaratteri() {
    const ta = document.querySelector("#chat-testo"), c = document.querySelector(".chat-conta"); if (!ta || !c) return;
    ta.style.height = "auto"; ta.style.height = Math.min(110, ta.scrollHeight) + "px";
    const n = ta.value.length; c.textContent = n > MAX - 80 ? `${n}/${MAX}` : "";
  }
  function vai(dove) {
    scheda = dove; scelta = false;
    disegnaCorpo(true);
    if (dove !== "private") { carica(dove, false); if (!matchMedia("(pointer: coarse)").matches) setTimeout(() => { const ta = document.querySelector("#chat-testo"); if (ta) ta.focus(); }, 50); }
    else aggiornaConv();
  }
  function clicPannello(e) {
    const t = e.target.closest("button"); if (!t) return;
    if (t.classList.contains("chat-x")) return chiudi();
    if (t.dataset.chatScheda) return vai(t.dataset.chatScheda);
    if (t.dataset.chatApri) return vai(t.dataset.chatApri);
    if (t.dataset.chatNuovo) { scelta = t.dataset.chatNuovo === "1"; return disegnaCorpo(); }
    if (t.dataset.chatManda) return manda();
    if (t.dataset.chatVecchi) return carica(scheda, false, true);
    if (t.dataset.chatCanc) { if (confirmaCanc(t)) cancella(Number(t.dataset.chatCanc)); return; }
    if (t.dataset.chatEmoji) { const ta = document.querySelector("#chat-testo"); if (ta) { const p = ta.selectionStart ?? ta.value.length; ta.value = ta.value.slice(0, p) + t.dataset.chatEmoji + ta.value.slice(p); ta.focus(); contaCaratteri(); } return; }
    if (t.dataset.chatChi) return menuGiocatore(t);
    if (t.dataset.chatSil) { silenzia(t.dataset.chatSil, Number(t.dataset.ore)); t.closest(".chat-menu").remove(); return; }
  }
  // «cancella»: al primo tocco diventa «sicuro?», al secondo cancella (niente finestre che coprono la battaglia)
  function confirmaCanc(t) {
    if (t.dataset.sicuro) return true;
    t.dataset.sicuro = "1"; t.textContent = "sicuro? tocca ancora"; setTimeout(() => { if (t.isConnected) { delete t.dataset.sicuro; t.textContent = "cancella"; } }, 3000);
    return false;
  }
  function menuGiocatore(t) {
    document.querySelectorAll(".chat-menu").forEach(x => x.remove());
    const id = t.dataset.chatChi, nome = t.dataset.chatNome;
    const m = document.createElement("div"); m.className = "chat-menu";
    m.innerHTML = `<button type="button" data-chat-apri="${esc(id)}">💬 Scrivi a ${esc(nome)} in privato</button>
      ${S.admin ? `<button type="button" data-chat-sil="${esc(id)}" data-ore="24">🔇 Silenzia 24 ore</button><button type="button" data-chat-sil="${esc(id)}" data-ore="0">🔊 Togli il silenzio</button>` : ""}`;
    t.closest(".chat-bolla").appendChild(m);
    setTimeout(() => document.addEventListener("click", function via(e) { if (!m.contains(e.target)) { m.remove(); document.removeEventListener("click", via, true); } }, true), 0);
  }

  function apri(dove) {
    if (!attiva()) { mostraAvviso("La chat c'è solo giocando online con l'account."); return; }
    const p = pannello();
    aperta = true; p.hidden = false;
    requestAnimationFrame(() => p.classList.add("su"));
    document.body.classList.add("chat-aperta");
    vai(dove || (scheda && scheda !== "private" ? scheda : PUB));
    disegnaTasto();
  }
  function chiudi() {
    const p = document.querySelector("#chat-pannello"); if (!p) return;
    aperta = false; p.classList.remove("su"); document.body.classList.remove("chat-aperta");
    setTimeout(() => { if (!aperta) p.hidden = true; }, 220);
    document.querySelectorAll(".chat-menu").forEach(x => x.remove());
  }
  // da fuori: «scrivi a questo giocatore» (profilo di un amico, classifica)
  function scriviA(id) { if (!id || id === io()) return apri(PUB); apri(id); }
  const htmlTastoScrivi = r => r && r.id && r.id !== io() && attiva() ? `<button class="btn" data-chat-con="${esc(r.id)}">💬 Scrivi</button>` : "";
  document.addEventListener("click", e => { const t = e.target.closest("[data-chat-con]"); if (t) { e.stopPropagation(); try { chiudiModale(); } catch (x) {} scriviA(t.dataset.chatCon); } }, true);

  return { avvia, apri, chiudi, scriviA, htmlTastoScrivi, disegnaTasto, get aperta() { return aperta; }, get _stato() { return { conv, scheda, n: (msg[scheda] || []).length, canale: !!canaleRT }; } };
})();
