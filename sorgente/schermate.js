// ============================================================
//  30 dic 2026: album, riepilogo delle bustine e profilo (mio e degli amici) con la grafica nuova.
//  Le carte sono quelle della collezione (Zone.htmlCartaZ), i pannelli usano le classi nx-* della home.
// ============================================================
// Oggetti in 3D (fatti con Blender: strumenti/premi3d/premi.py) per i premi e per il livello
const Premi3D = (() => {
  const img = (n, cl = "") => `<img class="og3${cl ? " " + cl : ""}" src="${Ambienti.url("pr-" + n)}" alt="" draggable="false">`;
  // la medaglia: la cornice è l'immagine, il numero lo scrive il gioco. Il metallo cambia salendo.
  const METALLI = ["argento", "viola", "oro", "rosso", "nero"];
  function medaglia(l, soglie = [50, 100, 200, 400], cl = "") { const k = soglie.filter(x => l >= x).length; return `<span class="md3 m-${METALLI[k]}${cl ? " " + cl : ""} c${String(l).length}" title="Livello ${l}">${img("medaglia-" + METALLI[k])}<b>${l}</b></span>`; }
  const quante = (n, x) => `${x}${n ? `<em>${n}</em>` : ""}`;
  // il disegno di un premio: { monete, pot, bustine: { tipo: quante }, serieCaso }
  function premio(p) {
    if (p.pot) return `<span class="ic3 potz">${quante("+" + p.pot, img("potenziatore"))}</span>`;
    if (p.monete && !p.bustine) return `<span class="ic3 mon">${img("monete-" + (p.monete >= 1000 ? 3 : p.monete >= 300 ? 2 : 1))}</span>`;
    if (p.frammenti && !p.bustine) return `<span class="ic3 fra">${img("frammenti")}</span>`;
    const b = p.bustine || {}, tipi = Object.keys(b), tot = tipi.reduce((a, t) => a + b[t], 0), t = ["ultra", "leggendaria", "epica", "mega", "normale"].find(x => tipi.includes(x)) || (p.serieCaso || tipi.length ? "serie" : "normale");
    return `<span class="ic3 bus b-${t}">${tot > 2 ? img("bustina-" + t, "dd") : ""}${tot > 1 ? img("bustina-" + t, "d") : ""}${quante(tot > 1 ? "×" + tot : "", img("bustina-" + t))}</span>`;
  }
  return { img, medaglia, premio };
})();

// 2 gen 2027: i filtri stanno chiusi dietro un tasto, così le carte si vedono subito. Lo usano l'Album e i Mazzi.
// Il numero sul tasto dice quanti filtri sono accesi anche quando sono chiusi.
const Filtri = (() => {
  const aperti = new Set(), cifra = n => n ? `<em>${n}</em>` : "";
  const tasto = (k, n) => `<button class="btn piccolo fl-apri${n ? " primario" : ""}" data-fl-apri="${k}" aria-expanded="${aperti.has(k)}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.600"/><circle cx="8" cy="17" r="2.600"/></svg><span>Filtri</span>${cifra(n)}</button>`;
  const conta = (k, n) => { const b = document.querySelector(`[data-fl-apri="${k}"]`); if (b) b.outerHTML = tasto(k, n); };
  addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-fl-apri]"); if (!b) return; const k = b.dataset.flApri, su = !aperti.has(k); su ? aperti.add(k) : aperti.delete(k); b.setAttribute("aria-expanded", su); b.closest(".fl").classList.toggle("chiusa", !su); });
  return { tasto, conta, classe: k => aperti.has(k) ? "" : " chiusa" };
})();

