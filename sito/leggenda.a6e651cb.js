// ============================================================
//  STORIA · LIVELLO LEGGENDA
//  Si sblocca battendo il boss finale della storia normale. Stessi capitoli e stesse tappe, ma tutte le carte nemiche
//  sono al livello 30 con la lode, il computer gioca al meglio e ogni capitolo ha una regola speciale.
//  Progressi separati (S.leggenda): stelle, scrigni e tappe viste hanno il loro registro.
// ============================================================
// Le regole (29 dic 2026, per la battaglia a zone). ne = il nemico, mio = tu: bonus(id) potenza in più a una carta quando entra
// nel mazzo, en energia in più a ogni turno (dal turno «da»), mano carte in più all'inizio.
const costoZ = id => Zone.dati()[id].c, mioCostoZ = id => Zone.mieiDati(id).c, haChiave = (id, k) => Zone.chiavi(id, Zone.dati()[id]).includes(k);
const REGOLE_LEGGENDA = [
  { ico: "🐜", nome: "Piccoli ma cattivi", desc: "Le carte nemiche che costano 1 o 2 hanno +1.", consiglio: "Partono forte: porta carte che colpiscono la nemica più debole, o lascia che riempiano una zona e vinci le altre due.", ne: { bonus: id => costoZ(id) <= 2 ? 1 : 0 } },
  { ico: "🃏", nome: "Mano piena", desc: "I nemici iniziano con una carta in più in mano.", consiglio: "Hanno sempre la carta giusta al turno giusto: un mazzo con la curva ordinata (qualcosa da giocare a ogni turno) ti fa stare al passo.", ne: { mano: 1 } },
  { ico: "⚡", nome: "Colpo di coda", desc: "All'ultimo turno i nemici hanno 2 energia in più.", consiglio: "Al turno 6 arriva una mossa enorme: entra nell'ultimo turno con vantaggio in due zone, non in una sola.", ne: { en: 2, da: 6 } },
  { ico: "🗿", nome: "Giganti", desc: "Le carte nemiche che costano 5 o 6 hanno +3.", consiglio: "I giganti arrivano tardi e sono pochi: tieni una carta che distrugge o indebolisce la più forte.", ne: { bonus: id => costoZ(id) >= 5 ? 3 : 0 } },
  { ico: "🐌", nome: "Partenza lenta", desc: "Le tue carte che costano 1 o 2 hanno −1.", consiglio: "Meglio poche carte piccole, scelte per l'abilità e non per la potenza.", mio: { bonus: id => mioCostoZ(id) <= 2 ? -1 : 0 } },
  { ico: "🔥", nome: "Entrate di fuoco", desc: "Le carte nemiche «Alla scoperta» hanno +1.", consiglio: "Picchiano appena si girano: tieni le tue carte migliori per gli ultimi turni.", ne: { bonus: id => haChiave(id, "S") ? 1 : 0 } },
  { ico: "🔋", nome: "Batterie cariche", desc: "Dal turno 4 i nemici hanno 1 energia in più.", consiglio: "Prendi vantaggio nei primi tre turni, quando giocate alla pari.", ne: { en: 1, da: 4 } },
  { ico: "🪨", nome: "Troppo pesanti", desc: "Le tue carte che costano 5 o 6 hanno −2.", consiglio: "Punta su tante carte medie: due da 3 rendono più di una da 6.", mio: { bonus: id => mioCostoZ(id) >= 5 ? -2 : 0 } },
  { ico: "🌪", nome: "Vento in mezzo", desc: "Le carte nemiche che costano 3 o 4 hanno +1.", consiglio: "Sono forti a metà partita: prendi vantaggio nei primi due turni e tieni una carta grossa per il finale.", ne: { bonus: id => [3, 4].includes(costoZ(id)) ? 1 : 0 } },
  { ico: "⚖️", nome: "Uno contro tanti", desc: "Tu inizi con una carta in più, ma tutte le carte nemiche hanno +1.", consiglio: "Hai più scelta, loro più muscoli: usa la mano piena per rispondere a quello che vedi.", mio: { mano: 1 }, ne: { bonus: () => 1 } },
  { ico: "🛡", nome: "Muro continuo", desc: "Le carte nemiche con un effetto «Continuo» hanno +1.", consiglio: "Valgono finché restano in campo: porta chi distrugge le carte o toglie l'abilità.", ne: { bonus: id => haChiave(id, "C") ? 1 : 0 } },
];
const REGOLA_FINALE = { ico: "👑", nome: "Tutti contro di te", desc: "I nemici iniziano con una carta in più e dal turno 5 hanno 1 energia in più.", consiglio: "È la prova finale: vinci due zone e lascia perdere la terza dal primo turno.", ne: { mano: 1, en: 1, da: 5 } };

