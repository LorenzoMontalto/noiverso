// ============================================================
//  ARREDI (30 dic 2026): tavoli di battaglia, animazioni di vittoria e pezzi di lusso. Solo belli da vedere.
//  - Tavolo: i colori dei neon e il «tempo» della TUA metà del campo. Nelle sfide dal vivo ognuno vede anche la metà dell'altro.
//  - Vittoria: lo spettacolo quando vinci. Lo vede anche chi ha perso contro di te dal vivo e chi guarda.
//  - Lusso: dorsi e cornici animati, tre alla volta, diversi ogni settimana (uguali per tutti).
//  I nomi e i prezzi stanno in Cosmetici.CAT (extra.js), qui c'è come sono fatti.
// ============================================================
const Arredi = (() => {
  // t = [tinta 0-1, saturazione ×, luce ×, quanto], c = colore della luce, m = tempo (sfondi.js: 1 neve, 2 lava, 3 codice, 4 cosmo, 5 mare, 6 petali, 7 tempesta, 8 oro)
  const TAVOLI = {
    "tv-smeraldo": { t: [.40, 1.05, 1, 1], c: [.2, 1, .55], m: 0 }, "tv-sakura": { t: [.92, .85, 1.08, 1], c: [1, .5, .78], m: 6 }, "tv-ghiaccio": { t: [.53, .5, 1.12, 1], c: [.75, .93, 1], m: 1 }, "tv-matrice": { t: [.36, 1.1, .95, 1], c: [.25, 1, .35], m: 3 },
    "tv-tempesta": { t: [.63, .9, 1, 1], c: [.5, .65, 1], m: 7 }, "tv-abisso": { t: [.49, 1.05, .95, 1], c: [.1, .95, .85], m: 5 }, "tv-lava": { t: [.055, 1.15, 1.05, 1], c: [1, .45, .08], m: 2 }, "tv-cosmo": { t: [.76, .95, 1.02, 1], c: [.7, .4, 1], m: 4 }, "tv-reale": { t: [.125, .95, 1.08, 1], c: [1, .8, .3], m: 8 },
  };
  const BASE = [{ t: [.57, 1, 1, 0], c: [.2, .75, 1], m: 0 }, { t: [.965, 1, 1, 0], c: [1, .22, .35], m: 0 }];
  const VITTORIE = ["vt-coriandoli", "vt-petali", "vt-oro", "vt-fuochi", "vt-disco", "vt-tempesta", "vt-cosmo", "vt-fenice", "vt-trionfo"];
  const usato = tipo => { const id = Cosmetici.stato()[tipo]; return id && (S.admin || Cosmetici.ha(id)) ? id : ""; };
  const mio = () => ({ t: TAVOLI[usato("tavolo")] ? usato("tavolo") : "", v: VITTORIE.includes(usato("vittoria")) ? usato("vittoria") : "" });
  const pulisci = x => ({ t: x && TAVOLI[x.t] ? x.t : "", v: x && VITTORIE.includes(x.v) ? x.v : "" });
  const lato = (ar, l) => TAVOLI[ar && ar[l] && ar[l].t] || BASE[l];
  // l'immagine del tavolo per i due lati: se sono tutti e due normali è quella di sempre
  async function immagine(nome, ar, kY) { const u = Ambienti.url(nome), a = (ar && ar[0] && ar[0].t) || "", b = (ar && ar[1] && ar[1].t) || ""; if ((!a && !b) || !Sfondi.puo()) return u; try { return await Sfondi.tingi(await Ambienti.carica(nome), `${nome}|${a}|${b}`, kY, lato(ar, 0).t, lato(ar, 1).t); } catch (e) { return u; } }

  // ---------- le animazioni di vittoria ----------
  const caso = (a, b) => a + Math.random() * (b - a), uno = l => l[Math.floor(Math.random() * l.length)], TAU = Math.PI * 2;
  let corso = null;
  function basta() { if (corso) { corso.vivo = false; corso.d.remove(); corso = null; } }
  // dove = elemento in cui sta, id = quale, carta = id della carta più forte (per il Trionfo)
  function spettacolo(dove, id, carta, dur = 6500) {
    basta(); if (!VITTORIE.includes(id) || ridotto || imp().effetti === false) return; const d = document.createElement("div"); d.className = "vt vt-" + id.slice(3); d.setAttribute("aria-hidden", "true"); const cv = document.createElement("canvas"); d.appendChild(cv); dove.appendChild(d);
    const g = cv.getContext("2d"), W = d.clientWidth || innerWidth, H = d.clientHeight || innerHeight, s = Math.min(1.5, devicePixelRatio || 1); cv.width = W * s; cv.height = H * s; g.scale(s, s); const io = corso = { vivo: true, d }, u = Math.min(W, H) / 400, n = W > 760 ? 1 : .6, p = [], t0 = performance.now(); let ult = t0, conto = 0;
    const agg = o => p.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 0, a: .99, v: 0, m: 1, d: 3, c: "#fff", f: "p", r: 0, vr: 0 }, o));
    const suono = (k, ...a) => { try { Suoni[k](...a); } catch (e) {} };
    const scoppio = (x, y, c, q = 70, forza = 260) => { for (let i = 0; i < q * n; i++) { const a = caso(0, TAU), v = forza * u * Math.sqrt(Math.random()); agg({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 90 * u, a: .965, m: caso(.9, 1.7), d: caso(1.5, 3) * u, c: Math.random() < .2 ? "#fff" : c, f: "scia" }); } agg({ x, y, m: .35, d: 90 * u, c, f: "lampo" }); suono("colpo", .5); };
    const COL = ["#ff4a7a", "#ffd24a", "#4fc8ff", "#9dff5c", "#b46bff", "#ff8a3a"], ogni = (sec, f) => { const k = Math.floor((ult - t0) / 1000 / sec); if (k > (ogni[sec] ?? -1)) { ogni[sec] = k; f(k); } };
    for (const k in ogni) delete ogni[k];
    let fen = null, lampi = [];
    const FASI = {
      coriandoli: () => ogni(.09, k => { if (k < 34) for (const l of [0, 1]) for (let i = 0; i < 5 * n; i++) agg({ x: l ? W + 6 : -6, y: H * .82, vx: (l ? -1 : 1) * caso(180, 620) * u, vy: -caso(380, 900) * u, g: 620 * u, a: .985, m: caso(2, 3.6), d: caso(4, 8) * u, c: uno(COL), f: "carta", r: caso(0, 6), vr: caso(-9, 9) }); }),
      petali: () => ogni(.06, () => { for (let i = 0; i < 3 * n; i++) agg({ x: caso(-W * .2, W), y: -20, vx: caso(40, 160) * u, vy: caso(60, 150) * u, g: 0, a: 1, m: caso(4, 6), d: caso(6, 12) * u, c: uno(["#ff8ac0", "#ffc4de", "#ff5aa0", "#fff0f6"]), f: "petalo", r: caso(0, 6), vr: caso(-3, 3), on: caso(0, 6) }); }),
      oro: () => ogni(.05, () => { for (let i = 0; i < 3 * n; i++) agg({ x: caso(0, W), y: -20, vy: caso(180, 420) * u, vx: caso(-25, 25), g: 520 * u, a: .995, m: 4, d: caso(7, 14) * u, c: "#ffd24a", f: "moneta", r: caso(0, 6), vr: caso(6, 14), rim: 1 }); }),
      fuochi: () => ogni(.34, k => { if (k < 15) agg({ x: caso(W * .12, W * .88), y: H + 10, vx: caso(-40, 40) * u, vy: -caso(.78, 1.02) * Math.sqrt(2 * 420 * u * H * .72), g: 420 * u, a: 1, m: 3, d: 3 * u, c: "#ffe9a0", f: "razzo", poi: uno(COL) }); }),
      disco: t => { g.globalCompositeOperation = "lighter"; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * .7 * (i % 2 ? 1 : -1), c = COL[i % 6], x = W / 2, y = H * .1, l = Math.hypot(W, H), w = .055 + .02 * Math.sin(t * 3 + i); if (Math.sin(a) < -.1) continue; const gr = g.createRadialGradient(x, y, 0, x, y, l); gr.addColorStop(0, c + "aa"); gr.addColorStop(1, c + "00"); g.fillStyle = gr; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a - w) * l, y + Math.sin(a - w) * l); g.lineTo(x + Math.cos(a + w) * l, y + Math.sin(a + w) * l); g.fill(); } for (let i = 0; i < 60 * n; i++) { const a = i * 2.4 + t * .5, r = (i % 9 + 2) / 11 * Math.max(W, H) * .8; g.fillStyle = COL[i % 6] + "88"; g.beginPath(); g.ellipse(W / 2 + Math.cos(a) * r, H * .45 + Math.sin(a) * r * .7, 9 * u, 6 * u, a, 0, TAU); g.fill(); } const R = 30 * u; const q = g.createRadialGradient(W / 2 - R * .3, H * .1 - R * .3, 2, W / 2, H * .1, R); q.addColorStop(0, "#fff"); q.addColorStop(1, "#6a7ab8"); g.globalCompositeOperation = "source-over"; g.fillStyle = q; g.beginPath(); g.arc(W / 2, H * .1, R, 0, TAU); g.fill(); g.strokeStyle = "#2a3060"; g.lineWidth = 1; for (let k = -3; k < 4; k++) { g.beginPath(); g.ellipse(W / 2, H * .1, Math.abs(R * Math.sin(k * .45 + t % .45)), R, 0, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(W / 2 - Math.sqrt(1 - (k / 4) ** 2) * R, H * .1 + k / 4 * R); g.lineTo(W / 2 + Math.sqrt(1 - (k / 4) ** 2) * R, H * .1 + k / 4 * R); g.stroke(); } ogni(.5, () => suono("tocco", true)); },
      tempesta: (t, dt) => { ogni(.42, k => { if (k > 12) return; const x = caso(W * .1, W * .9), y1 = caso(H * .55, H * .95), l = [[x + caso(-60, 60) * u, -10]]; while (l[l.length - 1][1] < y1) { const z = l[l.length - 1]; l.push([z[0] + (x - z[0]) * .25 + caso(-34, 34) * u, z[1] + caso(16, 44) * u]); } lampi.push({ l, v: 0 }); scoppio(l[l.length - 1][0], y1, "#8fd8ff", 26, 190); }); for (let i = 0; i < 6 * n; i++) agg({ x: caso(0, W * 1.2), y: -20, vx: -120 * u, vy: caso(900, 1200) * u, a: 1, m: 1, d: 1.2, c: "#9fc8ff", f: "pioggia" }); lampi = lampi.filter(z => (z.v += dt) < .4); for (const z of lampi) { const k = 1 - z.v / .4; g.fillStyle = `rgba(190,220,255,${k * .28})`; g.fillRect(0, 0, W, H); for (const [w, c] of [[16, `rgba(60,140,255,${k * .35})`], [7, `rgba(140,215,255,${k * .8})`], [2.6, `rgba(255,255,255,${k})`]]) { g.strokeStyle = c; g.lineWidth = w * u; g.lineJoin = "round"; g.beginPath(); z.l.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); } } },
      cosmo: t => { for (let i = 0; i < 7 * n; i++) { const a = caso(0, TAU), r = caso(5, 40) * u; agg({ x: W / 2 + Math.cos(a) * r, y: H * .45 + Math.sin(a) * r, vx: Math.cos(a) * caso(60, 160) * u, vy: Math.sin(a) * caso(60, 160) * u, a: 1.035, m: 1.6, d: caso(1, 2.4) * u, c: uno(["#fff", "#9fd8ff", "#e0a8ff", "#ffd0f0"]), f: "scia" }); } g.globalCompositeOperation = "lighter"; for (let k = 0; k < 3; k++) { const f = (t * .35 + k / 3) % 1; g.strokeStyle = ["#7a5cff", "#ff5fc0", "#35d6ff"][k]; g.globalAlpha = (1 - f) * .8; g.lineWidth = 14 * u * (1 - f); g.beginPath(); g.ellipse(W / 2, H * .45, f * W * .75, f * W * .3, t * .3 + k, 0, TAU); g.stroke(); } g.globalAlpha = 1; const q = g.createRadialGradient(W / 2, H * .45, 0, W / 2, H * .45, 130 * u); q.addColorStop(0, "rgba(255,240,255,.9)"); q.addColorStop(.3, "rgba(170,90,255,.5)"); q.addColorStop(1, "rgba(60,20,160,0)"); g.fillStyle = q; g.fillRect(0, 0, W, H); },
      fenice: (t, dt) => { const a = t * 1.5 - 1.2, x = W * (.5 + .42 * Math.sin(a)), y = H * (.42 + .24 * Math.sin(a * 2)) - Math.min(0, 1.2 - t) * 0, dx = fen ? x - fen[0] : 1, dy = fen ? y - fen[1] : 0, an = Math.atan2(dy, dx); fen = [x, y]; for (let i = 0; i < 9 * n; i++) { const l = caso(-1, 1), b = Math.abs(l); agg({ x: x + Math.cos(an + Math.PI / 2) * l * 46 * u - Math.cos(an) * b * 22 * u, y: y + Math.sin(an + Math.PI / 2) * l * 46 * u - Math.sin(an) * b * 22 * u, vx: -Math.cos(an) * 40 * u + caso(-20, 20), vy: -Math.sin(an) * 40 * u + caso(-20, 20), g: -60 * u, a: .98, m: caso(.5, 1.25), d: caso(5, 13) * u, c: uno(["#ff4a0a", "#ff8a14", "#ffd23a"]), f: "fuoco" }); } g.save(); g.globalCompositeOperation = "lighter"; g.translate(x, y); g.rotate(an); const z = Math.sin(t * 9) * .35; for (const q of [-1, 1]) { g.fillStyle = "#ffb02a"; g.beginPath(); g.moveTo(16 * u, 0); g.quadraticCurveTo(-6 * u, q * 40 * u * (1 + z), -44 * u, q * 74 * u * (1 + z)); g.quadraticCurveTo(-26 * u, q * 26 * u, -30 * u, 0); g.fill(); } g.fillStyle = "#fff2c0"; g.beginPath(); g.ellipse(0, 0, 30 * u, 8 * u, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(30 * u, 0, 8 * u, 0, TAU); g.fill(); g.restore(); },
      trionfo: () => ogni(.5, k => { if (k < 9) scoppio(caso(W * .1, W * .9), caso(H * .1, H * .5), uno(["#ffd24a", "#fff0b0", "#ff9a3a"]), 34, 210); }),
    };
    if (id === "vt-trionfo" && carta && PER_ID[carta]) { const x = document.createElement("div"); x.className = "vt-carta"; x.innerHTML = `<i class="zu-raggi"></i><div class="zc">${Zone.htmlCartaZ(carta, { grande: 1, subito: 1, rar: S.carte[carta] ? rarCarta(carta) : undefined, st: S.carte[carta] ? Stili.aspetto(carta) : {} })}</div>`; d.appendChild(x); }
    const DIS = {
      p: q => { g.fillStyle = q.c; g.beginPath(); g.arc(q.x, q.y, q.d, 0, TAU); g.fill(); },
      scia: (q, k) => { g.globalCompositeOperation = "lighter"; g.globalAlpha = k; g.strokeStyle = q.c; g.lineWidth = q.d; g.lineCap = "round"; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x - q.vx * .035, q.y - q.vy * .035); g.stroke(); },
      lampo: (q, k) => { g.globalCompositeOperation = "lighter"; const r = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, q.d); r.addColorStop(0, "#fff"); r.addColorStop(.3, q.c); r.addColorStop(1, q.c + "00"); g.globalAlpha = k; g.fillStyle = r; g.fillRect(q.x - q.d, q.y - q.d, q.d * 2, q.d * 2); },
      fuoco: (q, k) => { g.globalCompositeOperation = "lighter"; g.globalAlpha = k * .55; g.fillStyle = q.c; g.beginPath(); g.arc(q.x, q.y, q.d * (.4 + k * .8), 0, TAU); g.fill(); },
      razzo: q => { DIS.scia(q, 1); if (q.vy > -40) { q.v = q.m; scoppio(q.x, q.y, q.poi, 80, 300); } else if (Math.random() < .6) agg({ x: q.x, y: q.y, vx: caso(-12, 12), vy: 30, m: .5, d: 1.4 * u, c: "#ffb04a", f: "p" }); },
      carta: (q, k) => { g.globalAlpha = Math.min(1, k * 3); g.translate(q.x, q.y); g.rotate(q.r); g.scale(1, Math.cos(q.r * 2.3)); g.fillStyle = q.c; g.fillRect(-q.d, -q.d * .55, q.d * 2, q.d * 1.1); },
      petalo: (q, k) => { q.x += Math.sin(q.v * 2 + q.on) * 1.2; g.globalAlpha = Math.min(1, k * 4); g.translate(q.x, q.y); g.rotate(q.r); g.scale(1, .55 + .45 * Math.cos(q.r * 1.7)); g.fillStyle = q.c; g.beginPath(); g.moveTo(0, -q.d); g.bezierCurveTo(q.d, -q.d * .5, q.d * .7, q.d * .7, 0, q.d); g.bezierCurveTo(-q.d * .7, q.d * .7, -q.d, -q.d * .5, 0, -q.d); g.fill(); },
      moneta: q => { if (q.rim && q.y > H - 18 * u) { q.y = H - 18 * u; q.vy *= -.42; q.vx = caso(-90, 90) * u; q.rim = 0; } g.translate(q.x, q.y); g.scale(Math.max(.12, Math.abs(Math.cos(q.r))), 1); const r = g.createLinearGradient(-q.d, -q.d, q.d, q.d); r.addColorStop(0, "#fff4b8"); r.addColorStop(.45, "#ffce3a"); r.addColorStop(1, "#b8700a"); g.fillStyle = r; g.beginPath(); g.arc(0, 0, q.d, 0, TAU); g.fill(); g.strokeStyle = "#8a5204"; g.lineWidth = q.d * .14; g.beginPath(); g.arc(0, 0, q.d * .7, 0, TAU); g.stroke(); },
      pioggia: q => { g.globalAlpha = .5; g.strokeStyle = q.c; g.lineWidth = q.d; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x + 3 * u, q.y - 26 * u); g.stroke(); },
    };
    const f = FASI[id.slice(3)];
    (function giro(ora) {
      if (!io.vivo) return; const t = Math.max(0, (ora - t0) / 1000), dt = Math.min(.05, Math.max(0, (ora - ult) / 1000)); ult = ora; const tot = dur / 1000; g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.clearRect(0, 0, W, H); g.save(); if (t < tot - 1.4) f(t, dt); else if (["disco", "cosmo", "fenice"].includes(id.slice(3))) f(t, dt); g.restore();
      for (let i = p.length; i--;) { const q = p[i]; q.v += dt; if (q.v >= q.m || q.y > H + 60) { p.splice(i, 1); continue; } const k60 = dt * 60, at = Math.pow(q.a, k60); q.vx *= at; q.vy = q.vy * at + q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.vr * dt; g.save(); DIS[q.f](q, 1 - q.v / q.m); g.restore(); }
      d.style.opacity = Math.max(0, Math.min(1, (tot - t) / .9)); if (t < tot) { conto++; requestAnimationFrame(giro); } else if (corso === io) basta();
    })(t0);
  }

  // ---------- negozio ----------
  const nome = id => Cosmetici.CAT[id].nome.replace(/^(Tavolo|Vittoria) /, "").replace(/^(d'|di |del |della )/, "").replace(/^./, x => x.toUpperCase());
  const tasto = (tipo, id, uso) => id === uso ? `<em class="ar-uso">In uso</em>` : !id || S.admin || Cosmetici.ha(id) ? `<button class="btn piccolo" data-arredo-usa="${tipo}:${id}">Usa</button>` : `<button class="btn piccolo oro" data-fx="monete" data-arredo-compra="${id}" ${S.monete >= Cosmetici.CAT[id].prezzo ? "" : "disabled"}>${Cosmetici.CAT[id].prezzo.toLocaleString("it-IT")} <i class="moneta-ico"></i></button>`;
  function htmlNegozio() {
    if (!attivoExtra() && !S.admin) return ""; const uT = mio().t, uV = mio().v;
    setTimeout(anteprime, 30);
    return `<div class="titolo-riga piccola"><h3>Tavoli di battaglia</h3><p class="nota">I neon e l'aria della <b>tua metà</b> del campo. Contro un amico dal vivo lui vede la tua metà e tu la sua.</p></div>
      <div class="ar-lista tv">${["", ...Object.keys(TAVOLI)].map(id => `<div class="ar-voce${id === uT ? " usa" : ""}"><button class="ar-foto" data-arredo-prova="t:${id}" aria-label="Guarda il tavolo ${id ? esc(nome(id)) : "classico"} in grande"><img data-tavolo="${id}" alt=""><span>Guarda</span></button><b>${id ? esc(nome(id)) : "Classico"}</b><small>${id ? esc(Cosmetici.CAT[id].desc) : "Neon azzurri"}</small>${tasto("tavolo", id, uT)}</div>`).join("")}</div>
      <div class="titolo-riga piccola"><h3>Animazioni di vittoria</h3><p class="nota">Partono quando vinci una partita. Se vinci dal vivo le vede anche chi ha perso.</p></div>
      <div class="ar-lista vt-l">${["", ...VITTORIE].map(id => `<div class="ar-voce${id === uV ? " usa" : ""}">${id ? `<button class="ar-foto vt-f ${id}" data-arredo-prova="v:${id}" aria-label="Prova ${esc(nome(id))}"><i>${ICO[id]}</i><span>Prova</span></button>` : `<span class="ar-foto vt-f"><i>—</i></span>`}<b>${id ? esc(nome(id)) : "Semplice"}</b><small>${id ? esc(Cosmetici.CAT[id].desc) : "Pochi coriandoli"}</small>${tasto("vittoria", id, uV)}</div>`).join("")}</div>`;
  }
  const sv = s => `<svg viewBox="0 0 48 48" aria-hidden="true">${s}</svg>`;
  const ICO = {
    "vt-coriandoli": sv('<path d="M6 42 16 16l16 16z" fill="#ffd24a"/><path d="M11 29l10 10M8 36l5 5" stroke="#d8860e" stroke-width="3"/><g fill="none" stroke-width="3.500" stroke-linecap="round"><path d="M24 14c2-5 0-8-2-10" stroke="#ff4a7a"/><path d="M30 20c5-6 9-4 12-9" stroke="#4fc8ff"/><path d="M34 27c5-2 7 1 10 0" stroke="#9dff5c"/></g><path d="M32 8h4v4h-4zM40 20h4v4h-4zM36 36h4v4h-4z" fill="#b46bff"/>'),
    "vt-petali": sv('<g transform="translate(24 24)" fill="#ff8ac0">' + [0, 72, 144, 216, 288].map(a => `<path transform="rotate(${a})" d="M0-3C-11-9-8-21-3-21L0-18 3-21C8-21 11-9 0-3z"/>`).join("") + '</g><circle cx="24" cy="24" r="4.500" fill="#fff0a8"/>'),
    "vt-oro": sv('<ellipse cx="24" cy="36" rx="16" ry="6" fill="#b8700a"/><ellipse cx="24" cy="33" rx="16" ry="6" fill="#ffd24a"/><ellipse cx="24" cy="27" rx="16" ry="6" fill="#b8700a"/><ellipse cx="24" cy="24" rx="16" ry="6" fill="#ffe07a"/><circle cx="14" cy="10" r="5" fill="#ffd24a"/><circle cx="33" cy="8" r="6" fill="#ffd24a" stroke="#b8700a" stroke-width="2"/>'),
    "vt-fuochi": sv('<g stroke-width="3" stroke-linecap="round">' + Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<path d="M${(24 + 7 * Math.cos(a)).toFixed(1)} ${(24 + 7 * Math.sin(a)).toFixed(1)}L${(24 + (i % 2 ? 14 : 20) * Math.cos(a)).toFixed(1)} ${(24 + (i % 2 ? 14 : 20) * Math.sin(a)).toFixed(1)}" stroke="${["#ff4a7a", "#ffd24a", "#4fc8ff"][i % 3]}"/>`; }).join("") + '</g><circle cx="24" cy="24" r="3" fill="#fff"/>'),
    "vt-disco": sv('<path d="M24 2v8" stroke="#8c9ac6" stroke-width="3"/><circle cx="24" cy="25" r="15" fill="#8fa4ff"/><path d="M9 25h30M12 17h24M12 33h24M24 10v30M16 12c-5 8-5 18 0 26M32 12c5 8 5 18 0 26" stroke="#1a2250" stroke-width="1.800" fill="none"/><path d="M15 18l5-3v5zM27 26h5v5z" fill="#fff"/><path d="M4 8l3 3M44 8l-3 3M4 42l3-3M44 42l-3-3" stroke="#ffd24a" stroke-width="3" stroke-linecap="round"/>'),
    "vt-tempesta": sv('<path d="M14 24a8 8 0 1 1 3-15 10 10 0 0 1 18 3 6 6 0 0 1-1 12z" fill="#8fb4ff"/><path d="M26 20 16 34h7l-3 11 13-17h-8l4-8z" fill="#ffe65a"/>'),
    "vt-cosmo": sv('<circle cx="24" cy="24" r="10" fill="#a85cff"/><circle cx="21" cy="21" r="4" fill="#e6c4ff"/><ellipse cx="24" cy="24" rx="21" ry="7" transform="rotate(-24 24 24)" fill="none" stroke="#35d6ff" stroke-width="3"/><path d="M8 8l1.500 3.500L13 13l-3.500 1.500L8 18l-1.500-3.500L3 13l3.500-1.500zM40 34l1 2.500 2.500 1-2.500 1-1 2.500-1-2.500-2.500-1 2.500-1z" fill="#fff"/>'),
    "vt-fenice": sv('<path d="M24 14c3-6 1-9-1-11 8 2 9 8 6 13 6-5 12-7 17-6-3 4-3 8-9 12-3 3-6 4-8 4 2 5 2 11-5 19-7-8-7-14-5-19-2 0-5-1-8-4C5 18 5 14 2 10c5-1 11 1 17 6 1 1 3 2 5-2z" fill="#ff7a14"/><path d="M24 20c4 5 4 12 0 19-4-7-4-14 0-19z" fill="#ffe26a"/>'),
    "vt-trionfo": sv('<path d="M14 6h20v14a10 10 0 0 1-20 0z" fill="#ffd24a"/><path d="M14 9H6v4a8 8 0 0 0 9 8M34 9h8v4a8 8 0 0 1-9 8" fill="none" stroke="#ffd24a" stroke-width="3.500"/><path d="M21 29h6v7h-6zM14 36h20v6H14z" fill="#d8860e"/><path d="M24 9l2 4.500 5 .5-3.700 3.300 1 4.700-4.300-2.500-4.300 2.500 1-4.700L17 14l5-.5z" fill="#fff"/>'),
  };
  // le miniature dei tavoli si disegnano una dopo l'altra dall'immagine vera
  async function anteprime() {
    const l = [...document.querySelectorAll("img[data-tavolo]")]; if (!l.length) return; const im = await Ambienti.carica("nexus-largo").catch(() => null); if (!im) return; const cv = document.createElement("canvas"); cv.width = 640; cv.height = 360; cv.getContext("2d").drawImage(im, 0, 0, 640, 360); Object.defineProperties(cv, { naturalWidth: { value: 640 }, naturalHeight: { value: 360 } });
    for (const e of l) { if (!e.isConnected) return; const id = e.dataset.tavolo; try { e.src = id && Sfondi.puo() ? await Sfondi.tingi(cv, "mini|" + id, .397, TAVOLI[id].t, BASE[1].t) : im.src; } catch (x) { e.src = im.src; } }
  }
  let prova = null;
  async function guarda(id) {
    const ar = [{ t: id }, { t: "" }]; apriModale(`<div class="tv-grande"><h2>${id ? esc(nome(id)) : "Tavolo classico"}</h2><div class="tv-scena"><img alt=""></div><p class="nota">La metà di sotto è la tua.</p><div class="azioni centro">${tasto("tavolo", id, mio().t)}<button class="btn" data-azione="chiudi">Chiudi</button></div></div>`);
    const box = document.querySelector(".tv-scena"), im = box.querySelector("img"); im.src = await immagine("nexus-largo", ar, .397); if (prova) prova.ferma(); if (!box.isConnected) return; await im.decode().catch(() => {});
    const v = prova = Sfondi.vivo(box, { modo: 1, img: im, posto: () => [0, 0, box.clientWidth, box.clientHeight], q: [.03, 0, 0, 0], k: .397, a: lato(ar, 0).c, b: lato(ar, 1).c, fa: lato(ar, 0).m, fb: 0 }); const oss = setInterval(() => { if (!box.isConnected || document.querySelector("#modale").hidden) { clearInterval(oss); if (v) v.ferma(); } }, 600);
  }
  // ---------- pezzi di lusso ----------
  const lunedi = () => chiaveGiorno(lunediDi());
  function settimana() { const l = Object.keys(Cosmetici.CAT).filter(id => Cosmetici.CAT[id].lusso), out = []; let h = hashTesto("lusso:" + lunedi()); while (out.length < 3 && l.length) { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; out.push(l.splice(h % l.length, 1)[0]); } return out; }
  function htmlLusso() {
    if (!attivoExtra()) return ""; const c = (possedute().slice().sort((a, b) => livello(b.id) - livello(a.id))[0] || CARTE[0]).id, g = Math.max(1, Math.ceil((lunediDi().getTime() + 7 * 864e5 - Date.now()) / 864e5));
    return `<div class="titolo-riga piccola"><h3>Pezzi di lusso della settimana</h3><p class="nota">Animati e rari. Cambiano tra ${g === 1 ? "un giorno" : g + " giorni"}; quello che compri resta tuo per sempre.</p></div><div class="lx-lista">${settimana().map(id => { const x = Cosmetici.CAT[id]; return `<div class="lx-voce">${x.tipo === "retro" ? Stili.htmlRetro(id) : `<div class="zc">${Zone.htmlCartaZ(c, { subito: 1, rar: rarCarta(c), st: { c: id } })}</div>`}<b>${esc(x.nome)}</b><small>${esc(x.desc)}</small>${Cosmetici.ha(id) ? `<em class="ar-uso">Tuo</em>` : `<button class="btn oro" data-fx="monete" data-arredo-compra="${id}" ${S.monete >= x.prezzo ? "" : "disabled"}>${x.prezzo.toLocaleString("it-IT")} <i class="moneta-ico"></i></button>`}</div>`; }).join("")}</div>`;
  }
  addEventListener("click", e => {
    const t = e.target.closest && e.target.closest("[data-arredo-usa],[data-arredo-compra],[data-arredo-prova]"); if (!t || t.disabled) return; const D = t.dataset, y = scrollY, ridis = () => { if (vista === "negozio") { disegna(); scrollTo(0, y); } };
    if (D.arredoProva) { const [k, id] = D.arredoProva.split(":"); if (k === "t") guarda(id); else { const sq = Zone.mazzoMio(Zone.stato().a); spettacolo(document.body, id, sq.slice().sort((a, b) => Zone.mieiDati(b).p - Zone.mieiDati(a).p)[0] || (possedute()[0] || CARTE[0]).id, 5000); } return; }
    if (D.arredoUsa) { const [tipo, id] = D.arredoUsa.split(":"); Cosmetici.usa(tipo, id); if (!document.querySelector("#modale").hidden) chiudiModale(); ridis(); return; }
    const x = Cosmetici.CAT[D.arredoCompra]; if (!x || S.monete < x.prezzo || Cosmetici.ha(D.arredoCompra)) return; if (x.prezzo < 10000) return compra(D.arredoCompra, t);
    apriModale(`<div class="modo-conferma"><h2>Compri ${esc(x.nome)}?</h2><p>Costa <b>${x.prezzo.toLocaleString("it-IT")} monete</b>. Te ne restano ${(S.monete - x.prezzo).toLocaleString("it-IT")}.</p><div class="azioni centro"><button class="btn oro" data-arredo-si="${D.arredoCompra}">Compra</button><button class="btn" data-azione="chiudi">No</button></div></div>`);
  });
  addEventListener("click", e => { const t = e.target.closest && e.target.closest("[data-arredo-si]"); if (t) { const id = t.dataset.arredoSi; chiudiModale(); compra(id, null); } });
  function compra(id, el) { const x = Cosmetici.CAT[id], y = scrollY; if (x.lusso && !settimana().includes(id)) return; Cosmetici.compra(id, el); if (x.tipo === "tavolo" || x.tipo === "vittoria") Cosmetici.usa(x.tipo, id); if (vista === "negozio") { disegna(); scrollTo(0, y); } }

  // ---------- addio ai graffiti ----------
  // 30 dic 2026: i graffiti non ci sono più. Chi ne aveva riceve quello che costavano (la prima copia di ognuno), una volta sola
  const GRAFFITI = { fiamma: 300, muro: 300, cuore: 300, motorino: 300, mirino: 300, fulmine: 600, spina: 600, fortuna: 600, vampiro: 600, aglio: 600, blackout: 1200, specchio: 1200 };
  function addioGraffiti() {
    const g = S.graffiti; if (!g || typeof g !== "object") return; const m = Object.keys(g).reduce((t, id) => t + (g[id] > 0 ? GRAFFITI[id] || 0 : 0), 0); delete S.graffiti; delete S.graffito; delete S.graffitoRegalo;
    if (m && !S.admin) { S.monete = (S.monete || 0) + m; setTimeout(() => mostraAvviso(`I graffiti non ci sono più: ti ho restituito ${m.toLocaleString("it-IT")} monete. Al loro posto ci sono le animazioni di vittoria, nel Negozio.`), 5000); }
  }
  return { TAVOLI, VITTORIE, mio, pulisci, lato, immagine, spettacolo, basta, htmlNegozio, htmlLusso, settimana, addioGraffiti };
})();
