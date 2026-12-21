// ============================================================
//  STORIA · LIVELLO LEGGENDA
//  Si sblocca battendo il boss finale della storia normale. Stessi capitoli, stesse tappe e stessi nemici,
//  ma tutti al livello 30 con la lode (poi anche olografici e Ultra), un computer che gioca meglio
//  e, in ogni capitolo, una regola speciale che cambia il modo di giocare.
//  Progressi separati (S.leggenda): stelle, scrigni e tappe viste hanno il loro registro.
// ============================================================

// nov 2026: un consiglio per ogni regola, su come scegliere la squadra o come giocare (si vede sopra la mappa e nella tappa)
const CONSIGLI_LEGGENDA = {
  c1: "Nei primi turni arrivano subito mosse forti: apri con una carta resistente (Tank o Difesa) e porta una Stratega per recuperare energia.",
  c2: "Sotto metà dei PV diventano pericolosi: tieni l'energia per la mossa forte e finiscili appena scendono sotto la metà.",
  c3: "Rompi l'armatura con una mossa gratis o debole, poi colpisci forte. Le mosse a più colpi (×2, ×3) la consumano col primo colpetto.",
  c4: "Si curano a ogni turno: servono danni continui. Bruciature e carte Forza chiudono la partita prima che recuperino.",
  c5: "Un po' di tutto: un Tank per reggere l'inizio, una mossa debole per togliere lo scudo e attaccanti forti per battere la cura.",
  c6: "Le bruciature fanno male il doppio: porta un Guaritore e cambia la carta bruciata prima che perda troppi PV.",
  c7: "Niente zaino: porta un Guaritore e una Stratega, che fanno il lavoro di cibo e lattine.",
  c8: "Parti con meno energia: una Stratega e le mosse gratis forti ti salvano nei primi turni.",
  c9: "Attaccano quasi sempre per primi: metti in campo carte che reggono il primo colpo (Tank, Difesa alta).",
  c10: "Stordire e indebolire non funziona: lascia a casa chi vive di quegli effetti e porta danni puri o bruciature.",
  c11: "Più danni fanno, più si curano: Difesa alta e Carica (−30% danni subiti) ti fanno perdere meno PV e li curano meno.",
  c12: "I primi 4 turni sono i più duri: entra con una carta resistente e passa agli attaccanti quando l'energia nemica si calma.",
  c13: "Nemici più forti in tutto: porta le carte di livello più alto e sfrutta il vantaggio di tipo (+30% di danni).",
  c14: "I critici fanno malissimo, ma chi è in svantaggio di tipo non fa critici: scegli carte che battono il tipo dei nemici.",
  c15: "Al primo turno arriva subito la mossa più forte: apri con la carta più resistente, non con l'attaccante migliore.",
  c16: "Fanno tanti critici, ma in svantaggio di tipo non ne fanno: porta carte che battono il loro tipo (guarda le frecce ▲).",
  c17: "Qui il tipo conta poco: punta sulle carte più forti di statistiche (livello alto, lode) più che sul vantaggio di tipo.",
  c18: "Ogni tanto un colpo va a vuoto: meglio tante mosse medie che puntare tutta l'energia su una sola mossa da 5.",
  c19: "Più restano in campo, più picchiano: mandali KO in fretta con le mosse forti, non tirarla per le lunghe.",
  c20: "Un nemico può rialzarsi dopo il KO: tieni un po' di energia per il colpo di grazia.",
  c21: "I tuoi effetti valgono la metà: porta carte che fanno danni puri più che bruciature e stordimenti.",
  c22: "Colpiscono spesso due volte: Difesa alta e Carica riducono anche il secondo colpo.",
  c23: "Quando rientrano si curano: mandali KO uno alla volta senza lasciarli a metà.",
  c24: "Il primo colpo di ogni nemico appena entrato è fortissimo: quando ne cade uno, tieni in campo una carta resistente.",
  c25: "Sotto il 35% dei PV diventano duri: tieni la mossa forte per portarli da un terzo dei PV dritti a zero.",
  c26: "Più nemici cadono, più gli ultimi picchiano: conserva PV e Guaritore per la fine della partita.",
  c27: "Quando hanno 5 energia arriva il colpo forte: in quel momento usa Carica o metti in campo la carta più resistente.",
  c28: "Un nemico può restare a 1 PV: le mosse a più colpi o una mossa gratis finiscono il lavoro.",
  c29: "In vantaggio di tipo picchiano fortissimo: non lasciare in campo una carta che il nemico batte (guarda ▲▼ in panchina) e cambia.",
  c30: "A volte salti il turno quando entra un nemico: porta carte resistenti e non restare con pochi PV contando sul turno dopo.",
  c43: "Più i nemici restano in campo, più si costruiscono l'armatura: colpiscili subito forte, e se uno è già corazzato fallo uscire con uno stordimento o mandalo KO con mosse che passano lo scudo.",
  c44: "Attenzione alla velocità dei nemici: quando sono più veloci della tua carta infliggono il 12% di danni in più. Controlla le statistiche e cambia carta per evitare di affrontarli in svantaggio.",
  c45: "Finché hanno almeno il 70% dei PV i nemici colpiscono più forte: apri con le tue mosse più potenti per farli scendere subito sotto quella soglia, e quando ne entra uno nuovo, ancora intatto, non lasciargli il tempo di attaccare per primo.",
  c42: "Le carte nemiche in panchina recuperano PV a ogni turno: non lasciarne a metà vita, finisci quella in campo e poi colpisci forte, con mosse a più colpi e bruciature.",
  c41: "I nemici si trasformano con la loro prima mossa da 5 energia e da lì picchiano più forte e incassano meno: mandali KO prima che arrivino a 5 energia, oppure rallentali con stordimenti e furti di energia.",
  c40: "I nemici chiudono spesso la tua carta in una bolla e il suo colpo dopo fa metà danni: in quel turno usa una mossa che non attacca (scudo, cura, potenziamento) o Carica, e attacca forte quando la bolla è scoppiata.",
  c39: "Quando un nemico sta peggio della tua carta può scambiarsi i PV con lei: non lasciarlo a metà, finiscilo in fretta con mosse forti o a più colpi, e tieni un guaritore per rimetterti in piedi dopo uno scambio.",
  c38: "I nemici trovano spesso regali che danno energia e PV: non tirarla per le lunghe, porta le carte più forti subito e chiudi le battaglie con le mosse da 5 prima che i regali si accumulino.",
  c37: "Ogni colpo nemico ti lascia una dose di radiazioni che ti consuma a fine turno: dopo un paio di colpi cambia la carta (in panchina non perde PV) e usa le carte che curano per rimetterla in sesto.",
  c36: "I nemici rifanno spesso le mosse forti senza pagare l'energia: tieni sempre in campo una carta che regge un colpo da 5, e usa le tue mosse che stordiscono o indeboliscono appena una carta nemica arriva a 5 di energia.",
  c35: "Chi ti manda KO una carta fa un level up e picchia più forte: non lasciargli fare KO a catena, cambia la carta ferita prima che cada e manda giù per primo il nemico che ha già fatto un level up.",
  c34: "Ogni nemico che cade colpisce un'ultima volta la tua carta in campo: non dare il colpo di grazia con una carta a pochi PV, e cura o cambia chi è ferito prima di finirli.",
  c33: "Ogni nemico che cade ricarica la sua squadra: subito dopo un KO il prossimo entra pronto alla mossa forte. Tieni in campo la carta più resistente o usa Carica appena ne mandi giù uno.",
  c32: "Una parte di ogni colpo ti torna addosso: tieni d'occhio i PV della carta che attacca, cambiala prima che cada e porta un Guaritore. Le mosse con effetti (bruciature, indebolimento) fanno male senza rimbalzare troppo.",
  c31: "Ti rubano energia colpendoti: spendila presto invece di accumularla per la mossa da 5, e porta chi schiva o para (Schivatore, Star Wars) o una Stratega per rifarla.",
};
// Le regole speciali: una per capitolo (la chiave è l'id del capitolo). Valgono per i nemici, alcune anche per te.
// Usano gli stessi meccanismi delle sinergie e del boss del giorno: x.sin.* (vedi motore.js), scudo, furia, energia.
const REGOLE_LEGGENDA = {
  c1:  { ico: "💼", nome: "Il racket", desc: "I nemici partono con 2 energia in più.", applica: B => { B.lati[1].energia += 2; } },
  c2:  { ico: "🔥", nome: "Spirito combattivo", desc: "Sotto metà dei PV i nemici fanno il 25% di danni in più.", applica: B => nemici(B, x => { x.furia = 25; }) },
  c3:  { ico: "🛡️", nome: "Armature", desc: "Il primo colpo che ogni nemico subisce fa il 45% di danni in meno.", applica: B => nemici(B, x => { x.scudo = 45; }) },
  c4:  { ico: "✨", nome: "Benedizione dell'Olimpo", desc: "A fine turno i nemici in campo recuperano il 4% dei PV.", applica: B => nemici(B, x => { x.sin.rigenera = (x.sin.rigenera || 0) + 4; }) },
  c6:  { ico: "🪄", nome: "Fuoco magico", desc: "Le bruciature dei nemici ti fanno il doppio dei danni.", applica: B => B.lati[0].squadra.forEach(x => { x.bruciaX = 2; }) },
  c7:  { ico: "📦", nome: "Merce sequestrata", desc: "Il tuo zaino resta chiuso: niente oggetti in questa battaglia.", applica: B => { B.zaino = null; } },
  c8:  { ico: "🏜️", nome: "Tempesta di sabbia", desc: "Parti con 1 energia in meno; i nemici con 1 in più.", applica: B => { B.lati[0].energia = Math.max(0, B.lati[0].energia - 1); B.lati[1].energia += 1; } },
  c9:  { ico: "🎠", nome: "Giostra impazzita", desc: "I nemici hanno 6 di velocità in più: attaccano quasi sempre per primi.", applica: B => nemici(B, x => { x.vel += 6; }) },
  c10: { ico: "🌋", nome: "Pelle di magma", desc: "I nemici non si fanno stordire né indebolire.", applica: B => nemici(B, x => { x.immuneEffetti = true; }) },
  c11: { ico: "🩸", nome: "Sete di anime", desc: "I nemici recuperano in PV il 15% dei danni che fanno.", applica: B => nemici(B, x => { x.sin.vampiro = (x.sin.vampiro || 0) + 15; }) },
  c12: { ico: "⏰", nome: "Straordinari", desc: "Nei primi 4 turni i nemici guadagnano 1 energia in più a fine turno.", applica: B => { B.lati[1].spintaEnergia = (B.lati[1].spintaEnergia || 0) + 4; } },
  c16: { ico: "🍩", nome: "D'oh!", desc: "I nemici fanno colpi critici molto più spesso (+18%).", applica: B => nemici(B, x => { x.sin.crit = (x.sin.crit || 0) + 18; }) },
  c17: { ico: "🫧", nome: "Barbatrucco", desc: "Per i nemici lo svantaggio di tipo pesa la metà, in attacco e in difesa.", applica: B => nemici(B, x => { x.sin.forma = Math.max(x.sin.forma || 0, 50); }) },
  c18: { ico: "🌌", nome: "Il lato oscuro", desc: "I nemici parano il 10% degli attacchi (niente danni né effetti).", applica: B => nemici(B, x => { x.sin.para = (x.sin.para || 0) + 10; }) },
  c19: { ico: "🌀", nome: "Furia degli elementi", desc: "Restando in campo i nemici si caricano: +7% di attacco a ogni fine turno, fino a 5 volte.", applica: B => nemici(B, x => { x.sin.accumulo = Math.max(x.sin.accumulo || 0, 7); }) },
  c20: { ico: "🧛", nome: "Non morti", desc: "La prima volta che vanno KO i nemici hanno il 30% di probabilità di rialzarsi.", applica: B => nemici(B, x => { x.sin.rinascita = Math.max(x.sin.rinascita || 0, 30); }) },
  c21: { ico: "🤖", nome: "Schermatura", desc: "I nemici respingono metà dei tuoi effetti (bruciatura, stordimento, indebolimento, furto di energia).", applica: B => nemici(B, x => { x.sin.schermo = Math.max(x.sin.schermo || 0, 50); }) },
  c22: { ico: "🃏", nome: "Asso nella manica", desc: "Il 22% degli attacchi nemici fa «Scopa!» e colpisce una seconda volta a metà danni.", applica: B => nemici(B, x => { x.sin.fortuna = Math.max(x.sin.fortuna || 0, 22); }) },
  c23: { ico: "🏠", nome: "Giocano in casa", desc: "Quando entrano in campo i nemici recuperano il 20% dei PV massimi.", applica: B => nemici(B, x => { x.sin.ospitalita = Math.max(x.sin.ospitalita || 0, 20); }) },
  c24: { ico: "🤠", nome: "Pistola facile", desc: "Il primo attacco di ogni nemico appena entrato in campo fa il 35% di danni in più.", applica: B => nemici(B, x => { x.sin.duello = Math.max(x.sin.duello || 0, 35); x.pronta = true; }) },
  c25: { ico: "☢️", nome: "Sopravvissuti", desc: "Sotto il 35% dei PV i nemici subiscono il 40% di danni in meno.", applica: B => nemici(B, x => { x.sin.sopravvive = Math.max(x.sin.sopravvive || 0, 40); }) },
  c26: { ico: "⛩️", nome: "Bushidō", desc: "Per ogni compagno già KO i nemici fanno il 10% di danni in più.", applica: B => nemici(B, x => { x.sin.onore = Math.max(x.sin.onore || 0, 10); }) },
  c27: { ico: "🎪", nome: "Gran finale", desc: "I nemici partono con 1 energia in più e le loro mosse da 5 energia fanno il 25% di danni in più.", applica: B => { B.lati[1].energia += 1; nemici(B, x => { x.sin.finale = Math.max(x.sin.finale || 0, 25); }); } },
  c28: { ico: "🍀", nome: "Fortuna sfacciata", desc: "Quando un colpo li manderebbe KO, i nemici hanno il 25% di probabilità di restare in piedi con 1 PV.", applica: B => nemici(B, x => { x.sin.miracolo = Math.max(x.sin.miracolo || 0, 25); }) },
  c29: { ico: "🎨", nome: "Contrasti", desc: "Quando colpiscono in vantaggio di tipo, i nemici fanno il 40% di danni in più.", applica: B => nemici(B, x => { x.sin.contrasto = Math.max(x.sin.contrasto || 0, 40); }) },
  c30: { ico: "🖼️", nome: "Capolavori", desc: "Quando un nemico entra in campo hai il 35% di probabilità di restare incantato e saltare il turno.", applica: B => nemici(B, x => { x.sin.incanto = Math.max(x.sin.incanto || 0, 35); }) },
  c31: { ico: "🏴", nome: "All'arrembaggio", desc: "Quando un attacco nemico va a segno, il 25% delle volte ti ruba 1 energia.", applica: B => nemici(B, x => { x.sin.bottino = Math.max(x.sin.bottino || 0, 25); }) },
  c32: { ico: "🧿", nome: "Malocchio", desc: "Quando colpisci un nemico, il 25% delle volte metà dei danni torna indietro sulla tua carta.", applica: B => nemici(B, x => { x.sin.malocchio = Math.max(x.sin.malocchio || 0, 25); }) },
  c33: { ico: "💤", nome: "Incubo ricorrente", desc: "Quando un nemico va KO, la sua squadra guadagna 2 energia.", applica: B => nemici(B, x => { x.sin.risveglio = Math.max(x.sin.risveglio || 0, 2); }) },
  c34: { ico: "🪓", nome: "Ragnarök", desc: "Quando un nemico va KO, colpisce un'ultima volta la tua carta in campo (il 15% dei suoi PV massimi).", applica: B => nemici(B, x => { x.sin.valhalla = Math.max(x.sin.valhalla || 0, 15); }) },
  c43: { ico: "⛏", nome: "Armatura", desc: "Ogni 2 turni in campo un nemico si costruisce un pezzo d'armatura (fino a 4): ogni pezzo toglie il 12% dei danni che subisce.", applica: B => nemici(B, x => { x.sin.armatura = Math.max(x.sin.armatura || 0, 12); }) },
  c44: { ico: "🏎", nome: "Sorpasso", desc: "Quando un nemico è più veloce della tua carta in campo, infligge il 12% di danni in più.", applica: B => nemici(B, x => { x.sin.sorpasso = Math.max(x.sin.sorpasso || 0, 12); }) },
  c45: { ico: "👜", nome: "Look impeccabile", desc: "Finché un nemico ha almeno il 70% dei PV, infligge il 12% di danni in più.", applica: B => nemici(B, x => { x.sin.impeccabile = Math.max(x.sin.impeccabile || 0, 12); }) },
  c42: { ico: "⛩", nome: "Monastero", desc: "A fine turno le carte nemiche in panchina recuperano il 10% dei PV massimi.", applica: B => nemici(B, x => { x.sin.monastero = Math.max(x.sin.monastero || 0, 10); }) },
  c41: { ico: "🧚", nome: "Trasformazione", desc: "La prima volta che un nemico usa la mossa da 5 energia si trasforma: per il resto della battaglia fa +20% di danni e ne subisce il 10% in meno.", applica: B => nemici(B, x => { x.sin.trasforma = Math.max(x.sin.trasforma || 0, 20); }) },
  c40: { ico: "🧽", nome: "Bolle", desc: "Dopo un attacco nemico, il 30% delle volte la tua carta resta chiusa in una bolla: il suo prossimo attacco fa metà dei danni.", applica: B => nemici(B, x => { x.sin.bolle = Math.max(x.sin.bolle || 0, 30); }) },
  c39: { ico: "🧪", nome: "Scambio di universo", desc: "A fine turno, se il nemico in campo ha meno PV della tua carta (in percentuale), il 40% delle volte vi scambiate le percentuali di PV (una volta sola per ogni nemico).", applica: B => nemici(B, x => { x.sin.scambio = Math.max(x.sin.scambio || 0, 40); }) },
  c38: { ico: "🎁", nome: "Regali per tutti", desc: "A fine turno, il 40% delle volte il nemico in campo trova un regalo sotto l'albero: +1 energia e cura il 10% dei PV.", applica: B => nemici(B, x => { x.sin.regali = Math.max(x.sin.regali || 0, 40); }) },
  c37: { ico: "🛸", nome: "Radiazioni", desc: "Ogni colpo nemico lascia una dose di radiazioni sulla tua carta (fino a 3): a fine turno perde il 2% dei PV massimi per ogni dose.", applica: B => nemici(B, x => { x.sin.radiazioni = Math.max(x.sin.radiazioni || 0, 2); }) },
  c36: { ico: "🎭", nome: "Il bis", desc: "Quando un nemico usa una mossa da 2 o più energia, il 35% delle volte il pubblico chiede il bis e l'energia gli torna indietro.", applica: B => nemici(B, x => { x.sin.bis = Math.max(x.sin.bis || 0, 35); }) },
  c35: { ico: "👾", nome: "Level up", desc: "Quando un nemico manda KO una tua carta fa un level up: +20% di danni per ogni level up, fino a 3.", applica: B => nemici(B, x => { x.sin.livello = Math.max(x.sin.livello || 0, 20); }) },
  c13: { ico: "🪞", nome: "Lo specchio", desc: "I nemici hanno il 10% in più di PV, attacco e difesa.", applica: B => nemici(B, x => { x.pvMax = Math.round(x.pvMax * 1.1); x.pv = x.pvMax; x.att *= 1.1; x.dif *= 1.1; }) },
  c14: { ico: "🚂", nome: "A tutta velocità", desc: "I nemici fanno più critici (+10%) e i loro critici fanno il doppio dei danni.", applica: B => nemici(B, x => { x.sin.crit = (x.sin.crit || 0) + 10; x.sin.critX = Math.max(x.sin.critX || 1.5, 2); }) },
  c15: { ico: "⏳", nome: "Il tempo si ferma", desc: "I nemici partono con 5 energia: possono usare subito la mossa più forte.", applica: B => { B.lati[1].energia = Math.max(B.lati[1].energia, 5); } },
  c5:  { ico: "👑", nome: "Tutti contro di te", desc: "Un po' di tutto: i nemici partono con 2 energia in più, recuperano il 2% dei PV a turno e il primo colpo che subiscono fa il 30% in meno.",
         applica: B => { B.lati[1].energia += 2; nemici(B, x => { x.sin.rigenera = (x.sin.rigenera || 0) + 2; x.scudo = Math.max(x.scudo || 0, 30); }); } },
};
function nemici(B, f) { for (const x of B.lati[1].squadra) { x.sin = x.sin || {}; f(x); } }

