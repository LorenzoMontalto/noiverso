// Varianti dell'Ascesa: ogni abilità nuova deve essere valida e nessuna variante deve far vincere (o perdere) troppo.
// Stesso mazzo contro se stesso: da una parte 4 carte con la variante, dall'altra le originali. Vicino a 50% = equilibrata.
// Uso: node controlli/varianti.js [partite, per misurare] [variante]
const ZM = require("../sorgente/zone-motore.js"), { ZONE_CARTE, ZONE_MAZZI } = require("../sorgente/zone-carte.js"), { VARIANTI, Varianti } = require("../sorgente/varianti.js");
const T = ["FOR", "DIF", "VEL"], dati = {}, N = +process.argv[2] || 0; let guai = 0;
Object.keys(ZONE_CARTE).forEach((k, i) => { const z = ZONE_CARTE[k]; dati[k] = { c: z[0], p: z[1], a: z[2], t: T[i % 3] }; });
for (const id in dati) for (const k in VARIANTI) { const v = Varianti.applica(dati[id], k); if (!v) continue; try { ZM.testo(v.a); if (v.c < 1 || v.c > 6 || !Number.isInteger(v.p)) throw new Error("numeri"); } catch (e) { guai++; console.log("NO", id, k, e.message); } }
for (const id in dati) if (!Varianti.possibili(dati[id], 1).length) { guai++; console.log("NO", id, "non ha nessuna variante al primo passo"); }
const caso = l => l[Math.floor(Math.random() * l.length)];
if (N) for (const k of process.argv[3] ? [process.argv[3]] : Object.keys(VARIANTI)) {
  let v = 0, tot = 0; for (let g = 0; g < N; g++) {
    const m = caso(ZONE_MAZZI).carte.slice(), l = m.filter(i => VARIANTI[k].va(dati[i])).sort(() => Math.random() - .5).slice(0, 4), var0 = {}; if (l.length < 3) continue; for (const i of l) var0[i] = Varianti.applica(dati[i], k); const lato = g % 2;
    const s = ZM.crea({ dati, mazzi: [m, m], seme: Math.floor(Math.random() * 2 ** 31), varianti: lato ? [null, var0] : [var0, null] });
    while (!s.fine) { ZM.inizioTurno(s); ZM.risolvi(s, [ZM.pensa(s, 0, 2).mosse, ZM.pensa(s, 1, 2).mosse]); }
    tot++; v += s.fine.vincitore === lato ? 1 : s.fine.vincitore < 0 ? .5 : 0;
  }
  console.log(k.padEnd(10), (v / tot * 100).toFixed(1) + "%", "su", tot);
}
console.log(guai ? `Varianti: ${guai} problemi` : "OK   Varianti: abilità e numeri a posto"); process.exit(guai ? 1 : 0);