const Schermate = (() => {
  const n = v => Number(v || 0).toLocaleString("it-IT"), prc = (a, b) => b ? Math.round(a / b * 100) : 0;
  const elencoNomi = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " e " + l[l.length - 1];
  // la mia carta com'è adesso: livello, rarità dopo le ascese, stile, olografica e Ultra
  const mia = (id, o = {}) => { const d = Zone.mieiDati(id); return Zone.htmlCartaZ(id, Object.assign({ d, liv: livello(id), pot: d.p + Zone.mioBonus(id), rar: rarCarta(id), ultra: haUltra(id), olo: haOlo(id), st: Stili.aspetto(id) }, o)); };
  const parola = r => `<span class="rn rn-${r}">${r === "jolly" ? "Jolly" : RARITA[r].nome}</span>`;
  const etichetta = (liv, lode, rar) => `<p class="zg-et">${liv ? `<b>${lode ? "30 e lode" : `Liv. ${liv}`}</b><i> - </i>` : ""}${parola(rar)}</p>`;
  const anello = (p, k, dentro) => `<span class="nx-anello" style="--k:${k}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43"/><circle class="su" cx="50" cy="50" r="43" pathLength="100" stroke-dasharray="${Math.max(0, Math.min(100, p))} 100"/></svg><b>${dentro}</b></span>`;

  // ============================================================ ALBUM
  const DIVISIONI = [
    ["Miti e leggende", ["dei", "norrena", "giappone", "folklore", "inutili"]], ["Magia e tenebre", ["maghi", "creature", "demoni", "elementi", "sogni", "apocalisse"]],
    ["Film, cartoni e giochi", ["eroi", "db", "starwars", "simpson", "spongebob", "rickmorty", "barbapapa", "winx", "ninjago", "cars", "minecraft", "arcade"]],
    ["Avventura e fantascienza", ["nueve", "farwest", "pirati", "cyborg", "alieni"]], ["Arte, mondo e Jolly", ["mestieri", "paesi", "brand", "carte", "colori", "arte", "circo", "commedia", "natale", "ospiti"]],
  ];
  // una serie aggiunta in futuro e non ancora messa in un gruppo finisce in «Altre serie»
  const divisioni = () => { const m = new Set(DIVISIONI.flatMap(d => d[1])), altre = ORDINE_SERIE.filter(k => !m.has(k)); return DIVISIONI.concat(altre.length ? [["Altre serie", altre]] : []).map(([t, l]) => [t, l.filter(k => SERIE[k])]); };
  const ordineSerie = () => divisioni().flatMap(d => d[1]);
  const VEDI = [["", "Tutte"], ["finire", "Da finire"], ["fatte", "Complete"], ["pot", "Da potenziare"], ["olo", "Olografiche"], ["ultra", "Ultra"], ["lode", "30 e lode"]];
  let quante = 60, yIndice = 0;
  const rarOra = c => S.carte[c.id] ? rarCarta(c.id) : c.rarita;
  const perValore = (a, b) => (!!b.ultra - !!a.ultra) || rangoRarita(rarOra(b)) - rangoRarita(rarOra(a)) || a.nome.localeCompare(b.nome);   // la carta con l'Ultra per prima, anche se non ce l'hai
  const facce = id => statSerie(id).carte.slice().sort((a, b) => (S.carte[b.id] ? 1 : 0) - (S.carte[a.id] ? 1 : 0) || perValore(a, b)).slice(0, 3).map(c => S.carte[c.id] ? `<img src="${imgMini(c.id)}" alt="" loading="lazy" draggable="false">` : `<i>?</i>`).join("");
  function tessera(id) {
    const se = SERIE[id], st = statSerie(id), fatta = st.mie === st.tot;
    return `<button class="al-t${fatta ? " fatta" : ""}" data-filtro="${id}" data-fx="spinta" style="--c:${se.colore}" aria-label="${esc(se.nome)}: ${st.mie} carte su ${st.tot}"><span class="al-f">${facce(id)}</span><span class="al-tx"><b>${esc(se.nome)}</b><small>${fatta ? "Completa" : `${st.mie}/${st.tot}`}</small></span><i class="al-p"><i style="width:${st.pct}%"></i></i></button>`;
  }
  function cella(c) {
    const id = c.id, nome = esc(c.nome);
    if (S.carte[id]) {
      const q = infoCarta(id), sq = squadreDi(id);
      return `<div class="zg-c al-c"><div class="zg-q"><button class="zc" data-dettaglio="${id}" aria-label="${nome}, livello ${q.liv}: apri">${mia(id)}</button>${q.puoi ? `<button class="zg-su" data-azione="potenzia-qui" data-id="${id}" aria-label="${nome}: potenzia al livello ${q.liv + 1}" title="Potenzia: ${q.servePot} potenziatori e ${q.serveMon} monete"><i></i><i></i><svg viewBox="0 0 48 52" aria-hidden="true"><path d="M24 2 46 24v12L24 15 2 36V24z"/><path d="M24 20 40 36v10L24 31 8 46V36z"/></svg></button>` : ""}${sq.length ? `<span class="al-mz" title="È in un tuo mazzo">Mazzo ${sq.join(" e ")}</span>` : ""}</div>${etichetta(q.liv, haLode(id), rarCarta(id))}</div>`;
    }
    const costo = Frammenti.COSTO[c.rarita];
    return `<div class="zg-c al-c manca"><div class="zg-q"><button class="zc" ${S.admin ? "disabled" : `data-mistero="${id}"`} aria-label="Carta da scoprire${S.admin ? "" : `: crea con ${costo} frammenti`}"><i class="rt rt-noi"></i>${S.admin ? "" : `<span class="al-costo${Frammenti.quanti() >= costo ? " ok" : ""}">◈ ${n(costo)}</span>`}</button></div>${etichetta(0, 0, c.rarita)}</div>`;
  }
  // quante tessere per riga sul computer, per non lasciarne una da sola in fondo
  const colonne = q => q % 5 === 0 ? 5 : q % 4 === 0 ? 4 : q % 3 === 0 ? 3 : 4, tessere = l => `<div class="al-g" style="--n:${colonne(l.length)}">${l.map(tessera).join("")}</div>`;
  const griglia = l => `<div class="zg">${l.map(cella).join("")}</div>`;
  const filtrando = () => { const f = filtri.album; return !!(f.ruolo || f.cerca || ["pot", "olo", "ultra", "lode"].includes(f.vedi)); };
  const passa = c => { const f = filtri.album, v = f.vedi, id = c.id; return S.carte[id] && passaFiltri(c, f) && (v !== "pot" || infoCarta(id).pronta) && (v !== "olo" || haOlo(id)) && (v !== "ultra" || haUltra(id)) && (v !== "lode" || haLode(id)); };
  function barra() {
    const f = filtri.album, su = possedute().filter(c => infoCarta(c.id).pronta).length;
    const scelti = (f.ruolo ? 1 : 0) + (f.vedi && f.vedi !== "pot" ? 1 : 0);
    return `<div class="fl${Filtri.classe("album")}"><div class="fl-r su"><input type="search" class="fl-cerca" data-cerca="album" value="${esc(f.cerca)}" placeholder="Cerca carta, persona o serie" autocomplete="off" aria-label="Cerca nell'album">${Filtri.tasto("album", scelti)}<button class="fl-b f-su" data-al-vedi="${f.vedi === "pot" ? "" : "pot"}" aria-pressed="${f.vedi === "pot"}" aria-label="Da potenziare: ${su}" title="Da potenziare">▲ <b>${su}</b></button></div>
      <div class="fl-altro"><div><div class="fl-r al-v">${VEDI.filter(([k]) => k !== "pot").map(([k, t]) => `<button class="fl-b" data-al-vedi="${k}" aria-pressed="${(f.vedi || "") === k}">${t}</button>`).join("")}</div>
      <div class="fl-r al-ab"><span>Abilità</span><label class="fl-s${f.ruolo ? " si" : ""}"><select data-filtra-ruolo="album" aria-label="Filtra per abilità"><option value="">Tutte le abilità</option>${Object.entries(Zone.PAROLE).map(([k, r]) => `<option value="${k}"${f.ruolo === k ? " selected" : ""}>${esc(r.n)}</option>`).join("")}</select></label></div></div></div></div>`;
  }
  function eroe() {
    const mie = possedute().length, tot = CARTE.length, p = prc(mie, tot), conta = f => possedute().filter(c => f(c.id)).length, fatte = ORDINE_SERIE.filter(k => { const s = statSerie(k); return s.mie === s.tot; }).length;
    const v = [[`${fatte}<small>/${ORDINE_SERIE.length}</small>`, "serie complete"], [conta(haOlo), "olografiche"], [conta(haUltra), "Ultra"], [conta(haLode), "30 e lode"]].concat(S.admin ? [] : [[n(Frammenti.quanti()), "frammenti ◈"]]);
    return `<div class="al-eroe">${anello(p, "#4fe0ff", `${p}%`)}<div><h2><b>${mie}</b>/${tot} carte</h2><dl>${v.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl></div></div>`;
  }
  function indice() {
    const f = filtri.album, q = normCerca(f.cerca);
    if (filtrando()) {
      const serie = q ? ordineSerie().filter(k => normCerca(SERIE[k].nome).includes(q)) : [], l = CARTE.filter(passa).sort((a, b) => f.vedi === "pot" ? (infoCarta(b.id).puoi ? 1 : 0) - (infoCarta(a.id).puoi ? 1 : 0) || perValore(a, b) : perValore(a, b));
      return `${serie.length ? `<div class="nx-tit"><h3>Serie</h3></div>${tessere(serie)}` : ""}${l.length || !serie.length ? `<div class="nx-tit"><h3>${l.length} ${l.length === 1 ? "carta trovata" : "carte trovate"}</h3></div>` : ""}
        ${l.length ? griglia(l.slice(0, quante)) : serie.length ? "" : `<p class="nx-nota">${f.vedi === "pot" ? "Nessuna carta da potenziare per ora: i potenziatori arrivano dai doppioni che trovi nelle bustine." : "Nessuna delle tue carte ha queste caratteristiche."}</p>`}${l.length > quante ? `<div class="azioni centro"><button class="btn" data-al-altre>Mostra altre ${Math.min(60, l.length - quante)}</button></div>` : ""}`;
    }
    const ok = k => { const s = statSerie(k); return f.vedi === "finire" ? s.mie < s.tot : f.vedi === "fatte" ? s.mie === s.tot : true; };
    const gruppi = divisioni().map(([t, l]) => [t, l.filter(ok), l]).filter(g => g[1].length);
    if (!gruppi.length) return `<p class="nx-nota">${f.vedi === "fatte" ? "Non hai ancora completato una serie: le trovi tutte sotto «Da finire»." : "Hai completato tutte le serie!"}</p>`;
    return gruppi.map(([t, l, tutte]) => { const s = tutte.map(statSerie), a = s.reduce((x, y) => x + y.mie, 0), b = s.reduce((x, y) => x + y.tot, 0); return `<div class="nx-tit"><h3>${t}</h3><span>${a}/${b}</span></div>${tessere(l)}`; }).join("") + (f.vedi ? "" : multiverso());
  }
  function paginaSerie(id) {
    const se = SERIE[id], st = statSerie(id), o = ordineSerie(), i = o.indexOf(id), vai = (k, t, cl) => `<button class="al-vai ${cl}" data-filtro="${k}" data-fx="salto">${t}</button>`;
    // le rarità contano la rarità di adesso: una comune salita a leggendaria con l'Ascesa conta tra le leggendarie
    const rar = [...ORDINE_RARITA, "jolly"].slice().reverse().filter(r => st.carte.some(c => rarOra(c) === r)).map(r => { const l = st.carte.filter(c => rarOra(c) === r); return `<span>${parola(r)} <b>${l.filter(c => S.carte[c.id]).length}/${l.length}</b></span>`; }).join("");
    return `<div class="al-s" style="--c:${se.colore}"><div class="al-testa"><span class="al-f">${facce(id)}</span><button class="md-ind" data-filtro="" aria-label="Torna a tutte le serie">‹</button>
      <div class="al-ti"><h2>${esc(se.nome)}</h2><p>${esc(se.desc)}</p><span class="nx-barra"><i style="--p:${st.pct}%"></i><b>${st.mie === st.tot ? "Serie completa" : `${st.mie}/${st.tot} carte`}</b></span><div class="al-rar">${rar}</div>${se.jolly ? "" : `<p class="al-bonus">Con 4 carte ${esc(se.nome)} nel mazzo, quelle carte partono con <b>+1</b>.</p>`}</div></div>
      ${griglia(st.carte.slice().sort(perValore))}
      <div class="al-navi">${vai(o[(i - 1 + o.length) % o.length], `‹ ${esc(SERIE[o[(i - 1 + o.length) % o.length]].nome)}`, "sx")}${vai("", "Tutte le serie", "su")}${vai(o[(i + 1) % o.length], `${esc(SERIE[o[(i + 1) % o.length]].nome)} ›`, "dx")}</div></div>`;
  }
  // gli amici che esistono in più versioni; quelle che non hai trovato restano un punto di domanda
  function multiverso() {
    const per = {}; for (const c of CARTE) if (c.persona) (per[c.persona] = per[c.persona] || []).push(c);
    const l = Object.entries(per).filter(([, x]) => x.length >= 2).map(([p, x]) => ({ p, x: x.sort((a, b) => ORDINE_SERIE.indexOf(a.serie) - ORDINE_SERIE.indexOf(b.serie)), m: x.filter(c => S.carte[c.id]).length })).sort((a, b) => b.m - a.m || a.p.localeCompare(b.p));
    if (!l.length) return "";
    return `<details class="nx-info al-multi"><summary>Multiverso: gli amici in più versioni</summary><div class="mv-lista">${l.map(y => `<div class="mv-persona"><div class="mv-testa"><b>${esc(y.p)}</b><small>${y.m}/${y.x.length} versioni</small></div><div class="mv-carte">${y.x.map(c => S.carte[c.id]
      ? `<button class="mv-carta" data-dettaglio="${c.id}" style="--c:${SERIE[c.serie].colore}" title="${esc(SERIE[c.serie].nome)}"><img src="${imgMini(c.id)}" alt="" loading="lazy"><span>${esc(c.nome)}</span></button>` : `<span class="mv-carta buia" style="--c:${SERIE[c.serie].colore}" title="Da trovare (${esc(SERIE[c.serie].nome)})"><i>?</i><span>${esc(SERIE[c.serie].nome)}</span></span>`).join("")}</div></div>`).join("")}</div></details>`;
  }
  function album() {
    if (albumScheda !== "carte") return `<section class="al">${albumScheda === "trofei" ? Trofei.html() : Scambi.html()}</section>`;
    if (filtroAlbum && !SERIE[filtroAlbum]) filtroAlbum = "";
    return `<section class="al">${htmlConfrontoAlbum()}${filtroAlbum ? paginaSerie(filtroAlbum) : eroe() + barra() + `<div class="al-corpo">${indice()}</div>`}</section>`;
  }
  // aprire una serie porta in cima alla sua pagina; tornando indietro ritrovi il punto dell'elenco
  function apriSerie(k) { if (!filtroAlbum) yIndice = scrollY; filtroAlbum = k; disegna(); scrollTo(0, k ? 0 : yIndice); }
  // le carte accanto a questa (frecce del dettaglio): nell'ordine in cui le vedi nella pagina
  function vicine(id) { const l = [...new Set([...document.querySelectorAll("#vista .al-c [data-dettaglio]")].map(b => b.dataset.dettaglio))], i = l.indexOf(id), q = l.length; return q > 1 && i >= 0 ? { prec: l[(i - 1 + q) % q], succ: l[(i + 1) % q], i, n: q } : null; }

  // ============================================================ RIEPILOGO DELLE BUSTINE
  // Esempio: esce Fuego Ultra e Gokiele olografica → «Hai trovato Fuego Ultra!» e sotto «Hai trovato Gokiele Olografica!»
  function titoloEsiti(g) {
    const nomi = f => g.filter(f).map(x => `<b>${esc(PER_ID[x.id].nome)}</b>`), ul = nomi(x => x.ultra), ol = nomi(x => x.olo && !x.ultra), due = nomi(x => x.olo && x.ultra), nu = g.filter(x => x.nuova);
    const righe = [];
    const solo = ul.filter(x => !due.includes(x));
    if (due.length) righe.push(["ul", `Hai trovato ${elencoNomi(due)} <em>Ultra</em> e <em class="ol">${due.length > 1 ? "Olografiche" : "Olografica"}</em>!`]);
    if (solo.length) righe.push(["ul", `Hai trovato ${elencoNomi(solo)} <em>Ultra</em>!`]);
    if (ol.length) righe.push(["ol", `Hai trovato ${elencoNomi(ol)} <em class="ol">${ol.length > 1 ? "Olografiche" : "Olografica"}</em>!`]);
    if (!righe.length) {
      const top = nu.slice().sort((a, b) => rangoRarita(PER_ID[b.id].rarita) - rangoRarita(PER_ID[a.id].rarita))[0];
      righe.push(["", nu.length ? nu.length === 1 ? `Nuova carta: <b>${esc(PER_ID[top.id].nome)}</b>!` : `${nu.length} carte nuove!` : "Tutti doppioni: potenziatori in arrivo"]);
    }
    return righe.map(([k, t]) => `<p class="rs-t ${k}">${t}</p>`).join("");
  }
  function riepilogo(entrata) {
    const u = ultimaBustina; if (!u) { chiudiApertura(); return; }
    if (apertura || !$("#apertura").hidden) chiudiApertura(true);
    if ($("#modale-corpo .apertura2d")) chiudiModale();
    const T = TIPI_BUSTINA[u.tipo] || {}, resta = S.inventario[u.tipo] || 0, gr = {}, blocco = !!u.blocco;
    // in un blocco le copie della stessa carta stanno in una casella sola (×3)
    u.esiti.forEach((e, i) => {
      const k = blocco ? e.id : i, g = gr[k] || (gr[k] = { id: e.id, n: 0, nuova: false, pot: 0, extra: 0, framm: 0, olo: false, ultra: false, pronta: false });
      g.n++; g.nuova = g.nuova || !!e.nuova; g.pot += e.nuova ? 0 : e.pot || 0; g.extra += e.extra || 0; g.framm += e.framm || 0; g.olo = g.olo || !!e.olo; g.ultra = g.ultra || !!e.ultra; g.pronta = g.pronta || !!e.pronta; g.i = i; g.liv = e.liv; g.lode = e.lode;
    });
    const val = g => (g.ultra ? 90 : g.olo ? 60 : 0) + rangoRarita(PER_ID[g.id].rarita) * 5 + (g.nuova ? 1 : 0), l = Object.values(gr).sort((a, b) => val(b) - val(a) || a.i - b.i), som = k => l.reduce((t, g) => t + g[k], 0), nuove = l.filter(g => g.nuova).length;
    const chip = [[l.reduce((t, g) => t + g.n, 0), "carte", ""], [nuove, nuove === 1 ? "nuova" : "nuove", "nu"], [som("pot") && `+${n(som("pot"))}`, "potenziatori", "po"], [som("extra") && `+${n(som("extra"))}`, "monete", "mo"], [som("framm") && `+${n(som("framm"))}`, "frammenti", "fr"], [u.su, "livello del pass", "pa"]].filter((x, i) => !i || x[0]);
    const pill = g => [g.ultra && `<span class="rs-p ul">Ultra</span>`, g.olo && `<span class="rs-p ol">Olografica</span>`, g.nuova && `<span class="rs-p nu">Nuova</span>`, g.pot && `<span class="rs-p po">+${g.pot} ${blocco ? "pot." : g.pot > 1 ? "potenziatori" : "potenziatore"}</span>`, g.extra && `<span class="rs-p mo">+${n(g.extra)} monete</span>`, g.framm && `<span class="rs-p fr">+${g.framm} ◈</span>`, g.pronta && `<span class="rs-p su">Può salire di livello</span>`].filter(Boolean).join("");
    setTimeout(() => mostraAvviso.libera(), 0);
    apriModale(`<div class="riepilogo-bustina rs${blocco ? " blocco" : ""}${ridotto || blocco && entrata ? "" : " entra"}" style="--c:${T.colore || "#35d6ff"}">
      <header><small>${blocco ? `${u.blocco} × ` : ""}${esc(T.nome || "Bustina")}</small>${titoloEsiti(l)}<div class="rs-chip">${chip.map(([a, b, k]) => `<span class="${k}"><b>${a}</b> ${b}</span>`).join("")}</div></header>
      <div class="rs-g">${l.map((g, k) => `<button type="button" class="rb-carta rs-c${g.ultra ? " ul" : g.olo ? " ol" : ""} r-${rarCarta(g.id)}" data-rb-carta="${g.i}" style="--k:${Math.min(k, 30)}" aria-label="${esc(PER_ID[g.id].nome)}: apri"><span class="rs-q"><span class="zc">${mia(g.id, { liv: g.liv || livello(g.id), subito: 1 })}</span>${g.n > 1 ? `<i class="rs-n">×${g.n}</i>` : ""}</span><b class="rs-nome">${esc(PER_ID[g.id].nome)}</b><span class="rs-pp">${pill(g)}</span></button>`).join("")}</div>
      <div class="azioni centro">${blocco ? `${resta > 1 ? `<button class="btn primario" data-fx="onda" data-azione="altro-blocco">Apri altre ${quanteInBlocco(u.tipo)} insieme · ne hai ${resta}</button>` : ""}${resta === 1 ? `<button class="btn primario" data-fx="onda" data-azione="altra-bustina">Apri l'ultima</button>` : ""}`
        : resta > 0 ? `<button class="btn primario" data-fx="onda" data-azione="altra-bustina">Apri un'altra · ne hai ${resta}</button>` : ""}<button class="btn ${resta > 0 ? "" : "primario"}" data-azione="chiudi-riepilogo">Chiudi</button></div></div>`, { bloccata: true, tipo: "bustina" });
    if (blocco && entrata && !ridotto) Blocco.svela($("#modale-corpo .rs"), l.map(g => g.ultra || g.olo || rarCarta(g.id) === "leggendaria")); else if (blocco) SerieCompleta.svuota();
  }

  // ============================================================ PROFILO
  let scheda = "profilo", posto = -1, cercaV = "";
  const quando = t => { const m = Math.round((Date.now() - t) / 60000); return m < 60 ? `${Math.max(1, m)} min fa` : m < 1440 ? `${Math.round(m / 60)} h fa` : `${Math.round(m / 1440)} g fa`; };
  // la testata è la stessa per tutti: sfondo della vetrina, avatar con la cornice, nome colorato, titolo e medaglia del livello
  const testata = d => `<header class="pf-eroe ${Cosmetici.classeSfondo(d.sfondo)}"><i class="pf-luce"></i>${Cosmetici.avatar(d.avatar, d.cornice, "grande")}<div class="pf-chi"><small>${d.sopra}</small><h2 class="${Cosmetici.classeNome(d.stile)}">${esc(d.nome)}</h2>${d.titolo ? `<span class="pf-titolo">${esc(d.titolo)}</span>` : ""}</div>${d.livello ? `<${d.mio ? `button data-azione="livello-pagina" title="Livelli e premi"` : "span"} class="pf-liv">${Premi3D.medaglia(d.livello)}${d.mio && Livello.daRiscuotere().length ? `<em>${Livello.daRiscuotere().length} ${Livello.daRiscuotere().length === 1 ? "premio" : "premi"}</em>` : ""}</${d.mio ? "button" : "span"}>` : ""}</header>`;
  function cartaVetrina(id, d) {
    const c = PER_ID[id]; if (d.mio) return { h: mia(id, { grande: 1 }), e: etichetta(livello(id), haLode(id), rarCarta(id)) };
    const x = (Array.isArray(d.dett) ? d.dett : []).find(y => y && y.id === id) || {}, liv = Math.min(LIVELLO_MAX, num(x.liv) || 1), rar = rarDopo(c.rarita, num(x.asc));
    return { h: Zone.htmlCartaZ(id, { grande: 1, liv, rar, olo: !!x.olo, ultra: !!x.ultra && !!c.ultra, st: { c: typeof x.cc === "string" && (Cosmetici.CAT[x.cc] || x.cc === Cosmetici.MAESTRO) ? x.cc : "" } }), e: etichetta(liv, !!x.lode, rar) };
  }
  function vetrina(d) {
    const v = (d.vetrina || []).filter(id => PER_ID[id]);
    return `<div class="pf-vetrina">${[0, 1, 2].map(i => { const id = v[i], x = id && cartaVetrina(id, d), dentro = id ? `<span class="zc">${x.h}</span><b>${esc(PER_ID[id].nome)}</b>${x.e}` : `<span class="zc vuota"><i>${d.mio ? "+" : ""}</i></span><b>${d.mio ? "Scegli una carta" : "Posto vuoto"}</b>`;
      return d.mio ? `<button class="pf-v${posto === i ? " sel" : ""}" data-pf-posto="${i}" aria-label="Posto ${i + 1} della vetrina${id ? `: ${esc(PER_ID[id].nome)}, cambia` : ": scegli una carta"}">${dentro}</button>` : id ? `<div class="pf-v">${dentro}</div>` : `<div class="pf-v">${dentro}</div>`; }).join("")}</div>`;
  }
  function sceltaVetrina() {
    if (posto < 0) return ""; const q = normCerca(cercaV), id = Vetrina.lista()[posto], l = possedute().filter(c => !q || normCerca(c.nome).includes(q) || normCerca(c.persona).includes(q)).sort((a, b) => rangoRarita(rarCarta(b.id)) - rangoRarita(rarCarta(a.id)) || livello(b.id) - livello(a.id) || a.nome.localeCompare(b.nome));
    return `<div class="pf-scegli"><div class="fl-r su"><input type="search" id="pf-cerca" class="fl-cerca" value="${esc(cercaV)}" placeholder="Cerca la carta da mostrare" autocomplete="off" aria-label="Cerca la carta da mostrare">${id ? `<button class="fl-b" data-pf-metti="">Togli</button>` : ""}<button class="fl-b" data-pf-posto="-1">Chiudi</button></div><div class="pf-lista">${l.slice(0, 60).map(c => `<button data-pf-metti="${c.id}" aria-pressed="${id === c.id}" title="${esc(c.nome)}"><img src="${imgMini(c.id)}" alt="" loading="lazy"><span>${esc(c.nome)}</span></button>`).join("")}</div>${l.length > 60 ? `<p class="nx-nota">Altre ${l.length - 60}: scrivi il nome per trovarle.</p>` : ""}</div>`;
  }
  function numeri(d) {
    const g = num(d.vittorie) + num(d.sconfitte), v = [[n(d.vittorie), "vittorie"], [`${prc(num(d.vittorie), g)}%`, `su ${n(g)} partite`], [esc(Gradi.nome(num(d.punti))), "grado"], [`${n(d.stelle)} ★`, "maestria"]];
    if (d.carte != null) v.push([`${n(d.carte)}<small>/${CARTE.length}</small>`, "carte"]);
    if (num(d.arenaMax) || num(d.arene)) v.push([`${num(d.arenaMax)}<small>/7</small>`, "record in Arena"]);
    const fav = PER_ID[d.preferita], se = SERIE[d.serie];
    return `<dl class="pf-num">${v.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>${fav || se ? `<div class="pf-pref">${fav ? `<div><i style="background-image:url(${imgMini(fav.id)})"></i><span><small>Carta più usata</small><b>${esc(fav.nome)}</b></span></div>` : ""}${se ? `<div style="--c:${se.colore}"><i class="se">${se.simbolo}</i><span><small>Serie preferita</small><b>${esc(se.nome)}</b></span></div>` : ""}</div>` : ""}`;
  }
  const tit = (t, s = "") => `<div class="nx-tit"><h3>${t}</h3>${s ? `<span>${s}</span>` : ""}</div>`;
  const miei = () => ({ mio: true, vetrina: Vetrina.lista(), livello: S.lv ? Livello.info().liv : 1, punti: Gradi.mieiPunti(), vittorie: S.stats.vittorie, sconfitte: S.stats.sconfitte, stelle: Maestria.totaleStelle(), preferita: Vetrina.preferita(), serie: Vetrina.seriePreferita(), arenaMax: S.stats.arenaMax, arene: S.stats.arene, carte: possedute().length });
  function schedaProfilo() {
    const st = Array.isArray(S.storico) ? S.storico : [], d = miei();
    return `${tit("La tua vetrina", "tocca un posto per cambiarlo")}${vetrina(d)}${sceltaVetrina()}${tit("I tuoi numeri")}${numeri(d)}${tit("Ultime partite")}
      ${st.length ? `<ul class="pf-storico">${st.map(p => `<li class="${p.vinto ? "vinta" : "persa"}"><b>${p.vinto ? "Vinta" : "Persa"}</b><span>${esc(p.tipo)}${p.nome ? ` · ${esc(p.nome)}` : ""}</span><small>${quando(p.t)}</small></li>`).join("")}</ul>` : `<p class="nx-nota">Qui compaiono le tue ultime 10 partite: giocane una.</p>`}`;
  }
  function schedaAspetto() {
    const s = Cosmetici.stato(), miei = Trofei.titoliPresi(), ora = Trofei.titoloAttuale(), restano = Trofei.titoliTotali() - miei.length, av = S.profilo.avatar;
    const cosm = (tipo, titolo, mostra) => { const l = Object.keys(Cosmetici.CAT).filter(id => Cosmetici.CAT[id].tipo === tipo && Cosmetici.ha(id)), tot = Object.keys(Cosmetici.CAT).filter(id => Cosmetici.CAT[id].tipo === tipo).length;
      return `${tit(titolo, `${l.length}/${tot}`)}<div class="pf-cosm ${tipo}">${["", ...l].map(id => `<button data-cosm-usa="${tipo}:${id}" aria-pressed="${(s[tipo] || "") === id}">${mostra(id)}<small>${id ? esc(Cosmetici.CAT[id].nome) : "Nessuno"}</small></button>`).join("")}</div>${l.length < tot ? `<p class="nx-nota">Gli altri si trovano nel negozio, con i livelli, i gradi e l'Arena.</p>` : ""}`; };
    return `<form id="form-modifica">${tit("Nome e avatar")}<div class="fl-r su"><input id="nome-modifica" class="fl-cerca" maxlength="20" value="${esc(S.profilo.nome || "")}" aria-label="Nome in gioco"><button class="btn primario" data-fx="onda" type="submit">Salva</button></div>${htmlSceltaAvatar(avatarScelto)}</form>
      ${S.admin ? "" : `${tit("Titolo", ora ? `ora sei «${esc(ora)}»` : "nessuno")}${miei.length ? `<div class="pf-titoli"><button type="button" data-titolo-profilo="" aria-pressed="${!ora}">Nessuno</button>${miei.map(t => `<button type="button" data-titolo-profilo="${t.id}" aria-pressed="${t.id === S.titolo}" title="${esc(t.nome)}">${esc(t.titolo)}</button>`).join("")}</div>` : `<p class="nx-nota">Non hai ancora titoli: li dà ogni trofeo che conquisti.</p>`}${restano > 0 ? `<p class="nx-nota">Altri ${restano} titoli si sbloccano con i trofei. <button type="button" class="link" data-azione="vai-trofei">Vedi i trofei</button></p>` : ""}
      ${cosm("cornice", "Cornice dell'avatar", id => Cosmetici.avatar(av, id))}${cosm("nome", "Colore del nome", id => `<b class="${Cosmetici.classeNome(id)}">${esc((S.profilo.nome || "Nome").slice(0, 12))}</b>`)}${cosm("sfondo", "Sfondo del profilo", id => `<i class="${Cosmetici.classeSfondo(id)}"></i>`)}<p class="nx-nota">Le cornici delle carte si mettono dal dettaglio di ogni carta, il dorso da Carte › Mazzi.</p>`}`;
  }
  function schedaImpostazioni() {
    return `${tit("Animazioni e grafica")}
      ${segmento("velocita", "Velocità animazioni", [["normale", "Normale"], ["veloce", "Veloce"], ["turbo", "Turbo"]], "Bustine e menu.")}
      ${segmento("ritmo", "Ritmo della battaglia", [["calmo", "Calmo"], ["normale", "Normale"], ["veloce", "Veloce"]], "Quanto tempo hai per vedere cosa fa ogni carta quando si gira.")}
      ${window.MOTO_CHIESTO ? segmento("moto", "Animazioni complete", [["1", "Sì"], ["0", "No"]], "Questo dispositivo è impostato per ridurre le animazioni, quindi il gioco ne toglie molte. Con «Sì» le vedi tutte. Vale per questo dispositivo.") : ""}
      ${segmento("effetti", "Effetti speciali", [["true", "Sì"], ["false", "No"]], "Lampi ed esplosioni quando apri le bustine e in battaglia.")}
      ${segmento("mosse", "Mosse all'entrata", [["true", "Sì"], ["false", "No"]], "In battaglia ogni carta entra in campo con la sua mossa finale. Con «No» si gira e basta, e la partita è più rapida.")}
      ${segmento("grafica", "Grafica", [["alta", "3D alta"], ["bassa", "3D leggera"], ["2d", "2D"]], "Se il telefono scalda o va a scatti, prova la leggera o il 2D.")}
      ${tit("Audio", "solo su questo dispositivo")}
      ${segmento("musica", "Musica", [["0", "No"], ["30", "Bassa"], ["60", "Media"], ["100", "Alta"]], "Tre brani originali nei menu; in battaglia si spegne e restano i suoni.")}
      ${segmento("suoni", "Suoni", [["0", "No"], ["40", "Bassi"], ["80", "Medi"], ["100", "Alti"]], "Bottoni, carte e bustine.")}
      ${tit("Amici")}${segmento("guarda", "Fatti guardare", [["true", "Sì"], ["false", "No"]], "Gli amici possono vedere le tue partite mentre giochi. Nelle sfide dal vivo le carte in mano restano coperte.")}`;
  }
  function schedaAccount() {
    const cloud = Archivio.modo === "cloud", sb = !!window.NOIVERSO_SUPABASE, app = matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches || navigator.standalone;
    const riga = (t, s, b) => `<div class="pf-riga"><div><b>${t}</b><small>${s}</small></div>${b}</div>`;
    return `${tit("Account", S.admin ? "admin" : cloud ? (sb ? esc(Archivio.nomeAccount) : "Claude") : "solo su questo dispositivo")}
      ${S.admin ? riga("Pannello admin", "Codici, immagini, pass e bilanciamento.", `<button class="btn oro" data-fx="salto" data-azione="vai-admin">Apri</button>`) : ""}
      ${Archivio.proprietario && cloud ? (S.admin ? riga("Il tuo profilo", "Torni alle tue carte e alle tue monete.", `<button class="btn" data-fx="onda" data-azione="esci-admin">Torna al tuo profilo</button>`) : riga("Modalità admin", "Monete infinite e tutte le carte, fuori dalla classifica.", `<button class="btn oro" data-fx="coriandoli" data-azione="entra-admin">Passa ad admin</button>`)) : ""}
      ${sb && !app ? riga("App sul telefono", "Il gioco a schermo intero, con la sua icona.", `<a class="btn oro" data-fx="salto" href="installa.html" target="_blank" rel="noopener">Installa l'app</a>`) : ""}
      ${riga("Tutorial", "Il giro guidato delle schermate.", `<button class="btn" data-fx="salto" data-azione="rifai-tutorial">Rifai il tutorial</button>`)}
      ${riga(cloud ? "Schermata di accesso" : "Giocatore", cloud ? "Torni alla pagina iniziale, senza uscire dall'account." : "Passa a un altro giocatore su questo dispositivo.", `<button class="btn" data-fx="salto" data-azione="vai-accesso">${cloud ? "Torna all'accesso" : "Cambia giocatore"}</button>`)}
      ${sb ? riga("Esci dall'account", "Serve solo se il dispositivo non è tuo: la prossima volta dovrai rimettere la password.", `<button class="btn" data-fx="scuoti" data-azione="esci-account">Esci</button>`) : ""}`;
  }
  const SCHEDE = [["profilo", "Profilo"], ["aspetto", "Personalizza"], ["impostazioni", "Impostazioni"], ["account", "Account"]];
  function profilo(sch) {
    const gia = !$("#modale").hidden && $("#modale-corpo .pf.mio"), sc = $(".modale-scatola"), y = gia ? sc.scrollTop : 0;
    if (!gia) { avatarScelto = avatarValido(S.profilo.avatar) ? S.profilo.avatar : ""; posto = -1; cercaV = ""; scheda = sch || (!S.profilo.avatar && possedute().length ? "aspetto" : "profilo"); } else if (sch) scheda = sch;
    if (S.admin && scheda === "profilo") scheda = "account";
    const c = Cosmetici.stato(), corpo = { profilo: schedaProfilo, aspetto: schedaAspetto, impostazioni: schedaImpostazioni, account: schedaAccount }[scheda]();
    apriModale(`<div class="pf mio">${testata({ mio: true, sopra: S.admin ? "Account admin" : "Il tuo profilo", nome: S.profilo.nome || "Giocatore", avatar: S.profilo.avatar, cornice: S.admin ? "" : c.cornice, stile: S.admin ? "" : c.nome, sfondo: S.admin ? "" : c.sfondo, titolo: S.admin ? "" : Trofei.titoloAttuale(), livello: S.admin || !S.lv ? 0 : Livello.info().liv })}
      <div class="nx-schede" role="tablist" style="--n:${S.admin ? 3 : 4}">${SCHEDE.filter(x => !S.admin || x[0] !== "profilo").map(([k, t]) => `<button role="tab" data-pf-scheda="${k}" aria-selected="${k === scheda}">${t}</button>`).join("")}</div><div class="pf-corpo">${corpo}</div></div>`, { senzaEntrata: !!gia, tipo: "profilo" });
    if (gia && !sch) sc.scrollTop = y;
  }
  // il profilo di un amico: la stessa pagina, con le cose che puoi fare con lui
  function amico(r) {
    if (!r) return; const altro = r.id && r.id !== Archivio.uid, lib = altro && !S.admin && Online.elenco().some(x => x.id === r.id && x.stato === "libero");
    apriModale(`<div class="pf">${testata({ sopra: "Giocatore", nome: String(r.nome || "Giocatore"), avatar: String(r.avatar || ""), cornice: r.cornice, stile: r.stileNome, sfondo: r.sfondo, titolo: r.titolo, livello: num(r.livello) || 1 })}
      <div class="pf-corpo">${altro ? `<div class="pf-az">${lib ? `<button class="btn primario" data-sfida-vivo="${esc(r.id)}">Sfidalo dal vivo</button>` : ""}<button class="btn${lib ? "" : " primario"}" data-fx="spinta" data-album-amico="${esc(r.id)}">Vedi il suo album</button>${Chat.htmlTastoScrivi(r)}${Regali.htmlTasto(r)}</div>` : ""}${tit("La sua vetrina")}${vetrina({ vetrina: r.vetrina || [], dett: r.vetrinaDett })}${tit("I suoi numeri")}${numeri({ punti: r.punti, vittorie: r.vittorie, sconfitte: r.sconfitte, stelle: r.stelle, preferita: r.preferita, serie: r.seriePref, arenaMax: r.arenaMax, arene: r.arene, carte: r.carte == null ? null : num(r.carte) })}</div></div>`, { tipo: "profilo" });
  }

  // ---------- comandi ----------
  document.addEventListener("click", e => {
    const t = e.target.closest("[data-al-vedi],[data-al-altre],[data-pf-scheda],[data-pf-posto],[data-pf-metti],.pf [data-avatar]"); if (!t) return;
    if (t.dataset.alVedi !== undefined) { filtri.album.vedi = t.dataset.alVedi; quante = 60; disegna(); }
    else if (t.dataset.alAltre !== undefined) { quante += 60; disegnaQuieto(); }
    else if (t.dataset.pfScheda) profilo(t.dataset.pfScheda);
    else if (t.dataset.pfPosto !== undefined) { const i = +t.dataset.pfPosto; posto = posto === i ? -1 : i; cercaV = ""; profilo(); }
    else if (t.dataset.pfMetti !== undefined) { const i = posto; posto = -1; Vetrina.metti(i, t.dataset.pfMetti); }
    else if (t.dataset.avatar) { const a = $(".pf-eroe .cornice-avatar"); if (a) a.outerHTML = Cosmetici.avatar(t.dataset.avatar, S.admin ? "" : Cosmetici.stato().cornice, "grande"); }
  });
  document.addEventListener("input", e => { if (e.target.id === "pf-cerca") { cercaV = e.target.value; const b = $(".pf-scegli"), t = document.createElement("div"); t.innerHTML = sceltaVetrina(); $(".pf-lista", b).replaceWith($(".pf-lista", t)); } });
  // l'album di un amico: r = { nome, carte: { id: [livello, lode, olografica, ultra, ascese, stelle, cornice] }, serie, solo }
  function albumAmico(A) {
    const C = A.carte, ids = Object.keys(C).filter(k => PER_ID[k]), di = s => CARTE.filter(c => c.serie === s), ha = s => di(s).filter(c => C[c.id]).length, conta = f => ids.filter(k => f(C[k])).length;
    const l = di(A.serie).filter(c => !A.solo || C[c.id]).sort((a, b) => rangoRarita(b.rarita) - rangoRarita(a.rarita)), p = prc(ids.length, CARTE.length);
    const carta = c => { const x = C[c.id]; if (!x) return `<div class="zg-c manca"><div class="zg-q"><span class="zc"><i class="rt rt-noi"></i></span></div>${etichetta(0, 0, c.rarita)}</div>`;
      const liv = Math.min(LIVELLO_MAX, num(x[0]) || 1), rar = rarDopo(c.rarita, num(x[4])); return `<div class="zg-c"><div class="zg-q"><span class="zc">${Zone.htmlCartaZ(c.id, { liv, rar, olo: !!x[2], ultra: !!x[3] && !!c.ultra, st: { c: typeof x[6] === "string" && (Cosmetici.CAT[x[6]] || x[6] === Cosmetici.MAESTRO) ? x[6] : "" } })}</span></div>${etichetta(liv, !!x[1], rar)}</div>`; };
    return `<div class="al al-amico"><div class="al-eroe">${anello(p, "#4fe0ff", `${p}%`)}<div><p>L'album di ${esc(A.nome)}</p><h2><b>${ids.length}</b>/${CARTE.length} carte</h2><dl>${[[conta(x => num(x[0]) >= LIVELLO_MAX), "al livello 30"], [conta(x => x[1]), "30 e lode"], [conta(x => x[2]), "olografiche"], [conta(x => x[3]), "Ultra"]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl></div></div>
      <div class="pf-corpo"><div class="fl-r su"><label class="fl-s"><select data-aa-serie aria-label="Serie">${divisioni().map(([t, k]) => `<optgroup label="${esc(t)}">${k.map(s => `<option value="${s}"${s === A.serie ? " selected" : ""}>${esc(SERIE[s].nome)} · ${ha(s)}/${di(s).length}</option>`).join("")}</optgroup>`).join("")}</select></label><label class="fl-b aa-solo"><input type="checkbox" data-aa-solo ${A.solo ? "checked" : ""}> Solo le sue</label></div>
      ${l.length ? `<div class="zg">${l.map(carta).join("")}</div>` : `<p class="nx-nota">Di questa serie non ha ancora nessuna carta.</p>`}<div class="azioni centro">${A.id ? `<button class="btn" data-profilo-amico="${esc(A.id)}">Torna al profilo</button>` : ""}</div></div></div>`;
  }
  return { album, apriSerie, vicine, riepilogo, profilo, amico, albumAmico, etichetta, mia, da: () => { filtroAlbum = ""; quante = 60; }, get scheda() { return scheda; } };
})();
const vistaAlbum = () => Schermate.album(), mostraRiepilogoBustina = entrata => Schermate.riepilogo(entrata), apriProfilo = s => Schermate.profilo(typeof s === "string" ? s : "");
