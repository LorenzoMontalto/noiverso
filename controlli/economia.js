// Conto dell'economia delle monete (dic 2026). Uso: node controlli/economia.js [simulazioni]
// 1) quanto costa trovare TUTTE le carte e portarle al 30 comprando Bustine da 100 (i doppioni al 30 restituiscono
//    MONETE_DOPPIONE_30 e frammenti: ogni 20 frammenti diventano 1 potenziatore universale per la carta più indietro);
// 2) quanto entra in un giorno a un giocatore che gioca un'ora, e quanto una volta sola (storia, Leggenda, scrigni);
// 3) quanti giorni servono per avere tutta la collezione al massimo, e quanto restituisce una bustina con tutte le carte al 30.
const fs = require("fs"), vm = require("vm"), DIR = require("path").join(__dirname, "..", "sorgente");
const ctx = { console, Math, JSON, Object, Array, Date }; vm.createContext(ctx);
for (const f of ["carte", "storia"]) vm.runInContext(fs.readFileSync(`${DIR}/${f}.js`, "utf8").replace(/^const /gm, "var ").replace(/^let /gm, "var ").replace(/^class (\w+)/gm, "var $1 = class $1"), ctx);
const { CARTE, RARITA: R, POT_DOPPIONE: POT, MONETE_DOPPIONE_30: M30, PIU_MONETE, STORIA } = ctx;
const RAR = ["comune", "rara", "epica", "leggendaria"], FR = { comune: 2, rara: 4, epica: 10, leggendaria: 25 };
let monLiv = 0, potLiv = 0; for (let L = 1; L < ctx.LIVELLO_MAX; L++) { monLiv += ctx.monetePerLivello(L); potLiv += ctx.potPerLivello(L); }
const carte = CARTE.filter(c => RAR.includes(c.rarita));
const pesca = campo => { const tot = RAR.reduce((s, r) => s + R[r][campo], 0); let x = Math.random() * tot; for (const r of RAR) { x -= R[r][campo]; if (x < 0) return r; } return "comune"; };
function sim() {
  const st = {}; for (const c of carte) st[c.id] = { ha: false, pot: 0 };
  let n = 0, fr = 0, rimborso = 0, manc = carte.length;
  const ok = id => st[id].ha && st[id].pot >= potLiv;
  const prendi = r => { const p = carte.filter(c => c.rarita === r), c = p[Math.floor(Math.random() * p.length)], s = st[c.id], era = ok(c.id);
    if (!s.ha) s.ha = true; else if (s.pot >= potLiv) { fr += FR[c.rarita]; rimborso += M30[c.rarita]; } else s.pot += POT[c.rarita];
    if (!era && ok(c.id)) manc--; };
  while (manc > 0 && n < 100000) {
    n++; for (let i = 0; i < 3; i++) prendi(pesca("peso")); prendi(pesca("peso4"));
    while (fr >= 20) { const c = carte.filter(c => st[c.id].ha && st[c.id].pot < potLiv).sort((a, b) => st[a.id].pot - st[b.id].pot)[0]; if (!c) break; fr -= 20; st[c.id].pot++; if (ok(c.id)) manc--; }
  }
  return { n, netto: n * 100 - rimborso };
}
const N = +process.argv[2] || 2, prove = Array.from({ length: N }, sim);
const bustine = Math.round(prove.reduce((a, p) => a + p.n, 0) / N), nettoBustine = Math.round(prove.reduce((a, p) => a + p.netto, 0) / N);
const costo = nettoBustine + carte.length * monLiv;
// una volta sola (valori base, prima di PIU_MONETE)
let unaVolta = 0; STORIA.forEach((cap, k) => { cap.tappe.forEach((t, i) => { const g = k * 6 + i; unaVolta += (t.moneteBase || t.monete) + Math.round((100 + 2 * g) / 10) * 10 * (t.boss ? 2 : 1); }); unaVolta += (100 + 50 * k) + (200 + 40 * k) + (400 + 40 * k); });
// un giorno con un'ora di gioco (valori base): accessi (media dei 7 giorni), 3 missioni, settimanali, sfida del giorno, boss del giorno,
// 15 vittorie a livello Boss e (dic 2026) i minigiochi con tutti i premi presi e risultati medi (circa 500, vedi minigiochi.js)
const giornoBase = (100 + 150 + 200) / 7 + 3 * 92.5 + 1.5 * 300 / 7 + 150 + 600 + 15 * 120 + 500;
const bustineRegalate = (100 + 150 + 450 + 300) / 7 + 100 + (300 + 450 + 300) / 7 + 900;   // accessi, bonus missioni, settimanali, boss del giorno (in monete)
const resa = 3 * RAR.reduce((s, r) => s + R[r].peso / 100 * M30[r], 0) + RAR.reduce((s, r) => s + R[r].peso4 / 100 * M30[r], 0);
console.log(`Carte: ${carte.length} · per portarne una dal 1 al 30: ${monLiv} monete e ${potLiv} potenziatori`);
console.log(`Bustine da 100 per trovarle tutte e avere i potenziatori: ${bustine} · spesa netta ${nettoBustine.toLocaleString("it-IT")} · costo totale ${costo.toLocaleString("it-IT")}`);
console.log(`Con PIU_MONETE = ${PIU_MONETE}: ${Math.round(giornoBase * PIU_MONETE)} monete al giorno + ${Math.round(bustineRegalate)} di bustine regalate · una volta sola ${Math.round(unaVolta * PIU_MONETE).toLocaleString("it-IT")}`);
console.log(`Giorni (un'ora al giorno) per avere tutta la collezione al massimo: ${Math.round((costo - unaVolta * PIU_MONETE) / (giornoBase * PIU_MONETE + bustineRegalate))}`);
// ascese: ogni comune, rara ed epica portata fino a leggendaria (comune 1.000 + 2.000 + 4.000, rara 2.000 + 4.000, epica 4.000)
const A = ctx.ASCESA_MONETE, ascese = carte.reduce((s, c) => s + ({ comune: A.comune + A.rara + A.epica, rara: A.rara + A.epica, epica: A.epica }[c.rarita] || 0), 0);
const giorni = (f, tot) => Math.round((tot - unaVolta * f) / (giornoBase * f + bustineRegalate));
console.log(`Ascese di tutte le carte fino a leggendaria: ${ascese.toLocaleString("it-IT")} · costo con le ascese ${(costo + ascese).toLocaleString("it-IT")}`);
console.log(`Giorni con le ascese (un'ora al giorno): ${giorni(PIU_MONETE, costo + ascese)}`);
console.log(`Una bustina con tutte le carte al 30 restituisce in media ${resa.toFixed(1)} monete (Bustina 100, di serie 150)`);