// TARATURA_LEGGENDA: per ogni tappa, di quanto sono più forti (+) o più deboli (−) i nemici, in % su PV e attacco.
// Calcolata con una simulazione (controlli/leggenda.js, 300 partite per prova): una squadra «da fine gioco» (tutte al 30
// con la lode: 3 leggendarie + 2 epiche, oppure 5 carte di una serie) vince circa il 68% della prima tappa, poi sempre
// meno, fino al 12-14% contro il boss finale; i boss di ogni capitolo sono la tappa più dura del capitolo.
// Misurata di nuovo con 500 partite nuove: in media a 2,5 punti dal bersaglio. Le regole contano già: per esempio
// nel capitolo 4 (rigenerazione) i nemici sono più deboli del 10%, nel 7 (zaino chiuso… che il simulatore non usa) più forti.
// Si ricalcola con: node controlli/leggenda.js 300 0 2 & node controlli/leggenda.js 300 1 2 (unire i due JSON).
const TARATURA_LEGGENDA = {
  "c1-0": 26, "c1-1": 15, "c1-2": 19, "c1-3": 6, "c1-4": 2, "c1-5": -2,
  "c2-0": 17, "c2-1": 6, "c2-2": 15, "c2-3": 7, "c2-4": -1, "c2-5": -2,
  "c3-0": 17, "c3-1": -1, "c3-2": 3, "c3-3": 17, "c3-4": -11, "c3-5": -7,
  "c4-0": -3, "c4-1": 1, "c4-2": -10, "c4-3": 3, "c4-4": -11, "c4-5": -13,
  "c6-0": 26, "c6-1": 25, "c6-2": 8, "c6-3": -7, "c6-4": 1, "c6-5": -13,
  "c7-0": 28, "c7-1": 27, "c7-2": 35, "c7-3": 7, "c7-4": 12, "c7-5": 2,
  "c8-0": 26, "c8-1": 18, "c8-2": 8, "c8-3": 27, "c8-4": 2, "c8-5": 3,
  "c9-0": 27, "c9-1": 27, "c9-2": 12, "c9-3": 10, "c9-4": -2, "c9-5": -1,
  "c10-0": 29, "c10-1": 23, "c10-2": -1, "c10-3": 19, "c10-4": 10, "c10-5": 6,
  "c11-0": 11, "c11-1": 10, "c11-2": 11, "c11-3": 6, "c11-4": 3, "c11-5": 6,
  "c12-0": 11, "c12-1": 9, "c12-2": -2, "c12-3": -3, "c12-4": -4, "c12-5": -8,
  "c16-0": 5, "c16-1": -8, "c16-2": 3, "c16-3": 9, "c16-4": -11, "c16-5": 1,
  "c17-0": 20, "c17-1": 14, "c17-2": 8, "c17-3": 7, "c17-4": -3, "c17-5": -3,
  "c18-0": 6, "c18-1": 9, "c18-2": 2, "c18-3": -7, "c18-4": -4, "c18-5": 14,
  "c19-0": 15, "c19-1": 15, "c19-2": 4, "c19-3": 15, "c19-4": 12, "c19-5": -5,
  "c20-0": 11, "c20-1": 19, "c20-2": 15, "c20-3": 8, "c20-4": -8, "c20-5": 4,
  "c21-0": 24, "c21-1": 18, "c21-2": 19, "c21-3": 8, "c21-4": 3, "c21-5": -1,
  "c22-0": 22, "c22-1": 29, "c22-2": 17, "c22-3": 6, "c22-4": 14, "c22-5": 1,
  "c23-0": 20, "c23-1": 20, "c23-2": 23, "c23-3": 18, "c23-4": 7, "c23-5": -1,
  "c24-0": 23, "c24-1": 20, "c24-2": 10, "c24-3": 11, "c24-4": 5, "c24-5": 1,
  "c25-0": 27, "c25-1": 22, "c25-2": 15, "c25-3": 7, "c25-4": -2, "c25-5": 0,
  "c26-0": 15, "c26-1": 21, "c26-2": 17, "c26-3": 16, "c26-4": -1, "c26-5": -1,
  "c27-0": 23, "c27-1": 17, "c27-2": 4, "c27-3": 3, "c27-4": -5, "c27-5": -10,
  "c28-0": 23, "c28-1": 20, "c28-2": 7, "c28-3": 10, "c28-4": -4, "c28-5": -1,
  "c29-0": 11, "c29-1": 19, "c29-2": 11, "c29-3": 15, "c29-4": 10, "c29-5": 2,
  "c30-0": 24, "c30-1": 25, "c30-2": 15, "c30-3": 4, "c30-4": -3, "c30-5": -4,
  "c31-0": 35, "c31-1": 25, "c31-2": 23, "c31-3": 8, "c31-4": 1, "c31-5": 2,
  "c32-0": 29, "c32-1": 25, "c32-2": 20, "c32-3": 1, "c32-4": 0, "c32-5": 2,
  "c33-0": 35, "c33-1": 30, "c33-2": 20, "c33-3": 7, "c33-4": -3, "c33-5": 7,
  "c34-0": 30, "c34-1": 29, "c34-2": 19, "c34-3": 8, "c34-4": 1, "c34-5": -3,
  "c35-0": 27, "c35-1": 37, "c35-2": 26, "c35-3": 21, "c35-4": 2, "c35-5": 1,
  "c36-0": 30, "c36-1": 29, "c36-2": 21, "c36-3": 12, "c36-4": -5, "c36-5": -5,
  "c37-0": 34, "c37-1": 24, "c37-2": 27, "c37-3": 17, "c37-4": 9, "c37-5": 1,
  "c38-0": 34, "c38-1": 20, "c38-2": 27, "c38-3": 5, "c38-4": 2, "c38-5": 4,
  "c39-0": 25, "c39-1": 27, "c39-2": 14, "c39-3": 12, "c39-4": 3, "c39-5": 3,
  "c40-0": 39, "c40-1": 35, "c40-2": 25, "c40-3": 24, "c40-4": 14, "c40-5": -2,
  "c41-0": 26, "c41-1": 24, "c41-2": 15, "c41-3": 13, "c41-4": 18, "c41-5": -2,
  "c42-0": 28, "c42-1": 44, "c42-2": 16, "c42-3": 17, "c42-4": 4, "c42-5": 0,
  "c43-0": 37, "c43-1": 18, "c43-2": 25, "c43-3": 16, "c43-4": 16, "c43-5": 2,
  "c44-0": 17, "c44-1": 5, "c44-2": 20, "c44-3": 2, "c44-4": 18, "c44-5": 6,
  "c45-0": 20, "c45-1": 20, "c45-2": 29, "c45-3": 22, "c45-4": 9, "c45-5": 1,
  "c13-0": 1, "c13-1": 2, "c13-2": -10, "c13-3": 1, "c13-4": -9, "c13-5": 17,
  "c14-0": 20, "c14-1": 10, "c14-2": -3, "c14-3": 14, "c14-4": 19, "c14-5": 3,
  "c15-0": 33, "c15-1": 8, "c15-2": 12, "c15-3": -8, "c15-4": 15, "c15-5": 9,
  "c5-0": 0, "c5-1": -1, "c5-2": 6, "c5-3": 3, "c5-4": -18, "c5-5": -8,
};

