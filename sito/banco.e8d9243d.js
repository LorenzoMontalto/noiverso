// ============================================================
//  30 dic 2026: IL BANCO DI PROVA DEI MAZZI. Quanto vince ogni mazzo e con quali carte, il codice per passare un mazzo a un
//  amico, i mazzi costruiti attorno a un modo di giocare e le ultime partite da rivedere.
//  Le statistiche stanno nel salvataggio (S.zone.st), le partite da rivedere solo su questo dispositivo.
// ============================================================
const Banco = (() => {
  const CHIAVE = "nv-partite", MAX = 10, MODI = { gara: "Classificata", vivo: "Dal vivo", altro: "Le altre partite" };
  const perc = (v, g) => Math.round(v / g * 100), tutto = () => { const s = Zone.stato(); return s.st = s.st || {}; };
  // ---------- statistiche ----------
  // st[mazzo] = { m: { modo: [giocate, vinte] }, c: { carta: [volte giocata, volte vinto] }, u: "VSVVP" gli ultimi 10 }
  const conti = i => { const d = tutto()[i]; if (!d) return null; const g = Object.values(d.m).reduce((t, x) => t + x[0], 0), v = Object.values(d.m).reduce((t, x) => t + x[1], 0); return g ? { g, v, d } : null; };
  const quota = i => { const c = conti(i); return c && c.g >= 3 ? `vince ${perc(c.v, c.g)}%` : ""; };
  const azzera = i => { delete tutto()[i]; };
  function segna(P, ris) {
    const L = P.L || {}; if (P.spetta || Zone.prova || (L.mazzoMio && L.id !== "vivo")) return;   // mazzi non miei: Arena, Enigma, Coppa, prove
    const i = L.id === "gara" ? Zone.GARA : Zone.stato().a, T = tutto(), d = T[i] = T[i] || { m: {}, c: {}, u: "" }, k = L.id === "gara" ? "gara" : L.id === "vivo" ? "vivo" : "altro", v = ris.v === 0 ? 1 : 0, piu = (o, x) => { o[x] = o[x] || [0, 0]; o[x][0]++; o[x][1] += v; };
    piu(d.m, k); ris.giocate.forEach(id => piu(d.c, id)); d.u = (d.u + (v ? "V" : ris.v < 0 ? "P" : "S")).slice(-10); const m = Zone.mazzoMio(i); for (const id in d.c) if (!m.includes(id)) delete d.c[id];
  }
  function apriConti() {
    const i = Zone.stato().a, c = conti(i); if (!c) return apriModale(`<div class="bn"><h2>${Zone.nomeMazzo(i)}: come va</h2><p>Non hai ancora giocato con questo mazzo. Dopo qualche partita qui vedi quanto vince e quali carte ti aiutano di più.</p><div class="azioni centro"><button class="btn oro" data-azione="chiudi">Va bene</button></div></div>`);
    const q = perc(c.v, c.g), carte = Object.entries(c.d.c).filter(([id, x]) => PER_ID[id] && x[0] >= 3).map(([id, [g, v]]) => ({ id, g, p: perc(v, g) })).sort((a, b) => b.p - a.p || b.g - a.g), poche = carte.filter(x => x.g >= 5 && x.p <= q - 15);
    apriModale(`<div class="bn"><h2>${Zone.nomeMazzo(i)}: come va</h2><div class="bn-q"><strong>${q}%</strong><span>di vittorie<br><b>${c.v}</b> su ${c.g} partite</span><span class="bn-u" aria-label="Le ultime partite">${[...c.d.u].map(x => `<i class="${{ V: "si", S: "no", P: "" }[x]}">${x}</i>`).join("")}</span></div>
      <p class="nota">${Object.entries(MODI).filter(([k]) => c.d.m[k]).map(([k, n]) => `${n}: <b>${perc(c.d.m[k][1], c.d.m[k][0])}%</b> su ${c.d.m[k][0]}`).join(" · ")}</p>
      ${carte.length ? `<h3>Quanto vinci quando giochi…</h3><ul class="bn-c">${carte.map(x => `<li><img src="${imgMini(x.id)}" alt=""><b>${esc(PER_ID[x.id].nome)}</b><span class="bn-b"><i style="width:${x.p}%"></i></span><em>${x.p}%</em><small>${x.g} volte</small></li>`).join("")}</ul>` : `<p class="nota">Dopo 3 partite con la stessa carta vedi anche quanto vinci quando la giochi.</p>`}
      ${poche.length ? `<p class="bn-n">Con <b>${esc(PER_ID[poche[poche.length - 1].id].nome)}</b> vinci meno del solito: prova a cambiarla.</p>` : ""}<div class="azioni centro"><button class="btn oro" data-azione="chiudi">Chiudi</button><button class="btn" data-banco="azzera">Riparti da zero</button></div></div>`);
  }
  // ---------- codici ----------
  // ogni carta è 4 segni ricavati dal suo id: così un codice resta buono anche quando arrivano serie nuove
  const SEGNI = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", hash = t => { let h = Zone.semeDi("nv·" + t), o = ""; for (let i = 0; i < 4; i++) { o += SEGNI[h & 31]; h >>>= 5; } return o; };
  let tab = null; const tavola = () => tab = tab || Object.fromEntries(CARTE.map(c => [hash(c.id), c.id]));
  const codice = ids => { const c = ids.map(hash).join(""); return "NV" + c + hash(c)[0]; };
  function leggi(t) { const m = String(t || "").toUpperCase().replace(/\s+/g, "").match(/NV([A-Z2-9]{48})([A-Z2-9])/); if (!m || hash(m[1])[0] !== m[2]) return null; const l = m[1].match(/.{4}/g).map(x => tavola()[x]); return l.every(Boolean) && new Set(l).size === 12 ? l : null; }
  function apriCodice(t = "") {
    const i = Zone.stato().a, m = Zone.mazzoMio(i);
    apriModale(`<div class="bn"><h2>Codice del mazzo</h2>${m.length === 12 ? `<p>Copialo e mandalo a un amico, anche nella chat: lo incolla qui e ha lo stesso mazzo.</p><output class="bn-cod">${codice(m)}</output><div class="azioni centro"><button class="btn oro" data-banco="copia">Copia il codice</button></div>` : `<p>Il codice c'è quando il mazzo ha 12 carte: ora ne ha ${m.length}.</p>`}
      <h3>Hai un codice?</h3><input id="bn-codice" class="fl-cerca" placeholder="Incollalo qui" aria-label="Codice del mazzo" autocomplete="off" autocapitalize="characters" value="${esc(t)}"><div id="bn-letto">${t ? letto(t) : ""}</div><div class="azioni centro"><button class="btn" data-azione="chiudi">Chiudi</button></div></div>`);
  }
  function letto(t) {
    if (!t.trim()) return ""; const l = leggi(t); if (!l) return `<p class="nota">Questo codice non torna. Copialo tutto: comincia con NV ed è lungo 51 segni.</p>`;
    const i = Zone.stato().a, F = i === Zone.GARA ? Gara.formato().ok : null, ho = l.filter(x => S.carte[x] && (!F || F.has(x))), D = Zone.dati();
    return `<div class="zp-volti">${l.slice().sort((a, b) => D[a].c - D[b].c).map(x => `<img class="${ho.includes(x) ? "" : "presta"}" src="${imgMini(x)}" alt="${esc(PER_ID[x].nome)}">`).join("")}</div><p class="nota">${ho.length === 12 ? "Le hai tutte." : `Ne puoi usare ${ho.length} su 12${F ? " (contano anche le serie della settimana)" : ""}: le altre le sostituisco con carte tue che ci stanno bene.`}</p><div class="azioni centro"><button class="btn oro" data-banco="usa-codice">Metti in ${Zone.nomeMazzo(i)}</button></div>`;
  }
  function metti(ids) { const s = Zone.stato(), i = s.a, F = i === Zone.GARA ? Gara.formato().ok : null, da = Zone.mie().filter(x => !F || F.has(x)); s.m[i] = Zone.completa(ids.filter(x => da.includes(x)), da); azzera(i); Zone.allinea(); salva(); chiudiModale(); Zone.ridisegna(); mostraAvviso(`${Zone.nomeMazzo(i)} pronto`); }
  // ---------- mazzi attorno a un'idea ----------
  function apriTemi() {
    const F = Zone.stato().a === Zone.GARA ? Gara.formato().ok : null, mie = Zone.mie().filter(x => !F || F.has(x)), D = Zone.mieiDati;
    apriModale(`<div class="bn"><h2>Che mazzo vuoi?</h2><p>Scegli un'idea: lo costruisco con le tue carte. Prende il posto di quello che c'è ora in ${Zone.nomeMazzo(Zone.stato().a)}.</p><ul class="bn-t">${ZONE_STILI.map(T => { const re = new RegExp(T.re), pa = new RegExp(T.paga), a = mie.filter(x => re.test(D(x).a) || T.grosse && D(x).c >= T.grosse), p = a.filter(x => pa.test(D(x).a)).length; return `<li><button data-banco="tema" data-k="${T.id}"><b>${esc(T.nome)}</b><span>${esc(T.come)}</span><small>${p >= 4 && a.length >= 10 ? "Hai le carte giuste" : p >= 2 ? "Ti manca qualche carta importante" : "Hai poche carte adatte"}</small></button></li>`; }).join("")}</ul><div class="azioni centro"><button class="btn" data-azione="chiudi">Lascia com'è</button></div></div>`);
  }
  function tema(k) { const T = ZONE_STILI.find(x => x.id === k), s = Zone.stato(), F = s.a === Zone.GARA ? Gara.formato().ok : null; metti(Zone.mazzoTema(T, Zone.mie().filter(x => !F || F.has(x)), Math.random, Zone.mioBonus)); }
  // ---------- rivedere le partite ----------
  // Il motore dà sempre lo stesso risultato con gli stessi mazzi, seme e mosse: basta tenere quelli (circa 3 KB a partita)
  const firma = () => Zone.semeDi(JSON.stringify(ZONE_CARTE) + ZM.VERSIONE), partite = () => { try { return JSON.parse(localStorage.getItem(CHIAVE) || "[]"); } catch (e) { return []; } };
  function registra(P, ris, foto) {
    segna(P, ris); if (P.spetta || !foto) return; const l = partite(), L = P.L || {};
    l.unshift({ q: Date.now(), u: Archivio.uid || "", f: firma(), dove: L.id === "gara" ? "Classificata" : L.id === "coppa" ? "Coppa" : L.id === "enigma" ? "Enigma" : L.id === "vivo" ? "Dal vivo" : L.storia ? "Storia" : L.arena ? "Arena" : P.sotto, z: ris.zone, foto: Object.assign(foto, { messe: [], varianti: foto.varianti || null }) });
    let n = MAX; for (;;) { try { localStorage.setItem(CHIAVE, JSON.stringify(l.slice(0, n))); return; } catch (e) { if (--n < 1) return; } }
  }
  const quando = q => { const g = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(q).setHours(0, 0, 0, 0)) / 864e5), o = new Date(q).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" }); return g < 1 ? `oggi, ${o}` : g < 2 ? `ieri, ${o}` : new Date(q).toLocaleDateString("it-IT", { day: "numeric", month: "long" }); };
  const mieP = () => partite().filter(x => x.u === (Archivio.uid || ""));
  function apriPartite() {
    const l = mieP(), f = firma();
    apriModale(`<div class="bn"><h2>Le ultime partite</h2>${l.length ? `<ul class="bn-p">${l.map((x, i) => { const v = (x.foto.fine || {}).v; return `<li class="${v === 0 ? "si" : v === 1 ? "no" : ""}"><img src="${imgMini(PER_ID[x.foto.volto] ? x.foto.volto : x.foto.ne[0])}" alt=""><span><b>${v === 0 ? "Vinta" : v === 1 ? "Persa" : "Pari"} contro ${esc(String(x.foto.nomeNe))}</b><small>${esc(String(x.dove))} · ${quando(x.q)}</small></span>${x.f === f ? `<button class="btn piccolo" data-banco="rivedi" data-i="${i}">Rivedi</button>` : `<small>Le carte sono cambiate</small>`}</li>`; }).join("")}</ul>` : `<p>Qui trovi le ultime ${MAX} partite che giochi, da rivedere mossa per mossa.</p>`}<div class="azioni centro"><button class="btn oro" data-azione="chiudi">Chiudi</button></div></div>`);
  }
  let vedo = null;
  function rivedi(i) {
    const x = mieP()[i]; if (!x) return; if (x.f !== firma()) { mostraAvviso("Da allora le carte sono cambiate: questa partita non si può più rivedere."); return; }
    chiudiModale(); if (Zone.attiva) { if (Zone.fase !== "finita") return; if (B) esciBattaglia(); else Zone.chiudi(); }
    const f = x.foto; if (![...f.mio, ...f.ne].every(q => PER_ID[q])) return; vedo = { i, da: vista }; schermoIntero(true); $("#app").classList.add("in-battaglia");
    Zone.parti({ mio: f.mio, ne: f.ne, seme: f.seme, bonus: f.bonus, campi: f.campi || undefined, regole: f.regole || null, ordine: f.ordine || undefined, varianti: f.varianti || null, livelli: f.livelli || null, aspetto: (f.aspetto || []).map(Zone.aspPulito), retro: f.retro, arredi: [0, 1].map(l => Arredi.pulisci((f.arredi || [])[l])), nome: f.nomeNe, sotto: f.sotto, volto: f.volto, posta: f.conPosta,
      spetta: { pid: f.pid, nome: S.profilo && S.profilo.nome || "Tu", avatar: S.profilo && PER_ID[S.profilo.avatar] ? S.profilo.avatar : f.mio[0], avatar2: f.avatarNe, sottoIo: "Replay", vivo: false, replay: true, poste: f.poste || [], storico: [] } });
    f.storico.forEach((m, t) => Zone.arriva({ pid: f.pid, t: t + 1, mosse: m })); Zone.arriva({ pid: f.pid, fine: f.fine });
  }
  function esci() { Zone.chiudi(); document.body.classList.remove("in-battaglia"); $("#app").classList.remove("in-battaglia"); schermoIntero(false); vedo = null; disegna(); }

  document.addEventListener("click", async e => {
    const b = e.target.closest("[data-banco]"); if (!b) return;
    switch (b.dataset.banco) {
      case "conti": apriConti(); break; case "codice": apriCodice(b.dataset.k || ""); break; case "temi": apriTemi(); break; case "tema": tema(b.dataset.k); break; case "partite": apriPartite(); break; case "rivedi": rivedi(+b.dataset.i); break;
      case "ancora": { const i = vedo ? vedo.i : 0; esci(); setTimeout(() => rivedi(i), 60); break; }
      case "azzera": azzera(Zone.stato().a); salva(); chiudiModale(); Zone.ridisegna(); break;
      case "copia": { const t = codice(Zone.mazzoMio(Zone.stato().a)); try { await navigator.clipboard.writeText(t); mostraAvviso("Codice copiato"); } catch (x) { const o = document.querySelector(".bn-cod"); getSelection().selectAllChildren(o); mostraAvviso("Tieni premuto sul codice per copiarlo"); } break; }
      case "usa-codice": { const l = leggi($("#bn-codice").value); if (l) metti(l); break; }
      case "da-chat": { const l = leggi(b.dataset.k); if (!l) break; if (Zone.attiva) { mostraAvviso("Finisci la partita, poi riapri il messaggio."); break; } Chat.chiudi(); const s = Zone.stato(); if (s.a === Zone.GARA) s.a = s.pa || 0; apriCodice(b.dataset.k); break; }
    }
  });
  document.addEventListener("input", e => { if (e.target.id === "bn-codice") $("#bn-letto").innerHTML = letto(e.target.value); });
  return { quota, conti, azzera, registra, codice, leggi, partite: mieP, rivedi, esci, apriConti, apriTemi, apriCodice, apriPartite, get rivedo() { return !!vedo; } };
})();
