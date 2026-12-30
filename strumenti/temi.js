// I modi di giocare (30 dic 2026): quali carte appartengono a un tema e quali lo «pagano» (diventano forti solo lì).
// Li usano mazzi.js (costruisce i mazzi pronti) e bilancia.js (misura le carte dentro un mazzo fatto bene, non a caso:
// se no le carte da combo sembrano scarse, vengono gonfiate, e un mazzo costruito male diventa forte quanto uno buono).
// grosse: 5 = nel tema stanno bene anche tutte le carte che costano almeno 5.
module.exports = [
  { id: "sacrificio", nome: "Sacrificio", re: /kill>(mieDebole|altre|tutteQui)|D:|Od|mieUccise|morta|uccise2|riv\d|distrutte|morteTue/, paga: /Od|mieUccise|uccise2|riv\d|distrutte|morteTue|morta/, come: "Distruggi le tue stesse carte: alcune rinascono, altre diventano più forti a ogni caduto." },
  { id: "movimento", nome: "In movimento", re: /P:mob|M:|M\?|mosse|mosso|sp>altr|sp>io|Om/, paga: /mosse|Om|mosso|mosseTue/, come: "Le carte cambiano zona dopo essere state giocate: il nemico non sa mai dove finirai." },
  { id: "continui", nome: "Muro di Continui", re: /(^|& ?)C[:?]|continui|cont2|contX2/, paga: /continui|cont2|contX2/, come: "Carte che valgono finché restano in campo, protette da chi non le fa indebolire." },
  { id: "scoperta", nome: "Sorprese", re: /(^|& ?)S[:?]|scop|eco|rip/, paga: /scop|eco|S:rip|copiaS/, come: "Tutto succede quando le carte si girano. Con chi raddoppia gli «Alla scoperta» diventa esplosivo." },
  { id: "pedine", nome: "Invasione", re: /tok\d|pedine|Op|ped3/, paga: /pedine|Op|ped3|C?piena|S:\+\d>altre|S:\+\d>ovunque/, come: "Riempi le zone di pedine e poi rinforzale tutte insieme." },
  { id: "scarto", nome: "Butta via", re: /scart|X:|Os|ripesca|-1\*mano|manoPoca/, paga: /Os|scart2|\*scartate|ripesca|X:campo/, come: "Scarta le carte giuste: entrano in campo gratis o fanno danni dalla mano." },
  { id: "pazienza", nome: "Pazienza", re: /A:|>mano|\*mano|manoTanta/, paga: /A:|\*mano|manoTanta/, come: "Le carte migliorano mentre aspettano in mano. Conta scegliere quando giocarle." },
  { id: "crescita", nome: "Crescita", re: /(^|& ?)F[:?]|fine|scattaF|G[:?]|Go/, paga: /fine|scattaF/, come: "Giocate presto, salgono di potenza a ogni turno. Lente all'inizio, enormi alla fine." },
  { id: "bis", nome: "Il bis", re: /torna>(altr|mie)|rient|Or|manoT|torna>/, paga: /rient|Or/, come: "Riprendi le carte in mano, giocale scontate e fai scattare due volte le abilità." },
  { id: "lusso", nome: "Pezzi grossi", grosse: 5, re: /sc\d>|en\+|caro5|cari|zoneVinte|P:meno/, paga: /caro5|cari|zoneVinte|en\+2/, come: "Accumuli energia e sconti per calare carte enormi prima del tempo." },
  { id: "solitari", nome: "Uno contro tutti", re: /solo|altroveSole|neQui/, paga: /solo|altroveSole/, come: "Una carta sola per zona, giocata dove pensi che stia per giocare il nemico." },
];
