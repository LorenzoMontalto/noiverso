/* Noidoku: schermate, tocco, aiuti, salvataggi */
{
  const $ = i => document.getElementById(i), M = window.Motore, F = window.Fabbrica, R = window.RETE, L = window.LIVELLI, V = window.VOLTI, D = V.dati, faccia = V.faccia;
  document.body.insertAdjacentHTML("afterbegin", V.deposito);
  const NOVE = ["pelado", "tigre", "fiesta", "lobo", "bruja", "ombra", "chapo", "rojo", "reina"];
  const QUARTIERI = [["Il mercato", "Saracinesche abbassate, un solo lampione acceso."], ["Il porto", "Container, gru e qualcuno che salta nel buio."], ["La pista", "La musica non si ferma finché non lo dice lui."], ["Lo scalo", "Binari vuoti. Il branco è già in giro."], ["Gli specchi", "Qualche casella resta sempre al buio."], ["I tetti", "Chi cammina lassù non fa rumore."], ["La banca", "Ogni posto ha un prezzo."], ["Il ring", "Si combatte con l'orologio addosso."], ["L'attico", "In cima c'è solo lei."]];
  const SPECIALI = { muri: ["Muri", "Sui mattoni non può stare nessuno."], buio: ["Al buio", "Le caselle spente nascondono il quartiere. Si accendono quando piazzi qualcuno nella stessa riga, nella stessa colonna o accanto."], tempo: ["Contro il tempo", "Finisci prima che scada il tempo."], vita: ["Una vita sola", "Al primo errore ricominci."] };

  /* ---------- salvataggi ---------- */
  const VUOTO = { v: 1, stelle: {}, tempi: {}, giorni: {}, liberi: 0, opz: { autoX: true, suoni: true, vibra: true, simboli: false }, visto: false, corrente: null, quando: 0, inf: { livello: 1, tent: 1, punti: 0, giorno: "", oggi: 0, coda: [], volto: "rojo", chi: "" } };
  let S = JSON.parse(JSON.stringify(VUOTO)), salvaRemoto = null, ST = null;   // ST: la mia situazione secondo il server
  try { const t = JSON.parse(localStorage.getItem("noidoku-v1")); if (t && t.v === 1) S = { ...S, ...t, opz: { ...S.opz, ...t.opz }, inf: { ...S.inf, ...t.inf } }; } catch (e) {}
  const salva = () => { S.quando = Date.now(); try { localStorage.setItem("noidoku-v1", JSON.stringify(S)); } catch (e) {} salvaRemoto && salvaRemoto(); };
  const unisci = t => { // si tiene sempre il risultato migliore dei due dispositivi
    for (const k in t.stelle || {}) S.stelle[k] = Math.max(S.stelle[k] || 0, t.stelle[k]); for (const k in t.tempi || {}) S.tempi[k] = Math.min(S.tempi[k] || 1e9, t.tempi[k]);
    for (const k in t.giorni || {}) if (!S.giorni[k] || S.giorni[k].s < t.giorni[k].s) S.giorni[k] = t.giorni[k]; S.liberi = Math.max(S.liberi, t.liberi || 0); S.visto = S.visto || !!t.visto; if (t.inf && !ST && t.inf.livello > S.inf.livello) S.inf = { ...S.inf, ...t.inf, coda: S.inf.coda };
  };

  /* ---------- suoni ---------- */
  let ac = null;
  const nota = (f, t = .08, q = 0, tipo = "triangle", v = .12, f2) => { if (!S.opz.suoni) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), a = ac.currentTime + q; o.type = tipo; o.frequency.setValueAtTime(f, a); f2 && o.frequency.exponentialRampToValueAtTime(f2, a + t); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(v, a + .006); g.gain.exponentialRampToValueAtTime(.0008, a + t); o.connect(g).connect(ac.destination); o.start(a); o.stop(a + t + .02); } catch (e) {} };
  const SCALA = [262, 311, 349, 392, 466, 523, 622, 698, 784, 932];
  const mille = n => Math.round(n).toLocaleString("it-IT").replace(/^(\d)(\d{3})$/, "$1.$2"), volte = x => "×" + String(x).replace(".", ",");
  const suono = { x: () => nota(210, .05, 0, "square", .035, 150), via: () => nota(160, .05, 0, "square", .03, 210), piazza: k => { nota(SCALA[k], .22); nota(SCALA[k] * 1.5, .3, .06, "triangle", .08); }, no: () => { nota(150, .3, 0, "sawtooth", .12, 60); nota(95, .35, .03, "square", .08, 45); }, vinto: () => [0, 2, 3, 5, 7, 9].forEach((k, i) => nota(SCALA[k], .34, i * .085, "triangle", .13)), perso: () => [392, 349, 311, 233].forEach((f, i) => nota(f, .3, i * .16, "sawtooth", .07)), luce: () => nota(700, .25, .1, "sine", .06, 1400) };
  const vibra = p => { if (S.opz.vibra && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };

  /* ---------- utilita' ---------- */
  const oggi = () => { const d = new Date(); return chiave(d); }, chiave = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, data = k => { const [a, m, g] = k.split("-").map(Number); return new Date(a, m - 1, g); };
  const giorni = k => { const d = data(k); return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 0, 1)) / 864e5); };
  const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`, elenco = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " e " + a[a.length - 1];
  let tn; const avviso = t => { $("nota").textContent = t; $("nota").classList.add("on"); clearTimeout(tn); tn = setTimeout(() => $("nota").classList.remove("on"), 2200); };
  const STELLA = p => `<svg viewBox="0 0 24 24"><path d="M12 2.500l2.900 6.200 6.700.8-5 4.600 1.400 6.700-6-3.400-6 3.400 1.400-6.700-5-4.600 6.700-.8z" fill="${p ? "#f2c14e" : "#3a2c36"}" stroke="#1b1014" stroke-width="1.400" stroke-linejoin="round"/></svg>`;
  const vista = i => { document.querySelectorAll(".vista").forEach(v => v.classList.toggle("on", v.id === i)); if (i !== "partita") { chiudiCorvo(); ferma(); } i === "casa" && casa(); i === "storia" && storia(); i === "gara" && gara(); copri(); };
  const foglio = (h, classe = "") => { $("foglio").className = classe; $("foglio").innerHTML = h; $("velo").classList.add("on"); $("foglio").scrollTop = 0; copri(); }, chiudi = () => { $("velo").classList.remove("on"); copri(); };
  function copri() { $("tavolo").classList.toggle("coperto", !!(G && !G.fine && G.modo === "inf" && $("velo").classList.contains("on"))); }   // il tempo e' fermo: niente sbirciate
  let G = null, puoChiudere = true; $("velo").onclick = e => { if (e.target === $("velo") && puoChiudere) chiudi(); };

  /* ---------- casa ---------- */
  const prossimo = () => { for (let q = 0; q < 9; q++) for (let i = 0; i < 10; i++) if (!S.stelle[q + "-" + i]) return [q, i]; return null; };
  const aperto = (q, i) => { const p = prossimo(); return !p || q * 10 + i <= p[0] * 10 + p[1]; };
  const serie = () => { let k = 0; const d = new Date(); if (!S.giorni[chiave(d)]) d.setDate(d.getDate() - 1); while (S.giorni[chiave(d)]) { k++; d.setDate(d.getDate() - 1); } return k; };
  $("nove").innerHTML = NOVE.map(i => `<div style="background:${D[i].colore}">${faccia(i)}</div>`).join("");
  { let h = "", r = 7; const k = () => (r = r * 16807 % 2147483647) / 2147483647; for (const [y, c, f] of [[330, "#3a1024", 0], [420, "#230b18", 1]]) for (let x = -20; x < 420;) { const w = 36 + k() * 46, a = y + k() * 110; h += `<rect x="${x}" y="${a}" width="${w}" height="${800 - a}" fill="${c}"/>`; if (f) for (let j = 0; j < 9; j++) k() > .55 && (h += `<rect x="${x + 7 + k() * (w - 20)}" y="${a + 14 + j * 24}" width="7" height="10" fill="${k() > .3 ? "#ffb14e" : "#ff5a68"}" opacity=".75"/>`); x += w + 2; } $("palazzi").innerHTML = h; }
  const oggiMiei = () => ST && ST.giorno === oggi() ? ST.oggi + inAttesa() : S.inf.giorno === oggi() ? S.inf.oggi : 0, inAttesa = () => S.inf.coda.reduce((a, r) => a + F.punti(r), 0);
  function casa() {
    const c = S.corrente, i = S.inf, s = F.speciale(i.livello); $("gioca-t").textContent = `Livello ${i.livello}`; $("gioca-s").textContent = c && c.modo === "inf" && c.t ? "Riprendi da dove eri" : s ? `Speciale: ${SPECIALI[s][0].toLowerCase()}` : `${F.lato(i.livello)}×${F.lato(i.livello)}`;
    $("gara-v").innerHTML = faccia(i.volto); const p = oggiMiei(); let t, d; if (ST && ST.posizione) { t = `${ST.posizione}º su ${ST.giocatori}, oggi`; d = ST.sopra ? `${mille(p)} punti. ${ST.sopra.nome} è a ${mille(Math.max(0, ST.sopra.punti - p))}` : `${mille(p)} punti: stai davanti a tutti`; } else if (ST) { t = "Classifica di oggi"; d = ST.sopra ? "Supera un livello per entrare" : "Ancora nessuno: puoi essere il primo"; } else { t = p ? `${mille(p)} punti oggi` : "Classifica di oggi"; d = R.attiva ? "Entra e sfida gli amici" : "Riparte ogni giorno a mezzanotte"; } $("gara-t").innerHTML = "<b></b><small></small>"; $("gara-t").children[0].textContent = t; $("gara-t").children[1].textContent = d;
    prepara(i.livello, i.tent);
  }
  const titolo = g => g.modo === "inf" ? `Livello ${g.L}` : g.modo === "storia" ? `${QUARTIERI[g.q][0]}, livello ${g.i + 1}` : g.modo === "giorno" ? `Colpo del ${data(g.data).getDate()}/${data(g.data).getMonth() + 1}` : `Giro libero ${g.n}×${g.n}`;

  /* ---------- livelli infiniti: li prepara un lavoratore, il prossimo e' gia' pronto mentre giochi ---------- */
  const pronti = new Map(); let lav = null, idl = 0; const attese = {}; if (!S.inf.chi) S.inf.chi = Math.random().toString(36).slice(2, 10);
  try { lav = new Worker("lavoratore.f5f34ff1.js"); lav.onmessage = e => { const a = attese[e.data.id]; delete attese[e.data.id]; a && (e.data.testo ? a.ok(e.data.testo) : a.no()); }; lav.onerror = () => { lav = null; for (const k in attese) { attese[k].no(); delete attese[k]; } }; } catch (e) { lav = null; }
  function prepara(liv, tent) { const k = liv + "|" + tent; if (!pronti.has(k)) { const chi = S.inf.chi + "|" + tent, qui = () => M.scrivi(F.infinito(liv, chi)); pronti.set(k, lav ? new Promise((ok, no) => { const id = ++idl; attese[id] = { ok, no }; lav.postMessage({ id, L: liv, chi }); setTimeout(no, 12000); }).catch(qui) : new Promise(ok => setTimeout(() => ok(qui()), 60))); } return pronti.get(k); }
  async function gioca() { const c = S.corrente, i = S.inf; if (c && c.modo === "inf" && c.L === i.livello) return inizia(c, true); let lento = setTimeout(() => avviso("Preparo il quartiere…"), 250); const { livello, tent } = i, testo = await prepara(livello, tent); clearTimeout(lento); $("nota").classList.remove("on"); inizia({ modo: "inf", L: livello, tent, testo, corvo: 0, diavolo: 0 }); prepara(livello + 1, 1); }

  /* ---------- quartieri ---------- */
  function storia() {
    const p = prossimo(); $("tot-stelle").textContent = Object.values(S.stelle).reduce((a, b) => a + b, 0) + " / 270 ★";
    $("lista-q").innerHTML = QUARTIERI.map(([n, d], q) => { const b = D[NOVE[q]], ok = aperto(q, 0), preso = S.stelle[q + "-9"]; return `<article class="q${ok ? "" : " chiuso"}" style="--c:${b.colore}" id="q${q}"><div class="cima">${faccia(NOVE[q])}<div><h3>${n}</h3><p>${preso ? b.nome + " è con te." : ok ? d : "Finisci il quartiere prima."}</p></div></div><div class="livelli">${L.storia[q].map((x, i) => { const s = S.stelle[q + "-" + i] || 0; return `<button class="lv${s ? " fatto" : ""}${p && p[0] === q && p[1] === i ? " ora" : ""}${x[1] ? " sp" : ""}" data-q="${q}" data-i="${i}" ${aperto(q, i) ? "" : "disabled"} aria-label="Livello ${i + 1}${x[1] ? ", " + SPECIALI[x[1]][0] : ""}, ${s} stelle">${i + 1}<span class="st">${"★".repeat(s)}</span></button>`; }).join("")}</div></article>`; }).join("");
    if (p) requestAnimationFrame(() => { const e = $("q" + p[0]); e && ($("lista-q").scrollTop = e.offsetTop - $("lista-q").offsetTop - 10); });
  }
  $("lista-q").onclick = e => { const b = e.target.closest(".lv"); if (b && !b.disabled) inizia({ modo: "storia", q: +b.dataset.q, i: +b.dataset.i }); };

  /* ---------- partita ---------- */
  let sc = null, chi = [], celle = [], orologio = 0, mano = "x", suggerito = null;
  const nuova = r => ({ ...r, messi: [], x: [], no: [], err: 0, aiuti: 0, t: 0, passi: [] });
  function schema(g) {
    if (g.modo === "inf") return { ...M.leggi(g.testo), speciale: F.speciale(g.L) };
    if (g.modo === "storia") { const [t, s] = L.storia[g.q][g.i]; return { ...M.leggi(t), speciale: s }; }
    if (g.modo === "giorno") { const k = ((giorni(g.data) % 420) + 420) % 420; return M.gira(M.leggi(L.giorni[k]), giorni(g.data) % 8 & 7); }
    return M.gira(M.leggi(L.liberi[g.n][g.k]), g.g);
  }
  function inizia(r, riprendi) {
    chiudi(); chiudiCorvo(); G = riprendi ? r : nuova(r); sc = schema(G); const n = sc.n; const inf = G.modo === "inf"; sc.limite = sc.speciale === "tempo" ? inf ? Math.round(F.TEMPI[n][1] * .85 / 10) * 10 : Math.round((50 + M.risolvi(sc).peso * 5) / 10) * 10 : 0; sc.vite = sc.speciale === "vita" ? 1 : 3;
    // i colori: il capo del quartiere c'e' sempre, gli altri cambiano da un livello all'altro
    const base = inf ? G.L % 9 : G.modo === "storia" ? G.q : 0, seme = inf ? G.L : G.modo === "storia" ? G.i : G.modo === "giorno" ? giorni(G.data) : G.k, altri = NOVE.filter((_, k) => k !== base); const gir = altri.map((_, k) => altri[(k + seme * 3) % 8]); chi = [NOVE[base], ...gir].slice(0, n); const sp = seme % n; chi = [...chi.slice(sp), ...chi.slice(0, sp)];
    $("partita").classList.toggle("inf", inf); vista("partita"); S.corrente = G; salva(); mano = "x"; attrezzo();
    $("p-titolo").textContent = titolo(G); $("p-sotto").textContent = sc.speciale ? SPECIALI[sc.speciale][0] : `${n} personaggi, ${n}×${n}`;
    $("a-faccia").innerHTML = faccia(chi[0]); $("banda").innerHTML = chi.map((c, k) => `<span style="--c:${D[c].colore}" data-k="${k}" title="${D[c].nome}">${faccia(c)}</span>`).join("");
    const t = $("tavolo"); t.className = ""; t.style.gridTemplateColumns = t.style.gridTemplateRows = `repeat(${n}, minmax(0, 1fr))`; t.innerHTML = sc.z.map((_, i) => `<div class="c" role="gridcell" data-c="${i}" style="--r:${i / n | 0}"></div>`).join(""); celle = [...t.children]; celle[0].tabIndex = 0;
    disegna(); ferma(); vecchioT = 0; orologio = setInterval(scatta, 1000); mostraTempo();
    if (!S.visto) { S.visto = true; salva(); regole(true); } else if (sc.speciale && !riprendi) { const [a, b] = SPECIALI[sc.speciale]; corvo(NOVE[base], `${a}. ${b}${sc.limite ? ` Hai ${mmss(sc.limite)}.` : ""}`, [["Andiamo", "si", chiudiCorvo]]); }
    else if (gratis() && !riprendi) primo();
  }
  const primo = () => corvo("cuervo", "Primo giro: se ti blocchi toccami, ti spiego la prossima mossa. In questo livello è gratis.", [["Ho capito", "si", chiudiCorvo]]);
  const ferma = () => { clearInterval(orologio); orologio = 0; };
  const fermo = () => $("velo").classList.contains("on") || document.hidden;
  function scatta() { if (!G || fermo()) return; G.t++; mostraTempo(); if (G.t % 5 === 0) salva(); if (sc.limite && G.t >= sc.limite) perso("Tempo scaduto"); }
  function mostraTempo() { const r = sc.limite ? sc.limite - G.t : G.t; $("tempo").textContent = mmss(Math.max(0, r)); $("tempo").classList.toggle("poco", !!sc.limite && r <= 20); if (G.modo === "inf") conto(); }
  let vecchioT = 0; const esito = () => ({ L: G.L, err: G.err, tent: G.tent, t: Math.max(G.t, sc.n), corvo: G.corvo, diavolo: G.diavolo });
  function conto() { const r = esito(), mt = F.perTempo(sc.n, G.t), [a, b] = F.TEMPI[sc.n], au = F.perAiuti(G.corvo, G.diavolo); $("c-base").textContent = mille(F.base(G.L) * au / 100); $("c-vite").textContent = volte(F.perVite(G.err, G.tent)); const e = $("c-tempo"); e.textContent = volte(mt); if (vecchioT && Math.ceil(mt) < Math.ceil(vecchioT)) { e.classList.remove("giu1"); void e.offsetWidth; e.classList.add("giu1"); } vecchioT = mt; $("c-tot").textContent = mille(F.punti(r)); $("c-barra").style.transform = `scaleX(${Math.max(0, Math.min(1, 1 - (G.t - a) / (b - a)))})`; }

  function disegna() {
    const n = sc.n, sp = M.spente(sc, G.messi), X = new Set(G.x), P = new Set(G.messi), N = new Set(G.no), zona = c => sp.has(c) ? -2 : sc.z[c];
    celle.forEach((e, c) => {
      const r = c / n | 0, k = c % n, z = zona(c), b = (o, ok) => ok && zona(o) === z ? "1px" : ok ? "2.5px" : "0";
      e.style.borderWidth = `${b(c - n, r > 0)} ${b(c + 1, k < n - 1)} ${b(c + n, r < n - 1)} ${b(c - 1, k > 0)}`; const col = (o, ok) => ok && zona(o) === z ? "#1b101430" : "#1b1014"; e.style.borderColor = `${col(c - n, r > 0)} ${col(c + 1, k < n - 1)} ${col(c + n, r < n - 1)} ${col(c - 1, k > 0)}`;
      const eraBuia = e.classList.contains("buia"); e.className = "c" + (z === -1 ? " muro" : "") + (z === -2 ? " buia" : "") + (X.has(c) ? " x" : "") + (N.has(c) ? " no" : ""); if (eraBuia && z !== -2) suono.luce();
      if (z >= 0) e.style.setProperty("--k", D[chi[z]].colore); else e.style.removeProperty("--k");
      const h = P.has(c) ? "p" : z === -2 ? "b" : S.opz.simboli && z >= 0 ? "s" : ""; if (e.dataset.h !== h + z) { e.dataset.h = h + z; e.innerHTML = h === "p" ? faccia(chi[sc.z[c]]) : h === "b" ? "<i>?</i>" : h === "s" ? `<em>${D[chi[z]].nome.split(" ")[1].slice(0, 2)}</em>` : ""; }
      e.setAttribute("aria-label", `Riga ${r + 1}, colonna ${k + 1}, ${z === -1 ? "muro" : z === -2 ? "al buio" : D[chi[z]].nome}${P.has(c) ? ", piazzato" : X.has(c) ? ", esclusa" : ""}`);
    });
    const f = new Set(G.messi.map(m => sc.z[m])); [...$("banda").children].forEach((e, k) => e.classList.toggle("trovato", f.has(k)));
    $("vite").innerHTML = Array.from({ length: sc.vite }, (_, k) => `<svg class="${k >= sc.vite - G.err ? "persa" : ""}" viewBox="0 0 24 24"><path d="M12 21C5 15.500 2.500 12 2.500 8.300 2.500 5.400 4.700 3.500 7.200 3.500c2 0 3.700 1.100 4.800 3 1.100-1.900 2.800-3 4.800-3 2.500 0 4.700 1.900 4.700 4.800C21.500 12 19 15.500 12 21z" fill="#ff2e46" stroke="#1b1014" stroke-width="1.600"/></svg>`).join(""); $("vite").setAttribute("aria-label", `Vite: ${sc.vite - G.err}`); if (G.modo === "inf") conto();
  }
  const ricorda = () => { G.passi.push(G.x.slice()); if (G.passi.length > 60) G.passi.shift(); };
  const libera = c => sc.z[c] >= 0 && !G.messi.includes(c) && !G.no.includes(c);
  function metteX(c, si) { if (!libera(c)) return false; const h = G.x.includes(c); if (h === si) return false; if (si) G.x.push(c); else G.x.splice(G.x.indexOf(c), 1); return true; }
  function piazza(c, dono) {
    if (!libera(c) || G.fine) return; const r = c / sc.n | 0;
    if (sc.s[r] !== c % sc.n) { G.err++; G.x = G.x.filter(v => v !== c); G.no.push(c); suono.no(); vibra([60, 40, 90]); $("tavolo").classList.remove("scossa"); void $("tavolo").offsetWidth; $("tavolo").classList.add("scossa"); disegna(); salva(); if (G.err >= sc.vite) setTimeout(() => perso("Ti hanno preso"), 500); return; }
    G.messi.push(c); G.x = G.x.filter(v => v !== c); if (S.opz.autoX) { const g = new Set([...G.x, ...G.no, ...G.messi]); for (const e of M.escluse(sc, G.messi)) if (sc.z[e] >= 0 && !g.has(e)) G.x.push(e); }
    G.passi = []; suono.piazza(G.messi.length - 1); vibra(18); disegna(); salva(); if (G.messi.length === sc.n) vinto();
  }

  /* ---------- tocco: uno = X, due = piazza, trascina = tante X ---------- */
  const t = $("tavolo"); let giu = null, ultimo = { c: -1, t: 0 }, lungo = 0;
  const sotto = e => { const q = t.getBoundingClientRect(), b = 5, w = (q.width - 2 * b) / sc.n, k = Math.floor((e.clientX - q.left - b) / w), r = Math.floor((e.clientY - q.top - b) / w); return k < 0 || r < 0 || k >= sc.n || r >= sc.n ? -1 : r * sc.n + k; };
  t.addEventListener("pointerdown", e => { if (G.fine || (e.button && e.button > 0) || giu) return; e.preventDefault(); if (suggerito) chiudiCorvo(); const c = sotto(e); if (c < 0) return; try { t.setPointerCapture(e.pointerId); } catch (x) {} giu = { c, id: e.pointerId, mosso: false, si: !G.x.includes(c), fatto: false }; clearTimeout(lungo); lungo = setTimeout(() => { if (giu && !giu.mosso) { giu.fatto = true; ultimo = { c: -1, t: 0 }; piazza(giu.c); } }, 480); });
  t.addEventListener("pointermove", e => { if (!giu || giu.id !== e.pointerId || giu.fatto) return; const ev = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; for (const q of ev.length ? ev : [e]) { const c = sotto(q); if (c < 0 || (c === giu.c && !giu.mosso)) continue; if (!giu.mosso) { giu.mosso = true; clearTimeout(lungo); ricorda(); metteX(giu.c, giu.si) && suono.x(); disegna(); } if (metteX(c, giu.si)) { giu.si ? suono.x() : suono.via(); disegna(); } } });
  const su = e => { if (!giu || giu.id !== e.pointerId) return; const g = giu; giu = null; clearTimeout(lungo); if (g.fatto) return; if (g.mosso) { salva(); return; } if (e.type === "pointercancel") return; tocca(g.c); };
  t.addEventListener("pointerup", su); t.addEventListener("pointercancel", su); t.addEventListener("contextmenu", e => e.preventDefault());
  function tocca(c) {
    if (!libera(c)) return; if (mano === "f") { piazza(c); return; } const ora = performance.now();
    if (ultimo.c === c && ora - ultimo.t < 420) { ultimo = { c: -1, t: 0 }; piazza(c); return; }
    ricorda(); const h = G.x.includes(c); metteX(c, !h); h ? suono.via() : suono.x(); vibra(6); ultimo = { c, t: ora }; disegna(); salva();
  }
  t.addEventListener("keydown", e => { const c = celle.indexOf(document.activeElement); if (c < 0) return; const n = sc.n, m = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -n, ArrowDown: n }[e.key]; if (m) { const d = c + m; if (d >= 0 && d < n * n) { celle[c].tabIndex = -1; celle[d].tabIndex = 0; celle[d].focus(); } e.preventDefault(); } else if (e.key === "Enter") { piazza(c); e.preventDefault(); } else if (e.key === " " || e.key === "x") { ricorda(); metteX(c, !G.x.includes(c)); disegna(); e.preventDefault(); } });
  const attrezzo = () => { $("a-x").setAttribute("aria-pressed", mano === "x"); $("a-f").setAttribute("aria-pressed", mano === "f"); };
  $("a-x").onclick = () => { mano = "x"; attrezzo(); }; $("a-f").onclick = () => { mano = "f"; attrezzo(); };
  $("annulla").onclick = () => { if (!G.passi.length) return avviso("Niente da annullare"); G.x = G.passi.pop().filter(libera); suono.via(); disegna(); salva(); };
  $("pulisci").onclick = () => { if (!G.x.length) return avviso("Non ci sono X da togliere"); ricorda(); const e = S.opz.autoX ? M.escluse(sc, G.messi) : new Set(); G.x = G.messi.length ? G.x.filter(c => e.has(c)) : []; suono.via(); disegna(); salva(); };

  /* ---------- aiuti ---------- */
  $("h-corvo").innerHTML = faccia("cuervo") + "Spiega"; $("h-diavolo").innerHTML = faccia("diablo") + "Rivela"; $("corvo-f").innerHTML = "";
  function corvo(chi_, testo, tasti) { $("corvo-f").innerHTML = faccia(chi_); $("corvo-t").textContent = testo; $("corvo-b").innerHTML = tasti.map(([a, k], i) => `<button class="${k}" data-i="${i}" ${tasti.length < 2 ? 'style="grid-column:1/-1"' : ""}>${a}</button>`).join(""); [...$("corvo-b").children].forEach((b, i) => b.onclick = tasti[i][2]); $("corvo").classList.add("on"); }
  function chiudiCorvo() { $("corvo").classList.remove("on"); celle.forEach(e => e.classList.remove("luce", "via")); suggerito = null; }
  const gratis = () => (G.modo === "storia" && !G.q && !G.i) || (G.modo === "inf" && G.L === 1);
  const linee = (q, l) => { const r = q === "righe", a = l.map(i => i + 1).sort((x, y) => x - y); return a.length === 1 ? `nella ${r ? "riga" : "colonna"} ${a[0]}` : `nelle ${r ? "righe" : "colonne"} ${elenco(a)}`; };
  function spiega(p) {
    const nomi = (p.zone || []).map(z => D[chi[z]].nome), chiE = elenco(nomi), u = p.unita, dove = u && (u.t === "zona" ? D[chi[u.i]].nome : `la ${u.t} ${u.i + 1}`);
    if (p.tipo === "unica") return u.t === "zona" ? `Per ${dove} è rimasta una sola casella possibile. È quella.` : `Nella ${u.t} ${u.i + 1} è rimasta una sola casella possibile. Qualcuno deve stare lì.`;
    if (p.tipo === "blocca") return `Se piazzi qualcuno dove vedi la X rossa, per ${dove} non resta più nessun posto. Quindi lì non ci può stare nessuno.`;
    if (p.tipo === "zone-linee") return nomi.length === 1 ? `${chiE} può stare solo ${linee(p.quale, p.linee)}. Di posti lì ce n'è uno, ed è il suo: le altre caselle si escludono.` : `${chiE} possono stare solo ${linee(p.quale, p.linee)}. Quei posti sono tutti loro: gli altri si escludono.`;
    return nomi.length === 1 ? `${linee(p.quale, p.linee).replace(/^n/, "N")} le caselle libere sono tutte di ${chiE}. Deve stare lì, quindi le sue altre caselle si escludono.` : `${linee(p.quale, p.linee).replace(/^n/, "N")} le caselle libere sono solo di ${chiE}. Devono stare lì, quindi le loro altre caselle si escludono.`;
  }
  function pensa() {
    const sbagliate = G.x.filter(c => sc.s[c / sc.n | 0] === c % sc.n); if (sbagliate.length) return { errore: sbagliate[0] };
    const e = M.escluse(sc, G.messi), vive = new Set(sc.z.map((_, i) => i).filter(i => !e.has(i) && !G.no.includes(i) && !G.x.includes(i)));
    return M.passo(sc, vive, G.messi);
  }
  $("h-corvo").onclick = () => {
    if (G.fine) return; const p = pensa(); if (!p) return corvo("cuervo", "Togli qualche X e riguardiamo insieme.", [["Va bene", "si", chiudiCorvo]]); if (!gratis()) { G.aiuti += 1; if (G.modo === "inf") { G.corvo++; conto(); } } salva(); chiudiCorvo(); suggerito = p;
    if (p.errore != null) { celle[p.errore].classList.add("luce"); return corvo("cuervo", "Questa X è di troppo: lì ci può stare qualcuno.", [["La tolgo io", "", chiudiCorvo], ["Toglila", "si", () => { ricorda(); metteX(p.errore, false); chiudiCorvo(); disegna(); salva(); }]]); }
    p.celle.forEach(c => celle[c].classList.add("luce")); (p.togli || []).forEach(c => celle[c].classList.add("via"));
    corvo("cuervo", spiega(p), [["Ci penso io", "", chiudiCorvo], [p.metti != null ? "Piazza" : "Metti le X", "si", () => { chiudiCorvo(); if (p.metti != null) return piazza(p.metti); ricorda(); p.togli.forEach(c => metteX(c, true)); suono.x(); disegna(); salva(); }]]);
  };
  $("h-diavolo").onclick = () => { if (G.fine) return; corvo("diablo", G.modo === "inf" ? "Ti dico dove sta uno di loro. In cambio mi prendo il 40% dei punti di questo livello. Affare fatto?" : "Ti dico dove sta uno di loro. In cambio perdi due stelle. Affare fatto?", [["No, grazie", "", chiudiCorvo], ["Affare fatto", "si", () => { chiudiCorvo(); G.aiuti += 2; if (G.modo === "inf") G.diavolo++; const p = pensa(), r = [...Array(sc.n).keys()].find(r => !G.messi.some(m => (m / sc.n | 0) === r)); piazza(p && p.metti != null ? p.metti : r * sc.n + sc.s[r]); }]]); };

  /* ---------- fine partita ---------- */
  function coriandoli() { if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; for (let i = 0; i < 46; i++) { const e = document.createElement("i"); e.className = "pezzo"; e.style.cssText = `left:${Math.random() * 100}vw;top:-20px;background:${D[chi[i % chi.length]].colore};--x:${Math.random() * 120 - 60}px;--d:${1.6 + Math.random() * 1.6}s;animation-delay:${Math.random() * .5}s`; document.body.append(e); setTimeout(() => e.remove(), 4200); } }
  function vintoInf() {
    G.fine = true; ferma(); const g = G, r = esito(), i = S.inf, p = F.punti(r); if (i.giorno !== oggi()) { i.giorno = oggi(); i.oggi = 0; } i.oggi += p; i.punti += p; i.livello = g.L + 1; i.tent = 1; i.coda.push(r); S.corrente = null; pronti.clear(); prepara(i.livello, 1); salva(); const invio = manda();
    setTimeout(() => { $("tavolo").classList.add("festa"); suono.vinto(); vibra([20, 60, 20, 60, 60]); coriandoli(); }, 200);
    setTimeout(() => { puoChiudere = false; const au = F.perAiuti(r.corvo, r.diavolo), righe = [["Livello " + r.L, mille(F.base(r.L))], [`Vite: ${3 - r.err} su 3${r.tent > 1 ? `, tentativo ${r.tent}` : ""}`, volte(F.perVite(r.err, r.tent))], [`Tempo: ${mmss(g.t)}`, volte(F.perTempo(sc.n, r.t))]]; if (au < 100) righe.push(["Aiuti", au + "%"]);
      foglio(`<h2>Livello superato</h2><p class="tot"><span id="tot-n">0</span> <small>punti</small></p><div class="calcolo">${righe.map(([a, b], k) => `<div style="--i:${k}"><span>${a}</span><span>${b}</span></div>`).join("")}</div><p class="sale" id="sale" hidden></p><div class="tasti"><button class="tasto rosso" id="f-av"><b>Livello ${i.livello}</b></button><button class="tasto" id="f-cl"><b>Classifica</b></button></div>`, "vinto");
      const t0 = performance.now(), sali = t => { const e = $("tot-n"); if (!e) return; const k = Math.min(1, Math.max(0, t - t0 - 300) / 800); e.textContent = mille(p * (1 - (1 - k) ** 3)); k < 1 && requestAnimationFrame(sali); }; matchMedia("(prefers-reduced-motion: reduce)").matches ? $("tot-n").textContent = mille(p) : requestAnimationFrame(sali);
      $("f-av").onclick = () => { puoChiudere = true; chiudi(); gioca(); }; $("f-cl").onclick = () => { puoChiudere = true; chiudi(); vista("gara"); };
      invio.then(s => { const e = $("sale"); if (!e) return; let m = ""; if (s && s.segnato) { const a = s.posizione_prima, n = s.posizione; m = n === 1 && a !== 1 ? "Sei in testa alla classifica di oggi!" : a && n < a ? `Sali al ${n}º posto. ${s.sopra.nome} è avanti di ${mille(s.sopra.punti - s.oggi)}.` : n === 1 ? `Sempre primo, con ${mille(s.oggi)} punti.` : s.sopra ? `Sei ${n}º. Ti mancano ${mille(s.sopra.punti - s.oggi)} punti per prendere ${s.sopra.nome}.` : ""; } else m = `Oggi hai ${mille(oggiMiei())} punti.`; if (m) { e.textContent = m; e.hidden = false; } });
    }, 1150);
  }
  function vinto() {
    if (G.modo === "inf") return vintoInf(); G.fine = true; ferma(); const s = Math.max(1, 3 - Math.min(2, G.err + G.aiuti)), g = G, prima = g.modo === "storia" ? S.stelle[g.q + "-" + g.i] || 0 : 0; let msg = "Quartiere in ordine", grande = chi[sc.z[g.messi[g.messi.length - 1]]], avanti = null;
    if (g.modo === "storia") { const k = g.q + "-" + g.i; S.stelle[k] = Math.max(prima, s); S.tempi[k] = Math.min(S.tempi[k] || 1e9, g.t); const p = prossimo(); avanti = g.i < 9 ? { modo: "storia", q: g.q, i: g.i + 1 } : g.q < 8 ? { modo: "storia", q: g.q + 1, i: 0 } : null; if (g.i === 9) { grande = NOVE[g.q]; msg = prima ? `${D[grande].nome} approva` : `${D[grande].nome} entra nella banda`; if (g.q === 8 && !prima && !p) msg = "La città è tua"; } }
    else if (g.modo === "giorno") { const v = S.giorni[g.data]; if (!v || v.s < s || (v.s === s && v.t > g.t)) S.giorni[g.data] = { s, t: g.t }; msg = "Colpo riuscito"; } else S.liberi++;
    S.corrente = null; salva(); setTimeout(() => { $("tavolo").classList.add("festa"); suono.vinto(); vibra([20, 60, 20, 60, 60]); coriandoli(); }, 260);
    setTimeout(() => { puoChiudere = false; const gg = serie(); foglio(`<div class="grande">${faccia(grande)}</div><h2>${msg}</h2><div class="stelle" role="img" aria-label="${s} stelle su 3">${[0, 1, 2].map(i => STELLA(i < s).replace("<svg", `<svg style="--i:${i}"`)).join("")}</div><div class="numeri"><div><b>${mmss(g.t)}</b><span>tempo</span></div><div><b>${g.err}</b><span>error${g.err === 1 ? "e" : "i"}</span></div>${g.modo === "giorno" ? `<div><b>${gg}</b><span>giorn${gg === 1 ? "o" : "i"} di fila</span></div>` : ""}</div><div class="tasti">${g.modo === "giorno" ? '<button class="tasto rosso" id="f-cond"><b>Sfida gli amici</b></button>' : avanti || g.modo === "libero" ? `<button class="tasto rosso" id="f-av"><b>${g.modo === "libero" ? "Un altro" : "Avanti"}</b></button>` : ""}<button class="tasto" id="f-casa"><b>${g.modo === "storia" ? "Quartieri" : "Casa"}</b></button></div>`, "vinto");
      $("f-av") && ($("f-av").onclick = () => { puoChiudere = true; g.modo === "libero" ? libero(g.n) : inizia(avanti); }); $("f-casa").onclick = () => { puoChiudere = true; chiudi(); vista(g.modo === "storia" ? "storia" : "casa"); };
      $("f-cond") && ($("f-cond").onclick = async () => { const d = data(g.data), tx = `Noidoku, colpo del ${d.getDate()}/${d.getMonth() + 1}\n${"⭐".repeat(s)}${"▫️".repeat(3 - s)} in ${mmss(g.t)}${g.err ? `, ${g.err} error${g.err === 1 ? "e" : "i"}` : ", nessun errore"}\nTu quanto ci metti?`; try { if (navigator.share && !window.claude) { await navigator.share({ text: tx }); return; } } catch (e) { if (e.name === "AbortError") return; } try { await navigator.clipboard.writeText(tx); avviso("Copiato: incollalo nel gruppo"); } catch (e) { avviso("Copia non riuscita su questo telefono"); } });
    }, 1500);
  }
  function perso(m) { if (G.fine) return; G.fine = true; ferma(); suono.perso(); const g = G; if (g.modo === "inf") { S.inf.tent = g.tent + 1; prepara(g.L, g.tent + 1); } S.corrente = null; salva(); puoChiudere = false; const dopo = g.modo === "inf" ? `Ti aspetta uno schema nuovo${F.perVite(0, g.tent + 1) < F.perVite(0, g.tent) ? `, ma le vite adesso valgono al massimo ${volte(F.perVite(0, g.tent + 1))}` : ""}.` : "Lo schema è lo stesso: adesso lo conosci."; foglio(`<div class="grande">${faccia(g.modo === "storia" ? NOVE[g.q] : "rojo")}</div><h2>${m}</h2><p>Hai piazzato ${g.messi.length} personagg${g.messi.length === 1 ? "io" : "i"} su ${sc.n}. ${dopo}</p><div class="tasti"><button class="tasto rosso" id="f-rip"><b>Riprova</b></button><button class="tasto" id="f-casa"><b>${g.modo === "storia" ? "Quartieri" : "Casa"}</b></button></div>`, "vinto"); const r = { modo: g.modo }; for (const k of ["q", "i", "data", "n", "k", "g"]) if (g[k] != null) r[k] = g[k]; $("f-rip").onclick = () => { puoChiudere = true; if (g.modo === "inf") { chiudi(); gioca(); } else inizia(r); }; $("f-casa").onclick = () => { puoChiudere = true; chiudi(); vista(g.modo === "storia" ? "storia" : "casa"); }; }

  /* ---------- fogli ---------- */
  function regole(primaVolta) {
    puoChiudere = !primaVolta; const m = (z, f, x) => `<div class="mini">${z.map((k, i) => `<span class="${x.includes(i) ? "x" : ""}" style="background:${D[k].colore}">${f[i] ? faccia(f[i]) : ""}</span>`).join("")}</div>`; const r = "rojo", l = "lobo", c = "chapo", e = "reina";
    foglio(`<h2>Come si gioca</h2>
      <div class="regola">${m([r, r, l, l, r, r, l, l, c, c, l, e, c, c, e, e], { 4: r }, [5, 6, 7, 0, 8, 12])}<div><b>Uno per riga e per colonna</b><p>Dove passa un personaggio non può starci nessun altro.</p></div></div>
      <div class="regola">${m([r, l, l, l, r, l, l, c, r, e, c, c, e, e, e, c], { 5: l }, [1, 2, 3, 6])}<div><b>Uno per quartiere</b><p>Ogni colore è la zona di un personaggio: ci sta lui e basta.</p></div></div>
      <div class="regola">${m([r, r, l, l, r, c, c, l, e, c, c, l, e, e, c, l], { 5: c }, [0, 1, 2, 4, 6, 8, 9, 10])}<div><b>Non si toccano mai</b><p>Neanche in diagonale: tra loro non corre buon sangue.</p></div></div>
      <div class="gesti"><p><b>Un tocco</b> mette una X dove non può starci nessuno.</p><p><b>Due tocchi veloci</b> piazzano il personaggio. Se sbagli perdi una vita.</p><p><b>Trascina il dito</b> per mettere tante X insieme.</p></div>
      <div class="gesti"><p><b>I punti</b>: ogni livello vale di più del precedente. Il valore si moltiplica per le <b>vite</b> che ti restano (fino a ×3) e per la <b>velocità</b> (da ×3 a ×1).</p><p>Esempio: livello 12, un errore, 80 secondi: 220 × 2 × 2,2 = <b>968 punti</b>.</p><p>Gli aiuti tolgono punti: «Spiega» il 20%, «Rivela» il 40%. La <b>classifica</b> riparte ogni giorno a mezzanotte.</p></div>
      <div class="tasti"><button class="tasto rosso" id="r-ok"><b>${primaVolta ? "Cominciamo" : "Ho capito"}</b></button></div>`);
    $("r-ok").onclick = () => { puoChiudere = true; chiudi(); if (primaVolta && G && gratis()) primo(); };
  }
  function opzioni() {
    puoChiudere = true; const v = [["autoX", "X automatiche", "Quando piazzi qualcuno, le caselle escluse si segnano da sole"], ["simboli", "Lettere nei quartieri", "Utile se fai fatica a distinguere i colori"], ["suoni", "Suoni", ""], ["vibra", "Vibrazione", "Solo sui telefoni Android"]];
    foglio(`<h2>Opzioni</h2><div>${v.map(([k, a, b]) => `<button class="opz" role="switch" id="o-${k}" aria-checked="${S.opz[k]}"><span>${a}${b ? `<small>${b}</small>` : ""}</span><u></u></button>`).join("")}</div><div class="tasti"><button class="tasto" id="o-ok"><b>Chiudi</b></button></div>`);
    v.forEach(([k]) => $("o-" + k).onclick = e => { S.opz[k] = !S.opz[k]; e.currentTarget.setAttribute("aria-checked", S.opz[k]); salva(); k === "suoni" && suono.piazza(4); }); $("o-ok").onclick = chiudi;
  }
  const libero = n => { const k = Math.random() * L.liberi[n].length | 0; inizia({ modo: "libero", n, k, g: Math.random() * 8 | 0 }); };
  $("b-libero").onclick = () => { puoChiudere = true; foglio(`<h2>Giro libero</h2><p>Scegli quanto dev'essere grande. Più è grande, più bisogna ragionare.</p><div class="taglie">${[5, 6, 7, 8, 9].map((n, i) => `<button data-n="${n}" style="--c:${D[["chapo", "ombra", "reina", "tigre", "rojo"][i]].colore}">${n}×${n}</button>`).join("")}</div>`); document.querySelectorAll(".taglie button").forEach(b => b.onclick = () => libero(+b.dataset.n)); };
  $("b-giorno").onclick = () => { puoChiudere = true; const g = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); g.push(d); } foglio(`<h2>Colpo del giorno</h2><p>Uno schema nuovo ogni giorno, uguale per tutti: confrontate i tempi. Puoi recuperare gli ultimi sette.</p><div class="sett">${g.map((d, i) => { const k = chiave(d), f = S.giorni[k]; return `<button data-d="${k}" class="${f ? "fatto" : ""}${i === 6 ? " oggi" : ""}"><small>${["dom", "lun", "mar", "mer", "gio", "ven", "sab"][d.getDay()]}</small>${d.getDate()}<i>${f ? "★".repeat(f.s) : ""}</i></button>`; }).join("")}</div><div class="tasti"><button class="tasto rosso" id="g-oggi"><b>${S.giorni[oggi()] ? "Rigioca oggi" : "Gioca oggi"}</b></button></div>`); document.querySelectorAll(".sett button").forEach(b => b.onclick = () => inizia({ modo: "giorno", data: b.dataset.d })); $("g-oggi").onclick = () => inizia({ modo: "giorno", data: oggi() }); };
  /* ---------- classifica ---------- */
  let mandando = null, rottoDb = false;
  function manda() { // spedisce in ordine i livelli superati; se manca la rete restano in coda
    if (mandando) return mandando.then(manda); if (!R.attiva) return Promise.resolve(null);
    return mandando = (async () => { let ultimo = null; try { if (!await R.dentro()) { ST = null; return null; } if (!ST || !S.inf.coda.length) adotta(ST = await R.stato()); while (S.inf.coda.length) { const r = S.inf.coda[0]; if (r.L < ST.livello) { S.inf.coda.shift(); continue; } if (r.L > ST.livello) { S.inf.coda = []; adotta(ST, true); break; } try { ultimo = ST = await R.segna(r); } catch (e) { if (e.code !== "server") throw e; if (/in fretta/i.test(e.message)) break; S.inf.coda = []; adotta(ST = await R.stato(), true); break; } S.inf.coda.shift(); } rottoDb = false; } catch (e) { rottoDb = e.code === "manca"; } finally { salva(); mandando = null; if ($("casa").classList.contains("on")) casa(); } return ultimo; })();
  }
  function adotta(s, forza) { const i = S.inf; if (NOVE.includes(s.volto) || D[s.volto]) i.volto = s.volto; const mio = i.livello - i.coda.length; if (s.livello > i.livello || (forza && s.livello !== i.livello) || (!i.coda.length && s.livello < mio)) { i.livello = s.livello; i.tent = 1; i.coda = []; if (S.corrente && S.corrente.modo === "inf" && S.corrente !== G) S.corrente = null; } }
  let scheda = "oggi", giroCl = 0; const mancano = f => { const m = Math.max(0, Math.round((new Date(f) - Date.now()) / 6e4)); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; }, esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  async function gara() {
    const giro = ++giroCl; $("mio-volto").innerHTML = faccia(S.inf.volto); document.querySelectorAll(".schede button").forEach(b => b.setAttribute("aria-selected", b.dataset.t === scheda)); const cl = $("cl"), nota = $("cl-nota"); nota.textContent = "";
    const vuoto = (v, a, b, h = "") => { cl.innerHTML = `<div class="vuoto">${faccia(v)}<h3>${a}</h3><p>${b}</p>${h}</div>`; };
    if (!R.attiva) return vuoto("reina", "Si gioca con gli amici", `La classifica si accende sul sito del gioco. Qui i tuoi punti di oggi sono ${mille(oggiMiei())}.`);
    if (!await R.dentro()) { if (giro === giroCl) accesso(); return; }
    if (!cl.querySelector(".rg, .podio")) cl.innerHTML = '<p style="text-align:center;padding:30px">Carico la classifica…</p>';
    try { await manda(); const c = await R.classifica(scheda); if (giro !== giroCl) return; const r = c.righe; nota.textContent = scheda === "oggi" ? `Si azzera tra ${mancano(c.fine)}` : scheda === "ieri" ? "Com'è finita ieri" : "Tutti i punti fatti finora";
      if (!r.length) return vuoto("fiesta", scheda === "ieri" ? "Ieri nessuno ha giocato" : "Ancora nessuno", scheda === "ieri" ? "Oggi si ricomincia." : "Supera un livello e il primo posto è tuo.");
      const v = x => faccia(D[x.volto] ? x.volto : "rojo"), corona = x => x.corone ? `<span class="corona" title="Giorni vinti">♛ ${+x.corone}</span>` : "", ord = [r[1], r[0], r[2]];
      cl.innerHTML = `<div class="podio">${ord.map((x, k) => x ? `<div class="p${[2, 1, 3][k]}${x.id === c.io ? " io" : ""}">${v(x)}<div class="gr"><i>${[2, 1, 3][k]}</i><span>${mille(+x.punti)}</span></div><b>${esc(x.nome)}</b>${corona(x)}</div>` : "<div></div>").join("")}</div>` + r.map((x, k) => k < 3 && x.id !== c.io ? "" : `<div class="rg${x.id === c.io ? " io" : ""}"><i>${k + 1}</i>${v(x)}<div><b>${esc(x.nome)}</b><small>${scheda === "sempre" ? `livello ${+x.livelli + 1}` : `${+x.livelli} livell${+x.livelli === 1 ? "o" : "i"}`} ${corona(x)}</small></div><strong>${mille(+x.punti)}</strong></div>`).join("");
    } catch (e) { if (giro !== giroCl) return; vuoto("cuervo", e.code === "manca" ? "Manca l'ultimo passo" : "Non riesco a collegarmi", e.code === "manca" ? "Va eseguito noidoku.sql su Supabase. I tuoi punti intanto sono al sicuro sul telefono." : "I tuoi punti restano sul telefono e partono appena torna la rete.", '<button class="tasto" id="cl-ri"><b>Riprova</b></button>'); $("cl-ri").onclick = gara; }
  }
  function accesso() {
    $("cl").innerHTML = `<form class="vuoto" id="acc">${faccia("reina")}<h3>Entra in classifica</h3><p>Usa lo stesso nickname e la stessa password di Noiverso.</p><label class="campo">Nickname<input id="acc-n" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="24"></label><label class="campo">Password<input id="acc-p" type="password" autocomplete="current-password"></label><p class="errore" id="acc-e" role="alert"></p><div class="tasti"><button class="tasto rosso" type="submit"><b>Entra</b></button><button class="tasto" type="button" id="acc-r"><b>Crea un account</b></button></div></form>`;
    const prova = async nuovo => { const n = $("acc-n").value, p = $("acc-p").value, e = $("acc-e"); if (!n || !p) { e.textContent = "Scrivi nickname e password."; return; } e.textContent = "Un attimo…"; try { nuovo ? await R.registra(n, p) : await R.entra(n, p); ST = null; suono.vinto(); gara(); } catch (x) { if ($("acc-e")) $("acc-e").textContent = x.message; } };
    $("acc").onsubmit = e => { e.preventDefault(); prova(false); }; $("acc-r").onclick = () => prova(true);
  }
  document.querySelector(".schede").onclick = e => { const t = e.target.dataset.t; if (t && t !== scheda) { scheda = t; $("cl").innerHTML = ""; gara(); } };
  $("mio-volto").onclick = () => { puoChiudere = true; foglio(`<h2>Il tuo volto</h2><p>È quello che vedono gli altri in classifica.</p><div class="volti">${V.ids.map(i => `<button data-v="${i}" style="--c:${D[i].colore}" aria-pressed="${S.inf.volto === i}" aria-label="${D[i].nome}">${faccia(i)}</button>`).join("")}</div>`); document.querySelectorAll(".volti button").forEach(b => b.onclick = async () => { S.inf.volto = b.dataset.v; salva(); chiudi(); $("mio-volto").innerHTML = faccia(S.inf.volto); if (R.attiva && await R.dentro()) try { await R.volto(S.inf.volto); if (ST) ST.volto = S.inf.volto; gara(); } catch (e) {} }); };
  $("b-gioca").onclick = gioca; $("b-gara").onclick = () => vista("gara");
  $("b-storia").onclick = () => vista("storia"); $("b-regole").onclick = () => regole(false); $("p-regole").onclick = () => regole(false); $("b-opz").onclick = opzioni; document.querySelectorAll("[data-casa]").forEach(b => b.onclick = () => vista("casa")); $("esci").onclick = () => { salva(); if (G.modo === "inf") manda(); vista(G.modo === "storia" ? "storia" : "casa"); };
  document.addEventListener("visibilitychange", () => { if (document.hidden && G && !G.fine) salva(); });
  casa(); manda(); window.addEventListener("online", () => manda()); document.addEventListener("visibilitychange", () => { if (!document.hidden) { if ($("gara").classList.contains("on")) gara(); else if (!G || G.fine || !$("partita").classList.contains("on")) { ST = null; manda(); } } }); window.NOIDOKU = { stato: () => ({ G, sc, S, ST }) };

  /* ---------- progressi anche sugli altri dispositivi, quando la pagina lo permette ---------- */
  (async () => { try { const db = await window.claude?.use?.("db"), user = await window.claude?.use?.("user"); if (!db || !user) return; const id = await user.id(); if (!id) return; const doc = db.doc(`data/users/${id}/noidoku`), snap = await doc.get(); if (snap.metadata?.fromCache && !snap.exists) return; if (snap.exists) { unisci(snap.data()); try { localStorage.setItem("noidoku-v1", JSON.stringify(S)); } catch (e) {} if ($("casa").classList.contains("on")) casa(); } let att = 0, corre = false, ancora = false; const vai = async () => { if (corre) { ancora = true; return; } corre = true; try { const { stelle, tempi, giorni: gi, liberi, visto, inf } = S; await doc.set(JSON.parse(JSON.stringify({ v: 1, stelle, tempi, giorni: gi, liberi, visto, inf: { ...inf, coda: [] } }))); } catch (e) {} corre = false; if (ancora) { ancora = false; vai(); } }; let ultimoT = ""; salvaRemoto = () => { const h = JSON.stringify([S.stelle, S.giorni, S.liberi, S.visto, S.inf.livello, S.inf.volto]); if (h === ultimoT) return; ultimoT = h; clearTimeout(att); att = setTimeout(vai, 1200); }; salvaRemoto(); } catch (e) {} })();
}
