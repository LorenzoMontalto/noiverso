/* I volti di Noidoku: disegni originali, stile adesivo a fumetto. Ogni volto sta in 100 x 100 */
(function () {
  const K = "#1b1014", W = 3.4;
  const f = (d, c, w = W, k = K) => `<path d="${d}" fill="${c}" stroke="${k}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const o = (d, c) => `<path d="${d}" fill="${c}"/>`;                                   // ombra o luce, senza contorno
  const l = (d, w = 3, k = K) => `<path d="${d}" fill="none" stroke="${k}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const c = (x, y, r, q, w = 0) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${q}"${w ? ` stroke="${K}" stroke-width="${w}"` : ""}/>`;
  const TESTA = "M29 45 Q28 21 50 21 Q72 21 71 45 L69 60 Q65 74 50 81 Q35 74 31 60 Z", MEZZA = "M58 22 Q71 25 71 45 L69 60 Q65 74 50 81 Q61 66 60 50 Q60 34 58 22 Z";
  const spalle = (q, s) => f("M6 101 Q8 80 32 75 L50 82 L68 75 Q92 80 94 101 Z", q) + o("M68 77 Q90 81 92 100 L70 100 Z", s);
  const collo = (p, s) => f("M40 66 L40 84 Q50 92 60 84 L60 66 Z", p) + o("M41 74 Q50 84 59 72 L59 82 Q50 90 41 82 Z", s);
  const testa = (p, s) => f("M29 46 Q22 44 23 52 Q24 60 31 60 Z M71 46 Q78 44 77 52 Q76 60 69 60 Z", p) + f(TESTA, p) + o(MEZZA, s);
  const occhi = (q, y = 50, a = 0, bianco = "#fff") => [-1, 1].map(s => { const x = 50 + s * 10; return `<path d="M${x - 7} ${y + (s < 0 ? -1 : 1) * a} Q${x} ${y - 6} ${x + 7} ${y + (s < 0 ? 1 : -1) * a} Q${x} ${y + 5.5} ${x - 7} ${y + (s < 0 ? -1 : 1) * a} Z" fill="${bianco}"/>` + c(x - s * .8, y, 3.1, q) + c(x - s * .8, y, 1.4, K); }).join("");
  const ciglia = (y, a, w = 4.6, k = K) => l(`M${31} ${y - a} L45 ${y + a} M69 ${y - a} L55 ${y + a}`, w, k);
  const naso = (s, y = 57) => l(`M51 ${y - 6} Q55 ${y + 3} 49 ${y + 3.5}`, 2.4, s);

  const V = {
    pelado: { nome: "El Pelado", vista: "1 7 98 98", colore: "#d3b595", d: () =>
      spalle("#8c2d26", "#661d1c") + collo("#dfa379", "#b9784f") + testa("#eab58a", "#cf9168") +
      o("M35 34 Q40 24 52 25 Q42 28 38 38 Z", "#ffe0c2") + ciglia(41, 2.6, 6) + occhi("#5a3a22", 49, 1.6) + naso("#9a5f3d") +
      f("M31 57 Q34 63 41 61 Q50 57 59 61 Q66 63 69 57 L67 65 Q62 77 50 83 Q38 77 33 65 Z", "#2a1a17") + l("M43 67.5 Q50 65 57 67.5", 3.2, "#c9805f") +
      f("M14 101 Q18 80 36 74 L43 88 L36 101 Z M86 101 Q82 80 64 74 L57 88 L64 101 Z", "#f0dcb6") + l("M22 92 l4 -4 M27 98 l4 -4 M78 92 l-4 -4 M73 98 l-4 -4", 2.4, "#bfa277") +
      l("M40 86 Q50 100 60 86", 4.6, K) + l("M40 86 Q50 100 60 86", 2.6, "#ffcf4a") },
    tigre: { nome: "El Tigre", colore: "#ff9a3d", d: () =>
      spalle("#e8731c", "#b9500d") + f("M22 30 Q17 10 25 8 Q35 10 40 20 Z M78 30 Q83 10 75 8 Q65 10 60 20 Z", "#f5862a") + o("M26 24 Q24 14 27 13 Q33 15 35 21 Z M74 24 Q76 14 73 13 Q67 15 65 21 Z", "#ffd9ae") +
      f("M17 58 Q12 14 50 13 Q88 14 83 58 Q82 78 64 84 L36 84 Q18 78 17 58 Z", "#f5862a") + o("M66 16 Q87 24 83 58 Q82 78 64 84 L60 84 Q78 60 66 16 Z", "#c9590f") +
      f("M32 48 Q31 32 50 32 Q69 32 68 48 L66 60 Q62 73 50 78 Q38 73 34 60 Z", "#c98a5e") + o("M58 33 Q69 35 68 48 L66 60 Q62 73 50 78 Q59 64 59 50 Z", "#a56a43") +
      l("M50 14 L50 26 M39 16 L42 26 M61 16 L58 26 M18 44 L28 47 M18 57 L28 57 M22 70 L31 67 M82 44 L72 47 M82 57 L72 57 M78 70 L69 67", 4.4) +
      ciglia(43, 2.8, 4.4) + occhi("#e08a00", 50, 2, "#ffe98a") + naso("#7d4a2b", 58) + l("M42 67 Q50 64 58 67", 3) + f("M43.5 66.6 L45.5 71 L47.4 66 Z M56.5 66.6 L54.5 71 L52.6 66 Z", "#fff", 1.4) },
    reina: { nome: "La Reina", colore: "#ffd447", d: () =>
      f("M25 40 Q14 70 18 100 L82 100 Q86 70 75 40 Q70 20 50 20 Q30 20 25 40 Z", "#3a2230") + o("M74 40 Q86 70 82 100 L66 100 Q76 70 68 34 Z", "#25141f") +
      collo("#e9b594", "#c98b69") + f("M12 101 Q18 86 38 83 Q50 96 62 83 Q82 86 88 101 Z", "#c2182f") + testa("#f3c6a5", "#dba07c") +
      f("M28 46 Q28 26 44 26 Q42 38 28 46 Z M72 46 Q74 26 46 25 Q54 40 72 46 Z", "#3a2230") + l("M32 43 Q38 39 44 42 M68 43 Q62 39 56 42", 3.2) +
      occhi("#7a4a12", 50, .6) + l("M31.5 48.5 Q40 42.5 47.5 49 M68.500 48.5 Q60 42.5 52.5 49", 3.4) + naso("#b07452") +
      `<path d="M42 68 Q46 64.500 50 66.5 Q54 64.500 58 68 Q50 75 42 68 Z" fill="#c2182f" stroke="${K}" stroke-width="1.6"/>` + c(27, 66, 3.6, "#ffd447", 2) + c(73, 66, 3.6, "#ffd447", 2) +
      f("M27 27 L22 5 L36 15 L50 1 L64 15 L78 5 L73 27 Q50 20 27 27 Z", "#ffcf33") + o("M64 15 L78 5 L73 27 L60 23 Z", "#d99a12") + c(50, 16, 3.8, "#e0263c", 2) + c(34, 19.5, 2.4, "#35b7ff", 1.6) + c(66, 19.5, 2.4, "#35b7ff", 1.6) },
    chapo: { nome: "El Chapo", colore: "#5ed06f", d: () =>
      spalle("#2c8a45", "#1b6231") + collo("#c58a5f", "#9d6540") + f("M40 82 L50 92 L60 82 L66 78 L62 96 L50 92 L38 96 L34 78 Z", "#f4f1e6") + testa("#d99c6e", "#b87848") +
      ciglia(43, .6, 5) + occhi("#3a2415", 50, .6) + naso("#8a5432", 57) +
      f("M50 62 Q42 58 36 63 Q29 70 22 65 Q26 77 39 74 Q46 73 50 68 Q54 73 61 74 Q74 77 78 65 Q71 70 64 63 Q58 58 50 62 Z", "#21140f") + l("M45 76 Q50 78 55 76", 2.6, "#7c4527") +
      f("M31 34 Q29 9 39 8 Q50 14 61 8 Q71 9 69 34 Z", "#f6edd8") + o("M61 9 Q70 10 68 34 L58 34 Q62 20 61 9 Z", "#d3c4a2") + f("M30 27 L70 27 L70 35 L30 35 Z", "#2c8a45") +
      f("M3 31 Q12 43 50 41 Q88 43 97 31 Q93 26 84 30 Q70 35 50 35 Q30 35 16 30 Q7 26 3 31 Z", "#f6edd8") + o("M62 40 Q90 41 96 31 Q93 28 86 31 Q74 35 62 35.500 Z", "#d3c4a2") },
    ombra: { nome: "El Ombra", colore: "#2fc2b4", d: () =>
      spalle("#24303a", "#151c23") + collo("#1d2b31", "#121b20") + f(TESTA, "#22353b") + o(MEZZA, "#17262b") +
      `<path d="M34 50 Q41 44 47 51 Q41 55 34 50 Z M66 50 Q59 44 53 51 Q59 55 66 50 Z" fill="#eafff9"/>` + c(41.5, 50, 2, K) + c(58.5, 50, 2, K) + l("M43 68 Q51 71 58 66", 2.8, "#5fb8ad") +
      f("M12 101 L22 72 L35 66 L46 92 L40 101 Z M88 101 L78 72 L65 66 L54 92 L60 101 Z", "#2f3e49") + o("M88 101 L78 72 L70 69 L74 101 Z", "#1f2a33") + f("M46 90 L54 90 L56 101 L44 101 Z", "#12a892", 2.6) +
      f("M29 33 Q28 9 41 9 Q50 15 59 9 Q72 9 71 33 Z", "#2a3742") + o("M59 10 Q71 10 70 33 L60 33 Q63 20 59 10 Z", "#1a242c") + f("M28.500 25 L71.500 25 L72 34 L28 34 Z", "#12a892") +
      f("M4 35 Q24 28 50 31 Q76 28 96 35 Q88 45 50 43 Q12 45 4 35 Z", "#2a3742") + o("M58 43 Q88 43.500 95 35 Q82 31 66 31.500 Z", "#1a242c") },
    lobo: { nome: "El Lobo", colore: "#5b9bff", d: () =>
      f("M20 34 L17 4 L41 20 Z M80 34 L83 4 L59 20 Z", "#8d9bb2") + o("M24 27 L22 12 L34 21 Z M76 27 L78 12 L66 21 Z", "#3f4a61") +
      f("M14 60 L10 50 L17 46 Q14 14 50 14 Q86 14 83 46 L90 50 L86 60 L93 72 L82 76 L88 92 L70 88 L62 101 L38 101 L30 88 L12 92 L18 76 L7 72 Z", "#a9b6ca") + o("M66 17 Q85 24 83 46 L90 50 L86 60 L93 72 L82 76 L88 92 L70 88 L62 101 L54 101 Q78 66 66 17 Z", "#7c8aa3") +
      f("M32 46 Q31 29 50 29 Q69 29 68 46 L66 60 Q62 73 50 79 Q38 73 34 60 Z", "#dba27a") + o("M58 30 Q69 32 68 46 L66 60 Q62 73 50 79 Q59 64 59 48 Z", "#bb7d56") +
      ciglia(41, 3, 5.4, "#39414f") + occhi("#2f7dff", 49, 2.2) + naso("#8e5a3a", 57) + f("M34 58 Q40 64 50 62 Q60 64 66 58 L63 68 Q58 78 50 82 Q42 78 37 68 Z", "#5a6579", 2.6) + l("M43 69 Q50 66.500 57 69", 2.8, "#1b1014") + l("M60 36 L64 58", 2.6, "#f6d0b4") },
    bruja: { nome: "La Bruja", colore: "#a77bff", d: () =>
      f("M20 100 Q8 60 26 34 Q36 18 50 18 Q64 18 74 34 Q92 60 80 100 Z", "#5a2ea6") + o("M72 34 Q92 60 80 100 L64 100 Q80 60 66 26 Z", "#3d1c7a") +
      collo("#d9a88e", "#b57d63") + f("M16 101 Q24 87 39 83 Q50 92 61 83 Q76 87 84 101 Z", "#2a1b45") + testa("#ecc2a8", "#d09a7e") +
      f("M28 52 Q24 24 50 23 Q36 34 34 46 Z M72 52 Q76 24 50 23 Q64 34 66 46 Z", "#5a2ea6") + l("M32 44 Q38 38 45 43 M68 44 Q62 38 55 43", 3) + occhi("#26b865", 51, 1) + l("M31 50 Q40 43.500 47.5 50 M69 50 Q60 43.500 52.5 50", 3.2) + naso("#a5694f") +
      `<path d="M43 69 Q50 65 57 69 Q50 74 43 69 Z" fill="#6d1f5e" stroke="${K}" stroke-width="1.4"/>` + f("M50 25 L55 32 L50 39 L45 32 Z", "#3df0c0", 2.2) +
      f("M10 27 Q26 20 34 21 Q40 2 58 0 Q54 8 62 12 Q64 18 66 21 Q76 20 90 27 Q70 33 50 30 Q30 33 10 27 Z", "#33215c") + o("M58 1 Q55 8 62 12 Q64 18 66 21 Q76 20 89 27 Q72 32 58 30.500 Z", "#221342") + l("M34 21 Q50 27 66 21", 4.4, "#ffcf4a") },
    fiesta: { nome: "La Fiesta", colore: "#ff7cc4", d: () =>
      spalle("#e23a94", "#ab1f6b") + collo("#e0a57c", "#ba7a54") + f("M40 82 L50 96 L60 82 L66 77 L64 101 L36 101 L34 77 Z", "#fff6d9") + testa("#efb98f", "#d3936a") +
      f("M27 42 Q18 14 40 14 Q38 6 52 5 Q78 4 76 30 Q77 38 72 42 Q70 30 58 29 Q40 34 33 31 Q30 36 27 42 Z", "#ffe04a") + o("M56 6 Q78 6 76 30 Q77 38 72 42 Q70 30 60 29 Q68 18 56 6 Z", "#e2ab14") +
      f("M26 45 L74 45 L72 53 Q68 61 60 60 Q53 59 51 50 L49 50 Q47 59 40 60 Q32 61 28 53 Z", "#241333") + o("M31 48 L40 48 L34 56 Q31 53 31 48 Z M55 48 L64 48 L58 56 Q55 53 55 48 Z", "#ff5fb4") + l("M31 49 L36 49 M56 49 L61 49", 2, "#fff") +
      `<path d="M38 65 Q50 70 62 65 Q59 77 50 77 Q41 77 38 65 Z" fill="#fff" stroke="${K}" stroke-width="2.6" stroke-linejoin="round"/>` + l("M39.500 69 Q50 73.500 60.500 69", 1.4) },
    rojo: { nome: "El Rojo", colore: "#ff4d52", d: () =>
      spalle("#262126", "#151115") + collo("#dca37f", "#b47650") + testa("#eeb892", "#d0906a") +
      ciglia(43, 3.2, 5, "#7a1a10") + occhi("#ff2a12", 50, 2.2, "#ffe2d6") +
      f("M27 55 Q50 62 73 55 L70 66 Q64 78 50 86 Q36 78 30 66 Z", "#d5182c") + o("M60 59 Q67 58 73 55 L70 66 Q64 78 50 86 Q60 74 60 59 Z", "#9c0d20") + l("M36 63 l3 3 l3 -3 M47 69 l3 3 l3 -3 M58 63 l3 3 l3 -3 M43 76 l2 2 M55 76 l2 -2", 2.2, "#ffd9d2") +
      f("M25 47 Q16 28 26 24 L20 14 L34 16 L36 4 L48 13 L60 3 L63 15 L78 11 L74 24 Q84 30 75 47 Q72 36 64 34 L58 38 L52 31 L44 38 L38 32 Q29 36 25 47 Z", "#e2461c") + o("M60 4 L63 15 L78 11 L74 24 Q84 30 75 47 Q72 36 64 34 Q70 20 60 4 Z", "#ad2a0c") + l("M36 18 Q38 24 36 28 M50 17 Q51 23 48 27", 2.4, "#ff8a4a") },
    cuervo: { nome: "El Cuervo", vista: "-2 -1 104 104", colore: "#8f9bb5", d: () =>
      spalle("#23232d", "#14141b") + f("M22 58 Q18 16 50 15 Q82 16 78 58 Q76 78 60 84 L40 84 Q24 78 22 58 Z", "#2b2b38") + o("M62 17 Q82 24 78 58 Q76 78 60 84 L56 84 Q74 58 62 17 Z", "#191922") +
      l("M34 20 L28 8 M44 16 L41 4 M56 16 L59 4 M66 20 L72 8", 4.6) + c(37, 46, 9.5, "#f6d14a", 3.2) + c(63, 46, 9.5, "#f6d14a", 3.2) + c(38, 46, 4.4, K) + c(62, 46, 4.4, K) + c(36.4, 44, 1.6, "#fff") + c(60.4, 44, 1.6, "#fff") +
      f("M42 52 Q50 46 58 52 Q58 74 50 92 Q42 74 42 52 Z", "#f0a22e") + o("M52 49 Q57 50 58 52 Q58 74 50 92 Q55 70 52 49 Z", "#c0720f") },
    diablo: { nome: "El Diablo", colore: "#c93a5e", d: () =>
      spalle("#2a0f18", "#17070d") + f("M31 30 Q14 28 13 5 Q22 17 38 19 Z M69 30 Q86 28 87 5 Q78 17 62 19 Z", "#f3dfc0") + collo("#b32a3c", "#7d1626") + testa("#dc4350", "#a92338") +
      f("M30 40 Q28 20 50 20 Q72 20 70 40 Q62 28 50 36 Q38 28 30 40 Z", "#1d0d14") + ciglia(43, 3.4, 4.8) + occhi("#c98200", 50, 2.4, "#ffee9c") + naso("#7a1424") +
      `<path d="M36 63 Q50 74 64 63 Q59 75 50 75 Q41 75 36 63 Z" fill="#fff" stroke="${K}" stroke-width="2.4" stroke-linejoin="round"/>` + l("M44 66 V72 M50 67.500 V74 M56 66 V72", 1.3) + f("M45 76 Q50 74 55 76 L50 92 Z", "#1d0d14", 2) + l("M35 61 Q32 58 34 56 M65 61 Q68 58 66 56", 2.4) }
  };
  const bianco = s => s.replace(/fill="(?!none)[^"]*"/g, 'fill="#fff"').replace(/stroke="[^"]*"/g, "").replace(/stroke-width="[^"]*"/g, "").replace(/<(path|circle)/g, '<$1 stroke="#fff" stroke-width="12" stroke-linejoin="round"');
  const ids = Object.keys(V), deposito = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${ids.map(i => { const d = V[i].d(); return `<symbol id="v-${i}" viewBox="${V[i].vista || "-6 -8 112 112"}"><g>${bianco(d)}</g>${d}</symbol><symbol id="n-${i}" viewBox="0 0 100 100">${d}</symbol>`; }).join("")}</svg>`;
  window.VOLTI = { ids, dati: V, deposito, faccia: (i, adesivo = true) => `<svg class="faccia" viewBox="0 0 100 100" role="img" aria-label="${V[i].nome}"><use href="#${adesivo ? "v" : "n"}-${i}"/></svg>` };
})();
