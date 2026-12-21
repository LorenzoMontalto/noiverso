// ============================================================
//  MOTORE DI BATTAGLIA (senza grafica).
//  La schermata chiama risolviTurno() e anima gli eventi restituiti.
//
//  - 5 contro 5: un personaggio in campo per parte, gli altri in riserva.
//  - Ogni turno entrambi scelgono: una mossa, "Carica" o un cambio.
//    Prima i cambi, poi Carica, poi le mosse in ordine di velocità.
//  - Energia per squadra: si parte da 3, +2 a fine turno, massimo 8.
//    "Carica" dà +2 energia subito e fa subire il 30% di danni in meno quel turno.
//  - Danno = potenza · (attacco+6)/(difesa+6) · stile · variazione · K
//    stile: ×1,3 se il tuo stile batte il suo, ×0,8 se è il contrario.
// ============================================================

const ENERGIA_INIZIALE = 3, ENERGIA_TURNO = 2, ENERGIA_MAX = 8, BONUS_CARICA = 2;
const K_DANNO = 0.78, SMUSSO = 6, PROB_CRITICO = 0.06;
const TURNO_SIRENE = 30, TURNO_CAMBIO_CAMPO = 11;   // il campo cambia all'inizio del turno 11 (dopo 10 turni)
const TETTO_ATTACCO = 1.6;   // i bonus all'attacco sommati arrivano al massimo a +60% // da questo turno le cure si dimezzano e chi è in campo perde PV ogni turno

const _carte = (typeof module !== "undefined") ? require("./carte.js") : null;
const _PER_ID = _carte ? _carte.PER_ID : PER_ID;
const _STILI = _carte ? _carte.STILI : STILI;
const _stat = _carte ? _carte.statistiche : statistiche;
const _rarDopo = _carte ? _carte.rarDopo : rarDopo;

function multStile(sa, sd) {
  if (_STILI[sa].batte === sd) return 1.3;
  if (_STILI[sd].batte === sa) return 0.8;
  return 1;
}

// Le carte olografiche hanno il 5% in più di PV e di danni (come un piccolo livello extra)
const BONUS_OLO = 1.05, BONUS_ULTRA = 1.10;   // la versione Ultra: +10% di PV e danni (si somma all'olografica)
// asc: quante volte la carta è salita di rarità (Ascesa). La carta in battaglia ha la rarità nuova (anche la cornice).
function nuovoCombattente(id, liv, lode, olo, ultra, asc, stile) {
  const base0 = _PER_ID[id], rar = _rarDopo(base0.rarita, asc);
  // carta Jolly in modo Camaleonte: gioca con il tipo scelto dal giocatore (statistiche comprese)
  const base = stile && STILI[stile] && stile !== base0.stile ? Object.assign({}, base0, { stile, camaleonte: true }) : base0;
  const c = rar !== base.rarita ? Object.assign({}, base, { rarita: rar, ascesa: true }) : base, s = _stat(c, liv, lode), k = (olo ? BONUS_OLO : 1) * (ultra && c.ultra ? BONUS_ULTRA : 1);
  const pv = Math.round(s.pv * k);
  return { id, c, liv, lode: !!lode, olo: !!olo, asc: rar !== base.rarita ? asc | 0 : 0, ultra: !!(ultra && c.ultra), f: s.f * k, pv, pvMax: pv, att: s.attBase, dif: s.dif, vel: s.vel,
    buff: {}, stati: {}, scudo: 0, nebbia: false, stordito: false, carica: false, koAnnunciato: false };
}


// ---------------- Sinergie ----------------
// Serie: 2, 3 o 5 carte della stessa serie in squadra danno un bonus (sempre più grande) alle carte di quella serie.
// Multiverso: 2 o più versioni della stessa persona (es. Lollifer + Lollinista) danno +2% / +4% a PV, attacco e difesa di quelle carte (non alla velocità).
// I valori si possono cambiare dal pannello admin (config "sinergie"): li legge applicaSinergie.
const _il = v => { const t = String(v).replace(".", ",");   // i decimali con la virgola: «l'1,5%»
  return (v === 1 || v === 11 || String(v)[0] === "8" || (v >= 1 && v < 2)) ? `l'${t}%` : `il ${t}%`; };
