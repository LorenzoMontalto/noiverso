// Quanto vince ogni serie (dic 2026). Squadra = 3 leggendarie + 2 epiche della serie, tutte al livello 30 con la lode,
// contro squadre a caso di 3 leggendarie + 2 epiche. Uso: node controlli/sinergia.js [partite] [serie,serie] [v2,v3,v5]
// Esempio: node controlli/sinergia.js 300 minecraft          → percentuale di vittorie di Minecraft (obiettivo: circa 65%)
//          SV=minecraft node controlli/sinergia.js 300 minecraft 5,9,14   → prova altri valori della sinergia senza toccare motore.js
//          ZERO=minecraft node controlli/sinergia.js 300 minecraft        → la stessa serie senza sinergia (per confronto)
const fs = require("fs"), vm = require("vm"), D = require("path").join(__dirname, "..", "sorgente");
const ctx = { console, Math, JSON, Object, Array, Date, require, process }; vm.createContext(ctx);
for (const f of ["carte", "motore"]) vm.runInContext(fs.readFileSync(`${D}/${f}.js`, "utf8").replace(/^const /gm, "var ").replace(/^class (\w+)/gm, "var $1 = class $1"), ctx);
const on = fs.readFileSync(`${D}/online.js`, "utf8"); vm.runInContext(on.slice(0, on.indexOf("const Online")).replace(/^const /gm, "var "), ctx);
ctx.N = +process.argv[2] || 300; ctx.SOLO = process.argv[3] || ""; ctx.V = process.argv[4] ? process.argv[4].split(",").map(Number) : null;
vm.runInContext(`
if (process.env.ZERO) for (const k of process.env.ZERO.split(",")) { SINERGIE[k].v2 = SINERGIE[k].v3 = SINERGIE[k].v5 = 0; }
const SV = process.env.SV || "pirati"; if (V && SINERGIE[SV]) { SINERGIE[SV].v2 = V[0]; SINERGIE[SV].v3 = V[1]; SINERGIE[SV].v5 = V[2]; }
let x = 4242; const rng = () => (x = (x * 16807) % 2147483647) / 2147483647;
const buone = CARTE.filter(c => !SERIE[c.serie].jolly);
const VAL = { comune: 0, rara: 1, epica: 2, leggendaria: 3 };
const pesca = (r, escl) => { const p = buone.filter(c => c.rarita === r && !escl.includes(c.id)); return p[Math.floor(rng() * p.length)].id; };
const serie = Object.keys(SERIE).filter(s => !SERIE[s].jolly && (!SOLO || SOLO.split(",").includes(s)));
const out = [];
for (const s of serie) {
  // squadra della serie: le 5 migliori (3 leggendarie + 2 epiche a caso tra le epiche), come un giocatore normale
  let v = 0;
  for (let k = 0; k < N; k++) {
    const leg = buone.filter(c => c.serie === s && c.rarita === "leggendaria").map(c => c.id);
    const ep = buone.filter(c => c.serie === s && c.rarita === "epica").map(c => c.id).sort(() => rng() - .5);
    const mia = leg.slice(0, 3).concat(ep).slice(0, 5).map(id => ({ id, liv: 30, lode: true }));
    const loro = []; for (const r of ["leggendaria", "leggendaria", "leggendaria", "epica", "epica"]) loro.push(pesca(r, loro));
    const B = new Battaglia(mia, loro.map(id => ({ id, liv: 30, lode: true })), "A", "B", mulberry32(Math.floor(rng() * 2 ** 31)));
    B.rngIA = rng;
    let g = 0;
    while (B.vincitore < 0 && g++ < 300) { for (const l of [0, 1]) if (B.serveSostituzione(l)) B.sostituisci(l, B.scegliSostituto(l)); if (B.vincitore >= 0) break; B.risolviTurno(B.scegliAzione(0, .85), B.scegliAzione(1, .85)); }
    if (B.vincitore === 0) v++;
  }
  out.push([s, Math.round(v / N * 100)]);
}
out.sort((a, b) => b[1] - a[1]); console.log(out.map(x => x.join(" ")).join("\\n"));
`, ctx);
