// ============================================================
//  SCENE 3D (Three.js r128): arena di battaglia e apertura bustine.
//  Se il dispositivo non supporta WebGL, Scena3D.disponibile è false
//  e l'app usa la versione 2D.
// ============================================================

const Scena3D = (() => {
  const T = window.THREE;
  const COL_RARITA = { comune: 0x9aa3ad, rara: 0x4c95ff, epica: 0xb866ff, leggendaria: 0xf2c14e, ultra: 0xffe9a8, jolly: 0xffffff };
  const HEX_RARITA = { comune: "#9aa3ad", rara: "#4c95ff", epica: "#b866ff", leggendaria: "#f2c14e", ultra: "#ffe9a8", jolly: "#ffffff" };
  const COL_STILE = { FOR: 0xff7a45, VEL: 0x3fd8ff, DIF: 0x7ddc6a };
  const ridotto = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  let disponibile = false;
  // Impostazioni del giocatore: velocità animazioni, effetti a schermo, qualità grafica
  const imp = { velocita: 1, effetti: true, qualita: "alta" };
  try {
    const c = document.createElement("canvas");
    disponibile = !!(T && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch (e) { disponibile = false; }

  // ---------------- Utilità ----------------
  const easing = {
    lin: t => t,
    out: t => 1 - Math.pow(1 - t, 3),
    in: t => t * t * t,
    inOut: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
    back: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    elastic: t => t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - .75) * (2 * Math.PI) / 3) + 1,
  };
  const lerp = (a, b, t) => a + (b - a) * t;

  const immagini = {};
  function caricaImg(src) {
    if (!immagini[src]) immagini[src] = new Promise(res => {
      const im = new Image();
      if (/^https?:/.test(src)) im.crossOrigin = "anonymous";   // immagini dallo spazio privato: servono per il 3D
      im.onload = () => res(im);
      im.onerror = () => res(null);
      im.src = src;
    });
    return immagini[src];
  }
  let fontPronto = null;
  function font() {
    if (!fontPronto) fontPronto = (document.fonts && document.fonts.load) ? Promise.all([document.fonts.load('40px "Bungee"'), document.fonts.load('600 20px "Barlow Semi Condensed"')]).catch(() => {}) : Promise.resolve();
    return fontPronto;
  }

  // segna una risorsa condivisa: non va liberata quando un effetto esce di scena
  function tieni(o) { o.userData = o.userData || {}; o.userData.tieni = true; return o; }

  function nuovaTexture(canvas) {
    const t = new T.CanvasTexture(canvas);
    t.encoding = T.sRGBEncoding;
    t.anisotropy = 16;   // nitide anche quando la carta è inclinata (il renderer usa il massimo che la scheda supporta)
    return t;
  }

  // Faccia della carta disegnata su canvas: foto, cornice, nome, ruolo
  const cacheFronte = {};
  async function texFronte(c, liv, lode, olo, ultra, stelle = 0, cc = "") {
    // nov 2026: nella chiave anche la rarità, sennò una carta ascesa riusava la faccia disegnata con la rarità di prima
    const k = c.id + ":" + c.rarita + ":" + liv + (lode ? "L" : "") + (olo ? "O" : "") + (ultra ? "U" : "") + (stelle ? "S" + stelle : "") + (cc ? "C" + cc : "") + (c.stile ? ":" + c.stile : "");
    if (cacheFronte[k]) return cacheFronte[k];
    await font();
    const W = 512, H = 716, cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    const g = cv.getContext("2d");
    const col = HEX_RARITA[c.rarita];
    g.fillStyle = "#11142a"; g.fillRect(0, 0, W, H);
    const im = await caricaImg(`${imgCarta(c.id)}`);
    if (im) g.drawImage(im, 0, 0, W, H);
    // sfumatura per il testo
    const gr = g.createLinearGradient(0, H * .62, 0, H);
    gr.addColorStop(0, "rgba(7,8,20,0)"); gr.addColorStop(.45, "rgba(7,8,20,.86)"); gr.addColorStop(1, "rgba(7,8,20,.96)");
    g.fillStyle = gr; g.fillRect(0, H * .6, W, H * .4);
    // cornice: lo stesso disegno dell'album (telaio.js), quella scelta dal giocatore oppure quella della rarità
    const conTelaio = !!cc && Telai.ha(cc), chi = conTelaio ? cc : ultra ? "ultra" : Telai.ha(c.rarita) ? c.rarita : "comune";
    const telaio = await Telai.immagine(chi), sx = W / 500, sy = H / 700;
    if (telaio) g.drawImage(telaio, -20 * sx, -20 * sy, 540 * sx, 740 * sy);
    if (cc === "cc-maestro") { g.save(); g.fillStyle = "#fff0b8"; g.fillRect(W / 2 - 84, H - 30, 168, 26); g.fillStyle = "#4a2c04"; g.font = '20px "Bungee", Impact, sans-serif'; g.textAlign = "center"; g.fillText("MAESTRO", W / 2, H - 10); g.restore(); }
    if (ultra) {   // la scritta ULTRA sta a sinistra, in verticale, sotto il tipo, come nella carta dell'album
      const go = g.createLinearGradient(0, 82, 0, 232); go.addColorStop(0, "#fff3c4"); go.addColorStop(.5, "#e8b84a"); go.addColorStop(1, "#fff3c4");
      g.save(); g.fillStyle = "#0b0a08"; g.fillRect(21, 92, 36, 150); g.lineWidth = 2; g.strokeStyle = go; g.strokeRect(21, 92, 36, 150);
      g.translate(39, 167); g.rotate(Math.PI / 2); g.fillStyle = go; g.font = '26px "Bungee", Impact, sans-serif'; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("ULTRA", 0, 1); g.restore();
    }
    // nome e ruolo
    g.font = '40px "Bungee", Impact, sans-serif';
    let fs = 40; while (g.measureText(c.nome).width > W - 70 && fs > 14) { fs -= 2; g.font = `${fs}px "Bungee", Impact, sans-serif`; }
    if (olo) {   // olografica: nome arcobaleno e scritta sopra, come nella carta dell'album
      const lw = g.measureText(c.nome).width, arc = g.createLinearGradient(34, 0, 34 + lw, 0);
      ["#ff7a9a", "#ffd25a", "#6fffb8", "#6ccaff", "#d08cff"].forEach((col, i, a) => arc.addColorStop(i / (a.length - 1), col));
      g.fillStyle = arc;
      g.save(); g.font = '800 22px "Barlow Semi Condensed", sans-serif'; g.shadowColor = "#c86eff"; g.shadowBlur = 10;
      const sw = g.measureText("✦ OLOGRAFICA").width, arc2 = g.createLinearGradient(34, 0, 34 + sw, 0);
      ["#ff7a9a", "#ffd25a", "#6fffb8", "#6ccaff", "#d08cff"].forEach((col, i, a) => arc2.addColorStop(i / (a.length - 1), col));
      g.fillStyle = arc2; g.fillText("✦ OLOGRAFICA", 36, H - 74 - fs - 6); g.restore();
      g.fillStyle = arc;
    } else g.fillStyle = "#f4ece8";
    g.fillText(c.nome, 34, H - 74);
    if (stelle) {   // stelle della maestria, in basso a sinistra sopra il nome (come nell'album)
      g.save(); g.font = '26px "Barlow Semi Condensed", sans-serif'; g.textAlign = "left";
      const y = H - 74 - fs - (olo ? 34 : 8);
      for (let i = 0; i < 5; i++) { g.fillStyle = i < stelle ? "#f2c14e" : "rgba(255,255,255,.22)"; g.shadowColor = i < stelle ? "rgba(242,193,78,.8)" : "transparent"; g.shadowBlur = i < stelle ? 8 : 0; g.fillText("★", 34 + i * 24, y); }
      g.restore();
    }
    g.fillStyle = col;
    g.font = '600 24px "Barlow Semi Condensed", "Arial Narrow", sans-serif';
    const ruolo = (typeof RUOLI !== "undefined" ? RUOLI[c.ruolo].nome : c.ruolo).toUpperCase();
    g.fillText(`${ruolo} · ${RARITA[c.rarita].nome.toUpperCase()}`, 36, H - 40);
    // stile e livello
    const cs = { FOR: "#ff7a45", VEL: "#3fd8ff", DIF: "#7ddc6a" }[c.stile];
    const targa = (x, y, w, h, q = 10) => { g.beginPath(); g.moveTo(x + q, y); g.lineTo(x + w, y); g.lineTo(x + w, y + h - q); g.lineTo(x + w - q, y + h); g.lineTo(x, y + h); g.lineTo(x, y + q); g.closePath(); g.fill(); g.stroke(); };
    g.strokeStyle = cs; g.lineWidth = 3; g.fillStyle = "rgba(7,8,20,.86)"; targa(44, 34, 78, 38);
    g.fillStyle = cs; g.font = '700 24px "Barlow Semi Condensed", sans-serif'; g.fillText(c.stile, 60, 62);
    if (liv) {
      const testo = lode ? "30 e lode" : `Lv ${liv}`;
      g.font = '700 24px "Barlow Semi Condensed", sans-serif';
      const lw = g.measureText(testo).width + 28;
      g.fillStyle = lode ? "rgba(242,193,78,.94)" : "rgba(7,8,20,.86)"; g.strokeStyle = lode ? "#fff3c4" : col; targa(W - 36 - lw, 34, lw, 38);
      g.fillStyle = lode ? "#1b1206" : "#f4ece8"; g.fillText(testo, W - 22 - lw, 62);
    }
    if (lode) { g.save(); g.lineWidth = 4; g.strokeStyle = "#f2c14e"; g.shadowColor = "#f2c14e"; g.shadowBlur = 20; g.beginPath(); Telai.punti.forEach(([x, y], i) => { const px = W / 2 + (x * sx - W / 2) * .9, py = H / 2 + (y * sy - H / 2) * .93; i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.closePath(); g.stroke(); g.restore(); }
    if (olo) {   // olografica: riflesso arcobaleno in diagonale e cornice iridescente
      g.save(); g.globalCompositeOperation = "screen";
      // 29 nov 2026: con una cornice personalizzata il riflesso resta dentro e il bordo iridescente non si disegna
      // (lo copriva tutto), come nella carta dell'album
      g.beginPath(); g.rect(20, 20, W - 40, H - 40); g.clip();
      const iri = g.createLinearGradient(0, 0, W, H);
      ["rgba(255,80,120,.30)", "rgba(255,210,90,.26)", "rgba(90,255,170,.26)", "rgba(80,190,255,.30)", "rgba(200,110,255,.30)", "rgba(255,80,120,.26)"].forEach((col, i, a) => iri.addColorStop(i / (a.length - 1), col));
      g.fillStyle = iri; g.fillRect(0, 0, W, H);
      const lampo = g.createLinearGradient(W * .1, 0, W * .9, H);
      lampo.addColorStop(.38, "rgba(255,255,255,0)"); lampo.addColorStop(.5, "rgba(255,255,255,.35)"); lampo.addColorStop(.62, "rgba(255,255,255,0)");
      g.fillStyle = lampo; g.fillRect(0, 0, W, H); g.restore();
    }
    const tf = tieni(nuovaTexture(cv));
    return (cacheFronte[k] = tf);
  }

  // retro della carta: esagoni, cerchi di luce e il logo
  function dipingiRetro(g, W, H) {
    const f = g.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, H * .62); f.addColorStop(0, "#3a1f6e"); f.addColorStop(.45, "#1a1642"); f.addColorStop(1, "#070812"); g.fillStyle = f; g.fillRect(0, 0, W, H);
    g.lineWidth = 2; for (let r = 0; r < 17; r++) for (let q = 0; q < 9; q++) { const x = q * 66 + (r % 2 ? 33 : 0), y = r * 57 * .8, d = Math.hypot(x - W / 2, y - H / 2) / H; g.strokeStyle = `rgba(120, 150, 255, ${Math.max(.03, .3 - d * .5)})`; g.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; g[k ? "lineTo" : "moveTo"](x + 27 * Math.cos(a), y + 27 * Math.sin(a)); } g.closePath(); g.stroke(); }
    g.save(); g.translate(W / 2, H / 2); g.shadowBlur = 22;
    for (const [r, c, w, da, a] of [[178, "#35d6ff", 5, .2, 2.7], [178, "#ff4c62", 5, 3.35, 5.9], [196, "#9b6bff", 2.5, 0, 6.3], [150, "rgba(255,255,255,.5)", 1.5, 0, 6.3]]) { g.shadowColor = g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, da, a); g.stroke(); }
    g.shadowColor = "#ff2e46"; g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = '130px "Bungee", Impact, sans-serif'; g.fillText("NV", 0, 4); g.shadowBlur = 0; g.lineWidth = 4; g.strokeStyle = "#ff4c62"; g.strokeText("NV", 0, 4);
    g.font = '26px "Bungee", Impact, sans-serif'; g.fillStyle = "#cfe0ff"; g.fillText("NOIVERSO", 0, 238); g.restore();
  }
  let cacheRetro = null;
  function texRetro() {
    if (cacheRetro) return cacheRetro;
    const W = 512, H = 716, cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    const g = cv.getContext("2d");
    dipingiRetro(g, W, H); cacheRetro = tieni(nuovaTexture(cv)); const tx = cacheRetro;
    font().then(() => Telai.immagine("retro")).then(im => { dipingiRetro(g, W, H); if (im) g.drawImage(im, -20 * W / 500, -20 * H / 700, 540 * W / 500, 740 * H / 700); tx.needsUpdate = true; });
    return cacheRetro;
  }

  // la bustina: lo stesso disegno del negozio (telaio.js) con le scritte sopra
  function texBustina(tipo) {
    const W = 512, H = 716, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const g = cv.getContext("2d"), B = typeof TIPI_BUSTINA !== "undefined" ? TIPI_BUSTINA[tipo] : null, c = (B && B.colore) || "#ff2e46", tx = nuovaTexture(cv);
    Promise.all([font(), Telai.immBusta(c)]).then(([, im]) => {
      g.clearRect(0, 0, W, H); if (im) g.drawImage(im, 0, 0, W, H);
      g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.shadowColor = c; g.shadowBlur = 26;
      const sim = (B && B.simbolo) || "N"; g.font = `${sim.length > 2 ? 92 : 150}px "Bungee", Impact, sans-serif`; g.fillText(sim, W / 2, H * .378);
      g.shadowBlur = 18; g.font = '66px "Bungee", Impact, sans-serif'; g.lineWidth = 10; g.strokeStyle = "#070918"; g.strokeText("NOIVERSO", W / 2, H * .695); g.fillText("NOIVERSO", W / 2, H * .695);
      g.shadowBlur = 0; let q = 34; const t = `${((B && B.nome) || "Bustina").replace(/^Bustina\s*/, "").toUpperCase() || "BUSTINA"} · ${B ? B.carte : 4} CARTE`; do g.font = `700 ${q}px "Barlow Semi Condensed", sans-serif`; while (g.measureText(t).width > 320 && --q > 16); g.fillText(t, W / 2, H * .862);
      tx.needsUpdate = true;
    });
    return tx;
  }

  function texTesto(testo, colore, dim = 64) {
    const cv = document.createElement("canvas");
    const g = cv.getContext("2d");
    g.font = `${dim}px "Bungee", Impact, sans-serif`;
    const w = Math.ceil(g.measureText(testo).width) + 40;
    cv.width = w; cv.height = dim + 40;
    g.font = `${dim}px "Bungee", Impact, sans-serif`;
    g.textAlign = "center"; g.textBaseline = "middle";
    g.lineWidth = 8; g.strokeStyle = "rgba(0,0,0,.85)"; g.strokeText(testo, w / 2, cv.height / 2);
    g.shadowColor = colore; g.shadowBlur = 18; g.fillStyle = colore; g.fillText(testo, w / 2, cv.height / 2);
    return { tex: nuovaTexture(cv), aspect: w / cv.height };
  }

  let texPuntino = null;
  function puntino() {
    if (texPuntino) return texPuntino;
    const cv = document.createElement("canvas"); cv.width = cv.height = 64;
    const g = cv.getContext("2d");
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(.3, "rgba(255,255,255,.7)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    texPuntino = tieni(new T.CanvasTexture(cv));
    return texPuntino;
  }

  // la sagoma della carta: ottagono con gli angoli tagliati come la cornice (telaio.js), spesso z
  function geoCarta(w, h, z) {
    const p = Telai.punti.map(([x, y]) => [x / 500, 1 - y / 700]), pos = [], nor = [], uv = [], idx = [], g = new T.BufferGeometry();
    const faccia = seg => { const b = pos.length / 3; p.forEach(([u, v]) => { pos.push((u - .5) * w, (v - .5) * h, seg * z / 2); nor.push(0, 0, seg); uv.push(seg > 0 ? u : 1 - u, v); }); for (let i = 1; i < 7; i++) seg > 0 ? idx.push(b, b + i + 1, b + i) : idx.push(b, b + i, b + i + 1); };
    p.forEach((a, i) => { const c = p[(i + 1) % 8], b = pos.length / 3, dx = (c[0] - a[0]) * w, dy = (c[1] - a[1]) * h, l = Math.hypot(dx, dy), n = [-dy / l, dx / l]; [[a, 1], [c, 1], [c, -1], [a, -1]].forEach(([q, s]) => { pos.push((q[0] - .5) * w, (q[1] - .5) * h, s * z / 2); nor.push(n[0], n[1], 0); uv.push(0, 0); }); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); });
    const nl = idx.length; faccia(1); faccia(-1);
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    g.addGroup(0, nl, 0); g.addGroup(nl, 18, 4); g.addGroup(nl + 18, 18, 5);
    return g;
  }

  function creaCarta(fronte, retro, rarita, w = 1, h = 1.4) {
    const bordo = new T.MeshStandardMaterial({ color: COL_RARITA[rarita], emissive: COL_RARITA[rarita], emissiveIntensity: .5, metalness: .6, roughness: .35 });
    const mF = new T.MeshStandardMaterial({ map: fronte, roughness: .45, metalness: .1, emissive: 0xffffff, emissiveMap: fronte, emissiveIntensity: .18 });
    const mR = new T.MeshStandardMaterial({ map: retro, roughness: .5, metalness: .1, emissive: 0xffffff, emissiveMap: retro, emissiveIntensity: .15 });
    const mesh = new T.Mesh(geoCarta(w, h, .035), [bordo, bordo, bordo, bordo, mF, mR]);
    mesh.userData.materiali = [bordo, mF, mR];
    [bordo, mF, mR, mesh.geometry].forEach(tieni);   // le copie (cloni) usano gli stessi materiali
    return mesh;
  }

  // Quando un effetto finisce e viene tolto dalla scena, libero geometrie, materiali e texture:
  // senza questo la memoria della scheda video cresceva a ogni attacco e il gioco rallentava sempre di più.
  function libera(o) {
    o.traverse(x => {
      if (x.geometry && !(x.geometry.userData && x.geometry.userData.tieni)) x.geometry.dispose();
      if (x.material) [].concat(x.material).forEach(m => {
        if (m.userData && m.userData.tieni) return;
        for (const k of ["map", "emissiveMap", "alphaMap"]) { const t = m[k]; if (t && !(t.userData && t.userData.tieni)) t.dispose(); }
        m.dispose();
      });
    });
  }

  function aloneSprite(colore, scala) {
    const s = new T.Sprite(new T.SpriteMaterial({ map: puntino(), color: colore, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: .8 }));
    s.scale.set(scala, scala, 1);
    return s;
  }

  // ---------------- Base comune: renderer, animazioni, particelle ----------------
  // ============================================================
  //  EFFETTI NUOVI (dic 2026): bagliore, particelle sulla scheda grafica, fulmini, raggi, fuoco, cura, esplosioni.
  //  Tutto disegnato con il codice (shader): niente immagini da fuori.
  //  - Bagliore (bloom): la scena si disegna in una texture; le parti più luminose si sfocano a più risoluzioni e si
  //    sommano sopra. È quello che fa "brillare" fuoco, fulmini ed energia.
  //  - Particelle: un'unica geometria con migliaia di quadratini; posizione, colore e vita le calcola la scheda grafica
  //    (vertex shader) dal momento in cui nascono: il processore scrive solo i dati di partenza.
  // ============================================================
  const QUAD = new T.PlaneGeometry(1, 1); tieni(QUAD);
  const VS_SCHERMO = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy * 2.0, 0.0, 1.0); }";
  const GL_RUMORE = `
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float rumore(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }`;

  class Bagliore {
    constructor(r) {
      this.r = r; this.forza = .9; this.aberr = 0; this.lampo = 0;
      const gl2 = r.capabilities.isWebGL2, ext = n => { try { return !!r.extensions.get(n); } catch (e) { return false; } };
      this.hdr = gl2 ? (ext("EXT_color_buffer_float") || ext("EXT_color_buffer_half_float")) : (ext("OES_texture_half_float") && ext("EXT_color_buffer_half_float"));
      const tipo = this.hdr ? T.HalfFloatType : T.UnsignedByteType;
      const opz = { type: tipo, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false };
      this.scena = (gl2 && this.hdr && T.WebGLMultisampleRenderTarget && imp.qualita === "alta") ? new T.WebGLMultisampleRenderTarget(4, 4, { type: tipo, format: T.RGBAFormat }) : new T.WebGLRenderTarget(4, 4, { type: tipo, format: T.RGBAFormat });
      if (this.scena.samples !== undefined) this.scena.samples = 4;
      this.livelli = imp.qualita === "alta" ? 5 : 4;
      this.giu = []; this.su = [];
      for (let i = 0; i < this.livelli; i++) { this.giu.push(new T.WebGLRenderTarget(4, 4, opz)); this.su.push(new T.WebGLRenderTarget(4, 4, opz)); }
      const mat = (fs, u) => new T.ShaderMaterial({ vertexShader: VS_SCHERMO, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
      this.mSoglia = mat(`uniform sampler2D tMappa; uniform vec2 uTexel; uniform float uSoglia; uniform float uScala; varying vec2 vUv;
        void main(){ vec3 c = (texture2D(tMappa, vUv + uTexel * vec2(-.5,-.5)).rgb + texture2D(tMappa, vUv + uTexel * vec2(.5,-.5)).rgb
          + texture2D(tMappa, vUv + uTexel * vec2(-.5,.5)).rgb + texture2D(tMappa, vUv + uTexel * vec2(.5,.5)).rgb) * .25;
          c = clamp(c, 0.0, 48.0);   // niente valori infiniti: rovinerebbero tutto il bagliore
          float l = max(c.r, max(c.g, c.b)); float m = max(0.0, l - uSoglia); m = m * m / (m + .25);
          gl_FragColor = vec4(c * (m / max(l, 1e-4)) * uScala, 1.0); }`, { tMappa: { value: null }, uTexel: { value: new T.Vector2() }, uSoglia: { value: this.hdr ? 1.0 : .72 }, uScala: { value: this.hdr ? 1 : 2.5 } });
      this.mGiu = mat(`uniform sampler2D tMappa; uniform vec2 uTexel; varying vec2 vUv;
        void main(){ vec3 s = texture2D(tMappa, vUv).rgb * 4.0;
          s += texture2D(tMappa, vUv + uTexel * vec2(-1.0,-1.0)).rgb + texture2D(tMappa, vUv + uTexel * vec2(1.0,-1.0)).rgb;
          s += texture2D(tMappa, vUv + uTexel * vec2(-1.0,1.0)).rgb + texture2D(tMappa, vUv + uTexel * vec2(1.0,1.0)).rgb;
          gl_FragColor = vec4(s / 8.0, 1.0); }`, { tMappa: { value: null }, uTexel: { value: new T.Vector2() } });
      this.mSu = mat(`uniform sampler2D tMappa; uniform sampler2D tAlto; uniform vec2 uTexel; varying vec2 vUv;
        void main(){ vec3 s = texture2D(tMappa, vUv + uTexel * vec2(-2.0, 0.0)).rgb + texture2D(tMappa, vUv + uTexel * vec2(2.0, 0.0)).rgb;
          s += texture2D(tMappa, vUv + uTexel * vec2(0.0, -2.0)).rgb + texture2D(tMappa, vUv + uTexel * vec2(0.0, 2.0)).rgb;
          s += (texture2D(tMappa, vUv + uTexel * vec2(-1.0,-1.0)).rgb + texture2D(tMappa, vUv + uTexel * vec2(1.0,-1.0)).rgb
            + texture2D(tMappa, vUv + uTexel * vec2(-1.0,1.0)).rgb + texture2D(tMappa, vUv + uTexel * vec2(1.0,1.0)).rgb) * 2.0;
          gl_FragColor = vec4(s / 12.0 + texture2D(tAlto, vUv).rgb, 1.0); }`, { tMappa: { value: null }, tAlto: { value: null }, uTexel: { value: new T.Vector2() } });
      this.mFinale = mat(`uniform sampler2D tScena; uniform sampler2D tBagliore; uniform float uForza; uniform float uAberr; uniform float uLampo; varying vec2 vUv;
        vec3 comprimi(vec3 c){ return mix(c, 1.0 - (1.0 - .82) * exp(-(c - .82) / (1.0 - .82)), step(.82, c)); }
        vec3 inSRGB(vec3 c){ c = clamp(c, 0.0, 1.0); return mix(pow(c, vec3(.41666)) * 1.055 - .055, c * 12.92, vec3(lessThanEqual(c, vec3(.0031308)))); }
        void main(){
          vec4 s = texture2D(tScena, vUv);
          if (uAberr > 0.0) { vec2 d = (vUv - .5) * uAberr; s.r = texture2D(tScena, vUv + d).r; s.b = texture2D(tScena, vUv - d).b; }
          vec3 b = texture2D(tBagliore, vUv).rgb * uForza;
          vec3 c = comprimi(s.rgb + b) + uLampo;
          float a = max(s.a, clamp(max(b.r, max(b.g, b.b)) + uLampo, 0.0, 1.0));
          gl_FragColor = vec4(inSRGB(c), a); }`, { tScena: { value: null }, tBagliore: { value: null }, uForza: { value: 1 }, uAberr: { value: 0 }, uLampo: { value: 0 } });
      this.quad = new T.Mesh(QUAD, this.mFinale); this.quad.frustumCulled = false;
      this.scenaQ = new T.Scene(); this.scenaQ.add(this.quad);
      this.camQ = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      this._dim = new T.Vector2();
    }
    _passo(m, dest) { this.quad.material = m; this.r.setRenderTarget(dest); this.r.render(this.scenaQ, this.camQ); }
    render(scena, cam) {
      const r = this.r, d = r.getDrawingBufferSize(this._dim);
      if (this.scena.width !== d.x || this.scena.height !== d.y) {
        this.scena.setSize(d.x, d.y);
        let w = d.x, h = d.y;
        for (let i = 0; i < this.livelli; i++) { w = Math.max(2, Math.round(w / 2)); h = Math.max(2, Math.round(h / 2)); this.giu[i].setSize(w, h); this.su[i].setSize(w, h); }
      }
      r.setRenderTarget(this.scena); r.clear(); r.render(scena, cam);
      const tx = rt => new T.Vector2(1 / rt.width, 1 / rt.height);
      this.mSoglia.uniforms.tMappa.value = this.scena.texture; this.mSoglia.uniforms.uTexel.value = tx(this.scena);
      this._passo(this.mSoglia, this.giu[0]);
      for (let i = 1; i < this.livelli; i++) { this.mGiu.uniforms.tMappa.value = this.giu[i - 1].texture; this.mGiu.uniforms.uTexel.value = tx(this.giu[i - 1]); this._passo(this.mGiu, this.giu[i]); }
      let basso = this.giu[this.livelli - 1];
      for (let i = this.livelli - 2; i >= 0; i--) {
        this.mSu.uniforms.tMappa.value = basso.texture; this.mSu.uniforms.tAlto.value = this.giu[i].texture; this.mSu.uniforms.uTexel.value = tx(basso);
        this._passo(this.mSu, this.su[i]); basso = this.su[i];
      }
      const u = this.mFinale.uniforms;
      u.tScena.value = this.scena.texture; u.tBagliore.value = basso.texture; u.uForza.value = this.forza; u.uAberr.value = this.aberr; u.uLampo.value = this.lampo;
      this._passo(this.mFinale, null);
    }
    distruggi() { [this.scena, ...this.giu, ...this.su].forEach(t => t.dispose()); [this.mSoglia, this.mGiu, this.mSu, this.mFinale].forEach(m => m.dispose()); }
  }

  // Particelle: tipo 0 bagliore, 1 scintilla (allungata nel verso in cui vola), 2 fumo, 3 fiamma, 4 brace
  // dic 2026: dal 5 in su sono forme disegnate dalla scheda grafica (al posto delle emoji): ruotano piano mentre volano
  const P_TIPI = { bagliore: 0, scintilla: 1, fumo: 2, fiamma: 3, brace: 4, cubo: 5, stella: 6, petalo: 7, bolla: 8, goccia: 9, fiocco: 10, cuore: 11, rombo: 12, runa: 13, croce: 14, su: 15, giu: 16 };
  const SOLIDE = new Set(["cubo", "petalo", "rombo", "goccia", "cuore"]);   // queste vanno disegnate "piene" (non luminose)
  const VS_PART = `attribute vec3 aPos; attribute vec3 aVel; attribute vec4 aCol; attribute vec4 aVita; attribute vec4 aFis;
    uniform float uT; varying vec2 vUv; varying vec4 vCol; varying float vK; varying float vTipo; varying float vSeme;
    void main(){
      float t = uT - aVita.x; float k = t / max(aVita.y, 1e-4);
      vUv = uv; vTipo = aVita.w; vSeme = aFis.w; vK = k; vCol = aCol;
      if (k < 0.0 || k > 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      float att = aFis.y, f = att > .001 ? (1.0 - exp(-att * t)) / att : t;
      vec3 p = aPos + aVel * f - vec3(0.0, .5 * aFis.x * t * t, 0.0);
      vec3 v = aVel * exp(-att * t) - vec3(0.0, aFis.x * t, 0.0);
      if ((aVita.w > 1.5 && aVita.w < 3.5) || abs(aVita.w - 7.0) < .5 || abs(aVita.w - 10.0) < .5) { p.x += sin(t * 6.0 + aFis.w * 31.0) * .08 * t; p.z += cos(t * 5.0 + aFis.w * 17.0) * .06 * t; }
      float dim = aVita.z * mix(1.0, aFis.z, k);
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      vec2 c = position.xy;
      if (aVita.w > .5 && aVita.w < 1.5) {
        vec2 d = (modelViewMatrix * vec4(v, 0.0)).xy; float lv = length(d);
        vec2 dir = lv > 1e-4 ? d / lv : vec2(1.0, 0.0), n = vec2(-dir.y, dir.x);
        mv.xy += dir * c.x * (dim + lv * .045) + n * c.y * dim * .28;
      } else {
        float a = aVita.w > 14.5 ? (aVita.w > 15.5 ? 3.1416 : 0.0) : aFis.w * 6.2831 + t * (aFis.w - .5) * 2.5;
        mv.xy += vec2(c.x * cos(a) - c.y * sin(a), c.x * sin(a) + c.y * cos(a)) * dim;
      }
      gl_Position = projectionMatrix * mv;
    }`;
  const GL_FORME = `
    float stella5(vec2 p, float r, float rf){ const vec2 k1 = vec2(.809016994, -.587785252); const vec2 k2 = vec2(-.809016994, -.587785252);
      p.x = abs(p.x); p -= 2.0 * max(dot(k1, p), 0.0) * k1; p -= 2.0 * max(dot(k2, p), 0.0) * k2; p.x = abs(p.x); p.y -= r;
      vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0.0, 1.0); float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r);
      return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y); }
    float cuoreF(vec2 p){ p.x = abs(p.x); p.y += .55;
      if (p.y + p.x > 1.0) return sqrt(dot(p - vec2(.25, .75), p - vec2(.25, .75))) - .35355;
      vec2 m = p - .5 * max(p.x + p.y, 0.0); return sqrt(min(dot(p - vec2(0.0, 1.0), p - vec2(0.0, 1.0)), dot(m, m))) * sign(p.x - p.y); }
    float forma(vec2 q, float t){
      float r = length(q);
      if (t < 5.5) return max(abs(q.x), abs(q.y)) - .36;                                                  // cubo
      if (t < 6.5) return stella5(vec2(q.x, -q.y) * 1.0, .42, .45);                                       // stella
      if (t < 7.5) return max(length(q - vec2(.2, 0.0)), length(q + vec2(.2, 0.0))) - .42;               // petalo
      if (t < 8.5) return abs(r - .36) - .03;                                                              // bolla
      if (t < 9.5) { vec2 p = q + vec2(0.0, .1); return p.y > 0.0 ? max(abs(p.x) - .25 * (1.0 - p.y / .44), p.y - .44) : length(p) - .25; }   // goccia
      if (t < 10.5) { float an = mod(atan(q.y, q.x) + .5236, 1.0472) - .5236; vec2 p = r * vec2(cos(an), sin(an));
        float b = max(abs(p.y) - .035, p.x - .42), v = max(abs(abs(p.y) - (p.x - .2)) - .03, max(.2 - p.x, p.x - .34)); return min(min(b, v), r - .08); }   // fiocco
      if (t < 11.5) return cuoreF(q * 1.55) / 1.55;                                                        // cuore
      if (t < 12.5) return (abs(q.x) * 1.35 + abs(q.y)) / 1.35 - .3;                                       // rombo
      if (t < 13.5) return min(abs(r - .34) - .035, (abs(q.x) + abs(q.y)) - .12);                          // runa
      if (t < 14.5) return min(max(abs(q.x) - .1, abs(q.y) - .38), max(abs(q.x) - .38, abs(q.y) - .1));  // croce
      return max(abs(q.y + abs(q.x) * .8 - .1) - .08, abs(q.x) - .36);                                    // freccia
    }`;
  const FS_PART = `uniform float uAdd; varying vec2 vUv; varying vec4 vCol; varying float vK; varying float vTipo; varying float vSeme;
    ${GL_RUMORE}
    ${GL_FORME}
    void main(){
      vec2 q = vUv - .5; float d = length(q) * 2.0, a, vi = clamp(1.0 - vK, 0.0, 1.0); vec3 col = vCol.rgb;
      if (vTipo < .5) { a = (exp(-d * d * 5.0) * .7 + exp(-d * d * 28.0)) * vi * vi * smoothstep(0.0, .06, vK + .001); }
      else if (vTipo < 1.5) { a = exp(-q.x * q.x * 7.0 - q.y * q.y * 26.0) * vi; col = mix(col, vec3(1.0), exp(-q.y * q.y * 120.0) * .7); }
      else if (vTipo < 2.5) { float n = rumore(q * 3.5 + vSeme * 13.0 + vK * 1.5); a = smoothstep(1.0, .15, d + (n - .5) * .5) * sin(vK * 3.1416) * .5; }
      else if (vTipo < 3.5) { float n = rumore(q * 4.5 + vec2(vSeme * 9.0, -vK * 3.0));
        a = smoothstep(1.0, 0.0, d + (n - .5) * .7) * pow(vi, .6);
        col = mix(mix(vec3(1.0, .96, .82), col, smoothstep(0.0, .3, vK)), vec3(.45, .06, .02), smoothstep(.3, 1.0, vK)); }
      else if (vTipo < 4.5) { a = exp(-d * d * 9.0) * (.55 + .45 * sin(vK * 70.0 + vSeme * 40.0)) * vi; }
      else {
        float f = forma(q, vTipo), bordo = smoothstep(.0, -.035, f);
        a = smoothstep(.012, -.012, f) * sqrt(vi) * smoothstep(0.0, .06, vK + .001);
        if (vTipo < 5.5) col *= mix(.62, 1.0 + .25 * q.y - .12 * q.x, step(-.27, -max(abs(q.x), abs(q.y))));   // cubetto: bordo scuro, luce dall'alto
        else if (vTipo > 7.5 && vTipo < 8.5) { a = max(a, exp(-dot(q + vec2(.13, -.13), q + vec2(.13, -.13)) * 300.0) * sqrt(vi)); }   // bolla: riflesso
        else col *= .75 + .45 * bordo;
      }
      if (a < .004) discard;
      if (uAdd > .5) gl_FragColor = vec4(col * a * vCol.a, 0.0); else gl_FragColor = vec4(col * vCol.a, a);
    }`;
  class Particelle {
    constructor(scena, n, additive) {
      this.n = n; this.i = 0; this.t = 0; this.min = Infinity; this.max = -1;
      const g = new T.InstancedBufferGeometry();
      g.index = QUAD.index; g.attributes.position = QUAD.attributes.position; g.attributes.uv = QUAD.attributes.uv;
      const att = (nome, k) => { const a = new T.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(T.DynamicDrawUsage); g.setAttribute(nome, a); return a; };
      this.aPos = att("aPos", 3); this.aVel = att("aVel", 3); this.aCol = att("aCol", 4); this.aVita = att("aVita", 4); this.aFis = att("aFis", 4);
      for (let k = 0; k < n; k++) this.aVita.array[k * 4 + 1] = -1;   // tutte "morte"
      g.instanceCount = n;
      this.m = new T.ShaderMaterial({ vertexShader: VS_PART, fragmentShader: FS_PART, uniforms: { uT: { value: 0 }, uAdd: { value: additive ? 1 : 0 } },
        transparent: true, depthWrite: false, blending: additive ? T.CustomBlending : T.NormalBlending });
      if (additive) { this.m.blendSrc = T.OneFactor; this.m.blendDst = T.OneFactor; this.m.blendSrcAlpha = T.ZeroFactor; this.m.blendDstAlpha = T.OneFactor; }
      this.mesh = new T.Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = additive ? 6 : 5;
      tieni(this.mesh); tieni(g); tieni(this.m);
      scena.add(this.mesh);
    }
    // una particella: p posizione, v velocità, col colore (hex), I intensità (>1 = brilla col bagliore), vita in secondi
    emetti(p, v, { col = 0xffffff, I = 1, vita = .8, dim = .1, tipo = 0, g = 0, att = 0, cresce = 1, ritardo = 0 } = {}) {
      const k = this.i; this.i = (this.i + 1) % this.n;
      const c = _col.setHex(col);
      this.aPos.array.set([p.x, p.y, p.z], k * 3); this.aVel.array.set([v.x, v.y, v.z], k * 3);
      this.aCol.array.set([c.r, c.g, c.b, I], k * 4);
      this.aVita.array.set([this.t + ritardo, vita, dim, typeof tipo === "string" ? P_TIPI[tipo] : tipo], k * 4);
      this.aFis.array.set([g, att, cresce, Math.random()], k * 4);
      this.min = Math.min(this.min, k); this.max = Math.max(this.max, k);
    }
    aggiorna(dt) {
      this.t += dt; this.m.uniforms.uT.value = this.t;
      if (this.max < 0) return;
      for (const a of [this.aPos, this.aVel, this.aCol, this.aVita, this.aFis]) { a.updateRange.offset = this.min * a.itemSize; a.updateRange.count = (this.max - this.min + 1) * a.itemSize; a.needsUpdate = true; }
      this.min = Infinity; this.max = -1;
    }
  }
  const _col = new T.Color();
  const _qa = new T.Quaternion(), _qb = new T.Quaternion(), _asseY = new T.Vector3(0, 1, 0);

  // Nastro sempre rivolto alla telecamera lungo una linea spezzata (fulmini, raggi): uv.x lungo, uv.y attraverso
  function nastro(punti, largh, cam, geo) {
    const n = punti.length, pos = new Float32Array(n * 6), uv = new Float32Array(n * 4), idx = [];
    const tan = new T.Vector3(), verso = new T.Vector3(), lato = new T.Vector3();
    for (let i = 0; i < n; i++) {
      const p = punti[i], a = punti[Math.max(0, i - 1)], b = punti[Math.min(n - 1, i + 1)];
      tan.subVectors(b, a).normalize(); verso.subVectors(cam.position, p).normalize();
      lato.crossVectors(tan, verso).normalize().multiplyScalar(typeof largh === "function" ? largh(i / (n - 1)) : largh);
      pos.set([p.x + lato.x, p.y + lato.y, p.z + lato.z, p.x - lato.x, p.y - lato.y, p.z - lato.z], i * 6);
      uv.set([i / (n - 1), 0, i / (n - 1), 1], i * 4);
      if (i < n - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    geo = geo || new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setAttribute("uv", new T.BufferAttribute(uv, 2)); geo.setIndex(idx);
    return geo;
  }
  const FS_NASTRO = `uniform vec3 uCol; uniform float uI; uniform float uT; uniform float uRumore; varying vec2 vUv;
    ${GL_RUMORE}
    void main(){
      float y = vUv.y * 2.0 - 1.0, n = uRumore > 0.0 ? rumore(vec2(vUv.x * 14.0 - uT * 9.0, y * 2.0)) : .5;
      float nucleo = exp(-y * y * 26.0), alone = exp(-abs(y) * 3.2) * (.55 + uRumore * (n - .5) * 1.4);
      float bordi = smoothstep(0.0, .04, vUv.x) * smoothstep(1.0, .96, vUv.x);
      vec3 c = (uCol * alone * 1.3 + vec3(1.0) * nucleo * 1.6) * uI * bordi;
      gl_FragColor = vec4(c, 0.0);
    }`;
  const VS_UV = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
  function matNastro(colore, I = 2, rumore = 0) {
    const m = new T.ShaderMaterial({ vertexShader: VS_UV, fragmentShader: FS_NASTRO, uniforms: { uCol: { value: new T.Color(colore) }, uI: { value: I }, uT: { value: 0 }, uRumore: { value: rumore } },
      transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending });
    m.blendSrc = T.OneFactor; m.blendDst = T.OneFactor; m.blendSrcAlpha = T.ZeroFactor; m.blendDstAlpha = T.OneFactor;
    return m;
  }
  // linea spezzata di un fulmine: si divide a metà più volte spostando il punto di mezzo (più corto il pezzo, meno si sposta)
  function spezzata(a, b, livelli = 5, forza = .5) {
    let punti = [a.clone(), b.clone()];
    let ampiezza = a.distanceTo(b) * forza * .5;
    for (let l = 0; l < livelli; l++) {
      const nuovi = [punti[0]];
      for (let i = 0; i < punti.length - 1; i++) {
        const m = punti[i].clone().lerp(punti[i + 1], .5);
        m.add(new T.Vector3((Math.random() - .5) * ampiezza, (Math.random() - .5) * ampiezza * .7, (Math.random() - .5) * ampiezza * .5));
        nuovi.push(m, punti[i + 1]);
      }
      punti = nuovi; ampiezza *= .52;
    }
    return punti;
  }
  // anello o guscio che si allarga (onda d'urto)
  const FS_ANELLO = `uniform vec3 uCol; uniform float uK; uniform float uI; varying vec2 vUv;
    void main(){ float r = length(vUv - .5) * 2.0, d1 = (r - uK) * (9.0 + uK * 4.0), d2 = (r - uK) * 30.0, banda = exp(-d1 * d1) + exp(-d2 * d2) * .8;
      gl_FragColor = vec4(uCol * banda * uI * (1.0 - uK), 0.0); }`;
  const FS_GUSCIO = `uniform vec3 uCol; uniform float uK; uniform float uI; varying vec3 vN; varying vec3 vV;
    void main(){ float f = pow(clamp(1.0 - abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0), 2.5); gl_FragColor = vec4(uCol * f * uI * (1.0 - uK) * (1.0 - uK), 0.0); }`;
  const VS_FRESNEL = "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }";
  function matAdditivo(vs, fs, u) {
    const m = new T.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending });
    m.blendSrc = T.OneFactor; m.blendDst = T.OneFactor; m.blendSrcAlpha = T.ZeroFactor; m.blendDstAlpha = T.OneFactor;
    return m;
  }
  // colonna di luce morbida (cura, energia): sfuma verso l'alto e ha delle bande che salgono
  const FS_COLONNA = `uniform vec3 uCol; uniform float uI; uniform float uT; varying vec2 vUv;
    void main(){ float su = clamp(1.0 - vUv.y, 0.0, 1.0), bande = .6 + .4 * sin(vUv.y * 22.0 - uT * 9.0 + vUv.x * 6.2831 * 3.0);
      gl_FragColor = vec4(uCol * pow(clamp(su, 0.0, 1.0), 1.6) * bande * uI, 0.0); }`;
  const casuale = (a, b) => a + Math.random() * (b - a);
  const sfera = s => { const a = Math.random() * Math.PI * 2, b = Math.acos(2 * Math.random() - 1); return new T.Vector3(Math.sin(b) * Math.cos(a) * s, Math.cos(b) * s, Math.sin(b) * Math.sin(a) * s); };
  const piuChiaro = (c, k) => _col.setHex(c).lerp(new T.Color(0xffffff), k).getHex();
  const numCol = c => typeof c === "number" ? c : typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c) ? parseInt(c.slice(1), 16) : 0xffffff;
  const rgb = c => [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255];
  const luminosita = c => { const [r, g, b] = rgb(c); return .3 * r + .59 * g + .11 * b; };
  const caldo = c => { const [r, g, b] = rgb(c); return r > .6 && r > g * 1.25 && r > b * 1.6; };   // rosso, arancio, giallo: fuoco
  const qualitaFx = () => imp.qualita === "bassa" ? .45 : imp.qualita === "media" ? .7 : 1;
  // ============================================================
  //  TEMI DELLE SERIE (dic 2026): ogni serie ha le sue forme e il suo "colpo di scena".
  //  Nei colpi una parte delle particelle prende la forma del tema (cubetti per Minecraft, petali per il Giappone,
  //  bolle per SpongeBob…), e nei colpi grossi parte anche l'effetto tipico della serie (fumo delle gomme per Cars,
  //  cerchio magico per i Maghi, fiamme e fumo nero per i Demoni…).
  //  forme: le forme del tema · colori: la sua tavolozza (se manca, il colore della mossa) · quota: quante particelle
  //  diventano forme (0,35 = una su tre circa) · extra: l'effetto dei colpi grossi.
  // ============================================================
  const ARCOBALENO = [0xff2e46, 0xff9a1f, 0xffd90f, 0x3adc7a, 0x2a8adf, 0x9b4dff];
  const TEMI = {
    eroi:       { forme: ["stella"], colori: [0xffd04a, 0x4c95ff, 0xff2e46], extra: "fumetto" },
    db:         { forme: ["cubo"], colori: [0x8a6a4a, 0x6a5a4a], quota: .25, extra: "ki" },
    dei:        { forme: ["stella", "runa"], colori: [0xf2c14e, 0xfff0b0], extra: "raggiOro" },
    nueve:      { forme: ["rombo"], colori: [0xf2c14e], quota: .25, extra: "neon" },
    maghi:      { forme: ["stella", "runa"], extra: "cerchioMagico" },
    demoni:     { forme: ["runa"], colori: [0xff2e2e], quota: .2, extra: "inferno" },
    mestieri:   { forme: ["cubo"], colori: [0x9aa3ad, 0xc8ccd2], quota: .3, extra: "officina" },
    simpson:    { forme: ["bolla", "stella"], colori: [0xff8fc8, 0xffd90f], extra: "stelle" },
    barbapapa:  { forme: ["cuore", "bolla"], colori: [0xff8fc8, 0x9ad8ff, 0xffd04a, 0xb88aff], extra: "bolle" },
    starwars:   { forme: ["runa"], quota: .2, extra: "laser" },
    elementi:   { forme: null, extra: "elemento" },
    creature:   { forme: ["petalo"], colori: [0x4a2a6a, 0x2a1a3a], quota: .3, extra: "notte" },
    cyborg:     { forme: ["cubo"], colori: [0x38e0ff, 0xff3fa4], quota: .35, luce: true, extra: "glitch" },
    carte:      { forme: ["rombo", "cuore"], colori: [0xd8283a, 0xf2c14e], extra: "mazzo" },
    paesi:      { forme: ["cubo"], colori: ARCOBALENO, quota: .4, extra: "coriandoli" },
    farwest:    { forme: null, extra: "polvere" },
    apocalisse: { forme: ["cubo"], colori: [0x5a5a52, 0x3a3a34], quota: .3, extra: "tossico" },
    giappone:   { forme: ["petalo"], colori: [0xffb8d8, 0xff8fb8, 0xffe0ee], quota: .4, extra: "sakura" },
    circo:      { forme: ["stella", "cubo"], colori: ARCOBALENO, quota: .4, extra: "coriandoli" },
    inutili:    { forme: ["bolla"], colori: [0xffffff, 0xffe0c8], quota: .3, extra: "nuvole" },
    colori:     { forme: ["goccia", "cubo"], colori: ARCOBALENO, quota: .45, extra: "vernice" },
    arte:       { forme: ["goccia"], colori: [0xd8a84a, 0x2a6adf, 0xd8283a, 0xffd90f], quota: .35, extra: "vernice" },
    ospiti:     { forme: ["rombo", "cuore", "stella"], colori: [0xffffff, 0xd8283a, 0x1a1a2a], extra: "mazzo" },
    pirati:     { forme: ["goccia", "rombo"], colori: [0x4fb8ff, 0xf2c14e], quota: .35, extra: "mare" },
    folklore:   { forme: ["petalo"], colori: [0x6f8f3a, 0x8a6a2a, 0xa8c85a], quota: .35, extra: "foglie" },
    sogni:      { forme: ["stella", "bolla"], colori: [0xb8a8ff, 0xffffff, 0x8a9aff], extra: "sogno" },
    norrena:    { forme: ["fiocco", "runa"], colori: [0xcfe8ff, 0x8fb8d8], extra: "neve" },
    arcade:     { forme: ["cubo"], colori: [0xff3fa4, 0x3fd8ff, 0xffd90f, 0x7dff5a], quota: .55, luce: true, extra: "pixel" },
    commedia:   { forme: ["rombo"], colori: [0xd8283a, 0x2f9a4a, 0xffd04a, 0x2a6adf], quota: .4, extra: "coriandoli" },
    alieni:     { forme: ["runa", "bolla"], colori: [0x7dff5a, 0xc8ffb0], extra: "ufo" },
    natale:     { forme: ["fiocco", "stella"], colori: [0xffffff, 0xf2c14e, 0xd8283a], extra: "neve" },
    rickmorty:  { forme: ["goccia", "bolla"], colori: [0x97ce4c, 0xc8ff7a], extra: "portale" },
    spongebob:  { forme: ["bolla"], colori: [0xcff0ff, 0xffffff], quota: .45, extra: "bolle" },
    winx:       { forme: ["stella", "cuore", "petalo"], colori: [0xff6ad8, 0xffd0f4, 0xb8a0ff], extra: "glitter" },
    ninjago:    { forme: ["cubo"], quota: .3, extra: "elemento" },
    minecraft:  { forme: ["cubo"], quota: .55, extra: "cubi" },
    cars:       { forme: null, extra: "gomme" },
    brand:      { forme: ["rombo", "stella"], colori: [0xd8b25a, 0xffffff, 0x1a1a22], quota: .35, extra: "paparazzi" },
  };
  // l'effetto tipico della serie nei colpi grossi: ar = arena, p = punto del colpo, c = colore della mossa, f = forza (0,5–1,6)
  const forma = (P, nome, p, v, o) => (SOLIDE.has(nome) ? P.fumo : P.luce).emetti(p, v, Object.assign({ tipo: nome, I: SOLIDE.has(nome) ? 1 : 1.8 }, o));
  const scelta = a => a[Math.floor(Math.random() * a.length)];
  const EXTRA = {
    fumetto(ar, p, c, f) { const P = ar.px; for (let i = 0; i < 18 * f; i++) { const a = i / (18 * f) * Math.PI * 2; P.luce.emetti(p, V(Math.cos(a) * 9, Math.sin(a) * 7, 0), { col: 0xffffff, I: 2.4, vita: .18, dim: .07, tipo: "scintilla", att: 6 }); }
      for (let i = 0; i < 6 * f; i++) forma(P, "stella", p, sfera(casuale(1.5, 3)).add(V(0, 1, 0)), { col: scelta([0xffd04a, 0xffffff]), vita: casuale(.5, .8), dim: casuale(.14, .22), g: 4 }); },
    ki(ar, p, c, f) { const P = ar.px; for (let i = 0; i < 14 * f; i++) forma(P, "cubo", p.clone().add(sfera(.2)), sfera(casuale(2, 4.5)).add(V(0, 2, 0)), { col: scelta([0x8a6a4a, 0x6a5a4a, 0xa88a6a]), vita: casuale(.6, 1), dim: casuale(.07, .14), g: 9, att: .3 });
      for (let i = 0; i < 8; i++) P.fumo.emetti(V(p.x, .15, p.z).add(sfera(.4)), sfera(1).setY(.3), { col: 0xb8a888, vita: casuale(.8, 1.3), dim: .4, tipo: "fumo", att: 2, cresce: 2.5 }); },
    raggiOro(ar, p, c, f) { const P = ar.px; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; P.luce.emetti(p, V(Math.cos(a) * 5, Math.sin(a) * 5, 0), { col: 0xfff0b0, I: 2.6, vita: .3, dim: .12, tipo: "scintilla", att: 4 }); }
      for (let i = 0; i < 6; i++) forma(P, "stella", p.clone().add(sfera(.4)), V(0, casuale(1, 2), 0), { col: 0xf2c14e, I: 2.2, vita: casuale(.6, 1), dim: casuale(.1, .18), att: 1 }); },
    neon(ar, p, c, f) { const P = ar.px; for (let i = 0; i < 20 * f; i++) P.luce.emetti(p, sfera(casuale(3, 7)), { col: i % 2 ? 0xff3fa4 : 0x3fd8ff, I: 2.8, vita: casuale(.2, .45), dim: .05, tipo: "scintilla", g: 6, att: 1.5 });
      for (let i = 0; i < 6; i++) P.fumo.emetti(p.clone().add(sfera(.3)), sfera(.6).add(V(0, .6, 0)), { col: 0x3a3a44, vita: casuale(1, 1.6), dim: .45, tipo: "fumo", att: 1.5, cresce: 2.4 }); },
    cerchioMagico(ar, p, c, f) { const P = ar.px, b = V(p.x, .06, p.z); ar.nOnda(b, c, 1.6 * f + .6, 800);
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, r = .8 * f + .3; forma(P, i % 3 ? "stella" : "runa", V(b.x + Math.cos(a) * r, .1, b.z + Math.sin(a) * r * .7), V(0, casuale(1, 2), 0), { col: piuChiaro(c, .3), I: 2.2, vita: casuale(.6, 1), dim: casuale(.1, .16), att: 1 }); } },
    inferno(ar, p, c, f) { const P = ar.px; ar.nFuoco(V(p.x, .3, p.z), { colore: 0xff3a1a, dur: 450 + 250 * f, larg: .45, forza: .8 });
      for (let i = 0; i < 10 * f; i++) P.fumo.emetti(p.clone().add(sfera(.3)), sfera(.8).add(V(0, 1, 0)), { col: 0x140808, vita: casuale(1, 1.6), dim: .5, tipo: "fumo", att: 1.5, cresce: 2.6 }); },
    officina(ar, p, c, f) { const P = ar.px; for (let i = 0; i < 24 * f; i++) { const v = sfera(casuale(4, 8)); v.y = Math.abs(v.y); P.luce.emetti(p, v, { col: 0xffb35a, I: 3, vita: casuale(.3, .7), dim: .04, tipo: "scintilla", g: 10, att: .8 }); }
      for (let i = 0; i < 6; i++) forma(P, "cubo", p, sfera(casuale(2, 3.5)).add(V(0, 1.5, 0)), { col: 0x9aa3ad, vita: .9, dim: casuale(.06, .1), g: 9 }); },
    stelle(ar, p, c, f) { const P = ar.px; for (let i = 0; i < 10 * f; i++) forma(P, i % 2 ? "stella" : "bolla", p, sfera(casuale(1.5, 3.2)).add(V(0, 1, 0)), { col: i % 2 ? 0xffd90f : 0xff8fc8, I: 2, vita: casuale(.6, 1), dim: casuale(.12, .22), g: 3 }); },
    bolle(ar, p, c, f) { const P = ar.px; for (let i = 0; i < 16 * f; i++) forma(P, "bolla", p.clone().add(sfera(.3)), sfera(casuale(.5, 1.4)).add(V(0, 1.2, 0)), { col: scelta([0xcff0ff, 0xffffff, piuChiaro(c, .5)]), I: 1.6, vita: casuale(1, 1.6), dim: casuale(.1, .26), att: 1.2, g: -.3 }); },
    laser(ar, p, c, f) { const P = ar.px; for (let i = 0; i < 4; i++) { const a = Math.random() * Math.PI, d = V(Math.cos(a), Math.sin(a), 0); for (let k = -6; k <= 6; k++) P.luce.emetti(p.clone().addScaledVector(d, k * .07), V(0, 0, 0), { col: k === 0 ? 0xffffff : c, I: 2.6, vita: .22, dim: .09, tipo: "bagliore", ritardo: i * .06 }); }
      for (let i = 0; i < 16; i++) P.luce.emetti(p, sfera(casuale(3, 6)), { col: piuChiaro(c, .5), I: 3, vita: .3, dim: .04, tipo: "scintilla", g: 6 }); },
    elemento(ar, p, c, f) { const P = ar.px, [r, g, b] = rgb(c);
      if (caldo(c)) return ar.nFuoco(V(p.x, .3, p.z), { colore: c, dur: 400 + 300 * f, larg: .4, forza: .7 });
      if (b > .7 && g > .7 && r > .6) { for (let i = 0; i < 14 * f; i++) forma(P, "fiocco", p, sfera(casuale(1, 2.5)).add(V(0, .8, 0)), { col: 0xe8f4ff, I: 1.8, vita: casuale(.8, 1.3), dim: casuale(.1, .18), g: .6, att: 1 }); return; }
      if (b > r && b > g * .9) { for (let i = 0; i < 18 * f; i++) forma(P, "goccia", p, sfera(casuale(2, 4)).add(V(0, 2, 0)), { col: scelta([c, 0x9ad8ff, 0xffffff]), vita: casuale(.5, .9), dim: casuale(.08, .14), g: 9 }); return; }
      if (g > r && g > b) { for (let i = 0; i < 14 * f; i++) forma(P, "petalo", p, sfera(casuale(1.5, 3)).add(V(0, 1, 0)), { col: scelta([c, 0x6f8f3a, 0xa8c85a]), vita: casuale(.8, 1.3), dim: casuale(.1, .18), g: 1.5, att: 1 }); return; }
      if (r > .7 && g > .7) { for (let i = 0; i < 20 * f; i++) P.luce.emetti(p, sfera(casuale(4, 8)), { col: 0xfff0a0, I: 3, vita: .3, dim: .04, tipo: "scintilla", g: 4 }); return; }
      for (let i = 0; i < 10 * f; i++) P.fumo.emetti(p.clone().add(sfera(.3)), sfera(.8).add(V(0, .6, 0)), { col: _col.setHex(c).multiplyScalar(.4).getHex(), vita: casuale(1, 1.5), dim: .45, tipo: "fumo", att: 1.5, cresce: 2.4 }); },
    notte(ar, p, c, f) { const P = ar.px; for (let i = 0; i < 10 * f; i++) P.fumo.emetti(p.clone().add(sfera(.4)), sfera(.7).add(V(0, .5, 0)), { col: 0x1a0e2a, vita: casuale(1, 1.6), dim: .5, tipo: "fumo", att: 1.5, cresce: 2.6 });
      for (let i = 0; i < 8; i++) P.luce.emetti(p.clone().add(sfera(.6)), V(0, .4, 0), { col: 0xff2e46, I: 2.6, vita: casuale(.4, .8), dim: .05, tipo: "brace" }); },
    glitch(ar, p, c, f) { const P = ar.px; for (let i = 0; i < 18 * f; i++) forma(P, "cubo", p.clone().add(V(casuale(-.6, .6), casuale(-.4, .6), 0)), V(casuale(-2, 2), 0, 0), { col: scelta([0x38e0ff, 0xff3fa4, 0xffffff]), I: 2.2, vita: casuale(.15, .4), dim: casuale(.05, .12), att: 8 }); ar._sfx(.01, 0); },
    mazzo(ar, p, c, f) { const P = ar.px; for (let i = 0; i < 12 * f; i++) forma(P, scelta(["rombo", "cuore"]), p, sfera(casuale(1.5, 3.5)).add(V(0, 1.2, 0)), { col: scelta([0xd8283a, 0xd8283a, 0x1a1a2a, 0xf2c14e]), vita: casuale(.7, 1.1), dim: casuale(.12, .2), g: 4 }); },
    coriandoli(ar, p, c, f) { const P = ar.px; for (let i = 0; i < 26 * f; i++) forma(P, i % 3 ? "cubo" : "stella", p, sfera(casuale(2, 4.5)).add(V(0, 2.5, 0)), { col: scelta(ARCOBALENO), I: 1.8, vita: casuale(.9, 1.5), dim: casuale(.05, .1), g: 3, att: 1.5 }); },
    polvere(ar, p, c, f) { const P = ar.px; for (let i = 0; i < 12 * f; i++) P.fumo.emetti(V(p.x, .2, p.z).add(sfera(.4)), V(casuale(-1.5, 1.5), casuale(.2, .7), casuale(-.5, .5)), { col: 0xc8a878, vita: casuale(.9, 1.5), dim: .45, tipo: "fumo", att: 2, cresce: 2.6 });
      for (let i = 0; i < 12; i++) P.luce.emetti(p, sfera(casuale(4, 8)), { col: 0xffd27a, I: 3, vita: .25, dim: .035, tipo: "scintilla", g: 6 }); },
    tossico(ar, p, c, f) { const P = ar.px; for (let i = 0; i < 10 * f; i++) P.fumo.emetti(p.clone().add(sfera(.3)), sfera(.8).add(V(0, .5, 0)), { col: 0x4a6a1a, vita: casuale(1.1, 1.8), dim: .5, tipo: "fumo", att: 1.5, cresce: 2.6 });
      for (let i = 0; i < 10; i++) P.luce.emetti(p.clone().add(sfera(.5)), V(0, .5, 0), { col: 0x9aff3a, I: 2.4, vita: casuale(.5, 1), dim: .05, tipo: "brace" }); },
    sakura(ar, p, c, f) { const P = ar.px; for (let i = 0; i < 22 * f; i++) forma(P, "petalo", p.clone().add(sfera(.3)), sfera(casuale(1.5, 3)).add(V(0, 1.3, 0)), { col: scelta([0xffb8d8, 0xff8fb8, 0xffe0ee]), vita: casuale(1.2, 1.8), dim: casuale(.09, .15), g: 1.2, att: 1.2 }); },
    nuvole(ar, p, c, f) { const P = ar.px; for (let i = 0; i < 10 * f; i++) P.fumo.emetti(p.clone().add(sfera(.4)), sfera(.8).add(V(0, .3, 0)), { col: 0xffffff, vita: casuale(1, 1.6), dim: .5, tipo: "fumo", att: 1.8, cresce: 2.2 }); },
    vernice(ar, p, c, f) { const P = ar.px; for (let i = 0; i < 24 * f; i++) forma(P, i % 2 ? "goccia" : "cubo", p, sfera(casuale(2, 4.5)).add(V(0, 1.5, 0)), { col: scelta(ARCOBALENO), vita: casuale(.6, 1), dim: casuale(.06, .12), g: 8 });
      ar.nOnda(V(p.x, .04, p.z), scelta(ARCOBALENO), 1.4 * f + .5, 600); },
    mare(ar, p, c, f) { const P = ar.px; for (let i = 0; i < 22 * f; i++) forma(P, "goccia", p, sfera(casuale(2.5, 5)).add(V(0, 3, 0)), { col: scelta([0x4fb8ff, 0x9ad8ff, 0xffffff]), vita: casuale(.6, 1), dim: casuale(.06, .12), g: 10 });
      for (let i = 0; i < 4; i++) forma(P, "rombo", p, sfera(2.5).add(V(0, 2, 0)), { col: 0xf2c14e, vita: 1, dim: .12, g: 7 }); },
    foglie(ar, p, c, f) { const P = ar.px; for (let i = 0; i < 18 * f; i++) forma(P, "petalo", p, sfera(casuale(1.5, 3)).add(V(0, 1.4, 0)), { col: scelta([0x6f8f3a, 0x8a6a2a, 0xa8c85a, 0xc8883a]), vita: casuale(1.1, 1.7), dim: casuale(.1, .16), g: 1.4, att: 1.2 }); },
    sogno(ar, p, c, f) { const P = ar.px; for (let i = 0; i < 14 * f; i++) forma(P, i % 2 ? "stella" : "bolla", p.clone().add(sfera(.4)), sfera(.8).add(V(0, .8, 0)), { col: scelta([0xb8a8ff, 0xffffff, 0x8a9aff]), I: 2, vita: casuale(1, 1.6), dim: casuale(.08, .16), att: 1 }); },
    neve(ar, p, c, f) { const P = ar.px; for (let i = 0; i < 18 * f; i++) forma(P, "fiocco", p.clone().add(sfera(.4)), sfera(casuale(1, 2.5)).add(V(0, 1, 0)), { col: 0xeaf6ff, I: 1.8, vita: casuale(1, 1.6), dim: casuale(.08, .16), g: .8, att: 1.2 }); },
    pixel(ar, p, c, f) { const P = ar.px; for (let i = 0; i < 24 * f; i++) { const a = Math.floor(Math.random() * 8) / 8 * Math.PI * 2, s = casuale(2, 4); forma(P, "cubo", p, V(Math.cos(a) * s, Math.sin(a) * s, 0), { col: scelta([0xff3fa4, 0x3fd8ff, 0xffd90f, 0x7dff5a]), I: 2.2, vita: casuale(.3, .6), dim: .08, att: 2 }); } },
    ufo(ar, p, c, f) { const P = ar.px; for (let i = 0; i < 4; i++) forma(P, "runa", p.clone().add(V(0, i * .25, 0)), V(0, 1.2, 0), { col: 0x7dff5a, I: 2.2, vita: .7, dim: .5 + i * .15, cresce: 1.8, ritardo: i * .08 });
      for (let i = 0; i < 10; i++) forma(P, "bolla", p.clone().add(sfera(.4)), sfera(.6).add(V(0, .8, 0)), { col: 0xc8ffb0, I: 1.6, vita: 1, dim: casuale(.08, .14) }); },
    portale(ar, p, c, f) { const P = ar.px; ar.nOnda(p.clone(), 0x97ce4c, 1.2 * f + .4, 700);
      for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; P.luce.emetti(p.clone().add(V(Math.cos(a) * .6, Math.sin(a) * .6, 0)), V(-Math.sin(a) * 2, Math.cos(a) * 2, 0), { col: scelta([0x97ce4c, 0xc8ff7a]), I: 2.4, vita: .5, dim: .07, tipo: "bagliore", att: 1 }); }
      for (let i = 0; i < 10 * f; i++) forma(P, "goccia", p, sfera(casuale(2, 3.5)).add(V(0, 1.5, 0)), { col: 0x97ce4c, I: 1.8, vita: .8, dim: .1, g: 7 }); },
    glitter(ar, p, c, f) { const P = ar.px; for (let i = 0; i < 18 * f; i++) forma(P, scelta(["stella", "cuore", "stella"]), p.clone().add(sfera(.3)), sfera(casuale(1, 2.5)).add(V(0, 1, 0)), { col: scelta([0xff6ad8, 0xffd0f4, 0xb8a0ff, 0xffffff]), I: 2.2, vita: casuale(.8, 1.3), dim: casuale(.08, .15), g: 1, att: 1 }); },
    cubi(ar, p, c, f) { const P = ar.px; for (let i = 0; i < 22 * f; i++) forma(P, "cubo", p.clone().add(sfera(.2)), sfera(casuale(2, 4)).add(V(0, 2.5, 0)), { col: scelta([c, piuChiaro(c, .3), _col.setHex(c).multiplyScalar(.6).getHex(), 0x7a7a7a]), vita: casuale(.7, 1.1), dim: casuale(.08, .15), g: 11, att: .4 }); },
    // Brand Vestiti: i flash dei fotografi a raffica, e diamanti d'oro, bianchi e neri che piovono come alla fine di una sfilata
    paparazzi(ar, p, c, f) { const P = ar.px;
      for (let k = 0; k < 5 + 3 * f; k++) { const q = p.clone().add(V(casuale(-1.4, 1.4), casuale(.2, 1.8), casuale(-.6, .6)));
        P.luce.emetti(q, V(0, 0, 0), { col: 0xffffff, I: 3.2, vita: .14, dim: .5, tipo: "bagliore", ritardo: k * .07 });
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; P.luce.emetti(q, V(Math.cos(a) * 5, Math.sin(a) * 5, 0), { col: 0xfff6dc, I: 2.6, vita: .12, dim: .04, tipo: "scintilla", att: 6, ritardo: k * .07 }); } }
      for (let i = 0; i < 12 * f; i++) forma(P, "rombo", p.clone().add(V(casuale(-.8, .8), casuale(1.2, 2.2), casuale(-.3, .3))), V(casuale(-.6, .6), casuale(-1.5, -.5), 0), { col: scelta([0xd8b25a, 0xf4ece0, 0x1a1a22, piuChiaro(c, .3)]), vita: casuale(.9, 1.4), dim: casuale(.07, .12), g: 2, att: .5 }); },
    gomme(ar, p, c, f) { const P = ar.px, b = V(p.x, .15, p.z);
      for (let i = 0; i < 14 * f; i++) P.fumo.emetti(b.clone().add(V(casuale(-.6, .6), 0, casuale(-.3, .3))), V(casuale(-1.2, 1.2), casuale(.3, .9), casuale(-.4, .4)), { col: scelta([0x8a8a8a, 0xa8a8a8, 0x6a6a6a]), vita: casuale(1, 1.7), dim: .45, tipo: "fumo", att: 1.6, cresce: 2.8 });
      for (let i = 0; i < 16; i++) P.luce.emetti(b, V(casuale(-7, 7), casuale(.5, 2.5), casuale(-1, 1)), { col: 0xffb35a, I: 3, vita: casuale(.2, .45), dim: .035, tipo: "scintilla", g: 8 });
      for (let i = 0; i < 6; i++) P.luce.emetti(p.clone().add(V(-2.4, casuale(-.4, .6), 0)), V(16, 0, 0), { col: 0xffffff, I: 2, vita: .18, dim: .03, tipo: "scintilla", ritardo: i * .02 }); },
  };


  class Base {
    constructor(contenitore) {
      this.box = contenitore;
      this.r = new T.WebGLRenderer({ antialias: imp.qualita !== "bassa" && (window.devicePixelRatio || 1) < 1.5, alpha: true, powerPreference: "high-performance" });
      this.scalaRis = 1;   // si abbassa da sola se il dispositivo non tiene il ritmo
      this.r.setPixelRatio(this._pr(contenitore));
      this.r.outputEncoding = T.sRGBEncoding;
      this.r.setClearColor(0x000000, 0);
      contenitore.appendChild(this.r.domElement);
      this.scena = new T.Scene();
      const togli = this.scena.remove.bind(this.scena);
      this.scena.remove = (...ogg) => { togli(...ogg); for (const o of ogg) if (o && !(o.userData && o.userData.tieni)) libera(o); return this.scena; };
      this.cam = new T.PerspectiveCamera(40, 1, .1, 100);
      this.tween = [];
      this.particelle = [];
      this.aggiornatori = [];
      this.t0 = performance.now();
      this.vivo = true;
      this.scossa = 0;
      this._ro = new ResizeObserver(() => this.ridimensiona());
      this._ro.observe(contenitore);
      this.ridimensiona();
      const ciclo = () => { if (!this.vivo) return; this._frame(); requestAnimationFrame(ciclo); };
      requestAnimationFrame(ciclo);
    }
    // Risoluzione: mai più di ~2,2 milioni di pixel da disegnare (uno schermo grande a densità 2 ne avrebbe 8+)
    _pr(box = this.box) {
      const w = box.clientWidth || 300, h = box.clientHeight || 300;
      const base = imp.qualita === "bassa" ? 1 : Math.min(imp.qualita === "media" ? 1.5 : 2, window.devicePixelRatio || 1);
      const tetto = imp.qualita === "media" ? 2.4e6 : 3.8e6;   // pixel massimi da disegnare a ogni fotogramma
      return Math.max(.6, Math.min(base, Math.sqrt(tetto / (w * h))) * (this.scalaRis || 1));
    }
    ridimensiona() {
      const w = this.box.clientWidth || 300, h = this.box.clientHeight || 300;
      this.r.setPixelRatio(this._pr());
      this.r.setSize(w, h, false);
      this.cam.aspect = w / h;
      this.adattaCamera && this.adattaCamera();
      this.cam.updateProjectionMatrix();
    }
    anima(durata, fn, ease = easing.out) {
      if (ridotto) durata = Math.min(durata, 120);
      durata = durata / imp.velocita;
      return new Promise(res => this.tween.push({ inizio: performance.now(), durata, fn, ease, res }));
    }
    attendi(ms) { return new Promise(r => setTimeout(r, ridotto ? Math.min(ms, 60) : ms / imp.velocita)); }
    esplosione(pos, colore, n = 40, opz = {}) {
      if (this.px) return this._nPunti(pos, colore, n, opz);   // dic 2026: effetti nuovi (solo nell'arena di battaglia)
      if (ridotto) n = Math.min(n, 10);
      if (imp.qualita === "bassa") n = Math.max(2, Math.ceil(n * .4));
      const geo = new T.BufferGeometry();
      const p = new Float32Array(n * 3), v = [];
      for (let i = 0; i < n; i++) {
        p[i * 3] = pos.x; p[i * 3 + 1] = pos.y; p[i * 3 + 2] = pos.z;
        const a = Math.random() * Math.PI * 2, b = Math.acos(2 * Math.random() - 1), s = (opz.velocita || 2.6) * (.4 + Math.random() * .8);
        v.push(new T.Vector3(Math.sin(b) * Math.cos(a) * s, Math.abs(Math.cos(b)) * s * (opz.su || 1) + (opz.spinta || 0), Math.sin(b) * Math.sin(a) * s * .6));
      }
      geo.setAttribute("position", new T.BufferAttribute(p, 3));
      const mat = new T.PointsMaterial({ map: puntino(), color: colore, size: opz.dimensione || .12, transparent: true, blending: T.AdditiveBlending, depthWrite: false });
      const pts = new T.Points(geo, mat);
      this.scena.add(pts);
      this.particelle.push({ pts, v, vita: 0, durata: opz.durata || 900, gravita: opz.gravita ?? 3 });
    }
    scritta(testo, colore, pos, scala = .5, durata = 1100) {
      const { tex, aspect } = texTesto(testo, colore);
      const s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
      s.scale.set(scala * aspect, scala, 1);
      s.position.copy(pos);
      s.renderOrder = 10;
      this.scena.add(s);
      const y0 = pos.y;
      this.anima(durata, t => {
        s.position.y = y0 + t * .7;
        s.material.opacity = t < .7 ? 1 : 1 - (t - .7) / .3;
        const k = t < .15 ? easing.back(t / .15) : 1;
        s.scale.set(scala * aspect * k, scala * k, 1);
      }, easing.lin).then(() => { this.scena.remove(s); tex.dispose(); s.material.dispose(); });
    }
    _frame() {
      const ora = performance.now(), grezzo = (ora - (this._ult || ora)) / 1000, dt = Math.min(.05, grezzo);
      this._ult = ora;
      // se per ~2 secondi va sotto i 40 fotogrammi al secondo, abbassa la risoluzione (fino al 55%)
      if (grezzo > 0 && grezzo < .5 && !document.hidden && ora - this.t0 > 3500) {
        this._fps = this._fps || { t: 0, n: 0 };
        this._fps.t += grezzo; this._fps.n++;
        if (this._fps.t > 3) {
          // abbassa la risoluzione solo se va davvero a scatti (sotto ~32 fps), e la rialza appena torna fluido
          const media = this._fps.t / this._fps.n;
          if (media > 1 / 32 && this.scalaRis > .76) { this.scalaRis = Math.max(.75, this.scalaRis - .1); this.ridimensiona(); }
          else if (media > 1 / 28 && this.bagliore && this.bagliore.on) this.bagliore.on = false;   // dic 2026: ancora a scatti alla risoluzione più bassa: via il bagliore
          else if (media < 1 / 55 && this.scalaRis < 1) { this.scalaRis = Math.min(1, this.scalaRis + .1); this.ridimensiona(); }
          this._fps = { t: 0, n: 0 };
        }
      }
      // fermo (hit-stop): per qualche centesimo di secondo animazioni e particelle restano immobili; poi riprendono da dove erano
      if (this._fermoFino) {
        if (ora < this._fermoFino) { this._disegna(); return; }
        const fine = this._fermoFino, ini = this._fermoInizio; this._fermoFino = 0;
        this.tween.forEach(tw => { tw.inizio += Math.max(0, fine - Math.max(tw.inizio, ini)); });
      }
      if (this.px) { this.px.luce.aggiorna(dt); this.px.fumo.aggiorna(dt); }
      if (this.bagliore) { this.bagliore.aberr *= Math.pow(.004, dt); this.bagliore.lampo *= Math.pow(.0005, dt); if (this.bagliore.aberr < 1e-4) this.bagliore.aberr = 0; if (this.bagliore.lampo < .002) this.bagliore.lampo = 0; }
      // 28 dic 2026: un'animazione può farne partire un'altra mentre gira. Prima quella nuova andava persa (l'effetto restava fermo sullo schermo)
      const lista = this.tween; this.tween = [];
      const vive = lista.filter(tw => {
        const t = Math.min(1, (ora - tw.inizio) / tw.durata);
        tw.fn(tw.ease(t), t);
        if (t >= 1) { tw.res(); return false; }
        return true;
      });
      this.tween = vive.concat(this.tween);
      this.particelle = this.particelle.filter(pa => {
        pa.vita += dt * 1000;
        const arr = pa.pts.geometry.attributes.position.array;
        pa.v.forEach((v, i) => { v.y -= pa.gravita * dt; arr[i * 3] += v.x * dt; arr[i * 3 + 1] += v.y * dt; arr[i * 3 + 2] += v.z * dt; });
        pa.pts.geometry.attributes.position.needsUpdate = true;
        pa.pts.material.opacity = Math.max(0, 1 - pa.vita / pa.durata);
        if (pa.vita >= pa.durata) { this.scena.remove(pa.pts); pa.pts.geometry.dispose(); pa.pts.material.dispose(); return false; }
        return true;
      });
      const tempo = (ora - this.t0) / 1000;
      this.aggiornatori.forEach(f => f(tempo, dt));
      const base = this.camBase;
      if (base) {
        this.cam.position.copy(base);
        if (this.deriva) this.cam.position.add(this.deriva);
        if (this.punta) this.cam.position.add(this.punta);
        if (this.scossa > 0) {
          this.cam.position.x += (Math.random() - .5) * this.scossa;
          this.cam.position.y += (Math.random() - .5) * this.scossa;
          this.scossa = Math.max(0, this.scossa - dt * .9);
        }
        this.cam.lookAt(this.guarda);
      }
      this._disegna();
    }
    _disegna() {
      if (this.bagliore && this.bagliore.on) {
        try { this.bagliore.render(this.scena, this.cam); return; }
        catch (e) { console.warn("bagliore spento", e); this.bagliore.on = false; this.r.setRenderTarget(null); }
      }
      this.r.render(this.scena, this.cam);
    }
    distruggi() {
      this.vivo = false;
      this._ro.disconnect();
      if (this.bagliore) this.bagliore.distruggi();
      this.scena.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => m.dispose()); });
      this.r.dispose();
      if (this.r.forceContextLoss) this.r.forceContextLoss();
      this.r.domElement.remove();
    }
  }

  // ============================================================
  //  ARENA DI BATTAGLIA
  //  Tavolo visto dall'alto: in basso la tua squadra, in alto quella nemica.
  //  Ogni lato ha la carta in campo al centro e la panchina (5 posti) dietro.
  // ============================================================
  const V = (x, y, z) => new T.Vector3(x, y, z);

  // Statistiche da mostrare sotto una carta in battaglia (attacco già moltiplicato per il livello)
  function statVisibili(x) {
    const b = x.buff || {}, su = b.att ? b.att.val : 0, giu = b.debole ? b.debole.val : 0;
    const att = x.att * (x.f || 1) * (1 + su / 100) * (1 - giu / 100);
    return { att: Math.round(att * 10) / 10, dif: Math.round(x.dif * 10) / 10, vel: x.vel, mod: su - giu };
  }
  function rettangoloTondo(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  // Piccole icone disegnate: spada (attacco), scudo (difesa), fulmine (velocità)
  function icona(g, tipo, cx, cy, col) {
    g.save(); g.translate(cx, cy); g.fillStyle = col; g.strokeStyle = col; g.lineCap = "round"; g.lineJoin = "round";
    if (tipo === "att") { g.lineWidth = 5; g.beginPath(); g.moveTo(-11, 11); g.lineTo(11, -11); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(-10, 2); g.lineTo(-2, 10); g.stroke(); g.beginPath(); g.moveTo(-13, 13); g.lineTo(-9, 9); g.stroke(); }
    if (tipo === "dif") { g.beginPath(); g.moveTo(0, -14); g.lineTo(12, -9); g.lineTo(11, 3); g.quadraticCurveTo(8, 11, 0, 15); g.quadraticCurveTo(-8, 11, -11, 3); g.lineTo(-12, -9); g.closePath(); g.fill(); }
    if (tipo === "vel") { g.beginPath(); g.moveTo(3, -15); g.lineTo(-9, 2); g.lineTo(-1, 2); g.lineTo(-4, 15); g.lineTo(9, -3); g.lineTo(1, -3); g.closePath(); g.fill(); }
    g.restore();
  }

  // Sprite con un simbolo o una parola (per monete, corone, "HA!", ecc.)
  const cacheGlifi = {};
  function glifo(testo, colore, dim = .4) {
    const k = testo + colore;
    if (!cacheGlifi[k]) cacheGlifi[k] = texTesto(testo, colore, 72);
    const { tex, aspect } = cacheGlifi[k];
    const s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    s.scale.set(dim * aspect, dim, 1);
    return s;
  }

  const VAL_RARITA = { comune: 0, rara: 1, epica: 2, leggendaria: 3, ultra: 4, jolly: 3.5 };
  const suono = (nome, ...a) => { try { if (typeof Suoni !== "undefined") Suoni[nome](...a); } catch (e) {} };
  // gli effetti della stanza delle bustine (lampi, esplosioni, fulmini)
  class Effetti extends Base {
    attivaNuovi(on = true, bagliore = imp.qualita !== "bassa") {
      if (on && !this.px) {
        const n = imp.qualita === "alta" ? 6000 : imp.qualita === "media" ? 3000 : 1200;
        this.px = { luce: new Particelle(this.scena, n, true), fumo: new Particelle(this.scena, Math.round(n / 4), false) };
      }
      if (on && bagliore && !this.bagliore) { try { this.bagliore = new Bagliore(this.r); } catch (e) { this.bagliore = null; } }
      if (this.bagliore) this.bagliore.on = on && bagliore;
      // luci dei colpi: sempre le stesse 4, accese e spente. Aggiungere o togliere luci dalla scena obbliga la scheda
      // grafica a ricompilare tutti i materiali (un piccolo scatto a ogni esplosione).
      if (on && !this._luci) { this._luci = [0, 1, 2, 3].map(() => { const L = new T.PointLight(0xffffff, 0, 7, 2); tieni(L); this.scena.add(L); return L; }); this._il = 0; }
      this.nuovi = on;
      if (!on && this.px) { this.scena.remove(this.px.luce.mesh, this.px.fumo.mesh); this.px = null; }
    }
    _prendiLuce(colore, pos) { const L = this._luci[this._il++ % this._luci.length]; L.color.setHex(colore); if (pos) L.position.copy(pos); L._tok = (L._tok || 0) + 1; return L; }
    fermo(ms = 70) { if (ridotto) return; const ora = performance.now(); if (!this._fermoFino) this._fermoInizio = ora; this._fermoFino = Math.max(this._fermoFino || 0, ora + ms); }
    _sfx(aberr = 0, lampo = 0) { if (!this.bagliore) return; this.bagliore.aberr = Math.max(this.bagliore.aberr, aberr); this.bagliore.lampo = Math.max(this.bagliore.lampo, lampo); }
    _luce(pos, colore, forza = 8, dur = 450) {
      if (!this._luci) return;
      const L = this._prendiLuce(colore, pos), tok = L._tok;
      return this.anima(dur, t => { if (L._tok === tok) L.intensity = forza * (1 - t) * (1 - t); }, easing.lin);
    }
    _nPunti(pos, colore, n, opz) {
      const P = this.px; colore = numCol(colore);
      if (ridotto) n = Math.min(n, 10);
      const g = opz.gravita ?? 3, vita = (opz.durata || 900) / 1000, dim = (opz.dimensione || .12) * .55;
      const m = Math.max(2, Math.round(n * qualitaFx())), chiaro = piuChiaro(colore, .35), scuro = luminosita(colore) < .1;
      for (let i = 0; i < m; i++) {
        const a = Math.random() * Math.PI * 2, b = Math.acos(2 * Math.random() - 1), sv = (opz.velocita || 2.6) * (.4 + Math.random() * .8);
        const v = V(Math.sin(b) * Math.cos(a) * sv, Math.abs(Math.cos(b)) * sv * (opz.su || 1) + (opz.spinta || 0), Math.sin(b) * Math.sin(a) * sv * .6);
        if (scuro) { P.fumo.emetti(pos, v.multiplyScalar(.6), { col: colore, vita: vita * casuale(.7, 1.1), dim: dim * 3, tipo: "fumo", att: 1.5, cresce: 2.2, g: -.3 }); continue; }
        const tm = this._tema;
        if (tm && tm.forme && Math.random() < (tm.quota || .3)) {   // una parte delle particelle prende la forma della serie
          const fo = scelta(tm.forme), col = tm.colori ? scelta(tm.colori) : colore, solida = SOLIDE.has(fo) && !tm.luce;
          (solida ? P.fumo : P.luce).emetti(pos, v, { col, I: solida ? 1 : 2, vita: vita * casuale(.7, 1.1), dim: dim * casuale(2.2, 3.4), tipo: fo, g: g > 0 ? Math.max(g, 2.5) : g, att: .6 });
          continue;
        }
        const sc = g > 0 && i % 3 !== 0 && sv > 1;
        P.luce.emetti(pos, v, { col: sc ? chiaro : colore, I: 2.2, vita: vita * casuale(.55, 1), dim: sc ? dim * .7 : dim * casuale(1, 2), tipo: sc ? "scintilla" : "bagliore", g, att: .5, cresce: sc ? 1 : .4 });
      }
      if (n >= 30 && g > 0 && !scuro) {
        const f = Math.min(1.6, n / 60);
        P.luce.emetti(pos, V(0, 0, 0), { col: 0xffffff, I: 2.6, vita: .16, dim: .9 * f + .4, tipo: "bagliore" });
        P.luce.emetti(pos, V(0, 0, 0), { col: colore, I: 1.8, vita: .35, dim: 1.6 * f + .4, tipo: "bagliore", cresce: 1.3 });
        this._luce(pos, colore, 3 + 5 * f, 380);
        if (this._tema && EXTRA[this._tema.extra] && (n >= 45 || Math.random() < .5)) { try { EXTRA[this._tema.extra](this, pos.clone(), colore, f * qualitaFx()); } catch (e) {} }
        if (n >= 55) { this.nOnda(V(pos.x, .04, pos.z), colore, 1.2 + 1.4 * f, 600); this.nGuscio(pos, colore, 1.1 * f, 380); this.fermo(40 + 30 * f); this._sfx(.004 * f, .05 * f); }
      }
    }
    nEsplosione(pos, colore = 0xff7a45, forza = 1, { fumo = true, fermo = true } = {}) {
      const P = this.px; if (!P) return this.esplosione(pos, colore, 40);
      const q = imp.qualita === "bassa" ? .45 : imp.qualita === "media" ? .75 : 1, f = forza;
      if (fermo && f >= .8) this.fermo(55 + 35 * f);
      this.scossa = Math.max(this.scossa, .12 * f + .05);
      this._sfx(.006 * f, .08 * f);
      P.luce.emetti(pos, V(0, 0, 0), { col: 0xffffff, I: 3.2, vita: .18, dim: 1.6 * f, tipo: "bagliore" });
      P.luce.emetti(pos, V(0, 0, 0), { col: colore, I: 2.2, vita: .42, dim: 2.6 * f, tipo: "bagliore", cresce: 1.4 });
      for (let i = 0; i < 26 * f * q; i++) P.luce.emetti(pos.clone().add(sfera(.15)), sfera(casuale(1.2, 3.2) * f), { col: colore, I: 2.4, vita: casuale(.35, .7), dim: casuale(.28, .5) * f, tipo: "fiamma", att: 4, cresce: 1.8, g: -.6 });
      for (let i = 0; i < 46 * f * q; i++) { const v = sfera(casuale(4, 9) * f); v.y = Math.abs(v.y) * .8 + 1; P.luce.emetti(pos, v, { col: piuChiaro(colore, .55), I: 3, vita: casuale(.3, .8), dim: casuale(.05, .09), tipo: "scintilla", g: 9, att: 1.2 }); }
      for (let i = 0; i < 14 * f * q; i++) P.luce.emetti(pos, sfera(casuale(.5, 1.8)).add(V(0, 1.2, 0)), { col: 0xffb35a, I: 2.2, vita: casuale(.9, 1.6), dim: .045, tipo: "brace", g: 1.2, att: 1.4 });
      if (fumo) for (let i = 0; i < 12 * f * q; i++) P.fumo.emetti(pos.clone().add(sfera(.25)), sfera(casuale(.4, 1.1) * f).add(V(0, .7, 0)), { col: 0x2a2224, I: 1, vita: casuale(1.1, 1.9), dim: casuale(.5, .8) * f, tipo: "fumo", att: 2.2, cresce: 2.6, g: -.25, ritardo: .08 });
      this.nOnda(V(pos.x, .04, pos.z), colore, 2.6 * f);
      this.nGuscio(pos, colore, 1.5 * f);
      this._luce(pos, colore, 10 * f, 500);
      return this.attendi(120);
    }
    nGuscio(pos, colore, raggio = 1.4, dur = 420) {
      const m = matAdditivo(VS_FRESNEL, FS_GUSCIO, { uCol: { value: new T.Color(colore) }, uK: { value: 0 }, uI: { value: 2.4 } });
      const s = new T.Mesh(new T.SphereGeometry(1, 32, 16), m); s.position.copy(pos); this.scena.add(s);
      return this.anima(dur, t => { m.uniforms.uK.value = t; s.scale.setScalar(.15 + t * raggio); }, easing.out).then(() => this.scena.remove(s));
    }
    async nFulmine(da, a, { colore = 0x8fd0ff, volte = 3, spessore = 1, rami = 3 } = {}) {
      if (!this.px) return this.fulmine(da, a, { colore, volte });
      const m = matNastro(colore, 2.6), mR = matNastro(colore, 1.8);
      for (let v = 0; v < volte; v++) {
        const g = new T.Group(), punti = spezzata(da, a, 5, .45);
        g.add(new T.Mesh(nastro(punti, s => .09 * spessore * (1 - s * .35), this.cam), m));
        for (let r = 0; r < rami; r++) {
          const i = 4 + Math.floor(Math.random() * (punti.length - 10)), p = punti[i];
          const fine = p.clone().add(a.clone().sub(da).multiplyScalar(casuale(.15, .35))).add(sfera(casuale(.4, .9)));
          g.add(new T.Mesh(nastro(spezzata(p, fine, 4, .5), s => .045 * spessore * (1 - s), this.cam), mR));
        }
        this.scena.add(g);
        if (v === 0) { this.fermo(60); this._sfx(.008, .12); }
        this._luce(a, colore, 9, 260);
        this.px.luce.emetti(a, V(0, 0, 0), { col: 0xffffff, I: 3, vita: .14, dim: 1.2, tipo: "bagliore" });
        this.px.luce.emetti(da, V(0, 0, 0), { col: colore, I: 2, vita: .18, dim: .8, tipo: "bagliore" });
        for (let i = 0; i < 22; i++) { const vv = sfera(casuale(3, 7)); vv.y = Math.abs(vv.y); this.px.luce.emetti(a, vv, { col: piuChiaro(colore, .5), I: 3, vita: casuale(.25, .55), dim: .045, tipo: "scintilla", g: 8, att: 1.5 }); }
        this.scossa = Math.max(this.scossa, .1);
        await this.attendi(75);
        m.uniforms.uI.value = 1.2; mR.uniforms.uI.value = .8;
        await this.attendi(35);
        this.scena.remove(g); g.children.forEach(x => x.geometry.dispose());
        m.uniforms.uI.value = 2.6; mR.uniforms.uI.value = 1.8;
        await this.attendi(45);
      }
      this.nEsplosione(a, colore, .55, { fumo: false, fermo: false });
      m.dispose(); mR.dispose();
    }
  }
  class Apertura extends Effetti {
    // 28 dic 2026, rifatta: la bustina è una busta metallica vera (gonfia, con i riflessi della stanza) sospesa in un tunnel.
    // Toccandola si carica salendo di colore fino alla carta migliore, un laser la taglia e le carte escono in un vortice.
    constructor(contenitore, esiti, tipo, callback = {}) {
      super(contenitore);
      this.esiti = esiti;
      this.cb = callback;
      this.fase = "attesa";
      const s = this.scena, casa = contenitore.parentElement;
      this.sfondo = casa && casa.querySelector(".ap-sfondo"); this.elTinta = casa && casa.querySelector(".ap-tinta");
      this.attivaNuovi(true);
      if (this.bagliore) this.bagliore.forza = .75;
      this.ambiente = new T.AmbientLight(0xffffff, .55); s.add(this.ambiente);
      const k = new T.PointLight(0xffffff, 1.3, 20); k.position.set(0, 2, 5); s.add(k); this.faro = k;
      this.luceRara = new T.PointLight(0xff2e46, 0, 10); this.luceRara.position.set(0, 0, 2); s.add(this.luceRara);
      this.guarda = new T.Vector3(0, 0, 0);
      this.n = esiti.length;
      // rarità di ogni carta (l'Ultra conta come una rarità a parte) e ordine in cui si scoprono: dalla meno rara alla più rara
      this.rar = esiti.map(e => e.ultra ? "ultra" : PER_ID[e.id].rarita);
      this.mazzo = esiti.map((e, i) => i).sort((a, b) => VAL_RARITA[this.rar[a]] - VAL_RARITA[this.rar[b]] || a - b);
      this.migliore = this.rar[this.mazzo[this.n - 1]];
      const B = typeof TIPI_BUSTINA !== "undefined" ? TIPI_BUSTINA[tipo] : null; this.colTipo = new T.Color((B && B.colore) || "#ff2e46").getHex();
      this.adattaCamera(); this.tinta(this.colTipo, .3);
      // ---- la busta: due facce gonfie, tagliate in due pezzi (corpo e striscia da strappare) ----
      const tex = texBustina(tipo), env = this._riflessi();
      this.fronte = new T.MeshStandardMaterial({ map: tex, metalness: .62, roughness: .3, envMap: env, envMapIntensity: 1.15, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .3, transparent: true, alphaTest: .4, side: T.DoubleSide });
      this.bustina = new T.Group(); this.TAGLIO = .84;
      const pezzo = (y0, y1) => { const g = new T.Group(); g.add(new T.Mesh(this._busta(y0, y1, 1), this.fronte), new T.Mesh(this._busta(y0, y1, -1), this.fronte)); return g; };
      this.corpo = pezzo(-1.12, this.TAGLIO); this.striscia = pezzo(this.TAGLIO, 1.12); this.bustina.add(this.corpo, this.striscia);
      this.bustina.position.y = this.yc; s.add(this.bustina);
      this.alone = aloneSprite(this.colTipo, 4.5);
      this.alone.position.set(0, this.yc, -.5); this.alone.material.opacity = .35;
      s.add(this.alone);
      // velo nero per l'entrata speciale (sta tra il tavolo e la carta in primo piano)
      this.velo = new T.Mesh(new T.PlaneGeometry(60, 60), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthWrite: false }));
      this.velo.position.z = 1.1; this.velo.renderOrder = 5; s.add(this.velo);
      this.carte = [];
      this.bustina.scale.setScalar(.01); this.anima(700, t => { if (this.fase === "attesa") this.bustina.scale.setScalar(Math.max(.01, t) * this.kB); }, easing.back);
      let acc = 0;
      this.aggiornatori.push((t, dt) => {
        if (this.fase === "attesa") {
          this.bustina.rotation.y = Math.sin(t * 1.1) * .5;
          this.bustina.rotation.x = Math.sin(t * .9) * .1;
          this.bustina.position.y = this.yc + Math.sin(t * 1.6) * .09;
        }
        // pulviscolo di luce che arriva dal fondo del tunnel
        if (this.px && this.fase !== "carica") for (acc += dt * 14 * qualitaFx(); acc >= 1; acc--) { const a = Math.random() * 6.283, d = casuale(1.2, 4.5); this.px.luce.emetti(V(Math.cos(a) * d, this.yc + Math.sin(a) * d, -3), V(Math.cos(a) * .25, Math.sin(a) * .25, casuale(1, 2.2)), { col: Math.random() < .5 ? this.colTipo : 0x9ad8ff, I: 1.5, vita: casuale(1.6, 2.6), dim: casuale(.02, .05), tipo: "brace" }); }
        if (this.fase !== "carica") this.alone.material.opacity = .25 + Math.sin(t * 2) * .08;
        this.carte.forEach((c, i) => {
          if (c.userData.girata && !c.userData.occupata) { c.position.y = c.userData.base.y + Math.sin(t * 1.8 + i) * .04; c.rotation.y = Math.sin(t * 1.1 + i * 1.3) * .09; }
          if (c.userData.alone) { c.userData.alone.position.copy(c.position); c.userData.alone.position.z -= .1; c.userData.alone.material.opacity = .35 + Math.sin(t * 3 + i) * .15; }
        });
      });
      this.ray = new T.Raycaster();
      this._giu = ev => { this._inizio = { x: ev.clientX, y: ev.clientY }; };
      this._su = ev => { const a = this._inizio || { x: ev.clientX, y: ev.clientY }; this._inizio = null; this._tocco(ev, Math.hypot(ev.clientX - a.x, ev.clientY - a.y) > 30); };
      this.r.domElement.addEventListener("pointerdown", this._giu);
      this.r.domElement.addEventListener("pointerup", this._su);
      this.prepara();
    }
    // una faccia della busta tra y0 e y1: gonfia al centro, piatta e ondulata sui bordi saldati
    _busta(y0, y1, verso) {
      const w = 1.6, h = 2.24, nx = 22, ny = Math.max(4, Math.round((y1 - y0) / h * 34)), g = new T.PlaneGeometry(w, y1 - y0, nx, ny), p = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i) + (y0 + y1) / 2, u = x / (w / 2), v = y / (h / 2), sald = Math.abs(v) > .9 ? 1 : 0;
        const gonfio = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 3.2)), .7) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v) / .92, 5)), .6);
        const pieghe = (Math.sin(u * 7 + v * 3) * .012 + Math.sin(v * 13 - u * 5) * .008) * gonfio;
        p.setXYZ(i, x * (1 - .035 * gonfio), y, verso * (gonfio * .17 + .004) + pieghe + sald * Math.sin(x * 62) * .012); uv.setXY(i, verso > 0 ? u / 2 + .5 : .5 - u / 2, v / 2 + .5);
      }
      if (verso < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; } }
      g.computeVertexNormals(); return g;
    }
    // i riflessi sul metallo: una piccola stanza di luci al neon
    _riflessi() {
      try {
        const st = new T.Scene(), pm = new T.PMREMGenerator(this.r); st.background = new T.Color(0x0a0c1e);
        for (const [x, y, z, w, h, c, I] of [[-4, 1, 1, .5, 6, 0x35d6ff, 9], [4, 0, 1, .5, 6, 0xff2e9a, 8], [0, 5, 2, 7, .6, 0xffffff, 10], [2, 1, 5, 1.2, 5, 0xffffff, 4], [-2.5, -1, 5, .5, 6, 0xc8b0ff, 6], [0, -5, 1, 7, .5, 0x9b6bff, 6]]) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(I), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); st.add(m); }
        const rt = pm.fromScene(st, .02); pm.dispose(); this._rtEnv = rt; return rt.texture;
      } catch (e) { return null; }
    }
    adattaCamera() {
      const a = this.cam.aspect || 1;
      this.righe = a < .95 ? 2 : 1;
      const perRiga = Math.ceil((this.n || 4) / this.righe);
      const largh = perRiga * 1.1 + (perRiga - 1) * .25 + .6;
      // sopra la griglia delle carte scoperte, sotto il mazzetto coperto
      const h = this.righe * 1.55 + (this.righe - 1) * .1;
      this.yMazzo = -h / 2 - 1.05;
      const alto = h / 2 + .1, basso = this.yMazzo - .85 - 1.1;   // sotto il mazzetto resta spazio per il suggerimento e i bottoni
      this.yc = (alto + basso) / 2;
      const alt = alto - basso + .5;
      const tan = Math.tan(T.MathUtils.degToRad(this.cam.fov / 2));
      const d = Math.max(largh / 2 / (tan * a), alt / 2 / tan, 4.2);
      this.camBase = new T.Vector3(0, this.yc, d);
      this.guarda = new T.Vector3(0, this.yc, 0);
      this.fronteCarta = new T.Vector3(0, this.yc + .05, Math.min(1.9, d * .42));
      this.kB = Math.max(1, Math.min(1.75, d * tan * a * 2 * .5 / 1.6, d * tan * 2 * .52 / 2.24));
      if (this.carte) this.carte.forEach(c => { c.userData.base = this.posizione(c.userData.i); if (c.userData.girata && !c.userData.occupata) c.position.copy(c.userData.base); });
    }
    posizione(i) {
      const perRiga = Math.ceil(this.n / this.righe);
      const riga = Math.floor(i / perRiga), col = i % perRiga;
      const inRiga = riga === this.righe - 1 ? this.n - perRiga * riga : perRiga;
      const x = (col - (inRiga - 1) / 2) * 1.35;
      const y = this.righe === 1 ? 0 : (riga === 0 ? .83 : -.83);
      return new T.Vector3(x, y, 0);
    }
    posMazzo(k) { return new T.Vector3((k % 2 ? .03 : -.03), this.yMazzo + k * .025, .05 + k * .02); }
    async prepara() {
      this.carte = await Promise.all(this.esiti.map(async (e, i) => {
        const c = PER_ID[e.id];
        const m = creaCarta(await texFronte(c, e.liv, e.lode, e.olo, e.ultra), texRetro(), c.rarita, 1.1, 1.54);
        m.rotation.y = Math.PI; m.visible = false;
        const fr = m.material[4], re = m.material[5]; fr.roughness = re.roughness = .8; fr.metalness = re.metalness = 0; fr.emissiveIntensity = re.emissiveIntensity = .5;   // niente velo grigio dei riflessi sulla foto
        m.userData = { ...m.userData, i, rarita: c.rarita, girata: false, base: this.posizione(i) };
        const al = aloneSprite(e.ultra ? 0xffe9a8 : COL_RARITA[c.rarita], e.ultra ? 3.8 : c.rarita === "leggendaria" ? 3.2 : c.rarita === "epica" ? 2.6 : 2.0);
        al.visible = false; m.userData.alone = al;
        this.scena.add(al, m);
        return m;
      }));
      this.pronta = true;
      if (this._daAprire) this.apri();
    }
    _tocco(ev, strisciata) {
      if (this.fase === "attesa") { this.apri(); return; }
      if (this.fase !== "carte") return;
      const r = this.r.domElement.getBoundingClientRect();
      const v = new T.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      this.ray.setFromCamera(v, this.cam);
      const hit = this.ray.intersectObjects(this.carte.filter(c => c.userData.girata), false)[0];
      // una carta già scoperta: un tocco apre le statistiche
      if (hit && !strisciata && !hit.object.userData.occupata) { this.cb.onDettaglio && this.cb.onDettaglio(hit.object.userData.i); return; }
      // altrimenti (tocco o strisciata ovunque) si scopre la prossima carta del mazzetto
      this.prossima();
    }
    async apri() {
      if (this.fase !== "attesa") return;
      if (!this.pronta) { this._daAprire = true; return; }
      this.fase = "carica";
      this.cb.onApri && this.cb.onApri();
      const b = this.bustina, liv = VAL_RARITA[this.migliore], centro = new T.Vector3(0, this.yc, 0), kB = this.kB, P = this.px, q = qualitaFx();
      // la bustina si carica: il colore sale un gradino alla volta (comune, rara, epica…) fino a quello della carta migliore
      const scala = [...new Set(this.rar)].concat(["comune", "rara", "epica", "leggendaria"]).filter((r, i, a) => a.indexOf(r) === i && VAL_RARITA[r] <= liv).sort((a, c) => VAL_RARITA[a] - VAL_RARITA[c]);
      if (scala[scala.length - 1] !== this.migliore) scala.push(this.migliore);
      const dur = 560 + scala.length * 330, col = new T.Color(COL_RARITA[scala[0]]), emi = new T.Color(0xffffff);
      suono("carica", dur / (imp.velocita || 1), liv);
      this.luceRara.position.set(0, this.yc, 2); this.zoom(1.28, dur);
      let passo = -1, acc = 0;
      await this.anima(dur, (t, raw) => {
        const k = Math.min(scala.length - 1, Math.floor(raw * scala.length));
        if (k !== passo) {
          passo = k; const c = COL_RARITA[scala[k]]; col.setHex(c); this.tinta(c, .35 + k * .12); this.alone.material.color.setHex(c); this.luceRara.color.setHex(c);
          this.anello(centro, c, 1.7 + k * .45, 520); if (k) { this.nGuscio(centro, c, 1.3 + k * .3, 420); this._sfx(.003 * k, .05 * k); this.scossa = Math.max(this.scossa, .04 * k); }
          if (k >= 2 && this.px) { const a = Math.random() * 6.28; for (let i = 0; i < k - 1; i++) { const g = a + i * 2.1, da = centro.clone().add(V(Math.cos(g) * 2.6, Math.sin(g) * 2.2, .3)); this._scarica(da, centro.clone().add(V(Math.cos(g) * .6, Math.sin(g) * .8, .25)), c); } }
        }
        const f = raw * raw * (.05 + liv * .028);
        b.rotation.z = Math.sin(raw * (44 + liv * 12)) * f; b.position.x = Math.sin(raw * 47) * f * .5; b.rotation.y *= .86; b.rotation.x *= .86; b.position.y = this.yc; b.scale.setScalar(kB * (1 + raw * .12 + Math.sin(raw * 60) * .012 * raw));
        this.fronte.emissive.copy(emi).lerp(col, raw * .55); this.fronte.emissiveIntensity = .3 + raw * .16;
        this.alone.material.opacity = .3 + raw * .6; const z = 4.5 * (1 + raw * (.15 + liv * .1)); this.alone.scale.set(z, z, 1);
        this.luceRara.intensity = raw * (.5 + liv * .28);
        // energia risucchiata dentro la busta
        if (P) for (acc += (1.2 + raw * 3.4) * q; acc >= 1; acc--) { const a = Math.random() * 6.283, d = casuale(1.8, 3), p = centro.clone().add(V(Math.cos(a) * d, Math.sin(a) * d, casuale(-.6, .8))); P.luce.emetti(p, centro.clone().sub(p).multiplyScalar(2.1), { col: col.getHex(), I: 2.2, vita: .46, dim: .05, tipo: "scintilla" }); }
      }, easing.lin);
      this.fase = "apertura";
      // il laser taglia la striscia da sinistra a destra
      suono("strappo");
      const yT = this.yc + this.TAGLIO * kB * 1.12, xL = .86 * kB * 1.12, cL = COL_RARITA[this.migliore], mL = matNastro(cL, 2.6, 1);
      const gL = new T.BufferGeometry(), laser = new T.Mesh(gL, mL); laser.renderOrder = 7; this.scena.add(laser); b.rotation.set(0, 0, 0); b.position.x = 0;
      await this.anima(liv >= 3 ? 420 : 300, (t, raw) => {
        const x = lerp(-xL, xL, t), p = V(x, yT, .16); nastro([V(-xL - .5, yT, .16), V(lerp(-xL - .5, x, .5), yT, .16), p], () => .07, this.cam, gL); mL.uniforms.uT.value = raw;
        if (P) { for (let i = 0; i < 5 * q; i++) { const v = V(casuale(-3, 1), casuale(-.5, 4), casuale(0, 2.5)); P.luce.emetti(p, v, { col: i % 2 ? 0xffffff : cL, I: 3, vita: casuale(.25, .6), dim: .045, tipo: "scintilla", g: 8, att: 1 }); } P.luce.emetti(p, V(0, 0, 0), { col: 0xffffff, I: 2.6, vita: .1, dim: .55, tipo: "bagliore" }); }
      }, easing.inOut);
      this.anima(160, t => { mL.uniforms.uI.value = 2.6 * (1 - t); }).then(() => this.scena.remove(laser));
      // esplosione di luce: la striscia vola via, dalla busta esce una colonna di energia
      const bocca = V(0, yT, .1), forza = .7 + liv * .16;
      this.anello(bocca, cL, 2.6 + liv * .35, 700); this.anello(bocca, 0xffffff, 1.8, 420); this.nGuscio(bocca, cL, 1.6 + liv * .3, 560); this.scossa = .14 + liv * .06; this._sfx(.006 + liv * .003, .22 + liv * .07); this.zoom(1.05, 900);
      this.raggiera(V(0, this.yc + .3, -.4), cL, 3 + liv * .35, 1500);
      if (P) for (let i = 0; i < (50 + liv * 34) * q; i++) { const a = casuale(-.75, .75); P.luce.emetti(bocca.clone().add(V(casuale(-.6, .6) * kB, 0, 0)), V(Math.sin(a) * casuale(2, 7), Math.cos(a) * casuale(3, 9) * forza, casuale(-1, 2.5)), { col: i % 3 ? cL : 0xffffff, I: 2.6, vita: casuale(.4, 1.1), dim: casuale(.05, .13), tipo: i % 4 ? "scintilla" : "bagliore", g: 6, att: 1.1 }); }
      this.anima(500, t => { this.luceRara.intensity = (1 - t) * (4 + liv * 2); });
      const st = this.striscia;
      this.anima(800, t => { st.position.set(t * 2.4, t * 2.2 - t * t * .8, t * 1.3); st.rotation.z = -t * 3.4; st.rotation.x = t * 3; }, easing.out).then(() => { st.visible = false; });
      await this.attendi(170);
      // le carte escono in un vortice e si impilano coperte nel mazzetto, in basso
      this.mazzo.forEach((i, k) => {
        const c = this.carte[i], dove = this.posMazzo(this.n - 1 - k), giro = (k % 2 ? 1 : -1) * (1.1 + (k % 3) * .25);   // la prima da scoprire sta in cima
        c.visible = true; c.position.set(0, this.yc + .2, .05); c.scale.setScalar(.7); c.userData.occupata = true;
        setTimeout(() => {
          suono("esce");
          this.anima(820, t => {
            const u = Math.sin(t * Math.PI);
            c.position.set(lerp(0, dove.x, t) + u * giro * .95, lerp(this.yc + .5, dove.y, t * t) + u * 1.25, lerp(.05, dove.z, t) + u * 1.1);
            c.scale.setScalar(lerp(.7, 1, t)); c.rotation.set(u * .5, Math.PI + (1 - t) * giro * 3.1, (1 - t) * giro * .8 + (k % 2 ? .03 : -.03));
            if (P && t < .85 && Math.random() < .7) P.luce.emetti(c.position, V(0, -.2, 0), { col: this.colTipo, I: 1.8, vita: .45, dim: .09, tipo: "bagliore" });
          }, easing.inOut).then(() => { c.userData.occupata = false; if (P) this.anello(dove, this.colTipo, .9, 300); });
        }, k * 100);
      });
      this.anima(800, t => { b.position.y = this.yc - t * 3.8; b.rotation.x = t * 1.1; b.rotation.z = t * .5; this.corpo.children.forEach(m => { m.material.opacity = 1 - t * .6; }); }, easing.in)
        .then(() => { b.visible = false; });
      await this.attendi(860 + this.n * 100);
      this.alone.material.color.setHex(COL_RARITA[this.migliore]); this.tinta(this.colTipo, .25); this.zoom(1, 1200);
      suono("mazzo");
      this.fase = "carte";
      if (this.sfondo) this.sfondo.classList.add("scuro");   // la stanza si abbassa: adesso contano le carte
      this.cb.onPronte && this.cb.onPronte();
    }
    // una scarica elettrica breve tra due punti
    _scarica(da, a, colore) {
      const m = matNastro(colore, 2.4), g = new T.Mesh(nastro(spezzata(da, a, 5, .5), t => .07 * (1 - t * .3), this.cam), m); g.renderOrder = 7; this.scena.add(g);
      return this.anima(230, (t, raw) => { m.uniforms.uI.value = 2.4 * (1 - raw) * (Math.random() < .3 ? .4 : 1); }, easing.lin).then(() => this.scena.remove(g));
    }
    // scopre la prossima carta del mazzetto
    async prossima() {
      if (this.fase !== "carte" || this._occupato || !this.mazzo.length) return;
      this._occupato = true;
      const i = this.mazzo.shift();
      try { await this.rivela(i); } finally { this._occupato = false; }
      if (this._tutte && this.mazzo.length) this.prossima();
    }
    async rivela(i) {
      const c = this.carte[i], r = this.rar[i], col = COL_RARITA[r], top = r === "leggendaria" || r === "ultra" || r === "jolly", veloce = !!this._tutte;
      c.userData.occupata = true;
      const davanti = this.fronteCarta.clone(), scala = 1.3;
      // la carta sale dal mazzetto e si mette davanti
      suono("esce");
      const da = c.position.clone();
      await this.anima(veloce ? 220 : 320, t => { c.position.lerpVectors(da, davanti, t); c.rotation.z = 0; const s = lerp(1, scala, t); c.scale.set(s, s, s); }, easing.out);
      if (top && !veloce) await this.entrataSpeciale(i, davanti);
      else if (r === "epica" && !veloce) await this.anima(420, (t, raw) => { c.rotation.z = Math.sin(raw * 50) * .05 * raw; }, easing.lin);
      // si gira
      this.luceRara.color.setHex(col); this.luceRara.position.set(0, this.yc, 2.5);
      this.anima(top ? 1100 : 600, t => { this.luceRara.intensity = Math.sin(t * Math.PI) * (r === "ultra" ? 10 : top ? 6 : r === "epica" ? 3.5 : 2); });
      suono("gira", r);
      if (r !== "comune") this.raggiera(davanti, col, r === "rara" ? 1.7 : r === "epica" ? 2.5 : 3.6, veloce ? 600 : top ? 2300 : 1300);
      this.tinta(col, top ? .75 : r === "epica" ? .5 : .28);
      await this.anima(veloce ? 320 : 480, t => {
        c.rotation.y = Math.PI * (1 - t); c.rotation.z = 0;
        c.position.z = davanti.z + Math.sin(t * Math.PI) * .4;
        const s = scala * (1 + Math.sin(t * Math.PI) * .1); c.scale.set(s, s, s);
      }, easing.back);
      c.rotation.y = 0; c.userData.girata = true;
      this.anello(davanti, col, top ? 3 : r === "epica" ? 2.2 : 1.5, top ? 800 : 520); if (top) { this.anello(davanti, 0xffffff, 2, 520); this.nGuscio(davanti, col, 2.4, 700); this._sfx(.012, r === "ultra" ? .5 : .32); this.zoom(1.16, 260); } else if (r === "epica") { this._sfx(.006, .14); this.nGuscio(davanti, col, 1.5, 480); }
      const n = { comune: 20, rara: 40, epica: 70, leggendaria: 130, ultra: 220, jolly: 90 }[r];
      this.esplosione(davanti.clone().add(new T.Vector3(0, 0, .2)), col, n, { velocita: top ? 4 : 2.6, su: 1.2 });
      if (top) {
        this.scossa = r === "ultra" ? .45 : .25;
        const colori = r === "ultra" ? [0xffe9a8, 0x111111, 0xf2c14e, 0xffffff, 0xc9a13a, 0x000000] : r === "jolly" ? [0xffffff, 0xe8f0ff, 0xffffff, 0xd8d8e8] : [0xf2c14e, 0xffffff, 0xff2e46];
        colori.forEach((cc, k) => setTimeout(() => this.esplosione(davanti.clone().add(new T.Vector3(0, .3, .2)), cc, 50, { velocita: 3.8, su: 1.6, durata: 1300 }), (k + 1) * 180));
        if (r === "ultra") this.scritta("ULTRA!", "#ffe9a8", davanti.clone().add(new T.Vector3(0, 1.2, .3)), .45, 2400);
        if (r === "jolly") this.scritta("JOLLY!", "#ffffff", davanti.clone().add(new T.Vector3(0, 1.5, .3)), .45, 2400);
      }
      const e = this.esiti[i];
      const etichetta = e.ultra ? "" : e.olo ? "Olografica!" : e.nuova ? "Nuova!" : e.pot ? `+${e.pot} potenziatori` : e.extra ? `+${e.extra} monete` : "";
      if (etichetta) this.scritta(etichetta, e.olo ? "#c86eff" : e.nuova ? "#ff2e46" : "#f2c14e", davanti.clone().add(new T.Vector3(0, 1.05, .3)), .28, e.olo ? 2200 : 1500);
      if (e.olo) [0xff5078, 0xffd25a, 0x5affaa, 0x50beff, 0xc86eff].forEach((cc, k) => setTimeout(() => this.esplosione(davanti.clone().add(new T.Vector3(0, .2, .2)), cc, 40, { velocita: 3, su: 1.4 }), k * 140));
      if (top) this.attendi(300).then(() => this.zoom(1, 900));
      this.velo.material.opacity > 0 && this.anima(500, t => { this.velo.material.opacity = (1 - t) * .82; this.ambiente.intensity = lerp(.1, .55, t); this.faro.intensity = lerp(.3, 1.3, t); });
      // un attimo per guardarla, poi va al suo posto
      await this.attendi(veloce ? 140 : top ? 1100 : 520);
      const base = c.userData.base;
      await this.anima(veloce ? 240 : 360, t => { c.position.lerpVectors(davanti, base, t); const s = lerp(scala, 1, t); c.scale.set(s, s, s); }, easing.inOut);
      c.position.copy(base); c.scale.set(1, 1, 1);
      suono("posa");
      c.userData.occupata = false; c.userData.alone.visible = true;
      this.cb.onGira && this.cb.onGira(i, !this.mazzo.length);
    }
    // leggendaria o Ultra: si spegne tutto e arrivano, uno alla volta, serie, ruolo e tipo
    async entrataSpeciale(i, davanti) {
      const c = this.carte[i], carta = PER_ID[this.esiti[i].id], ultra = this.rar[i] === "ultra";
      await this.anima(450, t => { this.velo.material.opacity = t * .82; this.ambiente.intensity = lerp(.55, .1, t); this.faro.intensity = lerp(1.3, .3, t); });
      const serie = SERIE[carta.serie] || { nome: carta.serie, simbolo: "★", colore: "#f2c14e" };
      const ruolo = (RUOLI[carta.ruolo] || {}).nome || carta.ruolo;
      const stile = { FOR: "Forza", DIF: "Difesa", VEL: "Velocità" }[carta.stile] || carta.stile;
      const passi = [[`${serie.simbolo} ${serie.nome}`, serie.colore], [ruolo, "#ffffff"], [stile, carta.stile === "FOR" ? "#ff6a5a" : carta.stile === "DIF" ? "#6ab8ff" : "#7dff9a"]];
      if (ultra) passi.push(["ULTRA", "#ffe9a8"]);
      for (const [testo, colore] of passi) {
        suono("rullo");
        this.cartello(testo, colore, davanti.clone().add(new T.Vector3(0, 1.3, .3)), .34, 560);
        this.esplosione(davanti.clone().add(new T.Vector3(0, 1.2, .1)), new T.Color(colore).getHex(), 18, { velocita: 1.6, su: 1 });
        await this.anima(520, (t, raw) => { c.rotation.z = Math.sin(raw * 60) * .03 * raw; c.position.z = davanti.z + raw * .08; }, easing.lin);
      }
      c.rotation.z = 0;
    }
    // una scritta ferma sotto la carta (compare con un piccolo rimbalzo e sparisce): per l'entrata speciale
    cartello(testo, colore, pos, scala, durata) {
      const { tex, aspect } = texTesto(testo, colore);
      const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
      sp.position.copy(pos); sp.renderOrder = 11; this.scena.add(sp);
      this.anima(durata, t => {
        const k = t < .25 ? easing.back(t / .25) : 1;
        sp.scale.set(scala * aspect * k, scala * k, 1);
        sp.material.opacity = t < .8 ? 1 : 1 - (t - .8) / .2;
      }, easing.lin).then(() => { this.scena.remove(sp); tex.dispose(); sp.material.dispose(); });
    }
    giraTutte() { this._tutte = true; this.prossima(); }
    // ---- lo sfondo della stanza (CSS): zoom del tunnel e colore della luce ----
    zoom(k, dur = 600) { const el = this.sfondo; if (el && !ridotto) { el.style.transition = `transform ${dur}ms cubic-bezier(.2,.8,.2,1)`; el.style.transform = `scale(${k})`; } }
    tinta(col, forza = .5) { const el = this.elTinta; if (el) { el.style.setProperty("--c", "#" + new T.Color(col).getHexString()); el.style.opacity = forza; } }
    // cerchio che si allarga rivolto verso chi guarda
    anello(pos, colore, raggio = 2, dur = 600) {
      const m = matAdditivo(VS_UV, FS_ANELLO, { uCol: { value: new T.Color(colore) }, uK: { value: 0 }, uI: { value: 2 } }), a = new T.Mesh(new T.PlaneGeometry(raggio * 2, raggio * 2), m);
      a.position.copy(pos); a.position.z -= .05; a.renderOrder = 6; this.scena.add(a); return this.anima(dur, t => { m.uniforms.uK.value = t; }, easing.out).then(() => this.scena.remove(a));
    }
    // raggi di luce che girano dietro alla carta
    raggiera(pos, colore, dim, dur) {
      const m = matAdditivo(VS_UV, `uniform vec3 uCol; uniform float uT; uniform float uI; varying vec2 vUv;
        void main(){ vec2 q = vUv - .5; float r = length(q) * 2.0, a = atan(q.y, q.x); float f = pow(.5 + .5 * sin(a * 9.0 + uT * 1.3), 5.0) + .7 * pow(.5 + .5 * sin(a * 14.0 - uT * 1.9), 7.0);
          float s = smoothstep(1.0, .1, r); gl_FragColor = vec4(uCol * (f * s * s + exp(-r * r * 9.0) * .8) * uI, 0.0); }`, { uCol: { value: new T.Color(colore) }, uT: { value: 0 }, uI: { value: 0 } });
      const a = new T.Mesh(new T.PlaneGeometry(dim * 2, dim * 2), m); a.position.copy(pos); a.position.z -= .3; a.renderOrder = 6; this.scena.add(a);
      return this.anima(dur, (t, raw) => { m.uniforms.uT.value = raw * dur / 400; m.uniforms.uI.value = 1.5 * Math.min(1, raw * 8) * Math.min(1, (1 - raw) * 3); }, easing.lin).then(() => this.scena.remove(a));
    }
    distruggi() { if (this._rtEnv) this._rtEnv.dispose(); this.r.domElement.removeEventListener("pointerdown", this._giu); this.r.domElement.removeEventListener("pointerup", this._su); super.distruggi(); }
  }

  Apertura.prototype.nOnda = () => Promise.resolve();   // le onde a terra qui non servono: ci sono gli anelli
  return { get disponibile() { return disponibile; }, Apertura, texFronte, imposta(o) { Object.assign(imp, o); }, get impostazioni() { return { ...imp }; }, svuotaCache() { for (const k in cacheFronte) { cacheFronte[k].dispose(); delete cacheFronte[k]; } } };
})();
