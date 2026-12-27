// Noidoku: 60 livelli a caso devono avere una sola soluzione, risolvibile ragionando, e i punti devono tornare con gli esempi del server
const { Motore: M } = require("../sorgente/noidoku/motore.js"), { Fabbrica: F } = require("../sorgente/noidoku/fabbrica.js");
let guai = 0; const no = t => { guai++; console.log("NO  ", t); };
for (let k = 0; k < 60; k++) { const L = 1 + k * 3, s = M.leggi(M.scrivi(F.infinito(L, "controllo|1"))); if (M.soluzioni(s.n, s.z, 2).length !== 1) no(`livello ${L}: soluzioni diverse da una`); if (!M.risolvi(s)) no(`livello ${L}: non si risolve ragionando`); }
for (const [r, p] of [[{ L: 1, err: 0, tent: 1, t: 10, corvo: 0, diavolo: 0 }, 990], [{ L: 12, err: 1, tent: 1, t: 80, corvo: 0, diavolo: 0 }, 968], [{ L: 80, err: 0, tent: 1, t: 70, corvo: 0, diavolo: 0 }, 6300]]) if (F.punti(r) !== p) no(`punti livello ${r.L}: ${F.punti(r)} invece di ${p}`);
console.log(guai ? "Noidoku: " + guai + " problemi" : "OK   Noidoku: 60 livelli e punti a posto"); process.exit(guai ? 1 : 0);