// Tre livelli: 2 carte della stessa serie (bonus piccolo), 3 (medio), 5 (grande). liv = 1, 2, 3.
const SOGLIE_SINERGIA = [2, 3, 5];
// nov 2026: tutti i valori ricalcolati con migliaia di partite simulate, perché nessuna serie domini le altre:
// con 2 carte circa +2-3% di vittorie, con 3 circa +6%, con 5 di più (così una squadra tutta di una serie vale quanto 3+2 leggendarie).
const SINERGIE_BASE = {
  eroi:     { tipo: "dif",      v2: 9, v3: 11, v5: 22, testo: v => `+${v}% difesa` },
  db:       { tipo: "att",      v2: 8, v3: 10, v5: 24, testo: v => `+${v}% attacco` },
  dei:      { tipo: "rigenera", v2: 1.5, v3: 2.5, v5: 4.5, testo: v => `in campo recuperano ${_il(v)} dei PV ogni turno` },
  // Mafiosi: v = energia in più in tutto, a rate: +1 all'inizio e +1 a fine turno per i turni dopo.
  // Così non si arriva mai alla mossa finale (5) al primo turno: si parte al massimo da 4.
  nueve:    { tipo: "energia",  v2: 1, v3: 3, v5: 10,  testo: v => v <= 1 ? `la squadra parte con +${v} energia` : `+1 energia all'inizio e +1 in più a fine turno per i primi ${v - 1} turni` },
  // Maghi: effetti più forti (e da 3 carte durano 1 turno in più); in più le loro mosse con un effetto fanno +15/25/45% di danni
  maghi:    { tipo: "effetti",  v2: 70, v3: 125, v5: 285, testo: (v, liv) => `i loro effetti (brucia, indebolisci, stordisci) sono più forti del ${v}%${liv >= 2 ? " e durano 1 turno in più" : ""}, e le mosse con un effetto fanno +${[0, 15, 25, 25][liv] || 15}% di danni` },
  demoni:   { tipo: "vampiro",  v2: 5, v3: 10, v5: 21, testo: v => `recuperano in PV ${_il(v)} dei danni che fanno` },
  // Simpson: colpi critici più frequenti e, da 3 carte, più forti (×1,75; con 5 ×2 invece di ×1,5)
  simpson:  { tipo: "critico",  v2: 19, v3: 19, v5: 33, testo: (v, liv) => `+${v}% di probabilità di colpo critico${liv >= 2 ? `, e i loro critici fanno ×${liv >= 3 ? "2" : "1,75"} invece di ×1,5` : ""}` },
  // Barbapapà: cambiano forma, quindi il tipo conta meno per loro: lo svantaggio di tipo (quando attaccano e quando difendono) si riduce
  barbapapa: { tipo: "forma",   v2: 29, v3: 49, v5: 95, testo: (v, liv) => v >= 100 ? `non soffrono più lo svantaggio di tipo, né in attacco né in difesa` : `lo svantaggio di tipo pesa ${_il(v)} in meno su di loro, in attacco e in difesa` },
  // Star Wars: con i riflessi della Forza a volte parano un colpo intero (come una schivata)
  starwars: { tipo: "para",     v2: 5, v3: 7, v5: 10, testo: v => `${v}% di probabilità di parare un attacco con la Forza (non subiscono danni né effetti)` },
  // Elementi: si caricano restando in campo. Ogni fine turno in campo +v% attacco, fino a 5 volte; uscendo si scaricano.
  elementi: { tipo: "accumulo", v2: 6, v3: 7, v5: 14, testo: v => `restando in campo si caricano: +${v}% di attacco a ogni fine turno, fino a 5 volte (massimo +${Math.round(v * 50) / 10}%); se escono si scaricano` },
  // Creature mistiche: non muoiono davvero. La prima volta che vanno KO hanno v% di probabilità di rialzarsi con il 20% dei PV (una volta a carta).
  creature: { tipo: "rinascita", v2: 10, v3: 18, v5: 29, testo: v => `la prima volta che vanno KO hanno ${_il(v)} di probabilità di rialzarsi con il 20% dei PV (una volta per carta)` },
  // Cyborg: sistemi schermati. Hanno v% di probabilità di respingere gli effetti nemici (brucia, stordisci, indebolisci, ruba energia).
  cyborg: { tipo: "schermo", v2: 58, v3: 70, v5: 100, testo: (v, liv) => `${v}% di probabilità di respingere gli effetti nemici (bruciatura, stordimento, indebolimento, furto di energia)${liv >= 3 ? ", e l'effetto respinto torna indietro su chi l'ha lanciato" : ""}` },
  // Carte da gioco: fortuna al tavolo. v% di probabilità che un attacco faccia «Scopa!» e colpisca di nuovo a metà danni.
  carte: { tipo: "fortuna", v2: 17, v3: 21, v5: 30, testo: v => `${v}% di probabilità che un loro attacco faccia «Scopa!» e colpisca una seconda volta a metà danni` },
  // Paesi del mondo: ospitalità. Quando una carta della serie entra in campo recupera v% dei PV massimi.
  paesi: { tipo: "ospitalita", v2: 15, v3: 24, v5: 33, testo: v => `quando entrano in campo recuperano ${_il(v)} dei PV massimi (benvenuti a casa!)` },
  // Far West: estrazione rapida. La prima mossa d'attacco dopo essere entrate in campo fa +v% di danni (tutti i colpi di quella mossa).
  farwest: { tipo: "duello", v2: 18, v3: 22, v5: 44, testo: v => `estrazione rapida: la prima mossa d'attacco dopo che entrano in campo fa +${v}% di danni` },
  // Apocalisse: istinto di sopravvivenza. Sotto il 35% dei PV subiscono v% di danni in meno.
  apocalisse: { tipo: "sopravvivenza", v2: 32, v3: 35, v5: 48, testo: v => `istinto di sopravvivenza: quando hanno meno del 35% dei PV subiscono ${_il(v)} di danni in meno` },
  // Mitologia Giapponese: spirito del Bushidō. Per ogni compagno di squadra già KO fanno +v% di danni (l'onore dei caduti).
  giappone: { tipo: "onore", v2: 5, v3: 7, v5: 9, testo: v => `spirito del Bushidō: per ogni compagno di squadra già KO fanno +${v}% di danni (fino a 4 compagni)` },
  // Circo Intergalattico: il gran finale. Le loro mosse finali (5 energia) fanno +v% di danni.
  circo: { tipo: "finale", v2: 10, v3: 14, v5: 24, testo: v => `gran finale: le loro mosse da 5 energia fanno +${v}% di danni` },
  // Dei Inutili: fortuna sfacciata. Quando un colpo li manderebbe KO, v% di probabilità di restare in piedi con 1 PV (al massimo una volta per turno).
  inutili: { tipo: "miracolo", v2: 10, v3: 22, v5: 32, testo: v => `fortuna sfacciata: quando un colpo li manderebbe KO hanno ${_il(v)} di probabilità di restare in piedi con 1 PV (al massimo una volta per turno)` },
  // Colori: colori complementari. Quando colpiscono in vantaggio di tipo, il vantaggio vale ancora di più.
  colori: { tipo: "contrasto", v2: 30, v3: 45, v5: 85, testo: v => `colori complementari: quando colpiscono in vantaggio di tipo fanno +${v}% di danni` },
  // Opere d'Arte: incanto. Quando entrano in campo, il nemico può restare incantato ad ammirarle e saltare il prossimo turno.
  arte: { tipo: "incanto", v2: 35, v3: 50, v5: 80, testo: v => `incanto: quando entrano in campo il nemico ha ${_il(v)} di probabilità di restare incantato ad ammirarle e saltare il prossimo turno` },
  // Pirati: bottino. Quando un loro attacco va a segno hanno v% di probabilità di rubare 1 energia al nemico.
  pirati: { tipo: "bottino", v2: 18, v3: 27, v5: 40, testo: v => `bottino: quando un loro attacco va a segno hanno ${_il(v)} di probabilità di rubare 1 energia al nemico` },
  // Leggende Italiane: malocchio. Quando le colpiscono, v% delle volte chi attacca perde metà dei danni che ha fatto.
  folklore: { tipo: "malocchio", v2: 12, v3: 18, v5: 28, testo: v => `malocchio: quando le colpiscono, ${_il(v)} delle volte il colpo torna indietro e chi attacca perde metà dei danni che ha fatto` },
  // Sogni e Incubi: risveglio. Quando una loro carta va KO, la squadra guadagna v energia.
  sogni: { tipo: "risveglio", v2: 1, v3: 2, v5: 3, testo: v => `risveglio: quando una loro carta va KO, la squadra guadagna ${v} energia` },
  // Mitologia Norrena: Valhalla. Quando una loro carta va KO colpisce un'ultima volta il nemico in campo (v% dei suoi PV massimi).
  norrena: { tipo: "valhalla", v2: 5, v3: 9, v5: 12, testo: v => `Valhalla: quando una loro carta va KO, colpisce un'ultima volta il nemico in campo togliendogli PV pari al ${v}% dei propri PV massimi` },
  // Arcade 8-bit: level up. Quando una loro carta manda KO un nemico sale di livello: +v% attacco, fino a 3 livelli (resta finché è in battaglia).
  arcade: { tipo: "livello", v2: 14, v3: 22, v5: 34, testo: v => `level up: quando una loro carta manda KO un nemico fa un level up e fa +${v}% di danni in più per ogni level up, fino a 3 level up (valgono solo in quella battaglia)` },
  // Commedia dell'Arte: bis. Quando una loro carta usa una mossa da 2 o più energia, v% di probabilità che il pubblico chieda
  // il bis e l'energia spesa torni indietro. Esempio: v = 30, mossa da 5 → 3 volte su 10 l'energia torna (5 energia risparmiate).
  commedia: { tipo: "bis", v2: 10, v3: 17, v5: 25, testo: v => `bis: quando una loro carta usa una mossa da 2 o più energia, il ${v}% delle volte il pubblico chiede il bis e l'energia spesa torna indietro` },
  // Invasione Aliena: radiazioni. Ogni loro colpo che va a segno lascia una dose di radiazioni (fino a 3) sulla carta colpita:
  // a fine turno, se è in campo, perde il v% dei PV massimi per ogni dose. Esempio: v = 2,5, 3 dosi, 1000 PV → −75 PV a turno.
  alieni: { tipo: "radiazioni", v2: 1, v3: 1.5, v5: 2.5, testo: v => `radiazioni: ogni loro colpo lascia una dose di radiazioni sulla carta colpita (fino a 3 dosi); a fine turno perde il ${String(v).replace(".", ",")}% dei PV massimi per ogni dose` },
  // Natale: regali. A fine turno, v% di probabilità che la loro carta in campo trovi un regalo sotto l'albero:
  // +1 energia alla squadra e cura il 10% dei PV. Esempio: v = 40 → in media 2 regali ogni 5 turni.
  natale: { tipo: "regali", v2: 15, v3: 25, v5: 40, testo: v => `regali: a fine turno, il ${v}% delle volte la loro carta in campo trova un regalo sotto l'albero: +1 energia e cura il 10% dei PV` },
  // Rick & Morty: scambio di universo. A fine turno, se la loro carta in campo sta peggio del nemico (in percentuale di PV),
  // v% di probabilità che le due carte si scambino le percentuali di PV (una volta sola per carta in ogni battaglia).
  // Esempio: la loro carta è al 30%, il nemico all'80% → dopo lo scambio lei è all'80% e il nemico al 30%.
  rickmorty: { tipo: "scambio", v2: 15, v3: 25, v5: 40, testo: v => `scambio di universo: a fine turno, se la loro carta in campo ha meno PV del nemico (in percentuale), il ${v}% delle volte si scambiano le percentuali di PV (una volta sola per carta)` },
  // SpongeBob: bolle. Dopo un loro attacco che va a segno, v% di probabilità che il nemico resti chiuso in una bolla:
  // il suo prossimo attacco fa metà dei danni (poi la bolla scoppia). Esempio: v = 20, il nemico fa 200 → 1 volta su 5 il colpo dopo fa 100.
  spongebob: { tipo: "bolle", v2: 10, v3: 15, v5: 22, testo: v => `bolle: dopo un loro attacco, il ${v}% delle volte il nemico resta chiuso in una bolla e il suo prossimo attacco fa metà dei danni` },
  // Winx: trasformazione. La prima volta che una loro carta usa la mossa da 5 energia si trasforma (prima di colpire):
  // da lì fino alla fine della battaglia fa +v% di danni e ne subisce v/2% in meno. Esempio v = 9: colpo da 100 → 109, colpo preso da 100 → 95,5.
  winx: { tipo: "trasforma", v2: 4, v3: 6, v5: 9, testo: v => `trasformazione: la prima volta che una loro carta usa la mossa da 5 energia si trasforma e per il resto della battaglia fa +${v}% di danni e ne subisce il ${String(v / 2).replace(".", ",")}% in meno` },
  // Ninjago: monastero. A fine turno le loro carte in PANCHINA (vive, non quella in campo) si allenano e recuperano il v% dei PV massimi.
  // Esempio v = 8: una carta da 600 PV ferma in panchina per 5 turni recupera 5 × 48 = 240 PV.
  ninjago: { tipo: "monastero", v2: 4, v3: 5, v5: 8, testo: v => `monastero: a fine turno le loro carte in panchina si allenano e recuperano il ${v}% dei PV massimi` },
  // Minecraft: armatura. Ogni 2 turni passati in campo la carta si costruisce un pezzo d'armatura (fino a 4, li tiene anche se esce):
  // ogni pezzo toglie il v% dei danni subiti. Esempio v = 15: dopo 2 turni in campo ha 1 pezzo e un colpo da 100 le fa 85; dopo 8 turni ha 4 pezzi e le fa 40.
  minecraft: { tipo: "armatura", v2: 6, v3: 10, v5: 15, testo: v => `armatura: ogni 2 turni in campo la loro carta si costruisce un pezzo d'armatura (fino a 4), e ogni pezzo toglie il ${v}% dei danni subiti` },
  mestieri: { tipo: "vel",      v2: 6, v3: 18, v5: 37, testo: (v, liv) => `+${v}% velocità${liv >= 3 ? " e la squadra parte con +1 energia" : ""}` },
  // Cars: sorpasso. Quando la loro carta in campo è più veloce di quella nemica, i suoi colpi fanno il v% di danni in più.
  // Esempio v = 27: velocità 60 contro 45, un colpo da 100 ne fa 127; a velocità uguale o più bassa resta 100.
  cars: { tipo: "sorpasso", v2: 9, v3: 16, v5: 27, testo: v => `+${v}% attacco quando la loro carta in campo è più veloce del nemico` },
  // Brand Vestiti: impeccabili. Finché la loro carta ha almeno il 70% dei PV massimi, i suoi colpi fanno il v% di danni in più.
  // Esempio v = 25: carta da 1000 PV con 800 PV, un colpo da 100 ne fa 125; scesa a 600 PV (60%) torna a 100.
  brand: { tipo: "impeccabile", v2: 10, v3: 17, v5: 28, testo: v => `impeccabili: finché la loro carta ha almeno il 70% dei PV, i suoi colpi fanno +${v}% di danni` },
};
const SINERGIE = JSON.parse(JSON.stringify(SINERGIE_BASE, (k, v) => typeof v === "function" ? undefined : v));
for (const k in SINERGIE) SINERGIE[k].testo = SINERGIE_BASE[k].testo;
const MULTIVERSO = { v2: 2, v3: 4 };   // nov 2026: era 8 / 14, ma toccando tutte le statistiche valeva tre volte una sinergia di serie
const nomeSinergia = (k, liv) => (SINERGIE[k] && SINERGIE[k].nomi && SINERGIE[k].nomi[liv]) || "";
const valSinergia = (s, liv) => liv >= 3 ? s.v5 : liv === 2 ? s.v3 : liv === 1 ? s.v2 : 0;
function applicaSinergie(cfg) {
  const c = cfg && typeof cfg === "object" ? cfg : {};
  const num = (x, b, max) => x !== undefined && x !== null && x !== "" && Number.isFinite(+x) ? Math.max(0, Math.min(max, Math.round(+x * 10) / 10)) : b;
  // i valori salvati con le vecchie regole (solo 3 e 5 carte) non valgono più: si riparte dai nuovi
  const nuove = c.versione === 5;   // nov 2026: versione 5 (tutte le serie ribilanciate con le simulazioni); i valori salvati prima non valgono più
  for (const k in SINERGIE_BASE) {
    // nov 2026: limiti alzati (prima 5 per l'energia e 60 per le altre: tagliavano i valori del bilanciamento, es. Barbapapà 95, Mafiosi 10)
    const b = SINERGIE_BASE[k], m = (nuove && c[k]) || {}, max = b.tipo === "energia" ? 15 : b.tipo === "effetti" ? 400 : 100;
    for (const v of ["v2", "v3", "v5"]) SINERGIE[k][v] = num(m[v], b[v], max);
    // nomi delle sinergie scelti dall'admin (con 2, 3 e 5 carte); vuoto = nessun nome
    const nome = x => typeof x === "string" ? x.trim().slice(0, 30) : "";
    SINERGIE[k].nomi = { 1: nome(m.n2), 2: nome(m.n3), 3: nome(m.n5) };
  }
  const mv = (nuove && c.multiverso) || {};
  MULTIVERSO.v2 = num(mv.v2, 2, 30);
  MULTIVERSO.v3 = num(mv.v3, 4, 40);
}
// Quali sinergie ha una squadra (array di id carte). Usata dal motore e dalla schermata Squadre.
// ---------------- Carte Jolly ----------------
// Le carte di rarità "jolly" (serie serie Jolly) non hanno una sinergia loro: si uniscono a una serie della
// squadra, scelta dal giocatore (squadra.jolly) o, se non l'ha scelta, quella dove servono di più. Ne conta una sola per squadra.
// dic 2026: nel Rinforzo valgono 2 carte di quella serie (3 carte + Jolly = sinergia piena, e il quinto posto resta libero);
// nel Camaleonte contano 1 carta per OGNI serie della squadra (2 + 2 + Jolly = due sinergie da 3).
const eJolly = c => !!c && c.rarita === "jolly";
const livSinergia = n => n >= 5 ? 3 : n >= 3 ? 2 : n >= 2 ? 1 : 0;
function serieJollyAuto(perSerie, cand) {
  // prima dove il jolly fa salire di livello la sinergia, poi la serie con più carte (a parità, in ordine alfabetico: deve
  // venire uguale su tutti e due i telefoni nelle partite dal vivo)
  const guadagno = k => livSinergia(perSerie[k].length + JOLLY_VALE) - livSinergia(perSerie[k].length);
  return cand.slice().sort((a, b) => guadagno(b) - guadagno(a) || perSerie[b].length - perSerie[a].length || (a < b ? -1 : 1))[0];
}
// Modi del Jolly: "rinforzo" (si unisce a una sinergia e vale JOLLY_VALE carte, il modo normale), "camaleonte" (sceglie il suo
// tipo e conta 1 carta in tutte le serie della squadra), "imbucato" (niente sinergia; quando entra in campo RUBA al nemico
// IMBUCATO_ENERGIA energia e gli toglie i potenziamenti attivi)
const MODI_JOLLY = ["rinforzo", "camaleonte", "imbucato"];
var JOLLY_VALE = 2;         // dic 2026 (prima 1): nel Rinforzo il Jolly conta come 2 carte della serie
var IMBUCATO_ENERGIA = 3;   // dic 2026 (prima 2, e non la prendeva): quanta energia ruba il Jolly Imbucato quando entra in campo
function sinergieDi(ids, sceltaJolly, modoJolly) {
  const carte = ids.map(id => _PER_ID[id]).filter(Boolean);
  const perSerie = {}, perPersona = {};
  const jolly = carte.find(eJolly);
  for (const c of carte) { if (!eJolly(c)) (perSerie[c.serie] = perSerie[c.serie] || []).push(c.id); if (c.persona) (perPersona[c.persona] = perPersona[c.persona] || []).push(c.id); }
  const scelte = Object.keys(perSerie).filter(k => SINERGIE[k]);
  const modo = MODI_JOLLY.includes(modoJolly) ? modoJolly : "rinforzo";
  const conJolly = jolly && modo === "rinforzo" && scelte.length ? (scelte.includes(sceltaJolly) ? sceltaJolly : serieJollyAuto(perSerie, scelte)) : null;
  const ovunque = jolly && modo === "camaleonte";   // Camaleonte: un pezzetto di tutte le serie
  const serie = Object.entries(perSerie).filter(([k]) => SINERGIE[k]).map(([k, lista]) => {
    const conJ = k === conJolly || ovunque, n = k === conJolly ? lista.length + JOLLY_VALE : ovunque ? lista.length + 1 : lista.length, liv = livSinergia(n), s = SINERGIE[k];
    return { serie: k, n, liv, ids: conJ ? lista.concat(jolly.id) : lista, tipo: s.tipo, val: valSinergia(s, liv), jolly: conJ ? jolly.id : null };
  }).sort((a, b) => b.n - a.n);
  const multiverso = Object.entries(perPersona).filter(([, l]) => l.length >= 2)
    .map(([persona, lista]) => ({ persona, ids: lista, n: lista.length, val: lista.length >= 3 ? MULTIVERSO.v3 : MULTIVERSO.v2 }));
  return { serie, multiverso, jolly: jolly ? { id: jolly.id, serie: conJolly, scelte, auto: !scelte.includes(sceltaJolly), modo } : null };
}

