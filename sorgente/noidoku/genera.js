/* Crea gli schemi (si lancia sul computer, non nel gioco): node genera.js */
const { Motore: M } = require("./motore.js"), { Fabbrica } = require("./fabbrica.js"), { uno } = Fabbrica, fs = require("fs");
Fabbrica.seme(20261227);
if (require.main === module) {
  // nove quartieri da dieci livelli. speciale: muri, buio, tempo, vita
  const Q = [ // lato dei dieci livelli, regola speciale del 5 e del 10
    ["555566666" + "6", { 4: "muri", 9: "muri" }], ["6666677777".slice(0, 10), { 4: "vita", 9: "muri" }], ["6777777777", { 4: "muri", 9: "tempo" }],
    ["7777777788", { 4: "tempo", 9: "vita" }], ["7777788888", { 4: "buio", 9: "buio" }], ["8888888888", { 4: "buio", 9: "tempo" }],
    ["8888888899", { 4: "muri", 9: "vita" }], ["8888999999", { 4: "tempo", 9: "tempo" }], ["8999999999", { 4: "buio", 9: "buio" }]];
  const ST = [], base = { 5: 8, 6: 14, 7: 22, 8: 32, 9: 42 };
  Q.forEach(([l, sp], q) => { const g = []; [...l].forEach((n, i) => { n = +n; const s = sp[i]; const d = base[n] * (.75 + .07 * i + .05 * q); const sc = uno(n, { min: d * .8, max: d * 1.25, tetto: n < 7 ? (q ? 6 : 4) : q < 4 ? 7 : 12, muri: s === "muri" ? n + 1 : 0, buio: s === "buio" ? Math.round(n * n * (i === 9 ? .42 : .26)) : 0, prove: 3000 }); g.push([M.scrivi(sc), s || "", sc.peso]); }); g.slice(); ST.push(g); console.log("quartiere", q + 1, g.map(x => x[2]).join(" ")); });
  const GI = []; for (let k = 0; k < 420; k++) { const n = [7, 8, 8, 8, 9, 9, 9][k % 7]; const d = base[n] * [.8, .8, 1, 1.2, 1, 1.2, 1.5][k % 7]; GI.push(M.scrivi(uno(n, { min: d * .75, max: d * 1.3, tetto: 12, prove: 400 }))); } console.log("giorni", GI.length);
  const LI = {}; for (const n of [5, 6, 7, 8, 9]) { LI[n] = []; for (let k = 0; k < 60; k++) LI[n].push(M.scrivi(uno(n, { min: base[n] * .6, max: base[n] * 1.6, tetto: n < 7 ? 6 : 12, prove: 600 }))); } console.log("liberi fatti");
  fs.writeFileSync("livelli.js", "/* Schemi di Noidoku, creati da genera.js (non modificare a mano) */\nwindow.LIVELLI = " + JSON.stringify({ storia: ST.map(g => g.map(x => x.slice(0, 2))), giorni: GI, liberi: LI }).replace(/\],\[/g, "],\n[").replace(/","(\d\|)/g, '",\n"$1') + ";\n");
}