const Leggenda = (() => {
  const N_TAPPE = 6;
  // dove sei nella Leggenda, da 0 (prima tappa) a 1 (boss finale)
  const avanzamento = (k, i) => (k * N_TAPPE + i) / (STORIA.length * N_TAPPE - 1);
  const regola = k => k === STORIA.length - 1 ? REGOLA_FINALE : REGOLE_LEGGENDA[k % REGOLE_LEGGENDA.length];
  // la tappa in versione Leggenda: stessi nemici, tutti al 30 con la lode; olografici dal capitolo 11, anche Ultra dal 21
  function tappa(k, i) {
    const t = STORIA[k].tappe[i], p = avanzamento(k, i), g = k * N_TAPPE + i;
    const olo = k >= 10, ultra = k >= 20;
    const monete = piuMonete(Math.round((100 + 2 * g) / 10) * 10 * (t.boss ? 2 : 1));
    const framm = (15 + Math.floor(g / 6)) * (t.boss ? 3 : 1);
    const potU = t.boss ? 5 + Math.floor(k / 3) : 0;
    const bustina = !t.boss ? "" : k === STORIA.length - 1 ? "ultra" : k >= 20 ? "leggendaria" : k >= 10 ? "epica" : "";
    return Object.assign({}, t, {
      nemici: t.nemici.map(id => ({ id, liv: LIVELLO_MAX, lode: true, olo, ultra })),
      liv: [LIVELLO_MAX, LIVELLO_MAX], abilita: Math.min(1, .9 + .1 * p),
      monete, framm, potU, bustina, bustine: 1, leggenda: true,
    });
  }
  // scrigni del capitolo (si aprono con le stelle, come nella storia normale)
  // nov 2026: anche monete, più del doppio della storia normale e in crescita coi capitoli.
  // Esempio: capitolo 1 → 300 e 600 monete; capitolo 20 (k = 19) → 1.440 e 1.740.
  const moneteScrigno = (k, grande) => piuMonete((grande ? 400 : 200) + 40 * k);
  function scrigni(k) {
    const cap = STORIA[k], m9 = moneteScrigno(k, false), m18 = moneteScrigno(k, true);
    return [
      { id: `L${cap.id}-9`, stelle: 9, frammenti: 80 + 5 * k, monete: m9, testo: `${m9.toLocaleString("it-IT")} monete e ${80 + 5 * k} frammenti ◈` },
      { id: `L${cap.id}-18`, stelle: 18, potU: 8 + Math.floor(k / 3), monete: m18, bustina: k >= 15 ? "leggendaria" : "", testo: `${m18.toLocaleString("it-IT")} monete, ${8 + Math.floor(k / 3)} potenziatori universali ✪${k >= 15 ? " e una Bustina Leggendaria" : ""}` },
    ];
  }
  // chi aveva già aperto degli scrigni prima che dessero monete le riceve adesso, una volta sola
  function moneteArretrate() {
    if (S.admin || !S.leggenda || !Array.isArray(S.leggenda.scrigni) || S.leggenda.moneteScrigni) return;
    let tot = 0;
    STORIA.forEach((cap, k) => { for (const sc of scrigni(k)) if (S.leggenda.scrigni.includes(sc.id)) tot += sc.monete; });
    S.leggenda.moneteScrigni = true;
    if (tot) { S.monete += tot; mostraAvviso(`Leggenda: gli scrigni ora danno anche monete. Per quelli che avevi già aperto: +${tot.toLocaleString("it-IT")} monete`); }
    salva(); aggiornaTesta();
  }
  return { tappa, regola, scrigni, avanzamento, moneteArretrate };
})();
