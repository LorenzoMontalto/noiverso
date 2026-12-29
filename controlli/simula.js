// Controllo automatico (gira su GitHub prima di ogni pubblicazione): 400 partite dal vivo simulate su due «telefoni».
// Ognuno tiene la sua copia del tavolo, vista dal proprio lato; ricevono le stesse mosse e a ogni turno devono avere lo stesso
// identico tavolo (carte, energia, potenze, chi gira per primo). Se anche una sola partita diverge, il sito non si pubblica.
const ZM = require("../sorgente/zone-motore.js"), { ZONE_CARTE } = require("../sorgente/zone-carte.js");
const T = ["FOR", "DIF", "VEL"], dati = {}, N = +process.argv[2] || 400;
Object.keys(ZONE_CARTE).forEach((k, i) => { const z = ZONE_CARTE[k]; dati[k] = { c: z[0], p: z[1], a: z[2], t: T[i % 3] }; });
const ids = Object.keys(dati), mazzo = () => { const l = ids.slice(), o = []; while (o.length < 12) o.push(l.splice(Math.floor(Math.random() * l.length), 1)[0]); return o; };
const firma = (s, giro) => { const L = l => giro ? 1 - l : l; return JSON.stringify([s.turno, L(s.primo), s.rng, [0, 1].map(l => { const q = s.lati[L(l)]; return [s.en[L(l)], q.mano.map(c => [c.u, c.m, c.sc]), q.mazzo.map(c => c.u)]; }), s.zone.map(z => [z.id, [0, 1].map(l => z.c[L(l)].map(c => [c.u, ZM.pot(c), c.vis]))])]); };
let diverse = 0; const vinte = [0, 0, 0];
for (let g = 0; g < N; g++) {
  const A = mazzo(), B = mazzo(), seme = Math.floor(Math.random() * 2 ** 31), a = ZM.crea({ dati, mazzi: [A, B], seme }), b = ZM.crea({ dati, mazzi: [B, A], seme, ordine: [1, 0] });
  while (!a.fine) {
    ZM.inizioTurno(a); ZM.inizioTurno(b);
    const m0 = ZM.pensa(a, 0, 0).mosse, m1 = ZM.pensa(a, 1, 0).mosse;
    ZM.risolvi(a, [m0, m1]); ZM.risolvi(b, [m1, m0]);
    if (firma(a) !== firma(b, 1)) { diverse++; console.log("tavoli diversi: partita", g, "turno", a.turno, "seme", seme); break; }
  }
  if (a.fine) vinte[a.fine.vincitore < 0 ? 2 : a.fine.vincitore]++;
}
console.log(`${N} partite, ${diverse} con tavoli diversi · vinte ${vinte[0]} / ${vinte[1]}, pari ${vinte[2]}`);
if (diverse) process.exit(1);