// ---------------- Campi di battaglia ----------------
// Ogni battaglia si gioca su un campo che cambia una regola per tutti e due. Contro il computer e dal vivo
// è pescato a caso (con il seme della battaglia, così i due giocatori e chi guarda vedono lo stesso);
// nella storia dipende dalla mappa. L'oggetto "Radio pirata" dello zaino lo cambia a scelta.
const CAMPI = {
  pioggia: { nome: "Pioggia",      icona: "🌧️", colore: "#5aa9ff", desc: "Le bruciature durano 1 turno in meno e le carte Velocità hanno +10% velocità." },
  notte:   { nome: "Notte",        icona: "🌙", colore: "#9b7bff", desc: "Colpi critici più frequenti: +6% di probabilità per tutti." },
  stadio:  { nome: "Stadio pieno", icona: "🏟️", colore: "#f2c14e", desc: "Il pubblico carica tutti: +1 energia a entrambe le squadre quando si entra nello stadio." },
  lava:    { nome: "Lava",         icona: "🌋", colore: "#ff6a2a", desc: "A fine turno chi è in campo perde il 2% dei PV: conviene chiudere in fretta." },
  tempio:  { nome: "Tempio",       icona: "🏛️", colore: "#7dffb0", desc: "Tutte le cure valgono il doppio." },
};
const ORDINE_CAMPI = Object.keys(CAMPI);

// ---------------- Graffiti ----------------
// Ogni lato può spruzzare un graffito sul campo: vale per tutta la battaglia (nomi e disegni in graffiti.js).
// Sono a coppie opposte: se i due lati usano i due graffiti della stessa coppia, si annullano.
const GRAFFITI_COPPIE = { fiamma: "muro", muro: "fiamma", fulmine: "blackout", blackout: "fulmine", cuore: "spina", spina: "cuore", fortuna: "specchio", specchio: "fortuna",
  vampiro: "aglio", aglio: "vampiro", motorino: "mirino", mirino: "motorino" };   // 29 nov 2026: Vampiro/Aglio e Motorino/Mirino
// quanto vale l'effetto al livello 1..5
function valoreGraffito(id, liv = 1) {
  const l = Math.max(1, Math.min(5, liv || 1)) - 1;
  return { fiamma: 3 + 1.5 * l, muro: 3.5 + 1.25 * l, fulmine: l >= 2 ? 2 : 1, blackout: l >= 2 ? 2 : 1, cuore: 1.5 + .4 * l, spina: 2.5 + 1.25 * l, fortuna: 8 + 3 * l, specchio: l >= 3 ? 2 : 1,
    vampiro: 5 + 1.5 * l, aglio: 40 + 10 * l, motorino: 3 + .9 * l, mirino: 40 + 10 * l }[id] || 0;
}

// ---------------- Zaino ----------------
// Oggetti che si usano durante il proprio turno (uno per turno, non consumano la mossa). Nomi e grafiche in zaino.js.
const OGGETTI_EFFETTI = {
  kebab:    { tipo: "cura", val: 35 },
  lattina:  { tipo: "energia", val: 3 },
  occhiali: { tipo: "forza", val: 30, turni: 2 },
  casco:    { tipo: "scudo", val: 60 },
  acqua:    { tipo: "pulisci", val: 10 },
  fumogeno: { tipo: "nebbia" },
  taxi:     { tipo: "rianima", val: 30 },
  radio:    { tipo: "campo" },
};

// Cure, bruciature e sirene (tutto quello che è "una percentuale dei PV") si calcolano sui PV "normali" della carta:
// il boss del gruppo ha decine di migliaia di PV, e curarsi del 5% di quelli lo rendeva imbattibile.
const pvCura = a => a.pvCura || a.pvMax;

class Battaglia {
  // squadre: array di {id, liv}
  constructor(sqG, sqC, nomeG = "Tu", nomeC = "Avversario", rng = Math.random) {
    this.rng = rng;
    this.lati = [
      { nome: nomeG, squadra: sqG.map(x => Object.assign(nuovoCombattente(x.id, x.liv, x.lode, x.olo, x.ultra, x.asc, eJolly(_PER_ID[x.id]) && x.jm === "camaleonte" ? x.jt : null), { stelle: Math.max(0, Math.min(5, x.stelle | 0)), cc: typeof x.cc === "string" ? x.cc.slice(0, 20) : "" })), attivo: 0, energia: ENERGIA_INIZIALE },
      { nome: nomeC, squadra: sqC.map(x => Object.assign(nuovoCombattente(x.id, x.liv, x.lode, x.olo, x.ultra, x.asc, eJolly(_PER_ID[x.id]) && x.jm === "camaleonte" ? x.jt : null), { stelle: Math.max(0, Math.min(5, x.stelle | 0)), cc: typeof x.cc === "string" ? x.cc.slice(0, 20) : "" })), attivo: 0, energia: ENERGIA_INIZIALE },
    ];
    this.turno = 1;
    this.vincitore = -1;
    this.ev = [];
    this.graffitiAnnullati = null;
    this.lati.forEach((L, i) => {
      const sj = [sqG, sqC][i].find(x => x && _PER_ID[x.id] && eJolly(_PER_ID[x.id]));
      L.sceltaJolly = sj && typeof sj.js === "string" ? sj.js : ""; L.modoJolly = sj && MODI_JOLLY.includes(sj.jm) ? sj.jm : "rinforzo";
      if (L.modoJolly === "imbucato") for (const x of L.squadra) if (eJolly(x.c)) { x.imbucato = true; break; }
      this._sinergie(L); if (L.squadra[0]) L.squadra[0].usata = true; });   // "usata": è scesa in campo (per i premi)
    this.campo = null;
    this.impostaCampo(ORDINE_CAMPI[Math.floor(this.rng() * ORDINE_CAMPI.length)]);
  }
  // applica le sinergie di una squadra ai suoi combattenti
  _sinergie(L) {
    const sin = sinergieDi(L.squadra.map(x => x.id), L.sceltaJolly, L.modoJolly);
    L.sinergie = sin;
    for (const s of sin.serie) {
      if (!s.liv) continue;
      for (const x of L.squadra) {
        if (!s.ids.includes(x.id)) continue;   // le carte della serie, più il Jolly se si è unito a questa
        x.sin = x.sin || {};
        if (s.tipo === "att") { x.att *= 1 + s.val / 100; x.sinAtt = 1 + s.val / 100; }
        else if (s.tipo === "dif") x.dif *= 1 + s.val / 100;
        else if (s.tipo === "vel") x.vel = Math.round(x.vel * (1 + s.val / 100));
        else if (s.tipo === "rigenera") x.sin.rigenera = s.val;
        else if (s.tipo === "vampiro") x.sin.vampiro = s.val;
        else if (s.tipo === "para") x.sin.para = s.val;
        else if (s.tipo === "accumulo") x.sin.accumulo = s.val;
        else if (s.tipo === "rinascita") x.sin.rinascita = s.val;
        else if (s.tipo === "fortuna") x.sin.fortuna = s.val;
        else if (s.tipo === "ospitalita") x.sin.ospitalita = s.val;
        else if (s.tipo === "sopravvivenza") x.sin.sopravvive = s.val;
        else if (s.tipo === "onore") x.sin.onore = s.val;
        else if (s.tipo === "finale") x.sin.finale = s.val;
        else if (s.tipo === "miracolo") x.sin.miracolo = s.val;
        else if (s.tipo === "contrasto") x.sin.contrasto = s.val;
        else if (s.tipo === "incanto") x.sin.incanto = s.val;
        else if (s.tipo === "bottino") x.sin.bottino = s.val;
        else if (s.tipo === "malocchio") x.sin.malocchio = s.val;
        else if (s.tipo === "risveglio") x.sin.risveglio = s.val;
        else if (s.tipo === "valhalla") x.sin.valhalla = s.val;
        else if (s.tipo === "livello") x.sin.livello = s.val;
        else if (s.tipo === "bis") x.sin.bis = s.val;
        else if (s.tipo === "radiazioni") x.sin.radiazioni = s.val;
        else if (s.tipo === "regali") x.sin.regali = s.val;
        else if (s.tipo === "scambio") x.sin.scambio = s.val;
        else if (s.tipo === "bolle") x.sin.bolle = s.val;
        else if (s.tipo === "trasforma") x.sin.trasforma = s.val;
        else if (s.tipo === "monastero") x.sin.monastero = s.val;
        else if (s.tipo === "armatura") x.sin.armatura = s.val;
        else if (s.tipo === "sorpasso") x.sin.sorpasso = s.val;
        else if (s.tipo === "impeccabile") x.sin.impeccabile = s.val;
        else if (s.tipo === "duello") { x.sin.duello = s.val; x.pronta = true; }
        else if (s.tipo === "schermo") { x.sin.schermo = s.val; if (s.liv >= 3) x.sin.rimbalza = 1; }
        else if (s.tipo === "forma") { x.sin.forma = s.val; }
        else if (s.tipo === "critico") { x.sin.crit = s.val; x.sin.critX = s.liv >= 3 ? 2 : s.liv === 2 ? 1.75 : 1.5; }
        else if (s.tipo === "effetti") { x.sin.forzaEff = s.val; x.sin.dannoEff = [0, 15, 25, 25][s.liv] || 0; if (s.liv >= 2) x.sin.effetti = 1; }
      }
      if (s.tipo === "energia") { const v = Math.round(s.val); L.energia = Math.min(ENERGIA_MAX, L.energia + Math.min(1, v)); L.spintaEnergia = Math.max(0, v - 1); }
      if (s.tipo === "vel" && s.liv >= 3) L.energia = Math.min(ENERGIA_MAX, L.energia + 1);
    }
    for (const m of sin.multiverso) {
      // nov 2026: niente più velocità. Anche +4% bastava a far scattare la velocità di 1 punto (13 → 14)
      // e quindi ad attaccare sempre per primi: le squadre «di due amici» vincevano molto più delle altre.
      const k = 1 + m.val / 100;
      for (const x of L.squadra) if (m.ids.includes(x.id)) { x.att *= k; x.dif *= k; x.pv = Math.round(x.pv * k); x.pvMax = x.pv; }
    }
  }

