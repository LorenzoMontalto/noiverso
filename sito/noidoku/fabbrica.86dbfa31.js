/* Fabbrica degli schemi: gira nel telefono (in un lavoratore a parte, cosi' il gioco non si blocca) e sul computer */
(function (fuori) {
const M = fuori.Motore || require("./motore.js").Motore;
let seme = 1; const cas = () => { seme |= 0; seme = seme + 0x6D2B79F5 | 0; let t = Math.imul(seme ^ seme >>> 15, 1 | seme); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const int = k => cas() * k | 0, mescola = a => { for (let i = a.length; i > 1;) { const j = int(i--); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function posti(n) { const s = []; const vai = r => { if (r === n) return true; for (const c of mescola([...Array(n).keys()])) if (!s.slice(0, r).includes(c) && (!r || Math.abs(s[r - 1] - c) > 1)) { s[r] = c; if (vai(r + 1)) return true; } s.length = r; return false; }; vai(0); return s; }
const lati = (n, i) => { const r = i / n | 0, c = i % n, a = []; r && a.push(i - n); r < n - 1 && a.push(i + n); c && a.push(i - 1); c < n - 1 && a.push(i + 1); return a; };
function unita(n, z, k, senza) { const q = z.map((v, i) => v === k && i !== senza ? i : -1).filter(i => i >= 0); if (!q.length) return false; const v = new Set([q[0]]), p = [q[0]]; while (p.length) for (const j of lati(n, p.pop())) if (z[j] === k && j !== senza && !v.has(j)) { v.add(j); p.push(j); } return v.size === q.length; }
function schema(n, muri) {
  const s = posti(n), z = Array(n * n).fill(-2), semi = s.map((c, r) => r * n + c); semi.forEach((i, k) => z[i] = k);
  if (muri) for (const i of mescola([...z.keys()].filter(i => z[i] === -2)).slice(0, muri)) z[i] = -1;
  const forza = semi.map(() => .15 + cas() * cas() * 2.2); let lib = z.filter(v => v === -2).length, giri = 0;
  while (lib && giri++ < 6000) { let t = cas() * forza.reduce((a, b) => a + b), k = 0; while ((t -= forza[k]) > 0 && k < n - 1) k++; const b = []; z.forEach((v, i) => { if (v === k) for (const j of lati(n, i)) if (z[j] === -2) b.push(j); }); if (!b.length) { forza[k] *= .2; continue; } z[b[int(b.length)]] = k; lib--; }
  z.forEach((v, i) => { if (v === -2) z[i] = -1; }); if (!muri && z.includes(-1)) return null;
  for (let g = 0; g < 260; g++) {        // se c'e' una seconda soluzione, sposta un confine per eliminarla
    const t = M.soluzioni(n, z, 2); if (t.length === 1) return { n, z, s };
    const altra = t.find(x => x.some((c, r) => c !== s[r])); if (!altra) return null;
    const cand = mescola(altra.map((c, r) => r * n + c).filter((i, r) => altra[r] !== s[r])); let ok = false;
    for (const i of cand) { const k = z[i]; if (!unita(n, z, k, i)) continue; const v = mescola([...new Set(lati(n, i).map(j => z[j]).filter(x => x >= 0 && x !== k))]); if (!v.length) continue; z[i] = v[0]; ok = true; break; }
    if (!ok) return null;
  }
  return null;
}
function uno(n, { min = 0, max = 1e9, tetto = 99, muri = 0, buio = 0, prove = 4000 } = {}) {
  let migliore = null;
  for (let t = 0; t < prove; t++) {
    const sc = schema(n, muri); if (!sc) continue; const g = {}; sc.z.forEach(k => g[k] = (g[k] || 0) + 1);
    const singole = Object.entries(g).filter(([k, v]) => +k >= 0 && v === 1).length; if (singole > (n < 7 ? 1 : 0)) continue; if (Math.max(...Object.entries(g).filter(([k]) => +k >= 0).map(([, v]) => v)) > n * n * .42) continue;
    const r = M.risolvi(sc); if (!r || r.max > tetto) continue;
    if (buio) { sc.buio = []; for (const c of mescola(sc.z.map((v, i) => i).filter(i => sc.z[i] >= 0))) { if (sc.buio.length >= buio) break; sc.buio.push(c); const q = M.risolvi(sc); if (!q || q.max > tetto) sc.buio.pop(); } if (sc.buio.length < buio * .8) continue; }
    const p = M.risolvi(sc).peso; const d = p < min ? min - p : p > max ? p - max : 0; sc.peso = p; if (!migliore || d < migliore.d) migliore = { d, sc }; if (!d) break;
  }
  return migliore && migliore.sc;
}

/* ---- livelli infiniti: grandezza, regola speciale, punti ---- */
const lato = L => L <= 2 ? 5 : L <= 6 ? 6 : L <= 14 ? 7 : L <= 29 ? 8 : L % 5 === 1 ? 8 : 9;
const SP = ["muri", "buio", "tempo", "vita"], speciale = L => L % 10 === 0 ? SP[(L / 10 - 1) % 4] : L >= 25 && L % 10 === 5 ? SP[((L - 5) / 10 + 2) % 4] : "";
const TEMPI = { 5: [12, 50], 6: [18, 80], 7: [35, 150], 8: [55, 240], 9: [80, 360] };     // sotto il primo x3, sopra il secondo x1
const base = L => 100 + 10 * Math.min(L, 60), perTempo = (n, t) => { const [a, b] = TEMPI[n]; return Math.round((t <= a ? 3 : t >= b ? 1 : 3 - 2 * (t - a) / (b - a)) * 10) / 10; };
const perVite = (err, tent) => Math.max(1, 3 - err - (tent - 1)), perAiuti = (corvo, diavolo) => Math.max(20, 100 - 20 * corvo - 40 * diavolo);
const punti = r => Math.round(base(r.L) * perVite(r.err, r.tent) * Math.round(perTempo(lato(r.L), r.t) * 10) * perAiuti(r.corvo, r.diavolo) / 1000);
function infinito(L, chi) {
  seme = 7; for (const c of `${chi}|${L}`) seme = Math.imul(seme ^ c.charCodeAt(0), 16777619) >>> 0; cas(); cas();
  const n = lato(L), s = speciale(L), inizio = { 5: 1, 6: 3, 7: 7, 8: 15, 9: 30 }[n], fine = { 5: 2, 6: 6, 7: 14, 8: 29, 9: 90 }[n], q = Math.min(1, (L - inizio) / Math.max(1, fine - inizio)), B = { 5: 8, 6: 15, 7: 25, 8: 35, 9: 46 }[n];
  const d = B * (.8 + .5 * q) * (L > 20 && L % 5 === 4 ? 1.2 : 1) * (s === "buio" ? .8 : 1);
  let sc = null; for (let k = 0; !sc; k++) sc = uno(n, { min: d * .85, max: d * 1.25, tetto: n < 7 ? 6 : L < 12 ? 7 : 12, muri: s === "muri" ? n + 1 : 0, buio: s === "buio" ? Math.max(4, Math.round(n * n * (.34 - .04 * k))) : 0, prove: 150 });
  return { ...sc, speciale: s };
}
fuori.Fabbrica = { uno, schema, infinito, lato, speciale, base, perTempo, perVite, perAiuti, punti, TEMPI, seme: v => { seme = v; } };
if (typeof document === "undefined" && typeof importScripts === "function") onmessage = e => { const { id, L, chi } = e.data; try { postMessage({ id, testo: M.scrivi(infinito(L, chi)) }); } catch (x) { postMessage({ id, errore: String(x) }); } };
})(typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : module.exports);
