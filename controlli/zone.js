// Controlli della Battaglia a zone: ogni carta ha la sua abilità, le regole fanno quello che c'è scritto, le partite finiscono sempre.
const fs = require("fs"), vm = require("vm"), ZM = require("../sorgente/zone-motore.js"), { ZONE_CARTE, ZONE_MAZZI } = require("../sorgente/zone-carte.js");
const c = { console }; c.globalThis = c; vm.createContext(c); vm.runInContext(fs.readFileSync(__dirname + "/../sorgente/carte.js", "utf8").replace(/if \(typeof module[^]*$/, "") + "\n;globalThis.X={CARTE};", c);
const CARTE = c.X.CARTE; let ok = 0, no = 0; const prova = (n, v) => { if (v) ok++; else { no++; console.log("✗", n); } };
const dati = {}; for (const x of CARTE) { const z = ZONE_CARTE[x.id]; prova("manca l'abilità di " + x.id + " (aggiungi una riga in strumenti/abilita.txt e lancia node strumenti/abilita.js)", !!z); if (!z) continue; dati[x.id] = { c: z[0], p: z[1], a: z[2], t: x.stile }; prova("costo di " + x.id, z[0] >= 1 && z[0] <= 6 && z[1] >= 0); const t = ZM.testo(z[2]); prova("testo di " + x.id + ": " + t, !/undefined|del tutte|dela |a questa carta a/.test(t) && t.length > 5); }
prova("carte in più", Object.keys(ZONE_CARTE).length === CARTE.length);
for (const m of ZONE_MAZZI) prova("mazzo " + m.id, m.carte.length === 12 && new Set(m.carte).size === 12 && m.carte.every(i => dati[i]));
// ---------- regole: un tavolo costruito a mano, una carta alla volta ----------
const D = { b2: { c: 2, p: 2, a: "", t: "FOR" }, b3: { c: 3, p: 3, a: "", t: "FOR" }, b5: { c: 5, p: 5, a: "", t: "FOR" } };
let nn = 0; const k = (a, p = 1, cst = 1, t = "DIF") => { const id = "k" + nn++; D[id] = { c: cst, p, a, t }; return id; };
// giri: [[mie giocate: [id, zona]], [sue giocate]]; energia sempre abbondante
function partita(giri, campi = ["rovine", "rovine", "rovine"]) {
  const s = ZM.crea({ dati: D, mazzi: [Array(12).fill("b2"), Array(12).fill("b2")], seme: 5, campi }); s.prove = {};
  for (const g of giri) { ZM.inizioTurno(s); s.en = [99, 99]; const mo = g.map((l, lato) => l.map(([id, z]) => { const u = ++s.uid, d = D[id]; s.lati[lato].mano.unshift({ u, id, l: lato, c: d.c, sc: 0, p: d.p, m: 0, a: d.a, t: d.t, z: -1, vis: false, turno: 0, mosso: 0, rientri: 0, k: 0, ab: true, spost: 0 }); return { u, z }; })); ZM.risolvi(s, mo); }
  return s;
}
const T = (s, z = 0) => [ZM.totale(s, z, 0), ZM.totale(s, z, 1)].join("-");
prova("potenza semplice", T(partita([[[["b3", 0]], [["b5", 0]]]])) === "3-5");
prova("alla scoperta: distrugge la più forte", T(partita([[[], [["b5", 0], ["b2", 0]]], [[[k("S:kill>neForte"), 0]], []]])) === "1-2");
prova("iniziativa: chi sta perdendo si gira dopo e colpisce la carta appena giocata", T(partita([[[], [["b2", 1]]], [[[k("S:kill>neForte"), 0]], [["b5", 0]]]])) === "1-0");
prova("iniziativa: chi sta vincendo si gira prima e non trova niente", T(partita([[[["b2", 1]], []], [[[k("S:kill>neForte"), 0]], [["b5", 0]]]])) === "1-5");
prova("iniziativa: a pari resta a chi l'aveva", (() => { const s = partita([[[["b2", 1]], []], [[], [["b2", 1]]], [[], []]]); return s.primo === 0; })());
prova("continuo: +1 alle altre", T(partita([[[["b2", 0], ["b3", 0]], []], [[[k("C:+1>altre", 2), 0]], []]])) === "9-0");
prova("continuo: finisce se la carta viene distrutta", T(partita([[[["b2", 0], [k("C:+1>altre", 9), 0]], []], [[], [[k("S:kill>neForte"), 0]]]])) === "2-1");
prova("scudo: la potenza non scende", T(partita([[[["b3", 0], [k("C:scudo>altre", 0), 0]], []], [[], [[k("S:-2>ne"), 0]]]])) === "1-1");
prova("tempio: niente distruzioni", T(partita([[[], [["b5", 0]]], [[[k("S:kill>neForte"), 0]], []]], ["tempio", "rovine", "rovine"])) === "1-5");
prova("fine turno si ripete", T(partita([[[[k("F:+1>io"), 0]], []], [[], []], [[], []]])) === "4-0");
prova("rinasce in un'altra zona una volta sola", (() => { const s = partita([[[[k("D:rin+3"), 0]], []], [[[k("S:kill>mieDebole", 0), 0]], []]]); return s.zone[0].c[0].length === 1 && s.zone[1].c[0].length + s.zone[2].c[0].length === 1 && s.lati[0].uccise === 1; })());
prova("ruba potenza", T(partita([[[], [["b5", 0]]], [[[k("S:ruba2>neForte"), 0]], []]])) === "3-3");
prova("laboratorio: due volte", T(partita([[[[k("S:+2>io"), 0]], []]], ["laboratorio", "rovine", "rovine"])) === "5-0");
prova("blackout: niente continui", T(partita([[[["b2", 0], [k("C:+3>altre"), 0]], []]], ["blackout", "rovine", "rovine"])) === "3-0");
prova("se il nemico ha giocato qui", T(partita([[[[k("S?neQui:+4>io"), 0]], [["b2", 0]]]])) === "5-2" && T(partita([[[[k("S?neQui:+4>io"), 0]], [["b2", 1]]]])) === "1-0");
prova("quinta carta rifiutata", partita([[[["b2", 0], ["b2", 0], ["b2", 0], ["b2", 0], ["b3", 0]], []]]).zone[0].c[0].length === 4);
prova("energia: non si spende più di quella che c'è", (() => { const s = ZM.crea({ dati: D, mazzi: [Array(12).fill("b2"), Array(12).fill("b2")], seme: 1 }); ZM.inizioTurno(s); ZM.risolvi(s, [s.lati[0].mano.map(q => ({ u: q.u, z: 0 })), []]); return s.zone[0].c[0].filter(q => !q.ped).length === 0; })());
prova("spostarsi: una volta sola", (() => { const s = partita([[[[k("P:mob & M:+2>io"), 0]], []]]); const u = s.zone[0].c[0][0].u; ZM.inizioTurno(s); ZM.risolvi(s, [[{ u, z: 1, sposta: true }], []]); ZM.inizioTurno(s); ZM.risolvi(s, [[{ u, z: 2, sposta: true }], []]); return s.zone[1].c[0].length === 1 && ZM.totale(s, 1, 0) === 3; })());
prova("scartata: entra in campo", (() => { const s = ZM.crea({ dati: D, mazzi: [Array(12).fill(k("X:campo+2")), Array(12).fill("b2")], seme: 3, campi: ["rovine", "rovine", "rovine"] }); ZM.inizioTurno(s); const q = s.lati[0].mano[0]; q.a = "S:scarta1"; ZM.risolvi(s, [[{ u: q.u, z: 0 }], []]); return ZM.tutte(s, 0).length === 2 && ZM.totali(s).reduce((a, x) => a + x[0], 0) === 4; })());
// catene, sconti per tema e ritorni (30 dic 2026)
prova("catena: una tua carta distrutta", (() => { const s = partita([[[[k("Od:+2>io", 3), 0], [k("", 1), 0]], []], [[[k("S:kill>mieDebole", 5), 0]], []]]); return ZM.totale(s, 0, 0) === 10; })());
prova("catena: non scatta per la carta stessa distrutta", (() => { const s = partita([[[[k("Od:+9>altre", 1), 0], ["b3", 0]], []], [[[k("S:kill>mieDebole", 5), 0]], []]]); return ZM.totale(s, 0, 0) === 8; })());
prova("catena: scarti una carta", (() => { const s = partita([[[[k("Os:+2>io", 1), 0]], []], [[[k("S:scarta1", 1), 1]], []]]); return ZM.totale(s, 0, 0) === 3 && s.lati[0].buttate.length === 1; })());
prova("catena: un'altra tua carta si sposta", (() => { const s = partita([[[[k("Om:+2>io", 1), 0], [k("P:mob", 1), 0]], []]]); const u = s.zone[0].c[0][1].u; ZM.inizioTurno(s); ZM.risolvi(s, [[{ u, z: 1, sposta: true }], []]); return ZM.totale(s, 0, 0) === 3 && ZM.totale(s, 1, 0) === 1; })());
prova("catena: una carta torna in mano", (() => { const s = partita([[[[k("Or:+2>io", 1), 1], ["b3", 0]], []], [[[k("S:torna>altre", 1), 0]], []]]); return ZM.totale(s, 1, 0) === 3; })());
prova("catena: metti una pedina", (() => { const s = partita([[[[k("Op:+1>io", 1), 0]], []], [[[k("S:tok2>altrove", 1), 0]], []]]); return ZM.totale(s, 0, 0) === 4; })());
prova("costa meno per ogni spostamento", (() => { const s = partita([[[[k("P:mob", 1), 0]], []]]), id = k("P:meno1*mosse", 9, 6), c = s.lati[0].mano[0]; c.a = D[id].a; c.c = 6; const u = s.zone[0].c[0][0].u; ZM.inizioTurno(s); const prima = ZM.costo(c); ZM.risolvi(s, [[{ u, z: 1, sposta: true }], []]); return prima === 6 && ZM.costo(c) === 5; })());
prova("rivivono le più forti distrutte", (() => { const s = partita([[[["b2", 0], ["b5", 0]], []], [[[k("S:kill>altre", 1), 0]], []], [[[k("S:riv1", 1), 0]], []]]); return s.lati[0].uccise === 2 && s.lati[0].tomba.length === 1 && ZM.totali(s).reduce((a, x) => a + x[0], 0) === 7; })());
prova("i Fine turno scattano una volta in più", T(partita([[[[k("F:+1>io", 1), 0]], []], [[[k("S:scattaF", 1), 0]], []]])) === "5-0");
prova("più forte con le Continuo", T(partita([[[[k("C:+0>io", 1), 0]], []], [[[k("C:+2>continuiTue", 1), 0]], []]])) === "4-0");
prova("sposta tutte le altre", (() => { const s = partita([[[["b2", 0], ["b3", 0]], []], [[[k("S:sp>altre", 1), 0]], []]]); return ZM.totale(s, 0, 0) === 1 && s.lati[0].mosse === 2; })());
prova("condizioni sulla partita", T(partita([[[["b2", 0], ["b3", 0]], []], [[[k("S:kill>altre", 1), 0]], []], [[[k("S?uccise2:+5>io", 1), 1]], []]]), 1) === "6-0");
prova("stesso seme, stessa partita", (() => { const g = () => { const ids = Object.keys(dati), s = ZM.crea({ dati, mazzi: [ids.slice(0, 12), ids.slice(40, 52)], seme: 9 }); let r = 3; const caso = () => (r = r * 16807 % 2147483647) / 2147483647; while (!s.fine) { ZM.inizioTurno(s); ZM.risolvi(s, [ZM.pensa(s, 0, 1, caso).mosse, ZM.pensa(s, 1, 1, caso).mosse]); } return JSON.stringify(ZM.foto(s)); }; return g() === g(); })());
// ---------- partite intere con carte a caso, raccontate come nel gioco ----------
const ids = Object.keys(dati), N = +process.argv[2] || 250, v = [0, 0, 0], usate = new Set();
for (let g = 0; g < N; g++) {
  const m = () => { const l = ids.slice(); for (let i = l.length; i-- > 1;) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l.slice(0, 12); };
  try {
    const s = ZM.crea({ dati, mazzi: [m(), m()], seme: Math.random() * 1e9 | 0 });
    while (!s.fine) { ZM.racconta(s, () => ZM.inizioTurno(s)); const mo = [0, 1].map(l => ZM.pensa(s, l, l ? 1 : 0).mosse), E = ZM.racconta(s, () => ZM.risolvi(s, mo)); for (const e of E) if (!e.f || e.f.z.some(z => z.c.some(l => l.length > 4)) || Object.values(e.f.p).some(q => !Number.isFinite(q.p))) throw new Error("evento sbagliato " + JSON.stringify(e).slice(0, 200)); if (s.lati.some(L => L.mano.length > ZM.MANO_MAX)) throw new Error("mano troppo piena"); const tutti = [...s.lati.flatMap(L => [...L.mano, ...L.mazzo]), ...s.zone.flatMap(z => z.c.flat())]; if (new Set(tutti.map(q => q.u)).size !== tutti.length) throw new Error("carta doppia"); s.lati.forEach(L => L.giocate.forEach(q => usate.add(q.a))); }
    v[s.fine.vincitore < 0 ? 2 : s.fine.vincitore]++;
  } catch (e) { no++; console.log("✗ partita", g, e.stack.split("\n").slice(0, 3).join(" ")); }
}
console.log(`Battaglia a zone: ${ok} controlli giusti, ${no} sbagliati · ${N} partite (${v.join(", ")}) · ${usate.size} abilità diverse viste in gioco`); process.exit(no ? 1 : 0);
