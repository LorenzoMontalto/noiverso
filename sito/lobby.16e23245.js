// ============================================================
//  LOBBY (28 dic 2026): la home del gioco
//  Un hangar futuristico aperto sulla città, a tutto schermo. Al centro la tua carta sulla pedana, attorno i tasti,
//  in basso GIOCA. Le liste lunghe (missioni, progressi, eventi, amici) si aprono in un pannello di lato: niente più pagina da scorrere.
// ============================================================
// Icone a linea, tutte dello stesso stile (al posto delle emoji, che cambiano da un telefono all'altro)
const ICONE = {
  casa: '<path d="M4 11 12 4l8 7v8.500H4z"/><path d="M9.500 19.500V14h5v5.500"/>',
  gioca: '<path d="M4 4l9.500 9.500M4 4v3.500L12 15M4 4h3.500L15 12"/><path d="M20 4l-9.500 9.500M20 4v3.500L12 15M20 4h-3.500L9 12"/><path d="M5 15.500 8.500 19M4 20l2.500-2.500M19 15.500 15.500 19M20 20l-2.500-2.500"/>',
  carte: '<path d="M8.500 4.500h10a1.500 1.500 0 0 1 1.500 1.500v12.500a1.500 1.500 0 0 1-1.500 1.500h-10A1.500 1.500 0 0 1 7 18.500V6a1.500 1.500 0 0 1 1.500-1.500z"/><path d="M4 7.500v9.500"/><path d="M13.500 9.200l2.300 3.050-2.300 3.050-2.300-3.050z"/>',
  negozio: '<path d="M5 8.500h14l-1 11.500H6z"/><path d="M9 11V7a3 3 0 0 1 6 0v4"/>',
  trofeo: '<path d="M8 4h8v6a4 4 0 0 1-8 0z"/><path d="M8 5.500H4.500V8A3 3 0 0 0 8 10.500M16 5.500h3.500V8A3 3 0 0 1 16 10.500M12 14v3.500M8.500 20h7M10 17.500h4"/>',
  missioni: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.500"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
  fare: '<path d="M13 3 5 13.500h6L10 21l8.500-11H12.500z"/>',
  progressi: '<path d="M4 20V13M9.300 20V9M14.700 20v-6M20 20V4"/>',
  pass: '<path d="M4 7h16v3.500a1.700 1.700 0 0 0 0 3.400V17.500H4v-3.600a1.700 1.700 0 0 0 0-3.400z"/><path d="M14.500 7v2M14.500 11.200v2M14.500 15.500v2"/>',
  eventi: '<path d="M5 6h14v13.500H5zM5 10h14M9 3.500V7M15 3.500V7"/><path d="M12 12l1 1.900 2.100.3-1.500 1.450.35 2.050L12 16.700l-1.950 1 .35-2.050-1.500-1.450 2.100-.3z"/>',
  amici: '<circle cx="9" cy="8.500" r="3.300"/><path d="M3 19.500c.4-3.800 2.700-5.800 6-5.800s5.600 2 6 5.800"/><path d="M15.500 5.600a3.200 3.200 0 0 1 0 6M17.500 14.200c2 .7 3.200 2.500 3.500 5.300"/>',
  storia: '<path d="M12 6.500C10 5 7.200 4.500 4 4.800v13.400c3.200-.3 6 .2 8 1.700 2-1.500 4.800-2 8-1.700V4.800c-3.200-.3-6 .2-8 1.700zM12 6.500v13.400"/>',
  // modalità di gioco
  zone: '<path d="M3 4h5v16H3zM9.500 4h5v16h-5zM16 4h5v16h-5z"/><path d="M3 12h5M9.500 9h5M16 15h5"/>',
  leggenda: '<path d="M4 18.500 3 7.500l5 4L12 4l4 7.500 5-4-1 11z"/><path d="M4 21.500h16"/>',
  computer: '<path d="M6 8h12a1.500 1.500 0 0 1 1.500 1.500v8A1.500 1.500 0 0 1 18 19H6a1.500 1.500 0 0 1-1.500-1.500v-8A1.500 1.500 0 0 1 6 8zM12 8V4.500M2.500 12v3.500M21.500 12v3.500"/><circle cx="12" cy="3.500" r="1"/><path d="M8.500 12v1.500M15.500 12v1.500M9 16.300h6"/>',
  arena: '<path d="M12 3l8 3v5.500c0 5-3.500 8-8 9.500-4.500-1.500-8-4.500-8-9.500V6z"/><path d="M8.500 8.500l7 7M15.500 8.500l-7 7"/>',
  settimana: '<path d="M12 3l2.700 5.600 6.100.8-4.500 4.200 1.100 6.100L12 16.800 6.600 19.700l1.100-6.100L3.200 9.400l6.100-.8z"/>',
  boss: '<path d="M6.500 9 4 3.500l5 2.300M17.500 9 20 3.500l-5 2.300"/><path d="M5.500 12c0-4 2.800-6.500 6.500-6.500s6.500 2.500 6.500 6.500c0 5-3 8.500-6.500 8.500S5.500 17 5.500 12z"/><path d="M8.500 11l2.500 1.300M15.500 11 13 12.300M9 16.500c2-1.300 4-1.300 6 0"/>',
  bossgiorno: '<path d="M5 11.500C5 7 8 4 12 4s7 3 7 7.500c0 2.500-1 4-2.500 5V19h-9v-2.500C6 15.500 5 14 5 11.500z"/><circle cx="9.200" cy="11.500" r="1.600"/><circle cx="14.800" cy="11.500" r="1.600"/><path d="M10.500 19v-2M13.500 19v-2"/>',
  enigma: '<path d="M4.500 8h4a2 2 0 1 1 3.600 0h4.400v4.200a2 2 0 1 1 0 3.600V20h-12z"/>',
  coppa: '<path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H4c0 4 1 5 3.500 5.500M17 6h3c0 4-1 5-3.500 5.500M12 15v4M8 21h8"/>',
  gara: '<path d="M4 18 2.500 7l5.500 4L12 4l4 7 5.500-4L20 18zM4.500 21h15"/>',
  vivo: '<circle cx="12" cy="12" r="2"/><path d="M8 16a5.600 5.600 0 0 1 0-8M16 8a5.600 5.600 0 0 1 0 8M5.200 18.800a9.600 9.600 0 0 1 0-13.600M18.800 5.200a9.600 9.600 0 0 1 0 13.600"/>',
  chiuso: '<path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>', cambia: '<path d="M4 9h13l-3.500-3.500M20 15H7l3.500 3.500"/>', chiudi: '<path d="M6 6l12 12M18 6 6 18"/>', prec: '<path d="M15 5l-7 7 7 7"/>', succ: '<path d="M9 5l7 7-7 7"/>', admin: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.200 2.200M16.200 16.200l2.200 2.200M18.400 5.600l-2.200 2.200M7.800 16.200l-2.200 2.200"/>',
};
const ico = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONE[n] || ""}</svg>`;

document.querySelectorAll("[data-ico]").forEach(el => { el.innerHTML = ico(el.dataset.ico); });

// Immagini delle ambientazioni: costruisci.py mette qui i nomi con l'impronta (es. "lava-largo" → "lava-largo.1a2b3c4d.webp")
const Ambienti = (() => {
  const NOMI = {"camera-alto": "camera-alto.2fdb5fd7.webp", "camera-largo-4k": "camera-largo-4k.c6294b57.webp", "camera-largo": "camera-largo.b0556c17.webp", "caveau-alto": "caveau-alto.293fb994.webp", "caveau-largo": "caveau-largo.b52c606b.webp", "lava-alto": "lava-alto.5f10307e.webp", "lava-largo": "lava-largo.4a885405.webp", "lobby-alto": "lobby-alto.b13ab473.webp", "lobby-largo-4k": "lobby-largo-4k.9a501861.webp", "lobby-largo": "lobby-largo.3cb785e2.webp", "lobby-sfoc": "lobby-sfoc.eca50556.webp", "logo": "logo.31e9773c.webp", "mercato-alto": "mercato-alto.b1a2503e.webp", "mercato-largo": "mercato-largo.0a3ec0f4.webp", "nexus-alto": "nexus-alto.0d6184c1.webp", "nexus-largo-4k": "nexus-largo-4k.a1b68705.webp", "nexus-largo": "nexus-largo.fb755bd1.webp", "noidoku": "noidoku.32de8ac6.webp", "notte-alto": "notte-alto.199bcebd.webp", "notte-largo": "notte-largo.25d76010.webp", "pioggia-alto": "pioggia-alto.95b0b67d.webp", "pioggia-largo": "pioggia-largo.adad4988.webp", "pr-bustina-epica": "pr-bustina-epica.41010451.webp", "pr-bustina-leggendaria": "pr-bustina-leggendaria.12908b24.webp", "pr-bustina-mega": "pr-bustina-mega.cbdeacc0.webp", "pr-bustina-normale": "pr-bustina-normale.eaaa2463.webp", "pr-bustina-serie": "pr-bustina-serie.1a689c96.webp", "pr-bustina-ultra": "pr-bustina-ultra.30e6a276.webp", "pr-coppa-argento": "pr-coppa-argento.3756b73f.webp", "pr-coppa-bronzo": "pr-coppa-bronzo.2f158db8.webp", "pr-coppa-oro": "pr-coppa-oro.2df62276.webp", "pr-corona": "pr-corona.52d5bc24.webp", "pr-frammenti": "pr-frammenti.af1ba10a.webp", "pr-medaglia-argento": "pr-medaglia-argento.c114e131.webp", "pr-medaglia-nero": "pr-medaglia-nero.cf20dde1.webp", "pr-medaglia-oro": "pr-medaglia-oro.fcb4db88.webp", "pr-medaglia-rosso": "pr-medaglia-rosso.56417553.webp", "pr-medaglia-viola": "pr-medaglia-viola.cc05f0a6.webp", "pr-monete-1": "pr-monete-1.eaa02da7.webp", "pr-monete-2": "pr-monete-2.ac95c797.webp", "pr-monete-3": "pr-monete-3.0b8da799.webp", "pr-potenziatore": "pr-potenziatore.93c2961a.webp", "pr-scrigno": "pr-scrigno.fa097770.webp", "soglia-alto": "soglia-alto.3aae95c2.webp", "soglia-largo": "soglia-largo.8399a17a.webp", "stadio-alto": "stadio-alto.f18f3218.webp", "stadio-largo": "stadio-largo.7c35b84e.webp", "tempio-alto": "tempio-alto.d18e261e.webp", "tempio-largo": "tempio-largo.d77cd515.webp", "val-portale": "val-portale.07f5dee3.webp", "val-scudo": "val-scudo.d8f06ece.webp", "val-spento": "val-spento.bc30adb2.webp", "vortice": "vortice.d367063f.webp", "zona-archivio": "zona-archivio.7e9b75a9.webp", "zona-arena": "zona-arena.30127ac4.webp", "zona-blackout": "zona-blackout.0927fc39.webp", "zona-coprifuoco": "zona-coprifuoco.54a6db6d.webp", "zona-fortezza": "zona-fortezza.630b5f5d.webp", "zona-laboratorio": "zona-laboratorio.c2456ba8.webp", "zona-lava": "zona-lava.ff0f1a82.webp", "zona-magazzino": "zona-magazzino.c66b57f0.webp", "zona-notte": "zona-notte.cab7e98e.webp", "zona-pioggia": "zona-pioggia.f0a49fd4.webp", "zona-reattore": "zona-reattore.978c177c.webp", "zona-ring": "zona-ring.44018bf4.webp", "zona-rovine": "zona-rovine.185e7547.webp", "zona-snodo": "zona-snodo.31502ce8.webp", "zona-stadio": "zona-stadio.c069d292.webp", "zona-tempio": "zona-tempio.b563b891.webp", "zona-vetta": "zona-vetta.54989c39.webp"};
  const url = n => NOMI[n] ? "arene/" + NOMI[n] : "";
  const pronte = {};
  // scarica un'immagine una volta sola e la tiene pronta
  const carica = n => pronte[n] || (pronte[n] = new Promise((ok, no) => { const u = url(n); if (!u) return no(new Error("manca " + n)); const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete pronte[n]; no(new Error("rete " + n)); }; i.src = u; }));
  // sugli schermi grandi e fitti la versione in 4K, se c'è
  const meglio = n => NOMI[n + "-4k"] && innerWidth * (devicePixelRatio || 1) > 2000 ? n + "-4k" : n;
  return { url, carica, meglio, ha: n => !!NOMI[n] };
})();

const Lobby = (() => {
  // dove sta la pedana dentro le due immagini (frazione di larghezza e altezza, raggio in frazione di larghezza)
  const PEDANA = { largo: { x: .5, y: .742, r: .112, asp: 1.9 }, alto: { x: .5, y: .666, r: .234, asp: .56 } };
  let pannello = "", fondale = null, forma = "", verso = 0;
  const K = "noiverso-eroe", KM = "noiverso-modo", leggi = k => { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }, scrivi = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

  // ---------- la carta sulla pedana ----------
  function schiera() { // prima la tua squadra, poi le altre dalla più rara
    const R = ["ultra", "leggendaria", "epica", "rara", "comune"], sq = Zone.mazzoMio(Zone.stato().a).slice().sort((a, b) => R.indexOf(haUltra(a) ? "ultra" : PER_ID[a].rarita) - R.indexOf(haUltra(b) ? "ultra" : PER_ID[b].rarita));
    const altre = possedute().map(c => c.id).filter(id => !sq.includes(id)).sort((a, b) => R.indexOf(rarCarta(a)) - R.indexOf(rarCarta(b)) || livello(b) - livello(a));
    return [...sq, ...altre];
  }
  function eroe() { const l = schiera(), v = leggi(K); return l.includes(v) ? v : l[0] || ""; }
  function gira(d) { const l = schiera(); if (l.length < 2) return; verso = d; scrivi(K, l[(l.indexOf(eroe()) + d + l.length) % l.length]); const e = document.querySelector(".lb-eroe"); if (e) { e.outerHTML = htmlEroe(); allinea(); } verso = 0; }
  function htmlEroe() {
    const id = eroe(), c = PER_ID[id];
    if (!c) return `<section class="lb-eroe vuota" aria-label="La tua prima carta"><button class="lb-carta" data-azione="vai-bustine"><span class="lb-bustina"><b>N</b></span></button><div class="lb-nome"><b>La tua prima bustina</b><small>Toccala: dentro ci sono le tue prime carte</small></div></section>`;
    const rar = rarCarta(id), inf = infoCarta(id), n = schiera().length;
    return `<section class="lb-eroe r-${haUltra(id) ? "ultra" : rar} ${verso ? (verso > 0 ? "da-destra" : "da-sinistra") : ""}" aria-label="La tua carta in vetrina">
      <div class="lb-raggio" aria-hidden="true"></div><div class="lb-scintille" aria-hidden="true">${Array.from({ length: 9 }, (_, k) => `<i style="--k:${k}"></i>`).join("")}</div>
      <button class="lb-carta zc" data-carta="${id}" aria-label="${esc(c.nome)}: apri">${Zone.htmlCartaZ(id, { grande: 1, d: Zone.mieiDati(id), liv: livello(id), pot: Zone.mieiDati(id).p + Zone.mioBonus(id), rar, ultra: haUltra(id), olo: haOlo(id), st: Stili.aspetto(id) })}</button>
      <div class="lb-nome">${n > 1 ? `<button data-lobby="prec" aria-label="Carta precedente">${ico("prec")}</button>` : ""}<span><b>${esc(c.nome)}</b><small>${esc(SERIE[c.serie].nome)} · ${inf.lode ? "30 e lode" : "livello " + inf.liv}</small></span>${n > 1 ? `<button data-lobby="succ" aria-label="Carta successiva">${ico("succ")}</button>` : ""}</div>
    </section>`;
  }

  // ---------- i tasti attorno ----------
  function tasto(id, icona, nome, sotto, n = 0, barra, zitto) {   // zitto: acceso ma senza numero rosso (non è un premio)
    return `<button class="lb-t ${n ? "acceso" : ""}" ${id === "pass" ? 'data-azione="vai-pass"' : `data-lobby="apri:${id}"`} data-fx="salto"><span class="lb-ico">${ico(icona)}${n && !zitto ? `<em>${n > 99 ? "99+" : n}</em>` : ""}</span><span class="lb-testo"><b>${nome}</b><small>${sotto}</small>${barra === undefined ? "" : `<i class="lb-barra"><i style="--p:${Math.max(0, Math.min(100, Math.round(barra)))}%"></i></i>`}</span></button>`;
  }
  function tasti() {
    const fare = coseDaFare(), mi = S.admin ? 0 : Missioni.pronte(), acc = !S.admin && Missioni.accesso().pronto ? 1 : 0, lv = !S.admin && S.lv ? Livello.info() : null;
    const missioni = () => { try { const M = Missioni.aggiorna(); return `${M.lista.filter(m => m.prog >= m.n).length} di ${M.lista.length} fatte oggi`; } catch (e) { return "Ogni giorno nuove"; } };
    let grado = ""; try { grado = Gradi.GRADI[Gradi.indice(Gradi.mieiPunti())].nome; } catch (e) {}
    const lvP = Math.min(PASS.livelli, livelloPass()), maxP = lvP >= PASS.livelli, on = socialeAttivo() ? Online.quantiOnline() : 0;
    const sx = [
      tasto("fare", "fare", "Da fare", fare.length ? `${fare.length} ${fare.length === 1 ? "cosa pronta" : "cose pronte"}` : "Tutto fatto", fare.length, undefined, true),
      S.admin ? "" : tasto("missioni", "missioni", "Missioni", acc ? "Premio di oggi pronto" : mi ? `${mi} da riscuotere` : missioni(), mi + acc),
      S.admin ? "" : tasto("progressi", "progressi", "Progressi", lv ? `Livello ${lv.liv}${grado ? " · " + esc(grado) : ""}` : "Livello e trofei", lv ? Livello.daRiscuotere().length : 0, lv ? (lv.max ? 100 : lv.dentro / lv.serve * 100) : undefined),
    ].join("");
    const dx = [
      tasto("pass", "pass", "Pass", `${esc(PASS.nome)} · Lv ${lvP}`, daRiscuotere(), maxP ? 100 : (S.pass.xp % PASS.xpLivello) / PASS.xpLivello * 100),
      tasto("eventi", "eventi", "Eventi", `Settimana ${esc(SERIE[Settimana.serie()].nome)}`),
      S.admin || !socialeAttivo() ? "" : tasto("amici", "amici", "Amici", on ? `${on} online adesso` : "Nessuno online", on, undefined, true),
    ].join("");
    return [sx, dx];
  }

  // ---------- GIOCA: riparte dall'ultima modalità che hai aperto ----------
  function modo() { const t = tessereGioca().filter(x => !x.chiusa), v = leggi(KM); return t.find(x => x.id === v) || t.find(x => x.id === "storia") || t[0]; }
  function ricorda(v) { if (!/^(modo-|storia|leggenda)/.test(v)) return; const id = v.replace(/^modo-/, ""); if (id !== leggi(KM)) scrivi(KM, id); }
  // il cartellone di Noidoku. Sul telefono sta in fila sopra «Gioca», così la carta gli lascia posto; sui grandi schermi sta da solo in basso a sinistra.
  // Dal browser si apre in un'altra scheda, dall'app installata nella stessa finestra (lì una scheda nuova uscirebbe dal gioco)
  const laterale = () => matchMedia("(min-width: 860px) and (min-aspect-ratio: 1/1), (max-height: 480px) and (min-aspect-ratio: 1/1)").matches;
  const daApp = () => matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches || navigator.standalone;
  const cartellone = () => `<a class="lb-noidoku" href="noidoku/"${daApp() ? "" : ' target="_blank" rel="noopener"'} aria-label="Noidoku, il rompicapo di Noiverso: gioca">${Ambienti.ha("noidoku") ? `<img src="${Ambienti.url("noidoku")}" alt="" width="360" height="342">` : "<i></i>"}<span><b>Noidoku</b><small>Il rompicapo della banda</small></span><em>Gioca</em></a>`;
  function htmlGioca() {
    if (possedute().length < CARTE_SQUADRA && bustineTotali()) return `<div class="lb-giu">${laterale() ? "" : cartellone()}<button class="lb-gioca" data-azione="vai-bustine" data-fx="spinta"><b>Apri le bustine</b><small>Ti servono ${CARTE_SQUADRA} carte per giocare</small></button></div>`;
    const m = modo(), p = m.id === "storia" ? prossimaTappa() : null;
    return `<div class="lb-giu">${laterale() ? "" : cartellone()}<button class="lb-modo" data-vista="sfida" data-fx="salto">${ico("cambia")}<span><small>Modalità</small><b>${esc(m.nome)}</b></span></button>
      <button class="lb-gioca" data-lobby="gioca" data-fx="spinta"><b>Gioca</b><small>${p ? `Capitolo ${p.k + 1}: ${esc(STORIA[p.k].tappe[p.i].titolo)}` : esc(m.stato || m.desc)}</small></button></div>`;
  }

  // ---------- pannello di lato ----------
  const TITOLI = { fare: "Da fare", missioni: "Missioni", progressi: "Progressi", eventi: "Eventi", amici: "Amici online" };
  const SOTTO = { fare: "Quello che ti aspetta adesso", missioni: "Missioni e sfide del pass", progressi: "Quanto sei cresciuto", eventi: "Tornei e serie della settimana", amici: "Chi c'è e cosa sta giocando" };
  const corpo = p => ({ fare: Pannelli.daFare, missioni: Pannelli.missioni, progressi: Pannelli.progressi, eventi: Pannelli.eventi, amici: Pannelli.amici })[p]();
  function rifai() { const c = document.querySelector(".lb-corpo"); if (c && pannello) { c.innerHTML = corpo(pannello); c.scrollTop = 0; } }
  const htmlPannello = () => pannello ? `<div class="lb-velo" data-lobby="chiudi"></div><aside class="lb-pannello" role="dialog" aria-label="${TITOLI[pannello]}"><header><h2>${TITOLI[pannello]}</h2><p>${SOTTO[pannello]}</p><button data-lobby="chiudi" aria-label="Chiudi">${ico("chiudi")}</button></header><div class="lb-corpo">${corpo(pannello)}</div></aside>` : "";
  function apri(p) { if (!TITOLI[p]) return; pannello = p; if (vista !== "strada") return vai("strada"); const el = document.querySelector("#lb-pannello"); if (el) { el.innerHTML = htmlPannello(); el.classList.add("entra"); setTimeout(() => el.classList.remove("entra"), 450); const b = el.querySelector("header button"); if (b) b.focus({ preventScroll: true }); } }
  function chiudi() { if (!pannello) return; pannello = ""; const el = document.querySelector("#lb-pannello"); if (el) el.innerHTML = ""; }

  function html() { const [sx, dx] = tasti(); return `<div class="lobby"><nav class="lb-lato sx" aria-label="Cose da fare">${sx}</nav>${htmlEroe()}<nav class="lb-lato dx" aria-label="Pass, eventi e amici">${dx}</nav>${htmlGioca()}${laterale() ? cartellone() : ""}</div><div id="lb-pannello">${htmlPannello()}</div>`; }

  // ---------- lo sfondo: la home ha il suo, ogni altra sezione ha il suo posto (2 gen 2027) ----------
  // il negozio è il mercato al neon, le carte stanno nel caveau, si gioca nello stadio, gli amici sulla terrazza di notte.
  // Le modalità usano il luogo della loro copertina. L'immagine si scarica solo la prima volta che ci vai.
  const POSTI = { negozio: "mercato", carte: "caveau", sfida: "stadio", amici: "notte" }; let quale = "";
  function posto() {
    const g = VISTA_NAV(vista), m = /^modo-(.+)/.exec(vista), n = vista === "pass" ? "soglia" : vista === "strada" ? "" : m ? (LUOGO_MODO[m[1] === "zone" ? "computer" : m[1]] || LUOGO_MODO.storia)[0] : vista === "storia" ? LUOGO_MODO.storia[0] : vista === "leggenda" ? LUOGO_MODO.leggenda[0] : POSTI[g] || "";
    const f = innerWidth / innerHeight >= 1 ? "largo" : "alto", nome = n && Ambienti.ha(n + "-" + f) ? n + "-" + f : ""; if (nome === quale) return; quale = nome;
    if (!nome) { fondale.querySelectorAll(".fd-sez").forEach(e => { e.classList.remove("su"); setTimeout(() => e.classList.contains("su") || e.remove(), 500); }); return; }
    Ambienti.carica(nome).then(() => { if (quale !== nome) return; const e = document.createElement("div"); e.className = "fd-sez"; e.style.backgroundImage = `url(${Ambienti.url(nome)})`; fondale.querySelector(".fd-luce").before(e); const vecchi = [...fondale.querySelectorAll(".fd-sez")].filter(x => x !== e); requestAnimationFrame(() => requestAnimationFrame(() => e.classList.add("su"))); setTimeout(() => vecchi.forEach(x => x.remove()), 600); }).catch(() => { if (quale === nome) quale = ""; });
  }
  function sfondo() {
    if (!fondale) { fondale = document.createElement("div"); fondale.id = "fondale"; fondale.setAttribute("aria-hidden", "true"); fondale.innerHTML = '<div class="fd-sfoc"></div><div class="fd-img"></div><div class="fd-vivo"></div><div class="fd-luce"></div>'; document.body.prepend(fondale); if (Ambienti.ha("lobby-sfoc")) fondale.querySelector(".fd-sfoc").style.backgroundImage = `url(${Ambienti.url("lobby-sfoc")})`; }
    const qui = vista === "strada"; posto(); document.body.classList.toggle("in-lobby", qui); if (qui) allinea(); else pannello = "";
  }
  // le luci che corrono sull'immagine (sfondi.js): seguono la sua posizione, anche quando si sposta col mouse
  let vivo = null; const dove = [0, 0, 1, 1];
  function anima(im, P) {
    const q = [P.asp > 1 ? .25 : .36, P.asp > 1 ? .625 : .595, P.x, P.y];
    if (vivo) { vivo.o.q = q; vivo.metti(im); return; }
    vivo = Sfondi.vivo(fondale.querySelector(".fd-vivo"), { modo: 0, img: im, q, mostra: () => vista === "strada" && document.body.classList.contains("in-lobby"), posto: () => { const mx = +fondale.style.getPropertyValue("--mx") || 0, my = +fondale.style.getPropertyValue("--my") || 0, [x, y, w, h] = dove; return [x - w * .01 - mx * 14, y - h * .01 - my * 8, w * 1.02, h * 1.02]; } });
  }
  function allinea() {
    if (!fondale || vista !== "strada") return; const W = innerWidth, H = innerHeight, f = W / H >= 1 ? "largo" : "alto", P = PEDANA[f];
    if (f !== forma) { forma = f; const nm = Ambienti.meglio("lobby-" + f); Ambienti.carica(nm).then(im => { if (forma === f) { fondale.querySelector(".fd-img").style.backgroundImage = `url(${Ambienti.url(nm)})`; fondale.classList.add("pronto"); anima(im, P); } }).catch(() => { forma = ""; }); }
    // l'immagine copre lo schermo; la sposto in modo che la pedana cada dove c'è spazio per la carta
    const l = document.querySelector(".lobby"); if (!l) return; const q = l.getBoundingClientRect(), giu = l.querySelector(".lb-giu").getBoundingClientRect(), largo = getComputedStyle(l).getPropertyValue("--largo").trim() === "1";
    let iw = Math.max(W, H * P.asp), ih = iw / P.asp; const targa = l.querySelector(".lb-nome"), meta = Math.min(largo ? H * .8 : H, (largo ? H - 10 : giu.top - 8) - (targa ? targa.offsetHeight : 40) - 6); let y0 = meta - P.y * ih;
    if (y0 > 0) { const k = meta / (P.y * ih); iw *= k; ih *= k; y0 = meta - P.y * ih; } if (y0 + ih < H) { const k = (H - meta) / ((1 - P.y) * ih); iw *= k; ih *= k; y0 = meta - P.y * ih; }
    const im = fondale.querySelector(".fd-img"); im.style.width = iw + "px"; im.style.height = ih + "px"; im.style.left = (W - iw) / 2 + "px"; im.style.top = y0 + "px"; Object.assign(dove, [(W - iw) / 2, y0, iw, ih]);
    const e = l.querySelector(".lb-eroe"); if (!e) return; const base = meta - q.top, r = P.r * iw, tetto = base - 6; let alt = Math.min(tetto - (largo ? 34 : 14), (largo ? .56 : .52) * H, (W - (largo ? 660 : 184)) * 1.4); alt = Math.max(150, alt);
    e.style.setProperty("--y", base + "px"); e.style.setProperty("--h", alt + "px"); e.style.setProperty("--r", r + "px");
  }
  function dopo() { sfondo(); }
  addEventListener("resize", () => { if (fondale && vista !== "strada") posto(); if (!document.body.classList.contains("in-lobby")) return; const l = document.querySelector(".lobby"), c = l && l.querySelector(".lb-noidoku"); if (c) { if (laterale()) { if (c.parentNode !== l) l.append(c); } else { const g = l.querySelector(".lb-giu"); if (c.parentNode !== g) g.prepend(c); } } allinea(); });
  // sul computer lo sfondo segue appena il mouse
  if (!window.MOTO_RIDOTTO && matchMedia("(hover: hover)").matches) addEventListener("pointermove", e => { if (fondale && document.body.classList.contains("in-lobby")) { fondale.style.setProperty("--mx", (e.clientX / innerWidth - .5).toFixed(3)); fondale.style.setProperty("--my", (e.clientY / innerHeight - .5).toFixed(3)); } }, { passive: true });
  document.addEventListener("click", e => {
    const t = e.target.closest("[data-lobby]"); if (!t) return; const [a, b] = t.dataset.lobby.split(":");
    if (a === "apri") apri(b); else if (a === "chiudi") chiudi(); else if (a === "prec") gira(-1); else if (a === "succ") gira(1); else if (a === "gioca") vai(modo().vista);
  });
  document.addEventListener("keydown", e => { if (!document.body.classList.contains("in-lobby") || !$("#modale").hidden) return; if (e.key === "Escape") chiudi(); else if (!pannello && e.key === "ArrowLeft") gira(-1); else if (!pannello && e.key === "ArrowRight") gira(1); });
  // trascinando la carta di lato si passa alla successiva
  let x0 = null; document.addEventListener("pointerdown", e => { x0 = e.target.closest(".lb-eroe") ? e.clientX : null; }); document.addEventListener("pointerup", e => { if (x0 === null) return; const d = e.clientX - x0; x0 = null; if (Math.abs(d) > 45) gira(d < 0 ? 1 : -1); });
  return { html, dopo, apri, chiudi, rifai, sfondo, allinea, ricorda, eroe, get pannello() { return pannello; } };
})();