  // cambia il campo: toglie gli effetti del vecchio e mette quelli del nuovo
  impostaCampo(id) {
    if (!CAMPI[id] || id === this.campo) return false;
    if (this.campo === "pioggia") for (const L of this.lati) for (const x of L.squadra) if (x.velPioggia) { x.vel = x.velPioggia; delete x.velPioggia; }
    this.campo = id;
    if (id === "pioggia") for (const L of this.lati) for (const x of L.squadra) if (x.c.stile === "VEL") { x.velPioggia = x.vel; x.vel = Math.round(x.vel * 1.1); }
    if (id === "stadio") for (const L of this.lati) L.energia = Math.min(ENERGIA_MAX, L.energia + 1);
    return true;
  }
  // g0, g1: { id, liv } oppure null
  impostaGraffiti(g0, g1) {
    const g = [g0, g1].map(x => x && GRAFFITI_COPPIE[x.id] ? { id: x.id, liv: Math.max(1, Math.min(5, x.liv || 1)) } : null);
    if (g[0] && g[1] && GRAFFITI_COPPIE[g[0].id] === g[1].id) { this.graffitiAnnullati = [g[0], g[1]]; g[0] = g[1] = null; }
    this.lati.forEach((L, i) => { L.graffito = g[i]; });
    for (const l of [0, 1]) {
      if (this.gv(l, "fulmine")) this.lati[l].energia = Math.min(ENERGIA_MAX, this.lati[l].energia + this.gv(l, "fulmine"));
      if (this.gv(l, "blackout")) this.lati[1 - l].energia = Math.max(0, this.lati[1 - l].energia - this.gv(l, "blackout"));
    }
  }
  // Usa un oggetto dello zaino: { ok, motivo, ev }. Non fa passare il turno.
  usaOggetto(l, idPieno, nome) {
    const [id, scelta] = String(idPieno).split(":");   // la Radio pirata porta il campo scelto: "radio:lava"
    const e = OGGETTI_EFFETTI[id], L = this.lati[l], a = this.attivo(l);
    const no = motivo => ({ ok: false, motivo, ev: [] });
    if (!e || this.vincitore >= 0) return no("La battaglia è finita.");
    if (a.pv <= 0) return no("Prima manda in campo un'altra carta.");
    if ((this.oggettiTurno || [])[l] === this.turno) return no("Puoi usare un solo oggetto per turno.");
    if (e.tipo === "cura" && a.pv >= a.pvMax) return no(`${a.c.nome} ha già tutti i PV.`);
    if (e.tipo === "energia" && L.energia >= ENERGIA_MAX) return no("L'energia è già al massimo.");
    if (e.tipo === "pulisci" && !a.stati.brucia && !a.buff.debole && !a.stordito && a.pv >= a.pvMax) return no(`${a.c.nome} sta già benissimo.`);
    const ko = L.squadra.find(x => x.pv <= 0);
    if (e.tipo === "rianima" && (!ko || this.rianimato && this.rianimato[l])) return no(!ko ? "Nessuna carta è KO." : "Puoi rimettere in piedi una carta sola a battaglia.");
    if (e.tipo === "campo" && (!CAMPI[scelta] || scelta === this.campo)) return no(!CAMPI[scelta] ? "Scegli un campo." : "Siete già su questo campo.");
    this.ev = [];
    this.oggettiTurno = this.oggettiTurno || []; this.oggettiTurno[l] = this.turno;
    this._log(`${L.nome} apre lo zaino: ${nome || id}!`, { lato: l, oggetto: id, avviso: true });
    if (e.tipo === "cura") { this._cura(l, a, Math.round(pvCura(a) * e.val / 100)); this._curaPanchina(l, a, e.val); }
    else if (e.tipo === "energia") { L.energia = Math.min(ENERGIA_MAX, L.energia + e.val); this._log(`+${e.val} energia.`, { lato: l, anim: "energia", su: l }); }
    else if (e.tipo === "forza") { a.buff.att = { val: e.val, turni: e.turni }; this._log(`Attacco di ${a.c.nome} +${e.val}% per ${e.turni} turni.`, { lato: l, anim: "potenzia", su: l }); }
    else if (e.tipo === "scudo") { a.scudo = Math.max(a.scudo, e.val); this._log(`${a.c.nome} è protetto: il prossimo colpo fa il ${e.val}% di danni in meno.`, { lato: l, anim: "scudo", su: l }); }
    else if (e.tipo === "pulisci") {
      delete a.stati.brucia; delete a.buff.debole; a.stordito = false;
      this._log(`${a.c.nome} si rimette in sesto: niente più bruciature, debolezza o stordimento.`, { lato: l });
      this._cura(l, a, Math.round(pvCura(a) * e.val / 100));
    }
    else if (e.tipo === "nebbia") { a.nebbia = true; a.nebbiaFino = this.turno; this._log(`Fumo dappertutto: il prossimo attacco contro ${a.c.nome} andrà a vuoto.`, { lato: l, anim: "nebbia", su: l }); }
    else if (e.tipo === "rianima") {
      ko.pv = Math.max(1, Math.round(ko.pvMax * e.val / 100)); ko.koAnnunciato = false; ko.stati = {}; ko.buff = {};
      this.rianimato = this.rianimato || []; this.rianimato[l] = true;
      this._log(`${ko.c.nome} torna in piedi con ${ko.pv} PV ed è di nuovo in panchina.`, { lato: l, cura: l, quanto: ko.pv });
    }
    else if (e.tipo === "campo") {
      this.impostaCampo(scelta); this.campoBloccato = true;   // scelto con la Radio pirata: resta quello
      this._log(`Il campo cambia: ${CAMPI[scelta].icona} ${CAMPI[scelta].nome}! ${CAMPI[scelta].desc}`, { lato: l, campo: scelta, avviso: true });
    }
    return { ok: true, ev: this.ev };
  }

  // valore del graffito "id" se il lato l lo sta usando, altrimenti 0
  gv(l, id) { const x = this.lati[l].graffito; return x && x.id === id ? valoreGraffito(id, x.liv) : 0; }

  attivo(l) { const L = this.lati[l]; return L.squadra[L.attivo]; }
  vivi(l) { return this.lati[l].squadra.filter(x => x.pv > 0); }
  serveSostituzione(l) { return this.attivo(l).pv <= 0 && this.vivi(l).length > 0 && this.vincitore < 0; }
  puoUsare(l, i) { const a = this.attivo(l); return a.pv > 0 && this.lati[l].energia >= a.c.mosse[i].costo; }

  _foto() {
    return {
      pv: this.lati.map(L => L.squadra.map(x => x.pv)),
      en: this.lati.map(L => L.energia),
      att: this.lati.map(L => L.attivo),
    };
  }
  _log(testo, extra = {}) { this.ev.push({ testo, ...extra, foto: this._foto() }); }

  attaccoEffettivo(l, x) {
    // I bonus all'attacco (mosse e Occhiali che potenziano, Capo, sinergia Dragon Ball) insieme non superano +60%.
    // Esempio: Capo 1,1 × Ordine Reale 1,35 × 5 Dragon Ball 1,26 = 1,87 → conta 1,60.
    let bonus = x.sinAtt || 1;
    if (x.buff.att) bonus *= 1 + x.buff.att.val / 100;
    if (x.carica_el && x.sin && x.sin.accumulo) bonus *= 1 + x.carica_el * x.sin.accumulo / 100;
    if (x.livelli && x.sin && x.sin.livello) bonus *= 1 + x.livelli * x.sin.livello / 100;   // Arcade: level up
    if (this.lati[l].squadra.some(y => y.pv > 0 && y.c.ruolo === "capo")) bonus *= 1.1;
    let a = x.att / (x.sinAtt || 1) * Math.min(TETTO_ATTACCO, bonus);
    if (x.buff.debole) a *= 1 - x.buff.debole.val / 100;
    if (x.c.ruolo === "picchiatore") a *= 1 + 0.5 * (1 - x.pv / x.pvMax);
    return a;
  }