const Leggenda = (() => {
  const N_TAPPE = 6;
  // dove sei nella Leggenda, da 0 (prima tappa) a 1 (boss finale)
  const avanzamento = (k, i) => (k * N_TAPPE + i) / (STORIA.length * N_TAPPE - 1);
  const regola = k => Object.assign({ consiglio: CONSIGLI_LEGGENDA[STORIA[k].id] || "" }, REGOLE_LEGGENDA[STORIA[k].id] || { ico: "", nome: "", desc: "", applica: () => {} });
  // nov 2026: la Leggenda era troppo dura (con le carte al massimo le 3 stelle erano quasi impossibili): tutte le tappe
  // sono più leggere di 40 punti rispetto alla taratura. Esempio: una tappa tarata a +10 (nemici più forti del 10%) ora è a
  // −30 (nemici al 70% di PV e attacco). Con questo e le stelle nuove (3 stelle con al massimo un KO) una squadra da fine gioco
  // fa 3 stelle circa una volta su 2 nelle tappe normali, e nei boss finali una volta su 4-5.
  const ALLEGGERITA = 40;
  const forza = (k, i) => (TARATURA_LEGGENDA[`${STORIA[k].id}-${i}`] || 0) - ALLEGGERITA;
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
      liv: [LIVELLO_MAX, LIVELLO_MAX], abilita: Math.min(1, .9 + .1 * p), forza: forza(k, i),
      monete, framm, potU, bustina, bustine: 1, leggenda: true,
    });
  }
  // la battaglia: regola del capitolo e forza della tappa (anche per chi guarda: tutto deterministico)
  function prepara(B, k, i) {
    const f = 1 + forza(k, i) / 100;
    if (f !== 1) nemici(B, x => { x.pvMax = Math.max(1, Math.round(x.pvMax * f)); x.pv = x.pvMax; x.att *= f; });
    regola(k).applica(B);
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
  return { tappa, prepara, regola, scrigni, avanzamento, moneteArretrate };
})();
if (typeof module !== "undefined") module.exports = { REGOLE_LEGGENDA, TARATURA_LEGGENDA };
