// ============================================================
//  MAPPE DEI CAPITOLI DELLA STORIA
//  Ogni capitolo ha una mappa grande (1800 × 1200) disegnata in SVG,
//  con luoghi e nomi, e una nebbia (canvas) che si dirada attorno
//  alle tappe scoperte.
// ============================================================

const MappeStoria = (() => {
  const W = 1800, H = 1200;

  // Posizione delle 6 tappe su ogni mappa
  const NODI = [
    [[230, 1010], [540, 850], [870, 985], [1140, 700], [1430, 860], [1590, 370]],   // città
    [[1560, 1000], [1250, 870], [960, 990], [760, 700], [470, 820], [330, 340]],    // isola
    [[200, 640], [480, 910], [800, 700], [1070, 960], [1340, 660], [1600, 300]],    // metropoli
    [[320, 1060], [650, 975], [930, 820], [1230, 900], [1120, 570], [900, 230]],    // Olimpo
    [[250, 1070], [600, 900], [1150, 960], [1060, 640], [700, 440], [1020, 250]],   // castello
    [[240, 1010], [530, 800], [860, 960], [1160, 700], [1570, 330], [990, 330]],    // porto
    [[200, 1020], [560, 880], [900, 1010], [1190, 730], [870, 470], [1460, 280]],   // deserto
    [[220, 1040], [540, 870], [870, 990], [1170, 760], [880, 520], [1460, 330]],    // luna park
    [[250, 1060], [570, 900], [920, 990], [1230, 790], [1010, 560], [900, 250]],    // vulcano
    [[200, 1050], [520, 860], [880, 990], [1250, 830], [1420, 480], [900, 240]],    // Inferi
    [[230, 1000], [520, 760], [880, 950], [1190, 690], [1480, 890], [1560, 330]],   // città dei mestieri
    [[220, 1000], [540, 820], [880, 980], [1180, 720], [1470, 900], [1560, 360]],   // Springfield
    [[200, 980], [520, 780], [860, 960], [1160, 700], [1480, 860], [1300, 340]],   // casa dei Barbapapà
    [[220, 980], [560, 840], [900, 1000], [1200, 760], [1520, 900], [1380, 330]],   // galassia lontana lontana
    [[260, 1000], [620, 860], [360, 560], [960, 820], [1420, 880], [1380, 360]],    // regno degli elementi
    [[240, 1010], [620, 920], [1020, 1040], [1300, 820], [640, 620], [1500, 480]],   // notte delle creature
    [[220, 1030], [580, 880], [960, 1020], [1210, 760], [820, 520], [1500, 330]],    // città del futuro
    [[300, 900], [620, 1000], [1060, 980], [1440, 760], [1020, 420], [520, 300]],     // tavolo da gioco
    [[900, 228], [685, 824], [1055, 400], [1600, 352], [880, 150], [515, 328]],       // giro del mondo
    [[250, 980], [640, 920], [1040, 1000], [1440, 890], [1250, 560], [610, 236]],     // Far West
    [[200, 1060], [600, 900], [1000, 1000], [1420, 900], [1265, 580], [625, 410]],    // zona rossa (Apocalisse)
    [[240, 1000], [620, 860], [1020, 980], [1480, 760], [1150, 540], [640, 300]],     // santuario della luna rossa (Mitologia Giapponese)
    [[220, 1040], [560, 840], [980, 1000], [1440, 820], [1300, 480], [880, 600]],     // circo tra le stelle (Circo Intergalattico)
    [[200, 1040], [560, 860], [1000, 1000], [1440, 860], [1360, 500], [820, 380]],     // Olimpo degli inutili (Dei Inutili)
    [[220, 1040], [560, 880], [1000, 1020], [1460, 860], [1320, 480], [760, 360]],     // l'Italia a colori (Colori)
    [[220, 1040], [580, 860], [1020, 1010], [1460, 840], [1340, 460], [780, 340]],     // il museo dei capolavori (Opere d'Arte)
    [[230, 1010], [600, 830], [1010, 990], [1450, 860], [1460, 470], [880, 300]],     // i sette mari (Pirati)
    [[220, 1030], [600, 860], [1010, 1010], [1440, 850], [1300, 470], [760, 330]],     // la notte delle leggende (Leggende Italiane)
    [[240, 1020], [620, 850], [1040, 1000], [1460, 840], [1380, 460], [820, 300]],     // il mondo dei sogni (Sogni e Incubi)
    [[230, 1020], [610, 860], [1030, 1010], [1450, 850], [1360, 470], [830, 290]],     // il Ragnarök (Mitologia Norrena)
    [[230, 1020], [610, 860], [1030, 1010], [1450, 850], [1360, 470], [830, 290]],     // Game Over (Arcade 8-bit)
    [[230, 1020], [610, 860], [1030, 1010], [1450, 850], [1360, 470], [830, 290]],     // Il Gran Teatro (Commedia dell'Arte)
    [[230, 1020], [610, 860], [1030, 1010], [1450, 850], [1360, 470], [830, 290]],     // L'invasione (Invasione Aliena)
    [[230, 1020], [610, 860], [1030, 1010], [1450, 850], [1360, 470], [830, 290]],     // La notte di Natale (Natale)
    [[230, 1020], [610, 860], [1030, 1010], [1450, 850], [1360, 470], [830, 290]],     // Il Multiverso (Rick & Morty)
    [[230, 1020], [610, 860], [1030, 1010], [1450, 850], [1360, 470], [830, 290]],     // Il fondale (SpongeBob)
    [[230, 1020], [610, 860], [1030, 1010], [1450, 850], [1360, 470], [830, 290]],     // La scuola delle fate (Winx)
    [[230, 1020], [610, 860], [1030, 1010], [1450, 850], [1360, 470], [830, 290]],     // Il monastero dei ninja (Ninjago)
    [[230, 1020], [610, 860], [1030, 1010], [1450, 850], [1360, 470], [830, 290]],     // Il mondo a blocchi (Minecraft)
    [[180, 1030], [500, 850], [850, 980], [1200, 780], [1500, 650], [1050, 250]], // Il mondo delle corse (Cars)
    [[210, 1020], [560, 860], [930, 1000], [1260, 820], [1500, 560], [1000, 300]],   // La settimana della moda (Brand Vestiti)
    [[240, 980], [560, 760], [900, 920], [1220, 700], [1500, 880], [900, 300]],     // specchio dei mondi
    [[150, 900], [450, 760], [760, 860], [1060, 700], [1360, 820], [1640, 560]],    // treno tra i mondi
    [[900, 1080], [1290, 860], [560, 760], [1230, 560], [600, 420], [900, 190]],    // torre del tempo
    [[190, 600], [470, 370], [790, 570], [1070, 340], [1350, 570], [1620, 600]],    // finale
  ];

  // Luoghi con nome: [x, y, simbolo, nome]
  const LUOGHI = [
    [[120, 880, "⚓", "Porto Vecchio"], [430, 980, "♠", "Vicolo dei Neon"], [690, 760, "$", "Bisca El Sol"], [980, 1090, "☕", "Bar Fiesta"],
     [1000, 590, "✦", "Mercato Nero"], [1280, 980, "⚑", "Covo del Branco"], [1560, 760, "♜", "Ponte Rosso"], [1700, 260, "♛", "Villa della Reina"],
     [300, 300, "✚", "Ospedale"], [760, 260, "✈", "Vecchio Aeroporto"], [1250, 300, "⛪", "Cattedrale"], [600, 520, "♫", "Discoteca Luna"]],
    [[1640, 1100, "⛵", "Molo Sud"], [1360, 760, "◉", "Capsule Corp"], [1080, 1090, "⛺", "Villaggio"], [880, 600, "◎", "Ring del Torneo"],
     [560, 940, "☘", "Foresta di Bambù"], [230, 250, "▲", "Monte Karin"], [400, 520, "☁", "Torre Celeste"], [1500, 420, "⌂", "Casa del Maestro"],
     [1200, 250, "♨", "Sorgenti Calde"], [700, 300, "✶", "Cratere"]],
    [[110, 520, "✪", "Base Segreta"], [400, 1040, "⚓", "Baia Nord"], [700, 600, "☘", "Central Park"], [960, 1090, "♜", "Ponte di Ferro"],
     [1220, 560, "✦", "Torre Stark"], [1500, 1000, "⚙", "Officine"], [1720, 200, "⚡", "Grattacielo Tonante"], [420, 300, "☎", "Redazione"],
     [1000, 260, "⚠", "Laboratorio"], [1600, 760, "✈", "Eliporto"]],
    [[180, 1130, "⛵", "Porto di Atene"], [560, 1100, "❦", "Campi Fioriti"], [840, 920, "♨", "Fucina di Efesto"], [1380, 1000, "♆", "Tempio del Mare"],
     [1300, 650, "☾", "Bosco della Luna"], [900, 120, "♛", "Trono di Zeus"], [420, 700, "☠", "Porte dell'Ade"], [1560, 380, "✦", "Vigneti di Dioniso"],
     [640, 460, "⛲", "Fonte Sacra"], [1600, 1150, "⚓", "Scogli delle Sirene"]],
    [[120, 1150, "⚑", "Binario Nascosto"], [400, 860, "⛵", "Lago Nero"], [1480, 880, "♣", "Foresta Proibita"], [1280, 1110, "⌂", "Capanna del Guardiacaccia"],
     [1560, 560, "◎", "Campo da Quidditch"], [520, 640, "✿", "Serre"], [1250, 640, "♨", "Sotterranei"], [560, 330, "♛", "Torre del Preside"],
     [1180, 160, "✧", "Torre di Astronomia"], [1660, 1110, "☕", "Villaggio"], [220, 470, "☾", "Ponte di Pietra"]],
    [[110, 1120, "▤", "Container Rossi"], [430, 680, "⚖", "Dogana"], [700, 1100, "🐟", "Mercato del Pesce"], [1350, 820, "☠", "Nave Fantasma"],
     [1640, 200, "✺", "Faro"], [880, 220, "⚓", "Molo Nove"], [300, 400, "⚙", "Gru"], [1100, 1080, "⛽", "Deposito"], [600, 300, "☕", "Taverna del Marinaio"]],
    [[90, 1130, "🐪", "Carovana"], [520, 1110, "♒", "Oasi"], [980, 1120, "⚡", "Canyon"], [1360, 660, "▲", "Piramide"],
     [620, 380, "🌀", "Tempesta di Sabbia"], [1620, 200, "◉", "Tempio delle Sfere"], [300, 560, "☀", "Dune Dorate"], [1500, 1050, "⛺", "Accampamento"], [1150, 300, "☠", "Ossa di Drago"]],
    [[100, 1140, "🎟", "Biglietteria"], [380, 760, "◈", "Casa degli Specchi"], [700, 1120, "☠", "Tunnel dell'Orrore"], [1380, 860, "⇅", "Montagne Russe"],
     [640, 440, "✶", "Tenda della Veggente"], [1600, 220, "♛", "Ruota Panoramica"], [1050, 420, "♪", "Giostra dei Cavalli"], [1640, 1100, "🍭", "Zucchero Filato"], [250, 380, "◎", "Tiro a Segno"]],
    [[120, 1140, "⛏", "Pendici"], [380, 760, "◆", "Grotte di Cristallo"], [760, 1130, "♨", "Fiume di Lava"], [1420, 900, "☁", "Campo di Cenere"],
     [1250, 520, "◉", "Bocca del Cratere"], [900, 120, "▲", "Cuore del Vulcano"], [1600, 380, "⚒", "Fucina"], [1650, 1120, "☢", "Sorgenti Bollenti"], [420, 300, "✦", "Ossidiana"]],
    [[100, 1140, "⛩", "Porta degli Inferi"], [330, 720, "≈", "Fiume Stige"], [760, 1140, "⚖", "Mercato dei Patti"], [1440, 1010, "⛧", "Cerchio del Sabba"],
     [1640, 380, "◉", "Abisso"], [900, 110, "♛", "Trono di Fuoco"], [300, 330, "☠", "Valle delle Ossa"], [1160, 520, "♨", "Lago di Fuoco"], [1680, 1130, "⛓", "Prigioni"], [600, 520, "✝", "Cimitero"]],
    [[90, 1130, "☀", "Villaggio Vacanze"], [330, 600, "✎", "Scuola"], [520, 1130, "🍸", "Bar Centrale"], [1000, 1120, "⚽", "Stadio"],
     [1320, 560, "$", "Borsa"], [1660, 1030, "🎬", "Set del Film"], [1700, 200, "♫", "Teatro dell'Opera"], [720, 420, "⚗", "Laboratorio"],
     [1080, 270, "🎧", "Studio di Registrazione"], [230, 200, "▲", "Vetta del Monte"], [1680, 650, "☘", "Giungla"]],
    [[110, 1120, "✎", "Scuola Elementare"], [400, 940, "🍺", "Taverna di Moe"], [730, 1130, "✝", "Prima Chiesa"], [1070, 590, "★", "Studio di Krusty"],
     [1640, 1020, "⚑", "Stazione di Polizia"], [1720, 250, "⌂", "Evergreen Terrace"], [260, 300, "☢", "Centrale Nucleare"], [820, 250, "◎", "Kwik-E-Mart"],
     [1260, 260, "▲", "Monte Springfield"], [600, 560, "🍩", "Lard Lad Donuts"]],
    [[100, 1110, "✿", "Giardino Fiorito"], [400, 610, "⚗", "Laboratorio Blu"], [760, 1120, "📖", "Biblioteca"], [1080, 560, "⚽", "Campo Sportivo"],
     [1660, 1010, "♫", "Sala della Musica"], [1300, 180, "⌂", "La Casa Rosa"], [260, 300, "≈", "Laghetto"], [1660, 420, "🐘", "Zoo di Pipsobà"],
     [820, 300, "🎨", "Atelier"], [1440, 640, "☂", "Prato degli Ombrelli"]],
    [[110, 1110, "☀", "Tatooine"], [440, 960, "🍸", "Cantina di Mos Eisley"], [780, 1130, "⚖", "Senato Galattico"], [1080, 620, "✦", "Base Ribelle"],
     [1660, 1020, "♨", "Mustafar"], [1380, 180, "◉", "Morte Nera"], [300, 300, "❄", "Pianeta Ghiacciato"], [820, 300, "☄", "Campo di Asteroidi"],
     [1680, 560, "⛭", "Flotta Imperiale"], [520, 600, "✧", "Tempio Jedi"]],
    [[110, 1120, "✿", "Foresta in Fiore"], [720, 1130, "≈", "Lago in Tempesta"], [200, 280, "❄", "Vette di Ghiaccio"], [1010, 1110, "☠", "Palude del Veleno"],
     [1660, 1100, "♨", "Forgia di Magma"], [1380, 130, "❖", "Trono degli Elementi"], [1000, 420, "♪", "Grotta dell'Eco"], [1560, 360, "⚡", "Picco dei Fulmini"],
     [560, 520, "◆", "Miniera di Cristalli"], [1210, 470, "☾", "Bosco delle Ombre"]],
    [[110, 1110, "✝", "Cimitero"], [760, 1130, "≈", "Laguna Nera"], [1150, 1120, "⚗", "Laboratorio del Dottore"], [1520, 1000, "▲", "Piramide Maledetta"],
     [420, 720, "☾", "Bosco della Luna Piena"], [1700, 150, "♜", "Castello del Conte"], [235, 120, "★", "Torre della Strega"], [820, 360, "◯", "Luna Piena"],
     [1650, 700, "⌂", "Cripta"], [1700, 1100, "✳", "Tana del Ragno"]],
    [[110, 1100, "✦", "Quartiere dei Neon"], [700, 1100, "⚙", "Mercato dei Ricambi"], [1180, 1100, "⚒", "Fabbrica dei Robot"], [1260, 600, "◈", "Dentro la Rete"],
     [700, 380, "▮", "Grattacielo della Corporazione"], [1500, 120, "◉", "Cervello Centrale"], [260, 420, "✈", "Stazione delle Auto Volanti"],
     [1700, 980, "♻", "Discarica Elettronica"], [1720, 560, "✚", "Clinica Cibernetica"]],
    [[120, 1110, "☕", "L'Osteria"], [700, 1140, "♪", "La Sagra del Paese"], [1300, 1110, "♣", "Circolo della Briscola"], [1700, 700, "◆", "Sala del Tressette"],
     [1500, 220, "♞", "Torneo dei Cavalli"], [520, 150, "♛", "Tavolo dei Re"], [900, 520, "▤", "Il Mazzo"], [110, 420, "$", "Cassa dei Denari"], [1710, 1110, "♠", "Bancone"]],
    [[990, 250, "⌚", "Londra"], [700, 920, "♪", "Rio de Janeiro"], [1110, 470, "▲", "Il Cairo"], [1640, 420, "✿", "Tokyo"], [790, 110, "♣", "Edimburgo"], [470, 400, "★", "Washington"],
     [975, 330, "⛫", "Roma"], [1050, 330, "◎", "Atene"], [1560, 960, "☼", "Sydney"], [300, 700, "≈", "Oceano"]],
    [[120, 1130, "♠", "Saloon"], [540, 690, "★", "Ufficio dello Sceriffo"], [740, 1130, "$", "Banca"], [1640, 600, "⚙", "Stazione"],
     [1700, 1060, "◎", "Recinto del Rodeo"], [1650, 220, "⛏", "Miniera d'Oro"], [460, 600, "✝", "Chiesetta"], [1060, 250, "▲", "Canyon"],
     [240, 360, "☠", "Cimitero"], [1190, 680, "◉", "Pozzo"], [610, 130, "☀", "Mesa del Duello"]],
    [[110, 1140, "⚠", "Quarantena"], [400, 640, "✚", "Ospedale"], [1000, 1150, "☠", "L'Orda"], [1680, 520, "⌁", "Torre Radio"],
     [1060, 470, "☣", "Laboratorio"], [330, 170, "⌂", "Ultimo Rifugio"], [880, 560, "☢", "Pozza Tossica"], [1700, 1130, "▣", "Cimitero d'Auto"],
     [180, 520, "♨", "Incendio"], [1000, 300, "▲", "Grattacieli Crollati"]],
    [[110, 1130, "⛩", "Torii del Villaggio"], [400, 640, "✿", "Foresta degli Spiriti"], [860, 1140, "⚔", "Dojo del Clan"], [1680, 620, "▲", "Vetta del Tengu"],
     [1230, 420, "≋", "Lago dell'Orochi"], [330, 150, "⛩", "Santuario"], [1660, 1110, "♨", "Onsen"], [1500, 240, "△", "Monte Fuji"],
     [180, 470, "☸", "Pagoda"], [900, 640, "❀", "Ponte dei Ciliegi"]],
    [[100, 1140, "✦", "Biglietteria"], [430, 640, "◯", "Trapezio Orbitale"], [820, 1150, "♞", "Serraglio Alieno"], [1640, 690, "♠", "Tenda della Magia"],
     [1500, 360, "♛", "Trono della Regina"], [880, 420, "✪", "Pista Centrale"], [1660, 1110, "🛸", "Parcheggio dei Dischi"], [260, 210, "♄", "Saturno"],
     [1180, 150, "☄", "Cometa"], [560, 1080, "♫", "Banda Spaziale"]],
    [[150, 1150, "☁", "Ingresso tra le Nuvole"], [330, 560, "☾", "Gregge che Dorme"], [700, 1110, "♨", "Montagna di Panni"], [1180, 1180, "♨", "Tavola Imbandita"],
     [1690, 850, "✕", "Router Rotto"], [1630, 520, "≋", "Doccia Infinita"], [1180, 40, "⌛", "Orologio in Ritardo"], [300, 110, "✉", "Chat Ignorate"],
     [820, 160, "♛", "Il Divano del Re"], [570, 520, "⚑", "Panni Stesi"]],
    [[150, 1170, "🎨", "La Tavolozza"], [330, 1190, "✿", "Girasoli"], [410, 590, "≋", "Cascata Smeraldo"], [900, 1180, "⌂", "Case Rosa"],
     [1520, 1000, "❀", "Lavanda"], [1610, 480, "⛵", "Faraglioni"], [620, 300, "☾", "Colosseo di Notte"], [1045, 210, "✝", "San Pietro"],
     [1230, 700, "〰", "Pennellata"], [920, 470, "✦", "Luce Bianca"]],
    [[150, 1180, "⌂", "Biglietteria"], [300, 925, "♟", "Statua"], [470, 610, "▣", "Ritratti"], [960, 1110, "▭", "Panchina"],
     [1690, 1080, "☼", "Il Guardiano"], [1640, 700, "⚔", "Battaglie"], [1360, 250, "✦", "Lucernario"], [1060, 600, "⚠", "Allarme Laser"],
     [780, 110, "♛", "La Gioconda"], [400, 430, "❦", "Cordone di Velluto"]],
    [[120, 1140, "⚓", "Porto dei Pirati"], [380, 760, "♣", "Taverna dello Sgombro"], [760, 1130, "⚖", "Mercato Nero"], [1180, 690, "≋", "Scogliera delle Sirene"],
     [1700, 1060, "☠", "Relitto"], [1680, 560, "⛵", "Battaglia Navale"], [1080, 140, "✕", "La X del Tesoro"], [360, 330, "♪", "Isola dei Pappagalli"],
     [640, 520, "◎", "Gorgo"], [1560, 220, "☼", "Faro"]],
    [[110, 1150, "⌂", "Vicoli di Napoli"], [400, 700, "☘", "Uliveto"], [770, 1150, "⌂", "Masseria"], [1230, 700, "≋", "Palude dei Fuochi"],
     [1690, 1000, "≈", "Stretto di Messina"], [1660, 560, "♜", "Città nel Cielo"], [1500, 190, "▲", "Monti Sibillini"], [980, 560, "♣", "Noce di Benevento"],
     [400, 260, "✝", "Cimitero"], [900, 110, "☾", "Casa del Babau"]],
    [[110, 1150, "🛏", "Il Letto"], [420, 700, "☁", "Isola di Nuvole"], [780, 1150, "✎", "Aula dell'Esame"], [1240, 690, "⌛", "Orologi Molli"],
     [1690, 1010, "▤", "Stanze Infinite"], [1680, 560, "↯", "Corridoio"], [1520, 390, "☾", "Luna Gigante"], [980, 560, "∞", "Scale nel Vuoto"],
     [380, 250, "♈", "Recinto delle Pecore"], [1000, 120, "✦", "Le Tre di Notte"]],
    [[110, 1150, "⛵", "Il Fiordo"], [420, 720, "✶", "Pietre Runiche"], [760, 1150, "⌂", "Villaggio"], [1220, 700, "🔥", "Muspelheim"],
     [1690, 1000, "❄", "Jotunheim"], [1690, 560, "🌈", "Bifröst"], [1500, 160, "✦", "Aurora"], [980, 560, "🌳", "Yggdrasil"],
     [380, 350, "🐺", "Tana di Fenrir"], [1250, 130, "⚔", "Valhalla"]],
    [[110, 1150, "🕹", "Il Cabinato"], [420, 720, "▦", "Muro di Blocchi"], [760, 1150, "◉", "Sala Gettoni"], [1220, 700, "🏙", "Città Pixel"],
     [1690, 1000, "🏁", "Pista delle Corse"], [1690, 680, "🔥", "Castello sulla Lava"], [1500, 160, "★", "Spazio"], [980, 560, "☾", "Tetti di Notte"],
     [380, 350, "?", "Livello Segreto"], [1250, 130, "♛", "Torre del Boss"]],
    [[110, 1150, "🛻", "Carro dei Comici"], [420, 570, "⛪", "Milano"], [760, 1150, "🏛", "Roma"], [1220, 560, "🗼", "Bologna"],
     [1690, 1100, "🛶", "Venezia"], [1690, 680, "🌋", "Napoli"], [1520, 330, "☾", "La Luna"], [980, 680, "🌉", "Firenze"],
     [380, 300, "🏰", "Bergamo"], [1300, 130, "🎭", "Gran Teatro"]],
    [[110, 1150, "🏡", "La Cittadina"], [420, 640, "🎬", "Drive-in"], [760, 1150, "🌵", "Deserto"], [1220, 420, "☢", "Fungo Atomico"],
     [1690, 1100, "📡", "Base Militare"], [1690, 640, "🌾", "Cerchio nel Grano"], [1500, 320, "🔴", "Marte"], [980, 680, "🔬", "Laboratorio"],
     [380, 350, "🌙", "La Luna"], [1300, 130, "🛸", "Nave Madre"]],
    [[110, 1150, "🏘", "Villaggio"], [420, 600, "🏭", "Fabbrica dei Giocattoli"], [760, 1150, "🕯", "Casa del Tirchio"], [1220, 260, "🎄", "Grande Albero"],
     [1690, 1100, "⛸", "Lago Ghiacciato"], [1690, 680, "❄", "Palazzo di Ghiaccio"], [1500, 340, "🦌", "Slitta e Renne"], [980, 690, "🎁", "Montagna di Regali"],
     [380, 400, "🌌", "Aurora Boreale"], [1300, 130, "🎅", "Casa di Babbo Natale"]],
    [[110, 850, "🤖", "Universo dei Robot"], [610, 700, "🦎", "Universo dei Mostri"], [1180, 860, "🧪", "Il Garage"], [1250, 560, "✦", "Strappo"],
     [1690, 1000, "🪩", "La Festa"], [1690, 470, "🕳", "Il Vuoto"], [1700, 230, "🪐", "Pianeta Lontano"], [420, 520, "✦", "Strappo"],
     [140, 270, "🪐", "Pianetino"], [1300, 130, "🏙", "La Cittadella"]],
    [[110, 850, "🏋", "La Palestra"], [610, 700, "🛍", "Centro Commerciale"], [1180, 860, "🍔", "Il Ristorante"], [1180, 620, "🐚", "Conchiglie"],
     [1690, 880, "🔬", "Il Laboratorio"], [1690, 470, "⚓", "Nave Fantasma"], [1700, 230, "🐟", "Banco di Pesci"], [420, 520, "🌿", "Foresta di Alghe"],
     [140, 270, "🐠", "Barriera"], [1300, 130, "🚦", "Scuola Guida"]],
    [[110, 860, "🌸", "Giardino Incantato"], [610, 700, "🎵", "Sala della Musica"], [1180, 870, "⚙", "Laboratorio"], [1200, 640, "☁", "Isola delle Nuvole"],
     [1690, 880, "🌊", "Castello Sommerso"], [1600, 430, "🌙", "Torre delle Ombre"], [1700, 300, "✨", "Polvere di Stelle"], [420, 520, "🦋", "Prato delle Farfalle"],
     [140, 270, "⭐", "Belvedere"], [1300, 130, "🏰", "Castello di Cristallo"]],
    [[110, 860, "🏯", "Il Villaggio"], [610, 640, "👑", "Il Palazzo"], [1180, 880, "⚙", "Fabbrica dei Robot"], [1180, 620, "🌸", "Ciliegi in Fiore"],
     [1690, 880, "🐍", "Tempio dei Serpenti"], [1600, 460, "⛩", "Il Monastero"], [1700, 300, "🏔", "Le Montagne"], [420, 560, "🏮", "Le Lanterne"],
     [140, 270, "🐉", "Valle dei Draghi"], [1300, 110, "🏴", "Fortezza Oscura"]],
    // Minecraft
    [[110, 860, "🏠", "Il Villaggio"], [610, 640, "⛏", "La Miniera"], [1180, 880, "🧪", "Capanna della Strega"], [1180, 620, "🌳", "Il Bosco"],
     [1690, 880, "🔥", "Terra di Fuoco"], [1600, 450, "🌙", "Foresta di Notte"], [1700, 300, "☀", "Il Sole Quadrato"], [420, 520, "🐑", "Il Pascolo"],
     [140, 270, "⛰", "Le Montagne"], [1300, 110, "🐉", "L'Isola del Drago"]],
    // Cars
    [[110, 1080, "🏁", "Borgo dei Motori"], [560, 700, "🔧", "Officina dei Campioni"], [760, 1120, "⛽", "Stazione di Servizio"], [1200, 870, "🛣", "Route 66"],
     [1690, 1000, "🏜", "Deserto Rovente"], [1540, 800, "🏎", "Circuito della Coppa d'Oro"], [1660, 400, "⛰", "Monti Cromati"], [980, 600, "🚦", "Tribuna dei Campioni"],
     [380, 350, "🚧", "Tunnel della Montagna"], [1300, 130, "🏆", "Gran Premio Finale"]],
    // Brand Vestiti
    [[120, 1120, "🛍", "Quartiere delle Boutique"], [520, 700, "🧵", "Atelier del Sarto"], [830, 1140, "🛹", "Strada dello Streetwear"], [1290, 990, "🪞", "Il Backstage"],
     [1690, 760, "💺", "La Prima Fila"], [1000, 120, "✨", "La Sfilata Finale"], [260, 360, "🗼", "Viale di Parigi"], [1640, 300, "🏔", "Chalet sulla Neve"],
     [1560, 1120, "⚓", "Banchina dei Container"], [700, 440, "🏛", "Colosseo nella Nebbia"]],

    [[120, 1110, "◇", "Lo specchio"], [380, 600, "✦", "Mondo di Giulia"], [760, 1110, "✧", "Mondo di Viky"], [1300, 540, "⌘", "Labirinto"],
     [1660, 1010, "◈", "Mondo di Senè"], [900, 150, "∞", "Il Cuore del Multiverso"], [300, 260, "◐", "Frammenti"], [1600, 280, "◑", "Specchi rotti"]],
    [[100, 1050, "⌂", "Stazione"], [330, 560, "☕", "Carrozza Ristorante"], [760, 1060, "☾", "Carrozza Letto"], [1060, 520, "⌒", "Ponte Sospeso"],
     [1390, 1010, "◐", "Galleria"], [1680, 400, "♨", "Locomotiva"], [900, 200, "☁", "Temporale"], [1500, 160, "⛰", "Montagne"]],
    [[640, 1120, "⌂", "Portone"], [1500, 960, "◷", "Sala degli Orologi"], [300, 860, "↗", "Scala Infinita"], [1520, 520, "❀", "Giardino Sospeso"],
     [330, 380, "◇", "Stanza degli Specchi"], [1220, 150, "⌛", "Cima della Torre"], [1650, 1130, "⚙", "Ingranaggi"]],
    [[100, 760, "✦", "Varco"], [360, 220, "☄", "Cometa"], [760, 760, "◉", "Nucleo"], [1000, 180, "✧", "Costellazione"],
     [1260, 760, "⚛", "Frattura"], [1700, 720, "♾", "Sala dei Nove"], [560, 980, "☾", "Luna Spezzata"], [1450, 250, "✺", "Stella Morente"]],
  ];

  // Generatore di numeri casuali con seme: la stessa mappa ogni volta
  function rng(seme) { let s = seme; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  const f = n => Math.round(n);

  // Contorno irregolare attorno a un centro (isole, laghi, nuvole)
  function blob(cx, cy, rx, ry, r, punti = 18, ruvido = .25) {
    const p = [];
    for (let i = 0; i < punti; i++) {
      const a = i / punti * Math.PI * 2, k = 1 - ruvido / 2 + r() * ruvido;
      p.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
    }
    let d = `M${f((p[0][0] + p[punti - 1][0]) / 2)},${f((p[0][1] + p[punti - 1][1]) / 2)}`;
    for (let i = 0; i < punti; i++) { const a = p[i], b = p[(i + 1) % punti]; d += ` Q${f(a[0])},${f(a[1])} ${f((a[0] + b[0]) / 2)},${f((a[1] + b[1]) / 2)}`; }
    return d + "Z";
  }
  // Curva morbida che passa per tutti i punti
  // segmenti = quanti tratti disegnare (per la strada già fatta): la forma resta identica al sentiero intero
  function curva(pts, segmenti = pts.length - 1) {
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 0; i < Math.min(segmenti, pts.length - 1); i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${f(c1[0])},${f(c1[1])} ${f(c2[0])},${f(c2[1])} ${p2[0]},${p2[1]}`;
    }
    return d;
  }

  // ---------------- Terreni ----------------
  function citta(r) {
    let s = `<rect width="${W}" height="${H}" fill="#0f0c14"/>`;
    const fiume = curva([[-50, 560], [300, 640], [700, 520], [1100, 660], [1450, 560], [1850, 640]]);
    s += `<path d="${fiume}" stroke="#0d2a42" stroke-width="120" fill="none"/><path d="${fiume}" stroke="#123b5c" stroke-width="80" fill="none"/><path d="${fiume}" stroke="#1d5585" stroke-width="3" fill="none" stroke-dasharray="20 30" opacity=".6"/>`;
    for (let x = 0; x < W; x += 110) for (let y = 0; y < H; y += 95) {
      if (Math.abs(y + 45 - (590 + Math.sin(x / 260) * 60)) < 90) continue;
      const w = 70 + r() * 25, h = 55 + r() * 25;
      const col = ["#1a1420", "#1e1724", "#171119"][Math.floor(r() * 3)];
      s += `<rect x="${f(x + 12)}" y="${f(y + 12)}" width="${f(w)}" height="${f(h)}" rx="4" fill="${col}" stroke="#2e2433"/>`;
      for (let k = 0; k < 5; k++) if (r() < .5) s += `<rect x="${f(x + 18 + r() * (w - 14))}" y="${f(y + 18 + r() * (h - 14))}" width="5" height="6" fill="#ffcf6a" opacity="${(.15 + r() * .5).toFixed(2)}"/>`;
    }
    for (let x = 0; x <= W; x += 110) s += `<line x1="${x + 6}" y1="0" x2="${x + 6}" y2="${H}" stroke="#2a2230" stroke-width="10"/>`;
    for (let y = 0; y <= H; y += 95) s += `<line x1="0" y1="${y + 6}" x2="${W}" y2="${y + 6}" stroke="#2a2230" stroke-width="10"/>`;
    for (let k = 0; k < 4; k++) s += `<path d="${blob(200 + r() * 1400, 150 + r() * 900, 80, 55, r)}" fill="#12301e" stroke="#1d4a2e"/>`;
    for (let k = 0; k < 40; k++) { const c = ["#ff2e46", "#3fd8ff", "#ff4fd8", "#f2c14e"][k % 4]; s += `<circle cx="${f(r() * W)}" cy="${f(r() * H)}" r="${f(6 + r() * 10)}" fill="${c}" opacity=".5" filter="url(#bagliore)"/>`; }
    return s;
  }
  function isola(r) {
    let s = `<rect width="${W}" height="${H}" fill="#0b3a66"/>`;
    for (let k = 0; k < 120; k++) { const x = r() * W, y = r() * H; s += `<path d="M${f(x)},${f(y)} q10,-8 20,0 t20,0" stroke="#2a6aa0" stroke-width="2" fill="none" opacity=".5"/>`; }
    s += `<path d="${blob(900, 640, 790, 520, r, 26, .2)}" fill="#e2cf93"/>`;
    s += `<path d="${blob(900, 640, 730, 470, r, 26, .2)}" fill="#3f8f4a"/>`;
    s += `<path d="${blob(560, 940, 220, 140, r)}" fill="#2c6e37"/>`;
    for (let k = 0; k < 90; k++) { const x = 300 + r() * 1200, y = 250 + r() * 800; s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(8 + r() * 10)}" fill="#2f7a3a" opacity=".8"/>`; }
    const monti = [[260, 320], [360, 280], [180, 400], [700, 300], [760, 330], [1200, 260]];
    for (const [mx, my] of monti) { const h = 120 + r() * 80, w = 110 + r() * 60; s += `<path d="M${mx - w},${my + h / 2} L${mx},${my - h / 2} L${mx + w},${my + h / 2}Z" fill="#7a7068"/><path d="M${mx - w * .3},${my - h * .2} L${mx},${my - h / 2} L${mx + w * .3},${my - h * .2}Z" fill="#f4f4f4"/>`; }
    for (let k = 0; k < 14; k++) { const x = 400 + r() * 1000, y = 400 + r() * 600; s += `<rect x="${f(x)}" y="${f(y)}" width="18" height="${f(40 + r() * 50)}" rx="6" fill="#8a7a62" stroke="#5a4e3e"/>`; }
    s += `<circle cx="880" cy="640" r="120" fill="#cfc7b0" stroke="#8a826c" stroke-width="6"/><circle cx="880" cy="640" r="80" fill="#e8e0c8" stroke="#a89f86" stroke-width="3"/>`;
    for (let a = 0; a < 12; a++) s += `<line x1="${f(880 + Math.cos(a / 6 * Math.PI) * 80)}" y1="${f(640 + Math.sin(a / 6 * Math.PI) * 80)}" x2="${f(880 + Math.cos(a / 6 * Math.PI) * 120)}" y2="${f(640 + Math.sin(a / 6 * Math.PI) * 120)}" stroke="#a89f86" stroke-width="3"/>`;
    s += `<circle cx="1360" cy="700" r="60" fill="#f4f4f4" stroke="#3fd8ff" stroke-width="6"/><path d="M1300,700 h120" stroke="#3fd8ff" stroke-width="8"/>`;
    for (let k = 0; k < 6; k++) s += `<path d="${blob(100 + r() * 1600, k % 2 ? 80 + r() * 80 : 1100 + r() * 60, 50 + r() * 40, 30 + r() * 20, r)}" fill="#e2cf93" stroke="#3f8f4a" stroke-width="10"/>`;
    return s;
  }
  function metropoli(r) {
    let s = `<rect width="${W}" height="${H}" fill="#1a2230"/>`;
    s += `<path d="M1150,${H} C1250,900 1500,820 ${W},860 L${W},${H}Z" fill="#123a5a"/><path d="M0,0 L520,0 C460,140 220,180 0,220Z" fill="#123a5a"/>`;
    s += `<rect x="560" y="480" width="320" height="230" rx="18" fill="#1f4d2e" stroke="#2d6b3e" stroke-width="4"/>`;
    for (let k = 0; k < 60; k++) s += `<circle cx="${f(580 + r() * 280)}" cy="${f(500 + r() * 190)}" r="${f(6 + r() * 8)}" fill="#2a6a3c"/>`;
    for (let x = 20; x < W; x += 130) for (let y = 20; y < H; y += 120) {
      if (x > 540 && x < 900 && y > 460 && y < 720) continue;
      if (y > 860 - (x - 1150) * .3 && x > 1150) continue;
      if (x < 520 && y < 200 - x * .3) continue;
      const w = 80 + r() * 30, h = 70 + r() * 30, t = r();
      s += `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${t < .3 ? "#2a3446" : t < .6 ? "#232c3c" : "#303b50"}" stroke="#3d4a62"/>`;
      s += `<rect x="${f(x + w * .25)}" y="${f(y + h * .25)}" width="${f(w * .5)}" height="${f(h * .5)}" fill="none" stroke="#4c5c78" stroke-width="2"/>`;
      if (r() < .25) s += `<circle cx="${f(x + w / 2)}" cy="${f(y + h / 2)}" r="5" fill="#ff2e46" opacity=".8"/>`;
    }
    for (let x = 0; x <= W; x += 130) s += `<line x1="${x + 10}" y1="0" x2="${x + 10}" y2="${H}" stroke="#141a26" stroke-width="16"/>`;
    for (let y = 0; y <= H; y += 120) s += `<line x1="0" y1="${y + 10}" x2="${W}" y2="${y + 10}" stroke="#141a26" stroke-width="16"/>`;
    s += `<path d="M900,1080 L1300,960" stroke="#8a95a8" stroke-width="22"/><path d="M900,1080 L1300,960" stroke="#c0c8d0" stroke-width="4" stroke-dasharray="14 10"/>`;
    for (let k = 0; k < 30; k++) s += `<circle cx="${f(r() * W)}" cy="${f(r() * H)}" r="${f(5 + r() * 8)}" fill="${k % 2 ? "#4c95ff" : "#f2c14e"}" opacity=".45" filter="url(#bagliore)"/>`;
    return s;
  }
  function olimpo(r) {
    let s = `<defs><linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fc4e8"/><stop offset=".35" stop-color="#6f9a5a"/><stop offset="1" stop-color="#4f7d43"/></linearGradient></defs>`;
    s += `<rect width="${W}" height="${H}" fill="url(#cielo)"/>`;
    s += `<path d="M0,${H} L0,1060 C300,1020 600,1110 900,1060 C1200,1010 1500,1100 ${W},1040 L${W},${H}Z" fill="#1d5a8a"/>`;
    for (let k = 0; k < 40; k++) { const x = r() * W, y = 650 + r() * 380; s += `<rect x="${f(x)}" y="${f(y)}" width="${f(60 + r() * 80)}" height="${f(30 + r() * 30)}" rx="4" fill="${["#c9b24a", "#8fb04a", "#a9c25a", "#7a9a3a"][k % 4]}" opacity=".7" transform="rotate(${f(r() * 30 - 15)} ${f(x)} ${f(y)})"/>`; }
    s += `<path d="M300,760 L620,380 L760,470 L900,120 L1040,460 L1180,360 L1500,760Z" fill="#8a7a6a"/>`;
    s += `<path d="M520,760 L760,470 L900,250 L1040,460 L1280,760Z" fill="#a08f7c"/>`;
    s += `<path d="M820,250 L900,120 L980,250 L940,230 L900,270 L860,230Z" fill="#fafafa"/><path d="M570,450 L620,380 L670,440Z" fill="#fafafa"/><path d="M1140,420 L1180,360 L1220,420Z" fill="#fafafa"/>`;
    for (const d of [curva([[900, 300], [860, 520], [700, 760], [560, 1060]]), curva([[1060, 480], [1240, 700], [1380, 900], [1420, 1060]])]) s += `<path d="${d}" stroke="#3a7fc0" stroke-width="14" fill="none"/><path d="${d}" stroke="#7fc0f0" stroke-width="4" fill="none" opacity=".7"/>`;
    for (let k = 0; k < 100; k++) s += `<circle cx="${f(r() * W)}" cy="${f(700 + r() * 330)}" r="${f(5 + r() * 6)}" fill="#3f6a2e" opacity=".8"/>`;
    for (const [tx, ty] of [[900, 150], [840, 900], [1380, 1000], [640, 470], [1560, 400]]) { s += `<rect x="${tx - 36}" y="${ty - 10}" width="72" height="8" fill="#f2c14e"/><path d="M${tx - 40},${ty - 10} L${tx},${ty - 34} L${tx + 40},${ty - 10}Z" fill="#f2e2a0"/>`; for (let c = -3; c <= 3; c++) s += `<rect x="${tx + c * 10 - 2}" y="${ty - 2}" width="4" height="26" fill="#f4ecd8"/>`; s += `<rect x="${tx - 40}" y="${ty + 24}" width="80" height="6" fill="#f2c14e"/>`; }
    for (let k = 0; k < 9; k++) s += `<path d="${blob(500 + r() * 800, 60 + r() * 260, 120 + r() * 80, 40 + r() * 20, r, 14, .5)}" fill="#ffffff" opacity="${(.45 + r() * .3).toFixed(2)}"/>`;
    return s;
  }
  function castello(r) {
    let s = `<defs><linearGradient id="notte" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1230"/><stop offset=".36" stop-color="#1b2c4a"/><stop offset=".44" stop-color="#1d3d28"/><stop offset="1" stop-color="#173420"/></linearGradient></defs>`;
    s += `<rect width="${W}" height="${H}" fill="url(#notte)"/>`;
    for (let k = 0; k < 120; k++) s += `<circle cx="${f(r() * W)}" cy="${f(r() * 380)}" r="${(r() * 1.6 + .4).toFixed(1)}" fill="#fff" opacity="${(.3 + r() * .6).toFixed(2)}"/>`;
    s += `<circle cx="1560" cy="140" r="70" fill="#f4f1dc"/><circle cx="1585" cy="125" r="62" fill="#1b2c4a" opacity=".25"/><circle cx="1560" cy="140" r="120" fill="#f4f1dc" opacity=".08" filter="url(#sfoca)"/>`;
    // montagne dietro il castello
    s += `<path d="M0,520 L180,330 L330,450 L520,260 L700,420 L880,300 L1060,430 L1260,280 L1450,440 L1650,330 L1800,420 L1800,560 L0,560Z" fill="#14203a"/>`;
    // collina e castello
    s += `<path d="M560,720 C620,520 760,430 1000,420 C1240,430 1380,520 1440,720Z" fill="#2a3326"/>`;
    s += `<rect x="640" y="380" width="720" height="250" fill="#3b3f4a" stroke="#22252c" stroke-width="4"/>`;
    for (let x = 640; x < 1360; x += 30) s += `<rect x="${x}" y="366" width="18" height="16" fill="#3b3f4a"/>`;
    const torri = [[600, 70, 360], [700, 60, 300], [850, 80, 420], [1000, 90, 520], [1160, 70, 400], [1300, 64, 330], [1400, 70, 360], [930, 50, 260], [1080, 48, 280]];
    for (const [x, w, h] of torri) {
      const y = 630 - h;
      s += `<rect x="${x - w / 2}" y="${y}" width="${w}" height="${h}" fill="#444956" stroke="#22252c" stroke-width="3"/>`;
      s += `<path d="M${x - w / 2 - 10},${y} L${x},${y - w * 1.3} L${x + w / 2 + 10},${y}Z" fill="#253a66" stroke="#1a2440" stroke-width="3"/>`;
      for (let k = 0; k < Math.floor(h / 60); k++) s += `<rect x="${x - 6}" y="${y + 24 + k * 60}" width="12" height="20" rx="6" fill="#ffd36b" opacity="${(.5 + r() * .5).toFixed(2)}"/>`;
    }
    for (let k = 0; k < 40; k++) s += `<rect x="${f(660 + r() * 680)}" y="${f(420 + r() * 180)}" width="8" height="12" rx="4" fill="#ffd36b" opacity="${(.3 + r() * .6).toFixed(2)}"/>`;
    // lago nero
    s += `<path d="${blob(380, 880, 330, 190, r, 22, .18)}" fill="#08121f" stroke="#1f3a52" stroke-width="6"/>`;
    for (let k = 0; k < 22; k++) { const x = 160 + r() * 440, y = 760 + r() * 240; s += `<path d="M${f(x)},${f(y)} h${f(20 + r() * 40)}" stroke="#2a5a80" stroke-width="2" opacity=".5"/>`; }
    // foresta proibita
    for (let k = 0; k < 110; k++) { const x = 1260 + r() * 540, y = 720 + r() * 330; s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(18 + r() * 22)}" fill="${["#0e2a16", "#123520", "#0b2212"][k % 3]}"/>`; }
    // campo da quidditch
    s += `<ellipse cx="1560" cy="560" rx="180" ry="95" fill="#2f6a3a" stroke="#d8e8d0" stroke-width="5"/>`;
    for (const [x, d] of [[1405, -1], [1715, 1]]) for (const dy of [-30, 0, 30]) s += `<line x1="${x}" y1="${560 + dy}" x2="${x}" y2="${560 + dy - 40 - (dy === 0 ? 15 : 0)}" stroke="#f2c14e" stroke-width="3"/><circle cx="${x}" cy="${560 + dy - 48 - (dy === 0 ? 15 : 0)}" r="9" fill="none" stroke="#f2c14e" stroke-width="3"/>`;
    // serre
    for (let k = 0; k < 3; k++) s += `<rect x="${450 + k * 60}" y="${700 + (k % 2) * 14}" width="50" height="34" rx="6" fill="#9fe0c8" opacity=".35" stroke="#cfeee0" stroke-width="2"/>`;
    // capanna e villaggio
    const casa = (x, y, sc, tetto) => `<rect x="${x - 20 * sc}" y="${y - 16 * sc}" width="${40 * sc}" height="${30 * sc}" fill="#5a4636" stroke="#2a2018" stroke-width="2"/><path d="M${x - 26 * sc},${y - 16 * sc} L${x},${y - 40 * sc} L${x + 26 * sc},${y - 16 * sc}Z" fill="${tetto}"/><rect x="${x - 5 * sc}" y="${y}" width="${10 * sc}" height="${14 * sc}" fill="#ffd36b" opacity=".7"/>`;
    s += casa(1280, 1060, 1.4, "#6a4a2a");
    for (let k = 0; k < 9; k++) s += casa(1560 + (k % 3) * 70 + r() * 20, 1040 + Math.floor(k / 3) * 50, .9, ["#7a2a3a", "#2a4a7a", "#4a6a2a"][k % 3]);
    // binari
    s += `<path d="M0,1130 C200,1120 300,1150 420,1180" stroke="#5a5a5a" stroke-width="16" fill="none"/><path d="M0,1130 C200,1120 300,1150 420,1180" stroke="#9a8a6a" stroke-width="3" stroke-dasharray="6 10" fill="none"/>`;
    // ponte di pietra
    s += `<path d="M120,520 Q220,470 320,520" stroke="#6a6a72" stroke-width="18" fill="none"/>`;
    for (let k = 0; k < 30; k++) s += `<circle cx="${f(r() * W)}" cy="${f(420 + r() * 700)}" r="${f(4 + r() * 6)}" fill="#ffe9a8" opacity=".35" filter="url(#bagliore)"/>`;
    return s;
  }
  function dimensione(r) {
    let s = `<defs><radialGradient id="vuoto" cx=".5" cy=".5" r=".7"><stop offset="0" stop-color="#2a0f4a"/><stop offset="1" stop-color="#05020c"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#vuoto)"/>`;
    for (let k = 0; k < 300; k++) s += `<circle cx="${f(r() * W)}" cy="${f(r() * H)}" r="${(r() * 1.8 + .3).toFixed(1)}" fill="#fff" opacity="${(.3 + r() * .7).toFixed(2)}"/>`;
    for (let k = 0; k < 7; k++) s += `<circle cx="${f(r() * W)}" cy="${f(r() * H)}" r="${f(120 + r() * 160)}" fill="${["#b866ff", "#3fd8ff", "#ff4fd8", "#f2c14e"][k % 4]}" opacity=".12" filter="url(#sfoca)"/>`;
    const n = NODI[NODI.length - 1];
    for (let i = 0; i < n.length - 1; i++) s += `<path d="M${n[i][0]},${n[i][1]} L${n[i + 1][0]},${n[i + 1][1]}" stroke="#b866ff" stroke-width="6" opacity=".35" filter="url(#bagliore)"/>`;
    for (const [x, y] of [...n, [560, 980], [1000, 180], [1450, 250], [360, 220], [1260, 760], [760, 760]]) {
      s += `<path d="${blob(x, y + 40, 150, 50, r)}" fill="#2a1a3a"/><path d="M${x - 130},${y + 40} Q${x},${y + 200} ${x + 130},${y + 40}Z" fill="#1a0e26"/>`;
      s += `<path d="${blob(x, y + 30, 140, 45, r)}" fill="#4a3a5a" stroke="#6a5a8a" stroke-width="3"/>`;
    }
    return s;
  }

  function porto(r) {
    let s = `<rect width="${W}" height="${H}" fill="#121820"/>`;
    // mare a destra e in alto a destra, con onde
    s += `<path d="M1180,${H} C1240,900 1150,700 1300,520 C1420,380 1380,180 1500,0 L${W},0 L${W},${H}Z" fill="#0b2a44"/>`;
    for (let k = 0; k < 90; k++) { const x = 1250 + r() * 560, y = r() * H; s += `<path d="M${f(x)},${f(y)} q10,-7 20,0 t20,0" stroke="#2a6aa0" stroke-width="2" fill="none" opacity=".45"/>`; }
    // banchina e pontili
    s += `<path d="M1180,${H} C1240,900 1150,700 1300,520 C1420,380 1380,180 1500,0" stroke="#6a6a72" stroke-width="22" fill="none"/>`;
    for (const [x, y, l] of [[1280, 860, 220], [1300, 600, 260], [1420, 360, 200]]) s += `<rect x="${x}" y="${y}" width="${l}" height="34" fill="#5a4636" stroke="#2a2018" stroke-width="3"/>`;
    // container a file
    const colori = ["#c0392b", "#2b6fc0", "#2fa36b", "#e0a33a", "#8a3fc0", "#c05a2b"];
    for (let x = 60; x < 1100; x += 120) for (let y = 820; y < H - 30; y += 70) if (r() < .8) {
      const c = colori[Math.floor(r() * colori.length)];
      s += `<rect x="${f(x)}" y="${f(y)}" width="100" height="44" fill="${c}" stroke="#0d0a0c" stroke-width="3"/>`;
      for (let k = 1; k < 6; k++) s += `<line x1="${f(x + k * 16)}" y1="${f(y + 4)}" x2="${f(x + k * 16)}" y2="${f(y + 40)}" stroke="#0d0a0c" stroke-opacity=".35" stroke-width="2"/>`;
    }
    // magazzini e strade
    for (let x = 40; x < 1150; x += 170) for (let y = 40; y < 760; y += 150) if (r() < .7) s += `<rect x="${f(x)}" y="${f(y)}" width="${f(120 + r() * 30)}" height="${f(90 + r() * 30)}" rx="4" fill="${r() < .5 ? "#232a33" : "#1c222b"}" stroke="#36404c"/>`;
    // gru
    for (const [x, y] of [[300, 470], [1180, 450], [1080, 900]]) s += `<path d="M${x},${y + 90} L${x},${y - 90} L${x + 170},${y - 90}" stroke="#f2c14e" stroke-width="10" fill="none"/><line x1="${x + 150}" y1="${y - 90}" x2="${x + 150}" y2="${y}" stroke="#bbb" stroke-width="3"/><rect x="${x + 135}" y="${y}" width="30" height="20" fill="#c0392b"/>`;
    // nave fantasma (verdastra) e navi cargo
    s += `<path d="M1200,700 L1500,700 L1460,780 L1240,780Z" fill="#2a3a30" stroke="#6fe3a0" stroke-width="3" opacity=".9"/><rect x="1300" y="610" width="12" height="90" fill="#3a4a40"/><path d="M1312,615 L1400,660 L1312,690Z" fill="#9fe0c0" opacity=".45"/>`;
    s += `<path d="M1500,980 L1760,980 L1730,1040 L1530,1040Z" fill="#7a2a2a" stroke="#2a0a0a" stroke-width="3"/><rect x="1560" y="940" width="70" height="40" fill="#ddd"/>`;
    // faro su uno scoglio
    s += `<path d="${blob(1600, 400, 120, 60, r)}" fill="#3a3a3a"/><path d="M1580,390 L1590,240 L1610,240 L1620,390Z" fill="#f4f4f4" stroke="#c0392b" stroke-width="4"/><circle cx="1600" cy="235" r="18" fill="#ffe14a"/><path d="M1600,235 L1800,170 L1800,300Z" fill="#ffe14a" opacity=".18"/>`;
    for (let k = 0; k < 30; k++) s += `<circle cx="${f(r() * 1200)}" cy="${f(r() * H)}" r="${f(5 + r() * 7)}" fill="${k % 2 ? "#3fd8ff" : "#ffcf6a"}" opacity=".45" filter="url(#bagliore)"/>`;
    return s;
  }
  function deserto(r) {
    let s = `<defs><linearGradient id="sabbia" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0c27a"/><stop offset="1" stop-color="#c9893f"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#sabbia)"/>`;
    // dune
    for (let k = 0; k < 16; k++) { const y = 80 + k * 72 + r() * 30; s += `<path d="M-50,${f(y)} C300,${f(y - 40 - r() * 30)} 600,${f(y + 30)} 900,${f(y - 20)} S1500,${f(y + 40)} 1850,${f(y - 10)}" stroke="#b97a3a" stroke-opacity=".35" stroke-width="${f(6 + r() * 8)}" fill="none"/>`; }
    // canyon
    s += `<path d="M700,${H} C760,1060 980,1060 1060,980 C1140,900 1250,900 1300,${H}Z" fill="#7a3f1e"/><path d="M780,${H} C820,1090 980,1090 1050,1030 C1110,980 1200,990 1230,${H}Z" fill="#4a2410"/>`;
    // oasi con palme
    s += `<path d="${blob(560, 960, 170, 90, r)}" fill="#3a9ad0" stroke="#2fa36b" stroke-width="16"/>`;
    for (const [x, y] of [[420, 900], [700, 920], [480, 1040], [660, 1040], [560, 870]]) s += `<line x1="${x}" y1="${y}" x2="${x + 6}" y2="${y - 50}" stroke="#7a5a2a" stroke-width="6"/>${[0, 72, 144, 216, 288].map(a => `<path d="M${x + 6},${y - 50} q${f(Math.cos(a / 57.3) * 30)},${f(Math.sin(a / 57.3) * 12 - 10)} ${f(Math.cos(a / 57.3) * 50)},${f(Math.sin(a / 57.3) * 22)}" stroke="#2f8a3a" stroke-width="7" fill="none"/>`).join("")}`;
    // piramidi
    for (const [x, y, w] of [[1360, 760, 220], [1560, 800, 140], [1180, 820, 110]]) s += `<path d="M${x - w},${y} L${x},${y - w * 1.1} L${x + w},${y}Z" fill="#e0b060"/><path d="M${x},${y - w * 1.1} L${x + w},${y} L${x + w * .25},${y}Z" fill="#b08040"/>`;
    // tempesta di sabbia
    for (let k = 0; k < 7; k++) s += `<path d="M${f(620 - 200 + k * 20)},${f(400 + k * 12)} a${f(220 - k * 25)},${f(90 - k * 9)} 0 1 1 ${f(400 - k * 50)},0" stroke="#fff3d0" stroke-opacity="${(.15 + k * .05).toFixed(2)}" stroke-width="10" fill="none"/>`;
    // tempio delle sfere in cima
    s += `<rect x="1520" y="210" width="200" height="110" fill="#d8b070" stroke="#8a6030" stroke-width="4"/>${[0, 1, 2, 3, 4].map(i => `<rect x="${1530 + i * 40}" y="230" width="16" height="90" fill="#f0d8a0"/>`).join("")}<path d="M1500,210 L1620,150 L1740,210Z" fill="#c0904a"/>`;
    for (let i = 0; i < 7; i++) s += `<circle cx="${1560 + i * 20}" cy="${190 - (i % 2) * 8}" r="7" fill="#ff9a1f" stroke="#ffe0a0" stroke-width="2"/>`;
    // ossa e cactus
    for (let k = 0; k < 14; k++) { const x = r() * W, y = 150 + r() * 900; s += `<path d="M${f(x)},${f(y)} v-40 m0,14 h-14 v-12 m14,8 h14 v-14" stroke="#4f7d43" stroke-width="7" fill="none" stroke-linecap="round"/>`; }
    s += `<path d="M1050,300 q60,-40 120,0 q40,30 80,0" stroke="#f4ece0" stroke-width="10" fill="none"/>`;
    // carovana
    for (let i = 0; i < 5; i++) s += `<ellipse cx="${120 + i * 50}" cy="${1100 - i * 6}" rx="18" ry="10" fill="#7a5030"/>`;
    return s;
  }
  function lunapark(r) {
    let s = `<defs><radialGradient id="notteLuna" cx=".7" cy=".2" r=".9"><stop offset="0" stop-color="#3a1450"/><stop offset="1" stop-color="#0c0614"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#notteLuna)"/>`;
    for (let k = 0; k < 100; k++) s += `<circle cx="${f(r() * W)}" cy="${f(r() * 300)}" r="${(r() * 1.5 + .3).toFixed(1)}" fill="#fff" opacity="${(.3 + r() * .6).toFixed(2)}"/>`;
    s += `<rect y="560" width="${W}" height="${H - 560}" fill="#1a1020"/>`;
    // vialetti
    for (const d of [curva([[0, 1080], [500, 900], [900, 1000], [1300, 800], [1800, 900]]), curva([[200, 600], [700, 520], [1100, 640], [1600, 560]])]) s += `<path d="${d}" stroke="#2c1c34" stroke-width="60" fill="none"/>`;
    // ruota panoramica
    const [rx, ry, rr] = [1600, 260, 170];
    s += `<line x1="${rx - 90}" y1="${ry + 330}" x2="${rx}" y2="${ry}" stroke="#8a7aa0" stroke-width="10"/><line x1="${rx + 90}" y1="${ry + 330}" x2="${rx}" y2="${ry}" stroke="#8a7aa0" stroke-width="10"/>`;
    s += `<circle cx="${rx}" cy="${ry}" r="${rr}" fill="none" stroke="#ff4fd8" stroke-width="8"/><circle cx="${rx}" cy="${ry}" r="${rr - 30}" fill="none" stroke="#3fd8ff" stroke-width="3"/>`;
    for (let a = 0; a < 12; a++) { const x = rx + Math.cos(a / 6 * Math.PI) * rr, y = ry + Math.sin(a / 6 * Math.PI) * rr; s += `<line x1="${rx}" y1="${ry}" x2="${f(x)}" y2="${f(y)}" stroke="#c0a0e0" stroke-width="3"/><rect x="${f(x - 14)}" y="${f(y)}" width="28" height="22" rx="5" fill="${["#ff4fd8", "#3fd8ff", "#f2c14e"][a % 3]}"/>`; }
    // montagne russe
    const binario = [[1100, 1000], [1200, 760], [1300, 900], [1420, 700], [1520, 960], [1640, 820], [1760, 1000]];
    for (const [x, y] of binario) s += `<line x1="${x}" y1="${y}" x2="${x}" y2="${H}" stroke="#6a5a80" stroke-width="6"/>`;
    s += `<path d="${curva(binario)}" stroke="#ff2e46" stroke-width="12" fill="none"/><path d="${curva(binario)}" stroke="#ffd0d8" stroke-width="3" stroke-dasharray="10 10" fill="none"/>`;
    // tendoni a righe
    const tenda = (x, y, w, c1, c2) => { let t = ""; for (let i = 0; i < 6; i++) t += `<path d="M${x},${y - w} L${f(x - w + i * w / 3)},${y} L${f(x - w + (i + 1) * w / 3)},${y}Z" fill="${i % 2 ? c1 : c2}"/>`; return t + `<rect x="${x - w}" y="${y}" width="${2 * w}" height="${f(w * .6)}" fill="${c2}"/><circle cx="${x}" cy="${y - w - 8}" r="6" fill="#f2c14e"/>`; };
    s += tenda(640, 420, 90, "#ff4fd8", "#fff0fa") + tenda(380, 700, 70, "#3fd8ff", "#e8fbff") + tenda(1640, 1060, 60, "#f2c14e", "#fff6dc") + tenda(250, 340, 55, "#ff2e46", "#ffe8ec");
    // tunnel dell'orrore
    s += `<path d="M600,1180 L600,1060 Q700,980 800,1060 L800,1180Z" fill="#0a0410" stroke="#6fe3a0" stroke-width="6"/><circle cx="660" cy="1040" r="8" fill="#6fe3a0"/><circle cx="740" cy="1040" r="8" fill="#6fe3a0"/>`;
    // giostra dei cavalli
    s += `<ellipse cx="1050" cy="460" rx="110" ry="40" fill="#c08040"/><path d="M940,460 L1050,330 L1160,460Z" fill="#ff4fd8" opacity=".85"/>`;
    // lampadine
    for (let k = 0; k < 70; k++) s += `<circle cx="${f(r() * W)}" cy="${f(560 + r() * 600)}" r="${f(3 + r() * 5)}" fill="${["#ff4fd8", "#3fd8ff", "#f2c14e", "#ffffff"][k % 4]}" opacity=".7" filter="url(#bagliore)"/>`;
    return s;
  }
  function vulcano(r) {
    let s = `<defs><linearGradient id="cieloRosso" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a0e0a"/><stop offset=".5" stop-color="#1e0b08"/><stop offset="1" stop-color="#140806"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#cieloRosso)"/>`;
    // il vulcano
    s += `<path d="M300,780 L760,180 L1040,180 L1500,780Z" fill="#2a1a16"/><path d="M520,780 L800,260 L1000,260 L1280,780Z" fill="#35221c"/>`;
    s += `<ellipse cx="900" cy="185" rx="140" ry="30" fill="#ff5a1f"/><ellipse cx="900" cy="185" rx="90" ry="18" fill="#ffd36b"/><circle cx="900" cy="150" r="200" fill="#ff5a1f" opacity=".1" filter="url(#sfoca)"/>`;
    for (let k = 0; k < 8; k++) s += `<path d="${blob(820 + r() * 160, 60 - r() * 40, 60 + r() * 40, 30 + r() * 20, r, 14, .5)}" fill="#4a3a36" opacity="${(.5 + r() * .3).toFixed(2)}"/>`;
    // fiumi di lava
    for (const d of [curva([[880, 200], [820, 420], [700, 700], [760, 1000], [740, 1200]]), curva([[940, 200], [1080, 460], [1240, 700], [1420, 1000]])]) s += `<path d="${d}" stroke="#ff5a1f" stroke-width="40" fill="none" opacity=".9"/><path d="${d}" stroke="#ffd36b" stroke-width="12" fill="none"/><path d="${d}" stroke="#ff5a1f" stroke-width="80" fill="none" opacity=".15" filter="url(#bagliore)"/>`;
    // grotte di cristallo
    for (let k = 0; k < 18; k++) { const x = 250 + r() * 300, y = 680 + r() * 180, h = 30 + r() * 50; s += `<path d="M${f(x)},${f(y)} l${f(10 + r() * 8)},${f(-h)} l${f(10 + r() * 8)},${f(h)}Z" fill="${k % 2 ? "#3fd8ff" : "#9fefff"}" opacity=".75"/>`; }
    // rocce e cenere
    for (let k = 0; k < 60; k++) s += `<path d="${blob(r() * W, 760 + r() * 440, 20 + r() * 40, 12 + r() * 20, r, 8, .5)}" fill="${["#2a1c18", "#3a2620", "#1c120e"][k % 3]}"/>`;
    for (let k = 0; k < 120; k++) s += `<circle cx="${f(1250 + r() * 550)}" cy="${f(800 + r() * 380)}" r="${(1 + r() * 3).toFixed(1)}" fill="#8a7a74" opacity=".5"/>`;
    // fucina
    s += `<rect x="1560" y="340" width="120" height="80" fill="#3a2a24" stroke="#ff5a1f" stroke-width="4"/><rect x="1600" y="300" width="20" height="40" fill="#3a2a24"/><circle cx="1620" cy="380" r="14" fill="#ffd36b"/>`;
    for (let k = 0; k < 40; k++) s += `<circle cx="${f(r() * W)}" cy="${f(r() * H)}" r="${f(3 + r() * 5)}" fill="#ff9a1f" opacity=".55" filter="url(#bagliore)"/>`;
    return s;
  }

  function inferi(r) {
    let s = `<defs><radialGradient id="fondoInferi" cx=".5" cy=".15" r=".95"><stop offset="0" stop-color="#4a0a10"/><stop offset=".55" stop-color="#1c0608"/><stop offset="1" stop-color="#0c0304"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#fondoInferi)"/>`;
    // crepe di lava nel terreno
    for (let k = 0; k < 26; k++) { let x = r() * W, y = 300 + r() * 900, d = `M${f(x)},${f(y)}`; for (let i = 0; i < 5; i++) { x += (r() - .5) * 140; y += (r() - .5) * 90; d += ` L${f(x)},${f(y)}`; } s += `<path d="${d}" stroke="#ff3a1a" stroke-width="${f(2 + r() * 4)}" fill="none" opacity=".55" filter="url(#bagliore)"/><path d="${d}" stroke="#ffb347" stroke-width="1.5" fill="none" opacity=".7"/>`; }
    // il fiume Stige (nero e verdastro)
    const stige = curva([[-50, 640], [260, 720], [520, 600], [700, 760], [640, 980], [820, 1250]]);
    s += `<path d="${stige}" stroke="#061612" stroke-width="110" fill="none"/><path d="${stige}" stroke="#0c2a22" stroke-width="70" fill="none"/><path d="${stige}" stroke="#3fae8a" stroke-width="3" fill="none" stroke-dasharray="18 30" opacity=".5"/>`;
    s += `<path d="M560,690 L700,700" stroke="#5a4a44" stroke-width="20"/><path d="M560,690 L700,700" stroke="#8a7a70" stroke-width="3" stroke-dasharray="8 8"/>`;
    // lago di fuoco
    s += `<path d="${blob(1160, 600, 200, 90, r)}" fill="#ff5a1f" opacity=".9"/><path d="${blob(1160, 600, 130, 55, r)}" fill="#ffd36b" opacity=".85"/><circle cx="1160" cy="600" r="240" fill="#ff5a1f" opacity=".12" filter="url(#sfoca)"/>`;
    // il trono in alto, su una scalinata
    s += `<path d="M640,420 L760,300 L1040,300 L1160,420Z" fill="#2a0c10" stroke="#5a1a20" stroke-width="4"/>`;
    for (let i = 0; i < 5; i++) s += `<rect x="${700 + i * 20}" y="${300 - i * 22}" width="${400 - i * 40}" height="22" fill="${i % 2 ? "#3a1016" : "#2e0c12"}" stroke="#5a1a20" stroke-width="2"/>`;
    s += `<path d="M840,190 L840,90 L870,120 L900,60 L930,120 L960,90 L960,190Z" fill="#c9a13a" stroke="#6a4a10" stroke-width="3"/><rect x="830" y="186" width="140" height="22" fill="#6a1a20"/>`;
    for (const x of [720, 1080]) s += `<path d="M${x},300 q-20,-60 0,-110 q20,50 0,110Z" fill="#ff5a1f" opacity=".9"/><path d="M${x},300 q-10,-40 0,-70 q10,30 0,70Z" fill="#ffd36b"/>`;
    // corna di roccia
    for (const [x, y, d] of [[200, 230, 1], [1600, 220, -1], [480, 160, 1], [1320, 150, -1]]) s += `<path d="M${x},${y + 120} Q${x + 70 * d},${y} ${x + 20 * d},${y - 80} Q${x + 110 * d},${y + 10} ${x + 70 * d},${y + 120}Z" fill="#1c0a0c" stroke="#3a1418" stroke-width="3"/>`;
    // cerchio del sabba (pentacolo)
    const [px, py, pr] = [1440, 900, 110];
    s += `<circle cx="${px}" cy="${py}" r="${pr}" fill="none" stroke="#ff2e46" stroke-width="5" opacity=".85" filter="url(#bagliore)"/><circle cx="${px}" cy="${py}" r="${pr}" fill="none" stroke="#ff8a8a" stroke-width="2"/>`;
    let stella = ""; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 4 * Math.PI / 5; stella += `${i ? "L" : "M"}${f(px + Math.cos(a) * pr)},${f(py + Math.sin(a) * pr)} `; }
    s += `<path d="${stella}Z" fill="none" stroke="#ff2e46" stroke-width="3"/>`;
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; s += `<circle cx="${f(px + Math.cos(a) * (pr + 24))}" cy="${f(py + Math.sin(a) * (pr + 24))}" r="7" fill="#ffd36b" filter="url(#bagliore)"/>`; }
    // abisso: vortice scuro
    for (let k = 0; k < 7; k++) s += `<ellipse cx="1640" cy="480" rx="${170 - k * 22}" ry="${80 - k * 10}" fill="none" stroke="${k % 2 ? "#3a0a3a" : "#5a1a4a"}" stroke-width="10" opacity="${(.4 + k * .08).toFixed(2)}"/>`;
    s += `<ellipse cx="1640" cy="480" rx="30" ry="14" fill="#000"/>`;
    // valle delle ossa e cimitero
    for (let k = 0; k < 16; k++) { const x = 160 + r() * 320, y = 260 + r() * 200; s += `<path d="M${f(x)},${f(y)} h${f(26 + r() * 16)}" stroke="#d8cfc0" stroke-width="5" stroke-linecap="round" opacity=".7"/>`; }
    for (let k = 0; k < 10; k++) { const x = 520 + r() * 180, y = 480 + r() * 120; s += `<path d="M${f(x)},${f(y)} v-26 a10,10 0 0 1 20,0 v26Z" fill="#3a3034" stroke="#5a4a50" stroke-width="2"/>`; }
    // porta degli inferi
    s += `<path d="M40,1200 L40,1060 Q100,980 160,1060 L160,1200Z" fill="#0a0304" stroke="#c9a13a" stroke-width="6"/><path d="M60,1190 L60,1070 Q100,1010 140,1070 L140,1190Z" fill="#ff3a1a" opacity=".35" filter="url(#bagliore)"/>`;
    // prigioni con catene
    for (let i = 0; i < 4; i++) s += `<rect x="${1600 + i * 40}" y="1060" width="30" height="80" fill="#1a0a0c" stroke="#5a5a62" stroke-width="2"/>${[0, 1, 2].map(j => `<line x1="${1606 + i * 40 + j * 9}" y1="1060" x2="${1606 + i * 40 + j * 9}" y2="1140" stroke="#7a7a82" stroke-width="2"/>`).join("")}`;
    // braci che fluttuano
    for (let k = 0; k < 60; k++) s += `<circle cx="${f(r() * W)}" cy="${f(r() * H)}" r="${f(2 + r() * 5)}" fill="${k % 3 ? "#ff5a1f" : "#ffd36b"}" opacity=".6" filter="url(#bagliore)"/>`;
    return s;
  }
  function lavoro(r) {
    let s = `<rect width="${W}" height="${H}" fill="#cfd6d2"/>`;
    // erba e parchi
    for (let k = 0; k < 8; k++) s += `<path d="${blob(200 + r() * 1400, 200 + r() * 900, 90 + r() * 60, 60 + r() * 40, r)}" fill="#8cc06a" opacity=".8"/>`;
    // strade a griglia
    for (let x = 0; x <= W; x += 180) s += `<rect x="${x}" y="0" width="34" height="${H}" fill="#6a6e74"/><line x1="${x + 17}" y1="0" x2="${x + 17}" y2="${H}" stroke="#f4f4f4" stroke-width="2" stroke-dasharray="16 16"/>`;
    for (let y = 0; y <= H; y += 160) s += `<rect x="0" y="${y}" width="${W}" height="34" fill="#6a6e74"/><line x1="0" y1="${y + 17}" x2="${W}" y2="${y + 17}" stroke="#f4f4f4" stroke-width="2" stroke-dasharray="16 16"/>`;
    // palazzi con tetti colorati (lontano dai luoghi speciali)
    const libero = (x, y) => ![[0, 900, 300, 1200], [770, 870, 1150, 1200], [1480, 900, 1800, 1200], [1450, 80, 1800, 420], [0, 40, 420, 380], [1200, 460, 1450, 680]].some(([a, b, c, d]) => x > a && x < c && y > b && y < d);
    for (let x = 34; x < W; x += 180) for (let y = 34; y < H; y += 160) {
      if (!libero(x + 70, y + 60) || r() < .15) continue;
      const tetto = ["#e07a5a", "#5a9ae0", "#e0c05a", "#9a7ae0", "#5ac0a0", "#e05a7a"][Math.floor(r() * 6)];
      s += `<rect x="${x + 10}" y="${y + 10}" width="${f(110 + r() * 20)}" height="${f(90 + r() * 20)}" rx="6" fill="#f4f0e8" stroke="#a8a49c" stroke-width="2"/><rect x="${x + 20}" y="${y + 20}" width="${f(90 + r() * 10)}" height="${f(70 + r() * 10)}" rx="4" fill="${tetto}" opacity=".85"/>`;
    }
    // villaggio vacanze: piscina e palme
    s += `<rect x="40" y="980" width="240" height="140" rx="40" fill="#3fc0f0" stroke="#f4f4f4" stroke-width="8"/><path d="M60,1040 q30,-12 60,0 t60,0 t60,0" stroke="#bfeeff" stroke-width="3" fill="none"/>`;
    for (const [x, y] of [[30, 940], [290, 950], [160, 1160]]) s += `<line x1="${x}" y1="${y}" x2="${x + 6}" y2="${y - 50}" stroke="#7a5a2a" stroke-width="6"/>${[0, 72, 144, 216, 288].map(a => `<path d="M${x + 6},${y - 50} q${f(Math.cos(a / 57.3) * 20)},${f(Math.sin(a / 57.3) * 10 - 10)} ${f(Math.cos(a / 57.3) * 36)},${f(Math.sin(a / 57.3) * 18)}" stroke="#2fa36b" stroke-width="7" fill="none" stroke-linecap="round"/>`).join("")}`;
    // stadio
    s += `<ellipse cx="960" cy="1030" rx="190" ry="120" fill="#c8c8cc" stroke="#8a8a90" stroke-width="6"/><ellipse cx="960" cy="1030" rx="140" ry="80" fill="#3f9a4a" stroke="#f4f4f4" stroke-width="4"/><line x1="960" y1="950" x2="960" y2="1110" stroke="#f4f4f4" stroke-width="3"/><circle cx="960" cy="1030" r="22" fill="none" stroke="#f4f4f4" stroke-width="3"/>`;
    for (const [x, y] of [[790, 920], [1130, 920], [790, 1140], [1130, 1140]]) s += `<line x1="${x}" y1="${y}" x2="${x}" y2="${y - 60}" stroke="#5a5a62" stroke-width="5"/><rect x="${x - 14}" y="${y - 72}" width="28" height="14" fill="#fffbe0" stroke="#5a5a62" stroke-width="2"/>`;
    // borsa: palazzo con colonne
    s += `<rect x="1230" y="560" width="200" height="100" fill="#ece6d8" stroke="#8a8270" stroke-width="3"/>${[0, 1, 2, 3, 4].map(i => `<rect x="${1245 + i * 38}" y="580" width="16" height="80" fill="#fffdf6" stroke="#b8b0a0"/>`).join("")}<path d="M1215,560 L1330,500 L1445,560Z" fill="#ece6d8" stroke="#8a8270" stroke-width="3"/>`;
    s += `<path d="M1240,640 L1290,610 L1330,630 L1380,580 L1420,600" stroke="#2fa36b" stroke-width="5" fill="none"/>`;
    // set del film: telecamera e riflettori
    s += `<rect x="1520" y="960" width="240" height="170" fill="#2a2a30" stroke="#f2c14e" stroke-width="4"/>${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${1530 + i * 38}" y="970" width="20" height="10" fill="${i % 2 ? "#f4f4f4" : "#1a1a1a"}"/>`).join("")}`;
    for (const x of [1560, 1720]) s += `<path d="M${x},1110 L${x},1040" stroke="#5a5a62" stroke-width="5"/><path d="M${x - 16},1030 L${x + 16},1030 L${x + 26},1000 L${x - 26},1000Z" fill="#c0c0c8"/><path d="M${x},1000 L${x + (x < 1640 ? 60 : -60)},900 L${x + (x < 1640 ? 110 : -110)},930Z" fill="#fff6c0" opacity=".35"/>`;
    // teatro dell'opera con palco
    s += `<path d="M1490,380 L1490,200 Q1640,110 1790,200 L1790,380Z" fill="#7a1a2a" stroke="#c9a13a" stroke-width="5"/><rect x="1530" y="250" width="220" height="110" fill="#1a0a10"/><path d="M1530,250 q30,60 0,110 M1750,250 q-30,60 0,110" stroke="#c0283a" stroke-width="18" fill="none"/>`;
    s += `<rect x="1610" y="320" width="60" height="26" rx="4" fill="#0a0a0a"/><rect x="1614" y="324" width="52" height="6" fill="#f4f4f4"/>`;
    // montagna innevata in alto a sinistra
    s += `<path d="M20,380 L230,80 L420,380Z" fill="#8a8e96"/><path d="M160,180 L230,80 L300,180 L270,170 L230,200 L195,170Z" fill="#fafafa"/><path d="M260,380 L360,240 L460,380Z" fill="#9aa0a8"/>`;
    // giungla a destra
    for (let k = 0; k < 40; k++) s += `<circle cx="${f(1600 + r() * 200)}" cy="${f(560 + r() * 200)}" r="${f(16 + r() * 18)}" fill="${["#2f7a3a", "#3f8f4a", "#246a30"][k % 3]}"/>`;
    // laboratorio e studio di registrazione
    s += `<rect x="650" y="370" width="140" height="80" rx="6" fill="#f4f8f8" stroke="#3fd8ff" stroke-width="4"/><path d="M700,390 l0,30 l-14,24 h42 l-14,-24 v-30Z" fill="#7dff6b" opacity=".7"/>`;
    s += `<rect x="1010" y="220" width="140" height="80" rx="6" fill="#2a1a3a" stroke="#b866ff" stroke-width="4"/>${[0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="${1024 + i * 17}" y="${280 - (i * 37 % 40)}" width="9" height="${(i * 37 % 40) + 6}" fill="#b866ff"/>`).join("")}`;
    // scuola
    s += `<rect x="270" y="520" width="140" height="80" fill="#c0603a" stroke="#7a3a20" stroke-width="3"/><path d="M260,520 L340,480 L420,520Z" fill="#8a3a20"/><rect x="330" y="560" width="22" height="40" fill="#5a3a20"/>`;
    // alberi sparsi e auto
    for (let k = 0; k < 50; k++) s += `<circle cx="${f(r() * W)}" cy="${f(r() * H)}" r="${f(8 + r() * 8)}" fill="#4f9a4a" opacity=".85"/>`;
    for (let k = 0; k < 18; k++) { const v = r() < .5, x = v ? Math.floor(r() * 10) * 180 + 6 : r() * W, y = v ? r() * H : Math.floor(r() * 8) * 160 + 6; s += `<rect x="${f(x)}" y="${f(y)}" width="${v ? 14 : 26}" height="${v ? 26 : 14}" rx="4" fill="${["#ff3344", "#3f7fe0", "#f2c14e", "#f4f4f4"][k % 4]}"/>`; }
    return s;
  }

  function specchi(r) {
    let s = `<defs><radialGradient id="fondoSpecchi" cx=".5" cy=".25" r=".9"><stop offset="0" stop-color="#3a1a5a"/><stop offset=".6" stop-color="#160a26"/><stop offset="1" stop-color="#08040e"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#fondoSpecchi)"/>`;
    // frammenti di altri mondi: schegge colorate con dentro i colori delle serie
    const colori = ["#4c95ff", "#ff9a1f", "#f2c14e", "#ff2e46", "#43d39e", "#d4145a", "#a6e22e"];
    for (let k = 0; k < 34; k++) {
      const cx = r() * W, cy = r() * H, R = 60 + r() * 110, n = 3 + Math.floor(r() * 3), a0 = r() * 6.28;
      let d = ""; for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.28 + (r() - .5) * .6, rr = R * (.6 + r() * .5); d += `${i ? "L" : "M"}${f(cx + Math.cos(a) * rr)},${f(cy + Math.sin(a) * rr * .7)} `; }
      const c = colori[k % colori.length];
      s += `<path d="${d}Z" fill="${c}" opacity=".13" stroke="#e8d8ff" stroke-width="2" stroke-opacity=".35"/>`;
    }
    // crepe dello specchio che partono dal centro in alto
    for (let k = 0; k < 18; k++) { let x = 900, y = 260, d = `M${x},${y}`; const a = r() * 6.28; for (let i = 0; i < 6; i++) { x += Math.cos(a + (r() - .5) * .8) * 90; y += Math.sin(a + (r() - .5) * .8) * 70; d += ` L${f(x)},${f(y)}`; } s += `<path d="${d}" stroke="#e8d8ff" stroke-width="${f(1 + r() * 2)}" fill="none" opacity=".45"/>`; }
    // il cuore del multiverso: anelli
    for (let k = 0; k < 6; k++) s += `<ellipse cx="900" cy="240" rx="${150 - k * 20}" ry="${80 - k * 10}" fill="none" stroke="${colori[k]}" stroke-width="5" opacity=".55" filter="url(#bagliore)"/>`;
    s += `<circle cx="900" cy="240" r="26" fill="#fff" opacity=".9" filter="url(#bagliore)"/>`;
    // lo specchio da cui entri
    s += `<rect x="60" y="1010" width="120" height="170" rx="60" fill="#c8b8ff" opacity=".35" stroke="#f2c14e" stroke-width="8"/><rect x="80" y="1030" width="80" height="130" rx="40" fill="#fff" opacity=".25"/>`;
    for (let k = 0; k < 90; k++) s += `<circle cx="${f(r() * W)}" cy="${f(r() * H)}" r="${f(1 + r() * 3)}" fill="#e8d8ff" opacity="${(.3 + r() * .6).toFixed(2)}"/>`;
    return s;
  }
  function treno(r) {
    // fasce di mondi diversi uno dopo l'altro (città, deserto, bosco, neve, mare, inferi), con la ferrovia che li attraversa
    const mondi = [["#2a3240", "#3a4456"], ["#c9a86a", "#b08f52"], ["#1f5a34", "#2a6a40"], ["#d8e4ee", "#bfd0de"], ["#1a4a7a", "#235a90"], ["#3a0c10", "#521418"]];
    let s = "";
    mondi.forEach(([a, b], i) => { const x0 = i * W / mondi.length; s += `<rect x="${f(x0)}" y="0" width="${f(W / mondi.length + 2)}" height="${H}" fill="${a}"/>`;
      for (let k = 0; k < 12; k++) s += `<path d="${blob(x0 + r() * W / mondi.length, r() * H, 40 + r() * 60, 25 + r() * 40, r)}" fill="${b}" opacity=".8"/>`; });
    // sfumature tra un mondo e l'altro (i portali)
    for (let i = 1; i < mondi.length; i++) { const x = i * W / mondi.length; s += `<rect x="${f(x - 30)}" y="0" width="60" height="${H}" fill="#fff" opacity=".1"/><line x1="${f(x)}" y1="0" x2="${f(x)}" y2="${H}" stroke="#c38bff" stroke-width="4" stroke-dasharray="10 14" opacity=".6"/>`; }
    // pioggia
    for (let k = 0; k < 160; k++) { const x = r() * W, y = r() * H; s += `<line x1="${f(x)}" y1="${f(y)}" x2="${f(x - 8)}" y2="${f(y + 26)}" stroke="#bfe0ff" stroke-width="1.5" opacity=".35"/>`; }
    // ferrovia (traversine + binari) lungo il percorso
    const via = curva([[-40, 950], [150, 900], [450, 760], [760, 860], [1060, 700], [1360, 820], [1640, 560], [1860, 520]]);
    s += `<path d="${via}" stroke="#5a4030" stroke-width="44" fill="none" stroke-dasharray="8 16"/><path d="${via}" stroke="#c0c0c8" stroke-width="22" fill="none"/><path d="${via}" stroke="#4a4a52" stroke-width="14" fill="none"/>`;
    // il treno in cima a destra
    for (let k = 0; k < 4; k++) s += `<rect x="${1560 + k * 56}" y="${470 - k * 6}" width="50" height="34" rx="6" fill="${k ? "#c0392b" : "#2a2a30"}" stroke="#111" stroke-width="3"/>`;
    s += `<rect x="1556" y="440" width="18" height="26" fill="#2a2a30"/><circle cx="1565" cy="420" r="16" fill="#ddd" opacity=".6"/><circle cx="1550" cy="395" r="22" fill="#ddd" opacity=".4"/>`;
    return s;
  }
  function torre(r) {
    let s = `<defs><radialGradient id="fondoTorre" cx=".5" cy=".55" r=".8"><stop offset="0" stop-color="#3a2a10"/><stop offset=".7" stop-color="#1a1206"/><stop offset="1" stop-color="#0a0703"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#fondoTorre)"/>`;
    // la torre vista dall'alto: piani concentrici che salgono verso il centro
    for (let k = 0; k < 7; k++) s += `<ellipse cx="900" cy="640" rx="${780 - k * 105}" ry="${520 - k * 70}" fill="${k % 2 ? "#3a2c14" : "#2c2210"}" stroke="#c9a13a" stroke-width="3" opacity=".95"/>`;
    // quadrante d'orologio al centro
    s += `<circle cx="900" cy="640" r="120" fill="#efe3c0" stroke="#c9a13a" stroke-width="10"/>`;
    for (let k = 0; k < 12; k++) { const a = k / 12 * 6.28; s += `<line x1="${f(900 + Math.cos(a) * 95)}" y1="${f(640 + Math.sin(a) * 95)}" x2="${f(900 + Math.cos(a) * 112)}" y2="${f(640 + Math.sin(a) * 112)}" stroke="#3a2c14" stroke-width="${k % 3 ? 3 : 7}"/>`; }
    s += `<line x1="900" y1="640" x2="900" y2="560" stroke="#3a2c14" stroke-width="9" stroke-linecap="round"/><line x1="900" y1="640" x2="960" y2="660" stroke="#3a2c14" stroke-width="6" stroke-linecap="round"/><circle cx="900" cy="640" r="10" fill="#c9a13a"/>`;
    // ingranaggi
    const ingr = (cx, cy, R, n) => { let d = ""; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * 6.28, rr = i % 2 ? R : R * .82; d += `${i ? "L" : "M"}${f(cx + Math.cos(a) * rr)},${f(cy + Math.sin(a) * rr)} `; } return `<path d="${d}Z" fill="#6a5020" stroke="#c9a13a" stroke-width="3"/><circle cx="${cx}" cy="${cy}" r="${f(R * .3)}" fill="#1a1206"/>`; };
    s += ingr(1650, 1080, 90, 12) + ingr(1530, 1150, 50, 9) + ingr(130, 140, 70, 10) + ingr(230, 230, 40, 8);
    // giardino sospeso (verde) e sabbia del tempo
    for (let k = 0; k < 20; k++) s += `<circle cx="${f(1450 + r() * 160)}" cy="${f(460 + r() * 120)}" r="${f(12 + r() * 16)}" fill="${["#3f8f4a", "#2f7a3a", "#7dffb0"][k % 3]}" opacity=".85"/>`;
    for (let k = 0; k < 80; k++) s += `<circle cx="${f(r() * W)}" cy="${f(r() * H)}" r="${f(1 + r() * 2.5)}" fill="#f2c14e" opacity="${(.2 + r() * .5).toFixed(2)}"/>`;
    return s;
  }
  function springfield(r) {
    let s = `<rect width="${W}" height="${H}" fill="#9bd36a"/>`;
    // cielo azzurro con nuvole in alto (la collina con la scritta Springfield)
    s += `<path d="M0,0 H${W} V150 Q1300,210 900,170 T0,190Z" fill="#8fd3ff"/>`;
    for (let k = 0; k < 7; k++) { const x = 100 + k * 250 + r() * 60, y = 40 + r() * 50; s += `<g fill="#ffffff" opacity=".95"><ellipse cx="${f(x)}" cy="${f(y)}" rx="60" ry="22"/><ellipse cx="${f(x + 40)}" cy="${f(y - 14)}" rx="40" ry="22"/><ellipse cx="${f(x - 35)}" cy="${f(y - 8)}" rx="34" ry="18"/></g>`; }
    s += `<path d="M1050,330 Q1260,150 1480,330Z" fill="#6fb24a"/><text x="1265" y="300" text-anchor="middle" font-size="40" font-weight="900" fill="#ffffff" stroke="#2a5a1a" stroke-width="2" font-family="Arial Black, sans-serif" transform="rotate(-6 1265 300)">SPRINGFIELD</text>`;
    // fiume e laghetto
    s += `<path d="M0,700 C200,640 300,760 480,720 S760,640 900,700" stroke="#4fb6ff" stroke-width="40" fill="none" opacity=".85"/>`;
    // strade
    const strada = d => `<path d="${d}" stroke="#7b7f86" stroke-width="44" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#f4e27a" stroke-width="3" stroke-dasharray="18 18" fill="none"/>`;
    s += strada("M0,1060 H1800") + strada("M0,860 C400,830 800,900 1800,840") + strada("M460,1200 V430") + strada("M1000,1200 V420 H1800") + strada("M1350,1200 V420");
    // casette di Springfield con tetti colorati (lontane dai luoghi speciali)
    const libero = (x, y) => ![[0, 960, 300, 1200], [300, 860, 560, 1050], [620, 1050, 880, 1200], [950, 480, 1200, 720], [1500, 900, 1800, 1200], [1580, 120, 1800, 420], [100, 180, 460, 460], [700, 170, 960, 340], [480, 470, 720, 660], [1040, 150, 1500, 350]].some(([a, b, c, d]) => x > a && x < c && y > b && y < d);
    for (let k = 0; k < 70; k++) {
      const x = 60 + r() * 1680, y = 380 + r() * 760; if (!libero(x, y)) continue;
      const tetto = ["#e05a5a", "#5a8ae0", "#e0a35a", "#9a6ae0", "#5ab08a", "#e05aa0"][Math.floor(r() * 6)];
      s += `<rect x="${f(x)}" y="${f(y)}" width="44" height="34" fill="#fff1c0" stroke="#7a6a40" stroke-width="2"/><path d="M${f(x - 6)},${f(y)} L${f(x + 22)},${f(y - 22)} L${f(x + 50)},${f(y)}Z" fill="${tetto}" stroke="#6a4a3a" stroke-width="2"/><rect x="${f(x + 17)}" y="${f(y + 16)}" width="10" height="18" fill="#8a5a3a"/>`;
    }
    // alberi
    for (let k = 0; k < 45; k++) { const x = r() * W, y = 360 + r() * 840; if (!libero(x, y)) continue; s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(12 + r() * 10)}" fill="${["#4a9a3a", "#3a8a30", "#5aaa40"][k % 3]}" stroke="#2a6a20" stroke-width="2"/>`; }
    // centrale nucleare: due torri di raffreddamento con il fumo
    for (const x of [200, 330]) s += `<path d="M${x - 50},440 Q${x - 30},350 ${x - 40},250 H${x + 40} Q${x + 30},350 ${x + 50},440Z" fill="#c8cdd2" stroke="#7a8088" stroke-width="4"/><ellipse cx="${x}" cy="250" rx="40" ry="10" fill="#9aa0a8"/>${[0, 1, 2].map(i => `<circle cx="${x + i * 14 - 10}" cy="${215 - i * 30}" r="${22 + i * 8}" fill="#eef2f4" opacity="${.75 - i * .2}"/>`).join("")}`;
    s += `<rect x="130" y="400" width="300" height="50" fill="#a8aeb4" stroke="#6a7078" stroke-width="3"/><circle cx="280" cy="425" r="16" fill="#ffd90f" stroke="#2a2a2a" stroke-width="3"/><path d="M280,425 l0,-14 a14,14 0 0 1 12,7Z M280,425 l12,7 a14,14 0 0 1 -24,0Z" fill="#2a2a2a"/>`;
    // barile verde fosforescente nel fiume
    s += `<ellipse cx="600" cy="690" rx="16" ry="10" fill="#7dff3a" stroke="#3a8a10" stroke-width="3"/>`;
    // scuola elementare
    s += `<rect x="20" y="1000" width="250" height="110" fill="#e8a060" stroke="#7a4a20" stroke-width="4"/>${[0, 1, 2, 3, 4].map(i => `<rect x="${38 + i * 46}" y="1020" width="30" height="26" fill="#bfe8ff" stroke="#7a4a20" stroke-width="2"/>`).join("")}<rect x="130" y="1070" width="30" height="40" fill="#7a4a20"/><line x1="250" y1="1000" x2="250" y2="940" stroke="#5a5a5a" stroke-width="4"/><path d="M250,940 h30 v18 h-30Z" fill="#e04a4a"/>`;
    // taverna di Moe
    s += `<rect x="330" y="880" width="170" height="110" fill="#5a4030" stroke="#2a1a10" stroke-width="4"/><rect x="345" y="860" width="140" height="30" rx="4" fill="#1a1a1a"/><text x="415" y="882" text-anchor="middle" font-size="22" font-weight="900" fill="#ff5a5a" font-family="Arial Black, sans-serif">MOE'S</text>${[0, 1, 2].map(i => `<path d="M${352 + i * 46},910 l15,-15 l15,15 l-15,15Z" fill="${["#3aa04a", "#e04a4a", "#3a6ae0"][i]}"/>`).join("")}<rect x="400" y="945" width="30" height="45" fill="#2a1a10"/>`;
    // chiesa
    s += `<rect x="640" y="1080" width="180" height="100" fill="#f4ece0" stroke="#8a7a6a" stroke-width="4"/><path d="M630,1080 L730,1010 L830,1080Z" fill="#c05a3a" stroke="#6a3020" stroke-width="3"/><rect x="710" y="950" width="40" height="70" fill="#f4ece0" stroke="#8a7a6a" stroke-width="3"/><path d="M705,950 L730,910 L755,950Z" fill="#c05a3a"/><path d="M730,880 v26 M720,890 h20" stroke="#5a4a3a" stroke-width="5"/>`;
    // studio di Krusty: tendone con la faccia del clown
    s += `<path d="M960,690 Q1075,520 1190,690Z" fill="#e04a8a" stroke="#7a1a4a" stroke-width="4"/>${[0, 1, 2, 3].map(i => `<path d="M${985 + i * 50},690 Q${1010 + i * 50},610 ${1035 + i * 50},690" fill="${i % 2 ? "#ffd90f" : "#3ac0e0"}" opacity=".85"/>`).join("")}<circle cx="1075" cy="620" r="26" fill="#fff1c0" stroke="#2a2a2a" stroke-width="2"/><circle cx="1075" cy="626" r="7" fill="#e02a2a"/><path d="M1050,610 q-14,-10 -6,-22 M1100,610 q14,-10 6,-22" stroke="#3ac06a" stroke-width="9" fill="none"/>`;
    // stazione di polizia
    s += `<rect x="1530" y="960" width="230" height="120" fill="#5a7ab0" stroke="#2a3a60" stroke-width="4"/><rect x="1575" y="935" width="140" height="30" fill="#2a3a60"/><text x="1645" y="957" text-anchor="middle" font-size="18" font-weight="900" fill="#ffffff" font-family="Arial Black, sans-serif">POLICE</text><rect x="1630" y="1030" width="30" height="50" fill="#2a3a60"/><rect x="1560" y="1110" width="70" height="30" rx="8" fill="#ffffff" stroke="#2a2a2a" stroke-width="2"/><rect x="1580" y="1104" width="30" height="8" fill="#e02a2a"/>`;
    // casa dei Simpson: rosa con il tetto marrone, garage e prato
    s += `<rect x="1600" y="230" width="190" height="120" fill="#f4a6c0" stroke="#8a4a6a" stroke-width="4"/><path d="M1590,230 L1695,160 L1800,230Z" fill="#8a5a3a" stroke="#4a2a1a" stroke-width="3"/><rect x="1640" y="260" width="34" height="30" fill="#bfe8ff" stroke="#8a4a6a" stroke-width="2"/><rect x="1720" y="260" width="34" height="30" fill="#bfe8ff" stroke="#8a4a6a" stroke-width="2"/><rect x="1680" y="300" width="30" height="50" fill="#8a5a3a"/><rect x="1580" y="300" width="20" height="50" fill="#e8d8b0"/>`;
    // Kwik-E-Mart e il ciambellone gigante di Lard Lad
    s += `<rect x="730" y="190" width="200" height="90" fill="#e8f0e0" stroke="#3a7a5a" stroke-width="4"/><rect x="730" y="190" width="200" height="22" fill="#3a9a6a"/><path d="M730,212 h200" stroke="#e04a4a" stroke-width="6"/>`;
    s += `<rect x="540" y="560" width="130" height="80" fill="#f4e0c0" stroke="#8a6a40" stroke-width="3"/><circle cx="605" cy="520" r="44" fill="#e8a060" stroke="#8a5a20" stroke-width="4"/><circle cx="605" cy="520" r="30" fill="#ff8ad0"/><circle cx="605" cy="520" r="14" fill="#9bd36a" stroke="#8a5a20" stroke-width="3"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<rect x="${f(605 + Math.cos(i) * 20)}" y="${f(520 + Math.sin(i * 1.7) * 20)}" width="7" height="3" fill="${["#ffd90f", "#3ac0e0", "#ffffff", "#e04a4a"][i % 4]}" transform="rotate(${i * 40} ${f(605 + Math.cos(i) * 20)} ${f(520 + Math.sin(i * 1.7) * 20)})"/>`).join("")}`;
    // ciambelle sparse
    for (let k = 0; k < 10; k++) { const x = 80 + r() * 1640, y = 400 + r() * 760; if (!libero(x, y)) continue; s += `<circle cx="${f(x)}" cy="${f(y)}" r="9" fill="#ff8ad0" stroke="#c08040" stroke-width="4"/><circle cx="${f(x)}" cy="${f(y)}" r="3" fill="#9bd36a"/>`; }
    return s;
  }
  function barbacasa(r) {
    let s = `<rect width="${W}" height="${H}" fill="#a8e07a"/>`;
    // cielo e nuvolette tonde
    s += `<path d="M0,0 H${W} V120 Q900,190 0,140Z" fill="#9fdcff"/>`;
    for (let k = 0; k < 8; k++) { const x = 80 + k * 230 + r() * 50, y = 40 + r() * 40; s += `<g fill="#ffffff"><circle cx="${f(x)}" cy="${f(y)}" r="22"/><circle cx="${f(x + 26)}" cy="${f(y - 8)}" r="26"/><circle cx="${f(x + 54)}" cy="${f(y)}" r="20"/></g>`; }
    // colline morbide
    for (let k = 0; k < 6; k++) s += `<path d="${blob(150 + r() * 1500, 300 + r() * 800, 160 + r() * 90, 80 + r() * 50, r, 18, .12)}" fill="${["#96d46a", "#b4e88a", "#8acb5e"][k % 3]}" opacity=".85"/>`;
    // sentierini di sassolini
    for (let k = 0; k < 140; k++) s += `<circle cx="${f(r() * W)}" cy="${f(260 + r() * 940)}" r="${f(3 + r() * 4)}" fill="#e8dcc0" opacity=".7"/>`;
    // fiori ovunque
    const libero = (x, y) => ![[0, 980, 320, 1200], [280, 520, 520, 700], [640, 1040, 900, 1200], [940, 460, 1230, 660], [1540, 900, 1800, 1200], [1080, 80, 1540, 330], [140, 200, 420, 420], [1560, 330, 1780, 520], [700, 220, 940, 380], [1360, 560, 1540, 720]].some(([a, b, c, d]) => x > a && x < c && y > b && y < d);
    for (let k = 0; k < 160; k++) { const x = r() * W, y = 230 + r() * 970; if (!libero(x, y)) continue; const c = ["#ff8fc8", "#ffd90f", "#ffffff", "#c38bff", "#ff6a6a"][k % 5];
      s += `<g>${[0, 72, 144, 216, 288].map(a => `<circle cx="${f(x + Math.cos(a / 57.3) * 6)}" cy="${f(y + Math.sin(a / 57.3) * 6)}" r="5" fill="${c}"/>`).join("")}<circle cx="${f(x)}" cy="${f(y)}" r="4" fill="#ffb84a"/></g>`; }
    // alberi tondi
    for (let k = 0; k < 30; k++) { const x = r() * W, y = 300 + r() * 900; if (!libero(x, y)) continue; s += `<rect x="${f(x - 4)}" y="${f(y)}" width="8" height="24" fill="#8a5a3a"/><circle cx="${f(x)}" cy="${f(y - 8)}" r="${f(20 + r() * 8)}" fill="${["#5ab04a", "#4a9a3a", "#6ac05a"][k % 3]}"/>`; }
    // la casa rosa dei Barbapapà: forme a bolla, finestre tonde, comignoli storti
    s += `<path d="M1100,330 Q1090,180 1180,150 Q1220,60 1300,110 Q1380,50 1430,140 Q1520,160 1510,330Z" fill="#ff9ccc" stroke="#d0609a" stroke-width="6"/>`;
    s += `<path d="M1200,150 q-10,-60 10,-80 q20,10 14,80Z M1400,130 q0,-50 20,-70 q18,14 6,72Z" fill="#ff9ccc" stroke="#d0609a" stroke-width="5"/>`;
    for (const [x, y, rr] of [[1180, 230, 22], [1260, 200, 26], [1350, 190, 22], [1430, 240, 24], [1300, 280, 18]]) s += `<circle cx="${x}" cy="${y}" r="${rr}" fill="#bfe8ff" stroke="#d0609a" stroke-width="4"/><path d="M${x - rr},${y} h${rr * 2} M${x},${y - rr} v${rr * 2}" stroke="#d0609a" stroke-width="2"/>`;
    s += `<path d="M1280,330 v-46 a24,24 0 0 1 48,0 v46Z" fill="#c0508a"/>`;
    // laghetto
    s += `<path d="${blob(270, 330, 120, 70, r, 16, .15)}" fill="#6ac8ff" stroke="#ffffff" stroke-width="6"/>`;
    for (let k = 0; k < 4; k++) s += `<ellipse cx="${f(200 + k * 45)}" cy="${f(320 + (k % 2) * 25)}" rx="14" ry="7" fill="#5ab04a"/>`;
    // laboratorio blu (cupola), biblioteca, campo sportivo, sala della musica, atelier, zoo
    s += `<path d="M300,680 v-60 a100,70 0 0 1 200,0 v60Z" fill="#4fa8ff" stroke="#2a5a9a" stroke-width="5"/><circle cx="400" cy="610" r="18" fill="#bfe8ff" stroke="#2a5a9a" stroke-width="3"/><path d="M460,560 q20,-40 0,-70" stroke="#7dffb0" stroke-width="8" fill="none"/>`;
    s += `<path d="M660,1180 v-90 q110,-70 220,0 v90Z" fill="#ffb84a" stroke="#a0602a" stroke-width="5"/>${[0, 1, 2, 3, 4].map(i => `<rect x="${680 + i * 38}" y="1110" width="16" height="50" rx="3" fill="${["#e04a4a", "#3a6ae0", "#5ac05a", "#c38bff", "#ffd90f"][i]}"/>`).join("")}`;
    s += `<rect x="950" y="480" width="270" height="170" rx="80" fill="#5ab04a" stroke="#ffffff" stroke-width="6"/><line x1="1085" y1="480" x2="1085" y2="650" stroke="#ffffff" stroke-width="4"/><circle cx="1085" cy="565" r="30" fill="none" stroke="#ffffff" stroke-width="4"/>`;
    s += `<path d="M1560,1180 v-120 q120,-90 240,0 v120Z" fill="#c38bff" stroke="#7a4ab0" stroke-width="5"/>${[0, 1, 2, 3].map(i => `<text x="${1600 + i * 50}" y="${1110 - (i % 2) * 20}" font-size="30" fill="#ffffff">${["♪", "♫", "♪", "♬"][i]}</text>`).join("")}`;
    s += `<rect x="720" y="250" width="200" height="110" rx="40" fill="#2a2a3a" stroke="#ffd90f" stroke-width="4"/>${[0xe04a4a, 0x3a6ae0, 0xffd90f, 0x5ac05a].map((c, i) => `<circle cx="${760 + i * 40}" cy="310" r="14" fill="#${c.toString(16).padStart(6, "0")}"/>`).join("")}`;
    s += `<rect x="1570" y="340" width="200" height="160" rx="30" fill="#e8d8a0" stroke="#a08a4a" stroke-width="5" stroke-dasharray="10 8"/><text x="1610" y="440" font-size="40">🐘</text><text x="1680" y="470" font-size="34">🦒</text>`;
    // prato degli ombrelli
    for (const [x, y, c] of [[1390, 640, "#5ac05a"], [1450, 600, "#ff8fc8"], [1500, 660, "#4fa8ff"]]) s += `<path d="M${x - 30},${y} a30,22 0 0 1 60,0Z" fill="${c}"/><line x1="${x}" y1="${y}" x2="${x}" y2="${y + 34}" stroke="#5a4a3a" stroke-width="4"/>`;
    // gocce di pioggia leggere
    for (let k = 0; k < 60; k++) { const x = r() * W, y = 150 + r() * 1050; s += `<line x1="${f(x)}" y1="${f(y)}" x2="${f(x - 4)}" y2="${f(y + 14)}" stroke="#4fa8ff" stroke-width="2" opacity=".35"/>`; }
    return s;
  }
  function galassia(r) {
    let s = `<rect width="${W}" height="${H}" fill="#070a1c"/>`;
    // nebulose
    for (const [x, y, c] of [[400, 500, "#3a1a6a"], [1300, 800, "#0a3a6a"], [900, 300, "#5a1a4a"], [1500, 300, "#1a2a6a"]]) s += `<ellipse cx="${x}" cy="${y}" rx="${f(300 + r() * 150)}" ry="${f(180 + r() * 100)}" fill="${c}" opacity=".45" filter="url(#sfoca)"/>`;
    // stelle
    for (let k = 0; k < 420; k++) s += `<circle cx="${f(r() * W)}" cy="${f(r() * H)}" r="${(r() * 1.8 + .4).toFixed(1)}" fill="#ffffff" opacity="${(.3 + r() * .7).toFixed(2)}"/>`;
    for (let k = 0; k < 12; k++) { const x = r() * W, y = r() * H; s += `<path d="M${f(x)},${f(y - 8)} L${f(x + 2)},${f(y - 2)} L${f(x + 8)},${f(y)} L${f(x + 2)},${f(y + 2)} L${f(x)},${f(y + 8)} L${f(x - 2)},${f(y + 2)} L${f(x - 8)},${f(y)} L${f(x - 2)},${f(y - 2)}Z" fill="#fff6d0"/>`; }
    // Tatooine: pianeta di sabbia con due soli
    s += `<circle cx="150" cy="1080" r="120" fill="#d8b07a"/><path d="M40,1060 q110,-30 220,0 M50,1110 q100,-20 200,10" stroke="#b08a50" stroke-width="10" fill="none" opacity=".6"/><circle cx="300" cy="940" r="26" fill="#ffd04a"/><circle cx="350" cy="960" r="18" fill="#ff9a3a"/>`;
    // cantina: stazione/avamposto
    s += `<circle cx="440" cy="900" r="70" fill="#a89070"/><rect x="400" y="880" width="80" height="40" rx="20" fill="#5a4a3a"/>`;
    // Coruscant con il Senato
    s += `<circle cx="780" cy="1100" r="110" fill="#5a6a8a"/>${[0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="${700 + i * 22}" y="${1020 - (i * 37 % 50)}" width="12" height="${60 + (i * 37 % 50)}" fill="#ffd04a" opacity=".6"/>`).join("")}<path d="M740,1080 a40,20 0 0 1 80,0Z" fill="#c0c8d8"/>`;
    // base ribelle su una luna verde
    s += `<circle cx="1080" cy="560" r="80" fill="#3a8a4a"/><circle cx="1050" cy="540" r="20" fill="#2a6a3a"/><circle cx="1110" cy="590" r="14" fill="#2a6a3a"/>`;
    // Mustafar: pianeta di lava
    s += `<circle cx="1660" cy="1080" r="120" fill="#3a1a10"/>${[0, 1, 2, 3].map(i => `<path d="M${1580 + i * 40},${1000 + i * 20} q30,40 10,90" stroke="#ff6a2a" stroke-width="8" fill="none"/>`).join("")}`;
    // Morte Nera
    s += `<circle cx="1380" cy="190" r="140" fill="#8a909a" stroke="#5a606a" stroke-width="4"/><path d="M1240,190 h280" stroke="#5a606a" stroke-width="5"/><circle cx="1330" cy="140" r="34" fill="#6a707a" stroke="#4a505a" stroke-width="4"/><circle cx="1330" cy="140" r="10" fill="#3a404a"/>`;
    for (let k = 0; k < 30; k++) s += `<rect x="${f(1260 + r() * 240)}" y="${f(100 + r() * 180)}" width="4" height="2" fill="#ffd04a" opacity=".7"/>`;
    // pianeta ghiacciato
    s += `<circle cx="300" cy="300" r="90" fill="#dfeef8"/><path d="M230,280 q70,-20 140,0" stroke="#a8c8e0" stroke-width="10" fill="none"/>`;
    // asteroidi
    for (let k = 0; k < 18; k++) s += `<path d="${blob(f(700 + r() * 260), f(220 + r() * 170), 10 + r() * 16, 8 + r() * 12, r, 8, .3)}" fill="#6a5a50"/>`;
    // flotta imperiale: triangoli grigi
    for (const [x, y, k] of [[1640, 540, 1], [1720, 600, .7], [1600, 620, .6]]) s += `<path d="M${x},${y} l${f(-90 * k)},${f(30 * k)} l${f(90 * k)},${f(30 * k)}Z" fill="#b0b8c4" stroke="#6a707a" stroke-width="2"/>`;
    // tempio Jedi
    s += `<circle cx="520" cy="560" r="60" fill="#7a6a5a"/><path d="M480,560 h80 l-10,-50 h-60Z" fill="#d8c8a8"/>${[0, 1, 2, 3].map(i => `<rect x="${488 + i * 18}" y="470" width="6" height="40" fill="#d8c8a8"/>`).join("")}`;
    // un caccia ala X e un caccia TIE in volo
    s += `<g transform="translate(1000 900) rotate(-20)"><rect x="-30" y="-4" width="60" height="8" fill="#e0e0e0"/><path d="M-10,-4 l-20,-22 h8 l18,22Z M-10,4 l-20,22 h8 l18,-22Z" fill="#c0c0c0"/><circle cx="30" cy="0" r="3" fill="#ff4a4a"/></g>`;
    s += `<g transform="translate(1180 300)"><circle r="9" fill="#5a606a"/><rect x="-22" y="-20" width="6" height="40" fill="#3a404a"/><rect x="16" y="-20" width="6" height="40" fill="#3a404a"/><line x1="-16" y1="0" x2="16" y2="0" stroke="#5a606a" stroke-width="4"/></g>`;
    return s;
  }
  function elementi(r) {
    // un mondo diviso tra gli elementi: foresta, lago, ghiacci, palude, vulcano e il trono sospeso in cielo
    let s = `<defs><linearGradient id="cieloEl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a2a4a"/><stop offset=".45" stop-color="#2a4a5a"/><stop offset="1" stop-color="#1c3a2a"/></linearGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#cieloEl)"/>`;
    // aurora in cielo
    for (const [y, c] of [[120, "#3fe0c0"], [170, "#7d5aff"], [220, "#3fd8ff"]]) s += `<path d="M0,${y} q450,-90 900,0 t900,0" stroke="${c}" stroke-width="40" fill="none" opacity=".18" filter="url(#sfoca)"/>`;
    for (let k = 0; k < 140; k++) s += `<circle cx="${f(r() * W)}" cy="${f(r() * 420)}" r="${(r() * 1.6 + .3).toFixed(1)}" fill="#ffffff" opacity="${(.2 + r() * .6).toFixed(2)}"/>`;
    // vette di ghiaccio (in alto a sinistra)
    s += `<path d="M0,640 L120,330 L210,470 L320,200 L440,450 L540,300 L700,640Z" fill="#b8d8ec"/><path d="M120,330 L160,420 L140,430 Z M320,200 L370,330 L300,320Z M540,300 L580,380 L520,370Z" fill="#ffffff"/>`;
    s += `<path d="M0,640 L700,640 L700,700 L0,700Z" fill="#dff0fa"/>`;
    for (let k = 0; k < 40; k++) { const x = r() * 680, y = 560 + r() * 120, h = 14 + r() * 30; s += `<path d="M${f(x)},${f(y)} l${f(6 + r() * 6)},${f(-h)} l${f(6 + r() * 6)},${f(h)}Z" fill="#9fd8ff" opacity=".8"/>`; }
    // miniera di cristalli
    for (let k = 0; k < 16; k++) { const x = 480 + r() * 160, y = 600 + r() * 60, h = 30 + r() * 50; s += `<path d="M${f(x)},${f(y)} l${f(9 + r() * 8)},${f(-h)} l${f(9 + r() * 8)},${f(h)}Z" fill="${["#ff8fd8", "#9fe8ff", "#c38bff"][k % 3]}" opacity=".85"/>`; }
    // prato e foresta in fiore (in basso a sinistra)
    s += `<path d="M0,700 L760,700 L820,1200 L0,1200Z" fill="#2f6a34"/>`;
    for (let k = 0; k < 70; k++) { const x = r() * 640, y = 760 + r() * 420, rr = 18 + r() * 26; s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(rr)}" fill="${["#245a2a", "#3a7a3a", "#2a6a30"][k % 3]}"/>`; }
    for (let k = 0; k < 90; k++) s += `<circle cx="${f(r() * 680)}" cy="${f(740 + r() * 450)}" r="${f(3 + r() * 4)}" fill="${["#ff8fd8", "#ffd04a", "#ffffff"][k % 3]}"/>`;
    // lago in tempesta (in basso al centro)
    s += `<path d="${blob(660, 1080, 190, 110, r, 18, .15)}" fill="#1a5a9a"/>`;
    for (let k = 0; k < 10; k++) s += `<path d="M${f(520 + r() * 260)},${f(1020 + r() * 120)} q20,-14 40,0 t40,0" stroke="#9fd8ff" stroke-width="4" fill="none" opacity=".7"/>`;
    // palude del veleno (al centro)
    s += `<path d="M760,700 L1180,700 L1240,1200 L820,1200Z" fill="#26341e"/>`;
    for (let k = 0; k < 14; k++) s += `<path d="${blob(820 + r() * 360, 800 + r() * 360, 30 + r() * 40, 16 + r() * 18, r, 12, .3)}" fill="#4a7a1a" opacity=".75"/>`;
    for (let k = 0; k < 30; k++) s += `<circle cx="${f(820 + r() * 380)}" cy="${f(760 + r() * 420)}" r="${f(3 + r() * 6)}" fill="#7dff4a" opacity=".5" filter="url(#bagliore)"/>`;
    // bosco delle ombre
    for (let k = 0; k < 26; k++) { const x = 1080 + r() * 260, y = 520 + r() * 150; s += `<path d="M${f(x)},${f(y)} l14,-60 l14,60Z" fill="#2a1a3a"/>`; }
    s += `<circle cx="1210" cy="540" r="90" fill="#8a3aff" opacity=".18" filter="url(#sfoca)"/>`;
    // picco dei fulmini (dietro il vulcano)
    s += `<path d="M1560,700 L1700,430 L1800,560 L1800,700Z" fill="#3a4a6a"/><path d="M1700,430 L1730,490 L1690,500Z" fill="#dfe8ff"/>`;
    for (const [x, y] of [[1690, 400], [1760, 450]]) s += `<path d="M${x},${y - 120} l-18,50 h16 l-22,60 l44,-70 h-18 l14,-40Z" fill="#fff6a0"/>`;
    // vulcano e forgia di magma (in basso a destra)
    s += `<path d="M1180,700 L1800,700 L1800,1200 L1240,1200Z" fill="#2a1410"/><path d="M1380,1000 L1560,640 L1660,640 L1800,960 L1800,1000Z" fill="#3a1e16"/>`;
    s += `<ellipse cx="1610" cy="645" rx="60" ry="14" fill="#ff5a1f"/><circle cx="1610" cy="620" r="120" fill="#ff5a1f" opacity=".12" filter="url(#sfoca)"/>`;
    s += `<path d="${curva([[1600, 650], [1540, 820], [1600, 1000], [1560, 1200]])}" stroke="#ff5a1f" stroke-width="16" fill="none" opacity=".85"/>`;
    for (let k = 0; k < 30; k++) s += `<circle cx="${f(1260 + r() * 540)}" cy="${f(720 + r() * 460)}" r="${f(2 + r() * 4)}" fill="#ff9a1f" opacity=".6" filter="url(#bagliore)"/>`;
    // il trono degli elementi: isola sospesa con un cristallo
    s += `<path d="${blob(1380, 300, 230, 70, r, 18, .15)}" fill="#5a6a7a"/><path d="M1180,310 L1380,470 L1580,310Z" fill="#3a4a5a"/>`;
    s += `<path d="M1380,140 L1430,250 L1380,320 L1330,250Z" fill="#3fe0c0" opacity=".9"/><circle cx="1380" cy="240" r="140" fill="#3fe0c0" opacity=".16" filter="url(#sfoca)"/>`;
    for (const [a, c] of [[0, "#ff5a1f"], [1.57, "#3fd8ff"], [3.14, "#7dff4a"], [4.71, "#fff1bd"]]) s += `<circle cx="${f(1380 + Math.cos(a) * 170)}" cy="${f(270 + Math.sin(a) * 50)}" r="16" fill="${c}" filter="url(#bagliore)"/>`;
    // grotta dell'eco: onde sonore
    for (let k = 1; k <= 4; k++) s += `<circle cx="1000" cy="420" r="${k * 26}" stroke="#c38bff" stroke-width="3" fill="none" opacity="${(.7 - k * .14).toFixed(2)}"/>`;
    return s;
  }
  function notte(r) {
    // la notte delle creature: luna piena, cimitero, laguna, laboratorio, piramide, bosco e castello sulla collina
    let s = `<defs><linearGradient id="cieloNotte" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c0820"/><stop offset=".5" stop-color="#1a1236"/><stop offset="1" stop-color="#141a1a"/></linearGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#cieloNotte)"/>`;
    for (let k = 0; k < 160; k++) s += `<circle cx="${f(r() * W)}" cy="${f(r() * 520)}" r="${(r() * 1.5 + .3).toFixed(1)}" fill="#ffffff" opacity="${(.2 + r() * .6).toFixed(2)}"/>`;
    // luna piena
    s += `<circle cx="820" cy="190" r="220" fill="#e8e4ff" opacity=".12" filter="url(#sfoca)"/><circle cx="820" cy="190" r="110" fill="#f2efe0"/>`;
    for (const [x, y, rr] of [[790, 160, 18], [850, 220, 12], [860, 150, 9], [780, 230, 10]]) s += `<circle cx="${x}" cy="${y}" r="${rr}" fill="#d8d2c0"/>`;
    // pipistrelli
    for (let k = 0; k < 14; k++) { const x = 500 + r() * 900, y = 80 + r() * 300, d = 8 + r() * 8; s += `<path d="M${f(x)},${f(y)} q${f(d)},${f(-d)} ${f(2 * d)},0 q${f(-d * .4)},${f(d * .3)} ${f(-d)},${f(d * .5)} q${f(-d * .6)},${f(-d * .2)} ${f(-d)},${f(-d * .5)}Z" fill="#0a0612"/>`; }
    // colline
    s += `<path d="M0,620 q300,-120 600,-40 t600,-60 t600,-80 L1800,1200 L0,1200Z" fill="#161e1c"/>`;
    s += `<path d="M0,760 q400,-80 900,-10 t900,-40 L1800,1200 L0,1200Z" fill="#1c2622"/>`;
    // castello del conte sulla collina (in alto a destra)
    s += `<path d="M1300,420 L1700,420 L1760,560 L1240,560Z" fill="#0e0c16"/>`;
    for (const [x, w, h] of [[1340, 60, 230], [1430, 90, 300], [1550, 70, 260], [1640, 50, 200]]) s += `<rect x="${x}" y="${420 - h}" width="${w}" height="${h}" fill="#151222"/><path d="M${x - 8},${420 - h} l${w / 2 + 8},-60 l${w / 2 + 8},60Z" fill="#2a1a3a"/>`;
    for (let k = 0; k < 16; k++) s += `<rect x="${f(1350 + r() * 330)}" y="${f(160 + r() * 240)}" width="8" height="12" fill="#ffcc55" opacity="${(.5 + r() * .5).toFixed(2)}"/>`;
    // cimitero (in basso a sinistra)
    for (let k = 0; k < 22; k++) { const x = 60 + r() * 420, y = 880 + r() * 260; s += k % 3 ? `<path d="M${f(x)},${f(y)} v-34 a14,14 0 0 1 28,0 v34Z" fill="#5a5a66"/>` : `<path d="M${f(x + 12)},${f(y)} v-50 M${f(x)},${f(y - 36)} h24" stroke="#6a6a76" stroke-width="7"/>`; }
    for (let k = 0; k < 10; k++) s += `<circle cx="${f(80 + r() * 400)}" cy="${f(900 + r() * 240)}" r="${f(30 + r() * 30)}" fill="#7dff8a" opacity=".06" filter="url(#sfoca)"/>`;
    // laguna nera
    s += `<path d="${blob(620, 1080, 200, 100, r, 18, .15)}" fill="#0a1e26"/>`;
    for (let k = 0; k < 9; k++) s += `<circle cx="${f(480 + r() * 280)}" cy="${f(1030 + r() * 100)}" r="10" fill="#e8f0e0" opacity=".8"/>`;
    // laboratorio con torre e fulmini
    s += `<rect x="960" y="880" width="120" height="200" fill="#2a2a34"/><rect x="1000" y="760" width="40" height="120" fill="#33333f"/><circle cx="1020" cy="755" r="14" fill="#7dff4a" filter="url(#bagliore)"/>`;
    s += `<path d="M1020,600 l-20,60 h18 l-24,70 l46,-80 h-18 l16,-50Z" fill="#c8ffb0"/>`;
    for (let k = 0; k < 4; k++) s += `<rect x="${975 + k * 26}" y="920" width="14" height="22" fill="#7dff4a" opacity=".7"/>`;
    // piramide maledetta
    s += `<path d="M1180,980 L1330,740 L1480,980Z" fill="#8a7448"/><path d="M1330,740 L1480,980 L1400,980Z" fill="#6a5634"/><rect x="1318" y="900" width="24" height="80" fill="#1a1208"/>`;
    // bosco della luna piena
    for (let k = 0; k < 40; k++) { const x = 360 + r() * 520, y = 520 + r() * 200, h = 60 + r() * 80; s += `<path d="M${f(x)},${f(y)} l${f(h * .25)},${f(-h)} l${f(h * .25)},${f(h)}Z" fill="${["#0e1a14", "#12221a", "#0a140e"][k % 3]}"/>`; }
    for (let k = 0; k < 8; k++) s += `<circle cx="${f(380 + r() * 500)}" cy="${f(560 + r() * 140)}" r="3" fill="#ffd04a"/>`;
    // torre della strega
    s += `<rect x="200" y="300" width="70" height="260" fill="#1e1430"/><path d="M180,300 L235,180 L290,300Z" fill="#3a1a5a"/><circle cx="235" cy="360" r="10" fill="#c38bff" filter="url(#bagliore)"/>`;
    // nebbiolina bassa
    for (let k = 0; k < 18; k++) s += `<ellipse cx="${f(r() * W)}" cy="${f(800 + r() * 380)}" rx="${f(120 + r() * 120)}" ry="${f(20 + r() * 20)}" fill="#cfd8e8" opacity=".035"/>`;
    return s;
  }
  function futuro(r) {
    // la città del futuro: grattacieli, insegne al neon, auto volanti e pioggia
    let s = `<defs><linearGradient id="cieloFuturo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05060f"/><stop offset=".55" stop-color="#140a2a"/><stop offset="1" stop-color="#0a0a14"/></linearGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#cieloFuturo)"/>`;
    s += `<circle cx="1000" cy="110" r="60" fill="#d8d8f0" opacity=".45"/><circle cx="1000" cy="110" r="150" fill="#8a7bff" opacity=".1" filter="url(#sfoca)"/>`;
    // tre file di grattacieli, dalla più lontana alla più vicina
    for (const [base, alt, col, n] of [[760, 420, "#120c22", 34], [900, 380, "#0e0a1a", 26], [1200, 300, "#08070f", 18]]) {
      for (let k = 0; k < n; k++) {
        const w = 40 + r() * 70, x = r() * (W - w), h = alt * (.4 + r() * .8);
        s += `<rect x="${f(x)}" y="${f(base - h)}" width="${f(w)}" height="${f(h + 400)}" fill="${col}"/>`;
        for (let j = 0; j < 6; j++) s += `<rect x="${f(x + 4 + r() * (w - 12))}" y="${f(base - h + 10 + r() * h)}" width="5" height="3" fill="${["#38e0ff", "#ff4fd8", "#ffd04a", "#9d7bff"][(k + j) % 4]}" opacity="${(.4 + r() * .5).toFixed(2)}"/>`;
      }
    }
    // insegne al neon
    for (let k = 0; k < 14; k++) { const x = r() * (W - 80), y = 500 + r() * 600, c = ["#38e0ff", "#ff4fd8", "#7dff4a", "#ffd04a"][k % 4]; s += `<rect x="${f(x)}" y="${f(y)}" width="${f(40 + r() * 50)}" height="${f(12 + r() * 14)}" rx="4" fill="none" stroke="${c}" stroke-width="3" filter="url(#bagliore)"/><rect x="${f(x)}" y="${f(y)}" width="${f(40 + r() * 50)}" height="${f(12 + r() * 14)}" rx="4" fill="none" stroke="${c}" stroke-width="2"/>`; }
    // il cervello centrale: torre con una sfera luminosa in cima
    s += `<path d="M1430,1200 L1460,300 L1540,300 L1570,1200Z" fill="#1a1830" stroke="#38e0ff" stroke-width="2" stroke-opacity=".5"/><circle cx="1500" cy="270" r="46" fill="#38e0ff" opacity=".9"/><circle cx="1500" cy="270" r="130" fill="#38e0ff" opacity=".18" filter="url(#sfoca)"/>`;
    for (let k = 0; k < 6; k++) s += `<path d="M1500,270 q${f(-200 + r() * 400)},${f(-60 + r() * 120)} ${f(-500 + r() * 1000)},${f(200 + r() * 500)}" stroke="#38e0ff" stroke-width="1.5" fill="none" opacity=".35"/>`;
    // auto volanti con le scie
    for (let k = 0; k < 12; k++) { const x = r() * W, y = 150 + r() * 500, v = r() > .5 ? 1 : -1; s += `<path d="M${f(x)},${f(y)} h${f(-v * (60 + r() * 80))}" stroke="${v > 0 ? "#ff4fd8" : "#38e0ff"}" stroke-width="2" opacity=".6"/><rect x="${f(x - 9)}" y="${f(y - 4)}" width="18" height="8" rx="3" fill="#c8d0e0"/>`; }
    // strada bagnata con i riflessi
    s += `<rect x="0" y="1120" width="${W}" height="80" fill="#0a0a12"/>`;
    for (let k = 0; k < 30; k++) s += `<rect x="${f(r() * W)}" y="${f(1125 + r() * 70)}" width="${f(20 + r() * 60)}" height="3" fill="${["#38e0ff", "#ff4fd8", "#ffd04a"][k % 3]}" opacity=".35"/>`;
    // pioggia
    for (let k = 0; k < 260; k++) { const x = r() * W, y = r() * H; s += `<path d="M${f(x)},${f(y)} l-6,22" stroke="#9fb8ff" stroke-width="1.2" opacity=".25"/>`; }
    return s;
  }
  function tavolo(r) {
    // il tavolo da gioco visto dall'alto: pavimento di legno, panno verde, carte, monete, coppe, spade e bastoni
    let s = `<rect width="${W}" height="${H}" fill="#3a2414"/>`;
    for (let k = 0; k < 24; k++) s += `<rect x="0" y="${k * 50}" width="${W}" height="48" fill="${["#4a2e18", "#422814", "#3e2612"][k % 3]}"/><path d="M${f(r() * W)},${k * 50} v48" stroke="#2a180a" stroke-width="3"/>`;
    // il tavolo: bordo di legno e panno verde
    s += `<ellipse cx="900" cy="640" rx="820" ry="520" fill="#5a3218"/><ellipse cx="900" cy="640" rx="790" ry="492" fill="#1f6a3a"/><ellipse cx="900" cy="640" rx="760" ry="465" fill="none" stroke="#e8b04a" stroke-width="3" opacity=".5"/>`;
    for (let k = 0; k < 80; k++) s += `<circle cx="${f(200 + r() * 1400)}" cy="${f(250 + r() * 780)}" r="${f(20 + r() * 40)}" fill="#185a30" opacity=".35"/>`;
    // carte sparse sul panno
    const semi = [["♥", "#c82a2a"], ["◆", "#e8b04a"], ["†", "#2a4a8a"], ["▮", "#6a4a2a"]];
    for (let k = 0; k < 22; k++) {
      const x = 260 + r() * 1280, y = 260 + r() * 720, ang = f(-40 + r() * 80), [sim, col] = semi[k % 4];
      s += `<g transform="translate(${f(x)} ${f(y)}) rotate(${ang})"><rect x="-34" y="-50" width="68" height="100" rx="8" fill="#f4ead2" stroke="#8a6a3a" stroke-width="2"/><rect x="-26" y="-42" width="52" height="84" rx="4" fill="none" stroke="${col}" stroke-width="2" opacity=".6"/><text x="0" y="12" text-anchor="middle" font-size="34" fill="${col}">${sim}</text></g>`;
    }
    // un mazzo coperto
    for (let k = 0; k < 6; k++) s += `<rect x="${860 - k * 2}" y="${560 - k * 3}" width="80" height="116" rx="8" fill="#8a1a1a" stroke="#e8b04a" stroke-width="2"/>`;
    // pile di monete d'oro
    for (const [x, y] of [[420, 760], [1400, 480], [1250, 900], [600, 380]]) for (let k = 0; k < 5; k++) s += `<ellipse cx="${x}" cy="${y - k * 7}" rx="22" ry="9" fill="#e8b04a" stroke="#8a6a1a" stroke-width="2"/>`;
    // coppe
    for (const [x, y] of [[1500, 760], [300, 560]]) s += `<path d="M${x - 22},${y - 30} h44 q0,34 -22,40 v18 h14 v6 h-36 v-6 h14 v-18 q-22,-6 -22,-40Z" fill="#d89a2a" stroke="#6a4a0a" stroke-width="2"/>`;
    // spade e bastoni incrociati
    s += `<g transform="translate(1180 330) rotate(30)"><rect x="-4" y="-80" width="8" height="140" fill="#c8d0e0"/><rect x="-22" y="50" width="44" height="8" fill="#8a6a1a"/></g>`;
    s += `<g transform="translate(700 930) rotate(-35)"><rect x="-8" y="-90" width="16" height="170" rx="8" fill="#7a4a1a"/><circle cx="0" cy="-90" r="12" fill="#6a3a12"/></g>`;
    // lampadario sopra il tavolo
    s += `<circle cx="900" cy="640" r="380" fill="#ffe9a8" opacity=".07" filter="url(#sfoca)"/>`;
    return s;
  }
  function farwest(r) {
    // il Far West al tramonto: mese rosse all'orizzonte, la ferrovia, la città di legno, il recinto del rodeo e i cactus
    let s = `<defs><linearGradient id="cieloWest" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a2a5a"/><stop offset=".5" stop-color="#e0703a"/><stop offset="1" stop-color="#f6c07a"/></linearGradient>
      <linearGradient id="terraWest" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0a464"/><stop offset="1" stop-color="#b06a34"/></linearGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#terraWest)"/><rect width="${W}" height="340" fill="url(#cieloWest)"/>`;
    // sole che tramonta dietro le mese
    s += `<circle cx="1380" cy="320" r="230" fill="#ffd890" opacity=".14"/><circle cx="1380" cy="320" r="120" fill="#ffd890" opacity=".9"/>`;
    for (let k = 0; k < 6; k++) s += `<ellipse cx="${f(150 + r() * 1500)}" cy="${f(60 + r() * 160)}" rx="${f(80 + r() * 90)}" ry="${f(8 + r() * 8)}" fill="#ffb070" opacity=".35"/>`;
    for (const [x, w, h] of [[40, 300, 170], [470, 260, 130], [880, 340, 210], [1230, 130, 90], [1520, 260, 160]]) {
      s += `<path d="M${x},342 L${x + 34},${342 - h} L${x + w - 34},${342 - h} L${x + w},342Z" fill="#a8482a"/><path d="M${x + w * .62},342 L${x + w - 34},${342 - h} L${x + w},342Z" fill="#7a2e1a"/>`;
      for (let i = 1; i < 4; i++) s += `<path d="M${x + 34 * (1 - i / 4) + 6},${f(342 - h + h * i / 4)} H${f(x + w - 34 * (1 - i / 4) - 6)}" stroke="#c86a3a" stroke-width="3" opacity=".5"/>`;
    }
    s += `<rect y="336" width="${W}" height="14" fill="#c88048" opacity=".7"/>`;
    // terra screpolata e cespugli
    for (let k = 0; k < 60; k++) { const x = r() * W, y = 370 + r() * 820; s += `<path d="M${f(x)},${f(y)} l${f(10 + r() * 20)},${f(-6 + r() * 12)} l${f(10 + r() * 20)},${f(-6 + r() * 12)}" stroke="#8a4a22" stroke-width="2" fill="none" opacity=".45"/>`; }
    for (let k = 0; k < 30; k++) s += `<circle cx="${f(r() * W)}" cy="${f(380 + r() * 800)}" r="${f(8 + r() * 10)}" fill="#7a7a3a" opacity=".55"/>`;
    // la strada principale della città
    s += `<path d="${curva([[-40, 1000], [400, 960], [800, 1000], [1200, 960], [1840, 1010]])}" stroke="#c88a4e" stroke-width="130" fill="none"/>`;
    s += `<path d="${curva([[-40, 1000], [400, 960], [800, 1000], [1200, 960], [1840, 1010]])}" stroke="#a86a36" stroke-width="4" stroke-dasharray="30 40" fill="none" opacity=".5"/>`;
    // la ferrovia: traversine e due binari
    const binario = curva([[-40, 740], [600, 650], [1250, 560], [1840, 480]]);
    s += `<path d="${binario}" stroke="#5a3418" stroke-width="40" stroke-dasharray="8 20" fill="none"/><path d="${binario}" stroke="#8a8a96" stroke-width="24" fill="none"/><path d="${binario}" stroke="#c48a50" stroke-width="16" fill="none"/>`;
    // la locomotiva alla stazione
    s += `<g transform="translate(1470 522) rotate(-8)"><rect x="-90" y="-40" width="120" height="50" rx="6" fill="#2a2a30"/><rect x="20" y="-70" width="60" height="80" rx="4" fill="#3a2a2a"/><rect x="-110" y="-62" width="22" height="30" fill="#2a2a30"/><path d="M-118,-62 h38 l-6,-14 h-26Z" fill="#1a1a1e"/>
      <circle cx="-60" cy="14" r="18" fill="#8a1a1a" stroke="#1a1a1e" stroke-width="5"/><circle cx="-10" cy="14" r="18" fill="#8a1a1a" stroke="#1a1a1e" stroke-width="5"/><circle cx="50" cy="14" r="14" fill="#8a1a1a" stroke="#1a1a1e" stroke-width="5"/><rect x="30" y="-58" width="22" height="18" fill="#ffd890"/></g>`;
    for (let k = 0; k < 5; k++) s += `<circle cx="${f(1360 - k * 40)}" cy="${f(410 - k * 34)}" r="${18 + k * 7}" fill="#e8e0d8" opacity="${(.6 - k * .1).toFixed(2)}"/>`;
    // gli edifici di legno lungo la strada (a nord), con le insegne
    const case_ = [[60, 150, 130, "SALOON", "#7a4420"], [230, 120, 110, "HOTEL", "#8a5428"], [370, 110, 100, "STORE", "#6a3a1a"], [500, 140, 120, "SHERIFF", "#5a3218"], [660, 120, 110, "BANK", "#7a4a2a"], [800, 110, 95, "BARBER", "#8a5a30"]];
    for (const [x, w, h, nome, col] of case_) {
      const y = 880;
      s += `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${col}" stroke="#3a1e0a" stroke-width="4"/><rect x="${x - 6}" y="${y - h - 26}" width="${w + 12}" height="30" fill="${col}" stroke="#3a1e0a" stroke-width="4"/>`;
      s += `<rect x="${x + 10}" y="${y - h + 12}" width="${w - 20}" height="26" fill="#f0dcae" stroke="#3a1e0a" stroke-width="2"/><text x="${x + w / 2}" y="${y - h + 32}" text-anchor="middle" font-size="18" font-weight="700" fill="#3a1e0a" font-family="Georgia, serif">${nome}</text>`;
      for (const wx of [x + 14, x + w - 38]) s += `<rect x="${wx}" y="${y - h + 50}" width="24" height="28" fill="#ffd890" opacity=".85"/>`;
      s += `<rect x="${x + w / 2 - 14}" y="${y - 44}" width="28" height="44" fill="#2a160a"/><rect x="${x - 6}" y="${y - 6}" width="${w + 12}" height="10" fill="#4a2a10"/>`;
    }
    // la chiesetta bianca e il cimitero
    s += `<rect x="300" y="590" width="90" height="80" fill="#e8dcc0" stroke="#6a4a2a" stroke-width="4"/><path d="M290,592 L345,540 L400,592Z" fill="#a8482a"/><rect x="335" y="500" width="20" height="44" fill="#e8dcc0" stroke="#6a4a2a" stroke-width="3"/><path d="M345,470 v28 m-10,-18 h20" stroke="#6a4a2a" stroke-width="5"/><rect x="333" y="630" width="24" height="40" fill="#6a4a2a"/>`;
    for (let k = 0; k < 7; k++) { const x = 180 + (k % 4) * 40, y = 400 + Math.floor(k / 4) * 50; s += `<path d="M${x},${y + 24} v-24 m-9,8 h18" stroke="#5a3a1a" stroke-width="5"/><ellipse cx="${x}" cy="${y + 26}" rx="14" ry="5" fill="#8a5a30"/>`; }
    // il recinto del rodeo
    s += `<ellipse cx="1470" cy="900" rx="210" ry="100" fill="#c8945a"/>`;
    for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2, x = 1470 + Math.cos(a) * 210, y = 900 + Math.sin(a) * 100; s += `<rect x="${f(x - 4)}" y="${f(y - 30)}" width="8" height="32" fill="#5a3418"/>`; }
    for (const dy of [-22, -10]) s += `<ellipse cx="1470" cy="${900 + dy}" rx="210" ry="100" fill="none" stroke="#6a3e1c" stroke-width="5"/>`;
    s += `<path d="M1430,920 q-8,-26 14,-30 l30,-4 q20,0 24,18 l-6,22 m-56,-6 v26 m46,-30 v30 m-60,-48 l-14,-12" stroke="#3a2410" stroke-width="9" fill="none" stroke-linecap="round"/>`;
    // la diligenza sulla pista
    s += `<g transform="translate(1040 1040)"><rect x="-60" y="-70" width="110" height="60" rx="10" fill="#8a1a1a" stroke="#3a0a0a" stroke-width="4"/><rect x="-46" y="-60" width="30" height="24" fill="#f0dcae"/><rect x="-6" y="-60" width="30" height="24" fill="#f0dcae"/><rect x="-66" y="-80" width="122" height="12" fill="#3a1e0a"/>
      <circle cx="-40" cy="-6" r="22" fill="none" stroke="#3a1e0a" stroke-width="6"/><circle cx="30" cy="-6" r="22" fill="none" stroke="#3a1e0a" stroke-width="6"/><path d="M-40,-28 v44 M-62,-6 h44 M30,-28 v44 M8,-6 h44" stroke="#3a1e0a" stroke-width="3"/><path d="M50,-40 h60" stroke="#3a1e0a" stroke-width="5"/></g>`;
    // il pozzo e la banca dell'oro (sacchi)
    s += `<circle cx="1190" cy="770" r="34" fill="#7a7a80" stroke="#3a3a40" stroke-width="6"/><circle cx="1190" cy="770" r="20" fill="#1a2a3a"/><path d="M1150,770 v-60 h80 v60 M1140,710 l50,-26 l50,26" stroke="#5a3418" stroke-width="7" fill="none"/>`;
    // la miniera d'oro nella roccia, in alto a destra
    s += `<path d="M1600,342 q0,-70 50,-70 q50,0 50,70Z" fill="#2a160a" stroke="#5a3418" stroke-width="10"/><rect x="1630" y="330" width="40" height="16" fill="#e8b04a"/>`;
    // cactus saguaro e rotolacampo
    for (let k = 0; k < 18; k++) {
      let x = r() * W, y = 380 + r() * 800;
      if (y > 760 && y < 1100 && x < 960) y = 1130 + r() * 50;   // non sopra la città
      // né sopra la diligenza, la locomotiva, il recinto o le tappe
      const occupato = (x, y) => [[960, 1130, 930, 1100], [1300, 1580, 400, 580], [1230, 1720, 760, 1030], [1150, 1350, 480, 640]].some(([a, b, c, d]) => x > a && x < b && y > c && y < d);
      if (occupato(x, y)) continue;
      const h = 40 + r() * 40;
      s += `<path d="M${f(x)},${f(y)} v${f(-h)} M${f(x)},${f(y - h * .5)} h-16 v${f(-h * .3)} M${f(x)},${f(y - h * .6)} h16 v${f(-h * .3)}" stroke="#3f7a3a" stroke-width="10" fill="none" stroke-linecap="round"/>`;
    }
    for (let k = 0; k < 8; k++) { const x = r() * W, y = 400 + r() * 760; s += `<circle cx="${f(x)}" cy="${f(y)}" r="16" fill="none" stroke="#8a6a3a" stroke-width="3" stroke-dasharray="6 4"/><circle cx="${f(x + 3)}" cy="${f(y - 2)}" r="9" fill="none" stroke="#a07a40" stroke-width="2"/>`; }
    // avvoltoi in cielo
    for (const [x, y] of [[700, 120], [760, 150], [1050, 90]]) s += `<path d="M${x - 22},${y} q11,-12 22,0 q11,-12 22,0" stroke="#2a1420" stroke-width="5" fill="none"/>`;
    return s;
  }
  function circo(r) {
    // il circo tra le stelle: spazio profondo, pianeti, galassie, un grande tendone a strisce viola e oro, gabbie aliene e dischi volanti
    let s = `<defs><radialGradient id="spazioC" cx=".5" cy=".4" r=".8"><stop offset="0" stop-color="#2a1650"/><stop offset=".6" stop-color="#12082a"/><stop offset="1" stop-color="#060312"/></radialGradient>
      <radialGradient id="galassiaC"><stop offset="0" stop-color="#ffe0ff" stop-opacity=".9"/><stop offset=".4" stop-color="#b06aff" stop-opacity=".5"/><stop offset="1" stop-color="#6a2aff" stop-opacity="0"/></radialGradient>
      <radialGradient id="luceC"><stop offset="0" stop-color="#ffe08a" stop-opacity=".7"/><stop offset="1" stop-color="#ffb030" stop-opacity="0"/></radialGradient>
      <linearGradient id="pistaC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1a6a"/><stop offset="1" stop-color="#1a0a3a"/></linearGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#spazioC)"/>`;
    // stelle
    for (let k = 0; k < 260; k++) s += `<circle cx="${f(r() * W)}" cy="${f(r() * H)}" r="${(.8 + r() * 1.8).toFixed(1)}" fill="${["#ffffff", "#ffe8a8", "#d8b8ff"][k % 3]}" opacity="${(.3 + r() * .7).toFixed(2)}"/>`;
    // galassie a spirale
    for (const [x, y, rr, a] of [[1180, 150, 120, 20], [300, 640, 80, -30], [1600, 980, 90, 50]]) {
      s += `<ellipse cx="${x}" cy="${y}" rx="${rr * 1.6}" ry="${rr * .6}" fill="url(#galassiaC)" transform="rotate(${a} ${x} ${y})"/>`;
      for (let k = 0; k < 2; k++) s += `<path d="M${x},${y} q${rr * .8},${-rr * .5} ${rr * 1.4},0" stroke="#e8c8ff" stroke-width="3" fill="none" opacity=".4" transform="rotate(${a + k * 180} ${x} ${y})"/>`;
    }
    // pianeti
    s += `<circle cx="260" cy="210" r="90" fill="#d89a4a"/><path d="M170,210 q90,-26 180,0" stroke="#a86a2a" stroke-width="10" fill="none" opacity=".6"/><ellipse cx="260" cy="214" rx="160" ry="30" fill="none" stroke="#f2d08a" stroke-width="10" opacity=".85"/>`;
    s += `<circle cx="1650" cy="160" r="60" fill="#4a8ad8"/><circle cx="1630" cy="140" r="18" fill="#7ab8ff" opacity=".6"/><circle cx="1680" cy="185" r="12" fill="#2a5aa8" opacity=".6"/>`;
    s += `<circle cx="1000" cy="80" r="30" fill="#d84a8a"/>`;
    // cometa
    s += `<path d="M1180,150 L980,260" stroke="#ffffff" stroke-width="6" opacity=".35"/><circle cx="1180" cy="150" r="12" fill="#ffffff"/>`;
    // la pista: un grande anello luminoso che collega le tappe
    const via = [[120, 1120], [220, 1040], [560, 840], [980, 1000], [1440, 820], [1300, 480], [880, 600]];
    s += `<path d="${curva(via)}" stroke="#f2c14e" stroke-width="40" fill="none" opacity=".18" stroke-linecap="round"/><path d="${curva(via)}" stroke="#f2c14e" stroke-width="6" stroke-dasharray="4 18" stroke-linecap="round" fill="none"/>`;
    // il grande tendone (al centro)
    s += `<g transform="translate(880 600)"><ellipse cx="0" cy="40" rx="300" ry="70" fill="url(#pistaC)" stroke="#f2c14e" stroke-width="5"/>`;
    for (let k = 0; k < 10; k++) { const x0 = -260 + k * 52; s += `<path d="M${x0},40 L0,-260 L${x0 + 52},40Z" fill="${k % 2 ? "#9b4dff" : "#f2c14e"}" stroke="#1a0a3a" stroke-width="2"/>`; }
    s += `<path d="M-270,40 Q0,-20 270,40" fill="#1a0a3a" opacity=".35"/><path d="M0,-260 v-60" stroke="#f2c14e" stroke-width="6"/><path d="M0,-320 l50,14 l-50,14Z" fill="#ff2e46"/>`;
    for (let k = 0; k < 16; k++) { const t = k / 15, x = -270 + 540 * t, y = 40 - Math.sin(t * Math.PI) * 60; s += `<circle cx="${f(x)}" cy="${f(y)}" r="6" fill="#ffe08a"/>`; }
    s += `<path d="M-50,40 Q0,-60 50,40Z" fill="#1a0a14"/><circle cx="0" cy="40" r="220" fill="url(#luceC)" opacity=".3"/></g>`;
    // biglietteria
    s += `<g transform="translate(220 1080)"><rect x="-60" y="-80" width="120" height="80" fill="#9b4dff" stroke="#f2c14e" stroke-width="5"/><path d="M-76,-80 L0,-130 L76,-80Z" fill="#f2c14e"/><rect x="-30" y="-60" width="60" height="30" fill="#1a0a3a"/><text x="0" y="-38" text-anchor="middle" font-size="18" font-weight="900" fill="#ffe08a">TICKET</text></g>`;
    // trapezio orbitale: due anelli d'oro sospesi
    for (const [x, y, rr] of [[520, 760, 60], [620, 720, 40]]) s += `<path d="M${x},${y - rr - 140} v140" stroke="#c8c8d8" stroke-width="3"/><circle cx="${x}" cy="${y}" r="${rr}" fill="none" stroke="#f2c14e" stroke-width="8"/>`;
    // serraglio: gabbie con creature aliene
    for (const [x, y, c] of [[900, 1040, "#5adc8c"], [1040, 1060, "#3fd8ff"], [1170, 1030, "#ff7ab8"]]) {
      s += `<g transform="translate(${x} ${y})"><rect x="-50" y="-90" width="100" height="90" fill="#2a1a3a" stroke="#f2c14e" stroke-width="5"/><path d="M-50,-90 Q0,-130 50,-90" fill="#9b4dff"/>`;
      s += `<ellipse cx="0" cy="-34" rx="26" ry="22" fill="${c}"/><circle cx="-9" cy="-40" r="5" fill="#000"/><circle cx="9" cy="-40" r="5" fill="#000"/><path d="M-14,-58 l-8,-16 M14,-58 l8,-16" stroke="${c}" stroke-width="4"/>`;
      for (let k = -1; k <= 1; k++) s += `<path d="M${k * 22},-90 v90" stroke="#c8a24a" stroke-width="4"/>`;
      s += `</g>`;
    }
    // tenda della magia
    s += `<g transform="translate(1440 820)"><path d="M-90,30 L0,-130 L90,30Z" fill="#3a1a6a" stroke="#f2c14e" stroke-width="5"/><path d="M-30,30 Q0,-40 30,30Z" fill="#12082a"/><text x="0" y="-40" text-anchor="middle" font-size="40" fill="#ffe08a">♠</text></g>`;
    // trono della regina degli alieni
    s += `<g transform="translate(1300 480)"><rect x="-50" y="-60" width="100" height="70" rx="10" fill="#6a2aff" stroke="#f2c14e" stroke-width="5"/><path d="M-50,-60 L-36,-110 L-14,-74 L0,-120 L14,-74 L36,-110 L50,-60Z" fill="#f2c14e"/><circle cx="0" cy="-30" r="14" fill="#c8a8ff"/></g>`;
    // dischi volanti con il raggio
    for (const [x, y, sc] of [[1660, 1060, 1], [1500, 260, .7], [380, 380, .6]]) s += `<g transform="translate(${x} ${y}) scale(${sc})"><path d="M-40,10 L-80,120 H80 L40,10Z" fill="#b06aff" opacity=".25"/><ellipse cx="0" cy="0" rx="80" ry="20" fill="#c8c8d8"/><ellipse cx="0" cy="-12" rx="34" ry="22" fill="#7ad8ff" opacity=".85"/>${[-50, -16, 16, 50].map(x2 => `<circle cx="${x2}" cy="6" r="5" fill="#ffe08a"/>`).join("")}</g>`;
    // banda spaziale e coriandoli
    for (let k = 0; k < 90; k++) { const x = r() * W, y = 300 + r() * 900; s += `<rect x="${f(x)}" y="${f(y)}" width="8" height="4" fill="${["#f2c14e", "#9b4dff", "#ff2e46", "#3fd8ff"][k % 4]}" opacity=".7" transform="rotate(${f(r() * 180)} ${f(x)} ${f(y)})"/>`; }
    for (const [x, y] of [[520, 1060], [600, 1090]]) s += `<text x="${x}" y="${y}" font-size="40" fill="#ffe08a" opacity=".8">♫</text>`;
    return s;
  }
  function inutili(r) {
    // l'Olimpo degli inutili: tramonto pesca e lilla, mare di nuvole, colonne con i panni stesi, pecorelle che dormono,
    // banchetto infinito, router rotto, doccia-cascata con la paperella, orologio in ritardo e il grande divano del re
    let s = `<defs><linearGradient id="cieloIn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a4a8a"/><stop offset=".45" stop-color="#d98aa8"/><stop offset=".8" stop-color="#ffc49a"/><stop offset="1" stop-color="#ffe2c0"/></linearGradient>
      <radialGradient id="soleIn"><stop offset="0" stop-color="#fff4d0" stop-opacity=".95"/><stop offset=".5" stop-color="#ffd08a" stop-opacity=".4"/><stop offset="1" stop-color="#ffb070" stop-opacity="0"/></radialGradient>
      <linearGradient id="divanoIn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a3aa8"/><stop offset="1" stop-color="#4a1a6a"/></linearGradient>
      <linearGradient id="marmoIn" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e8dccc"/><stop offset=".5" stop-color="#fffaf0"/><stop offset="1" stop-color="#d8c8b4"/></linearGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#cieloIn)"/><circle cx="1400" cy="560" r="420" fill="url(#soleIn)"/>`;
    // qualche stella ancora accesa in alto
    for (let k = 0; k < 70; k++) s += `<circle cx="${f(r() * W)}" cy="${f(r() * 260)}" r="${(.6 + r() * 1.4).toFixed(1)}" fill="#fff" opacity="${(.3 + r() * .5).toFixed(2)}"/>`;
    // tempio lontano, in silhouette
    s += `<g opacity=".35" fill="#7a5a8a"><path d="M1180,470 L1420,400 L1660,470Z"/><rect x="1190" y="470" width="460" height="14"/>${[0, 1, 2, 3, 4, 5].map(k => `<rect x="${1205 + k * 80}" y="484" width="26" height="130"/>`).join("")}<rect x="1180" y="612" width="480" height="16"/></g>`;
    // banchi di nuvole: dietro, in mezzo, davanti
    for (let k = 0; k < 14; k++) s += `<path d="${blob(r() * W, 540 + r() * 160, 160 + r() * 120, 50 + r() * 30, r, 16, .5)}" fill="#ffe8f0" opacity="${(.35 + r() * .25).toFixed(2)}"/>`;
    for (let k = 0; k < 18; k++) s += `<path d="${blob(r() * W, 760 + r() * 200, 180 + r() * 140, 60 + r() * 40, r, 16, .45)}" fill="#fff4f8" opacity="${(.55 + r() * .25).toFixed(2)}"/>`;
    for (let k = 0; k < 16; k++) s += `<path d="${blob(k / 15 * W + r() * 60, 1110 + r() * 80, 170 + r() * 90, 80 + r() * 30, r, 16, .4)}" fill="#ffffff" opacity=".92"/>`;
    // il sentiero dorato che collega le tappe
    const via = [[100, 1140], [200, 1040], [560, 860], [1000, 1000], [1440, 860], [1360, 500], [820, 380]];
    s += `<path d="${curva(via)}" stroke="#ffe08a" stroke-width="38" fill="none" opacity=".25" stroke-linecap="round"/><path d="${curva(via)}" stroke="#f2c14e" stroke-width="6" stroke-dasharray="4 18" stroke-linecap="round" fill="none"/>`;
    // colonne con i panni stesi (la lavanderia divina)
    const colonna = (x, y, h, rotta) => `<g transform="translate(${x} ${y})"><rect x="-26" y="-12" width="52" height="14" fill="#f6ecdc"/><rect x="-18" y="${-h}" width="36" height="${h - 12}" fill="url(#marmoIn)"/>${[-9, 0, 9].map(c => `<path d="M${c},${-h} v${h - 12}" stroke="#cbb89e" stroke-width="2"/>`).join("")}${rotta ? `<path d="M-20,${-h} l12,-18 l10,12 l8,-16 l10,22Z" fill="#f6ecdc"/>` : `<rect x="-26" y="${-h - 14}" width="52" height="14" fill="#f6ecdc"/>`}</g>`;
    s += colonna(420, 800, 230, false) + colonna(720, 800, 260, true) + colonna(1700, 1020, 200, true) + colonna(120, 900, 180, false);
    s += `<path d="M420,590 Q570,640 720,560" stroke="#8a7a6a" stroke-width="3" fill="none"/>`;
    for (const [x, y, c, w] of [[460, 600, "#ff7ab8", 40], [510, 612, "#4fc3ff", 34], [560, 618, "#ffe08a", 46], [618, 610, "#7dffb0", 30], [665, 590, "#ffffff", 38]]) s += `<path d="M${x},${y} h${w} l-6,${50 + (w % 3) * 6} h${-w + 12}Z" fill="${c}" stroke="#5a4a5a" stroke-width="2"/>`;
    // montagna di panni sporchi
    s += `<g transform="translate(700 960)">${[["#ff7ab8", -40, 0], ["#4fc3ff", 10, -6], ["#a88aff", -10, -30], ["#ffe08a", 30, -36], ["#7dffb0", -30, -52], ["#ffffff", 4, -66]].map(([c, x, y]) => `<ellipse cx="${x}" cy="${y}" rx="44" ry="20" fill="${c}" stroke="#5a4a5a" stroke-width="2"/>`).join("")}</g>`;
    // pecorelle che dormono (nuvole del dormiveglia)
    for (const [x, y, sc] of [[330, 640, 1], [450, 690, .8], [250, 720, .7]]) s += `<g transform="translate(${x} ${y}) scale(${sc})">${[[-22, 0], [0, -10], [22, 0], [0, 8], [-12, -4], [12, -4]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="20" fill="#ffffff" stroke="#d8c8d8" stroke-width="2"/>`).join("")}<ellipse cx="38" cy="4" rx="14" ry="11" fill="#4a3a4a"/><path d="M33,2 q5,4 10,0" stroke="#fff" stroke-width="2" fill="none"/><text x="44" y="-26" font-size="26" font-weight="900" fill="#ffffff" opacity=".85">z</text><text x="60" y="-44" font-size="18" font-weight="900" fill="#ffffff" opacity=".7">z</text></g>`;
    // il banchetto infinito
    s += `<g transform="translate(1180 1090)"><rect x="-200" y="-30" width="400" height="22" rx="6" fill="#9a6a3a" stroke="#5a3a1a" stroke-width="3"/><rect x="-190" y="-8" width="14" height="60" fill="#7a4a2a"/><rect x="176" y="-8" width="14" height="60" fill="#7a4a2a"/><rect x="-200" y="-36" width="400" height="10" fill="#fff4f8"/>`;
    s += `<rect x="-170" y="-66" width="70" height="30" fill="#e0b070" stroke="#8a5a2a" stroke-width="2"/><rect x="-160" y="-92" width="70" height="26" fill="#e8c080" stroke="#8a5a2a" stroke-width="2"/><circle cx="-10" cy="-52" r="26" fill="#f2c14e" stroke="#c84a2a" stroke-width="5"/>${[[-18, -58], [-2, -46], [-6, -62]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="5" fill="#c84a2a"/>`).join("")}`;
    s += `<path d="M60,-40 q20,-40 50,-10 q10,16 -10,20Z" fill="#c8843a"/><rect x="130" y="-80" width="26" height="44" rx="4" fill="#ffe08a" opacity=".85" stroke="#fff" stroke-width="2"/><ellipse cx="143" cy="-82" rx="15" ry="6" fill="#ffffff"/></g>`;
    // il router rotto con il Wi-Fi che non va
    s += `<g transform="translate(1690 720)"><rect x="-60" y="-26" width="120" height="40" rx="8" fill="#3a3a4a" stroke="#1a1a2a" stroke-width="3"/>${[-30, 0, 30].map(x => `<path d="M${x},-26 v-50" stroke="#2a2a3a" stroke-width="6" stroke-linecap="round"/>`).join("")}${[-36, -18, 0, 18, 36].map((x, k) => `<circle cx="${x}" cy="-4" r="4" fill="${k < 2 ? "#ff2e46" : "#5a5a6a"}"/>`).join("")}`;
    for (const rr of [40, 70, 100]) s += `<path d="M${-rr * .7},${-90 - rr * .2} Q0,${-90 - rr} ${rr * .7},${-90 - rr * .2}" stroke="#4fc3ff" stroke-width="7" fill="none" opacity=".35" stroke-linecap="round"/>`;
    s += `<path d="M-30,-150 l60,60 M30,-150 l-60,60" stroke="#ff2e46" stroke-width="10" stroke-linecap="round"/>${[[-50, -40], [60, -60]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="14" fill="#8a8a9a" opacity=".5"/>`).join("")}</g>`;
    // la doccia-cascata di Pipposeidon, con la piscina e la paperella
    s += `<g transform="translate(1630 260)"><path d="M0,-200 v80 q0,40 -60,40" stroke="#d8d8e8" stroke-width="12" fill="none" stroke-linecap="round"/><ellipse cx="-80" cy="-74" rx="44" ry="18" fill="#c8c8d8" stroke="#8a8a9a" stroke-width="3"/>`;
    for (let k = 0; k < 22; k++) { const x = -118 + k * 3.6 + r() * 4; s += `<path d="M${f(x)},-60 l${f((x + 80) * .35)},${f(240 + r() * 40)}" stroke="#bfe8ff" stroke-width="3" opacity="${(.4 + r() * .4).toFixed(2)}"/>`; }
    s += `<ellipse cx="-80" cy="200" rx="200" ry="50" fill="#6ac8ff" opacity=".8" stroke="#ffffff" stroke-width="5"/><ellipse cx="-80" cy="196" rx="150" ry="30" fill="#bfe8ff" opacity=".5"/>`;
    s += `<g transform="translate(-10 186)"><ellipse cx="0" cy="0" rx="26" ry="16" fill="#ffd21a"/><circle cx="16" cy="-16" r="12" fill="#ffd21a"/><path d="M26,-16 l12,4 l-12,4Z" fill="#ff8a1a"/><rect x="8" y="-22" width="18" height="7" rx="3" fill="#1a1a2a"/></g></g>`;
    // l'orologio in ritardo con la clessidra
    s += `<g transform="translate(1180 160)"><circle r="78" fill="#fff4dc" stroke="#d8a84a" stroke-width="10"/>${Array.from({ length: 12 }, (_, k) => { const a = k / 12 * Math.PI * 2; return `<circle cx="${f(Math.sin(a) * 60)}" cy="${f(-Math.cos(a) * 60)}" r="4" fill="#8a6a2a"/>`; }).join("")}<path d="M0,0 L-30,-24 M0,0 L8,-52" stroke="#4a3a2a" stroke-width="6" stroke-linecap="round"/>`;
    s += `<g transform="translate(110 30)"><path d="M-22,-40 h44 l-22,40 l22,40 h-44 l22,-40Z" fill="#fff8e8" stroke="#d8a84a" stroke-width="5"/><path d="M-12,-30 h24 l-12,22Z M-14,36 h28 l-14,-18Z" fill="#f2c14e"/></g></g>`;
    // telefoni e chat ignorate che fluttuano
    for (const [x, y, rot] of [[230, 230, -12], [360, 170, 10], [300, 330, -4]]) s += `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-60" y="-24" width="120" height="44" rx="14" fill="#ffffff" opacity=".9"/><path d="M-40,20 l-8,16 l22,-16Z" fill="#ffffff" opacity=".9"/><rect x="-44" y="-10" width="70" height="8" rx="4" fill="#b8a8c8"/><text x="34" y="8" font-size="18" font-weight="900" fill="#3fa8ff">✓✓</text></g>`;
    // il grande divano del re, su una nuvola tutta sua
    s += `<path d="${blob(820, 440, 330, 80, r, 18, .3)}" fill="#ffffff"/>`;
    s += `<g transform="translate(820 360)"><rect x="-250" y="-120" width="500" height="110" rx="40" fill="url(#divanoIn)" stroke="#f2c14e" stroke-width="6"/><rect x="-280" y="-70" width="80" height="110" rx="30" fill="#5a2a80" stroke="#f2c14e" stroke-width="6"/><rect x="200" y="-70" width="80" height="110" rx="30" fill="#5a2a80" stroke="#f2c14e" stroke-width="6"/>`;
    s += `<rect x="-210" y="-30" width="420" height="60" rx="20" fill="#8a4ac0" stroke="#f2c14e" stroke-width="4"/><path d="M-70,-30 v60 M70,-30 v60" stroke="#5a2a80" stroke-width="4"/><rect x="-230" y="30" width="16" height="30" fill="#f2c14e"/><rect x="214" y="30" width="16" height="30" fill="#f2c14e"/>`;
    s += `<path d="M-60,-150 L-40,-190 L-20,-160 L0,-200 L20,-160 L40,-190 L60,-150Z" fill="#f2c14e" stroke="#c8902a" stroke-width="3"/><rect x="130" y="-58" width="50" height="22" rx="6" fill="#1a1a2a"/>${[0, 1, 2].map(k => `<circle cx="${142 + k * 13}" cy="-47" r="3" fill="#ff7a7a"/>`).join("")}<ellipse cx="-150" cy="-46" rx="22" ry="12" fill="#ffffff" opacity=".85"/></g>`;
    // cartoni di pizza e calzini spaiati sparsi tra le nuvole
    for (let k = 0; k < 14; k++) { const x = 80 + r() * (W - 160), y = 820 + r() * 330, a = f(r() * 60 - 30); s += k % 2 ? `<rect x="${f(x)}" y="${f(y)}" width="40" height="40" fill="#e0b070" stroke="#8a5a2a" stroke-width="2" opacity=".8" transform="rotate(${a} ${f(x + 20)} ${f(y + 20)})"/>` : `<path d="M${f(x)},${f(y)} v26 q0,12 14,12 h14 v-10 h-12 v-28Z" fill="${["#ff7ab8", "#4fc3ff", "#ffe08a", "#a88aff"][k % 4]}" opacity=".85" transform="rotate(${a} ${f(x)} ${f(y)})"/>`; }
    return s;
  }
  function colori(r) {
    // l'Italia dipinta: colline gialle di girasoli, bosco smeraldo con la cascata, costiera rosa, campi di lavanda,
    // il mare azzurro di Capri, Roma di notte in alto; il sentiero è un arcobaleno, con schizzi di colore dappertutto
    let s = `<defs><linearGradient id="cieloCo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141a4a"/><stop offset=".3" stop-color="#3a2a7a"/><stop offset=".55" stop-color="#f2a0c0"/><stop offset="1" stop-color="#fff0d8"/></linearGradient>
      <radialGradient id="lunaCo"><stop offset="0" stop-color="#fffbe8"/><stop offset=".6" stop-color="#fff1b8" stop-opacity=".5"/><stop offset="1" stop-color="#fff1b8" stop-opacity="0"/></radialGradient>
      <filter id="pennelloCo"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="14"/></filter></defs>
      <rect width="${W}" height="${H}" fill="url(#cieloCo)"/>`;
    for (let k = 0; k < 60; k++) s += `<circle cx="${f(r() * W)}" cy="${f(r() * 320)}" r="${(.7 + r() * 1.5).toFixed(1)}" fill="#fff" opacity="${(.4 + r() * .5).toFixed(2)}"/>`;
    s += `<circle cx="360" cy="140" r="110" fill="url(#lunaCo)"/><circle cx="360" cy="140" r="42" fill="#fffbe8"/>`;
    // Roma di notte: Colosseo e cupola di San Pietro in silhouette, con le finestre accese
    s += `<g fill="#1a1440" opacity=".95"><path d="M480,470 v-120 q140,-50 280,0 v120Z"/>${[0, 1, 2, 3, 4, 5, 6].map(k => `<rect x="${500 + k * 36}" y="372" width="16" height="22" rx="8" fill="#ffd27a" opacity=".8"/><rect x="${500 + k * 36}" y="412" width="16" height="22" rx="8" fill="#ffb84d" opacity=".7"/>`).join("")}
      <path d="M960,470 v-90 h30 v-20 q55,-110 110,0 v20 h30 v90Z"/><rect x="1043" y="230" width="8" height="40"/><path d="M1035,250 h24" stroke="#1a1440" stroke-width="5"/></g>`;
    s += `<path d="M0,470 Q300,440 600,480 T1200,470 T${W},480 V560 H0Z" fill="#241a50"/>`;
    // il mare azzurro di Capri con i Faraglioni
    s += `<path d="M1080,560 Q1300,500 ${W},520 V820 Q1500,760 1240,800 Q1120,700 1080,560Z" fill="#2a8adf" filter="url(#pennelloCo)"/>`;
    for (let k = 0; k < 14; k++) { const x = 1150 + r() * 600, y = 580 + r() * 200; s += `<path d="M${f(x)},${f(y)} q18,-12 36,0 t36,0" stroke="#bfe8ff" stroke-width="4" fill="none" opacity=".7" stroke-linecap="round"/>`; }
    s += `<path d="M1560,640 l30,-120 l26,30 l18,90Z M1640,650 l20,-80 l30,40 l6,40Z" fill="#6a5a4a" stroke="#3a2a1a" stroke-width="3"/><path d="M1440,690 h70 l-10,16 h-50Z" fill="#fff"/><path d="M1475,690 v-40 l22,30Z" fill="#fff"/>`;
    // il bosco smeraldo con la cascata
    s += `<path d="${blob(560, 780, 330, 170, r, 18, .25)}" fill="#0f5a32" filter="url(#pennelloCo)"/>`;
    for (let k = 0; k < 22; k++) { const x = 270 + r() * 560, y = 650 + r() * 250; s += `<path d="M${f(x)},${f(y)} l-26,60 h52Z" fill="${["#1d8a4a", "#2ab35e", "#13703a"][k % 3]}"/><rect x="${f(x - 4)}" y="${f(y + 60)}" width="8" height="14" fill="#5a3a1a"/>`; }
    s += `<path d="M410,610 v190" stroke="#c8fff0" stroke-width="26" opacity=".85"/><path d="M410,610 v190" stroke="#ffffff" stroke-width="8" stroke-dasharray="14 10" opacity=".9"/><ellipse cx="410" cy="806" rx="70" ry="20" fill="#9affd8" opacity=".7"/>`;
    for (let k = 0; k < 24; k++) s += `<circle cx="${f(300 + r() * 520)}" cy="${f(640 + r() * 260)}" r="3" fill="#e8ff7a" opacity="${(.5 + r() * .5).toFixed(2)}"/>`;
    // i campi di lavanda
    s += `<path d="M1240,820 Q1500,770 ${W},790 V1130 H1300 Q1240,980 1240,820Z" fill="#6a4ab8" filter="url(#pennelloCo)"/>`;
    for (let k = 0; k < 9; k++) s += `<path d="M${1290 + k * 12},${1120} Q${1420 + k * 30},${930 - k * 4} ${W},${840 + k * 30}" stroke="#b89aff" stroke-width="9" fill="none" opacity=".8" stroke-dasharray="3 6" stroke-linecap="round"/>`;
    // la costiera rosa al tramonto: case colorate una sopra l'altra e il mare
    s += `<path d="M760,1010 Q980,900 1240,960 V${H} H760Z" fill="#ff8fb8" filter="url(#pennelloCo)"/>`;
    for (let k = 0; k < 26; k++) { const x = 800 + (k % 9) * 46 + r() * 10, y = 960 + Math.floor(k / 9) * 50 + r() * 10; s += `<rect x="${f(x)}" y="${f(y)}" width="36" height="34" fill="${["#ffd27a", "#ff7a9a", "#fff3e0", "#ffb070", "#f2a0c0"][k % 5]}" stroke="#8a3a5a" stroke-width="2"/><rect x="${f(x + 12)}" y="${f(y + 10)}" width="10" height="12" fill="#5a2a4a"/>`; }
    // le colline gialle di girasoli
    s += `<path d="M0,960 Q220,880 460,950 T820,1010 V${H} H0Z" fill="#f2b632" filter="url(#pennelloCo)"/><path d="M0,1060 Q260,1000 560,1070 T900,1120 V${H} H0Z" fill="#e8962a"/>`;
    for (let k = 0; k < 34; k++) { const x = 20 + r() * 700, y = 990 + r() * 190; s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(9 + r() * 5)}" fill="#ffd21a" stroke="#c8820a" stroke-width="2"/><circle cx="${f(x)}" cy="${f(y)}" r="4" fill="#5a3a0a"/>`; }
    for (const x of [140, 170, 660]) s += `<path d="M${x},950 q8,-70 0,-110 q-8,40 0,110Z" fill="#1a4a2a"/>`;
    // schizzi di colore sparsi
    const tav = ["#ff2e46", "#ff9a1f", "#ffd90f", "#3adc7a", "#2a8adf", "#9b4dff", "#ff4fd8", "#ffffff"];
    for (let k = 0; k < 26; k++) { const x = r() * W, y = 300 + r() * 900, c = tav[k % tav.length]; s += `<path d="${blob(x, y, 10 + r() * 22, 8 + r() * 18, r, 10, .6)}" fill="${c}" opacity=".55"/>${[0, 1, 2].map(() => `<circle cx="${f(x + (r() - .5) * 90)}" cy="${f(y + (r() - .5) * 70)}" r="${f(2 + r() * 5)}" fill="${c}" opacity=".6"/>`).join("")}`; }
    // il sentiero ad arcobaleno
    const via = [[100, 1150], [220, 1040], [560, 880], [1000, 1020], [1460, 860], [1320, 480], [760, 360]];
    [["#ff2e46", 44], ["#ff9a1f", 37], ["#ffd90f", 30], ["#3adc7a", 23], ["#2a8adf", 16], ["#9b4dff", 9]].forEach(([c, w]) => { s += `<path d="${curva(via)}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" opacity=".9"/>`; });
    s += `<path d="${curva(via)}" stroke="#ffffff" stroke-width="3" stroke-dasharray="2 16" stroke-linecap="round" fill="none" opacity=".9"/>`;
    // la luce bianca su Roma (la tappa finale)
    s += `<circle cx="760" cy="360" r="120" fill="url(#lunaCo)" opacity=".7"/>`;
    // la tavolozza del pittore, in basso a destra
    s += `<g transform="translate(1680 1150) rotate(-15)"><path d="M-120,0 C-120,-80 0,-100 80,-60 C130,-35 120,10 80,20 C50,28 60,60 20,70 C-60,90 -120,60 -120,0Z" fill="#d8a86a" stroke="#8a5a2a" stroke-width="5"/><ellipse cx="40" cy="-10" rx="18" ry="14" fill="#2a1a0a" opacity=".5"/>
      ${tav.slice(0, 7).map((c, k) => `<circle cx="${-90 + (k % 4) * 40}" cy="${-45 + Math.floor(k / 4) * 50 + (k % 2) * 8}" r="15" fill="${c}"/>`).join("")}<path d="M60,-120 L-60,40" stroke="#8a5a2a" stroke-width="10" stroke-linecap="round"/><path d="M-60,40 l-14,22 l22,-10Z" fill="#ff4fd8"/></g>`;
    return s;
  }
  function arte(r) {
    // il museo di notte, visto dall'alto: pavimento di marmo a scacchi, sale con le pareti colorate e i quadri nelle cornici d'oro,
    // statue sui piedistalli, cordoni di velluto, i laser dell'allarme, la luna dai lucernari e il tappeto rosso che unisce le tappe
    let s = `<defs><pattern id="marmoAr" width="80" height="80" patternUnits="userSpaceOnUse"><rect width="80" height="80" fill="#2a2630"/><rect width="40" height="40" fill="#3a3540"/><rect x="40" y="40" width="40" height="40" fill="#3a3540"/><path d="M5,30 q20,-10 30,5 M45,70 q15,-12 30,2" stroke="#4a4550" stroke-width="2" fill="none"/></pattern>
      <radialGradient id="lunaAr"><stop offset="0" stop-color="#dfe8ff" stop-opacity=".55"/><stop offset="1" stop-color="#dfe8ff" stop-opacity="0"/></radialGradient>
      <linearGradient id="oroAr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe29a"/><stop offset=".5" stop-color="#c8902a"/><stop offset="1" stop-color="#ffe29a"/></linearGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#marmoAr)"/>`;
    // le sale: [x, y, larghezza, altezza, colore delle pareti]
    const sale = [[60, 900, 420, 290, "#5a1a22"], [400, 640, 420, 330, "#173a2a"], [820, 860, 460, 300, "#1a2450"], [1260, 640, 480, 360, "#4a2a12"], [1100, 280, 520, 330, "#3a1640"], [520, 160, 560, 330, "#5a1a22"]];
    for (const [x, y, w, h, c] of sale) s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${c}" stroke-width="34" opacity=".95"/><rect x="${x + 17}" y="${y + 17}" width="${w - 34}" height="${h - 34}" fill="${c}" opacity=".18"/>`;
    // la luna che entra dai lucernari
    for (const [x, y] of [[780, 330], [1360, 450], [600, 800], [1040, 1000]]) s += `<circle cx="${x}" cy="${y}" r="170" fill="url(#lunaAr)"/><rect x="${x - 50}" y="${y - 50}" width="100" height="100" fill="none" stroke="#dfe8ff" stroke-width="3" opacity=".25"/><path d="M${x},${y - 50} v100 M${x - 50},${y} h100" stroke="#dfe8ff" stroke-width="2" opacity=".2"/>`;
    // i quadri appesi alle pareti (cornici d'oro con dentro macchie di colore)
    const tinte = [["#2a4a8a", "#ffd27a"], ["#8a2a1a", "#ffb84d"], ["#1a5a3a", "#c8e8a0"], ["#3a2a6a", "#ff9ad8"], ["#6a4a2a", "#f4e2b8"], ["#0a1a3a", "#5ab8ff"]];
    let q = 0;
    for (const [x, y, w, h] of sale) {
      for (const [px, py, pw, ph] of [[x + w * .2, y - 6, 70, 46], [x + w * .62, y - 6, 60, 52], [x - 6, y + h * .45, 46, 64], [x + w - 40, y + h * .3, 46, 70]]) {
        const [c1, c2] = tinte[q++ % tinte.length];
        s += `<rect x="${f(px)}" y="${f(py)}" width="${pw}" height="${ph}" fill="url(#oroAr)" stroke="#6a4a1a" stroke-width="2"/><rect x="${f(px + 6)}" y="${f(py + 6)}" width="${pw - 12}" height="${ph - 12}" fill="${c1}"/><circle cx="${f(px + pw / 2)}" cy="${f(py + ph / 2)}" r="${Math.min(pw, ph) / 5}" fill="${c2}" opacity=".85"/>`;
      }
    }
    // il tappeto rosso che collega le tappe
    const via = [[120, 1150], [220, 1040], [580, 860], [1020, 1010], [1460, 840], [1340, 460], [780, 340]];
    s += `<path d="${curva(via)}" stroke="#6a0a14" stroke-width="54" fill="none" stroke-linecap="round" opacity=".9"/><path d="${curva(via)}" stroke="#b3122e" stroke-width="44" fill="none" stroke-linecap="round"/><path d="${curva(via)}" stroke="#f2c14e" stroke-width="3" stroke-dasharray="12 10" fill="none" opacity=".8"/>`;
    // statue sui piedistalli e panchine
    for (const [x, y] of [[300, 980], [700, 700], [1150, 930], [1640, 760], [1500, 330], [620, 230]]) s += `<g transform="translate(${x} ${y})"><rect x="-26" y="-26" width="52" height="52" fill="#d8d0c0" stroke="#8a8070" stroke-width="3"/><circle r="16" fill="#f4eee0" stroke="#b8ae9a" stroke-width="2"/><circle cx="-3" cy="-3" r="7" fill="#fffaf0"/></g>`;
    for (const [x, y, rot] of [[960, 1060, 0], [1500, 920, 90], [700, 260, 0]]) s += `<rect x="${x - 50}" y="${y - 12}" width="100" height="24" rx="6" fill="#5a3a1a" stroke="#2a1a0a" stroke-width="3" transform="rotate(${rot} ${x} ${y})"/>`;
    // cordoni di velluto davanti alla Gioconda
    s += `<g>${[640, 700, 760, 820, 880, 940].map(x => `<circle cx="${x}" cy="420" r="9" fill="url(#oroAr)" stroke="#6a4a1a" stroke-width="2"/>`).join("")}<path d="M640,420 Q670,445 700,420 Q730,445 760,420 Q790,445 820,420 Q850,445 880,420 Q910,445 940,420" stroke="#b3122e" stroke-width="7" fill="none"/></g>`;
    // il quadro più famoso, con la sua cornice enorme
    s += `<rect x="730" y="150" width="100" height="130" fill="url(#oroAr)" stroke="#6a4a1a" stroke-width="4"/><rect x="742" y="162" width="76" height="106" fill="#4a5a3a"/><ellipse cx="780" cy="200" rx="16" ry="20" fill="#d8b890"/><path d="M752,268 q28,-50 56,0Z" fill="#2a2a1a"/>`;
    // i laser dell'allarme e la torcia del guardiano
    for (const [x1, y1, x2, y2] of [[1110, 520, 1610, 400], [1110, 560, 1610, 590], [830, 900, 1270, 1150]]) s += `<path d="M${x1},${y1} L${x2},${y2}" stroke="#ff2e46" stroke-width="3" opacity=".75"/><path d="M${x1},${y1} L${x2},${y2}" stroke="#ff8a9a" stroke-width="9" opacity=".18"/>`;
    s += `<path d="M1700,1120 L1480,1020 L1560,1180Z" fill="#fff4c0" opacity=".2"/><circle cx="1700" cy="1120" r="18" fill="#2a2a3a" stroke="#ffd27a" stroke-width="3"/>`;
    // impronte di vernice fresca qua e là
    const vern = ["#ff2e46", "#2a8adf", "#ffd90f", "#3adc7a", "#ff4fd8"];
    for (let k = 0; k < 16; k++) { const x = r() * W, y = r() * H; s += `<path d="${blob(x, y, 8 + r() * 12, 6 + r() * 10, r, 9, .6)}" fill="${vern[k % vern.length]}" opacity=".45"/>`; }
    return s;
  }
  function pirati(r) {
    // i sette mari visti dall'alto: acqua profonda con le onde, isolette con palme, la nave del capitano, un relitto,
    // il gorgo, il faro e l'isola del tesoro con la X, collegate da una rotta tratteggiata sulla mappa
    let s = `<defs><radialGradient id="mareP" cx=".5" cy=".55" r=".75"><stop offset="0" stop-color="#1c6f96"/><stop offset=".6" stop-color="#11506f"/><stop offset="1" stop-color="#0a2c42"/></radialGradient>
      <radialGradient id="secca"><stop offset="0" stop-color="#4fc3d8" stop-opacity=".55"/><stop offset="1" stop-color="#4fc3d8" stop-opacity="0"/></radialGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#mareP)"/>`;
    for (let k = 0; k < 170; k++) { const x = r() * W, y = r() * H; s += `<path d="M${f(x)},${f(y)} q12,-9 24,0 t24,0" stroke="#7fd0e8" stroke-width="2.5" fill="none" opacity="${(.15 + r() * .3).toFixed(2)}"/>`; }
    // isole: [x, y, larghezza, altezza]
    const isole = [[180, 1060, 240, 120], [600, 870, 200, 110], [1020, 1020, 220, 110], [1460, 880, 230, 120], [1480, 480, 190, 110], [360, 330, 170, 100], [880, 280, 330, 190]];
    for (const [x, y, w, h] of isole) {
      s += `<ellipse cx="${x}" cy="${y}" rx="${w * .9}" ry="${h * .9}" fill="url(#secca)"/>`;
      s += `<path d="${blob(x, y, w * .55, h * .55, r, 18, .25)}" fill="#e8d39a" stroke="#c9ad6a" stroke-width="4"/>`;
      s += `<path d="${blob(x, y - 6, w * .36, h * .32, r, 14, .3)}" fill="#3f9a4e"/>`;
      for (let k = 0; k < 3; k++) {   // palme
        const px = x - w * .2 + r() * w * .4, py = y - h * .15 + r() * h * .2;
        s += `<path d="M${f(px)},${f(py)} q6,-26 2,-46" stroke="#7a5230" stroke-width="7" fill="none" stroke-linecap="round"/>`;
        for (const a of [-70, -30, 10, 50, 100]) s += `<path d="M${f(px + 2)},${f(py - 46)} q${f(Math.cos(a * Math.PI / 180) * 20)},${f(Math.sin(a * Math.PI / 180) * 20 - 10)} ${f(Math.cos(a * Math.PI / 180) * 38)},${f(Math.sin(a * Math.PI / 180) * 38)}" stroke="#2f8a3a" stroke-width="8" fill="none" stroke-linecap="round"/>`;
      }
    }
    // la rotta tratteggiata da un'isola all'altra, fino al tesoro
    const rotta = [[110, 1160], [230, 1010], [600, 830], [1010, 990], [1450, 860], [1460, 470], [880, 300]];
    s += `<path d="${curva(rotta)}" stroke="#f4e2b8" stroke-width="7" stroke-dasharray="22 16" fill="none" opacity=".75"/>`;
    // la X del tesoro e il forziere
    s += `<path d="M965,205 L1025,265 M1025,205 L965,265" stroke="#c0392b" stroke-width="16" stroke-linecap="round"/>`;
    s += `<g transform="translate(880 300)"><rect x="-46" y="-26" width="92" height="56" rx="6" fill="#8a5a2b" stroke="#3a2410" stroke-width="5"/><path d="M-46,-26 Q0,-62 46,-26" fill="#a06a34" stroke="#3a2410" stroke-width="5"/><rect x="-8" y="-12" width="16" height="20" fill="#f2c14e" stroke="#3a2410" stroke-width="3"/>${[-30, -12, 8, 26].map(x => `<circle cx="${x}" cy="-40" r="7" fill="#f2c14e" stroke="#b8862a" stroke-width="2"/>`).join("")}</g>`;
    // la nave del capitano con la bandiera nera, e una nave nemica
    const nave = (x, y, sc, vela, bandiera) => `<g transform="translate(${x} ${y}) scale(${sc})"><path d="M-110,0 L110,0 L80,46 L-80,46Z" fill="#6a3f1e" stroke="#2a160a" stroke-width="5"/>${[-60, -20, 20, 60].map(cx => `<circle cx="${cx}" cy="20" r="7" fill="#1a0f08"/>`).join("")}<rect x="-6" y="-150" width="12" height="150" fill="#4a2a12"/><path d="M-70,-130 Q0,-100 70,-130 L60,-30 Q0,-10 -60,-30Z" fill="${vela}" stroke="#8a7a5a" stroke-width="4"/><path d="M6,-150 L60,-140 L6,-128Z" fill="${bandiera}"/></g>`;
    s += nave(1690, 600, .9, "#efe6cf", "#111");
    s += nave(1290, 640, .6, "#d9c7a0", "#c0392b");
    // palle di cannone e fumo tra le due navi
    for (let k = 0; k < 5; k++) s += `<circle cx="${f(1380 + k * 50)}" cy="${f(560 - Math.sin(k / 4 * Math.PI) * 60)}" r="7" fill="#222"/>`;
    for (let k = 0; k < 6; k++) s += `<circle cx="${f(1560 + r() * 80)}" cy="${f(560 + r() * 60)}" r="${f(16 + r() * 18)}" fill="#e8e8e8" opacity=".35"/>`;
    // relitto mezzo affondato
    s += `<g transform="translate(1700 1060) rotate(-18)"><path d="M-90,0 L90,0 L60,34 L-60,34Z" fill="#4a3220" stroke="#1a0f08" stroke-width="4" opacity=".85"/><rect x="-5" y="-90" width="10" height="90" fill="#3a2414"/><path d="M5,-88 L40,-78 L5,-66Z" fill="#111"/></g>`;
    // il gorgo
    for (let k = 0; k < 5; k++) s += `<ellipse cx="640" cy="520" rx="${30 + k * 22}" ry="${18 + k * 13}" fill="none" stroke="#bfe9f5" stroke-width="3" opacity="${(.55 - k * .09).toFixed(2)}" transform="rotate(${k * 14} 640 520)"/>`;
    // i tentacoli del mostro marino
    for (const [x, y, a] of [[520, 640, -20], [760, 650, 25]]) s += `<path d="M${x},${y} q${a},-60 ${a * 2},-30 q${a},30 ${a * .5},60" stroke="#7a2a5a" stroke-width="14" fill="none" stroke-linecap="round" opacity=".85"/>`;
    // il faro su uno scoglio
    s += `<path d="${blob(1560, 250, 70, 34, r)}" fill="#4a4a4a"/><path d="M1545,245 L1552,140 L1568,140 L1575,245Z" fill="#f4f4f4" stroke="#c0392b" stroke-width="5"/><circle cx="1560" cy="134" r="12" fill="#ffe08a"/><path d="M1560,134 L1380,80 L1390,190Z" fill="#ffe08a" opacity=".18"/>`;
    // rosa dei venti in basso a sinistra
    s += `<g transform="translate(150 200)"><circle r="70" fill="#0d2c4a" stroke="#d8c890" stroke-width="4"/><path d="M0,-62 L12,0 L0,62 L-12,0Z M-62,0 L0,-12 L62,0 L0,12Z" fill="#d8c890"/><text y="-76" text-anchor="middle" font-size="26" fill="#d8c890">N</text></g>`;
    return s;
  }
  function folklore(r) {
    // un paesino del Sud di notte, senza luna: colline scure, uliveti, le case con le finestre accese, la masseria,
    // il grande noce delle streghe con il cerchio del sabba, la palude con i fuochi fatui, il cimitero, i monti con la grotta
    // della Sibilla e, a destra, lo Stretto con la città fantasma della Fata Morgana sospesa sul mare
    let s = `<defs><linearGradient id="cieloFk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a0f1e"/><stop offset=".45" stop-color="#101a22"/><stop offset="1" stop-color="#142018"/></linearGradient>
      <radialGradient id="lumeFk"><stop offset="0" stop-color="#ffd27a" stop-opacity=".7"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
      <radialGradient id="fatuoFk"><stop offset="0" stop-color="#9fe8ff" stop-opacity=".9"/><stop offset="1" stop-color="#9fe8ff" stop-opacity="0"/></radialGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#cieloFk)"/>`;
    for (let k = 0; k < 120; k++) s += `<circle cx="${f(r() * W)}" cy="${f(r() * 380)}" r="${(r() * 1.8 + .4).toFixed(1)}" fill="#fff" opacity="${(.3 + r() * .6).toFixed(2)}"/>`;
    // i monti in alto (Sibillini) con la grotta
    s += `<path d="M900,420 L1080,180 L1200,300 L1380,110 L1560,280 L1700,170 L1800,260 L1800,460 L900,460Z" fill="#1c2430"/><path d="M1380,110 L1420,160 L1340,160Z M1700,170 L1730,205 L1670,205Z" fill="#c9d4de" opacity=".7"/>`;
    s += `<ellipse cx="1480" cy="300" rx="34" ry="22" fill="#05070a"/><circle cx="1480" cy="300" r="40" fill="url(#lumeFk)" opacity=".35"/>`;
    // colline
    for (const [y, c] of [[520, "#18261c"], [700, "#1b2c20"], [880, "#1e3224"]]) s += `<path d="M0,${y} C300,${y - 70} 600,${y + 40} 900,${y - 30} S1500,${y + 50} 1800,${y - 40} L1800,${H} L0,${H}Z" fill="${c}"/>`;
    // lo Stretto a destra, con la città fantasma riflessa sopra l'acqua
    s += `<path d="M1560,${H} C1580,1000 1520,860 1620,760 C1700,680 1720,600 1800,560 L1800,${H}Z" fill="#0e2a3a"/>`;
    for (let k = 0; k < 30; k++) { const x = 1600 + r() * 190, y = 640 + r() * 540; s += `<path d="M${f(x)},${f(y)} q8,-6 16,0 t16,0" stroke="#5aa8c8" stroke-width="2" fill="none" opacity=".4"/>`; }
    for (let k = 0; k < 9; k++) { const x = 1560 + k * 26, h = 30 + r() * 70; s += `<rect x="${x}" y="${f(520 - h)}" width="20" height="${f(h)}" fill="#bfe6f5" opacity=".18"/>`; }
    // uliveti a file
    for (let fila = 0; fila < 4; fila++) for (let k = 0; k < 9; k++) { const x = 160 + k * 70 + fila * 20, y = 600 + fila * 55; s += `<path d="M${x},${y + 18} L${x},${y + 4}" stroke="#4a3a28" stroke-width="5"/><circle cx="${x}" cy="${y}" r="16" fill="#5a7a4a" opacity=".85"/><circle cx="${x - 7}" cy="${y - 4}" r="9" fill="#6f8f5a" opacity=".8"/>`; }
    // il paese: case con le finestre accese (in basso a sinistra) e la masseria
    const casa = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" stroke="#0a0a0a" stroke-width="3"/><path d="M${x - 6},${y} L${x + w / 2},${y - h * .45} L${x + w + 6},${y}Z" fill="#6a2e22" stroke="#0a0a0a" stroke-width="3"/>` +
      `<rect x="${x + w * .2}" y="${y + h * .3}" width="${w * .22}" height="${h * .25}" fill="#ffd27a"/><rect x="${x + w * .58}" y="${y + h * .3}" width="${w * .22}" height="${h * .25}" fill="${r() < .5 ? "#ffd27a" : "#2a2a2a"}"/>`;
    for (const [x, y, w, h] of [[60, 1040, 80, 70], [150, 1080, 70, 60], [240, 1030, 90, 80], [60, 940, 70, 60], [340, 1090, 70, 60], [180, 960, 80, 62]]) { s += `<circle cx="${x + w / 2}" cy="${y + h / 2}" r="${w}" fill="url(#lumeFk)" opacity=".35"/>` + casa(x, y, w, h, "#d9c9a8"); }
    s += casa(700, 1060, 170, 90, "#e8dcc0") + `<rect x="900" y="1080" width="90" height="70" fill="#c9b894" stroke="#0a0a0a" stroke-width="3"/>`;
    // il grande noce di Benevento con il cerchio del sabba e le streghe in volo
    s += `<path d="M975,610 C960,560 990,530 980,480" stroke="#3a2a1a" stroke-width="26" fill="none" stroke-linecap="round"/>`;
    for (let k = 0; k < 14; k++) s += `<circle cx="${f(980 + (r() - .5) * 220)}" cy="${f(440 + (r() - .5) * 120)}" r="${f(40 + r() * 30)}" fill="#22361f" opacity=".95"/>`;
    s += `<ellipse cx="980" cy="640" rx="130" ry="34" fill="none" stroke="#ff9a3a" stroke-width="3" stroke-dasharray="8 10" opacity=".7"/>`;
    for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; s += `<circle cx="${f(980 + Math.cos(a) * 130)}" cy="${f(640 + Math.sin(a) * 34)}" r="6" fill="#ffb84d"/><circle cx="${f(980 + Math.cos(a) * 130)}" cy="${f(640 + Math.sin(a) * 34)}" r="20" fill="url(#lumeFk)"/>`; }
    for (const [x, y, sc] of [[700, 260, 1], [1180, 210, .8], [560, 380, .7]]) s += `<g transform="translate(${x} ${y}) scale(${sc})"><path d="M-60,10 L60,-6" stroke="#6a4a2a" stroke-width="6" stroke-linecap="round"/><path d="M50,-14 L80,-24 L84,4 L54,4Z" fill="#a8864a"/><path d="M-10,4 L0,-30 L14,4Z" fill="#111"/><circle cx="2" cy="-34" r="8" fill="#111"/><path d="M-12,-38 L2,-62 L16,-38Z" fill="#111"/></g>`;
    // la palude con i fuochi fatui
    s += `<path d="${blob(1240, 760, 150, 70, r)}" fill="#14261e" stroke="#2a4a34" stroke-width="4"/>`;
    for (let k = 0; k < 9; k++) { const x = 1140 + r() * 200, y = 720 + r() * 80; s += `<circle cx="${f(x)}" cy="${f(y)}" r="22" fill="url(#fatuoFk)"/><circle cx="${f(x)}" cy="${f(y)}" r="4" fill="#dff8ff"/>`; }
    // il cimitero in alto a sinistra
    for (let k = 0; k < 8; k++) { const x = 300 + (k % 4) * 60, y = 240 + Math.floor(k / 4) * 60; s += `<rect x="${x}" y="${y}" width="10" height="34" fill="#8a8f96"/><rect x="${x - 10}" y="${y + 8}" width="30" height="8" fill="#8a8f96"/>`; }
    // la casa del Babau: una casetta storta con due occhi gialli nella finestra
    s += `<g transform="translate(760 150) rotate(-6)"><rect x="-50" y="-30" width="100" height="70" fill="#2a2420" stroke="#0a0a0a" stroke-width="3"/><path d="M-60,-30 L0,-80 L60,-30Z" fill="#3a1e18" stroke="#0a0a0a" stroke-width="3"/><circle cx="-12" cy="4" r="6" fill="#ffe14a"/><circle cx="12" cy="4" r="6" fill="#ffe14a"/></g>`;
    // il sentiero di terra che collega le tappe
    const via = [[110, 1160], [220, 1030], [600, 860], [1010, 1010], [1440, 850], [1300, 470], [760, 330]];
    s += `<path d="${curva(via)}" stroke="#4a3a24" stroke-width="40" fill="none" stroke-linecap="round" opacity=".85"/><path d="${curva(via)}" stroke="#7a6240" stroke-width="26" fill="none" stroke-linecap="round" opacity=".8"/>`;
    // lucciole
    for (let k = 0; k < 40; k++) s += `<circle cx="${f(r() * W)}" cy="${f(500 + r() * 700)}" r="2.5" fill="#e8ff9a" opacity="${(.4 + r() * .5).toFixed(2)}"/>`;
    return s;
  }
  function sogni(r) {
    // un sogno visto dall'alto: cielo viola senza fondo, isole di nuvole che galleggiano, la luna gigante, gli orologi che
    // si sciolgono, porte sospese nel nulla, scale che non portano da nessuna parte, il letto che vola e le pecore da contare
    let s = `<defs><radialGradient id="cieloSo" cx=".5" cy=".4" r=".8"><stop offset="0" stop-color="#3a2a7a"/><stop offset=".55" stop-color="#1c1648"/><stop offset="1" stop-color="#0a0820"/></radialGradient>
      <radialGradient id="lunaSo"><stop offset="0" stop-color="#fff6d8"/><stop offset=".7" stop-color="#f2dca0"/><stop offset="1" stop-color="#f2dca0" stop-opacity="0"/></radialGradient>
      <linearGradient id="nuvSo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4eeff"/><stop offset="1" stop-color="#b8a8e8"/></linearGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#cieloSo)"/>`;
    for (let k = 0; k < 160; k++) s += `<circle cx="${f(r() * W)}" cy="${f(r() * H)}" r="${(r() * 2 + .4).toFixed(1)}" fill="#fff" opacity="${(.25 + r() * .6).toFixed(2)}"/>`;
    // la luna gigante con la faccia addormentata
    s += `<circle cx="1520" cy="240" r="170" fill="url(#lunaSo)" opacity=".35"/><circle cx="1520" cy="240" r="110" fill="#f6e6b4"/><circle cx="1490" cy="210" r="16" fill="#e2cc8a"/><circle cx="1560" cy="280" r="22" fill="#e2cc8a"/>
      <path d="M1475,250 q14,10 28,0 M1530,250 q14,10 28,0" stroke="#8a7440" stroke-width="5" fill="none" stroke-linecap="round"/><text x="1640" y="140" font-size="44" fill="#d8d0ff" opacity=".8">z</text><text x="1675" y="100" font-size="34" fill="#d8d0ff" opacity=".6">z</text>`;
    // isole di nuvole (una per tappa, più qualche altra)
    const nuvola = (x, y, w, h) => { let t = ""; for (let k = 0; k < 7; k++) t += `<ellipse cx="${f(x + (k - 3) * w * .14)}" cy="${f(y - Math.sin(k / 6 * Math.PI) * h * .35)}" rx="${f(w * .2)}" ry="${f(h * .45)}" fill="url(#nuvSo)"/>`; return `<g opacity=".95">${t}<ellipse cx="${x}" cy="${y + h * .2}" rx="${w * .55}" ry="${h * .3}" fill="#a898d8" opacity=".6"/></g>`; };
    for (const [x, y, w, h] of [[240, 1040, 300, 110], [620, 870, 260, 100], [1040, 1020, 280, 100], [1460, 860, 280, 100], [1380, 480, 260, 100], [820, 320, 320, 120], [420, 700, 220, 80], [1700, 700, 200, 70], [150, 420, 200, 70]]) s += nuvola(x, y, w, h);
    // il percorso: una scia di stelline tra le nuvole
    const via = [[110, 1160], [240, 1020], [620, 850], [1040, 1000], [1460, 840], [1380, 460], [820, 300]];
    s += `<path d="${curva(via)}" stroke="#ffe8a8" stroke-width="6" stroke-dasharray="4 18" stroke-linecap="round" fill="none" opacity=".85"/>`;
    // il letto che vola, in basso a sinistra
    s += `<g transform="translate(110 1150) rotate(-6)"><rect x="-80" y="-20" width="160" height="40" rx="8" fill="#6a4aa8" stroke="#2a1a4a" stroke-width="4"/><rect x="-80" y="-34" width="56" height="22" rx="8" fill="#f4eeff"/><rect x="-88" y="-56" width="14" height="80" rx="4" fill="#4a3478"/><rect x="74" y="-36" width="14" height="60" rx="4" fill="#4a3478"/></g>`;
    // orologi che si sciolgono
    for (const [x, y, sc] of [[1240, 690, 1], [560, 560, .7], [1650, 1120, .8]]) s += `<g transform="translate(${x} ${y}) scale(${sc})"><path d="M-50,-40 Q0,-60 50,-40 Q60,10 40,30 Q20,70 0,90 Q-10,40 -40,30 Q-60,0 -50,-40Z" fill="#f2c14e" stroke="#8a6a1a" stroke-width="4"/><path d="M0,-10 L0,-34 M0,-10 L18,4" stroke="#3a2a10" stroke-width="5" stroke-linecap="round"/></g>`;
    // porte sospese (le stanze infinite) e scale che salgono nel vuoto
    for (let k = 0; k < 5; k++) { const x = 1600 + k * 34, y = 960 - k * 26; s += `<rect x="${x}" y="${y}" width="44" height="76" rx="4" fill="${k % 2 ? "#8a4a2a" : "#a85a34"}" stroke="#2a140a" stroke-width="3" opacity="${(1 - k * .15).toFixed(2)}"/><circle cx="${x + 34}" cy="${y + 40}" r="3" fill="#f2c14e"/>`; }
    for (let k = 0; k < 9; k++) s += `<rect x="${900 + k * 22}" y="${600 - k * 22}" width="40" height="12" fill="#cfc4f0" stroke="#5a4a9a" stroke-width="2" opacity="${(1 - k * .08).toFixed(2)}"/>`;
    for (let k = 0; k < 7; k++) s += `<rect x="${1000 - k * 20}" y="${520 + k * 18}" width="36" height="10" fill="#cfc4f0" stroke="#5a4a9a" stroke-width="2" opacity=".6"/>`;
    // il corridoio che non finisce (prospettiva)
    s += `<g transform="translate(1680 560)">${[0, 1, 2, 3, 4].map(k => `<rect x="${-60 + k * 10}" y="${-50 + k * 9}" width="${120 - k * 20}" height="${100 - k * 18}" fill="none" stroke="#9a8ae8" stroke-width="3" opacity="${(.9 - k * .15).toFixed(2)}"/>`).join("")}</g>`;
    // il recinto con le pecore che saltano
    s += `<path d="M300,290 L470,290 M300,270 L470,270" stroke="#e8dcc0" stroke-width="5"/>${[310, 360, 410, 460].map(x => `<rect x="${x}" y="255" width="6" height="45" fill="#e8dcc0"/>`).join("")}`;
    for (const [x, y] of [[300, 230], [385, 200], [470, 235]]) s += `<g transform="translate(${x} ${y})"><ellipse rx="26" ry="18" fill="#ffffff"/><circle cx="24" cy="-6" r="10" fill="#3a3a3a"/><rect x="-14" y="12" width="5" height="14" fill="#3a3a3a"/><rect x="10" y="12" width="5" height="14" fill="#3a3a3a"/></g>`;
    // l'aula dell'esame: un banco e un foglio con il 2 rosso
    s += `<g transform="translate(780 1130)"><rect x="-60" y="-10" width="120" height="14" fill="#8a6a4a"/><rect x="-54" y="4" width="8" height="40" fill="#5a4030"/><rect x="46" y="4" width="8" height="40" fill="#5a4030"/><rect x="-30" y="-40" width="50" height="34" fill="#f4f0e4" transform="rotate(-8)"/><text x="-12" y="-14" font-size="26" fill="#d02a2a" font-weight="700">2</text></g>`;
    // l'ombra dell'incubo dietro la nuvola del boss
    s += `<path d="M700,220 C720,120 780,80 820,90 C870,70 930,120 940,220" fill="#05040e" opacity=".55"/><circle cx="790" cy="160" r="9" fill="#ff3a3a"/><circle cx="850" cy="160" r="9" fill="#ff3a3a"/>`;
    return s;
  }
  function norrena(r) {
    // il Nord: cielo notturno con l'aurora, montagne innevate, il fiordo con la nave drago, l'albero del mondo al centro,
    // il ponte arcobaleno, la terra del fuoco a destra, i giganti di ghiaccio, le pietre runiche e in cima la sala del Valhalla
    let s = `<defs><linearGradient id="cieloNo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#06101e"/><stop offset=".5" stop-color="#0e2236"/><stop offset="1" stop-color="#1a3040"/></linearGradient>
      <linearGradient id="auroraNo" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3fff9a" stop-opacity="0"/><stop offset=".3" stop-color="#3fff9a" stop-opacity=".55"/><stop offset=".7" stop-color="#4ad8ff" stop-opacity=".5"/><stop offset="1" stop-color="#b06aff" stop-opacity="0"/></linearGradient>
      <linearGradient id="arcoNo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff4a4a"/><stop offset=".2" stop-color="#ff9a3a"/><stop offset=".4" stop-color="#ffe14a"/><stop offset=".6" stop-color="#4ad86a"/><stop offset=".8" stop-color="#4a8aff"/><stop offset="1" stop-color="#9a4aff"/></linearGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#cieloNo)"/>`;
    for (let k = 0; k < 140; k++) s += `<circle cx="${f(r() * W)}" cy="${f(r() * 500)}" r="${(r() * 1.8 + .4).toFixed(1)}" fill="#fff" opacity="${(.3 + r() * .6).toFixed(2)}"/>`;
    // l'aurora boreale: tre nastri ondulati
    for (let k = 0; k < 3; k++) s += `<path d="M0,${140 + k * 60} C400,${60 + k * 70} 800,${240 + k * 40} 1200,${120 + k * 60} S1700,${200 + k * 50} 1800,${110 + k * 60}" stroke="url(#auroraNo)" stroke-width="${70 - k * 15}" fill="none" opacity="${(.7 - k * .15).toFixed(2)}"/>`;
    // montagne innevate
    s += `<path d="M0,620 L200,380 L330,500 L520,300 L700,520 L900,360 L1100,540 L1300,330 L1480,500 L1640,360 L1800,480 L1800,700 L0,700Z" fill="#2a3a4a"/>`;
    for (const [x, y] of [[200, 380], [520, 300], [900, 360], [1300, 330], [1640, 360]]) s += `<path d="M${x},${y} L${x + 50},${y + 60} L${x - 50},${y + 60}Z" fill="#e8f0f8"/>`;
    // pianura innevata
    s += `<path d="M0,640 C400,600 800,700 1200,640 S1700,680 1800,640 L1800,${H} L0,${H}Z" fill="#c8d8e4"/><path d="M0,820 C500,780 1000,880 1800,800 L1800,${H} L0,${H}Z" fill="#dce8f0"/>`;
    // il fiordo con la nave drago (in basso a sinistra)
    s += `<path d="M0,1080 C120,1040 260,1100 380,1060 L420,${H} L0,${H}Z" fill="#1a3a50"/>`;
    s += `<g transform="translate(150 1110)"><path d="M-90,0 L90,0 L70,26 L-70,26Z" fill="#6a4a2a" stroke="#2a1a0a" stroke-width="4"/><path d="M90,0 Q115,-10 108,-38 Q100,-48 92,-36" fill="none" stroke="#6a4a2a" stroke-width="8"/><rect x="-4" y="-80" width="8" height="80" fill="#4a3018"/><path d="M-40,-74 L40,-74 L36,-20 L-36,-20Z" fill="#c03a3a" stroke="#f2e8d8" stroke-width="3"/>${[-60, -30, 0, 30, 60].map(x => `<circle cx="${x}" cy="10" r="8" fill="#d8b84a" stroke="#6a4a1a" stroke-width="2"/>`).join("")}</g>`;
    // il villaggio con le case vichinghe
    for (const [x, y] of [[700, 1120], [790, 1150], [870, 1110]]) s += `<path d="M${x - 40},${y} L${x},${y - 40} L${x + 40},${y}Z" fill="#5a3a20" stroke="#2a1a0a" stroke-width="3"/><rect x="${x - 34}" y="${y}" width="68" height="34" fill="#7a5030" stroke="#2a1a0a" stroke-width="3"/><path d="M${x - 40},${y} L${x},${y - 40} L${x + 40},${y}" fill="none" stroke="#f4f8fc" stroke-width="5"/>`;
    // pietre runiche
    for (const [x, y] of [[380, 740], [430, 760], [470, 730]]) s += `<path d="M${x - 14},${y + 30} L${x - 10},${y - 20} Q${x},${y - 34} ${x + 10},${y - 20} L${x + 14},${y + 30}Z" fill="#7a8a96" stroke="#3a4a56" stroke-width="3"/><path d="M${x - 4},${y - 10} L${x},${y + 14} M${x},${y} L${x + 6},${y - 6}" stroke="#4ad8ff" stroke-width="3"/>`;
    // Yggdrasil, l'albero del mondo, al centro
    s += `<path d="M960,640 C950,560 990,520 980,440 M980,560 C930,540 900,500 860,480 M985,520 C1030,500 1070,470 1110,460" stroke="#5a4028" stroke-width="30" fill="none" stroke-linecap="round"/>`;
    for (let k = 0; k < 16; k++) s += `<circle cx="${f(980 + (r() - .5) * 320)}" cy="${f(420 + (r() - .5) * 140)}" r="${f(40 + r() * 34)}" fill="${r() < .5 ? "#2a5a3a" : "#3a6a44"}" opacity=".95"/>`;
    for (let k = 0; k < 10; k++) s += `<circle cx="${f(980 + (r() - .5) * 300)}" cy="${f(420 + (r() - .5) * 120)}" r="4" fill="#e8f8ff" opacity=".8"/>`;
    s += `<path d="M900,650 C930,690 980,700 1040,660 M940,650 C960,700 1010,720 1060,700" stroke="#5a4028" stroke-width="10" fill="none"/>`;
    // il regno del fuoco (destra in basso al centro) con la lava
    s += `<path d="${blob(1220, 720, 140, 60, r)}" fill="#3a1a0a"/><path d="${blob(1220, 720, 100, 38, r)}" fill="#ff6a1a" opacity=".85"/>`;
    for (let k = 0; k < 8; k++) s += `<path d="M${f(1150 + r() * 140)},${f(700)} q-8,-30 4,-50" stroke="#ffb84a" stroke-width="4" fill="none" opacity=".7"/>`;
    // la terra dei giganti di ghiaccio (destra)
    for (const [x, y, h] of [[1620, 1000, 120], [1700, 960, 160], [1770, 1010, 110]]) s += `<path d="M${x - 30},${y} L${x},${y - h} L${x + 30},${y}Z" fill="#bfe6f8" stroke="#6aa8d8" stroke-width="3" opacity=".9"/>`;
    // il ponte arcobaleno che sale verso il Valhalla
    s += `<path d="M1450,850 C1700,700 1600,500 1360,470" stroke="url(#arcoNo)" stroke-width="22" fill="none" opacity=".75" stroke-linecap="round"/>`;
    // la sala del Valhalla in cima
    s += `<g transform="translate(1060 150)"><path d="M-110,40 L-110,-10 L0,-70 L110,-10 L110,40Z" fill="#7a5a2a" stroke="#2a1a0a" stroke-width="4"/>${[-80, -40, 0, 40, 80].map(x => `<ellipse cx="${x}" cy="-20" rx="16" ry="8" fill="#d8b84a" stroke="#6a4a1a" stroke-width="2"/>`).join("")}<rect x="-18" y="6" width="36" height="34" fill="#f2c14e"/></g>`;
    // il lupo: due occhi gialli nella tana
    s += `<ellipse cx="380" cy="270" rx="70" ry="40" fill="#0a1018"/><circle cx="362" cy="268" r="7" fill="#ffd84a"/><circle cx="398" cy="268" r="7" fill="#ffd84a"/>`;
    // il sentiero nella neve
    const via = [[110, 1160], [230, 1020], [610, 860], [1030, 1010], [1450, 850], [1360, 470], [830, 290]];
    s += `<path d="${curva(via)}" stroke="#8a9aa8" stroke-width="30" fill="none" stroke-linecap="round" opacity=".55"/><path d="${curva(via)}" stroke="#f4f8fc" stroke-width="14" fill="none" stroke-linecap="round" stroke-dasharray="2 18" opacity=".9"/>`;
    // fiocchi di neve
    for (let k = 0; k < 90; k++) s += `<circle cx="${f(r() * W)}" cy="${f(r() * H)}" r="${(r() * 2.5 + 1).toFixed(1)}" fill="#ffffff" opacity="${(.4 + r() * .5).toFixed(2)}"/>`;
    return s;
  }
  function arcade(r) {
    // dentro il cabinato: cielo viola a pixel con la griglia al neon, il cabinato di partenza, il muro di blocchi,
    // le monete, i tetti di notte, la città del mostro, la pista delle corse, il castello sulla lava, lo spazio e la torre del boss
    let s = `<defs><linearGradient id="cieloAr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a0420"/><stop offset=".55" stop-color="#2a0a4a"/><stop offset="1" stop-color="#5a1060"/></linearGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#cieloAr)"/>`;
    // stelle quadrate
    for (let k = 0; k < 130; k++) { const d = r() < .8 ? 4 : 8; s += `<rect x="${f(r() * W)}" y="${f(r() * 620)}" width="${d}" height="${d}" fill="${r() < .2 ? "#ff3fa4" : "#ffffff"}" opacity="${(.4 + r() * .6).toFixed(2)}"/>`; }
    // il sole a righe sull'orizzonte
    s += `<g transform="translate(560 640)"><circle r="190" fill="#ff7a3a"/>${[0, 1, 2, 3, 4].map(k => `<rect x="-200" y="${30 + k * 32}" width="400" height="${6 + k * 3}" fill="#2a0a4a"/>`).join("")}</g>`;
    // pavimento con la griglia al neon in prospettiva
    s += `<rect x="0" y="640" width="${W}" height="${H - 640}" fill="#12052a"/>`;
    for (let k = 0; k <= 24; k++) { const x = -1800 + k * 225; s += `<line x1="${900 + (x - 900) * .08}" y1="640" x2="${x}" y2="${H}" stroke="#ff3fa4" stroke-width="3" opacity=".45"/>`; }
    for (let k = 0; k < 12; k++) { const y = 640 + Math.pow(k / 11, 1.8) * 560; s += `<line x1="0" y1="${f(y)}" x2="${W}" y2="${f(y)}" stroke="#4ad8ff" stroke-width="3" opacity=".4"/>`; }
    // pixel: un quadrato con il bordo scuro
    const px = (x, y, c, d = 40) => `<rect x="${f(x)}" y="${f(y)}" width="${d}" height="${d}" fill="${c}" stroke="#0a0420" stroke-width="4"/>`;
    // il cabinato di partenza (in basso a sinistra)
    s += `<g transform="translate(150 1060)"><path d="M-60,110 L-60,-70 L-40,-110 L60,-110 L60,110Z" fill="#3a1a6a" stroke="#0a0420" stroke-width="5"/><rect x="-44" y="-92" width="88" height="28" fill="#ff3fa4"/><rect x="-44" y="-56" width="88" height="70" fill="#0a2a3a" stroke="#4ad8ff" stroke-width="4"/>${px(-12, -36, "#ffe14a", 16)}<rect x="-50" y="22" width="100" height="22" fill="#2a1050"/><circle cx="-24" cy="22" r="9" fill="#ff4a4a"/><circle cx="12" cy="30" r="7" fill="#4ad86a"/><circle cx="30" cy="30" r="7" fill="#4a8aff"/><rect x="-10" y="70" width="20" height="10" fill="#ffe14a"/></g>`;
    // il muro di blocchi colorati
    const colB = ["#ff4a4a", "#ffe14a", "#4ad86a", "#4a8aff", "#b06aff", "#ff9a3a", "#4ad8ff"];
    for (let riga = 0; riga < 4; riga++) for (let col = 0; col < 6; col++) if (r() < .85 || riga === 0) s += px(320 + col * 40, 800 - riga * 40, colB[Math.floor(r() * colB.length)]);
    s += px(400, 640, "#b06aff"); s += px(440, 640, "#b06aff"); s += px(440, 600, "#b06aff");
    // le monete della sala gettoni
    for (const [x, y] of [[700, 1080], [760, 1060], [820, 1080], [730, 1130], [800, 1130]]) s += `<g transform="translate(${x} ${y})"><rect x="-14" y="-18" width="28" height="36" fill="#ffd04a" stroke="#8a5a0a" stroke-width="4"/><rect x="-4" y="-10" width="8" height="20" fill="#fff2a8"/></g>`;
    // il blocco segreto con il punto interrogativo
    s += `<g transform="translate(380 260)"><rect x="-40" y="-40" width="80" height="80" fill="#f2a83a" stroke="#0a0420" stroke-width="6"/><text y="24" text-anchor="middle" font-size="66" font-weight="bold" fill="#fff8d8" font-family="monospace">?</text></g>`;
    // i tetti di notte con la luna (al centro)
    s += `<circle cx="1035" cy="450" r="38" fill="#f8f0c8"/><circle cx="1055" cy="438" r="34" fill="#25093f"/>`;
    for (const [x, w, h] of [[860, 90, 110], [950, 80, 150], [1030, 110, 90], [1140, 70, 130]]) { s += `<rect x="${x}" y="${640 - h}" width="${w}" height="${h}" fill="#1a0a34" stroke="#0a0420" stroke-width="4"/>`; for (let k = 0; k < 4; k++) if (r() < .6) s += `<rect x="${x + 12 + (k % 2) * 34}" y="${650 - h + 16 + Math.floor(k / 2) * 34}" width="14" height="14" fill="#ffe14a"/>`; }
    // la città pixel con il mostro gigante
    for (let k = 0; k < 7; k++) { const x = 1100 + k * 52, h = 70 + f(r() * 110); s += `<rect x="${x}" y="${790 - h}" width="46" height="${h}" fill="${k % 2 ? "#3a2a6a" : "#2a1a5a"}" stroke="#0a0420" stroke-width="4"/>`; for (let y = 790 - h + 12; y < 770; y += 26) s += `<rect x="${x + 10}" y="${y}" width="10" height="10" fill="#4ad8ff" opacity=".8"/><rect x="${x + 26}" y="${y}" width="10" height="10" fill="#4ad8ff" opacity="${r() < .5 ? .8 : .2}"/>`; }
    s += `<g transform="translate(1300 640)">${px(-30, -40, "#5a8a3a", 30)}${px(0, -40, "#5a8a3a", 30)}${px(-30, -10, "#5a8a3a", 30)}${px(0, -10, "#5a8a3a", 30)}${px(-60, -10, "#5a8a3a", 30)}<rect x="-24" y="-30" width="8" height="8" fill="#ff3a3a"/><rect x="8" y="-30" width="8" height="8" fill="#ff3a3a"/></g>`;
    // la pista delle corse (destra in basso) con la bandiera a scacchi
    s += `<path d="M1500,1200 L1620,880 L1760,880 L1800,1200Z" fill="#2a2a3a"/>`;
    for (let k = 0; k < 6; k++) s += `<rect x="${1672 + k * 2}" y="${900 + k * 50}" width="10" height="26" fill="#ffffff" opacity=".85"/>`;
    s += `<g transform="translate(1600 900)"><rect x="-3" y="-90" width="6" height="90" fill="#cccccc"/>${[0, 1, 2, 3].map(i => [0, 1, 2].map(j => `<rect x="${3 + i * 14}" y="${-90 + j * 14}" width="14" height="14" fill="${(i + j) % 2 ? "#000" : "#fff"}"/>`).join("")).join("")}</g>`;
    // il castello sopra la lava (destra al centro)
    s += `<rect x="1500" y="600" width="300" height="60" fill="#ff5a1a"/>`;
    for (let k = 0; k < 10; k++) s += `<rect x="${1500 + k * 30}" y="${592 + (k % 2) * 6}" width="30" height="10" fill="#ffb84a"/>`;
    s += `<g transform="translate(1640 590)"><rect x="-70" y="-110" width="140" height="110" fill="#8a8aa8" stroke="#0a0420" stroke-width="5"/>${[-70, -40, -10, 20, 50].map(x => `<rect x="${x}" y="-130" width="20" height="20" fill="#8a8aa8" stroke="#0a0420" stroke-width="4"/>`).join("")}<rect x="-18" y="-50" width="36" height="50" fill="#2a1a3a"/><rect x="-50" y="-90" width="16" height="16" fill="#ffe14a"/><rect x="34" y="-90" width="16" height="16" fill="#ffe14a"/></g>`;
    // lo spazio (in alto a destra): un'astronave e le navicelle nemiche
    s += `<g transform="translate(1520 260)">${px(-20, 0, "#d8e0f8", 20)}${px(0, 0, "#d8e0f8", 20)}${px(-10, -20, "#4ad8ff", 20)}<rect x="-6" y="-60" width="4" height="30" fill="#ff3fa4"/></g>`;
    for (const [x, y] of [[1440, 120], [1500, 110], [1560, 120], [1620, 110]]) s += `<g transform="translate(${x} ${y})">${px(-12, -8, "#4ad86a", 16)}${px(4, -8, "#4ad86a", 16)}<rect x="-14" y="8" width="8" height="8" fill="#4ad86a"/><rect x="14" y="8" width="8" height="8" fill="#4ad86a"/></g>`;
    // la torre del boss in cima, con il teschio pixel
    s += `<g transform="translate(1020 210)"><rect x="-80" y="-60" width="160" height="150" fill="#2a1030" stroke="#0a0420" stroke-width="6"/>${[-80, -40, 0, 40].map(x => `<rect x="${x}" y="-84" width="40" height="24" fill="${x % 80 ? "#2a1030" : "#3a1840"}" stroke="#0a0420" stroke-width="4"/>`).join("")}<rect x="-30" y="-36" width="60" height="50" fill="#f8f0d8"/><rect x="-20" y="-24" width="14" height="14" fill="#ff3a3a"/><rect x="6" y="-24" width="14" height="14" fill="#ff3a3a"/><rect x="-12" y="0" width="24" height="8" fill="#2a1030"/></g>`;
    // il sentiero di pixel
    const via = [[110, 1160], [230, 1020], [610, 860], [1030, 1010], [1450, 850], [1360, 470], [830, 290]];
    s += `<path d="${curva(via)}" stroke="#0a0420" stroke-width="34" fill="none" stroke-linecap="square" opacity=".6"/><path d="${curva(via)}" stroke="#ffe14a" stroke-width="14" fill="none" stroke-linecap="square" stroke-dasharray="14 14" opacity=".95"/>`;
    return s;
  }
  function commedia(r) {
    // il Gran Teatro: fondale dipinto al tramonto con le città delle maschere (Bergamo, Milano, Firenze, Bologna, Napoli e il
    // Vesuvio), palco di assi di legno con Roma e Venezia, il carro dei comici, la facciata del teatro in cima e il sipario rosso
    let s = `<defs><linearGradient id="fondaleCo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3a6a"/><stop offset=".55" stop-color="#c86a4a"/><stop offset="1" stop-color="#f2c07a"/></linearGradient>
      <linearGradient id="velluto" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a0a14"/><stop offset=".5" stop-color="#b01a2a"/><stop offset="1" stop-color="#5a0a14"/></linearGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#fondaleCo)"/>`;
    // la luna dipinta e qualche stella di cartone
    s += `<circle cx="1520" cy="230" r="60" fill="#fff4d0" opacity=".95"/><circle cx="1500" cy="215" r="10" fill="#e8d8a8"/><circle cx="1535" cy="248" r="7" fill="#e8d8a8"/>`;
    for (let k = 0; k < 18; k++) { const x = f(r() * W), y = f(100 + r() * 300); s += `<path d="M${x},${y - 8} L${x + 3},${y - 2} L${x + 9},${y} L${x + 3},${y + 2} L${x},${y + 8} L${x - 3},${y + 2} L${x - 9},${y} L${x - 3},${y - 2}Z" fill="#ffe8a8" opacity=".8"/>`; }
    // colline del fondale
    s += `<path d="M0,620 C200,560 380,600 560,570 C760,540 900,600 1100,560 C1300,520 1500,590 ${W},550 L${W},660 L0,660Z" fill="#7a5a6a" opacity=".7"/>`;
    // Bergamo alta sulla collina (in alto a sinistra)
    s += `<path d="M240,470 C300,400 460,400 520,470Z" fill="#8a6a5a"/>`;
    for (const [x, h] of [[300, 50], [330, 80], [365, 60], [400, 95], [440, 55], [470, 40]]) s += `<rect x="${x}" y="${440 - h}" width="26" height="${h}" fill="#a8806a" stroke="#4a2a2a" stroke-width="3"/>`;
    s += `<path d="M400,345 L413,320 L426,345Z" fill="#6a3a3a"/>`;
    // Firenze: Ponte Vecchio sull'Arno (al centro)
    s += `<g transform="translate(980 600)"><rect x="-130" y="10" width="260" height="22" fill="#5a8ab0" opacity=".8"/><path d="M-120,10 L-120,-30 L120,-30 L120,10 L80,10 Q60,-15 40,10 L20,10 Q0,-15 -20,10 L-40,10 Q-60,-15 -80,10Z" fill="#d8a85a" stroke="#6a4a2a" stroke-width="3"/>${[-100, -60, -20, 20, 60, 100].map(x => `<rect x="${x - 14}" y="-52" width="28" height="22" fill="#e8b86a" stroke="#6a4a2a" stroke-width="2"/>`).join("")}</g>`;
    // Napoli: il Vesuvio col pennacchio
    s += `<path d="M1460,640 L1600,470 L1660,480 L1800,640Z" fill="#6a5a6a"/><path d="M1600,470 L1620,455 L1645,462 L1660,480Z" fill="#4a3a4a"/>`;
    for (let k = 0; k < 5; k++) s += `<circle cx="${1628 + k * 18}" cy="${430 - k * 30}" r="${18 + k * 6}" fill="#d8d0d8" opacity="${(.7 - k * .1).toFixed(2)}"/>`;
    // il palco: assi di legno
    s += `<rect x="0" y="640" width="${W}" height="${H - 640}" fill="#8a5a2e"/>`;
    for (let y = 660; y < H; y += 42) s += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#5a3814" stroke-width="3" opacity=".7"/>`;
    for (let k = 0; k < 40; k++) { const y = 640 + Math.floor(r() * 13) * 42, x = f(r() * W); s += `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + 42}" stroke="#5a3814" stroke-width="3" opacity=".6"/>`; }
    // il Duomo di Milano
    s += `<g transform="translate(420 800)"><rect x="-90" y="-60" width="180" height="70" fill="#f0e6d6" stroke="#6a5a4a" stroke-width="3"/>${[-80, -55, -30, 0, 30, 55, 80].map((x, k) => `<path d="M${x - 5},-60 L${x},${-110 - (k === 3 ? 50 : (k % 2) * 15)} L${x + 5},-60Z" fill="#f0e6d6" stroke="#6a5a4a" stroke-width="2"/>`).join("")}<circle cx="0" cy="-30" r="14" fill="#c8a86a"/><rect x="-14" y="-12" width="28" height="22" fill="#6a5a4a"/></g>`;
    // Bologna: le due torri
    s += `<g transform="translate(1220 790)"><rect x="-40" y="-190" width="30" height="190" fill="#b86a4a" stroke="#5a2a1a" stroke-width="3" transform="rotate(-3)"/><rect x="0" y="-120" width="30" height="120" fill="#c87a5a" stroke="#5a2a1a" stroke-width="3" transform="rotate(4)"/><rect x="-70" y="-30" width="140" height="30" fill="#c87a5a" stroke="#5a2a1a" stroke-width="3"/></g>`;
    // Roma: il Colosseo (sagoma di cartone sul palco)
    s += `<g transform="translate(760 1080)"><path d="M-120,40 L-120,-60 Q0,-90 120,-60 L120,40Z" fill="#d8b88a" stroke="#6a4a2a" stroke-width="4"/>${[-90, -54, -18, 18, 54, 90].map(x => `<path d="M${x - 12},30 L${x - 12},5 Q${x},-10 ${x + 12},5 L${x + 12},30Z" fill="#6a4a2a"/><path d="M${x - 10},-22 L${x - 10},-40 Q${x},-52 ${x + 10},-40 L${x + 10},-22Z" fill="#6a4a2a"/>`).join("")}</g>`;
    // Venezia: canale con la gondola (a destra sul palco)
    s += `<path d="M1500,900 C1600,880 1700,900 ${W},890 L${W},1060 C1700,1070 1600,1050 1500,1070Z" fill="#3a7aa8"/>`;
    for (let k = 0; k < 6; k++) s += `<path d="M${1530 + k * 45},${960 + (k % 2) * 40} q12,-8 24,0" stroke="#bfe0f8" stroke-width="3" fill="none"/>`;
    s += `<g transform="translate(1660 975)"><path d="M-80,0 Q0,22 80,0 L90,-18 Q70,-4 60,-2 L-60,-2 Q-74,-6 -86,-24Z" fill="#1a1a1a"/><rect x="40" y="-60" width="4" height="58" fill="#5a3814" transform="rotate(14 42 -30)"/></g>`;
    // il carro dei comici (in basso a sinistra)
    s += `<g transform="translate(150 1100)"><rect x="-70" y="-60" width="140" height="60" fill="#c8402a" stroke="#4a1a0a" stroke-width="4"/><path d="M-78,-60 Q0,-110 78,-60Z" fill="#f2c14e" stroke="#4a1a0a" stroke-width="4"/><circle cx="-40" cy="8" r="20" fill="#5a3814" stroke="#2a1a0a" stroke-width="4"/><circle cx="40" cy="8" r="20" fill="#5a3814" stroke="#2a1a0a" stroke-width="4"/><path d="M-50,-45 L-30,-45 M-50,-30 L-20,-30" stroke="#f2c14e" stroke-width="5"/></g>`;
    // la facciata del Gran Teatro in cima
    s += `<g transform="translate(1040 230)"><rect x="-150" y="-70" width="300" height="140" fill="#f0e2c8" stroke="#6a4a2a" stroke-width="4"/><path d="M-165,-70 L0,-140 L165,-70Z" fill="#e8d4b0" stroke="#6a4a2a" stroke-width="4"/>${[-120, -70, -20, 30, 80, 125].map(x => `<rect x="${x - 6}" y="-60" width="12" height="125" fill="#fff8e8" stroke="#8a6a4a" stroke-width="2"/>`).join("")}<path d="M-20,70 L-20,10 Q0,-8 20,10 L20,70Z" fill="#5a0a14"/><circle cx="0" cy="-95" r="16" fill="#f2c14e"/><text y="-88" text-anchor="middle" font-size="20" fill="#5a0a14">🎭</text></g>`;
    // il sipario: mantovana in alto e tende ai lati
    s += `<path d="M0,0 L0,280 C30,250 50,140 90,0Z" fill="url(#velluto)"/><path d="M${W},0 L${W},280 C${W - 30},250 ${W - 50},140 ${W - 90},0Z" fill="url(#velluto)"/>`;
    let mant = `M0,0 L${W},0 L${W},60`;
    for (let k = 8; k >= 0; k--) mant += ` Q${f(W / 9 * (k + .5))},115 ${f(W / 9 * k)},60`;
    s += `<path d="${mant} Z" fill="#9a1424" stroke="#5a0a14" stroke-width="4"/>`;
    for (let k = 0; k <= 9; k++) s += `<circle cx="${f(W / 9 * k)}" cy="62" r="7" fill="#f2c14e"/>`;
    // le candele della ribalta
    for (let x = 300; x < W; x += 110) s += `<rect x="${x - 4}" y="1172" width="8" height="18" fill="#f8f0d8"/><ellipse cx="${x}" cy="1166" rx="5" ry="9" fill="#ffd04a"/><circle cx="${x}" cy="1166" r="16" fill="#ffd04a" opacity=".25"/>`;
    // il percorso: una passerella di tappeto rosso
    const via = [[110, 1160], [230, 1020], [610, 860], [1030, 1010], [1450, 850], [1360, 470], [830, 290]];
    s += `<path d="${curva(via)}" stroke="#3a0a10" stroke-width="34" fill="none" stroke-linecap="round" opacity=".55"/><path d="${curva(via)}" stroke="#c8202e" stroke-width="20" fill="none" stroke-linecap="round"/><path d="${curva(via)}" stroke="#f2c14e" stroke-width="3" fill="none" stroke-dasharray="2 14" stroke-linecap="round"/>`;
    return s;
  }
  function alieni(r) {
    // anni '50 di notte: la cittadina, il drive-in, il deserto col fungo atomico, il laboratorio, il cerchio nel grano,
    // la base militare col radar, la Luna, Marte e la nave madre che illumina tutto col raggio traente
    let s = `<defs><linearGradient id="cieloAl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1428"/><stop offset=".6" stop-color="#2a2a5a"/><stop offset="1" stop-color="#5a3a6a"/></linearGradient>
      <radialGradient id="raggioAl" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#bfff8a" stop-opacity=".55"/><stop offset="1" stop-color="#7dff5a" stop-opacity="0"/></radialGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#cieloAl)"/>`;
    for (let k = 0; k < 120; k++) s += `<circle cx="${f(r() * W)}" cy="${f(r() * 620)}" r="${(.8 + r() * 1.8).toFixed(1)}" fill="#fff" opacity="${(.3 + r() * .7).toFixed(2)}"/>`;
    // la Luna e Marte
    s += `<circle cx="380" cy="250" r="52" fill="#f2ecd0"/><circle cx="362" cy="236" r="9" fill="#d8d0b0"/><circle cx="398" cy="270" r="6" fill="#d8d0b0"/>`;
    s += `<circle cx="1500" cy="230" r="44" fill="#d85a3a"/><path d="M1462,220 Q1500,205 1540,224" stroke="#a83a2a" stroke-width="6" fill="none"/><circle cx="1488" cy="244" r="6" fill="#a83a2a"/>`;
    // terreno: prato a sinistra, deserto al centro, campi a destra
    s += `<path d="M0,640 L${W},640 L${W},${H} L0,${H}Z" fill="#2a4a2a"/><path d="M560,640 C700,660 900,650 1150,640 L1400,640 C1300,800 1250,1000 1300,${H} L560,${H} C620,1000 600,800 560,640Z" fill="#c8a06a"/>`;
    s += `<path d="M1400,640 L${W},640 L${W},${H} L1300,${H} C1250,1000 1300,800 1400,640Z" fill="#6a7a2a"/>`;
    for (let k = 0; k < 12; k++) s += `<line x1="${1420 + k * 32}" y1="660" x2="${1380 + k * 40}" y2="860" stroke="#8a9a3a" stroke-width="3" opacity=".6"/>`;
    // il fungo atomico all'orizzonte
    s += `<g transform="translate(1220 640)" opacity=".8"><rect x="-14" y="-110" width="28" height="110" fill="#e8b88a"/><ellipse cx="0" cy="-130" rx="70" ry="40" fill="#f2c89a"/><ellipse cx="0" cy="-150" rx="50" ry="28" fill="#ffe0b8"/><ellipse cx="0" cy="-60" rx="40" ry="10" fill="#f2c89a"/></g>`;
    // il laboratorio con la bobina che sfrigola
    s += `<g transform="translate(980 620)"><rect x="-70" y="-60" width="140" height="60" fill="#4a4a5a" stroke="#1a1a2a" stroke-width="4"/><rect x="-50" y="-44" width="24" height="18" fill="#bfff8a"/><rect x="26" y="-44" width="24" height="18" fill="#bfff8a"/><rect x="40" y="-120" width="10" height="60" fill="#8a8a9a"/><circle cx="45" cy="-126" r="14" fill="#6ab8ff"/><path d="M45,-126 l18,-14 l-6,10 l16,-8" stroke="#bfe8ff" stroke-width="3" fill="none"/></g>`;
    // la cittadina: casette con le finestre accese e la torre dell'acqua
    for (const [x, y, c] of [[70, 1030, "#d8a8a8"], [170, 1060, "#a8c8d8"], [300, 1080, "#e8d8a8"], [80, 920, "#a8d8b8"], [300, 950, "#d8b8e8"]]) s += `<g transform="translate(${x} ${y})"><rect x="-40" y="-40" width="80" height="50" fill="${c}" stroke="#2a1a1a" stroke-width="3"/><path d="M-48,-40 L0,-78 L48,-40Z" fill="#8a3a3a" stroke="#2a1a1a" stroke-width="3"/><rect x="-28" y="-28" width="16" height="16" fill="#ffe08a"/><rect x="12" y="-28" width="16" height="16" fill="#ffe08a"/><rect x="-8" y="-14" width="16" height="24" fill="#5a3a2a"/></g>`;
    s += `<g transform="translate(200 860)"><rect x="-30" y="0" width="6" height="90" fill="#8a8a9a"/><rect x="24" y="0" width="6" height="90" fill="#8a8a9a"/><ellipse cx="0" cy="-10" rx="46" ry="34" fill="#c8c8d8" stroke="#4a4a5a" stroke-width="4"/></g>`;
    // il drive-in: schermo gigante col disco volante e le macchine
    s += `<g transform="translate(420 800)"><rect x="-130" y="-120" width="260" height="140" fill="#e8e8f0" stroke="#2a2a3a" stroke-width="6"/><rect x="-6" y="20" width="12" height="60" fill="#4a4a5a"/><ellipse cx="0" cy="-50" rx="60" ry="16" fill="#8a8a9a"/><ellipse cx="0" cy="-60" rx="26" ry="16" fill="#9ad8ff"/><path d="M-20,-34 L-60,10 L60,10 L20,-34Z" fill="#bfff8a" opacity=".6"/></g>`;
    for (const [x, c] of [[330, "#ff6a8a"], [420, "#6ab8ff"], [510, "#ffd04a"]]) s += `<g transform="translate(${x} 920)"><rect x="-34" y="-14" width="68" height="20" rx="8" fill="${c}" stroke="#1a1a2a" stroke-width="3"/><path d="M-20,-14 Q0,-34 20,-14Z" fill="#9ad8ff" stroke="#1a1a2a" stroke-width="3"/><circle cx="-20" cy="8" r="7" fill="#1a1a2a"/><circle cx="20" cy="8" r="7" fill="#1a1a2a"/></g>`;
    // il deserto: cactus
    for (const [x, y, h] of [[680, 1060, 70], [840, 1120, 90], [900, 960, 60], [700, 900, 55]]) s += `<g transform="translate(${x} ${y})"><rect x="-8" y="${-h}" width="16" height="${h}" rx="8" fill="#3a7a3a"/><path d="M-8,${-h * .5} L-22,${-h * .5} L-22,${-h * .75}" stroke="#3a7a3a" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M8,${-h * .35} L22,${-h * .35} L22,${-h * .6}" stroke="#3a7a3a" stroke-width="10" fill="none" stroke-linecap="round"/></g>`;
    // il cerchio nel grano
    s += `<ellipse cx="1600" cy="720" rx="90" ry="34" fill="none" stroke="#c8d86a" stroke-width="8"/><ellipse cx="1600" cy="720" rx="50" ry="18" fill="none" stroke="#c8d86a" stroke-width="6"/><circle cx="1600" cy="720" r="8" fill="#c8d86a"/>`;
    // la base militare con il radar
    s += `<g transform="translate(1650 960)"><rect x="-110" y="-30" width="120" height="50" fill="#5a6a4a" stroke="#1a2a1a" stroke-width="4"/><path d="M-110,-30 Q-50,-70 10,-30Z" fill="#6a7a5a" stroke="#1a2a1a" stroke-width="4"/><rect x="60" y="-90" width="8" height="110" fill="#8a8a9a"/><path d="M30,-120 Q64,-70 100,-120 Q64,-100 30,-120Z" fill="#c8c8d8" stroke="#4a4a5a" stroke-width="4"/><circle cx="-80" cy="-6" r="6" fill="#ff4a4a"/></g>`;
    // dischi volanti
    const disco = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="0" cy="0" rx="44" ry="12" fill="#9a9aaa" stroke="#3a3a4a" stroke-width="3"/><ellipse cx="0" cy="-8" rx="20" ry="12" fill="#9ad8ff" stroke="#3a3a4a" stroke-width="3"/>${[-30, -10, 10, 30].map(dx => `<circle cx="${dx}" cy="3" r="3" fill="#ffe14a"/>`).join("")}</g>`;
    s += disco(620, 470, .9) + disco(1680, 380, .8) + disco(240, 560, .7);
    // la nave madre in cima, col raggio traente
    s += `<path d="M960,210 L760,440 L1160,440Z" fill="url(#raggioAl)"/>`;
    s += `<g transform="translate(1000 180)"><ellipse cx="0" cy="0" rx="190" ry="44" fill="#7a7a8a" stroke="#2a2a3a" stroke-width="5"/><ellipse cx="0" cy="-22" rx="90" ry="40" fill="#bfe8ff" stroke="#2a2a3a" stroke-width="5" opacity=".9"/><ellipse cx="0" cy="-16" rx="40" ry="20" fill="#f2b8d8"/>${Array.from({ length: 9 }, (_, k) => `<circle cx="${-150 + k * 37.5}" cy="12" r="7" fill="${k % 2 ? "#7dff5a" : "#ffe14a"}"/>`).join("")}</g>`;
    // il percorso: una scia verde radioattiva
    const via = [[110, 1160], [230, 1020], [610, 860], [1030, 1010], [1450, 850], [1360, 470], [830, 290]];
    s += `<path d="${curva(via)}" stroke="#0a1a0a" stroke-width="30" fill="none" stroke-linecap="round" opacity=".5"/><path d="${curva(via)}" stroke="#7dff5a" stroke-width="12" fill="none" stroke-linecap="round" stroke-dasharray="22 14" opacity=".95"/>`;
    return s;
  }
  function natale(r) {
    // il Polo Nord la vigilia di Natale: aurora boreale, villaggio sotto la neve, fabbrica dei giocattoli, casa del tirchio,
    // montagna di regali, grande albero, lago ghiacciato, palazzo di ghiaccio, slitta in volo e la casa di Babbo Natale
    let s = `<defs><linearGradient id="cieloNa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1030"/><stop offset=".6" stop-color="#1a2a5a"/><stop offset="1" stop-color="#3a4a7a"/></linearGradient>
      <linearGradient id="auroraNa" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3affb0" stop-opacity="0"/><stop offset=".4" stop-color="#3affb0" stop-opacity=".5"/><stop offset=".7" stop-color="#8a6aff" stop-opacity=".4"/><stop offset="1" stop-color="#8a6aff" stop-opacity="0"/></linearGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#cieloNa)"/>`;
    for (let k = 0; k < 110; k++) s += `<circle cx="${f(r() * W)}" cy="${f(r() * 600)}" r="${(.8 + r() * 1.6).toFixed(1)}" fill="#fff" opacity="${(.3 + r() * .7).toFixed(2)}"/>`;
    // aurora boreale
    s += `<path d="M0,260 C200,160 400,320 620,220 C800,140 900,260 1100,200" stroke="url(#auroraNa)" stroke-width="70" fill="none"/><path d="M0,330 C220,250 420,380 640,290 C820,220 960,320 1150,270" stroke="url(#auroraNa)" stroke-width="40" fill="none" opacity=".7"/>`;
    // colline di neve
    s += `<path d="M0,640 C200,600 400,650 600,620 C800,590 1000,650 1200,615 C1400,580 1600,640 ${W},610 L${W},${H} L0,${H}Z" fill="#e8f0fa"/>`;
    s += `<path d="M0,820 C300,780 500,850 800,800 C1100,760 1300,830 ${W},790 L${W},${H} L0,${H}Z" fill="#f4f8ff"/>`;
    // il palazzo di ghiaccio sull'orizzonte (destra)
    s += `<g transform="translate(1620 620)">${[[-90, 120], [-50, 180], [0, 240], [50, 170], [90, 110]].map(([x, h]) => `<rect x="${x - 18}" y="${-h}" width="36" height="${h}" fill="#bfe8ff" stroke="#6aa8d8" stroke-width="3" opacity=".95"/><path d="M${x - 22},${-h} L${x},${-h - 46} L${x + 22},${-h}Z" fill="#dff4ff" stroke="#6aa8d8" stroke-width="3"/>`).join("")}<rect x="-14" y="-50" width="28" height="50" fill="#6aa8d8"/></g>`;
    // il grande albero di Natale
    s += `<g transform="translate(1220 650)"><rect x="-14" y="-10" width="28" height="30" fill="#6a3a1a"/>${[0, 1, 2, 3].map(k => `<path d="M${-110 + k * 20},${-10 - k * 70} L0,${-120 - k * 70} L${110 - k * 20},${-10 - k * 70}Z" fill="#1f6a3a" stroke="#0f4a2a" stroke-width="3"/>`).join("")}<path d="M0,-345 l9,22 h23 l-18,14 l7,22 l-21,-13 l-21,13 l7,-22 l-18,-14 h23Z" fill="#ffd04a"/></g>`;
    for (let k = 0; k < 22; k++) { const y = 640 - 20 - r() * 300, w = (640 - y) / 300 * 90; s += `<circle cx="${f(1220 + (r() - .5) * (110 - w * .6) * 1.6)}" cy="${f(y)}" r="7" fill="${["#ff3a4a", "#ffd04a", "#4ab8ff", "#ff8ad8"][k % 4]}"/>`; }
    // la montagna di regali
    for (const [x, y, w, c, n] of [[930, 640, 70, "#d8283a", "#ffd04a"], [1010, 640, 60, "#2a8a4a", "#ff3a4a"], [970, 580, 56, "#4a6ad8", "#fff"], [1050, 600, 40, "#ffd04a", "#d8283a"], [900, 600, 40, "#b05ad8", "#ffd04a"]]) s += `<g transform="translate(${x} ${y})"><rect x="${-w / 2}" y="${-w}" width="${w}" height="${w}" fill="${c}" stroke="#2a1a1a" stroke-width="3"/><rect x="-5" y="${-w}" width="10" height="${w}" fill="${n}"/><rect x="${-w / 2}" y="${-w / 2 - 5}" width="${w}" height="10" fill="${n}"/></g>`;
    // il villaggio sotto la neve (in basso a sinistra)
    for (const [x, y, c] of [[70, 1030, "#c84a3a"], [180, 1070, "#3a7a5a"], [310, 1090, "#c8a03a"], [90, 920, "#8a4a8a"], [300, 960, "#3a5aa8"]]) s += `<g transform="translate(${x} ${y})"><rect x="-40" y="-40" width="80" height="50" fill="${c}" stroke="#2a1a1a" stroke-width="3"/><path d="M-50,-38 L0,-80 L50,-38Z" fill="#fff" stroke="#9ab8d8" stroke-width="3"/><rect x="-28" y="-28" width="16" height="16" fill="#ffd87a"/><rect x="12" y="-28" width="16" height="16" fill="#ffd87a"/><rect x="-8" y="-14" width="16" height="24" fill="#5a3a2a"/></g>`;
    // la fabbrica dei giocattoli
    s += `<g transform="translate(420 800)"><rect x="-120" y="-90" width="240" height="100" fill="#b03a2a" stroke="#4a1a0a" stroke-width="4"/><path d="M-130,-88 L-60,-130 L0,-88 L60,-130 L130,-88Z" fill="#fff" stroke="#9ab8d8" stroke-width="3"/><rect x="70" y="-170" width="30" height="60" fill="#8a2a1a" stroke="#4a1a0a" stroke-width="3"/>${[0, 1, 2].map(k => `<circle cx="${92 + k * 14}" cy="${-190 - k * 26}" r="${14 + k * 6}" fill="#e8eef8" opacity="${.85 - k * .2}"/>`).join("")}${[-90, -45, 0, 45].map(x => `<rect x="${x}" y="-66" width="30" height="26" fill="#ffd87a"/>`).join("")}<rect x="-20" y="-30" width="40" height="40" fill="#5a3a2a"/>${[-120, 120].map(x => `<rect x="${x - 8}" y="-90" width="16" height="100" fill="url(#bastoncino)"/>`).join("")}</g>`;
    s = s.replace("</defs>", `<pattern id="bastoncino" width="16" height="24" patternUnits="userSpaceOnUse"><rect width="16" height="24" fill="#fff"/><path d="M0,0 L16,8 L16,16 L0,8Z" fill="#d8283a"/></pattern></defs>`);
    // la casa del vecchio tirchio: storta e buia, una candela sola
    s += `<g transform="translate(760 1070) rotate(-3)"><rect x="-70" y="-90" width="140" height="110" fill="#4a4a5a" stroke="#1a1a2a" stroke-width="4"/><path d="M-82,-88 L-10,-150 L82,-88Z" fill="#3a3a4a" stroke="#1a1a2a" stroke-width="4"/><rect x="-40" y="-60" width="26" height="26" fill="#1a1a2a"/><rect x="16" y="-60" width="26" height="26" fill="#3a2a10"/><circle cx="29" cy="-47" r="6" fill="#ffd04a"/><rect x="-14" y="-20" width="28" height="40" fill="#2a1a10"/></g>`;
    // il lago ghiacciato
    s += `<ellipse cx="1620" cy="1010" rx="170" ry="60" fill="#bfe0f8" stroke="#8ac0e8" stroke-width="5"/><path d="M1520,1000 q40,-20 80,0 q40,20 80,0" stroke="#fff" stroke-width="4" fill="none" opacity=".8"/>`;
    // abeti sparsi
    for (const [x, y, k] of [[560, 700, 1], [1450, 700, .9], [1780, 760, 1.1], [40, 760, 1], [880, 940, .8], [1350, 1120, 1]]) s += `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-40,0 L0,-90 L40,0Z" fill="#1f6a3a"/><path d="M-30,-40 L0,-110 L30,-40Z" fill="#2a7a4a"/><path d="M-40,0 L0,-30 L40,0" stroke="#fff" stroke-width="6" fill="none"/></g>`;
    // la slitta con le renne in volo
    s += `<g transform="translate(1520 260)">${[0, 1, 2].map(k => `<g transform="translate(${-160 + k * 50} ${-20 - k * 6})"><ellipse cx="0" cy="0" rx="18" ry="9" fill="#8a5a2a"/><circle cx="16" cy="-8" r="6" fill="#8a5a2a"/><path d="M14,-14 l-4,-10 M20,-14 l4,-10" stroke="#5a3a1a" stroke-width="3"/><path d="M-10,8 l-4,10 M8,8 l4,10" stroke="#5a3a1a" stroke-width="3"/></g>`).join("")}<path d="M-30,0 L40,0 Q60,0 60,-20 L30,-26 L-20,-20 Q-40,-10 -30,0Z" fill="#d8283a" stroke="#4a0a10" stroke-width="3"/><path d="M-40,8 L60,8" stroke="#ffd04a" stroke-width="4"/><circle cx="10" cy="-36" r="12" fill="#d8283a"/><circle cx="10" cy="-30" r="8" fill="#fff"/></g>`;
    // la casa di Babbo Natale in cima
    s += `<g transform="translate(1040 230)"><rect x="-120" y="-60" width="240" height="120" fill="#8a3a2a" stroke="#3a1a0a" stroke-width="4"/>${[-45, -15, 15, 45].map(y => `<line x1="-120" y1="${y}" x2="120" y2="${y}" stroke="#6a2a1a" stroke-width="3"/>`).join("")}<path d="M-140,-58 L0,-140 L140,-58Z" fill="#fff" stroke="#9ab8d8" stroke-width="4"/><path d="M-130,-58 L0,-128 L130,-58Z" fill="#d8283a"/><rect x="60" y="-150" width="28" height="60" fill="#6a2a1a"/>${[0, 1, 2].map(k => `<circle cx="${80 + k * 12}" cy="${-170 - k * 22}" r="${12 + k * 5}" fill="#e8eef8" opacity="${.8 - k * .2}"/>`).join("")}<rect x="-80" y="-30" width="40" height="34" fill="#ffd87a"/><rect x="40" y="-30" width="40" height="34" fill="#ffd87a"/><rect x="-20" y="0" width="40" height="60" fill="#3a8a4a"/><circle cx="0" cy="-90" r="14" fill="#2a8a4a"/><circle cx="0" cy="-90" r="6" fill="#d8283a"/></g>`;
    // la neve che cade
    for (let k = 0; k < 140; k++) s += `<circle cx="${f(r() * W)}" cy="${f(r() * H)}" r="${(1.5 + r() * 2.5).toFixed(1)}" fill="#fff" opacity="${(.5 + r() * .5).toFixed(2)}"/>`;
    // il sentiero a bastoncino di zucchero
    const via = [[110, 1160], [230, 1020], [610, 860], [1030, 1010], [1450, 850], [1360, 470], [830, 290]];
    s += `<path d="${curva(via)}" stroke="#4a0a10" stroke-width="28" fill="none" stroke-linecap="round" opacity=".45"/><path d="${curva(via)}" stroke="#fff" stroke-width="16" fill="none" stroke-linecap="round"/><path d="${curva(via)}" stroke="#d8283a" stroke-width="16" fill="none" stroke-dasharray="16 16"/>`;
    return s;
  }
  function rickmorty(r) {
    // il multiverso: spazio profondo con strappi viola tra gli universi; ogni tappa è una bolla-universo diversa
    // (robot, mostri, garage-laboratorio, festa, vuoto) e in cima la cittadella degli scienziati su una roccia sospesa
    let s = `<defs><radialGradient id="spazioRm" cx=".5" cy=".45" r=".8"><stop offset="0" stop-color="#1a1238"/><stop offset=".7" stop-color="#0a0818"/><stop offset="1" stop-color="#040308"/></radialGradient>
      <radialGradient id="bollaRm" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#ffffff" stop-opacity=".18"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>
      <radialGradient id="bucoRm" cx=".5" cy=".5" r=".5"><stop offset=".35" stop-color="#000"/><stop offset=".55" stop-color="#ff9a3a"/><stop offset=".75" stop-color="#b06aff" stop-opacity=".6"/><stop offset="1" stop-color="#b06aff" stop-opacity="0"/></radialGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#spazioRm)"/>`;
    for (let k = 0; k < 170; k++) s += `<circle cx="${f(r() * W)}" cy="${f(r() * H)}" r="${(.6 + r() * 1.8).toFixed(1)}" fill="${r() < .15 ? "#b8ff7a" : "#fff"}" opacity="${(.3 + r() * .7).toFixed(2)}"/>`;
    // nebulose
    for (const [x, y, c] of [[300, 300, "#6a2aa8"], [1400, 900, "#1a6aa8"], [900, 650, "#2a8a6a"], [1600, 250, "#a82a6a"]]) s += `<ellipse cx="${x}" cy="${y}" rx="${260 + r() * 120}" ry="${140 + r() * 80}" fill="${c}" opacity=".18" transform="rotate(${f(r() * 60 - 30)} ${x} ${y})"/>`;
    // strappi tra gli universi (fessure viola frastagliate)
    const strappo = (x, y, h, rot) => { let p = `M${x},${y - h / 2}`; for (let k = 1; k <= 8; k++) p += ` L${f(x + (k % 2 ? 14 : -14) + (r() - .5) * 10)},${f(y - h / 2 + h * k / 8)}`; for (let k = 7; k >= 0; k--) p += ` L${f(x + (k % 2 ? 4 : -4))},${f(y - h / 2 + h * k / 8)}`;
      return `<g transform="rotate(${rot} ${x} ${y})"><path d="${p}Z" fill="#e8c8ff" stroke="#b06aff" stroke-width="6" opacity=".9"/><path d="${p}Z" fill="none" stroke="#b06aff" stroke-width="22" opacity=".25"/></g>`; };
    s += strappo(420, 640, 180, 20) + strappo(1250, 640, 200, -15) + strappo(1700, 760, 140, 10) + strappo(640, 330, 150, -30);
    // una bolla-universo con dentro una scena
    const bolla = (x, y, rr, fondo, dentro) => `<g><circle cx="${x}" cy="${y}" r="${rr + 10}" fill="none" stroke="#9ad8ff" stroke-width="3" opacity=".5"/><clipPath id="cl${x}${y}"><circle cx="${x}" cy="${y}" r="${rr}"/></clipPath>
      <g clip-path="url(#cl${x}${y})"><rect x="${x - rr}" y="${y - rr}" width="${rr * 2}" height="${rr * 2}" fill="${fondo}"/>${dentro}</g><circle cx="${x}" cy="${y}" r="${rr}" fill="url(#bollaRm)" stroke="#e8f4ff" stroke-width="4"/></g>`;
    // 1. universo dei robot: grattacieli di metallo con antenne e finestre azzurre
    let robot = ""; for (let k = 0; k < 7; k++) { const x = 110 + k * 34, h = 60 + (k * 37) % 90; robot += `<rect x="${x}" y="${1080 - h}" width="28" height="${h + 80}" fill="#5a6a7a" stroke="#2a3a4a" stroke-width="2"/><rect x="${x + 12}" y="${1080 - h - 22}" width="4" height="22" fill="#9aa"/><circle cx="${x + 14}" cy="${1080 - h - 24}" r="4" fill="#ff4a4a"/>`; for (let yy = 1090 - h; yy < 1120; yy += 16) robot += `<rect x="${x + 6}" y="${yy}" width="6" height="6" fill="#6ad8ff"/><rect x="${x + 16}" y="${yy}" width="6" height="6" fill="#6ad8ff" opacity=".5"/>`; }
    s += bolla(230, 1020, 130, "#1a2a3a", robot);
    // 2. universo dei mostri: giungla viola e palazzi schiacciati da impronte giganti
    let mostri = `<path d="M480,920 Q520,760 600,760 Q690,760 740,920Z" fill="#3a1a4a"/>`; for (let k = 0; k < 6; k++) mostri += `<path d="M${490 + k * 42},930 q10,-60 30,-80 q-6,40 8,80Z" fill="#5a2a8a"/>`;
    mostri += `<rect x="560" y="880" width="30" height="50" fill="#7a7a8a" transform="rotate(-18 575 905)"/><rect x="610" y="890" width="26" height="40" fill="#6a6a7a" transform="rotate(14 623 910)"/>`;
    for (const [x, y] of [[530, 830], [660, 860]]) mostri += `<g fill="#1a0a20"><ellipse cx="${x}" cy="${y}" rx="22" ry="30"/>${[-18, 0, 18].map(dx => `<ellipse cx="${x + dx}" cy="${y - 34}" rx="7" ry="10"/>`).join("")}</g>`;
    s += bolla(610, 860, 130, "#2a0a3a", mostri);
    // 3. il garage del laboratorio: banco da lavoro, ampolle verdi e attrezzi
    let garage = `<rect x="900" y="1040" width="260" height="120" fill="#3a3a44"/><rect x="920" y="1010" width="220" height="16" fill="#8a5a2a"/><rect x="930" y="1026" width="10" height="80" fill="#6a4a2a"/><rect x="1120" y="1026" width="10" height="80" fill="#6a4a2a"/>`;
    for (const [x, c] of [[960, "#b8ff7a"], [1000, "#6ad8ff"], [1040, "#ff8ad8"]]) garage += `<path d="M${x - 8},970 L${x - 8},990 L${x - 18},1010 L${x + 18},1010 L${x + 8},990 L${x + 8},970Z" fill="${c}" opacity=".85" stroke="#fff" stroke-width="2"/>`;
    garage += `<path d="M1080,1010 l10,-40 l14,0 l-6,40Z" fill="#c8c8d8"/><circle cx="1097" cy="962" r="6" fill="#ffd04a"/>`;
    s += bolla(1030, 1010, 130, "#1a1a22", garage);
    // 4. la festa intergalattica: palla da discoteca, raggi colorati e coriandoli
    let festa = `<circle cx="1450" cy="790" r="40" fill="#c8c8d8"/>`; for (let k = 0; k < 6; k++) festa += `<line x1="1410" y1="${770 + k * 8}" x2="1490" y2="${770 + k * 8}" stroke="#8a8a9a" stroke-width="2"/>`;
    for (const [c, a] of [["#ff4a8a", -40], ["#4ad8ff", 0], ["#ffd04a", 40], ["#b8ff7a", 80]]) festa += `<path d="M1450,800 L${f(1450 + Math.sin(a * Math.PI / 180) * 200)},960 L${f(1450 + Math.sin((a + 15) * Math.PI / 180) * 200)},960Z" fill="${c}" opacity=".35"/>`;
    for (let k = 0; k < 30; k++) festa += `<rect x="${f(1330 + r() * 240)}" y="${f(740 + r() * 230)}" width="8" height="5" fill="${["#ff4a8a", "#ffd04a", "#4ad8ff", "#b8ff7a"][k % 4]}" transform="rotate(${f(r() * 90)})" transform-origin="center"/>`;
    s += bolla(1450, 850, 130, "#2a0a2a", festa);
    // 5. il vuoto tra gli universi: un buco nero con il disco luminoso
    s += bolla(1360, 470, 120, "#000", `<ellipse cx="1360" cy="470" rx="110" ry="34" fill="url(#bucoRm)"/><circle cx="1360" cy="470" r="38" fill="#000" stroke="#ff9a3a" stroke-width="3"/>`);
    // 6. la cittadella degli scienziati su una roccia sospesa (in cima)
    s += `<g transform="translate(1000 230)"><path d="M-200,40 L200,40 L120,130 L40,170 L-60,150 L-150,110Z" fill="#4a3a5a" stroke="#2a1a3a" stroke-width="4"/>
      ${[[-150, 120], [-100, 200], [-40, 150], [20, 260], [80, 170], [140, 120]].map(([x, h]) => `<rect x="${x}" y="${40 - h}" width="44" height="${h}" fill="#c8d8e8" stroke="#5a6a8a" stroke-width="3"/><rect x="${x + 8}" y="${40 - h + 14}" width="28" height="${h - 30}" fill="#6ad8ff" opacity=".35"/><circle cx="${x + 22}" cy="${40 - h}" r="14" fill="#e8f4ff" stroke="#5a6a8a" stroke-width="3"/>`).join("")}
      <ellipse cx="0" cy="40" rx="210" ry="18" fill="none" stroke="#b8ff7a" stroke-width="3" opacity=".6"/></g>`;
    // pianetini sparsi
    for (const [x, y, rr, c] of [[1700, 150, 34, "#ff8a5a"], [140, 180, 26, "#8a6aff"], [1780, 560, 20, "#5ad8a8"], [760, 1160, 22, "#ffd04a"]]) s += `<circle cx="${x}" cy="${y}" r="${rr}" fill="${c}"/><ellipse cx="${x}" cy="${y}" rx="${rr * 1.7}" ry="${rr * .35}" fill="none" stroke="#fff" stroke-width="2" opacity=".5"/>`;
    // il percorso: una scia al neon che salta tra gli universi
    const via = [[110, 1160], [230, 1020], [610, 860], [1030, 1010], [1450, 850], [1360, 470], [830, 290]];
    s += `<path d="${curva(via)}" stroke="#0a0818" stroke-width="30" fill="none" stroke-linecap="round" opacity=".7"/><path d="${curva(via)}" stroke="#b8ff7a" stroke-width="10" fill="none" stroke-linecap="round" stroke-dasharray="4 18" opacity=".95"/>`;
    return s;
  }
  function spongebob(r) {
    // il fondale: sabbia illuminata dai riflessi del sole, alghe, coralli e bolle; ogni tappa è un pezzo della città
    // sottomarina (palestra, centro commerciale, ristorante, laboratorio sotto la cupola, nave fantasma) e in cima la scuola guida
    let s = `<defs><linearGradient id="acquaSb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3ab8e8"/><stop offset=".22" stop-color="#2a8ac8"/><stop offset=".3" stop-color="#d8c48a"/><stop offset="1" stop-color="#c8a86a"/></linearGradient>
      <radialGradient id="bollaSb" cx=".35" cy=".3" r=".7"><stop offset="0" stop-color="#ffffff" stop-opacity=".9"/><stop offset=".4" stop-color="#bfe8ff" stop-opacity=".25"/><stop offset="1" stop-color="#bfe8ff" stop-opacity=".05"/></radialGradient>
      <radialGradient id="cupolaSb" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset="1" stop-color="#9ad8ff" stop-opacity=".12"/></radialGradient>
      <radialGradient id="fantasmaSb" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#7aff9a" stop-opacity=".55"/><stop offset="1" stop-color="#7aff9a" stop-opacity="0"/></radialGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#acquaSb)"/>`;
    // raggi di sole che scendono dalla superficie
    for (let k = 0; k < 7; k++) { const x = 120 + k * 260 + r() * 80; s += `<path d="M${f(x)},0 L${f(x + 70)},0 L${f(x + 260)},${H} L${f(x + 120)},${H}Z" fill="#ffffff" opacity="${(.05 + r() * .05).toFixed(2)}"/>`; }
    // riflessi del sole sulla sabbia (reticolo ondulato)
    for (let k = 0; k < 90; k++) { const x = r() * W, y = 380 + r() * 820; s += `<path d="M${f(x)},${f(y)} q20,-12 40,0 t40,0" stroke="#fff6c8" stroke-width="3" fill="none" opacity="${(.15 + r() * .2).toFixed(2)}"/>`; }
    // sassi, conchiglie e stelle marine sparse
    for (let k = 0; k < 28; k++) { const x = r() * W, y = 400 + r() * 780; s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(10 + r() * 22)}" ry="${f(6 + r() * 10)}" fill="${["#a88a5a", "#8a7a6a", "#b89a6a"][k % 3]}" opacity=".8"/>`; }
    const stella = (x, y, rr, c) => { let p = ""; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? rr * .45 : rr; p += `${k ? "L" : "M"}${f(x + Math.cos(a) * q)},${f(y + Math.sin(a) * q)}`; } return `<path d="${p}Z" fill="${c}" stroke="#7a3a2a" stroke-width="2"/>`; };
    for (const [x, y, c] of [[380, 1150, "#ff8a5a"], [1250, 1150, "#ffb84a"], [1700, 700, "#ff6a8a"], [90, 600, "#ffa04a"], [1150, 600, "#ff7a6a"]]) s += stella(x, y, 18, c);
    for (const [x, y] of [[760, 1120], [1600, 1150], [300, 760], [1750, 980]]) s += `<path d="M${x - 16},${y + 8} Q${x},${y - 22} ${x + 16},${y + 8}Z" fill="#ffe0e8" stroke="#c88aa0" stroke-width="2"/><path d="M${x},${y + 8} L${x},${y - 12} M${x - 8},${y + 8} L${x - 5},${y - 8} M${x + 8},${y + 8} L${x + 5},${y - 8}" stroke="#c88aa0" stroke-width="1.5"/>`;
    // alghe che ondeggiano
    const alga = (x, y, h, c) => { let p = `M${x},${y}`; for (let k = 1; k <= 5; k++) p += ` Q${f(x + (k % 2 ? 18 : -18))},${f(y - h * (k - .5) / 5)} ${x},${f(y - h * k / 5)}`; return `<path d="${p}" stroke="${c}" stroke-width="9" fill="none" stroke-linecap="round"/>`; };
    for (let k = 0; k < 26; k++) { const x = r() * W, y = 420 + r() * 780; s += alga(f(x), f(y), 60 + r() * 90, ["#3a9a4a", "#2a7a3a", "#5aba5a"][k % 3]); }
    // coralli ramificati
    const corallo = (x, y, c) => `<g stroke="${c}" stroke-width="10" stroke-linecap="round" fill="none"><path d="M${x},${y} L${x},${y - 60} M${x},${y - 30} L${x - 26},${y - 66} M${x},${y - 40} L${x + 24},${y - 80} M${x - 26},${y - 66} L${x - 36},${y - 90} M${x + 24},${y - 80} L${x + 38},${y - 98}"/></g>`;
    for (const [x, y, c] of [[110, 1180, "#ff6a8a"], [470, 1180, "#ff9a5a"], [880, 1190, "#c86aff"], [1330, 1190, "#ff6a8a"], [1780, 1190, "#ffb84a"], [60, 420, "#ff9a5a"], [1760, 420, "#c86aff"], [560, 560, "#ff6a8a"]]) s += corallo(x, y, c);
    // banchi di pesci
    const pesce = (x, y, c, d) => `<g transform="translate(${x} ${y}) scale(${d} 1)"><ellipse rx="18" ry="9" fill="${c}"/><path d="M-16,0 L-30,-10 L-30,10Z" fill="${c}"/><circle cx="9" cy="-2" r="2.5" fill="#123"/></g>`;
    for (let k = 0; k < 9; k++) s += pesce(f(1450 + (k % 3) * 46 + r() * 10), f(160 + Math.floor(k / 3) * 34 + r() * 8), "#ffd04a", -1);
    for (let k = 0; k < 6; k++) s += pesce(f(160 + (k % 3) * 44), f(140 + Math.floor(k / 3) * 30), "#ff8a5a", 1);
    // colonne di bolle
    for (const [x, y] of [[420, 900], [1250, 760], [700, 450], [1650, 600], [150, 700], [1100, 300]]) for (let k = 0; k < 7; k++) { const rr = 4 + k * 1.6; s += `<circle cx="${f(x + Math.sin(k * 1.3) * 10)}" cy="${f(y - k * 34)}" r="${f(rr)}" fill="url(#bollaSb)" stroke="#e8f8ff" stroke-width="1.5" opacity=".85"/>`; }
    // 1. la palestra: casetta con il manubrio sull'insegna
    s += `<g transform="translate(230 1020)"><rect x="-80" y="-60" width="160" height="90" rx="8" fill="#5a8ab8" stroke="#2a4a6a" stroke-width="4"/><path d="M-90,-60 L0,-110 L90,-60Z" fill="#3a6a98" stroke="#2a4a6a" stroke-width="4"/>
      <rect x="-24" y="-10" width="48" height="40" fill="#2a3a5a"/><circle cx="-50" cy="-24" r="12" fill="#bfe8ff" stroke="#2a4a6a" stroke-width="3"/><circle cx="50" cy="-24" r="12" fill="#bfe8ff" stroke="#2a4a6a" stroke-width="3"/>
      <g transform="translate(0 -78)"><rect x="-26" y="-3" width="52" height="6" fill="#c8c8d8"/><rect x="-34" y="-12" width="10" height="24" rx="2" fill="#4a4a5a"/><rect x="24" y="-12" width="10" height="24" rx="2" fill="#4a4a5a"/></g></g>`;
    // 2. il centro commerciale: palazzo con tende a strisce e borse della spesa
    s += `<g transform="translate(610 860)"><rect x="-110" y="-90" width="220" height="120" rx="6" fill="#ffb8d8" stroke="#a84a7a" stroke-width="4"/>
      ${[-80, -20, 40].map(x => `<rect x="${x}" y="-60" width="40" height="40" fill="#bfe8ff" stroke="#a84a7a" stroke-width="3"/><path d="M${x - 4},-64 L${x + 44},-64 L${x + 40},-78 L${x},-78Z" fill="#ff4a8a"/><path d="M${x + 8},-64 L${x + 12},-78 M${x + 20},-64 L${x + 20},-78 M${x + 32},-64 L${x + 28},-78" stroke="#fff" stroke-width="4"/>`).join("")}
      <rect x="-20" y="-8" width="40" height="38" fill="#7a2a5a"/><path d="M80,40 l10,-24 l24,0 l10,24Z" fill="#ff8ad8" stroke="#a84a7a" stroke-width="2"/><path d="M93,16 q9,-14 18,0" stroke="#a84a7a" stroke-width="2" fill="none"/></g>`;
    // 3. il ristorante: capanna di legno con oblò e l'insegna col panino
    s += `<g transform="translate(1030 1010)"><rect x="-100" y="-70" width="200" height="100" fill="#b8844a" stroke="#6a4420" stroke-width="4"/>${[-60, -20, 20, 60].map(x => `<line x1="${x}" y1="-70" x2="${x}" y2="30" stroke="#8a5a2a" stroke-width="3"/>`).join("")}
      <path d="M-115,-70 L0,-120 L115,-70Z" fill="#8a5a2a" stroke="#6a4420" stroke-width="4"/>${[-60, 60].map(x => `<circle cx="${x}" cy="-30" r="16" fill="#bfe8ff" stroke="#e8c84a" stroke-width="5"/>`).join("")}
      <rect x="-22" y="-20" width="44" height="50" fill="#5a3418"/><g transform="translate(0 -150)"><rect x="-40" y="-26" width="80" height="52" rx="8" fill="#fff6d8" stroke="#6a4420" stroke-width="3"/>
      <path d="M-24,-2 Q0,-22 24,-2Z" fill="#e8a84a"/><rect x="-24" y="-2" width="48" height="5" fill="#5ab84a"/><rect x="-24" y="3" width="48" height="6" fill="#7a3a1a"/><path d="M-24,9 L24,9 Q24,16 0,16 Q-24,16 -24,9Z" fill="#e8a84a"/></g>
      <line x1="0" y1="-120" x2="0" y2="-124" stroke="#6a4420" stroke-width="4"/></g>`;
    // 4. il laboratorio sotto la cupola di vetro
    s += `<g transform="translate(1450 850)"><rect x="-120" y="20" width="240" height="18" fill="#7a8a9a"/><path d="M-110,20 A110,110 0 0 1 110,20Z" fill="url(#cupolaSb)" stroke="#e8f8ff" stroke-width="5"/>
      <rect x="-60" y="-20" width="50" height="40" fill="#5a6a7a"/><rect x="-54" y="-14" width="38" height="20" fill="#6ad8ff"/><path d="M20,20 L20,-6 L12,-26 L44,-26 L36,-6 L36,20Z" fill="#b8ff7a" opacity=".8" stroke="#fff" stroke-width="2"/>
      <line x1="0" y1="-90" x2="0" y2="-130" stroke="#c8c8d8" stroke-width="5"/><circle cx="0" cy="-134" r="8" fill="#ff4a4a"/></g>`;
    // 5. la nave fantasma: relitto inclinato avvolto da una luce verde
    s += `<g transform="translate(1360 470) rotate(-8)"><circle r="150" fill="url(#fantasmaSb)"/><path d="M-130,10 L130,10 L100,70 L-100,70Z" fill="#4a3a2a" stroke="#2a1a10" stroke-width="4"/>
      ${[-80, -30, 20, 70].map(x => `<circle cx="${x}" cy="38" r="8" fill="#7aff9a" opacity=".8"/>`).join("")}<line x1="-20" y1="10" x2="-20" y2="-120" stroke="#3a2a1a" stroke-width="8"/>
      <path d="M-20,-112 Q30,-90 -14,-40 Q10,-70 -20,-112Z" fill="#c8e8d0" opacity=".7"/><path d="M-20,-112 L-54,-104 L-20,-96Z" fill="#2a1a10"/><path d="M60,10 L60,-60" stroke="#3a2a1a" stroke-width="6"/>
      <path d="M60,-56 Q96,-40 64,-12" fill="#c8e8d0" opacity=".6"/></g>`;
    // 6. la scuola guida (in cima): edificio, semaforo, coni e una strada con le strisce
    s += `<g transform="translate(1000 230)"><path d="M-260,90 L260,90 L300,140 L-300,140Z" fill="#5a5a6a"/>${[-220, -120, -20, 80, 180].map(x => `<rect x="${x}" y="112" width="50" height="8" fill="#fff"/>`).join("")}
      <rect x="-110" y="-70" width="220" height="160" rx="10" fill="#e8e0c8" stroke="#6a5a4a" stroke-width="4"/><rect x="-110" y="-90" width="220" height="30" rx="8" fill="#ff5a4a" stroke="#6a5a4a" stroke-width="4"/>
      ${[-80, -20, 40].map(x => `<rect x="${x}" y="-40" width="40" height="34" fill="#bfe8ff" stroke="#6a5a4a" stroke-width="3"/>`).join("")}<rect x="-22" y="20" width="44" height="70" fill="#6a4a3a"/>
      <g transform="translate(160 0)"><rect x="-6" y="0" width="12" height="90" fill="#4a4a4a"/><rect x="-20" y="-70" width="40" height="80" rx="6" fill="#2a2a2a"/><circle cy="-50" r="10" fill="#ff3a3a"/><circle cy="-26" r="10" fill="#6a5a1a"/><circle cy="-2" r="10" fill="#1a5a2a"/></g>
      ${[-190, -150, 210].map(x => `<path d="M${x - 12},90 L${x},56 L${x + 12},90Z" fill="#ff8a2a"/><rect x="${x - 7}" y="70" width="14" height="5" fill="#fff"/>`).join("")}</g>`;
    // il percorso: una stradina di sabbia chiara tra le tappe
    const via = [[110, 1160], [230, 1020], [610, 860], [1030, 1010], [1450, 850], [1360, 470], [830, 290]];
    s += `<path d="${curva(via)}" stroke="#a8884a" stroke-width="34" fill="none" stroke-linecap="round" opacity=".5"/><path d="${curva(via)}" stroke="#fff6d8" stroke-width="10" fill="none" stroke-linecap="round" stroke-dasharray="4 18" opacity=".95"/>`;
    return s;
  }
  function winx(r) {
    // la scuola di magia tra le nuvole: cielo rosa e viola, isolette sospese, un castello di cristallo in cima; ogni tappa è un
    // angolo della scuola (giardino incantato, sala della musica, laboratorio dei congegni, castello sommerso nel lago, torre delle ombre)
    let s = `<defs><linearGradient id="cieloWx" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1a6a"/><stop offset=".45" stop-color="#b85ac8"/><stop offset="1" stop-color="#ffb8d8"/></linearGradient>
      <radialGradient id="lunaWx" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff8e8"/><stop offset=".6" stop-color="#ffe8f8" stop-opacity=".6"/><stop offset="1" stop-color="#ffe8f8" stop-opacity="0"/></radialGradient>
      <linearGradient id="cristalloWx" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8f8ff"/><stop offset=".5" stop-color="#9ad8ff"/><stop offset="1" stop-color="#c89aff"/></linearGradient>
      <linearGradient id="isolaWx" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7ad87a"/><stop offset=".25" stop-color="#4aa85a"/><stop offset=".3" stop-color="#8a6a5a"/><stop offset="1" stop-color="#4a3a4a" stop-opacity="0"/></linearGradient>
      <radialGradient id="lagoWx" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#6ad8ff"/><stop offset="1" stop-color="#2a6ab8"/></radialGradient>
      <radialGradient id="ombraWx" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#b86aff" stop-opacity=".6"/><stop offset="1" stop-color="#b86aff" stop-opacity="0"/></radialGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#cieloWx)"/><circle cx="1680" cy="160" r="150" fill="url(#lunaWx)"/><circle cx="1680" cy="160" r="60" fill="#fff8e8" opacity=".9"/>`;
    // stelline e scintille
    for (let k = 0; k < 120; k++) { const x = r() * W, y = r() * H * .7, g = 1 + r() * 2.5; s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(g)}" fill="#fff" opacity="${(.3 + r() * .6).toFixed(2)}"/>`; }
    for (let k = 0; k < 18; k++) { const x = r() * W, y = r() * H, g = 6 + r() * 8; s += `<path d="M${f(x)},${f(y - g)} L${f(x + g * .25)},${f(y - g * .25)} L${f(x + g)},${f(y)} L${f(x + g * .25)},${f(y + g * .25)} L${f(x)},${f(y + g)} L${f(x - g * .25)},${f(y + g * .25)} L${f(x - g)},${f(y)} L${f(x - g * .25)},${f(y - g * .25)}Z" fill="#fff6d0" opacity=".8"/>`; }
    // nuvole morbide
    const nuvola = (x, y, k) => `<g opacity=".85" fill="#fff0fa"><ellipse cx="${x}" cy="${y}" rx="${90 * k}" ry="${34 * k}"/><ellipse cx="${x - 50 * k}" cy="${y + 8 * k}" rx="${55 * k}" ry="${26 * k}"/><ellipse cx="${x + 55 * k}" cy="${y + 6 * k}" rx="${60 * k}" ry="${28 * k}"/><ellipse cx="${x + 10 * k}" cy="${y - 22 * k}" rx="${50 * k}" ry="${30 * k}"/></g>`;
    for (const [x, y, k] of [[200, 160, 1], [620, 420, .8], [1500, 620, 1.1], [900, 1180, 1.4], [300, 1180, 1.2], [1700, 1150, 1.3], [1150, 580, .7], [120, 640, .9]]) s += nuvola(x, y, k);
    // isolette sospese sotto ogni tappa
    const isola = (x, y, w) => `<path d="M${x - w},${y} Q${x},${y - 26} ${x + w},${y} L${x + w * .6},${y + 40} L${x + w * .2},${y + 90} L${x},${y + 130} L${x - w * .3},${y + 80} L${x - w * .7},${y + 36}Z" fill="url(#isolaWx)"/>`;
    for (const [x, y, w] of [[230, 1060, 140], [610, 900, 140], [1030, 1050, 150], [1450, 890, 150], [1360, 510, 140], [830, 330, 200]]) s += isola(x, y, w);
    // 1. il giardino incantato: fiori giganti e funghi
    s += `<g transform="translate(230 1020)">${[[-70, 0, "#ff6ac8"], [60, 6, "#ffd04a"], [0, -10, "#6ad8ff"]].map(([x, y, c]) => `<line x1="${x}" y1="${y + 30}" x2="${x}" y2="${y - 40}" stroke="#3a8a3a" stroke-width="6"/>${[0, 72, 144, 216, 288].map(a => `<ellipse cx="${x + Math.cos(a * Math.PI / 180) * 18}" cy="${y - 40 + Math.sin(a * Math.PI / 180) * 18}" rx="16" ry="10" transform="rotate(${a} ${x + Math.cos(a * Math.PI / 180) * 18} ${y - 40 + Math.sin(a * Math.PI / 180) * 18})" fill="${c}"/>`).join("")}<circle cx="${x}" cy="${y - 40}" r="10" fill="#fff6d0"/>`).join("")}
      <path d="M-120,30 Q-110,-6 -96,30Z" fill="#e8283e"/><circle cx="-112" cy="18" r="3" fill="#fff"/><path d="M100,30 Q112,0 126,30Z" fill="#e8283e"/></g>`;
    // 2. la sala della musica: palco con le tende e le note
    s += `<g transform="translate(610 860)"><rect x="-100" y="-80" width="200" height="110" rx="8" fill="#5a1a6a" stroke="#ffd04a" stroke-width="4"/><path d="M-100,-80 Q-60,-20 -100,30Z M100,-80 Q60,-20 100,30Z" fill="#d8283e"/>
      <rect x="-110" y="26" width="220" height="12" fill="#ffd04a"/><circle cx="0" cy="-30" r="22" fill="#ffe8a8" opacity=".5"/>${[[-50, -60], [40, -70], [70, -40], [-30, -95]].map(([x, y]) => `<g transform="translate(${x} ${y})"><circle r="7" fill="#fff6d0"/><line x1="6" y1="0" x2="6" y2="-24" stroke="#fff6d0" stroke-width="3"/></g>`).join("")}</g>`;
    // 3. il laboratorio dei congegni: cupola, ingranaggi e schermi
    const ingr = (x, y, rr, c) => { let p = ""; for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, q = k % 2 ? rr : rr * 1.25; p += `${k ? "L" : "M"}${f(x + Math.cos(a) * q)},${f(y + Math.sin(a) * q)}`; } return `<path d="${p}Z" fill="${c}"/><circle cx="${x}" cy="${y}" r="${rr * .4}" fill="#2a1a3a"/>`; };
    s += `<g transform="translate(1030 1010)"><rect x="-90" y="-60" width="180" height="90" rx="10" fill="#3a3a6a" stroke="#6ad8ff" stroke-width="4"/><path d="M-70,-60 A70,60 0 0 1 70,-60Z" fill="url(#cristalloWx)" opacity=".85"/>
      <rect x="-60" y="-34" width="50" height="34" fill="#0a1a3a" stroke="#6ad8ff" stroke-width="2"/><path d="M-56,-14 L-44,-26 L-32,-18 L-18,-30" stroke="#6ad8ff" stroke-width="3" fill="none"/>${ingr(40, -14, 18, "#c8c8e8")}${ingr(78, -66, 14, "#ffd04a")}</g>`;
    // 4. il castello sommerso nel lago
    s += `<g transform="translate(1450 850)"><ellipse cx="0" cy="10" rx="150" ry="50" fill="url(#lagoWx)" stroke="#e8f8ff" stroke-width="3"/>
      ${[[-50, 60], [0, 90], [50, 70]].map(([x, h]) => `<rect x="${x - 14}" y="${10 - h}" width="28" height="${h}" fill="#4a6aa8" opacity=".85"/><path d="M${x - 18},${10 - h} L${x},${-12 - h} L${x + 18},${10 - h}Z" fill="#2a3a8a"/>`).join("")}
      <path d="M-150,12 Q-75,-6 0,12 T150,12 L150,60 L-150,60Z" fill="#6ad8ff" opacity=".45"/>${[[-90, -6], [80, -10], [110, 20]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="none" stroke="#e8f8ff" stroke-width="2"/>`).join("")}</g>`;
    // 5. la torre delle ombre: guglia scura con un'aura viola
    s += `<g transform="translate(1360 470)"><circle cy="-60" r="130" fill="url(#ombraWx)"/><path d="M-50,30 L-30,-140 L0,-210 L30,-140 L50,30Z" fill="#2a1438" stroke="#b86aff" stroke-width="3"/>
      <path d="M-30,-140 L30,-140" stroke="#b86aff" stroke-width="3"/>${[[0, -170], [0, -100], [0, -40]].map(([x, y]) => `<rect x="${x - 8}" y="${y}" width="16" height="22" rx="8" fill="#b86aff"/>`).join("")}
      <path d="M-50,30 L-80,-30 L-60,-20 L-74,-60 L-46,-26Z M50,30 L80,-30 L60,-20 L74,-60 L46,-26Z" fill="#3a1a4a"/></g>`;
    // 6. il castello di cristallo in cima (il ballo finale)
    s += `<g transform="translate(830 290)"><rect x="-150" y="-40" width="300" height="70" fill="url(#cristalloWx)" opacity=".9"/>
      ${[[-130, 120, 30], [-70, 170, 34], [0, 230, 42], [70, 170, 34], [130, 120, 30]].map(([x, h, w]) => `<rect x="${x - w / 2}" y="${-40 - h}" width="${w}" height="${h}" fill="url(#cristalloWx)" stroke="#fff" stroke-width="2"/><path d="M${x - w / 2 - 6},${-40 - h} L${x},${-40 - h - w * 1.4} L${x + w / 2 + 6},${-40 - h}Z" fill="#ff8ad8" stroke="#fff" stroke-width="2"/><rect x="${x - 6}" y="${-40 - h + 20}" width="12" height="20" rx="6" fill="#fff6d0"/>`).join("")}
      <path d="M-24,30 L-24,0 A24,24 0 0 1 24,0 L24,30Z" fill="#5a2a8a"/>${[-120, 120].map(x => `<path d="M${x},-210 l6,-14 l6,14 l14,6 l-14,6 l-6,14 l-6,-14 l-14,-6Z" fill="#fff6d0" opacity=".9"/>`).join("")}</g>`;
    // il percorso: una scia di polvere di stelle tra le isole
    const via = [[110, 1160], [230, 1020], [610, 860], [1030, 1010], [1450, 850], [1360, 470], [830, 290]];
    s += `<path d="${curva(via)}" stroke="#ffe8f8" stroke-width="34" fill="none" opacity=".25" stroke-linecap="round"/><path d="${curva(via)}" stroke="#fff6d0" stroke-width="8" fill="none" stroke-linecap="round" stroke-dasharray="2 20"/>`;
    return s;
  }
  function ninjago(r) {
    // una città di mattoncini: il terreno è fatto di piastre con i bottoncini, le tappe sono il villaggio con le pagode, il palazzo,
    // la fabbrica dei robot, il tempio dei serpenti, il monastero in montagna e in cima la fortezza oscura
    let s = `<defs><linearGradient id="cieloNj" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8a85a"/><stop offset=".35" stop-color="#ffd8a0"/><stop offset=".36" stop-color="#7ac860"/><stop offset="1" stop-color="#4a9a3a"/></linearGradient>
      <radialGradient id="soleNj" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6d0"/><stop offset="1" stop-color="#ffb84a" stop-opacity="0"/></radialGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#cieloNj)"/><circle cx="1500" cy="140" r="160" fill="url(#soleNj)"/><circle cx="1500" cy="140" r="56" fill="#fff6d0"/>`;
    // montagne a gradini in fondo
    for (const [x, w, h, c] of [[200, 420, 300, "#8a7a9a"], [650, 380, 250, "#9a8aa8"], [1200, 460, 330, "#7a6a8a"], [1650, 360, 260, "#9a8aa8"]]) {
      let p = `M${x - w / 2},430`; const st = 6; for (let k = 0; k < st; k++) { const yy = 430 - h * (k + 1) / st, xl = x - w / 2 + w / 2 * (k + 1) / st; p += ` L${f(xl - 10)},${f(430 - h * k / st)} L${f(xl - 10)},${f(yy)}`; }
      for (let k = st - 1; k >= 0; k--) { const xr = x + w / 2 - w / 2 * (k + 1) / st; p += ` L${f(xr + 10)},${f(430 - h * (k + 1) / st)} L${f(xr + 10)},${f(430 - h * k / st)}`; }
      s += `<path d="${p} L${x + w / 2},430Z" fill="${c}"/><path d="M${f(x - 40)},${f(430 - h + 40)} L${x},${430 - h} L${f(x + 40)},${f(430 - h + 40)}Z" fill="#fff"/>`;
    }
    // piastre di mattoncini sul prato, con i bottoncini
    const piastra = (x, y, nx, ny, c) => { let t = `<rect x="${x}" y="${y}" width="${nx * 30}" height="${ny * 30}" rx="4" fill="${c}" stroke="rgba(0,0,0,.2)" stroke-width="2"/>`; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) t += `<circle cx="${x + 15 + i * 30}" cy="${y + 15 + j * 30}" r="9" fill="${c}" stroke="rgba(0,0,0,.22)" stroke-width="2"/><circle cx="${x + 13 + i * 30}" cy="${y + 13 + j * 30}" r="4" fill="#fff" opacity=".35"/>`; return t; };
    for (let k = 0; k < 26; k++) { const nx = 2 + Math.floor(r() * 4), ny = 1 + Math.floor(r() * 3); s += piastra(f(r() * (W - 120)), f(460 + r() * 700), nx, ny, ["#e8283e", "#3a6ad8", "#f2c14e", "#28a050", "#ffffff", "#8a4ad8"][k % 6]); }
    // ciliegi in fiore e lanterne
    const ciliegio = (x, y) => `<path d="M${x},${y} L${x},${y - 70}" stroke="#6a3a2a" stroke-width="10"/><circle cx="${x}" cy="${y - 90}" r="38" fill="#ffb8d8"/><circle cx="${x - 30}" cy="${y - 70}" r="26" fill="#ff9ac8"/><circle cx="${x + 30}" cy="${y - 72}" r="28" fill="#ffc8e0"/>`;
    for (const [x, y] of [[80, 760], [460, 1150], [1250, 1180], [1780, 760], [960, 640]]) s += ciliegio(x, y);
    // pagoda (tetti a punta in su)
    const pagoda = (x, y, piani, c) => { let t = ""; for (let k = 0; k < piani; k++) { const w = 130 - k * 22, yy = y - k * 54; t += `<rect x="${x - w / 2 + 14}" y="${yy - 40}" width="${w - 28}" height="40" fill="#f4e8d0" stroke="#6a3a2a" stroke-width="3"/><path d="M${x - w / 2 - 14},${yy - 36} Q${x},${yy - 64} ${x + w / 2 + 14},${yy - 36} L${x + w / 2 - 4},${yy - 50} Q${x},${yy - 74} ${x - w / 2 + 4},${yy - 50}Z" fill="${c}" stroke="#3a1a1a" stroke-width="3"/>`; } return t; };
    // 1. il villaggio
    s += `<g>${pagoda(200, 1060, 2, "#e8283e")}${pagoda(300, 1080, 1, "#3a6ad8")}<rect x="120" y="1060" width="200" height="12" fill="#6a3a2a"/></g>`;
    // 2. il palazzo della principessa: mura e torri con le bandiere
    s += `<g transform="translate(610 860)"><rect x="-110" y="-50" width="220" height="80" fill="#c8b8a8" stroke="#5a4a3a" stroke-width="4"/>${[-110, -66, -22, 22, 66].map(x => `<rect x="${x}" y="-64" width="22" height="16" fill="#c8b8a8" stroke="#5a4a3a" stroke-width="3"/>`).join("")}
      ${[-90, 90].map(x => `<rect x="${x - 20}" y="-120" width="40" height="150" fill="#b8a898" stroke="#5a4a3a" stroke-width="4"/><path d="M${x - 26},-120 L${x},-156 L${x + 26},-120Z" fill="#8a4ad8"/><line x1="${x}" y1="-156" x2="${x}" y2="-186" stroke="#3a2a1a" stroke-width="3"/><path d="M${x},-186 L${x + 26},-178 L${x},-170Z" fill="#f2c14e"/>`).join("")}
      <path d="M-24,30 L-24,-4 A24,24 0 0 1 24,-4 L24,30Z" fill="#5a3a2a"/></g>`;
    // 3. la fabbrica dei robot: capannone, ciminiere e un ingranaggio
    s += `<g transform="translate(1030 1010)"><rect x="-120" y="-60" width="240" height="90" fill="#7a8a9a" stroke="#3a4a5a" stroke-width="4"/><path d="M-120,-60 L-80,-90 L-80,-60 L-40,-90 L-40,-60 L0,-90 L0,-60 L40,-90 L40,-60Z" fill="#9aaaba" stroke="#3a4a5a" stroke-width="3"/>
      <rect x="70" y="-140" width="26" height="80" fill="#5a6a7a"/><circle cx="83" cy="-156" r="16" fill="#d8d8e0" opacity=".7"/><circle cx="96" cy="-180" r="12" fill="#d8d8e0" opacity=".5"/>
      <rect x="-90" y="-30" width="50" height="36" fill="#6ad8ff" opacity=".6"/><rect x="-20" y="-30" width="50" height="36" fill="#ff8ad8" opacity=".5"/>${(() => { let p = ""; for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, q = k % 2 ? 18 : 24; p += `${k ? "L" : "M"}${f(80 + Math.cos(a) * q)},${f(-10 + Math.sin(a) * q)}`; } return `<path d="${p}Z" fill="#f2c14e"/><circle cx="80" cy="-10" r="7" fill="#3a4a5a"/>`; })()}</g>`;
    // 4. il tempio dei serpenti: piramide a gradoni con una testa di serpente di pietra
    s += `<g transform="translate(1450 850)">${[0, 1, 2, 3].map(k => `<rect x="${-120 + k * 25}" y="${10 - k * 32}" width="${240 - k * 50}" height="32" fill="${k % 2 ? "#6a8a5a" : "#5a7a4a"}" stroke="#2a3a1a" stroke-width="3"/>`).join("")}
      <path d="M-30,-118 Q0,-170 30,-118 L22,-100 L-22,-100Z" fill="#4a8a3a" stroke="#1a3a1a" stroke-width="3"/><circle cx="-12" cy="-130" r="5" fill="#f2c14e"/><circle cx="12" cy="-130" r="5" fill="#f2c14e"/><path d="M-6,-108 L0,-96 L6,-108" stroke="#e8283e" stroke-width="3" fill="none"/></g>`;
    // 5. il monastero tra le montagne: scalinata e pagoda dorata
    s += `<g transform="translate(1360 470)">${[0, 1, 2, 3, 4].map(k => `<rect x="${-60 + k * 6}" y="${30 - k * 10}" width="${120 - k * 12}" height="10" fill="#c8b8a8"/>`).join("")}${pagoda(0, -16, 3, "#f2c14e")}</g>`;
    // 6. la fortezza oscura in cima
    s += `<g transform="translate(830 290)"><rect x="-140" y="-60" width="280" height="100" fill="#2a2a3a" stroke="#8a4ad8" stroke-width="4"/>${[-110, 0, 110].map((x, k) => `<rect x="${x - 26}" y="${-60 - (k === 1 ? 140 : 90)}" width="52" height="${k === 1 ? 140 : 90}" fill="#3a3a4a" stroke="#8a4ad8" stroke-width="3"/><path d="M${x - 34},${-60 - (k === 1 ? 140 : 90)} L${x},${-100 - (k === 1 ? 140 : 90)} L${x + 34},${-60 - (k === 1 ? 140 : 90)}Z" fill="#5a2a7a" stroke="#8a4ad8" stroke-width="3"/>`).join("")}
      <circle cx="0" cy="-150" r="14" fill="#b86aff"/><circle cx="0" cy="-150" r="30" fill="#b86aff" opacity=".25"/><path d="M-30,40 L-30,0 A30,30 0 0 1 30,0 L30,40Z" fill="#14141c"/></g>`;
    // il percorso: una strada di mattoncini gialli
    const via = [[110, 1160], [230, 1020], [610, 860], [1030, 1010], [1450, 850], [1360, 470], [830, 290]];
    s += `<path d="${curva(via)}" stroke="#a8781a" stroke-width="40" fill="none" stroke-linecap="round" opacity=".6"/><path d="${curva(via)}" stroke="#f2c14e" stroke-width="30" fill="none" stroke-linecap="round" stroke-dasharray="26 6"/>`;
    return s;
  }
  function minecraft(r) {
    // un mondo a cubi: tutto è fatto di quadrati (prato, terra, pietra, alberi, nuvole e perfino il sole); le tappe sono il villaggio,
    // l'ingresso della miniera, la capanna della strega, la zona di fuoco, la foresta di notte e in cima l'isola sospesa con le colonne nere
    const Q = 40;   // lato di un cubetto
    let s = `<rect width="${W}" height="${H}" fill="#7ab8ff"/><rect y="${H * .42}" width="${W}" height="${H * .58}" fill="#5aa83a"/>`;
    // cielo: sole quadrato e nuvole rettangolari
    s += `<rect x="1460" y="70" width="140" height="140" fill="#fff6a0"/><rect x="1480" y="90" width="100" height="100" fill="#ffe84a"/>`;
    for (const [x, y, n] of [[120, 120, 5], [560, 70, 4], [900, 160, 6], [1700, 280, 3], [300, 320, 3]]) for (let k = 0; k < n; k++) s += `<rect x="${x + k * Q}" y="${y}" width="${Q}" height="${Q}" fill="#ffffff" opacity=".92"/>${k > 0 && k < n - 1 ? `<rect x="${x + k * Q}" y="${y - Q}" width="${Q}" height="${Q}" fill="#ffffff" opacity=".92"/>` : ""}`;
    // il prato a quadretti (sfumature diverse) con qualche blocco di terra, pietra e fiori
    for (let x = 0; x < W; x += Q) for (let y = Math.ceil(H * .42 / Q) * Q; y < H; y += Q) { const v = r(); if (v < .2) s += `<rect x="${x}" y="${y}" width="${Q}" height="${Q}" fill="${v < .07 ? "#4a9a2a" : v < .14 ? "#6ab84a" : "#62b042"}"/>`; else if (v > .985) s += `<rect x="${x}" y="${y}" width="${Q}" height="${Q}" fill="#8a8a8a"/><rect x="${x + 6}" y="${y + 6}" width="10" height="10" fill="#6a6a6a"/>`; else if (v > .97) s += `<rect x="${x + 16}" y="${y + 10}" width="8" height="20" fill="#3a8a2a"/><rect x="${x + 12}" y="${y + 4}" width="16" height="10" fill="${["#ff4a4a", "#ffe84a", "#4ab8ff"][Math.floor(v * 1000) % 3]}"/>`; }
    // montagne a gradoni sullo sfondo
    for (const [x, h, c] of [[0, 6, "#8a8a8a"], [360, 4, "#9a9a9a"], [1200, 5, "#8a8a8a"], [1560, 7, "#7a7a7a"]]) for (let k = 0; k < h; k++) s += `<rect x="${x + k * Q}" y="${H * .42 - (h - Math.abs(k - h / 2)) * Q}" width="${Q}" height="${(h - Math.abs(k - h / 2)) * Q}" fill="${c}"/>`;
    // alberi a cubi
    const albero = (x, y) => `<rect x="${x}" y="${y - 120}" width="${Q}" height="120" fill="#6a4a2a"/><rect x="${x - Q}" y="${y - 200}" width="${Q * 3}" height="${Q * 2}" fill="#2a7a2a"/><rect x="${x}" y="${y - 240}" width="${Q}" height="${Q}" fill="#2a7a2a"/><rect x="${x - Q + 8}" y="${y - 192}" width="12" height="12" fill="#3a9a3a"/>`;
    for (const [x, y] of [[80, 760], [520, 1160], [1280, 1180], [1760, 780], [960, 680], [440, 640]]) s += albero(x, y);
    // 1. il villaggio: casette di legno con il tetto a gradini
    const casa = (x, y, c) => `<rect x="${x - 60}" y="${y - 80}" width="120" height="80" fill="${c}"/><rect x="${x - 20}" y="${y - 50}" width="40" height="50" fill="#4a3018"/><rect x="${x - 50}" y="${y - 70}" width="22" height="22" fill="#9ad8ff"/><rect x="${x + 28}" y="${y - 70}" width="22" height="22" fill="#9ad8ff"/>${[0, 1, 2].map(k => `<rect x="${x - 70 + k * 20}" y="${y - 100 - k * 20}" width="${140 - k * 40}" height="20" fill="#8a5a2a"/>`).join("")}`;
    s += `<g>${casa(200, 1060, "#c8a06a")}${casa(330, 1080, "#b8905a")}</g>`;
    // 2. l'ingresso della miniera: collina di pietra con il buco scuro, binari e minerali
    s += `<g transform="translate(610 860)">${[[-120, -80, 240, 110], [-80, -120, 160, 40]].map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#8a8a8a"/>`).join("")}<rect x="-40" y="-60" width="80" height="90" fill="#1a1a1a"/>
      <rect x="-44" y="-64" width="88" height="10" fill="#6a4a2a"/><rect x="-44" y="-64" width="10" height="94" fill="#6a4a2a"/><rect x="34" y="-64" width="10" height="94" fill="#6a4a2a"/>
      ${[[-100, -60, "#4ae8e8"], [70, -40, "#ffd84a"], [-90, -10, "#ff4a4a"], [80, -100, "#4ae8e8"]].map(([x, y, c]) => `<rect x="${x}" y="${y}" width="20" height="20" fill="#7a7a7a"/><rect x="${x + 4}" y="${y + 4}" width="8" height="8" fill="${c}"/><rect x="${x + 10}" y="${y + 10}" width="6" height="6" fill="${c}"/>`).join("")}
      <rect x="-20" y="30" width="40" height="6" fill="#6a6a6a"/><rect x="-20" y="44" width="40" height="6" fill="#6a6a6a"/></g>`;
    // 3. la capanna della strega: palafitta scura con il pentolone verde
    s += `<g transform="translate(1030 1010)"><rect x="-80" y="-90" width="160" height="80" fill="#4a3a4a"/><rect x="-90" y="-110" width="180" height="20" fill="#2a1a2a"/>${[-70, 50].map(x => `<rect x="${x}" y="-10" width="20" height="40" fill="#3a2a1a"/>`).join("")}
      <rect x="-20" y="-70" width="40" height="40" fill="#5adc5a" opacity=".8"/><rect x="40" y="-80" width="24" height="24" fill="#c86aff"/><rect x="-60" y="-140" width="20" height="30" fill="#4a3a4a"/><rect x="-60" y="-160" width="20" height="20" fill="#c8c8c8" opacity=".6"/></g>`;
    // 4. la zona di fuoco: rocce rosse, lava a quadretti e funghi
    s += `<g transform="translate(1450 850)">${Array.from({ length: 7 }, (_, i) => Array.from({ length: 3 }, (_, j) => `<rect x="${-140 + i * Q}" y="${-40 + j * Q}" width="${Q}" height="${Q}" fill="${(i + j) % 3 ? "#8a1a1a" : "#ff6a1a"}"/>`).join("")).join("")}
      <rect x="-40" y="-40" width="80" height="${Q}" fill="#ffb84a"/><rect x="-20" y="-40" width="40" height="${Q}" fill="#fff06a"/>${[[-130, -80], [90, -90]].map(([x, y]) => `<rect x="${x}" y="${y + 10}" width="12" height="30" fill="#e8d8c8"/><rect x="${x - 14}" y="${y}" width="40" height="16" fill="#e8283e"/>`).join("")}</g>`;
    // 5. la foresta di notte: alberi scuri, occhi che brillano
    s += `<g transform="translate(1360 470)"><rect x="-150" y="-120" width="300" height="160" fill="#1a2a3a" opacity=".55"/>${[-120, -40, 40, 110].map(x => `<rect x="${x}" y="-60" width="24" height="100" fill="#3a2a1a"/><rect x="${x - 30}" y="-140" width="84" height="84" fill="#1a4a2a"/>`).join("")}
      ${[[-80, -20], [70, -40], [10, 0]].map(([x, y]) => `<rect x="${x}" y="${y}" width="8" height="8" fill="#ff4a4a"/><rect x="${x + 16}" y="${y}" width="8" height="8" fill="#ff4a4a"/>`).join("")}</g>`;
    // 6. l'isola sospesa in cima: blocchi chiari, colonne nere e un cielo viola intorno
    s += `<g transform="translate(830 290)"><rect x="-240" y="-210" width="480" height="260" fill="#2a1a4a" opacity=".55"/>${[-180, -90, 80, 170].map((x, k) => `<rect x="${x}" y="${-180 + (k % 2) * 40}" width="36" height="${190 - (k % 2) * 40}" fill="#1a1020"/><rect x="${x + 8}" y="${-200 + (k % 2) * 40}" width="20" height="20" fill="#c86aff"/>`).join("")}
      ${Array.from({ length: 9 }, (_, i) => `<rect x="${-180 + i * Q}" y="10" width="${Q}" height="${Q}" fill="#e8e0b0"/>`).join("")}${Array.from({ length: 5 }, (_, i) => `<rect x="${-100 + i * Q}" y="50" width="${Q}" height="${Q}" fill="#d8d0a0"/>`).join("")}
      <rect x="-20" y="-60" width="40" height="70" fill="#1a1020"/><rect x="-60" y="-90" width="120" height="34" fill="#1a1020"/><rect x="-50" y="-84" width="10" height="10" fill="#c86aff"/><rect x="40" y="-84" width="10" height="10" fill="#c86aff"/></g>`;
    // il percorso: un sentiero di ghiaia a quadretti
    const via = [[110, 1160], [230, 1020], [610, 860], [1030, 1010], [1450, 850], [1360, 470], [830, 290]];
    s += `<path d="${curva(via)}" stroke="#a89a7a" stroke-width="40" fill="none" stroke-linecap="square"/><path d="${curva(via)}" stroke="#c8b89a" stroke-width="24" fill="none" stroke-linecap="square" stroke-dasharray="20 20"/>`;
    return s;
  }
  function cars(r) {
  // Il deserto delle corse: il Borgo dei Motori, la Route 66, le montagne e il circuito della Coppa d'Oro
  let s = `<defs>
    <linearGradient id="cieloCars" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f28b52"/>
      <stop offset=".55" stop-color="#f7bd78"/>
      <stop offset="1" stop-color="#f5d69b"/>
    </linearGradient>
    <linearGradient id="desertoCars" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#d98b4c"/>
      <stop offset="1" stop-color="#8f472d"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#cieloCars)"/>`;

  // Sole del deserto
  s += `<circle cx="1450" cy="210" r="110" fill="#ffe49a" opacity=".9"/>
        <circle cx="1450" cy="210" r="155" fill="#ffe49a" opacity=".18"/>`;

  // Montagne rocciose sullo sfondo
  s += `<path d="M0,610 L180,390 L330,470 L520,250 L720,510 L900,340 L1100,520 L1320,300 L1510,470 L1700,320 L1800,410 L1800,850 L0,850Z" fill="#a95136"/>
        <path d="M0,680 L260,490 L430,570 L650,390 L850,620 L1080,440 L1280,610 L1510,430 L1800,620 L1800,950 L0,950Z" fill="#c66b40"/>`;

  // Prateria e terreno desertico
  s += `<rect y="680" width="${W}" height="520" fill="url(#desertoCars)"/>`;
  s += `<path d="M0,850 Q350,760 650,900 T1250,850 T1800,900 L1800,1200 L0,1200Z" fill="#c47a43"/>`;

  // Nuvole
  for (const [x, y, sc] of [[250,180,1],[700,130,.8],[1100,260,.7],[1700,180,.9]]) {
    s += `<g transform="translate(${x} ${y}) scale(${sc})" fill="#fff0d6" opacity=".7">
      <ellipse cx="0" cy="0" rx="70" ry="22"/>
      <ellipse cx="-35" cy="-12" rx="35" ry="25"/>
      <ellipse cx="25" cy="-18" rx="42" ry="30"/>
    </g>`;
  }

  // Rocce e dettagli del deserto
  for (let i=0;i<45;i++) {
    const x=r()*W, y=750+r()*430;
    s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(8+r()*20)}" ry="${f(4+r()*9)}" fill="${["#8b4935","#a65c3b","#d3945b"][i%3]}" opacity=".8"/>`;
  }

  // Cactus
  const cactus = (x, y, sc) => `<g transform="translate(${x} ${y}) scale(${sc})" fill="#477447">
    <rect x="-12" y="-100" width="24" height="100" rx="10"/>
    <path d="M-12,-55 H-40 V-90 H-28 V-65 H-12Z"/>
    <path d="M12,-35 H38 V-75 H26 V-45 H12Z"/>
    <path d="M-40,-90 V-55 M26,-75 V-45" stroke="#477447" stroke-width="12" fill="none"/>
  </g>`;
  for (const [x,y,sc] of [[100,1080,1.1],[400,980,.8],[900,1120,1],[1500,1080,1.2],[1740,850,.8]]) {
    s += cactus(x,y,sc);
  }

  // Il Borgo dei Motori: casette e negozi lungo la strada
  const edificio = (x,y,w,h,col) => `<g>
    <rect x="${x}" y="${y-h}" width="${w}" height="${h}" fill="${col}" stroke="#693b2c" stroke-width="5"/>
    <path d="M${x-12},${y-h} L${x+w/2},${y-h-45} L${x+w+12},${y-h}Z" fill="#a33c2c"/>
    <rect x="${x+w*.15}" y="${y-h*.65}" width="${w*.22}" height="${h*.25}" fill="#9ed7df"/>
    <rect x="${x+w*.62}" y="${y-h*.65}" width="${w*.22}" height="${h*.25}" fill="#9ed7df"/>
    <rect x="${x+w*.42}" y="${y-45}" width="${w*.18}" height="45" fill="#5a3327"/>
  </g>`;

  s += edificio(100,1050,150,115,"#e8c28c");
  s += edificio(270,1060,125,90,"#d7a16d");
  s += edificio(440,1040,170,130,"#e0b47c");

  // Insegna del Borgo dei Motori
  s += `<g transform="translate(300 790)">
    <rect x="-5" y="0" width="10" height="130" fill="#5b3528"/>
    <path d="M-115,-60 L0,-92 L115,-60 L115,18 L-115,18Z" fill="#d53b2e" stroke="#fff0c8" stroke-width="7"/>
    <text x="0" y="-24" text-anchor="middle" font-size="26" font-weight="700" font-family="Barlow Semi Condensed, Arial, sans-serif" fill="#fff0c8">BORGO DEI</text>
    <text x="0" y="8" text-anchor="middle" font-size="28" font-weight="700" font-family="Barlow Semi Condensed, Arial, sans-serif" fill="#fff0c8">MOTORI</text>
  </g>`;

  // Officina e garage
  s += `<g transform="translate(760 1000)">
    <rect x="-110" y="-130" width="220" height="130" fill="#c5a16d" stroke="#653d2b" stroke-width="6"/>
    <path d="M-130,-130 L0,-205 L130,-130Z" fill="#a83c2e"/>
    <rect x="-65" y="-95" width="130" height="95" fill="#343a40"/>
    <rect x="-48" y="-80" width="96" height="80" fill="#65717a"/>
    <rect x="-100" y="-120" width="200" height="12" fill="#f3d16b"/>
    <text x="0" y="-145" text-anchor="middle" font-size="26" font-weight="700" font-family="Barlow Semi Condensed, Arial, sans-serif" fill="#fff4d0">GARAGE</text>
  </g>`;

  // Route 66: strada che attraversa il deserto
  const via = [[110,1160],[180,1030],[500,850],[850,980],[1200,780],[1500,650],[1050,250]];
  s += `<path d="${curva(via)}" stroke="#473a34" stroke-width="100" fill="none" stroke-linecap="round"/>
        <path d="${curva(via)}" stroke="#d6c6a5" stroke-width="88" fill="none" stroke-linecap="round"/>
        <path d="${curva(via)}" stroke="#fff0c8" stroke-width="5" fill="none" stroke-dasharray="35 35"/>`;

  // Cartello Route 66
  s += `<g transform="translate(1080 1060)">
    <rect x="-5" y="0" width="10" height="110" fill="#5a4030"/>
    <path d="M-65,-72 H65 V-2 H-65Z" fill="#f3e5c4" stroke="#292929" stroke-width="5"/>
    <text x="0" y="-12" text-anchor="middle" font-size="32" font-weight="700" font-family="Barlow Semi Condensed, Arial, sans-serif" fill="#222">66</text>
    <text x="0" y="-50" text-anchor="middle" font-size="15" font-weight="700" font-family="Barlow Semi Condensed, Arial, sans-serif" fill="#222">ROUTE</text>
  </g>`;

  // Circuito della Coppa d'Oro
  s += `<g transform="translate(1500 650)">
    <ellipse cx="0" cy="0" rx="180" ry="90" fill="none" stroke="#333" stroke-width="32"/>
    <ellipse cx="0" cy="0" rx="180" ry="90" fill="none" stroke="#f2e5c9" stroke-width="5" stroke-dasharray="18 15"/>
    <rect x="-3" y="-150" width="6" height="110" fill="#333"/>
    ${Array.from({ length: 12 }, (_, i) => `<rect x="${3 + (i % 4) * 14}" y="${-150 + Math.floor(i / 4) * 14}" width="14" height="14" fill="${(i + Math.floor(i / 4)) % 2 ? "#222" : "#fff"}"/>`).join("")}
  </g>`;

  // Tribuna dei campioni
  s += `<g transform="translate(980 570)">
    <rect x="-150" y="-60" width="300" height="100" fill="#5d4034"/>
    ${Array.from({length:10},(_,i)=>`<rect x="${-135+i*29}" y="-45" width="20" height="25" fill="${i%2?"#f5d36b":"#e9e1d0"}"/>`).join("")}
    <rect x="-160" y="-75" width="320" height="18" fill="#d53b32"/>
    <text x="0" y="-85" text-anchor="middle" font-size="26" font-weight="700" font-family="Barlow Semi Condensed, Arial, sans-serif" fill="#fff0c8">COPPA D'ORO</text>
  </g>`;

  // Striscione a scacchi sopra la tribuna
  s += `<g transform="translate(830 418)">${Array.from({ length: 22 }, (_, i) => `<rect x="${(i % 11) * 28}" y="${Math.floor(i / 11) * 14}" width="28" height="14" fill="${(i + Math.floor(i / 11)) % 2 ? "#222" : "#fff"}"/>`).join("")}</g>`;

    return s;
  }
  function moda(r) {
    // la città della moda, di notte e sotto la pioggia: grattacieli, boutique, cartelloni al neon e la passerella illuminata in cima
    let s = `<defs><linearGradient id="cieloModa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c0a18"/><stop offset=".55" stop-color="#2a1a3a"/><stop offset="1" stop-color="#5a3448"/></linearGradient>
      <linearGradient id="stradaModa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22202a"/><stop offset="1" stop-color="#101018"/></linearGradient>
      <radialGradient id="faroModa" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#fff3d0" stop-opacity=".55"/><stop offset="1" stop-color="#fff3d0" stop-opacity="0"/></radialGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#cieloModa)"/>`;
    // luna velata e stelle tra le nuvole
    s += `<circle cx="300" cy="150" r="70" fill="#f4e6c8" opacity=".35"/><circle cx="300" cy="150" r="120" fill="#f4e6c8" opacity=".08"/>`;
    for (let i = 0; i < 40; i++) s += `<circle cx="${f(r() * W)}" cy="${f(r() * 330)}" r="${f(.8 + r() * 1.6)}" fill="#fff" opacity="${f(.2 + r() * .5)}"/>`;
    // montagne innevate a destra (lo chalet)
    s += `<path d="M1380,560 L1520,300 L1600,400 L1680,240 L1800,420 L1800,620 L1380,620Z" fill="#3a3a52"/>
      <path d="M1520,300 L1560,370 L1540,360 L1510,390 L1490,350Z M1680,240 L1720,310 L1700,300 L1670,330 L1650,290Z" fill="#e8eef8"/>`;
    s += `<g transform="translate(1640 470)"><rect x="-60" y="-50" width="120" height="60" fill="#6a4a32"/><path d="M-78,-50 L0,-104 L78,-50Z" fill="#e8eef8"/>
      <rect x="-44" y="-36" width="24" height="20" fill="#ffd27a"/><rect x="20" y="-36" width="24" height="20" fill="#ffd27a"/></g>`;
    // skyline: grattacieli con le finestre accese
    let x = 0;
    while (x < W) {
      const w = 60 + r() * 90, h = 260 + r() * 360, y0 = 760 - h;
      if (!(x > 1360 && x < 1760)) {
        s += `<rect x="${f(x)}" y="${f(y0)}" width="${f(w)}" height="${f(h)}" fill="${["#181628", "#1e1a30", "#15131f"][Math.floor(r() * 3)]}"/>`;
        for (let yy = y0 + 18; yy < 740; yy += 26) for (let xx = x + 10; xx < x + w - 12; xx += 18) if (r() < .38) s += `<rect x="${f(xx)}" y="${f(yy)}" width="8" height="12" fill="${r() < .8 ? "#ffd98a" : "#9fd8ff"}" opacity="${f(.45 + r() * .5)}"/>`;
      }
      x += w + 4 + r() * 18;
    }
    // la Tour Eiffel a sinistra, illuminata
    s += `<g transform="translate(260 760)" fill="none" stroke="#d8b25a" stroke-width="5" opacity=".9">
      <path d="M-90,0 Q-40,-150 -12,-330 L-4,-430 M90,0 Q40,-150 12,-330 L4,-430 M-55,-110 H55 M-28,-230 H28 M-60,-112 Q0,-60 60,-112"/></g>
      <circle cx="260" cy="320" r="6" fill="#fff3c8"/>`;
    // il Colosseo nella nebbia
    s += `<g transform="translate(700 560)"><path d="M-140,0 V-110 Q0,-150 140,-110 V0Z" fill="#5a4a46"/>
      ${Array.from({ length: 7 }, (_, i) => `<path d="M${-120 + i * 36},-10 v-30 a12,14 0 0 1 24,0 v30Z M${-120 + i * 36},-60 v-26 a12,14 0 0 1 24,0 v26Z" fill="#2a2030"/>`).join("")}
      <ellipse cx="0" cy="-20" rx="190" ry="40" fill="#c8c0d8" opacity=".18"/></g>`;
    // cartelloni al neon
    const neon = (cx, cy, w, h, col, testo) => `<g transform="translate(${cx} ${cy})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="8" fill="#0d0b14" stroke="${col}" stroke-width="5"/>
      <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="8" fill="none" stroke="${col}" stroke-width="14" opacity=".25"/>
      <text y="${h * .16}" text-anchor="middle" font-size="${h * .42}" font-weight="700" font-family="Barlow Semi Condensed, Arial, sans-serif" fill="${col}">${testo}</text></g>`;
    s += neon(1110, 520, 220, 80, "#ff4fa8", "SFILATA") + neon(420, 560, 170, 64, "#4fd8ff", "NEW DROP") + neon(1300, 330, 150, 60, "#ffd04a", "VIP");
    // strada bagnata in basso
    s += `<rect y="760" width="${W}" height="440" fill="url(#stradaModa)"/>`;
    for (let i = 0; i < 70; i++) s += `<rect x="${f(r() * W)}" y="${f(780 + r() * 400)}" width="${f(20 + r() * 80)}" height="3" fill="${["#ffd98a", "#ff4fa8", "#4fd8ff"][i % 3]}" opacity="${f(.08 + r() * .18)}"/>`;
    // boutique con le tende a strisce
    const boutique = (bx, by, w, col) => `<g><rect x="${bx}" y="${by - 120}" width="${w}" height="120" fill="#2a2434"/>
      <rect x="${bx + 12}" y="${by - 90}" width="${w - 24}" height="70" fill="#ffe8b8" opacity=".85"/>
      ${Array.from({ length: Math.floor(w / 20) }, (_, i) => `<path d="M${bx + i * 20},${by - 120} h20 l-4,30 h-12Z" fill="${i % 2 ? col : "#f4ece0"}"/>`).join("")}
      <path d="M${bx + w * .3},${by - 70} l10,-14 l10,14 v34 h-20Z M${bx + w * .62},${by - 72} a10,10 0 1 1 1,0 v36 h-2Z" fill="#3a2a30" opacity=".7"/></g>`;
    s += boutique(40, 1000, 180, "#c8283a") + boutique(240, 1010, 160, "#1a1a1a") + boutique(1360, 1000, 170, "#d8b25a");
    // container del porto in basso a destra
    for (let i = 0; i < 6; i++) s += `<rect x="${1480 + (i % 3) * 92}" y="${1050 - Math.floor(i / 3) * 44}" width="88" height="40" fill="${["#c8503a", "#3a6a8a", "#6a8a3a"][i % 3]}" stroke="#101018" stroke-width="3"/>`;
    // muro con i graffiti e la fila per il drop
    s += `<g transform="translate(830 1080)"><rect x="-150" y="-90" width="300" height="90" fill="#7a3a3a"/>
      <path d="M-130,-30 q30,-50 60,0 t60,0 t60,0 t60,0" stroke="#4fd8ff" stroke-width="10" fill="none"/><path d="M-120,-62 h80 M20,-62 h90" stroke="#ff4fa8" stroke-width="9"/>
      ${Array.from({ length: 9 }, (_, i) => `<circle cx="${-130 + i * 32}" cy="22" r="9" fill="#d8c8b8"/><rect x="${-138 + i * 32}" y="31" width="16" height="22" rx="5" fill="${["#c8283a", "#1a1a1a", "#f4ece0"][i % 3]}"/>`).join("")}</g>`;
    // atelier: manichino e macchina da cucire
    s += `<g transform="translate(560 830)"><rect x="-110" y="-110" width="220" height="110" fill="#3a2e36"/><path d="M-124,-110 L0,-170 L124,-110Z" fill="#5a3448"/>
      <path d="M-40,-20 v-50 q0,-26 20,-26 q20,0 20,26 v50Z" fill="#e8d8c0"/><path d="M-20,-20 v18" stroke="#e8d8c0" stroke-width="5"/>
      <path d="M30,-30 h56 v-28 h-14 v14 h-28 Z" fill="#c8c8d8"/></g>`;
    // backstage: specchi con le lampadine
    s += `<g transform="translate(1260 900)">${[-80, 0, 80].map(dx => `<rect x="${dx - 30}" y="-70" width="60" height="70" rx="6" fill="#9fb8d8" opacity=".6" stroke="#2a2434" stroke-width="5"/>` + Array.from({ length: 5 }, (_, i) => `<circle cx="${dx - 30 + i * 15}" cy="-76" r="5" fill="#fff3c8"/>`).join("")).join("")}</g>`;
    // la strada della passerella che sale fino alla sfilata
    const via = [[80, 1120], [210, 1020], [560, 860], [930, 1000], [1260, 820], [1500, 560], [1000, 300]];
    s += `<path d="${curva(via)}" stroke="#0d0b14" stroke-width="96" fill="none" stroke-linecap="round"/>
      <path d="${curva(via)}" stroke="#3a3040" stroke-width="82" fill="none" stroke-linecap="round"/>
      <path d="${curva(via)}" stroke="#c8283a" stroke-width="30" fill="none" stroke-linecap="round" opacity=".85"/>`;
    // la passerella finale con i fari e la prima fila
    s += `<g transform="translate(1000 300)"><path d="M-260,-260 L-40,40 L40,40 L260,-260Z" fill="url(#faroModa)"/>
      <rect x="-48" y="-150" width="96" height="190" fill="#f4ece0"/><rect x="-48" y="-150" width="96" height="190" fill="none" stroke="#d8b25a" stroke-width="6"/>
      ${Array.from({ length: 6 }, (_, i) => `<circle cx="${-120 + i * 48}" cy="-190" r="10" fill="#fff3c8"/><circle cx="${-120 + i * 48}" cy="-190" r="22" fill="#fff3c8" opacity=".2"/>`).join("")}
      ${Array.from({ length: 8 }, (_, i) => `<rect x="${i < 4 ? -150 + i * 22 : 70 + (i - 4) * 22}" y="-40" width="16" height="16" rx="3" fill="#c8283a"/>`).join("")}</g>`;
    // flash dei fotografi intorno alla passerella
    for (let i = 0; i < 14; i++) { const fx = 760 + r() * 480, fy = 200 + r() * 240; s += `<circle cx="${f(fx)}" cy="${f(fy)}" r="${f(4 + r() * 6)}" fill="#ffffff" opacity="${f(.4 + r() * .5)}"/>`; }
    // pioggia
    for (let i = 0; i < 160; i++) { const rx = r() * W, ry = r() * H; s += `<path d="M${f(rx)},${f(ry)} l-8,26" stroke="#c8d8ff" stroke-width="1.6" opacity="${f(.12 + r() * .22)}"/>`; }
    return s;
  }
  function sakura(r) {
    // la valle dei kami: luna rossa, Fuji, ciliegi in fiore, torii, pagoda, dojo, lago dell'Orochi, vetta del tengu e santuario
    let s = `<defs><linearGradient id="cieloJp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#140a1e"/><stop offset=".6" stop-color="#4a1a3a"/><stop offset="1" stop-color="#b24a5a"/></linearGradient>
      <radialGradient id="lunaJp"><stop offset="0" stop-color="#ff5a4a"/><stop offset=".7" stop-color="#c81e2a"/><stop offset="1" stop-color="#c81e2a" stop-opacity="0"/></radialGradient>
      <radialGradient id="laccaJp"><stop offset="0" stop-color="#ffd0e0" stop-opacity=".8"/><stop offset="1" stop-color="#ff7aa0" stop-opacity="0"/></radialGradient>
      <linearGradient id="lagoJp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3a6a"/><stop offset="1" stop-color="#121a34"/></linearGradient></defs>
      <rect width="${W}" height="${H}" fill="#3a4a2a"/><rect width="${W}" height="380" fill="url(#cieloJp)"/>`;
    // stelle e luna di sangue
    for (let k = 0; k < 60; k++) s += `<circle cx="${f(r() * W)}" cy="${f(r() * 250)}" r="${(1 + r() * 1.6).toFixed(1)}" fill="#ffe8f0" opacity="${(.3 + r() * .6).toFixed(2)}"/>`;
    s += `<circle cx="960" cy="150" r="150" fill="url(#lunaJp)" opacity=".55"/><circle cx="960" cy="150" r="78" fill="#d8283a"/><circle cx="938" cy="130" r="14" fill="#b81e2e" opacity=".6"/><circle cx="985" cy="172" r="10" fill="#b81e2e" opacity=".5"/>`;
    // monte Fuji e colline
    s += `<path d="M1180,390 L1480,150 Q1500,136 1520,150 L1820,390Z" fill="#3a2a4a"/><path d="M1420,198 L1480,150 Q1500,136 1520,150 L1580,198 L1550,190 L1530,206 L1500,188 L1470,208 L1450,190Z" fill="#f4eef4"/>`;
    s += `<path d="M-20,390 Q200,250 420,330 Q620,240 820,340 L820,390Z" fill="#2a1e36"/>`;
    s += `<rect y="380" width="${W}" height="820" fill="#3a4a2a"/>`;
    // prato con petali
    for (let k = 0; k < 160; k++) { const x = r() * W, y = 400 + r() * 790; s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="4" ry="2.4" fill="${["#ffb8cc", "#ff8aaa", "#ffe0ea"][k % 3]}" opacity=".7" transform="rotate(${f(r() * 180)} ${f(x)} ${f(y)})"/>`; }
    // sentiero di pietra tra le tappe
    const via = [[140, 1080], [240, 1000], [620, 860], [1020, 980], [1480, 760], [1150, 540], [640, 300]];
    s += `<path d="${curva(via)}" stroke="#8a7a6a" stroke-width="46" fill="none" stroke-linecap="round"/><path d="${curva(via)}" stroke="#a8988a" stroke-width="30" stroke-dasharray="26 14" fill="none"/>`;
    // il lago dell'Orochi con il drago a otto teste
    s += `<path d="${blob(1150, 470, 230, 110, r)}" fill="url(#lagoJp)" stroke="#1a2444" stroke-width="6"/>`;
    for (let k = 0; k < 8; k++) { const x = 1040 + k * 30, h = 70 + (k % 3) * 25; s += `<path d="M${x},${500} q${-20 + (k % 2) * 40},${-h / 2} ${f(-10 + r() * 20)},${-h}" stroke="#3a6a4a" stroke-width="13" fill="none" stroke-linecap="round"/><circle cx="${f(x - 5 + r() * 10)}" cy="${500 - h}" r="10" fill="#4a7a5a"/><circle cx="${f(x - 2)}" cy="${502 - h}" r="2.5" fill="#ff3a2a"/>`; }
    for (let k = 0; k < 5; k++) s += `<ellipse cx="${f(990 + r() * 320)}" cy="${f(430 + r() * 90)}" rx="${f(20 + r() * 30)}" ry="3" fill="#7a9ad8" opacity=".4"/>`;
    // la vetta del tengu (montagna a destra) con le ali nere in cima
    s += `<path d="M1360,880 L1560,560 L1620,600 L1700,520 L1830,880Z" fill="#4a3a3a"/><path d="M1560,560 L1620,600 L1700,520 L1730,580 L1650,620 L1600,640Z" fill="#6a5a5a"/>`;
    s += `<g transform="translate(1690 500)"><path d="M0,0 q-50,-30 -90,-10 q40,0 60,20Z M0,0 q50,-30 90,-10 q-40,0 -60,20Z" fill="#141018"/><circle cx="0" cy="4" r="9" fill="#c8302a"/></g>`;
    // ciliegi in fiore
    for (const [x, y, sc] of [[380, 720, 1.1], [520, 600, .9], [300, 560, .8], [780, 760, 1], [700, 1120, .9], [1300, 1100, 1.1], [1560, 980, .9], [130, 820, .8], [960, 860, .7], [1100, 700, .8], [460, 420, .7], [820, 420, .7]]) {
      s += `<g transform="translate(${x} ${y}) scale(${sc})"><path d="M0,0 v-70 M0,-50 l-30,-30 M0,-60 l26,-28" stroke="#3a2420" stroke-width="10" stroke-linecap="round"/>`;
      for (let k = 0; k < 9; k++) s += `<circle cx="${f(-60 + r() * 120)}" cy="${f(-130 + r() * 70)}" r="${f(22 + r() * 18)}" fill="${["#ffb8cc", "#ff9ab8", "#ffd2df"][k % 3]}" opacity=".92"/>`;
      s += `</g>`;
    }
    // torii del villaggio
    const torii = (x, y, sc) => `<g transform="translate(${x} ${y}) scale(${sc})"><rect x="-50" y="-90" width="12" height="90" fill="#d8283a"/><rect x="38" y="-90" width="12" height="90" fill="#d8283a"/><path d="M-72,-98 Q0,-112 72,-98 L68,-88 Q0,-100 -68,-88Z" fill="#1a1012"/><rect x="-62" y="-86" width="124" height="10" fill="#d8283a"/><rect x="-6" y="-86" width="12" height="18" fill="#d8283a"/></g>`;
    s += torii(240, 1060, 1.3) + torii(620, 330, 1.1) + torii(900, 700, .8);
    // pagoda
    s += `<g transform="translate(180 520)">`;
    for (let k = 0; k < 5; k++) { const w = 120 - k * 18, y = -k * 46; s += `<rect x="${-w / 2 + 12}" y="${y - 34}" width="${w - 24}" height="34" fill="#5a1a1e"/><path d="M${-w / 2 - 14},${y - 30} Q0,${y - 52} ${w / 2 + 14},${y - 30} L${w / 2 - 6},${y - 40} Q0,${y - 58} ${-w / 2 + 6},${y - 40}Z" fill="#1a1012"/>`; if (r() < .6) s += `<rect x="-6" y="${y - 26}" width="12" height="14" fill="#ffc870" opacity=".9"/>`; }
    s += `<path d="M0,-260 v-50" stroke="#c8a24a" stroke-width="5"/></g>`;
    // dojo del clan
    s += `<g transform="translate(1020 1060)"><rect x="-140" y="-70" width="280" height="80" fill="#e8dcc4" stroke="#3a2420" stroke-width="5"/>`;
    for (let k = -3; k <= 3; k++) s += `<path d="M${k * 40},-70 v80" stroke="#5a3a2a" stroke-width="4"/>`;
    s += `<path d="M-180,-66 Q0,-130 180,-66 L160,-86 Q0,-150 -160,-86Z" fill="#1a1012"/><rect x="-24" y="-40" width="48" height="50" fill="#3a2420"/><circle cx="0" cy="-110" r="12" fill="#d8283a"/></g>`;
    // santuario della luna rossa (in alto)
    s += `<g transform="translate(640 250)"><rect x="-120" y="-60" width="240" height="70" fill="#c81e2a" stroke="#1a1012" stroke-width="5"/><path d="M-170,-56 Q0,-128 170,-56 L150,-76 Q0,-150 -150,-76Z" fill="#1a1012"/><path d="M-110,-110 Q0,-150 110,-110 L100,-118 Q0,-160 -100,-118Z" fill="#1a1012"/>`;
    for (let k = -2; k <= 2; k++) s += `<rect x="${k * 44 - 8}" y="-46" width="16" height="40" fill="#ffd890" opacity=".85"/>`;
    s += `</g><circle cx="640" cy="220" r="160" fill="url(#laccaJp)" opacity=".35"/>`;
    // lanterne di pietra lungo il sentiero
    for (const [x, y] of [[330, 960], [520, 900], [760, 900], [900, 1010], [1260, 880], [1380, 680], [900, 420]]) s += `<g transform="translate(${x} ${y})"><rect x="-8" y="-20" width="16" height="22" fill="#8a8a8a"/><rect x="-16" y="-38" width="32" height="18" fill="#9a9a9a"/><rect x="-8" y="-34" width="16" height="10" fill="#ffc870"/><path d="M-20,-38 L0,-52 L20,-38Z" fill="#7a7a7a"/></g>`;
    // ponte rosso sul ruscello
    s += `<path d="${curva([[820, 1200], [880, 900], [960, 640], [1000, 560]])}" stroke="#4a6ab0" stroke-width="40" fill="none" opacity=".8"/>`;
    s += `<path d="M850,650 Q900,600 950,650" stroke="#d8283a" stroke-width="12" fill="none"/><path d="M850,650 h100" stroke="#d8283a" stroke-width="6"/>`;
    // onsen fumante
    s += `<path d="${blob(1660, 1060, 110, 50, r)}" fill="#7ab8d8" stroke="#6a6a6a" stroke-width="8"/>`;
    for (let k = 0; k < 4; k++) s += `<path d="M${1610 + k * 30},1030 q-10,-25 0,-50 q10,-25 0,-50" stroke="#ffffff" stroke-width="5" fill="none" opacity=".45"/>`;
    // petali che volano
    for (let k = 0; k < 70; k++) { const x = r() * W, y = r() * H; s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="6" ry="3.5" fill="#ffc8d8" opacity=".75" transform="rotate(${f(r() * 180)} ${f(x)} ${f(y)})"/>`; }
    return s;
  }
  function rovine(r) {
    // la zona rossa: città in rovina al tramonto, recinzione di quarantena, ospedale, orda, torre radio, laboratorio e rifugio
    let s = `<defs><linearGradient id="cieloRosso" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0a14"/><stop offset=".55" stop-color="#8a2a14"/><stop offset="1" stop-color="#e0702e"/></linearGradient>
      <radialGradient id="fuocoAp"><stop offset="0" stop-color="#ffb040" stop-opacity=".9"/><stop offset="1" stop-color="#ff4a10" stop-opacity="0"/></radialGradient>
      <radialGradient id="tossico"><stop offset="0" stop-color="#9aff3a" stop-opacity=".8"/><stop offset="1" stop-color="#3a8a10" stop-opacity="0"/></radialGradient></defs>
      <rect width="${W}" height="${H}" fill="#3a3430"/><rect width="${W}" height="380" fill="url(#cieloRosso)"/>`;
    // skyline in rovina
    for (let x = -20; x < W; x += 60 + r() * 50) {
      const w = 50 + r() * 70, h = 90 + r() * 200, top = 380 - h;
      let d = `M${f(x)},380 V${f(top + 20)}`;
      for (let k = 0; k < 4; k++) d += ` L${f(x + w * (k + .5) / 4)},${f(top + r() * 40)}`;
      d += ` L${f(x + w)},${f(top + 10 + r() * 30)} V380Z`;
      s += `<path d="${d}" fill="#1c1418"/>`;
      for (let k = 0; k < 6; k++) if (r() < .25) s += `<rect x="${f(x + 8 + r() * (w - 20))}" y="${f(top + 40 + r() * (h - 60))}" width="8" height="10" fill="#ff9a40" opacity=".7"/>`;
    }
    // fumo all'orizzonte
    for (const [x, y] of [[300, 260], [980, 220], [1500, 280]]) for (let k = 0; k < 6; k++) s += `<circle cx="${f(x + k * 30 + r() * 20)}" cy="${f(y - k * 45)}" r="${f(30 + k * 14)}" fill="#2a2024" opacity="${(.55 - k * .07).toFixed(2)}"/>`;
    s += `<rect y="372" width="${W}" height="16" fill="#5a2a1a" opacity=".6"/>`;
    // asfalto crepato e strade
    for (let k = 0; k < 70; k++) { const x = r() * W, y = 400 + r() * 790; s += `<path d="M${f(x)},${f(y)} l${f(-20 + r() * 40)},${f(10 + r() * 20)} l${f(-20 + r() * 40)},${f(10 + r() * 20)}" stroke="#1e1a18" stroke-width="3" fill="none" opacity=".7"/>`; }
    const strada = [[-40, 1040], [500, 930], [1000, 1040], [1440, 900], [1840, 960]];
    s += `<path d="${curva(strada)}" stroke="#2a2624" stroke-width="140" fill="none"/><path d="${curva(strada)}" stroke="#c8b030" stroke-width="5" stroke-dasharray="40 50" fill="none" opacity=".45"/>`;
    s += `<path d="${curva([[1240, 1220], [1300, 860], [1265, 540]])}" stroke="#2a2624" stroke-width="90" fill="none"/>`;
    // macerie
    for (let k = 0; k < 40; k++) { const x = r() * W, y = 420 + r() * 760, w = 10 + r() * 30; s += `<path d="M${f(x)},${f(y)} l${f(w)},${f(-w * .4)} l${f(w * .6)},${f(w * .5)} Z" fill="${["#5a524c", "#4a423c", "#6a5a4a"][k % 3]}"/>`; }
    // pozze tossiche
    for (const [x, y, rx] of [[880, 640, 90], [1600, 1100, 60], [360, 1140, 50]]) s += `<path d="${blob(x, y, rx, rx * .45, r)}" fill="#5aa020"/><ellipse cx="${x}" cy="${y}" rx="${rx * 1.6}" ry="${rx * .9}" fill="url(#tossico)" opacity=".5"/>`;
    // recinzione di quarantena con cartelli
    s += `<path d="M40,1200 L60,820 L420,760" stroke="#8a8a90" stroke-width="5" fill="none"/>`;
    for (let k = 0; k <= 12; k++) { const t = k / 12, [x, y] = t < .5 ? [40 + 40 * t, 1200 - 760 * t] : [60 + 720 * (t - .5), 820 - 120 * (t - .5)]; s += `<rect x="${f(x - 3)}" y="${f(y - 60)}" width="6" height="60" fill="#6a6a70"/>`; }
    for (let k = 0; k < 6; k++) s += `<path d="M${50 + k * 4},${1180 - k * 70} l${30},${-6}" stroke="#a8a8b0" stroke-width="2"/>`;
    for (const [x, y] of [[70, 960], [240, 780]]) s += `<g transform="translate(${x} ${y})"><path d="M0,-34 L30,18 H-30Z" fill="#f2c42a" stroke="#1a1a1a" stroke-width="4"/><text y="12" text-anchor="middle" font-size="26" font-weight="900" fill="#1a1a1a">☣</text></g>`;
    // l'ospedale abbandonato
    s += `<rect x="470" y="700" width="270" height="160" fill="#c8c0b4" stroke="#3a3430" stroke-width="5"/><path d="M470,700 l40,-30 l60,22 l70,-26 l60,20 l40,14" fill="#c8c0b4" stroke="#3a3430" stroke-width="5"/>`;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) s += `<rect x="${490 + i * 64}" y="${720 + j * 55}" width="36" height="32" fill="${r() < .3 ? "#ff9a40" : "#2a2224"}"/>`;
    s += `<rect x="585" y="805" width="40" height="55" fill="#1a1416"/><path d="M605,668 v40 M585,688 h40" stroke="#d82a2a" stroke-width="12"/>`;
    // ambulanza ribaltata
    s += `<g transform="translate(800 860) rotate(-14)"><rect x="-60" y="-34" width="120" height="56" rx="8" fill="#e8e0d4" stroke="#3a3430" stroke-width="4"/><path d="M-20,-6 h24 M-8,-18 v24" stroke="#d82a2a" stroke-width="7"/><circle cx="-34" cy="24" r="12" fill="#1a1a1a"/><circle cx="34" cy="24" r="12" fill="#1a1a1a"/></g>`;
    // auto bruciate e fuochi
    for (const [x, y, a] of [[300, 1000, 8], [1180, 1080, -10], [1650, 980, 15], [860, 470, -6]]) s += `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-48" y="-22" width="96" height="36" rx="10" fill="#3a2a24"/><rect x="-28" y="-40" width="56" height="22" rx="6" fill="#2a1e1a"/><circle cx="-28" cy="14" r="11" fill="#141010"/><circle cx="28" cy="14" r="11" fill="#141010"/></g><circle cx="${x}" cy="${y - 30}" r="60" fill="url(#fuocoAp)"/>`;
    // l'orda di infetti
    for (let k = 0; k < 46; k++) {
      const x = 860 + r() * 300, y = 930 + r() * 140, sc = .7 + (y - 930) / 300;
      s += `<g transform="translate(${f(x)} ${f(y)}) scale(${sc.toFixed(2)})"><circle cx="0" cy="-34" r="7" fill="#4a5a3a"/><path d="M-6,-26 h12 l2,24 h-16Z" fill="#2a2a26"/><path d="M-6,-20 l-12,${f(-4 + r() * 8)} M6,-20 l12,${f(-4 + r() * 8)} M-4,-2 v14 M4,-2 v14" stroke="#2a2a26" stroke-width="4"/></g>`;
    }
    // la torre radio (traliccio)
    s += `<path d="M1460,860 L1520,420 L1580,860" stroke="#7a7a84" stroke-width="7" fill="none"/>`;
    for (let k = 0; k < 9; k++) { const y1 = 860 - k * 49, y2 = y1 - 49, w1 = 60 - k * 6.7, w2 = 60 - (k + 1) * 6.7; s += `<path d="M${f(1520 - w1)},${f(y1)} L${f(1520 + w2)},${f(y2)} M${f(1520 + w1)},${f(y1)} L${f(1520 - w2)},${f(y2)}" stroke="#6a6a74" stroke-width="3"/>`; }
    s += `<circle cx="1520" cy="414" r="9" fill="#ff3a2a"/><circle cx="1520" cy="414" r="30" fill="#ff3a2a" opacity=".25"/>`;
    for (const rr of [50, 80, 110]) s += `<path d="M${1520 - rr * .7},${414 - rr * .7} a${rr},${rr} 0 0 1 ${rr * 1.4},0" stroke="#ff9a7a" stroke-width="3" fill="none" opacity=".4"/>`;
    // il laboratorio (bunker col simbolo del rischio biologico)
    s += `<rect x="1150" y="400" width="230" height="120" fill="#4a5048" stroke="#1e221e" stroke-width="6"/><rect x="1140" y="390" width="250" height="20" fill="#3a403a"/><circle cx="1265" cy="460" r="36" fill="#f2c42a" stroke="#1a1a1a" stroke-width="4"/><text x="1265" y="476" text-anchor="middle" font-size="46" fill="#1a1a1a">☣</text>`;
    s += `<ellipse cx="1265" cy="530" rx="160" ry="30" fill="url(#tossico)" opacity=".6"/>`;
    // l'ultimo rifugio sul palazzo con l'eliporto e l'elicottero
    s += `<rect x="500" y="240" width="250" height="150" fill="#2a2426" stroke="#120e10" stroke-width="5"/><rect x="480" y="226" width="290" height="20" fill="#3a3234"/>`;
    for (let i = 0; i < 5; i++) s += `<rect x="${512 + i * 48}" y="272" width="26" height="30" fill="#ffb060" opacity=".8"/>`;
    for (let i = 0; i < 8; i++) s += `<rect x="${482 + i * 36}" y="214" width="20" height="14" fill="#6a5a4a"/>`;
    s += `<ellipse cx="760" cy="210" rx="56" ry="18" fill="none" stroke="#e8e0d4" stroke-width="4"/><text x="760" y="218" text-anchor="middle" font-size="22" font-weight="900" fill="#e8e0d4">H</text>`;
    s += `<g transform="translate(770 160)"><ellipse cx="0" cy="0" rx="42" ry="18" fill="#3a4a3a"/><path d="M36,-4 l60,-8 v10 l-60,8Z" fill="#3a4a3a"/><path d="M-80,-24 H80" stroke="#c8c8c8" stroke-width="4"/><path d="M0,-18 v-6" stroke="#2a2a2a" stroke-width="5"/><path d="M-26,-4 a18,12 0 0 1 30,-4" fill="#9ad8ff" opacity=".7"/></g>`;
    // fuochi sparsi
    for (const [x, y] of [[1020, 760], [180, 640], [1700, 700], [700, 1130]]) s += `<circle cx="${x}" cy="${y}" r="70" fill="url(#fuocoAp)"/><path d="M${x - 12},${y + 10} q12,-50 24,0 q-12,-20 -24,0" fill="#ffd060"/>`;
    // corvi
    for (const [x, y] of [[420, 90], [470, 120], [1300, 70], [1340, 100]]) s += `<path d="M${x - 18},${y} q9,-10 18,0 q9,-10 18,0" stroke="#0a0608" stroke-width="5" fill="none"/>`;
    return s;
  }
  function mondo(r) {
    // il giro del mondo: un planisfero con i continenti, le rotte degli aerei e qualche monumento
    const P = (lon, lat) => [f((lon + 180) * 5), f((80 - lat) * 8)];
    let s = `<defs><linearGradient id="mareMondo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d5a8a"/><stop offset="1" stop-color="#123c66"/></linearGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#mareMondo)"/>`;
    // meridiani e paralleli
    for (let lon = -150; lon <= 180; lon += 30) s += `<path d="M${P(lon, 80)[0]},0 V${H}" stroke="#ffffff" stroke-width="1" opacity=".08"/>`;
    for (let lat = 60; lat >= -60; lat -= 30) s += `<path d="M0,${P(0, lat)[1]} H${W}" stroke="#ffffff" stroke-width="1" opacity=".08"/>`;
    for (let k = 0; k < 40; k++) s += `<path d="M${f(r() * W)},${f(r() * H)} q12,-6 24,0" stroke="#9fd8ff" stroke-width="2" fill="none" opacity=".25"/>`;
    // continenti (contorni semplificati in longitudine e latitudine)
    const terre = [
      [[-165, 68], [-140, 70], [-100, 72], [-80, 66], [-60, 55], [-75, 45], [-80, 30], [-97, 25], [-105, 20], [-90, 15], [-80, 8], [-105, 25], [-117, 33], [-125, 45], [-135, 58], [-160, 60]],   // Nord America
      [[-80, 10], [-60, 8], [-35, -5], [-38, -15], [-48, -26], [-58, -35], [-68, -52], [-74, -45], [-72, -20], [-80, -5]],   // Sud America
      [[-10, 36], [-9, 44], [-2, 48], [-5, 52], [-3, 58], [5, 62], [20, 70], [40, 68], [45, 55], [30, 45], [28, 40], [20, 38], [12, 44], [15, 38], [5, 43]],   // Europa
      [[-17, 15], [-10, 30], [-5, 36], [10, 37], [32, 31], [43, 12], [51, 11], [40, -15], [30, -34], [18, -34], [12, -15], [9, 4], [-8, 5]],   // Africa
      [[40, 68], [70, 75], [110, 77], [140, 72], [170, 66], [160, 58], [140, 50], [130, 35], [120, 22], [106, 10], [100, 15], [92, 22], [80, 8], [72, 20], [57, 25], [48, 30], [36, 36], [30, 45], [45, 55]],   // Asia
      [[114, -22], [122, -18], [131, -12], [142, -11], [153, -25], [150, -37], [140, -38], [130, -32], [115, -34]],   // Australia
      [[-6, 50], [2, 51], [0, 54], [-3, 58], [-6, 57], [-5, 52]],   // Gran Bretagna
      [[130, 31], [136, 34], [141, 38], [142, 43], [140, 41], [135, 35]],   // Giappone
    ];
    for (const t of terre) {
      const pts = t.map(([a, b]) => P(a, b));
      s += `<path d="${curva(pts.concat([pts[0]]))}Z" fill="#3f8f5a" stroke="#2a6a40" stroke-width="4"/>`;
      s += `<path d="${curva(pts.concat([pts[0]]))}Z" fill="none" stroke="#d8c890" stroke-width="10" opacity=".25"/>`;
    }
    // un po' di deserto, ghiaccio e foreste sopra i continenti
    for (const [lon, lat, c, rx, ry] of [[15, 22, "#d8b878", 120, 50], [45, 25, "#d8b878", 60, 30], [-60, -8, "#2e7a42", 90, 60], [100, 60, "#e8f0f0", 200, 35], [-100, 62, "#e8f0f0", 150, 30], [133, -25, "#c89a5a", 80, 40]]) {
      const [x, y] = P(lon, lat); s += `<path d="${blob(x, y, rx, ry, r, 16, .2)}" fill="${c}" opacity=".55"/>`;
    }
    // rotte degli aerei (tratteggiate) tra gli scali
    const scali = [[0, 51.5], [-43, -23], [31, 30], [140, 36], [-4, 57], [-77, 39]];
    for (let k = 0; k < scali.length - 1; k++) {
      const [a, b] = [P(...scali[k]), P(...scali[k + 1])], mx = (a[0] + b[0]) / 2, my = Math.min(a[1], b[1]) - 120;
      s += `<path d="M${a[0]},${a[1]} Q${mx},${my} ${b[0]},${b[1]}" stroke="#ffffff" stroke-width="4" stroke-dasharray="14 12" fill="none" opacity=".55"/>`;
    }
    // aeroplanini e nuvole
    for (const [lon, lat, rot] of [[-20, 10, 120], [80, 50, 80], [-110, 50, -20]]) { const [x, y] = P(lon, lat); s += `<text x="${x}" y="${y}" font-size="44" fill="#ffffff" transform="rotate(${rot} ${x} ${y})" text-anchor="middle">✈</text>`; }
    for (let k = 0; k < 12; k++) s += `<ellipse cx="${f(r() * W)}" cy="${f(r() * H)}" rx="${f(50 + r() * 60)}" ry="${f(14 + r() * 10)}" fill="#ffffff" opacity=".18"/>`;
    // rosa dei venti
    s += `<g transform="translate(1660 1060)"><circle r="70" fill="#0d2c4a" stroke="#d8c890" stroke-width="4"/><path d="M0,-62 L12,0 L0,62 L-12,0Z M-62,0 L0,-12 L62,0 L0,12Z" fill="#d8c890"/><text y="-74" text-anchor="middle" font-size="26" fill="#d8c890">N</text></g>`;
    return s;
  }
  const TERRENI = [citta, isola, metropoli, olimpo, castello, porto, deserto, lunapark, vulcano, inferi, lavoro, springfield, barbacasa, galassia, elementi, notte, futuro, tavolo, mondo, farwest, rovine, sakura, circo, inutili, colori, arte, pirati, folklore, sogni, norrena, arcade, commedia, alieni, natale, rickmorty, spongebob, winx, ninjago, minecraft, cars, moda, specchi, treno, torre, dimensione];

  const cache = {};
  function svg(k) {
    if (cache[k]) return cache[k];
    const r = rng(1000 + k * 77), nodi = NODI[k];
    let s = `<svg class="mondo-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs><filter id="bagliore" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="6"/></filter><filter id="sfoca" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="40"/></filter></defs>`;
    s += TERRENI[k](r);
    for (const [x, y, sim, nome] of LUOGHI[k]) {
      s += `<g class="luogo"><circle cx="${x}" cy="${y}" r="22" fill="rgba(13,10,12,.75)" stroke="#f4ece8" stroke-width="2"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-size="20" fill="#f4ece8">${sim}</text>
        <text x="${x}" y="${y + 46}" text-anchor="middle" font-size="18" font-weight="700" fill="#f4ece8" stroke="#0d0a0c" stroke-width="5" paint-order="stroke" font-family="Barlow Semi Condensed, Arial Narrow, sans-serif">${nome}</text></g>`;
    }
    s += `<path d="${curva(nodi)}" class="sentiero" fill="none"/>`;
    s += `</svg>`;
    return (cache[k] = s);
  }

  // ---------------- Nebbia ----------------
  // buchi: [{x, y, r}] zone scoperte. Disegna la nebbia e "buca" le zone scoperte.
  function nebbia(canvas, k, buchi) {
    const g = canvas.getContext("2d");
    canvas.width = W / 2; canvas.height = H / 2;   // a metà risoluzione: la nebbia è morbida comunque
    g.setTransform(.5, 0, 0, .5, 0, 0);
    const r = rng(500 + k * 31);
    // colore di base e colore delle nuvole per ogni capitolo
    const NEBBIE = [["#2b2433", "214,196,232"], ["#9fb4c8", "255,255,255"], ["#363e4e", "200,214,236"], ["#c9d4de", "255,255,255"], ["#1c2638", "205,220,245"],
      ["#162230", "180,210,235"], ["#c9a86a", "255,240,210"], ["#22102e", "240,180,255"], ["#2a1410", "255,190,150"], ["#1e0608", "255,120,110"], ["#b8c4cc", "255,255,255"],
      ["#4a6a8a", "255,250,220"], ["#6a4a6a", "255,220,240"], ["#070a1c", "180,200,255"], ["#1c2a34", "200,255,235"], ["#100c1c", "200,190,240"], ["#0a0818", "170,220,255"], ["#2a1a0e", "255,230,180"], ["#123c66", "230,245,255"], ["#3a1c10", "255,214,170"], ["#1c0c08", "255,170,130"], ["#1a0a1e", "255,200,220"], ["#12082a", "220,190,255"], ["#d98aa8", "255,240,245"], ["#3a2a7a", "255,220,250"], ["#2a2630", "240,225,200"], ["#0e2a3c", "200,235,250"], ["#0c1410", "190,230,200"], ["#120e2a", "210,200,255"], ["#0e1a24", "220,235,255"], ["#1a0a34", "255,190,235"], ["#3a1a14", "255,225,170"], ["#0a1428", "190,255,160"], ["#1a2a5a", "255,255,255"], ["#0a0818", "200,255,150"], ["#0e3a5a", "200,240,255"], ["#3a1a6a", "255,220,250"], ["#4a2a1a", "255,230,200"], ["#1a3a1a", "220,255,220"], ["#3b2115", "255,190,120"],
      ["#14101e", "230,210,180"], ["#160a26", "220,190,255"], ["#2a3240", "200,225,255"], ["#1a1206", "255,225,150"], ["#24123c", "214,170,255"]];
    const [base, nuv] = NEBBIE[k] || NEBBIE[0];
    g.fillStyle = base; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 220; i++) {
      const x = r() * W, y = r() * H, rr = 70 + r() * 170, a = .10 + r() * .16;
      const gr = g.createRadialGradient(x, y, 0, x, y, rr);
      gr.addColorStop(0, `rgba(${nuv},${a.toFixed(2)})`); gr.addColorStop(1, `rgba(${nuv},0)`);
      g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
    for (let i = 0; i < 60; i++) {   // ombre tra le nuvole, per dare volume
      const x = r() * W, y = r() * H, rr = 80 + r() * 160;
      const gr = g.createRadialGradient(x, y, 0, x, y, rr);
      gr.addColorStop(0, "rgba(0,0,0,.12)"); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
    g.globalCompositeOperation = "destination-out";
    for (const b of buchi) {
      if (b.r <= 0) continue;
      const gr = g.createRadialGradient(b.x, b.y, b.r * .45, b.x, b.y, b.r);
      gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(b.x, b.y, b.r, 0, Math.PI * 2); g.fill();
    }
    g.globalCompositeOperation = "source-over";
  }

  return { W, H, NODI, svg, nebbia, curva };
})();