  // casuale=false → stima deterministica (usata dal computer per decidere)
  calcolaDanno(l, a, d, m, casuale = true) {
    const att = this.attaccoEffettivo(l, a);
    const dif = d.dif * (1 - (m.penetra || 0) / 100);
    const rapporto = (att * (a.f || 1) + SMUSSO) / (dif + SMUSSO);   // attacco e difesa entrambi col livello
    let stile = multStile(a.c.stile, d.c.stile);
    // sinergia Barbapapà: cambiando forma lo svantaggio di tipo pesa meno (chi attacca in svantaggio, o chi si difende da un vantaggio)
    if (stile < 1 && a.sin && a.sin.forma) stile += (1 - stile) * Math.min(100, a.sin.forma) / 100;
    if (stile > 1 && d.sin && d.sin.forma) stile -= (stile - 1) * Math.min(100, d.sin.forma) / 100;
    let varia = 1, crit = false;
    if (casuale) {
      varia = a.c.ruolo === "imprevedibile" ? 0.6 + this.rng() * 0.9 : 0.9 + this.rng() * 0.2;
      const sc = (a.sin && a.sin.crit) || 0;   // sinergia Simpson: tetto più alto (60% invece di 35%)
      crit = this.rng() < Math.min(sc ? 0.6 : 0.35, (a.c.ruolo === "assassino" ? 0.2 : PROB_CRITICO) + sc / 100 + this.gv(l, "fortuna") / 100 + (this.campo === "notte" ? 0.06 : 0));
    }
    // chi è in svantaggio di tipo non fa colpi critici: il tipo deve contare davvero
    if (stile < 1) crit = false;
    const parato = crit && this.gv(1 - l, "specchio") > 0;   // lo specchio trasforma i critici in colpi normali
    if (parato) crit = false;
    let dmg = m.pot * rapporto * stile * varia * (crit ? ((a.sin && a.sin.critX) || 1.5) : 1) * K_DANNO * (a.f || 1);
    dmg *= (1 + this.gv(l, "fiamma") / 100) * (1 - this.gv(1 - l, "muro") / 100) * (1 + this.gv(l, "mirino") / 2000);   // Mirino: colpi precisi, +2% (liv 1) … +4% (liv 5)
    if (a.c.ruolo === "tiratore" && m.costo >= 2) dmg *= 1.1;
    if (a.sin && a.sin.finale && m.costo >= 5) dmg *= 1 + a.sin.finale / 100;   // sinergia Circo Intergalattico
    if (stile > 1 && a.sin && a.sin.contrasto) dmg *= 1 + a.sin.contrasto / 100;   // sinergia Colori
    if (a.sin && a.sin.onore) { const caduti = this.lati[l].squadra.filter(x => x !== a && x.pv <= 0).length; if (caduti) dmg *= 1 + Math.min(4, caduti) * a.sin.onore / 100; }   // sinergia Mitologia Giapponese
    if (a.c.ruolo === "incendiario" && d.stati && d.stati.brucia) dmg *= 1.2;   // nov 2026: l'Incendiario picchia di più chi sta già bruciando
    if (m.eff && a.sin && a.sin.dannoEff) dmg *= 1 + a.sin.dannoEff / 100;   // sinergia Maghi
    // boss del giorno: corazze e punti deboli (funzioni messe da BossGiorno.prepara)
    if (d.dannoDa) dmg *= d.dannoDa(a);
    if (a.furia && a.pv < a.pvMax * .5) dmg *= 1 + a.furia / 100;
    if (d.c.ruolo === "tank") dmg *= 0.9;
    if (d.sin && d.sin.sopravvive && d.pv < d.pvMax * .35) dmg *= 1 - d.sin.sopravvive / 100;   // sinergia Apocalisse
    if (a.pronta && a.sin && a.sin.duello) dmg *= 1 + a.sin.duello / 100;   // sinergia Far West: estrazione rapida
    if (d.carica) dmg *= 0.7;
    if (a.bolla) dmg *= 0.5;   // SpongeBob: chiuso in una bolla, il colpo arriva smorzato
    if (a.trasf) dmg *= 1 + a.trasf / 100;   // Winx: trasformata, colpisce più forte…
    if (d.trasf) dmg *= 1 - d.trasf / 200;   // …e incassa meno
    if (d.pezzi && d.sin && d.sin.armatura) dmg *= 1 - d.pezzi * d.sin.armatura / 100;   // Minecraft: i pezzi d'armatura costruiti
    if (a.sin && a.sin.sorpasso && a.vel > d.vel) dmg *= 1 + a.sin.sorpasso / 100;   // Cars: più veloce del nemico, colpisce più forte
    if (a.sin && a.sin.impeccabile && a.pv >= a.pvMax * .7) dmg *= 1 + a.sin.impeccabile / 100;   // Brand Vestiti: look impeccabile, colpo più forte
    return { danno: Math.max(1, Math.round(dmg)), crit, stile, parato };
  }

  // Chi andrebbe per primo se questo turno attaccano tutti e due (-1 = a sorte, solo al primo turno a pari velocità)
  chiPrimo() {
    const v0 = this.attivo(0).vel, v1 = this.attivo(1).vel;
    if (v0 !== v1) return v0 > v1 ? 0 : 1;
    return this.ultimoAttacco === 0 || this.ultimoAttacco === 1 ? 1 - this.ultimoAttacco : -1;
  }

  risolviTurno(azG, azC) {
    this.ev = [];
    const az = [azG, azC];
    for (const l of [0, 1]) if (az[l].tipo === "cambio") this._cambia(l, az[l].i);
    for (const l of [0, 1]) if (az[l].tipo === "carica") {
      const L = this.lati[l], a = this.attivo(l);
      L.energia = Math.min(ENERGIA_MAX, L.energia + BONUS_CARICA);
      a.carica = true;
      this._log(`${a.c.nome} si concentra: +${BONUS_CARICA} energia e si protegge.`, { lato: l, anim: "energia", su: l });
    }
    // Ognuno fa UNA mossa per turno: la velocità decide solo chi va per primo.
    // A pari velocità va prima chi non ha attaccato per ultimo: così nessuno attacca due volte di fila
    // (prima a pari velocità si tirava a sorte ogni turno, e capitava A-B | B-A).
    const chiMuove = [0, 1].filter(l => az[l].tipo === "mossa");
    if (chiMuove.length === 2) {
      const v0 = this.attivo(0).vel, v1 = this.attivo(1).vel;
      const primo = v0 !== v1 ? (v0 > v1 ? 0 : 1)
        : this.ultimoAttacco === 0 || this.ultimoAttacco === 1 ? 1 - this.ultimoAttacco
        : (this.rng() < 0.5 ? 0 : 1);
      chiMuove.splice(0, 2, primo, 1 - primo);
    }
    this._mosso = [false, false];   // chi ha già agito in questo turno (per la durata della nebbia)
    // nov 2026: l'energia della mossa scelta si paga subito, prima che qualcuno agisca. Così un furto di energia
    // dell'avversario (ladri, mosse che rubano) non può più trasformare la mossa finale in quella gratis.
    // Se poi la mossa salta (stordito, KO prima di agire) l'energia torna indietro.
    const pagata = [0, 0];
    for (const l of chiMuove) { const m = this.attivo(l).c.mosse[az[l].i]; if (m && this.lati[l].energia >= m.costo) { this.lati[l].energia -= m.costo; pagata[l] = m.costo; } }
    const rimborsa = l => { if (pagata[l]) { this.lati[l].energia = Math.min(ENERGIA_MAX, this.lati[l].energia + pagata[l]); pagata[l] = 0; } };
    for (const l of chiMuove) {
      if (this.vincitore >= 0) break;
      this._mosso[l] = true;
      const a = this.attivo(l);
      if (a.pv <= 0) { rimborsa(l); continue; }
      if (a.stordito) { a.stordito = false; a.immuneFino = this.turno + 1; rimborsa(l); this._log(`${a.c.nome} è stordito e salta il turno.`, { lato: l }); continue; }
      const m = a.c.mosse[az[l].i];
      // l'energia è già stata pagata a inizio turno; se non bastava nemmeno allora, usa la mossa gratis
      const mm = !pagata[l] && this.lati[l].energia < m.costo ? (a.c.mosse.find(x => x.costo === 0) || a.c.mosse[0]) : m;
      if (mm !== m) this._log(`${a.c.nome} non ha abbastanza energia per ${m.nome}: usa ${mm.nome}.`, { lato: l });
      if (!pagata[l] && this.lati[l].energia < mm.costo) { this._log(`${a.c.nome} non ha abbastanza energia.`, { lato: l }); continue; }
      this._usaMossa(l, mm, pagata[l] > 0);
      this._controllaKO();
    }
    if (this.vincitore < 0) this._fineTurno();
    return this.ev;
  }

  _cambia(l, i) {
    const L = this.lati[l], fuori = this.attivo(l);
    if (i === L.attivo || !L.squadra[i] || L.squadra[i].pv <= 0) return;
    fuori.stordito = false; fuori.carica = false; fuori.nebbia = false; fuori.carica_el = 0; fuori.bolla = false;
    L.attivo = i;
    const dentro = this.attivo(l);
    dentro.usata = true;
    this._log(`${L.nome} manda in campo ${dentro.c.nome}.`, { lato: l, entra: l });
    if (dentro.c.ruolo === "difensore") { dentro.scudo = Math.max(dentro.scudo, 30); this._log(`${dentro.c.nome} alza la guardia: scudo 30%.`, { lato: l, anim: "scudo", su: l }); }
    // Paesi del mondo: chi entra in campo si sente a casa e recupera un po' di PV
    if (dentro.sin && dentro.sin.duello) dentro.pronta = true;   // Far West: rientrando in campo la pistola è di nuovo carica
    if (dentro.sin && dentro.sin.ospitalita && dentro.pv < dentro.pvMax) this._cura(l, dentro, Math.max(1, Math.round(dentro.pvMax * dentro.sin.ospitalita / 100)));
    // Jolly Imbucato: rovina la festa, il nemico perde IMBUCATO_ENERGIA (2) energia e i potenziamenti attivi (attacco potenziato, scudo, nebbia)
    if (dentro.imbucato) {
      const O = this.lati[1 - l], o = this.attivo(1 - l), tolti = [];
      const pe = Math.min(O.energia, IMBUCATO_ENERGIA); if (pe > 0) { O.energia -= pe; L.energia = Math.min(ENERGIA_MAX, L.energia + pe); tolti.push(`${pe} energia (le prende lui)`); }
      if (o && o.pv > 0) { if (o.buff.att) { delete o.buff.att; tolti.push("il potenziamento"); } if (o.scudo) { o.scudo = 0; tolti.push("lo scudo"); } if (o.nebbia) { o.nebbia = false; tolti.push("la nebbia"); } }
      this._log(`${dentro.c.nome} si imbuca alla festa${tolti.length ? `: ${O.nome} perde ${tolti.join(", ")}` : ""}!`, { lato: l, anim: "debole", su: 1 - l });
    }
    // Opere d'Arte: il nemico in campo resta incantato davanti al quadro e salta il prossimo turno
    if (dentro.sin && dentro.sin.incanto) {
      const o = this.attivo(1 - l);
      if (o && o.pv > 0 && !o.stordito && !(o.immuneFino >= this.turno) && this.rng() < dentro.sin.incanto / 100) {
        o.stordito = true; this._log(`${o.c.nome} resta incantato davanti a ${dentro.c.nome} e salta il prossimo turno!`, { lato: l, anim: "stordito", su: 1 - l });
      }
    }
  }

  // Sostituzione dopo un KO (non consuma il turno)
  sostituisci(l, i) { this.ev = []; this._cambia(l, i); return this.ev; }

