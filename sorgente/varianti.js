// ============================================================
//  LE VARIANTI DELL'ASCESA (29 dic 2026)
//  A ogni salita di rarità si sbloccano due modi nuovi di giocare la stessa carta, e se ne sceglie uno. Non sono più forti
//  dell'originale: danno una cosa e ne tolgono un'altra (controlli/varianti.js misura che sia vero).
//  Una comune può salire 3 volte e arriva a 6 varianti, una rara a 4, una epica a 2. Le leggendarie non salgono.
//  Valgono dove valgono i livelli (storia, computer, boss, amici…); dal vivo, Arena ed enigma usano la carta originale.
//  d = { c: costo, p: potenza, a: "abilità", t: tipo }
// ============================================================
(fuori => {
  const NUDA = [0, 3, 4, 6, 8, 10, 12];                       // potenza di una carta senza abilità, per costo
  const con = (d, a) => !d.a || d.a === "N" ? a : `${d.a}&${a}`, ha = (d, t) => (d.a || "").includes(t);
  const VARIANTI = {
    leggera:   { passo: 1, nome: "Leggera",   desc: "Costa 1 in meno, ha 1 di potenza in meno.",   va: d => d.c >= 2 && d.p >= 1, fa: d => ({ c: d.c - 1, p: d.p - 1 }) },
    pesante:   { passo: 1, nome: "Pesante",   desc: "Costa 1 in più, ha 2 di potenza in più.",     va: d => d.c <= 5,             fa: d => ({ c: d.c + 1, p: d.p + 2 }) },
    agile:     { passo: 2, nome: "Agile",     desc: "La puoi spostare una volta, ha 1 di potenza in meno.", va: d => !ha(d, "P:mob"), fa: d => ({ p: d.p - 1, a: con(d, "P:mob") }) },
    corazzata: { passo: 2, nome: "Corazzata", desc: "Non può essere distrutta né indebolita, ha 1 di potenza in meno.", va: d => !ha(d, "P:solido") && !ha(d, "P:eterna"), fa: d => ({ p: d.p - 1, a: con(d, "P:solido&P:eterna") }) },
    furba:     { passo: 3, nome: "Furba",     desc: "Alla scoperta ti fa pescare una carta, ha 1 di potenza in meno.", va: d => d.c >= 2 && !ha(d, "pesca"), fa: d => ({ p: d.p - 1, a: con(d, "S:pesca1") }) },
    pura:      { passo: 3, nome: "Pura",      desc: "Perde l'abilità e diventa solo potenza.",     va: d => !!d.a && d.a !== "N" && NUDA[d.c] > d.p, fa: d => ({ p: NUDA[d.c], a: "" }) },
  };
  const applica = (d, k) => VARIANTI[k] && VARIANTI[k].va(d) ? Object.assign({}, d, VARIANTI[k].fa(d), { v: k }) : null;
  // quelle che una carta può usare dopo «passi» salite
  const possibili = (d, passi) => Object.keys(VARIANTI).filter(k => VARIANTI[k].passo <= passi && VARIANTI[k].va(d));
  Object.assign(fuori, { VARIANTI, Varianti: { applica, possibili } });
})(typeof module !== "undefined" ? module.exports : window);
