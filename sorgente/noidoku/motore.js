/* Motore di Noidoku: regole, risolutore "umano" (serve per gli aiuti) e ricerca delle soluzioni.
   Schema = { n, z: [zona di ogni casella, -1 = muro], s: [colonna giusta per ogni riga], buio: [caselle senza colore] } */
(function (fuori) {
  const vicine = (n, a, b) => Math.abs((a / n | 0) - (b / n | 0)) <= 1 && Math.abs(a % n - b % n) <= 1;
  const vede = (n, z, a, b) => a !== b && ((a / n | 0) === (b / n | 0) || a % n === b % n || (z[a] >= 0 && z[a] === z[b]) || vicine(n, a, b));

  /* conta le soluzioni, si ferma a `max` */
  function soluzioni(n, z, max) {
    const tr = [], usC = Array(n).fill(false), usZ = Array(n).fill(false), s = [];
    (function vai(r) {
      if (tr.length >= max) return;
      if (r === n) { tr.push(s.slice()); return; }
      for (let c = 0; c < n; c++) {
        const k = z[r * n + c];
        if (k < 0 || usC[c] || usZ[k] || (r && Math.abs(s[r - 1] - c) < 2)) continue;
        usC[c] = usZ[k] = true; s[r] = c; vai(r + 1); usC[c] = usZ[k] = false;
      }
    })(0);
    return tr;
  }

  /* caselle buie ancora spente: si accendono quando metti qualcuno nella stessa riga, colonna o accanto */
  function spente(sc, messi) {
    const b = new Set(sc.buio || []);
    for (const m of messi) for (const c of [...b]) if (c === m || (c / sc.n | 0) === (m / sc.n | 0) || c % sc.n === m % sc.n || vicine(sc.n, c, m)) b.delete(c);
    return b;
  }

  /* insiemi di k elementi */
  function* scelte(a, k, da = 0, p = []) { if (p.length === k) { yield p.slice(); return; } for (let i = da; i < a.length; i++) { p.push(a[i]); yield* scelte(a, k, i + 1, p); p.pop(); } }

  /* un passo di ragionamento. vive: caselle ancora possibili (Set), messi: caselle gia' occupate.
     Torna { metti } oppure { togli:[...] } con tipo, zone, linee e celle da evidenziare */
  function passo(sc, vive, messi) {
    const { n, z } = sc, buie = spente(sc, messi), noto = c => !buie.has(c);
    const rFatte = new Set(messi.map(m => m / n | 0)), cFatte = new Set(messi.map(m => m % n)), zFatte = new Set(messi.map(m => z[m]));
    const V = [...vive], R = [], C = [], Z = [];
    for (let i = 0; i < n; i++) {
      if (!rFatte.has(i)) R.push({ t: "riga", i, c: V.filter(c => (c / n | 0) === i) });
      if (!cFatte.has(i)) C.push({ t: "colonna", i, c: V.filter(c => c % n === i) });
      if (!zFatte.has(i)) Z.push({ t: "zona", i, c: V.filter(c => (noto(c) && z[c] === i) || !noto(c)) });
    }
    const U = [...Z, ...R, ...C];
    for (const u of U) if (u.c.length === 1) return { tipo: "unica", metti: u.c[0], unita: u, celle: u.c, peso: 1 };
    const vedeN = (a, b) => a !== b && ((a / n | 0) === (b / n | 0) || a % n === b % n || vicine(n, a, b) || (noto(a) && noto(b) && z[a] === z[b]));
    const conf = k => {
      for (const [linee, quale, f] of [[R, "righe", c => c / n | 0], [C, "colonne", c => c % n]]) {
        for (const g of scelte(Z, k)) {          // k zone chiuse in k linee
          const l = new Set(); for (const u of g) for (const c of u.c) l.add(f(c));
          if (l.size !== k) continue;
          const dentro = new Set(g.flatMap(u => u.c)), t = V.filter(c => l.has(f(c)) && !dentro.has(c));
          if (t.length) return { tipo: "zone-linee", quale, zone: g.map(u => u.i), linee: [...l], togli: t, celle: [...dentro], peso: k === 1 ? 2 : k === 2 ? 6 : 11 };
        }
        for (const g of scelte(linee, k)) {      // k linee chiuse in k zone
          const cc = g.flatMap(u => u.c); if (cc.some(c => !noto(c))) continue;
          const q = new Set(cc.map(c => z[c])); if (q.size !== k) continue;
          const dentro = new Set(cc), t = V.filter(c => noto(c) && q.has(z[c]) && !dentro.has(c));
          if (t.length) return { tipo: "linee-zone", quale, zone: [...q], linee: g.map(u => u.i), togli: t, celle: cc, peso: k === 1 ? 3 : k === 2 ? 7 : 12 };
        }
      }
      return null;
    };
    let p = conf(1); if (p) return p;
    for (const u of U) if (u.c.length <= 5) {    // chi blocca tutte le caselle di una zona o di una linea
      const t = V.filter(c => !u.c.includes(c) && u.c.every(d => vedeN(c, d)));
      if (t.length) return { tipo: "blocca", unita: u, togli: t, celle: u.c, peso: 3 + (u.t === "zona" ? 0 : 1) };
    }
    return conf(2) || (n > 6 ? conf(3) : null);
  }

  /* caselle escluse da chi e' gia' al suo posto, usando solo quello che il giocatore vede (le zone al buio non si conoscono) */
  function escluse(sc, messi) {
    const { n, z } = sc, b = spente(sc, messi), f = new Set(messi.map(m => z[m])), e = new Set();
    for (let c = 0; c < n * n; c++) if (z[c] < 0 || (!b.has(c) && f.has(z[c])) || messi.some(m => m === c || (c / n | 0) === (m / n | 0) || c % n === m % n || vicine(n, c, m))) e.add(c);
    return e;
  }
  const togliDopo = (sc, vive, messi) => { for (const c of escluse(sc, messi)) vive.delete(c); };

  /* risolve come farebbe una persona: torna i passi, o null se servirebbe indovinare */
  function risolvi(sc) {
    const vive = new Set(sc.z.map((_, i) => i).filter(i => sc.z[i] >= 0)), messi = [], passi = [];
    while (messi.length < sc.n) {
      const p = passo(sc, vive, messi); if (!p) return null;
      passi.push(p); if (p.metti != null) { messi.push(p.metti); togliDopo(sc, vive, messi); } else for (const c of p.togli) vive.delete(c);
      if (passi.length > 400) return null;
    }
    return { passi, peso: passi.reduce((a, p) => a + p.peso, 0), max: Math.max(...passi.map(p => p.peso)) };
  }

  /* le otto facce dello stesso schema: gira e specchia */
  function gira(sc, k) {
    const n = sc.n, f = (r, c) => { if (k & 1) c = n - 1 - c; if (k & 2) r = n - 1 - r; if (k & 4) [r, c] = [c, r]; return r * n + c; };
    const z = Array(n * n), s = Array(n); for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) z[f(r, c)] = sc.z[r * n + c];
    sc.s.forEach((c, r) => { const q = f(r, c); s[q / n | 0] = q % n; });
    return { ...sc, z, s, buio: (sc.buio || []).map(q => f(q / n | 0, q % n)) };
  }
  /* testo compatto <-> schema.  "5|aabbc...|13024|buio" */
  const scrivi = sc => [sc.n, sc.z.map(k => k < 0 ? "#" : String.fromCharCode(97 + k)).join(""), sc.s.join(""), (sc.buio || []).map(c => c.toString(36).padStart(2, "0")).join("")].join("|");
  const leggi = t => { const [n, z, s, b] = t.split("|"); return { n: +n, z: [...z].map(c => c === "#" ? -1 : c.charCodeAt(0) - 97), s: [...s].map(Number), buio: (b || "").match(/../g)?.map(x => parseInt(x, 36)) || [] }; };

  fuori.Motore = { vicine, vede, soluzioni, spente, passo, escluse, risolvi, gira, scrivi, leggi };
})(typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : module.exports);