  _usaMossa(l, m, giaPagata = false) {
    const L = this.lati[l], O = this.lati[1 - l], a = this.attivo(l), d = this.attivo(1 - l);
    this.ultimoAttacco = l;
    if (!giaPagata) L.energia -= m.costo;
    if (m.costo >= 5) { this.finali = this.finali || [0, 0]; this.finali[l]++; }   // per le sfide del pass
    const st = a.st || (a.st = { d: 0, o: 0, f: 0 });   // per la maestria della carta (solo contatori, non cambiano la battaglia)
    if (m.costo >= 5) st.f++;
    // Commedia dell'Arte (sinergia e regola della Leggenda): il bis, l'energia della mossa torna indietro
    const bis = a.sin && a.sin.bis && m.costo >= 2 && this.rng() < a.sin.bis / 100;
    this._log(`${a.c.nome} usa ${m.nome}!`, { lato: l, anim: "attacco", id: a.id, mossa: a.c.mosse.indexOf(m), nome: m.nome, costo: m.costo, stile: a.c.stile, pot: m.pot, colpi: m.colpi || 1, eff: (m.eff || {}).tipo || "" });
    // Winx (sinergia e regola della Leggenda): la prima mossa da 5 energia la trasforma, prima di colpire
    if (m.costo >= 5 && a.sin && a.sin.trasforma && !a.trasf) { a.trasf = a.sin.trasforma; this._log(`${a.c.nome} si trasforma! Ali di luce: +${a.trasf}% di danni per il resto della battaglia.`, { lato: l, anim: "potenzia", su: l }); }
    if (bis) { L.energia = Math.min(ENERGIA_MAX, L.energia + m.costo); this._log(`Bis! Il pubblico applaude ${a.c.nome}: ${m.costo} energia tornano indietro.`, { lato: l, anim: "energia", su: l }); }
    const e = m.eff || {};
    const SUL_BERSAGLIO = ["brucia", "stordisci", "indebolisci", "ruba"];
    const mira = m.pot > 0 || SUL_BERSAGLIO.includes(e.tipo);
    let colpito = false, totale = 0, koFatto = false;
    if (mira) {
      // graffito Mirino: le schivate e le parate del nemico riescono meno spesso (Esempio: livello 1, −40% → lo schivatore schiva il 9% invece del 15%)
      const mir = 1 - this.gv(l, "mirino") / 100, moto = this.gv(1 - l, "motorino");
      if (d.nebbia) { d.nebbia = false; this._log(`${d.c.nome} sparisce: il colpo va a vuoto.`, { lato: 1 - l, anim: "schiva", bersaglio: 1 - l }); }
      else if (d.c.ruolo === "schivatore" && this.rng() < 0.15 * mir) { this._log(`${d.c.nome} schiva!`, { lato: 1 - l, anim: "schiva", bersaglio: 1 - l }); }
      else if (d.sin && d.sin.para && this.rng() < d.sin.para / 100 * mir) { this._log(`${d.c.nome} para il colpo con la Forza!`, { lato: 1 - l, anim: "schiva", bersaglio: 1 - l }); }
      else if (moto && this.rng() < moto / 100 * mir) { this._log(`Graffito Motorino: ${d.c.nome} sgomma via e il colpo va a vuoto!`, { lato: 1 - l, anim: "schiva", bersaglio: 1 - l, graffito: "motorino" }); }
      else colpito = true;
    }
    // Far West: la prima mossa d'attacco dopo l'ingresso è un'estrazione rapida (anche a vuoto, la pistola è scarica)
    const estrae = m.pot > 0 && a.pronta && a.sin && a.sin.duello;
    if (estrae && colpito) this._log(`Estrazione rapida! ${a.c.nome} spara per primo.`, { lato: l });
    if (estrae && !colpito) a.pronta = false;
    if (colpito && m.pot > 0) {
      const n = m.colpi || 1;
      for (let k = 0; k < n && d.pv > 0; k++) {
        const r = this.calcolaDanno(l, a, d, m, true);
        let dmg = r.danno;
        if (d.scudo) { dmg = Math.max(1, Math.round(dmg * (1 - d.scudo / 100))); d.scudo = 0; }
        d.pv = Math.max(0, d.pv - dmg);
        const cade = d.pv <= 0;
        if (cade) koFatto = true;
        // Invasione Aliena (sinergia e regola della Leggenda): una dose di radiazioni in più, fino a 3
        if (!cade && a.sin && a.sin.radiazioni) { d.rad = Math.min(3, (d.rad || 0) + 1); d.radV = Math.max(d.radV || 0, a.sin.radiazioni); }
        totale += dmg;
        const nota = r.stile > 1 ? " Super efficace!" : r.stile < 1 ? " Poco efficace." : "";
        this._log(`${r.crit ? "Critico! " : ""}${d.c.nome} perde ${dmg} PV.${nota}`, { lato: l, colpo: 1 - l, danno: dmg, crit: r.crit, stile: a.c.stile, efficace: r.stile });
        if (cade) this._rialza(1 - l, d);
        if (r.parato) { const n = this.gv(1 - l, "specchio"); O.energia = Math.min(ENERGIA_MAX, O.energia + n); this._log(`Graffito Specchio: il critico rimbalza, ${O.nome} prende +${n} energia.`, { lato: 1 - l, anim: "energia", su: 1 - l, graffito: "specchio" }); }
        const spina = this.gv(1 - l, "spina");
        if (spina && a.pv > 0) { const rif = Math.max(1, Math.round(dmg * spina / 100)); a.pv = Math.max(0, a.pv - rif); this._log(`Graffito Spina: ${a.c.nome} si punge e perde ${rif} PV.`, { lato: 1 - l, colpo: l, danno: rif, graffito: "spina" }); this._rialza(l, a); }
      }
      // Carte da gioco: a volte fanno «Scopa!» e il colpo si ripete a metà danni (una volta per mossa)
      if (a.sin && a.sin.fortuna && d.pv > 0 && a.pv > 0 && this.rng() < a.sin.fortuna / 100) {
        const r = this.calcolaDanno(l, a, d, m, true), dmg = Math.max(1, Math.round(r.danno / 2));
        d.pv = Math.max(0, d.pv - dmg); totale += dmg;
        this._log(`Scopa! ${a.c.nome} rilancia: ${d.c.nome} perde altri ${dmg} PV.`, { lato: l, colpo: 1 - l, danno: dmg, stile: a.c.stile, efficace: r.stile });
        if (d.pv <= 0) { koFatto = true; this._rialza(1 - l, d); }
      }
      // SpongeBob (sinergia e regola della Leggenda): il nemico resta chiuso in una bolla, il suo prossimo attacco fa metà danni
      if (a.sin && a.sin.bolle && totale > 0 && d.pv > 0 && a.pv > 0 && !d.bolla && this.rng() < a.sin.bolle / 100) {
        d.bolla = true;
        this._log(`${d.c.nome} resta chiuso in una bolla: il suo prossimo attacco farà metà dei danni!`, { lato: l, anim: "debole", su: 1 - l });
      }
      // graffito Vampiro: chi colpisce recupera una parte dei danni fatti (una volta per mossa, anche con più colpi)
      const vamp = this.gv(l, "vampiro");
      if (vamp && totale > 0 && a.pv > 0 && a.pv < a.pvMax) { this._log(`Graffito Vampiro: ${a.c.nome} succhia un po' di energia vitale.`, { lato: l, graffito: "vampiro" }); this._cura(l, a, Math.max(1, Math.round(totale * vamp / 100))); }
      st.d += totale; if (d.pv <= 0) st.o++;
      // mossa che drena e sinergia Demoni non si sommano: vale la più alta (prima si arrivava al 60% dei danni)
      a.pronta = false;
      const drena = Math.max(m.drena || 0, (a.sin && a.sin.vampiro) || 0);
      if (drena && totale > 0 && a.pv > 0) this._cura(l, a, Math.max(1, Math.round(totale * drena / 100)));
      if (a.c.ruolo === "ladro" && O.energia > 0 && m.costo >= 2) {   // nov 2026: prima era il 20% a ogni colpo (troppo poco)
        O.energia--; L.energia = Math.min(ENERGIA_MAX, L.energia + 1);
        this._log(`${a.c.nome} ruba 1 energia.`, { lato: l });
      }
      // Leggende Italiane (sinergia e regola della Leggenda): malocchio, a volte il colpo torna indietro su chi l'ha dato
      // (metà dei danni fatti). Esempio: colpo da 80 PV → chi attacca perde 40 PV.
      if (d.sin && d.sin.malocchio && totale > 0 && a.pv > 0 && this.rng() < d.sin.malocchio / 100) {
        const rif = Math.max(1, Math.round(totale / 2));
        a.pv = Math.max(0, a.pv - rif);
        this._log(`Malocchio! Il colpo torna indietro: ${a.c.nome} perde ${rif} PV.`, { lato: 1 - l, colpo: l, danno: rif });
        if (a.pv <= 0) this._rialza(l, a);
      }
      // Pirati (sinergia e regola della Leggenda): bottino, a volte il colpo porta via 1 energia al nemico
      if (a.sin && a.sin.bottino && totale > 0 && a.pv > 0 && O.energia > 0 && this.rng() < a.sin.bottino / 100) {
        O.energia--; L.energia = Math.min(ENERGIA_MAX, L.energia + 1);
        this._log(`Bottino! ${a.c.nome} ruba 1 energia.`, { lato: l, anim: "energia", su: l });
      }
    }
    // Arcade 8-bit (sinergia e regola della Leggenda): level up, chi manda KO un nemico sale di livello (al massimo 3).
    // Esempio: v = 10, dopo due KO la carta fa +20% di danni.
    if (a.bolla && m.pot > 0) { a.bolla = false; this._log(`La bolla di ${a.c.nome} scoppia.`, { lato: l }); }
    if (koFatto && a.sin && a.sin.livello && a.pv > 0 && (a.livelli || 0) < 3) {
      a.livelli = (a.livelli || 0) + 1;
      this._log(`Level up! ${a.c.nome} (${a.livelli} di 3): +${a.livelli * a.sin.livello}% di danni.`, { lato: l, anim: "potenzia", su: l });
    }
    if (!e.tipo) return;
    if (SUL_BERSAGLIO.includes(e.tipo)) { if (colpito && d.pv > 0) this._effettoBersaglio(l, a, d, e); }
    else this._effettoSe(l, a, e);
  }

