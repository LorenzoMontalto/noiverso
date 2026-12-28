// Costruisce i mazzi di prova: parte dalle carte a tema e cambia una carta alla volta, tenendo i cambi che fanno vincere di più.
//   node strumenti/mazzi.js <parte 0|1> → /tmp/mazzi<parte>.json     node strumenti/mazzi.js unisci → strumenti/mazzi.json
const fs = require("fs"), vm = require("vm"), ZM = require("../sorgente/zone-motore.js"), { ZONE_CARTE, ZONE_VALORI } = require("../sorgente/zone-carte.js");
const c = { console }; c.globalThis = c; vm.createContext(c); vm.runInContext(fs.readFileSync(__dirname + "/../sorgente/carte.js", "utf8").replace(/if \(typeof module[^]*$/, "") + "\n;globalThis.X={CARTE};", c);
const CARTE = c.X.CARTE, dati = {}, ser = {}; for (const x of CARTE) { const z = ZONE_CARTE[x.id]; dati[x.id] = { c: z[0], p: z[1], a: z[2], t: x.stile, s: x.serie }; } const ha = (id, re) => re.test(dati[id].a);
const M = [
  { id: "sacrificio", nome: "Sacrificio", s: ["demoni", "norrena", "creature", "apocalisse"], re: /mieDebole & |D:|mieUccise|morta/, come: "Distruggi le tue stesse carte: alcune rinascono, altre diventano più forti a ogni caduto." },
  { id: "movimento", nome: "In movimento", s: ["circo", "cars", "starwars"], re: /mob|M:|mosse|mosso|sp>altra|sp>io/, come: "Le carte cambiano zona dopo essere state giocate: il nemico non sa mai dove finirai." },
  { id: "continui", nome: "Muro di Continui", s: ["dei", "cyborg", "eroi", "folklore"], re: /C:/, come: "Carte che valgono finché restano in campo, protette da chi non le fa indebolire." },
  { id: "scoperta", nome: "Sorprese", s: ["maghi", "elementi", "eroi", "nueve"], re: /S:|S\?/, come: "Tutto succede quando le carte si girano. Con chi raddoppia gli «Alla scoperta» diventa esplosivo." },
  { id: "pedine", nome: "Invasione", s: ["paesi", "minecraft", "spongebob", "alieni"], re: /tok|pedine/, come: "Riempi le zone di pedine e poi rinforzale tutte insieme." },
  { id: "scarto", nome: "Butta via", s: ["sogni", "inutili", "pirati"], re: /scart|X:/, come: "Scarta le carte giuste: entrano in campo gratis o fanno danni dalla mano." },
  { id: "pazienza", nome: "Pazienza", s: ["winx", "arte", "carte"], re: /A:|mano/, come: "Le carte migliorano mentre aspettano in mano. Conta scegliere quando giocarle." },
  { id: "crescita", nome: "Crescita", s: ["db", "ninjago", "arcade"], re: /F:|F\?|G:|Go:/, come: "Giocate presto, salgono di potenza a ogni turno. Lente all'inizio, enormi alla fine." },
  { id: "bis", nome: "Il bis", s: ["commedia", "mestieri", "natale"], re: /torna|sc\d>|rientr|en\+/, come: "Riprendi le carte in mano, giocale scontate e fai scattare due volte le abilità." },
  { id: "lusso", nome: "Pezzi grossi", s: ["brand", "mestieri", "natale"], re: /sc\d>|en\+|caro/, come: "Accumuli energia e sconti per calare carte enormi prima del tempo." },
  { id: "solitari", nome: "Uno contro tutti", s: ["giappone", "farwest", "nueve"], re: /solo|altroveSole|neQui/, come: "Una carta sola per zona, giocata dove pensi che stia per giocare il nemico." },
];
if (process.argv[2] === "unisci") { const l = [...JSON.parse(fs.readFileSync("/tmp/mazzi0.json")), ...JSON.parse(fs.readFileSync("/tmp/mazzi1.json"))].sort((a, b) => M.findIndex(m => m.id === a.id) - M.findIndex(m => m.id === b.id)); fs.writeFileSync(__dirname + "/mazzi.json", JSON.stringify(l.map(({ id, nome, come, carte }) => ({ id, nome, come, carte })))); console.log(l.map(m => m.nome + " " + (m.v * 100).toFixed(0) + "%").join(" · ")); process.exit(); }
let r = 77 + +process.argv[2]; const caso = () => { r = (r + 0x6D2B79F5) | 0; let t = Math.imul(r ^ r >>> 15, 1 | r); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const gruppo = m => { const n = {}; m.forEach(x => n[dati[x].s] = (n[dati[x].s] || 0) + 1); return m.map(x => n[dati[x].s] >= 4 ? 1 : 0); };
const CUR = [0, 2, 3, 3, 2, 1, 1], curvaOk = m => { const n = [0, 0, 0, 0, 0, 0, 0]; m.forEach(x => n[dati[x].c]++); return n[1] + n[2] >= 4 && n[1] <= 3 && n[5] + n[6] <= 3 && n[4] + n[5] + n[6] >= 2 && n[6] <= 2; };
const inizio = m => { const pool = CARTE.map(x => x.id).filter(x => m.s.includes(dati[x].s) && ha(x, m.re) || m.s[0] === dati[x].s), o = [], n = [0, 0, 0, 0, 0, 0, 0]; for (const x of pool.slice().sort((a, b) => (m.s[0] === dati[b].s) - (m.s[0] === dati[a].s) || ZONE_VALORI[b] - ZONE_VALORI[a])) if (n[dati[x].c] < CUR[dati[x].c] && o.length < 12) { n[dati[x].c]++; o.push(x); } while (o.length < 12) { const x = pool[Math.floor(caso() * pool.length)]; if (!o.includes(x)) o.push(x); } return { pool, o }; };
const tutti = M.map(m => ({ m, ...inizio(m) })), nemici = tutti.map(t => t.o);
function vale(m, n, seme, liv = 1) { let v = 0; for (let g = 0; g < n; g++) { const ne = nemici[g % nemici.length], l = g % 2, mz = l ? [ne, m] : [m, ne], s = ZM.crea({ dati, mazzi: mz, bonus: mz.map(gruppo), seme: seme * 1000 + g }); while (!s.fine) { ZM.inizioTurno(s); ZM.risolvi(s, [ZM.pensa(s, 0, liv, caso).mosse, ZM.pensa(s, 1, liv, caso).mosse]); } v += s.fine.vincitore === l ? 1 : s.fine.vincitore < 0 ? .5 : 0; } return v / n; }
const out = []; for (const t of tutti.filter((_, i) => i % 2 === +process.argv[2])) {
  let m = t.o, v = vale(m, 132, 5); const v0 = v; for (let k = 0; k < 26; k++) { const n = m.slice(), q = caso() < .4 ? 2 : 1; for (let j = 0; j < q; j++) { const i = Math.floor(caso() * 12), libere = t.pool.filter(x => !n.includes(x) && Math.abs(dati[x].c - dati[n[i]].c) <= 1); if (libere.length) n[i] = libere[Math.floor(caso() * libere.length)]; } if (!curvaOk(n)) continue; const w = vale(n, 132, 5); if (w > v) { v = w; m = n; } }
  const f = vale(m, 220, 99); console.error(t.m.nome, v0.toFixed(2), "→", v.toFixed(2), "· controllo", f.toFixed(2)); out.push({ ...t.m, carte: m, v: f });
}
fs.writeFileSync(`/tmp/mazzi${process.argv[2]}.json`, JSON.stringify(out));
