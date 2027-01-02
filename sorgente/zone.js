// ============================================================
//  LA BATTAGLIA (a zone): i mazzi da 12, la pagina contro il computer e il tavolo di gioco
//  Le regole stanno in zone-motore.js, le abilità in zone-carte.js. Qui c'è solo quello che si vede e si tocca.
//  29 dic 2026: è l'unica battaglia del gioco. Ogni modalità passa da avviaSfida (app.js), che chiama Zone.parti: chi vince e
//  cosa si vince lo decide la modalità (chiudiSfida), il tavolo mostra il risultato che gli viene dato.
// ============================================================
const Zone = (() => {
  const Z = ZM, $q = (s, el = document) => el.querySelector(s), $t = (s, el = document) => [...el.querySelectorAll(s)];

  // parole chiave: nome, segno, colore e spiegazione in una frase
  const PAROLE = {
    S: { n: "Alla scoperta", i: '<path d="M13 2 4 14h7l-1 8 10-13h-7z"/>', c: "#ffd24a", d: "Succede una volta, nel momento in cui la carta si gira." },
    C: { n: "Continuo", i: '<path d="M7 8c-6 0-6 8 0 8 4 0 6-8 10-8 6 0 6 8 0 8-4 0-6-8-10-8z"/>', c: "#5fd2ff", d: "Vale per tutto il tempo in cui la carta resta in campo." },
    F: { n: "Fine turno", i: '<path d="M6 3h12M6 21h12M7 3c0 6 10 6 10 18M17 3c0 6-10 6-10 18"/>', c: "#c79bff", d: "Si ripete alla fine di ogni turno: più presto la giochi, più rende." },
    G: { n: "Quando giochi", i: '<path d="M4 6h9v13H4zM16 5v8M12.500 9H20"/>', c: "#8dff9a", d: "Scatta ogni volta che giochi un'altra carta dopo di lei." },
    M: { n: "Movimento", i: '<path d="M3 12h15M13 6l6 6-6 6M3 7h5M3 17h5"/>', c: "#4dffe0", d: "Si può spostare in un'altra zona, o fa qualcosa quando si sposta." },
    D: { n: "Se distrutta", i: '<path d="M12 3a8 8 0 0 0-5 14v3h10v-3a8 8 0 0 0-5-14zM9 11h.1M15 11h.1M10 20v-2M14 20v-2"/>', c: "#ff6a7c", d: "Scatta quando la carta viene distrutta: conviene distruggerla da soli." },
    X: { n: "Se scartata", i: '<path d="M5 8h14l-1.500 13h-11zM9 8V4h6v4M4 8h16"/>', c: "#ff9ad8", d: "Scatta quando la carta viene scartata dalla mano, senza pagarla." },
    A: { n: "In mano", i: '<path d="M12 21V5M6 11l6-6 6 6"/>', c: "#ffb86a", d: "Migliora a ogni fine turno mentre la tieni in mano." },
    O: { n: "Catena", i: '<path d="M9 8H7a4 4 0 0 0 0 8h2M15 8h2a4 4 0 0 1 0 8h-2M8 12h8"/>', c: "#ff8a3d", d: "Sta in campo e reagisce ogni volta che al tuo mazzo succede una certa cosa: una carta distrutta, scartata, spostata, ripresa in mano o una pedina messa." },
    P: { n: "Fissa", i: '<path d="M12 3l8 3v6c0 5-3.500 8-8 9.500C7.500 20 4 17 4 12V6z"/>', c: "#b9c6ee", d: "Una proprietà che ha sempre: per esempio non si indebolisce, non si distrugge o costa meno." },
  };
  const segno = k => `<svg class="zk" style="--k:${PAROLE[k].c}" viewBox="0 0 24 24" aria-hidden="true">${PAROLE[k].i}</svg>`;
  // 29 dic 2026: Forza, Difesa e Velocità non ci sono più. Livello e rarità sono scritti per esteso sotto la carta (etichetta), Ultra e Olografica in verticale ai lati dell'immagine
  const GRADO = { comune: 1, rara: 2, epica: 3, leggendaria: 4, jolly: 1, ultra: 4 }, nomeRar = r => r === "ultra" ? "Ultra" : r === "jolly" ? "Jolly" : RARITA[r].nome;
  const parolaRar = r => `<span class="rn rn-${r}">${nomeRar(r)}</span>`;
  const GRUPPO = 4, NOMI_IA = ["Recluta", "Sfidante", "Boss", "Leggenda"];

  // ---------- carte ----------
  let _dati = null;
  function dati() { if (!_dati) { _dati = {}; for (const c of CARTE) { const z = ZONE_CARTE[c.id] || [3, 4, ""]; _dati[c.id] = { c: z[0], p: z[1], a: z[2] }; } } return _dati; }
  // Ascesa: la variante che ho scelto per una mia carta (varianti.js) e i numeri che ha di conseguenza
  const passiDi = id => Math.max(0, Math.min(3, ((S.asc || {})[id] || 0) | 0)), scelta = id => (S.vari || {})[id] || { v: "", l: passiDi(id) ? 1 : 0 };
  const variante = id => { const v = S.carte[id] ? scelta(id).v : ""; return v && Varianti.possibili(dati()[id], passiDi(id)).includes(v) ? v : ""; };
  const mieiDati = id => { const v = variante(id); return v ? Varianti.applica(dati()[id], v) : dati()[id]; };
  const varMie = ids => { const o = {}; ids.forEach(i => { if (variante(i)) o[i] = mieiDati(i); }); return Object.keys(o).length ? o : null; };
  // traguardi dei livelli: 5 bordo acceso, 10 sfondo vivo, 20 entrata, 25 nome animato (15 e 30 danno potenza)
  const gradi = l => [5, 10, 20, 25].filter(n => l >= n).map(n => " l" + n).join("");
  // com'è fatta ogni mia carta (rarità dopo l'Ascesa, Ultra, olografica): lo manda anche all'avversario dal vivo e a chi guarda
  const aspMio = ids => Object.fromEntries(ids.filter(i => S.carte[i]).map(i => [i, { r: rarCarta(i), u: haUltra(i) ? 1 : 0, o: haOlo(i) ? 1 : 0, ...Stili.aspetto(i) }]));
  // quello che arriva da un altro telefono si controlla: Ultra solo se quella carta ha la versione Ultra, rarità solo se esiste
  const aspPulito = a => Object.fromEntries(Object.entries(a || {}).filter(([i, x]) => PER_ID[i] && x).map(([i, x]) => [i, { r: RARITA[x.r] ? x.r : PER_ID[i].rarita, u: x.u && PER_ID[i].ultra ? 1 : 0, o: x.o ? 1 : 0, ...Stili.pulisci(x) }]));
  const chiavi = (id, d) => { const o = [], a = Z.leggi((d || mieiDati(id)).a); for (const x of a) { const k = x.q === "Go" ? "G" : x.q[0] === "O" ? "O" : x.q === "P" && (x.op === "mob" || x.op === "mobS") ? "M" : x.q; if (!o.includes(k)) o.push(k); } return o; };
  // il livello conta poco e a scalini, così vince chi gioca meglio: +1 dal 15, +2 al 30, +3 con la lode (dal vivo non conta)
  const bonusLivello = (l, lode) => l >= 30 ? (lode ? 3 : 2) : l >= 15 ? 1 : 0;
  const mioBonus = id => S.carte[id] ? bonusLivello(livello(id), haLode(id)) : 0;
  function gruppi(ids) { const n = {}; ids.forEach(i => { const s = PER_ID[i].serie; n[s] = (n[s] || 0) + 1; }); return n; }
  // quanto parte più forte ogni carta del mazzo: gruppo (4 o più della stessa serie) + livello
  function bonusMazzo(ids, liv) { const g = gruppi(ids); return ids.map(i => (g[PER_ID[i].serie] >= GRUPPO ? 1 : 0) + liv(i)); }
  const nomiChiavi = (id, d) => chiavi(id, d).slice(0, 2).map(k => PAROLE[k].n).join(" · ");
  const mazziDi = id => [0, 1, 2].filter(i => mazzoMio(i).includes(id)).map(i => i + 1);
  const htmlTesto = a => { const t = Z.testi(a); return t.length ? t.map(o => { const k = o.q === "Go" ? "G" : o.q[0] === "O" ? "O" : o.q; return `<span class="zt">${o.chiave ? `<b style="color:${PAROLE[k].c}">${esc(o.chiave)}:</b> ` : ""}${esc(o.chiave ? o.testo : o.testo.charAt(0).toUpperCase() + o.testo.slice(1))}</span>`; }).join(" ") : `<span class="zt spenta">Nessuna abilità, ma tanta potenza.</span>`; };
  // la carta: cornice di metallo del colore della rarità, disegno a tutta carta, due gemme (costo e potenza).
  const gemma = (k, v, cl = "") => `<b class="zc-${k}${cl}"><i data-n="${v}"${String(v).length > 1 ? ' class="due"' : ""}>${v}</i></b>`, cifra = (i, v) => { i.textContent = i.dataset.n = v; i.className = String(v).length > 1 ? "due" : ""; };
  function htmlCartaZ(id, o = {}) {
    const c = PER_ID[id], d = o.d || dati()[id], rar = o.ultra ? "ultra" : o.rar || c.rarita, u = o.grande ? imgCarta(id) : imgMini(id), p = o.pot ?? d.p, st = o.st || {};
    return `<i class="zc-bordo b-${rar}${gradi(o.liv || 0)}"></i>${st.e ? `<i class="zc-eff ${Stili.classeEff(st.e)}"></i>` : ""}<span class="zc-arte${st.f ? " " + Stili.classeFin(st.f) : ""}"><img src="${u}" alt="" draggable="false"${o.grande || o.subito ? "" : ' loading="lazy"'}></span><i class="zc-lux${o.olo ? " olo" : ""}"></i>${st.c ? Cosmetici.htmlTelaio(st.c, id) : ""}${gemma("c", o.costo ?? d.c)}${gemma("p", p, p > d.p ? " piu" : p < d.p ? " men" : "")}${o.ultra ? `<span class="zc-lato ul" data-t="ULTRA">ULTRA</span>` : ""}${o.olo ? `<span class="zc-lato ol" data-t="OLOGRAFICA">OLOGRAFICA</span>` : ""}${d.v ? `<i class="zc-var" title="Variante ${VARIANTI[d.v].nome}">${VARIANTI[d.v].nome}</i>` : ""}`;
  }

  // ---------- salvataggio ----------
  function stato() { if (!S.zone) S.zone = { m: [[], [], []], a: 0, pt: 0, v: 0, s: 0, g: "", r: 0, visto: 0 };
    if (S.zone.a === GARA && !(aperto && vista === "squadra")) S.zone.a = [0, 1, 2].includes(S.zone.pa) ? S.zone.pa : 0;   // il mazzo della Classificata è «in uso» solo mentre lo modifichi
    return S.zone; }
  // il quarto mazzo è quello della Classificata: può avere solo carte delle serie della settimana (gara.js)
  const GARA = 3, nomeMazzo = i => i === GARA ? "Classificata" : `Mazzo ${i + 1}`, dentroGara = () => aperto && stato().a === GARA;
  // le «squadre» di una volta sono i tre mazzi: chi legge S.squadre (il profilo, il server per gli amici) trova le carte più forti del mazzo in uso
  function allinea() { if (stato().a === GARA) return; const m = mazzoMio(stato().a); if (m.length < 5) return; const f = m.slice().sort((a, b) => mieiDati(b).c - mieiDati(a).c || mieiDati(b).p - mieiDati(a).p).slice(0, 5); S.attiva = 0; if (S.squadre && S.squadre[0]) S.squadre[0].carte = f; }
  const mie = () => CARTE.filter(c => S.carte[c.id]).map(c => c.id);
  const pulito = l => l.filter((id, i) => PER_ID[id] && S.carte[id] && l.indexOf(id) === i);
  const mazzoMio = i => pulito(stato().m[i] || []);
  // completa un mazzo: guarda cosa c'è già (parole chiave e serie) e aggiunge carte che ci stanno bene, con una curva giocabile.
  // r = numeri a caso (con un seme esce sempre lo stesso mazzo), liv(id) = quanto conta il livello di una carta
  function completa(ids, da = mie(), r = Math.random, liv = mioBonus) {
    const CURVA = [0, 2, 3, 3, 2, 1, 1], o = ids.slice(0, 12), n = [0, 0, 0, 0, 0, 0, 0], D = liv === mioBonus ? mieiDati : i => dati()[i]; o.forEach(i => n[D(i).c]++);
    while (o.length < 12) {
      const l = da.filter(i => !o.includes(i)); if (!l.length) break; const g = gruppi(o), q = {}; o.forEach(x => chiavi(x, D(x)).forEach(k => { if (k !== "S") q[k] = (q[k] || 0) + 1; }));
      let top = null, mx = -1e9; for (const id of l) { const d = D(id), ns = g[PER_ID[id].serie] || 0, v = chiavi(id, d).reduce((t, k) => t + (q[k] || 0) * .5, 0) + (ns >= GRUPPO ? 2 : ns * .9) + (ZONE_VALORI[id] || 0) * .35 + liv(id) * 1.5 + (n[d.c] < CURVA[d.c] ? 6 : 0) + r() * .6; if (v > mx) { mx = v; top = id; } }
      o.push(top); n[D(top).c]++;
    }
    return o;
  }
  // un mazzo costruito attorno a un modo di giocare (ZONE_STILI): prima le carte che lo fanno rendere, poi quelle che lo aiutano
  function mazzoTema(T, da, r = Math.random, liv = () => 0) {
    const CURVA = T.grosse ? [0, 2, 3, 2, 1, 2, 2] : [0, 2, 3, 3, 2, 2, 1], D = liv === mioBonus ? mieiDati : i => dati()[i], re = new RegExp(T.re), pa = new RegExp(T.paga), o = [], n = [0, 0, 0, 0, 0, 0, 0];
    const voto = Object.fromEntries(da.map(i => [i, (ZONE_VALORI[i] || 0) * .4 + liv(i) * .8 + r() * 1.2])), metti = (l, q) => { for (const i of l.sort((a, b) => voto[b] - voto[a])) { if (q <= 0 || o.length >= 12) break; const c = D(i).c; if (o.includes(i) || n[c] >= CURVA[c]) continue; n[c]++; o.push(i); q--; } };
    const adatte = da.filter(i => re.test(D(i).a) || T.grosse && D(i).c >= T.grosse); metti(adatte.filter(i => pa.test(D(i).a)), 5); metti(adatte, 12 - o.length); return completa(o, da, r, liv);
  }
  // il mazzo con cui si gioca davvero: quello scelto; se non è pieno lo completo io, e se le carte non bastano il resto è in prestito
  function daGioco(i = stato().a) { const m = mazzoMio(i); if (m.length === 12) return m; const o = completa(m); return o.length === 12 ? o : completa(o, ZONE_MAZZI.flatMap(x => x.carte), Math.random, () => 0); }
  // il mazzo di un nemico: le sue carte più altre che ci stanno bene, prima della stessa serie. Con lo stesso seme è sempre uguale
  function nemico(ids, seme, serie) {
    const r = mulberry32(seme), o = ids.filter((x, i) => PER_ID[x] && ids.indexOf(x) === i).slice(0, 12), g = gruppi(o), se = serie || Object.keys(g).sort((a, b) => g[b] - g[a])[0], ok = CARTE.filter(c => c.rarita !== "jolly");
    const stessa = ok.filter(c => c.serie === se).map(c => c.id), meta = completa(o.concat([]), stessa, r, () => 0); return meta.length === 12 ? meta : completa(meta, ok.map(c => c.id), r, () => 0);
  }
  const semeDi = t => { let h = 2166136261; for (const ch of String(t)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  // la striscia «giochi con…» che sta in cima a ogni modalità
  function htmlScelta() {
    const s = stato(), m = mazzoMio(s.a), manca = 12 - m.length;
    return `<div class="zp-usi"><div class="filtri"><span class="filtri-etichetta">Giochi con</span>${[0, 1, 2].map(i => `<button class="chip" data-zona="mazzo" data-i="${i}" aria-pressed="${i === s.a}">Mazzo ${i + 1} · ${mazzoMio(i).length}/12</button>`).join("")}<button class="btn piccolo" data-azione="vai-squadra">Modifica</button></div>
      ${m.length ? `<div class="zp-volti">${m.slice().sort((a, b) => mieiDati(a).c - mieiDati(b).c).map(i => `<img src="${imgMini(i)}" alt="${esc(PER_ID[i].nome)}" loading="lazy">`).join("")}</div>` : ""}${manca > 0 ? `<p class="nota piccola">${m.length ? `Mancano ${manca} carte` : "Questo mazzo è vuoto"}: le aggiungo io quando inizi, prendendole tra le tue${mie().length < 12 ? " e, se non bastano, in prestito" : ""}.</p>` : ""}</div>`;
  }

  // ============================================================
  //  LA PAGINA
  // ============================================================
  let scheda = "mazzo", filtro = { costo: 0, chiave: "", serie: "", cerca: "", rar: "", ord: "costo", pot: false }, quante = 40, provaSel = "";
  const curva = (ids, D = i => dati()[i]) => { const n = [0, 0, 0, 0, 0, 0, 0]; ids.forEach(i => n[D(i).c]++); const m = Math.max(1, ...n); return `<div class="zm-curva" aria-label="Quante carte per costo">${[1, 2, 3, 4, 5, 6].map(k => `<span><i style="height:${Math.round(n[k] / m * 100)}%"></i><b>${n[k] || ""}</b><em>${k}</em></span>`).join("")}</div>`; };
  const inUso = () => provaSel ? ZONE_MAZZI.find(m => m.id === provaSel).carte : daGioco();
  const htmlMini = (i, l, o) => `<button class="zc" data-zona="info" data-id="${i}" data-l="${l}" aria-label="${esc(PER_ID[i].nome)}: apri">${htmlCartaZ(i, o)}</button>`;
  // Gioca › Contro il computer
  function html() {
    const s = stato(), pr = provaSel && ZONE_MAZZI.find(x => x.id === provaSel);
    return `<section class="modo-pagina zp"><div class="modo-testa"><span class="t-ico" aria-hidden="true">${emblemaModo("computer")}</span><div><h2>Contro il computer</h2><p class="nota">12 carte, 3 zone, 6 turni. Vinci almeno 2 zone.</p></div><button class="cop-regole piatta" data-zona="regole">Come si gioca</button></div>
      <div class="zp-conto"><span><b>${s.pt}</b> punti zona</span><span><b>${s.v}</b> vinte</span><span><b>${s.s}</b> perse</span></div>
      ${pr ? `<div class="zp-usi"><p class="nota">Stai usando il mazzo di prova <b>${esc(pr.nome)}</b>.</p><div class="zp-volti">${pr.carte.map(i => `<img src="${imgMini(i)}" alt="" loading="lazy">`).join("")}</div><button class="btn piccolo" data-zona="usa-prova" data-k="">Torna ai miei mazzi</button></div>` : htmlScelta()}
      <h3 class="gioca-gruppo">Scegli l'avversario</h3>
      <div class="livelli">${LIVELLI_SFIDA.map((L, i) => { const p = premiSfida(L); return `<button class="livello l-${L.id}" data-fx="spinta" data-zona="gioca" data-i="${i}" style="--i:${i}"><span class="livello-num">${i + 1}</span><b>${L.nome}</b><span>${L.desc}</span><small>Vittoria: +${p.monete} monete · +${p.xp} XP</small></button>`; }).join("")}</div>
      <p class="nota piccola">I punti zona sono il tuo conteggio personale: si vincono e si perdono con la posta.</p></section>`;
  }
  // Carte › Mazzi: il mazzo da costruire (e le carte da potenziare) e i mazzi di prova
  // 29 dic 2026: la collezione. In alto lo scaffale con i mazzi, sotto tutte le tue carte; toccando un mazzo si apre e le carte
  // hanno il + per entrarci. Ricerca, filtri e ordine sono scritti sopra la lista (30 dic 2026).
  let aperto = false, foglio = "";
  const volto = m => m.slice().sort((a, b) => mieiDati(b).c - mieiDati(a).c || GRADO[rarCarta(b)] - GRADO[rarCarta(a)])[0];
  // l'icona di un mazzo: la faccia di una sua carta (se resta nel mazzo) o un simbolo. Senza scelta è la carta più costosa. S.zone.i = { mazzo: id | "s:lettera" }
  function icona(i) { const m = mazzoMio(i), k = (stato().i || {})[i] || ""; return k.startsWith("s:") && PAROLE[k.slice(2)] ? k : m.includes(k) ? k : m.length ? volto(m) : ""; }
  const htmlIcona = k => k.startsWith("s:") ? `<i class="md-esa simb" style="--k:${PAROLE[k.slice(2)].c}">${segno(k.slice(2))}</i>` : `<i class="md-esa" style="background-image:url(${imgMini(k)})"></i>`;
  const mettiRetro = id => { const s = stato(); s.r = Object.assign({}, s.r, { [s.a]: id }); salva(); };
  function htmlScatola(i) {
    const m = mazzoMio(i), v = icona(i), usa = i === stato().a;
    return `<button class="md${usa ? " usa" : ""}${v ? "" : " vuoto"}" data-zona="apri-mazzo" data-i="${i}" aria-label="${nomeMazzo(i)}, ${m.length} carte${usa ? ", in uso" : ""}: apri"><span class="md-scena"><i class="md-base"></i>${v ? `<span class="md-box"><i class="su ${Stili.classeRetro(Stili.mioRetro(i))}"></i><i class="fr"></i><i class="la"></i></span>${htmlIcona(v)}` : `<span class="md-piu">+</span>`}</span><b>${v ? esc(PER_ID[v.startsWith("s:") ? volto(m) : v]?.nome || `Mazzo ${i + 1}`) : "Nuovo"}</b><small>${usa ? "In uso" : nomeMazzo(i)} · ${Banco.quota(i) || `${m.length}/12`}</small></button>`;
  }
  function htmlMazzi() {
    if (scheda === "prova") return `<section class="zp col"><div class="md-testa"><button class="md-ind" data-zona="scheda" data-k="mazzo" aria-label="Torna ai tuoi mazzi">‹</button><h3>Mazzi di prova</h3></div><p class="nota">Mazzi già fatti, uno per ogni modo di giocare: contro il computer li puoi usare <b>anche se non hai le carte</b>, tutte al livello 15.</p>
      <div class="zp-prove">${ZONE_MAZZI.map(m => `<article class="zp-prova${provaSel === m.id ? " scelta" : ""}"><div class="zp-prova-t"><h3>${esc(m.nome)}</h3>${curva(m.carte)}</div><p>${esc(m.come)}</p><div class="zp-fila">${m.carte.slice().sort((a, b) => dati()[a].c - dati()[b].c).map(i => htmlMini(i, m.id)).join("")}</div>
        <div class="azioni"><button class="btn oro" data-zona="usa-prova" data-k="${m.id}">Provalo contro il computer</button><button class="btn piccolo" data-zona="copia-prova" data-k="${m.id}">Copia le carte che ho</button></div></article>`).join("")}</div></section>`;
    return `<section class="zp col${aperto ? " modifica" : ""}">${aperto ? htmlAperto() : `<div class="md-scaffale">${[0, 1, 2].map(htmlScatola).join("")}${socialeAttivo() && !S.admin ? htmlScatola(GARA) : ""}<button class="md prova" data-zona="scheda" data-k="prova"><span class="md-scena"><i class="md-base"></i><span class="md-piu">★</span></span><b>Di prova</b><small>${ZONE_MAZZI.length} pronti</small></button><button class="md prova" data-banco="partite"><span class="md-scena"><i class="md-base"></i><span class="md-piu">▶</span></span><b>Partite</b><small>Rivedi le ultime</small></button><button class="md prova" data-zona="regole"><span class="md-scena"><i class="md-base"></i><span class="md-piu">?</span></span><b>Regole</b><small>Come si gioca</small></button></div>`}
      ${htmlFiltri()}<div id="zona-lista">${htmlLista()}</div></section>`;
  }
  function cellaCarta(id, dentro) {
    const d = mieiDati(id), b = mioBonus(id), q = infoCarta(id), nome = esc(PER_ID[id].nome);
    return `<div class="zg-c${aperto && dentro ? " dentro" : ""}"><div class="zg-q"><button class="zc" data-zona="info" data-id="${id}" data-l="lista" aria-label="${nome}, livello ${q.liv}: apri">${htmlCartaZ(id, { d, liv: q.liv, pot: d.p + b, rar: rarCarta(id), ultra: haUltra(id), olo: haOlo(id), st: Stili.aspetto(id) })}</button>
      ${aperto ? `<button class="zg-piu" data-zona="metti" data-id="${id}" aria-pressed="${dentro}" aria-label="${nome}: ${dentro ? "togli dal mazzo" : "metti nel mazzo"}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${dentro ? "M4 12.500l5.500 5.500L20 6.500" : "M12 4v16M4 12h16"}"/></svg></button>` : q.puoi ? `<button class="zg-su" data-azione="potenzia-qui" data-id="${id}" aria-label="${nome}: potenzia al livello ${q.liv + 1}" title="Potenzia: ${q.servePot} potenziatori e ${q.serveMon} monete"><i></i><i></i><svg viewBox="0 0 48 52" aria-hidden="true"><path d="M24 2 46 24v12L24 15 2 36V24z"/><path d="M24 20 40 36v10L24 31 8 46V36z"/></svg></button>` : ""}</div><p class="zg-et"><b>${haLode(id) ? "30 e lode" : `Liv. ${q.liv}`}</b><i> - </i>${parolaRar(rarCarta(id))}</p></div>`;
  }
  function filtrate() {
    const f = filtro, t = f.cerca.trim().toLowerCase();
    const G = dentroGara() ? Gara.formato().ok : null;
    return mie().filter(id => { const c = PER_ID[id], d = mieiDati(id); return (!G || G.has(id)) && (!f.costo || d.c === f.costo) && (!f.chiave || chiavi(id).includes(f.chiave)) && (!f.serie || c.serie === f.serie) && (!f.rar || (f.rar === "ultra" ? haUltra(id) : rarCarta(id) === f.rar)) && (!f.pot || infoCarta(id).pronta) && (!t || c.nome.toLowerCase().includes(t) || Z.testo(d.a).toLowerCase().includes(t)); }).sort((a, b) => ORDINI[f.ord].f(a, b) || mieiDati(a).c - mieiDati(b).c || mieiDati(b).p - mieiDati(a).p);
  }
  const pienaP = id => mieiDati(id).p + mioBonus(id), ORDINI = { costo: { n: "costo", f: () => 0 }, pot: { n: "potenza", f: (a, b) => pienaP(b) - pienaP(a) }, liv: { n: "livello", f: (a, b) => livello(b) - livello(a) }, rar: { n: "rarità", f: (a, b) => (haUltra(b) - haUltra(a)) || GRADO[rarCarta(b)] - GRADO[rarCarta(a)] } };
  const attivi = () => ["costo", "chiave", "serie", "cerca", "rar", "pot"].filter(k => filtro[k]).length;
  const scelti = () => ["costo", "chiave", "serie", "rar"].filter(k => filtro[k]).length;
  // i filtri, scritti sopra la lista: si vedono sempre tutti e mostrano da soli cosa è acceso
  function htmlFiltri() {
    const f = filtro, t = (k, v, si, dentro, cl = "") => `<button class="fl-b ${cl}" data-zona="filtra" data-f="${k}" data-k="${v}" aria-pressed="${si}">${dentro}</button>`;
    const ser = [...new Set(mie().map(i => PER_ID[i].serie))].sort((a, b) => SERIE[a].nome.localeCompare(SERIE[b].nome)), su = mie().filter(i => infoCarta(i).pronta).length;
    const sel = (id, nome, v, l) => `<label class="fl-s${v && id !== "zona-ord" ? " si" : ""}"><span>${nome}</span><select id="${id}">${l.map(([k, n]) => `<option value="${k}"${v === k ? " selected" : ""}>${esc(n)}</option>`).join("")}</select></label>`;
    return `<div class="fl${Filtri.classe("mazzi")}" id="zona-filtri"><div class="fl-r su"><input type="search" id="zona-cerca" class="fl-cerca" placeholder="Cerca un nome o un effetto" aria-label="Cerca un nome o un effetto" autocomplete="off" value="${esc(f.cerca)}">${Filtri.tasto("mazzi", scelti())}${t("pot", 1, f.pot, `▲ <b>${su}</b>`, `f-su" title="Da potenziare" aria-label="Da potenziare: ${su}`)}</div>
      <div class="fl-altro"><div><div class="fl-r costo"><span>Costo</span>${[1, 2, 3, 4, 5, 6].map(n => t("costo", n, f.costo === n, n)).join("")}</div>
      <div class="fl-r rar"><span>Rarità</span>${["comune", "rara", "epica", "leggendaria", "jolly", "ultra"].map(k => t("rar", k, f.rar === k, nomeRar(k), "f-" + k)).join("")}</div>
      <div class="fl-r scelte">${sel("zona-abilita", "Abilità", f.chiave, [["", "Tutte"], ...Object.entries(PAROLE).map(([k, p]) => [k, p.n])])}${sel("zona-serie", "Serie", f.serie, [["", "Tutte"], ...ser.map(x => [x, SERIE[x].nome])])}${sel("zona-ord", "Ordina", f.ord, Object.entries(ORDINI).map(([k, o]) => [k, o.n[0].toUpperCase() + o.n.slice(1)]))}</div></div></div></div>`;
  }
  // accende i tasti giusti senza ridisegnare la pagina: così non perdi il punto in cui eri né la tastiera
  function filtri() { const f = filtro, e = $q("#zona-filtri"); if (e) { $t(".fl-b", e).forEach(b => { const k = b.dataset.f, v = b.dataset.k; b.setAttribute("aria-pressed", k === "costo" ? f.costo === +v : k === "pot" ? f.pot : f[k] === v); }); [["#zona-abilita", f.chiave], ["#zona-serie", f.serie], ["#zona-ord", f.ord]].forEach(([q, v]) => { const x = $q(q, e); x.value = v; if (q !== "#zona-ord") x.parentNode.classList.toggle("si", !!v); }); const c = $q("#zona-cerca", e); if (c.value !== f.cerca) c.value = f.cerca; Filtri.conta("mazzi", scelti()); } quante = 40; lista(); }
  // il foglio che sale dal basso: icona del mazzo e dorso delle carte
  function htmlFoglio() {
    const a = stato().a, m = mazzoMio(a), ic = icona(a), b = k => `<button class="ic-b" data-zona="icona" data-k="${k}" aria-pressed="${ic === k}" aria-label="${k.startsWith("s:") ? PAROLE[k.slice(2)].n : esc(PER_ID[k].nome)}">${htmlIcona(k)}</button>`;
      return `<h3>${nomeMazzo(a)}</h3><div class="zf-r"><h4>Icona</h4><div class="ic-g">${m.map(b).join("")}${Object.keys(PAROLE).map(k => b("s:" + k)).join("")}</div></div><div class="zf-r"><h4>Dorso delle carte</h4>${Cosmetici.htmlRetri()}</div><button class="zf" data-zona="foglio" data-k=""><span>Fatto</span></button>`;
  }
  function disegnaFoglio() {
    let e = $q("#col-foglio"); if (!foglio) { if (e) e.remove(); return; }
    if (!e) { e = document.createElement("div"); e.id = "col-foglio"; e.innerHTML = `<button class="fg-velo" data-zona="foglio" data-k="" aria-label="Chiudi"></button><div class="fg" role="dialog" aria-label="Icona del mazzo e dorso delle carte"></div>`; document.body.appendChild(e); }
    const d = $q(".fg", e), y = d.scrollTop; d.innerHTML = htmlFoglio(); d.scrollTop = y;
  }
  function htmlLista() { const l = filtrate(), m = mazzoMio(stato().a); return `<p class="zg-conta"><b>${l.length}</b> ${l.length === 1 ? "carta" : "carte"}${attivi() ? `<button data-zona="f-via">Togli i filtri ×</button>` : ""}</p>${l.length ? `<div class="zg">${l.slice(0, quante).map(id => cellaCarta(id, m.includes(id))).join("")}</div>` : `<p class="nota">Nessuna delle tue carte ha queste caratteristiche. Togli un filtro.</p>`}${l.length > quante ? `<div class="azioni centro"><button class="btn" data-zona="altre">Mostra altre ${Math.min(40, l.length - quante)}</button></div>` : ""}`; }
  // il mazzo aperto: le 12 caselle restano in vista mentre scorri le carte
  function htmlAperto() {
    const m = mazzoMio(stato().a), g = Object.entries(gruppi(m)).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]), k = {}; m.forEach(i => chiavi(i).forEach(q => k[q] = (k[q] || 0) + 1));
    const ord = m.slice().sort((a, b) => mieiDati(a).c - mieiDati(b).c);
    return `<div class="md-aperto"><div class="md-testa"><button class="md-ind" data-zona="chiudi-mazzo" aria-label="Torna ${stato().a === GARA ? "indietro" : "ai mazzi"}">‹</button><h3>${nomeMazzo(stato().a)}</h3><span class="md-n${m.length === 12 ? " pieno" : ""}">${m.length}/12</span><button class="btn piccolo oro" data-zona="chiudi-mazzo">Fatto</button></div>${m.length ? `<button class="md-look" data-zona="foglio" data-k="retro">${Stili.htmlRetro(Stili.mioRetro())}${htmlIcona(icona(stato().a))}<span>Icona e dorso</span></button>` : ""}
      <div class="zm-slot">${Array.from({ length: 12 }, (_, i) => ord[i] ? `<button class="zc" data-zona="info" data-id="${ord[i]}" data-l="mazzo" aria-label="${esc(PER_ID[ord[i]].nome)}: apri">${htmlCartaZ(ord[i], { subito: 1, d: mieiDati(ord[i]), liv: livello(ord[i]), pot: mieiDati(ord[i]).p + mioBonus(ord[i]) + (gruppi(m)[PER_ID[ord[i]].serie] >= GRUPPO ? 1 : 0), rar: rarCarta(ord[i]), ultra: haUltra(ord[i]), olo: haOlo(ord[i]), st: Stili.aspetto(ord[i]) })}</button>` : `<span class="zc vuota"></span>`).join("")}</div></div>
      <div class="zm-lato">${curva(m, mieiDati)}<div><div class="zm-chiavi">${Object.entries(k).sort((a, b) => b[1] - a[1]).map(([q, n]) => `<span>${segno(q)}${n} ${PAROLE[q].n}</span>`).join("")}</div>
      <p class="nota piccola">${g.length ? g.map(([s, n]) => `<b>${esc(SERIE[s].nome)} ${n}</b>${n >= GRUPPO ? ": +1 a testa ✓" : ` (con ${GRUPPO}: +1 a testa)`}`).join(" · ") : `Con ${GRUPPO} carte della stessa serie, quelle carte partono con +1.`}</p></div>
      <div class="zm-azioni"><button class="btn piccolo oro" data-zona="completa"${m.length === 12 ? " disabled" : ""}>Completa da solo</button><button class="btn piccolo" data-banco="temi">Fammelo tu</button><button class="btn piccolo" data-banco="conti">Come va</button><button class="btn piccolo" data-banco="codice">Codice</button><button class="btn piccolo" data-zona="svuota"${m.length ? "" : " disabled"}>Svuota</button></div>${stato().a === GARA ? Gara.htmlFormato() : ""}</div>`;
  }
  function regole() {
    stato().visto = 1;
    apriModale(`<div class="modo-regole zr-regole"><span class="codice-tag">La battaglia</span><h2>Come si gioca</h2><ol>
      <li>Ci sono <b>3 zone</b> e <b>6 turni</b>. Alla fine vince chi ha <b>più potenza in almeno 2 zone</b>.</li>
      <li>Al turno 1 hai 1 energia, al turno 2 ne hai 2, e così via. Ogni carta <b class="zv-c">costa</b> energia (il numero nell’esagono blu) e porta <b class="zv-p">potenza</b> (il numero nella gemma fucsia). In ogni zona ci stanno al massimo 4 carte tue.</li>
      <li>Tu e l'avversario giocate <b>insieme e di nascosto</b>. Poi si girano prima tutte le carte di <b>chi sta vincendo</b>, poi quelle dell'altro. In alto si vede subito a chi tocca: la sua <b>icona è illuminata</b>.<br><small>Esempio: hai una carta che distrugge la nemica più forte. Se si gira prima la tua, quella che il nemico ha giocato adesso è ancora coperta e si salva. Se invece stai perdendo ti giri dopo, e la colpisci.</small></li>
      <li>Le zone si aprono una per turno, nei primi 3 turni, e ognuna ha una <b>regola</b>. Puoi giocare anche in una zona ancora chiusa, ma è un azzardo.</li>
      <li><b>Tocca</b> una carta per vederla grande con tutto quello che fa, <b>trascinala</b> in una zona per giocarla. Anche i quadri delle zone si toccano.</li>
      <li>Ogni carta ha la sua <b>abilità</b>:<span class="zr-par">${Object.entries(PAROLE).map(([k, p]) => `<span>${segno(k)}<b>${p.n}</b> ${p.d}</span>`).join("")}</span></li>
      <li>Sotto la tua icona ci sono due contatori: le <b>carte rimaste nel mazzo</b> e quelle <b>distrutte</b>. Toccali per vedere quali sono, e cosa ha mostrato il nemico.</li>
      <li><b>La posta</b> c'è contro il computer e nella Classificata, e parte da 1. Una volta a partita ognuno può <b>rilanciare</b> e raddoppiarla (tocca il cristallo in alto); l'altro accetta o si ritira, perdendo solo quella di prima. Contro il computer vinci e perdi tanti punti zona quanto la posta; nella Classificata moltiplica le corone.</li>
      <li>Se nel mazzo hai <b>${GRUPPO} carte della stessa serie</b>, quelle partono con +1. Conta anche il <b>livello</b>: +1 dal 15, +2 al 30, +3 con la lode. <b>Dal vivo</b> il livello non conta: si parte tutti uguali.</li>
    </ol><div class="azioni centro"><button class="btn oro" data-azione="chiudi">Ho capito</button></div></div>`);
  }
  // ============================================================
  //  LA CARTA A TUTTO SCHERMO: si inclina col dito, il personaggio esce dalla cornice, sotto c'è l'effetto
  //  apri({ lista: [{ id, u? }], i, da: elemento toccato, rar, sotto(x) → pulsanti in fondo })
  // ============================================================
  const Vista = (() => {
    let V = null, giro = 0;
    const COL = { comune: "#8fa3cf", rara: "#3f9dff", epica: "#b45cff", leggendaria: "#ffb52e", jolly: "#ff5fc0", ultra: "#7df0ff" };
    function pagina(x) {
      const c = PER_ID[x.id], cc = x.u && P ? P.chi.get(x.u) : null, mia = !!S.carte[x.id] && !x.ne && !x.prestito && !(P && P.spetta), d = cc ? { c: cc.c, p: cc.b, a: cc.a, v: cc.v } : mia && !x.base ? mieiDati(x.id) : dati()[x.id], lv = cc ? livCarta(cc) : mia ? livello(x.id) : 0, asp = cc ? aspDi(cc) : mia ? { r: rarCarta(x.id), u: haUltra(x.id), o: haOlo(x.id), ...Stili.aspetto(x.id) } : {}, rar = asp.r || c.rarita, ult = !!asp.u, col = COL[ult ? "ultra" : rar] || "#8fa3cf";
      const pot = x.pot ?? (cc ? (cc.z >= 0 ? Z.pot(cc) : cc.p + cc.m) : d.p + (mia && !x.base ? mioBonus(x.id) : 0)), costo = cc ? Z.costo(cc) : d.c, muta = cc && cc.ab === false;
      const conto = []; if (cc) { if (cc.p !== d.p) conto.push([cc.p - d.p, "livello e gruppo"]); if (cc.m) conto.push([cc.m, "effetti avuti finora"]); if (cc.z >= 0 && cc.k) conto.push([cc.k, "effetti continui e zona"]); }
      const k = chiavi(x.id, d);
      return { col, rar: ult ? "ultra" : rar, carta: htmlCartaZ(x.id, { grande: 1, d, liv: lv, rar, ultra: ult, olo: asp.o, st: asp, costo, pot }),
        testo: `<h2${lv >= 25 ? ` class="nome-vivo"` : ""}>${esc(c.nome)}</h2>${d.v ? `<p class="zv-var">Variante <b>${VARIANTI[d.v].nome}</b> · ${esc(VARIANTI[d.v].desc)}</p>` : ""}<div class="zv-effetto">${muta ? `<span class="zt spenta">Un'altra carta le ha tolto l'abilità.</span>` : htmlTesto(d.a)}</div>
          <div class="zv-dati"><span>${parolaRar(rar)}</span>${ult ? "<span>Ultra</span>" : ""}${asp.o ? "<span>Olografica</span>" : ""}${c.rarita === "jolly" ? "" : `<span>${esc(SERIE[c.serie].nome)}</span>`}${mia ? `<span>Livello ${livello(x.id)}</span>` : ""}</div>`,
        altro: `${conto.length ? `<p class="zv-conto"><b>${pot}</b> = ${d.p} di base ${conto.map(([n, t]) => `<span class="${n > 0 ? "piu" : "men"}">${n > 0 ? "+" : "−"} ${Math.abs(n)}</span> ${t}`).join(" ")}</p>` : ""}
          ${k.length ? `<ul class="zv-chiavi">${k.map(q => `<li>${segno(q)}<span><b style="color:${PAROLE[q].c}">${PAROLE[q].n}.</b> ${PAROLE[q].d}</span></li>`).join("")}</ul>` : ""}` };
    }
    function disegnaV(verso) {
      const x = V.lista[V.i], g = pagina(x), e = V.el; e.style.setProperty("--col", g.col); $q(".zv-fondo", e).style.backgroundImage = `url(${imgMini(x.id)})`;
      const ca = $q(".zv-carta", e); ca.innerHTML = g.carta; ca.className = "zc zv-carta r-" + g.rar; $q(".zv-testo", e).innerHTML = g.testo; $q(".zv-altro", e).innerHTML = g.altro; $q(".zv-sotto", e).innerHTML = V.sotto ? V.sotto(x) || "" : ""; $q(".zv-col", e).scrollTop = 0;
      $t(".zv-fr", e).forEach(b => b.hidden = V.lista.length < 2); if (verso && !ridotto) { ca.animate([{ translate: `${verso * 50}% 0`, opacity: 0, rotate: `y ${verso * 50}deg` }, { translate: "0 0", opacity: 1, rotate: "y 0deg" }], { duration: 320, easing: "cubic-bezier(.2,.9,.3,1)" }); $q(".zv-testo", e).animate([{ opacity: 0, translate: "0 12px" }, { opacity: 1, translate: "0 0" }], { duration: 300 }); }
    }
    function apri(o) {
      chiudi(true); const e = document.createElement("div"); e.className = "zv"; e.id = "zv"; e.setAttribute("role", "dialog"); e.setAttribute("aria-label", "Carta");
      e.innerHTML = `<div class="zv-fondo"></div><div class="zv-raggi"></div><div class="zv-col"><div class="zv-scena"><div class="zc zv-carta"></div></div><div class="zv-lato"><div class="zv-testo"></div><div class="zv-sotto"></div><div class="zv-altro"></div></div></div><button class="zv-fr sx" data-v="-1" aria-label="Carta prima">‹</button><button class="zv-fr dx" data-v="1" aria-label="Carta dopo">›</button><button class="zv-x" aria-label="Chiudi">${ico("chiudi")}</button>`;
      document.body.appendChild(e); document.body.classList.add("con-vista"); V = { el: e, lista: o.lista, i: o.i || 0, sotto: o.sotto, rx: 0, ry: 0, tx: 0, ty: 0, tocco: null, t0: performance.now() }; disegnaV();
      const ca = $q(".zv-carta", e), da = o.da && o.da.getBoundingClientRect(), a = ca.getBoundingClientRect();
      if (da && da.width && !ridotto) ca.animate([{ translate: `${da.x + da.width / 2 - a.x - a.width / 2}px ${da.y + da.height / 2 - a.y - a.height / 2}px`, scale: da.width / a.width, rotate: "y 0deg" }, { rotate: "y 24deg", offset: .5 }, { translate: "0 0", scale: 1, rotate: "y 0deg" }], { duration: 420, easing: "cubic-bezier(.2,.85,.25,1)" });
      try { Suoni.gira(); } catch (x) {}
      e.addEventListener("click", ev => { const f = ev.target.closest("[data-v]"); if (f) return vai_(+f.dataset.v); if (ev.target.closest(".zv-x")) return chiudi(); if (!V.mosso && !ev.target.closest(".zv-testo,.zv-sotto,.zv-altro,.zv-scena .zc")) chiudi(); });
      const sc = $q(".zv-scena", e); sc.addEventListener("pointerdown", ev => { V.tocco = { x: ev.clientX, y: ev.clientY, t: Date.now(), rx: V.tx, ry: V.ty }; V.mosso = false; try { sc.setPointerCapture(ev.pointerId); } catch (x) {} });
      e.addEventListener("pointermove", ev => { if (V.tocco) { const dx = ev.clientX - V.tocco.x, dy = ev.clientY - V.tocco.y; if (Math.hypot(dx, dy) > 8) V.mosso = true; V.ty = Math.max(-30, Math.min(30, dx * .22)); V.tx = Math.max(-24, Math.min(24, -dy * .18)); } else if (ev.pointerType === "mouse") { V.ty = (ev.clientX / innerWidth - .5) * 34; V.tx = -(ev.clientY / innerHeight - .5) * 24; V.fermo = performance.now(); } });
      const su_ = ev => { const t = V && V.tocco; if (!t) return; V.tocco = null; V.tx = V.ty = 0; const dx = ev.clientX - t.x; if (Date.now() - t.t < 350 && Math.abs(dx) > 60 && V.lista.length > 1) vai_(dx < 0 ? 1 : -1); setTimeout(() => { if (V) V.mosso = false; }, 50); }; sc.addEventListener("pointerup", su_); sc.addEventListener("pointercancel", su_);
      giro = requestAnimationFrame(muoviV);
    }
    function muoviV(t) { if (!V) return; const q = (t - V.t0) / 1000, solo = !V.tocco && !(V.fermo && t - V.fermo < 2500) && !ridotto; if (solo && !V.tocco) { V.ty = Math.sin(q * .8) * 3; V.tx = Math.cos(q * .6) * 1.5; } V.rx += (V.tx - V.rx) * .12; V.ry += (V.ty - V.ry) * .12; const st = V.el.style; st.setProperty("--rx", V.rx.toFixed(2)); st.setProperty("--ry", V.ry.toFixed(2)); giro = requestAnimationFrame(muoviV); }
    function vai_(d) { V.i = (V.i + d + V.lista.length) % V.lista.length; disegnaV(d); try { Suoni.gira(); } catch (x) {} }
    function chiudi(secco) { if (!V) return; const e = V.el; V = null; cancelAnimationFrame(giro); document.body.classList.remove("con-vista"); if (secco || ridotto) e.remove(); else { e.classList.add("via"); setTimeout(() => e.remove(), 200); } }
    addEventListener("keydown", ev => { if (!V) return; if (ev.key === "Escape") { ev.stopPropagation(); chiudi(); } else if (ev.key === "ArrowRight") vai_(1); else if (ev.key === "ArrowLeft") vai_(-1); }, true);
    return { apri, chiudi, aggiorna: () => V && disegnaV(), get aperta() { return !!V; } };
  })();
  // dalla pagina: le carte vicine sono quelle della fila in cui hai toccato
  function apriDallaPagina(b) {
    const id = b.dataset.id, l = b.dataset.l, pr = provaSel && ZONE_MAZZI.find(m => m.id === provaSel), ord = a => a.slice().sort((x, y) => mieiDati(x).c - mieiDati(y).c), prova = ZONE_MAZZI.find(m => m.id === l), ids = l === "lista" ? filtrate().slice(0, quante) : l === "mazzo" ? ord(mazzoMio(stato().a)) : prova ? ord(prova.carte) : l === "uso" ? ord(inUso()) : [id];
    const inMazzo = l === "lista" || l === "mazzo";
    Vista.apri({ lista: ids.map(i => ({ id: i, base: ["nemico", "arena", "enigma"].includes(l), prestito: !!prova || (l === "uso" && !!pr) || !S.carte[i] })), i: Math.max(0, ids.indexOf(id)), da: b, sotto: x => { const m = mazzoMio(stato().a), d = m.includes(x.id), mia = S.carte[x.id]; return `${inMazzo ? `<button class="btn ${d || m.length >= 12 ? "" : "oro"}" data-zona="metti" data-id="${x.id}"${!d && m.length >= 12 ? " disabled" : ""}>${d ? `Togli dal mazzo ${stato().a === GARA ? "" : stato().a + 1}` : m.length >= 12 ? `${nomeMazzo(stato().a)}: pieno` : `Metti nel mazzo ${stato().a === GARA ? "" : stato().a + 1} (${m.length}/12)`}</button>` : ""}${mia ? `<button class="btn${infoCarta(x.id).puoi ? " verde-b" : ""}" data-zona="dettaglio" data-id="${x.id}">${infoCarta(x.id).puoi ? "▲ Potenzia" : "Livello e stile"}</button>` : ""}`; } });
  }
  // riquadro dentro la scheda di una carta nell'album
  const htmlScheda = id => { const d = mieiDati(id); return `<div class="ruolo-box zs-box"><b>In battaglia</b><span>Costo <b class="zv-c">${d.c}</b> · potenza <b class="zv-p">${d.p}</b>${d.v ? ` · <span class="zs-var"> Variante ${VARIANTI[d.v].nome}</span>` : ""}</span><p>${htmlTesto(d.a)}</p></div>`; };

  // ============================================================
  //  LA PARTITA
  // ============================================================
  let P = null;   // partita in corso
  // 29 dic 2026: ogni mossa si deve capire. Il ritmo si sceglie nel profilo; «fretta» serve solo a chi guarda una partita ed è rimasto indietro
  const RITMO = { calmo: 1.35, normale: 1, veloce: .6 }, lento = () => (P && P.fretta ? .3 : 1) * (RITMO[(S.impostazioni || {}).ritmo] || 1);
  const pausa = async ms => { await new Promise(r => setTimeout(r, ms * lento())); while (P && P.fermo) await new Promise(r => setTimeout(r, 120)); };   // fermo = replay in pausa
  const PEDINA_NOME = "Pedina";
  // o = { L: la modalità (livelloAttuale), mio, ne: mazzi da 12, bonus: [mio, suo], ia, regole, campi, seme, ordine, sotto, volto, posta, caso, vivo }
  function parti(o) {
    if (P) return; if (!o.retro) o.retro = [Stili.mioRetro(), Stili.retroDi(o.nome)]; if (!o.arredi) o.arredi = [Arredi.mio(), Arredi.pulisci()]; const s0 = stato(), seme = o.seme ?? Math.floor(Math.random() * 2 ** 31), s = Z.crea({ dati: dati(), mazzi: [o.mio, o.ne], seme, bonus: o.bonus, campi: o.campi, regole: o.regole, ordine: o.ordine, varianti: o.varianti || null });
    P = { s, o, L: o.L, ia: o.ia || 0, vivo: o.vivo || null, conPosta: !!o.posta, premioPosta: o.posta && o.posta.vinci ? o.posta : null, caso: o.caso || Math.random, nome: o.nome, sotto: o.sotto || NOMI_IA[o.ia || 0], volto: o.volto || o.ne.slice().sort((a, b) => dati()[b].c - dati()[a].c)[0], mioVolto: o.mio[0], messe: [], el: new Map(), chi: new Map(), sel: null, fase: "attesa", posta: 1, poste: [], rilanciato: [false, false], fretta: false, chiusa: false, prima: !s0.v && !s0.s && !o.vivo, info: "", mazzo: [...s.lati[0].mazzo, ...s.lati[0].mano].sort((a, b) => a.c - b.c || a.p - b.p).map(c => c.u), morte: [], scartate: [], viste: [], trk: "", seme, storico: [], pid: o.spetta ? o.spetta.pid : Math.random().toString(36).slice(2, 10), spetta: o.spetta || null, arrivi: {}, sveglia: null };
    recupera(P.spetta ? o.spetta.storico : o.storico);
    indicizza(); monta(); Online.annuncia(); if (P.spetta || !s.fine) return turno(); disponi(true); numeri(); fine(s.fine.vincitore);   // ripresa quando era già finita
  }
  // ---------- guardare la partita di un amico (29 dic 2026) ----------
  // Il motore dà sempre lo stesso risultato con gli stessi mazzi, lo stesso seme e le stesse mosse: a chi guarda bastano quelli.
  const soloMosse = l => (Array.isArray(l) ? l : []).slice(0, 12).filter(m => m && Number.isInteger(m.u) && [0, 1, 2].includes(m.z)).map(m => m.sposta ? { u: m.u, z: m.z, sposta: true } : { u: m.u, z: m.z });
  function istantanea() {
    if (!P || P.spetta) return null; const o = P.o, R = o.regole && o.regole.map(x => ({ en: x.en, da: x.da, mano: x.mano }));
    return { v: VERSIONE, pid: P.pid, mio: o.mio, ne: o.ne, seme: P.seme, bonus: o.bonus, campi: o.campi, regole: R, ordine: o.ordine, varianti: o.varianti || null, livelli: o.livelli || null, aspetto: o.aspetto || null, retro: o.retro || null, arredi: o.arredi || null, nomeNe: P.nome, sotto: P.sotto, volto: P.volto, avatarNe: P.vivo ? String(P.vivo.avatar || "") : "", sottoIo: sottoIo(), vivo: !!P.vivo, conPosta: P.conPosta, posta: P.posta, poste: P.poste, storico: P.storico, messe: P.vivo ? [] : P.messe, fine: P.esito || null };
  }
  // i turni già giocati passano senza animazioni
  function recupera(st) { for (const m of st || []) { const s = P.s; Z.inizioTurno(s); const mo = m.map(soloMosse), E = Z.racconta(s, () => Z.risolvi(s, mo)); indicizza(); for (const e of E) if (e.e === "muore") { const c = P.chi.get(e.u); if (c && c.id && !c.ped) P.morte.push({ u: e.u, l: e.l }); } P.storico.push(mo); } }
  function arriva(d) {
    if (!P || !P.spetta || d.pid !== P.pid) return false; if (d.t && d.mosse) P.arrivi[d.t] = d.mosse.map(soloMosse); if (d.fine) P.arrivi.fine = d.fine;
    if (d.posta && d.posta !== P.posta) { P.posta = d.posta; if (P.d) { numeri(); FX.riavvia($q(".zb-posta", P.d), "batte"); } }
    if (d.messe && d.turno === P.s.turno && P.fase === "aspetta") { P.messe = soloMosse(d.messe).filter(m => P.s.lati[0].mano.some(c => c.u === m.u) || m.sposta).map(m => { const c = P.chi.get(m.u); return m.sposta ? Object.assign(m, { da: c.z }) : m; }).filter(m => !m.sposta || m.da >= 0); disponi(); barra(); }
    if (P.sveglia) P.sveglia(); return true;
  }
  // aspetta le mosse del turno: null = la partita è finita prima (qualcuno si è ritirato)
  async function mosseDi(t, io) { for (;;) { if (P !== io) return null; if (P.arrivi[t]) return P.arrivi[t]; if (P.arrivi.fine) return null; const alti = Object.keys(P.arrivi).some(k => +k > t); if (alti) Online.ridammi(); await new Promise(f => { P.sveglia = f; setTimeout(f, 4000); }); if (P === io) P.sveglia = null; } }
  // contro il computer: mazzi a caso, a tema o costruiti, secondo il livello
  function controComputer(i) {
    const ia = i, prova = !!provaSel, mio = inUso().slice(); let ne, nome;
    if (ia === 0) { const l = ZM_caso(CARTE.map(c => c.id)); const n = [0, 3, 3, 2, 2, 1, 1]; ne = l.filter(x => n[dati()[x].c]-- > 0); nome = "Recluta"; }
    else if (ia === 1) { const g = {}; CARTE.forEach(c => (g[c.serie] = g[c.serie] || []).push(c.id)); const k = Object.keys(g).filter(x => g[x].length >= 12), se = k[Math.floor(Math.random() * k.length)]; ne = ZM_caso(g[se]).slice(0, 12); nome = SERIE[se].nome; }
    else { const altri = ZONE_MAZZI.filter(m => m.id !== provaSel), m = altri[Math.floor(Math.random() * altri.length)]; ne = m.carte.slice(); nome = m.nome; }
    const lv = [1, 10, 15, 30][ia]; return { mio, ne, nome, ia, posta: true, varianti: prova || !varMie(mio) ? null : [varMie(mio), null], aspetto: [aspMio(mio), {}], livelli: [prova ? {} : livMiei(mio), Object.fromEntries(ne.map(x => [x, lv]))], bonus: [bonusMazzo(mio, prova ? () => 1 : mioBonus), bonusMazzo(ne, () => [0, 0, 1, 2][ia])] };
  }
  const livMiei = ids => Object.fromEntries(ids.filter(i => S.carte[i]).map(i => [i, livello(i)]));
  const livCarta = c => P && P.o.livelli && P.o.livelli[c.l] && P.o.livelli[c.l][c.id] || 0;
  const aspDi = c => P && P.o.aspetto && P.o.aspetto[c.l] && P.o.aspetto[c.l][c.id] || {};
  const ZM_caso = l => { l = l.slice(); for (let i = l.length; i-- > 1;) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  function indicizza() { const s = P.s; for (const L of s.lati) for (const c of [...L.mazzo, ...L.mano]) P.chi.set(c.u, c); for (const z of s.zone) for (const l of z.c) for (const c of l) P.chi.set(c.u, c); }
  const dove = u => { for (const z of P.s.zone) for (const l of [0, 1]) { const c = z.c[l].find(x => x.u === u); if (c) return c; } return null; };

  // il mio riquadro: icona con la sua cornice, livello, nome e titolo (o il mazzo che sto usando)
  const nomeIo = () => P.spetta ? P.spetta.nome : S.profilo && S.profilo.nome || "Tu", io2 = t => P.spetta ? P.spetta.nome : t;   // io2: «Tu», oppure il nome di chi sto guardando
  const avatarIo = () => { if (P.spetta) return htmlAvatar(String(P.spetta.avatar || "")); const a = S.profilo && PER_ID[S.profilo.avatar] ? S.profilo.avatar : P.mioVolto; return Cosmetici.avatar(a, S.admin ? "" : Cosmetici.stato().cornice) + (!S.admin && S.lv ? Livello.badge(Livello.info().liv, "zb-lv") : ""); };
  const sottoIo = () => P.spetta ? P.spetta.sottoIo : P.o.sottoMio ? P.o.sottoMio : P.L && P.L.id === "gara" ? "Mazzo della Classificata" : provaSel && P.conPosta ? "Mazzo " + ZONE_MAZZI.find(m => m.id === provaSel).nome : (typeof Trofei !== "undefined" && Trofei.titoloAttuale && Trofei.titoloAttuale()) || `Mazzo ${stato().a + 1}`;
  // chi ha l'iniziativa ha l'icona accesa: le sue carte si girano per prime
  function iniziativa(primo) { $t(".zb-chi", P.d).forEach((e, i) => { const si = i === primo; if (si && !e.classList.contains("tocca-lui") && P.s.turno > 1) FX.riavvia(e, "acceso"); e.classList.toggle("tocca-lui", si); e.setAttribute("aria-label", `${i ? P.nome : io2("Tu")}: ${si ? "gira le carte per primo" : "gira le carte per secondo"}`); }); }
  function monta() {
    const d = document.createElement("div"); d.id = "zb"; d.className = "zb"; const s = P.s;
    d.innerHTML = `<div class="zb-sfondo"><img alt="" draggable="false"><div class="zb-vivo"></div><div class="zb-luci"></div><canvas class="zb-polvere"></canvas></div>
      ${s.zone.map((z, i) => `<div class="zb-zona chiusa" data-z="${i}"><div class="zb-luce ne"></div><div class="zb-luce mio"></div><div class="zb-posti">${"<i></i>".repeat(4)}</div></div>`).join("")}
      ${s.zone.map((z, i) => `<div class="zb-placca chiusa" data-z="${i}"><i class="zb-pb"></i><div class="zb-pi"><div class="zb-foto"></div><span class="zb-nome">?</span><span class="zb-regola">Si apre al turno ${i + 1}</span></div><b class="zb-tot ne"><i>0</i></b><b class="zb-tot mio"><i>0</i></b></div>`).join("")}
      <div class="zb-carte"></div>
      <header class="zb-su"><div class="zb-lato"><button class="zb-chi mio" data-zona="chi" data-k="0"><span class="zb-volto">${avatarIo()}</span><span class="zb-chi-t"><b>${esc(nomeIo())}</b><small>${esc(sottoIo())}</small></span></button><div class="zb-conti"><button data-zona="trk" data-k="mazzo" aria-label="Le carte del tuo mazzo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h10v14H5z" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round"/><path d="M9 21h10V7" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg><b>12</b></button><button data-zona="trk" data-k="morte" aria-label="Le carte distrutte"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500a8.500 8.500 0 0 0-5.500 15V21h11v-3.500A8.500 8.500 0 0 0 12 2.500z" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round"/><circle cx="8.800" cy="11.500" r="1.900" fill="currentColor"/><circle cx="15.200" cy="11.500" r="1.900" fill="currentColor"/><path d="M10.500 21v-2.500M13.500 21v-2.500" stroke="currentColor" stroke-width="1.800"/></svg><b>0</b></button></div></div>
        <button class="zb-posta" data-zona="rilancia"${P.conPosta ? "" : " hidden"} aria-label="La posta: tocca per rilanciare"><svg viewBox="0 0 64 72" aria-hidden="true"><path d="M32 2 60 24 32 34 4 24z" fill="#fff1b8"/><path d="M4 24 32 34 32 70z" fill="#f09a1c"/><path d="M60 24 32 34 32 70z" fill="#ffc64a"/><path d="M32 2 60 24 32 34z" fill="#ffdd7a"/><path d="M32 2 60 24 32 70 4 24z" fill="none" stroke="#3a1c00" stroke-width="2.500" stroke-linejoin="round"/></svg><b>1</b><small>Rilancia</small></button>
        <button class="zb-chi ne" data-zona="chi" data-k="1"><span class="zb-volto">${P.vivo || P.spetta && P.spetta.vivo ? htmlAvatar(String((P.vivo || P.spetta).avatar2 || (P.vivo || {}).avatar || "")) : `<span class="cornice-avatar"><img class="avatar" src="${imgMini(P.volto)}" alt=""></span>`}<span class="zb-manone"></span></span><span class="zb-chi-t"><b>${esc(P.nome)}</b><small>${esc(P.sotto)}</small></span></button><button class="zb-occhi" data-zona="occhi" aria-label="Chi ti sta guardando" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.600-6.500 10-6.500S22 12 22 12s-3.600 6.500-10 6.500S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2.200"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg><b></b></button></header>
      <aside class="zb-trk" hidden></aside>
      <div class="zb-info" aria-live="polite"></div>
      <footer class="zb-giu"><button class="zb-b ritiro" data-zona="menu">${P.spetta ? "Esci" : "Ritirati"}</button><button class="zb-b indietro" data-zona="annulla" aria-label="Riprendi le carte messe in questo turno" title="Riprendi le carte messe in questo turno" hidden><svg class="ico" viewBox="0 0 24 24"><path d="M9 7 4 12l5 5M4 12h11a5 5 0 0 1 0 10h-3"/></svg></button><div class="zb-en" aria-label="Energia"><b>1</b></div><button class="zb-b fine zb-fine" data-zona="fine"><b>Fine turno</b><small>1/6</small></button>${P.spetta && P.spetta.replay ? `<div class="zb-rv"><button data-zona="rv" data-k="fermo" aria-pressed="false" aria-label="Pausa"><svg viewBox="0 0 24 24"><path d="M7 4h4v16H7zM14 4h4v16h-4z"/></svg></button><button data-zona="rv" data-k="veloce" aria-pressed="false" aria-label="Più veloce"><svg viewBox="0 0 24 24"><path d="M3 5l8 7-8 7zM12 5l8 7-8 7z"/></svg></button></div>` : ""}</footer>
      <div class="zb-scritta" hidden></div>${S.admin && !P.vivo ? `<button class="btn piccolo oro zb-admin" data-zona="admin-vinci">Vinci</button>` : ""}`;
    d.style.setProperty("--k-t", lento()); d.classList.toggle("senza-posta", !P.conPosta); d.classList.toggle("spetta", !!P.spetta); d.classList.toggle("nascosta", !!(P.spetta && P.spetta.vivo));
    document.body.appendChild(d); document.body.classList.add("in-battaglia", "in-zone"); P.d = d; P.tav = $q(".zb-carte", d);
    d.addEventListener("pointerdown", giu); d.addEventListener("pointermove", muovi); d.addEventListener("pointerup", su); d.addEventListener("pointercancel", su); d.addEventListener("contextmenu", e => e.preventDefault());
    if (innerWidth >= 1100 && innerHeight >= 500) P.trk = stato().trk || ""; addEventListener("resize", misura); misura(); polvere(); preparaFinali(P);
    try { Suoni.entra(); } catch (e) {}
  }
  function smonta(zitto) { if (!P) return; if (!P.spetta && !P.esito) Online.dice({ pid: P.pid, fine: { v: 1, come: "via" } }); Vista.chiudi(true); { const q = $q("#zq"); if (q) q.remove(); } P.chiusa = true; removeEventListener("resize", misura); if (P.palco) P.palco.distruggi(); if (P.vivoS) P.vivoS.ferma(); Arredi.basta(); P.d.remove(); document.body.classList.remove("in-battaglia", "in-zone"); P = null; Online.annuncia(); if (!zitto) disegna(); }

  // ---------- misure: tutto il tavolo si calcola dallo spazio che c'è, così sta su ogni schermo senza scorrere ----------
  function misura() {
    if (!P) return; const cs = getComputedStyle(P.d), T = parseFloat(cs.paddingTop) || 0, B0 = parseFloat(cs.paddingBottom) || 0, W = P.d.clientWidth, H = P.d.clientHeight - T - B0, basso = H < 500 && W > H, largo = W > 760 && !basso, corto = !basso && H < 650;   // basso = telefono girato di lato
    const off = P.trk && largo && W >= 1100 ? 268 : 0, su = basso ? 54 : largo ? 92 : corto ? 94 : 104, giu = largo ? 84 : corto ? 70 : 80, info = basso ? 4 : 8, manoH = Math.min(largo ? 190 : (W - 24) / 4.02 * 1.42, H * (basso ? .30 : largo ? .205 : .185)), y0 = T + su, y1 = T + H - (basso ? 6 : giu) - manoH - info, bh = y1 - y0, sp = largo ? 14 : 6, tw = Math.min(W - 12 - off * 1.04, largo ? 1180 : 900), x0 = off + (W - off - tw) / 2, cw = (tw - sp * 2) / 3, phMin = basso ? 58 : largo ? 126 : corto ? 66 : 112, gem = basso ? 10 : 20;   // gem = quanto le gemme dei punti sporgono dal quadro
    let ph = phMin, spazio = (bh - ph) / 2 - 8 - gem, best = null; for (const col of [2, 4]) { const rig = 4 / col, w = Math.min((cw - 8 - (col - 1) * 4) / col, (spazio - (rig - 1) * 4) / rig / 1.4); if (!best || w > best.w) best = { w, col }; }
    { const rig = 4 / best.col, usato = (rig * Math.floor(best.w) * 1.4 + (rig - 1) * 4) * 2 + 18 + gem * 2; ph = Math.max(phMin, Math.min(basso ? 74 : corto ? 84 : largo ? 180 : cw * 1.12, (bh - usato) * .86)); }
    const M = P.M = { off, cx: off + (W - off) / 2, gem, W, H, T, y0, y1, x0, cw, sp, ph, yc: y0 + bh / 2, w: Math.floor(best.w), col: best.col, manoH, manoY: y1 + info, info, y1i: y1 };
    M.h = M.w * 1.4; M.mw = manoH / 1.4 * .97;
    const st = (el, o) => Object.assign(el.style, Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === "number" ? v + "px" : v])));
    $t(".zb-zona", P.d).forEach((el, i) => st(el, { left: x0 + i * (cw + sp), top: y0, width: cw, height: bh })); $t(".zb-placca", P.d).forEach((el, i) => st(el, { left: x0 + i * (cw + sp), top: M.yc - ph / 2, width: cw, height: ph })); $t(".zb-zona", P.d).forEach((el, i) => $t(".zb-posti i", el).forEach((q, k) => { const a = posto(i, 0, k); st(q, { left: a.x - x0 - i * (cw + sp), top: a.y - y0, width: M.w, height: M.h }); }));
    sfondo();
    st($q(".zb-su", P.d), { top: T, height: su }); st($q(".zb-info", P.d), { bottom: P.d.clientHeight - y1 + 4 }); st($q(".zb-giu", P.d), { top: T + H - giu, height: giu }); P.d.classList.toggle("largo", largo); P.d.classList.toggle("basso", basso); P.d.classList.toggle("corto", corto); st($q(".zb-trk", P.d), { top: y0 + (largo ? 4 : 0), maxHeight: T + H - giu - y0 - 8 }); P.d.classList.toggle("trk-fisso", !!off); P.d.classList.toggle("trk-puo", largo && W >= 1100); M.basso = basso; disponi(true);
  }
  function posto(z, l, k) { const M = P.M, rig = Math.floor(k / M.col), c = k % M.col, tot = M.col * M.w + (M.col - 1) * 4, x = M.x0 + z * (M.cw + M.sp) + (M.cw - tot) / 2 + c * (M.w + 4), dy = M.ph / 2 + 4 + M.gem + rig * (M.h + 5); return { x, y: l ? M.yc - dy - M.h : M.yc + dy, w: M.w }; }
  // la mano è un ventaglio: le carte ai lati scendono e si inclinano un po'
  function postoMano(i, n) { const M = P.M, mx = Math.min(M.W - M.off - (M.basso ? 420 : 18), 820), passo = Math.min(M.mw * 1.03, (mx - M.mw) / Math.max(1, n - 1)), tot = passo * (n - 1) + M.mw, k = i - (n - 1) / 2; return { x: M.cx - tot / 2 + i * passo, y: M.manoY + 4 + k * k * (n > 4 ? 1.6 : 2.2), w: M.mw, r: k * (n > 5 ? 2.2 : 2.8) }; }
  const FUORI = { mazzo: () => ({ x: P.M.W + 20, y: P.M.manoY, w: P.M.mw }), nemico: () => ({ x: P.M.W / 2 - 20, y: -90, w: P.M.w }) };
  function metti(el, p, z) { el._p = p; el.style.width = p.w + "px"; el.style.translate = `${p.x}px ${p.y}px`; el.style.transform = `rotate(${p.r || 0}deg)`; el.style.zIndex = z; }
  function crea(u, da) {
    const c = P.chi.get(u), el = document.createElement("div"); el.className = "zc zb-c"; el.dataset.u = u; if (c && c.ped || !c || !c.id) { el.classList.add("pedina"); el.innerHTML = `<i class="zc-ped"></i>${gemma("p", c ? c.p : 1)}`; }
    else el.innerHTML = htmlCartaZ(c.id, Object.assign({ subito: 1, costo: Z.costo(c), pot: c.p + c.m, liv: livCarta(c), d: { c: c.c, p: c.b, v: c.v } }, (a => ({ rar: a.r, ultra: a.u, olo: a.o, st: a }))(aspDi(c)))) + `<i class="zc-dietro ${Stili.classeRetro((P.o.retro || [])[c.l])}"></i>`; if (c && Z.leggi(c.a || "").some(a => a.q === "C")) el.classList.add("continua");
    P.tav.appendChild(el); P.el.set(u, el); el.style.transition = "none"; metti(el, da, 5); void el.offsetWidth; el.style.transition = ""; return el;
  }
  // mette ogni carta al suo posto. f = foto del tavolo durante lo svelamento; senza foto usa lo stato vero più le carte appena messe
  function disponi(secco, f) {
    if (!P || !P.M) return; const s = P.s, vive = new Set(); if (secco) P.tav.classList.add("secco");
    const tav = f ? f.z.map(z => z.c.map(l => l.slice())) : s.zone.map(z => z.c.map(l => l.map(c => c.u)));
    if (!f) for (const m of P.messe) { if (m.sposta) tav[m.da][0] = tav[m.da][0].filter(u => u !== m.u); tav[m.z][0].push(m.u); }
    tav.forEach((z, i) => z.forEach((l, k) => l.forEach((u, n) => { vive.add(u); const el = P.el.get(u) || crea(u, k ? FUORI.nemico() : FUORI.mazzo()); if (el !== P.tira) metti(el, posto(i, k, n), 4 + n); el.classList.toggle("in-attesa", !f && P.messe.some(m => m.u === u)); el.classList.remove("in-mano", "sel", "no"); })));
    const mano = f ? f.mano[0] : s.lati[0].mano.filter(c => !P.messe.some(m => m.u === c.u)).map(c => c.u);
    mano.forEach((u, n) => { vive.add(u); const el = P.el.get(u) || crea(u, FUORI.mazzo()); const p = postoMano(n, mano.length), sel = P.sel === u; if (el !== P.tira) metti(el, p, 10 + n); el.classList.add("in-mano"); el.classList.toggle("sel", sel); el.classList.remove("in-attesa", "coperta", "su", "giu"); if (P.spetta && P.spetta.vivo) el.classList.add("coperta"); if (!f) { const c = P.chi.get(u); cifra($q(".zc-c i", el), Z.costo(c)); $q(".zc-c", el).classList.toggle("meno", Z.costo(c) < c.c); const pt = $q(".zc-p", el), v = c.p + c.m, b = c.b; cifra($q("i", pt), v); pt.className = "zc-p" + (v > b ? " piu" : v < b ? " men" : ""); el.classList.toggle("no", P.fase === "gioca" && Z.costo(c) > energia()); } });
    for (const [u, el] of [...P.el]) if (!vive.has(u)) { P.el.delete(u); el.classList.add("via"); setTimeout(() => el.remove(), secco ? 0 : 260); }
    if (secco) { void P.tav.offsetWidth; P.tav.classList.remove("secco"); }
  }
  function numeri(f) {
    f = f || Z.foto(P.s); for (const [u, q] of Object.entries(f.p)) { const el = P.el.get(+u), c = P.chi.get(+u); if (!el || el.classList.contains("in-mano")) continue; const b = $q(".zc-p", el), base = c && c.b !== undefined ? c.b : q.b; if (b) { cifra($q("i", b), q.p); b.className = "zc-p" + (q.p > base ? " piu" : q.p < base ? " men" : ""); } el.classList.toggle("scudata", q.v && q.sc); el.classList.toggle("muta", q.mu); }
    f.z.forEach((z, i) => { const pl = $t(".zb-placca", P.d)[i], zo = $t(".zb-zona", P.d)[i]; [["mio", 0], ["ne", 1]].forEach(([k, l]) => { const b = $q(".zb-tot." + k, pl); if (b.textContent !== String(z.t[l])) { $q("i", b).textContent = z.t[l]; FX.riavvia(b, "batte"); } }); const d = z.t[0] - z.t[1]; for (const e of [pl, zo]) { e.classList.toggle("vinco", d > 0); e.classList.toggle("perdo", d < 0); } if (z.ap && zo.classList.contains("chiusa")) apriZona(i); });
    { const m = $q(".zb-manone", P.d); m.textContent = f.mano[1].length; m.title = `${f.mano[1].length} carte in mano`; } $q(".zb-posta b", P.d).textContent = P.posta; P.ultimaFoto = f; tracker();
  }
  // ---------- il tracker: cosa resta nel mazzo, cosa è stato distrutto, cosa ha mostrato il nemico ----------
  // Si basa sulla foto del tavolo che stai guardando, quindi durante lo svelamento non anticipa niente
  function dovEra(u) {
    const f = P.ultimaFoto; if (!f) return "mazzo"; if (f.z.some(z => z.c.some(l => l.includes(u)))) return P.morte.some(m => m.u === u) ? "rinata" : "campo"; if (f.mano.some(l => l.includes(u))) return "mano";
    return P.morte.some(m => m.u === u) ? "distrutta" : P.scartate.some(m => m.u === u) ? "scartata" : "mazzo";
  }
  const DOVE = { mano: "In mano", campo: "In campo", rinata: "Rinata", distrutta: "Distrutta", scartata: "Scartata" };
  function cellaTrk(u, spenta, etic, ne) { const c = P.chi.get(u), mia = !ne && !provaSel && S.carte[c.id]; return `<button class="zc${spenta ? " spenta" : ""}" data-zona="trk-carta" data-u="${u}" aria-label="${esc(PER_ID[c.id].nome)}${etic ? ", " + etic : ""}">${htmlCartaZ(c.id, Object.assign({ subito: 1, costo: c.c, pot: c.p, d: { c: c.c, p: c.b, v: c.v } }, mia ? { rar: rarCarta(c.id), ultra: haUltra(c.id) } : {}))}${etic ? `<em>${etic}</em>` : ""}</button>`; }
  function tracker() {
    if (!P || !P.d) return; const [bm, bd] = $t(".zb-conti button", P.d), resta = P.mazzo.filter(u => dovEra(u) === "mazzo").length;
    for (const [b, n] of [[bm, resta], [bd, P.morte.length]]) { const e = $q("b", b); if (e.textContent !== String(n)) { e.textContent = n; FX.riavvia(b, "batte"); } } bm.classList.toggle("on", P.trk === "mazzo"); bd.classList.toggle("on", P.trk === "morte");
    const a = $q(".zb-trk", P.d); a.hidden = !P.trk; if (!P.trk) { P.trkHtml = ""; return; }
    let h = ""; const griglia = l => `<div class="zt-g">${l.join("")}</div>`, ids = l => l.map(m => m.u);
    if (P.trk === "mazzo") h = `<p>${!resta ? "Il mazzo è finito: le hai pescate tutte." : resta === 1 ? `Ne resta <b>1</b> su ${P.mazzo.length}, quella accesa${P.s.turno < 6 ? ": la peschi al prossimo turno" : ""}.` : `Ne restano <b>${resta}</b> su ${P.mazzo.length}, quelle accese.${P.s.turno < 6 ? ` Al prossimo turno ognuna ha 1 probabilità su ${resta} di arrivare.` : ""}`}</p>${griglia(P.mazzo.map(u => { const d = dovEra(u); return cellaTrk(u, d !== "mazzo", DOVE[d] || ""); }))}`;
    else if (P.trk === "morte") { const mie = P.morte.filter(m => m.l === 0), sue = P.morte.filter(m => m.l === 1), sez = (t, l, ne) => l.length ? `<h4>${t} <b>${l.length}</b></h4>${griglia(ids(l).map(u => { const d = dovEra(u); return cellaTrk(u, false, d === "rinata" ? "Rinata" : d === "mano" && !ne ? "In mano" : "", ne); }))}` : ""; h = (sez("Tue", mie) + sez(`Di ${esc(P.nome)}`, sue, true) || "<p>Nessuna carta è stata ancora distrutta.</p>") + sez("Scartate da te", P.scartate); }
    else { h = `<p>${P.viste.length ? `Ha mostrato <b>${P.viste.length}</b> ${P.viste.length === 1 ? "carta" : "carte"}. Le altre restano segrete finché non le gioca.` : "Non ha ancora mostrato nessuna carta."}</p>${griglia(P.viste.map(u => { const d = dovEra(u); return cellaTrk(u, d !== "campo" && d !== "rinata", d === "campo" ? "" : DOVE[d] || "", true); }).concat(Array(Math.max(0, 12 - P.viste.length)).fill('<span class="zc ignota"><i>?</i></span>')))}`; }
    h = `<div class="zt-t"><button data-zona="trk" data-k="mazzo" data-v="1" aria-pressed="${P.trk === "mazzo"}">Mazzo</button><button data-zona="trk" data-k="morte" data-v="1" aria-pressed="${P.trk === "morte"}">Distrutte</button><button data-zona="trk" data-k="nemico" data-v="1" aria-pressed="${P.trk === "nemico"}">Nemico</button><button class="zt-x" data-zona="trk" data-k="" data-v="1" aria-label="Chiudi">${ico("chiudi")}</button></div>${h}`;
    if (h !== P.trkHtml) { P.trkHtml = h; a.innerHTML = h; }
  }
  function apriTracker(k) { const prima = !!P.trk; P.trk = k; if (P.d.classList.contains("trk-puo")) { stato().trk = k; if (prima !== !!k) { misura(); numeri(P.ultimaFoto); } } tracker(); }
  function apriDalTracker(b) { const tutte = $t(".zb-trk .zc[data-u]", P.d).map(x => +x.dataset.u), u = +b.dataset.u; Vista.apri({ lista: tutte.map(x => { const c = P.chi.get(x), ne = P.viste.includes(x) && !P.mazzo.includes(x); return { id: c.id, u: x, ne, prestito: ne || !!provaSel }; }), i: Math.max(0, tutte.indexOf(u)), da: b }); }
  function apriZona(i) { const z = P.s.zone[i], C = Z.CAMPI_Z[z.id], zo = $t(".zb-zona", P.d)[i], pl = $t(".zb-placca", P.d)[i]; $q(".zb-foto", pl).style.backgroundImage = `url(${quadro(z.id)})`; $q(".zb-nome", pl).textContent = C.nome; $q(".zb-regola", pl).textContent = C.desc; zo.classList.remove("chiusa"); pl.classList.remove("chiusa"); FX.riavvia(pl, "apre"); }
  // il quadro di una zona; i 5 campi classici usano i loro sfondi
  const quadro = id => Ambienti.ha("zona-" + id) ? Ambienti.url("zona-" + id) : Ambienti.url(Z.CAMPI_Z[id].img + "-largo");
  // lo sfondo è un disegno con tre corsie: lo ingrandisco e lo sposto finché le corsie stanno sotto le tre zone
  function sfondo() {
    const M = P.M, alto = M.W / P.d.clientHeight < .8, F = alto ? { n: "nexus-alto", a: .45, sx: .3155, y: .4225 } : { n: Ambienti.meglio("nexus-largo"), a: 1.78, sx: .2656, y: .397 }, im = $q(".zb-sfondo img", P.d), H = P.d.clientHeight; if (!Ambienti.ha(F.n)) return;
    if (P.fondo !== F.n) {
      P.fondo = F.n; im.classList.remove("su"); const io = P, A = Arredi.lato(io.o.arredi, 0), B = Arredi.lato(io.o.arredi, 1);
      im.onload = () => { if (P !== io) return; im.classList.add("su"); const q = [alto ? .06 : .13, 0, 0, 0]; if (io.vivoS) { Object.assign(io.vivoS.o, { q, k: F.y }); io.vivoS.metti(im); } else io.vivoS = Sfondi.vivo($q(".zb-vivo", io.d), { modo: 1, img: im, q, k: F.y, a: A.c, b: B.c, fa: A.m, fb: B.m, posto: () => io.postoS }); };
      Arredi.immagine(F.n, io.o.arredi, F.y).then(u => { if (P === io && io.fondo === F.n) im.src = u; });
    }
    const w = Math.max((M.cw + M.sp) / F.sx, Math.max(M.cx, M.W - M.cx) * 2.04, M.yc / F.y * F.a, (H - M.yc) / (1 - F.y) * F.a), h = w / F.a; P.postoS = [M.cx - w / 2, M.yc - F.y * h, w, h]; Object.assign(im.style, { width: w + "px", height: h + "px", left: P.postoS[0] + "px", top: P.postoS[1] + "px" });
  }
  // polvere di luce che sale: rossa dalla parte del nemico, azzurra dalla tua
  function polvere() {
    const io = P, cv = $q(".zb-polvere", P.d), g = cv.getContext("2d"); if (ridotto) return; const k = Math.min(1.5, devicePixelRatio || 1), l = Array.from({ length: innerWidth > 760 ? 60 : 34 }, () => ({ x: Math.random(), y: Math.random(), r: .6 + Math.random() * 1.8, v: .015 + Math.random() * .04, f: Math.random() * 6 })); let u = 0;
    (function giro(t) { if (P !== io) return; requestAnimationFrame(giro); if (t - u < 32 || document.hidden) return; const dt = Math.min(.1, (t - u) / 1000); u = t; const W = cv.clientWidth, H = cv.clientHeight; if (cv.width !== Math.round(W * k)) { cv.width = Math.round(W * k); cv.height = Math.round(H * k); } g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); const yc = P.M ? P.M.yc / H : .42;
      for (const p of l) { p.y -= p.v * dt; if (p.y < 0) p.y = 1; g.globalAlpha = .35 + .35 * Math.sin(t / 700 + p.f); g.fillStyle = p.y < yc ? "#ff8a9c" : "#9fe0ff"; g.beginPath(); g.arc((p.x + Math.sin(t / 3000 + p.f) * .012) * W, p.y * H, p.r, 0, 7); g.fill(); } })(0);
  }
  const energia = () => P.s.en[0] - P.messe.reduce((t, m) => t + (m.sposta ? 0 : Z.costoQui(P.s, P.chi.get(m.u), m.z)), 0);
  function barra() {
    const g = P.fase === "gioca", vedo = g || P.spetta && P.fase === "aspetta", e = vedo ? energia() : 0, f = $q(".zb-fine", P.d), en = $q(".zb-en b", P.d); if (vedo && en.textContent !== String(e)) FX.riavvia($q(".zb-en", P.d), "batte"); if (vedo) en.textContent = e; $q(".zb-en", P.d).classList.toggle("vuota", !e); $q(".indietro", P.d).hidden = !g || !P.messe.length; f.disabled = !g; $q("b", f).textContent = P.fase === "svela" ? "Si scopre" : P.fase === "aspetta" ? "Aspetta" : P.fase === "finita" ? "Finita" : "Fine turno"; $q("small", f).textContent = P.vivo && g && P.sec ? `${P.sec} s` : `${P.s.turno}/6`; if (!g) f.classList.remove("poco");
    f.classList.toggle("pronta", g && !P.s.lati[0].mano.some(c => !P.messe.some(m => m.u === c.u) && Z.costo(c) <= e)); P.d.classList.toggle("svela", P.fase === "svela");
    const r = $q(".zb-posta", P.d); r.disabled = !g || P.rilanciato[0]; r.classList.toggle("puoi", g && !P.rilanciato[0]); $q("small", r).textContent = P.rilanciato[0] || P.spetta ? "Posta" : "Rilancia";
    if (P.spetta) $q("b", f).textContent = P.fase === "svela" ? "Si scopre" : P.fase === "finita" ? "Finita" : "Sceglie"; else if (g || P.fase === "domanda") mostraMesse();
  }
  // a chi guarda si mandano anche le carte appoggiate prima del Fine turno (dal vivo no: l'avversario non le deve sapere)
  function mostraMesse() { const d = { pid: P.pid, turno: P.s.turno, posta: P.posta, messe: P.vivo ? [] : P.messe.map(m => ({ u: m.u, z: m.z, sposta: m.sposta })) }, k = JSON.stringify(d); if (k !== P.detto) { P.detto = k; Online.dice(d); } }
  const suggerimento = () => { const t = P.s.turno; if (P.prima) { const T = { 1: "Tocca una carta per vederla grande, trascinala in una zona per giocarla. Al turno 1 hai 1 energia.", 2: "Sotto ogni quadro c'è la tua potenza, sopra quella del nemico. L'icona illuminata in alto è di chi gira le carte per primo: chi sta vincendo.", 3: "Ultima zona aperta: leggi le tre regole e scegli dove puntare. Te ne bastano 2 su 3.", 4: "Se stai perdendo giri le carte per secondo: è il momento buono per quelle che colpiscono il nemico.", 5: P.conPosta ? "Ti senti forte? Tocca il cristallo in alto per raddoppiare la posta. Se va male puoi ritirarti." : "Guarda quale zona è già persa: a volte conviene lasciarla e puntare sulle altre due.", 6: "Ultimo turno: dopo questo si contano le zone." }; return T[t]; } return ""; };
  // la striscia compare sopra la mano solo quando serve e poi va via da sola
  let spegniInfo = 0;
  function info(h, tipo) { const e = $q(".zb-info", P.d); clearTimeout(spegniInfo); if (!h) { e.classList.remove("su"); return; } e.innerHTML = h; e.dataset.tipo = tipo || ""; e.classList.add("su"); if (tipo !== "domanda") spegniInfo = setTimeout(() => e.classList.remove("su"), tipo === "carta" ? 5200 * lento() : tipo === "no" ? 1800 : tipo === "avviso" ? 3600 : 6500); }
  function infoCartaZ(u) { const c = P.chi.get(u); if (!c) return; if (c.ped || !c.id) return info(`<b>${PEDINA_NOME}</b> <span class="zt">Una carta senza abilità: occupa un posto e porta solo la sua potenza.</span>`, "carta"); const el = P.el.get(u); info(`<b class="zb-in${livCarta(c) >= 25 ? " nome-vivo" : ""}">${esc(PER_ID[c.id].nome)}</b>${c.ab === false ? `<span class="zt spenta">Abilità tolta.</span>` : htmlTesto(c.a)}`, "carta"); if (el) FX.riavvia(el, "tocca"); }
  function scritta(t, sotto, cl = "") { const e = $q(".zb-scritta", P.d); e.hidden = false; e.className = "zb-scritta " + cl; e.innerHTML = `<b>${t}</b>${sotto ? `<span>${sotto}</span>` : ""}`; FX.riavvia(e, "passa"); const io = P; setTimeout(() => { if (P === io && !e.classList.contains("ferma")) e.hidden = true; }, 1100 * lento()); }

  // ---------- toccare e trascinare ----------
  let tocco = null;
  const zonaSotto = (x, y) => { const M = P.M; if (y < M.y0 - 20 || y > M.y1i + 16) return -1; for (let i = 0; i < 3; i++) { const a = M.x0 + i * (M.cw + M.sp); if (x >= a - M.sp / 2 && x <= a + M.cw + M.sp / 2) return i; } return -1; };
  function giu(e) {
    if (!P || e.target.closest("[data-zona]") || tocco) return; if (P.fase === "svela") return;
    if (P.trk && !P.d.classList.contains("trk-fisso")) { if (!e.target.closest(".zb-trk")) apriTracker(""); return; } if (e.target.closest(".zb-trk")) return;
    { const x = $q(".zb-scritta", P.d); if (!x.classList.contains("ferma")) x.hidden = true; }
    const el = e.target.closest(".zb-c"); tocco = { id: e.pointerId, x: e.clientX, y: e.clientY, el, u: el ? +el.dataset.u : 0, muove: false, z: zonaSotto(e.clientX, e.clientY) };
    if (el && P.fase === "gioca") { const c = P.chi.get(tocco.u), m = P.messe.find(q => q.u === tocco.u); tocco.puo = c && c.l === 0 && (el.classList.contains("in-mano") || !!m || Z.mobile(P.s, c)); try { P.d.setPointerCapture(e.pointerId); } catch (x) {} }
  }
  function muovi(e) {
    if (!tocco || e.pointerId !== tocco.id || !tocco.puo) return; const dx = e.clientX - tocco.x, dy = e.clientY - tocco.y; if (!tocco.muove && Math.hypot(dx, dy) < 9) return;
    if (!tocco.muove) { tocco.muove = true; P.tira = tocco.el; tocco.p0 = tocco.el._p; tocco.el.classList.add("tirata"); illumina(tocco.u); }
    const p = tocco.p0; tocco.el.style.zIndex = 90; tocco.vx = (tocco.vx || 0) * .7 + (e.clientX - (tocco.ux ?? e.clientX)) * .3; tocco.ux = e.clientX; tocco.el.style.translate = `${p.x + dx}px ${p.y + dy - 18}px`; tocco.el.style.transform = `rotate(${Math.max(-16, Math.min(16, tocco.vx * 1.6))}deg) scale(1.1)`; const z = zonaSotto(e.clientX, e.clientY - 10); $t(".zb-zona", P.d).forEach((x, i) => x.classList.toggle("sopra", i === z && x.classList.contains("si")));
  }
  function su(e) {
    if (!tocco || e.pointerId !== tocco.id) return; const t = tocco; tocco = null; if (!P) return;
    if (t.muove) { P.tira = null; info(""); if (P.fase !== "gioca") { t.el.classList.remove("tirata"); spegni(); disponi(); return; } t.el.classList.remove("tirata"); const z = e.type === "pointercancel" ? -1 : zonaSotto(e.clientX, e.clientY - 10); spegni(); if (z >= 0) gioca(t.u, z); else { riprendi(t.u); disponi(); barra(); } return; }
    if (t.el && !t.el.classList.contains("coperta")) return apriInPartita(t.u, t.el);
    if (!t.el && e.type === "pointerup") { const pl = $t(".zb-placca", P.d).findIndex(x => { const b = x.getBoundingClientRect(); return e.clientX >= b.x && e.clientX <= b.right && e.clientY >= b.y - 14 && e.clientY <= b.bottom + 14; }); if (pl >= 0) apriQuadro(pl); }
  }
  // la carta grande durante la partita, con i pulsanti per giocarla anche senza trascinare
  function apriInPartita(u, el) {
    const c = P.chi.get(u); if (!c) return; if (c.ped || !c.id) return info(`<b>${PEDINA_NOME}</b> <span class="zt">Occupa un posto e porta solo la sua potenza.</span>`, "carta");
    const inMano = el.classList.contains("in-mano"), lista = inMano ? P.s.lati[0].mano.filter(x => !P.messe.some(m => m.u === x.u)) : (() => { for (const z of P.s.zone) for (const l of [0, 1]) if (z.c[l].includes(c)) return z.c[l].filter(x => x.id && x.vis); return [c]; })(), l = lista.includes(c) ? lista : [c];
    Vista.apri({ lista: l.map(x => ({ id: x.id, u: x.u, ne: x.l === 1, prestito: !!provaSel || x.l === 1 })), i: l.indexOf(c), da: el, sotto: x => {
      if (P.fase !== "gioca") return ""; const q = P.chi.get(x.u), messa = P.messe.some(m => m.u === x.u); if (q.l !== 0) return ""; if (messa) return `<button class="btn oro" data-zona="gioca-in" data-u="${x.u}" data-z="-1">Riprendi in mano</button>`; if (q.vis && !Z.mobile(P.s, q)) return "";
      return `<small>${q.vis ? "Spostala in" : "Giocala in"}</small><div class="zv-zone">${P.s.zone.map((z, i) => { const no = vaBene(x.u, i); return `<button class="btn${no ? "" : " oro"}" data-zona="gioca-in" data-u="${x.u}" data-z="${i}"${no ? ` disabled title="${esc(no === "torna" ? "È già qui" : no)}"` : ""}>${esc(z.aperta ? Z.CAMPI_Z[z.id].nome : `Zona ${i + 1}`)}</button>`; }).join("")}</div>${(() => { const n = [0, 1, 2].map(i => vaBene(x.u, i)); return n.every(Boolean) && n[0] !== "torna" ? `<small class="zv-no">${esc(n[0])}</small>` : ""; })()}`; } });
  }
  function apriQuadro(i) {
    const z = P.s.zone[i], C = Z.CAMPI_Z[z.id], t = P.ultimaFoto ? P.ultimaFoto.z[i].t : Z.totali(P.s)[i], e = document.createElement("div"); e.className = "zv zq"; e.id = "zq";
    e.innerHTML = `<div class="zv-fondo"${z.aperta ? ` style="background-image:url(${quadro(z.id)})"` : ""}></div><div class="zq-in"><div class="zq-foto${z.aperta ? "" : " chiusa"}"${z.aperta ? ` style="background-image:url(${quadro(z.id)})"` : ""}><b>${z.aperta ? esc(C.nome) : "Zona chiusa"}</b></div><p class="zv-effetto">${z.aperta ? esc(C.desc) : `Si apre al turno ${i + 1}. Puoi già giocarci, ma non sai che regola avrà.`}</p><div class="zq-punti"><span class="mio"><b>${t[0]}</b>${esc(io2("Tu"))}</span><span class="ne"><b>${t[1]}</b>${esc(P.nome)}</span></div><p class="zv-conto">${t[0] === t[1] ? "Per ora è pari." : P.spetta ? `${esc(t[0] > t[1] ? P.spetta.nome : P.nome)} vince qui di ${Math.abs(t[0] - t[1])}.` : t[0] > t[1] ? `Stai vincendo qui di ${t[0] - t[1]}.` : `Qui stai perdendo di ${t[1] - t[0]}.`}</p></div>`;
    e.addEventListener("click", () => { e.classList.add("via"); setTimeout(() => e.remove(), 200); }); document.body.appendChild(e);
  }
  function vaBene(u, z) { const c = P.chi.get(u), m = P.messe.find(q => q.u === u), altre = P.messe.filter(q => q.u !== u), inCampo = c.z >= 0 && c.vis; if (inCampo) { if (z === c.z) return "torna"; return Z.lecita(P.s, c, z, altre); } const en = energia() + (m ? Z.costoQui(P.s, c, m.z) : 0); if (Z.costoQui(P.s, c, z) > en) return `Costa ${Z.costoQui(P.s, c, z)} e hai ${en} energia`; return Z.lecita(P.s, c, z, altre); }
  function illumina(u) { $t(".zb-zona", P.d).forEach((x, i) => { const r = vaBene(u, i); x.classList.toggle("si", !r || r === "torna"); x.classList.toggle("no", !!r && r !== "torna"); }); }
  function spegni() { $t(".zb-zona", P.d).forEach(x => x.classList.remove("si", "no", "sopra")); }
  function riprendi(u) { P.messe = P.messe.filter(m => m.u !== u); }
  function gioca(u, z) {
    const no = vaBene(u, z); P.sel = null; spegni(); if (no && no !== "torna") { info(`<b>${esc(no)}.</b>`, "no"); disponi(); barra(); try { navigator.vibrate && navigator.vibrate(30); } catch (e) {} return; }
    const c = P.chi.get(u); riprendi(u); if (no !== "torna") P.messe.push(c.z >= 0 && c.vis ? { u, z, da: c.z, sposta: true } : { u, z }); try { Suoni.posa(); } catch (e) {} disponi(); barra(); const el = P.el.get(u); if (el && !ridotto) el.animate([{ scale: 1.22 }, { scale: .94, offset: .6 }, { scale: 1 }], { duration: 300 });
  }

  // ---------- il turno ----------
  async function turno() {
    const io = P, s = P.s; P.fase = "attesa"; P.messe = []; P.fretta = false; info(""); barra(); const E = Z.racconta(s, () => Z.inizioTurno(s)); indicizza(); await pausa(P.s.turno === 1 ? 350 : 120); if (P !== io) return;
    await racconta(E, io); if (P !== io) return; iniziativa(s.primo); scritta(s.turno === 6 ? "Ultimo turno" : `Turno ${s.turno}`, `${s.en[0]} energia · ${s.primo ? `gira prima ${P.spetta ? P.nome : "il nemico"}` : P.spetta ? `gira prima ${P.spetta.nome}` : "giri prima tu"}`); disponi(); numeri();
    await new Promise(r => setTimeout(r, 60)); if (P !== io) return;
    if (P.spetta) { P.fase = "aspetta"; barra(); if (P.spetta.replay && P.arrivi[s.turno]) { P.fretta = !!P.spetta.veloce; await pausa(700); if (P !== io) return; for (let i = 1; i <= P.arrivi[s.turno][0].length; i++) { arriva({ pid: P.pid, messe: P.arrivi[s.turno][0].slice(0, i), turno: s.turno }); suona("posa"); await pausa(650); if (P !== io) return; } } else if (!P.arrivi[s.turno]) { info(`<b>${esc(P.spetta.nome)}</b> <span class="zt">sta scegliendo cosa giocare…</span>`); if (P.spetta.messe) { arriva({ pid: P.pid, messe: P.spetta.messe, turno: s.turno }); P.spetta.messe = null; } } const m = await mosseDi(s.turno, io); if (P !== io) return; if (!m) return fine(P.arrivi.fine.v, P.arrivi.fine.come); return svela(io, m); }
    if (P.vivo) { tocca(); Online.nuovoTurno(s.turno); return; } if (P.o.casoTurno) P.caso = P.o.casoTurno(s.turno); const b = Z.pensa(s, 1, P.ia, P.caso); P.bot = b.mosse; P.vBot = b.v;
    if (!P.conPosta) { tocca(); return; }
    // il computer si arrende o rilancia, come farebbe una persona
    if (P.ia > 0 && s.turno >= 5 && b.v < [0, .04, .07, .08][P.ia] && P.posta > 1) { await pausa(500); if (P === io) fine(0, "ritiro-ne"); return; }
    if (P.ia > 0 && !P.rilanciato[1] && s.turno >= 3 && b.v > .8 && Math.random() < .7) { await pausa(700); if (P !== io) return; P.rilanciato[1] = true; P.fase = "domanda"; barra(); info(`<b>${esc(P.nome)} rilancia!</b> <span class="zt">La posta passa da ${P.posta} a ${P.posta * 2}. ${P.premioPosta ? `Se vinci: ${P.premioPosta.vinci(P.posta * 2)}. Se perdi: ${P.premioPosta.perdi(P.posta * 2)}. Se ti ritiri: ${P.premioPosta.ritiro(P.posta)}.` : `Se ti ritiri perdi solo ${P.posta}.`}</span><span class="zb-dom"><button class="btn piccolo oro" data-zona="accetto">Ci sto</button><button class="btn piccolo" data-zona="mi-ritiro">Mi ritiro</button></span>`, "domanda"); try { Suoni.carica(); } catch (e) {} return; }
    tocca();
  }
  function tocca() { P.fase = "gioca"; info(suggerimento()); disponi(); barra(); }
  async function rilancia() {
    if (!P || P.fase !== "gioca" || P.rilanciato[0]) return; const io = P; P.rilanciato[0] = true; P.fase = "attesa"; P.sel = null; spegni(); barra(); info(`<b>Rilanci!</b> <span class="zt">${esc(P.nome)} ci pensa…</span>`); try { Suoni.carica(); } catch (e) {} await pausa(900); if (P !== io) return;
    if (P.vBot < [.06, .18, .22, .25][P.ia]) { fine(0, "ritiro-ne"); return; }
    P.posta *= 2; numeri(); FX.riavvia($q(".zb-posta", P.d), "batte"); info(`<b>${esc(P.nome)} accetta.</b> <span class="zt">Ora la posta è ${P.posta}.${P.premioPosta ? ` Se vinci: ${P.premioPosta.vinci(P.posta)}. Se perdi: ${P.premioPosta.perdi(P.posta)}.` : ""}</span>`); if (P.premioPosta) P.premioPosta.alza(P.posta); P.fase = "gioca"; disponi(); barra();
  }
  async function fineTurno() {
    if (!P || P.fase !== "gioca") return; const io = P, s = P.s; P.fretta = false; P.sel = null; spegni(); const mosse = [P.messe.map(m => ({ u: m.u, z: m.z, sposta: m.sposta })), P.bot];
    if (P.vivo) { P.fase = "aspetta"; barra(); info(`<b>Mossa mandata.</b> <span class="zt">Aspetto ${esc(P.nome)}…</span>`, "domanda"); mosse[1] = await Online.scambia(s.turno, mosse[0]); if (P !== io || !mosse[1] || P.fase !== "aspetta") return; }
    return svela(io, mosse);
  }
  async function svela(io, mosse) {
    const s = P.s; if (P.spetta && P.spetta.replay && P.spetta.poste[P.storico.length] > P.posta) { P.posta = P.spetta.poste[P.storico.length]; FX.riavvia($q(".zb-posta", P.d), "batte"); } P.poste.push(P.posta); P.storico.push(mosse); if (P.L && P.L.segna && !P.spetta) P.L.segna(P.storico); if (!P.spetta) Online.dice({ pid: P.pid, t: s.turno, mosse }); else P.fretta = P.spetta.replay ? !!P.spetta.veloce : !!P.arrivi[s.turno + 1];   // chi guarda ed è rimasto indietro va più veloce
    P.fase = "svela"; barra(); P.messe = []; Vista.chiudi(); info(""); $t(".zc.no", P.d).forEach(x => x.classList.remove("no"));
    const E = Z.racconta(s, () => Z.risolvi(s, mosse)); if (P.vivo) Online.firmaTurno(s.turno, firma(s)); indicizza(); await racconta(E, io); if (P !== io) return; disponi(); numeri(); await pausa(300); if (P !== io) return;
    if (s.fine) fine(s.fine.vincitore); else turno();
  }
  // lo stato della partita visto da chi ha sfidato: sui due telefoni deve essere uguale
  function firma(s) { return JSON.stringify([s.turno, s.o.indexOf(s.primo), s.o.map(l => [s.en[l], s.lati[l].mano.map(c => [c.u, c.m, c.sc])]), s.zone.map(z => [z.id, s.o.map(l => z.c[l].map(c => [c.u, Z.pot(c)]))])]); }
  const puntoDi = el => { const p = el._p; return [p.x + p.w / 2, p.y + p.w * .7]; };
  function numerino(el, n) { const x = document.createElement("span"); x.className = "zb-num " + (n > 0 ? "piu" : "men"); x.textContent = (n > 0 ? "+" : "−") + Math.abs(n); const [a, b] = puntoDi(el); x.style.left = a + "px"; x.style.top = b + "px"; P.tav.appendChild(x); setTimeout(() => x.remove(), 1500 * lento()); }
  const suona = (n, ...a) => { try { if (!P.fretta || Math.random() < .4) Suoni[n](...a); } catch (e) {} };
  // livello 20: la carta entra in campo con un effetto che dipende dalla sua abilità. Alla scoperta = saetta, Continuo = scudo, le altre = fiammata
  function entrata(el, c) {
    if (ridotto || (S.impostazioni || {}).effetti === false) return; const io = P;
    setTimeout(() => { if (P !== io || !el.isConnected) return; const [x, y] = puntoDi(el), k = chiavi(c.id, { a: c.a }), forma = k.includes("S") ? "VEL" : k.includes("C") ? "DIF" : "FOR", col = { VEL: "#3fd8ff", DIF: "#7ddc6a", FOR: "#ff8a4c" }[forma], e = document.createElement("i"); e.className = "zb-entrata e-" + forma; e.style.cssText = `left:${x}px;top:${y}px;--w:${el._p.w}px;--c:${col}`; P.tav.appendChild(e); setTimeout(() => e.remove(), 900);
      FX.esplosione(x, y, forma === "FOR" ? { n: 22, forma: "rombo", colori: ["#ff8a4c", "#ffd24a", "#ff4a2c"], velocita: 6, dimensione: 5, durata: 700 } : forma === "VEL" ? { n: 18, forma: "stella", colori: ["#3fd8ff", "#ffffff"], velocita: 9, dimensione: 4, durata: 520 } : { n: 16, forma: "rombo", colori: ["#7ddc6a", "#d8ffd0"], velocita: 4, dimensione: 5, durata: 800 }); }, 860 * lento());
  }
  // carta Ultra: si ferma tutto per un secondo, la carta gira in mezzo allo schermo tra raggi neri e oro e poi piomba al suo posto.
  // La vedono tutti: chi la gioca, l'avversario e chi guarda. Si vede sempre: senza «Effetti speciali» mancano le scintille, con le animazioni ridotte la carta non gira su se stessa.
  // 29 dic 2026: ogni carta entra in campo con la sua vecchia mossa finale (finali.js): parte dal lato di chi la gioca, colpisce il suo posto e lì la carta si gira
  const conFinali = () => usa3D() && !ridotto && imp().effetti !== false && imp().mosse !== false;
  let scaricate = null;
  function preparaFinali(io) {
    if (!conFinali()) return; const s = document.getElementById("s-finali"); if (!s) return;
    if (!scaricate) scaricate = new Promise((ok, no) => { const e = document.createElement("script"); e.src = s.getAttribute("src"); e.onload = ok; e.onerror = () => { scaricate = null; no(); }; document.head.appendChild(e); });
    scaricate.then(() => { if (P !== io || typeof Finali === "undefined" || !Finali) return; const d = document.createElement("div"); d.className = "zb-mosse"; d.innerHTML = `<div class="zb-mosse-fx"></div>`; io.d.appendChild(d); io.palco = new Finali.Palco(d, d.firstChild, null); io.palco.scalda(); }).catch(() => {});
  }
  async function mossaFinale(el, c, io, sopra) {
    const q = io.palco; if (!q || io.fretta || !c.id || c.ped || !Finali.MOSSE[c.id]) return; const [x, y] = [el._p.x + el._p.w / 2, el._p.y + el._p.w * .7], m = PER_ID[c.id].mosse; q.box.classList.toggle("sopra", !!sopra);
    if (!sopra) el.classList.add("arriva"); suona("mossa", { id: c.id, mossa: 2 }); try { await q.entra({ id: c.id, nome: m && m[2] ? m[2].nome : "", l: c.l, x, y, w: el._p.w, vel: 1.7 / lento(), max: 1450 * lento() }); } catch (e) {} el.classList.remove("arriva");
  }
  async function entrataUltra(el, c, io) {
    const k = lento(), a = aspDi(c), d = document.createElement("div"); d.className = "zb-ultra"; d.style.setProperty("--t", `${1.9 * k}s`);
    d.innerHTML = `<i class="zu-raggi"></i><i class="zu-anello"></i><div class="zc zu-carta">${htmlCartaZ(c.id, { grande: 1, d: { c: c.c, p: c.b, v: c.v }, liv: livCarta(c), rar: a.r, ultra: 1, olo: a.o, st: a, costo: Z.costo(c), pot: Z.pot(c) })}</div><p><small>Ultra</small><b>${esc(PER_ID[c.id].nome)}</b></p>`;
    P.d.appendChild(d); el.style.opacity = 0; suona("effetto", "luce", .9); suona("carica"); const ca = $q(".zu-carta", d), W = innerWidth, H = innerHeight, scintille = (S.impostazioni || {}).effetti !== false;
    if (!ridotto) ca.animate([{ transform: "translateY(60%) rotateY(-540deg) scale(.15)", filter: "brightness(4)" }, { transform: "rotateY(0) scale(1.08)", filter: "brightness(1.500)", offset: .42 }, { transform: "rotateY(0) scale(1)", filter: "brightness(1)" }], { duration: 1000 * k, easing: "cubic-bezier(.2,.8,.3,1)", fill: "both" });
    setTimeout(() => { if (P === io && scintille) for (const f of [.3, .7]) FX.esplosione(W * f, H * .42, { n: 26, forma: "stella", colori: ["#ffd86a", "#ffffff", "#c79bff"], velocita: 9, dimensione: 5, durata: 1000 }); }, 380 * k);
    await new Promise(f => setTimeout(f, 1700 * k)); if (P !== io) return; const q = ca.getBoundingClientRect(), t = el.getBoundingClientRect(); d.classList.add("via");
    if (!ridotto) ca.animate([{ transform: "none" }, { transform: `translate(${t.x + t.width / 2 - q.x - q.width / 2}px, ${t.y + t.height / 2 - q.y - q.height / 2}px) scale(${t.width / q.width})` }], { duration: 230 * k, easing: "cubic-bezier(.7,0,1,.6)", fill: "both" });
    await new Promise(f => setTimeout(f, 220 * k)); el.style.opacity = ""; d.remove(); if (P !== io) return; const [x, y] = puntoDi(el); FX.anello(x, y, "#ffd86a", 90); FX.esplosione(x, y, { n: 30, forma: "rombo", colori: ["#ffd86a", "#ffffff", "#1a1408"], velocita: 8, dimensione: 5, durata: 800 }); suona("colpo", 1);
  }
  function gira(el, forte) {
    el.classList.remove("coperta"); if (ridotto) return; const k = lento(), z = el.style.zIndex; el.style.zIndex = 60; setTimeout(() => { if (el.isConnected) el.style.zIndex = z; }, 980 * k);
    // ingrandita non deve uscire dallo schermo: vicino ai bordi si sposta un po' verso il centro
    const p = el._p, m = p.w * .62, dx = Math.max(0, m - p.x) - Math.max(0, p.x + p.w + m - P.M.W), qua = `${p.x + dx}px ${p.y}px`, la = `${p.x}px ${p.y}px`;
    el.animate([{ translate: la, scale: 1, rotate: "y 90deg", filter: "brightness(3)" }, { translate: qua, scale: 1.95, rotate: "y 0deg", filter: "brightness(1.500)", offset: .26 }, { translate: qua, scale: 1.9, filter: "brightness(1)", offset: .74, easing: "cubic-bezier(.7,0,1,.6)" }, { translate: la, scale: .92, offset: .93 }, { translate: la, scale: 1 }], { duration: 1000 * k });
    if (forte) setTimeout(() => { if (P) $q(".zb-carte", P.d).animate([{ translate: "0 0" }, { translate: "-5px 4px" }, { translate: "5px -3px" }, { translate: "-3px 2px" }, { translate: "0 0" }], { duration: 260 }); }, 900 * k);
  }
  // le luci: si accendono solo le carte che stanno facendo qualcosa, le altre restano in ombra
  function luci(...us) { if (!P) return; const l = us.map(u => P.el.get(u)).filter(Boolean); P.tav.classList.toggle("scena", !!l.length); for (const e of P.el.values()) e.classList.toggle("attore", l.includes(e)); }
  // quale abilità sta agendo: quella «Alla scoperta» se la carta si è appena girata, se no quella del momento
  function chiaveOra(c, finale) { const k = chiavi(c.id, { a: c.a }); return [P.appena === c.u ? "S" : finale ? "F" : "", "G", "O", "M", "D", "X", "C", "F", "S", "A", "P"].find(q => q && k.includes(q)); }
  // sopra la carta compare il segno dell'abilità col suo nome, e nella striscia si legge cosa fa
  async function agisce(u, io, finale) {
    const el = P.el.get(u), c = P.chi.get(u); if (!el || !c || !c.id || c.ped) return; if (P.attore !== u) { P.attore = u; if (P.appena !== u) infoCartaZ(u); const q = chiaveOra(c, finale), [x] = puntoDi(el);
      if (q) { const e = document.createElement("span"); e.className = "zb-chiave"; e.style.cssText = `left:${Math.max(88, Math.min(P.M.W - 88, x))}px;top:${el._p.y + el._p.w * .7}px;--k:${PAROLE[q].c}`; e.innerHTML = `${segno(q)}<b>${PAROLE[q].n}</b>`; P.tav.appendChild(e); setTimeout(() => e.remove(), 1150 * lento()); }
      FX.riavvia(el, "agisce"); suona("carica"); await pausa(540); if (P !== io) return; }
    else FX.riavvia(el, "agisce");
  }
  // un lampo che va dalla carta che agisce a quella che riceve l'effetto
  function dardo(da, a, col) { if (ridotto || !da || !a || da === a) return; const [x, y] = puntoDi(da), [X, Y] = puntoDi(a), e = document.createElement("i"), an = Math.atan2(Y - y, X - x); e.className = "zb-dardo"; e.style.setProperty("--c", col); P.tav.appendChild(e); e.animate([{ transform: `translate(${x}px,${y}px) rotate(${an}rad) scaleX(.3)`, opacity: 0 }, { opacity: 1, offset: .2 }, { transform: `translate(${X}px,${Y}px) rotate(${an}rad) scaleX(1)`, opacity: 1 }], { duration: 460 * lento(), easing: "cubic-bezier(.5,0,.8,.5)" }).onfinish = () => { e.remove(); if (P) { FX.anello(X, Y, col, 46); FX.esplosione(X, Y, { n: 9, forma: "rombo", colori: [col, "#ffffff"], velocita: 4, dimensione: 4, durata: 480 }); } }; }
  async function racconta(E, io) {
    // l'ordine con cui si gireranno le carte si vede già da coperte
    P.attore = P.appena = null; const ultimaScoperta = E.reduce((n, e, i) => e.e === "scopri" ? i : n, -1), QUELLE = ["sposta", "lato", "pedina", "rinasce", "torna", "energia", "mano", "sconto", "muto", "scarta"];
    const ordine = E.filter(e => e.e === "scopri").map(e => e.u);
    for (let i = 0; i < E.length; i++) {
      if (P !== io) return; let e = E[i], f = e.f, el = P.el.get(e.u); const finale = i > ultimaScoperta;
      // gli effetti che non sono punti (spostare, scartare, mettere pedine…) li fa la carta appena girata, se nessuno dice altro
      if (QUELLE.includes(e.e)) { const chi = e.e !== "sposta" && e.e !== "pedina" && e.da !== undefined && P.el.get(e.da) ? e.da : e.e === "rinasce" || e.e === "torna" ? e.u : finale ? null : P.appena; if (chi !== null && chi !== undefined) { luci(chi, e.u); await agisce(chi, io, finale); if (P !== io) return; } else luci(e.u); }
      if (e.e === "pot" || e.e === "para") { // cambi di potenza con la stessa causa: tutti insieme
        const g = [e]; while (E[i + 1] && (E[i + 1].e === "pot" || E[i + 1].e === "para") && E[i + 1].da === e.da && g.length < 9) g.push(E[++i]); f = g[g.length - 1].f; const da = P.el.get(e.da); luci(e.da, ...g.map(q => q.u)); if (da) { await agisce(e.da, io, finale); if (P !== io) return; }
        else { const bruc = [...new Set(g.map(q => f.z.findIndex(z => z.c.some(l => l.includes(q.u)))))].map(k => k >= 0 && Z.CAMPI_Z[P.s.zone[k].id]).find(C => C && C.brucia); if (bruc && finale) { info(`<b class="zb-in">${esc(bruc.nome)}</b>${esc(bruc.desc)}`, "carta"); P.attore = null; await pausa(450); if (P !== io) return; } }   // la Lava: lo fa la zona, non una carta
        if (da && g.some(q => q.u !== e.da)) { for (const q of g) dardo(da, P.el.get(q.u), q.e === "para" ? "#dfe8ff" : q.n > 0 ? "#8dff6a" : "#ff4a5c"); await pausa(450); if (P !== io) return; }
        numeri(f); let giu = 0; for (const q of g) { const x = P.el.get(q.u); if (!x) continue; if (q.e === "para") { FX.riavvia(x, "para"); continue; } numerino(x, q.n); FX.riavvia(x, q.n > 0 ? "sale" : "cala"); if (q.n < 0) giu++; } suona(giu ? "colpo" : "cura", 1); await pausa(850); continue;
      }
      switch (e.e) {
        case "coperte": disponi(false, f); for (const [u, x] of P.el) { const c = P.chi.get(u); if (c && ordine.includes(u)) { x.classList.add("coperta"); x.dataset.o = ordine.indexOf(u) + 1; } } numeri(f); suona("posa"); await pausa(ordine.length ? 750 : 150); break;
        case "scopri": { P.attore = null; P.appena = e.u; luci(e.u); await pausa(e.u === ordine[0] ? 120 : 380); if (P !== io) return; if (e.l === 1 && !P.viste.includes(e.u)) P.viste.push(e.u); if (!el) break; const c = P.chi.get(e.u); if (aspDi(c).u) { const m = pausa(950).then(() => P === io && mossaFinale(el, c, io, true)); await entrataUltra(el, c, io); await m; } else await mossaFinale(el, c, io); if (P !== io) return; gira(el, c.c >= 5); if (livCarta(c) >= 20) entrata(el, c); delete el.dataset.o; numeri(f); suona("gira"); infoCartaZ(e.u); const [x, y] = puntoDi(el); setTimeout(() => FX.anello(x, y, e.l ? "#ff5a78" : "#3fd8ff", 60), 900 * lento()); await pausa(Z.leggi(c.a).some(a => a.q === "S") ? 1300 : 1100); break; }
        case "zona": luci(); numeri(f); { const C = Z.CAMPI_Z[P.s.zone[e.z].id]; if (P.d.classList.contains("corto") || P.d.classList.contains("basso")) info(`<b class="zb-in">${esc(C.nome)}</b>${esc(C.desc)}`, "carta"); const M = P.M; FX.anello(M.x0 + e.z * (M.cw + M.sp) + M.cw / 2, M.yc, "#ffffff", 90); } suona("scudo"); await pausa(1000); break;
        case "muore": { { const c = P.chi.get(e.u); if (c && c.id && !c.ped) P.morte.push({ u: e.u, l: e.l }); } if (el) { const [x, y] = puntoDi(el); if (e.da !== undefined && P.el.get(e.da)) { luci(e.da, e.u); await agisce(e.da, io, finale); if (P !== io) return; dardo(P.el.get(e.da), el, "#ff7a1a"); await pausa(450); if (P !== io) return; } else luci(e.u); el.classList.add("rotta"); FX.esplosione(x, y, { n: 26, forma: "rombo", colori: ["#ff5a3c", "#ffd24a", "#ffffff"], velocita: 6, dimensione: 4 }); suona("ko"); await pausa(520); } if (P !== io) return; disponi(false, f); numeri(f); await pausa(380); break; }
        case "pedina": P.chi.set(e.u, P.chi.get(e.u) || { u: e.u, ped: true, id: "", l: e.l, p: e.n, m: 0, a: "" }); { const n = f.z[e.z].c[e.l].indexOf(e.u); const x = crea(e.u, posto(e.z, e.l, Math.max(0, n))); FX.riavvia(x, "nasce"); } disponi(false, f); numeri(f); suona("posa"); await pausa(450); break;
        case "rinasce": { if (e.nuova && !P.chi.has(e.u)) P.chi.set(e.u, e.nuova); const c = P.chi.get(e.u), n = f.z[e.z].c[e.l].indexOf(e.u); let x = P.el.get(e.u); if (!x) x = crea(e.u, posto(e.z, e.l, Math.max(0, n))); x.classList.remove("in-mano"); disponi(false, f); numeri(f); FX.riavvia(x, "nasce"); infoCartaZ(e.u); const [a, b] = puntoDi(x); FX.anello(a, b, "#8dff9a", 60); suona("cura"); await pausa(900); break; }
        case "sposta": case "lato": disponi(false, f); numeri(f); suona("schiva"); await pausa(850); break;
        case "torna": if (el) el.classList.remove("coperta"); disponi(false, f); numeri(f); suona("mazzo"); await pausa(750); break;
        case "pesca": disponi(false, f); numeri(f); if (e.l === 0) { suona("mazzo"); await pausa(360); } break;
        case "scarta": if (e.l === 0) P.scartate.push({ u: e.u, l: 0 }); if (e.l === 0 && el) { infoCartaZ(e.u); el.classList.add("rotta"); await pausa(620); } else if (e.l === 1) { info(`<b>${esc(P.nome)}</b> <span class="zt">scarta una carta.</span>`); await pausa(700); } if (P !== io) return; disponi(false, f); numeri(f); break;
        case "energia": case "mano": case "sconto": { const d = P.el.get(e.da); if (d) { const x = document.createElement("span"); x.className = "zb-num nota"; x.textContent = e.e === "energia" ? `${e.n > 0 ? "+" : "−"}${Math.abs(e.n)} ⚡` : e.e === "mano" ? `${e.n > 0 ? "+" : "−"}${Math.abs(e.n)} mano` : `costo −${e.n}`; const [a, b] = puntoDi(d); x.style.left = Math.max(52, Math.min(P.M.W - 52, a)) + "px"; x.style.top = b + "px"; P.tav.appendChild(x); setTimeout(() => x.remove(), 1500 * lento()); suona("carica"); await pausa(800); } break; }
        case "muto": if (el) { FX.riavvia(el, "cala"); } numeri(f); suona("scudo"); await pausa(750); break;
        default: disponi(false, f); numeri(f);
      }
    }
    if (P === io) luci();
  }

  // ---------- fine ----------
  const htmlEsito = t => `<div class="zb-esito">${t.map((x, i) => `<span class="${x[0] > x[1] ? "si" : x[1] > x[0] ? "no" : ""}"><small>${esc(P.s.zone[i].aperta ? Z.CAMPI_Z[P.s.zone[i].id].nome : "Chiusa")}</small><b>${x[0]}</b><i>${x[1]}</i></span>`).join("")}</div>`;
  function fineSpetta(v, come) {
    const a = P.spetta.nome, e = $q(".zb-scritta", P.d), chi = v === 0 ? a : P.nome, altro = v === 0 ? P.nome : a, via = come === "via"; if (!via) festa(v); e.hidden = false; e.className = "zb-scritta ferma " + (via || v < 0 ? "pari" : v === 0 ? "vinta" : "persa");
    e.innerHTML = `<div class="zb-fin"><b class="zb-tit lungo">${via ? "Partita interrotta" : v < 0 ? "Pareggio" : `Vince ${esc(chi)}`}</b>${htmlEsito(Z.totali(P.s))}<p class="zb-perche">${via ? `${esc(a)} è uscito dalla partita.` : come === "ritiro" || come === "ritiro-ne" ? `${esc(altro)} si è ritirato.` : come === "abbandono" ? `${esc(altro)} non è tornato in tempo.` : `Zone vinte: ${esc(a)} ${Z.totali(P.s).filter(x => x[0] > x[1]).length}, ${esc(P.nome)} ${Z.totali(P.s).filter(x => x[1] > x[0]).length}.`}</p>${P.spetta.replay ? "" : `<p class="nota">Se ${esc(a)} comincia un'altra partita, la vedi partire qui.</p>`}<div class="azioni centro"><button class="btn primario" data-zona="menu">${P.spetta.replay ? "Chiudi" : "Smetti di guardare"}</button>${P.spetta.replay ? `<button class="btn" data-banco="ancora">Da capo</button>` : ""}<button class="btn" data-zona="tavolo">Guarda il tavolo</button></div></div>`; info("");
  }
  // v = 0 hai vinto, 1 ha vinto l'altro, -1 pari. I premi li dà la modalità (chiudiSfida), qui si mostra com'è andata.
  function fine(v, come) {
    const io = P, s = P.s; if (!P || P.fase === "finita") return; P.fase = "finita"; barra(); spegni(); if (P.spetta) return fineSpetta(v, come); P.esito = { v, come: come || "" }; Online.dice({ pid: P.pid, fine: P.esito }); const st = stato(), n = P.posta, t = Z.totali(s);
    if (P.conPosta && !P.premioPosta) { if (v === 0) { st.v++; st.pt += n; } else if (v === 1) { st.s++; st.pt -= n; } } else if (v === 0) st.v++; else if (v === 1) st.s++;
    const giocate = l => new Set(s.lati[l].giocate.map(x => x.u)), g0 = giocate(0), uccise = new Set(P.morte.filter(x => x.l === 1).map(x => x.u)), ris = { v, come: come || "", turno: s.turno, posta: P.conPosta && !P.premioPosta ? n : 0, valeva: n, zone: t.map(x => Math.sign(x[0] - x[1])), potenza: [0, 1].map(l => t.reduce((q, x) => q + x[l], 0)), giocate: P.mazzo.filter(u => g0.has(u)).map(u => P.chi.get(u).id), grosse: P.mazzo.filter(u => g0.has(u) && P.chi.get(u).c >= 5).length, distrutte: uccise.size, carte: {} };
    s.zone.forEach((z, i) => z.c[0].forEach(c => { if (c.id && !c.ped) { const q = ris.carte[c.id] = ris.carte[c.id] || { p: 0, z: 0 }; q.p += Math.max(0, Z.pot(c)); if (ris.zone[i] > 0) q.z = 1; } }));   // per la maestria
    const perche = come === "ritiro-ne" ? `${esc(P.nome)} si ritira.` : come === "ritiro" ? "Ti sei ritirato." : come === "abbandono" ? `${esc(P.nome)} non è tornato in tempo.` : s.fine && s.fine.spareggio && v >= 0 ? `Zone pari: decide la potenza totale, ${s.fine.potenza[0]} a ${s.fine.potenza[1]}.` : `Zone vinte: ${ris.zone.filter(x => x > 0).length} tu, ${ris.zone.filter(x => x < 0).length} ${esc(P.nome)}.`;
    try { Suoni.fine(v === 0); } catch (e) {} festa(v);
    const e = $q(".zb-scritta", P.d); e.hidden = false; e.className = "zb-scritta ferma " + (v === 0 ? "vinta" : v === 1 ? "persa" : "pari");
    e.innerHTML = `<div class="zb-fin"><b class="zb-tit">${v === 0 ? "Vittoria" : v === 1 ? "Sconfitta" : "Pareggio"}</b><div class="zb-esito">${t.map((x, i) => `<span class="${x[0] > x[1] ? "si" : x[1] > x[0] ? "no" : ""}"><small>${esc(s.zone[i].aperta ? Z.CAMPI_Z[s.zone[i].id].nome : "Chiusa")}</small><b>${x[0]}</b><i>${x[1]}</i></span>`).join("")}</div>
      <p class="zb-perche">${v < 0 ? "Pari in tutto: " : ""}${v < 0 ? "non ha vinto nessuno." : perche}</p><div id="zb-premi"></div><div class="azioni centro zb-dopo"><button class="btn piccolo link" data-zona="tavolo">Guarda il tavolo</button><button class="btn piccolo link" data-banco="rivedi" data-i="0">Rivedila</button></div></div>`;
    info(""); try { Banco.registra(P, ris, istantanea()); } catch (e) {} finePartita(ris);
  }
  // lo spettacolo di chi ha vinto: il mio se ho vinto io, il suo se dal vivo ha vinto l'altro (o se sto guardando)
  function festa(v) {
    if (v < 0) return; const ar = Arredi.pulisci((P.o.arredi || [])[v]), mie = P.s.zone.flatMap(z => z.c[v]).filter(c => c.id && !c.ped).sort((a, b) => Z.pot(b) - Z.pot(a))[0];
    if (ar.v) return Arredi.spettacolo(P.d, ar.v, mie && mie.id); if (v === 0) for (let i = 0; i < 4; i++) setTimeout(() => FX.esplosione(innerWidth * (.2 + Math.random() * .6), innerHeight * (.2 + Math.random() * .3), { n: 34, forma: "coriandolo", colori: ["#ffd24a", "#3fd8ff", "#ff5a78", "#fff"], velocita: 8, durata: 1400 }), i * 220);
  }
  // la modalità ha qualcosa da mostrare (premi, stelle, tasti): va sotto il risultato
  function mostraFine(html) { const e = P && $q("#zb-premi", P.d); if (e) { const c = $q(".zb-fin", P.d), y = c.scrollTop; e.innerHTML = html; const b = $q(".fine > b", e); if (b && b.textContent.replace(/[!.]/g, "").trim() === $q(".zb-tit", c).textContent) b.remove(); c.scrollTop = y; } }   // il titolo grande c'è già: non lo ripeto
  function menu() { if (P.spetta) return P.spetta.replay ? Banco.esci() : Online.smetti(); if (P.fase === "finita") return esciBattaglia(); apriModale(`<div class="modo-conferma"><h2>Partita in corso</h2><p>${P.conPosta ? P.premioPosta ? `Se ti ritiri: ${P.premioPosta.ritiro(P.posta)}. Se resti e perdi: ${P.premioPosta.perdi(P.posta)}.` : `Se ti ritiri adesso perdi <b>${P.posta} ${P.posta === 1 ? "punto" : "punti"} zona</b>.` : P.vivo ? `Se ti ritiri vince <b>${esc(P.nome)}</b>.` : "Se ti ritiri conta come una sconfitta."}</p><div class="azioni centro"><button class="btn oro" data-azione="chiudi">Continua a giocare</button><button class="btn" data-zona="ritiro-si">Mi ritiro</button><button class="btn piccolo link" data-zona="regole">Come si gioca</button></div></div>`); }

  // ---------- comandi ----------
  function aggiornaRetri() { if (vista === "squadra" || vista === "negozio") { const y = scrollY; disegna(); scrollTo(0, y); } if (foglio) disegnaFoglio(); }
  const ridisegna = () => { disegna(); disegnaFoglio(); }, fermo = () => { const y = scrollY; ridisegna(); scrollTo(0, y); };   // fermo = senza che la pagina salti
  function lista() { const l = $q("#zona-lista"); if (l) l.innerHTML = htmlLista(); }
  function apriGara() { const s = stato(); Gara.mazzo(); if (s.a !== GARA) s.pa = s.a; provaSel = ""; scheda = "mazzo"; aperto = true; quante = 40; Object.assign(filtro, { costo: 0, chiave: "", serie: "", cerca: "", rar: "", pot: false }); vista = "squadra"; s.a = GARA; salva(); vai("squadra"); scrollTo(0, 0); }
  function comando(b) {
    const k = b.dataset.k, s = stato();
    switch (b.dataset.zona) {
      case "scheda": scheda = k; aperto = false; quante = 40; scrollTo(0, 0); ridisegna(); break; case "regole": regole(); break; case "info": apriDallaPagina(b); break;
      case "mazzo": s.a = +b.dataset.i; provaSel = ""; allinea(); salva(); ridisegna(); break;
      case "completa": { const m = mazzoMio(s.a), n = completa(m, s.a === GARA ? mie().filter(i => Gara.formato().ok.has(i)) : undefined); if (n.length < 12) mostraAvviso(`Hai solo ${n.length} carte: quelle che mancano te le presto io in partita.`); s.m[s.a] = n; provaSel = ""; allinea(); salva(); ridisegna(); break; }
      case "icona": s.i = Object.assign({}, s.i, { [s.a]: k }); salva(); aggiornaRetri(); break;
      case "svuota": s.m[s.a] = []; salva(); ridisegna(); break;
      case "metti": { const id = b.dataset.id, m = mazzoMio(s.a); if (m.includes(id)) s.m[s.a] = m.filter(x => x !== id); else if (m.length >= 12) { mostraAvviso("Il mazzo ha già 12 carte: toccane una in alto per toglierla."); return; } else s.m[s.a] = [...m, id]; allinea(); salva(); { const y = scrollY; ridisegna(); scrollTo(0, y); } Vista.aggiorna(); break; }
      case "altre": quante += 40; lista(); break;
      case "filtra": { const f = b.dataset.f, v = f === "costo" ? +k : f === "pot" ? true : k; filtro[f] = filtro[f] === v ? (f === "costo" ? 0 : f === "pot" ? false : "") : v; filtri(); break; }
      case "apri-mazzo": if (+b.dataset.i === GARA) return apriGara(); s.a = +b.dataset.i; provaSel = ""; aperto = true; quante = 40; allinea(); salva(); ridisegna(); scrollTo(0, 0); break;
      case "chiudi-mazzo": { const g = s.a === GARA; aperto = false; if (g) { stato(); salva(); vai("modo-gara"); scrollTo(0, 0); break; } } ridisegna(); scrollTo(0, 0); break;
      case "foglio": foglio = k; disegnaFoglio(); break;
      case "f-via": Object.assign(filtro, { costo: 0, chiave: "", serie: "", cerca: "", rar: "", pot: false }); filtri(); break;
      case "usa-prova": provaSel = k; scheda = "mazzo"; if (k) vai("modo-zone"); else ridisegna(); scrollTo(0, 0); break;
      case "copia-prova": { const m = ZONE_MAZZI.find(x => x.id === k).carte, h = m.filter(i => S.carte[i]); if (!h.length) { mostraAvviso("Di questo mazzo non hai ancora nessuna carta."); return; } s.m[s.a] = h; provaSel = ""; scheda = "mazzo"; aperto = true; allinea(); salva(); ridisegna(); mostraAvviso(`Copiate ${h.length} carte su 12 nel Mazzo ${s.a + 1}.`); break; }
      case "gioca": avviaSfida(LIVELLI_SFIDA[+b.dataset.i].id); if (P && !s.visto) regole(); break;
      case "dettaglio": Vista.chiudi(true); apriDettaglio(b.dataset.id); break; case "admin-vinci": if (P && P.fase !== "finita") fine(0); break;
      case "fine": fineTurno(); break; case "annulla": P.messe = []; P.sel = null; spegni(); disponi(); barra(); break; case "rilancia": rilancia(); break; case "menu": menu(); break; case "trk": if (P) apriTracker(b.dataset.v ? k : P.trk === k ? "" : k); break; case "trk-carta": if (P) apriDalTracker(b); break; case "chi": if (P && P.fase !== "finita") { const io = +k === P.s.primo; info(`<b class="zb-in">${esc(+k ? P.nome : io2("Tu"))}: ${io ? "gira per primo" : "gira per secondo"}</b>Prima si girano tutte le carte di chi sta vincendo, poi quelle dell'altro.`, "avviso"); } break;
      case "occhi": if (P && P.occhi && P.occhi.length) info(`<b>Ti ${P.occhi.length === 1 ? "guarda" : "guardano"}:</b> <span class="zt">${esc(P.occhi.join(", "))}</span>`, "avviso"); break;
      case "accetto": if (P.fase === "domanda") { P.posta *= 2; if (P.premioPosta) P.premioPosta.alza(P.posta); numeri(); FX.riavvia($q(".zb-posta", P.d), "batte"); tocca(); } break; case "mi-ritiro": if (P.fase === "domanda") fine(1, "ritiro"); break;
      case "ritiro-si": chiudiModale(); if (P && P.fase !== "finita") { if (P.vivo) Online.resa(); fine(1, "ritiro"); } break;
      case "gioca-in": Vista.chiudi(); if (P && P.fase === "gioca") { const u = +b.dataset.u, z = +b.dataset.z; if (z < 0) { riprendi(u); disponi(); barra(); } else gioca(u, z); } break;
      case "rv": if (P && P.spetta && P.spetta.replay) { if (k === "fermo") P.fermo = !P.fermo; else { P.spetta.veloce = !P.spetta.veloce; P.fretta = P.spetta.veloce; } b.setAttribute("aria-pressed", !!(k === "fermo" ? P.fermo : P.spetta.veloce)); } break;
      case "tavolo": { const e = $q(".zb-scritta", P.d); e.classList.remove("ferma"); e.hidden = true; info(`<b>Partita finita.</b> <span class="zt">Tocca una carta per leggerla.</span><span class="zb-dom"><button class="btn piccolo oro" data-zona="risultato">Torna al risultato</button></span>`, "domanda"); break; }
      case "risultato": { const e = $q(".zb-scritta", P.d); info(""); e.hidden = false; e.classList.add("ferma"); break; }
    }
  }
  document.addEventListener("click", e => { const b = e.target.closest("[data-zona]"); if (b && !b.disabled) comando(b); });
  addEventListener("hashchange", () => { if (foglio) { foglio = ""; disegnaFoglio(); } }); addEventListener("keydown", e => { if (foglio && e.key === "Escape") { foglio = ""; disegnaFoglio(); } });
  // «Liv. 30 - Leggendaria» sta su una riga solo se non è più larga della carta; se no la rarità scende sotto
  function misuraEtichette(tutte) { const l = $t(tutte ? ".zg-et" : ".zg-et:not([data-m])"); if (!l.length) return; l.forEach(e => e.classList.remove("due")); const due = l.map(e => e.scrollWidth > e.clientWidth); l.forEach((e, i) => { e.dataset.m = 1; e.classList.toggle("due", due[i]); }); }
  new MutationObserver(() => misuraEtichette()).observe($q("#vista"), { childList: true, subtree: true }); let misT = 0; addEventListener("resize", () => { clearTimeout(misT); misT = setTimeout(() => misuraEtichette(true), 120); }); if (document.fonts) document.fonts.ready.then(() => misuraEtichette(true));
  document.addEventListener("input", e => { if (e.target.id === "zona-cerca") { filtro.cerca = e.target.value; quante = 40; lista(); } });
  document.addEventListener("change", e => { const k = { "zona-serie": "serie", "zona-abilita": "chiave", "zona-ord": "ord" }[e.target.id]; if (k) { filtro[k] = e.target.value; filtri(); } });
  return { mettiRetro, aggiornaRetri, aspMio, aspPulito, mieiDati, variante, scelta, passiDi, varMie, livMiei, gradi, html, PAROLE, nomiChiavi, mazziDi, daPotenziare: () => { scheda = "mazzo"; aperto = false; Object.assign(filtro, { costo: 0, chiave: "", serie: "", cerca: "", rar: "", pot: true }); }, htmlMazzi, htmlScelta, regole, htmlScheda, htmlTesto, htmlCartaZ, get attiva() { return !!P; }, menu: () => Vista.aperta ? Vista.chiudi() : menu(), Vista, _p: () => P, dati, completa, mazzoTema, mie, apriGara, nomeMazzo, GARA, get aperto() { return aperto; }, ridisegna: () => fermo(), daGioco, nemico, semeDi, bonusMazzo, bonusLivello, mioBonus, gruppi, chiavi, stato, mazzoMio, allinea,
    parti, controComputer, mostraFine, chiudi: () => smonta(true), get prova() { return provaSel; }, _prova: id => { provaSel = id; }, istantanea, arriva, occhi: n => { const e = P && $q(".zb-occhi", P.d); if (e) { e.hidden = !n.length; $q("b", e).textContent = n.length; e.title = n.length ? `Ti guarda: ${n.join(", ")}` : ""; P.occhi = n; } }, passa: () => { if (P && P.fase === "gioca") fineTurno(); }, tempo: s => { if (!P) return; P.sec = s; const f = $q(".zb-fine", P.d); $q("small", f).textContent = s === null ? `${P.s.turno}/6` : `${s} s`; f.classList.toggle("poco", s !== null && s <= 10); }, finisci: (v, come) => { if (P && P.fase !== "finita") fine(v, come); }, avviso: h => { if (P && P.fase !== "finita") info(h, "domanda"); }, get fase() { return P ? P.fase : ""; } };
})();