  _effettoBersaglio(l, a, d, e, rimbalzo = false) {
    const L = this.lati[l], O = this.lati[1 - l];
    if (!rimbalzo && d.sin && d.sin.schermo && this.rng() < d.sin.schermo / 100) {
      this._log(`${d.c.nome}: sistemi schermati, l'effetto non passa.`, { lato: 1 - l, anim: "scudo", su: 1 - l });
      // con 5 Cyborg l'effetto respinto torna indietro su chi l'ha lanciato (una volta sola, niente ping-pong)
      if (d.sin.rimbalza && a.pv > 0) { this._log(`L'effetto rimbalza su ${a.c.nome}!`, { lato: 1 - l }); this._effettoBersaglio(1 - l, d, a, e, true); }
      return;
    }
    if (e.tipo === "brucia") {
      if (d.c.ruolo === "incendiario") { this._log(`${d.c.nome} non brucia.`, { lato: 1 - l }); return; }
      const turni = Math.max(1, e.turni + (a.c.ruolo === "incendiario" ? 1 : 0) + (a.sin && a.sin.effetti ? 1 : 0) - (this.campo === "pioggia" ? 1 : 0));
      // nov 2026: le bruciature dell'Incendiario scottano il 40% in più
      d.stati.brucia = { val: Math.round(e.val * (1 + ((a.sin && a.sin.forzaEff) || 0) / 100) * (a.c.ruolo === "incendiario" ? 1.4 : 1)), turni };
      this._log(`${d.c.nome} brucia per ${turni} turni.`, { lato: l, anim: "brucia", su: 1 - l });
    } else if (d.immuneEffetti && (e.tipo === "stordisci" || e.tipo === "indebolisci")) {
      this._log(`${d.c.nome} è protetto da uno scudo magico: l'effetto non lo tocca.`, { lato: 1 - l });
    } else if (e.tipo === "stordisci" && (d.stordito || d.immuneFino >= this.turno)) {
      // appena ripreso da uno stordimento: per un turno non si può stordire di nuovo (niente stordimenti a catena)
      this._log(`${d.c.nome} si è appena ripreso: resiste allo stordimento.`, { lato: 1 - l });
    } else if (e.tipo === "stordisci") {
      if (this.rng() < e.val * (1 + ((a.sin && a.sin.forzaEff) || 0) / 100) / 100) { d.stordito = true; this._log(`${d.c.nome} è stordito!`, { lato: l, anim: "stordito", su: 1 - l }); }
      else this._log(`${d.c.nome} resiste allo stordimento.`, { lato: 1 - l });
    } else if (e.tipo === "indebolisci") {
      const turni = e.turni + (a.c.ruolo === "stregone" ? 1 : 0) + (a.sin && a.sin.effetti ? 1 : 0);
      d.buff.debole = { val: Math.min(80, Math.round(e.val * (1 + ((a.sin && a.sin.forzaEff) || 0) / 100))), turni };
      this._log(`Attacco di ${d.c.nome} −${e.val}% per ${turni} turni.`, { lato: l, anim: "debole", su: 1 - l });
    } else if (e.tipo === "ruba") {
      const n = Math.min(e.val, O.energia);
      O.energia -= n; L.energia = Math.min(ENERGIA_MAX, L.energia + n);
      if (n) this._log(`${a.c.nome} ruba ${n} energia.`, { lato: l });
    }
  }

  _effettoSe(l, a, e) {
    const L = this.lati[l];
    // "potenzia" vale per tutta la squadra: se chi l'ha usata va KO, chi entra tiene il bonus per i turni che restano.
    // Se un compagno ha già un bonus più forte, tiene il suo.
    if (e.tipo === "potenzia") {
      for (const x of L.squadra) if (x.pv > 0 && (!x.buff.att || x.buff.att.val <= e.val)) x.buff.att = { val: e.val, turni: e.turni };
      this._log(`Attacco di tutta la squadra +${e.val}% per ${e.turni} turni.`, { lato: l, anim: "potenzia", su: l });
    }
    else if (e.tipo === "scudo") { a.scudo = e.val; this._log(`${a.c.nome} si protegge: il prossimo colpo fa il ${e.val}% di danni in meno.`, { lato: l, anim: "scudo", su: l }); }
    else if (e.tipo === "nebbia") {
      if (a.ultimaNebbia === this.turno - 1) { this._log(`${a.c.nome} prova a sparire di nuovo, ma non ci riesce.`, { lato: l }); }
      else { a.nebbia = true; a.nebbiaFino = this.turno + (this._mosso && this._mosso[1 - l] ? 1 : 0); this._log(`${a.c.nome} sparisce per un turno: il prossimo attacco nemico andrà a vuoto.`, { lato: l, anim: "nebbia", su: l }); }
      a.ultimaNebbia = this.turno;
    }
    else if (e.tipo === "cura") { this._cura(l, a, Math.round(pvCura(a) * e.val / 100)); this._curaPanchina(l, a, e.val); }
    else if (e.tipo === "energia") { L.energia = Math.min(ENERGIA_MAX, L.energia + e.val); this._log(`${L.nome} guadagna ${e.val} energia.`, { lato: l, anim: "energia", su: l }); }
  }

  // Creature mistiche: alla prima caduta si rialzano (non conta come cura: niente tempio né sirene)
  _rialza(l, x) {
    if (x.pv > 0 || !x.sin) return;
    // Dei Inutili: per pura fortuna restano in piedi con 1 PV (una volta per turno al massimo)
    if (x.sin.miracolo && x.miracoloTurno !== this.turno && this.rng() < x.sin.miracolo / 100) {
      x.miracoloTurno = this.turno; x.pv = 1;
      this._log(`Per pura fortuna ${x.c.nome} resta in piedi con 1 PV!`, { lato: l, cura: l, quanto: 1 });
      return;
    }
    if (x.sin.rinascita && !x.rialzato) {
      x.rialzato = true;
      if (this.rng() < x.sin.rinascita / 100) {
        x.pv = Math.max(1, Math.round(x.pvMax * .2));
        x.stati = {}; x.stordito = false;
        this._log(`${x.c.nome} non muore così facilmente: si rialza con ${x.pv} PV!`, { lato: l, cura: l, quanto: x.pv });
        return;
      }
    }
    // Sogni e Incubi (nov 2026): risveglio, quando una loro carta va KO la squadra si sveglia di colpo e guadagna energia
    if (x.sin.risveglio && !x.risvegliato) {
      x.risvegliato = true;
      const L = this.lati[l], prima = L.energia;
      L.energia = Math.min(ENERGIA_MAX, L.energia + x.sin.risveglio);
      if (L.energia > prima) this._log(`Risveglio! ${x.c.nome} cade, e la squadra si sveglia con +${L.energia - prima} energia.`, { lato: l, anim: "energia", su: l });
    }
    // Mitologia Norrena (nov 2026): Valhalla, chi cade combattendo colpisce un'ultima volta il nemico in campo
    // (v% dei PV massimi di chi cade). Esempio: carta da 160 PV con v = 12 → il nemico perde 19 PV.
    if (x.sin.valhalla && !x.valhalla) {
      x.valhalla = true;
      const o = this.attivo(1 - l);
      if (o && o.pv > 0) {
        const d = Math.max(1, Math.round(x.pvMax * x.sin.valhalla / 100));
        o.pv = Math.max(0, o.pv - d);
        this._log(`Valhalla! ${x.c.nome} cade combattendo: ${o.c.nome} perde ${d} PV.`, { lato: l, colpo: 1 - l, danno: d });
        if (o.pv <= 0) this._rialza(1 - l, o);
      }
    }
  }
  _cura(l, x, n) {
    if (this.campo === "tempio") n *= 2;
    const aglio = this.gv(1 - l, "aglio");   // graffito Aglio del nemico: le cure valgono meno
    if (aglio) n = Math.max(1, Math.round(n * (1 - aglio / 100)));
    if (this.turno >= TURNO_SIRENE) n = Math.round(n / 2);
    if (x.stati && x.stati.brucia) n = Math.max(1, Math.round(n / 2));   // nov 2026: chi brucia guarisce la metà
    const prima = x.pv;
    x.pv = Math.min(x.pvMax, x.pv + n);
    if (x.pv > prima) this._log(`${x.c.nome} recupera ${x.pv - prima} PV.`, { lato: l, cura: l, quanto: x.pv - prima });
  }

  _controllaKO() {
    for (const l of [0, 1]) {
      const a = this.attivo(l);
      if (a.pv <= 0 && !a.koAnnunciato) { a.koAnnunciato = true; this._log(`${a.c.nome} è KO!`, { lato: l, ko: l }); }
    }
    const finiti = [0, 1].filter(l => this.vivi(l).length === 0);
    if (finiti.length && this.vincitore < 0) {
      // doppio KO nello stesso momento (bruciature o sirene a fine turno): vince il giocatore
      this.vincitore = finiti.length === 2 ? 0 : 1 - finiti[0];
      if (finiti.length === 2) this._log("Doppio KO! Restate a terra tutti e due, ma l'ultimo a cadere è il nemico.", { avviso: true });
      this._log(this.vincitore === 0 ? "Hai vinto!" : "Hai perso.", { fine: true });
    }
  }

  // Guaritore: quando usa una cura, cura della metà anche la carta più ferita in panchina
  _curaPanchina(l, a, val) {
    if (a.c.ruolo !== "guaritore") return;
    const x = this.lati[l].squadra.filter(y => y !== a && y.pv > 0 && y.pv < y.pvMax).sort((p, q) => p.pv / p.pvMax - q.pv / q.pvMax)[0];
    if (x) this._cura(l, x, Math.max(1, Math.round(pvCura(x) * val / 200)));
  }

