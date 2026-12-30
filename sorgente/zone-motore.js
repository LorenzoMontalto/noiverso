// ============================================================
//  BATTAGLIA A ZONE: il motore (28 dic 2026). Solo regole, niente grafica: gira uguale nel gioco e nelle simulazioni.
//
//  - Mazzo da 12, 3 zone, 6 turni, al massimo 4 carte per lato in ogni zona. Energia del turno = numero del turno.
//  - Le carte si giocano coperte e si scoprono insieme: prima tutte quelle di chi ha l'iniziativa, poi quelle dell'altro,
//    ognuno nell'ordine in cui le ha giocate. L'iniziativa (s.primo) si decide a inizio turno e si vede: ce l'ha chi sta
//    vincendo (più zone, poi più potenza). Se siete pari resta a chi l'aveva; al primo turno si tira a sorte.
//  - Vince chi ha più potenza in almeno 2 zone. Se è pari, conta la potenza totale.
//
//  LE ABILITÀ sono scritte in una piccola lingua (strumenti/abilita.txt → zone-carte.js), così il testo che si legge sulla
//  carta e quello che la carta fa nascono dalla stessa riga e non possono dire cose diverse. Forma:
//     QUANDO ? CONDIZIONE : COSA > SU CHI        (più abilità separate da «&»)
//  QUANDO: S alla scoperta · C continuo · F fine turno · G quando giochi un'altra carta qui · Go ovunque · D quando viene
//     distrutta · X quando viene scartata · M quando si sposta · A in attesa (a fine turno, dalla mano) · P proprietà fissa
//  CATENE (30 dic 2026), carte in campo che reagiscono a quello che fa il mazzo: Od una tua carta viene distrutta · Os ne scarti
//     una · Om se ne sposta una · Or una torna in mano · Op metti una pedina. Non scattano per la carta stessa.
//  P:meno1*mosse = costa 1 in meno per ogni volta che una tua carta si è spostata (così i finali grossi arrivano prima).
//  Esempio: «S?neQui:+5>io» = Alla scoperta: se il nemico ha giocato qui in questo turno, +5 a questa carta.
// ============================================================
const ZM = (() => {
  const POSTI = 4, TURNI = 6, MANO_MAX = 7, CARTE_MAZZO = 12;

  // ---------- campi delle zone ----------
  const CAMPI_Z = {
    pioggia:  { nome: "Pioggia", desc: "Le carte che costano 3 o 4 hanno +1.", img: "pioggia", medie: 1 },
    arena:    { nome: "Arena", desc: "Le carte «Alla scoperta» hanno +1.", img: "stadio", giro: 330, chi: "S", n: 1 },
    fortezza: { nome: "Fortezza", desc: "Le carte con un effetto «Continuo» hanno +1.", img: "tempio", giro: 60, chi: "C", n: 1 },
    stadio:   { nome: "Stadio pieno", desc: "Chi ha 4 carte qui ha +4 in questa zona.", img: "stadio", pieno: 4 },
    lava:     { nome: "Lava", desc: "A fine turno la carta più forte di ogni lato perde 1.", img: "lava", brucia: 1 },
    tempio:   { nome: "Tempio", desc: "Qui le carte non possono essere distrutte.", img: "tempio", immune: 1 },
    notte:    { nome: "Notte", desc: "Le carte che costano 1 o 2 hanno +1.", img: "notte", piccole: 1 },
    vetta:    { nome: "Vetta", desc: "Le carte che costano 5 o 6 hanno +3.", img: "notte", giro: 150, grandi: 3 },
    laboratorio: { nome: "Laboratorio", desc: "Qui gli «Alla scoperta» scattano due volte.", img: "camera", giro: 80, eco: 1 },
    blackout: { nome: "Blackout", desc: "Qui gli effetti «Continuo» non funzionano.", img: "camera", giro: 200, buio: 1 },
    archivio: { nome: "Archivio", desc: "La prima carta che ognuno gioca qui gli fa pescare una carta.", img: "lobby", giro: 40, pesca: 1 },
    reattore: { nome: "Reattore", desc: "Chi qui sta perdendo a fine turno ha +1 energia nel turno dopo.", img: "lava", giro: 170, rimonta: 1 },
    ring:     { nome: "Ring", desc: "Ognuno può giocare qui una sola carta per turno.", img: "stadio", giro: 230, una: 1 },
    coprifuoco: { nome: "Coprifuoco", desc: "All'ultimo turno qui non si può giocare.", img: "pioggia", giro: 200, chiusa: 1 },
    magazzino: { nome: "Magazzino", desc: "Quando si apre, arriva una pedina da 2 per ogni lato.", img: "lobby", giro: 90, pedine: 2 },
    rovine:   { nome: "Rovine", desc: "Nessuna regola speciale.", img: "tempio", giro: 200 },
    snodo:    { nome: "Snodo", desc: "Le carte giocate qui si possono spostare una volta.", img: "lobby", giro: 180, mobili: 1 },
  };

  // ---------- lettura delle abilità ----------
  const cache = {};
  function leggi(txt) {
    if (cache[txt]) return cache[txt];
    return (cache[txt] = !txt || txt === "N" ? [] : txt.split("&").map(r => {
      const m = r.trim().match(/^([A-Z][a-z]?)(?:\?([A-Za-z0-9]+))?:(.+)$/); if (!m) throw new Error("abilità non valida: " + r);
      const [, q, se, resto] = m, [cosa, su] = resto.split(">"), k = cosa.match(/^([+-]\d+)(?:\*([A-Za-z]+))?$/);
      const w = cosa.match(/^meno(\d)\*([A-Za-z]+)$/); if (w) return { q, se, op: "meno", n: +w[1], per: w[2], su: "io" };
      if (k) return { q, se, op: "pot", n: +k[1], per: k[2] || "", su: su || "io" };
      const o = cosa.match(/^([A-Za-z]+?)([+-]?\d+)?(L)?$/); if (!o) throw new Error("effetto non valido: " + cosa);
      let op = o[1], n = o[2] === undefined ? 0 : +o[2]; if (cosa === "x2") { op = "doppia"; n = 2; } if (cosa === "contX2") { op = "contDoppio"; n = 2; }
      return { q, se, op, n, su: su || "", unaVolta: !!o[3] };
    }));
  }
  // ---------- testo in italiano ----------
  const SU = { io: "a questa carta", altre: "alle altre tue carte qui", altra: "all'ultima altra carta che hai giocato qui", ovunque: "a tutte le altre tue carte", altrove: "alle tue carte nelle altre zone", altroveSole: "alle tue carte che sono da sole nelle altre zone",
    mieForte: "alla tua altra carta più forte qui", mieDebole: "alla tua altra carta più debole qui", mieUltima: "alla tua ultima altra carta giocata qui", mieOvDebole: "alla tua carta più debole in campo", pedine: "alle tue pedine", mosseTue: "alle tue carte che si sono spostate",
    ne: "a tutte le nemiche qui", neForte: "alla nemica più forte qui", neDebole: "alla nemica più debole qui", neUltima: "all'ultima nemica giocata qui", neOv: "a tutte le nemiche", neOvForte: "alla nemica più forte in campo", neAltrove: "alle nemiche nelle altre zone", neAltroveForte: "alla nemica più forte nelle altre zone",
    mano: "alle carte che hai in mano", manoForte: "alla carta più cara che hai in mano", manoCaso: "a una carta a caso nella tua mano", neMano: "a una carta a caso nella mano nemica", continuiTue: "alle altre tue carte «Continuo» in campo", scoperteTue: "alle altre tue carte «Alla scoperta» in campo", fineTue: "alle altre tue carte «Fine turno» in campo", morteTue: "alle altre tue carte «Se distrutta» in campo", costo2: "alle altre tue carte che costano 2", costo3: "alle altre tue carte che costano 3",
    neDebole2: "a una nemica qui che costa 1 o 2", neCosto1: "a tutte le nemiche qui che costano 1", neCosto2: "a tutte le nemiche qui che costano 1 o 2", neCosto3: "a tutte le nemiche qui che costano 3 o meno", neZero: "a tutte le nemiche qui con potenza 0 o meno", pedineNe: "alle pedine nemiche qui", tutteQui: "a tutte le altre carte qui, anche le tue" };
  const nudo = su => { const t = SU[su] || su; return t.replace(/^all'/, "l'").replace(/^alle /, "le ").replace(/^alla /, "la ").replace(/^a questa/, "questa").replace(/^a (tutte|una) /, "$1 ").replace(/^agli /, "gli "); };
  const PER = { altreOv: "altra tua carta in campo", continui: "tua carta con un effetto Continuo in campo", mieUccise: "tua carta distrutta in questa partita", distrutte: "carta distrutta in questa partita (anche nemica)", giocateTurno: "altra carta che hai giocato in questo turno", mosse: "volta che una tua carta si è spostata",
    mano: "carta che hai in mano", pedine: "tua pedina in campo", pedineNe: "pedina nel lato nemico", scoperte: "altra tua carta «Alla scoperta» in campo", scartate: "carta che hai scartato", rientrate: "tua carta tornata in mano in questa partita", zoneVinte: "zona che stai vincendo", fineC: "altra tua carta «Fine turno» in campo", cari: "altra tua carta in campo che costa 5 o più" };
  const SE = { neQui: "se il nemico ha giocato qui in questo turno", perdo: "se qui stai perdendo", vinco: "se qui stai vincendo", solo: "se è la tua unica carta qui", piena: "se hai 4 carte qui", nePiena: "se il nemico ha 4 carte qui", neVuoto: "se il nemico non ha carte qui", neMeno: "se il nemico ha meno carte di te qui", morta: "se una tua carta è stata distrutta in questa partita",
    costi3: "se hai in campo carte di 3 costi diversi", manoPoca: "se hai al massimo 2 carte in mano", manoTanta: "se hai almeno 4 carte in mano", ultimo: "all'ultimo turno", presto: "nei primi 4 turni", rientrata: "se era già tornata in mano", caro5: "se hai in campo un'altra carta da 5 o più",
    uccise2: "se ti sono state distrutte almeno 2 carte in questa partita", mosse2: "se le tue carte si sono spostate almeno 2 volte in questa partita", scart2: "se hai scartato almeno 2 carte in questa partita", rient2: "se almeno 2 tue carte sono tornate in mano in questa partita", ped3: "se hai almeno 3 pedine in campo", cont2: "se hai almeno 2 altre carte «Continuo» in campo", scop3: "se hai almeno 3 altre carte «Alla scoperta» in campo", fine2: "se hai almeno 2 altre carte «Fine turno» in campo" };
  const NOMI_Q = { S: "Alla scoperta", C: "Continuo", F: "Fine turno", G: "Quando giochi un'altra carta qui", Go: "Quando giochi un'altra carta", D: "Quando viene distrutta", X: "Quando viene scartata", M: "Quando si sposta", A: "In attesa", P: "", Od: "Quando una tua carta viene distrutta", Os: "Quando scarti una carta", Om: "Quando un'altra tua carta si sposta", Or: "Quando una tua carta torna in mano", Op: "Quando metti una pedina" };
  const carte = n => n === 1 ? "una carta" : n + " carte";
  function frase(a) {
    const su = SU[a.su], n = Math.abs(a.n), segno = (a.n < 0 ? "−" : "+") + n;
    switch (a.op) {
      case "pot": return `${segno} ${su}${a.per ? ` per ogni ${PER[a.per]}` : ""}`;
      case "kill": return `distruggi ${nudo(a.su)}`;
      case "ruba": return `ruba ${n} di potenza ${su}`;
      case "set": return `${nudo(a.su)} scende a ${n} di potenza`;
      case "pari": return `la sua potenza diventa uguale a quella del${nudo(a.su).replace(/^la /, "la ").replace(/^l'/, "l'")}`;
      case "pariM": return `la tua altra carta più debole qui prende la potenza della più forte che hai qui`;
      case "doppia": return `raddoppia la potenza del${nudo(a.su)}`;
      case "scamb": return `scambia la sua potenza con ${nudo(a.su)}`;
      case "scambZ": return `la tua carta più debole qui e la nemica più forte qui si scambiano di posto`;
      case "sp": return a.su === "io" ? "si sposta nella zona in cui sei messo peggio" : a.su === "altra" ? "sposta l'ultima altra carta che hai giocato qui nella zona in cui sei messo peggio" : a.su === "altre" ? "sposta le altre tue carte che sono qui, ognuna nella zona in cui sei messo peggio" : `sposta ${nudo(a.su)} in un'altra zona a caso`;
      case "muto": return `togli l'abilità ${su}`;
      case "rip": return "ripete l'«Alla scoperta» dell'ultima carta che hai giocato";
      case "copiaS": return `usa l'«Alla scoperta» del${nudo(a.su)}`;
      case "pesca": return `peschi ${carte(n)}${a.unaVolta ? " (una volta sola)" : ""}`;
      case "pescaD": return "peschi la carta più cara del tuo mazzo";
      case "pescaN": return `il nemico pesca ${carte(n)}`;
      case "meno": return `Costa ${n} in meno per ogni ${PER[a.per]}`;
      case "riv": return n === 1 ? "la più forte delle tue carte distrutte torna in campo in una zona a caso" : `le ${n} più forti tra le tue carte distrutte tornano in campo in zone a caso`;
      case "ripesca": return n === 1 ? "la più forte delle carte che hai scartato entra in campo in una zona a caso" : `le ${n} più forti tra le carte che hai scartato entrano in campo in zone a caso`;
      case "scattaF": return "i «Fine turno» delle altre tue carte in campo scattano subito, una volta in più";
      case "scartaF": return "scarti la carta più cara che hai in mano";
      case "scarta": return `scarti ${n === 1 ? "una carta a caso" : n + " carte a caso"} dalla mano`;
      case "en": return a.n < 0 ? `hai ${n} energia in meno nel prossimo turno` : `hai +${n} energia nel prossimo turno`;
      case "enN": return `anche il nemico ha +${n} energia nel prossimo turno`;
      case "rubaE": return "il nemico ha 1 energia in meno nel prossimo turno";
      case "rubaM": return "metti in mano una copia di una carta a caso della mano nemica";
      case "copiaM": return "metti in mano una copia della tua carta più forte qui";
      case "mald": return `−1 ${su}`;
      case "sc": return a.su === "io" ? `costa ${n} in meno` : a.su === "mano" ? `le carte che hai in mano costano ${n} in meno` : `${nudo(a.su)} costa ${n} in meno`;
      case "tok": case "tokN": { const v = a.op === "tokN" ? "−" + n : n, d = { qui: "qui", altrove: "in ognuna delle altre zone", altrove1: "in un'altra zona", ne: "qui, nel lato nemico", neAltrove: "nel lato nemico delle altre zone" }[a.su]; return `metti una pedina da ${v} ${d}`; }
      case "torna": return `${nudo(a.su).replace(/^tutte /, "tutte ")} ${a.su === "altre" ? "tornano" : "torna"} in mano`;
      case "rin": return `torna in campo in un'altra zona${a.n ? ` con +${n}` : ""} (una volta sola)`;
      case "manoT": return `torna in mano con +${n}`;
      case "campo": return `entra in campo in una zona a caso con +${n}`;
      case "scudo": return `la potenza del${nudo(a.su)} non può scendere`.replace("dela ", "della ");
      case "immune": return `${nudo(a.su)} non ${/^(le|tutte)/.test(nudo(a.su)) ? "possono" : "può"} essere distrutt${/^(le|tutte)/.test(nudo(a.su)) ? "e" : "a"}`;
      case "eco": return "gli «Alla scoperta» delle tue carte qui scattano due volte";
      case "mutoNe": return "gli «Alla scoperta» del nemico qui non funzionano";
      case "contDoppio": return "i numeri degli altri tuoi effetti Continui valgono il doppio";
      case "caro": return "le carte costano 1 in più al nemico in questa zona";
      case "solido": return "La sua potenza non può scendere";
      case "eterna": return "Non può essere distrutta";
      case "mob": return "Puoi spostarla una volta";
      case "mobS": return "Puoi spostarla a ogni turno";
    }
    return a.op;
  }
  const maiu = s => s.charAt(0).toUpperCase() + s.slice(1), pulisci = s => s.replace(/dell'l'/g, "dell'").replace(/\bdell'/g, "dell'").replace(/\bdella tua/g, "della tua").replace(/\bdelle /g, "delle ").replace(/\bdeltutte /g, "di tutte ").replace(/\bdeluna /g, "di una ").replace(/\bdelquesta /g, "di questa ").replace(/\bdella /g, "della ").replace(/\bdelle/g, "delle");
  // parti da mostrare: [{ chiave: "Alla scoperta", testo: "…" }]; abilità con lo stesso momento si leggono insieme
  function testi(txt) {
    const out = [], abil = []; for (const a of leggi(txt)) { const u = abil[abil.length - 1]; if (u && u.q === a.q && u.se === a.se && u.op === a.op && u.n === a.n && u.per === a.per && u.su === a.su) u.volte++; else abil.push(Object.assign({ volte: 1 }, a)); }
    for (const a of abil) {
      let f = (a.volte > 1 ? "due volte: " : "") + pulisci(frase(a)), se = a.se ? (a.se === "mosso" ? (a.q === "S" ? "se una tua carta si è già spostata" : "se si è spostata") : SE[a.se]) : "";
      if (se) f = `${se}, ${f}`;
      const chiave = a.q === "A" ? "In mano, a ogni fine turno" : NOMI_Q[a.q], u = out[out.length - 1];
      if (u && u.chiave === chiave && a.q !== "P") u.testo += `; ${f.startsWith(se + ", ") && u.se === a.se && se ? "e " + f.slice(se.length + 2) : f}`; else out.push({ chiave, q: a.q, se: a.se, testo: a.q === "P" ? f : f });
      out[out.length - 1].se = a.se;
    }
    return out.map(o => ({ chiave: o.chiave, q: o.q, testo: o.testo + "." }));
  }
  const testo = txt => { const t = testi(txt); return t.length ? t.map(o => o.chiave ? `${o.chiave}: ${o.testo}` : maiu(o.testo)).join(" ") : "Nessuna abilità, ma tanta potenza."; };

  // ---------- stato ----------
  function caso(s) { s.rng = (s.rng + 0x6D2B79F5) | 0; let t = Math.imul(s.rng ^ s.rng >>> 15, 1 | s.rng); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  const scegli = (s, l) => l.length ? l[Math.floor(caso(s) * l.length)] : null;
  function mescola(s, l) { for (let i = l.length; i-- > 1;) { const j = Math.floor(caso(s) * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
  // dati[id] = { c: costo, p: potenza, a: "abilità", t: tipo }
  // s.var[lato][id] = la stessa carta con la variante dell'Ascesa scelta da quel giocatore (vedi varianti.js); «di» = di chi è la carta copiata
  function nuovaCarta(s, dati, id, lato, bonus = 0, di = lato) { const d = s.var && s.var[di] && s.var[di][id] || dati[id] || { c: 1, p: 1, a: "", t: "FOR" }; return { u: ++s.uid, id, l: lato, c: d.c, sc: 0, p: d.p + bonus, b: d.p, m: 0, a: d.a, t: d.t, z: -1, vis: false, turno: 0, mosso: 0, rientri: 0, k: 0, ab: true, spost: 0, usata: false, v: d.v || "" }; }
  // ordine = [0, 1] di solito. Dal vivo chi ha accettato usa [1, 0]: per lui il lato 0 è il suo, ma i conti si fanno nello stesso
  // ordine sui due telefoni e quindi la partita è identica. regole[lato] = { en: energia in più, da: dal turno, mano: carte in più all'inizio }
  function crea({ dati, mazzi, seme = 1, campi, bonus = [[], []], ordine = [0, 1], regole = null, varianti = null }) {
    const s = { o: ordine, reg: regole, var: varianti, rng: seme | 0, uid: 0, turno: 0, en: [0, 0], enP: [0, 0], lati: [], zone: [], posta: 1, primo: 0, fine: null, dati, ev: null, ord: 0 };
    for (const l of s.o) s.lati[l] = ({ mazzo: mescola(s, mazzi[l].map((id, i) => nuovaCarta(s, dati, id, l, bonus[l][i] || 0))), mano: [], uccise: 0, scartate: 0, mosse: 0, rientrate: 0, giocate: [], alzata: false, tomba: [], buttate: [] });
    const ids = campi || mescola(s, Object.keys(CAMPI_Z)).slice(0, 3); s.zone = ids.map(id => ({ id, aperta: false, c: [[], []], primi: [false, false] }));
    for (const l of s.o) for (let i = 0; i < 3 + (regole && regole[l] && regole[l].mano || 0); i++) pesca(s, l);
    return s;
  }
  function copia(s) {
    const cc = c => Object.assign({}, c);
    return Object.assign({}, s, { en: s.en.slice(), enP: s.enP.slice(), ev: null, lati: s.lati.map(L => Object.assign({}, L, { mazzo: L.mazzo.map(cc), mano: L.mano.map(cc), giocate: L.giocate.slice(), tomba: L.tomba.slice(), buttate: L.buttate.slice() })), zone: s.zone.map(z => ({ id: z.id, aperta: z.aperta, primi: z.primi.slice(), c: z.c.map(l => l.map(cc)) })) });
  }
  const campo = z => z.aperta ? CAMPI_Z[z.id] : {};
  const tutte = (s, l) => s.zone.flatMap(z => z.c[l].filter(c => c.vis));
  const costo = c => Math.max(c.ped ? 0 : 1, c.c - c.sc - (c.sp || 0));   // sp = sconto per tema («costa 1 in meno per ogni…»), ricalcolato a ogni cambio
  function pesca(s, l, quale) { const L = s.lati[l]; if (!L.mazzo.length || L.mano.length >= MANO_MAX) return null; const c = quale ? L.mazzo.splice(L.mazzo.indexOf(quale), 1)[0] : L.mazzo.pop(); L.mano.push(c); evento(s, { e: "pesca", l, u: c.u }); return c; }

  // ---------- potenza: base + cambi permanenti (m) + continui (k), ricalcolati a ogni cambio ----------
  const pot = c => c.p + c.m + c.k;
  const ab = c => c.ab ? leggi(c.a) : [];
  const haP = (c, op) => ab(c).some(a => a.q === "P" && a.op === op);
  function continui(s, c) { const z = s.zone[c.z]; return c.vis && !campo(z).buio ? ab(c).filter(a => a.q === "C") : []; }
  function ricalcola(s) {
    const T = [tutte(s, 0), tutte(s, 1)];
    for (const l of [0, 1]) for (const c of T[l]) { c.scudo = haP(c, "solido"); c.immune = haP(c, "eterna") || !!campo(s.zone[c.z]).immune; c.k = 0; }
    const attivi = []; for (const l of [0, 1]) for (const c of T[l]) for (const a of continui(s, c)) if (!a.se || cond(s, c, a)) attivi.push([c, a]);
    for (const [c, a] of attivi) if (a.op === "scudo" || a.op === "immune") for (const b of bersagli(s, c, a.su)) b[a.op] = true;
    const doppi = [0, 1].map(l => attivi.filter(([c, a]) => c.l === l && a.op === "contDoppio").map(([c]) => c.u)), agg = new Map(), dai = (b, n) => { if (n < 0 && b.scudo) return; agg.set(b, (agg.get(b) || 0) + n); };
    // i bersagli «più forte / più debole» si decidono sulla potenza senza continui, così non si rincorrono
    const daDare = attivi.filter(([, a]) => a.op === "pot").flatMap(([c, a]) => { const n = a.n * (a.per ? conta(s, c, a.per) : 1) * (doppi[c.l].some(u => u !== c.u) ? 2 : 1); return bersagli(s, c, a.su).map(b => [b, n]); });
    for (const [b, n] of daDare) dai(b, n);
    for (const z of s.zone) { const C = campo(z); for (const l of [0, 1]) for (const c of z.c[l]) if (c.vis) { if (C.chi && !c.ped && leggi(c.a).some(a => a.q === C.chi)) dai(c, C.n); if (C.medie && !c.ped && (c.c === 3 || c.c === 4)) dai(c, C.medie); if (C.piccole && !c.ped && c.c <= 2) dai(c, C.piccole); if (C.grandi && c.c >= 5) dai(c, C.grandi); } }
    for (const [b, n] of agg) b.k = n;
    for (const L of s.lati) for (const c of L.mano) { let n = 0; for (const a of leggi(c.a)) if (a.op === "meno") n += a.n * conta(s, c, a.per); c.sp = n; }
  }
  function totale(s, zi, l) { const z = s.zone[zi]; let t = 0; for (const c of z.c[l]) if (c.vis) t += pot(c); if (campo(z).pieno && z.c[l].filter(c => c.vis).length >= POSTI) t += campo(z).pieno; return t; }
  const totali = s => s.zone.map((z, i) => [totale(s, i, 0), totale(s, i, 1)]);
  function davanti(s) { const t = totali(s); let z = 0, p = 0; for (const [a, b] of t) { z += Math.sign(a - b); p += a - b; } return z || p; }   // > 0: sta vincendo il lato 0

  // ---------- eventi per la grafica: ogni evento porta la foto del tavolo dopo che è successo ----------
  function foto(s) { return { z: s.zone.map((z, i) => ({ id: z.id, ap: z.aperta, c: z.c.map(l => l.map(c => c.u)), t: [totale(s, i, 0), totale(s, i, 1)] })), p: Object.fromEntries(s.zone.flatMap(z => z.c.flat()).map(c => [c.u, { p: pot(c), v: c.vis, b: c.p, sc: !!c.scudo, im: !!c.immune, mu: !c.ab }])), mano: s.lati.map(L => L.mano.map(c => c.u)), en: s.en.slice() }; }
  function evento(s, e) { if (s.ev) { ricalcola(s); e.f = foto(s); s.ev.push(e); } }

  // ---------- condizioni, conteggi, bersagli ----------
  const quante = (s, c, l) => s.zone[c.z].c[l].filter(x => x.vis).length;
  function cond(s, c, a) {
    const n = 1 - c.l, z = c.z >= 0 ? s.zone[c.z] : null;
    switch (a.se) {
      case "neQui": return !!z && z.c[n].some(x => x.turno === s.turno && !x.ped);
      case "perdo": return totaleSenzaK(s, c.z, c.l) < totaleSenzaK(s, c.z, n); case "vinco": return totaleSenzaK(s, c.z, c.l) > totaleSenzaK(s, c.z, n);
      case "solo": return z.c[c.l].filter(x => x.vis || x.turno === s.turno).length === 1;
      case "piena": return quante(s, c, c.l) >= POSTI; case "nePiena": return quante(s, c, n) >= POSTI; case "neVuoto": return z.c[n].length === 0; case "neMeno": return quante(s, c, n) < quante(s, c, c.l);
      case "morta": return s.lati[c.l].uccise > 0; case "mosso": return a.q === "S" ? s.lati[c.l].mosse > 0 : c.mosso > 0;
      case "costi3": return new Set(tutte(s, c.l).filter(x => !x.ped).map(x => x.c)).size >= 3;
      case "manoPoca": return s.lati[c.l].mano.length <= 2; case "manoTanta": return s.lati[c.l].mano.length >= 4;
      case "ultimo": return s.turno >= TURNI; case "presto": return s.turno <= 4; case "rientrata": return c.rientri > 0; case "caro5": return tutte(s, c.l).some(x => x !== c && x.c >= 5);
      case "uccise2": return s.lati[c.l].uccise >= 2; case "mosse2": return s.lati[c.l].mosse >= 2; case "scart2": return s.lati[c.l].scartate >= 2; case "rient2": return s.lati[c.l].rientrate >= 2; case "ped3": return tutte(s, c.l).filter(x => x.ped).length >= 3;
      case "cont2": return conTasto(s, c, "C").length >= 2; case "scop3": return conTasto(s, c, "S").length >= 3; case "fine2": return conTasto(s, c, "F").length >= 2;
    }
    return true;
  }
  const conTasto = (s, c, q) => tutte(s, c.l).filter(x => x !== c && ab(x).some(a => a.q === q));   // le altre mie carte in campo con quel tipo di abilità
  // per «se stai vincendo/perdendo» nei continui uso la potenza senza continui: niente cicli infiniti
  function totaleSenzaK(s, zi, l) { let t = 0; for (const c of s.zone[zi].c[l]) if (c.vis) t += c.p + c.m; return t; }
  function conta(s, c, per) {
    const L = s.lati[c.l], T = tutte(s, c.l);
    switch (per) {
      case "altreOv": return T.filter(x => x !== c).length; case "continui": return T.filter(x => ab(x).some(a => a.q === "C")).length; case "mieUccise": return L.uccise; case "distrutte": return s.lati[0].uccise + s.lati[1].uccise;
      case "giocateTurno": return s.zone.flatMap(z => z.c[c.l]).filter(x => x !== c && x.turno === s.turno && !x.ped).length; case "mosse": return L.mosse; case "mano": return L.mano.length;
      case "pedine": return T.filter(x => x.ped).length; case "pedineNe": return tutte(s, 1 - c.l).filter(x => x.ped).length; case "scoperte": return T.filter(x => x !== c && ab(x).some(a => a.q === "S")).length; case "scartate": return L.scartate; case "rientrate": return L.rientrate; case "fineC": return conTasto(s, c, "F").length; case "cari": return T.filter(x => x !== c && x.c >= 5).length;
      case "zoneVinte": return s.zone.filter((z, i) => totaleSenzaK(s, i, c.l) > totaleSenzaK(s, i, 1 - c.l)).length;
    }
    return 0;
  }
  const base = c => c.p + c.m;
  function estremo(s, l, segno) { if (!l.length) return []; let m = null, chi = []; for (const c of l) { const v = base(c) * segno; if (m === null || v > m) { m = v; chi = [c]; } else if (v === m) chi.push(c); } return [chi.reduce((a, b) => (b.ord || 0) > (a.ord || 0) ? b : a)]; }
  function bersagli(s, c, su) {
    const n = 1 - c.l, z = c.z >= 0 ? s.zone[c.z] : null, mie = z ? z.c[c.l].filter(x => x.vis && x !== c) : [], ne = z ? z.c[n].filter(x => x.vis) : [], altrove = l => s.zone.flatMap((q, i) => i === c.z ? [] : q.c[l].filter(x => x.vis)), mano = s.lati[c.l].mano;
    const ultima = l => l.length ? [l.reduce((a, b) => (b.ord || 0) > (a.ord || 0) ? b : a)] : [];
    switch (su) {
      case "io": return [c]; case "altre": return mie; case "altra": case "mieUltima": return ultima(mie); case "ovunque": return tutte(s, c.l).filter(x => x !== c); case "altrove": return altrove(c.l);
      case "altroveSole": return s.zone.flatMap((q, i) => i !== c.z && q.c[c.l].filter(x => x.vis).length === 1 ? q.c[c.l].filter(x => x.vis) : []);
      case "mieForte": return estremo(s, mie, 1); case "mieDebole": return estremo(s, mie, -1); case "mieOvDebole": return estremo(s, tutte(s, c.l).filter(x => x !== c), -1);
      case "pedine": return tutte(s, c.l).filter(x => x.ped); case "mosseTue": return tutte(s, c.l).filter(x => x.mosso);
      case "continuiTue": return conTasto(s, c, "C"); case "scoperteTue": return conTasto(s, c, "S"); case "fineTue": return conTasto(s, c, "F"); case "morteTue": return conTasto(s, c, "D");
      case "ne": return ne; case "neForte": return estremo(s, ne, 1); case "neDebole": return estremo(s, ne, -1); case "neUltima": return ultima(ne.filter(x => !x.ped)); case "neOv": return tutte(s, n); case "neOvForte": return estremo(s, tutte(s, n), 1); case "neAltrove": return altrove(n); case "neAltroveForte": return estremo(s, altrove(n), 1);
      case "neDebole2": return estremo(s, ne.filter(x => !x.ped && x.c <= 2), 1); case "neCosto1": return ne.filter(x => !x.ped && x.c <= 1); case "neCosto2": return ne.filter(x => !x.ped && x.c <= 2); case "neCosto3": return ne.filter(x => !x.ped && x.c <= 3); case "neZero": return ne.filter(x => pot(x) <= 0); case "pedineNe": return ne.filter(x => x.ped); case "tutteQui": return mie.concat(ne);
      case "mano": return mano.slice(); case "manoForte": return mano.length ? [mano.reduce((a, b) => costo(b) > costo(a) ? b : a)] : []; case "manoCaso": { const x = scegli(s, mano); return x ? [x] : []; } case "neMano": { const x = scegli(s, s.lati[n].mano); return x ? [x] : []; }
      case "costo2": case "costo3": return tutte(s, c.l).filter(x => x !== c && !x.ped && x.c === +su.slice(5));
    }
    return [];
  }

  // ---------- effetti ----------
  function cambia(s, b, n, da, muta) { if (!n || !b) return 0; if (n < 0 && b.scudo && b.z >= 0) { evento(s, { e: "para", u: b.u, da: da && da.u }); return 0; } b.m += n; if (!muta) evento(s, { e: "pot", u: b.u, n, da: da && da.u }); return n; }
  // le catene: le mie carte in campo che reagiscono a quello che è appena successo (mai quella a cui è successo)
  function catena(s, l, q, chi) { if (s.prof > 30) return; for (const x of tutte(s, l)) if (x !== chi && x.z >= 0) for (const a of ab(x)) if (a.q === q && (!a.se || cond(s, x, a))) fai(s, x, a); }
  // rimette in campo una carta distrutta o scartata, com'era stampata; non fa scattare «Alla scoperta»
  function riporta(s, l, lista, n, da) { for (const m of lista.slice().sort((a, b) => b.p - a.p).slice(0, n)) { const zi = scegli(s, s.zone.map((z, i) => i).filter(i => posto(s, i, l))); if (zi === null) break; lista.splice(lista.indexOf(m), 1); const c = Object.assign(nuovaCarta(s, s.dati, m.id, l, 0, m.di), { z: zi, vis: true, ord: ++s.ord, copia: true }); s.zone[zi].c[l].push(c); evento(s, { e: "rinasce", u: c.u, z: zi, l, nuova: Object.assign({}, c), da: da.u }); } }
  function togli(s, c) { for (const z of s.zone) for (const l of [0, 1]) { const i = z.c[l].indexOf(c); if (i >= 0) { z.c[l].splice(i, 1); return; } } }
  const posto = (s, zi, l) => s.zone[zi].c[l].length < POSTI;
  function distruggi(s, b, da) {
    if (!b || b.z < 0 || s.prof > 40) return; ricalcola(s); if (b.immune) { evento(s, { e: "para", u: b.u, da: da && da.u }); return; }
    const z = b.z; togli(s, b); if (!b.ped) { s.lati[b.l].uccise++; if (b.id) s.lati[b.l].tomba.push({ id: b.id, p: b.b ?? b.p, di: b.l }); } evento(s, { e: "muore", u: b.u, da: da && da.u, z, l: b.l });
    const morti = ab(b).filter(a => a.q === "D"); for (const a of morti) { b.z = z; if (!a.se || cond(s, b, a)) fai(s, b, a); } if (!s.zone.some(q => q.c[b.l].includes(b))) b.z = -1; if (!b.ped) catena(s, b.l, "Od", b);
  }
  function peggio(s, l, tranne) { const l2 = s.zone.map((z, i) => i).filter(i => i !== tranne && posto(s, i, l)); if (!l2.length) return -1; return l2.reduce((a, b) => totaleSenzaK(s, b, l) - totaleSenzaK(s, b, 1 - l) < totaleSenzaK(s, a, l) - totaleSenzaK(s, a, 1 - l) ? b : a); }
  function sposta(s, c, zi) {
    if (zi < 0 || zi === c.z || !posto(s, zi, c.l)) return false; const da = c.z; togli(s, c); c.z = zi; s.zone[zi].c[c.l].push(c); c.mosso++; if (c.vis) s.lati[c.l].mosse++; evento(s, { e: "sposta", u: c.u, da, z: zi });
    if (c.vis) { ricalcola(s); for (const a of ab(c)) if (a.q === "M" && (!a.se || cond(s, c, a))) fai(s, c, a); catena(s, c.l, "Om", c); } return true;
  }
  function pedina(s, zi, l, n, muta) { if (!posto(s, zi, l)) return null; const c = { u: ++s.uid, id: "", ped: true, l, c: 0, sc: 0, p: n, m: 0, a: "", t: "", z: zi, vis: true, turno: s.turno, mosso: 0, rientri: 0, k: 0, ab: true, spost: 0, ord: ++s.ord }; s.zone[zi].c[l].push(c); evento(s, { e: "pedina", u: c.u, z: zi, l, n }); if (n >= 0 && !muta) catena(s, l, "Op", c); return c; }
  function fai(s, c, a) {
    if (++s.prof > 60) { s.prof--; return; }
    const L = s.lati[c.l], N = s.lati[1 - c.l], n = a.n; ricalcola(s);
    switch (a.op) {
      case "pot": { const v = n * (a.per ? conta(s, c, a.per) : 1), bb = bersagli(s, c, a.su); if (v) { let fatto = false; for (const b of bb) { if (b.z < 0) { b.m += v; fatto = true; } else cambia(s, b, v, c); } if (fatto) evento(s, { e: "mano", l: c.l, da: c.u, n: v }); } break; }
      case "kill": for (const b of bersagli(s, c, a.su)) distruggi(s, b, c); break;
      case "ruba": for (const b of bersagli(s, c, a.su)) { const t = -cambia(s, b, -n, c); if (t) cambia(s, c, t, b); } break;
      case "set": for (const b of bersagli(s, c, a.su)) if (base(b) > n) cambia(s, b, n - base(b), c); break;
      case "pari": { const b = bersagli(s, c, a.su)[0]; if (b && base(b) > base(c)) cambia(s, c, base(b) - base(c), b); break; }
      case "pariM": { const z = s.zone[c.z].c[c.l].filter(x => x.vis), b = bersagli(s, c, "mieDebole")[0], m = Math.max(...z.map(base)); if (b && base(b) < m) cambia(s, b, m - base(b), c); break; }
      case "doppia": for (const b of bersagli(s, c, a.su)) if (base(b) > 0) cambia(s, b, base(b), c); break;
      case "scamb": { const b = bersagli(s, c, a.su)[0]; if (b && base(b) !== base(c)) { const d = base(b) - base(c); if (d > 0 && b.scudo) { evento(s, { e: "para", u: b.u, da: c.u }); break; } cambia(s, b, -d, c); cambia(s, c, d, b); } break; }
      case "scambZ": { const x = estremo(s, s.zone[c.z].c[c.l].filter(q => q.vis && q !== c), -1)[0], y = bersagli(s, c, "neForte")[0]; if (x && y && base(y) > base(x)) { const A = s.zone[c.z].c[c.l], B = s.zone[c.z].c[1 - c.l]; A[A.indexOf(x)] = y; B[B.indexOf(y)] = x; y.l = c.l; x.l = 1 - c.l; evento(s, { e: "lato", u: x.u, u2: y.u, da: c.u }); } break; }
      case "sp": if (a.su === "altre") { for (const b of bersagli(s, c, a.su)) sposta(s, b, peggio(s, b.l, b.z)); break; } else { const b = bersagli(s, c, a.su)[0]; if (b) sposta(s, b, b.l === c.l ? peggio(s, b.l, b.z) : (scegli(s, s.zone.map((z, i) => i).filter(i => i !== b.z && posto(s, i, b.l))) ?? -1)); break; }
      case "muto": for (const b of bersagli(s, c, a.su)) if (b.ab && b.a && b.a !== "N") { b.ab = false; evento(s, { e: "muto", u: b.u, da: c.u }); } break;
      case "rip": { const p = L.giocate.filter(x => x.u !== c.u).pop(); if (p) for (const b of leggi(p.a)) if (b.q === "S" && b.op !== "rip" && b.op !== "copiaS" && (!b.se || cond(s, c, b))) fai(s, c, b); break; }
      case "copiaS": { const p = bersagli(s, c, a.su)[0]; if (p) for (const b of leggi(p.a)) if (b.q === "S" && b.op !== "rip" && b.op !== "copiaS" && (!b.se || cond(s, c, b))) fai(s, c, b); break; }
      case "pesca": if (a.unaVolta) { if (c.usata) break; c.usata = true; } for (let i = 0; i < n; i++) pesca(s, c.l); break;
      case "pescaD": if (L.mazzo.length) pesca(s, c.l, L.mazzo.reduce((x, y) => costo(y) > costo(x) ? y : x)); break;
      case "pescaN": for (let i = 0; i < n; i++) pesca(s, 1 - c.l); break;
      case "riv": riporta(s, c.l, L.tomba, n, c); break;
      case "ripesca": riporta(s, c.l, L.buttate, n, c); break;
      case "scattaF": for (const x of conTasto(s, c, "F")) for (const b of ab(x)) if (b.q === "F" && x.z >= 0 && b.op !== "scattaF" && (!b.se || cond(s, x, b))) fai(s, x, b); break;
      case "scartaF": case "scarta": for (let i = 0; i < (a.op === "scartaF" ? 1 : n); i++) { const b = a.op === "scartaF" ? bersagli(s, c, "manoForte")[0] : scegli(s, L.mano); if (!b) break; L.mano.splice(L.mano.indexOf(b), 1); L.scartate++; if (b.id && !leggi(b.a).some(q => q.op === "campo")) L.buttate.push({ id: b.id, p: b.b ?? b.p, di: c.l }); evento(s, { e: "scarta", u: b.u, l: c.l }); ricalcola(s); for (const q of leggi(b.a)) if (q.q === "X") fai(s, b, q); catena(s, c.l, "Os", b); } break;
      case "en": s.enP[c.l] += n; evento(s, { e: "energia", l: c.l, n, da: c.u }); break;
      case "enN": s.enP[1 - c.l] += n; evento(s, { e: "energia", l: 1 - c.l, n, da: c.u }); break;
      case "rubaE": s.enP[1 - c.l] -= 1; evento(s, { e: "energia", l: 1 - c.l, n: -1, da: c.u }); break;
      case "rubaM": { const b = scegli(s, N.mano.filter(x => s.dati[x.id])); if (b && L.mano.length < MANO_MAX) { const x = nuovaCarta(s, s.dati, b.id, c.l, 0, b.l); x.copia = true; L.mano.push(x); evento(s, { e: "pesca", l: c.l, u: x.u, da: c.u }); } break; }
      case "copiaM": { const b = bersagli(s, c, "mieForte")[0]; if (b && !b.ped && L.mano.length < MANO_MAX) { const x = nuovaCarta(s, s.dati, b.id, c.l); x.copia = true; x.m = b.m; L.mano.push(x); evento(s, { e: "pesca", l: c.l, u: x.u, da: c.u }); } break; }
      case "mald": for (const b of bersagli(s, c, a.su)) { b.m -= 1; evento(s, { e: "mano", l: 1 - c.l, da: c.u, n: -1 }); } break;
      case "sc": { const bb = bersagli(s, c, a.su); for (const b of bb) if (costo(b) > 1) b.sc += n; if (bb.length) evento(s, { e: "sconto", l: c.l, da: c.u, n }); break; }
      case "tok": case "tokN": { const v = a.op === "tokN" ? -n : n, al = s.zone.map((z, i) => i).filter(i => i !== c.z); if (a.su === "qui") pedina(s, c.z, c.l, v); else if (a.su === "ne") pedina(s, c.z, 1 - c.l, v, true); else if (a.su === "altrove") al.forEach(i => pedina(s, i, c.l, v)); else if (a.su === "neAltrove") al.forEach(i => pedina(s, i, 1 - c.l, v, true)); else { const i = scegli(s, al.filter(i => posto(s, i, c.l))); if (i !== null && i !== undefined) pedina(s, i, c.l, v); } break; }
      case "torna": for (const b of bersagli(s, c, a.su)) { if (b.ped) { togli(s, b); evento(s, { e: "muore", u: b.u, da: c.u, z: c.z, l: b.l }); continue; } if (s.lati[b.l].mano.length >= MANO_MAX) continue; togli(s, b); b.z = -1; b.vis = false; b.k = 0; b.rientri++; b.usata = false; s.lati[b.l].rientrate++; s.lati[b.l].mano.push(b); evento(s, { e: "torna", u: b.u, da: c.u, l: b.l }); catena(s, b.l, "Or", b); } break;
      case "rin": { if (c.rinata) break; const zi = scegli(s, s.zone.map((z, i) => i).filter(i => i !== c.z && posto(s, i, c.l))); if (zi === null || zi === undefined) break; c.rinata = true; c.m = Math.max(c.m, 0) + n; c.z = zi; s.zone[zi].c[c.l].push(c); evento(s, { e: "rinasce", u: c.u, z: zi, l: c.l }); break; }
      case "manoT": if (L.mano.length < MANO_MAX) { c.m += n; c.k = 0; c.vis = false; c.rientri++; L.rientrate++; L.mano.push(c); evento(s, { e: "torna", u: c.u, l: c.l }); c.z = -1; catena(s, c.l, "Or", c); } break;
      case "campo": { const zi = scegli(s, s.zone.map((z, i) => i).filter(i => posto(s, i, c.l))); if (zi === null || zi === undefined) break; c.m += n; c.z = zi; c.vis = true; c.ord = ++s.ord; s.zone[zi].c[c.l].push(c); evento(s, { e: "rinasce", u: c.u, z: zi, l: c.l }); break; }
    }
    ricalcola(s); s.prof--;
  }

  // ---------- turno ----------
  function inizioTurno(s) {
    s.turno++; s.prof = 0; if (s.turno <= 3) { const z = s.zone[s.turno - 1]; z.aperta = true; evento(s, { e: "zona", z: s.turno - 1 }); if (CAMPI_Z[z.id].pedine) for (const l of s.o) pedina(s, s.turno - 1, l, CAMPI_Z[z.id].pedine, true); }
    for (const l of s.o) { const q = s.reg && s.reg[l]; s.en[l] = Math.max(0, s.turno + s.enP[l] + (q && q.en && s.turno >= (q.da || 1) ? q.en : 0)); s.enP[l] = 0; pesca(s, l); } ricalcola(s); const d = davanti(s); if (s.turno === 1) s.primo = s.o[Math.floor(caso(s) * 2)]; else if (d) s.primo = d > 0 ? 0 : 1; evento(s, { e: "turno", n: s.turno, primo: s.primo });
  }
  const costoQui = (s, c, zi) => costo(c) + tutte(s, 1 - c.l).filter(x => x.z === zi && continui(s, x).some(a => a.op === "caro")).length;
  // si può giocare la carta c nella zona zi? (occupate = carte già messe lì in questo turno e non ancora nello stato)
  function lecita(s, c, zi, messe = []) {
    const z = s.zone[zi], C = campo(z), qui = messe.filter(m => m.z === zi && !m.sposta).length + messe.filter(m => m.sposta && m.z === zi).length - messe.filter(m => m.sposta && m.da === zi).length;
    if (z.c[c.l].length + qui >= POSTI) return "Qui hai già 4 carte"; if (C.chiusa && s.turno >= TURNI) return "Coprifuoco: all'ultimo turno qui non si gioca"; if (C.una && messe.some(m => m.z === zi && !m.sposta)) return "Ring: una sola carta per turno"; return "";
  }
  function mobile(s, c) { if (!c.vis || c.ped || c.turno === s.turno) return false; if (haP(c, "mobS")) return c.spostT !== s.turno; return c.spost < 1 && (haP(c, "mob") || !!campo(s.zone[c.z]).mobili); }
  // mosse[l] = [{ u, z }] carte da giocare, nell'ordine; { u, z, sposta: true } carte già in campo da spostare
  function risolvi(s, mosse) {
    s.prof = 0; const nuove = [], primo = s.primo;
    for (const l of s.o) for (const m of mosse[l] || []) if (!m.sposta) { const L = s.lati[l], c = L.mano.find(x => x.u === m.u); if (!c || lecita(s, c, m.z)) continue; const k = costoQui(s, c, m.z); if (k > s.en[l]) continue; const z = s.zone[m.z]; if (campo(z).una && z.c[l].some(x => x.turno === s.turno && !x.ped && !x.vis)) continue; s.en[l] -= k; L.mano.splice(L.mano.indexOf(c), 1); c.z = m.z; c.vis = false; c.turno = s.turno; c.ord = ++s.ord; c.mosso = 0; c.spost = 0; z.c[l].push(c); nuove.push(c); }
    evento(s, { e: "coperte" });
    for (const l of [primo, 1 - primo]) for (const m of mosse[l] || []) if (m.sposta) { const c = tutte(s, l).find(x => x.u === m.u); if (c && mobile(s, c) && posto(s, m.z, l)) { c.spost++; c.spostT = s.turno; sposta(s, c, m.z); } }
    nuove.sort((a, b) => a.l === b.l ? a.ord - b.ord : a.l === primo ? -1 : 1);
    for (const c of nuove) if (c.z >= 0 && s.zone[c.z].c[c.l].includes(c)) scopri(s, c);
    fineDelTurno(s); return s;
  }
  function scopri(s, c) {
    c.vis = true; c.ord = ++s.ord; const zi = c.z, z = s.zone[zi], C = campo(z); evento(s, { e: "scopri", u: c.u, z: zi, l: c.l });
    ricalcola(s); const quiMie = z.c[c.l].filter(x => x.vis), quiNe = z.c[1 - c.l].filter(x => x.vis);
    if (!quiNe.some(x => continui(s, x).some(a => a.op === "mutoNe"))) { const volte = 1 + (C.eco ? 1 : 0) + (quiMie.some(x => x !== c && continui(s, x).some(a => a.op === "eco")) ? 1 : 0); for (let v = 0; v < volte; v++) for (const a of ab(c)) if (a.q === "S" && c.vis && (!a.se || cond(s, c, a))) fai(s, c, a); }
    if (C.pesca && !z.primi[c.l]) { z.primi[c.l] = true; pesca(s, c.l); }
    s.lati[c.l].giocate.push({ u: c.u, a: c.a });
    for (const x of tutte(s, c.l)) if (x !== c) for (const a of ab(x)) if ((a.q === "Go" || (a.q === "G" && x.z === c.z)) && (!a.se || cond(s, x, a))) fai(s, x, a);
  }
  function fineDelTurno(s) {
    for (const l of s.o) for (const c of tutte(s, l)) for (const a of ab(c)) if (a.q === "F" && c.z >= 0 && c.vis && (!a.se || cond(s, c, a))) fai(s, c, a);
    s.zone.forEach((z, i) => { const C = campo(z); if (C.brucia) for (const l of s.o) { const b = estremo(s, z.c[l].filter(x => x.vis), 1)[0]; if (b) { ricalcola(s); cambia(s, b, -C.brucia); } } if (C.rimonta) { ricalcola(s); const d = totale(s, i, 0) - totale(s, i, 1); if (d) s.enP[d < 0 ? 0 : 1]++; } });
    for (const l of s.o) for (const c of s.lati[l].mano) for (const a of leggi(c.a)) if (a.q === "A") { if (a.op === "sc") { if (costo(c) > 1) c.sc += a.n; } else c.m += a.n; }
    ricalcola(s); evento(s, { e: "fineTurno" }); if (s.turno >= TURNI) s.fine = esito(s);
  }
  function esito(s) { const t = totali(s); let a = 0, b = 0, pa = 0, pb = 0; for (const [x, y] of t) { if (x > y) a++; else if (y > x) b++; pa += x; pb += y; } const v = a !== b ? (a > b ? 0 : 1) : pa !== pb ? (pa > pb ? 0 : 1) : -1; return { vincitore: v, zone: [a, b], potenza: [pa, pb], spareggio: a === b }; }
  // registra gli eventi mentre esegue f
  function racconta(s, f) { s.ev = []; f(); const e = s.ev; s.ev = null; return e; }

  // ============================================================
  //  IL COMPUTER. Prova sulle copie del tavolo le giocate possibili e tiene la migliore. Non guarda mai la tua mano:
  //  immagina che tu metta una carta normale in una zona a caso. liv 0 = distratto, 1 = attento, 2 = bravo, 3 = campione
  // ============================================================
  const VAL_ATT = [0, 2, 3, 5, 6.5, 9, 12];
  function valuta(s, l) {
    ricalcola(s); const manca = TURNI - s.turno, sc = 1.6 + manca * 1.9, t = totali(s); let p = [];
    for (const x of t) p.push(1 / (1 + Math.exp(-(x[l] - x[1 - l]) / sc)));
    const [a, b, c] = p, due = a * b * (1 - c) + a * c * (1 - b) + b * c * (1 - a) + a * b * c, tot = t.reduce((q, x) => q + x[l] - x[1 - l], 0);
    let v = due + tot * .0025; if (manca) { const L = s.lati[l], N = s.lati[1 - l]; v += L.mano.length * .012 - N.mano.length * .006 + s.enP[l] * .018 - s.enP[1 - l] * .015 + L.mano.reduce((q, x) => q + x.m * .006 + x.sc * .008, 0); for (const z of s.zone) if (z.c[l].length >= POSTI) v -= .008 * manca; for (const x of tutte(s, l)) if (x.ab && x.a) for (const e of leggi(x.a)) if (e.q === "F" || e.q === "G" || e.q[0] === "G" || e.q[0] === "O") v += .008 * manca; }
    return v;
  }
  function pensa(s0, l, liv = 2, r = Math.random) {
    const L = s0.lati[l], zone = [0, 1, 2], prove = liv >= 3 ? 6 : liv >= 2 ? 3 : liv >= 1 ? 2 : 1, tetto = liv >= 3 ? 26 : liv >= 2 ? 16 : 8;
    // giocate finte dell'avversario, uguali per tutte le mosse da confrontare
    const finte = Array.from({ length: prove }, (_, i) => { const z = zone.filter(z => s0.zone[z].c[1 - l].length < POSTI), t = Math.min(6, s0.turno), k = z.length ? (i + Math.floor(r() * 3)) % z.length : 0; if (!z.length) return []; return liv >= 3 && i % 2 && t > 2 && z.length > 1 ? [{ z: z[k], c: Math.ceil(t / 2) }, { z: z[(k + 1) % z.length], c: Math.floor(t / 2) }] : [{ z: z[k], c: t }]; });
    const seme = Math.floor(r() * 1e9);
    const prova = mosse => { let v = 0; for (let i = 0; i < prove; i++) { const s = copia(s0); s.rng = seme + i * 977; const f = finte[i], m = [null, null]; m[l] = mosse; m[1 - l] = []; for (const q of f) { const x = { u: ++s.uid, id: "", l: 1 - l, c: q.c, sc: 0, p: Math.round(VAL_ATT[q.c]), m: 0, a: "", t: i % 2 ? "FOR" : "DIF", z: -1, vis: false, turno: 0, mosso: 0, rientri: 0, k: 0, ab: true, spost: 0 }; s.lati[1 - l].mano.push(x); s.en[1 - l] = 9; m[1 - l].push({ u: x.u, z: q.z }); } risolvi(s, m); v += s.fine ? (s.fine.vincitore === l ? 1 : s.fine.vincitore < 0 ? .5 : 0) + (totali(s).reduce((q, x) => q + x[l] - x[1 - l], 0)) * .002 : valuta(s, l); } return v / prove; };
    let fascio = [{ m: [], v: prova([]) - (liv ? .02 : 0), en: s0.en[l] }], migliore = fascio[0]; const visti = new Set();
    for (let giro = 0; giro < 5; giro++) {
      const nuovi = [];
      for (const f of fascio) {
        const usate = new Set(f.m.map(m => m.u));
        for (const c of L.mano) if (!usate.has(c.u)) for (const z of zone) { const k = costoQui(s0, c, z); if (k > f.en || lecita(s0, c, z, f.m)) continue; const chi = [...f.m.map(m => m.u + ":" + m.z), c.u + ":" + z].sort().join(); if (visti.has(chi)) continue; visti.add(chi); nuovi.push({ m: [...f.m, { u: c.u, z }], en: f.en - k }); }
        if (liv >= 1) for (const c of tutte(s0, l)) if (!usate.has(c.u) && mobile(s0, c)) for (const z of zone) if (z !== c.z && !lecita(s0, c, z, f.m)) { const chi = [...f.m.map(m => m.u + ":" + m.z), c.u + ">" + z].sort().join(); if (visti.has(chi)) continue; visti.add(chi); nuovi.push({ m: [...f.m, { u: c.u, z, da: c.z, sposta: true }], en: f.en }); }
      }
      if (!nuovi.length) break; for (const n of nuovi) n.v = prova(n.m) + (liv === 0 ? (r() - .5) * .22 : liv === 1 ? (r() - .5) * .07 : 0) - n.en * .004;
      nuovi.sort((a, b) => b.v - a.v); fascio = nuovi.slice(0, liv >= 3 ? 5 : liv >= 2 ? 3 : 2); if (fascio[0].v > migliore.v) migliore = fascio[0]; if (nuovi.length > 400 || giro + 1 >= tetto) break;
    }
    return { mosse: migliore.m, v: migliore.v };
  }
  const VERSIONE = 1;   // da alzare quando cambiano le regole: le partite registrate prima non si possono più rivedere
  return { VERSIONE, POSTI, TURNI, MANO_MAX, CARTE_MAZZO, CAMPI_Z, NOMI_Q, leggi, testi, testo, crea, copia, inizioTurno, risolvi, racconta, totale, totali, davanti, costo, costoQui, lecita, mobile, pot, tutte, ricalcola, foto, esito, pensa, valuta, conta };
})();
if (typeof module !== "undefined") module.exports = ZM;