  _fineTurno() {
    // l'invisibilità dura un turno solo: se nessuno l'ha colpita, finisce qui
    for (const l of [0, 1]) { const a = this.attivo(l); if (a.nebbia && this.turno >= (a.nebbiaFino ?? this.turno)) { a.nebbia = false; this._log(`${a.c.nome} torna visibile.`, { lato: l }); } }
    for (const l of [0, 1]) {
      const L = this.lati[l], a = this.attivo(l);
      // Ninjago (sinergia e regola della Leggenda): in panchina si allenano e recuperano PV (stesse riduzioni delle altre cure)
      let monastero = 0;
      for (const x of L.squadra) {
        if (x === a || x.pv <= 0 || x.pv >= x.pvMax || !(x.sin && x.sin.monastero)) continue;
        let n = pvCura(x) * x.sin.monastero / 100;
        if (this.campo === "tempio") n *= 2;
        const aglio = this.gv(1 - l, "aglio"); if (aglio) n *= 1 - aglio / 100;
        if (this.turno >= TURNO_SIRENE) n /= 2;
        const prima = x.pv; x.pv = Math.min(x.pvMax, x.pv + Math.max(1, Math.round(n))); monastero += x.pv - prima;
      }
      if (monastero > 0) this._log(`In panchina si allenano al monastero: +${monastero} PV alla squadra.`, { lato: l });
      // Minecraft (sinergia e regola della Leggenda): ogni 2 turni in campo un pezzo d'armatura in più, fino a 4
      if (a.pv > 0 && a.sin && a.sin.armatura && (a.pezzi || 0) < 4) {
        a.turniCraft = (a.turniCraft || 0) + 1;
        if (a.turniCraft % 2 === 0) { a.pezzi = (a.pezzi || 0) + 1; this._log(`${a.c.nome} si costruisce un pezzo d'armatura (${a.pezzi}/4): −${a.pezzi * a.sin.armatura}% di danni subiti.`, { lato: l, anim: "scudo", su: l }); }
      }
      if (a.pv > 0) {
        const b = a.stati.brucia;
        if (b) {
          const dmg = Math.max(1, Math.round(pvCura(a) * b.val / 100 * (a.bruciaX || 1)));
          a.pv = Math.max(0, a.pv - dmg);
          this._log(`${a.c.nome} brucia: −${dmg} PV.`, { lato: l, colpo: l, danno: dmg, stile: "FOR", brucia: true });
          if (--b.turni <= 0) delete a.stati.brucia;
          this._rialza(l, a);
        }
        if (a.rad && a.pv > 0) {
          const dmg = Math.max(1, Math.round(pvCura(a) * a.rad * a.radV / 100));
          a.pv = Math.max(0, a.pv - dmg);
          this._log(`${a.c.nome} è radioattiva (${a.rad} ${a.rad === 1 ? "dose" : "dosi"}): −${dmg} PV.`, { lato: l, colpo: l, danno: dmg, stile: "VEL" });
          this._rialza(l, a);
        }
        // Natale (sinergia e regola della Leggenda): un regalo sotto l'albero
        if (a.sin && a.sin.regali && a.pv > 0 && this.rng() < a.sin.regali / 100) {
          L.energia = Math.min(ENERGIA_MAX, L.energia + 1);
          this._log(`🎁 ${a.c.nome} trova un regalo sotto l'albero: +1 energia.`, { lato: l, anim: "energia", su: l });
          if (a.pv < a.pvMax) this._cura(l, a, Math.max(1, Math.round(pvCura(a) * .1)));
        }
        // Rick & Morty (sinergia e regola della Leggenda): scambio di universo, chi sta peggio prende le percentuali di PV del nemico
        const o = this.attivo(1 - l);
        if (a.sin && a.sin.scambio && !a.scambiato && a.pv > 0 && o && o.pv > 0 && a.pv / a.pvMax + .1 < o.pv / o.pvMax && this.rng() < a.sin.scambio / 100) {
          const pa = a.pv / a.pvMax, po = o.pv / o.pvMax, primaO = o.pv, primaA = a.pv;
          a.scambiato = true;
          a.pv = Math.max(1, Math.round(a.pvMax * po)); o.pv = Math.max(1, Math.round(o.pvMax * pa));
          this._log(`Scambio di universo! ${a.c.nome} e ${o.c.nome} si scambiano i PV: ${a.c.nome} passa al ${Math.round(po * 100)}%, ${o.c.nome} al ${Math.round(pa * 100)}%.`, { lato: l, anim: "potenzia", su: l });
          this._log(`${a.c.nome} recupera ${a.pv - primaA} PV.`, { lato: l, cura: l, quanto: a.pv - primaA });
          this._log(`${o.c.nome} perde ${primaO - o.pv} PV.`, { lato: l, colpo: 1 - l, danno: primaO - o.pv });
        }
        if (a.rigenera && a.pv > 0 && a.pv < a.pvMax && !a.stati.brucia) this._cura(l, a, Math.max(1, Math.round(pvCura(a) * a.rigenera / 100)));
        if (a.sin && a.sin.rigenera && a.pv > 0 && a.pv < a.pvMax) this._cura(l, a, Math.max(1, Math.round(pvCura(a) * a.sin.rigenera / 100)));
        if (a.sin && a.sin.accumulo && a.pv > 0 && (a.carica_el || 0) < 5) { a.carica_el = (a.carica_el || 0) + 1; this._log(`${a.c.nome} si carica di energia elementale: +${String(Math.round(a.carica_el * a.sin.accumulo * 10) / 10).replace(".", ",")}% attacco.`, { lato: l, anim: "potenzia", su: l }); }
        const cuore = this.gv(l, "cuore");
        if (cuore && a.pv > 0 && a.pv < a.pvMax) this._cura(l, a, Math.max(1, Math.round(pvCura(a) * cuore / 100)));
        if (a.pv > 0 && a.c.ruolo === "guaritore") {
          this._cura(l, a, Math.round(pvCura(a) * 0.08));   // nov 2026: era il 5%
          for (const x of L.squadra) if (x !== a && x.pv > 0 && x.pv < x.pvMax) x.pv = Math.min(x.pvMax, x.pv + Math.round(x.pvMax * (this.turno >= TURNO_SIRENE ? 0.01 : 0.02)));
        }
        if (a.pv > 0 && this.campo === "lava") {
          const dmg = Math.max(1, Math.round(pvCura(a) * 0.02));
          a.pv = Math.max(0, a.pv - dmg);
          this._log(`La lava scotta: ${a.c.nome} perde ${dmg} PV.`, { lato: l, colpo: l, danno: dmg, brucia: true });
          this._rialza(l, a);
        }
        if (a.pv > 0 && this.turno >= TURNO_SIRENE) {
          const pct = 4 + 2 * (this.turno - TURNO_SIRENE);
          const dmg = Math.max(1, Math.round(pvCura(a) * pct / 100));
          a.pv = Math.max(0, a.pv - dmg);
          this._log(`Sirene in arrivo: ${a.c.nome} perde ${dmg} PV.`, { lato: l, colpo: l, danno: dmg }); this._rialza(l, a);
        }
      }
      for (const x of L.squadra) {
        for (const k of Object.keys(x.buff)) if (--x.buff[k].turni <= 0) delete x.buff[k];
        x.carica = false;
      }
      const extra = (a.pv > 0 && a.c.ruolo === "stratega") ? 1 : 0;
      // Fulmine dà +1 energia anche a inizio turno 4, Blackout ne toglie 1 al nemico
      const g4 = this.turno === 3 && L.graffito;
      const piu = g4 && L.graffito.id === "fulmine" ? 1 : 0, meno = this.turno === 3 && this.lati[1 - l].graffito && this.lati[1 - l].graffito.id === "blackout" ? 1 : 0;
      const spinta = L.spintaEnergia > 0 ? (L.spintaEnergia--, 1) : 0;   // sinergia Mafiosi: +1 a fine turno nei primi turni
      L.energia = Math.max(0, Math.min(ENERGIA_MAX, L.energia + ENERGIA_TURNO + extra + piu - meno + spinta));
    }
    this._controllaKO();
    this.turno++;
    if (this.vincitore < 0) {
      this._log(`— Turno ${this.turno} —`, { separatore: true });
      // nov 2026: a metà partita il campo cambia (non nella storia, dove il campo è quello della mappa)
      if (this.turno === TURNO_CAMBIO_CAMPO - 1 && !this.campoBloccato) this._log("Il cielo cambia: alla fine di questo turno cambierà anche il campo!", { avviso: true });
      if (this.turno === TURNO_CAMBIO_CAMPO && !this.campoBloccato) {
        const altri = ORDINE_CAMPI.filter(k => k !== this.campo), nuovo = altri[Math.floor(this.rng() * altri.length)];
        this.impostaCampo(nuovo);
        this._log(`Il campo cambia: ${CAMPI[nuovo].icona} ${CAMPI[nuovo].nome}! ${CAMPI[nuovo].desc}`, { campo: nuovo, avviso: true, cambioCampo: true });
      }
      if (this.turno === TURNO_SIRENE - 5) this._log("Tra 5 turni arrivano le sirene: da lì le cure valgono la metà e ogni turno si perdono PV. Conviene chiudere!", { avviso: true });
      if (this.turno === TURNO_SIRENE) this._log("Arrivano le sirene! Da ora le cure valgono la metà e ogni turno si perdono PV.", { avviso: true });
    }
  }

  // ---------------- Intelligenza del computer ----------------
  // abilita: 0..1 (quanto spesso sceglie la mossa migliore invece di una a caso)
  scegliAzione(l, abilita) {
    const L = this.lati[l], a = this.attivo(l), d = this.attivo(1 - l);
    const usabili = a.c.mosse.map((m, i) => i).filter(i => L.energia >= a.c.mosse[i].costo);
    if ((this.rngIA || this.rng)() > abilita) {
      if ((this.rngIA || this.rng)() < 0.15) return { tipo: "carica" };
      return { tipo: "mossa", i: usabili[Math.floor((this.rngIA || this.rng)() * usabili.length)] };
    }
    // Cambio se è in svantaggio di tipo: dalla difficoltà media in su (abilità ≥ 0,6) già sotto metà PV, come farebbe un giocatore.
    // Sceglie chi ha il vantaggio sul nemico (o almeno non è in svantaggio) e più PV; non cambia due turni di fila.
    const soglia = abilita >= 0.6 ? 0.5 : 0.35;
    if (a.pv / a.pvMax < soglia && multStile(d.c.stile, a.c.stile) > 1 && L.ultimoCambio !== this.turno - 1 && (this.rngIA || this.rng)() < (abilita >= 0.6 ? abilita * 0.85 : abilita * 0.5)) {
      let i = -1, top = -Infinity;
      L.squadra.forEach((x, k) => {
        if (k === L.attivo || x.pv <= 0 || multStile(d.c.stile, x.c.stile) > 1) return;
        const p = multStile(x.c.stile, d.c.stile) * 100 + x.pv / x.pvMax * 50;
        if (p > top) { top = p; i = k; }
      });
      if (i >= 0) { L.ultimoCambio = this.turno; return { tipo: "cambio", i }; }
    }
    let meglio = usabili[0], punti = -1;
    for (const i of usabili) {
      const p = this._valuta(l, a, d, a.c.mosse[i]);
      if (p > punti) { punti = p; meglio = i; }
    }
    // Se ha solo la mossa base e poca energia, a volte carica per la mossa finale
    if (a.c.mosse[meglio].costo === 0 && L.energia < 5 && L.energia >= 3 && (this.rngIA || this.rng)() < 0.3) return { tipo: "carica" };
    return { tipo: "mossa", i: meglio };
  }

  _valuta(l, a, d, m) {
    let p = 0;
    if (m.pot > 0) {
      p = this.calcolaDanno(l, a, d, m, false).danno * (m.colpi || 1);
      if (p >= d.pv) p += 100; // KO sicuro
    }
    const e = m.eff;
    if (e) {
      if (e.tipo === "cura") p += a.pv / a.pvMax < 0.6 ? a.pvMax * e.val / 100 : 2;
      if (e.tipo === "scudo") p += a.scudo ? 0 : 16;
      if (e.tipo === "nebbia") p += (a.nebbia || a.ultimaNebbia === this.turno - 1) ? 0 : 15;
      if (e.tipo === "potenzia") p += a.buff.att ? 0 : 22;
      if (e.tipo === "energia") p += this.lati[l].energia < 4 ? 16 : 4;
      if (e.tipo === "brucia") p += d.stati.brucia ? 0 : d.pvMax * e.val / 100 * e.turni * 0.7;
      if (e.tipo === "stordisci") p += d.stordito || d.immuneFino >= this.turno ? 0 : 20 * e.val / 100;
      if (e.tipo === "indebolisci") p += d.buff.debole ? 0 : 14;
      if (e.tipo === "ruba") p += 7 * e.val;
    }
    return p;
  }

  scegliSostituto(l) {
    const L = this.lati[l], d = this.attivo(1 - l);
    let meglio = -1, punti = -Infinity;
    L.squadra.forEach((x, i) => {
      if (x.pv <= 0) return;
      const p = multStile(x.c.stile, d.c.stile) * 100 + x.pv / x.pvMax * 50;
      if (p > punti) { punti = p; meglio = i; }
    });
    return meglio;
  }
}

if (typeof module !== "undefined") module.exports = { Battaglia, multStile, ENERGIA_MAX, valoreGraffito, GRAFFITI_COPPIE, OGGETTI_EFFETTI, sinergieDi, SINERGIE, applicaSinergie, MULTIVERSO, SOGLIE_SINERGIA, valSinergia, CAMPI, ORDINE_CAMPI };
