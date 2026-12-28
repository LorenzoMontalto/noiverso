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

  class Arena extends Base {
    constructor(contenitore, opz = {}) {
      super(contenitore);
      this.opz = opz;
      this.fx = opz.schermo || null;     // livello DOM per gli effetti a schermo
      const s = this.scena;
      s.fog = new T.Fog(0x0d0a0c, 13, 34);
      this.ambiente = new T.AmbientLight(0xffffff, .5); s.add(this.ambiente);
      const rossa = new T.PointLight(0xff2e46, 2.4, 16); rossa.position.set(3, 3, -3); s.add(rossa);
      const ciano = new T.PointLight(0x3fd8ff, 1.8, 16); ciano.position.set(-3, 3, 3); s.add(ciano);
      const alto = new T.DirectionalLight(0xffffff, .65); alto.position.set(0, 7, 5); s.add(alto);
      this.luci = { rossa, ciano, alto };
      this.flash = new T.PointLight(0xffffff, 0, 14); this.flash.position.set(0, 3, 0); s.add(this.flash);
      // pavimento: niente calcolo delle luci su ogni pixel (era la parte più pesante), solo colore e pozze di luce finte
      const pav = new T.Mesh(new T.PlaneGeometry(60, 60), new T.MeshBasicMaterial({ color: 0x120d11 }));
      pav.rotation.x = -Math.PI / 2; s.add(pav);
      this.pavimento = pav;
      this.pozze = [0xff2e46, 0x3fd8ff, 0xffffff].map((col, k) => {
        const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: puntino(), color: col, transparent: true, opacity: k === 2 ? .1 : .32, blending: T.AdditiveBlending, depthWrite: false }));
        m.rotation.x = -Math.PI / 2; m.position.y = .004; m.scale.setScalar(k === 2 ? 12 : 9); m.renderOrder = -1; s.add(m); return m;
      });
      const griglia = new T.GridHelper(60, 84, 0xff2e46, 0x3a1820);
      griglia.material.transparent = true; griglia.material.opacity = .3; griglia.position.y = .002; s.add(griglia);
      this.griglia = griglia;
      this.pedane = [0, 1].map(l => {
        const p = new T.Mesh(new T.CylinderGeometry(.7, .74, .05, 48), new T.MeshStandardMaterial({ color: 0x1d151b, emissive: l ? 0x5a1020 : 0x103a48, emissiveIntensity: .7, metalness: .5, roughness: .4 }));
        const anello = new T.Mesh(new T.TorusGeometry(.72, .016, 8, 64), new T.MeshBasicMaterial({ color: l ? 0xff2e46 : 0x3fd8ff }));
        anello.rotation.x = Math.PI / 2; anello.position.y = .03; p.add(anello);
        const onda = new T.Mesh(new T.RingGeometry(.7, .78, 48), new T.MeshBasicMaterial({ color: l ? 0xff2e46 : 0x3fd8ff, transparent: true, opacity: .5, side: T.DoubleSide, depthWrite: false }));
        onda.rotation.x = -Math.PI / 2; onda.position.y = .035; p.add(onda);
        p.userData.onda = onda;
        s.add(p); return p;
      });
      // pulviscolo che sale lento (rosso e azzurro): la scena non è mai ferma
      this.pulviscolo = [0xff2e46, 0x3fd8ff, 0xf2c14e].map((col, k) => {
        const n = imp.qualita === "bassa" ? 25 : 70, geo = new T.BufferGeometry(), arr = new Float32Array(n * 3);
        for (let q = 0; q < n; q++) { arr[q * 3] = (Math.random() - .5) * 18; arr[q * 3 + 1] = Math.random() * 6; arr[q * 3 + 2] = (Math.random() - .5) * 12 - 1; }
        geo.setAttribute("position", new T.BufferAttribute(arr, 3));
        const pts = new T.Points(geo, new T.PointsMaterial({ map: puntino(), color: col, size: k === 2 ? .05 : .08, transparent: true, opacity: .7, blending: T.AdditiveBlending, depthWrite: false }));
        s.add(pts); return pts;
      });
      this.deriva = V(0, 0, 0);
      this.punta = V(0, 0, 0);
      this.lati = [[], []];        // per lato: [{ gruppo, carta, targa, id, i }]
      this.attivoIdx = [0, 0];
      this.stato = [{}, {}];
      this.extra = [{}, {}];
      this.adattaCamera();

      this.aggiornatori.push((t, dt) => {
        const k = 1 - Math.exp(-dt * 8);
        for (const l of [0, 1]) this.lati[l].forEach((u, i) => {
          if (u.occupata) { if (performance.now() - u.occupataDa() < 6000 / imp.velocita) return; u.occupata = false; u.gruppo.rotation.z = 0; }
          const attiva = i === this.attivoIdx[l];
          const p = attiva ? this.posAttiva(l) : this.posPanchina(l, i);
          const sc = attiva ? this.L.scalaAtt[l] : this.L.scalaPan2[l];
          u.gruppo.scale.lerp(V(sc, sc, sc), k);
          u.targa.scale.setScalar(attiva ? 1 : 1.02);
          u.targa.rotation.x = this.inclina * .9;
          if (u.pv <= 0) { u.gruppo.position.lerp(V(p.x, .06, p.z), k); u.gruppo.rotation.set(-Math.PI / 2, 0, 0); return; }
          const respiro = Math.sin(t * 1.6 + i + l * 2);
          u.gruppo.position.lerp(V(p.x, p.y + respiro * (attiva ? .07 : .03), p.z), k);
          u.gruppo.rotation.x = this.inclina + (attiva ? Math.sin(t * 1.1 + l) * .035 : 0);
          u.gruppo.rotation.y = (attiva ? (l ? -.24 : .24) : (l ? -.12 : .12)) + Math.sin(t * .8 + i) * (attiva ? .07 : .03);
          u.gruppo.rotation.z = attiva ? Math.sin(t * 1.3 + l * 1.7) * .03 : 0;
          const st = attiva ? this.stato[l] : {};
          const op = st.nebbia ? .35 : 1;
          u.carta.userData.materiali.forEach(m => { m.transparent = op < 1; m.opacity = op; });
          if (attiva && st.brucia && Math.random() < dt * 14) this.esplosione(u.gruppo.position.clone().add(V((Math.random() - .5) * .8, -.4, 0)), 0xff7a45, 3, { velocita: .5, su: 2, gravita: -.6, durata: 700, dimensione: .09 });
        });
        for (const l of [0, 1]) {
          const u = this.attiva(l);
          const sc = this.extra[l].scudo;
          if (sc) { sc.visible = !!this.stato[l].scudo && !!u && u.pv > 0; if (u) sc.position.copy(u.gruppo.position); sc.rotation.y += dt * .6; sc.material.opacity = .18 + Math.sin(t * 3) * .06; }
          const st = this.extra[l].stelle;
          if (st) { st.visible = !!this.stato[l].stordito && !!u; if (u) { st.position.copy(u.gruppo.position); st.position.y += .9; } st.rotation.y += dt * 3; }
          // onda che si allarga dalla pedana
          const onda = this.pedane[l].userData.onda, mio = this.turnoDi === l, f = (t * (mio ? 1.4 : .6) + l * .5) % 1;
          onda.scale.setScalar(1 + f * (mio ? 2.2 : 1.6)); onda.material.opacity = (mio ? .9 : .4) * (1 - f);
          this.pedane[l].material.emissiveIntensity = mio ? 1.4 + Math.sin(t * 6) * .4 : .5;
        }
        // telecamera che respira, luci che girano, pavimento che scorre, pulviscolo che sale
        this.deriva.set(Math.sin(t * .23) * .35, Math.sin(t * .31) * .15, Math.cos(t * .19) * .25);
        this.luci.rossa.intensity = (this._luceBase ?? 2.4) + Math.sin(t * 2.3) * .3;
        this.luci.rossa.position.set(3 + Math.sin(t * .5) * 2, 3, -3 + Math.cos(t * .5) * 1.5);
        this.luci.ciano.position.set(-3 + Math.cos(t * .4) * 2, 3, 3 + Math.sin(t * .4) * 1.5);
        this.pozze[0].position.set(this.luci.rossa.position.x, .004, this.luci.rossa.position.z);
        this.pozze[1].position.set(this.luci.ciano.position.x, .004, this.luci.ciano.position.z);
        this.pozze[2].material.opacity = .08 + this.flash.intensity * .03;
        this.griglia.position.z = (t * .25) % (60 / 84);
        this.pulviscolo.forEach((pts, q) => {
          const a = pts.geometry.attributes.position.array;
          for (let n = 0; n < a.length; n += 3) { a[n + 1] += dt * (.25 + q * .1); a[n] += Math.sin(t + n) * dt * .1; if (a[n + 1] > 6) a[n + 1] = 0; }
          pts.geometry.attributes.position.needsUpdate = true;
        });
      });
      for (const l of [0, 1]) {
        const sc = new T.Mesh(new T.IcosahedronGeometry(.95, 1), new T.MeshBasicMaterial({ color: 0x3fd8ff, wireframe: true, transparent: true, opacity: .2 }));
        sc.visible = false; this.scena.add(sc); this.extra[l].scudo = sc;
        const g = new T.Group();
        for (let i = 0; i < 3; i++) { const sp = aloneSprite(0xffe066, .22); const a = i / 3 * Math.PI * 2; sp.position.set(Math.cos(a) * .35, 0, Math.sin(a) * .35); g.add(sp); }
        g.visible = false; this.scena.add(g); this.extra[l].stelle = g;
      }
      this.ray = new T.Raycaster();
      this._tocco = ev => {
        if (!this.opz.onTocco) return;
        const r = this.r.domElement.getBoundingClientRect();
        this.ray.setFromCamera(new T.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1), this.cam);
        const hit = this.ray.intersectObjects(this.lati[0].map(u => u.carta), false)[0];
        if (hit) this.opz.onTocco(0, hit.object.userData.i);
      };
      this.r.domElement.addEventListener("pointerdown", this._tocco);
    }

    // Disposizione in diagonale: la tua squadra in basso a sinistra, quella avversaria in alto a destra.
    // I punti sono in coordinate dello schermo (da −1 a 1) e indicano dove la carta "poggia i piedi":
    // li proietto sul pavimento, così la disposizione resta giusta con qualsiasi forma dello schermo.
    adattaCamera() {
      const a = this.cam.aspect || 1;
      // "pieno": il campo copre tutto lo schermo e i comandi stanno sopra, in basso a destra
      const pieno = this.box.clientHeight >= (window.innerHeight || 0) * .85 && a >= 1.2;
      // punti = centro della carta sullo schermo (da −1 a 1)
      const cop = Math.max(0, Math.min(.7, this.copertura || 0)), alto = pieno || (a < 1.2 && this.box.clientHeight >= (window.innerHeight || 0) * .85);
      // telefono in verticale a tutto schermo: le carte stanno nella parte libera sopra i comandi.
      // (u, v): u da −1 a 1 in orizzontale, v da 0 (in alto) a 1 (dove iniziano i comandi)
      const libero = ([u, v]) => [u, 1 - 2 * v * (1 - cop)];
      this.L = alto && a < 1.2
        ? { att: [libero([-.42, .69]), libero([.5, .42])], pan: [[[-.86, .415], [-.63, .415], [-.4, .415], [-.17, .415]].map(libero), [[.2, .16], [.39, .16], [.58, .16], [.77, .16]].map(libero)],
            scalaAtt: [.9, .98], scalaPan: .4, dist: 9.6 * Math.max(.8, Math.min(1.15, (1 - cop) / .62)), elev: .72 }
        : pieno
        ? { att: [[-.24, -.33], [.25, .48]], pan: [[[-.88, -.46], [-.74, -.46], [-.6, -.46], [-.46, -.46]], [[.46, .67], [.6, .67], [.74, .67], [.88, .67]]],
            scalaAtt: [1, 1.12], scalaPan: .55, dist: 9.4, elev: .62 }
        : a >= 1.25
        ? { att: [[-.55, -.22], [.55, .32]], pan: [[[-.25, -.55], [-.08, -.55], [.09, -.55], [.26, -.55]], [[-.26, .62], [-.09, .62], [.08, .62], [.25, .62]]],
            scalaAtt: [1, 1.1], scalaPan: .5, dist: 8.4, elev: .66 }
        : { att: [[-.42, -.4], [.55, .24]], pan: [[[-.88, .14], [-.66, .14], [-.44, .14], [-.22, .14]], [[.24, .66], [.43, .66], [.62, .66], [.81, .66]]],
            scalaAtt: [1, 1], scalaPan: .46, dist: 8.6, elev: .72 };
      // 28 dic 2026: telecamera più bassa, così dietro alle carte si vede il posto in cui si combatte (prima quasi solo pavimento).
      // Le carte restano nello stesso punto dello schermo e grandi uguali: cambia la distanza, quindi correggo la scala.
      {
        const L = this.L, e0 = L.elev, e1 = a < 1 ? .56 : .36, D = L.dist / Math.max(.75, Math.min(1, a)), tg = Math.tan(20 * Math.PI / 180);
        const lontano = (ny, h, e) => (.2 + D * Math.sin(e) - h) / Math.max(.06, Math.sin(e - Math.atan(ny * tg)));
        const h0 = L.scalaAtt.map(k => 1.16 * k + .08), hp = 1.16 * L.scalaPan * 1.15 + .04;
        L.scalaAtt = L.scalaAtt.map((k, l) => { const t0 = lontano(L.att[l][1], h0[l], e0); let k1 = k; for (let i = 0; i < 3; i++) k1 = k * lontano(L.att[l][1], 1.16 * k1 + .08, e1) / t0; return k1; });
        const pt = L.pan.map(r => r[0][1]), t0 = pt.map(y => lontano(y, hp, e0));
        L.tPan = Math.min(17, lontano(pt[1], hp, e1)); L.scalaPan2 = [lontano(pt[0], hp, e1) / t0[0], L.tPan / t0[1]].map(k => L.scalaPan * k); L.scalaPan = Math.max(...L.scalaPan2);
        L.elev = e1;
      }
      const dir = V(0, Math.sin(this.L.elev), Math.cos(this.L.elev));
      this.guarda = V(0, .2, 0);
      this.camBase = this.guarda.clone().addScaledVector(dir, this.L.dist / Math.max(.75, Math.min(1, a)));
      this.inclina = -this.L.elev * .55;
      this.cam.position.copy(this.camBase); this.cam.lookAt(this.guarda);
      this.cam.updateMatrixWorld(); this.cam.updateProjectionMatrix();
      // dal punto sullo schermo al punto nello spazio, all'altezza a cui fluttua la carta
      const punto = ([nx, ny], h) => {
        const d = V(nx, ny, .5).unproject(this.cam).sub(this.cam.position).normalize();
        const t = d.y < -.01 ? (h - this.cam.position.y) / d.y : 30;
        return this.cam.position.clone().addScaledVector(d, Math.min(t, 30));
      };
      this.hAtt = this.L.scalaAtt.map(k => 1.16 * k + .08);
      this.hPan = 1.16 * this.L.scalaPan * 1.15 + .04;
      // la panchina nemica resta sospesa a mezz'aria invece di allontanarsi all'orizzonte
      const inAria = ([nx, ny]) => { const d = V(nx, ny, .5).unproject(this.cam).sub(this.cam.position).normalize(); return this.cam.position.clone().addScaledVector(d, this.L.tPan); };
      this.P = { att: this.L.att.map((q, l) => punto(q, this.hAtt[l])), pan: this.L.pan.map((r, l) => r.map(q => l ? inAria(q) : punto(q, 1.16 * this.L.scalaPan2[0] * 1.15 + .04))) };
      if (this._fondo && this._fondo.forma !== this._forma()) this._mettiFondo(this.campo);
      if (this.pedane) this.pedane.forEach((p, l) => { p.position.set(this.P.att[l].x, .025, this.P.att[l].z); const k = this.L.scalaAtt[l]; p.scale.set(k, 1, k); });
    }
    impostaCopertura(fr) { if (Math.abs((this.copertura || 0) - fr) < .02) return; this.copertura = fr; this.adattaCamera(); this.cam.updateProjectionMatrix(); }
    posAttiva(l) { return this.P.att[l].clone(); }
    posPanchina(l, i) {
      const altri = (this.lati[l].length ? this.lati[l].map((_, k) => k) : [0, 1, 2, 3, 4]).filter(k => k !== this.attivoIdx[l]);
      const r = Math.max(0, altri.indexOf(i));
      return this.P.pan[l][Math.min(r, 3)].clone();
    }
    attiva(l) { return this.lati[l][this.attivoIdx[l]]; }
    pos(l) { const u = this.attiva(l); return u ? u.gruppo.position.clone() : this.posAttiva(l); }
    // punto sullo schermo (in pixel della pagina) sopra la carta in campo di un lato: serve alle reazioni
    puntoSchermo(l, su = .35) {
      const k = (this.L && this.L.scalaAtt && this.L.scalaAtt[l]) || 1;
      const p = this.pos(l).add(V(0, su * k, 0)).project(this.cam), r = this.r.domElement.getBoundingClientRect();
      if (p.z > 1) return null;
      return { x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height };
    }

    async _creaUnita(l, i, x) {
      const carta = creaCarta(await texFronte(x.c, x.liv, x.lode, x.olo, x.ultra, x.stelle, x.cc), texRetro(), x.c.rarita);
      carta.userData.i = i;
      const gruppo = new T.Group();
      gruppo.add(carta);
      // targa sotto la carta: barra dei PV e statistiche (attacco, difesa, velocità)
      const cv = document.createElement("canvas"); cv.width = 384; cv.height = 124;
      const tex = nuovaTexture(cv);
      const targa = new T.Mesh(new T.PlaneGeometry(1.14, 1.14 * 124 / 384), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
      targa.position.set(0, -.92, .03);
      tieni(targa.geometry); tieni(targa.material); tieni(tex);
      targa.renderOrder = 2;
      gruppo.add(targa);
      // entra in scena volando dal proprio angolo
      gruppo.position.set(l ? 9 : -9, 2, l ? -6 : 5);
      this.scena.add(gruppo);
      const u = { gruppo, carta, targa, cv, tex, id: x.id, serie: x.c && x.c.serie, i, pv: x.pv, pvMax: x.pvMax, stat: statVisibili(x) };
      // segno quando una carta diventa "occupata" (un'animazione la sta muovendo): se resta così troppo a lungo
      // (animazione interrotta, due animazioni sovrapposte), il ciclo qui sotto la libera e lei torna al suo posto
      let occ = false, occDa = 0;
      Object.defineProperty(u, "occupata", { get: () => occ, set: v => { occ = !!v; occDa = occ ? performance.now() : 0; }, enumerable: true });
      u.occupataDa = () => occDa;
      this._targa(u);
      return u;
    }
    _barra(u) { this._targa(u); }
    // ================= EFFETTI NUOVI (dic 2026) =================
    // Si accendono con attivaNuovi(true): bagliore (se la qualità non è "bassa") e particelle sulla scheda grafica.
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
    // ferma tutto per un attimo (hit-stop): fa sentire il colpo
    fermo(ms = 70) { if (ridotto) return; const ora = performance.now(); if (!this._fermoFino) this._fermoInizio = ora; this._fermoFino = Math.max(this._fermoFino || 0, ora + ms); }
    _sfx(aberr = 0, lampo = 0) { if (!this.bagliore) return; this.bagliore.aberr = Math.max(this.bagliore.aberr, aberr); this.bagliore.lampo = Math.max(this.bagliore.lampo, lampo); }
    _luce(pos, colore, forza = 8, dur = 450) {
      if (!this._luci) return;
      const L = this._prendiLuce(colore, pos), tok = L._tok;
      return this.anima(dur, t => { if (L._tok === tok) L.intensity = forza * (1 - t) * (1 - t); }, easing.lin);
    }
    // ---- esplosione: lampo, palla di fuoco, scintille, fumo, onda d'urto, luce ----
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
    nOnda(pos, colore, raggio = 2.5, dur = 650) {
      const m = matAdditivo(VS_UV, FS_ANELLO, { uCol: { value: new T.Color(colore) }, uK: { value: 0 }, uI: { value: 2.2 } });
      const a = new T.Mesh(new T.PlaneGeometry(raggio * 2, raggio * 2), m); a.rotation.x = -Math.PI / 2; a.position.copy(pos); a.renderOrder = 4; this.scena.add(a);
      return this.anima(dur, t => { m.uniforms.uK.value = t; }, easing.out).then(() => this.scena.remove(a));
    }
    nGuscio(pos, colore, raggio = 1.4, dur = 420) {
      const m = matAdditivo(VS_FRESNEL, FS_GUSCIO, { uCol: { value: new T.Color(colore) }, uK: { value: 0 }, uI: { value: 2.4 } });
      const s = new T.Mesh(new T.SphereGeometry(1, 32, 16), m); s.position.copy(pos); this.scena.add(s);
      return this.anima(dur, t => { m.uniforms.uK.value = t; s.scale.setScalar(.15 + t * raggio); }, easing.out).then(() => this.scena.remove(s));
    }
    // ---- fuoco: fiamme che salgono, braci e fumo; "getto" = fiamme che volano verso il bersaglio ----
    nFuoco(pos, { colore = 0xff6a1a, dur = 900, larg = .35, forza = 1 } = {}) {
      const P = this.px; if (!P) return this.esplosione(pos, colore, 30, { su: 2, gravita: -.5 });
      const q = imp.qualita === "bassa" ? .4 : imp.qualita === "media" ? .7 : 1;
      const L = this._prendiLuce(colore, pos.clone().add(V(0, .5, 0))), tok = L._tok;
      let acc = 0;
      return this.anima(dur, (t, raw) => {
        if (L._tok === tok) L.intensity = (4 + Math.random() * 2.5) * Math.sin(raw * Math.PI) * forza;
        acc += 3.2 * q * forza;
        for (; acc >= 1; acc--) {
          const r = Math.sqrt(Math.random()) * larg, a = Math.random() * 6.283, p = pos.clone().add(V(Math.cos(a) * r, -.35 + Math.random() * .1, Math.sin(a) * r * .6));
          P.luce.emetti(p, V((Math.random() - .5) * .3, casuale(.8, 1.6), (Math.random() - .5) * .2), { col: colore, I: 2.3, vita: casuale(.45, .85), dim: casuale(.22, .38) * (1 - r / larg * .5), tipo: "fiamma", g: -1.2, att: .9, cresce: .25 });
          if (Math.random() < .25) P.luce.emetti(p, V((Math.random() - .5) * 1.2, casuale(1.4, 2.8), (Math.random() - .5) * .8), { col: 0xffc060, I: 2.4, vita: casuale(.8, 1.4), dim: .04, tipo: "brace", g: -.3, att: .6 });
          if (Math.random() < .12) P.fumo.emetti(p.clone().add(V(0, .9, 0)), V((Math.random() - .5) * .3, casuale(.6, 1), 0), { col: 0x2a2020, vita: casuale(1, 1.6), dim: .35, tipo: "fumo", cresce: 2.8, att: .8 });
        }
      }, easing.lin).then(() => { if (L._tok === tok) L.intensity = 0; });
    }
    async nGetto(da, a, { colore = 0xff6a1a, dur = 800 } = {}) {
      const P = this.px; if (!P) return this.getto(da, a, { colore, dur });
      const q = qualitaFx(), fuoco = caldo(colore), scuro = luminosita(colore) < .14;
      const dir = a.clone().sub(da), lung = dir.length(); dir.normalize();
      const L = this._prendiLuce(colore), tok = L._tok;
      let acc = 0, colpito = false;
      await this.anima(dur, (t, raw) => {
        if (L._tok === tok) { L.position.copy(da).lerp(a, .5); L.intensity = 5 * Math.sin(raw * Math.PI); }
        acc += 5 * q;
        for (; acc >= 1; acc--) {
          const v = dir.clone().multiplyScalar(lung * casuale(1.6, 2.3)).add(V((Math.random() - .5) * .9, (Math.random() - .3) * .7, (Math.random() - .5) * .6));
          if (scuro) P.fumo.emetti(da.clone().add(sfera(.08)), v, { col: colore, vita: casuale(.45, .6), dim: casuale(.18, .28), tipo: "fumo", att: 1.4, cresce: 2.4 });
          else P.luce.emetti(da.clone().add(sfera(.08)), v, { col: colore, I: 2.2, vita: casuale(.45, .6), dim: casuale(.16, .26), tipo: fuoco ? "fiamma" : "bagliore", att: 1.4, cresce: fuoco ? 2.6 : 1.8, g: fuoco ? -.4 : 0 });
          if (!scuro && Math.random() < .3) P.luce.emetti(da, v.clone().multiplyScalar(1.2), { col: fuoco ? 0xffd27a : piuChiaro(colore, .5), I: 3, vita: .4, dim: .05, tipo: "scintilla", att: .8 });
        }
        if (!colpito && raw > .45) { colpito = true; if (fuoco) this.nFuoco(a.clone(), { colore, dur: dur * .9, larg: .45, forza: .8 }); }
      }, easing.lin);
      if (L._tok === tok) L.intensity = 0;
    }
    // ---- fulmine: linea spezzata con rami, nucleo bianco e alone colorato; lampeggia più volte ----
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
    // ---- raggio d'energia: si accende, pulsa con un rumore che scorre, colpisce con scintille continue ----
    async nRaggio(da, a, { colore = 0x5ad0ff, dur = 900, spessore = 1 } = {}) {
      const P = this.px; if (!P) return this.raggio(da, a, { colore, dur });
      const m = matNastro(colore, 2.4, 1), m2 = matNastro(colore, .7, 1);
      const n = 24, punti = [...Array(n)].map((_, i) => da.clone().lerp(a, i / (n - 1)));
      const geo = new T.BufferGeometry(), geo2 = new T.BufferGeometry();
      const raggio = new T.Mesh(geo, m), alone = new T.Mesh(geo2, m2); this.scena.add(raggio, alone);
      const L = this._prendiLuce(colore, a), tok = L._tok;
      this.fermo(40); this._sfx(.004, .05);
      const dir = a.clone().sub(da).normalize();
      await this.anima(dur, (t, raw) => {
        const k = raw < .12 ? easing.out(raw / .12) : raw > .82 ? 1 - easing.in((raw - .82) / .18) : 1 + Math.sin(raw * 70) * .08;
        const w = .16 * spessore * k;
        const onda = punti.map((p, i) => p.clone().add(V(0, Math.sin(i * .7 + raw * 40) * .025 * k, 0)));
        nastro(onda, s => w * (1 - s * .25), this.cam, geo); nastro(onda, s => w * 3.2 * (1 - s * .2), this.cam, geo2);
        m.uniforms.uT.value = m2.uniforms.uT.value = raw * dur / 1000;
        if (L._tok === tok) L.intensity = 7 * k;
        if (k > .3) {
          P.luce.emetti(da, V(0, 0, 0), { col: colore, I: 2.4, vita: .12, dim: .7 * k, tipo: "bagliore" });
          P.luce.emetti(a, V(0, 0, 0), { col: piuChiaro(colore, .4), I: 2.6, vita: .14, dim: 1.1 * k, tipo: "bagliore" });
          for (let i = 0; i < 3; i++) { const v = sfera(casuale(2.5, 6)).addScaledVector(dir, -2); P.luce.emetti(a, v, { col: piuChiaro(colore, .6), I: 3, vita: casuale(.2, .45), dim: .04, tipo: "scintilla", g: 4, att: 2 }); }
          if (Math.random() < .5) this.scossa = Math.max(this.scossa, .05);
        }
      }, easing.lin);
      this.scena.remove(raggio, alone); m.dispose(); m2.dispose(); if (L._tok === tok) L.intensity = 0;
      this.nOnda(V(a.x, .04, a.z), colore, 1.8);
    }
    // ---- cura: anello a terra, colonna di luce, scintille che salgono a spirale, la carta che si illumina ----
    async nCura(l, n = 0, { colore = 0x4fd38a } = {}) {
      const P = this.px, u = this._u(l); if (!P || !u) return this.cura(l, n);
      const p = u.gruppo.position.clone(), base = V(p.x, .05, p.z);
      this.nOnda(base, colore, 1.6, 900);
      const mC = matAdditivo(VS_UV, FS_COLONNA, { uCol: { value: new T.Color(colore) }, uI: { value: 0 }, uT: { value: 0 } });
      const col = new T.Mesh(new T.CylinderGeometry(.62, .72, 2.8, 32, 1, true), mC); col.position.set(p.x, 1.4, p.z); this.scena.add(col);
      const mF = u.carta.userData.materiali[1];
      if (n) { this.scritta("+" + n, "#4fd38a", p.clone().add(V(0, .95, .3)), .4); u.pv = Math.min(u.pvMax, u.pv + n); this._barra(u); }
      let acc = 0;
      await this.anima(1100, (t, raw) => {
        const k = Math.sin(raw * Math.PI);
        mC.uniforms.uI.value = 1.4 * k; mC.uniforms.uT.value = raw * 1.1;
        mF.emissive.setHex(colore); mF.emissiveIntensity = .18 + k * .5;
        acc += 2.5;
        for (; acc >= 1; acc--) for (const s of [0, Math.PI]) {
          const a = raw * 14 + s, q = V(p.x + Math.cos(a) * .7, .1 + raw * .4, p.z + Math.sin(a) * .5);
          P.luce.emetti(q, V(-Math.sin(a) * .4, casuale(1.4, 2.2), Math.cos(a) * .3), { col: Math.random() < .3 ? 0xfff0a0 : piuChiaro(colore, .3), I: 2.4, vita: casuale(.7, 1.1), dim: casuale(.06, .12), tipo: "bagliore", att: .6, cresce: .3 });
        }
      }, easing.lin);
      mF.emissive.setHex(0xffffff); mF.emissiveIntensity = .18;
      this.scena.remove(col);
      for (let i = 0; i < 24; i++) P.luce.emetti(p.clone().add(V(0, .6, 0)), sfera(casuale(.8, 2)), { col: 0xfff6c0, I: 2.6, vita: casuale(.4, .8), dim: .05, tipo: "brace", g: -.4, att: 2 });
    }
    // ---- l'esplosione "di sempre" (usata più di mille volte nelle animazioni) rifatta con le particelle nuove:
    // stesse velocità e stessa gravità di prima, ma scintille che si allungano mentre volano e punti che brillano;
    // dalle 30 particelle in su anche un lampo e una luce, dalle 55 anche l'onda d'urto e il fermo sul colpo ----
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
    // ============ MODELLI 3D (dic 2026, in prova) ============
    // Un modello .glb al posto della carta in campo (o accanto). Sta dentro il gruppo della carta, quindi tutte le
    // animazioni di sempre (scatto, salto, colpito, KO) lo muovono già. Viene misurato e messo in piedi da solo:
    // al massimo 1,6 di lato (la carta è alta 1,4), con i piedi all'altezza del bordo basso della carta.
    mettiModello(l, oggetto, { animazioni = [], posto = "sostituisci", scala = 1, giro = 0, alto = 0 } = {}) {
      const u = this.attiva(l); if (!u) return null;
      this.togliModello(l);
      const supporto = new T.Group(), perno = new T.Group(), adatta = new T.Group();
      supporto.add(perno); perno.add(adatta); adatta.add(oggetto);
      oggetto.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(oggetto), dim = box.getSize(new T.Vector3()), c = box.getCenter(new T.Vector3());
      const k = 1.6 / Math.max(.001, dim.x, dim.y, dim.z);   // il lato più lungo misura 1,6: una persona è alta come la carta, una macchina lunga come lei
      adatta.scale.setScalar(k); adatta.position.set(-c.x * k, -box.min.y * k, -c.z * k);
      oggetto.traverse(o => { if (o.isMesh) { o.frustumCulled = false; tieni(o); if (o.material) [].concat(o.material).forEach(m => { tieni(m); if (m.map) m.map.anisotropy = 8; }); } });
      u.gruppo.add(supporto);
      const mixer = animazioni.length ? new T.AnimationMixer(oggetto) : null, azioni = {};
      animazioni.forEach(a => { azioni[a.name] = mixer.clipAction(a); });
      u.modello = { supporto, perno, oggetto, mixer, azioni, attuale: null, posto, scala, giro, alto };
      if (!this._mixerAttivo) { this._mixerAttivo = true; this.aggiornatori.push((t, dt) => { for (const l2 of [0, 1]) for (const v of this.lati[l2]) if (v && v.modello) { if (v.modello.mixer) v.modello.mixer.update(dt * imp.velocita); const su = v.modello.supporto;
            // il modello resta in piedi anche se la carta è inclinata verso la telecamera: tiene solo la rotazione orizzontale
            if (v.pv > 0) { _qa.copy(v.gruppo.quaternion).invert(); _qb.setFromAxisAngle(_asseY, v.gruppo.rotation.y); su.quaternion.copy(_qa).multiply(_qb); } else su.quaternion.identity(); } }); }
      this.regolaModello(l, {});
      if (animazioni.length) this.animaModello(l, (animazioni.find(a => /idle|fermo|stand|breath/i.test(a.name)) || animazioni[0]).name);
      return u.modello;
    }
    regolaModello(l, o) {
      const u = this.attiva(l); if (!u || !u.modello) return;
      const m = Object.assign(u.modello, Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)));
      m.perno.scale.setScalar(m.scala); m.perno.rotation.y = m.giro; m.perno.position.y = -.7 + m.alto;
      m.supporto.position.x = m.posto === "accanto" ? (l ? -1 : 1) * .95 : 0;
      u.carta.visible = m.posto !== "sostituisci";
    }
    animaModello(l, nome, dissolvi = .25) {
      const u = this.attiva(l), m = u && u.modello; if (!m || !m.mixer || !m.azioni[nome]) return;
      const nuova = m.azioni[nome]; if (m.attuale === nuova) return;
      nuova.reset().play(); if (m.attuale) m.attuale.crossFadeTo(nuova, dissolvi, false); m.attuale = nuova;
    }
    togliModello(l) {
      const u = this.attiva(l); if (!u || !u.modello) return;
      u.gruppo.remove(u.modello.supporto); if (u.modello.mixer) u.modello.mixer.stopAllAction();
      u.carta.visible = true; u.modello = null;
    }
    // ---- le emoji più usate nelle animazioni diventano forme ed effetti veri (le altre restano, con un alone) ----
    _simboloFx(pos, testo, c, { n, dim, velocita, su, durata, verso }) {
      const P = this.px, t = String(testo).replace(/\uFE0F/g, ""), vita = durata / 1000;
      const MAPPA = { "✦": "stella", "✧": "stella", "★": "stella", "⭐": "stella", "✨": "stella", "🌟": "stella", "◆": "rombo", "♦": "rombo", "💎": "rombo",
        "♥": "cuore", "❤": "cuore", "💖": "cuore", "💕": "cuore", "❄": "fiocco", "+": "croce", "✚": "croce", "✖": "croce", "❌": "croce", "●": "bolla", "○": "bolla", "◉": "bolla", "🫧": "bolla",
        "■": "cubo", "▮": "cubo", "🟥": "cubo", "🧱": "cubo", "✿": "petalo", "❀": "petalo", "🌸": "petalo", "🌺": "petalo", "🍃": "petalo", "💧": "goccia", "💦": "goccia", "⬆": "su", "⇧": "su", "⬇": "giu", "⇩": "giu" };
      const centro = pos.clone();
      if (t === "💫") {   // stordito: stelle che girano sopra la testa
        const m = Math.max(5, n + 3), cima = centro.clone().add(V(0, .75, 0));
        for (let i = 0; i < m; i++) { const a = i / m * Math.PI * 2; forma(P, "stella", cima.clone().add(V(Math.cos(a) * .45, 0, Math.sin(a) * .3)), V(-Math.sin(a) * 1.6, .15, Math.cos(a) * 1.1), { col: i % 2 ? 0xffd04a : 0xffffff, I: 2.2, vita: vita * 1.1, dim: .16, att: 1.2 }); }
        return this.attendi(durata * .6);
      }
      if (t === "🛡") { this._nScudo(centro, c === 0xffffff ? 0x3fd8ff : c, durata); return this.attendi(durata * .6); }
      if (t === "⚡") { this.nFulmine(centro.clone().add(V(0, 2.2, 0)), centro, { colore: c === 0xffffff ? 0x9ad8ff : c, volte: 1, spessore: .6, rami: 1 }); return this.attendi(durata * .6); }
      if (t === "🔥") { this.nFuoco(centro.clone().add(V(0, -.2, 0)), { colore: c === 0xffffff ? 0xff6a1a : c, dur: Math.max(500, durata * .8), larg: .3, forza: .7 }); return this.attendi(durata * .6); }
      const fo = MAPPA[t]; if (!fo) return null;
      const m = Math.round(Math.min(18, n * 1.6 + 1) * Math.max(.6, qualitaFx()));
      for (let k = 0; k < m; k++) {
        let v;
        if (fo === "su") v = V((Math.random() - .5) * .6, casuale(1.2, 2), 0);
        else if (fo === "giu") v = V((Math.random() - .5) * .6, -casuale(1.2, 2), 0);
        else v = verso ? verso.clone().sub(pos).multiplyScalar(1 / Math.max(.2, vita)).add(V((Math.random() - .5), (Math.random() - .2) * 1.5, (Math.random() - .5)))
          : V((Math.random() - .5) * velocita * 2, (.5 + Math.random()) * su, (Math.random() - .5) * velocita);
        const p0 = fo === "giu" ? centro.clone().add(V((Math.random() - .5) * .8, 1.1, 0)) : fo === "su" ? centro.clone().add(V((Math.random() - .5) * .8, -.5, 0)) : centro.clone();
        forma(P, fo, p0, v, { col: fo === "cuore" && c === 0xffffff ? 0xff3a6a : c, I: 2, vita: vita * casuale(.8, 1.1), dim: dim * casuale(.7, 1.1), g: fo === "su" || fo === "giu" || verso ? 0 : 1.2, att: .6, ritardo: k * .03 });
      }
      return this.attendi(durata * .6);
    }
    // ---- scudo: una bolla con il bordo che brilla e una runa che gira a terra ----
    _nScudo(pos, colore, dur = 900) {
      const m = matAdditivo(VS_FRESNEL, FS_GUSCIO, { uCol: { value: new T.Color(colore) }, uK: { value: 0 }, uI: { value: 0 } });
      const b = new T.Mesh(new T.SphereGeometry(.95, 32, 16), m); b.position.copy(pos); b.scale.set(1, 1.15, .6); this.scena.add(b);
      forma(this.px, "runa", V(pos.x, .08, pos.z), V(0, 0, 0), { col: colore, I: 2, vita: dur / 1000, dim: 1.8 });
      return this.anima(dur, t => { m.uniforms.uI.value = 2.4 * Math.sin(t * Math.PI); b.rotation.y = t * 2; }, easing.lin).then(() => this.scena.remove(b));
    }
    // ---- colonna di luce: bande che salgono e granelli di luce attorno ----
    _nColonna(pos, colore, { alt = 4, larg = .45, dur = 900 } = {}) {
      const P = this.px, mC = matAdditivo(VS_UV, FS_COLONNA, { uCol: { value: new T.Color(colore) }, uI: { value: 0 }, uT: { value: 0 } });
      const c = new T.Mesh(new T.CylinderGeometry(larg, larg * 1.2, alt, 32, 1, true), mC); c.position.set(pos.x, alt / 2, pos.z); this.scena.add(c);
      const n = Math.round(30 * qualitaFx());
      for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, r = larg * casuale(.6, 1.2); P.luce.emetti(V(pos.x + Math.cos(a) * r, casuale(0, alt * .3), pos.z + Math.sin(a) * r * .7), V(0, casuale(1.5, 3.5) * alt / 4, 0), { col: piuChiaro(colore, .3), I: 2.2, vita: casuale(.5, .9), dim: casuale(.04, .08), tipo: "bagliore", att: .4, ritardo: Math.random() * dur / 2000 }); }
      this.nOnda(V(pos.x, .04, pos.z), colore, larg * 3 + .6, dur * .8);
      return this.anima(dur, t => { mC.uniforms.uI.value = 1.6 * Math.sin(t * Math.PI); mC.uniforms.uT.value = t * dur / 1000; c.scale.set(1 + t * .3, .2 + t * .8, 1 + t * .3); c.position.y = alt / 2 * (.2 + t * .8); }, easing.lin).then(() => this.scena.remove(c));
    }
    // ---- carica: particelle che vengono risucchiate verso la carta prima di una mossa forte ----
    async nCarica(l, { colore = 0xffffff, dur = 650 } = {}) {
      const P = this.px, u = this._u(l); if (!P || !u) return this.attendi(dur);
      const p = u.gruppo.position.clone();
      let acc = 0;
      await this.anima(dur, (t, raw) => {
        acc += 4;
        for (; acc >= 1; acc--) { const d = sfera(casuale(1.4, 2.2)); P.luce.emetti(p.clone().add(d), d.clone().multiplyScalar(-1 / .38), { col: piuChiaro(colore, .3), I: 2.4, vita: .38, dim: .05, tipo: "scintilla" }); }
        P.luce.emetti(p, V(0, 0, 0), { col: colore, I: 1 + raw * 2, vita: .1, dim: .5 + raw * 1.2, tipo: "bagliore" });
        u.gruppo.position.x = p.x + (Math.random() - .5) * .04 * raw;
      }, easing.in);
      u.gruppo.position.copy(p);
      this.nOnda(V(p.x, .04, p.z), colore, 1.6, 450);
    }
    _targa(u) {
      const st = u.stat || {}, chiave = [u.pv, u.pvMax, st.att, st.dif, st.vel, st.mod].join("|");
      if (u._chiave === chiave) return;
      u._chiave = chiave;
      const g = u.cv.getContext("2d"), W = 384, H = 124, p = Math.max(0, u.pv / u.pvMax);
      g.clearRect(0, 0, W, H);
      rettangoloTondo(g, 2, 2, W - 4, H - 4, 18); g.fillStyle = "rgba(10,8,10,.88)"; g.fill();
      g.lineWidth = 2; g.strokeStyle = "rgba(255,255,255,.14)"; g.stroke();
      // PV
      rettangoloTondo(g, 14, 12, W - 28, 32, 10); g.fillStyle = "#26171c"; g.fill();
      if (p > 0) { rettangoloTondo(g, 14, 12, Math.max(20, (W - 28) * p), 32, 10); g.fillStyle = p < .25 ? "#ff2e46" : p < .55 ? "#f2c14e" : "#4fd38a"; g.fill(); }
      g.font = '700 24px "Barlow Semi Condensed", "Arial Narrow", sans-serif'; g.textAlign = "right"; g.textBaseline = "middle";
      g.lineWidth = 4; g.strokeStyle = "rgba(0,0,0,.75)"; const pv = `${Math.max(0, u.pv)}/${u.pvMax}`;
      g.strokeText(pv, W - 22, 29); g.fillStyle = "#fff"; g.fillText(pv, W - 22, 29);
      // statistiche
      const celle = [["att", st.att, "#ff8a5c"], ["dif", st.dif, "#6aa8ff"], ["vel", st.vel, "#ffe066"]];
      celle.forEach(([tipo, val, col], k) => {
        const x0 = 14 + k * 120, y = 86;
        icona(g, tipo, x0 + 20, y, col);
        let c = "#f4ece8";
        if (tipo === "att" && st.mod > 0) c = "#6fe3a0"; if (tipo === "att" && st.mod < 0) c = "#ff6b7a";
        g.textAlign = "left"; g.font = '700 38px "Barlow Semi Condensed", "Arial Narrow", sans-serif'; g.fillStyle = c;
        g.fillText(val == null ? "–" : String(val), x0 + 42, y + 2);
      });
      u.targa.material.opacity = u.pv > 0 ? 1 : .45;
      u.tex.needsUpdate = true;
    }

    // Allinea la scena alla battaglia (crea le carte la prima volta)
    async sincronizza(B) {
      for (const l of [0, 1]) {
        const sq = B.lati[l].squadra;
        if (!this.lati[l].length) this.lati[l] = await Promise.all(sq.map((x, i) => this._creaUnita(l, i, x)));
        sq.forEach((x, i) => {
          const u = this.lati[l][i];
          if (x.pv > u.pv && i !== B.lati[l].attivo && x.pv > 0) this.esplosione(u.gruppo.position.clone(), 0x4fd38a, 6, { velocita: .4, su: 2, gravita: -.5, durata: 600, dimensione: .07 });
          u.pv = x.pv; u.pvMax = x.pvMax; u.stat = statVisibili(x); this._barra(u);
        });
        this.attivoIdx[l] = B.lati[l].attivo;
        const a = B.attivo(l);
        this.stato[l] = { nebbia: a.nebbia, scudo: a.scudo, brucia: !!a.stati.brucia, stordito: a.stordito };
      }
    }
    aggiornaPV(B) {
      for (const l of [0, 1]) B.lati[l].squadra.forEach((x, i) => { const u = this.lati[l][i]; if (u) { u.pv = x.pv; u.stat = statVisibili(x); this._barra(u); } });
    }

    // Cambio: la carta dalla panchina vola in campo, quella in campo torna al suo posto
    async entra(l, i) {
      const vecchio = this.attivoIdx[l], u = this.lati[l][i], v = this.lati[l][vecchio];
      if (!u || i === vecchio) return;
      this.attivoIdx[l] = i;
      this.stato[l] = {};
      u.occupata = true; if (v) v.occupata = true;
      const da = u.gruppo.position.clone(), a = this.posAttiva(l);
      const vda = v ? v.gruppo.position.clone() : null, va = this.posPanchina(l, vecchio);
      const s0 = this.L.scalaPan2[l], s1 = this.L.scalaAtt[l];
      await this.anima(650, t => {
        u.gruppo.position.set(lerp(da.x, a.x, t), lerp(da.y, a.y, t) + Math.sin(t * Math.PI) * 1.4, lerp(da.z, a.z, t));
        u.gruppo.rotation.y = t * Math.PI * 2;
        const k = lerp(s0, s1, t); u.gruppo.scale.set(k, k, k);
        if (v && v.pv > 0) {
          v.gruppo.position.set(lerp(vda.x, va.x, t), lerp(vda.y, va.y, t) + Math.sin(t * Math.PI) * .6, lerp(vda.z, va.z, t));
          const k2 = lerp(s1, s0, t); v.gruppo.scale.set(k2, k2, k2);
        } else if (v) {
          v.gruppo.position.set(lerp(vda.x, va.x, t), .06, lerp(vda.z, va.z, t));
          const k2 = lerp(s1, s0, t); v.gruppo.scale.set(k2, k2, k2);
        }
      }, easing.inOut);
      u.occupata = false; if (v) v.occupata = false;
      this.esplosione(V(a.x, .1, a.z), l ? 0xff2e46 : 0x3fd8ff, 36, { velocita: 2, su: .4, gravita: 1, dimensione: .1 });
    }

    // ---------------- Mattoncini per le animazioni ----------------
    _u(l) { return this.attiva(l); }
    async scatto(l, { k = .78, andata = 190, ritorno = 300, ruota = .35, colore = null } = {}) {
      const u = this._u(l); if (!u) return;
      u.occupata = true;
      const p0 = u.gruppo.position.clone(), verso = this.pos(1 - l).sub(p0).multiplyScalar(k);
      const scia = this.px && colore != null;
      await this.anima(andata, t => {
        u.gruppo.position.copy(p0).addScaledVector(verso, t); u.gruppo.rotation.z = (l ? 1 : -1) * ruota * t;
        if (scia) for (let i = 0; i < 2; i++) this.px.luce.emetti(u.gruppo.position.clone().add(V((Math.random() - .5) * .7, (Math.random() - .5) * .9, 0)), verso.clone().multiplyScalar(-1.2), { col: colore, I: 2, vita: .3, dim: .05, tipo: "scintilla", att: 3 });
      }, easing.in);
      if (colore) this.esplosione(p0.clone().add(verso), colore, 24, { velocita: 2.2 });
      this.anima(ritorno, t => { u.gruppo.position.copy(p0).addScaledVector(verso, 1 - t); u.gruppo.rotation.z = (l ? 1 : -1) * ruota * (1 - t); }, easing.out).then(() => { u.occupata = false; });
      await this.attendi(60);
    }
    async salto(l, { h = 1.4, dur = 560, giri = 1, sulBersaglio = true, colore = 0xffffff } = {}) {
      const u = this._u(l); if (!u) return;
      u.occupata = true;
      const p0 = u.gruppo.position.clone(), arrivo = sulBersaglio ? this.pos(1 - l).lerp(p0, .3) : p0.clone();
      await this.anima(dur, t => {
        u.gruppo.position.set(lerp(p0.x, arrivo.x, t), p0.y + Math.sin(t * Math.PI) * h, lerp(p0.z, arrivo.z, t));
        u.gruppo.rotation.x = this.inclina - t * Math.PI * 2 * giri;
      }, easing.inOut);
      this.ondaTerra(V(arrivo.x, .05, arrivo.z), colore, 3);
      this.scossa = Math.max(this.scossa, .12);
      await this.anima(260, t => { u.gruppo.position.lerpVectors(arrivo, p0, t); }, easing.out);
      u.occupata = false;
    }
    async teletrasporto(l, { colore = 0x9aa3ad, dietro = true } = {}) {
      const u = this._u(l); if (!u) return null;
      u.occupata = true;
      const p0 = u.gruppo.position.clone();
      this.esplosione(p0, colore, 30, { velocita: 1.2, su: 1, gravita: -.3, durata: 700 });
      const mats = u.carta.userData.materiali;
      await this.anima(180, t => mats.forEach(m => { m.transparent = true; m.opacity = 1 - t; }));
      const d = this.pos(1 - l), dove = V(d.x + (l ? -.8 : .8), d.y, d.z + (dietro ? (l ? .7 : -.7) : (l ? -.5 : .5)));
      u.gruppo.position.copy(dove);
      this.esplosione(dove, colore, 30, { velocita: 1.2, su: 1, gravita: -.3, durata: 700 });
      await this.anima(160, t => mats.forEach(m => { m.opacity = t; }));
      let tornata = false;
      const torna = async () => {
        if (tornata) return; tornata = true;
        await this.anima(150, t => mats.forEach(m => { m.opacity = 1 - t; }));
        u.gruppo.position.copy(p0);
        await this.anima(150, t => mats.forEach(m => { m.opacity = t; }));
        mats.forEach(m => { m.transparent = false; m.opacity = 1; });
        u.occupata = false;
      };
      // nov 2026: tante mosse si teletrasportavano dietro al nemico e non chiamavano mai torna(): la carta restava lì.
      // Ora attacco() riporta indietro, a fine mossa, ogni carta che è ancora dall'altra parte.
      (this._daTornare = this._daTornare || []).push(torna);
      return { u, p0, torna };
    }
    async proiettile(da, a, { colore = 0xffffff, dim = .5, arco = .5, dur = 420, scia = true, simbolo = null, ruota = 0, ritorno = false } = {}) {
      const corpo = simbolo ? glifo(simbolo, "#" + colore.toString(16).padStart(6, "0"), dim) : aloneSprite(colore, dim);
      if (!simbolo) corpo.add(aloneSprite(0xffffff, .45));
      const P = this.px;
      if (P) {   // dic 2026: nucleo che brilla e scia di luce, lampo all'arrivo
        if (!simbolo) { corpo.material.color.multiplyScalar(2.2); corpo.children[0].material.color.multiplyScalar(2.6); }
        else P.luce.emetti(da, V(0, 0, 0), { col: colore, I: 1.6, vita: .25, dim: dim * 1.1, tipo: "bagliore" });
        let prima = da.clone();
        this.scena.add(corpo);
        const vola = (p, q, d) => this.anima(d, t => {
          corpo.position.set(lerp(p.x, q.x, t), lerp(p.y, q.y, t) + Math.sin(t * Math.PI) * arco, lerp(p.z, q.z, t));
          if (ruota) corpo.material.rotation += ruota;
          if (scia) {
            const v = corpo.position.clone().sub(prima).multiplyScalar(-8);
            for (let i = 0; i < 3; i++) P.luce.emetti(corpo.position.clone().lerp(prima, i / 3).add(sfera(dim * .12)), v.clone().multiplyScalar(.2).add(sfera(.25)), { col: colore, I: 2.2, vita: casuale(.18, .34), dim: dim * casuale(.22, .38), tipo: "bagliore", att: 2, cresce: .3 });
            if (Math.random() < .5) P.luce.emetti(corpo.position, v.add(sfera(1.2)), { col: piuChiaro(colore, .5), I: 2.6, vita: .25, dim: .035, tipo: "scintilla", att: 2 });
            const tm = this._tema; if (tm && tm.forme && Math.random() < .35) { const fo = scelta(tm.forme); forma(P, fo, corpo.position.clone().add(sfera(dim * .2)), sfera(.6), { col: tm.colori ? scelta(tm.colori) : colore, vita: .5, dim: dim * casuale(.25, .4), g: 1, att: 1.5 }); }
          }
          prima = corpo.position.clone();
        }, easing.inOut);
        await vola(da, a, dur);
        P.luce.emetti(a, V(0, 0, 0), { col: 0xffffff, I: 2.4, vita: .14, dim: dim * 1.6 + .3, tipo: "bagliore" });
        P.luce.emetti(a, V(0, 0, 0), { col: colore, I: 1.8, vita: .3, dim: dim * 2.4 + .3, tipo: "bagliore", cresce: 1.4 });
        this.esplosione(a.clone(), colore, 20, { velocita: 2 });
        this._luce(a, colore, 3 + dim * 4, 300);
        if (ritorno) await vola(a, da, dur * .8);
        this.scena.remove(corpo);
        return;
      }
      this.scena.add(corpo);
      const vola = (p, q, d) => this.anima(d, t => {
        corpo.position.set(lerp(p.x, q.x, t), lerp(p.y, q.y, t) + Math.sin(t * Math.PI) * arco, lerp(p.z, q.z, t));
        if (ruota) corpo.material.rotation += ruota;
        if (scia && Math.random() < .8) this.esplosione(corpo.position.clone(), colore, 2, { velocita: .3, gravita: 0, durata: 380, dimensione: .08 });
      }, easing.inOut);
      await vola(da, a, dur);
      this.esplosione(a.clone(), colore, 20, { velocita: 2 });
      if (ritorno) await vola(a, da, dur * .8);
      this.scena.remove(corpo);
    }
    async raggio(da, a, { colore = 0xffffff, spessore = .12, dur = 520 } = {}) {
      if (this.px) return this.nRaggio(da, a, { colore, dur: Math.max(300, dur), spessore: Math.max(.35, spessore / .14) });
      const dist = da.distanceTo(a);
      const mat = new T.MeshBasicMaterial({ color: colore, transparent: true, opacity: .9, blending: T.AdditiveBlending, depthWrite: false });
      const nucleoM = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9, blending: T.AdditiveBlending, depthWrite: false });
      const fascio = new T.Mesh(new T.CylinderGeometry(spessore, spessore, dist, 16, 1, true), mat);
      const nucleo = new T.Mesh(new T.CylinderGeometry(spessore * .35, spessore * .35, dist, 8, 1, true), nucleoM);
      const g = new T.Group(); g.add(fascio, nucleo);
      g.position.copy(da).lerp(a, .5);
      g.quaternion.setFromUnitVectors(V(0, 1, 0), a.clone().sub(da).normalize());
      this.scena.add(g);
      const fine = this.anima(dur, t => {
        const k = t < .2 ? t / .2 : 1 - (t - .2) / .8 * .2;
        g.scale.set(k * (1 + Math.sin(t * 60) * .1), 1, k * (1 + Math.sin(t * 60) * .1));
        mat.opacity = t > .75 ? (1 - t) * 3.6 : .9;
        nucleoM.opacity = mat.opacity;
        if (Math.random() < .6) this.esplosione(a.clone(), colore, 3, { velocita: 1.6 });
      }, easing.lin).then(() => this.scena.remove(g));
      return fine;
    }
    async getto(da, a, { colore = 0xff7a45, dur = 700, densita = 6, dimensione = .16, apertura = .25 } = {}) {
      if (this.px) return this.nGetto(da, a, { colore, dur });
      const dir = a.clone().sub(da);
      const lung = dir.length(); dir.normalize();
      await this.anima(dur, () => {
        for (let k = 0; k < densita; k++) {
          const geo = new T.BufferGeometry(), n = 1;
          geo.setAttribute("position", new T.BufferAttribute(new Float32Array([da.x, da.y, da.z]), 3));
          const v = dir.clone().multiplyScalar(lung * 1.9 * (.7 + Math.random() * .5)).add(V((Math.random() - .5) * apertura * 4, (Math.random() - .5) * apertura * 3, (Math.random() - .5) * apertura * 2));
          const pts = new T.Points(geo, new T.PointsMaterial({ map: puntino(), color: colore, size: dimensione * (.6 + Math.random()), transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
          this.scena.add(pts);
          this.particelle.push({ pts, v: [v], vita: 0, durata: 520, gravita: 0 });
        }
      }, easing.lin);
    }
    fendente(pos, { colore = 0xffffff, rot = Math.random() * Math.PI, scala = 1, dur = 360 } = {}) {
      const arco = new T.Mesh(new T.TorusGeometry(.6 * scala, .035 * scala, 6, 40, Math.PI * .9), new T.MeshBasicMaterial({ color: colore, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
      arco.position.copy(pos); arco.position.z += .15;
      arco.rotation.z = rot;
      arco.rotation.x = this.inclina;
      this.scena.add(arco);
      if (this.px) {
        arco.material.color.multiplyScalar(2.6);
        for (let i = 0; i < 16; i++) { const t = i / 15 * Math.PI * .9 + rot, r = .6 * scala; const p = pos.clone().add(V(Math.cos(t) * r, Math.sin(t) * r * .8, .15)); this.px.luce.emetti(p, V(-Math.sin(t), Math.cos(t), 0).multiplyScalar(2.5 * scala), { col: piuChiaro(colore, .4), I: 2.6, vita: casuale(.15, .3), dim: .04 * scala + .02, tipo: "scintilla", att: 3 }); }
        this.fermo(35);
      }
      this.esplosione(pos.clone(), colore, 14, { velocita: 2.4 });
      return this.anima(dur, t => { const k = .4 + t * .9; arco.scale.set(k, k, k); arco.rotation.z = rot + t * 1.4; arco.material.opacity = 1 - t; }).then(() => this.scena.remove(arco));
    }
    async fulmine(da, a, { colore = 0x9fd8ff, volte = 3, spessore = 1 } = {}) {
      if (this.px) return this.nFulmine(da, a, { colore, volte, spessore, rami: volte > 1 ? 3 : 2 });
      for (let v = 0; v < volte; v++) {
        const punti = [];
        const passi = 10;
        for (let k = 0; k <= passi; k++) {
          const t = k / passi, p = da.clone().lerp(a, t);
          if (k > 0 && k < passi) p.add(V((Math.random() - .5) * .5, (Math.random() - .5) * .3, (Math.random() - .5) * .4));
          punti.push(p);
        }
        const geo = new T.BufferGeometry().setFromPoints(punti);
        const linea = new T.Line(geo, new T.LineBasicMaterial({ color: colore, transparent: true, blending: T.AdditiveBlending, linewidth: spessore }));
        const alone = new T.Line(geo, new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .7 }));
        this.scena.add(linea, alone);
        this.flash.color.setHex(colore); this.flash.position.copy(a); this.flash.intensity = 5;
        this.esplosione(a.clone(), colore, 18, { velocita: 2.4 });
        await this.attendi(70);
        this.scena.remove(linea, alone); geo.dispose();
        this.flash.intensity = 0;
        await this.attendi(50);
      }
    }
    ondaTerra(pos, colore = 0xffffff, quanto = 5) {
      if (this.px) {
        const P = this.px, n = Math.round(Math.min(40, quanto * 3) * qualitaFx());
        for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = casuale(.8, 1.6) * (1 + quanto * .25); P.luce.emetti(V(pos.x, .08, pos.z), V(Math.cos(a) * s, casuale(.1, .6), Math.sin(a) * s * .8), { col: colore, I: 1.8, vita: casuale(.3, .55), dim: casuale(.05, .1), tipo: "bagliore", att: 2.5, g: 1 }); }
        if (quanto >= 8) this.scossa = Math.max(this.scossa, .15);
        return this.nOnda(V(pos.x, .04, pos.z), colore, .3 * (1 + quanto), 700);
      }
      const anello = new T.Mesh(new T.RingGeometry(.2, .3, 64), new T.MeshBasicMaterial({ color: colore, transparent: true, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false }));
      anello.rotation.x = -Math.PI / 2; anello.position.set(pos.x, .05, pos.z); this.scena.add(anello);
      return this.anima(700, t => { const k = 1 + t * quanto; anello.scale.set(k, k, k); anello.material.opacity = 1 - t; }).then(() => this.scena.remove(anello));
    }
    colonna(pos, colore = 0xffffff, { alt = 4, larg = .45, dur = 900 } = {}) {
      if (this.px) return this._nColonna(pos, colore, { alt, larg, dur });
      const m = new T.MeshBasicMaterial({ color: colore, transparent: true, opacity: .0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
      const c = new T.Mesh(new T.CylinderGeometry(larg, larg * 1.2, alt, 24, 1, true), m);
      c.position.set(pos.x, alt / 2, pos.z);
      this.scena.add(c);
      return this.anima(dur, t => { m.opacity = Math.sin(t * Math.PI) * .7; c.scale.set(1 + t * .3, .2 + t * .8, 1 + t * .3); c.rotation.y += .05; }, easing.lin).then(() => this.scena.remove(c));
    }
    simboli(pos, testo, colore, { n = 6, dim = .35, velocita = 1.6, su = 1.2, durata = 900, verso = null } = {}) {
      if (this.px) {
        const c = numCol(colore), fx = this._simboloFx(pos, testo, c, { n, dim, velocita, su, durata, verso });
        if (fx) return fx;
        this.px.luce.emetti(pos, V(0, .6, 0), { col: c, I: 1.4, vita: .5, dim: dim * 1.8 + .2, tipo: "bagliore", att: 2 }); for (let i = 0; i < 6; i++) this.px.luce.emetti(pos, sfera(casuale(.8, 1.6)).add(V(0, .6, 0)), { col: piuChiaro(c, .4), I: 2.2, vita: casuale(.3, .6), dim: .035, tipo: "brace", att: 1.5 });
      }
      for (let k = 0; k < n; k++) {
        const s = glifo(testo, colore, dim * (.7 + Math.random() * .6));
        s.position.copy(pos);
        this.scena.add(s);
        const v = verso ? verso.clone().sub(pos).multiplyScalar(1 / (durata / 1000)).add(V((Math.random() - .5), (Math.random() - .2) * 1.5, (Math.random() - .5)))
          : V((Math.random() - .5) * velocita * 2, (.5 + Math.random()) * su, (Math.random() - .5) * velocita);
        const p0 = pos.clone();
        setTimeout(() => this.anima(durata, (t, raw) => {
          s.position.set(p0.x + v.x * raw * durata / 1000, p0.y + v.y * raw * durata / 1000 - (verso ? 0 : raw * raw * 1.2), p0.z + v.z * raw * durata / 1000);
          s.material.opacity = 1 - Math.max(0, raw - .6) / .4;
          s.material.rotation = raw * (k % 2 ? 2 : -2);
        }, easing.lin).then(() => this.scena.remove(s)), k * 50);
      }
      return this.attendi(durata * .6);
    }
    pioggia(pos, { colore = 0xffffff, testo = null, n = 18, dur = 900, larg = 1.4 } = {}) {
      for (let k = 0; k < n; k++) {
        setTimeout(() => {
          const s = testo ? glifo(testo, "#" + colore.toString(16).padStart(6, "0"), .35) : aloneSprite(colore, .35);
          if (this.px && !testo) s.material.color.multiplyScalar(2.4);
          const x = pos.x + (Math.random() - .5) * larg * 2, z = pos.z + (Math.random() - .5) * larg;
          s.position.set(x, 4.5, z); this.scena.add(s);
          this.anima(420 + Math.random() * 200, t => { s.position.y = lerp(4.5, pos.y - .3, t); }, easing.in).then(() => {
            this.scena.remove(s); this.esplosione(V(x, pos.y - .3, z), colore, 6, { velocita: 1.2, su: .6 });
          });
        }, (k / n) * dur);
      }
      return this.attendi(dur + 300);
    }
    orbita(l, { colore = 0xffffff, testo = null, n = 5, dur = 1000, raggio = .8 } = {}) {
      const g = new T.Group(); g.position.copy(this.pos(l)); this.scena.add(g);
      for (let k = 0; k < n; k++) {
        const s = testo ? glifo(testo, "#" + colore.toString(16).padStart(6, "0"), .3) : aloneSprite(colore, .3);
        if (this.px && !testo) s.material.color.multiplyScalar(2.4);
        const a = k / n * Math.PI * 2; s.position.set(Math.cos(a) * raggio, (k % 2) * .3 - .15, Math.sin(a) * raggio); g.add(s);
      }
      const P = this.px, w = new T.Vector3();
      return this.anima(dur, t => {
        g.rotation.y = t * Math.PI * 4; const k = Math.sin(t * Math.PI); g.scale.set(k, k, k);
        if (P && k > .2) g.children.forEach(c => { if (Math.random() < .5) { c.getWorldPosition(w); P.luce.emetti(w, V(0, .3, 0), { col: colore, I: 2, vita: .3, dim: .06, tipo: "bagliore", att: 2 }); } });
      }, easing.lin).then(() => this.scena.remove(g));
    }
    async cloni(l, { n = 2, colore = 0x4fd38a, dur = 600, carica = false } = {}) {
      const u = this._u(l); if (!u) return;
      const copie = [];
      for (let k = 0; k < n; k++) {
        const c = u.carta.clone();
        c.material = u.carta.material.map(m => { const q = m.clone(); q.userData = Object.assign({}, q.userData, { tieni: false }); q.transparent = true; q.opacity = .5; return q; });
        const g = new T.Group(); g.add(c); g.position.copy(u.gruppo.position); g.rotation.copy(u.gruppo.rotation);
        this.scena.add(g); copie.push(g);
      }
      const p0 = u.gruppo.position.clone(), d = this.pos(1 - l);
      await this.anima(dur * .45, t => copie.forEach((g, k) => { g.position.x = p0.x + (k - (n - 1) / 2 || .5) * 1.3 * t * (k % 2 ? -1 : 1); }));
      if (carica) {
        await this.anima(dur * .4, t => copie.forEach(g => { g.position.lerp(d, t * .3); }), easing.in);
        copie.forEach(g => this.esplosione(g.position.clone(), colore, 14, { velocita: 2 }));
      } else await this.attendi(dur * .3);
      await this.anima(200, t => copie.forEach(g => g.children[0].material.forEach(m => { m.opacity = .5 * (1 - t); })));
      copie.forEach(g => this.scena.remove(g));
    }
    linea(da, a, colore, { dur = 600, spessore = .025, onde = 0 } = {}) {
      const curva = new T.CatmullRomCurve3([da, da.clone().lerp(a, .5).add(V(0, .5 + onde, 0)), a]);
      const tubo = new T.Mesh(new T.TubeGeometry(curva, 30, spessore, 6, false), new T.MeshBasicMaterial({ color: colore, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
      if (this.px) { tubo.material.color.multiplyScalar(2.4); for (let i = 0; i < 20; i++) this.px.luce.emetti(curva.getPoint(i / 19), sfera(.3), { col: colore, I: 2, vita: casuale(.3, .6), dim: spessore * 3 + .03, tipo: "bagliore", att: 2, ritardo: i * .015 }); }
      this.scena.add(tubo);
      return this.anima(dur, t => { tubo.material.opacity = t < .8 ? 1 : (1 - t) * 5; }, easing.lin).then(() => this.scena.remove(tubo));
    }
    async ragnatela(da, a, colore = 0xffffff) {
      const fili = [];
      for (let k = 0; k < 6; k++) fili.push(this.linea(da, a.clone().add(V((Math.random() - .5) * .9, (Math.random() - .5) * .9, 0)), colore, { dur: 800, spessore: .012 }));
      const rete = new T.Mesh(new T.CircleGeometry(.7, 8), new T.MeshBasicMaterial({ color: colore, wireframe: true, transparent: true, opacity: .8 }));
      rete.position.copy(a); rete.position.z += .1; rete.rotation.x = this.inclina; this.scena.add(rete);
      this.anima(900, t => { rete.scale.setScalar(.2 + t * .9); rete.material.opacity = t > .7 ? (1 - t) * 2.6 : .8; }).then(() => this.scena.remove(rete));
      await Promise.all(fili);
    }
    async missili(da, a, { n = 4, colore = 0xff7a45, dur = 520 } = {}) {
      const voli = [];
      for (let k = 0; k < n; k++) voli.push(this.attendi(k * 90).then(() => this.proiettile(da.clone().add(V((k - n / 2) * .2, .2, 0)), a.clone().add(V((Math.random() - .5) * .6, (Math.random() - .5) * .4, 0)), { colore, dim: .3, arco: .8 + k * .25, dur })));
      await Promise.all(voli);
    }
    crescita(l, { scala = 1.3, dur = 600, colore = 0xff2e46 } = {}) {
      const u = this._u(l); if (!u) return this.attendi(10);
      u.occupata = true;
      this.esplosione(u.gruppo.position.clone(), colore, 30, { velocita: 1.5, su: 1.6, gravita: -.4 });
      return this.anima(dur, t => { const k = 1 + Math.sin(t * Math.PI) * (scala - 1); u.gruppo.scale.set(k, k, k); }, easing.inOut).then(() => { u.occupata = false; });
    }
    async vortice(l, { giri = 3, dur = 700, colore = 0xffffff } = {}) {
      const u = this._u(l); if (!u) return;
      u.occupata = true;
      await this.anima(dur, t => { u.gruppo.rotation.y = t * Math.PI * 2 * giri; if (Math.random() < .5) this.esplosione(u.gruppo.position.clone(), colore, 2, { velocita: 1.5, gravita: 0, durata: 500 }); }, easing.inOut);
      u.occupata = false;
    }
    luceScena(colore, { intensita = .25, dur = 1200 } = {}) {
      const c0 = new T.Color(0xffffff), c1 = new T.Color(colore);
      const f0 = this.scena.fog.color.clone();
      return this.anima(dur, t => {
        const k = Math.sin(t * Math.PI);
        this.ambiente.color.copy(c0).lerp(c1, k);
        this.ambiente.intensity = lerp(.5, intensita, k);
        this.scena.fog.color.copy(f0).lerp(c1.clone().multiplyScalar(.2), k);
        this._luceBase = lerp(2.2, .6, k);
      }, easing.lin).then(() => { this.ambiente.color.copy(c0); this.ambiente.intensity = .5; this.scena.fog.color.copy(f0); this._luceBase = 2.2; });
    }
    lampo(colore = 0xffffff, forza = 6, pos = null) {
      if (this.px) this._sfx(0, .04 * Math.min(2, forza / 6));
      this.flash.color.setHex(colore); if (pos) this.flash.position.copy(pos); else this.flash.position.set(0, 3, 0);
      return this.anima(380, t => { this.flash.intensity = (1 - t) * forza; });
    }
    async zoom(l, { quanto = .35, dur = 500 } = {}) {
      const base = this.camBase.clone(), p = this.pos(l);
      this._zoom = true;
      await this.anima(dur, t => { this.camBase.copy(base).lerp(p, quanto * t); }, easing.inOut);
      return async () => { await this.anima(400, t => { this.camBase.copy(base).lerp(p, quanto * (1 - t)); }, easing.inOut); this.adattaCamera(); };
    }

    // ---------------- Effetti sullo schermo (livello DOM sopra il 3D) ----------------
    schermo(tipo, dur = 1200) {
      if (!this.fx || ridotto || !imp.effetti) return this.attendi(10);
      dur = dur / imp.velocita;
      const el = document.createElement("div");
      el.className = `fx-schermo fx-${tipo}`;
      el.style.setProperty("--dur", dur + "ms");
      if (tipo === "ragnatela") el.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none">${Array.from({ length: 10 }, (_, k) => `<line x1="50" y1="50" x2="${50 + Math.cos(k / 10 * 6.283) * 80}" y2="${50 + Math.sin(k / 10 * 6.283) * 80}"/>`).join("")}${[10, 20, 32, 46].map(r => `<polygon points="${Array.from({ length: 10 }, (_, k) => `${50 + Math.cos(k / 10 * 6.283) * r},${50 + Math.sin(k / 10 * 6.283) * r}`).join(" ")}"/>`).join("")}</svg>`;
      if (tipo === "crepe") el.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M50 48 L38 30 L30 8 M38 30 L18 26 M50 48 L70 34 L84 12 M70 34 L96 38 M50 48 L56 70 L48 96 M56 70 L78 82 M50 48 L28 60 L4 66 M28 60 L22 86"/></svg>`;
      if (tipo === "tagli") el.innerHTML = `<i></i><i></i><i></i>`;
      if (tipo === "laser") el.innerHTML = Array.from({ length: 7 }, () => "<i></i>").join("");
      if (tipo === "spazio") el.innerHTML = Array.from({ length: 40 }, () => `<b style="left:${Math.random() * 100}%;top:${Math.random() * 100}%;animation-delay:${Math.random() * .8}s"></b>`).join("");
      if (tipo === "velocita") el.innerHTML = Array.from({ length: 14 }, () => `<i style="top:${Math.random() * 100}%;animation-delay:${Math.random() * .4}s"></i>`).join("");
      if (tipo === "fiori") el.innerHTML = Array.from({ length: 30 }, () => `<b style="left:${Math.random() * 100}%;animation-delay:${Math.random() * .9}s">${["✿", "❀", "♥"][Math.floor(Math.random() * 3)]}</b>`).join("");
      if (tipo === "ki") el.innerHTML = Array.from({ length: 16 }, () => `<i style="left:${Math.random() * 100}%;animation-delay:${Math.random() * .5}s"></i>`).join("");
      if (tipo === "mare") el.innerHTML = `<i></i><i></i><i></i>`;
      if (tipo === "contagio") el.innerHTML = Array.from({ length: 16 }, () => `<b style="left:${Math.random() * 100}%;height:${20 + Math.random() * 40}%;animation-delay:${Math.random() * .5}s"></b>`).join("");
      if (tipo === "mira") el.innerHTML = `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="22"/><circle cx="50" cy="50" r="1.5"/><path d="M50 16 V38 M50 62 V84 M16 50 H38 M62 50 H84"/></svg>`;
      if (tipo === "polvere") el.innerHTML = Array.from({ length: 18 }, () => `<b style="top:${30 + Math.random() * 70}%;width:${30 + Math.random() * 60}px;height:${30 + Math.random() * 60}px;animation-delay:${Math.random() * .6}s"></b>`).join("");
      if (tipo === "festa") el.innerHTML = Array.from({ length: 30 }, () => `<b style="left:${Math.random() * 100}%;animation-delay:${Math.random() * .8}s;background:${["#ff2e46", "#ffd04a", "#2fbf71", "#3fd8ff", "#b866ff"][Math.floor(Math.random() * 5)]}"></b>`).join("");
      if (tipo === "mazzo") el.innerHTML = Array.from({ length: 22 }, () => { const [s, c] = [["♥", "#c82a2a"], ["♦", "#c82a2a"], ["♠", "#1a1a2a"], ["♣", "#1a1a2a"]][Math.floor(Math.random() * 4)]; return `<b style="left:${Math.random() * 100}%;animation-delay:${Math.random() * .8}s;color:${c}">${s}</b>`; }).join("");
      if (tipo === "codice") el.innerHTML = Array.from({ length: 24 }, () => `<b style="left:${Math.random() * 100}%;animation-delay:${Math.random() * .8}s">${Array.from({ length: 6 }, () => Math.random() < .5 ? "0" : "1").join("<br>")}</b>`).join("");
      if (tipo === "pipistrelli") el.innerHTML = Array.from({ length: 18 }, () => `<b style="top:${Math.random() * 80}%;animation-delay:${Math.random() * .6}s;font-size:${1 + Math.random() * 1.4}rem">⌒</b>`).join("");
      if (tipo === "gelo") el.innerHTML = Array.from({ length: 26 }, () => `<b style="left:${Math.random() * 100}%;animation-delay:${Math.random() * .9}s">❄</b>`).join("");
      if (tipo === "note") el.innerHTML = Array.from({ length: 22 }, () => `<b style="left:${Math.random() * 100}%;animation-delay:${Math.random() * .9}s">${["♪", "♫", "♬"][Math.floor(Math.random() * 3)]}</b>`).join("");
      if (tipo === "soldi") el.innerHTML = Array.from({ length: 26 }, () => `<b style="left:${Math.random() * 100}%;animation-delay:${Math.random() * .9}s">$</b>`).join("");
      if (tipo === "disco") el.innerHTML = `<i></i><i></i><i></i>`;
      if (tipo === "corona") el.innerHTML = `<b>♛</b>`;
      if (tipo === "incanto") el.innerHTML = `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44"/><circle cx="50" cy="50" r="36"/>${Array.from({ length: 16 }, (_, k) => `<text x="${50 + Math.cos(k / 16 * 6.283) * 40}" y="${51.5 + Math.sin(k / 16 * 6.283) * 40}" text-anchor="middle" transform="rotate(${k / 16 * 360 + 90} ${50 + Math.cos(k / 16 * 6.283) * 40} ${50 + Math.sin(k / 16 * 6.283) * 40})">${"ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊ"[k]}</text>`).join("")}<polygon points="50,14 81,68 19,68"/><polygon points="50,86 19,32 81,32"/></svg>`;
      if (tipo === "marchio") el.innerHTML = `<b>☠</b>`;
      if (tipo === "patrono") el.innerHTML = Array.from({ length: 24 }, () => `<b style="left:${Math.random() * 100}%;top:${Math.random() * 100}%;animation-delay:${Math.random() * .8}s"></b>`).join("");
      if (tipo === "pentacolo") el.innerHTML = `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40"/><polygon points="50,10 73.5,82.4 11.9,37.6 88.1,37.6 26.5,82.4"/></svg>`;
      this.fx.appendChild(el);
      const palco = this.fx.closest(".palco");
      const scuoti = { terremoto: "scuoti-forte", crepe: "scuoti-forte", rosso: "scuoti-medio", tempesta: "scuoti-medio", ubriaco: "ubriaco", specchio: "specchio" }[tipo];
      if (palco && scuoti) { palco.classList.remove(scuoti); void palco.offsetWidth; palco.classList.add(scuoti); setTimeout(() => palco.classList.remove(scuoti), dur); }
      setTimeout(() => el.remove(), dur + 50);
      return this.attendi(80);
    }
    cutin(l, id, nome, colore = "#ff2e46") {
      if (!this.fx || ridotto || !imp.effetti) return this.attendi(10);
      const el = document.createElement("div");
      el.className = `cutin cutin-${l}`;
      el.style.setProperty("--c", colore);
      el.innerHTML = `<div class="cutin-fascia"><img src="${imgCarta(id)}" alt=""><div class="cutin-testo"><small>${l ? "Mossa finale nemica" : "Mossa finale"}</small><b>${nome.replace(/[<>&]/g, "")}</b></div></div>`;
      this.fx.appendChild(el);
      el.style.setProperty("--vel", imp.velocita);
      setTimeout(() => el.remove(), 1400 / imp.velocita);
      return this.attendi(1050);
    }

    // ---------------- Animazione di una mossa ----------------
    _temaDi(l) { const u = this._u(l); this._tema = this.px && u ? TEMI[u.serie] || null : null; }
    async attacco(l, e) {
      this._temaDi(l);   // dic 2026: le particelle prendono le forme della serie di chi attacca
      const ricetta = (this.px && MOSSE_NUOVE[`${e.id}:${e.mossa}`]) || MOSSE_FX[`${e.id}:${e.mossa}`];   // con gli effetti nuovi, prima le mosse rifatte a mano
      // la telecamera si avvicina tra chi attacca e chi subisce (di più per le mosse forti)
      const mezzo = this.pos(l).lerp(this.pos(1 - l), .4), verso = mezzo.sub(this.camBase).multiplyScalar(e.costo >= 5 ? .2 : e.costo >= 2 ? .13 : .09);
      const p0 = this.punta.clone();
      this.anima(300, t => { this.punta.copy(p0).lerp(verso, t); }, easing.out);
      // chi attacca si carica un attimo
      const u = this._u(l);
      if (u && !u.occupata) { u.occupata = true; const sc = u.gruppo.scale.x; await this.anima(140, t => { u.gruppo.scale.set(sc * (1 + .08 * t), sc * (1 - .06 * t), sc); }, easing.out); u.gruppo.scale.setScalar(sc); u.occupata = false; }
      try {
        if (ricetta) await ricetta(this, l, e);
        else await this.generica(l, e);
      } catch (err) { /* un'animazione rotta non deve bloccare la partita */ }
      const resta = this._daTornare || []; this._daTornare = [];
      try { await Promise.all(resta.map(f => f())); } catch (err) { /* idem */ }
      const p1 = this.punta.clone();
      this.anima(600, t => { this.punta.copy(p1).multiplyScalar(1 - t); }, easing.inOut);
    }
    async generica(l, e) {
      const col = COL_STILE[e.stile] || 0xffffff;
      if (!e.pot) { await this.colonna(this.pos(l), col); return; }
      if (e.costo >= 2) await this.proiettile(this.pos(l), this.pos(1 - l), { colore: col, dim: e.costo >= 5 ? .9 : .55 });
      else await this.scatto(l, { colore: col });
    }

    async colpito(l, e) {
      const u = this._u(l);
      if (!u) return;
      const col = e.brucia ? 0xff7a45 : (COL_STILE[e.stile] || 0xffffff);
      const pos = u.gruppo.position.clone();
      this._temaDi(1 - l);
      if (this.px) { this.fermo(e.crit ? 110 : e.danno > 30 ? 70 : 45); this._sfx(e.crit ? .012 : 0, e.crit ? .1 : .03); }
      this.esplosione(pos, col, e.crit ? 60 : 32, { velocita: e.crit ? 3.4 : 2.4 });
      const testo = (e.crit ? "CRITICO " : "") + "-" + e.danno;
      this.scritta(testo, e.crit ? "#f2c14e" : e.efficace > 1 ? "#ff7a45" : "#f4ece8", pos.clone().add(V(0, .95, .3)), e.crit ? .55 : .42);
      if (e.efficace > 1) this.scritta("Super efficace!", "#ff7a45", pos.clone().add(V(0, .5, .3)), .26, 1000);
      if (e.crit || e.danno > 30) this.scossa = Math.max(this.scossa, e.crit ? .3 : .15);
      u.pv = Math.max(0, u.pv - e.danno); this._barra(u);
      const mF = u.carta.userData.materiali[1];
      const occ = u.occupata; u.occupata = true;
      const p0 = u.gruppo.position.clone(), via = p0.clone().sub(this.pos(1 - l)); via.y = 0; via.normalize().multiplyScalar(e.crit ? .55 : .32);
      const rz0 = u.gruppo.rotation.z;
      await this.anima(420, t => {
        const spinta = t < .2 ? t / .2 : 1 - (t - .2) / .8;
        u.gruppo.position.set(p0.x + via.x * spinta + Math.sin(t * 40) * .05 * (1 - t), p0.y + spinta * .08, p0.z + via.z * spinta);
        u.gruppo.rotation.z = rz0 + (l ? -1 : 1) * .22 * spinta;
        mF.emissive.setHex(t < .5 ? 0xff3344 : 0xffffff);
        mF.emissiveIntensity = .18 + (1 - t) * 1.2;
      }, easing.lin);
      mF.emissiveIntensity = .18; mF.emissive.setHex(0xffffff);
      u.occupata = occ;
    }
    async cura(l, n) {
      const u = this._u(l);
      if (!u) return;
      if (this.px) return this.nCura(l, n);
      this.esplosione(u.gruppo.position.clone().add(V(0, -.5, 0)), 0x4fd38a, 30, { velocita: .8, su: 2.5, gravita: -1, durata: 1100, dimensione: .11 });
      this.scritta("+" + n, "#4fd38a", u.gruppo.position.clone().add(V(0, .95, .3)), .4);
      u.pv = Math.min(u.pvMax, u.pv + n); this._barra(u);
      await this.attendi(300);
    }
    async schiva(l) {
      const u = this._u(l);
      if (!u) return;
      u.occupata = true;
      const p0 = u.gruppo.position.clone();
      this.scritta("Mancato!", "#3fd8ff", p0.clone().add(V(0, .95, .3)), .34);
      await this.anima(420, t => { u.gruppo.position.x = p0.x + Math.sin(t * Math.PI) * (l ? .8 : -.8); u.gruppo.rotation.z = Math.sin(t * Math.PI) * .25; }, easing.inOut);
      u.occupata = false;
    }
    async ko(l) {
      const u = this._u(l);
      if (!u) return;
      u.occupata = true;
      const p0 = u.gruppo.position.clone();
      this.scritta("KO", "#ff2e46", p0.clone().add(V(0, .95, .3)), .7, 1300);
      this.scossa = .22;
      await this.anima(650, t => {
        u.gruppo.rotation.x = lerp(this.inclina, -Math.PI / 2, t);
        u.gruppo.position.y = lerp(p0.y, .06, t);
      }, easing.in);
      u.pv = 0; this._barra(u);
      this.esplosione(V(p0.x, .1, p0.z), 0x888888, 30, { velocita: 1.5, su: .3, gravita: 1 });
      u.occupata = false;
    }
    effetto(l, tipo, B) {
      if (B) { const a = B.attivo(l); this.stato[l] = { nebbia: a.nebbia, scudo: a.scudo, brucia: !!a.stati.brucia, stordito: a.stordito }; this.aggiornaPV(B); }
      const u = this._u(l);
      if (!u) return this.attendi(100);
      const pos = u.gruppo.position.clone();
      const colori = { scudo: 0x3fd8ff, nebbia: 0x9aa3ad, energia: 0x3fd8ff, potenzia: 0xff7a45, debole: 0xb866ff, stordito: 0xffe066, brucia: 0xff7a45 };
      this._temaDi(l);
      const col = colori[tipo] || 0xffffff;
      if (tipo === "energia") { this.ondaTerra(pos, col, 4); this.ondaTerra(pos, col, 2.5); }
      const testi = { potenzia: "Attacco su!", debole: "Indebolito", stordito: "Stordito!", brucia: "Brucia!", scudo: "Scudo", nebbia: "Invisibile", energia: "+Energia" };
      if (testi[tipo]) this.scritta(testi[tipo], "#" + col.toString(16).padStart(6, "0"), pos.clone().add(V(0, 1.0, .3)), .3, 1000);
      this.esplosione(pos.clone().add(V(0, tipo === "debole" ? .4 : -.4, 0)), col, 24, { velocita: .9, su: tipo === "debole" ? -.5 : 2, gravita: tipo === "debole" ? 1.5 : -.8, durata: 900, dimensione: .1 });
      return this.attendi(320);
    }
    vittoria(l) {
      const u = this._u(l);
      if (!u) return;
      for (let i = 0; i < 4; i++) setTimeout(() => this.esplosione(u.gruppo.position.clone().add(V(0, .5, 0)), [0xf2c14e, 0xff2e46, 0x3fd8ff, 0xffffff][i], 50, { velocita: 3, su: 1.4, gravita: 2.5, durata: 1400 }), i * 220);
      this.lati[l].forEach((x, i) => { if (x.pv > 0 && i !== this.attivoIdx[l]) setTimeout(() => this.esplosione(x.gruppo.position.clone(), 0xf2c14e, 16, { velocita: 1.5, su: 1.5 }), 300 + i * 120); });
      u.occupata = true;
      const p0 = u.gruppo.position.clone();
      this.anima(1200, t => { u.gruppo.position.y = p0.y + Math.sin(t * Math.PI) * .5; u.gruppo.rotation.y = t * Math.PI * 2; }, easing.inOut).then(() => { u.occupata = false; });
    }
    // Graffito spruzzato sul pavimento accanto alla pedana di un lato (segue la pedana quando cambia il layout).
    // Se i graffiti si annullano, restano sbiaditi.
    mettiGraffito(l, tela, annullato) {
      if (!this.pedane || !this.pedane[l]) return;
      const tex = nuovaTexture(tela);
      const m = new T.Mesh(new T.PlaneGeometry(2.4, 1.2), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 }));
      m.rotation.x = -Math.PI / 2; m.rotation.z = l ? .14 : -.12;
      m.position.set(l ? -1.45 : 1.4, -.017, l ? .15 : .2);
      m.renderOrder = 1;
      this.pedane[l].add(m);
      // compare come una spruzzata: si allarga e prende colore
      const fine = annullato ? .32 : .95, t0 = performance.now();
      const anima = () => { const k = Math.min(1, (performance.now() - t0) / 700); m.material.opacity = fine * k; m.scale.setScalar(.6 + .4 * (1 - Math.pow(1 - k, 3))); if (k < 1 && m.parent) requestAnimationFrame(anima); };
      requestAnimationFrame(anima);
    }


    // ---------- campo di battaglia: ambiente leggero (poche particelle, nessuna luce in più) ----------
    impostaCampo(id) {
      if (id === this.campo) return;
      this.campo = id;
      const s = this.scena, poche = imp.qualita === "bassa";
      if (this._campo) { s.remove(this._campo.gruppo); this.aggiornatori = this.aggiornatori.filter(f => f !== this._campo.agg); this._campo = null; }
      // colori di base di pavimento, nebbia, luci e pozze (salvati la prima volta)
      if (!this._base) this._base = { pav: this.pavimento.material.color.getHex(), nebbia: s.fog.color.getHex(), amb: this.ambiente.intensity, pozze: this.pozze.map(p => p.material.color.getHex()), griglia: this.griglia.material.opacity };
      const b = this._base;
      this.pavimento.material.color.setHex(b.pav); s.fog.color.setHex(b.nebbia); this.ambiente.intensity = b.amb; this.griglia.material.opacity = b.griglia;
      this.pozze.forEach((p, k) => p.material.color.setHex(b.pozze[k]));
      const g = new T.Group(); g.userData.tieni = false; s.add(g);
      const punti = (n, col, dim, fn) => {
        const geo = new T.BufferGeometry(), arr = new Float32Array(n * 3);
        for (let q = 0; q < n; q++) { const [x, y, z] = fn(q); arr[q * 3] = x; arr[q * 3 + 1] = y; arr[q * 3 + 2] = z; }
        geo.setAttribute("position", new T.BufferAttribute(arr, 3));
        const pts = new T.Points(geo, new T.PointsMaterial({ map: puntino(), color: col, size: dim, transparent: true, opacity: .85, blending: T.AdditiveBlending, depthWrite: false }));
        g.add(pts); return pts;
      };
      const caso = (a, b) => a + Math.random() * (b - a);
      let agg = null; const vecchi = [], vecchio = o => { vecchi.push(o); return o; };   // decorazioni di riserva: spariscono quando arriva lo sfondo vero
      if (id === "pioggia") {
        s.fog.color.setHex(0x0a1220); this.pavimento.material.color.setHex(0x0c1420);
        this.pozze.forEach((p, k) => p.material.color.setHex(k === 1 ? 0x5aa9ff : k === 0 ? 0x2a4a80 : 0x9fc8ff));
        // gocce: segmenti corti che cadono in diagonale
        const n = poche ? 90 : 220, geo = new T.BufferGeometry(), arr = new Float32Array(n * 6);
        const pos = [...Array(n)].map(() => [caso(-11, 11), caso(0, 9), caso(-8, 6)]);
        geo.setAttribute("position", new T.BufferAttribute(arr, 3));
        const linee = new T.LineSegments(geo, new T.LineBasicMaterial({ color: 0xcfe3ff, transparent: true, opacity: .75, depthWrite: false }));
        g.add(linee);
        let prossimo = caso(4, 9);
        agg = (t, dt) => {
          for (let q = 0; q < n; q++) {
            const p = pos[q]; p[1] -= dt * 11; p[0] -= dt * 2.2;
            if (p[1] < 0) { p[1] = caso(7, 9); p[0] = caso(-11, 13); p[2] = caso(-8, 5); if (Math.random() < .15) this.esplosione(V(p[0], .05, p[2]), 0x9fc8ff, 2, { velocita: .6, su: 1, gravita: 3, durata: 300, dimensione: .05 }); }
            arr.set([p[0], p[1], p[2], p[0] + .16, p[1] + .7, p[2]], q * 6);
          }
          geo.attributes.position.needsUpdate = true;
          if ((prossimo -= dt) < 0) { prossimo = caso(6, 12); this.flash.color.setHex(0xcfe3ff); this.flash.intensity = 6; this.anima(500, k => { this.flash.intensity = 6 * (1 - k) * (k < .2 || k > .35 ? 1 : .2); }); }
        };
      } else if (id === "notte") {
        s.fog.color.setHex(0x05030c); this.pavimento.material.color.setHex(0x07050e); this.ambiente.intensity = b.amb * .5; this.griglia.material.opacity = b.griglia * .6;
        this.pozze.forEach((p, k) => p.material.color.setHex(k === 2 ? 0xbcc8ff : 0x4a3a9a));
        const stelle = punti(poche ? 80 : 180, 0xdfe6ff, .1, () => [caso(-16, 16), caso(1.5, 8), caso(-14, -4)]);
        const luna = new T.Mesh(new T.CircleGeometry(.9, 32), new T.MeshBasicMaterial({ color: 0xf2f0ff, transparent: true, opacity: .9, fog: false }));
        luna.position.set(-5.5, 4.2, -12); g.add(vecchio(luna)); vecchio(stelle);
        const alone = new T.Mesh(new T.PlaneGeometry(5, 5), new T.MeshBasicMaterial({ map: puntino(), color: 0x9b7bff, transparent: true, opacity: .45, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
        alone.position.copy(luna.position).add(V(0, 0, -.1)); g.add(vecchio(alone));
        agg = t => { stelle.material.opacity = .6 + Math.sin(t * 2.3) * .25; alone.material.opacity = .38 + Math.sin(t * .8) * .08; };
      } else if (id === "stadio") {
        this.pavimento.material.color.setHex(0x14110a);
        this.pozze.forEach((p, k) => p.material.color.setHex(k === 2 ? 0xfff6c0 : 0xf2c14e));
        // 4 fasci di luce che si muovono piano (coni trasparenti, niente luci vere)
        const fasci = [-1, 1].flatMap(sx => [-1, 1].map(sz => {
          const cono = new T.Mesh(new T.ConeGeometry(1.4, 9, 20, 1, true), new T.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, opacity: .14, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
          cono.position.set(sx * 5.5, 4.5, sz * 3 - 3); cono.userData.fase = Math.random() * 6; g.add(vecchio(cono)); return cono;
        }));
        const pubblico = punti(poche ? 80 : 180, 0xf2c14e, .06, () => { const a = caso(0, Math.PI * 2); return [Math.cos(a) * caso(10, 13), caso(.5, 3), Math.sin(a) * caso(8, 10) - 2]; }); vecchio(pubblico);
        agg = t => {
          fasci.forEach(c => { c.rotation.z = Math.sin(t * .6 + c.userData.fase) * .35 + (c.position.x > 0 ? .4 : -.4); c.rotation.x = Math.cos(t * .5 + c.userData.fase) * .25; c.material.opacity = .12 + Math.sin(t * 1.5 + c.userData.fase) * .04; });
          pubblico.material.opacity = .45 + Math.abs(Math.sin(t * 3)) * .4;   // flash del pubblico
        };
      } else if (id === "lava") {
        s.fog.color.setHex(0x1a0602); this.pavimento.material.color.setHex(0x1c0804);
        this.pozze.forEach((p, k) => p.material.color.setHex(k === 2 ? 0xffb347 : 0xff4a1a));
        // crepe di lava sul pavimento
        for (let k = 0; k < (poche ? 6 : 12); k++) {
          const crepa = new T.Mesh(new T.PlaneGeometry(caso(1, 2.6), caso(.03, .07)), new T.MeshBasicMaterial({ color: 0xff6a1a, transparent: true, opacity: .8, blending: T.AdditiveBlending, depthWrite: false }));
          crepa.rotation.x = -Math.PI / 2; crepa.rotation.z = caso(0, Math.PI); crepa.position.set(caso(-9, 9), .006, caso(-8, 1.5)); g.add(vecchio(crepa));
        }
        const braci = punti(poche ? 50 : 120, 0xff7a2a, .09, () => [caso(-10, 10), caso(0, 6), caso(-8, 4)]);
        const arr = braci.geometry.attributes.position.array;
        agg = (t, dt) => {
          for (let q = 0; q < arr.length; q += 3) { arr[q + 1] += dt * caso(.4, 1.2); arr[q] += Math.sin(t + q) * dt * .2; if (arr[q + 1] > 6) arr[q + 1] = 0; }
          braci.geometry.attributes.position.needsUpdate = true;
          this.pozze.forEach((p, k) => { if (k < 2) p.material.opacity = .3 + Math.sin(t * 2 + k) * .08; });
        };
      } else if (id === "tempio") {
        this.pavimento.material.color.setHex(0x0e1410);
        this.pozze.forEach((p, k) => p.material.color.setHex(k === 2 ? 0xffffff : 0x7dffb0));
        const marmo = new T.MeshBasicMaterial({ color: 0x8f9a92 });
        for (let k = 0; k < 6; k++) {
          const col = new T.Mesh(new T.CylinderGeometry(.3, .34, 2.6, poche ? 8 : 14), marmo);
          col.position.set(-7.5 + k * 3, 1.3, -9); g.add(vecchio(col));
          const capitello = new T.Mesh(new T.BoxGeometry(.85, .22, .85), marmo); capitello.position.set(col.position.x, 2.7, -9); g.add(vecchio(capitello));
        }
        const architrave = new T.Mesh(new T.BoxGeometry(17, .45, 1), marmo); architrave.position.set(0, 2.95, -9); g.add(vecchio(architrave));
        const raggi = new T.Mesh(new T.PlaneGeometry(10, 9), new T.MeshBasicMaterial({ map: puntino(), color: 0xc8ffd8, transparent: true, opacity: .18, blending: T.AdditiveBlending, depthWrite: false }));
        raggi.position.set(0, 2.5, -7); g.add(vecchio(raggi));
        const scintille = punti(poche ? 40 : 90, 0xb8ffd0, .06, () => [caso(-8, 8), caso(0, 5), caso(-6, 3)]);
        const arr = scintille.geometry.attributes.position.array;
        agg = (t, dt) => {
          for (let q = 0; q < arr.length; q += 3) { arr[q + 1] += dt * .35; if (arr[q + 1] > 5) arr[q + 1] = 0; }
          scintille.geometry.attributes.position.needsUpdate = true;
          raggi.material.opacity = .14 + Math.sin(t * .9) * .05;
        };
      }
      this._campo = { gruppo: g, agg: agg || (() => {}), vecchi };
      this.aggiornatori.push(this._campo.agg);
      this._mettiFondo(id);
    }
    // ================= SFONDI VERI (28 dic 2026) =================
    // Ogni campo ha due immagini renderizzate dalla stessa telecamera della battaglia (larga per computer, alta per telefono).
    // Le proietto sul pavimento e su una parete in fondo: quando la telecamera si muove, il posto resta fermo sotto alle carte.
    _forma() { return (this.cam.aspect || 1) < 1 ? "alto" : "largo"; }
    _mettiFondo(id) {
      if (typeof Ambienti === "undefined" || !id) return;
      const forma = this._forma(), chi = id + "-" + forma; this._fondoVoluto = chi;
      Ambienti.carica(chi).then(img => {
        if (!this.vivo || this._fondoVoluto !== chi) return;
        const tex = new T.Texture(img); tex.encoding = T.sRGBEncoding; tex.wrapS = tex.wrapT = T.MirroredRepeatWrapping; tex.generateMipmaps = false; tex.minFilter = tex.magFilter = T.LinearFilter; tex.needsUpdate = true;
        const k = forma === "alto" ? { e: .56, d: 12.8, fov: 46, asp: .62 } : { e: .36, d: 9.4, fov: 44, asp: 2 };   // gli stessi numeri dei render
        const pc = new T.PerspectiveCamera(k.fov, k.asp, .1, 200); pc.position.set(0, .2 + k.d * Math.sin(k.e), k.d * Math.cos(k.e)); pc.lookAt(0, .2, 0); pc.updateMatrixWorld(); pc.updateProjectionMatrix();
        const proj = new T.Matrix4().multiplyMatrices(pc.projectionMatrix, pc.matrixWorldInverse);
        const mat = new T.MeshBasicMaterial({ map: tex, fog: false, transparent: true, opacity: 0, side: T.DoubleSide });
        mat.onBeforeCompile = sh => {
          sh.uniforms.uProj = { value: proj };
          sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform mat4 uProj; varying vec4 vProj;").replace("#include <project_vertex>", "#include <project_vertex>\nvProj = uProj * modelMatrix * vec4(transformed, 1.0);");
          sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec4 vProj;").replace("#include <map_fragment>", "vec4 texelColor = texture2D(map, vProj.xy / vProj.w * .5 + .5);\n texelColor = mapTexelToLinear(texelColor); diffuseColor *= texelColor;");
        };
        const g = new T.Group(), zp = forma === "alto" ? -9 : -7.6;
        const terra = new T.Mesh(new T.PlaneGeometry(80, 40 - zp), mat); terra.rotation.x = -Math.PI / 2; terra.position.set(0, .001, (40 + zp) / 2); g.add(terra);
        const parete = new T.Mesh(new T.PlaneGeometry(120, 80), mat); parete.position.set(0, 0, zp); g.add(parete);
        g.children.forEach(m => { m.renderOrder = -5; m.frustumCulled = false; }); mat.depthWrite = false;
        const prima = this._fondo; this._fondo = { g, mat, tex, forma, chi }; this.scena.add(g);
        this.anima(prima ? 350 : 600, q => { mat.opacity = q; }).then(() => {
          if (prima) { this.scena.remove(prima.g); prima.tex.dispose(); }
          mat.transparent = false; mat.needsUpdate = true;
        });
        // via pavimento piatto, griglia e decorazioni di riserva; le pozze di luce restano appena accennate
        this.pavimento.visible = false; this.griglia.visible = false; this.pozze.forEach((p, i) => { p.visible = i < 2; p.scale.setScalar(5); });
        if (this._campo) this._campo.vecchi.forEach(o => { o.visible = false; });
        if (!this._respiraFondo) this.aggiornatori.push(this._respiraFondo = t => { const f = this._fondo; if (!f) return; const v = this.campo === "lava" ? .93 + Math.sin(t * 1.7) * .07 : .97 + Math.sin(t * 1.1) * .03; f.mat.color.setScalar(v + Math.min(.6, this.flash.intensity * .05)); });
      }).catch(() => {});   // senza rete resta il campo di prima
    }
    distruggi() { this.r.domElement.removeEventListener("pointerdown", this._tocco); super.distruggi(); }
  }

  // ============================================================
  //  UNA RICETTA PER OGNI MOSSA (id carta : indice mossa)
  //  A = posizione di chi attacca, D = posizione del bersaglio.
  // ============================================================
  const H = n => "#" + n.toString(16).padStart(6, "0");
  // ============================================================
  //  MOSSE RIFATTE A MANO (dic 2026) con gli effetti nuovi: si usano quando l'arena ha gli effetti nuovi accesi,
  //  altrimenti resta la ricetta di prima (MOSSE_FX). Primo blocco: le mosse finali delle 36 carte Ultra.
  // ============================================================
  const NV = {
    // particelle che salgono a spirale attorno a un punto (tornado, vortici, aure)
    elica(ar, c, { col, colori = null, n = 70, raggio = .9, alt = 2.6, dur = .9, fo = "bagliore", dim = .08, giri = 3 } = {}) {
      const P = ar.px, m = Math.round(n * qualitaFx());
      for (let i = 0; i < m; i++) { const k = i / m, a = k * giri * Math.PI * 2, r = raggio * (1 - k * .3);
        const p = V(c.x + Math.cos(a) * r, .1 + k * alt, c.z + Math.sin(a) * r * .7), v = V(-Math.sin(a) * 2.2, 1.2, Math.cos(a) * 1.5);
        if (fo === "bagliore") P.luce.emetti(p, v, { col: colori ? scelta(colori) : col, I: 2.2, vita: .55, dim, tipo: "bagliore", att: 1.5, ritardo: k * dur });
        else forma(P, fo, p, v, { col: colori ? scelta(colori) : col, vita: .7, dim, att: 1.5, ritardo: k * dur }); }
      return ar.attendi(dur * 1000);
    },
    // forme che cadono dall'alto su un punto
    pioggia(ar, c, { fo = "cubo", colori, n = 30, larg = 1.2, alt = 3.5, dur = .8, dim = .14 } = {}) {
      const P = ar.px, m = Math.round(n * Math.max(.6, qualitaFx()));
      for (let i = 0; i < m; i++) forma(P, fo, V(c.x + casuale(-larg, larg), alt + Math.random(), c.z + casuale(-larg, larg) * .5), V(0, -casuale(2, 4), 0), { col: scelta(colori), vita: 1.1, dim: dim * casuale(.7, 1.3), g: 4, ritardo: Math.random() * dur });
      return ar.attendi(dur * 1000);
    },
    // particelle risucchiate verso un punto (buco nero, carica su un bersaglio)
    risucchio(ar, c, { col, n = 60, r = 2, dur = .8, fo = "scintilla" } = {}) {
      const P = ar.px, m = Math.round(n * qualitaFx());
      for (let i = 0; i < m; i++) { const d = sfera(casuale(r * .7, r)); const t = casuale(.3, .5); P.luce.emetti(c.clone().add(d), d.clone().multiplyScalar(-1 / t), { col, I: 2.4, vita: t, dim: .05, tipo: fo, ritardo: Math.random() * dur }); }
      return ar.attendi(dur * 1000);
    },
    // raffica di colpi con lampo (bossoli, laser, frecce)
    async raffica(ar, da, a, { col, n = 6, dim = .25, dur = 220, pausa = 90, arco = .1 } = {}) {
      for (let k = 0; k < n; k++) { ar.proiettile(da.clone().add(V(casuale(-.2, .2), casuale(-.1, .2), 0)), a.clone().add(V(casuale(-.3, .3), casuale(-.2, .3), 0)), { colore: col, dim, arco, dur }); await ar.attendi(pausa); }
      return ar.attendi(dur);
    },
    finale(ar, d, col, f = 1.3) { ar.schermo("bianco", 160); return ar.nEsplosione(d, col, f); },
    // gli effetti secondari delle mosse, uguali per tutte: brucia, indebolisce, stordisce, ruba
    brucia(ar, d) { return ar.nFuoco(d.clone().add(V(0, -.2, 0)), { colore: 0xff6a1a, dur: 700, larg: .4, forza: .7 }); },
    giu(ar, d) { return ar.simboli(ALTO(d, 1), "⬇", "#b84aff", { n: 3, dim: .4 }); },
    stordito(ar, d) { return ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    ruba(ar, d, a, col = 0xf2c14e) { const P = ar.px; for (let i = 0; i < 18; i++) { const t = casuale(.5, .8); P.luce.emetti(ALTO(d, casuale(0, .6)), a.clone().sub(d).multiplyScalar(1 / t).add(V(0, 1.5, 0)), { col, I: 2.4, vita: t, dim: .08, tipo: "bagliore", g: 3, ritardo: i * .03 }); } },
  };
  const ALTO = (p, h) => p.clone().add(V(0, h, 0));
  const MOSSE_NUOVE = {
    // ---- Iron Lus: il raggio dal petto ----
    "ironlus:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4c95ff"); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.luceScena(0x0a1020, { intensita: .7, dur: 2300 }); await ar.nCarica(l, { colore: 0xbfe6ff, dur: 750 });
      await ar.nRaggio(ALTO(a, .15), d, { colore: 0x8fd8ff, dur: 1100, spessore: 1.7 }); NV.finale(ar, d, 0xffd04a, 1.3); EXTRA.fumetto(ar, d, 0xffd04a, 1.2); ar.scossa = .8; },
    // ---- La Reina: la corte apre il fuoco ----
    "reina:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e46"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x14040a, { intensita: .85, dur: 2400 });
      EXTRA.neon(ar, a, 0xff2e46, 1);
      await Promise.all([NV.raffica(ar, a.clone().add(V(-1.2, .6, .3)), d, { col: 0xffd04a, n: 6, dim: .18 }), NV.raffica(ar, a.clone().add(V(1.2, .6, .3)), d, { col: 0xffd04a, n: 6, dim: .18 })]);
      NV.pioggia(ar, d, { fo: "rombo", colori: [0xf2c14e, 0xffe08a], n: 24 }); NV.finale(ar, d, 0xff2e46, 1.3); ar.scossa = .7; },
    // ---- Gokiele: l'onda energetica ----
    "gokiele:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff9a1f"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("ki", 2600);
      NV.elica(ar, a, { col: 0xffd04a, n: 60, dur: 1 }); EXTRA.ki(ar, V(a.x, .2, a.z), 0x4fa8ff, 1); await ar.nCarica(l, { colore: 0x4fa8ff, dur: 1000 });
      await ar.nRaggio(ALTO(a, .2), d, { colore: 0x4fa8ff, dur: 1300, spessore: 2.3 }); NV.finale(ar, d, 0x4fa8ff, 1.6); EXTRA.ki(ar, d, 0x4fa8ff, 1.4); ar.scossa = 1; },
    // ---- Zeu Tiz: l'ira di Zeus ----
    "zeutiz:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("tempesta", 2600); ar.luceScena(0x06060e, { intensita: .9, dur: 2600 });
      ar._nColonna(a, 0xf2c14e, { alt: 3.5, larg: .6, dur: 900 }); await ar.attendi(400);
      for (let k = 0; k < 4; k++) { ar.nFulmine(d.clone().add(V(casuale(-1.2, 1.2), 4.5, casuale(-.4, .4))), d.clone().add(V(casuale(-.5, .5), -.3, 0)), { colore: 0xfff0b0, volte: 1, spessore: .8, rami: 2 }); await ar.attendi(170); }
      await ar.nFulmine(ALTO(d, 5), d, { colore: 0xf2c14e, volte: 3, spessore: 1.8, rami: 4 }); NV.finale(ar, d, 0xf2c14e, 1.5); EXTRA.raggiOro(ar, d, 0xf2c14e, 1); ar.scossa = 1; },
    // ---- Simoldemort: la maledizione verde ----
    "simoldemort:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#43d39e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x020a06, { intensita: .9, dur: 2500 });
      EXTRA.cerchioMagico(ar, a, 0x3aff6a, 1.3); EXTRA.notte(ar, a, 0x3aff6a, 1); await ar.nCarica(l, { colore: 0x3aff6a, dur: 800 });
      await ar.nFulmine(ALTO(a, .3), d, { colore: 0x3aff6a, volte: 2, spessore: 1.4, rami: 4 }); await ar.nRaggio(ALTO(a, .3), d, { colore: 0x3aff6a, dur: 600, spessore: 1.2 });
      ar.simboli(ALTO(d, 1.2), "☠", "#3aff6a", { n: 1, dim: .7 }); NV.finale(ar, d, 0x3aff6a, 1.4); EXTRA.notte(ar, d, 0x3aff6a, 1.2); ar.scossa = .8; },
    // ---- Lollifer: precipita dal cielo come una meteora ----
    "lollifer:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d4145a"); const d = ar.pos(1 - l); ar.schermo("inferno", 2400); ar.luceScena(0x1a0200, { intensita: .9, dur: 2400 });
      const cielo = d.clone().add(V(-2.5, 6, -1)); ar.nGetto(cielo, d, { colore: 0xff3a1a, dur: 900 }); await ar.proiettile(cielo, d, { colore: 0xff5a1a, dim: 1.1, arco: 0, dur: 850 });
      EXTRA.inferno(ar, d, 0xff3a1a, 1.4); NV.finale(ar, d, 0xff3a1a, 1.6); ar.nOnda(V(d.x, .04, d.z), 0xff3a1a, 3.5, 800); ar.scossa = 1; },
    // ---- Ludhacker: entra nel sistema ----
    "ludhacker:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#a6e22e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("codice", 2400); ar.luceScena(0x020a02, { intensita: .9, dur: 2400 });
      const P = ar.px; for (let i = 0; i < 70 * qualitaFx(); i++) { const t = casuale(.35, .6); forma(P, "cubo", ALTO(a, casuale(-.4, .6)), d.clone().sub(a).multiplyScalar(1 / t).add(V(0, casuale(-.6, .6), 0)), { col: scelta([0x3aff6a, 0xa6e22e, 0xffffff]), I: 2.2, vita: t, dim: casuale(.05, .1), ritardo: Math.random() * .9 }); }
      await ar.attendi(1000); for (let k = 0; k < 3; k++) { EXTRA.glitch(ar, d, 0x3aff6a, 1); await ar.attendi(140); }
      NV.finale(ar, d, 0x3aff6a, 1.2); ar.simboli(ALTO(d, 1.3), "✖", "#ff2e46", { n: 2, dim: .5 }); ar.scossa = .7; },
    // ---- Alisa: il blues col sassofono ----
    "alisa:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd90f"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x1a1206, { intensita: .7, dur: 2300 });
      for (let k = 0; k < 5; k++) { ar.nOnda(V(a.x + (d.x - a.x) * k / 5, .05, a.z + (d.z - a.z) * k / 5), 0xffd90f, 1 + k * .2, 600); ar.simboli(ALTO(a, .8), k % 2 ? "♪" : "♫", "#ffd90f", { n: 2, dim: .35, verso: d }); await ar.attendi(200); }
      EXTRA.stelle(ar, d, 0xffd90f, 1.3); NV.finale(ar, d, 0xffd90f, 1.2); ar.scossa = .6; },
    // ---- Ritamma: la casa-abbraccio di Barbamamma ----
    "ritamma:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8fc8"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("fiori", 2200);
      await ar.crescita(l, { scala: 1.5, dur: 600, colore: 0xff8fc8 }); EXTRA.bolle(ar, a, 0xff8fc8, 1.3);
      await ar.scatto(l, { k: .9, andata: 160, ritorno: 260, ruota: .1, colore: 0xff8fc8 }); ar._nScudo(d, 0xff8fc8, 900);
      for (let k = 0; k < 4; k++) { forma(ar.px, "cuore", ALTO(d, .3), sfera(2).add(V(0, 1.5, 0)), { col: 0xff3a6a, vita: 1, dim: .25, g: 2 }); }
      NV.finale(ar, d, 0xff8fc8, 1.2); EXTRA.bolle(ar, d, 0xff8fc8, 1.3); ar.scossa = .6; },
    // ---- Giueia: la Ribellione apre il fuoco ----
    "giueia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fc3ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("spazio", 2400); ar.luceScena(0x02040e, { intensita: .9, dur: 2400 });
      await Promise.all([NV.raffica(ar, a.clone().add(V(-1, 1, 0)), d, { col: 0xff3a3a, n: 7, dim: .15, dur: 160, pausa: 70 }), NV.raffica(ar, a.clone().add(V(1, 1.2, 0)), d, { col: 0x4fc3ff, n: 7, dim: .15, dur: 160, pausa: 70 })]);
      EXTRA.laser(ar, d, 0x4fc3ff, 1); NV.finale(ar, d, 0x4fc3ff, 1.4); ar.scossa = .8; },
    // ---- Auraria: l'uragano d'oro ----
    "auraria:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); const d = ar.pos(1 - l); ar.schermo("tempesta", 2400);
      NV.elica(ar, d, { colori: [0xf2c14e, 0xfff0b0, 0xffffff], n: 140, raggio: 1.2, alt: 3.5, dur: 1.3, giri: 6 }); ar.nOnda(V(d.x, .04, d.z), 0xf2c14e, 2.5, 1300);
      await ar.salto(1 - l, { h: 2.2, dur: 900, giri: 2, sulBersaglio: false, colore: 0xf2c14e }); NV.finale(ar, d, 0xf2c14e, 1.3); ar.scossa = .7; },
    // ---- Vikyeletro: sveglia l'esercito di ossa ----
    "vikyeletro:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9d7bff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("luna", 2500); ar.luceScena(0x0a041a, { intensita: .9, dur: 2500 });
      for (let k = 0; k < 4; k++) { const g = V(d.x + (k - 1.5) * .7, -.1, d.z + .6); ar.nFulmine(ALTO(a, 1.4), g, { colore: 0xb88aff, volte: 1, spessore: .7, rami: 1 }); forma(ar.px, "cubo", g, V(0, 3, 0), { col: 0xf4ece8, vita: .8, dim: .2, g: 6 }); await ar.attendi(200); }
      NV.pioggia(ar, d, { fo: "cubo", colori: [0xf4ece8, 0xd8d0c8], n: 26, alt: .2, larg: 1 }); EXTRA.notte(ar, d, 0x9d7bff, 1.2); NV.finale(ar, d, 0xb88aff, 1.4); ar.scossa = .8; },
    // ---- Alessi.AI: la singolarità (buco nero) ----
    "alessiai:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#38e0ff"); const d = ar.pos(1 - l); ar.schermo("codice", 2500); ar.luceScena(0x00060a, { intensita: .95, dur: 2500 });
      const P = ar.px; P.fumo.emetti(ALTO(d, .3), V(0, 0, 0), { col: 0x000000, vita: 1.6, dim: 1.6, tipo: "fumo", cresce: .2 });
      await NV.risucchio(ar, ALTO(d, .3), { col: 0x38e0ff, n: 110, r: 2.6, dur: 1.2 }); EXTRA.glitch(ar, d, 0x38e0ff, 1.3);
      ar.nGuscio(ALTO(d, .3), 0xffffff, 3, 500); NV.finale(ar, d, 0x38e0ff, 1.6); ar.scossa = .9; },
    // ---- Maurire: il colpo del Re di Bastoni ----
    "maurire:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e8b04a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2200);
      await ar.crescita(l, { scala: 1.4, dur: 500, colore: 0xe8b04a }); await ar.salto(l, { h: 2.6, dur: 650, giri: 0, sulBersaglio: true, colore: 0xe8b04a });
      ar.fendente(ALTO(d, .3), { colore: 0xe8b04a, scala: 1.8, rot: .4 }); EXTRA.mazzo(ar, d, 0xe8b04a, 1.5); NV.pioggia(ar, d, { fo: "rombo", colori: [0xf2c14e], n: 18 }); NV.finale(ar, d, 0xe8b04a, 1.4); ar.scossa = .9; },
    // ---- Pipscozia: l'Highlander con lo spadone ----
    "pipscozia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fb87a"); const d = ar.pos(1 - l); ar.schermo("tagli", 1800);
      await ar.scatto(l, { k: .85, andata: 140, ritorno: 0, ruota: .2, colore: 0x4fb87a });
      for (const r of [.3, 2.4, 1.2]) { ar.fendente(ALTO(d, .3), { colore: 0xd8eaff, scala: 1.7, rot: r }); ar.fermo(70); await ar.attendi(200); }
      await ar.anima(250, () => {}); NV.finale(ar, d, 0x4fb87a, 1.3); EXTRA.foglie(ar, d, 0x4fb87a, 1); ar.scossa = .8; },
    // ---- Seneloon: whisky in fiamme ----
    "seneloon:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d9893b"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x1a0a02, { intensita: .7, dur: 2300 });
      await ar.proiettile(ALTO(a, .9), d, { colore: 0xd9893b, simbolo: "🍾", dim: .45, arco: 1, dur: 520, ruota: .3 });
      EXTRA.mare(ar, d, 0xd9893b, .5); await ar.nFuoco(d.clone().add(V(0, -.2, 0)), { colore: 0xff7a1a, dur: 1000, larg: .7, forza: 1.3 }); EXTRA.polvere(ar, d, 0xd9893b, 1); NV.finale(ar, d, 0xff7a1a, 1.2); ar.scossa = .7; },
    // ---- Dieghunter: tre dardi di balestra ----
    "dieghunter:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e0552e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("mira", 2200);
      for (let k = 0; k < 3; k++) { await ar.proiettile(ALTO(a, .6), d.clone().add(V((k - 1) * .25, .3, 0)), { colore: 0xffe0b0, dim: .2, arco: 0, dur: 160 }); ar.fermo(80); ar.nEsplosione(d, 0xe0552e, .6, { fumo: false, fermo: false }); await ar.attendi(220); }
      EXTRA.tossico(ar, d, 0x9aff3a, 1.3); NV.finale(ar, d, 0xe0552e, 1.3); ar.scossa = .8; },
    // ---- Samuruele: il taglio delle mille foglie ----
    "samuruele:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e84a7f"); const d = ar.pos(1 - l); ar.schermo("tagli", 2200); ar.luceScena(0x1a0610, { intensita: .8, dur: 2400 });
      NV.elica(ar, d, { colori: [0xffb8d8, 0xff8fb8, 0xffe0ee], fo: "petalo", n: 90, raggio: 1.3, dur: 1.4, dim: .14 });
      await ar.teletrasporto(l, { colore: 0xffb8d8, dietro: true });
      for (let k = 0; k < 8; k++) { ar.fendente(ALTO(d, casuale(-.2, .6)), { colore: 0xffffff, scala: casuale(1, 1.6), rot: Math.random() * Math.PI, dur: 220 }); ar.fermo(30); await ar.attendi(90); }
      await ar.attendi(200); EXTRA.sakura(ar, d, 0xe84a7f, 1.6); NV.finale(ar, d, 0xe84a7f, 1.3); ar.scossa = .8; },
    // ---- Simoonauta: l'uomo cannone ----
    "simoonauta:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9b4dff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("spazio", 2200);
      EXTRA.neon(ar, a, 0x9b4dff, .6); ar.nEsplosione(a.clone().add(V(0, -.3, -.3)), 0xffd04a, .7, { fermo: false }); ar.scossa = .5;
      const P = ar.px; await ar.anima(30, () => {}); const scia = ar.scatto(l, { k: 1, andata: 260, ritorno: 300, ruota: .4, colore: 0xffd04a });
      for (let i = 0; i < 30; i++) P.luce.emetti(ALTO(a.clone().lerp(d, i / 30), casuale(-.2, .3)), sfera(.5), { col: scelta([0xff7a1a, 0xffd04a]), I: 2.4, vita: .5, dim: .12, tipo: "fiamma", ritardo: i * .008 });
      await scia; EXTRA.coriandoli(ar, d, 0, 1.6); EXTRA.stelle(ar, d, 0xffd04a, 1); NV.finale(ar, d, 0x9b4dff, 1.3); ar.scossa = .8; },
    // ---- Lollimpo: il divano che inghiotte ----
    "lollimpo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffa07a"); const d = ar.pos(1 - l); ar.luceScena(0x1a120c, { intensita: .6, dur: 2400 });
      for (let k = 0; k < 3; k++) { EXTRA.nuvole(ar, d.clone().add(V(0, -.3 + k * .2, 0)), 0xffffff, 1.2); await ar.attendi(220); }
      ar.simboli(ALTO(d, 1), "💤", "#ffffff", { n: 3, dim: .4 }); await ar.anima(500, t => { const u = ar._u(1 - l); if (u) u.gruppo.position.y = d.y - Math.sin(t * Math.PI) * .45; });
      EXTRA.bolle(ar, d, 0xffe0c8, 1.2); NV.finale(ar, d, 0xffa07a, 1.1); ar.scossa = .5; },
    // ---- Aurormo: la statua di marmo bianco ----
    "aurormo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f4f0e8"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0xffffff, { intensita: .8, dur: 2300 });
      ar._nColonna(a, 0xffffff, { alt: 3.6, larg: .7, dur: 1000 }); await NV.elica(ar, a, { colori: ARCOBALENO, n: 80, dur: .9 });
      await ar.nRaggio(ALTO(a, .3), d, { colore: 0xffffff, dur: 700, spessore: 1.4 }); ar.nGuscio(d, 0xffffff, 2.2, 500);
      NV.pioggia(ar, d, { fo: "cubo", colori: [0xf4f0e8, 0xd8d4cc, 0xffffff], n: 26, alt: 3 }); EXTRA.vernice(ar, d, 0xffffff, 1); NV.finale(ar, d, 0xffffff, 1.3); ar.scossa = .7; },
    // ---- Monnarita: il capolavoro ----
    "monnarita:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8a84a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x140e04, { intensita: .75, dur: 2300 });
      for (const [k, c] of ARCOBALENO.entries()) { ar.proiettile(ALTO(a, .6 + k * .08), d, { colore: c, dim: .3, arco: .6 + k * .15, dur: 450 }); await ar.attendi(90); }
      await ar.attendi(400); ar._nScudo(d, 0xd8a84a, 800); EXTRA.vernice(ar, d, 0xd8a84a, 1.5); EXTRA.raggiOro(ar, d, 0xd8a84a, 1); NV.finale(ar, d, 0xd8a84a, 1.3); ar.scossa = .6; },
    // ---- Capitan Barbaludo: bordata di cannoni ----
    "capbarbaludo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2f8fa8"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("mare", 2400);
      for (let k = 0; k < 4; k++) { const da = a.clone().add(V((k - 1.5) * .6, .4, .3)); ar.nEsplosione(da, 0xffb35a, .35, { fermo: false }); ar.proiettile(da, d.clone().add(V((k - 1.5) * .3, 0, 0)), { colore: 0x2a2a2a, dim: .35, arco: 1.4, dur: 600 }); await ar.attendi(180); }
      await ar.attendi(450); EXTRA.mare(ar, d, 0x2f8fa8, 1.5); NV.finale(ar, d, 0xff7a1a, 1.5); ar.scossa = .9; },
    // ---- Pips Mammone: il gatto nero gigante ----
    "pipsmammone:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6f8f3a"); const d = ar.pos(1 - l); ar.schermo("buio", 2400); ar.luceScena(0x020202, { intensita: .95, dur: 2400 });
      const P = ar.px; for (let i = 0; i < 20; i++) P.fumo.emetti(d.clone().add(V(casuale(-1.4, 1.4), casuale(1.2, 2.8), -.6)), V(0, .2, 0), { col: 0x050505, vita: 1.8, dim: casuale(.8, 1.3), tipo: "fumo", cresce: 1.4, ritardo: i * .02 });
      for (const x of [-.4, .4]) P.luce.emetti(d.clone().add(V(x, 2.2, -.4)), V(0, 0, 0), { col: 0xffd04a, I: 3, vita: 1.4, dim: .35, tipo: "bagliore", ritardo: .4 });
      await ar.attendi(900); for (const r of [.5, 2.6, 1.6]) { ar.fendente(ALTO(d, .3), { colore: 0xff2e2e, scala: 1.8, rot: r }); await ar.attendi(160); }
      EXTRA.notte(ar, d, 0x6f8f3a, 1.3); NV.finale(ar, d, 0x6f8f3a, 1.3); ar.scossa = .8; },
    // ---- Tizincubo: l'incubo ----
    "tizincubo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#5c6bc0"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("buio", 2600); ar.luceScena(0x020208, { intensita: .95, dur: 2600 });
      await ar.crescita(l, { scala: 1.7, dur: 700, colore: 0x1a1a3a }); EXTRA.notte(ar, a, 0x5c6bc0, 1.5);
      for (let k = 0; k < 3; k++) { ar.nFulmine(ALTO(a, 1.2), d, { colore: 0x6a5aff, volte: 1, spessore: 1, rami: 3 }); await ar.attendi(220); }
      NV.risucchio(ar, d, { col: 0xff2e46, n: 50, r: 1.6, dur: .5 }); await ar.attendi(500); EXTRA.sogno(ar, d, 0x5c6bc0, 1); NV.finale(ar, d, 0x6a5aff, 1.4); ar.scossa = .9; },
    // ---- Odiego: le rune del destino ----
    "odiego:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8fb8d8"); const d = ar.pos(1 - l); ar.schermo("gelo", 2400); ar.luceScena(0x040a14, { intensita: .85, dur: 2400 });
      const P = ar.px; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; forma(P, "runa", V(d.x + Math.cos(a) * 1.3, .3, d.z + Math.sin(a) * .9), V(-Math.cos(a) * .4, 1.4, -Math.sin(a) * .3), { col: 0x8fd8ff, I: 2.4, vita: 1.3, dim: .32, att: .5, ritardo: i * .06 }); }
      await ar.attendi(900); await ar.nFulmine(ALTO(d, 5), d, { colore: 0xbfe6ff, volte: 3, spessore: 1.5, rami: 4 }); EXTRA.neve(ar, d, 0xcfe8ff, 1.5); NV.finale(ar, d, 0x8fd8ff, 1.4); ar.scossa = .9; },
    // ---- Giuliboss: la forma finale del boss ----
    "giuliboss:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3fa4"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("allarme", 2400);
      await ar.crescita(l, { scala: 1.8, dur: 700, colore: 0xff3fa4 }); for (let k = 0; k < 3; k++) { EXTRA.pixel(ar, a, 0xff3fa4, 1); await ar.attendi(120); }
      await ar.nRaggio(ALTO(a, .2), d, { colore: 0xff3fa4, dur: 900, spessore: 2 }); EXTRA.pixel(ar, d, 0xff3fa4, 1.6); NV.finale(ar, d, 0xff3fa4, 1.5); ar.scossa = 1; },
    // ---- Colombalice: il gran finale a teatro ----
    "colombalice:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e8b04a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x0a0604, { intensita: .9, dur: 2400 });
      ar._nColonna(d, 0xfff0b0, { alt: 4, larg: .8, dur: 1500 }); await ar.attendi(400);
      for (let k = 0; k < 6; k++) { ar.proiettile(ALTO(a, .7), d.clone().add(V(casuale(-.4, .4), casuale(0, .5), 0)), { colore: scelta(ARCOBALENO), dim: .28, arco: .8, dur: 380 }); await ar.attendi(90); }
      await ar.attendi(350); EXTRA.coriandoli(ar, d, 0, 1.6); EXTRA.stelle(ar, d, 0xffd04a, 1); NV.finale(ar, d, 0xe8b04a, 1.3); ar.scossa = .7; },
    // ---- Cervellonè: onde psichiche dal cervello ----
    "cervellone:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff5a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("verde", 2500); ar.luceScena(0x020a02, { intensita: .9, dur: 2500 });
      await ar.crescita(l, { scala: 1.4, dur: 500, colore: 0x7dff5a });
      for (let k = 0; k < 5; k++) { ar.nGuscio(ALTO(a.clone().lerp(d, k / 4), .3), 0x7dff5a, .8 + k * .2, 450); await ar.attendi(150); }
      EXTRA.ufo(ar, d, 0x7dff5a, 1.3); await ar.nFulmine(ALTO(d, 4), d, { colore: 0x7dff5a, volte: 2, spessore: 1.2, rami: 3 }); NV.finale(ar, d, 0x7dff5a, 1.4); ar.scossa = .8; },
    // ---- Babbo Lollo: pioggia di regali ----
    "babbolollo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x060a14, { intensita: .8, dur: 2600 });
      EXTRA.neve(ar, a, 0xffffff, 1.5); ar.simboli(ALTO(a, 1.4), "★", "#f2c14e", { n: 4, dim: .35 });
      await NV.pioggia(ar, d, { fo: "cubo", colori: [0xd8283a, 0x2f9a4a, 0xf2c14e, 0xffffff], n: 40, dim: .2, dur: 1 });
      await ar.attendi(400); EXTRA.neve(ar, d, 0xffffff, 1.5); NV.finale(ar, d, 0xf2c14e, 1.4); EXTRA.stelle(ar, d, 0xf2c14e, 1); ar.scossa = .8; },
    // ---- Simorty: attraverso il portale ----
    "simorty:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#97ce4c"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("verde", 2300);
      EXTRA.portale(ar, a, 0x97ce4c, 1.3); await ar.attendi(300); EXTRA.portale(ar, d.clone().add(V(.8, 0, .4)), 0x97ce4c, 1.3);
      await ar.teletrasporto(l, { colore: 0x97ce4c, dietro: true }); await ar.nRaggio(d.clone().add(V(.8, .2, .4)), d, { colore: 0x97ce4c, dur: 700, spessore: 1.3 });
      NV.finale(ar, d, 0x97ce4c, 1.3); EXTRA.portale(ar, d, 0x97ce4c, 1); ar.scossa = .8; },
    // ---- Ritapuff: esame bocciato ----
    "ritapuff:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd93b"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("allarme", 2200);
      EXTRA.bolle(ar, a, 0xffd93b, 1.5); await ar.scatto(l, { k: .9, andata: 200, ritorno: 260, ruota: .3, colore: 0xffd93b });
      forma(ar.px, "croce", ALTO(d, .4), V(0, .3, 0), { col: 0xff2e46, I: 2.6, vita: 1.2, dim: 1.4 }); ar.fermo(120);
      await ar.attendi(500); EXTRA.bolle(ar, d, 0xcff0ff, 1.6); NV.finale(ar, d, 0xff2e46, 1.2); ar.scossa = .7; },
    // ---- Aurisha: il vortice degli abissi ----
    "aurisha:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fb8ff"); const d = ar.pos(1 - l); ar.schermo("mare", 2400); ar.luceScena(0x02081a, { intensita: .8, dur: 2400 });
      NV.elica(ar, d, { colori: [0x4fb8ff, 0x9ad8ff, 0xffffff], fo: "goccia", n: 110, raggio: 1.3, alt: 3, dur: 1.3, dim: .12, giri: 5 });
      EXTRA.bolle(ar, d, 0x9ad8ff, 1.5); ar.nOnda(V(d.x, .04, d.z), 0x4fb8ff, 3, 1200);
      await ar.salto(1 - l, { h: 1.8, dur: 900, giri: 2, sulBersaglio: false, colore: 0x4fb8ff }); NV.finale(ar, d, 0x4fb8ff, 1.3); EXTRA.mare(ar, d, 0x4fb8ff, 1.2); ar.scossa = .7; },
    // ---- Diegarmadon: quattro braccia, quattro colpi ----
    "diegarmadon:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e8283e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("buio", 2400); ar.luceScena(0x0a0206, { intensita: .9, dur: 2400 });
      EXTRA.notte(ar, a, 0x6a2aff, 1.4); await ar.scatto(l, { k: .85, andata: 160, ritorno: 0, ruota: .2, colore: 0x6a2aff });
      for (const r of [.4, 2.7, 1.2, 3.6]) { ar.fendente(ALTO(d, .3), { colore: 0xb84aff, scala: 1.6, rot: r }); ar.fermo(60); await ar.attendi(150); }
      await ar.nFulmine(ALTO(d, 4), d, { colore: 0x8a4aff, volte: 2, spessore: 1.3, rami: 3 }); EXTRA.cubi(ar, d, 0x2a2a2a, 1.4); NV.finale(ar, d, 0x8a4aff, 1.4); ar.scossa = .9; },
    // ---- Maurigolem: il lancio in aria ----
    "maurigolem:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8c8c8"); const d = ar.pos(1 - l); ar.luceScena(0x14181c, { intensita: .85, dur: 2300 });
      await ar.crescita(l, { scala: 1.6, dur: 600, colore: 0xc8c8c8 }); await ar.scatto(l, { k: 1, andata: 120, ritorno: 180, ruota: .2, colore: 0xc8c8c8 });
      EXTRA.cubi(ar, d, 0x8a8a8a, 1.3); await ar.salto(1 - l, { h: 3, dur: 700, giri: 1, colore: 0xc8c8c8 });
      EXTRA.cubi(ar, d, 0x5aa83a, 1.6); NV.finale(ar, d, 0xc8c8c8, 1.4); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .9; },
    // ---- Lollostorm: la tempesta blu ----
    "lollostorm:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2a8aff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("velocita", 2400); ar.luceScena(0x040a1c, { intensita: .9, dur: 2400 });
      await ar.nCarica(l, { colore: 0x2a8aff, dur: 700 }); EXTRA.gomme(ar, a, 0x2a8aff, 1.3);
      const P = ar.px; for (let i = 0; i < 40; i++) P.luce.emetti(ALTO(a.clone().lerp(d, i / 40), casuale(-.3, .1)), V(0, 0, 0), { col: i % 3 ? 0x2a8aff : 0xbfe6ff, I: 2.6, vita: .6, dim: .14, tipo: "bagliore", ritardo: i * .005 });
      await ar.scatto(l, { k: 1, andata: 90, ritorno: 220, ruota: .1, colore: 0x8fd0ff });
      for (let k = 0; k < 3; k++) { ar.nFulmine(d.clone().add(V((k - 1) * .6, 4, 0)), d, { colore: 0x8fd0ff, volte: 1, spessore: 1, rami: 2 }); await ar.attendi(130); }
      EXTRA.gomme(ar, d, 0x2a8aff, 1.6); NV.finale(ar, d, 0x2a8aff, 1.6); ar.scossa = 1; },
    // ================= Leggendarie, primo blocco (dic 2026) =================
    // ---- La Loca: l'ultimo giro, nessuno sa dove colpirà ----
    "loca:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e46"); const d = ar.pos(1 - l); ar.schermo("rosso", 2200); ar.luceScena(0x14040a, { intensita: .85, dur: 2200 });
      for (let k = 0; k < 4; k++) { await ar.teletrasporto(l, { colore: 0xff2e46, dietro: k % 2 === 1 }); ar.fendente(ALTO(d, casuale(0, .5)), { colore: 0xff9aa8, scala: 1.4, rot: Math.random() * 3 }); ar.fermo(50); await ar.attendi(120); }
      EXTRA.neon(ar, d, 0xff2e46, 1.2); NV.finale(ar, d, 0xff2e46, 1.3); ar.scossa = .8; },
    // ---- El Ombra: colpo alle spalle dal buio ----
    "ombra:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a5aff"); const d = ar.pos(1 - l); ar.schermo("buio", 2200); ar.luceScena(0x020206, { intensita: .95, dur: 2200 });
      EXTRA.notte(ar, ar.pos(l), 0x6a5aff, 1.2); await ar.attendi(300); await ar.teletrasporto(l, { colore: 0x1a1a2a, dietro: true });
      ar.fermo(150); ar.fendente(ALTO(d, .3), { colore: 0xffffff, scala: 2, rot: .3 }); await ar.attendi(200); NV.finale(ar, d, 0x6a5aff, 1.3); EXTRA.neon(ar, d, 0x6a5aff, .8); ar.scossa = .8; },
    // ---- Mau Thor: la tempesta divina ----
    "mauthor:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4c95ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("tempesta", 2600); ar.luceScena(0x04060e, { intensita: .9, dur: 2600 });
      ar.nFulmine(ALTO(a, 5), a, { colore: 0x9ad8ff, volte: 2, spessore: 1.2, rami: 3 }); await ar.nCarica(l, { colore: 0x9ad8ff, dur: 700 });
      await ar.salto(l, { h: 2.4, dur: 600, giri: 0, sulBersaglio: true, colore: 0x9ad8ff });
      for (let k = 0; k < 3; k++) { ar.nFulmine(d.clone().add(V(casuale(-1, 1), 5, 0)), d, { colore: 0xbfe6ff, volte: 1, spessore: 1.2, rami: 3 }); await ar.attendi(140); }
      EXTRA.fumetto(ar, d, 0x4c95ff, 1.3); NV.finale(ar, d, 0x4c95ff, 1.5); ar.scossa = 1; },
    // ---- Ligulk: DISTRUZIONE ----
    "ligulk:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fd38a"); const d = ar.pos(1 - l); ar.schermo("verde", 2400);
      await ar.crescita(l, { scala: 1.9, dur: 700, colore: 0x4fd38a }); await ar.salto(l, { h: 3, dur: 700, giri: 0, sulBersaglio: true, colore: 0x4fd38a });
      ar.nOnda(V(d.x, .04, d.z), 0x4fd38a, 4, 900); EXTRA.ki(ar, d, 0x4fd38a, 1.6); EXTRA.fumetto(ar, d, 0x4fd38a, 1.2); NV.finale(ar, d, 0x4fd38a, 1.6); ar.scossa = 1; },
    // ---- Vegerizio: l'esplosione finale ----
    "vegerizio:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4c62ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("ki", 2500);
      NV.elica(ar, a, { col: 0xffe066, n: 70, dur: 1 }); await ar.nCarica(l, { colore: 0xffe066, dur: 900 });
      await ar.nRaggio(ALTO(a, .3), d, { colore: 0xffe066, dur: 1000, spessore: 2.4 }); NV.finale(ar, d, 0xffe066, 1.6); EXTRA.ki(ar, d, 0xffe066, 1.4); ar.scossa = 1; },
    // ---- Brolymone: la meteora gigante ----
    "brolymone:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff5a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("ki", 2600);
      await ar.crescita(l, { scala: 1.6, dur: 600, colore: 0x7dff5a }); EXTRA.ki(ar, a, 0x7dff5a, 1.2);
      const su = ALTO(a, 2.8); const P = ar.px; P.luce.emetti(su, V(0, 0, 0), { col: 0x7dff5a, I: 2.4, vita: 1.2, dim: 1.6, tipo: "bagliore", cresce: 1.6 }); await NV.risucchio(ar, su, { col: 0x7dff5a, n: 60, r: 1.6, dur: .8 });
      await ar.proiettile(su, d, { colore: 0x7dff5a, dim: 1.4, arco: .3, dur: 700 }); NV.finale(ar, d, 0x7dff5a, 1.7); EXTRA.ki(ar, d, 0x7dff5a, 1.6); ar.scossa = 1; },
    // ---- Atha Rita: la strategia divina (lo scudo e la lancia) ----
    "atharita:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8d8ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x0a0e18, { intensita: .8, dur: 2300 });
      ar._nScudo(a, 0xf2c14e, 1100); EXTRA.raggiOro(ar, a, 0xf2c14e, 1); await ar.attendi(500);
      await ar.proiettile(ALTO(a, 1), d, { colore: 0xfff0b0, dim: .5, arco: .2, dur: 300 }); ar.fermo(90); EXTRA.cerchioMagico(ar, d, 0xf2c14e, 1.2); NV.finale(ar, d, 0xf2c14e, 1.4); ar.scossa = .8; },
    // ---- Nikulia: il trionfo alato ----
    "nikulia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#fff0b0"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2200);
      NV.elica(ar, a, { colori: [0xffffff, 0xfff0b0], fo: "petalo", n: 40, dur: .6, dim: .14 }); await ar.salto(l, { h: 2.4, dur: 600, giri: 1, sulBersaglio: true, colore: 0xfff0b0 });
      EXTRA.raggiOro(ar, d, 0xf2c14e, 1.3); NV.pioggia(ar, d, { fo: "stella", colori: [0xf2c14e, 0xffffff], n: 20 }); NV.finale(ar, d, 0xf2c14e, 1.4); ar.scossa = .8; },
    // ---- Pipverus Piton: il Principe Mezzosangue ----
    "pipverus:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2f8f5a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x020804, { intensita: .9, dur: 2300 });
      EXTRA.cerchioMagico(ar, a, 0x2f8f5a, 1.2); for (let k = 0; k < 3; k++) { ar.proiettile(ALTO(a, .8), d, { colore: scelta([0x3aff6a, 0xb84aff]), dim: .35, arco: .9, dur: 420 }); await ar.attendi(160); }
      await ar.attendi(350); await ar.nFulmine(ALTO(a, .4), d, { colore: 0xffffff, volte: 2, spessore: 1, rami: 2 }); EXTRA.tossico(ar, d, 0x3aff6a, 1.2); NV.finale(ar, d, 0x2f8f5a, 1.3); ar.scossa = .8; },
    // ---- Vikatrix: la risata oscura ----
    "vikatrix:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b84aff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("buio", 2300); ar.luceScena(0x0a020e, { intensita: .9, dur: 2300 });
      for (let k = 0; k < 4; k++) { ar.nFulmine(ALTO(a, .5), d.clone().add(V(casuale(-.3, .3), casuale(0, .4), 0)), { colore: k % 2 ? 0xb84aff : 0xff3aa8, volte: 1, spessore: .9, rami: 2 }); await ar.attendi(200); }
      EXTRA.notte(ar, d, 0xb84aff, 1.3); NV.finale(ar, d, 0xb84aff, 1.4); ar.scossa = .8; },
    // ---- Alessmione: tutti i libri a memoria ----
    "alessmione:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("incanto", 2300);
      const P = ar.px; for (let i = 0; i < 10; i++) { const an = i / 10 * Math.PI * 2; forma(P, "rombo", V(a.x + Math.cos(an) * .9, 1 + Math.sin(an) * .4, a.z + .3), V(0, .4, 0), { col: scelta([0xd8a84a, 0x8a5a2a, 0xc8283a]), vita: 1, dim: .3, ritardo: i * .04 }); }
      EXTRA.cerchioMagico(ar, a, 0xf2c14e, 1.2); await ar.attendi(700);
      for (const c of [0xff6a1a, 0x4fa8ff, 0x3aff6a]) { ar.nRaggio(ALTO(a, .4), d, { colore: c, dur: 500, spessore: .8 }); await ar.attendi(200); }
      await ar.attendi(400); NV.finale(ar, d, 0xf2c14e, 1.4); EXTRA.stelle(ar, d, 0xf2c14e, 1); ar.scossa = .8; },
    // ---- Samuzebub: il Signore delle Mosche ----
    "samuzebub:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6f8f3a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("buio", 2300); ar.luceScena(0x060802, { intensita: .9, dur: 2300 });
      const P = ar.px; for (let i = 0; i < 90 * qualitaFx(); i++) { const t = casuale(.5, .9); P.fumo.emetti(ALTO(a, casuale(0, .8)).add(sfera(.5)), d.clone().sub(a).multiplyScalar(1 / t).add(sfera(1.2)), { col: 0x0a0a0a, vita: t + .3, dim: .05, tipo: "cubo", att: .2, ritardo: Math.random() * .8 }); }
      await ar.attendi(1100); EXTRA.inferno(ar, d, 0x6f8f3a, 1); NV.finale(ar, d, 0x6f8f3a, 1.3); ar.simboli(ALTO(d, 1), "⬇", "#b84aff", { n: 3, dim: .4 }); ar.scossa = .7; },
    // ---- Alissith: la luna nera ----
    "alissith:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b84aff"); const d = ar.pos(1 - l); ar.schermo("luna", 2400); ar.luceScena(0x08020e, { intensita: .9, dur: 2400 });
      const luna = d.clone().add(V(0, 3, -.5)), P = ar.px; P.fumo.emetti(luna, V(0, 0, 0), { col: 0x050208, vita: 2, dim: 1.6, tipo: "fumo", cresce: 1 }); P.luce.emetti(luna, V(0, 0, 0), { col: 0xb84aff, I: 2, vita: 2, dim: 2.2, tipo: "bagliore" });
      await ar.attendi(600); await ar.nRaggio(luna, d, { colore: 0xb84aff, dur: 800, spessore: 1.6 }); EXTRA.notte(ar, d, 0xb84aff, 1.3); NV.finale(ar, d, 0xb84aff, 1.4); ar.scossa = .8; },
    // ---- Aurorrigan: la profezia dei corvi ----
    "aurorrigan:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("rosso", 2300); ar.luceScena(0x0e0204, { intensita: .9, dur: 2300 });
      const P = ar.px; for (let i = 0; i < 24; i++) { const t = casuale(.6, 1); forma(P, "petalo", ALTO(a, casuale(.4, 1.6)).add(sfera(.4)), d.clone().sub(a).multiplyScalar(1 / t).add(sfera(.6)), { col: 0x0a0a0e, vita: t, dim: .22, ritardo: i * .03 }); }
      await ar.attendi(1000); for (let i = 0; i < 20; i++) forma(P, "goccia", ALTO(d, 1.5).add(sfera(.6)), V(0, -2, 0), { col: 0xd8283a, vita: .8, dim: .12, g: 6, ritardo: i * .02 });
      NV.finale(ar, d, 0xd8283a, 1.3); EXTRA.notte(ar, d, 0xd8283a, 1); ar.scossa = .8; },
    // ---- Tiziegista: azione, effetti speciali ----
    "tiziegista:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); const d = ar.pos(1 - l); ar.luceScena(0x0a0806, { intensita: .9, dur: 2400 });
      ar._nColonna(d, 0xfff0b0, { alt: 4, larg: .7, dur: 1400 }); await ar.attendi(300);
      for (const c of [0xff2e46, 0x4fa8ff, 0xffd04a]) { ar.nEsplosione(d.clone().add(V(casuale(-.6, .6), casuale(0, .6), 0)), c, .7, { fermo: false }); await ar.attendi(180); }
      EXTRA.fumetto(ar, d, 0xf2c14e, 1.2); NV.finale(ar, d, 0xf2c14e, 1.3); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .8; },
    // ---- Alispia: missione impossibile (laser e calata dall'alto) ----
    "alispia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e46"); const d = ar.pos(1 - l); ar.schermo("mira", 2300); ar.luceScena(0x020204, { intensita: .9, dur: 2300 });
      const P = ar.px; for (let k = 0; k < 5; k++) { const y = .1 + k * .3; for (let i = -10; i <= 10; i++) P.luce.emetti(d.clone().add(V(i * .12, y, .4)), V(0, 0, 0), { col: 0xff2e46, I: 2, vita: 1, dim: .05, tipo: "bagliore", ritardo: k * .05 }); }
      await ar.attendi(500); await ar.teletrasporto(l, { colore: 0xff2e46, dietro: true }); ar.fermo(120);
      ar.fendente(ALTO(d, .3), { colore: 0xffffff, scala: 1.6, rot: 2.4 }); NV.finale(ar, d, 0xff2e46, 1.3); ar.scossa = .8; },
    // ---- Senebroker: il lupo di borsa ----
    "senebroker:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2f9a4a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2300);
      const P = ar.px; for (let k = 0; k < 12; k++) forma(P, "su", ALTO(a, -.3 + k * .05).add(V(casuale(-.5, .5), 0, 0)), V(0, 2, 0), { col: 0x3adc7a, vita: .8, dim: .3, ritardo: k * .05 });
      await ar.attendi(700); NV.pioggia(ar, d, { fo: "rombo", colori: [0xf2c14e, 0xffe08a], n: 34, dim: .16 });
      for (let k = 0; k < 10; k++) forma(P, "giu", ALTO(d, 1.4).add(V(casuale(-.5, .5), 0, 0)), V(0, -2, 0), { col: 0xff2e46, vita: .8, dim: .3, ritardo: .3 + k * .05 });
      await ar.attendi(600); NV.finale(ar, d, 0x2f9a4a, 1.3); ar.scossa = .7; },
    // ---- Lollart: lo skate kamikaze ----
    "lollart:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd90f"); const d = ar.pos(1 - l); ar.schermo("velocita", 2200);
      EXTRA.stelle(ar, ar.pos(l), 0xffd90f, .8); await ar.scatto(l, { k: .9, andata: 200, ritorno: 0, ruota: .6, colore: 0xffd90f });
      await ar.salto(l, { h: 1.8, dur: 500, giri: 2, sulBersaglio: true, colore: 0xffd90f }); EXTRA.stelle(ar, d, 0xffd90f, 1.5); EXTRA.fumetto(ar, d, 0xffd90f, 1); NV.finale(ar, d, 0xffd90f, 1.3); ar.scossa = .8; },
    // ---- Dieggum: sirene spiegate ----
    "dieggum:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4c62ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("allarme", 2300);
      const P = ar.px; for (let k = 0; k < 8; k++) { P.luce.emetti(ALTO(a, 1.2).add(V(-.3, 0, 0)), V(0, 0, 0), { col: k % 2 ? 0xff2e46 : 0x4c62ff, I: 2.8, vita: .14, dim: 1.2, tipo: "bagliore", ritardo: k * .12 }); P.luce.emetti(ALTO(a, 1.2).add(V(.3, 0, 0)), V(0, 0, 0), { col: k % 2 ? 0x4c62ff : 0xff2e46, I: 2.8, vita: .14, dim: 1.2, tipo: "bagliore", ritardo: k * .12 }); }
      await ar.attendi(800); await ar.scatto(l, { k: 1, andata: 180, ritorno: 240, ruota: .1, colore: 0x4c62ff }); EXTRA.stelle(ar, d, 0xffd90f, 1.2); NV.finale(ar, d, 0x4c62ff, 1.3); ar.scossa = .8; },
    // ---- Diegopà: Resta Barba! (spada, fulmine, di nuovo lui) ----
    "diegopa:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8fc8"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("fiori", 2300);
      EXTRA.bolle(ar, a, 0xff8fc8, 1); await ar.scatto(l, { k: .9, andata: 160, ritorno: 0, ruota: .1, colore: 0xff8fc8 }); ar.fendente(ALTO(d, .3), { colore: 0xff8fc8, scala: 1.7 }); await ar.attendi(250);
      await ar.nFulmine(ALTO(d, 4), d, { colore: 0xff8fc8, volte: 2, spessore: 1, rami: 2 }); EXTRA.bolle(ar, d, 0xff8fc8, 1.4); NV.finale(ar, d, 0xff8fc8, 1.2); ar.scossa = .7; },
    // ---- Pipsobà: lo zoo in libertà ----
    "pipsoba:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("polvere", 2300);
      for (const s of ["🐘", "🦁", "🦒", "🐻"]) { ar.proiettile(ALTO(a, .4), d, { colore: 0xffd04a, simbolo: s, dim: .55, arco: .5, dur: 450 }); await ar.attendi(170); }
      await ar.attendi(350); EXTRA.polvere(ar, d, 0xffd04a, 1.3); EXTRA.foglie(ar, d, 0x6f8f3a, 1); NV.finale(ar, d, 0xffd04a, 1.3); ar.scossa = .8; },
    // ---- Ludowalker: il colpo nel condotto ----
    "ludowalker:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fc3ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("spazio", 2400); ar.luceScena(0x02040e, { intensita: .9, dur: 2400 });
      ar.fendente(ALTO(a, .3), { colore: 0x4fc3ff, scala: 1.3 }); await ar.attendi(300);
      await ar.proiettile(ALTO(a, .6), d.clone().add(V(0, -.2, 0)), { colore: 0xff8a3a, dim: .3, arco: 1.8, dur: 700 }); ar.fermo(140); await ar.attendi(150);
      NV.finale(ar, d, 0xff8a3a, 1.6); EXTRA.laser(ar, d, 0x4fc3ff, 1); ar.scossa = 1; },
    // ---- Mauribecca: la furia wookiee ----
    "mauribecca:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a2a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("terremoto", 2200);
      await ar.crescita(l, { scala: 1.6, dur: 500, colore: 0x8a5a2a }); ar.nOnda(V(a.x, .05, a.z), 0xd8a868, 2.5, 600);
      await NV.raffica(ar, ALTO(a, .6), d, { col: 0x4fc3ff, n: 6, dim: .2, dur: 170, pausa: 80 }); await ar.scatto(l, { k: .9, andata: 160, ritorno: 220, ruota: .3, colore: 0x8a5a2a });
      EXTRA.laser(ar, d, 0x4fc3ff, 1); NV.finale(ar, d, 0x8a5a2a, 1.4); ar.scossa = .9; },
    // ---- Senesuono: la sinfonia assordante ----
    "senesuono:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b84aff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("disco", 2300);
      for (let k = 0; k < 6; k++) { ar.nGuscio(ALTO(a.clone().lerp(d, k / 5), .3), k % 2 ? 0xb84aff : 0x4fc3ff, .9 + k * .15, 420); ar.simboli(ALTO(a, .9), k % 2 ? "♪" : "♫", "#ffffff", { n: 1, dim: .35, verso: d }); await ar.attendi(150); }
      ar.schermo("terremoto", 700); NV.finale(ar, d, 0xb84aff, 1.3); ar.simboli(ALTO(d, 1), "⬇", "#b84aff", { n: 3, dim: .4 }); ar.scossa = .9; },
    // ---- Vikytal: la furia del Nord (rune sull'ascia) ----
    "vikytal:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8fd8ff"); const d = ar.pos(1 - l); ar.schermo("gelo", 2300);
      EXTRA.neve(ar, ar.pos(l), 0xcfe8ff, 1.2); await ar.scatto(l, { k: .9, andata: 160, ritorno: 0, ruota: .2, colore: 0x8fd8ff });
      for (const r of [.4, 2.6]) { ar.fendente(ALTO(d, .3), { colore: 0xcfe8ff, scala: 1.8, rot: r }); ar.fermo(80); await ar.attendi(200); }
      forma(ar.px, "runa", ALTO(d, .3), V(0, .4, 0), { col: 0x8fd8ff, I: 2.4, vita: 1, dim: 1.2 }); EXTRA.neve(ar, d, 0xcfe8ff, 1.5); NV.finale(ar, d, 0x8fd8ff, 1.4); ar.scossa = .9; },
    // ---- Lollendigo: la fame del Wendigo ----
    "lollendigo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#cfe8ff"); const d = ar.pos(1 - l); ar.schermo("gelo", 2400); ar.luceScena(0x020408, { intensita: .9, dur: 2400 });
      EXTRA.neve(ar, d, 0xcfe8ff, 1.4); const P = ar.px; for (const x of [-.25, .25]) P.luce.emetti(d.clone().add(V(x, 1.8, -1)), V(0, 0, 0), { col: 0xbfe6ff, I: 3, vita: 1.2, dim: .3, tipo: "bagliore" });
      await ar.attendi(700); await ar.teletrasporto(l, { colore: 0xcfe8ff, dietro: false });
      for (const r of [.5, 2.6, 1.6]) { ar.fendente(ALTO(d, .3), { colore: 0xffffff, scala: 1.6, rot: r }); ar.fermo(60); await ar.attendi(150); }
      EXTRA.notte(ar, d, 0x8fd8ff, 1); NV.finale(ar, d, 0xcfe8ff, 1.3); ar.scossa = .9; },
    // ---- Senelagoon: l'abisso della laguna ----
    "senelagoon:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2f8fa8"); const d = ar.pos(1 - l); ar.schermo("mare", 2400); ar.luceScena(0x020a0e, { intensita: .85, dur: 2400 });
      ar.nOnda(V(d.x, .04, d.z), 0x2f8fa8, 3, 1200); NV.elica(ar, d, { colori: [0x2f8fa8, 0x9ad8ff], fo: "goccia", n: 70, raggio: 1, alt: 2, dur: 1, dim: .1 });
      EXTRA.foglie(ar, d, 0x6f8f3a, 1); await ar.anima(600, t => { const u = ar._u(1 - l); if (u) u.gruppo.position.y = d.y - Math.sin(t * Math.PI) * .5; });
      EXTRA.mare(ar, d, 0x2f8fa8, 1.3); NV.finale(ar, d, 0x2f8fa8, 1.2); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .7; },
    // ---- Diegobot: il reattore al massimo ----
    "diegobot:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#38e0ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("allarme", 2400);
      await ar.nCarica(l, { colore: 0x38e0ff, dur: 900 }); EXTRA.glitch(ar, a, 0x38e0ff, 1);
      await ar.nRaggio(ALTO(a, .1), d, { colore: 0x38e0ff, dur: 900, spessore: 2 }); EXTRA.officina(ar, d, 0x38e0ff, 1.2); NV.finale(ar, d, 0x38e0ff, 1.5); ar.scossa = 1; },
    // ---- Ritron: il cannone fotonico ----
    "ritron:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3fa4"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("allarme", 2300);
      await NV.risucchio(ar, ALTO(a, .4), { col: 0xff3fa4, n: 70, r: 1.6, dur: .8 }); for (let k = 0; k < 3; k++) { await ar.proiettile(ALTO(a, .4), d, { colore: 0xff3fa4, dim: .7, arco: 0, dur: 220 }); ar.nEsplosione(d, 0xff3fa4, .7, { fermo: false }); EXTRA.glitch(ar, d, 0xff3fa4, .6); }
      NV.finale(ar, d, 0xff3fa4, 1.5); ar.scossa = .9; },
    // ---- Alire: la Napoletana (Re di Coppe) ----
    "alire:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x0e0406, { intensita: .8, dur: 2300 });
      for (let k = 0; k < 3; k++) { forma(ar.px, "rombo", ALTO(a, .6), d.clone().sub(a).multiplyScalar(2.2).add(V(0, 1, 0)), { col: 0xf2c14e, vita: .45, dim: .45, g: 4, ritardo: k * .15 }); }
      await ar.attendi(700); EXTRA.mazzo(ar, d, 0xd8283a, 1.5); EXTRA.mare(ar, d, 0xd8283a, .6); NV.finale(ar, d, 0xd8283a, 1.3); ar.simboli(ALTO(d, 1), "⬇", "#b84aff", { n: 3, dim: .4 }); ar.scossa = .7; },
    // ---- Tizire: Scopa! (Re di Spade) ----
    "tizire:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8ccd2"); const d = ar.pos(1 - l); ar.schermo("tagli", 2200);
      EXTRA.mazzo(ar, ar.pos(l), 0x1a1a2a, 1); await ar.scatto(l, { k: .9, andata: 150, ritorno: 0, ruota: .2, colore: 0xc8ccd2 });
      ar.fendente(ALTO(d, .3), { colore: 0xffffff, scala: 2.2, rot: .2 }); ar.fermo(150); await ar.attendi(250); NV.pioggia(ar, d, { fo: "rombo", colori: [0xffffff, 0xd8283a, 0x1a1a2a], n: 30 }); NV.finale(ar, d, 0xc8ccd2, 1.4); ar.scossa = .9; },
    // ---- Aurorecia: la furia degli dei ----
    "aurorecia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fa8ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2300);
      ar._nColonna(a, 0xffffff, { alt: 3.5, larg: .6, dur: 900 }); NV.elica(ar, a, { colori: [0x6f8f3a, 0xa8c85a], fo: "petalo", n: 40, dur: .7, dim: .12 }); await ar.attendi(600);
      await ar.nFulmine(ALTO(d, 4.5), d, { colore: 0xfff0b0, volte: 2, spessore: 1.3, rami: 3 }); EXTRA.coriandoli(ar, d, 0, 1); NV.finale(ar, d, 0x4fa8ff, 1.3); ar.simboli(ALTO(d, 1), "⬇", "#b84aff", { n: 3, dim: .4 }); ar.scossa = .8; },
    // ---- Simonusa: stelle e strisce ----
    "simonusa:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2200);
      for (let k = 0; k < 5; k++) { ar.proiettile(ALTO(a, .7), d.clone().add(V(casuale(-.5, .5), casuale(0, .6), 0)), { colore: scelta([0xd8283a, 0xffffff, 0x2a4adf]), dim: .3, arco: 1, dur: 400 }); await ar.attendi(100); }
      await ar.attendi(350); NV.pioggia(ar, d, { fo: "stella", colori: [0xffffff, 0x2a4adf], n: 26 }); EXTRA.coriandoli(ar, d, 0, 1.3); NV.finale(ar, d, 0xd8283a, 1.3); ar.scossa = .8; },
    // ---- Giuvlass: mezzogiorno di fuoco ----
    "giuvlass:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e0a04a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("mira", 2300); ar.luceScena(0x1a1206, { intensita: .7, dur: 2300 });
      EXTRA.polvere(ar, ar.pos(l), 0xc8a878, 1); await ar.attendi(800); ar.fermo(200); await ar.attendi(200);
      for (let k = 0; k < 6; k++) { ar.nEsplosione(ALTO(a, .5), 0xffd27a, .25, { fumo: false, fermo: false }); await ar.proiettile(ALTO(a, .5), d.clone().add(V(casuale(-.3, .3), casuale(0, .4), 0)), { colore: 0xffd27a, dim: .14, arco: 0, dur: 90 }); }
      EXTRA.polvere(ar, d, 0xc8a878, 1.4); NV.finale(ar, d, 0xe0a04a, 1.3); ar.scossa = .8; },
    // ---- Ludobunty: vivo o morto ----
    "ludobunty:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a2a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("mira", 2300);
      forma(ar.px, "runa", ALTO(d, .3), V(0, 0, 0), { col: 0xff2e46, I: 2.4, vita: 1.1, dim: 1.2 }); await ar.attendi(700);
      await ar.proiettile(ALTO(a, .5), ALTO(d, .3), { colore: 0xffd27a, dim: .3, arco: 0, dur: 140 }); ar.fermo(160); EXTRA.polvere(ar, d, 0xc8a878, 1.5); NV.finale(ar, d, 0x8a5a2a, 1.5); ar.scossa = 1; },
    // ---- Pipscience: il paziente zero ----
    "pipscience:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff5a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("verde", 2400); ar.luceScena(0x040a02, { intensita: .9, dur: 2400 });
      await ar.proiettile(ALTO(a, .8), d, { colore: 0x7dff5a, simbolo: "🧪", dim: .45, arco: 1.2, dur: 550, ruota: .3 });
      EXTRA.tossico(ar, d, 0x7dff5a, 1.6); NV.elica(ar, d, { col: 0x7dff5a, n: 50, dur: .8, raggio: 1 }); await ar.attendi(400); NV.finale(ar, d, 0x7dff5a, 1.3); ar.simboli(ALTO(d, 1), "⬇", "#b84aff", { n: 3, dim: .4 }); ar.scossa = .8; },
    // ================= Leggendarie, secondo blocco (dic 2026) =================
    // ---- Ritageddon: l'Armageddon (balestra e filo spinato) ----
    "ritageddon:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9aff3a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("rosso", 2400); ar.luceScena(0x0a0402, { intensita: .9, dur: 2400 });
      for (let k = 0; k < 3; k++) { await ar.proiettile(ALTO(a, .6), d.clone().add(V((k - 1) * .25, .3, 0)), { colore: 0x9aff3a, dim: .22, arco: .1, dur: 200 }); ar.nEsplosione(d, 0xff7a1a, .6, { fermo: false }); await ar.attendi(120); }
      for (let i = 0; i < 4; i++) ar.nFuoco(d.clone().add(V((i - 1.5) * .6, -.3, casuale(-.3, .3))), { colore: 0xff5a1a, dur: 900, larg: .3, forza: .7 });
      EXTRA.tossico(ar, d, 0x9aff3a, 1.4); await ar.attendi(400); NV.finale(ar, d, 0xff5a1a, 1.5); ar.scossa = 1; },
    // ---- Lollorochi: le otto teste del drago sotto la luna rossa ----
    "lollorochi:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("luna", 2600); ar.luceScena(0x100204, { intensita: .9, dur: 2600 });
      for (let k = 0; k < 8; k++) { const da = a.clone().add(V((k - 3.5) * .35, 2 + Math.sin(k) * .4, -.6)); ar.nGetto(da, d.clone().add(V((k - 3.5) * .1, .2, 0)), { colore: k % 2 ? 0xff3a1a : 0xff8a1a, dur: 380 }); await ar.attendi(110); }
      await ar.attendi(300); EXTRA.inferno(ar, d, 0xff3a1a, 1.4); NV.finale(ar, d, 0xd8283a, 1.5); ar.scossa = 1; },
    // ---- Tizunagi: la lancia che crea le isole ----
    "tizunagi:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fb8ff"); const d = ar.pos(1 - l); ar.schermo("mare", 2400);
      await ar.proiettile(ALTO(d, 4), ALTO(d, -.2), { colore: 0xfff0b0, dim: .4, arco: 0, dur: 400 }); ar.fermo(120);
      ar.nOnda(V(d.x, .04, d.z), 0x4fb8ff, 3.5, 1000); EXTRA.mare(ar, d, 0x4fb8ff, 1.6); NV.pioggia(ar, d, { fo: "cubo", colori: [0x6f8f3a, 0x8a6a4a], n: 18, alt: .1 }); NV.finale(ar, d, 0x4fb8ff, 1.3); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .9; },
    // ---- Aliena: l'invasione ----
    "aliena:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9b4dff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("spazio", 2400); ar.luceScena(0x06020e, { intensita: .9, dur: 2400 });
      EXTRA.ufo(ar, a, 0x9b4dff, 1); for (let k = 0; k < 6; k++) { ar.proiettile(ALTO(a, 2).add(V((k - 2.5) * .5, 0, -.5)), d.clone().add(V((k - 2.5) * .15, .2, 0)), { colore: scelta([0x9b4dff, 0x7dff5a]), dim: .3, arco: .2, dur: 420 }); await ar.attendi(100); }
      await ar.attendi(350); EXTRA.ufo(ar, d, 0x7dff5a, 1.3); NV.finale(ar, d, 0x9b4dff, 1.3); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .8; },
    // ---- Mauriziano: la carica delle bestie ----
    "mauriziano:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e8b04a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("polvere", 2300);
      ar.fendente(ALTO(a, .6), { colore: 0xe8b04a, scala: 1.4, rot: 1 }); await ar.attendi(200);
      for (const s of ["👾", "🐙", "🦖"]) { ar.proiettile(ALTO(a, .3), d, { colore: 0xe8b04a, simbolo: s, dim: .6, arco: .3, dur: 380 }); await ar.attendi(160); }
      await ar.attendi(300); EXTRA.coriandoli(ar, d, 0, 1.2); EXTRA.polvere(ar, d, 0xc8a878, 1); NV.finale(ar, d, 0xe8b04a, 1.4); ar.scossa = .9; },
    // ---- Vikyber: crash di sistema ----
    "vikyber:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#38e0ff"); const d = ar.pos(1 - l); ar.schermo("codice", 2300);
      for (let k = 0; k < 5; k++) { EXTRA.glitch(ar, d, 0x38e0ff, .8); forma(ar.px, "croce", ALTO(d, casuale(.2, 1)).add(V(casuale(-.6, .6), 0, .3)), V(0, 0, 0), { col: 0xff2e46, I: 2.2, vita: .5, dim: .35 }); await ar.attendi(160); }
      EXTRA.pixel(ar, d, 0x38e0ff, 1.3); NV.finale(ar, d, 0x38e0ff, 1.3); ar.scossa = .8; },
    // ---- Pipposeidon: la doccia di tre ore ----
    "pipposeidon:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fb8ff"); const d = ar.pos(1 - l); ar.schermo("mare", 2400);
      await NV.pioggia(ar, d, { fo: "goccia", colori: [0x4fb8ff, 0x9ad8ff, 0xffffff], n: 70, larg: .9, alt: 3.2, dur: 1.2, dim: .1 });
      EXTRA.bolle(ar, d, 0x9ad8ff, 1.5); ar.simboli(ALTO(d, 1.2), "🦆", "#ffd90f", { n: 1, dim: .5 }); NV.finale(ar, d, 0x4fb8ff, 1.2); EXTRA.mare(ar, d, 0x4fb8ff, 1); ar.scossa = .7; },
    // ---- Pipscuro: l'inchiostro nero sulla notte romana ----
    "pipscuro:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3a3a44"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("buio", 2400); ar.luceScena(0x010102, { intensita: .95, dur: 2400 });
      ar.nGetto(ALTO(a, .5), d, { colore: 0x0a0a0e, dur: 800 }); await ar.attendi(700);
      const P = ar.px; for (let i = 0; i < 26; i++) forma(P, "goccia", ALTO(d, .4), sfera(casuale(2, 4)).add(V(0, 2, 0)), { col: 0x0a0a10, vita: .9, dim: .14, g: 8 });
      P.luce.emetti(d.clone().add(V(0, 3, -1)), V(0, 0, 0), { col: 0xfff6d0, I: 2, vita: 1.4, dim: 1.2, tipo: "bagliore" }); NV.finale(ar, d, 0x8a8aa0, 1.2); ar.simboli(ALTO(d, 1), "⬇", "#b84aff", { n: 3, dim: .4 }); ar.scossa = .7; },
    // ---- Lolloblitz: il blitz elettrico ----
    "lolloblitz:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2a8adf"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("tempesta", 2400); ar.luceScena(0x02060e, { intensita: .9, dur: 2400 });
      await ar.nCarica(l, { colore: 0x4fc3ff, dur: 600 });
      for (let k = 0; k < 5; k++) { ar.nFulmine(k % 2 ? ALTO(a, .5) : d.clone().add(V(casuale(-1, 1), 4.5, 0)), d, { colore: 0x4fc3ff, volte: 1, spessore: 1, rami: 2 }); await ar.attendi(130); }
      NV.finale(ar, d, 0x2a8adf, 1.5); ar.scossa = 1; },
    // ---- L'Urlo di Samu: il cielo in fiamme ----
    "urlosamu:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6a1a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("inferno", 2400); ar.luceScena(0x1a0600, { intensita: .9, dur: 2400 });
      for (let k = 0; k < 5; k++) { ar.nGuscio(ALTO(a.clone().lerp(d, k / 4), .4), k % 2 ? 0xff6a1a : 0xffd04a, .8 + k * .25, 500); await ar.attendi(140); }
      EXTRA.vernice(ar, d, 0xff6a1a, 1.4); ar.nFuoco(d.clone().add(V(0, -.2, 0)), { colore: 0xff4a1a, dur: 800, larg: .6 }); NV.finale(ar, d, 0xff6a1a, 1.4); ar.scossa = .9; },
    // ---- Alice con l'orecchino di perla ----
    "aliceperla:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2a4adf"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x020206, { intensita: .95, dur: 2300 });
      const perla = ALTO(a, .9).add(V(.25, 0, .3)); ar.px.luce.emetti(perla, V(0, 0, 0), { col: 0xffffff, I: 3, vita: 1, dim: .5, tipo: "bagliore" }); await ar.attendi(600);
      await ar.nRaggio(perla, d, { colore: 0xe8f0ff, dur: 700, spessore: 1.2 }); EXTRA.vernice(ar, d, 0x2a4adf, 1); NV.finale(ar, d, 0x2a4adf, 1.3); ar.scossa = .8; },
    // ---- Giulisirena: la tempesta dei sette mari ----
    "giulisirena:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2f8fa8"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("mare", 2500); ar.luceScena(0x020a0e, { intensita: .85, dur: 2500 });
      for (let k = 0; k < 4; k++) { ar.nOnda(V(a.x + (d.x - a.x) * k / 4, .05, a.z + (d.z - a.z) * k / 4), 0x4fb8ff, 1.2 + k * .2, 600); ar.simboli(ALTO(a, .8), "♪", "#9ad8ff", { n: 1, dim: .35, verso: d }); await ar.attendi(180); }
      NV.elica(ar, d, { colori: [0x4fb8ff, 0xffffff], fo: "goccia", n: 80, raggio: 1.2, dur: 1, dim: .1 }); await ar.nFulmine(ALTO(d, 4), d, { colore: 0x9ad8ff, volte: 1, spessore: 1, rami: 2 });
      EXTRA.mare(ar, d, 0x4fb8ff, 1.4); NV.finale(ar, d, 0x2f8fa8, 1.3); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .8; },
    // ---- Cannonessia: la bordata ----
    "cannonessia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a2a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("mare", 2200);
      for (let k = 0; k < 6; k++) { const da = a.clone().add(V((k - 2.5) * .35, .3, .3)); ar.nEsplosione(da, 0xffb35a, .3, { fermo: false }); ar.proiettile(da, d.clone().add(V((k - 2.5) * .2, 0, 0)), { colore: 0x1a1a1a, dim: .3, arco: 1.2, dur: 500 }); await ar.attendi(100); }
      await ar.attendi(400); EXTRA.mare(ar, d, 0x2f8fa8, 1.3); NV.finale(ar, d, 0xff7a1a, 1.5); ar.scossa = 1; },
    // ---- Janaviky: il sabba sotto il noce ----
    "janaviky:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6f8f3a"); const d = ar.pos(1 - l); ar.schermo("luna", 2400); ar.luceScena(0x040802, { intensita: .9, dur: 2400 });
      const P = ar.px; for (let i = 0; i < 6; i++) { const an = i / 6 * Math.PI * 2; P.luce.emetti(V(d.x + Math.cos(an) * 1.3, .2, d.z + Math.sin(an) * .9), V(0, 1.2, 0), { col: 0x9aff3a, I: 2.6, vita: 1.2, dim: .2, tipo: "fiamma", ritardo: i * .08 }); }
      EXTRA.foglie(ar, d, 0x6f8f3a, 1.5); NV.elica(ar, d, { col: 0x9aff3a, n: 60, dur: 1 }); await ar.attendi(300); EXTRA.notte(ar, d, 0x6f8f3a, 1); NV.finale(ar, d, 0x6f8f3a, 1.2); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .7; },
    // ---- Befanè: la calza piena ----
    "befane:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x060410, { intensita: .8, dur: 2300 });
      await ar.salto(l, { h: 2.2, dur: 700, giri: 0, sulBersaglio: false, colore: 0xd8283a });
      for (let k = 0; k < 8; k++) { ar.proiettile(ALTO(a, 1.6), d.clone().add(V(casuale(-.4, .4), casuale(0, .5), 0)), { colore: scelta([0x1a1a1a, 0xd8283a, 0xf2c14e]), dim: .25, arco: .9, dur: 380 }); await ar.attendi(80); }
      await ar.attendi(350); EXTRA.neve(ar, d, 0xffffff, 1); NV.finale(ar, d, 0xd8283a, 1.3); ar.scossa = .8; },
    // ---- Lollucido: il sogno lucido che piega il mondo ----
    "lollucido:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b8a8ff"); const d = ar.pos(1 - l); ar.schermo("incanto", 2500);
      const torna = await ar.zoom(1 - l, { quanto: .3, dur: 400 }); EXTRA.sogno(ar, d, 0xb8a8ff, 1.5); NV.elica(ar, d, { colori: [0xb8a8ff, 0xffffff], fo: "stella", n: 50, dur: 1, dim: .12 });
      await ar.salto(1 - l, { h: 1.6, dur: 900, giri: 1, colore: 0xb8a8ff }); await torna(); NV.finale(ar, d, 0xb8a8ff, 1.2); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .7; },
    // ---- Maurivolo: la pioggia di comete ----
    "maurivolo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a9aff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("spazio", 2400); ar.luceScena(0x02040e, { intensita: .9, dur: 2400 });
      await ar.salto(l, { h: 2.5, dur: 600, giri: 1, sulBersaglio: false, colore: 0x8a9aff });
      for (let k = 0; k < 5; k++) { ar.proiettile(d.clone().add(V(-2 + casuale(-.5, .5), 4, -1)), d.clone().add(V(casuale(-.4, .4), 0, 0)), { colore: scelta([0x8a9aff, 0xffffff, 0xfff0b0]), dim: .5, arco: 0, dur: 450 }); await ar.attendi(130); }
      await ar.attendi(350); EXTRA.sogno(ar, d, 0x8a9aff, 1.2); NV.finale(ar, d, 0x8a9aff, 1.4); ar.scossa = .9; },
    // ---- Thorsenè: Mjölnir ----
    "thorsene:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8fb8d8"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("tempesta", 2500); ar.luceScena(0x040608, { intensita: .9, dur: 2500 });
      ar.nFulmine(ALTO(a, 5), a, { colore: 0xbfe6ff, volte: 2, spessore: 1, rami: 3 }); await ar.attendi(400);
      await ar.proiettile(ALTO(a, .8), d, { colore: 0x9aa3ad, simbolo: "🔨", dim: .6, arco: .4, dur: 380, ruota: .5, ritorno: true });
      await ar.nFulmine(ALTO(d, 5), d, { colore: 0xbfe6ff, volte: 2, spessore: 1.8, rami: 4 }); EXTRA.neve(ar, d, 0xcfe8ff, 1); NV.finale(ar, d, 0x8fb8d8, 1.5); ar.scossa = 1; },
    // ---- Heimpips: il guardiano del ponte arcobaleno ----
    "heimpips:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2300);
      const P = ar.px; for (const [k, c] of ARCOBALENO.entries()) for (let i = 0; i <= 80; i++) { const t = i / 80, p = a.clone().lerp(d, t); p.y += .3 + Math.sin(t * Math.PI) * (1.6 - k * .1);   // il ponte arcobaleno, fatto di punti di luce
        P.luce.emetti(p, V(0, 0, 0), { col: c, I: 1.6, vita: 1.1, dim: .14, tipo: "bagliore", ritardo: t * .35 }); }
      await ar.attendi(300); await ar.scatto(l, { k: 1, andata: 160, ritorno: 260, ruota: .1, colore: 0xffffff }); EXTRA.raggiOro(ar, d, 0xf2c14e, 1.2); NV.finale(ar, d, 0xf2c14e, 1.3); ar.scossa = .8; },
    // ---- Ritaknight: il colpo del castello (a 8 bit) ----
    "ritaknight:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3fa4"); const d = ar.pos(1 - l); ar.schermo("disco", 2200);
      for (let k = 0; k < 2; k++) await ar.salto(l, { h: 1.2 + k * .6, dur: 350, giri: 0, sulBersaglio: k === 1, colore: 0xff3fa4 });
      ar.fendente(ALTO(d, .3), { colore: 0xffffff, scala: 1.8 }); ar.fermo(100); EXTRA.pixel(ar, d, 0xff3fa4, 1.6); NV.pioggia(ar, d, { fo: "rombo", colori: [0xffd90f], n: 14 }); NV.finale(ar, d, 0xff3fa4, 1.3); ar.scossa = .8; },
    // ---- Aurocket: l'ondata di laser ----
    "aurocket:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3fd8ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("spazio", 2300);
      await Promise.all([NV.raffica(ar, ALTO(a, .5).add(V(-.4, 0, 0)), d, { col: 0x3fd8ff, n: 8, dim: .14, dur: 150, pausa: 60 }), NV.raffica(ar, ALTO(a, .5).add(V(.4, 0, 0)), d, { col: 0xff3fa4, n: 8, dim: .14, dur: 150, pausa: 60 })]);
      EXTRA.pixel(ar, d, 0x3fd8ff, 1.4); NV.finale(ar, d, 0x3fd8ff, 1.4); ar.scossa = .8; },
    // ---- Ludecchino: mille toppe, mille capriole ----
    "ludecchino:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2f9a4a"); const d = ar.pos(1 - l); ar.schermo("fiori", 2300);
      for (let k = 0; k < 3; k++) { await ar.salto(l, { h: 1.3, dur: 380, giri: 1, sulBersaglio: k === 2, colore: 0x2f9a4a }); EXTRA.coriandoli(ar, ar._u(l).gruppo.position.clone(), 0, .6); }
      ar.fendente(ALTO(d, .3), { colore: 0xffd04a, scala: 1.5 }); EXTRA.coriandoli(ar, d, 0, 1.5); NV.finale(ar, d, 0x2f9a4a, 1.3); ar.scossa = .8; },
    // ---- Pulcinziano: il gran bastone ----
    "pulcinziano:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffffff"); const d = ar.pos(1 - l); ar.schermo("fiori", 2200);
      await ar.scatto(l, { k: .9, andata: 160, ritorno: 0, ruota: .2, colore: 0xffffff });
      for (let k = 0; k < 3; k++) { ar.fendente(ALTO(d, .3), { colore: 0xc8883a, scala: 1.5, rot: .6 + k * .3 }); ar.fermo(70); EXTRA.fumetto(ar, d, 0xffffff, .7); await ar.attendi(180); }
      EXTRA.coriandoli(ar, d, 0, 1.2); NV.finale(ar, d, 0xc8883a, 1.3); ar.scossa = .9; },
    // ---- Samurobot: il raggio dagli occhi ----
    "samurobot:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8ccd2"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("allarme", 2300);
      await ar.crescita(l, { scala: 1.6, dur: 500, colore: 0xc8ccd2 }); const occhi = [ALTO(a, .7).add(V(-.18, 0, .3)), ALTO(a, .7).add(V(.18, 0, .3))];
      occhi.forEach(o => ar.px.luce.emetti(o, V(0, 0, 0), { col: 0xff2e2e, I: 3, vita: .5, dim: .3, tipo: "bagliore" })); await ar.attendi(400);
      await Promise.all(occhi.map(o => ar.nRaggio(o, d, { colore: 0xff2e2e, dur: 900, spessore: .8 }))); EXTRA.officina(ar, d, 0xff2e2e, 1.2); NV.finale(ar, d, 0xff2e2e, 1.5); ar.scossa = 1; },
    // ---- Venusviky: il raggio disintegratore ----
    "venusviky:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff5a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("verde", 2300); ar.luceScena(0x020a04, { intensita: .9, dur: 2300 });
      await ar.nRaggio(ALTO(a, .4), d, { colore: 0x7dff5a, dur: 900, spessore: 1.2 });
      const P = ar.px; for (let i = 0; i < 40 * qualitaFx(); i++) forma(P, "cubo", ALTO(d, casuale(-.4, .8)).add(V(casuale(-.5, .5), 0, .2)), V(casuale(-.3, .3), casuale(.8, 2), 0), { col: scelta([0x7dff5a, 0xc8ffb0]), I: 2, vita: 1, dim: casuale(.04, .08) });
      EXTRA.ufo(ar, d, 0x7dff5a, 1); NV.finale(ar, d, 0x7dff5a, 1.3); ar.scossa = .8; },
    // ---- Nevalessia: la bufera eterna ----
    "nevalessia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#cfe8ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("gelo", 2500);
      const P = ar.px; for (let i = 0; i < 90 * qualitaFx(); i++) forma(P, "fiocco", ALTO(a, casuale(0, 1.2)).add(sfera(.4)), d.clone().sub(a).multiplyScalar(casuale(1.6, 2.4)).add(sfera(.8)), { col: scelta([0xffffff, 0xcfe8ff]), I: 1.8, vita: .7, dim: casuale(.08, .15), ritardo: Math.random() * 1 });
      await ar.attendi(1100); ar._nScudo(d, 0xcfe8ff, 900); EXTRA.neve(ar, d, 0xcfe8ff, 1.5); NV.finale(ar, d, 0x9ad8ff, 1.2); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .7; },
    // ---- Simokrampus: la notte dei Krampus ----
    "simokrampus:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a2a1a"); const d = ar.pos(1 - l); ar.schermo("buio", 2400); ar.luceScena(0x080202, { intensita: .9, dur: 2400 });
      for (let k = 0; k < 4; k++) { ar.simboli(ALTO(d, 1.2).add(V(casuale(-.6, .6), 0, 0)), "🔔", "#f2c14e", { n: 1, dim: .35 }); await ar.attendi(150); }
      await ar.teletrasporto(l, { colore: 0x8a2a1a, dietro: false }); for (const r of [.4, 2.6, 1.4]) { ar.fendente(ALTO(d, .3), { colore: 0x8a5a2a, scala: 1.6, rot: r }); await ar.attendi(150); }
      EXTRA.neve(ar, d, 0xffffff, 1); EXTRA.notte(ar, d, 0x8a2a1a, 1); NV.finale(ar, d, 0x8a2a1a, 1.3); ar.scossa = .9; },
    // ---- Rickollo: l'esperimento proibito ----
    "rickollo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#97ce4c"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("verde", 2400);
      await ar.proiettile(ALTO(a, .8), d, { colore: 0x97ce4c, simbolo: "🧪", dim: .4, arco: 1, dur: 480, ruota: .3 }); EXTRA.portale(ar, d, 0x97ce4c, 1.3);
      await ar.nFulmine(ALTO(d, 3.5), d, { colore: 0x97ce4c, volte: 2, spessore: 1, rami: 3 }); EXTRA.tossico(ar, d, 0x97ce4c, 1); NV.finale(ar, d, 0x97ce4c, 1.3); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .8; },
    // ---- Diesquanch: artigli infiniti ----
    "diesquanch:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8a2a"); const d = ar.pos(1 - l); ar.schermo("tagli", 2300);
      await ar.salto(l, { h: 1.6, dur: 450, giri: 1, sulBersaglio: true, colore: 0xff8a2a });
      for (let k = 0; k < 6; k++) { ar.fendente(ALTO(d, casuale(0, .5)), { colore: k % 2 ? 0xffffff : 0xff8a2a, scala: 1.3, rot: Math.random() * 3.2, dur: 220 }); ar.fermo(35); await ar.attendi(100); }
      EXTRA.portale(ar, d, 0x97ce4c, .8); NV.finale(ar, d, 0xff8a2a, 1.3); ar.scossa = .9; },
    // ---- SponAlice: il servizio lampo ----
    "sponalice:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd93b"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("velocita", 2200);
      for (let k = 0; k < 5; k++) { ar.proiettile(ALTO(a, .6), d.clone().add(V(casuale(-.4, .4), casuale(0, .5), 0)), { colore: 0xffd93b, simbolo: "🍔", dim: .4, arco: .6, dur: 320, ruota: .4 }); await ar.attendi(90); }
      await ar.attendi(300); await ar.scatto(l, { k: 1, andata: 120, ritorno: 200, ruota: .3, colore: 0xffd93b }); EXTRA.bolle(ar, d, 0xcff0ff, 1.5); NV.finale(ar, d, 0xffd93b, 1.3); ar.scossa = .8; },
    // ---- Samtrick: lo schianto a stella ----
    "samtrick:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8fb8"); const d = ar.pos(1 - l); ar.schermo("mare", 2300);
      await ar.crescita(l, { scala: 1.5, dur: 500, colore: 0xff8fb8 }); await ar.salto(l, { h: 3.2, dur: 800, giri: 2, sulBersaglio: true, colore: 0xff8fb8 });
      forma(ar.px, "stella", ALTO(d, .3), V(0, 0, 0), { col: 0xff8fb8, I: 2.4, vita: .6, dim: 2, cresce: 1.4 }); EXTRA.bolle(ar, d, 0xcff0ff, 1.6); NV.finale(ar, d, 0xff8fb8, 1.5); ar.scossa = 1; },
    // ---- Giutecna: il sistema fuori controllo ----
    "giutecna:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3fd8ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("codice", 2300);
      EXTRA.glitter(ar, a, 0x3fd8ff, 1); for (let k = 0; k < 4; k++) { forma(ar.px, "cubo", ALTO(d, .3).add(V(casuale(-.6, .6), casuale(0, .8), .3)), V(0, 0, 0), { col: 0x3fd8ff, I: 2.2, vita: .6, dim: casuale(.4, .7) }); EXTRA.glitch(ar, d, 0x3fd8ff, .7); await ar.attendi(160); }
      ar.nFulmine(ALTO(a, .5), d, { colore: 0x3fd8ff, volte: 1, spessore: .9, rami: 3 }); await ar.attendi(300); NV.finale(ar, d, 0x3fd8ff, 1.3); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .8; },
    // ---- Ludoriven: il colpo nell'ombra ----
    "ludoriven:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9b4dff"); const d = ar.pos(1 - l); ar.schermo("buio", 2200); ar.luceScena(0x04020a, { intensita: .9, dur: 2200 });
      await ar.teletrasporto(l, { colore: 0x9b4dff, dietro: true }); for (const r of [.3, 2.8]) { ar.fendente(ALTO(d, .3), { colore: 0xb88aff, scala: 1.8, rot: r }); ar.fermo(90); await ar.attendi(200); }
      EXTRA.glitter(ar, d, 0x9b4dff, 1); NV.finale(ar, d, 0x9b4dff, 1.3); ar.scossa = .8; },
    // ---- Ludorro: l'uragano spettrale ----
    "ludorro:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#43d39e"); const d = ar.pos(1 - l); ar.schermo("tempesta", 2400);
      NV.elica(ar, d, { colori: [0x43d39e, 0xc8ffe8, 0xffffff], n: 140, raggio: 1.3, alt: 3.5, dur: 1.3, giri: 6 }); EXTRA.foglie(ar, d, 0x43d39e, 1);
      await ar.salto(1 - l, { h: 2, dur: 900, giri: 2, colore: 0x43d39e }); NV.finale(ar, d, 0x43d39e, 1.3); ar.scossa = .8; },
    // ---- Tizcole: il terremoto ----
    "tizcole:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a6a4a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("terremoto", 2400);
      await ar.salto(l, { h: 1.8, dur: 500, giri: 0, sulBersaglio: false, colore: 0x8a6a4a });
      for (let k = 0; k < 3; k++) { ar.nOnda(V(a.x + (d.x - a.x) * (k + 1) / 3, .05, a.z + (d.z - a.z) * (k + 1) / 3), 0xc8a878, 1.5 + k * .4, 600); EXTRA.cubi(ar, a.clone().lerp(d, (k + 1) / 3), 0x8a6a4a, .7); ar.scossa = .5; await ar.attendi(200); }
      NV.finale(ar, d, 0x8a6a4a, 1.4); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = 1; },
    // ---- Pipblaze: la tempesta di fuoco ----
    "pipblaze:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffb02e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("inferno", 2400);
      const P = ar.px; for (let i = 0; i < 6; i++) { const an = i / 6 * Math.PI * 2; forma(P, "cubo", V(a.x + Math.cos(an) * .7, .6 + Math.sin(an * 2) * .2, a.z + Math.sin(an) * .5), V(-Math.sin(an), 0, Math.cos(an)), { col: 0xffd04a, I: 2.2, vita: 1, dim: .16 }); }
      for (let k = 0; k < 5; k++) { ar.proiettile(ALTO(a, .7), d.clone().add(V(casuale(-.3, .3), casuale(0, .4), 0)), { colore: 0xff7a1a, dim: .45, arco: .4, dur: 380 }); await ar.attendi(120); }
      await ar.attendi(300); ar.nFuoco(d.clone().add(V(0, -.2, 0)), { colore: 0xff7a1a, dur: 900, larg: .6 }); EXTRA.cubi(ar, d, 0xffb02e, 1); NV.finale(ar, d, 0xff7a1a, 1.4); ar.scossa = .9; },
    // ---- Giulipper: l'esplosione verde ----
    "giulipper:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#5aa83a"); const d = ar.pos(1 - l); ar.schermo("verde", 2300);
      await ar.scatto(l, { k: .85, andata: 260, ritorno: 0, ruota: 0, colore: 0x5aa83a });
      const u = ar._u(l); for (let k = 0; k < 6; k++) { if (u) u.carta.userData.materiali[1].emissive.setHex(k % 2 ? 0xffffff : 0x5aa83a); await ar.attendi(110 - k * 10); }
      if (u) u.carta.userData.materiali[1].emissive.setHex(0xffffff); ar.fermo(150); EXTRA.cubi(ar, d, 0x5aa83a, 1.8); NV.finale(ar, d, 0x5aa83a, 1.8); ar.scossa = 1;
      await ar.anima(1, () => {}); },
    // ---- Mauriboss: il blocco del traffico ----
    "mauriboss:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8dde4"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("allarme", 2400); ar.luceScena(0x101216, { intensita: .85, dur: 2400 });
      const P = ar.px; for (let k = 0; k < 6; k++) P.luce.emetti(ALTO(d, 1.2).add(V((k - 2.5) * .3, 0, -.4)), V(0, 0, 0), { col: k % 3 === 0 ? 0xff2e2e : k % 3 === 1 ? 0xffd04a : 0x3adc7a, I: 2.6, vita: 1.2, dim: .3, tipo: "bagliore", ritardo: k * .1 });
      await ar.attendi(800); for (let k = 0; k < 3; k++) { ar.proiettile(ALTO(a, .4).add(V(0, 0, k * .1)), d, { colore: 0x6a6e78, dim: .5, arco: 0, dur: 280 }); EXTRA.gomme(ar, a, 0x6a6e78, .5); await ar.attendi(180); }
      EXTRA.gomme(ar, d, 0xd8dde4, 1.4); NV.finale(ar, d, 0xd8dde4, 1.4); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .9; },
    // ---- Ritruck: la demolizione totale ----
    "ritruck:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6a1f"); const d = ar.pos(1 - l); ar.schermo("terremoto", 2500); ar.luceScena(0x1c0a00, { intensita: .85, dur: 2500 });
      await ar.crescita(l, { scala: 1.7, dur: 600, colore: 0xff6a1f }); EXTRA.gomme(ar, ar.pos(l), 0xff6a1f, 1.2);
      await ar.salto(l, { h: 3.2, dur: 750, giri: 0, sulBersaglio: true, colore: 0xff6a1f }); ar.nOnda(V(d.x, .04, d.z), 0xff6a1f, 4, 900);
      EXTRA.cubi(ar, d, 0x9aa3ad, 1.6); EXTRA.gomme(ar, d, 0xff6a1f, 1.5); NV.finale(ar, d, 0xff6a1f, 1.7); ar.scossa = 1; },
    // ================= Epiche, primo blocco (dic 2026) =================
    "diablo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e2e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("inferno", 2200); ar.luceScena(0x140202, { intensita: .85, dur: 2200 });
      forma(ar.px, "runa", ALTO(a, .3), V(0, 0, 0), { col: 0xff2e2e, I: 2.2, vita: .9, dim: 1.2 }); await ar.nGetto(ALTO(a, .5), d, { colore: 0xff3a1a, dur: 800 });
      EXTRA.inferno(ar, d, 0xff3a1a, 1.2); NV.finale(ar, d, 0xff2e2e, 1.2); ar.scossa = .8; },
    "bandita:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e8b04a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("rosso", 2000);
      await ar.teletrasporto(l, { colore: 0xe8b04a, dietro: true }); ar.fendente(ALTO(d, .3), { colore: 0xffffff, scala: 1.5, rot: .4 }); ar.fermo(80);
      NV.ruba(ar, d, a); EXTRA.neon(ar, d, 0xe8b04a, .8); NV.finale(ar, d, 0xe8b04a, 1.1); ar.scossa = .7; },
    "gossip:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2200);
      await NV.risucchio(ar, ALTO(a, .3), { col: 0xffd04a, n: 60, r: 1.5, dur: .7 }); await ar.nRaggio(ALTO(a, .3), d, { colore: 0xffd04a, dur: 700, spessore: 1.6 });
      EXTRA.fumetto(ar, d, 0xffd04a, 1.2); NV.finale(ar, d, 0xffd04a, 1.3); ar.scossa = .8; },
    "spidertoto:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("velocita", 2000);
      ar.linea(ALTO(a, .8), ALTO(d, 2), 0xffffff, { dur: 800, spessore: .015 }); await ar.salto(l, { h: 2.2, dur: 600, giri: 1, sulBersaglio: true, colore: 0xd8283a });
      EXTRA.fumetto(ar, d, 0xd8283a, 1); NV.finale(ar, d, 0xd8283a, 1.2); ar.scossa = .8; },
    "mieloki:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3adc7a"); const d = ar.pos(1 - l); ar.schermo("verde", 2200);
      await ar.cloni(l, { n: 4, colore: 0x3adc7a, dur: 600 }); for (let k = 0; k < 3; k++) { ar.fendente(ALTO(d, .3), { colore: 0xf2c14e, scala: 1.3, rot: Math.random() * 3 }); await ar.attendi(150); }
      EXTRA.cerchioMagico(ar, d, 0x3adc7a, 1); NV.finale(ar, d, 0x3adc7a, 1.1); NV.giu(ar, d); ar.scossa = .7; },
    "wandessia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("rosso", 2300);
      NV.elica(ar, a, { col: 0xff2e46, n: 50, dur: .7 }); await ar.nFulmine(ALTO(a, .5), d, { colore: 0xff2e46, volte: 2, spessore: 1.1, rami: 4 });
      NV.elica(ar, d, { col: 0xff2e46, n: 60, dur: .8 }); NV.finale(ar, d, 0xff2e46, 1.3); ar.scossa = .8; },
    "pipsccolo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff5a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("ki", 2200);
      await ar.nCarica(l, { colore: 0xffd04a, dur: 700 }); NV.elica(ar, a.clone().lerp(d, .5), { col: 0xffd04a, n: 60, raggio: .3, alt: .8, dur: .5, giri: 6 });
      await ar.nRaggio(ALTO(a, .3), d, { colore: 0xffd04a, dur: 700, spessore: .7 }); EXTRA.ki(ar, d, 0xffd04a, 1.2); NV.finale(ar, d, 0x7dff5a, 1.3); ar.scossa = .9; },
    "caulifrita:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3fa4"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("ki", 2200);
      for (let k = 0; k < 3; k++) { await ar.proiettile(ALTO(a, .4), d.clone().add(V((k - 1) * .3, .2, 0)), { colore: 0xff3fa4, dim: .55, arco: .3, dur: 260 }); ar.nEsplosione(d, 0xff3fa4, .6, { fermo: false }); }
      EXTRA.ki(ar, d, 0xff3fa4, 1.3); NV.finale(ar, d, 0xff3fa4, 1.3); ar.scossa = .9; },
    "bulsene:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fa8ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("allarme", 2200);
      await ar.proiettile(ALTO(a, .8), ALTO(d, .4), { colore: 0xffffff, simbolo: "💊", dim: .4, arco: 1, dur: 450 }); EXTRA.nuvole(ar, d, 0xffffff, 1.2);
      await ar.attendi(300); await NV.raffica(ar, ALTO(d, 1.2).add(V(-.8, 0, 0)), d, { col: 0x4fa8ff, n: 5, dim: .16 }); EXTRA.officina(ar, d, 0x4fa8ff, 1); NV.finale(ar, d, 0x4fa8ff, 1.2); ar.scossa = .8; },
    "c18ora:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8d8ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("ki", 2200);
      for (let k = 0; k < 8; k++) { ar.proiettile(ALTO(a, .4).add(V(casuale(-.4, .4), casuale(0, .4), 0)), d.clone().add(V(casuale(-.4, .4), casuale(0, .5), 0)), { colore: 0xbfe6ff, dim: .3, arco: .15, dur: 220 }); await ar.attendi(70); }
      await ar.attendi(250); EXTRA.ki(ar, d, 0xbfe6ff, 1); NV.finale(ar, d, 0xbfe6ff, 1.3); ar.scossa = .9; },
    "poseludovico:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2f8fa8"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("mare", 2400);
      ar.nGetto(ALTO(a, .3), d, { colore: 0x4fb8ff, dur: 900 }); await ar.attendi(500); NV.elica(ar, d, { colori: [0x4fb8ff, 0xffffff], fo: "goccia", n: 70, dur: .9, dim: .1 });
      EXTRA.mare(ar, d, 0x4fb8ff, 1.5); NV.finale(ar, d, 0x2f8fa8, 1.3); ar.scossa = .8; },
    "aresorenzo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const d = ar.pos(1 - l); ar.schermo("rosso", 2200);
      await ar.scatto(l, { k: .9, andata: 150, ritorno: 0, ruota: .2, colore: 0xd8283a }); for (const r of [.3, 2.6, 1.4]) { ar.fendente(ALTO(d, .3), { colore: 0xffd27a, scala: 1.6, rot: r }); ar.fermo(60); await ar.attendi(160); }
      EXTRA.inferno(ar, d, 0xd8283a, .8); NV.finale(ar, d, 0xd8283a, 1.3); ar.scossa = .9; },
    "artalice:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#cfe8ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("luna", 2200); ar.luceScena(0x04060e, { intensita: .85, dur: 2200 });
      ar.px.luce.emetti(a.clone().add(V(0, 3, -1)), V(0, 0, 0), { col: 0xeaf2ff, I: 2.2, vita: 1.4, dim: 1.3, tipo: "bagliore" }); await ar.attendi(400);
      await ar.proiettile(ALTO(a, .6), ALTO(d, .3), { colore: 0xcfe8ff, dim: .3, arco: .05, dur: 160 }); ar.fermo(120); EXTRA.sogno(ar, d, 0xcfe8ff, 1); NV.finale(ar, d, 0xcfe8ff, 1.2); ar.scossa = .8; },
    "aurera:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b84aff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2200);
      EXTRA.raggiOro(ar, a, 0xf2c14e, 1); for (let i = 0; i < 12; i++) forma(ar.px, "petalo", ALTO(a, .5), d.clone().sub(a).multiplyScalar(2).add(sfera(1)), { col: scelta([0x2a8adf, 0x3adc7a, 0xb84aff]), vita: .55, dim: .3, ritardo: i * .03 });
      await ar.attendi(700); NV.finale(ar, d, 0xb84aff, 1.2); NV.giu(ar, d); ar.scossa = .7; },
    "ellobo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9aa3ad"); const d = ar.pos(1 - l); ar.schermo("luna", 2200); ar.luceScena(0x04040a, { intensita: .85, dur: 2200 });
      await ar.cloni(l, { n: 3, colore: 0x9aa3ad, dur: 500 }); for (let k = 0; k < 4; k++) { ar.fendente(ALTO(d, casuale(0, .5)), { colore: 0xffffff, scala: 1.2, rot: Math.random() * 3 }); ar.fermo(40); await ar.attendi(120); }
      EXTRA.notte(ar, d, 0x9aa3ad, 1); NV.finale(ar, d, 0x9aa3ad, 1.2); ar.scossa = .8; },
    "eltigre:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff9a1f"); const d = ar.pos(1 - l); ar.schermo("tagli", 2000);
      await ar.attendi(300); await ar.salto(l, { h: 1.6, dur: 420, giri: 0, sulBersaglio: true, colore: 0xff9a1f });
      for (const r of [.5, 2.7]) { ar.fendente(ALTO(d, .3), { colore: 0xff9a1f, scala: 1.6, rot: r }); ar.fermo(70); await ar.attendi(140); } NV.finale(ar, d, 0xff9a1f, 1.3); ar.scossa = .8; },
    "samulett:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("incanto", 2300);
      const t = a.clone().lerp(d, .5); ar.nRaggio(ALTO(a, .4), ALTO(t, .4), { colore: 0xff2e2e, dur: 1100, spessore: 1 }); ar.nRaggio(ALTO(d, .4), ALTO(t, .4), { colore: 0x3aff6a, dur: 1100, spessore: 1 });
      await ar.attendi(600); EXTRA.cerchioMagico(ar, t, 0xf2c14e, 1); await ar.attendi(500); await ar.nRaggio(ALTO(a, .4), d, { colore: 0xff2e2e, dur: 500, spessore: 1.4 }); NV.finale(ar, d, 0xf2c14e, 1.3); ar.scossa = .8; },
    "mauriziente:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7a1a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("inferno", 2300);
      ar.nFuoco(a.clone().add(V(0, -.2, 0)), { colore: 0xff7a1a, dur: 700, larg: .5 }); await ar.attendi(400);
      await ar.proiettile(ALTO(a, 1.4), d, { colore: 0xff7a1a, simbolo: "🐦‍🔥", dim: .7, arco: .8, dur: 600 }); ar.nGetto(ALTO(a, 1.2), d, { colore: 0xff9a1a, dur: 400 });
      NV.brucia(ar, d); NV.finale(ar, d, 0xff7a1a, 1.3); ar.scossa = .8; },
    "seneverr:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2f6a4a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("terremoto", 2200);
      for (let k = 0; k < 4; k++) forma(ar.px, "cubo", ALTO(a, -.3).add(V((k - 1.5) * .5, 0, .4)), d.clone().sub(a).multiplyScalar(1.3).add(V(0, 2.5, 0)), { col: 0x9aa3ad, vita: .8, dim: .35, g: 5, ritardo: k * .1 });
      await ar.attendi(900); EXTRA.cubi(ar, d, 0x9aa3ad, 1.3); NV.finale(ar, d, 0x2f6a4a, 1.2); ar.scossa = .9; },
    "diegirius:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3a3a44"); const d = ar.pos(1 - l); ar.schermo("buio", 2200); ar.luceScena(0x040406, { intensita: .85, dur: 2200 });
      EXTRA.notte(ar, ar.pos(l), 0x3a3a44, 1); await ar.scatto(l, { k: .95, andata: 140, ritorno: 200, ruota: .5, colore: 0x6a6a7a });
      for (const r of [.4, 2.5]) { ar.fendente(ALTO(d, .3), { colore: 0xffffff, scala: 1.4, rot: r }); await ar.attendi(120); } NV.finale(ar, d, 0x6a6a7a, 1.2); ar.scossa = .8; },
    "simothan:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2f8fa8"); const d = ar.pos(1 - l); ar.schermo("mare", 2400); ar.luceScena(0x020608, { intensita: .9, dur: 2400 });
      NV.elica(ar, d, { colori: [0x2f8fa8, 0x0a3a4a, 0x9ad8ff], fo: "goccia", n: 100, raggio: 1.4, alt: 3, dur: 1.1, dim: .12, giri: 4 }); await ar.attendi(700);
      EXTRA.inferno(ar, d, 0x2f8fa8, .6); EXTRA.mare(ar, d, 0x2f8fa8, 1.4); NV.finale(ar, d, 0x2f8fa8, 1.3); ar.scossa = .9; },
    "ludomodeus:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2200);
      for (const s of ["🍷", "🎲", "💰", "🍰"]) { ar.proiettile(ALTO(a, .6), d, { colore: 0xf2c14e, simbolo: s, dim: .45, arco: .6, dur: 400 }); await ar.attendi(130); }
      await ar.attendi(350); EXTRA.inferno(ar, d, 0xf2c14e, .8); NV.finale(ar, d, 0xf2c14e, 1.2); ar.scossa = .7; },
    "ritacubus:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3a6a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("luna", 2200); ar.luceScena(0x0a0206, { intensita: .85, dur: 2200 });
      await ar.vortice(l, { giri: 2, dur: 600, colore: 0xff3a6a }); for (let i = 0; i < 14; i++) forma(ar.px, "cuore", ALTO(a, .5), d.clone().sub(a).multiplyScalar(1.8).add(sfera(.8)), { col: scelta([0xff3a6a, 0x8a0a2a]), vita: .6, dim: .25, ritardo: i * .04 });
      await ar.attendi(700); EXTRA.notte(ar, d, 0xff3a6a, 1); NV.finale(ar, d, 0xff3a6a, 1.2); ar.scossa = .7; },
    "giulimaah:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff5a1a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("inferno", 2200);
      for (let k = 0; k < 5; k++) { ar.nGuscio(ALTO(a.clone().lerp(d, k / 4), .3), 0xff5a1a, .8 + k * .2, 450); ar.simboli(ALTO(a, .9), k % 2 ? "♪" : "♫", "#ff9a1a", { n: 1, dim: .35, verso: d }); await ar.attendi(150); }
      ar.nFuoco(d.clone().add(V(0, -.2, 0)), { colore: 0xff5a1a, dur: 700, larg: .5 }); NV.finale(ar, d, 0xff5a1a, 1.2); ar.scossa = .8; },
    "pipciatore:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2a8adf"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("velocita", 2100);
      await ar.proiettile(ALTO(a, -.4), ALTO(d, .2), { colore: 0xffffff, simbolo: "⚽", dim: .45, arco: 1.1, dur: 500, ruota: .4 }); ar.fermo(120);
      EXTRA.coriandoli(ar, d, 0, 1.4); NV.finale(ar, d, 0x2a8adf, 1.2); ar.scossa = .8; },
    "diegarman:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d9893b"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x140a04, { intensita: .7, dur: 2200 });
      await ar.vortice(l, { giri: 3, dur: 600, colore: 0xd9893b }); ar.nFuoco(ALTO(a, .4), { colore: 0x4fa8ff, dur: 500, larg: .3, forza: .7 });
      await ar.proiettile(ALTO(a, .8), d, { colore: 0xd9893b, simbolo: "🍸", dim: .4, arco: .9, dur: 450, ruota: .3 }); ar.nFuoco(d.clone().add(V(0, -.2, 0)), { colore: 0x4fa8ff, dur: 700, larg: .5 }); NV.finale(ar, d, 0xd9893b, 1.2); ar.scossa = .7; },
    "alessiologa:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff5a"); const d = ar.pos(1 - l); ar.schermo("verde", 2200);
      const P = ar.px; for (let i = 0; i < 60; i++) { const t = i / 60, an = t * Math.PI * 6; for (const s of [0, Math.PI]) P.luce.emetti(V(d.x + Math.cos(an + s) * .45, .1 + t * 2.4, d.z + Math.sin(an + s) * .3), V(0, .2, 0), { col: s ? 0x7dff5a : 0x38e0ff, I: 2.2, vita: .9, dim: .09, tipo: "bagliore", ritardo: t * .6 }); }
      await ar.attendi(900); EXTRA.tossico(ar, d, 0x7dff5a, 1); NV.finale(ar, d, 0x7dff5a, 1.2); ar.scossa = .7; },
    "vikyventura:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d9a84a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("polvere", 2200);
      forma(ar.px, "croce", ALTO(d, -.4), V(0, 0, 0), { col: 0xd8283a, I: 2.2, vita: 1, dim: .8 }); await ar.attendi(400);
      ar.nEsplosione(ALTO(d, -.3), 0xd9a84a, .9); NV.pioggia(ar, d, { fo: "rombo", colori: [0xf2c14e, 0xffe08a], n: 26, alt: .3 }); EXTRA.polvere(ar, d, 0xc8a878, 1.2); NV.ruba(ar, d, a); NV.finale(ar, d, 0xd9a84a, 1.2); ar.scossa = .8; },
    "tizomer:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd90f"); const d = ar.pos(1 - l); ar.schermo("allarme", 2300);
      EXTRA.stelle(ar, ar.pos(l), 0xffd90f, .6); await ar.attendi(300); ar.nGuscio(ALTO(d, .4), 0x9aff3a, 2.5, 700);
      EXTRA.tossico(ar, d, 0x9aff3a, 1.4); NV.brucia(ar, d); NV.finale(ar, d, 0x9aff3a, 1.4); ar.scossa = 1; },
    "maurilanders:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3adc7a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("fiori", 2100);
      EXTRA.stelle(ar, a, 0x3adc7a, 1); for (let k = 0; k < 4; k++) { ar.proiettile(ALTO(a, .5), d.clone().add(V(casuale(-.3, .3), casuale(0, .4), 0)), { colore: 0x3adc7a, dim: .3, arco: .4, dur: 300 }); await ar.attendi(100); }
      await ar.attendi(300); EXTRA.fumetto(ar, d, 0x3adc7a, 1); NV.finale(ar, d, 0x3adc7a, 1.2); ar.scossa = .8; },
    "vaggie:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8fc8"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("mira", 2100); ar.luceScena(0x020204, { intensita: .8, dur: 2000 });
      await ar.attendi(500); await ar.proiettile(ALTO(a, .4), ALTO(d, .3), { colore: 0xffd27a, dim: .2, arco: 0, dur: 140 }); ar.fermo(160);
      EXTRA.stelle(ar, d, 0xffd90f, 1.2); NV.finale(ar, d, 0xff8fc8, 1.3); ar.scossa = .9; },
    "giupatty:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4a8adf"); const d = ar.pos(1 - l); ar.schermo("allarme", 2100);
      for (let k = 0; k < 6; k++) { forma(ar.px, "rombo", ALTO(d, 1.6).add(V(casuale(-.6, .6), 0, 0)), V(0, -2.5, 0), { col: 0xf4ece8, vita: .8, dim: .35, g: 3, ritardo: k * .08 }); }
      forma(ar.px, "croce", ALTO(d, .3), V(0, 0, 0), { col: 0xff2e46, I: 2.2, vita: .9, dim: 1 }); await ar.attendi(700); NV.finale(ar, d, 0x4a8adf, 1.2); ar.scossa = .7; },
    "aliottina:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8fc8"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("fiori", 2100);
      for (let k = 0; k < 6; k++) { ar.proiettile(ALTO(a, .8), d.clone().add(V(casuale(-.4, .4), casuale(0, .5), 0)), { colore: 0xff8fc8, simbolo: "📚", dim: .4, arco: .8, dur: 380, ruota: .3 }); await ar.attendi(100); }
      await ar.attendi(350); EXTRA.bolle(ar, d, 0xff8fc8, 1); NV.finale(ar, d, 0xff8fc8, 1.2); ar.scossa = .7; },
    "aurobrava:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fa8ff"); const d = ar.pos(1 - l); ar.schermo("mira", 2100);
      forma(ar.px, "bolla", ALTO(d, .3), V(0, 0, 0), { col: 0xffffff, I: 2, vita: 1, dim: 1.2 }); await ar.attendi(400);
      await ar.scatto(l, { k: 1, andata: 140, ritorno: 200, ruota: .1, colore: 0x4fa8ff }); EXTRA.bolle(ar, d, 0x4fa8ff, 1.2); NV.finale(ar, d, 0x4fa8ff, 1.2); ar.scossa = .8; },
    "ludopa:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); const d = ar.pos(1 - l); ar.schermo("fiori", 2100);
      await ar.crescita(l, { scala: 1.3, dur: 400, colore: 0xffd04a }); for (let k = 0; k < 3; k++) await ar.salto(l, { h: 1.2 - k * .3, dur: 320, giri: 1, sulBersaglio: k === 2, colore: 0xffd04a });
      EXTRA.bolle(ar, d, 0xffd04a, 1.3); NV.finale(ar, d, 0xffd04a, 1.2); ar.scossa = .8; },
    "mauriba:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e2e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("velocita", 2100);
      await ar.proiettile(ALTO(a, -.4), ALTO(d, .2), { colore: 0xffffff, simbolo: "⚽", dim: .45, arco: .5, dur: 380, ruota: .5 }); ar.fermo(100);
      EXTRA.bolle(ar, d, 0xff2e2e, 1); EXTRA.coriandoli(ar, d, 0, 1); NV.finale(ar, d, 0xff2e2e, 1.2); ar.scossa = .8; },
    "lollakin:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fc3ff"); const d = ar.pos(1 - l); ar.schermo("inferno", 2300);
      await ar.scatto(l, { k: .85, andata: 150, ritorno: 0, ruota: .2, colore: 0x4fc3ff }); for (let k = 0; k < 4; k++) { ar.fendente(ALTO(d, .3), { colore: k % 2 ? 0x4fc3ff : 0xff2e2e, scala: 1.4, rot: Math.random() * 3 }); EXTRA.laser(ar, ALTO(d, .3), 0x4fc3ff, .5); await ar.attendi(140); }
      NV.brucia(ar, d); NV.finale(ar, d, 0x4fc3ff, 1.3); ar.scossa = .9; },
    "tizvader:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e2e"); const d = ar.pos(1 - l); ar.schermo("buio", 2300); ar.luceScena(0x0a0202, { intensita: .9, dur: 2300 });
      await ar.salto(1 - l, { h: .8, dur: 900, giri: 0, colore: 0xff2e2e }); EXTRA.notte(ar, d, 0xff2e2e, 1); EXTRA.laser(ar, d, 0xff2e2e, 1);
      NV.finale(ar, d, 0xff2e2e, 1.2); NV.giu(ar, d); ar.scossa = .8; },
    "simalpatine:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9b4dff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("tempesta", 2300); ar.luceScena(0x04020a, { intensita: .9, dur: 2300 });
      for (let k = 0; k < 3; k++) { ar.nFulmine(ALTO(a, .5).add(V(k % 2 ? .2 : -.2, 0, 0)), d, { colore: 0xb88aff, volte: 1, spessore: 1, rami: 4 }); await ar.attendi(220); }
      await NV.raffica(ar, d.clone().add(V(-1.5, .5, .6)), d, { col: 0xff3a3a, n: 6, dim: .14, dur: 150, pausa: 50 }); NV.finale(ar, d, 0x9b4dff, 1.3); ar.scossa = .9; },
    "samuwan:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fc3ff"); const d = ar.pos(1 - l); ar.schermo("tagli", 2200);
      await ar.salto(l, { h: 2.6, dur: 650, giri: 1, sulBersaglio: true, colore: 0x4fc3ff }); ar.fendente(ALTO(d, .3), { colore: 0x4fc3ff, scala: 2, rot: .2 }); ar.fermo(150);
      EXTRA.laser(ar, d, 0x4fc3ff, 1); NV.finale(ar, d, 0x4fc3ff, 1.3); ar.scossa = .9; },
    "alessieno:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9aff3a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("verde", 2200);
      for (let i = 0; i < 40; i++) { const t = i / 40; ar.px.luce.emetti(ALTO(a.clone().lerp(d, t), Math.sin(t * Math.PI * 4) * .3 + .3), V(0, 0, 0), { col: 0x9aff3a, I: 2, vita: .5, dim: .16, tipo: "bagliore", ritardo: t * .45 }); }
      await ar.attendi(500); EXTRA.tossico(ar, d, 0x9aff3a, 1.4); NV.brucia(ar, d); NV.finale(ar, d, 0x9aff3a, 1.2); ar.scossa = .8; },
    "diegaqua:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2a8adf"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("mare", 2300);
      for (let k = 0; k < 3; k++) { ar.nOnda(V(a.x + (d.x - a.x) * (k + 1) / 3, .05, a.z + (d.z - a.z) * (k + 1) / 3), 0x4fb8ff, 1.8, 600); await ar.attendi(170); }
      EXTRA.mare(ar, d, 0x2a8adf, 1.6); NV.finale(ar, d, 0x2a8adf, 1.3); ar.scossa = .8; },
    "pipgelo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9ad8ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("gelo", 2300);
      await ar.nGetto(ALTO(a, .4), d, { colore: 0xcfe8ff, dur: 800 }); ar._nScudo(d, 0x9ad8ff, 900); EXTRA.neve(ar, d, 0xcfe8ff, 1.4);
      await ar.attendi(400); NV.finale(ar, d, 0x9ad8ff, 1.2); NV.stordito(ar, d); ar.scossa = .8; },
    "ritacrys:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8fe8"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("incanto", 2200);
      forma(ar.px, "rombo", ALTO(a, 1.3), V(0, 0, 0), { col: 0xffffff, I: 2.4, vita: 1, dim: .6 }); await ar.attendi(400);
      for (const [k, c] of ARCOBALENO.entries()) { ar.nRaggio(ALTO(a, 1.3), d.clone().add(V((k - 2.5) * .12, .3, 0)), { colore: c, dur: 500, spessore: .5 }); }
      await ar.attendi(550); NV.finale(ar, d, 0xff8fe8, 1.3); ar.scossa = .8; },
    "aligorgona:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6f8f3a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("verde", 2200);
      const occhi = [ALTO(a, .75).add(V(-.15, 0, .3)), ALTO(a, .75).add(V(.15, 0, .3))]; await Promise.all(occhi.map(o => ar.nRaggio(o, d, { colore: 0x9aff3a, dur: 700, spessore: .6 })));
      const u = ar._u(1 - l); if (u) { u.carta.userData.materiali[1].emissive.setHex(0x8a8a8a); setTimeout(() => u.carta.userData.materiali[1].emissive.setHex(0xffffff), 1200); }
      EXTRA.cubi(ar, d, 0x9aa3ad, 1); NV.finale(ar, d, 0x6f8f3a, 1.1); NV.giu(ar, d); ar.scossa = .7; },
    "giulistrega:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9b4dff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("luna", 2200);
      EXTRA.bolle(ar, a, 0x9aff3a, 1); await ar.proiettile(ALTO(a, .6), d, { colore: 0x9aff3a, dim: .5, arco: 1.1, dur: 500 });
      EXTRA.tossico(ar, d, 0x9b4dff, 1.2); NV.brucia(ar, d); NV.finale(ar, d, 0x9b4dff, 1.2); ar.scossa = .7; },
    "samulupo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a6a4a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("luna", 2300); ar.luceScena(0x04040a, { intensita: .9, dur: 2300 });
      ar.px.luce.emetti(a.clone().add(V(0, 3, -1)), V(0, 0, 0), { col: 0xfff6d0, I: 2.4, vita: 1.6, dim: 1.4, tipo: "bagliore" }); await ar.crescita(l, { scala: 1.5, dur: 600, colore: 0x8a6a4a });
      await ar.salto(l, { h: 1.6, dur: 450, giri: 0, sulBersaglio: true, colore: 0x8a6a4a }); for (const r of [.5, 2.6]) { ar.fendente(ALTO(d, .3), { colore: 0xffffff, scala: 1.5, rot: r }); await ar.attendi(130); }
      NV.finale(ar, d, 0x8a6a4a, 1.3); ar.scossa = .9; },
    "simospirit:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#cfe8ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("buio", 2200);
      const u = ar._u(l); if (u) u.carta.userData.materiali.forEach(m => { if (m && m.opacity !== undefined) { m.transparent = true; m.opacity = .4; } });
      await ar.scatto(l, { k: 1.1, andata: 300, ritorno: 300, ruota: 0, colore: 0xcfe8ff }); if (u) u.carta.userData.materiali.forEach(m => { if (m && m.opacity !== undefined) m.opacity = 1; });
      EXTRA.sogno(ar, d, 0xcfe8ff, 1.2); NV.finale(ar, d, 0xcfe8ff, 1.1); ar.scossa = .7; },
    "piptron:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffb02e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("allarme", 2200);
      await ar.nCarica(l, { colore: 0xffd04a, dur: 700 }); await ar.nRaggio(ALTO(a, .1), d, { colore: 0xffb02e, dur: 900, spessore: 1.6 });
      NV.brucia(ar, d); EXTRA.officina(ar, d, 0xffb02e, 1); NV.finale(ar, d, 0xffb02e, 1.3); ar.scossa = .9; },
    "senetron:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#38e0ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("codice", 2200);
      const P = ar.px; for (let i = 0; i < 50; i++) forma(P, "cubo", ALTO(d, casuale(-.4, .9)).add(V(casuale(-.5, .5), 0, .2)), a.clone().sub(d).multiplyScalar(casuale(1.4, 2)), { col: scelta([0x38e0ff, 0x3aff6a]), I: 2, vita: .6, dim: .06, ritardo: Math.random() * .8 });
      await ar.attendi(900); EXTRA.glitch(ar, d, 0x38e0ff, 1.2); NV.finale(ar, d, 0x38e0ff, 1.1); NV.giu(ar, d); ar.scossa = .7; },
    "tizitron:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8ccd2"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("allarme", 2300);
      ar.missili(ALTO(a, 1), ALTO(d, .3), { n: 8, colore: 0xff7a1a }); await ar.attendi(1000); EXTRA.officina(ar, d, 0xff7a1a, 1.2); NV.finale(ar, d, 0xff7a1a, 1.4); ar.scossa = 1; },
    "vikybyte:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3fa4"); const d = ar.pos(1 - l); ar.schermo("codice", 2200);
      for (let k = 0; k < 4; k++) { await ar.teletrasporto(l, { colore: 0xff3fa4, dietro: k % 2 === 1 }); EXTRA.glitch(ar, d, 0xff3fa4, .6); ar.fendente(ALTO(d, .3), { colore: 0x38e0ff, scala: 1.2, rot: Math.random() * 3 }); await ar.attendi(90); }
      NV.finale(ar, d, 0xff3fa4, 1.2); ar.scossa = .8; },
    "giulasso:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a2a"); const d = ar.pos(1 - l); ar.schermo("tagli", 2100);
      await ar.salto(l, { h: 2, dur: 550, giri: 0, sulBersaglio: true, colore: 0x8a5a2a }); ar.fendente(ALTO(d, .3), { colore: 0x8a5a2a, scala: 2, rot: 1.2 }); ar.fermo(120);
      EXTRA.mazzo(ar, d, 0x8a5a2a, 1.3); NV.finale(ar, d, 0x8a5a2a, 1.3); ar.scossa = .9; },
    "lollocallo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("velocita", 2100);
      EXTRA.polvere(ar, a, 0xc8a878, .8); await ar.scatto(l, { k: 1, andata: 170, ritorno: 230, ruota: .2, colore: 0xf2c14e });
      NV.pioggia(ar, d, { fo: "rombo", colori: [0xf2c14e], n: 24 }); NV.ruba(ar, d, a); NV.finale(ar, d, 0xf2c14e, 1.2); ar.scossa = .8; },
    "ludasso:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2100);
      await ar.proiettile(ALTO(a, .8), ALTO(d, .3), { colore: 0xd8283a, simbolo: "🏆", dim: .5, arco: 1, dur: 500, ruota: .2 });
      EXTRA.mare(ar, d, 0xd8283a, .8); EXTRA.mazzo(ar, d, 0xd8283a, 1); NV.finale(ar, d, 0xd8283a, 1.2); ar.scossa = .7; },
    "samasso:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2100);
      forma(ar.px, "rombo", ALTO(a, 1.2), V(0, 0, 0), { col: 0xf2c14e, vita: .8, dim: .8 }); await ar.attendi(400);
      await ar.proiettile(ALTO(a, 1.2), ALTO(d, .3), { colore: 0xf2c14e, dim: .7, arco: .4, dur: 380 }); EXTRA.raggiOro(ar, d, 0xf2c14e, 1); NV.pioggia(ar, d, { fo: "rombo", colori: [0xf2c14e], n: 20 }); NV.finale(ar, d, 0xf2c14e, 1.3); ar.scossa = .8; },
    "aleghilterra:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2200);
      EXTRA.raggiOro(ar, a, 0xf2c14e, 1); NV.pioggia(ar, d, { fo: "goccia", colori: [0x9ad8ff, 0xcfe8ff], n: 40, dur: .7, dim: .08 });
      await ar.proiettile(ALTO(a, 1.3), ALTO(d, .4), { colore: 0xf2c14e, simbolo: "👑", dim: .5, arco: .6, dur: 450, ruota: .2 }); NV.finale(ar, d, 0xd8283a, 1.2); ar.scossa = .8; },
    "diegspagna:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const d = ar.pos(1 - l); ar.schermo("rosso", 2200);
      forma(ar.px, "petalo", ALTO(ar.pos(l), .4), V(0, 0, 0), { col: 0xd8283a, vita: 1, dim: 1.2 }); await ar.attendi(400);
      await ar.scatto(l, { k: 1, andata: 180, ritorno: 220, ruota: .2, colore: 0xd8283a }); EXTRA.polvere(ar, d, 0xc8a878, 1.2); EXTRA.sakura(ar, d, 0xd8283a, .8); NV.finale(ar, d, 0xd8283a, 1.3); ar.scossa = .9; },
    "ritalia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2f9a4a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2200);
      for (const [k, c] of [0x2f9a4a, 0xffffff, 0xd8283a].entries()) { ar.nRaggio(ALTO(a, .3 + k * .1), d.clone().add(V(0, .2 + k * .1, 0)), { colore: c, dur: 700, spessore: .6 }); }
      await ar.attendi(750); EXTRA.coriandoli(ar, d, 0, 1); NV.pioggia(ar, d, { fo: "cubo", colori: [0xd8c8a8, 0xb8a888], n: 18, alt: 2.5 }); NV.finale(ar, d, 0x2f9a4a, 1.2); ar.scossa = .8; },
    "samubrasil:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd90f"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("fiori", 2200);
      await ar.salto(l, { h: 1.8, dur: 500, giri: 1, sulBersaglio: false, colore: 0x3adc7a }); await ar.proiettile(ALTO(a, 1.6), ALTO(d, .2), { colore: 0xffffff, simbolo: "⚽", dim: .45, arco: .2, dur: 280, ruota: .5 });
      ar.fermo(100); EXTRA.coriandoli(ar, d, 0, 1.5); NV.finale(ar, d, 0xffd90f, 1.2); ar.scossa = .8; },
    "alicolt:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("mira", 2100);
      for (let k = 0; k < 6; k++) { ar.nEsplosione(ALTO(a, .5), 0xffd27a, .2, { fumo: false, fermo: false }); await ar.proiettile(ALTO(a, .5), d.clone().add(V(casuale(-.3, .3), casuale(0, .4), 0)), { colore: 0xffd27a, dim: .12, arco: 0, dur: 80 }); await ar.attendi(60); }
      EXTRA.polvere(ar, d, 0xc8a878, 1); NV.finale(ar, d, 0xf2c14e, 1.2); ar.scossa = .8; },
    "auroraider:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8883a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("polvere", 2100);
      await ar.proiettile(ALTO(a, .7), ALTO(d, .4), { colore: 0xe8d8b8, simbolo: "📜", dim: .45, arco: .5, dur: 400, ruota: .2 }); forma(ar.px, "runa", ALTO(d, .3), V(0, 0, 0), { col: 0xff2e46, I: 2, vita: .8, dim: 1 });
      await ar.scatto(l, { k: 1, andata: 150, ritorno: 200, ruota: .2, colore: 0xc8883a }); EXTRA.polvere(ar, d, 0xc8a878, 1.2); NV.finale(ar, d, 0xc8883a, 1.2); ar.scossa = .8; },
    "lollawless:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a2a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("polvere", 2200);
      EXTRA.polvere(ar, a, 0xc8a878, 1.2); await ar.scatto(l, { k: .9, andata: 220, ritorno: 0, ruota: .3, colore: 0x8a5a2a });
      for (let k = 0; k < 3; k++) { ar.nEsplosione(ALTO(d, .3), 0xffd27a, .4, { fumo: false, fermo: false }); await ar.attendi(110); } EXTRA.polvere(ar, d, 0xc8a878, 1.3); NV.finale(ar, d, 0x8a5a2a, 1.3); ar.scossa = .9; },
    "simarshal:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("mira", 2100);
      forma(ar.px, "stella", ALTO(a, .6), V(0, 0, 0), { col: 0xf2c14e, I: 2.4, vita: .9, dim: .8 }); await ar.attendi(400);
      await ar.proiettile(ALTO(a, .5), ALTO(d, .3), { colore: 0xffd27a, dim: .2, arco: 0, dur: 130 }); ar.fermo(130); EXTRA.polvere(ar, d, 0xc8a878, 1); NV.finale(ar, d, 0xf2c14e, 1.2); NV.giu(ar, d); ar.scossa = .8; },
    "alesshack:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9aff3a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("codice", 2200);
      EXTRA.glitch(ar, d, 0x9aff3a, 1); await ar.attendi(300); NV.ruba(ar, d, a, 0x9aff3a); EXTRA.tossico(ar, d, 0x9aff3a, .8); await ar.attendi(500); NV.finale(ar, d, 0x9aff3a, 1.1); ar.scossa = .7; },
    "maurizomb:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a6a5a"); const d = ar.pos(1 - l); ar.schermo("terremoto", 2200);
      await ar.salto(l, { h: 2.4, dur: 600, giri: 0, sulBersaglio: true, colore: 0x6a6a5a }); ar.nOnda(V(d.x, .04, d.z), 0x9aa3ad, 3.5, 800);
      EXTRA.cubi(ar, d, 0x6a6a5a, 1.5); EXTRA.tossico(ar, d, 0x6a6a5a, .6); NV.finale(ar, d, 0x9aa3ad, 1.4); ar.scossa = 1; },
    "tizianator:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7a1a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("inferno", 2200);
      await ar.nGetto(ALTO(a, .4), d, { colore: 0xff7a1a, dur: 900 }); await NV.raffica(ar, ALTO(a, .4), d, { col: 0xffd27a, n: 5, dim: .14, dur: 140, pausa: 60 });
      NV.brucia(ar, d); NV.finale(ar, d, 0xff7a1a, 1.3); ar.scossa = .9; },
    "vikydead:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a6a5a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("mira", 2200); ar.luceScena(0x040404, { intensita: .8, dur: 2200 });
      forma(ar.px, "runa", ALTO(d, .4), V(0, 0, 0), { col: 0xff2e46, I: 2.2, vita: 1, dim: .9 }); await ar.attendi(800);
      await ar.proiettile(ALTO(a, .5), ALTO(d, .4), { colore: 0xffffff, dim: .15, arco: 0, dur: 100 }); ar.fermo(170); EXTRA.tossico(ar, d, 0x9aff3a, .6); NV.finale(ar, d, 0x9aa3ad, 1.4); ar.scossa = 1; },
    "diegami:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("tempesta", 2300); ar.luceScena(0x06060a, { intensita: .9, dur: 2300 });
      for (let i = 0; i < 8; i++) { const an = i / 8 * Math.PI * 2; forma(ar.px, "bolla", ALTO(a, 1.1).add(V(Math.cos(an) * .8, Math.sin(an) * .5, 0)), V(0, 0, 0), { col: 0xf2c14e, I: 2.2, vita: 1.2, dim: .3 }); }
      await ar.attendi(400); for (let k = 0; k < 3; k++) { ar.nFulmine(d.clone().add(V(casuale(-.8, .8), 4.5, 0)), d, { colore: 0xfff0b0, volte: 1, spessore: 1.1, rami: 3 }); await ar.attendi(160); }
      EXTRA.sakura(ar, d, 0xf2c14e, .6); NV.finale(ar, d, 0xf2c14e, 1.4); ar.scossa = 1; },
    "aurokitsune:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fc3ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("luna", 2300);
      for (let k = 0; k < 9; k++) { const an = (k - 4) * .25; ar.proiettile(ALTO(a, .6).add(V(Math.sin(an) * .8, Math.cos(an) * .4, -.2)), d.clone().add(V(casuale(-.3, .3), casuale(0, .4), 0)), { colore: 0x4fc3ff, dim: .4, arco: .6, dur: 450 }); await ar.attendi(70); }
      await ar.attendi(400); EXTRA.sakura(ar, d, 0x4fc3ff, 1); ar.nFuoco(d.clone().add(V(0, -.2, 0)), { colore: 0x4fc3ff, dur: 700, larg: .5 }); NV.finale(ar, d, 0x4fc3ff, 1.3); ar.scossa = .8; },
    "maurioni:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const d = ar.pos(1 - l); ar.schermo("inferno", 2200);
      await ar.crescita(l, { scala: 1.6, dur: 550, colore: 0xd8283a }); await ar.salto(l, { h: 2, dur: 550, giri: 0, sulBersaglio: true, colore: 0xd8283a });
      ar.fendente(ALTO(d, .3), { colore: 0x3a3a44, scala: 2, rot: 1.2 }); ar.fermo(120); NV.brucia(ar, d); EXTRA.sakura(ar, d, 0xd8283a, .6); NV.finale(ar, d, 0xd8283a, 1.4); ar.scossa = 1; },
    "simotengu:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3a3a44"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("tempesta", 2200);
      for (let i = 0; i < 20; i++) forma(ar.px, "petalo", ALTO(a, casuale(.4, 1.4)).add(sfera(.4)), d.clone().sub(a).multiplyScalar(1.7).add(sfera(.8)), { col: 0x1a1a22, vita: .6, dim: .2, ritardo: i * .03 });
      await ar.salto(l, { h: 2.2, dur: 600, giri: 1, sulBersaglio: true, colore: 0x3a3a44 }); NV.ruba(ar, d, a); EXTRA.sakura(ar, d, 0x3a3a44, .8); NV.finale(ar, d, 0x6a6a7a, 1.2); ar.scossa = .8; },
    // ================= Epiche, secondo blocco (dic 2026) =================
    "lollovni:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const d = ar.pos(1 - l); ar.luceScena(0x0a0604, { intensita: .9, dur: 2200 });
      ar._nColonna(d, 0xfff0b0, { alt: 4, larg: .7, dur: 1300 }); await ar.attendi(400); EXTRA.coriandoli(ar, d, 0, 1.4); EXTRA.stelle(ar, d, 0xffd04a, 1); await ar.attendi(300); NV.finale(ar, d, 0xd8283a, 1.3); ar.scossa = .7; },
    "samufo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9b4dff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("spazio", 2200);
      for (let i = 0; i < 10; i++) forma(ar.px, scelta(["rombo", "cuore"]), ALTO(a, .6), d.clone().sub(a).multiplyScalar(2).add(sfera(1)), { col: scelta([0xffffff, 0xd8283a]), vita: .5, dim: .25, ritardo: i * .04 });
      await ar.attendi(400); await ar.teletrasporto(l, { colore: 0x9b4dff, dietro: true }); EXTRA.ufo(ar, d, 0x9b4dff, 1); NV.finale(ar, d, 0x9b4dff, 1.2); ar.scossa = .7; },
    "senebula:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b88aff"); const d = ar.pos(1 - l); ar.schermo("bianco", 300);
      NV.elica(ar, d, { colori: [0xb88aff, 0xff8fe8, 0x8fd8ff], fo: "stella", n: 60, dur: .8, dim: .12 }); await ar.attendi(600); ar._sfx(.01, .3); NV.finale(ar, d, 0xb88aff, 1.4); NV.stordito(ar, d); ar.scossa = .8; },
    "alessiastro:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("spazio", 2200);
      await NV.risucchio(ar, ALTO(a, 1.4), { col: 0xffd04a, n: 70, r: 1.4, dur: .7 }); await ar.proiettile(ALTO(a, 1.4), d, { colore: 0xffd04a, dim: 1, arco: .3, dur: 500 });
      ar.nGuscio(d, 0xffd04a, 3, 500); EXTRA.stelle(ar, d, 0xffd04a, 1.3); NV.finale(ar, d, 0xffd04a, 1.5); ar.scossa = .9; },
    "alicronos:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8a86a"); const d = ar.pos(1 - l); ar.schermo("incanto", 2300);
      forma(ar.px, "runa", ALTO(d, .4), V(0, 0, 0), { col: 0xc8a86a, I: 2.2, vita: 1.4, dim: 1.6 }); ar.fermo(500); await ar.attendi(700);
      NV.pioggia(ar, d, { fo: "cubo", colori: [0xe8d8a8], n: 40, larg: .3, alt: 2, dim: .05 }); await ar.attendi(400); NV.finale(ar, d, 0xc8a86a, 1.2); NV.stordito(ar, d); ar.scossa = .6; },
    "maurizap:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9aff3a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("terremoto", 2100);
      for (let k = 0; k < 4; k++) { ar.nGuscio(ALTO(a.clone().lerp(d, k / 3), .4), 0x9aff3a, .9 + k * .2, 400); await ar.attendi(140); }
      EXTRA.tossico(ar, d, 0x9aff3a, 1); NV.brucia(ar, d); NV.finale(ar, d, 0x9aff3a, 1.2); ar.scossa = .9; },
    "diegigante:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8fc8"); const d = ar.pos(1 - l); ar.schermo("fiori", 2100);
      await ar.scatto(l, { k: .7, andata: 200, ritorno: 0, ruota: 1.2, colore: 0xff8fc8 }); await ar.salto(l, { h: 1.2, dur: 400, giri: 2, sulBersaglio: true, colore: 0xff8fc8 });
      EXTRA.fumetto(ar, d, 0xff8fc8, 1); EXTRA.stelle(ar, d, 0xffd04a, 1); NV.finale(ar, d, 0xff8fc8, 1.2); ar.scossa = .8; },
    "samufi:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fa8ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("codice", 2100);
      for (let k = 0; k < 3; k++) { forma(ar.px, "runa", ALTO(d, 1.3), V(0, 0, 0), { col: 0x4fa8ff, I: 2, vita: .4, dim: .4 + k * .3, ritardo: k * .1 }); }
      await ar.attendi(400); forma(ar.px, "croce", ALTO(d, 1.3), V(0, 0, 0), { col: 0xff2e46, I: 2.2, vita: .8, dim: .6 }); EXTRA.glitch(ar, d, 0x4fa8ff, 1); NV.ruba(ar, d, a, 0x4fa8ff); NV.finale(ar, d, 0x4fa8ff, 1.1); ar.scossa = .6; },
    "mauzzurro:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2a8adf"); const d = ar.pos(1 - l); ar.schermo("mare", 2200);
      NV.elica(ar, d, { colori: [0x2a8adf, 0x9ad8ff, 0xffffff], fo: "goccia", n: 80, dur: 1, dim: .1 }); ar.nOnda(V(d.x, .04, d.z), 0x2a8adf, 3, 900); await ar.attendi(700);
      EXTRA.mare(ar, d, 0x2a8adf, 1.3); NV.finale(ar, d, 0x2a8adf, 1.2); NV.stordito(ar, d); ar.scossa = .8; },
    "giulilla:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b88aff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("luna", 2200);
      ar.px.luce.emetti(d.clone().add(V(0, 3, -1)), V(0, 0, 0), { col: 0xd8c8ff, I: 2.2, vita: 1.6, dim: 1.3, tipo: "bagliore" }); NV.elica(ar, d, { colori: [0xb88aff, 0xd8c8ff], fo: "petalo", n: 60, dur: 1, dim: .1 });
      await ar.attendi(800); NV.finale(ar, d, 0xb88aff, 1.2); NV.stordito(ar, d); ar.scossa = .6; },
    "simoborg:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a0a2a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("luna", 2200); ar.luceScena(0x0a0204, { intensita: .9, dur: 2200 });
      const luna = d.clone().add(V(0, 3, -1)); ar.px.luce.emetti(luna, V(0, 0, 0), { col: 0xff2e46, I: 2.4, vita: 1.6, dim: 1.4, tipo: "bagliore" }); await ar.attendi(500);
      await ar.nRaggio(luna, d, { colore: 0xd8283a, dur: 700, spessore: 1.3 }); EXTRA.mare(ar, d, 0x8a0a2a, .8); NV.finale(ar, d, 0x8a0a2a, 1.3); ar.scossa = .8; },
    "vikfuchsia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3aa8"); const d = ar.pos(1 - l); ar.schermo("fiori", 2200); ar.luceScena(0x1a0610, { intensita: .7, dur: 2200 });
      NV.elica(ar, d, { colori: [0xff3aa8, 0xff8fc8, 0xffd04a], fo: "petalo", n: 80, raggio: 1.2, dur: 1, dim: .14 }); await ar.attendi(700); EXTRA.sakura(ar, d, 0xff3aa8, 1.2); NV.finale(ar, d, 0xff3aa8, 1.3); ar.scossa = .7; },
    "bonaparte:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const d = ar.pos(1 - l); ar.schermo("dorato", 2200);
      await ar.salto(l, { h: 1.6, dur: 450, giri: 0, sulBersaglio: false, colore: 0xffffff }); await ar.scatto(l, { k: 1, andata: 160, ritorno: 220, ruota: .3, colore: 0xd8283a });
      EXTRA.raggiOro(ar, d, 0xf2c14e, 1.2); EXTRA.vernice(ar, d, 0xd8283a, .8); NV.finale(ar, d, 0xd8283a, 1.3); ar.scossa = .9; },
    "lollante:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8fa8c8"); const d = ar.pos(1 - l); ar.schermo("gelo", 2300);
      for (let i = 0; i < 16; i++) ar.px.fumo.emetti(V(d.x + casuale(-1.5, 1.5), .2, d.z + casuale(-.6, .6)), V(casuale(-.3, .3), .2, 0), { col: 0xe8eef8, vita: 1.6, dim: .7, tipo: "fumo", cresce: 2, ritardo: i * .03 });
      await ar.attendi(700); await ar.nFulmine(ALTO(d, 3.5), d, { colore: 0xcfe8ff, volte: 1, spessore: .9, rami: 2 }); NV.finale(ar, d, 0x8fa8c8, 1.2); NV.stordito(ar, d); ar.scossa = .7; },
    "seneberta:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2a4adf"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("rosso", 2200);
      for (const [k, c] of [0x2a4adf, 0xffffff, 0xd8283a].entries()) ar.nRaggio(ALTO(a, .3 + k * .12), d.clone().add(V(0, .3 + k * .12, 0)), { colore: c, dur: 600, spessore: .5 });
      await ar.attendi(650); await NV.raffica(ar, ALTO(a, .5), d, { col: 0xffd27a, n: 5, dim: .14, dur: 140, pausa: 60 }); NV.brucia(ar, d); EXTRA.polvere(ar, d, 0x8a8a8a, 1); NV.finale(ar, d, 0xd8283a, 1.2); ar.scossa = .8; },
    "pipsgothic:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a6a4a"); const d = ar.pos(1 - l); ar.schermo("polvere", 2100);
      await ar.scatto(l, { k: .9, andata: 160, ritorno: 0, ruota: .1, colore: 0x8a6a4a }); for (let k = 0; k < 3; k++) { forma(ar.px, "su", ALTO(d, .2).add(V((k - 1) * .2, 0, .3)), V(0, 1.5, 0), { col: 0xc8ccd2, I: 1.8, vita: .5, dim: .4 }); }
      ar.fermo(80); EXTRA.foglie(ar, d, 0xd8a84a, 1.2); NV.finale(ar, d, 0x8a6a4a, 1.2); ar.scossa = .8; },
    "vikysciabola:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8ccd2"); const d = ar.pos(1 - l); ar.schermo("tagli", 2100);
      await ar.salto(l, { h: 1.4, dur: 420, giri: 1, sulBersaglio: true, colore: 0xc8ccd2 }); for (let k = 0; k < 6; k++) { ar.fendente(ALTO(d, .3), { colore: 0xffffff, scala: 1.2, rot: k * 1.05, dur: 200 }); ar.fermo(30); await ar.attendi(80); }
      EXTRA.mare(ar, d, 0x4fb8ff, .7); NV.finale(ar, d, 0xc8ccd2, 1.2); ar.scossa = .8; },
    "ritimone:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a2a"); const d = ar.pos(1 - l); ar.schermo("mare", 2200);
      forma(ar.px, "runa", ALTO(ar.pos(l), .4), V(0, 0, 0), { col: 0xc8883a, vita: 1, dim: 1 }); NV.elica(ar, d, { colori: [0x4fb8ff, 0xffffff], fo: "goccia", n: 70, dur: 1, dim: .1 });
      await ar.nFulmine(ALTO(d, 4), d, { colore: 0x9ad8ff, volte: 1, spessore: 1, rami: 2 }); EXTRA.mare(ar, d, 0x4fb8ff, 1.2); NV.finale(ar, d, 0x8a5a2a, 1.2); NV.stordito(ar, d); ar.scossa = .8; },
    "aurorum:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8883a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("inferno", 2200);
      await ar.proiettile(ALTO(a, .7), ALTO(d, .3), { colore: 0xc8883a, simbolo: "🍾", dim: .45, arco: 1, dur: 520, ruota: .3 });
      ar.nEsplosione(d, 0xff7a1a, 1.4); NV.brucia(ar, d); EXTRA.mare(ar, d, 0xc8883a, .6); await ar.attendi(300); NV.finale(ar, d, 0xff7a1a, 1.2); ar.scossa = 1; },
    "tiziancora:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a6e78"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("mare", 2200);
      await ar.proiettile(ALTO(a, 1.2), ALTO(d, .2), { colore: 0x6a6e78, simbolo: "⚓", dim: .7, arco: 1.4, dur: 600, ruota: .2 }); ar.fermo(140);
      ar.nOnda(V(d.x, .04, d.z), 0x4fb8ff, 3, 800); EXTRA.mare(ar, d, 0x4fb8ff, 1.4); NV.finale(ar, d, 0x6a6e78, 1.4); ar.scossa = 1; },
    "ludorco:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6f8f3a"); const d = ar.pos(1 - l); ar.schermo("terremoto", 2200);
      await ar.crescita(l, { scala: 1.8, dur: 650, colore: 0x6f8f3a }); await ar.salto(l, { h: 2, dur: 550, giri: 0, sulBersaglio: true, colore: 0x6f8f3a });
      EXTRA.foglie(ar, d, 0x6f8f3a, 1.3); EXTRA.cubi(ar, d, 0x8a6a4a, 1); NV.finale(ar, d, 0x6f8f3a, 1.4); ar.scossa = 1; },
    "bellambrita:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x0e0a04, { intensita: .7, dur: 2100 });
      ar._nColonna(a, 0xffd04a, { alt: 3, larg: .6, dur: 900 }); for (let i = 0; i < 12; i++) forma(ar.px, "stella", ALTO(a, 1), d.clone().sub(a).multiplyScalar(1.6).add(sfera(.8)), { col: 0xffe08a, I: 2, vita: .7, dim: .2, ritardo: i * .04 });
      await ar.attendi(900); NV.finale(ar, d, 0xffd04a, 1.1); NV.stordito(ar, d); ar.scossa = .6; },
    "aurofatua:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fc3ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("buio", 2200); ar.luceScena(0x02040a, { intensita: .9, dur: 2200 });
      for (let k = 0; k < 5; k++) { ar.proiettile(ALTO(a, .6).add(sfera(.4)), d.clone().add(V(casuale(-.4, .4), casuale(0, .5), 0)), { colore: 0x4fc3ff, dim: .4, arco: casuale(.3, 1), dur: 600 }); await ar.attendi(130); }
      await ar.attendi(450); ar.nFuoco(d.clone().add(V(0, -.2, 0)), { colore: 0x4fc3ff, dur: 800, larg: .5 }); NV.finale(ar, d, 0x4fc3ff, 1.2); ar.scossa = .7; },
    "colalice:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2f8fa8"); const d = ar.pos(1 - l); ar.schermo("mare", 2200);
      ar._nColonna(d, 0x4fb8ff, { alt: 4, larg: .9, dur: 1200 }); NV.elica(ar, d, { colori: [0x4fb8ff, 0xffffff], fo: "bolla", n: 50, dur: 1, dim: .12 });
      await ar.attendi(800); EXTRA.mare(ar, d, 0x2f8fa8, 1.4); NV.finale(ar, d, 0x2f8fa8, 1.3); ar.scossa = .8; },
    "ludosveglia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); const d = ar.pos(1 - l); ar.schermo("allarme", 2100);
      ar.simboli(ALTO(d, 1.2), "⏰", "#ffd04a", { n: 1, dim: .6 }); for (let k = 0; k < 6; k++) { ar.nGuscio(ALTO(d, .5), 0xffd04a, .8 + k * .25, 300); ar.scossa = .3; await ar.attendi(120); }
      EXTRA.sogno(ar, d, 0xffd04a, 1); NV.finale(ar, d, 0xffd04a, 1.2); ar.scossa = .8; },
    "cuscinrita:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8fc8"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("fiori", 2100);
      for (let k = 0; k < 5; k++) { ar.proiettile(ALTO(a, .5), d.clone().add(V(casuale(-.3, .3), casuale(0, .4), 0)), { colore: scelta([0xffffff, 0xff8fc8, 0x9ad8ff]), dim: .5, arco: .8, dur: 380 }); await ar.attendi(110); }
      await ar.attendi(350); for (let i = 0; i < 30; i++) forma(ar.px, "petalo", ALTO(d, .4), sfera(casuale(1, 2.5)).add(V(0, 1, 0)), { col: 0xffffff, vita: 1.4, dim: .1, g: .8, att: 1.2 });
      NV.finale(ar, d, 0xff8fc8, 1.1); NV.stordito(ar, d); ar.scossa = .6; },
    "senefebbre:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff5a1a"); const d = ar.pos(1 - l); ar.schermo("calore", 2300);
      const torna = await ar.zoom(1 - l, { quanto: .25, dur: 400 }); NV.elica(ar, d, { colori: [0xff5a1a, 0xffd04a], n: 70, dur: .9 }); await ar.attendi(500); await torna();
      NV.brucia(ar, d); NV.finale(ar, d, 0xff5a1a, 1.2); ar.scossa = .8; },
    "pipsonnambulo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b8a8ff"); const d = ar.pos(1 - l); ar.schermo("luna", 2200);
      ar.simboli(ALTO(ar.pos(l), 1), "💤", "#ffffff", { n: 3, dim: .4 }); await ar.scatto(l, { k: 1, andata: 700, ritorno: 400, ruota: 0, colore: 0xb8a8ff });
      EXTRA.sogno(ar, d, 0xb8a8ff, 1.2); NV.finale(ar, d, 0xb8a8ff, 1.2); ar.scossa = .7; },
    "valchirita:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#cfe8ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2200);
      NV.elica(ar, a, { colori: [0xffffff, 0xcfe8ff], fo: "petalo", n: 40, dur: .6, dim: .16 }); await ar.salto(l, { h: 2.8, dur: 650, giri: 0, sulBersaglio: true, colore: 0xcfe8ff });
      ar.fendente(ALTO(d, .3), { colore: 0xfff0b0, scala: 1.8 }); EXTRA.neve(ar, d, 0xcfe8ff, 1); NV.finale(ar, d, 0xcfe8ff, 1.3); ar.scossa = .9; },
    "baldovico:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#fff0b0"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2200);
      ar._nColonna(a, 0xfff0b0, { alt: 3.5, larg: .6, dur: 800 }); await ar.attendi(400); await ar.nRaggio(ALTO(a, .5), d, { colore: 0xfff0b0, dur: 700, spessore: 1.4 });
      EXTRA.raggiOro(ar, d, 0xf2c14e, 1); NV.finale(ar, d, 0xfff0b0, 1.2); NV.stordito(ar, d); ar.scossa = .7; },
    "surtalice:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3a1a"); const d = ar.pos(1 - l); ar.schermo("inferno", 2300); ar.luceScena(0x1a0400, { intensita: .9, dur: 2300 });
      await ar.crescita(l, { scala: 1.6, dur: 550, colore: 0xff3a1a }); await ar.salto(l, { h: 2.4, dur: 600, giri: 0, sulBersaglio: true, colore: 0xff3a1a });
      ar.fendente(ALTO(d, .3), { colore: 0xff7a1a, scala: 2, rot: 1.2 }); for (let i = 0; i < 4; i++) ar.nFuoco(d.clone().add(V((i - 1.5) * .6, -.3, 0)), { colore: 0xff4a1a, dur: 800, larg: .3, forza: .8 });
      NV.finale(ar, d, 0xff3a1a, 1.4); ar.scossa = 1; },
    "samuymir:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#cfe8ff"); const d = ar.pos(1 - l); ar.schermo("gelo", 2300);
      await NV.pioggia(ar, d, { fo: "cubo", colori: [0xffffff, 0xcfe8ff, 0x9ad8ff], n: 50, larg: 1.3, alt: 3.5, dur: .9, dim: .2 });
      EXTRA.neve(ar, d, 0xffffff, 1.5); ar.nOnda(V(d.x, .04, d.z), 0xcfe8ff, 3, 800); NV.finale(ar, d, 0xcfe8ff, 1.4); ar.scossa = 1; },
    "pipsfighter:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fa8ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("ki", 2200);
      await ar.nCarica(l, { colore: 0x4fa8ff, dur: 600 }); await ar.proiettile(ALTO(a, .3), ALTO(d, .3), { colore: 0x4fa8ff, dim: .9, arco: 0, dur: 450 });
      EXTRA.pixel(ar, d, 0x4fa8ff, 1); NV.finale(ar, d, 0x4fa8ff, 1.3); ar.scossa = .9; },
    "simonstro:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff5a"); const d = ar.pos(1 - l); ar.schermo("terremoto", 2300);
      await ar.crescita(l, { scala: 2, dur: 700, colore: 0x7dff5a }); await ar.salto(l, { h: 2, dur: 550, giri: 0, sulBersaglio: true, colore: 0x7dff5a });
      EXTRA.pixel(ar, d, 0x7dff5a, 1.5); NV.pioggia(ar, d, { fo: "cubo", colori: [0x6a6e78, 0xffd04a, 0x3fd8ff], n: 30, alt: .2, dim: .14 }); NV.finale(ar, d, 0x7dff5a, 1.4); ar.scossa = 1; },
    "seneturbo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3fa4"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("velocita", 2100);
      EXTRA.gomme(ar, a, 0xff3fa4, 1); await ar.scatto(l, { k: 1, andata: 100, ritorno: 200, ruota: .2, colore: 0xff3fa4 }); EXTRA.pixel(ar, d, 0xff3fa4, 1); EXTRA.gomme(ar, d, 0xff3fa4, 1); NV.finale(ar, d, 0xff3fa4, 1.2); ar.scossa = .8; },
    "aliglitch:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2a4adf"); const d = ar.pos(1 - l); ar.schermo("codice", 2200);
      for (let k = 0; k < 4; k++) { EXTRA.glitch(ar, d, 0x2a4adf, .8); await ar.attendi(120); } ar.luceScena(0x0a2aaf, { intensita: .8, dur: 600 }); await ar.attendi(400); NV.finale(ar, d, 0x2a4adf, 1.2); ar.scossa = .7; },
    "alessabella:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3a6a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("fiori", 2100);
      for (let i = 0; i < 14; i++) forma(ar.px, "cuore", ALTO(a, .6), d.clone().sub(a).multiplyScalar(1.8).add(sfera(.7)), { col: 0xff3a6a, vita: .6, dim: .25, ritardo: i * .04 });
      await ar.attendi(800); forma(ar.px, "croce", ALTO(d, .5), V(0, 0, 0), { col: 0xff3a6a, I: 2, vita: .6, dim: .7 }); NV.finale(ar, d, 0xff3a6a, 1.1); NV.stordito(ar, d); ar.scossa = .6; },
    "giulanzona:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3a3a44"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("incanto", 2100);
      for (let k = 0; k < 5; k++) { ar.proiettile(ALTO(a, .8), d.clone().add(V(casuale(-.3, .3), casuale(0, .4), 0)), { colore: 0x3a3a44, simbolo: "📖", dim: .4, arco: .7, dur: 380, ruota: .3 }); await ar.attendi(110); }
      await ar.attendi(350); EXTRA.mazzo(ar, d, 0x3a3a44, .8); NV.finale(ar, d, 0x8a8aa0, 1.2); ar.scossa = .7; },
    "spaventaurora:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const d = ar.pos(1 - l); ar.schermo("tagli", 2100);
      await ar.scatto(l, { k: .9, andata: 160, ritorno: 0, ruota: .3, colore: 0xd8283a }); for (let k = 0; k < 5; k++) { ar.fendente(ALTO(d, casuale(0, .5)), { colore: 0xffffff, scala: 1.3, rot: Math.random() * 3 }); await ar.attendi(100); }
      EXTRA.coriandoli(ar, d, 0, 1); NV.finale(ar, d, 0xd8283a, 1.2); ar.scossa = .8; },
    "simontalone:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); const d = ar.pos(1 - l); ar.schermo("dorato", 2100);
      await NV.pioggia(ar, d, { fo: "rombo", colori: [0xf2c14e, 0xffe08a], n: 60, dur: .9, dim: .16 }); EXTRA.raggiOro(ar, d, 0xf2c14e, 1); NV.finale(ar, d, 0xf2c14e, 1.2); ar.scossa = .8; },
    "discopips:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff5a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("spazio", 2200);
      for (let k = 0; k < 6; k++) { ar.proiettile(ALTO(a, 1.4).add(V(casuale(-.6, .6), 0, 0)), d.clone().add(V(casuale(-.4, .4), casuale(0, .4), 0)), { colore: 0xc8ccd2, dim: .45, arco: .3, dur: 420, ruota: .6 }); await ar.attendi(90); }
      await ar.attendi(400); EXTRA.ufo(ar, d, 0x7dff5a, 1); NV.finale(ar, d, 0x7dff5a, 1.2); ar.scossa = .8; },
    "alessiatomica:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#38e0ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("allarme", 2200);
      for (let k = 0; k < 3; k++) { const an = k * Math.PI / 3; for (let i = 0; i < 20; i++) { const t = i / 20 * Math.PI * 2; ar.px.luce.emetti(ALTO(a, 1.2).add(V(Math.cos(t) * .6 * Math.cos(an), Math.sin(t) * .3, Math.cos(t) * .6 * Math.sin(an))), V(0, 0, 0), { col: 0x38e0ff, I: 2, vita: .9, dim: .07, tipo: "bagliore" }); } }
      await ar.attendi(500); await ar.proiettile(ALTO(a, 1.2), d, { colore: 0x38e0ff, dim: .6, arco: .3, dur: 400 }); ar.nGuscio(d, 0x38e0ff, 2.5, 500); NV.finale(ar, d, 0x38e0ff, 1.4); NV.stordito(ar, d); ar.scossa = .9; },
    "ritarazzo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7a1a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("spazio", 2100);
      for (let i = 0; i < 20; i++) ar.px.luce.emetti(ALTO(a, -.4), V(casuale(-.3, .3), -2, 0), { col: 0xff7a1a, I: 2.4, vita: .5, dim: .2, tipo: "fiamma", ritardo: i * .02 });
      await ar.salto(l, { h: 2.6, dur: 650, giri: 0, sulBersaglio: true, colore: 0xff7a1a }); EXTRA.ufo(ar, d, 0x7dff5a, .6); NV.finale(ar, d, 0xff7a1a, 1.3); ar.scossa = .9; },
    "lolloblob:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3a6a"); const d = ar.pos(1 - l); ar.schermo("rosso", 2200);
      await ar.crescita(l, { scala: 1.7, dur: 600, colore: 0xff3a6a }); await ar.scatto(l, { k: .9, andata: 300, ritorno: 300, ruota: 0, colore: 0xff3a6a });
      for (let i = 0; i < 24; i++) forma(ar.px, "goccia", ALTO(d, .3), sfera(casuale(1.5, 3)).add(V(0, 1.5, 0)), { col: 0xff3a6a, vita: .9, dim: .14, g: 6 }); NV.finale(ar, d, 0xff3a6a, 1.3); ar.scossa = .8; },
    "diegorenna:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a2a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x060a14, { intensita: .8, dur: 2200 });
      for (let i = 0; i < 40; i++) { const t = i / 40; ar.px.luce.emetti(ALTO(a.clone().lerp(d, t), .5 + Math.sin(t * Math.PI) * 1.4), V(0, 0, 0), { col: 0xfff0b0, I: 2, vita: .7, dim: .1, tipo: "bagliore", ritardo: t * .4 }); }
      await ar.salto(l, { h: 1.8, dur: 600, giri: 0, sulBersaglio: true, colore: 0xd8283a }); EXTRA.neve(ar, d, 0xffffff, 1.2); NV.finale(ar, d, 0xd8283a, 1.2); ar.scossa = .8; },
    "giulifana:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a4a2a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x060410, { intensita: .8, dur: 2200 });
      await ar.salto(l, { h: 2, dur: 600, giri: 0, sulBersaglio: false, colore: 0x6a4a2a }); NV.pioggia(ar, d, { fo: "cubo", colori: [0x1a1a1a, 0xd8283a, 0xf2c14e], n: 30, dim: .16 });
      await ar.attendi(700); EXTRA.neve(ar, d, 0xffffff, 1); NV.finale(ar, d, 0x6a4a2a, 1.2); ar.scossa = .7; },
    "schiaccialudo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2200);
      await ar.cloni(l, { n: 4, colore: 0xd8283a, dur: 500 }); await NV.raffica(ar, ALTO(a, .5), d, { col: 0xf2c14e, n: 6, dim: .14, dur: 160, pausa: 60 });
      EXTRA.neve(ar, d, 0xffffff, .8); NV.finale(ar, d, 0xd8283a, 1.2); ar.scossa = .8; },
    "aurocometa:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#fff0b0"); const d = ar.pos(1 - l); ar.luceScena(0x04060e, { intensita: .9, dur: 2200 });
      await ar.proiettile(d.clone().add(V(-3, 4, -1)), ALTO(d, .3), { colore: 0xfff0b0, dim: .9, arco: 0, dur: 650 }); EXTRA.stelle(ar, d, 0xfff0b0, 1.3); EXTRA.neve(ar, d, 0xffffff, 1); NV.finale(ar, d, 0xfff0b0, 1.4); ar.scossa = .9; },
    "pippoopy:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd90f"); const d = ar.pos(1 - l); ar.schermo("fiori", 2100);
      ar.simboli(ALTO(d, 1), "🎉", "#ffd90f", { n: 2, dim: .5 }); EXTRA.coriandoli(ar, d, 0, 1.6); await ar.attendi(400); EXTRA.portale(ar, d, 0x97ce4c, .8); NV.finale(ar, d, 0xffd90f, 1.2); ar.scossa = .7; },
    "seneseeks:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fa8ff"); const d = ar.pos(1 - l); ar.schermo("fiori", 2100);
      await ar.cloni(l, { n: 3, colore: 0x4fa8ff, dur: 500 }); await ar.scatto(l, { k: 1, andata: 160, ritorno: 220, ruota: .1, colore: 0x4fa8ff });
      forma(ar.px, "stella", ALTO(d, .9), V(0, 1, 0), { col: 0xffd04a, I: 2.2, vita: .8, dim: .5 }); EXTRA.bolle(ar, d, 0x4fa8ff, 1); NV.finale(ar, d, 0x4fa8ff, 1.2); ar.scossa = .7; },
    "alice9000:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#38e0ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("codice", 2200);
      forma(ar.px, "runa", ALTO(d, .3), V(0, 0, 0), { col: 0x38e0ff, I: 2.2, vita: 1, dim: 1 }); await ar.attendi(400);
      await Promise.all([ALTO(a, .75).add(V(-.15, 0, .3)), ALTO(a, .75).add(V(.15, 0, .3))].map(o => ar.nRaggio(o, d, { colore: 0x38e0ff, dur: 700, spessore: .6 }))); EXTRA.glitch(ar, d, 0x38e0ff, 1); NV.finale(ar, d, 0x38e0ff, 1.2); ar.scossa = .8; },
    "vikyvoid:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a2aff"); const d = ar.pos(1 - l); ar.schermo("spazio", 2300); ar.luceScena(0x020006, { intensita: .95, dur: 2300 });
      ar.px.fumo.emetti(ALTO(d, .3), V(0, 0, 0), { col: 0x000000, vita: 1.5, dim: 1.4, tipo: "fumo", cresce: .3 }); await NV.risucchio(ar, ALTO(d, .3), { col: 0xb88aff, n: 90, r: 2.4, dur: 1 });
      ar.nGuscio(ALTO(d, .3), 0xffffff, 3, 450); NV.finale(ar, d, 0x6a2aff, 1.5); ar.scossa = .9; },
    "ludolandese:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3adc7a"); const d = ar.pos(1 - l); ar.schermo("buio", 2300); ar.luceScena(0x020a06, { intensita: .9, dur: 2300 });
      for (let i = 0; i < 14; i++) ar.px.fumo.emetti(d.clone().add(V(casuale(-1.5, 1.5), casuale(.2, 1.5), -.8)), V(.3, 0, 0), { col: 0x0a2a1a, vita: 1.6, dim: .8, tipo: "fumo", cresce: 1.6, ritardo: i * .03 });
      ar.nFuoco(ALTO(ar.pos(l), 0), { colore: 0x3adc7a, dur: 700, larg: .4 }); await ar.attendi(700); EXTRA.mare(ar, d, 0x3adc7a, 1); NV.finale(ar, d, 0x3adc7a, 1.3); ar.scossa = .8; },
    "auraren:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3adc7a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("codice", 2100);
      forma(ar.px, "runa", ALTO(a, .5), V(0, 0, 0), { col: 0x3adc7a, I: 2, vita: 1, dim: 1 }); await ar.attendi(400); await ar.nRaggio(ALTO(a, .5), d, { colore: 0x3adc7a, dur: 600, spessore: .9 });
      EXTRA.pixel(ar, d, 0x3adc7a, 1); EXTRA.bolle(ar, d, 0xcff0ff, .8); NV.finale(ar, d, 0x3adc7a, 1.2); ar.scossa = .7; },
    "alessandy:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8883a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("mare", 2100);
      await ar.proiettile(ALTO(a, .7), ALTO(d, .3), { colore: 0x9aff3a, simbolo: "🧪", dim: .4, arco: 1, dur: 480, ruota: .3 }); EXTRA.bolle(ar, d, 0xcff0ff, 1.4); EXTRA.tossico(ar, d, 0x9aff3a, .6);
      await ar.scatto(l, { k: .9, andata: 160, ritorno: 220, ruota: .3, colore: 0xc8883a }); NV.finale(ar, d, 0xc8883a, 1.2); ar.scossa = .8; },
    "diegobass:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4a8adf"); const d = ar.pos(1 - l); ar.schermo("mira", 2100);
      forma(ar.px, "bolla", ALTO(d, .4), V(0, 0, 0), { col: 0xffffff, I: 2, vita: 1, dim: 1.1 }); await ar.attendi(600);
      for (let k = 0; k < 3; k++) { forma(ar.px, "giu", ALTO(d, 1.4), V(0, -1.5, 0), { col: 0xff2e46, I: 2, vita: .6, dim: .4, ritardo: k * .1 }); } EXTRA.bolle(ar, d, 0xcff0ff, 1); await ar.attendi(400); NV.finale(ar, d, 0x4a8adf, 1.1); NV.stordito(ar, d); ar.scossa = .6; },
    "sambrandon:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3adc7a"); const d = ar.pos(1 - l); ar.schermo("tagli", 2100);
      await ar.scatto(l, { k: .9, andata: 160, ritorno: 0, ruota: .2, colore: 0x3adc7a }); for (const r of [.4, 2.6]) { ar.fendente(ALTO(d, .3), { colore: 0x3adc7a, scala: 1.7, rot: r }); ar.fermo(70); await ar.attendi(180); }
      EXTRA.glitter(ar, d, 0x3adc7a, 1); NV.finale(ar, d, 0x3adc7a, 1.2); ar.scossa = .8; },
    "simsky:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fa8ff"); const d = ar.pos(1 - l); ar.schermo("gelo", 2100);
      await ar.scatto(l, { k: 1, andata: 160, ritorno: 0, ruota: .2, colore: 0x4fa8ff }); ar.fendente(ALTO(d, .3), { colore: 0xcfe8ff, scala: 2, rot: .3 }); ar.fermo(120);
      EXTRA.neve(ar, d, 0xcfe8ff, 1.2); EXTRA.glitter(ar, d, 0x4fa8ff, .6); NV.finale(ar, d, 0x4fa8ff, 1.2); ar.scossa = .8; },
    "vikbloom:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7a1a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("inferno", 2200);
      EXTRA.glitter(ar, a, 0xffd04a, 1); await ar.nGetto(ALTO(a, .5), d, { colore: 0xff7a1a, dur: 900 }); ar.simboli(ALTO(d, 1.2), "🐉", "#ff7a1a", { n: 1, dim: .7 });
      NV.finale(ar, d, 0xff7a1a, 1.4); ar.scossa = .9; },
    "maurix:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9aa3ad"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("terremoto", 2100);
      for (let k = 0; k < 3; k++) ar.linea(ALTO(a, .4 + k * .2), ALTO(d, .2 + k * .2), 0xc8ccd2, { dur: 900, spessore: .03, onde: 1 });
      await ar.attendi(500); await ar.salto(1 - l, { h: .8, dur: 500, giri: 0, colore: 0x9aa3ad }); NV.finale(ar, d, 0x9aa3ad, 1.2); NV.stordito(ar, d); ar.scossa = .8; },
    "simoyd:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3adc7a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2300);
      NV.elica(ar, a, { colori: [0x3adc7a, 0xfff0b0], n: 60, dur: .7 }); await ar.nCarica(l, { colore: 0x3adc7a, dur: 500 });
      await ar.nRaggio(ALTO(a, .3), d, { colore: 0x3adc7a, dur: 900, spessore: 1.8 }); ar.simboli(ALTO(d, 1.2), "🐉", "#3adc7a", { n: 1, dim: .7 }); NV.finale(ar, d, 0x3adc7a, 1.4); ar.scossa = .9; },
    "samwu:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8a84a"); const d = ar.pos(1 - l); ar.schermo("fiori", 2100);
      await ar.vortice(l, { giri: 3, dur: 600, colore: 0xd8a84a }); await ar.scatto(l, { k: 1, andata: 150, ritorno: 220, ruota: 0, colore: 0xd8a84a });
      EXTRA.foglie(ar, d, 0xd8a84a, 1); NV.finale(ar, d, 0xd8a84a, 1.1); NV.stordito(ar, d); ar.scossa = .7; },
    "pipthor:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9b4dff"); const d = ar.pos(1 - l); ar.schermo("verde", 2200);
      NV.elica(ar, d, { colori: [0x9b4dff, 0x3adc7a], n: 120, raggio: 1, alt: 2.4, dur: 1.1, giri: 5, dim: .1 }); await ar.attendi(900);
      ar.fendente(ALTO(d, .3), { colore: 0x9b4dff, scala: 1.6 }); NV.finale(ar, d, 0x9b4dff, 1.3); ar.scossa = .8; },
    "ritaxal:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8fc8"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("allarme", 2100);
      forma(ar.px, "runa", ALTO(d, .3), V(0, 0, 0), { col: 0xff8fc8, I: 2, vita: .8, dim: 1 }); await NV.raffica(ar, ALTO(a, .5), d, { col: 0xff8fc8, n: 6, dim: .16, dur: 150, pausa: 60 });
      await ar.scatto(l, { k: 1, andata: 130, ritorno: 200, ruota: .2, colore: 0xffffff }); EXTRA.cubi(ar, d, 0xff8fc8, .8); NV.finale(ar, d, 0xff8fc8, 1.2); ar.scossa = .8; },
    "simender:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b84aff"); const d = ar.pos(1 - l); ar.schermo("buio", 2300); ar.luceScena(0x04000a, { intensita: .9, dur: 2300 });
      for (const x of [-.25, .25]) ar.px.luce.emetti(d.clone().add(V(x, 3, -1)), V(0, 0, 0), { col: 0xb84aff, I: 3, vita: 1, dim: .3, tipo: "bagliore" });
      await ar.attendi(500); await ar.salto(l, { h: 3.2, dur: 700, giri: 0, sulBersaglio: true, colore: 0xb84aff }); EXTRA.cubi(ar, d, 0x1a1a22, 1.4); NV.finale(ar, d, 0xb84aff, 1.4); ar.scossa = 1; },
    "seneleton:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e8e8e8"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("mira", 2100);
      for (let k = 0; k < 8; k++) { ar.proiettile(ALTO(a, .8), d.clone().add(V(casuale(-.5, .5), casuale(0, .4), 0)), { colore: 0xe8e8e8, dim: .18, arco: 1.4, dur: 450 }); await ar.attendi(70); }
      await ar.attendi(400); EXTRA.cubi(ar, d, 0xe8e8e8, 1); NV.finale(ar, d, 0xe8e8e8, 1.2); ar.scossa = .8; },
    "lollother:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3a3a44"); const d = ar.pos(1 - l); ar.schermo("tagli", 2100);
      await ar.salto(l, { h: 1.4, dur: 420, giri: 0, sulBersaglio: true, colore: 0x9b4dff }); ar.fendente(ALTO(d, .3), { colore: 0xffffff, scala: 2, rot: .4 }); ar.fermo(160);
      for (let i = 0; i < 12; i++) forma(ar.px, "stella", ALTO(d, .5), sfera(casuale(1.5, 3)), { col: 0xffffff, I: 2.2, vita: .5, dim: .12 }); EXTRA.cubi(ar, d, 0x3a3a44, 1); NV.finale(ar, d, 0x9b4dff, 1.3); ar.scossa = .9; },
    "alicex:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fd8e8"); const d = ar.pos(1 - l); ar.schermo("terremoto", 2200);
      await NV.pioggia(ar, d, { fo: "cubo", colori: [0x6a6a6a, 0x8a8a8a, 0x5a4a3a], n: 50, alt: 3.2, dur: .9, dim: .22 });
      NV.pioggia(ar, d, { fo: "rombo", colori: [0x4fd8e8], n: 10, alt: 1 }); EXTRA.cubi(ar, d, 0x6a6a6a, 1.2); NV.finale(ar, d, 0x4fd8e8, 1.3); ar.scossa = 1; },
    "diegofumo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e2e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("calore", 2200);
      for (let k = 0; k < 3; k++) { EXTRA.gomme(ar, ar._u(l).gruppo.position.clone(), 0xff2e2e, .7); await ar.scatto(l, { k: .5 + k * .2, andata: 120, ritorno: 80, ruota: 1.2, colore: 0xff2e2e }); }
      await ar.teletrasporto(l, { colore: 0xff2e2e, dietro: true }); EXTRA.gomme(ar, d, 0xff2e2e, 1.4); NV.finale(ar, d, 0xff2e2e, 1.3); ar.scossa = .9; },
    "vikyrush:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3aa8"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("spazio", 2200);
      await ar.cloni(l, { n: 3, colore: 0xff3aa8, dur: 500 }); for (let i = 0; i < 30; i++) ar.px.luce.emetti(ALTO(a.clone().lerp(d, i / 30), casuale(-.3, .1)), V(0, 0, 0), { col: 0xff3aa8, I: 2.4, vita: .5, dim: .12, tipo: "bagliore", ritardo: i * .005 });
      await ar.scatto(l, { k: 1, andata: 90, ritorno: 200, ruota: .2, colore: 0xff9ad8 }); EXTRA.stelle(ar, d, 0xffd04a, 1); EXTRA.gomme(ar, d, 0xff3aa8, 1); NV.finale(ar, d, 0xff3aa8, 1.3); ar.scossa = .8; },
    "tizitank:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#a8ff2a"); const d = ar.pos(1 - l); ar.schermo("terremoto", 2200);
      NV.pioggia(ar, d, { fo: "cubo", colori: [0x9aa3ad, 0x6a6e78], n: 30, dim: .2 }); await ar.attendi(400);
      await ar.scatto(l, { k: 1, andata: 220, ritorno: 260, ruota: .05, colore: 0xa8ff2a }); EXTRA.gomme(ar, d, 0xa8ff2a, 1.2); EXTRA.cubi(ar, d, 0x9aa3ad, 1); NV.finale(ar, d, 0xa8ff2a, 1.4); ar.scossa = 1; },
    "simonator:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff5a1a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("inferno", 2200); ar.luceScena(0x1a0600, { intensita: .9, dur: 2200 });
      for (let k = 0; k < 4; k++) { EXTRA.gomme(ar, a, 0xff5a1a, .6); ar.nFuoco(a.clone().add(V(0, -.4, -.3)), { colore: 0xff5a1a, dur: 300, larg: .4, forza: .6 }); ar.scossa = .25; await ar.attendi(130); }
      await ar.scatto(l, { k: 1, andata: 90, ritorno: 200, ruota: .15, colore: 0xff5a1a }); EXTRA.gomme(ar, d, 0xff5a1a, 1.4); NV.finale(ar, d, 0xff5a1a, 1.5); ar.scossa = 1; },
    // ================= Brand Vestiti (dic 2026) =================
    // ---- Alessikors (Ultra): lo skyline al tramonto ----
    "alessikors:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8b25a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2500); ar.luceScena(0x1a1006, { intensita: .85, dur: 2500 });
      await ar.nCarica(l, { colore: 0xd8b25a, dur: 750 }); EXTRA.paparazzi(ar, a, 0xd8b25a, .8);
      for (let k = 0; k < 5; k++) { ar._nColonna(d.clone().add(V((k - 2) * .45, 0, -.5)), k % 2 ? 0xffb870 : 0xd8b25a, { alt: 2.2 + (k % 3) * .6, larg: .35, dur: 700 }); await ar.attendi(90); }
      await ar.nRaggio(ALTO(a, .3), d, { colore: 0xffd98a, dur: 900, spessore: 1.6 }); ar.fermo(120);
      NV.pioggia(ar, d, { fo: "rombo", colori: [0xd8b25a, 0xf4e6c8, 0xffffff], n: 34, dim: .16 }); EXTRA.paparazzi(ar, d, 0xd8b25a, 1.4); NV.finale(ar, d, 0xd8b25a, 1.6); ar.scossa = .95; },
    // ---- Viky White: le frecce incrociate ----
    "vikywhite:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7a1a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("tagli", 2300); ar.luceScena(0x140c06, { intensita: .8, dur: 2300 });
      await ar.nCarica(l, { colore: 0xffffff, dur: 600 });
      for (const sx of [-1, 1]) { ar.proiettile(ALTO(a, .9).add(V(sx * .9, .6, 0)), ALTO(d, .4).add(V(-sx * .4, 0, 0)), { colore: 0xffffff, simbolo: "➶", dim: .55, arco: .2, dur: 380 }); ar.nFulmine(ALTO(d, 2.6).add(V(sx * 1.2, 0, 0)), d, { colore: 0xff7a1a, volte: 1, spessore: .6, rami: 1 }); }
      await ar.attendi(380); for (let k = -3; k <= 3; k++) ar.linea(ALTO(d, .4).add(V(-1.2, k * .18 - .4, 0)), ALTO(d, .4).add(V(1.2, k * .18 + .4, 0)), k % 2 ? 0x141414 : 0xffffff, { dur: 600, spessore: .05 });
      ar.fermo(140); NV.pioggia(ar, d, { fo: "rombo", colori: [0xff7a1a, 0xffffff, 0x141414], n: 30, dim: .15 }); EXTRA.paparazzi(ar, d, 0xff7a1a, 1.2); NV.finale(ar, d, 0xff7a1a, 1.5); ar.scossa = .9; },
    // ---- Samiesel: il denim in fiamme ----
    "samiesel:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e2e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("inferno", 2500); ar.luceScena(0x1c0404, { intensita: .9, dur: 2500 });
      await ar.crescita(l, { scala: 1.4, dur: 500, colore: 0x3a5a8a }); ar.nFuoco(a.clone().add(V(0, -.3, -.2)), { colore: 0xff2e2e, dur: 600, larg: .5, forza: .8 });
      await ar.scatto(l, { k: 1, andata: 110, ritorno: 200, ruota: .2, colore: 0x3a5a8a }); ar.fermo(130);
      ar.nFuoco(ALTO(d, -.2), { colore: 0xff5a1a, dur: 1100, larg: .7, forza: 1.1 }); NV.brucia(ar, d);
      for (let i = 0; i < 18; i++) forma(ar.px, "cubo", ALTO(d, .6), sfera(casuale(2, 4)).add(V(0, 2, 0)), { col: scelta([0x3a5a8a, 0x5a7aa8, 0x2a3a5a]), vita: casuale(.7, 1.1), dim: casuale(.08, .14), g: 10 });
      EXTRA.paparazzi(ar, d, 0xff2e2e, 1); NV.finale(ar, d, 0xff2e2e, 1.6); ar.scossa = 1; },
    // ---- Tizike: il colpo vincente ----
    "tizike:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7a1a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("velocita", 2200);
      await ar.salto(l, { h: 2.6, dur: 600, giri: 1, sulBersaglio: false, colore: 0xff7a1a }); for (let i = 0; i < 26; i++) ar.px.luce.emetti(ALTO(a.clone().lerp(d, i / 26), casuale(.2, 1.4)), V(0, 0, 0), { col: i % 2 ? 0xff7a1a : 0xffffff, I: 2.4, vita: .5, dim: .12, tipo: "bagliore", ritardo: i * .006 });
      await ar.teletrasporto(l, { colore: 0xff7a1a, dietro: true }); ar.fendente(ALTO(d, .4), { colore: 0xff7a1a, scala: 2, rot: -.5 }); ar.fermo(140);
      EXTRA.paparazzi(ar, d, 0xff7a1a, 1); NV.finale(ar, d, 0xff7a1a, 1.4); ar.scossa = .9; },
    // ---- Giuliaga: la sfilata nella pioggia ----
    "giuliaga:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8ccd8"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("notte", 2300); ar.luceScena(0x08080e, { intensita: .9, dur: 2300 });
      NV.pioggia(ar, d, { fo: "goccia", colori: [0x9fb8d8, 0xc8d8ff], n: 46, alt: 3.6, dur: .9, dim: .1 }); await ar.cloni(l, { n: 3, colore: 0x2a2a34, dur: 500 });
      await ar.nRaggio(ALTO(a, .2), d, { colore: 0xc8ccd8, dur: 800, spessore: 1.2 }); NV.giu(ar, d);
      EXTRA.paparazzi(ar, d, 0xc8ccd8, 1); NV.finale(ar, d, 0x8a8ea8, 1.3); ar.scossa = .8; },
    // ---- Mauriface: la vetta conquistata ----
    "mauriface:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8282a"); const d = ar.pos(1 - l); ar.schermo("gelo", 2300); ar.luceScena(0x0c1422, { intensita: .8, dur: 2300 });
      NV.pioggia(ar, d, { fo: "fiocco", colori: [0xffffff, 0xcfe8ff], n: 40, dim: .12 }); await ar.crescita(l, { scala: 1.5, dur: 550, colore: 0xd8282a });
      await ar.salto(l, { h: 3, dur: 700, giri: 0, sulBersaglio: true, colore: 0xd8282a }); ar.nOnda(V(d.x, .04, d.z), 0xffffff, 4, 900); ar.fermo(130);
      EXTRA.cubi(ar, d, 0xe8f0ff, 1.2); EXTRA.paparazzi(ar, d, 0xd8282a, .8); NV.finale(ar, d, 0xd8282a, 1.4); ar.scossa = 1; },
    // ---- Lollo Culture: la notte al Colosseo ----
    "lolloculture:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9fd8ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("gelo", 2300); ar.luceScena(0x060a14, { intensita: .9, dur: 2300 });
      await ar.nCarica(l, { colore: 0x9fd8ff, dur: 700 }); for (let k = 0; k < 6; k++) ar._nColonna(d.clone().add(V(Math.cos(k / 6 * Math.PI * 2) * 1.1, 0, Math.sin(k / 6 * Math.PI * 2) * .6)), 0xc8c0b0, { alt: 2.2, larg: .28, dur: 800 });
      await ar.attendi(350); await ar.scatto(l, { k: 1, andata: 100, ritorno: 200, ruota: .1, colore: 0x9fd8ff }); ar.fermo(140);
      NV.pioggia(ar, d, { fo: "fiocco", colori: [0x9fd8ff, 0xffffff], n: 28, dim: .12 }); EXTRA.paparazzi(ar, d, 0x9fd8ff, 1); NV.finale(ar, d, 0x9fd8ff, 1.4); ar.scossa = .95; },
  };

  const MOSSE_FX = {
    // ---- La Loca ----
    "loca:0": async (ar, l) => { await ar.salto(l, { h: .6, sulBersaglio: false, giri: 0 }); await ar.proiettile(ar.pos(l), ar.pos(1 - l), { colore: 0xffb347, simbolo: "✦", dim: .45, arco: 1.1, ruota: .3 }); },
    "loca:1": async (ar, l) => { ar.ondaTerra(ar.pos(l), 0xd08cff, 4); ar.ondaTerra(ar.pos(l), 0xff6bd6, 2.5); await ar.simboli(ar.pos(l), "HA!", "#ff6bd6", { n: 7, verso: ar.pos(1 - l), durata: 700 }); },
    "loca:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6bd6"); ar.schermo("ubriaco", 1800); ar.luceScena(0xff6bd6, { dur: 1800 }); await ar.vortice(l, { giri: 4, dur: 800, colore: 0xff6bd6 });
      const giri = []; for (let k = 0; k < 6; k++) giri.push(ar.attendi(k * 80).then(() => ar.proiettile(ar.pos(l), ar.pos(1 - l), { colore: [0xff6bd6, 0xffb347, 0x3fd8ff, 0xd08cff][k % 4], dim: .4, arco: (k % 2 ? -1 : 1) * (.6 + k * .2), dur: 500 }))); await Promise.all(giri); ar.scossa = .3; },
    // ---- La Fuego ----
    "fuego:0": async (ar, l) => { await ar.scatto(l, { colore: 0xff7a45 }); ar.esplosione(ar.pos(1 - l), 0xffd36b, 30, { velocita: 2, su: 2, gravita: -.4 }); },
    "fuego:1": async (ar, l) => { await ar.getto(ar.pos(l), ar.pos(1 - l), { colore: 0xff7a45, dur: 800, densita: 7 }); },
    "fuego:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7a45"); ar.schermo("calore", 2000); ar.luceScena(0xff5a1f, { intensita: .9, dur: 2000 }); const d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { ar.colonna(d.clone().add(V((k - 1) * .7, 0, (k % 2) * .4)), 0xff7a45, { alt: 4.5, larg: .35, dur: 1000 }); await ar.attendi(180); }
      await ar.pioggia(d, { colore: 0xffb347, n: 22, dur: 700 }); ar.scossa = .3; },
    // ---- La Reina ----
    "reina:0": async (ar, l) => { await ar.raggio(ar.pos(l).add(V(0, .35, 0)), ar.pos(1 - l), { colore: 0x9fe6ff, spessore: .05, dur: 450 }); ar.esplosione(ar.pos(1 - l), 0xe6f7ff, 30, { velocita: 1.4, gravita: .6 }); },
    "reina:1": async (ar, l) => { const p = ar.pos(l); const c = glifo("♛", "#f2c14e", .7); c.position.copy(p).add(V(0, 2.5, 0)); ar.scena.add(c); ar.colonna(p, 0xf2c14e, { alt: 3.5 });
      await ar.anima(600, t => { c.position.y = p.y + 2.5 - t * 1.6; }, easing.back); ar.esplosione(c.position.clone(), 0xf2c14e, 30, { velocita: 1.5 }); await ar.attendi(200); ar.scena.remove(c); },
    "reina:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); ar.schermo("corona", 1800); ar.schermo("bn", 1800); const d = ar.pos(1 - l); const c = glifo("♛", "#f2c14e", 1.6); c.position.copy(d).add(V(0, 4, 0)); ar.scena.add(c);
      await ar.anima(520, t => { c.position.y = d.y + 4 - t * 3.6; c.material.rotation = (1 - t) * .5; }, easing.in); ar.ondaTerra(d, 0xf2c14e, 7); ar.lampo(0xf2c14e, 8, d); ar.scossa = .35; ar.esplosione(d, 0xf2c14e, 70, { velocita: 3.5 }); await ar.attendi(250); ar.scena.remove(c); },
    // ---- El Chapo ----
    "chapo:0": async (ar, l) => { await ar.proiettile(ar.pos(l).add(V(.2, .3, 0)), ar.pos(1 - l), { colore: 0xbbbbbb, dim: .6, arco: .3, dur: 600 }); ar.esplosione(ar.pos(1 - l), 0x999999, 30, { velocita: 1, su: 1, gravita: -.3, durata: 1100, dimensione: .2 }); },
    "chapo:1": async (ar, l) => { ar.ondaTerra(ar.pos(l), 0x4fd38a, 3); await ar.orbita(l, { colore: 0x4fd38a, testo: "$", n: 6, dur: 900 }); },
    "chapo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fd38a"); ar.schermo("soldi", 2000); ar.schermo("oro", 900); const d = ar.pos(1 - l);
      const p = ar.pioggia(d, { colore: 0x4fd38a, testo: "$", n: 26, dur: 900 }); await ar.proiettile(ar.pos(l), d, { colore: 0xf2c14e, dim: 1.1, arco: 1.4, dur: 700 }); ar.lampo(0xf2c14e, 7, d); ar.scossa = .3; await p; },
    // ---- El Rojo ----
    "rojo:0": async (ar, l) => { await ar.scatto(l, { k: .85, andata: 140, colore: 0xff2e46 }); },
    "rojo:1": async (ar, l) => { for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .7 + k * .05, andata: 110, ritorno: 140, ruota: k % 2 ? -.4 : .4, colore: 0xff7a45 }); await ar.attendi(90); } },
    "rojo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e46"); ar.schermo("rosso", 1700); ar.luceScena(0xff1a1a, { intensita: 1, dur: 1700 }); await ar.crescita(l, { scala: 1.35, dur: 600 });
      await ar.scatto(l, { k: .92, andata: 160, ritorno: 420, ruota: .6, colore: 0xff2e46 }); ar.ondaTerra(ar.pos(1 - l), 0xff2e46, 6); ar.scossa = .4; ar.lampo(0xff2e46, 8, ar.pos(1 - l)); },
    // ---- El Ombra ----
    "ombra:0": async (ar, l) => { const t = await ar.teletrasporto(l, { colore: 0x3a3a4a, dietro: false }); if (!t) return; await ar.fendente(ar.pos(1 - l), { colore: 0x3fd8ff }); await t.torna(); },
    "ombra:1": async (ar, l) => { const p = ar.pos(l); ar.esplosione(p, 0x666677, 60, { velocita: 1, su: 1, gravita: -.2, durata: 1300, dimensione: .3 }); await ar.attendi(400); },
    "ombra:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3fd8ff"); ar.schermo("buio", 1900); ar.luceScena(0x000000, { intensita: .05, dur: 1900 }); await ar.attendi(350);
      const t = await ar.teletrasporto(l, { colore: 0x222233, dietro: true }); if (!t) return; for (let k = 0; k < 4; k++) { ar.fendente(ar.pos(1 - l), { colore: 0x3fd8ff, scala: 1.3, rot: k * .8 }); ar.lampo(0x3fd8ff, 4, ar.pos(1 - l)); await ar.attendi(120); } ar.scossa = .3; await t.torna(); },
    // ---- El Pelado ----
    "pelado:0": async (ar, l) => { await ar.scatto(l, { k: .7, andata: 260, ruota: .1, colore: 0xbbbbbb }); ar.ondaTerra(ar.pos(1 - l), 0xbbbbbb, 2.5); },
    "pelado:1": async (ar, l) => { ar.colonna(ar.pos(l), 0x9aa3ad, { alt: 3, larg: .7 }); const m = new T.Mesh(new T.BoxGeometry(1.4, 1.2, .08), new T.MeshStandardMaterial({ color: 0x777777, transparent: true, opacity: .8, metalness: .6 })); const p = ar.pos(l); m.position.copy(p).add(V(0, -1.2, l ? .6 : -.6)); ar.scena.add(m);
      await ar.anima(500, t => { m.position.y = p.y - 1.2 + t * 1.1; }, easing.back); ar.esplosione(m.position.clone(), 0x888888, 30, { velocita: 1.6 }); await ar.attendi(300); await ar.anima(300, t => { m.material.opacity = .8 * (1 - t); }); ar.scena.remove(m); },
    "pelado:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#bbbbbb"); await ar.salto(l, { h: 2.6, dur: 750, giri: 0, colore: 0xbbbbbb }); ar.schermo("terremoto", 1300); ar.schermo("crepe", 1400); ar.scossa = .55;
      const d = ar.pos(1 - l); ar.ondaTerra(d, 0xbbbbbb, 8); ar.ondaTerra(d, 0xff7a45, 5); ar.esplosione(V(d.x, .1, d.z), 0x8a7a6a, 80, { velocita: 3, su: 1.5, gravita: 4, dimensione: .18, durata: 1300 }); await ar.attendi(400); },
    // ---- La Fiesta ----
    "fiesta:0": async (ar, l) => { await ar.proiettile(ar.pos(l), ar.pos(1 - l), { colore: 0xffe066, simbolo: "✦", dim: .5, arco: 1.2, ruota: .25 }); ar.esplosione(ar.pos(1 - l), 0xffe066, 30, { velocita: 2, su: 1.6 }); },
    "fiesta:1": async (ar, l) => { const p = ar.pos(l); ar.colonna(p, 0x4fd38a, { alt: 3.5 }); for (const c of [0xff2e46, 0xf2c14e, 0x3fd8ff, 0xb866ff]) ar.esplosione(p.clone().add(V(0, 1.6, 0)), c, 14, { velocita: 1.6, su: .4, gravita: 1.2, durata: 1200 }); await ar.attendi(500); },
    "fiesta:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b866ff"); ar.schermo("disco", 2200); ar.luceScena(0xb866ff, { intensita: .7, dur: 2200 }); await ar.orbita(1 - l, { colore: 0xff6bd6, n: 7, dur: 900, raggio: 1 });
      await ar.getto(ar.pos(1 - l), ar.pos(l), { colore: 0x4fd38a, dur: 700, densita: 5, apertura: .15 }); ar.lampo(0xb866ff, 6); },
    // ---- El Diablo ----
    "diablo:0": async (ar, l) => { await ar.proiettile(ar.pos(l), ar.pos(1 - l), { colore: 0x8a2be2, dim: .55, arco: -.3, dur: 520 }); ar.esplosione(ar.pos(1 - l), 0x4a0a2a, 30, { velocita: 1, su: 1.2, gravita: -.3, durata: 900, dimensione: .2 }); },
    "diablo:1": async (ar, l) => { const d = ar.pos(1 - l); const g = new T.Group(); const r = new T.Mesh(new T.RingGeometry(.75, .82, 48), new T.MeshBasicMaterial({ color: 0xb866ff, side: T.DoubleSide, transparent: true, blending: T.AdditiveBlending }));
      const pts = []; for (let k = 0; k <= 5; k++) { const a = (k * 2 % 5) / 5 * Math.PI * 2 - Math.PI / 2; pts.push(V(Math.cos(a) * .78, Math.sin(a) * .78, 0)); }
      const st = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: 0xff2e46, transparent: true })); g.add(r, st); g.rotation.x = -Math.PI / 2; g.position.set(d.x, .06, d.z); ar.scena.add(g);
      await ar.anima(900, t => { g.rotation.z = t * 2; r.material.opacity = st.material.opacity = Math.sin(t * Math.PI); }, easing.lin); ar.esplosione(d, 0xb866ff, 30, { velocita: 1, su: 2, gravita: -.6 }); ar.scena.remove(g); },
    "diablo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e46"); ar.schermo("inferno", 2000); ar.schermo("pentacolo", 1600); ar.luceScena(0x8b0000, { intensita: .9, dur: 2000 }); const d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; ar.colonna(V(d.x + Math.cos(a) * 1.1, 0, d.z + Math.sin(a) * .7), 0xff2e46, { alt: 4, larg: .22, dur: 900 }); await ar.attendi(90); }
      ar.colonna(d, 0xff7a45, { alt: 5, larg: .6, dur: 900 }); ar.lampo(0xff2e46, 8, d); ar.scossa = .35; await ar.attendi(500); },
    // ---- La Bandita ----
    "bandita:0": async (ar, l) => { await ar.scatto(l, { k: 1.0, andata: 160, ritorno: 260, ruota: -.3 }); await ar.simboli(ar.pos(1 - l), "$", "#f2c14e", { n: 4, verso: ar.pos(l), durata: 600 }); },
    "bandita:1": async (ar, l) => { await ar.scatto(l, { k: .8, andata: 150 }); await ar.getto(ar.pos(1 - l), ar.pos(l), { colore: 0x3fd8ff, dur: 500, densita: 4, apertura: .1 }); ar.simboli(ar.pos(1 - l), "$", "#f2c14e", { n: 5, verso: ar.pos(l), durata: 600 }); },
    "bandita:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3fd8ff"); ar.schermo("sirene", 2000); for (let k = 0; k < 4; k++) { await ar.scatto(l, { k: .85, andata: 100, ritorno: 120, ruota: k % 2 ? .5 : -.5, colore: k % 2 ? 0xff2e46 : 0x3fd8ff }); ar.lampo(k % 2 ? 0xff2e46 : 0x3fd8ff, 6); await ar.attendi(80); }
      ar.simboli(ar.pos(1 - l), "$", "#f2c14e", { n: 10, verso: ar.pos(l), durata: 700 }); ar.scossa = .3; },
    // ---- Capitan Gossip ----
    "gossip:0": async (ar, l) => { await ar.scatto(l, { colore: 0xf2c14e }); ar.simboli(ar.pos(1 - l), "★", "#f2c14e", { n: 6 }); },
    "gossip:1": async (ar, l) => { await ar.raggio(ar.pos(l), ar.pos(1 - l), { colore: 0xf2c14e, spessore: .16, dur: 600 }); },
    "gossip:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); ar.schermo("bianco", 1600); const u = ar._u(l); if (u) { u.occupata = true; const p0 = u.gruppo.position.clone(); await ar.anima(500, t => { u.gruppo.position.y = p0.y + t * 1.2; }); }
      const sole = aloneSprite(0xffe9a8, .2); sole.position.copy(ar.pos(l)).add(V(0, 1, 0)); ar.scena.add(sole); await ar.anima(500, t => sole.scale.setScalar(.2 + t * 2.4));
      const da = sole.position.clone(), d = ar.pos(1 - l); await ar.anima(380, t => sole.position.lerpVectors(da, d, t), easing.in); ar.scena.remove(sole);
      ar.lampo(0xffffff, 10, d); ar.esplosione(d, 0xffe9a8, 100, { velocita: 4.5, durata: 1200 }); ar.ondaTerra(d, 0xf2c14e, 8); ar.scossa = .45; if (u) { const p = ar.posAttiva(l); await ar.anima(300, t => { u.gruppo.position.y = lerp(u.gruppo.position.y, p.y, t); }); u.occupata = false; } },
    // ---- Comora ----
    "comora:0": async (ar, l) => { await ar.scatto(l, { k: .8, andata: 130 }); await ar.fendente(ar.pos(1 - l), { colore: 0x4fd38a }); },
    "comora:1": async (ar, l) => { ar.vortice(l, { giri: 2, dur: 600, colore: 0x4fd38a }); for (let k = 0; k < 3; k++) { ar.fendente(ar.pos(1 - l), { colore: 0x4fd38a, rot: k * 1.1, scala: .9 }); await ar.attendi(170); } },
    "comora:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fd38a"); ar.schermo("tagli", 1400); const t = await ar.teletrasporto(l, { colore: 0x1e5a3a, dietro: true }); if (!t) return;
      ar.fendente(ar.pos(1 - l), { colore: 0x4fd38a, rot: .78, scala: 1.6, dur: 500 }); ar.fendente(ar.pos(1 - l), { colore: 0x4fd38a, rot: -.78, scala: 1.6, dur: 500 }); ar.lampo(0x4fd38a, 7, ar.pos(1 - l)); ar.scossa = .3; await ar.attendi(420); await t.torna(); },
    // ---- Vedova Greca ----
    "vedovagreca:0": async (ar, l) => { await ar.scatto(l, { k: .8, andata: 120 }); await ar.fulmine(ar.pos(1 - l).add(V(-.3, .3, 0)), ar.pos(1 - l).add(V(.3, -.3, 0)), { colore: 0x3fd8ff, volte: 2 }); },
    "vedovagreca:1": async (ar, l) => { ar.proiettile(ar.pos(l).add(V(-.25, 0, 0)), ar.pos(1 - l), { colore: 0xff2e46, dim: .25, arco: .1, dur: 260 }); await ar.attendi(140); await ar.proiettile(ar.pos(l).add(V(.25, 0, 0)), ar.pos(1 - l), { colore: 0xff2e46, dim: .25, arco: .1, dur: 260 }); },
    "vedovagreca:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e46"); ar.schermo("laser", 1800); const t = await ar.teletrasporto(l, { colore: 0x111111, dietro: true }); if (!t) return;
      await ar.fulmine(ar.pos(l), ar.pos(1 - l), { colore: 0x3fd8ff, volte: 4 }); ar.scossa = .3; await t.torna(); },
    // ---- Spider Toto ----
    "spidertoto:0": async (ar, l) => { await ar.salto(l, { h: 1.2, giri: 1, colore: 0xff2e46 }); },
    "spidertoto:1": async (ar, l) => { await ar.ragnatela(ar.pos(l), ar.pos(1 - l)); },
    "spidertoto:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4c95ff"); ar.schermo("ragnatela", 1700); const u = ar._u(l); if (!u) return; u.occupata = true; const p0 = u.gruppo.position.clone(), d = ar.pos(1 - l);
      ar.linea(V(0, 5, (p0.z + d.z) / 2), p0, 0xffffff, { dur: 900, spessore: .015 });
      await ar.anima(800, t => { const a = (t - .5) * Math.PI * .9; u.gruppo.position.set(Math.sin(a) * 1.8, 2.2 - Math.cos(a) * 1.7, lerp(p0.z, d.z * .6, t)); u.gruppo.rotation.z = -a * .5; }, easing.inOut);
      ar.ondaTerra(d, 0x4fd38a, 5); ar.esplosione(d, 0xff2e46, 60, { velocita: 3 }); ar.scossa = .35; await ar.anima(350, t => { u.gruppo.position.lerp(p0, t); u.gruppo.rotation.z *= 1 - t; }); u.occupata = false; },
    // ---- Wonder Rita ----
    "wonderrita:0": async (ar, l) => { ar.ondaTerra(ar.pos(l), 0xf2c14e, 2); ar.esplosione(ar.pos(l), 0xf2c14e, 20, { velocita: 2 }); await ar.scatto(l, { colore: 0xf2c14e }); },
    "wonderrita:1": async (ar, l) => { await ar.linea(ar.pos(l), ar.pos(1 - l), 0xf2c14e, { dur: 700, spessore: .03, onde: .4 }); ar.ondaTerra(ar.pos(1 - l), 0xf2c14e, 1.6); ar.ondaTerra(ar.pos(1 - l), 0xffe9a8, 1); },
    "wonderrita:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); ar.schermo("dorato", 1800); ar.luceScena(0xf2c14e, { intensita: 1.1, dur: 1800 }); const p = ar.pos(l);
      for (let k = -1; k <= 1; k++) ar.colonna(p.clone().add(V(k * .8, 0, 0)), 0xffe9a8, { alt: 5, larg: .25, dur: 900 }); await ar.attendi(400);
      await ar.scatto(l, { k: .9, andata: 180, ritorno: 380, ruota: .2, colore: 0xf2c14e }); ar.ondaTerra(ar.pos(1 - l), 0xf2c14e, 6); ar.lampo(0xf2c14e, 7); ar.scossa = .35; },
    // ---- Stella Scura ----
    "stellascura:0": async (ar, l) => { await ar.proiettile(ar.pos(l), ar.pos(1 - l), { colore: 0x7dff9a, dim: .45, arco: .3, dur: 360 }); },
    "stellascura:1": async (ar, l) => { for (let k = 0; k < 3; k++) { ar.proiettile(ar.pos(l), ar.pos(1 - l).add(V((k - 1) * .3, 0, 0)), { colore: 0xd08cff, simbolo: "★", dim: .35, arco: .4 + k * .2, dur: 380, ruota: .3 }); await ar.attendi(120); } await ar.attendi(300); },
    "stellascura:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b866ff"); ar.schermo("spazio", 2000); ar.luceScena(0x2a0a4a, { intensita: .15, dur: 2000 }); const sfera = aloneSprite(0xb866ff, .3); sfera.add(aloneSprite(0x7dff9a, .4));
      sfera.position.copy(ar.pos(l)).add(V(0, 1.6, 0)); ar.scena.add(sfera); await ar.anima(650, t => { sfera.scale.setScalar(.3 + t * 2); if (Math.random() < .5) ar.esplosione(sfera.position.clone().add(V((Math.random() - .5) * 2, (Math.random() - .5) * 2, 0)), 0xb866ff, 2, { velocita: .2, gravita: 0 }); });
      const da = sfera.position.clone(), d = ar.pos(1 - l); await ar.anima(420, t => sfera.position.lerpVectors(da, d, t), easing.in); ar.scena.remove(sfera); ar.lampo(0xb866ff, 9, d); ar.esplosione(d, 0xd08cff, 90, { velocita: 4 }); ar.scossa = .4; },
    // ---- Mie Loki ----
    "mieloki:0": async (ar, l) => { await ar.proiettile(ar.pos(l), ar.pos(1 - l), { colore: 0x4fd38a, simbolo: "†", dim: .5, arco: .2, dur: 340 }); },
    "mieloki:1": async (ar, l) => { await ar.cloni(l, { n: 2, colore: 0x4fd38a, dur: 700 }); },
    "mieloki:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fd38a"); ar.schermo("specchio", 1800); ar.luceScena(0x0f5a2a, { intensita: .3, dur: 1800 }); await ar.cloni(l, { n: 4, colore: 0x4fd38a, dur: 900, carica: true }); ar.lampo(0x4fd38a, 7, ar.pos(1 - l)); ar.scossa = .3; },
    // ---- Iron Lus ----
    "ironlus:0": async (ar, l) => { await ar.raggio(ar.pos(l).add(V(.3, 0, 0)), ar.pos(1 - l), { colore: 0x9fe6ff, spessore: .07, dur: 300 }); },
    "ironlus:1": async (ar, l) => { await ar.missili(ar.pos(l), ar.pos(1 - l), { n: 4, colore: 0xff7a45 }); },
    "ironlus:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9fe6ff"); const torna = await ar.zoom(l, { quanto: .3, dur: 450 }); const nucleo = aloneSprite(0x9fe6ff, .3); nucleo.position.copy(ar.pos(l)).add(V(0, 0, l ? -.2 : .2)); ar.scena.add(nucleo);
      await ar.anima(500, t => nucleo.scale.setScalar(.3 + t * 1.4)); ar.schermo("bianco", 1200); ar.schermo("unibeam", 1500); await ar.raggio(ar.pos(l), ar.pos(1 - l), { colore: 0x9fe6ff, spessore: .45, dur: 1100 }); ar.scena.remove(nucleo); ar.scossa = .45; await torna(); },
    // ---- CyPips ----
    "cypips:0": async (ar, l) => { const v = []; for (let k = 0; k < 7; k++) v.push(ar.attendi(k * 60).then(() => ar.proiettile(ar.pos(l), ar.pos(1 - l).add(V((Math.random() - .5) * .5, (Math.random() - .5) * .5, 0)), { colore: 0xffd36b, dim: .18, arco: 0, dur: 220, scia: false }))); await Promise.all(v); },
    "cypips:1": async (ar, l) => { const p = ar.pos(l); ar.colonna(p, 0xc0c8d0, { alt: 3 }); const sc = new T.Mesh(new T.IcosahedronGeometry(1.0, 1), new T.MeshStandardMaterial({ color: 0xc0c8d0, metalness: .9, roughness: .2, transparent: true, opacity: .5, wireframe: true })); sc.position.copy(p); ar.scena.add(sc);
      await ar.anima(800, t => { sc.scale.setScalar(.3 + easing.back(Math.min(1, t * 1.6)) * .8); sc.rotation.y = t * 3; sc.material.opacity = t > .7 ? (1 - t) * 1.6 : .5; }, easing.lin); ar.scena.remove(sc); },
    "cypips:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e46"); ar.schermo("allarme", 2000); const d = ar.pos(1 - l); const voli = [];
      for (let k = 0; k < 7; k++) voli.push(ar.attendi(k * 110).then(() => ar.proiettile(V(d.x + (Math.random() - .5) * 2.5, 5, d.z + (Math.random() - .5) * 1.5), d.clone().add(V((Math.random() - .5) * 1.2, -.3, (Math.random() - .5) * .6)), { colore: 0xff7a45, dim: .35, arco: 0, dur: 420 }).then(() => { ar.scossa = Math.max(ar.scossa, .2); ar.lampo(0xff7a45, 4, d); })));
      await Promise.all(voli); ar.ondaTerra(d, 0xff7a45, 6); },
    // ---- Mau Thor ----
    "mauthor:0": async (ar, l) => { await ar.salto(l, { h: 1.3, giri: 0, colore: 0x9fd8ff }); ar.fulmine(ar.pos(1 - l).add(V(0, 2.5, 0)), ar.pos(1 - l), { volte: 1 }); },
    "mauthor:1": async (ar, l) => { await ar.fulmine(ar.pos(1 - l).add(V(.3, 4.5, 0)), ar.pos(1 - l), { volte: 3 }); ar.ondaTerra(ar.pos(1 - l), 0x9fd8ff, 3); },
    "mauthor:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9fd8ff"); ar.schermo("tempesta", 2200); ar.luceScena(0x0a1a3a, { intensita: .12, dur: 2200 }); const d = ar.pos(1 - l);
      ar.fulmine(ar.pos(l).add(V(0, 4.5, 0)), ar.pos(l), { volte: 2 }); await ar.attendi(300);
      for (let k = 0; k < 5; k++) { await ar.fulmine(V(d.x + (Math.random() - .5) * 2, 5, d.z), d.clone().add(V((Math.random() - .5) * .5, 0, 0)), { volte: 1 }); ar.scossa = Math.max(ar.scossa, .25); }
      ar.ondaTerra(d, 0x9fd8ff, 7); },
    // ---- Capitan Undercut ----
    "undercut:0": async (ar, l) => { await ar.proiettile(ar.pos(l), ar.pos(1 - l), { colore: 0x4c95ff, simbolo: "◉", dim: .55, arco: .4, dur: 380, ruota: .5, ritorno: true }); },
    "undercut:1": async (ar, l) => { const p = ar.pos(l); ar.colonna(p, 0x4c95ff, { alt: 3 }); const s = glifo("◉", "#4c95ff", 1.4); s.position.copy(p).add(V(0, 0, l ? -.5 : .5)); ar.scena.add(s);
      await ar.anima(700, t => { s.material.opacity = Math.sin(t * Math.PI); const k = .5 + easing.back(Math.min(1, t * 2)) * .6; s.scale.set(1.4 * k, 1.4 * k, 1); }, easing.lin); ar.scena.remove(s); },
    "undercut:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4c95ff"); ar.schermo("velocita", 1500); await ar.scatto(l, { k: .9, andata: 200, ritorno: 300, ruota: .2, colore: 0x4c95ff });
      await ar.proiettile(ar.pos(l), ar.pos(1 - l), { colore: 0xff2e46, simbolo: "◉", dim: .8, arco: .6, dur: 420, ruota: .6, ritorno: true }); ar.lampo(0x4c95ff, 6); ar.scossa = .35; },
    // ---- Ligulk ----
    "ligulk:0": async (ar, l) => { await ar.salto(l, { h: 1.0, giri: 0, colore: 0x4fd38a }); ar.ondaTerra(ar.pos(1 - l), 0x4fd38a, 4); },
    "ligulk:1": async (ar, l) => { ar.simboli(ar.pos(l), "GRR", "#4fd38a", { n: 3, dim: .5 }); await ar.crescita(l, { scala: 1.3, colore: 0x4fd38a, dur: 700 }); },
    "ligulk:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fd38a"); await ar.crescita(l, { scala: 1.45, colore: 0x4fd38a, dur: 600 }); ar.schermo("crepe", 1800); ar.schermo("terremoto", 1500); ar.scossa = .6;
      const d = ar.pos(1 - l); ar.ondaTerra(ar.pos(l), 0x4fd38a, 9); await ar.attendi(200); ar.ondaTerra(d, 0x4fd38a, 7); ar.esplosione(V(d.x, .1, d.z), 0x6a5a4a, 90, { velocita: 3.4, su: 1.6, gravita: 4, dimensione: .2, durata: 1400 }); ar.lampo(0x4fd38a, 9, d); await ar.attendi(400); },

    // ================= NUOVE CARTE =================
    // ---- Wandessia ----
    "wandessia:0": async (ar, l) => { await ar.proiettile(ar.pos(l), ar.pos(1 - l), { colore: 0xff1f4f, dim: .55, arco: .2, dur: 420 }); ar.esplosione(ar.pos(1 - l), 0xff6b8a, 24, { velocita: 1.6, gravita: -.3 }); },
    "wandessia:1": async (ar, l) => { const d = ar.pos(1 - l); ar.orbita(1 - l, { colore: 0xff1f4f, n: 6, dur: 800, raggio: .7 }); await ar.ragnatela(ar.pos(l), d, 0xff3f6a); },
    "wandessia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff1f4f"); ar.schermo("viola", 1800); ar.schermo("specchio", 1500); ar.luceScena(0xff1f4f, { intensita: .6, dur: 1800 }); await ar.orbita(l, { colore: 0xff1f4f, n: 8, dur: 700, raggio: 1 });
      await ar.getto(ar.pos(l), ar.pos(1 - l), { colore: 0xff1f4f, dur: 800, densita: 9, apertura: .4 }); ar.lampo(0xff1f4f, 8, ar.pos(1 - l)); ar.scossa = .35; },
    // ---- Waspy ----
    "waspy:0": async (ar, l) => { await ar.scatto(l, { k: .85, andata: 110, ritorno: 200, colore: 0xf2c14e }); ar.fulmine(ar.pos(1 - l).add(V(-.2, .2, 0)), ar.pos(1 - l).add(V(.2, -.2, 0)), { colore: 0xffe066, volte: 1 }); },
    "waspy:1": async (ar, l) => { const u = ar._u(l); if (!u) return; u.occupata = true; ar.esplosione(ar.pos(l), 0xf2c14e, 20, { velocita: 1 }); await ar.anima(400, t => { const k = 1 - t * .6; u.gruppo.scale.set(k, k, k); }); await ar.anima(300, t => { const k = .4 + t * .6; u.gruppo.scale.set(k, k, k); }); u.occupata = false; },
    "waspy:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); ar.schermo("allarme", 1200); const v = []; for (let k = 0; k < 10; k++) v.push(ar.attendi(k * 60).then(() => ar.proiettile(ar.pos(l), ar.pos(1 - l).add(V((Math.random() - .5) * .8, (Math.random() - .5) * .6, 0)), { colore: 0xffe066, dim: .2, arco: (Math.random() - .5) * 2, dur: 380 })));
      await Promise.all(v); ar.fulmine(ar.pos(1 - l).add(V(0, 1.5, 0)), ar.pos(1 - l), { colore: 0xffe066, volte: 2 }); ar.scossa = .3; },
    // ---- Diegkeye ----
    "diegkeye:0": async (ar, l) => { await ar.proiettile(ar.pos(l), ar.pos(1 - l), { colore: 0xb866ff, simbolo: "➤", dim: .4, arco: .25, dur: 300, scia: false }); },
    "diegkeye:1": async (ar, l) => { await ar.proiettile(ar.pos(l), ar.pos(1 - l), { colore: 0xff7a45, simbolo: "➤", dim: .45, arco: .5, dur: 380 }); ar.esplosione(ar.pos(1 - l), 0xff7a45, 50, { velocita: 3 }); ar.lampo(0xff7a45, 5, ar.pos(1 - l)); ar.scossa = .15; },
    "diegkeye:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b866ff"); ar.schermo("velocita", 1200); await ar.pioggia(ar.pos(1 - l), { colore: 0xb866ff, testo: "➤", n: 20, dur: 800 }); ar.scossa = .25; },

    // ---- Gokiele ----
    "gokiele:0": async (ar, l) => { await ar.scatto(l, { k: .85, andata: 120, colore: 0xffd36b }); ar.ondaTerra(ar.pos(1 - l), 0xffd36b, 2); },
    "gokiele:1": async (ar, l) => { const t = await ar.teletrasporto(l, { colore: 0xffd36b, dietro: true }); if (!t) return; ar.esplosione(ar.pos(1 - l), 0xffd36b, 30, { velocita: 2.6 }); ar.fendente(ar.pos(1 - l), { colore: 0xffd36b }); await ar.attendi(200); await t.torna(); },
    "gokiele:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3fd8ff"); ar.schermo("ki", 2200); await ar.colonna(ar.pos(l), 0xffd36b, { alt: 4.5, larg: .7, dur: 700 });
      const p = ar.pos(l).add(V(0, 0, l ? -.5 : .5)); const s = aloneSprite(0x3fd8ff, .2); s.add(aloneSprite(0xffffff, .5)); s.position.copy(p); ar.scena.add(s); await ar.anima(600, t => s.scale.setScalar(.2 + t * 1.3));
      ar.schermo("bianco", 900); await ar.raggio(p, ar.pos(1 - l), { colore: 0x3fd8ff, spessore: .5, dur: 1000 }); ar.scena.remove(s); ar.scossa = .5; },
    // ---- Vegerizio ----
    "vegerizio:0": async (ar, l) => { for (let k = 0; k < 3; k++) { ar.proiettile(ar.pos(l), ar.pos(1 - l).add(V((k - 1) * .25, 0, 0)), { colore: 0xffe066, dim: .25, arco: .2, dur: 260 }); await ar.attendi(70); } await ar.attendi(240); },
    "vegerizio:1": async (ar, l) => { ar.colonna(ar.pos(l), 0xb866ff, { alt: 3, dur: 500 }); await ar.attendi(200); await ar.raggio(ar.pos(l), ar.pos(1 - l), { colore: 0xb866ff, spessore: .22, dur: 600 }); },
    "vegerizio:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffe066"); ar.schermo("ki", 2000); const u = ar._u(l); ar.crescita(l, { scala: 1.25, colore: 0xffe066, dur: 700 }); await ar.colonna(ar.pos(l), 0xffe066, { alt: 5, larg: .8, dur: 700 });
      ar.schermo("oro", 900); const sfera = aloneSprite(0xffe066, .5); sfera.add(aloneSprite(0xffffff, .5)); sfera.position.copy(ar.pos(l)); ar.scena.add(sfera); await ar.anima(500, t => { sfera.position.lerpVectors(ar.pos(l), ar.pos(1 - l), t); sfera.scale.setScalar(.5 + t * 2); }, easing.in);
      ar.scena.remove(sfera); ar.lampo(0xffe066, 10, ar.pos(1 - l)); ar.esplosione(ar.pos(1 - l), 0xffe066, 100, { velocita: 4.5 }); ar.ondaTerra(ar.pos(1 - l), 0xffe066, 8); ar.scossa = .5; },
    // ---- Brolymone ----
    "brolymone:0": async (ar, l) => { await ar.scatto(l, { k: .75, andata: 240, ritorno: 340, ruota: .15, colore: 0x7dff6b }); ar.ondaTerra(ar.pos(1 - l), 0x7dff6b, 3); ar.scossa = .15; },
    "brolymone:1": async (ar, l) => { ar.colonna(ar.pos(l), 0x7dff6b, { alt: 4, larg: .8 }); await ar.crescita(l, { scala: 1.35, colore: 0x7dff6b, dur: 800 }); },
    "brolymone:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff6b"); ar.schermo("verde", 2000); ar.luceScena(0x2aff4a, { intensita: .8, dur: 2000 }); const p = ar.pos(l).add(V(0, 1.6, 0)); const m = aloneSprite(0x7dff6b, .3); m.add(aloneSprite(0xffffff, .4)); m.position.copy(p); ar.scena.add(m);
      await ar.anima(700, t => m.scale.setScalar(.3 + t * 3)); await ar.anima(450, t => m.position.lerpVectors(p, ar.pos(1 - l), t), easing.in); ar.scena.remove(m); ar.lampo(0x7dff6b, 10, ar.pos(1 - l)); ar.schermo("crepe", 1200); ar.esplosione(ar.pos(1 - l), 0x7dff6b, 100, { velocita: 4.5 }); ar.ondaTerra(ar.pos(1 - l), 0x7dff6b, 9); ar.scossa = .55; },
    // ---- Freezovico ----
    "freezovico:0": async (ar, l) => { await ar.raggio(ar.pos(l).add(V(.25, .3, 0)), ar.pos(1 - l), { colore: 0xd08cff, spessore: .035, dur: 300 }); },
    "freezovico:1": async (ar, l) => { await ar.getto(ar.pos(l), ar.pos(1 - l), { colore: 0xbfe9ff, dur: 600, densita: 5, dimensione: .14, apertura: .2 }); ar.esplosione(ar.pos(1 - l), 0xe6f7ff, 30, { velocita: 1, gravita: .5, durata: 1100 }); },
    "freezovico:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b866ff"); ar.schermo("viola", 2000); ar.luceScena(0x5a1a8a, { intensita: .25, dur: 2000 }); const p = ar.pos(l).add(V(0, 2.2, 0)); const sole = aloneSprite(0xffb347, .2); sole.add(aloneSprite(0xff2e46, .5)); sole.position.copy(p); ar.scena.add(sole);
      await ar.anima(800, t => { sole.scale.setScalar(.2 + t * 3.4); if (Math.random() < .5) ar.esplosione(p.clone(), 0xffb347, 2, { velocita: 1.5, gravita: 0 }); }); await ar.anima(600, t => sole.position.lerpVectors(p, ar.pos(1 - l), t), easing.in); ar.scena.remove(sole);
      ar.lampo(0xff7a45, 10, ar.pos(1 - l)); ar.esplosione(ar.pos(1 - l), 0xffb347, 120, { velocita: 5 }); ar.ondaTerra(ar.pos(1 - l), 0xff2e46, 9); ar.scossa = .5; },
    // ---- Lohan (id gohanlollo) ----
    "gohanlollo:0": async (ar, l) => { await ar.salto(l, { h: .9, giri: 1, colore: 0x8a5cff }); },
    "gohanlollo:1": async (ar, l) => { ar.fulmine(ar.pos(l).add(V(-.4, .8, 0)), ar.pos(l).add(V(.4, -.6, 0)), { colore: 0xffe066, volte: 2 }); await ar.colonna(ar.pos(l), 0xffe066, { alt: 4, larg: .6 }); },
    "gohanlollo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3fd8ff"); ar.schermo("ki", 2000); const fantasma = aloneSprite(0x9fe6ff, 1.4); fantasma.position.copy(ar.pos(l)).add(V(.6, .6, l ? .4 : -.4)); fantasma.material.opacity = .4; ar.scena.add(fantasma);
      await ar.attendi(400); ar.schermo("bianco", 900); const r1 = ar.raggio(ar.pos(l), ar.pos(1 - l), { colore: 0x3fd8ff, spessore: .45, dur: 1000 }); const r2 = ar.raggio(fantasma.position.clone(), ar.pos(1 - l), { colore: 0x9fe6ff, spessore: .25, dur: 1000 }); await Promise.all([r1, r2]); ar.scena.remove(fantasma); ar.scossa = .5; },
    // ---- Pipsccolo ----
    "pipsccolo:0": async (ar, l) => { await ar.linea(ar.pos(l), ar.pos(1 - l), 0x7dff6b, { dur: 360, spessore: .07, onde: -.3 }); ar.esplosione(ar.pos(1 - l), 0x7dff6b, 24, { velocita: 2 }); },
    "pipsccolo:1": async (ar, l) => { const p = ar.pos(l); ar.esplosione(p, 0x7dff6b, 40, { velocita: .8, su: 2, gravita: -.6, durata: 1100 }); await ar.crescita(l, { scala: 1.12, colore: 0x7dff6b, dur: 600 }); },
    "pipsccolo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff6b"); ar.schermo("viola", 1600); const p = ar.pos(l).add(V(0, .4, 0)); const s = aloneSprite(0xffe066, .2); s.position.copy(p); ar.scena.add(s); await ar.anima(700, t => { s.scale.setScalar(.2 + t * .8); ar.esplosione(p.clone().add(V(Math.cos(t * 30) * .5, Math.sin(t * 30) * .5, 0)), 0xb866ff, 1, { velocita: .2, gravita: 0, durata: 300 }); });
      ar.scena.remove(s); const d = ar.pos(1 - l); await ar.anima(500, t => { const q = p.clone().lerp(d, t); for (let k = 0; k < 3; k++) ar.esplosione(q.clone().add(V(Math.cos(t * 40 + k * 2) * .35, Math.sin(t * 40 + k * 2) * .35, 0)), k ? 0xb866ff : 0xffe066, 1, { velocita: .1, gravita: 0, durata: 600, dimensione: .14 }); }, easing.lin);
      ar.lampo(0xffe066, 9, d); ar.esplosione(d, 0xffe066, 80, { velocita: 4 }); ar.scossa = .4; },
    // ---- Caulif Rita ----
    "caulifrita:0": async (ar, l) => { await ar.scatto(l, { k: .85, andata: 130, ruota: .5, colore: 0xff4fd8 }); },
    "caulifrita:1": async (ar, l) => { const p = ar.pos(l).add(V(0, .6, 0)); const s = aloneSprite(0xff4fd8, .2); s.position.copy(p); ar.scena.add(s); await ar.anima(450, t => s.scale.setScalar(.2 + t * 1.2)); await ar.anima(350, t => s.position.lerpVectors(p, ar.pos(1 - l), t), easing.in); ar.scena.remove(s); ar.esplosione(ar.pos(1 - l), 0xff4fd8, 50, { velocita: 3 }); },
    "caulifrita:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff4fd8"); ar.schermo("ki", 1800); ar.fulmine(ar.pos(l).add(V(-.5, 1, 0)), ar.pos(l).add(V(.5, -.6, 0)), { colore: 0xff4fd8, volte: 3 }); await ar.attendi(300);
      for (let k = 0; k < 3; k++) { await ar.proiettile(ar.pos(l), ar.pos(1 - l), { colore: [0xff4fd8, 0xffe066, 0xff4fd8][k], dim: .7, arco: (k - 1) * .8, dur: 300 }); ar.scossa = .25; } },
    // ---- Criliziano ----
    "criliziano:0": async (ar, l) => { await ar.proiettile(ar.pos(l).add(V(0, .7, 0)), ar.pos(1 - l), { colore: 0xffe066, simbolo: "◎", dim: .5, arco: .3, dur: 380, ruota: .8 }); },
    "criliziano:1": async (ar, l) => { ar.schermo("bianco", 600); ar.lampo(0xffffff, 12, ar.pos(l)); await ar.attendi(350); },
    "criliziano:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffe066"); ar.schermo("tagli", 1400); const p = ar.pos(l).add(V(0, 1.3, 0)); const disco = glifo("◎", "#ffe066", .3); disco.position.copy(p); ar.scena.add(disco);
      await ar.anima(500, t => { const k = .3 + t * 1.6; disco.scale.set(k * 1.6, k * .6, 1); disco.material.rotation += .4; }); await ar.anima(380, t => disco.position.lerpVectors(p, ar.pos(1 - l), t), easing.in); ar.scena.remove(disco);
      ar.fendente(ar.pos(1 - l), { colore: 0xffe066, rot: 0, scala: 1.8, dur: 500 }); ar.lampo(0xffe066, 7, ar.pos(1 - l)); ar.scossa = .35; },
    // ---- Bulsene ----
    "bulsene:0": async (ar, l) => { await ar.proiettile(ar.pos(l), ar.pos(1 - l), { colore: 0x3fd8ff, simbolo: "⚙", dim: .45, arco: .9, dur: 420, ruota: .3 }); ar.esplosione(ar.pos(1 - l), 0xffffff, 26, { velocita: 1.8 }); },
    "bulsene:1": async (ar, l) => { const p = ar.pos(l); ar.esplosione(p.clone().add(V(0, 0, l ? -.4 : .4)), 0xffffff, 40, { velocita: 1.2, su: 1, gravita: -.2, durata: 900, dimensione: .22 }); ar.ondaTerra(p, 0x3fd8ff, 3); await ar.orbita(l, { colore: 0x3fd8ff, n: 4, dur: 700 }); },
    "bulsene:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3fd8ff"); ar.schermo("laser", 1600); const p = ar.pos(l).add(V(l ? 1 : -1, 0, 0)); ar.esplosione(p, 0xffffff, 60, { velocita: 1.6, su: 1, gravita: -.2, durata: 1000, dimensione: .3 });
      const robot = new T.Mesh(new T.BoxGeometry(.7, .9, .5), new T.MeshStandardMaterial({ color: 0x9aa3ad, metalness: .8, roughness: .3, emissive: 0x103a48 })); robot.position.copy(p); ar.scena.add(robot);
      await ar.anima(400, t => { robot.scale.setScalar(easing.back(t)); }); await ar.missili(robot.position.clone(), ar.pos(1 - l), { n: 6, colore: 0x3fd8ff }); ar.scossa = .3; await ar.anima(300, t => robot.scale.setScalar(1 - t)); ar.scena.remove(robot); },
    // ---- C-18 Ora ----
    "c18ora:0": async (ar, l) => { await ar.salto(l, { h: .7, giri: 0, colore: 0x3fd8ff }); },
    "c18ora:1": async (ar, l) => { const p = ar.pos(l); const sc = new T.Mesh(new T.SphereGeometry(1, 24, 16), new T.MeshBasicMaterial({ color: 0x3fd8ff, transparent: true, opacity: .25, blending: T.AdditiveBlending, depthWrite: false })); sc.position.copy(p); ar.scena.add(sc);
      await ar.anima(700, t => { sc.scale.setScalar(.2 + easing.back(Math.min(1, t * 1.5)) * .8); sc.material.opacity = t > .7 ? (1 - t) * .8 : .25; }); ar.scena.remove(sc); },
    "c18ora:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3fd8ff"); ar.schermo("velocita", 1400); const v = []; for (let k = 0; k < 8; k++) v.push(ar.attendi(k * 70).then(() => ar.proiettile(ar.pos(l).add(V((k % 2 ? .3 : -.3), .2, 0)), ar.pos(1 - l).add(V((Math.random() - .5) * .7, (Math.random() - .5) * .5, 0)), { colore: 0x3fd8ff, dim: .3, arco: (Math.random() - .5), dur: 300 })));
      await Promise.all(v); ar.scossa = .3; },
    // ---- Diego-17 ----
    "diego17:0": async (ar, l) => { for (let k = 0; k < 2; k++) { ar.proiettile(ar.pos(l), ar.pos(1 - l), { colore: 0x4fd38a, dim: .3, arco: k ? .3 : -.3, dur: 280 }); await ar.attendi(90); } await ar.getto(ar.pos(1 - l), ar.pos(l), { colore: 0x3fd8ff, dur: 300, densita: 3, apertura: .1 }); },
    "diego17:1": async (ar, l) => { await ar.scatto(l, { k: .7, andata: 150 }); await ar.getto(ar.pos(1 - l), ar.pos(l), { colore: 0x3fd8ff, dur: 600, densita: 6, apertura: .15 }); },
    "diego17:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fd38a"); ar.schermo("verde", 1500); const p = ar.pos(l); const sc = new T.Mesh(new T.SphereGeometry(1, 24, 16), new T.MeshBasicMaterial({ color: 0x4fd38a, transparent: true, opacity: .35, blending: T.AdditiveBlending, depthWrite: false })); sc.position.copy(p); ar.scena.add(sc);
      await ar.anima(900, t => { sc.scale.setScalar(.2 + t * 3.2); sc.position.lerpVectors(p, ar.pos(1 - l), t * .6); sc.material.opacity = .35 * (1 - t * .5); }); ar.scena.remove(sc); ar.lampo(0x4fd38a, 8, ar.pos(1 - l)); ar.esplosione(ar.pos(1 - l), 0x4fd38a, 80, { velocita: 3.5 }); ar.scossa = .4; },
    // ---- Chichice ----
    "chichice:0": async (ar, l) => { await ar.scatto(l, { k: .8, andata: 160, ruota: .6, colore: 0xaaaaaa }); ar.simboli(ar.pos(1 - l), "BONK", "#ffe066", { n: 1, dim: .45 }); },
    "chichice:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, .5, 0)), "♨", "#ff7a45", { n: 4, dim: .4 }); await ar.colonna(p, 0x4fd38a, { alt: 3 }); },
    "chichice:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e46"); ar.schermo("rosso", 1500); for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .85, andata: 100, ritorno: 140, ruota: k % 2 ? .6 : -.6, colore: 0xff2e46 }); ar.simboli(ar.pos(1 - l), "!", "#ff2e46", { n: 2 }); await ar.attendi(60); }
      await ar.getto(ar.pos(1 - l), ar.pos(l), { colore: 0x4fd38a, dur: 400, densita: 4 }); },
    // ---- Videssia (id vidalessia) ----
    "vidalessia:0": async (ar, l) => { await ar.salto(l, { h: .8, giri: 1, colore: 0xffffff }); },
    "vidalessia:1": async (ar, l) => { ar.simboli(ar.pos(l), "GO!", "#ff7a45", { n: 3, dim: .45 }); ar.ondaTerra(ar.pos(l), 0xff7a45, 4); await ar.colonna(ar.pos(l), 0xff7a45, { alt: 3 }); },
    "vidalessia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7a45"); ar.schermo("velocita", 1400); const u = ar._u(l); if (!u) return; u.occupata = true; const p0 = u.gruppo.position.clone(), d = ar.pos(1 - l);
      await ar.anima(400, t => { u.gruppo.position.y = p0.y + t * 2.5; }); await ar.anima(300, t => { u.gruppo.position.set(lerp(p0.x, d.x, t), p0.y + 2.5 - t * 2.3, lerp(p0.z, d.z, t)); }, easing.in); ar.ondaTerra(d, 0xff7a45, 6); ar.esplosione(d, 0xff7a45, 60, { velocita: 3 }); ar.scossa = .35;
      await ar.anima(350, t => u.gruppo.position.lerpVectors(d, p0, t)); u.occupata = false; },
    // ---- Panky ----
    "panky:0": async (ar, l) => { await ar.scatto(l, { k: .8, andata: 120, ruota: .2, colore: 0xff7a45 }); ar.simboli(ar.pos(1 - l), "★", "#ffe066", { n: 3, dim: .25 }); },
    "panky:1": async (ar, l) => { await ar.vortice(l, { giri: 2, dur: 400, colore: 0xff7a45 }); await ar.simboli(ar.pos(l), "UFF", "#ff7a45", { n: 2, verso: ar.pos(1 - l), durata: 600 }); },
    "panky:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7a45"); ar.schermo("ki", 1500); for (let k = 0; k < 5; k++) { await ar.scatto(l, { k: .8, andata: 70, ritorno: 90, ruota: k % 2 ? .5 : -.5, colore: [0xff7a45, 0xffe066][k % 2] }); } ar.scossa = .3; },
    // ---- Giulmai ----
    "giulmai:0": async (ar, l) => { await ar.proiettile(ar.pos(l).add(V(.3, 0, 0)), ar.pos(1 - l), { colore: 0xff4fd8, dim: .5, arco: .3, dur: 360 }); },
    "giulmai:1": async (ar, l) => { ar.proiettile(ar.pos(l).add(V(-.3, 0, 0)), ar.pos(1 - l), { colore: 0xff4fd8, dim: .45, arco: .6, dur: 380 }); await ar.attendi(120); await ar.proiettile(ar.pos(l).add(V(.3, 0, 0)), ar.pos(1 - l), { colore: 0xb866ff, dim: .45, arco: -.4, dur: 380 }); },
    "giulmai:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff4fd8"); ar.schermo("viola", 1600); const p = ar.pos(l).add(V(0, .8, 0)); const s = aloneSprite(0xb866ff, .2); s.add(aloneSprite(0xff4fd8, .6)); s.position.copy(p); ar.scena.add(s);
      await ar.anima(600, t => s.scale.setScalar(.2 + t * 1.8)); await ar.anima(400, t => s.position.lerpVectors(p, ar.pos(1 - l), t), easing.in); ar.scena.remove(s); ar.lampo(0xff4fd8, 9, ar.pos(1 - l)); ar.esplosione(ar.pos(1 - l), 0xff4fd8, 80, { velocita: 4 }); ar.scossa = .4; },

    // ---- Zeu Tiz ----
    "zeutiz:0": async (ar, l) => { await ar.fulmine(ar.pos(l).add(V(0, .6, 0)), ar.pos(1 - l), { colore: 0xffe9a8, volte: 1 }); },
    "zeutiz:1": async (ar, l) => { ar.luceScena(0x1a2a4a, { intensita: .3, dur: 900 }); await ar.fulmine(ar.pos(1 - l).add(V(0, 5, 0)), ar.pos(1 - l), { colore: 0xffe9a8, volte: 3 }); ar.ondaTerra(ar.pos(1 - l), 0xffe9a8, 4); },
    "zeutiz:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffe9a8"); ar.schermo("tempesta", 2300); ar.luceScena(0x0a1530, { intensita: .1, dur: 2300 }); const u = ar._u(l); ar.colonna(ar.pos(l), 0xffe9a8, { alt: 5, larg: .5, dur: 900 }); await ar.attendi(300);
      const d = ar.pos(1 - l); for (let k = 0; k < 4; k++) { ar.fulmine(V(d.x + (Math.random() - .5) * 2.4, 5, d.z + (Math.random() - .5)), d.clone(), { colore: 0xffe9a8, volte: 1 }); await ar.attendi(120); }
      await ar.fulmine(V(d.x, 6, d.z), d, { colore: 0xffffff, volte: 3, spessore: 3 }); ar.schermo("bianco", 700); ar.ondaTerra(d, 0xffe9a8, 9); ar.scossa = .55; },
    // ---- Pose Ludovico ----
    "poseludovico:0": async (ar, l) => { await ar.scatto(l, { k: .8, andata: 160, colore: 0x3fa8ff }); ar.esplosione(ar.pos(1 - l), 0x9fe6ff, 30, { velocita: 2, su: 1.6, gravita: 3 }); },
    "poseludovico:1": async (ar, l) => { const p = ar.pos(l); const m = new T.Mesh(new T.CylinderGeometry(1, 1, 2, 32, 1, true), new T.MeshBasicMaterial({ color: 0x3fa8ff, transparent: true, opacity: .35, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false })); m.position.set(p.x, 1, p.z); ar.scena.add(m);
      await ar.anima(800, t => { m.scale.set(1, .1 + easing.back(Math.min(1, t * 1.5)) * .9, 1); m.rotation.y += .1; m.material.opacity = t > .7 ? (1 - t) : .35; }); ar.scena.remove(m); },
    "poseludovico:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3fa8ff"); ar.schermo("mare", 2200); ar.luceScena(0x0a3a6a, { intensita: .3, dur: 2200 }); const d = ar.pos(1 - l);
      const onda = new T.Mesh(new T.PlaneGeometry(6, 3, 30, 1), new T.MeshBasicMaterial({ color: 0x3fa8ff, transparent: true, opacity: .55, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false })); const z0 = ar.pos(l).z; onda.position.set(0, .1, z0); ar.scena.add(onda);
      await ar.anima(1100, t => { onda.position.z = lerp(z0, d.z, t); onda.position.y = Math.sin(t * Math.PI) * 1.2 + .3; onda.scale.y = .3 + Math.sin(t * Math.PI) * .9; if (Math.random() < .7) ar.esplosione(onda.position.clone().add(V((Math.random() - .5) * 5, 1, 0)), 0x9fe6ff, 3, { velocita: 1.5, su: 1.5, gravita: 3 }); }, easing.inOut);
      ar.scena.remove(onda); ar.esplosione(d, 0x9fe6ff, 100, { velocita: 3.5, su: 1.8, gravita: 4, durata: 1300 }); ar.scossa = .5; },
    // ---- Adel Rizio ----
    "adelrizio:0": async (ar, l) => { await ar.getto(ar.pos(1 - l), ar.pos(l), { colore: 0x7dff9a, dur: 450, densita: 4, apertura: .1 }); ar.esplosione(ar.pos(1 - l), 0x1a1a2a, 30, { velocita: 1, su: 1, gravita: -.3, durata: 900, dimensione: .2 }); },
    "adelrizio:1": async (ar, l) => { const d = ar.pos(1 - l); for (let k = 0; k < 4; k++) ar.linea(V(d.x + (k - 1.5) * .8, 0, d.z + .3), d.clone().add(V(0, -.2, 0)), 0x7dff9a, { dur: 900, spessore: .03, onde: .3 }); ar.esplosione(V(d.x, .1, d.z), 0x7dff9a, 30, { velocita: 1, su: 2, gravita: -.4 }); await ar.attendi(700); },
    "adelrizio:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff9a"); ar.schermo("buio", 2000); ar.schermo("verde", 1600); ar.luceScena(0x0a2a14, { intensita: .08, dur: 2000 }); const d = ar.pos(1 - l);
      for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; ar.colonna(V(d.x + Math.cos(a) * 1.2, 0, d.z + Math.sin(a) * .8), 0x7dff9a, { alt: 3, larg: .18, dur: 1000 }); } await ar.attendi(500);
      ar.esplosione(V(d.x, .1, d.z), 0x7dff9a, 80, { velocita: 2, su: 2.5, gravita: -.5, durata: 1400 }); await ar.getto(d, ar.pos(l), { colore: 0x7dff9a, dur: 600, densita: 6, apertura: .15 }); ar.scossa = .35; },
    // ---- Aresorenzo ----
    "aresorenzo:0": async (ar, l) => { await ar.scatto(l, { k: .85, andata: 140, colore: 0xff2e46 }); ar.fendente(ar.pos(1 - l), { colore: 0xff2e46, rot: .5 }); },
    "aresorenzo:1": async (ar, l) => { ar.simboli(ar.pos(l), "ARGH", "#ff2e46", { n: 2, dim: .5 }); ar.ondaTerra(ar.pos(l), 0xff2e46, 4); await ar.crescita(l, { scala: 1.2, colore: 0xff2e46 }); },
    "aresorenzo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e46"); ar.schermo("rosso", 1900); ar.luceScena(0x8a0a0a, { intensita: .7, dur: 1900 }); for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .9, andata: 110, ritorno: 160, ruota: k % 2 ? .6 : -.6 }); ar.fendente(ar.pos(1 - l), { colore: 0xff2e46, rot: k * 1.2, scala: 1.4 }); ar.lampo(0xff2e46, 5, ar.pos(1 - l)); }
      ar.ondaTerra(ar.pos(1 - l), 0xff2e46, 7); ar.scossa = .45; },
    // ---- Atha Rita ----
    "atharita:0": async (ar, l) => { await ar.proiettile(ar.pos(l), ar.pos(1 - l), { colore: 0xf2c14e, simbolo: "➤", dim: .55, arco: .3, dur: 360 }); },
    "atharita:1": async (ar, l) => { const p = ar.pos(l); const s = glifo("⬢", "#f2c14e", 1.5); s.position.copy(p).add(V(0, 0, l ? -.5 : .5)); ar.scena.add(s); await ar.anima(800, t => { s.material.opacity = Math.sin(t * Math.PI); s.material.rotation = t; }); ar.scena.remove(s); },
    "atharita:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); ar.schermo("dorato", 1700); const d = ar.pos(1 - l); const civetta = glifo("✦", "#f2c14e", .4); civetta.position.copy(ar.pos(l)).add(V(0, 1, 0)); ar.scena.add(civetta);
      await ar.anima(500, t => civetta.position.y = ar.pos(l).y + 1 + t * .8); ar.scena.remove(civetta); for (let k = -1; k <= 1; k++) ar.proiettile(ar.pos(l).add(V(k * .5, 1.5, 0)), d.clone().add(V(k * .3, 0, 0)), { colore: 0xf2c14e, simbolo: "➤", dim: .6, arco: .4, dur: 450 }); await ar.attendi(500); ar.lampo(0xf2c14e, 8, d); ar.scossa = .35; },
    // ---- Art Alice ----
    "artalice:0": async (ar, l) => { await ar.proiettile(ar.pos(l), ar.pos(1 - l), { colore: 0xe6f0ff, simbolo: "➤", dim: .45, arco: .2, dur: 280, scia: true }); },
    "artalice:1": async (ar, l) => { for (let k = 0; k < 3; k++) { ar.proiettile(ar.pos(l), ar.pos(1 - l).add(V((k - 1) * .35, 0, 0)), { colore: 0xbfd8ff, simbolo: "➤", dim: .35, arco: .9 + k * .2, dur: 420 }); await ar.attendi(100); } await ar.attendi(380); },
    "artalice:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#bfd8ff"); ar.schermo("luna", 2000); ar.luceScena(0x1a2a5a, { intensita: .15, dur: 2000 }); const luna = aloneSprite(0xe6f0ff, 2.4); luna.position.set(0, 4, -3); ar.scena.add(luna); await ar.anima(500, t => luna.material.opacity = t);
      await ar.raggio(luna.position.clone(), ar.pos(l), { colore: 0xbfd8ff, spessore: .1, dur: 400 }); await ar.proiettile(ar.pos(l), ar.pos(1 - l), { colore: 0xe6f0ff, dim: 1, arco: .3, dur: 380 }); ar.lampo(0xe6f0ff, 9, ar.pos(1 - l)); ar.esplosione(ar.pos(1 - l), 0xe6f0ff, 80, { velocita: 3.5 }); ar.scena.remove(luna); ar.scossa = .35; },
    // ---- Aurera ----
    "aurera:0": async (ar, l) => { await ar.raggio(ar.pos(l).add(V(0, .3, 0)), ar.pos(1 - l), { colore: 0xd08cff, spessore: .04, dur: 360 }); ar.simboli(ar.pos(1 - l), "✦", "#d08cff", { n: 4, dim: .25 }); },
    "aurera:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, .4, 0)), "♥", "#ff6bd6", { n: 6, dim: .3 }); await ar.colonna(p, 0xffe9a8, { alt: 3.5 }); },
    "aurera:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d08cff"); ar.schermo("corona", 1600); ar.schermo("viola", 1600); const d = ar.pos(1 - l); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; ar.proiettile(d.clone().add(V(Math.cos(a) * 2, 1.5, Math.sin(a))), d.clone(), { colore: 0xd08cff, simbolo: "✦", dim: .4, arco: 0, dur: 500 }); }
      await ar.attendi(550); ar.lampo(0xd08cff, 8, d); ar.ondaTerra(d, 0xd08cff, 6); ar.scossa = .3; },
    // ---- Her Diego ----
    "herdiego:0": async (ar, l) => { await ar.scatto(l, { k: 1.0, andata: 110, ritorno: 200, ruota: -.2 }); ar.simboli(ar.pos(1 - l), "$", "#f2c14e", { n: 3, verso: ar.pos(l), durata: 500 }); },
    "herdiego:1": async (ar, l) => { const t = await ar.teletrasporto(l, { colore: 0xffe9a8, dietro: true }); if (!t) return; ar.simboli(ar.pos(1 - l), "✉", "#ffe9a8", { n: 4, dim: .35 }); await ar.getto(ar.pos(1 - l), ar.pos(l), { colore: 0x3fd8ff, dur: 300, densita: 3 }); await t.torna(); },
    "herdiego:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffe9a8"); ar.schermo("velocita", 1600); for (let k = 0; k < 4; k++) { await ar.scatto(l, { k: .95, andata: 70, ritorno: 90, ruota: k % 2 ? .4 : -.4, colore: 0xffe9a8 }); } ar.simboli(ar.pos(1 - l), "✉", "#ffe9a8", { n: 6, dim: .35 }); ar.scossa = .3; },
    // ---- Efe Samuele ----
    "efesamuele:0": async (ar, l) => { await ar.scatto(l, { k: .8, andata: 180, ruota: .7, colore: 0xff7a45 }); ar.esplosione(ar.pos(1 - l), 0xffd36b, 30, { velocita: 2.5, su: 1.2 }); },
    "efesamuele:1": async (ar, l) => { const p = ar.pos(l).add(V(0, -.3, 0)); for (let k = 0; k < 3; k++) { ar.esplosione(p.clone(), 0xffb347, 20, { velocita: 2, su: 1.5 }); ar.lampo(0xff7a45, 4, p); await ar.attendi(150); } await ar.getto(ar.pos(l), ar.pos(1 - l), { colore: 0xff7a45, dur: 500, densita: 6 }); },
    "efesamuele:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7a45"); ar.schermo("calore", 2000); ar.schermo("terremoto", 1200); ar.luceScena(0xff3a0a, { intensita: .9, dur: 2000 }); const d = ar.pos(1 - l);
      ar.colonna(d, 0xff7a45, { alt: 6, larg: .8, dur: 1100 }); for (let k = 0; k < 14; k++) setTimeout(() => ar.esplosione(V(d.x, .1, d.z), 0xff7a45, 8, { velocita: 2.5, su: 3, gravita: 4, dimensione: .18 }), k * 60); await ar.pioggia(d, { colore: 0xff7a45, n: 16, dur: 700 }); ar.scossa = .5; },
    // ---- Dion Pips ----
    "dionpips:0": async (ar, l) => { await ar.proiettile(ar.pos(l), ar.pos(1 - l), { colore: 0x8a1a4a, dim: .5, arco: 1, dur: 440 }); ar.esplosione(ar.pos(1 - l), 0xb0305a, 30, { velocita: 2, su: 1, gravita: 2 }); },
    "dionpips:1": async (ar, l) => { await ar.getto(ar.pos(l), ar.pos(1 - l), { colore: 0xb0305a, dur: 600, densita: 5, apertura: .3 }); ar.simboli(ar.pos(1 - l), "hic", "#d08cff", { n: 3, dim: .35 }); },
    "dionpips:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b0305a"); ar.schermo("ubriaco", 2000); ar.schermo("disco", 2000); ar.luceScena(0x6a0a3a, { intensita: .6, dur: 2000 }); await ar.vortice(l, { giri: 3, dur: 700, colore: 0xb0305a });
      const d = ar.pos(1 - l); for (let k = 0; k < 5; k++) { ar.proiettile(ar.pos(l), d.clone().add(V((Math.random() - .5) * .8, 0, 0)), { colore: [0xb0305a, 0x7dff6b, 0xd08cff][k % 3], dim: .45, arco: .6 + Math.random(), dur: 450 }); await ar.attendi(90); } await ar.attendi(400); ar.scossa = .35; },
    // ---- Nikulia ----
    "nikulia:0": async (ar, l) => { const u = ar._u(l); ar.simboli(ar.pos(l), "❦", "#ffffff", { n: 4, dim: .3 }); await ar.scatto(l, { k: .85, andata: 140, colore: 0xffffff }); },
    "nikulia:1": async (ar, l) => { await ar.salto(l, { h: 1.6, giri: 0, colore: 0xf2c14e }); ar.fendente(ar.pos(1 - l), { colore: 0xf2c14e, rot: 1.57, scala: 1.2 }); },
    "nikulia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); ar.schermo("dorato", 1700); ar.pioggia(ar.pos(l), { colore: 0xffffff, testo: "❦", n: 12, dur: 900 }); await ar.attendi(300);
      await ar.scatto(l, { k: .95, andata: 160, ritorno: 380, ruota: .3, colore: 0xf2c14e }); ar.fendente(ar.pos(1 - l), { colore: 0xf2c14e, rot: .78, scala: 1.7, dur: 500 }); ar.fendente(ar.pos(1 - l), { colore: 0xffffff, rot: -.78, scala: 1.7, dur: 500 }); ar.lampo(0xf2c14e, 8); ar.scossa = .4; },
    // ---- Solmone ----
    "solmone:0": async (ar, l) => { await ar.raggio(ar.pos(l).add(V(0, .6, 0)), ar.pos(1 - l), { colore: 0xffd36b, spessore: .08, dur: 380 }); },
    "solmone:1": async (ar, l) => { await ar.simboli(ar.pos(l), "♪", "#ffd36b", { n: 7, dim: .35, su: 1.6 }); ar.ondaTerra(ar.pos(l), 0xffd36b, 3); },
    "solmone:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd36b"); ar.schermo("sole", 1900); ar.luceScena(0xffb347, { intensita: 1.1, dur: 1900 }); const s = aloneSprite(0xffd36b, .4); s.add(aloneSprite(0xffffff, .5)); const p = V(ar.pos(l).x - 2.5, 3, ar.pos(l).z); s.position.copy(p); ar.scena.add(s);
      await ar.anima(1000, t => { s.position.set(lerp(p.x, ar.pos(1 - l).x, t), 3 - Math.sin(t * Math.PI) * -.8 - t * 2.2, lerp(p.z, ar.pos(1 - l).z, t)); s.scale.setScalar(.4 + t * 2); if (Math.random() < .7) ar.esplosione(s.position.clone(), 0xffb347, 2, { velocita: .4, gravita: 0, durata: 500 }); }, easing.inOut);
      ar.scena.remove(s); ar.lampo(0xffd36b, 10, ar.pos(1 - l)); ar.esplosione(ar.pos(1 - l), 0xffd36b, 90, { velocita: 4 }); ar.scossa = .4; },
    // ---- Aphro Alessia ----
    "aphroalessia:0": async (ar, l) => { await ar.proiettile(ar.pos(l), ar.pos(1 - l), { colore: 0xff6bd6, simbolo: "♥", dim: .45, arco: .7, dur: 450 }); },
    "aphroalessia:1": async (ar, l) => { await ar.orbita(1 - l, { colore: 0xff6bd6, testo: "♥", n: 6, dur: 900 }); },
    "aphroalessia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6bd6"); ar.schermo("fiori", 2000); ar.luceScena(0xff6bd6, { intensita: .8, dur: 2000 }); await ar.pioggia(ar.pos(1 - l), { colore: 0xff6bd6, testo: "♥", n: 18, dur: 800 });
      await ar.getto(ar.pos(1 - l), ar.pos(l), { colore: 0xff6bd6, dur: 500, densita: 5, apertura: .15 }); },
    // ---- Dem Viky ----
    "demviky:0": async (ar, l) => { await ar.linea(ar.pos(l), ar.pos(1 - l), 0xf2c14e, { dur: 420, spessore: .035, onde: .5 }); ar.esplosione(ar.pos(1 - l), 0xf2c14e, 20, { velocita: 1.6 }); },
    "demviky:1": async (ar, l) => { const p = ar.pos(l); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; ar.esplosione(V(p.x + Math.cos(a) * .8, .1, p.z + Math.sin(a) * .5), 0x7dff6b, 6, { velocita: .5, su: 2.5, gravita: -.4, durata: 1000 }); } await ar.colonna(p, 0x7dff6b, { alt: 3 }); },
    "demviky:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff6b"); ar.schermo("fiori", 1900); ar.schermo("verde", 1500); const d = ar.pos(1 - l); for (let k = 0; k < 5; k++) ar.linea(V(d.x + (k - 2) * .6, 0, d.z + .4), d.clone(), 0x7dff6b, { dur: 900, spessore: .04, onde: .4 });
      await ar.attendi(700); ar.esplosione(d, 0xf2c14e, 60, { velocita: 2.5 }); await ar.getto(d, ar.pos(l), { colore: 0x7dff6b, dur: 500, densita: 5 }); },
    // ---- Per Senè ----
    "persene:0": async (ar, l) => { await ar.simboli(ar.pos(l), "✿", "#ff6bd6", { n: 5, dim: .3, verso: ar.pos(1 - l), durata: 600 }); },
    "persene:1": async (ar, l) => { const p = ar.pos(l); ar.esplosione(V(p.x, .1, p.z), 0x3a0a1a, 50, { velocita: 1, su: 1.5, gravita: -.2, durata: 1200, dimensione: .28 }); ar.simboli(p, "✿", "#ff6bd6", { n: 4, dim: .3 }); await ar.attendi(450); },
    "persene:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a1a3a"); ar.schermo("fiori", 1900); ar.schermo("buio", 1600); ar.luceScena(0x3a0a1a, { intensita: .15, dur: 1900 }); const d = ar.pos(1 - l);
      await ar.pioggia(d, { colore: 0xff6bd6, testo: "✿", n: 16, dur: 700 }); ar.colonna(d, 0x8a1a3a, { alt: 4, larg: .6 }); ar.lampo(0x8a1a3a, 8, d); ar.scossa = .3; },

    // ---- El Lobo ----
    "ellobo:0": async (ar, l) => { await ar.scatto(l, { k: .85, andata: 130, colore: 0xbbbbbb }); ar.fendente(ar.pos(1 - l), { colore: 0xffffff, rot: 2.4, scala: .8 }); },
    "ellobo:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "AUUU", "#bfd8ff", { n: 1, dim: .5, su: 1.6 }); ar.ondaTerra(p, 0xbfd8ff, 5); await ar.ondaTerra(p, 0xbfd8ff, 3); },
    "ellobo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#bfd8ff"); ar.schermo("luna", 1900); ar.luceScena(0x0a1a3a, { intensita: .1, dur: 1900 }); await ar.cloni(l, { n: 3, colore: 0xbfd8ff, dur: 600, carica: true });
      for (let k = 0; k < 4; k++) { ar.fendente(ar.pos(1 - l), { colore: 0xbfd8ff, rot: k * .9, scala: 1.1 }); await ar.attendi(110); } ar.scossa = .35; },
    // ---- El Tigre ----
    "eltigre:0": async (ar, l) => { await ar.scatto(l, { k: .8, andata: 120 }); for (let k = 0; k < 3; k++) ar.fendente(ar.pos(1 - l).add(V((k - 1) * .15, 0, 0)), { colore: 0xff7a45, rot: 1.9, scala: .7 }); },
    "eltigre:1": async (ar, l) => { await ar.salto(l, { h: 1.5, giri: 0, colore: 0xff7a45 }); ar.fendente(ar.pos(1 - l), { colore: 0xff7a45, rot: 2.2, scala: 1.3 }); },
    "eltigre:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7a45"); ar.schermo("tagli", 1500); ar.schermo("rosso", 1500); const t = await ar.teletrasporto(l, { colore: 0x3a1a0a, dietro: true }); if (!t) return;
      for (let k = 0; k < 3; k++) { ar.fendente(ar.pos(1 - l).add(V((k - 1) * .25, 0, 0)), { colore: 0xff7a45, rot: 2.1, scala: 1.8, dur: 500 }); } ar.lampo(0xff7a45, 7, ar.pos(1 - l)); ar.scossa = .4; await ar.attendi(450); await t.torna(); },
    // ---- El Cuervo ----
    "elcuervo:0": async (ar, l) => { await ar.proiettile(ar.pos(l), ar.pos(1 - l), { colore: 0x2a2a3a, simbolo: "❧", dim: .45, arco: .4, dur: 380, ruota: .2 }); },
    "elcuervo:1": async (ar, l) => { for (let k = 0; k < 3; k++) { ar.proiettile(ar.pos(l).add(V(0, .5, 0)), ar.pos(1 - l), { colore: 0x4a4a6a, simbolo: "v", dim: .4, arco: (k - 1) * 1.2, dur: 480 }); await ar.attendi(110); } await ar.attendi(420); },
    "elcuervo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a6a8a"); ar.schermo("buio", 1900); ar.luceScena(0x0a0a14, { intensita: .08, dur: 1900 }); const d = ar.pos(1 - l); const v = [];
      for (let k = 0; k < 12; k++) v.push(ar.attendi(k * 60).then(() => ar.proiettile(V(d.x + (Math.random() - .5) * 4, 2 + Math.random() * 2, d.z + (Math.random() - .5) * 2), d.clone(), { colore: 0x4a4a6a, simbolo: "v", dim: .4, arco: .3, dur: 420, scia: false })));
      await Promise.all(v); ar.lampo(0xff2e46, 7, d); ar.scossa = .4; },
    // ---- La Bruja ----
    "labruja:0": async (ar, l) => { await ar.proiettile(ar.pos(l), ar.pos(1 - l), { colore: 0xb866ff, simbolo: "✶", dim: .45, arco: .5, dur: 420, ruota: .3 }); },
    "labruja:1": async (ar, l) => { await ar.proiettile(ar.pos(l), ar.pos(1 - l), { colore: 0x7dff6b, dim: .45, arco: 1.2, dur: 480 }); ar.esplosione(ar.pos(1 - l), 0x7dff6b, 40, { velocita: 1, su: 2, gravita: -.4, durata: 1100, dimensione: .2 }); },
    "labruja:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b866ff"); ar.schermo("pentacolo", 1800); ar.schermo("viola", 1800); ar.luceScena(0x2a0a4a, { intensita: .15, dur: 1800 }); await ar.orbita(1 - l, { colore: 0xb866ff, testo: "✶", n: 7, dur: 900, raggio: 1 });
      ar.colonna(ar.pos(1 - l), 0x7dff6b, { alt: 4, larg: .5 }); ar.lampo(0xb866ff, 8, ar.pos(1 - l)); ar.scossa = .3; await ar.attendi(400); },
    // ---- La Sombra ----
    "lasombra:0": async (ar, l) => { await ar.proiettile(ar.pos(l), ar.pos(1 - l), { colore: 0xffb347, dim: .4, arco: .8, dur: 400 }); ar.esplosione(ar.pos(1 - l), 0xffb347, 24, { velocita: 2, gravita: 2 }); },
    "lasombra:1": async (ar, l) => { await ar.proiettile(ar.pos(l), ar.pos(1 - l), { colore: 0xff2e46, simbolo: "♠", dim: .5, arco: .3, dur: 380, ruota: .5 }); ar.simboli(ar.pos(1 - l), "?", "#ffe066", { n: 3 }); },
    "lasombra:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e46"); ar.schermo("soldi", 1800); ar.schermo("rosso", 1200); const semi = ["♠", "♥", "♦", "♣"]; const d = ar.pos(1 - l);
      for (let k = 0; k < 8; k++) { ar.proiettile(ar.pos(l), d.clone().add(V((Math.random() - .5) * .8, (Math.random() - .5) * .5, 0)), { colore: k % 2 ? 0xff2e46 : 0xf4ece8, simbolo: semi[k % 4], dim: .45, arco: (Math.random() - .5) * 2, dur: 420, ruota: .4 }); await ar.attendi(60); }
      await ar.attendi(400); ar.lampo(0xf2c14e, 8, d); ar.scossa = .35; },

    // ---- Samulett Potter ----
    "samulett:0": async (ar, l) => { await ar.raggio(ar.pos(l), ar.pos(1 - l), { colore: 0xff3344, spessore: .08, dur: 380 }); ar.esplosione(ar.pos(1 - l), 0xff3344, 26, { velocita: 2 }); ar.simboli(ar.pos(1 - l), "✧", "#ffd0d0", { n: 3, dim: .25 }); },
    "samulett:1": async (ar, l) => { ar.simboli(ar.pos(l), "⚡", "#f2c14e", { n: 2, dim: .35 }); await ar.salto(l, { h: 2, giri: 1, colore: 0xf2c14e }); ar.fendente(ar.pos(1 - l), { colore: 0xf2c14e, rot: 2.3, scala: 1.1 }); },
    "samulett:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); ar.schermo("incanto", 2000); ar.luceScena(0x2a1a04, { intensita: .25, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l), mezzo = a.clone().lerp(d, .55);
      await Promise.all([ar.raggio(a, mezzo, { colore: 0xff3344, spessore: .14, dur: 520 }), ar.raggio(d, mezzo, { colore: 0x4fd38a, spessore: .14, dur: 520 })]);
      ar.esplosione(mezzo, 0xf2c14e, 70, { velocita: 3 }); ar.lampo(0xf2c14e, 9, mezzo); await ar.attendi(200);
      await ar.raggio(a, d, { colore: 0xf2c14e, spessore: .24, dur: 520 }); ar.esplosione(d, 0xffe9a8, 80, { velocita: 3.5 }); ar.scossa = .45; },
    // ---- Mauriziente ----
    "mauriziente:0": async (ar, l) => { await ar.proiettile(ar.pos(l).add(V(0, .4, 0)), ar.pos(1 - l), { colore: 0xdfe8ff, simbolo: "✧", dim: .45, arco: .4, dur: 380, ruota: .3 }); ar.lampo(0xdfe8ff, 4, ar.pos(1 - l)); },
    "mauriziente:1": async (ar, l) => { const p = ar.pos(l); ar.ondaTerra(p, 0x9fd8ff, 4); ar.simboli(p, "✦", "#9fd8ff", { n: 5, dim: .3, su: 1.6 }); await ar.orbita(l, { colore: 0x9fd8ff, testo: "✦", n: 6, dur: 900, raggio: .9 }); },
    "mauriziente:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7a45"); ar.schermo("incanto", 2200); ar.schermo("sole", 1600); ar.luceScena(0xff7a45, { intensita: .7, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.colonna(a, 0xff7a45, { alt: 3, larg: .4, dur: 600 });
      await ar.proiettile(a.clone().add(V(0, 1.4, 0)), d, { colore: 0xff7a45, dim: 1.2, arco: 2.2, dur: 760 });
      ar.esplosione(d, 0xff7a45, 90, { velocita: 3.4, su: 1.5, durata: 1200 }); ar.esplosione(d, 0xffe066, 40, { velocita: 1.5, su: 2.5, gravita: -.6, durata: 1300 }); ar.colonna(d, 0xff7a45, { alt: 4, larg: .6 }); ar.lampo(0xff7a45, 9, d); ar.scossa = .4; },
    // ---- Simoldemort ----
    "simoldemort:0": async (ar, l) => { await ar.raggio(ar.pos(l), ar.pos(1 - l), { colore: 0x2fd47a, spessore: .07, dur: 360 }); ar.esplosione(ar.pos(1 - l), 0x2fd47a, 30, { velocita: 1.8 }); await ar.getto(ar.pos(1 - l), ar.pos(l), { colore: 0x2fd47a, dur: 380, densita: 3, dimensione: .1, apertura: .1 }); },
    "simoldemort:1": async (ar, l) => { const d = ar.pos(1 - l); ar.colonna(d, 0x0a3a1a, { alt: 3.5, larg: .55 }); await ar.simboli(d.clone().add(V(0, .8, 0)), "☠", "#2fd47a", { n: 1, dim: .9, su: 1, durata: 1100 }); ar.esplosione(d, 0x2fd47a, 24, { velocita: .8, su: -.6, gravita: 1.5, durata: 900 }); },
    "simoldemort:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2fd47a"); ar.schermo("marchio", 2200); ar.schermo("buio", 1700); ar.luceScena(0x0a2a14, { intensita: .12, dur: 2200 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.orbita(l, { colore: 0x2fd47a, testo: "☠", n: 5, dur: 700, raggio: .9 });
      await ar.fulmine(a, d, { colore: 0x2fd47a, volte: 4, spessore: 1.4 });
      await ar.raggio(a, d, { colore: 0x2fd47a, spessore: .28, dur: 600 }); ar.esplosione(d, 0x2fd47a, 100, { velocita: 3.6 }); ar.lampo(0x2fd47a, 10, d); ar.scossa = .5; },
    // ---- Pipverus Piton ----
    "pipverus:0": async (ar, l) => { const d = ar.pos(1 - l); ar.fendente(d, { colore: 0x9b7bff, rot: 2.2, scala: .9 }); await ar.attendi(120); ar.fendente(d, { colore: 0x4a3a6a, rot: .9, scala: .9 }); ar.esplosione(d, 0x6a5a9a, 20, { velocita: 1.6 }); await ar.attendi(250); },
    "pipverus:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l), d, { colore: 0x9b4dff, dim: .4, arco: 1.6, dur: 520 }); ar.esplosione(d, 0x7dff6b, 46, { velocita: .9, su: 2.2, gravita: -.5, durata: 1200, dimensione: .18 }); ar.simboli(d, "☠", "#7dff6b", { n: 2, dim: .3 }); },
    "pipverus:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a5a9a"); ar.schermo("buio", 1800); ar.schermo("viola", 1500); ar.luceScena(0x0a0814, { intensita: .1, dur: 1900 }); const t = await ar.teletrasporto(l, { colore: 0x1a1424, dietro: true }); if (!t) return;
      const d = ar.pos(1 - l); for (let k = 0; k < 3; k++) { ar.fendente(d.clone().add(V((k - 1) * .2, 0, 0)), { colore: k === 1 ? 0xffffff : 0x9b7bff, rot: 2.1 + k * .5, scala: 1.7, dur: 480 }); await ar.attendi(90); }
      ar.lampo(0x9b7bff, 8, d); ar.esplosione(d, 0x9b7bff, 60, { velocita: 3 }); ar.scossa = .4; await ar.attendi(400); await t.torna(); },
    // ---- Vikatrix Lestrange ----
    "vikatrix:0": async (ar, l) => { await ar.proiettile(ar.pos(l), ar.pos(1 - l), { colore: 0xd0d0e0, simbolo: "†", dim: .5, arco: .2, dur: 300, ruota: .8 }); ar.esplosione(ar.pos(1 - l), 0xb866ff, 22, { velocita: 2 }); },
    "vikatrix:1": async (ar, l) => { ar.simboli(ar.pos(l), "HA!", "#ff6bd6", { n: 3, dim: .4, su: 1.4 }); await ar.attendi(250); await ar.scatto(l, { k: .88, andata: 140, colore: 0xb866ff, ruota: .6 }); ar.fendente(ar.pos(1 - l), { colore: 0xff6bd6, rot: 2.6, scala: 1.1 }); },
    "vikatrix:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b866ff"); ar.schermo("viola", 2000); ar.schermo("ubriaco", 1600); ar.luceScena(0x2a0a3a, { intensita: .15, dur: 2000 }); await ar.cloni(l, { n: 3, colore: 0xb866ff, dur: 600, carica: true });
      await ar.missili(ar.pos(l), ar.pos(1 - l), { n: 6, colore: 0xb866ff, dur: 520 }); ar.simboli(ar.pos(1 - l), "HA!", "#ff6bd6", { n: 4, dim: .45 });
      await ar.fulmine(ar.pos(l), ar.pos(1 - l), { colore: 0xff6bd6, volte: 2 }); ar.lampo(0xb866ff, 8, ar.pos(1 - l)); ar.scossa = .4; },
    // ---- Alessmione Granger ----
    "alessmione:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l), d, { colore: 0xffe9a8, simbolo: "✧", dim: .4, arco: .6, dur: 400 }); const u = ar._u(1 - l); if (u && !u.occupata) { u.occupata = true; const y0 = u.gruppo.position.y; await ar.anima(500, t => { u.gruppo.position.y = y0 + Math.sin(t * Math.PI) * .6; }); u.occupata = false; } },
    "alessmione:1": async (ar, l) => { const p = ar.pos(l); ar.ondaTerra(p, 0x9fd8ff, 3); ar.simboli(p, "◇", "#9fd8ff", { n: 4, dim: .3 }); await ar.orbita(l, { colore: 0x9fd8ff, testo: "◇", n: 6, dur: 800, raggio: .85 }); },
    "alessmione:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); ar.schermo("incanto", 2000); ar.luceScena(0xf2c14e, { intensita: .6, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l), lettere = ["A", "Ω", "Σ", "λ", "π", "∞", "?", "!"];
      for (let k = 0; k < 8; k++) { ar.proiettile(a.clone().add(V((Math.random() - .5) * 1.2, .5 + Math.random(), 0)), d.clone().add(V((Math.random() - .5) * .6, 0, 0)), { colore: 0xffe9a8, simbolo: lettere[k], dim: .45, arco: (Math.random() - .5) * 1.6, dur: 480, ruota: .3 }); await ar.attendi(70); }
      await ar.attendi(420); ar.esplosione(d, 0xf2c14e, 70, { velocita: 3 }); ar.lampo(0xf2c14e, 8, d); ar.scossa = .35; },
    // ---- Seneverr McGrannit ----
    "seneverr:0": async (ar, l) => { await ar.scatto(l, { k: .75, andata: 160, colore: 0xdfe8ff }); ar.fendente(ar.pos(1 - l), { colore: 0xdfe8ff, rot: 1.6, scala: .6 }); },
    "seneverr:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "MIAO", "#bfe8c8", { n: 1, dim: .45, su: 1.4 }); await ar.vortice(l, { giri: 2, dur: 650, colore: 0x4fd38a }); ar.ondaTerra(p, 0x4fd38a, 3); },
    "seneverr:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fd38a"); ar.schermo("terremoto", 1800); ar.luceScena(0x1a2a1a, { intensita: .3, dur: 1800 }); const d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { ar.colonna(V(d.x + (k - 1.5) * .55, 0, d.z + .5), 0xa0a0a0, { alt: 2.2, larg: .3, dur: 900 }); ar.ondaTerra(V(d.x + (k - 1.5) * .55, .05, d.z + .5), 0xa0a0a0, 2); await ar.attendi(140); }
      await ar.attendi(250); ar.ondaTerra(d, 0x4fd38a, 7); ar.esplosione(d, 0xc0c0c0, 70, { velocita: 2.6, gravita: 3 }); ar.lampo(0x4fd38a, 7, d); ar.scossa = .5; },
    // ---- Diegirius Black ----
    "diegirius:0": async (ar, l) => { await ar.scatto(l, { k: .9, andata: 120, colore: 0x3a3a4a }); const d = ar.pos(1 - l); ar.fendente(d, { colore: 0xffffff, rot: .4, scala: .7 }); ar.fendente(d, { colore: 0xffffff, rot: -.4 + Math.PI, scala: .7 }); },
    "diegirius:1": async (ar, l) => { const p = ar.pos(l); ar.esplosione(V(p.x, .1, p.z), 0x2a2a3a, 50, { velocita: 1, su: 1.6, gravita: -.3, durata: 1200, dimensione: .26 }); ar.simboli(p, "!", "#ff7a45", { n: 2, dim: .4 }); await ar.crescita(l, { scala: 1.25, dur: 600, colore: 0x6a6a8a }); },
    "diegirius:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a8aa8"); ar.schermo("luna", 1900); ar.luceScena(0x0a0a1a, { intensita: .12, dur: 1900 }); ar.simboli(ar.pos(l), "AUUU", "#bfd8ff", { n: 1, dim: .5 });
      await ar.salto(l, { h: 2.2, giri: 1, colore: 0x8a8aa8 }); const d = ar.pos(1 - l); for (let k = 0; k < 3; k++) { ar.fendente(d, { colore: k === 1 ? 0xff7a45 : 0xffffff, rot: 1.2 + k * .8, scala: 1.4 }); await ar.attendi(110); }
      ar.lampo(0xffffff, 7, d); ar.scossa = .45; },
    // ---- Ludraco Malfoy ----
    "ludraco:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l), d, { colore: 0x4fd38a, dim: .35, arco: .4, dur: 360 }); ar.simboli(d, "~", "#9dffc0", { n: 4, dim: .35 }); const u = ar._u(1 - l); if (u && !u.occupata) { u.occupata = true; const r0 = u.gruppo.rotation.z; await ar.anima(500, t => { u.gruppo.rotation.z = r0 + Math.sin(t * 18) * .18 * (1 - t); }); u.occupata = false; } },
    "ludraco:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.simboli(a, "S", "#2fd47a", { n: 1, dim: .5 }); await ar.linea(a, d, 0x2fd47a, { dur: 650, spessore: .06, onde: .9 }); ar.fendente(d, { colore: 0x2fd47a, rot: 2, scala: .8 }); },
    "ludraco:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2fd47a"); ar.schermo("verde", 1800); ar.luceScena(0x0a2a14, { intensita: .2, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { await ar.proiettile(a.clone().add(V(0, .4, 0)), d.clone().add(V((k - 1.5) * .2, 0, 0)), { colore: 0x2fd47a, simbolo: "S", dim: .5, arco: (k % 2 ? 1 : -1) * .9, dur: 300, ruota: .4 }); ar.esplosione(d, 0x2fd47a, 16, { velocita: 1.6 }); }
      ar.lampo(0xc0c0c0, 7, d); ar.scossa = .3; },
    // ---- Ritadora Tonks ----
    "ritadora:0": async (ar, l) => { await ar.getto(ar.pos(l), ar.pos(1 - l), { colore: 0xff6bd6, dur: 500, densita: 4, dimensione: .1, apertura: .2 }); ar.esplosione(ar.pos(1 - l), 0xffffff, 16, { velocita: 1.6 }); },
    "ritadora:1": async (ar, l) => { const p = ar.pos(l); for (const c of [0xff6bd6, 0x3fd8ff, 0xf2c14e, 0xb866ff]) ar.esplosione(p, c, 14, { velocita: 1.4, su: 1.2 }); await ar.vortice(l, { giri: 3, dur: 700, colore: 0xff6bd6 }); },
    "ritadora:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6bd6"); ar.schermo("velocita", 1600); ar.luceScena(0xff6bd6, { intensita: .6, dur: 1700 }); const t = await ar.teletrasporto(l, { colore: 0xff6bd6, dietro: false }); if (!t) return;
      const d = ar.pos(1 - l); await ar.fulmine(t.u.gruppo.position.clone(), d, { colore: 0xff6bd6, volte: 3 }); ar.esplosione(d, 0xff6bd6, 60, { velocita: 3 }); ar.lampo(0xff6bd6, 8, d); ar.scossa = .35; await ar.attendi(300); await t.torna(); },
    // ---- Lollon Weasley ----
    "lollon:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.esplosione(a.clone().add(V(0, .4, 0)), 0xff9a1f, 14, { velocita: 1.2 }); await ar.proiettile(a, d, { colore: 0xff9a1f, dim: .45, arco: (Math.random() < .5 ? -1 : 1) * 1.8, dur: 460 }); ar.esplosione(d, 0xff9a1f, 30, { velocita: 2.2 }); ar.simboli(a, "?!", "#ffe066", { n: 1, dim: .35 }); },
    "lollon:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.pioggia(d, { colore: 0x9dffc0, testo: "@", n: 12, dur: 700, larg: 1.2 }); ar.simboli(d, "@", "#7dff6b", { n: 3, dim: .35 }); },
    "lollon:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff9a1f"); ar.schermo("terremoto", 1800); ar.luceScena(0x2a1a0a, { intensita: .3, dur: 1800 }); const d = ar.pos(1 - l);
      await ar.proiettile(V(d.x - 2, 5, d.z - 1), d, { colore: 0xf4ece8, simbolo: "♜", dim: 1.1, arco: .2, dur: 500, scia: false }); ar.ondaTerra(d, 0xf4ece8, 6); ar.scossa = .35;
      await ar.proiettile(V(d.x + 2, 5, d.z - 1), d, { colore: 0xf2c14e, simbolo: "♛", dim: 1.2, arco: .2, dur: 480, scia: false }); ar.ondaTerra(d, 0xf2c14e, 8); ar.esplosione(d, 0xf2c14e, 70, { velocita: 3 }); ar.lampo(0xf2c14e, 8, d); ar.scossa = .55; },
    // ---- Ginice Weasley ----
    "ginice:0": async (ar, l) => { const a = ar.pos(l).add(V(0, .4, 0)), d = ar.pos(1 - l); for (let k = 0; k < 3; k++) { ar.proiettile(a, d, { colore: 0x6a6a8a, simbolo: "ᴥ", dim: .35, arco: (k - 1) * 1.3, dur: 440 }); await ar.attendi(90); } await ar.attendi(380); ar.esplosione(d, 0x9fd8ff, 20, { velocita: 1.6 }); },
    "ginice:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); for (let k = 0; k < 2; k++) { await ar.proiettile(a, d, { colore: 0x5a4a3a, dim: .5, arco: .3, dur: 330 }); ar.esplosione(d, 0xffb347, 22, { velocita: 2.2 }); ar.scossa = .15; } },
    "ginice:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e46"); ar.schermo("velocita", 1600); ar.luceScena(0x3a0a0a, { intensita: .3, dur: 1700 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.salto(l, { h: 1.6, giri: 0, sulBersaglio: false, colore: 0xff2e46 }); await ar.proiettile(a.clone().add(V(0, .6, 0)), d, { colore: 0xff2e46, dim: 1, arco: 1.2, dur: 520 });
      ar.esplosione(d, 0xff2e46, 80, { velocita: 3.4 }); ar.ondaTerra(d, 0xff2e46, 6); ar.lampo(0xff2e46, 8, d); ar.scossa = .45; },
    // ---- Tizievil Paciock ----
    "tizievil:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.linea(V(d.x - .8, 0, d.z + .6), d.clone(), 0x4fd38a, { dur: 450, spessore: .07, onde: .6 }); ar.fendente(d, { colore: 0x7dff6b, rot: 1.2, scala: .8 }); ar.esplosione(d, 0x7dff6b, 18, { velocita: 1.4 }); },
    "tizievil:1": async (ar, l) => { const p = ar.pos(l); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; ar.esplosione(V(p.x + Math.cos(a) * .7, .1, p.z + Math.sin(a) * .45), 0x4fd38a, 6, { velocita: .5, su: 2.4, gravita: -.4, durata: 1000 }); } ar.simboli(p, "❦", "#7dff6b", { n: 5, dim: .3, su: 1.5 }); await ar.colonna(p, 0x4fd38a, { alt: 2.6 }); },
    "tizievil:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); ar.schermo("dorato", 1800); ar.luceScena(0xf2c14e, { intensita: .7, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.proiettile(V(a.x, 5, a.z), a.clone().add(V(0, .6, 0)), { colore: 0xffe9a8, simbolo: "†", dim: 1, arco: 0, dur: 450, scia: true }); ar.lampo(0xf2c14e, 8, a);
      await ar.scatto(l, { k: .85, andata: 160, colore: 0xf2c14e }); ar.fendente(d, { colore: 0xf2c14e, rot: 2.2, scala: 2, dur: 520 }); ar.esplosione(d, 0xffe9a8, 60, { velocita: 3 }); ar.scossa = .45;
      await ar.getto(d, a, { colore: 0x7dff6b, dur: 450, densita: 4 }); },
    // ---- Auroruna ----
    "auroruna:0": async (ar, l) => { await ar.proiettile(ar.pos(l), ar.pos(1 - l), { colore: 0xdfe8ff, simbolo: "☾", dim: .5, arco: .6, dur: 440, ruota: .2 }); ar.esplosione(ar.pos(1 - l), 0xdfe8ff, 20, { velocita: 1.4 }); },
    "auroruna:1": async (ar, l) => { const d = ar.pos(1 - l); ar.esplosione(d, 0xffffff, 30, { velocita: .7, su: .6, gravita: 0, durata: 1300, dimensione: .14 }); ar.simboli(d, "?", "#dfe8ff", { n: 4, dim: .35 }); await ar.orbita(1 - l, { colore: 0xb866ff, testo: "✧", n: 5, dur: 800, raggio: .8 }); },
    "auroruna:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#bfd8ff"); ar.schermo("patrono", 2200); ar.luceScena(0xdfe8ff, { intensita: 1, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.esplosione(a.clone().add(V(0, .5, 0)), 0xdfe8ff, 50, { velocita: 1.5, su: 1.5, gravita: -.3, durata: 1200 }); let p = a.clone().add(V(0, .5, 0));
      for (let k = 1; k <= 3; k++) { const q = a.clone().lerp(d, k / 3); q.y = d.y; await ar.proiettile(p, q, { colore: 0xbfe8ff, dim: 1, arco: 1.3, dur: 380 }); ar.ondaTerra(V(q.x, .05, q.z), 0xbfe8ff, 3); p = q; }
      ar.esplosione(d, 0xdfe8ff, 80, { velocita: 3 }); ar.lampo(0xdfe8ff, 10, d); ar.scossa = .35; },
    // ---- Giulifleur ----
    "giulifleur:0": async (ar, l) => { await ar.getto(ar.pos(l), ar.pos(1 - l), { colore: 0x4c95ff, dur: 600, densita: 5, dimensione: .16 }); ar.esplosione(ar.pos(1 - l), 0x9fd8ff, 20, { velocita: 1.6 }); },
    "giulifleur:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "✧", "#bfd8ff", { n: 5, dim: .3, su: 1.5 }); ar.ondaTerra(p, 0x4c95ff, 3); await ar.orbita(l, { colore: 0x9fd8ff, testo: "♥", n: 5, dur: 800, raggio: .85 }); },
    "giulifleur:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4c95ff"); ar.schermo("incanto", 2000); ar.luceScena(0x4c95ff, { intensita: .6, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.colonna(a, 0x4c95ff, { alt: 3.5, larg: .45, dur: 700 });
      for (const c of [0xff3344, 0x4fd38a, 0x4c95ff]) { ar.proiettile(a.clone().add(V(0, 1.2, 0)), d, { colore: c, dim: .7, arco: 1.4, dur: 560 }); await ar.attendi(140); }
      await ar.attendi(420); ar.esplosione(d, 0x9fd8ff, 80, { velocita: 3.2 }); ar.lampo(0x4c95ff, 8, d); ar.scossa = .4; },

    // ================= DEMONI =================
    // ---- Lollifer ----
    "lollifer:0": async (ar, l) => { await ar.scatto(l, { k: .85, andata: 150, colore: 0xff2e2e }); const d = ar.pos(1 - l); for (let k = 0; k < 3; k++) ar.fendente(d.clone().add(V((k - 1) * .15, 0, 0)), { colore: 0xff3a2a, rot: 2.2, scala: .8 }); ar.esplosione(d, 0xff3a2a, 24, { velocita: 2 }); },
    "lollifer:1": async (ar, l) => { const p = ar.pos(l); ar.esplosione(p.clone().add(V(0, .5, 0)), 0x1a0a0a, 50, { velocita: 1.2, su: 1.2, gravita: .4, durata: 1200, dimensione: .22 }); await ar.salto(l, { h: 2.2, giri: 0, colore: 0x2a0a0a }); ar.fendente(ar.pos(1 - l), { colore: 0xff2e2e, rot: 1.8, scala: 1.3 }); ar.lampo(0xff2e2e, 5, ar.pos(1 - l)); },
    "lollifer:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e2e"); ar.schermo("inferno", 2200); ar.schermo("rosso", 1600); ar.luceScena(0x3a0404, { intensita: .2, dur: 2200 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.orbita(l, { colore: 0xff2e2e, testo: "♆", n: 4, dur: 600, raggio: .9 });
      await ar.proiettile(V(d.x, 6, d.z), d, { colore: 0xff2e2e, dim: 1.5, arco: 0, dur: 600 });
      ar.ondaTerra(d, 0xff2e2e, 9); ar.colonna(d, 0xff3a2a, { alt: 4.5, larg: .7 }); ar.esplosione(d, 0xff3a2a, 110, { velocita: 3.8, su: 1.4, durata: 1300 }); ar.esplosione(d, 0x1a0a0a, 40, { velocita: 1.4, su: 2, gravita: -.4, durata: 1400, dimensione: .2 }); ar.lampo(0xff2e2e, 10, d); ar.scossa = .55; },
    // ---- Samuzebub ----
    "samuzebub:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); for (let k = 0; k < 5; k++) { ar.proiettile(a.clone().add(V(0, .4, 0)), d.clone().add(V((Math.random() - .5) * .5, 0, 0)), { colore: 0x3a3a2a, simbolo: "•", dim: .25, arco: (Math.random() - .5) * 2, dur: 420 }); await ar.attendi(50); } await ar.attendi(350); ar.esplosione(d, 0x6a6a3a, 20, { velocita: 1.6 }); },
    "samuzebub:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "♛", "#f2c14e", { n: 2, dim: .4, su: 1.4 }); ar.ondaTerra(p, 0xf2c14e, 3); await ar.orbita(l, { colore: 0x6a6a3a, testo: "•", n: 10, dur: 900, raggio: .9 }); },
    "samuzebub:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c9a13a"); ar.schermo("buio", 2000); ar.schermo("corona", 1600); ar.luceScena(0x1a1404, { intensita: .15, dur: 2000 }); const d = ar.pos(1 - l);
      await ar.pioggia(d, { colore: 0x4a4a2a, testo: "•", n: 30, dur: 900, larg: 1.6 });
      await ar.vortice(1 - l, { giri: 3, dur: 700, colore: 0x6a6a3a });
      ar.esplosione(d, 0xc9a13a, 80, { velocita: 3 }); ar.simboli(d, "♛", "#f2c14e", { n: 3, dim: .5 }); ar.lampo(0xc9a13a, 8, d); ar.scossa = .4; },
    // ---- Simothan ----
    "simothan:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.linea(a, d, 0x1fb3c4, { dur: 420, spessore: .1, onde: .7 }); ar.fendente(d, { colore: 0x3fd8ff, rot: .6, scala: 1 }); ar.esplosione(d, 0x3fd8ff, 26, { velocita: 2 }); },
    "simothan:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "◆", "#3fd8ff", { n: 5, dim: .3 }); await ar.orbita(l, { colore: 0x1fb3c4, testo: "◆", n: 8, dur: 800, raggio: .85 }); ar.ondaTerra(p, 0x1fb3c4, 3); },
    "simothan:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#1fb3c4"); ar.schermo("mare", 2200); ar.schermo("terremoto", 1600); ar.luceScena(0x04202a, { intensita: .2, dur: 2200 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { ar.colonna(V(d.x + (k - 1) * .6, 0, d.z + .4), 0x1fb3c4, { alt: 3, larg: .35, dur: 900 }); await ar.attendi(130); }
      await ar.getto(a, d, { colore: 0x3fd8ff, dur: 700, densita: 8, dimensione: .2, apertura: .35 });
      ar.ondaTerra(d, 0x3fd8ff, 9); ar.esplosione(d, 0x9fefff, 100, { velocita: 3.4, gravita: 3 }); ar.lampo(0x1fb3c4, 9, d); ar.scossa = .55; },
    // ---- Alissith ----
    "alissith:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.proiettile(a, d, { colore: 0xb866ff, simbolo: "♥", dim: .45, arco: .5, dur: 380 }); ar.esplosione(d, 0xb866ff, 22, { velocita: 1.6 }); await ar.getto(d, a, { colore: 0xd08cff, dur: 380, densita: 3, dimensione: .1, apertura: .1 }); },
    "alissith:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(d, "☾", "#d08cff", { n: 3, dim: .4 }); ar.esplosione(d, 0x2a0a3a, 40, { velocita: .6, su: .4, gravita: 0, durata: 1300, dimensione: .2 }); await ar.orbita(1 - l, { colore: 0xb866ff, testo: "✧", n: 6, dur: 800, raggio: .8 }); },
    "alissith:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b866ff"); ar.schermo("luna", 2200); ar.schermo("viola", 1700); ar.luceScena(0x14041e, { intensita: .1, dur: 2200 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.proiettile(a.clone().add(V(0, 2.5, 0)), a.clone().add(V(0, 1.6, 0)), { colore: 0x2a0a3a, simbolo: "☾", dim: 1.3, arco: 0, dur: 500 });
      await ar.raggio(a.clone().add(V(0, 1.6, 0)), d, { colore: 0xb866ff, spessore: .26, dur: 620 }); ar.esplosione(d, 0xb866ff, 90, { velocita: 3.4 }); ar.lampo(0xb866ff, 9, d); ar.scossa = .45;
      await ar.getto(d, a, { colore: 0xd08cff, dur: 500, densita: 5 }); },
    // ---- Mauriphomet ----
    "mauriphomet:0": async (ar, l) => { await ar.scatto(l, { k: .88, andata: 140, colore: 0x8a5a3a, ruota: .1 }); ar.fendente(ar.pos(1 - l), { colore: 0xffb347, rot: 1.6, scala: .9 }); ar.esplosione(ar.pos(1 - l), 0x8a5a3a, 24, { velocita: 2.2 }); },
    "mauriphomet:1": async (ar, l) => { const d = ar.pos(1 - l); ar.colonna(d, 0x2a0a14, { alt: 3, larg: .5 }); await ar.simboli(d.clone().add(V(0, .7, 0)), "⛧", "#ff3a2a", { n: 1, dim: .9, su: 1, durata: 1000 }); ar.esplosione(d, 0x6a1a2a, 24, { velocita: .8, su: -.6, gravita: 1.5, durata: 900 }); },
    "mauriphomet:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6a2a"); ar.schermo("pentacolo", 2200); ar.schermo("calore", 1600); ar.luceScena(0x3a0a04, { intensita: .3, dur: 2100 }); const d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { const ang = k / 5 * Math.PI * 2 - Math.PI / 2; ar.colonna(V(d.x + Math.cos(ang) * .8, 0, d.z + Math.sin(ang) * .5), 0xff6a2a, { alt: 2.4, larg: .25, dur: 900 }); await ar.attendi(110); }
      await ar.attendi(200); ar.colonna(d, 0xff3a2a, { alt: 4.5, larg: .7 }); ar.esplosione(d, 0xff6a2a, 90, { velocita: 3.2, su: 1.6, durata: 1200 }); ar.lampo(0xff6a2a, 9, d); ar.scossa = .45; },
    // ---- Ludomodeus ----
    "ludomodeus:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "♥", "#ff4f8a", { n: 3, dim: .3 }); await ar.proiettile(ar.pos(l), d, { colore: 0xff4f8a, dim: .45, arco: .8, dur: 400 }); ar.esplosione(d, 0xff4f8a, 22, { velocita: 1.8 }); },
    "ludomodeus:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .4, 0)), d, { colore: 0xffffff, simbolo: "⚅", dim: .7, arco: 1.4, dur: 520, ruota: 1.2 }); ar.esplosione(d, 0xf2c14e, 34, { velocita: 2.4 }); ar.simboli(d, Math.random() < .5 ? "6!" : "1?", "#f2c14e", { n: 1, dim: .45 }); },
    "ludomodeus:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff4f8a"); ar.schermo("ubriaco", 2000); ar.schermo("soldi", 1600); ar.luceScena(0x3a0a1a, { intensita: .25, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l), segni = ["♥", "♠", "♦", "♣"];
      for (let k = 0; k < 4; k++) { await ar.proiettile(a.clone().add(V(0, .5, 0)), d.clone().add(V((k - 1.5) * .2, 0, 0)), { colore: k % 2 ? 0x1a1a1a : 0xff2e46, simbolo: segni[k], dim: .6, arco: (k % 2 ? 1 : -1) * 1.1, dur: 300, ruota: .6 }); ar.esplosione(d, 0xff4f8a, 18, { velocita: 1.8 }); }
      ar.lampo(0xff4f8a, 8, d); ar.scossa = .4; },
    // ---- Tiziazel ----
    "tiziazel:0": async (ar, l) => { await ar.scatto(l, { k: .9, andata: 110, colore: 0x8a0a0a, ruota: .6 }); const d = ar.pos(1 - l); ar.fendente(d, { colore: 0xd0d0e0, rot: 2.4, scala: .9 }); ar.esplosione(d, 0xb01020, 18, { velocita: 1.8 }); },
    "tiziazel:1": async (ar, l) => { const p = ar.pos(l); ar.esplosione(V(p.x, .1, p.z), 0x1a0a0a, 60, { velocita: 1, su: 1.6, gravita: -.3, durata: 1300, dimensione: .28 }); await ar.attendi(400); },
    "tiziazel:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b01020"); ar.schermo("tagli", 1800); ar.schermo("buio", 1600); ar.luceScena(0x1a0404, { intensita: .1, dur: 1900 }); const t = await ar.teletrasporto(l, { colore: 0x1a0a0a, dietro: true }); if (!t) return;
      const d = ar.pos(1 - l); for (let k = 0; k < 4; k++) { ar.fendente(d.clone().add(V((k - 1.5) * .15, 0, 0)), { colore: k === 3 ? 0xffffff : 0xb01020, rot: 1.8 + k * .6, scala: 1.6, dur: 420 }); await ar.attendi(80); }
      ar.lampo(0xb01020, 8, d); ar.esplosione(d, 0xb01020, 60, { velocita: 3 }); ar.scossa = .45; await ar.attendi(350); await t.torna(); },
    // ---- Aurorrigan ----
    "aurorrigan:0": async (ar, l) => { await ar.proiettile(ar.pos(l), ar.pos(1 - l), { colore: 0x2a2a3a, simbolo: "➶", dim: .5, arco: .2, dur: 320, ruota: .2 }); ar.esplosione(ar.pos(1 - l), 0x6a6a8a, 18, { velocita: 1.8 }); },
    "aurorrigan:1": async (ar, l) => { await ar.missili(ar.pos(l), ar.pos(1 - l), { n: 6, colore: 0x1a1a24, dur: 520 }); ar.simboli(ar.pos(1 - l), "CRA", "#c0c0d0", { n: 2, dim: .35 }); },
    "aurorrigan:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e0203a"); ar.schermo("rosso", 2000); ar.schermo("luna", 1600); ar.luceScena(0x2a0408, { intensita: .15, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.cloni(l, { n: 3, colore: 0x1a1a24, dur: 600, carica: true });
      await ar.missili(a, d, { n: 10, colore: 0x1a1a24, dur: 600 }); ar.simboli(d, "CRA", "#c0c0d0", { n: 4, dim: .45 });
      await ar.raggio(a, d, { colore: 0xe0203a, spessore: .2, dur: 520 }); ar.esplosione(d, 0xe0203a, 80, { velocita: 3.2 }); ar.lampo(0xe0203a, 8, d); ar.scossa = .4; },
    // ---- Pipmon ----
    "pipmon:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.proiettile(a, d, { colore: 0xf2c14e, simbolo: "●", dim: .35, arco: .3, dur: 320, ruota: .8 }); ar.esplosione(d, 0xf2c14e, 16, { velocita: 1.6 }); await ar.getto(d, a, { colore: 0xffe066, dur: 340, densita: 2, dimensione: .1, apertura: .1 }); },
    "pipmon:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.simboli(a, "$", "#f2c14e", { n: 3, dim: .4 }); await ar.linea(a, d, 0xf2c14e, { dur: 500, spessore: .05, onde: .5 }); ar.esplosione(d, 0xf2c14e, 26, { velocita: 2 }); await ar.getto(d, a, { colore: 0xffe066, dur: 400, densita: 4, dimensione: .12 }); },
    "pipmon:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); ar.schermo("soldi", 2000); ar.schermo("oro", 1600); ar.luceScena(0x2a1a04, { intensita: .5, dur: 2000 }); const d = ar.pos(1 - l);
      await ar.pioggia(d, { colore: 0xf2c14e, testo: "●", n: 26, dur: 900, larg: 1.4 });
      ar.esplosione(d, 0xf2c14e, 70, { velocita: 3 }); ar.simboli(d, "$", "#ffe066", { n: 5, dim: .45 }); ar.lampo(0xf2c14e, 8, d); ar.scossa = .35; },
    // ---- Diegial ----
    "diegial:0": async (ar, l) => { await ar.scatto(l, { k: .85, andata: 150, colore: 0xff3a2a }); ar.esplosione(ar.pos(1 - l), 0xff6a2a, 30, { velocita: 2.4 }); ar.scossa = .12; },
    "diegial:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "!!", "#ff3a2a", { n: 2, dim: .45 }); ar.colonna(p, 0xff3a2a, { alt: 2.6, larg: .4 }); await ar.crescita(l, { scala: 1.25, dur: 600, colore: 0xff3a2a }); },
    "diegial:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3a2a"); ar.schermo("inferno", 1900); ar.schermo("crepe", 1500); ar.luceScena(0x3a0804, { intensita: .3, dur: 1900 }); const d = ar.pos(1 - l);
      await ar.salto(l, { h: 2, giri: 1, colore: 0xff3a2a }); ar.ondaTerra(d, 0xff6a2a, 8);
      for (let k = 0; k < 3; k++) { ar.colonna(V(d.x + (k - 1) * .5, 0, d.z + .3), 0xff6a2a, { alt: 2.6, larg: .3, dur: 800 }); await ar.attendi(100); }
      ar.esplosione(d, 0xff3a2a, 90, { velocita: 3.4 }); ar.lampo(0xff3a2a, 9, d); ar.scossa = .5; },
    // ---- Ritacubus ----
    "ritacubus:0": async (ar, l) => { await ar.scatto(l, { k: .82, andata: 150, colore: 0xff6bd6, ruota: .5 }); ar.fendente(ar.pos(1 - l), { colore: 0xff6bd6, rot: 2, scala: .7 }); },
    "ritacubus:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "♥", "#ff6bd6", { n: 4, dim: .35, su: 1.4 }); await ar.proiettile(ar.pos(l), d, { colore: 0xff6bd6, simbolo: "♥", dim: .6, arco: .6, dur: 420 }); await ar.orbita(1 - l, { colore: 0xff6bd6, testo: "♥", n: 5, dur: 700, raggio: .7 }); },
    "ritacubus:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6bd6"); ar.schermo("viola", 1800); ar.schermo("fiori", 1500); ar.luceScena(0x3a0a2a, { intensita: .3, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.vortice(l, { giri: 3, dur: 650, colore: 0xff6bd6 }); await ar.cloni(l, { n: 2, colore: 0xff6bd6, dur: 500, carica: true });
      await ar.fulmine(a, d, { colore: 0xff6bd6, volte: 2 }); ar.esplosione(d, 0xff6bd6, 60, { velocita: 2.8 }); ar.lampo(0xff6bd6, 7, d); ar.scossa = .3;
      await ar.getto(d, a, { colore: 0xff9be0, dur: 450, densita: 4 }); },
    // ---- Alistaroth ----
    "alistaroth:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l), d, { colore: 0xe0203a, simbolo: "◆", dim: .4, arco: .4, dur: 380, ruota: .4 }); ar.esplosione(d, 0xe0203a, 20, { velocita: 1.6 }); },
    "alistaroth:1": async (ar, l) => { const p = ar.pos(l); ar.ondaTerra(p, 0xe0203a, 3); ar.simboli(p, "◆", "#ff4f6a", { n: 4, dim: .3 }); await ar.orbita(l, { colore: 0xe0203a, testo: "◆", n: 7, dur: 800, raggio: .85 }); },
    "alistaroth:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e0203a"); ar.schermo("corona", 2000); ar.schermo("rosso", 1500); ar.luceScena(0x3a0408, { intensita: .3, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.proiettile(a.clone().add(V(0, 1.2, 0)), d.clone().add(V(0, 1.4, 0)), { colore: 0xf2c14e, simbolo: "♛", dim: 1, arco: 1, dur: 600 });
      await ar.proiettile(d.clone().add(V(0, 1.4, 0)), d, { colore: 0xe0203a, dim: .9, arco: 0, dur: 260 });
      ar.ondaTerra(d, 0xe0203a, 7); ar.esplosione(d, 0xe0203a, 80, { velocita: 3 }); ar.lampo(0xe0203a, 8, d); ar.scossa = .4; },
    // ---- Giulimaah ----
    "giulimaah:0": async (ar, l) => { await ar.proiettile(ar.pos(l).add(V(0, .4, 0)), ar.pos(1 - l), { colore: 0xff4f6a, simbolo: "♪", dim: .5, arco: .8, dur: 400, ruota: .3 }); ar.esplosione(ar.pos(1 - l), 0xff4f6a, 18, { velocita: 1.6 }); },
    "giulimaah:1": async (ar, l) => { const a = ar.pos(l).add(V(0, .4, 0)), d = ar.pos(1 - l); for (const s of ["♪", "♫"]) { await ar.proiettile(a, d, { colore: 0xff4f6a, simbolo: s, dim: .55, arco: s === "♪" ? -1 : 1, dur: 340 }); ar.esplosione(d, 0xff4f6a, 16, { velocita: 1.8 }); } },
    "giulimaah:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff4f6a"); ar.schermo("rosso", 1800); ar.luceScena(0x3a0a14, { intensita: .3, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a, "♫", "#ff4f6a", { n: 6, dim: .4, su: 1.6 }); for (let k = 0; k < 3; k++) { ar.ondaTerra(a.clone().lerp(d, (k + 1) / 3), 0xff4f6a, 4); await ar.attendi(160); }
      ar.esplosione(d, 0xff4f6a, 70, { velocita: 3 }); ar.lampo(0xff4f6a, 7, d); ar.scossa = .35; },
    // ---- Vikamashtu ----
    "vikamashtu:0": async (ar, l) => { await ar.getto(ar.pos(l), ar.pos(1 - l), { colore: 0xff7a45, dur: 460, densita: 4, dimensione: .12, apertura: .15 }); ar.esplosione(ar.pos(1 - l), 0xffb347, 16, { velocita: 1.4 }); },
    "vikamashtu:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await Promise.all([ar.proiettile(a, d, { colore: 0xff7a45, dim: .45, arco: -1, dur: 440 }), ar.proiettile(a, d, { colore: 0xffb347, dim: .45, arco: 1, dur: 440 })]); ar.esplosione(d, 0xff7a45, 34, { velocita: 1.2, su: 1.6, gravita: -.4, durata: 1000 }); },
    "vikamashtu:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7a45"); ar.schermo("calore", 1800); ar.schermo("inferno", 1500); ar.luceScena(0xff4a1a, { intensita: .6, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.getto(a, d, { colore: 0xff7a45, dur: 800, densita: 8, dimensione: .2, apertura: .3 }); ar.colonna(d, 0xff7a45, { alt: 3.5, larg: .6 });
      ar.esplosione(d, 0xff7a45, 80, { velocita: 3, su: 1.5 }); ar.lampo(0xff7a45, 8, d); ar.scossa = .35; },
    // ---- Senecate ----
    "senecate:0": async (ar, l) => { await ar.scatto(l, { k: .78, andata: 170, colore: 0x2fd47a }); ar.esplosione(ar.pos(1 - l), 0x8a6a3a, 20, { velocita: 1.8 }); ar.simboli(ar.pos(1 - l), "📖", "#dfe8c8", { n: 1, dim: .4 }); },
    "senecate:1": async (ar, l) => { const p = ar.pos(l); for (let k = 0; k < 6; k++) { const ang = k / 6 * Math.PI * 2; ar.esplosione(V(p.x + Math.cos(ang) * .7, .1, p.z + Math.sin(ang) * .45), 0x2fd47a, 6, { velocita: .5, su: 2.4, gravita: -.4, durata: 1000 }); } ar.simboli(p, "❦", "#7dff6b", { n: 4, dim: .3, su: 1.5 }); await ar.colonna(p, 0x2fd47a, { alt: 2.6 }); },
    "senecate:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2fd47a"); ar.schermo("luna", 1900); ar.schermo("verde", 1500); ar.luceScena(0x0a2a14, { intensita: .25, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { await ar.proiettile(a.clone().add(V((k - 1) * .5, 1.4, 0)), d, { colore: 0xdfe8ff, simbolo: "☾", dim: .6, arco: (k - 1) * .8, dur: 360 }); ar.esplosione(d, 0x2fd47a, 22, { velocita: 1.8 }); }
      ar.lampo(0x2fd47a, 7, d); ar.scossa = .3; await ar.getto(d, a, { colore: 0x7dff6b, dur: 450, densita: 4 }); },
    // ================= MESTIERI =================
    // ---- Ludhacker ----
    "ludhacker:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); for (let k = 0; k < 4; k++) { ar.proiettile(a.clone().add(V(0, .4, 0)), d, { colore: 0x39ff6a, simbolo: k % 2 ? "1" : "0", dim: .35, arco: (k - 1.5) * .6, dur: 380 }); await ar.attendi(60); } await ar.attendi(320); ar.esplosione(d, 0x39ff6a, 18, { velocita: 1.6 }); await ar.getto(d, a, { colore: 0x39ff6a, dur: 340, densita: 2, dimensione: .1, apertura: .1 }); },
    "ludhacker:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.simboli(d, "****", "#39ff6a", { n: 2, dim: .35 }); await ar.linea(a, d, 0x39ff6a, { dur: 520, spessore: .05, onde: .3 }); ar.esplosione(d, 0x39ff6a, 26, { velocita: 2 }); await ar.getto(d, a, { colore: 0x9dffb8, dur: 380, densita: 3, dimensione: .1 }); },
    "ludhacker:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#39ff6a"); ar.schermo("verde", 2200); ar.schermo("laser", 1500); ar.luceScena(0x042a0a, { intensita: .15, dur: 2200 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.pioggia(d, { colore: 0x39ff6a, testo: "1", n: 24, dur: 800, larg: 1.4 }); ar.simboli(d, "ERROR", "#ff3344", { n: 2, dim: .45 });
      await ar.fulmine(a, d, { colore: 0x39ff6a, volte: 3 }); ar.esplosione(d, 0x39ff6a, 90, { velocita: 3.4 }); ar.lampo(0x39ff6a, 9, d); ar.scossa = .45; },
    // ---- Lollinista ----
    "lollinista:0": async (ar, l) => { const a = ar.pos(l).add(V(0, .4, 0)), d = ar.pos(1 - l); await ar.proiettile(a, d, { colore: 0xf4ece8, simbolo: "♩", dim: .6, arco: .7, dur: 400, ruota: .3 }); ar.esplosione(d, 0xf2c14e, 26, { velocita: 2 }); ar.ondaTerra(d, 0xf4ece8, 2); },
    "lollinista:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "♪", "#f2c14e", { n: 6, dim: .35, su: 1.6 }); await ar.orbita(l, { colore: 0xf2c14e, testo: "♫", n: 6, dur: 900, raggio: .9 }); ar.ondaTerra(p, 0xf2c14e, 3); },
    "lollinista:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); ar.schermo("dorato", 2200); ar.schermo("corona", 1600); ar.luceScena(0x2a1a04, { intensita: .4, dur: 2200 }); const a = ar.pos(l), d = ar.pos(1 - l), note = ["♩", "♪", "♫", "♬"];
      for (let k = 0; k < 8; k++) { ar.proiettile(a.clone().add(V((Math.random() - .5) * 1.2, .5 + Math.random(), 0)), d.clone().add(V((Math.random() - .5) * .5, 0, 0)), { colore: k % 2 ? 0xf2c14e : 0xf4ece8, simbolo: note[k % 4], dim: .55, arco: (Math.random() - .5) * 1.6, dur: 460 }); await ar.attendi(70); }
      await ar.attendi(400); ar.ondaTerra(d, 0xf2c14e, 8); ar.esplosione(d, 0xf2c14e, 100, { velocita: 3.6 }); ar.lampo(0xf2c14e, 10, d); ar.scossa = .5; },
    // ---- Tiziegista ----
    "tiziegista:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(d, "CIAK", "#f4ece8", { n: 1, dim: .5 }); await ar.scatto(l, { k: .8, andata: 150, colore: 0xf4ece8 }); ar.fendente(d, { colore: 0xf4ece8, rot: 0, scala: .9 }); },
    "tiziegista:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "☕", "#c08a5a", { n: 2, dim: .4 }); ar.ondaTerra(p, 0xf2c14e, 3); await ar.orbita(l, { colore: 0xf2c14e, testo: "✦", n: 6, dur: 800, raggio: .85 }); },
    "tiziegista:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f4ece8"); ar.schermo("bn", 2000); ar.schermo("bianco", 900); ar.luceScena(0xffffff, { intensita: .6, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d, "AZIONE!", "#f2c14e", { n: 1, dim: .6, su: 1.2 }); await ar.attendi(300);
      for (let k = 0; k < 3; k++) { await ar.proiettile(V(d.x + (k - 1) * 2, 5, d.z - 1), d, { colore: [0xff3344, 0xf2c14e, 0x3fd8ff][k], dim: .9, arco: .2, dur: 380 }); ar.esplosione(d, [0xff3344, 0xf2c14e, 0x3fd8ff][k], 40, { velocita: 2.6 }); }
      ar.lampo(0xffffff, 9, d); ar.scossa = .45; },
    // ---- Alispia ----
    "alispia:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.raggio(ar.pos(l), d, { colore: 0xff2e46, spessore: .03, dur: 260 }); await ar.proiettile(ar.pos(l), d, { colore: 0xd0d0e0, dim: .2, arco: 0, dur: 160 }); ar.esplosione(d, 0xd0d0e0, 18, { velocita: 2 }); },
    "alispia:1": async (ar, l) => { const p = ar.pos(l); ar.esplosione(V(p.x, .1, p.z), 0x2a2a3a, 50, { velocita: 1, su: 1.4, gravita: -.3, durata: 1200, dimensione: .24 }); ar.simboli(p, "?", "#c0c0d0", { n: 3, dim: .35 }); await ar.attendi(400); },
    "alispia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e46"); ar.schermo("buio", 2000); ar.schermo("allarme", 1500); ar.luceScena(0x0a0408, { intensita: .1, dur: 2000 }); const t = await ar.teletrasporto(l, { colore: 0x1a1a24, dietro: true }); if (!t) return;
      const d = ar.pos(1 - l); for (let k = 0; k < 3; k++) { ar.raggio(t.u.gruppo.position.clone(), d.clone().add(V((k - 1) * .15, 0, 0)), { colore: 0xff2e46, spessore: .04, dur: 220 }); await ar.attendi(90); }
      ar.fendente(d, { colore: 0xffffff, rot: 2.3, scala: 1.8, dur: 460 }); ar.esplosione(d, 0xff2e46, 70, { velocita: 3 }); ar.lampo(0xff2e46, 8, d); ar.scossa = .45; await ar.attendi(350); await t.torna(); },
    // ---- Senebroker ----
    "senebroker:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "☎", "#f4ece8", { n: 2, dim: .4 }); await ar.proiettile(ar.pos(l), d, { colore: 0xf2c14e, dim: .4, arco: .5, dur: 380 }); ar.esplosione(d, 0xf2c14e, 20, { velocita: 1.8 }); },
    "senebroker:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(d, "▼", "#ff3344", { n: 4, dim: .45, su: -.6 }); ar.esplosione(d, 0xff3344, 26, { velocita: .8, su: -.6, gravita: 1.5, durata: 900 }); await ar.attendi(500); },
    "senebroker:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); ar.schermo("soldi", 2000); ar.schermo("oro", 1500); ar.luceScena(0x2a1a04, { intensita: .4, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d, "▼", "#ff3344", { n: 5, dim: .5, su: -.8 }); await ar.pioggia(d, { colore: 0x4fd38a, testo: "$", n: 20, dur: 800, larg: 1.3 });
      ar.esplosione(d, 0xf2c14e, 70, { velocita: 3 }); ar.lampo(0xf2c14e, 8, d); ar.scossa = .35; await ar.getto(d, a, { colore: 0xf2c14e, dur: 480, densita: 5 }); },
    // ---- Maurialpinista ----
    "maurialpinista:0": async (ar, l) => { await ar.scatto(l, { k: .8, andata: 160, colore: 0xe0a33a, ruota: .2 }); ar.fendente(ar.pos(1 - l), { colore: 0xc0c8d0, rot: 2.4, scala: .9 }); ar.esplosione(ar.pos(1 - l), 0xc0c8d0, 22, { velocita: 2 }); },
    "maurialpinista:1": async (ar, l) => { const p = ar.pos(l); await ar.orbita(l, { colore: 0xffd04a, testo: "∞", n: 5, dur: 800, raggio: .85 }); ar.ondaTerra(p, 0xffd04a, 3); },
    "maurialpinista:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#dfe8ff"); ar.schermo("tempesta", 2000); ar.schermo("terremoto", 1600); ar.luceScena(0xdfe8ff, { intensita: .7, dur: 2000 }); const d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(V(d.x - 3 + Math.random(), 4 + Math.random() * 2, d.z - 1), d.clone().add(V((Math.random() - .5) * .8, 0, 0)), { colore: 0xf4f8ff, dim: .5 + Math.random() * .5, arco: .3, dur: 520 }); await ar.attendi(80); }
      await ar.attendi(400); ar.ondaTerra(d, 0xf4f8ff, 9); ar.esplosione(d, 0xf4f8ff, 110, { velocita: 3, gravita: 2.5, dimensione: .16 }); ar.lampo(0xdfe8ff, 9, d); ar.scossa = .55; },
    // ---- Pipciatore ----
    "pipciatore:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, -.3, 0)), d, { colore: 0xffffff, simbolo: "⚽", dim: .5, arco: 1.2, dur: 420, ruota: 1 }); ar.esplosione(d, 0xffffff, 22, { velocita: 2 }); },
    "pipciatore:1": async (ar, l) => { await ar.salto(l, { h: 1.8, giri: 1, colore: 0xf2c14e }); const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, 1, 0)), d, { colore: 0xffffff, simbolo: "⚽", dim: .55, arco: -.4, dur: 260, ruota: 1.4 }); ar.esplosione(d, 0xf2c14e, 34, { velocita: 2.6 }); ar.scossa = .15; },
    "pipciatore:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); ar.schermo("velocita", 1800); ar.luceScena(0xf2c14e, { intensita: .5, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.scatto(l, { k: .5, andata: 200, colore: 0xf2c14e }); await ar.proiettile(a.clone().add(V(0, -.3, 0)), d, { colore: 0xffffff, simbolo: "⚽", dim: 1, arco: 1.6, dur: 520, ruota: 2 });
      ar.esplosione(d, 0xf2c14e, 90, { velocita: 3.4 }); ar.simboli(d, "GOL!", "#f2c14e", { n: 3, dim: .6 }); ar.lampo(0xf2c14e, 9, d); ar.scossa = .45; },
    // ---- Simonducer ----
    "simonducer:0": async (ar, l) => { const d = ar.pos(1 - l); ar.ondaTerra(ar.pos(l), 0xb866ff, 3); await ar.attendi(150); ar.ondaTerra(d, 0xb866ff, 3); ar.esplosione(d, 0xb866ff, 20, { velocita: 1.8 }); ar.scossa = .1; },
    "simonducer:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.simboli(a, "♪", "#b866ff", { n: 3, dim: .35 }); await ar.attendi(200); await ar.raggio(a, d, { colore: 0xb866ff, spessore: .14, dur: 380 }); ar.ondaTerra(d, 0xb866ff, 5); ar.esplosione(d, 0xff4fd8, 34, { velocita: 2.4 }); ar.scossa = .2; },
    "simonducer:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b866ff"); ar.schermo("disco", 2200); ar.schermo("viola", 1500); ar.luceScena(0x2a0a3a, { intensita: .4, dur: 2200 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { ar.ondaTerra(d, [0xb866ff, 0xff4fd8, 0x3fd8ff, 0xf2c14e][k], 4 + k); ar.esplosione(d, [0xb866ff, 0xff4fd8, 0x3fd8ff, 0xf2c14e][k], 20, { velocita: 2 }); ar.scossa = .18; await ar.attendi(230); }
      ar.simboli(d, "DROP", "#ff4fd8", { n: 2, dim: .5 }); ar.lampo(0xb866ff, 8, d); ar.scossa = .4; },
    // ---- Diegarman ----
    "diegarman:0": async (ar, l) => { const p = ar.pos(l); const u = ar._u(l); if (u && !u.occupata) { u.occupata = true; const r0 = u.gruppo.rotation.z; await ar.anima(360, t => { u.gruppo.rotation.z = r0 + Math.sin(t * 30) * .12; }); u.gruppo.rotation.z = r0; u.occupata = false; } await ar.proiettile(p, ar.pos(1 - l), { colore: 0xff4f8a, simbolo: "🍸", dim: .5, arco: .8, dur: 380 }); ar.esplosione(ar.pos(1 - l), 0xff4f8a, 20, { velocita: 1.8 }); },
    "diegarman:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l), d, { colore: 0xff7a45, dim: .45, arco: 1.4, dur: 480 }); ar.colonna(d, 0xff7a45, { alt: 2.4, larg: .4 }); ar.esplosione(d, 0xff7a45, 40, { velocita: 1.2, su: 1.8, gravita: -.4, durata: 1000 }); },
    "diegarman:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff4f8a"); ar.schermo("calore", 1800); ar.schermo("ubriaco", 1500); ar.luceScena(0x3a0a14, { intensita: .3, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l), bic = ["🍸", "🍹", "🍺", "🥂"];
      for (let k = 0; k < 4; k++) { await ar.proiettile(a.clone().add(V(0, .4, 0)), d.clone().add(V((k - 1.5) * .2, 0, 0)), { colore: 0xff4f8a, simbolo: bic[k], dim: .6, arco: (k % 2 ? 1 : -1) * 1.2, dur: 300 }); ar.esplosione(d, 0xff7a45, 18, { velocita: 1.8 }); }
      ar.lampo(0xff4f8a, 8, d); ar.scossa = .35; },
    // ---- Samutografo ----
    "samutografo:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "📷", "#f4ece8", { n: 1, dim: .45 }); ar.lampo(0xffffff, 5, ar.pos(l)); await ar.raggio(ar.pos(l), d, { colore: 0xffffff, spessore: .08, dur: 260 }); ar.esplosione(d, 0xffffff, 18, { velocita: 1.6 }); },
    "samutografo:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("bianco", 500); ar.lampo(0xffffff, 10, d); ar.simboli(d, "✷", "#ffffff", { n: 4, dim: .4 }); await ar.orbita(1 - l, { colore: 0xffffff, testo: "★", n: 4, dur: 700, raggio: .6 }); },
    "samutografo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff9a1f"); ar.schermo("bianco", 700); ar.luceScena(0xffffff, { intensita: .5, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { ar.lampo(0xffffff, 7, d); await ar.raggio(a, d.clone().add(V((k - 1.5) * .15, 0, 0)), { colore: 0xffffff, spessore: .1, dur: 200 }); ar.esplosione(d, 0xff9a1f, 18, { velocita: 2 }); await ar.attendi(80); }
      ar.simboli(d, "📷", "#ff9a1f", { n: 3, dim: .5 }); ar.scossa = .3; },
    // ---- Alessiologa ----
    "alessiologa:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l), d, { colore: 0x7dff6b, simbolo: "⚗", dim: .45, arco: 1.2, dur: 440, ruota: .6 }); ar.esplosione(d, 0x7dff6b, 30, { velocita: 1, su: 1.5, gravita: -.4, durata: 1000 }); },
    "alessiologa:1": async (ar, l) => { const d = ar.pos(1 - l); ar.esplosione(d, 0x7dff6b, 40, { velocita: .6, su: .6, gravita: 0, durata: 1300, dimensione: .14 }); ar.simboli(d, "🦠", "#7dff6b", { n: 3, dim: .4 }); await ar.orbita(1 - l, { colore: 0x7dff6b, testo: "•", n: 8, dur: 800, raggio: .7 }); },
    "alessiologa:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff6b"); ar.schermo("verde", 2000); ar.luceScena(0x0a2a0a, { intensita: .25, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.linea(a, d, 0x7dff6b, { dur: 600, spessore: .08, onde: 1.2 }); await ar.linea(a, d, 0x3fd8ff, { dur: 400, spessore: .08, onde: -1.2 });
      ar.esplosione(d, 0x7dff6b, 80, { velocita: 3 }); ar.simboli(d, "🧬", "#7dff6b", { n: 2, dim: .5 }); ar.lampo(0x7dff6b, 8, d); ar.scossa = .35; },
    // ---- Vikyventura ----
    "vikyventura:0": async (ar, l) => { await ar.scatto(l, { k: .85, andata: 140, colore: 0x8a6a3a, ruota: .5 }); ar.fendente(ar.pos(1 - l), { colore: 0xd0d0c0, rot: 1.9, scala: 1 }); },
    "vikyventura:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.linea(V(a.x, 4, a.z), V(d.x, 4, d.z), 0x4f7d43, { dur: 300, spessore: .05 }); await ar.salto(l, { h: 2, giri: 0, colore: 0x4f7d43 }); ar.esplosione(d, 0x8a6a3a, 26, { velocita: 2.2 }); },
    "vikyventura:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e0a33a"); ar.schermo("oro", 1800); ar.schermo("terremoto", 1400); ar.luceScena(0x2a1a04, { intensita: .4, dur: 1800 }); const d = ar.pos(1 - l);
      await ar.proiettile(V(d.x + 2, 4, d.z - 1), d, { colore: 0x8a7a6a, dim: 1.3, arco: .2, dur: 560, ruota: 2 }); ar.ondaTerra(d, 0xe0a33a, 7);
      ar.esplosione(d, 0xe0a33a, 70, { velocita: 3 }); ar.pioggia(d, { colore: 0xf2c14e, testo: "●", n: 12, dur: 700, larg: 1 }); ar.lampo(0xe0a33a, 8, d); ar.scossa = .45; },
    // ---- Auroressa ----
    "auroressa:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .4, 0)), d, { colore: 0xf4f4f4, dim: .25, arco: .3, dur: 320, ruota: .8 }); ar.esplosione(d, 0xf4f4f4, 18, { velocita: 1.6 }); },
    "auroressa:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "✎", "#f4ece8", { n: 3, dim: .35 }); await ar.orbita(l, { colore: 0x9fd8ff, testo: "▤", n: 5, dur: 800, raggio: .85 }); ar.ondaTerra(p, 0x9fd8ff, 3); },
    "auroressa:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9fd8ff"); ar.schermo("incanto", 1800); ar.luceScena(0x9fd8ff, { intensita: .5, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l), segni = ["4", "+", "x²", "=", "?", "π"];
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .3, 1.2, 0)), d, { colore: 0xf4f4f4, simbolo: segni[k], dim: .45, arco: (k - 2.5) * .4, dur: 420 }); await ar.attendi(80); }
      await ar.attendi(360); ar.esplosione(d, 0x9fd8ff, 60, { velocita: 2.8 }); ar.simboli(d, "4-", "#ff3344", { n: 1, dim: .6 }); ar.lampo(0x9fd8ff, 7, d); ar.scossa = .3; },
    // ---- Ritanimatrice ----
    "ritanimatrice:0": async (ar, l) => { await ar.vortice(l, { giri: 2, dur: 450, colore: 0xffd04a }); await ar.scatto(l, { k: .8, andata: 150, colore: 0xffd04a }); ar.esplosione(ar.pos(1 - l), 0xffd04a, 20, { velocita: 1.8 }); },
    "ritanimatrice:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "💧", "#3fd8ff", { n: 4, dim: .35, su: 1.4 }); ar.esplosione(p, 0x3fd8ff, 30, { velocita: .8, su: 2, gravita: -.3, durata: 1000, dimensione: .11 }); await ar.colonna(p, 0x3fd8ff, { alt: 2.4 }); },
    "ritanimatrice:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("sole", 1800); ar.schermo("fiori", 1400); ar.luceScena(0xffd04a, { intensita: .6, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.cloni(l, { n: 3, colore: 0xffd04a, dur: 500, carica: true }); ar.simboli(a, "♪", "#ffd04a", { n: 5, dim: .4 });
      await ar.missili(a, d, { n: 6, colore: 0xffd04a, dur: 480 }); ar.esplosione(d, 0xffd04a, 60, { velocita: 2.8 }); ar.lampo(0xffd04a, 7, d); ar.scossa = .3; await ar.getto(d, a, { colore: 0x4fd38a, dur: 450, densita: 4 }); },
    // ---- Giudella ----
    "giudella:0": async (ar, l) => { await ar.scatto(l, { k: .85, andata: 140, colore: 0xff6bd6, ruota: .2 }); ar.fendente(ar.pos(1 - l), { colore: 0xff6bd6, rot: .3, scala: .6 }); },
    "giudella:1": async (ar, l) => { const p = ar.pos(l); ar.lampo(0xffffff, 5, p); ar.simboli(p, "✦", "#ff6bd6", { n: 6, dim: .35, su: 1.4 }); await ar.orbita(l, { colore: 0xff6bd6, testo: "📷", n: 4, dur: 800, raggio: .9 }); },
    "giudella:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6bd6"); ar.schermo("fiori", 1800); ar.luceScena(0xff6bd6, { intensita: .5, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { ar.lampo(0xffffff, 5, a); await ar.attendi(90); }
      await ar.scatto(l, { k: .9, andata: 260, ritorno: 400, colore: 0xff6bd6 }); ar.esplosione(d, 0xff6bd6, 70, { velocita: 3 }); ar.simboli(d, "♥", "#ff6bd6", { n: 4, dim: .45 }); ar.lampo(0xff6bd6, 8, d); ar.scossa = .35; },
    // ================= Simpson =================
    // ---- Tizomer ----
    "tizomer:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .5, 0)), d, { colore: 0xff8ad0, simbolo: "🍩", dim: .5, arco: .5, dur: 380, ruota: 1 }); ar.esplosione(d, 0xff8ad0, 22, { velocita: 1.8 }); },
    "tizomer:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "🍩", "#ff8ad0", { n: 4, dim: .4, su: 1.2 }); ar.simboli(p, "Mmm…", "#ffd90f", { n: 1, dim: .5 }); await ar.colonna(p, 0x7dff6b, { alt: 2.2 }); },
    "tizomer:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff3a"); ar.schermo("allarme", 1800); ar.luceScena(0x5aff2a, { intensita: .5, dur: 1800 }); const d = ar.pos(1 - l);
      ar.simboli(ar.pos(l), "D'OH!", "#ffd90f", { n: 1, dim: .7 }); await ar.attendi(300); await ar.colonna(d, 0x7dff3a, { alt: 4 }); ar.esplosione(d, 0x7dff3a, 70, { velocita: 3 }); ar.ondaTerra(d, 0x7dff3a, 8); ar.lampo(0x7dff3a, 9, d); ar.scossa = .5; },
    // ---- Lollart ----
    "lollart:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(.2, .6, 0)), d, { colore: 0xbfbfbf, dim: .22, arco: .4, dur: 260 }); ar.esplosione(d, 0xffffff, 14, { velocita: 1.4 }); },
    "lollart:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "☎", "#ffd90f", { n: 2, dim: .4 }); await ar.attendi(250); ar.simboli(d, "?!", "#ff5a5a", { n: 3, dim: .45 }); ar.lampo(0xffd90f, 4, d); },
    "lollart:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e04a4a"); ar.schermo("velocita", 1400); for (let k = 0; k < 3; k++) await ar.scatto(l, { k: .9, andata: 90, ritorno: 80, ruota: .4, colore: 0xe04a4a });
      const d = ar.pos(1 - l); ar.esplosione(d, 0xe04a4a, 50, { velocita: 2.6 }); ar.simboli(d, "AY CARAMBA", "#ffd90f", { n: 1, dim: .5 }); ar.lampo(0xffffff, 7, d); ar.scossa = .4; },
    // ---- Alisa ----
    "alisa:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "♪", "#ffd90f", { n: 3, dim: .35, verso: d, durata: 500 }); await ar.attendi(380); ar.esplosione(d, 0xffd90f, 16, { velocita: 1.4 }); },
    "alisa:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.orbita(l, { colore: 0xe04a4a, testo: "A+", n: 4, dur: 700, raggio: .8 }); ar.simboli(d, "E=mc²", "#ffffff", { n: 2, dim: .35 }); },
    "alisa:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd90f"); ar.schermo("dorato", 1800); ar.luceScena(0x3a6ae0, { intensita: .5, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .25, 1, 0)), d, { colore: 0xffd90f, simbolo: ["♪", "♫"][k % 2], dim: .45, arco: (k - 2.5) * .3, dur: 420 }); await ar.attendi(90); }
      await ar.attendi(320); ar.esplosione(d, 0xffd90f, 60, { velocita: 2.6 }); ar.lampo(0x3a6ae0, 7, d); ar.scossa = .3; },
    // ---- Simarney ----
    "simarney:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "BUUURP", "#9adf5a", { n: 1, dim: .55, verso: d, durata: 500 }); await ar.attendi(400); ar.ondaTerra(d, 0x9adf5a, 3); ar.scossa = .15; },
    "simarney:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "🍺", "#ffd04a", { n: 3, dim: .4, su: 1.2 }); await ar.colonna(p, 0xffd04a, { alt: 2.2 }); },
    "simarney:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("ubriaco", 1600); await ar.scatto(l, { k: 1, andata: 200, ruota: .3, colore: 0xffffff }); const d = ar.pos(1 - l);
      ar.getto(ar.pos(l), d, { colore: 0xffffff, dur: 500, densita: 5 }); await ar.attendi(400); ar.esplosione(d, 0xffffff, 60, { velocita: 2.4 }); ar.simboli(d, "PLOW KING", "#e04a4a", { n: 1, dim: .5 }); ar.scossa = .4; },
    // ---- Maurilanders ----
    "maurilanders:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "Okely Dokely!", "#3a9a5a", { n: 1, dim: .45 }); await ar.scatto(l, { k: .8, andata: 130, colore: 0x3a9a5a }); ar.esplosione(d, 0x3a9a5a, 16, { velocita: 1.5 }); },
    "maurilanders:1": async (ar, l) => { const p = ar.pos(l); ar.luceScena(0xfff6c0, { intensita: .5, dur: 1000 }); ar.simboli(p, "✝", "#fff6c0", { n: 3, dim: .4, su: 1.4 }); await ar.colonna(p, 0xfff6c0, { alt: 3 }); },
    "maurilanders:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3a9a5a"); ar.schermo("bianco", 900); const d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { await ar.scatto(l, { k: .85, andata: 70, ritorno: 80, ruota: k % 2 ? .3 : -.3, colore: 0x3a9a5a }); ar.simboli(d, "✋", "#ffd90f", { n: 1, dim: .4 }); }
      ar.esplosione(d, 0x3a9a5a, 50, { velocita: 2.4 }); ar.lampo(0xffffff, 6, d); ar.scossa = .3; },
    // ---- Samusty ----
    "samusty:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .5, 0)), d, { colore: 0xfff1c0, simbolo: "🥧", dim: .5, arco: .4, dur: 360, ruota: .6 }); ar.esplosione(d, 0xfff1c0, 26, { velocita: 1.8 }); },
    "samusty:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "AH AH AH", "#3ac06a", { n: 2, dim: .45, verso: d, durata: 600 }); await ar.attendi(450); ar.lampo(0xffd90f, 4, d); },
    "samusty:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3ac06a"); ar.schermo("disco", 1800); ar.luceScena(0xe04a8a, { intensita: .5, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.missili(a, d, { n: 4, colore: 0xffd90f, dur: 440 }); ar.esplosione(d, 0x3ac06a, 50, { velocita: 2.6 }); ar.simboli(d, "🤡", "#ffffff", { n: 3, dim: .4 }); ar.scossa = .35; },
    // ---- Dieggum ----
    "dieggum:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .85, andata: 140, colore: 0x3a5ab0 }); ar.esplosione(d, 0x3a5ab0, 16, { velocita: 1.6 }); ar.simboli(d, "SBAM", "#ffffff", { n: 1, dim: .4 }); },
    "dieggum:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "🍩", "#ff8ad0", { n: 2, dim: .4 }); await ar.orbita(l, { colore: 0x3a5ab0, testo: "★", n: 5, dur: 750, raggio: .85 }); ar.ondaTerra(p, 0x3a5ab0, 3); },
    "dieggum:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3a5ab0"); const d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { ar.schermo(k % 2 ? "rosso" : "laser", 300); ar.luceScena(k % 2 ? 0xff2a2a : 0x2a5aff, { intensita: .6, dur: 300 }); await ar.attendi(260); }
      await ar.scatto(l, { k: 1, andata: 160, colore: 0xffffff }); ar.esplosione(d, 0x3a5ab0, 60, { velocita: 2.6 }); ar.lampo(0xff2a2a, 7, d); ar.scossa = .4; },
    // ---- Pimoe ----
    "pimoe:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .5, 0)), d, { colore: 0xd8d0c0, dim: .3, arco: .3, dur: 320, ruota: 1.2 }); ar.esplosione(d, 0xd8d0c0, 14, { velocita: 1.3 }); },
    "pimoe:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(d, "$", "#3ac06a", { n: 4, dim: .4, verso: ar.pos(l), durata: 600 }); await ar.attendi(500); },
    "pimoe:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6a2a"); ar.schermo("calore", 1600); const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .6, 0)), d, { colore: 0xff6a2a, simbolo: "🍹", dim: .5, arco: .4, dur: 420 });
      ar.esplosione(d, 0xff6a2a, 60, { velocita: 2.6, su: 1.5 }); await ar.colonna(d, 0xff6a2a, { alt: 3 }); ar.lampo(0xff6a2a, 7, d); ar.scossa = .35; },
    // ---- Ludohouse ----
    "ludohouse:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .75, andata: 120, colore: 0x9a6ae0 }); ar.esplosione(d, 0x9a6ae0, 12, { velocita: 1.2 }); },
    "ludohouse:1": async (ar, l) => { const p = ar.pos(l); await ar.vortice(l, { giri: 3, dur: 600, colore: 0x9a6ae0 }); ar.simboli(p, "@_@", "#ffffff", { n: 2, dim: .4 }); },
    "ludohouse:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9a6ae0"); ar.schermo("velocita", 1400); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.cloni(l, { n: 3, colore: 0x9a6ae0, dur: 500, carica: true }); await ar.proiettile(a.clone().add(V(0, .8, 0)), d, { colore: 0x9a6ae0, simbolo: "⚡", dim: .6, arco: .2, dur: 380 }); ar.esplosione(d, 0x9a6ae0, 55, { velocita: 2.6 }); ar.scossa = .3; },
    // ---- Alledna ----
    "alledna:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .5, 0)), d, { colore: 0xffffff, dim: .2, arco: .3, dur: 300, ruota: .8 }); ar.simboli(d, "AH-HA!", "#ffd90f", { n: 1, dim: .45 }); },
    "alledna:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .6, 0)), d, { colore: 0xf4ece0, simbolo: "▤", dim: .5, arco: .5, dur: 420 }); ar.simboli(d, "F", "#ff3344", { n: 2, dim: .5 }); },
    "alledna:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9a6ae0"); ar.schermo("incanto", 1600); const a = ar.pos(l), d = ar.pos(1 - l), segni = ["F", "x²", "π", "√", "F", "?"];
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .3, 1.1, 0)), d, { colore: 0xffffff, simbolo: segni[k], dim: .45, arco: (k - 2.5) * .4, dur: 420 }); await ar.attendi(80); }
      await ar.attendi(350); ar.esplosione(d, 0x9a6ae0, 55, { velocita: 2.6 }); ar.simboli(d, "BOCCIATO", "#ff3344", { n: 1, dim: .5 }); ar.scossa = .3; },
    // ---- Vaggie ----
    "vaggie:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .4, 0)), d, { colore: 0xff4a4a, simbolo: "●", dim: .3, arco: .2, dur: 280 }); ar.esplosione(d, 0xff4a4a, 12, { velocita: 1.3 }); },
    "vaggie:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .6, 0)), d, { colore: 0x8ad8ff, simbolo: "🍼", dim: .5, arco: .6, dur: 400, ruota: 1 }); ar.esplosione(d, 0x8ad8ff, 30, { velocita: 2 }); },
    "vaggie:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3a6ae0"); ar.schermo("buio", 1400); ar.luceScena(0x0a0a20, { intensita: .2, dur: 1400 }); const d = ar.pos(1 - l);
      await ar.attendi(400); ar.fulmine(ar.pos(l).add(V(0, .4, 0)), d, { colore: 0xffffff, volte: 1, spessore: 2 }); ar.lampo(0xffffff, 9, d); ar.esplosione(d, 0xffffff, 50, { velocita: 2.8 }); ar.simboli(d, "BANG", "#ff3344", { n: 1, dim: .6 }); ar.scossa = .45; },
    // ---- Giupatty ----
    "giupatty:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .8, andata: 130, colore: 0x9a6ae0 }); ar.simboli(d, "TIMBRATO", "#e04a4a", { n: 1, dim: .4 }); },
    "giupatty:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "-_-", "#ffffff", { n: 1, dim: .5 }); await ar.orbita(l, { colore: 0x9a6ae0, testo: "▮", n: 5, dur: 750, raggio: .85 }); ar.ondaTerra(p, 0x9a6ae0, 3); },
    "giupatty:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9a6ae0"); ar.schermo("bn", 1400); const d = ar.pos(1 - l); ar.getto(ar.pos(l), d, { colore: 0xc8c8c8, dur: 500, densita: 4 }); await ar.attendi(450); ar.esplosione(d, 0x9a6ae0, 45, { velocita: 2.3 }); ar.scossa = .3; },
    // ---- Selmene ----
    "selmene:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .5, 0)), d, { colore: 0xff6a2a, dim: .2, arco: .3, dur: 300 }); ar.esplosione(d, 0xff6a2a, 14, { velocita: 1.3 }); },
    "selmene:1": async (ar, l) => { const d = ar.pos(1 - l); ar.getto(ar.pos(l), d, { colore: 0xbfbfbf, dur: 500, densita: 4 }); await ar.attendi(450); ar.esplosione(d, 0xff6a2a, 20, { velocita: 1.2, su: 1.2 }); },
    "selmene:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3ac06a"); ar.schermo("verde", 1400); const d = ar.pos(1 - l);
      await ar.proiettile(ar.pos(l).add(V(0, .6, 0)), d, { colore: 0x3ac06a, simbolo: "🦎", dim: .6, arco: .5, dur: 420, ruota: .5 }); ar.esplosione(d, 0x3ac06a, 50, { velocita: 2.4 }); ar.scossa = .3; },
    // ---- Riessica ----
    "riessica:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "✧", "#ff8ad0", { n: 3, dim: .35, verso: d, durata: 450 }); await ar.attendi(350); ar.esplosione(d, 0xff8ad0, 14, { velocita: 1.3 }); },
    "riessica:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(d, "$", "#ffd90f", { n: 4, dim: .4, verso: ar.pos(l), durata: 600 }); await ar.attendi(500); },
    "riessica:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8ad0"); ar.schermo("fiori", 1400); const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 160, colore: 0xff8ad0 }); ar.esplosione(d, 0xff8ad0, 50, { velocita: 2.4 }); ar.lampo(0xff8ad0, 6, d); ar.scossa = .3; },
    // ---- Aurrerri ----
    "aurrerri:0": async (ar, l) => { const d = ar.pos(1 - l); for (let k = 0; k < 2; k++) { await ar.scatto(l, { k: .7, andata: 70, ritorno: 70, colore: 0xffd90f }); ar.simboli(d, "ih ih", "#ff8ad0", { n: 1, dim: .35 }); } },
    "aurrerri:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "bla bla", "#ff8ad0", { n: 2, dim: .4, verso: d, durata: 600 }); await ar.attendi(450); ar.lampo(0x9a6ae0, 3, d); },
    "aurrerri:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8ad0"); ar.schermo("specchio", 1400); await ar.cloni(l, { n: 2, colore: 0xff8ad0, dur: 450 }); const d = ar.pos(1 - l);
      for (let k = 0; k < 2; k++) { await ar.scatto(l, { k: .9, andata: 90, ritorno: 90, ruota: k ? .3 : -.3, colore: 0xff8ad0 }); ar.esplosione(d, 0xff8ad0, 30, { velocita: 2.2 }); } ar.scossa = .3; },
    // ================= Barbapapà =================
    // ---- Diegopà ----
    "diegopa:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.vortice(l, { giri: 1, dur: 300, colore: 0xc38bff }); await ar.scatto(l, { k: .85, andata: 120, colore: 0xc38bff }); ar.simboli(d, "✦", "#c38bff", { n: 3, dim: .35 }); },
    "diegopa:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "⚔", "#ffffff", { n: 1, dim: .6 }); await ar.scatto(l, { k: 1, andata: 110, ruota: .3, colore: 0xffffff }); ar.lampo(0xc38bff, 6, d); ar.esplosione(d, 0xc38bff, 26, { velocita: 2 }); },
    "diegopa:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c38bff"); ar.schermo("incanto", 1800); ar.luceScena(0xc38bff, { intensita: .5, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (const f of ["⚔", "⚡", "★"]) { ar.simboli(a, f, "#ffffff", { n: 1, dim: .7 }); await ar.vortice(l, { giri: 1, dur: 260, colore: 0xc38bff }); }
      await ar.scatto(l, { k: 1, andata: 180, colore: 0xffffff }); ar.esplosione(d, 0xc38bff, 70, { velocita: 3 }); ar.simboli(d, "BARBATRUCCO!", "#ff8fc8", { n: 1, dim: .5 }); ar.lampo(0xffffff, 8, d); ar.scossa = .45; },
    // ---- Pipsobà ----
    "pipsoba:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .85, andata: 130, colore: 0xffd90f }); ar.simboli(d, "🐾", "#ffd90f", { n: 3, dim: .35 }); },
    "pipsoba:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); for (const an of ["🐘", "🦁", "🐒"]) { ar.proiettile(a.clone().add(V(0, .5, 0)), d, { colore: 0xffd90f, simbolo: an, dim: .5, arco: .4, dur: 360 }); await ar.attendi(140); } await ar.attendi(240); ar.esplosione(d, 0xffd90f, 24, { velocita: 1.8 }); },
    "pipsoba:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd90f"); ar.schermo("terremoto", 1600); const a = ar.pos(l), d = ar.pos(1 - l), zoo = ["🐘", "🦁", "🦒", "🐻", "🐒", "🦓"];
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .3, .3, 0)), d, { colore: 0xffd90f, simbolo: zoo[k], dim: .55, arco: .2, dur: 420 }); await ar.attendi(80); }
      await ar.attendi(360); ar.ondaTerra(d, 0xffd90f, 8); ar.esplosione(d, 0xffd90f, 60, { velocita: 2.8 }); ar.scossa = .5; },
    // ---- Ritamma ----
    "ritamma:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .8, andata: 140, colore: 0xff8fc8 }); ar.simboli(d, "♡", "#ff8fc8", { n: 3, dim: .35 }); },
    "ritamma:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "♥", "#ff8fc8", { n: 5, dim: .35, su: 1.3 }); ar.esplosione(p, 0xff8fc8, 30, { velocita: .8, su: 2, gravita: -.3, durata: 1000, dimensione: .1 }); await ar.colonna(p, 0xff8fc8, { alt: 2.6 }); },
    "ritamma:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8fc8"); ar.schermo("fiori", 1800); ar.luceScena(0xff8fc8, { intensita: .5, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.orbita(l, { colore: 0xff8fc8, testo: "⌂", n: 6, dur: 800, raggio: 1 }); await ar.proiettile(a.clone().add(V(0, 1.2, 0)), d, { colore: 0xff8fc8, simbolo: "⌂", dim: 1, arco: .8, dur: 520 });
      ar.esplosione(d, 0xff8fc8, 60, { velocita: 2.6 }); ar.ondaTerra(d, 0xff8fc8, 6); ar.lampo(0xff8fc8, 7, d); ar.scossa = .4; },
    // ---- Aliottina ----
    "aliottina:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .6, 0)), d, { colore: 0xc38bff, simbolo: "📖", dim: .45, arco: .5, dur: 360, ruota: 1 }); ar.esplosione(d, 0xc38bff, 16, { velocita: 1.5 }); },
    "aliottina:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "zzz", "#c38bff", { n: 3, dim: .4, verso: d, durata: 650 }); await ar.attendi(500); ar.lampo(0xc38bff, 3, d); },
    "aliottina:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c38bff"); ar.schermo("incanto", 1600); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .3, 1.1, 0)), d, { colore: 0xc38bff, simbolo: "📖", dim: .45, arco: (k - 2.5) * .4, dur: 440, ruota: 1 }); await ar.attendi(80); }
      await ar.attendi(360); ar.esplosione(d, 0xc38bff, 55, { velocita: 2.5 }); ar.scossa = .3; },
    // ---- Aurobrava ----
    "aurobrava:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 90, ritorno: 80, colore: 0xffb84a }); ar.esplosione(d, 0xffb84a, 14, { velocita: 1.5 }); },
    "aurobrava:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(d, "🔍", "#ffb84a", { n: 1, dim: .7 }); await ar.attendi(350); await ar.scatto(l, { k: .9, andata: 120, colore: 0xffb84a }); ar.lampo(0xffffff, 5, d); },
    "aurobrava:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffb84a"); ar.schermo("velocita", 1500); const d = ar.pos(1 - l); await ar.cloni(l, { n: 3, colore: 0xffb84a, dur: 450, carica: true });
      for (let k = 0; k < 3; k++) await ar.scatto(l, { k: .9, andata: 80, ritorno: 70, ruota: k % 2 ? .3 : -.3, colore: 0xffb84a }); ar.simboli(d, "CASO RISOLTO", "#ffb84a", { n: 1, dim: .5 }); ar.esplosione(d, 0xffb84a, 50, { velocita: 2.5 }); ar.scossa = .3; },
    // ---- Ludopà ----
    "ludopa:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.getto(ar.pos(l), d, { colore: 0xff9a3a, dur: 300, densita: 3 }); ar.esplosione(d, 0xff9a3a, 14, { velocita: 1.4 }); },
    "ludopa:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .5, 0)), d, { colore: 0xff9a3a, dim: .5, arco: .7, dur: 420 }); ar.esplosione(d, 0xff9a3a, 30, { velocita: 2.2 }); },
    "ludopa:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff9a3a"); ar.schermo("calore", 1400); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { await ar.proiettile(a.clone().add(V(0, .6 + k * .3, 0)), d, { colore: 0xff9a3a, dim: .6 + k * .15, arco: .8 - k * .2, dur: 360 }); ar.ondaTerra(d, 0xff9a3a, 3 + k); }
      ar.esplosione(d, 0xff9a3a, 55, { velocita: 2.6 }); ar.scossa = .4; },
    // ---- Mauribà ----
    "mauriba:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .5, 0)), d, { colore: 0xe04a4a, dim: .45, arco: .3, dur: 320 }); ar.esplosione(d, 0xe04a4a, 16, { velocita: 1.6 }); },
    "mauriba:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "💪", "#e04a4a", { n: 2, dim: .45 }); await ar.vortice(l, { giri: 2, dur: 450, colore: 0xe04a4a }); ar.ondaTerra(p, 0xe04a4a, 3); },
    "mauriba:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e04a4a"); ar.schermo("rosso", 1400); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.scatto(l, { k: .6, andata: 120, colore: 0xe04a4a }); await ar.proiettile(a.clone().add(V(0, .4, 0)), d, { colore: 0xffffff, simbolo: "⚽", dim: .6, arco: .3, dur: 360, ruota: 2 });
      ar.simboli(d, "GOOOL", "#ffd90f", { n: 1, dim: .6 }); ar.esplosione(d, 0xe04a4a, 60, { velocita: 2.8 }); ar.scossa = .45; },
    // ---- AleBella ----
    "alebella:0": async (ar, l) => { const d = ar.pos(1 - l); ar.lampo(0xffffff, 4, ar.pos(l)); await ar.proiettile(ar.pos(l).add(V(0, .5, 0)), d, { colore: 0xffffff, simbolo: "✧", dim: .35, arco: .2, dur: 300 }); },
    "alebella:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "♡", "#ff8fc8", { n: 4, dim: .4, verso: d, durata: 600 }); await ar.attendi(480); ar.simboli(d, "@_@", "#ffffff", { n: 1, dim: .4 }); },
    "alebella:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8fc8"); ar.schermo("bianco", 900); ar.luceScena(0xffffff, { intensita: .7, dur: 1200 }); const d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { ar.lampo(0xffffff, 6, d); await ar.attendi(100); } ar.esplosione(d, 0xff8fc8, 50, { velocita: 2.4 }); ar.scossa = .3; },
    // ---- Giulialla ----
    "giulialla:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "♪", "#7dffb0", { n: 3, dim: .35, verso: d, durata: 450 }); await ar.attendi(360); ar.esplosione(d, 0x7dffb0, 12, { velocita: 1.3 }); },
    "giulialla:1": async (ar, l) => { const p = ar.pos(l); await ar.orbita(l, { colore: 0x7dffb0, testo: "♫", n: 5, dur: 750, raggio: .85 }); ar.simboli(p, "+3", "#7dffb0", { n: 1, dim: .5 }); },
    "giulialla:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dffb0"); ar.schermo("disco", 1600); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .25, 1, 0)), d, { colore: 0x7dffb0, simbolo: ["♪", "♫"][k % 2], dim: .45, arco: (k - 2.5) * .3, dur: 420 }); await ar.attendi(90); }
      await ar.attendi(320); ar.esplosione(d, 0x7dffb0, 50, { velocita: 2.4 }); ar.scossa = .3; },
    // ---- Seneforte ----
    "seneforte:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 150, colore: 0xff8fc8 }); ar.ondaTerra(d, 0xff8fc8, 3); ar.scossa = .15; },
    "seneforte:1": async (ar, l) => { const p = ar.pos(l); await ar.orbita(l, { colore: 0xff8fc8, testo: "▮", n: 6, dur: 750, raggio: .9 }); ar.ondaTerra(p, 0xff8fc8, 3); },
    "seneforte:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8fc8"); ar.schermo("terremoto", 1400); const d = ar.pos(1 - l);
      await ar.colonna(d, 0xff8fc8, { alt: 3 }); ar.ondaTerra(d, 0xff8fc8, 8); ar.esplosione(d, 0xff8fc8, 55, { velocita: 2.4 }); ar.scossa = .5; },
    // ---- Vikylalla ----
    "vikylalla:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "🎸", "#ff6a2a", { n: 1, dim: .5 }); await ar.scatto(l, { k: .85, andata: 120, colore: 0xff6a2a }); ar.esplosione(d, 0xff6a2a, 14, { velocita: 1.4 }); },
    "vikylalla:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "♫", "#ff6a2a", { n: 4, dim: .4, verso: d, durata: 550 }); await ar.attendi(450); ar.esplosione(d, 0xff6a2a, 26, { velocita: 1.2, su: 1.4 }); },
    "vikylalla:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6a2a"); ar.schermo("inferno", 1600); ar.luceScena(0xff6a2a, { intensita: .5, dur: 1600 }); const d = ar.pos(1 - l);
      await ar.getto(ar.pos(l), d, { colore: 0xff6a2a, dur: 600, densita: 6 }); ar.esplosione(d, 0xff6a2a, 60, { velocita: 2.8, su: 1.5 }); ar.lampo(0xff6a2a, 7, d); ar.scossa = .35; },
    // ---- Lollapà ----
    "lollapa:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .85, andata: 130, colore: 0xff8fc8 }); ar.esplosione(d, 0xff8fc8, 14, { velocita: 1.4 }); },
    "lollapa:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "BARBATRUCCO!", "#ff8fc8", { n: 1, dim: .5 }); await ar.colonna(p, 0xff8fc8, { alt: 2.4 }); ar.ondaTerra(p, 0xff8fc8, 4); },
    "lollapa:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8fc8"); ar.schermo("fiori", 1600); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.vortice(l, { giri: 3, dur: 600, colore: 0xff8fc8 }); await ar.proiettile(a.clone().add(V(0, .8, 0)), d, { colore: 0xff8fc8, simbolo: "✿", dim: .9, arco: .5, dur: 460, ruota: 1 }); ar.esplosione(d, 0xff8fc8, 55, { velocita: 2.5 }); ar.scossa = .3; },
    // ---- Tizobà ----
    "tizoba:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "♪", "#5ac05a", { n: 2, dim: .35, verso: d, durata: 400 }); await ar.attendi(300); ar.esplosione(d, 0x5ac05a, 12, { velocita: 1.2 }); },
    "tizoba:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "☂", "#5ac05a", { n: 1, dim: .8 }); await ar.orbita(l, { colore: 0x5ac05a, testo: "☂", n: 4, dur: 700, raggio: .8 }); },
    "tizoba:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#5ac05a"); ar.schermo("verde", 1400); const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "🎺", "#ffd90f", { n: 1, dim: .6 });
      await ar.getto(ar.pos(l), d, { colore: 0x5ac05a, dur: 550, densita: 5 }); ar.ondaTerra(d, 0x5ac05a, 6); ar.esplosione(d, 0x5ac05a, 45, { velocita: 2.3 }); ar.scossa = .3; },
    // ---- Samubà ----
    "samuba:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .5, 0)), d, { colore: 0x4fa8ff, simbolo: "⚗", dim: .4, arco: .5, dur: 360, ruota: 1 }); ar.esplosione(d, 0x4fa8ff, 16, { velocita: 1.5 }); },
    "samuba:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "+", "#4fa8ff", { n: 4, dim: .4, su: 1.3 }); await ar.colonna(p, 0x4fa8ff, { alt: 2.3 }); },
    "samuba:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fa8ff"); ar.schermo("laser", 1400); const d = ar.pos(1 - l);
      await ar.proiettile(ar.pos(l).add(V(0, .8, 0)), d, { colore: 0x4fa8ff, simbolo: "⚗", dim: .7, arco: .7, dur: 460, ruota: 1.5 }); ar.esplosione(d, 0x4fa8ff, 60, { velocita: 2.8 }); ar.simboli(d, "BOOM", "#ffffff", { n: 1, dim: .55 }); ar.scossa = .35; },
    // ---- Simopà ----
    "simopa:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.getto(ar.pos(l), d, { colore: 0x3a6ae0, dur: 280, densita: 3 }); ar.esplosione(d, 0x3a6ae0, 12, { velocita: 1.3 }); },
    "simopa:1": async (ar, l) => { const d = ar.pos(1 - l); for (const c of [0xe04a4a, 0xffd90f, 0x3a6ae0]) { ar.esplosione(d, c, 14, { velocita: 1.4 }); await ar.attendi(120); } },
    "simopa:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3a6ae0"); ar.schermo("disco", 1400); const a = ar.pos(l), d = ar.pos(1 - l), col = [0xe04a4a, 0xffd90f, 0x3a6ae0, 0x5ac05a, 0xff8fc8];
      for (let k = 0; k < 5; k++) { ar.proiettile(a.clone().add(V((k - 2) * .3, .9, 0)), d, { colore: col[k], dim: .4, arco: (k - 2) * .4, dur: 400 }); await ar.attendi(90); }
      await ar.attendi(320); ar.simboli(d, "🖼", "#ffffff", { n: 1, dim: .6 }); ar.esplosione(d, 0xffffff, 45, { velocita: 2.3 }); ar.scossa = .3; },
    // ================= Star Wars =================
    // spada laser: un fendente luminoso del colore giusto
    // ---- Ludowalker ----
    "ludowalker:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 110, ruota: .3, colore: 0x4fa8ff }); ar.lampo(0x4fa8ff, 5, d); ar.esplosione(d, 0x4fa8ff, 18, { velocita: 1.7 }); },
    "ludowalker:1": async (ar, l) => { const d = ar.pos(1 - l); ar.luceScena(0x4fa8ff, { intensita: .4, dur: 700 }); await ar.getto(ar.pos(l), d, { colore: 0xbfe8ff, dur: 450, densita: 4 }); ar.ondaTerra(d, 0x4fa8ff, 4); ar.scossa = .2; },
    "ludowalker:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fa8ff"); ar.schermo("buio", 1800); ar.luceScena(0x0a1030, { intensita: .2, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.missili(a, d, { n: 2, colore: 0xffd04a, dur: 520 }); await ar.attendi(200); ar.esplosione(d, 0xffd04a, 80, { velocita: 3.2, su: 1.5 }); ar.ondaTerra(d, 0xff8a2a, 9); ar.lampo(0xffffff, 10, d); ar.schermo("bianco", 700); ar.scossa = .6; },
    // ---- Giueia ----
    "giueia:0": async (ar, l) => { const d = ar.pos(1 - l); for (let k = 0; k < 2; k++) { ar.proiettile(ar.pos(l).add(V(.2, .5, 0)), d, { colore: 0xff4a4a, dim: .18, arco: 0, dur: 220 }); await ar.attendi(110); } await ar.attendi(160); ar.esplosione(d, 0xff4a4a, 12, { velocita: 1.3 }); },
    "giueia:1": async (ar, l) => { const p = ar.pos(l); ar.luceScena(0x4fc3ff, { intensita: .4, dur: 800 }); await ar.colonna(p, 0x4fc3ff, { alt: 2.2 }); ar.simboli(p, "+3", "#4fc3ff", { n: 1, dim: .5 }); },
    "giueia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("allarme", 1600); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 8; k++) { ar.proiettile(a.clone().add(V((k - 3.5) * .25, .5 + (k % 3) * .2, 0)), d, { colore: 0xff4a4a, dim: .16, arco: 0, dur: 240 }); await ar.attendi(70); }
      await ar.attendi(220); ar.esplosione(d, 0xff4a4a, 55, { velocita: 2.6 }); ar.simboli(d, "✦", "#ffd04a", { n: 3, dim: .5 }); ar.scossa = .35; },
    // ---- Mauribecca ----
    "mauribecca:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .5, 0)), d, { colore: 0x5aff6a, dim: .3, arco: 0, dur: 260 }); ar.esplosione(d, 0x5aff6a, 18, { velocita: 1.8 }); },
    "mauribecca:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "RRRAAWR", "#c08a4a", { n: 1, dim: .55 }); await ar.orbita(l, { colore: 0xc08a4a, testo: "▮", n: 5, dur: 750, raggio: .9 }); ar.ondaTerra(p, 0xc08a4a, 3); },
    "mauribecca:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c08a4a"); ar.schermo("terremoto", 1600); const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "RRRAAAAWR", "#c08a4a", { n: 1, dim: .7 });
      for (let k = 0; k < 3; k++) await ar.scatto(l, { k: 1, andata: 80, ritorno: 80, ruota: k % 2 ? .4 : -.4, colore: 0xc08a4a }); ar.ondaTerra(d, 0xc08a4a, 8); ar.esplosione(d, 0xc08a4a, 60, { velocita: 2.8 }); ar.scossa = .55; },
    // ---- Lollakin ----
    "lollakin:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 100, ruota: .4, colore: 0x4fa8ff }); ar.lampo(0x4fa8ff, 5, d); },
    "lollakin:1": async (ar, l) => { const p = ar.pos(l); ar.luceScena(0x3a0a0a, { intensita: .4, dur: 800 }); await ar.vortice(l, { giri: 2, dur: 500, colore: 0xff3a3a }); ar.simboli(p, "!!", "#ff3a3a", { n: 2, dim: .45 }); },
    "lollakin:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6a2a"); ar.schermo("inferno", 1800); ar.luceScena(0xff4a1a, { intensita: .6, dur: 1800 }); const d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { await ar.scatto(l, { k: .9, andata: 70, ritorno: 70, ruota: k % 2 ? .4 : -.4, colore: 0x4fa8ff }); ar.lampo(0x4fa8ff, 5, d); }
      ar.esplosione(d, 0xff6a2a, 60, { velocita: 2.8, su: 1.6 }); await ar.colonna(d, 0xff6a2a, { alt: 3 }); ar.scossa = .45; },
    // ---- Tiz Vader ----
    "tizvader:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .85, andata: 140, ruota: .25, colore: 0xff2a2a }); ar.lampo(0xff2a2a, 5, d); ar.esplosione(d, 0xff2a2a, 14, { velocita: 1.4 }); },
    "tizvader:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "✋", "#ff2a2a", { n: 1, dim: .6 }); ar.luceScena(0x200000, { intensita: .3, dur: 900 }); await ar.vortice(1 - l, { giri: 2, dur: 600, colore: 0x6a0a0a }); ar.simboli(d, "…", "#ffffff", { n: 1, dim: .5 }); },
    "tizvader:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2a2a"); ar.schermo("rosso", 1800); ar.luceScena(0x300000, { intensita: .2, dur: 1800 }); const d = ar.pos(1 - l);
      ar.simboli(ar.pos(l), "KHHH… PUHHH", "#bfbfbf", { n: 1, dim: .5 }); await ar.attendi(500); await ar.scatto(l, { k: 1, andata: 160, colore: 0xff2a2a }); ar.esplosione(d, 0xff2a2a, 60, { velocita: 2.8 }); ar.lampo(0xff2a2a, 8, d); ar.scossa = .5; },
    // ---- Simalpatine ----
    "simalpatine:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "eh eh eh", "#b866ff", { n: 1, dim: .45, verso: d, durata: 500 }); await ar.attendi(400); ar.lampo(0xb866ff, 4, d); },
    "simalpatine:1": async (ar, l) => { const a = ar.pos(l).add(V(0, .5, 0)), d = ar.pos(1 - l); for (let k = 0; k < 3; k++) { ar.fulmine(a, d, { colore: 0xb866ff, volte: 1 }); await ar.attendi(140); } ar.esplosione(d, 0xb866ff, 30, { velocita: 1.8 }); },
    "simalpatine:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b866ff"); ar.schermo("tempesta", 2000); ar.luceScena(0x10001a, { intensita: .15, dur: 2000 }); const a = ar.pos(l).add(V(0, .6, 0)), d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { await ar.fulmine(a, d.clone().add(V((Math.random() - .5) * .6, 0, 0)), { colore: 0xb866ff, volte: 2, spessore: 2 }); ar.lampo(0xb866ff, 6, d); } ar.esplosione(d, 0xb866ff, 60, { velocita: 2.8 }); ar.scossa = .45; },
    // ---- Samuwan ----
    "samuwan:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "Hello there!", "#4fa8ff", { n: 1, dim: .45 }); await ar.scatto(l, { k: .85, andata: 120, colore: 0x4fa8ff }); ar.lampo(0x4fa8ff, 4, d); },
    "samuwan:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "👋", "#ffffff", { n: 1, dim: .6 }); await ar.vortice(l, { giri: 2, dur: 500, colore: 0x9fd8ff }); },
    "samuwan:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fa8ff"); ar.schermo("calore", 1500); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a, "HO L'ALTURA", "#4fa8ff", { n: 1, dim: .5 }); await ar.attendi(300); await ar.scatto(l, { k: 1, andata: 150, ruota: .5, colore: 0x4fa8ff }); ar.esplosione(d, 0x4fa8ff, 55, { velocita: 2.6 }); ar.lampo(0x4fa8ff, 7, d); ar.scossa = .4; },
    // ---- Aleadmè ----
    "aleadme:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(.2, .5, 0)), d, { colore: 0xff4a4a, dim: .16, arco: 0, dur: 230 }); ar.esplosione(d, 0xff4a4a, 12, { velocita: 1.3 }); },
    "aleadme:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "…per favore", "#ffd04a", { n: 1, dim: .4, verso: d, durata: 600 }); await ar.attendi(500); ar.lampo(0xffd04a, 3, d); },
    "aleadme:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("dorato", 1500); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.proiettile(a.clone().add(V((k - 2) * .25, .6, 0)), d, { colore: 0xff4a4a, dim: .16, arco: 0, dur: 230 }); await ar.attendi(90); } await ar.attendi(200); ar.esplosione(d, 0xffd04a, 45, { velocita: 2.3 }); ar.scossa = .3; },
    // ---- Alihsoka ----
    "alihsoka:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 90, ritorno: 80, ruota: .5, colore: 0xffffff }); ar.lampo(0xffffff, 5, d); },
    "alihsoka:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.vortice(l, { giri: 1, dur: 300, colore: 0xffffff }); await ar.scatto(l, { k: 1, andata: 100, colore: 0xffffff }); ar.esplosione(d, 0xffffff, 26, { velocita: 2 }); },
    "alihsoka:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffffff"); ar.schermo("tagli", 1500); const d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { await ar.scatto(l, { k: .9, andata: 60, ritorno: 60, ruota: k % 2 ? .5 : -.5, colore: 0xffffff }); ar.lampo(0xffffff, 5, d); } ar.esplosione(d, 0xffffff, 50, { velocita: 2.5 }); ar.scossa = .35; },
    // ---- Pipsobà Fett ----
    "pipsobafett:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(.2, .5, 0)), d, { colore: 0xff4a4a, dim: .18, arco: 0, dur: 240 }); ar.esplosione(d, 0xff4a4a, 12, { velocita: 1.3 }); },
    "pipsobafett:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .4, 0)), d, { colore: 0xff9a3a, dim: .35, arco: .3, dur: 360 }); ar.esplosione(d, 0xff9a3a, 30, { velocita: 2.2 }); ar.scossa = .2; },
    "pipsobafett:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#5a7a3a"); ar.schermo("calore", 1500); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.colonna(a, 0xff9a3a, { alt: 2.5 }); await ar.proiettile(a.clone().add(V(0, 2, 0)), d, { colore: 0x5a7a3a, simbolo: "▲", dim: .7, arco: .8, dur: 480 }); ar.esplosione(d, 0xff9a3a, 60, { velocita: 2.8, su: 1.4 }); ar.scossa = .4; },
    // ---- Ritey ----
    "ritey:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .85, andata: 120, ruota: .3, colore: 0xd8b07a }); ar.esplosione(d, 0xd8b07a, 14, { velocita: 1.4 }); },
    "ritey:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(d, "⚙", "#bfbfbf", { n: 3, dim: .4, verso: ar.pos(l), durata: 600 }); await ar.scatto(l, { k: .9, andata: 110, colore: 0xd8b07a }); },
    "ritey:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fa8ff"); ar.schermo("sole", 1500); const d = ar.pos(1 - l); ar.lampo(0x4fa8ff, 6, ar.pos(l));
      for (let k = 0; k < 3; k++) await ar.scatto(l, { k: .9, andata: 80, ritorno: 70, ruota: k % 2 ? .4 : -.4, colore: 0x4fa8ff }); ar.esplosione(d, 0x4fa8ff, 55, { velocita: 2.6 }); ar.scossa = .35; },
    // ---- Aurothma ----
    "aurothma:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "«…»", "#f4ece0", { n: 2, dim: .4, verso: d, durata: 500 }); await ar.attendi(400); ar.lampo(0xf4ece0, 3, d); },
    "aurothma:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "✦", "#ffd04a", { n: 4, dim: .35, su: 1.3 }); await ar.colonna(p, 0xf4ece0, { alt: 2.3 }); },
    "aurothma:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f4ece0"); ar.schermo("bianco", 900); const d = ar.pos(1 - l); ar.simboli(d, "SFIDUCIA", "#ff4a4a", { n: 1, dim: .5 });
      await ar.getto(ar.pos(l), d, { colore: 0xf4ece0, dur: 500, densita: 4 }); ar.esplosione(d, 0xf4ece0, 45, { velocita: 2.2 }); ar.scossa = .25; },
    // ---- Diegoren ----
    "diegoren:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 120, ruota: .4, colore: 0xff2a2a }); ar.esplosione(d, 0xff2a2a, 18, { velocita: 1.7 }); },
    "diegoren:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "AAARGH", "#ff2a2a", { n: 1, dim: .5 }); await ar.vortice(l, { giri: 2, dur: 450, colore: 0xff2a2a }); ar.esplosione(p, 0xff2a2a, 20, { velocita: 1.4 }); },
    "diegoren:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2a2a"); ar.schermo("crepe", 1400); const d = ar.pos(1 - l);
      await ar.proiettile(ar.pos(l).add(V(0, .9, 0)), d, { colore: 0x2a2a2a, simbolo: "⛑", dim: .6, arco: .6, dur: 420, ruota: 2 }); ar.esplosione(d, 0xff2a2a, 50, { velocita: 2.5 }); ar.scossa = .35; },
    // ---- Senendulla ----
    "senendulla:0": async (ar, l) => { const d = ar.pos(1 - l); for (let k = 0; k < 3; k++) { ar.proiettile(ar.pos(l).add(V(0, 1.2, 0)), d, { colore: 0x5aff6a, dim: .16, arco: -.2, dur: 240 }); await ar.attendi(90); } await ar.attendi(160); ar.esplosione(d, 0x5aff6a, 14, { velocita: 1.4 }); },
    "senendulla:1": async (ar, l) => { const p = ar.pos(l); await ar.vortice(l, { giri: 3, dur: 600, colore: 0xff9a3a }); ar.simboli(p, "+3", "#ff9a3a", { n: 1, dim: .5 }); },
    "senendulla:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff9a3a"); ar.schermo("velocita", 1600); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.missili(a.clone().add(V(0, 1.5, 0)), d, { n: 6, colore: 0x5aff6a, dur: 440 }); ar.esplosione(d, 0xff9a3a, 55, { velocita: 2.6 }); ar.scossa = .35; },
    // ---- Viky Erso ----
    "vikyerso:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 90, ritorno: 90, colore: 0x8a7a5a }); ar.esplosione(d, 0x8a7a5a, 12, { velocita: 1.3 }); },
    "vikyerso:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .6, 0)), d, { colore: 0x4fc3ff, simbolo: "▤", dim: .45, arco: .4, dur: 380 }); ar.lampo(0x4fc3ff, 5, d); },
    "vikyerso:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fc3ff"); ar.schermo("allarme", 1500); const d = ar.pos(1 - l); await ar.cloni(l, { n: 3, colore: 0x8a7a5a, dur: 450, carica: true });
      await ar.scatto(l, { k: 1, andata: 150, colore: 0x4fc3ff }); ar.esplosione(d, 0x4fc3ff, 50, { velocita: 2.5 }); ar.scossa = .35; },
    // ================= Elementi =================
    // ---- Auraria (aria e oro) ----
    "auraria:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.getto(ar.pos(l), d, { colore: 0xffe08a, dur: 380, densita: 3, apertura: .4 }); ar.esplosione(d, 0xffe08a, 16, { velocita: 1.6 }); },
    "auraria:1": async (ar, l) => { const p = ar.pos(l); ar.luceScena(0xffd04a, { intensita: .4, dur: 800 }); await ar.vortice(l, { giri: 3, dur: 600, colore: 0xfff1bd }); ar.simboli(p, "➶", "#ffd04a", { n: 5, dim: .4, su: 1.4 }); },
    "auraria:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("dorato", 1800); ar.luceScena(0xffd04a, { intensita: .6, dur: 1800 }); const d = ar.pos(1 - l);
      await ar.vortice(1 - l, { giri: 4, dur: 800, colore: 0xffe08a }); ar.pioggia(d, { colore: 0xfff1bd, testo: "✦", n: 22, dur: 800 }); await ar.colonna(d, 0xffd04a, { alt: 4, larg: .7 }); ar.esplosione(d, 0xffd04a, 70, { velocita: 3, su: 1.6 }); ar.lampo(0xffffff, 8, d); ar.scossa = .5; },
    // ---- Senesuono (suono) ----
    "senesuono:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "♪", "#c38bff", { n: 3, dim: .45, verso: d, durata: 450 }); await ar.attendi(380); ar.lampo(0xc38bff, 4, d); ar.esplosione(d, 0xc38bff, 12, { velocita: 1.3 }); },
    "senesuono:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); for (let k = 0; k < 3; k++) { ar.ondaTerra(a.clone().lerp(d, k / 3), 0xc38bff, 3 + k); await ar.attendi(120); } ar.simboli(d, "♫", "#c38bff", { n: 4, dim: .4 }); ar.scossa = .25; },
    "senesuono:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c38bff"); ar.schermo("note", 1800); ar.luceScena(0x6a2aa0, { intensita: .5, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { ar.ondaTerra(a, 0xc38bff, 4 + k * 2); ar.simboli(a, ["♪", "♫", "♬", "𝄞"][k], "#e0c0ff", { n: 3, dim: .5, verso: d, durata: 500 }); await ar.attendi(200); }
      ar.esplosione(d, 0xc38bff, 60, { velocita: 2.8 }); ar.lampo(0xc38bff, 8, d); ar.scossa = .5; },
    // ---- Vikytal (rune del Nord) ----
    "vikytal:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 130, ruota: .45, colore: 0x8ac8ff }); ar.fendente(d, { colore: 0x8ac8ff }); ar.esplosione(d, 0x8ac8ff, 16, { velocita: 1.6 }); },
    "vikytal:1": async (ar, l) => { const p = ar.pos(l); ar.luceScena(0x4a8aff, { intensita: .35, dur: 800 }); await ar.orbita(l, { colore: 0x8ac8ff, testo: "ᚱ", n: 6, dur: 800, raggio: .9 }); ar.simboli(p, "ᛟ", "#8ac8ff", { n: 1, dim: .7 }); },
    "vikytal:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8ac8ff"); ar.schermo("gelo", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a, "ᚦ ᚱ ᛟ", "#8ac8ff", { n: 1, dim: .6 }); await ar.salto(l, { h: 1.8, dur: 600, giri: 1, colore: 0x8ac8ff });
      ar.fendente(d, { colore: 0xffffff, scala: 1.6 }); ar.ondaTerra(d, 0x8ac8ff, 9); ar.esplosione(d, 0x8ac8ff, 65, { velocita: 3 }); ar.lampo(0xffffff, 8, d); ar.scossa = .6; },
    // ---- Alessieno (veleno) ----
    "alessieno:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "🐍", "#7dff4a", { n: 1, dim: .5, verso: d, durata: 400 }); await ar.attendi(350); ar.esplosione(d, 0x7dff4a, 16, { velocita: 1.4 }); },
    "alessieno:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.getto(ar.pos(l), d, { colore: 0x7dff4a, dur: 600, densita: 5, dimensione: .22, apertura: .45 }); ar.simboli(d, "☠", "#7dff4a", { n: 3, dim: .4 }); },
    "alessieno:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff4a"); ar.schermo("verde", 1800); ar.luceScena(0x1a4a0a, { intensita: .5, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.proiettile(a.clone().add(V(0, .6, 0)), d, { colore: 0x7dff4a, simbolo: "🐍", dim: .8, arco: .7, dur: 500 }); ar.esplosione(d, 0x7dff4a, 60, { velocita: 2.6, su: 1.3 }); ar.simboli(d, "☠", "#7dff4a", { n: 6, dim: .45 }); ar.scossa = .4; },
    // ---- Diegaqua (acqua) ----
    "diegaqua:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.getto(ar.pos(l), d, { colore: 0x4fb8ff, dur: 420, densita: 5 }); ar.esplosione(d, 0x9fd8ff, 16, { velocita: 1.6 }); },
    "diegaqua:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("mare", 900); await ar.vortice(1 - l, { giri: 3, dur: 650, colore: 0x4fb8ff }); ar.esplosione(d, 0x9fd8ff, 22, { velocita: 1.6 }); },
    "diegaqua:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fb8ff"); ar.schermo("mare", 2000); ar.luceScena(0x0a3a7a, { intensita: .5, dur: 2000 }); const d = ar.pos(1 - l);
      ar.pioggia(d, { colore: 0x9fd8ff, n: 30, dur: 900, larg: 2 }); await ar.colonna(d, 0x4fb8ff, { alt: 4.5, larg: .9 }); ar.ondaTerra(d, 0x4fb8ff, 9); ar.esplosione(d, 0x9fd8ff, 70, { velocita: 3 }); ar.scossa = .55; },
    // ---- Pipgelo (ghiaccio) ----
    "pipgelo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .5, 0)), d, { colore: 0xbfe8ff, simbolo: "❄", dim: .45, arco: .2, dur: 300 }); ar.esplosione(d, 0xbfe8ff, 16, { velocita: 1.5 }); },
    "pipgelo:1": async (ar, l) => { const d = ar.pos(1 - l); ar.pioggia(d, { colore: 0xdff4ff, testo: "❄", n: 16, dur: 800 }); await ar.attendi(500); ar.lampo(0xbfe8ff, 4, d); },
    "pipgelo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#bfe8ff"); ar.schermo("gelo", 2000); ar.luceScena(0x9fd8ff, { intensita: .5, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.pioggia(d, { colore: 0xffffff, testo: "❄", n: 26, dur: 1000, larg: 2 }); await ar.raggio(a.clone().add(V(0, .5, 0)), d, { colore: 0xbfe8ff, spessore: .22, dur: 600 }); await ar.colonna(d, 0xdff4ff, { alt: 3, larg: .8 }); ar.esplosione(d, 0xffffff, 60, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Ritacrys (cristallo) ----
    "ritacrys:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(.2, .5, 0)), d, { colore: 0x9fe8ff, simbolo: "◆", dim: .4, arco: .1, dur: 260 }); ar.esplosione(d, 0x9fe8ff, 14, { velocita: 1.5 }); },
    "ritacrys:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); for (let k = 0; k < 3; k++) { ar.proiettile(a.clone().add(V((k - 1) * .3, .7, 0)), d, { colore: 0x9fe8ff, simbolo: "◆", dim: .35, arco: .3, dur: 300 }); await ar.attendi(110); } await ar.attendi(200); ar.esplosione(d, 0x9fe8ff, 22, { velocita: 1.8 }); },
    "ritacrys:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9fe8ff"); ar.schermo("bianco", 700); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { await ar.raggio(a.clone().add(V((k - 1.5) * .35, .8, 0)), d, { colore: [0xff6ad5, 0x6ad5ff, 0xfff06a, 0x9fe8ff][k], spessore: .1, dur: 260 }); ar.lampo(0xffffff, 4, d); }
      ar.esplosione(d, 0x9fe8ff, 60, { velocita: 2.6 }); ar.simboli(d, "◆", "#9fe8ff", { n: 8, dim: .4 }); ar.scossa = .35; },
    // ---- Alisombra (ombra) ----
    "alisombra:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.teletrasporto(l, { colore: 0x8a3aff }); ar.fendente(d, { colore: 0xb866ff }); ar.esplosione(d, 0x8a3aff, 14, { velocita: 1.4 }); },
    "alisombra:1": async (ar, l) => { ar.schermo("viola", 900); await ar.cloni(l, { n: 2, colore: 0x5a1a9a, dur: 500 }); },
    "alisombra:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b866ff"); ar.schermo("buio", 1800); ar.luceScena(0x100018, { intensita: .15, dur: 1800 }); const d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { await ar.teletrasporto(l, { colore: 0x8a3aff }); ar.fendente(d, { colore: 0xb866ff, scala: 1.3 }); } ar.esplosione(d, 0x8a3aff, 60, { velocita: 2.6 }); ar.lampo(0xb866ff, 7, d); ar.scossa = .4; },
    // ---- Giuliflora (natura) ----
    "giuliflora:0": async (ar, l) => { const d = ar.pos(1 - l); ar.linea(ar.pos(l).add(V(0, .4, 0)), d, 0x4fd38a, { dur: 400, spessore: .04, onde: 3 }); await ar.attendi(320); ar.esplosione(d, 0x4fd38a, 14, { velocita: 1.4 }); },
    "giuliflora:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("fiori", 1200); await ar.colonna(p, 0x7dffb0, { alt: 2.2 }); ar.simboli(p, "✿", "#ff8fd8", { n: 6, dim: .35, su: 1.3 }); },
    "giuliflora:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fd38a"); ar.schermo("fiori", 1800); ar.luceScena(0x2a6a2a, { intensita: .5, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { ar.linea(a.clone().add(V((k - 1.5) * .3, .3, 0)), d, 0x4fd38a, { dur: 500, spessore: .05, onde: 4 }); await ar.attendi(90); }
      await ar.attendi(300); ar.esplosione(d, 0xff8fd8, 55, { velocita: 2.4 }); ar.simboli(d, "❀", "#ff8fd8", { n: 8, dim: .4 }); ar.scossa = .3; },
    // ---- Simoluce (luce) ----
    "simoluce:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.raggio(ar.pos(l).add(V(0, .5, 0)), d, { colore: 0xfff1bd, spessore: .1, dur: 380 }); ar.lampo(0xfff1bd, 5, d); },
    "simoluce:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("sole", 1000); await ar.colonna(p, 0xffd04a, { alt: 2.5 }); ar.simboli(p, "+3", "#ffd04a", { n: 1, dim: .5 }); },
    "simoluce:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("sole", 1800); ar.luceScena(0xffe9a8, { intensita: .7, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.colonna(a, 0xfff1bd, { alt: 3.5 }); await ar.raggio(a.clone().add(V(0, 1.2, 0)), d, { colore: 0xfff1bd, spessore: .3, dur: 700 }); ar.schermo("bianco", 600); ar.esplosione(d, 0xffd04a, 70, { velocita: 3 }); ar.scossa = .45; },
    // ---- Tiziamma (fuoco) ----
    "tiziamma:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 120, ruota: .3, colore: 0xff6a2a }); ar.esplosione(d, 0xff6a2a, 20, { velocita: 1.8 }); },
    "tiziamma:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.getto(ar.pos(l), d, { colore: 0xff7a45, dur: 650, densita: 6 }); ar.esplosione(d, 0xff4a1a, 24, { velocita: 1.8 }); },
    "tiziamma:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6a2a"); ar.schermo("inferno", 1800); ar.luceScena(0xff4a1a, { intensita: .7, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.colonna(a, 0xff6a2a, { alt: 3 }); await ar.getto(a, d, { colore: 0xff7a45, dur: 800, densita: 9, dimensione: .22, apertura: .5 }); await ar.colonna(d, 0xff4a1a, { alt: 4, larg: .8 }); ar.esplosione(d, 0xff6a2a, 70, { velocita: 3, su: 1.6 }); ar.scossa = .55; },
    // ---- Lollonova (cosmo) ----
    "lollonova:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "✦", "#d08cff", { n: 5, dim: .3, verso: d, durata: 450 }); await ar.attendi(380); ar.esplosione(d, 0xd08cff, 14, { velocita: 1.4 }); },
    "lollonova:1": async (ar, l) => { const d = ar.pos(1 - l); ar.luceScena(0x1a0a3a, { intensita: .3, dur: 900 }); await ar.vortice(1 - l, { giri: 2, dur: 600, colore: 0x6a3aff }); ar.crescita(1 - l, { scala: .8, dur: 500, colore: 0x6a3aff }); },
    "lollonova:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d08cff"); ar.schermo("spazio", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.orbita(l, { colore: 0xd08cff, testo: "✦", n: 8, dur: 700, raggio: 1 }); await ar.proiettile(a.clone().add(V(0, 1, 0)), d, { colore: 0xffffff, dim: .8, arco: .4, dur: 500 });
      ar.schermo("bianco", 700); ar.esplosione(d, 0xd08cff, 80, { velocita: 3.4, su: 1.5 }); ar.lampo(0xffffff, 10, d); ar.scossa = .5; },
    // ---- Ludomagma (magma) ----
    "ludomagma:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 130, ruota: .35, colore: 0xff4a1a }); ar.esplosione(d, 0xff8a2a, 20, { velocita: 1.8 }); ar.ondaTerra(d, 0xff4a1a, 3); },
    "ludomagma:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("calore", 1000); await ar.colonna(p, 0xff4a1a, { alt: 2.6 }); ar.esplosione(p, 0xff8a2a, 26, { velocita: 1.6, su: 1.4 }); },
    "ludomagma:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff4a1a"); ar.schermo("terremoto", 1800); ar.luceScena(0xff3a0a, { intensita: .6, dur: 1800 }); const d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.proiettile(d.clone().add(V((k - 2) * .4, 4, 0)), d.clone().add(V((k - 2) * .25, 0, 0)), { colore: 0xff6a2a, dim: .45, arco: 0, dur: 380 }); await ar.attendi(90); }
      await ar.attendi(300); ar.ondaTerra(d, 0xff4a1a, 9); ar.esplosione(d, 0xff8a2a, 70, { velocita: 3 }); ar.scossa = .6; },
    // ---- Mauricore (terra) ----
    "mauricore:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .85, andata: 150, ruota: .25, colore: 0x8a6a4a }); ar.esplosione(d, 0x8a6a4a, 18, { velocita: 1.6 }); },
    "mauricore:1": async (ar, l) => { const p = ar.pos(l); await ar.orbita(l, { colore: 0x8a6a4a, testo: "▲", n: 6, dur: 750, raggio: .9 }); ar.ondaTerra(p, 0x8a6a4a, 3); },
    "mauricore:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a6a4a"); ar.schermo("crepe", 1600); const d = ar.pos(1 - l);
      await ar.salto(l, { h: 1.6, dur: 560, giri: 0, colore: 0x8a6a4a }); ar.ondaTerra(d, 0x8a6a4a, 10); ar.schermo("terremoto", 1200); ar.esplosione(d, 0x8a6a4a, 60, { velocita: 2.8, su: 1.4 }); ar.scossa = .65; },
    // ---- Samulmine (fulmine) ----
    "samulmine:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.fulmine(ar.pos(l).add(V(0, .5, 0)), d, { colore: 0x9fd8ff, volte: 1 }); ar.lampo(0x9fd8ff, 4, d); },
    "samulmine:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.fulmine(d.clone().add(V(0, 4, 0)), d, { colore: 0xffffff, volte: 2, spessore: 2 }); ar.lampo(0xffffff, 7, d); ar.esplosione(d, 0x9fd8ff, 22, { velocita: 2 }); ar.scossa = .25; },
    "samulmine:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9fd8ff"); ar.schermo("tempesta", 1800); ar.luceScena(0x05102a, { intensita: .2, dur: 1800 }); const d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { await ar.fulmine(d.clone().add(V((k - 1.5) * .5, 4, 0)), d, { colore: 0x9fd8ff, volte: 1, spessore: 2 }); ar.lampo(0xffffff, 6, d); } ar.esplosione(d, 0x9fd8ff, 60, { velocita: 2.8 }); ar.scossa = .45; },

    // ================= Creature Mistiche =================
    // ---- Lollendigo (wendigo) ----
    "lollendigo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 120, ruota: .4, colore: 0xbfe8ff }); ar.fendente(d, { colore: 0xdff4ff }); ar.esplosione(d, 0xbfe8ff, 18, { velocita: 1.7 }); },
    "lollendigo:1": async (ar, l) => { const d = ar.pos(1 - l); ar.luceScena(0x0a1428, { intensita: .3, dur: 900 }); ar.simboli(ar.pos(l), "AAUUHH", "#bfe8ff", { n: 1, dim: .5, verso: d, durata: 600 }); await ar.vortice(1 - l, { giri: 2, dur: 600, colore: 0x9fb8d8 }); },
    "lollendigo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#bfe8ff"); ar.schermo("gelo", 2000); ar.luceScena(0x0a1428, { intensita: .3, dur: 2000 }); const d = ar.pos(1 - l);
      ar.pioggia(d, { colore: 0xffffff, testo: "❄", n: 24, dur: 1000, larg: 2 }); for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .95, andata: 80, ritorno: 80, ruota: k % 2 ? .5 : -.5, colore: 0xbfe8ff }); ar.fendente(d, { colore: 0xffffff, scala: 1.3 }); }
      ar.esplosione(d, 0xbfe8ff, 65, { velocita: 3 }); ar.lampo(0xbfe8ff, 8, d); ar.scossa = .5; },
    // ---- Senelagoon (ninfa della laguna) ----
    "senelagoon:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.getto(ar.pos(l), d, { colore: 0x3a8a6a, dur: 420, densita: 4 }); ar.esplosione(d, 0x6ac89a, 14, { velocita: 1.4 }); },
    "senelagoon:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "✿", "#f0f4e0", { n: 5, dim: .4, su: 1.3 }); await ar.colonna(p, 0x6ac89a, { alt: 2.3 }); },
    "senelagoon:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6ac89a"); ar.schermo("mare", 2000); ar.luceScena(0x0a2a1e, { intensita: .5, dur: 2000 }); const d = ar.pos(1 - l);
      await ar.vortice(1 - l, { giri: 4, dur: 800, colore: 0x3a8a6a }); await ar.colonna(d, 0x2a6a4a, { alt: 4, larg: .9 }); ar.ondaTerra(d, 0x6ac89a, 8); ar.esplosione(d, 0x6ac89a, 60, { velocita: 2.8 }); ar.scossa = .5; },
    // ---- Vikyeletro (scheletro dei fulmini) ----
    "vikyeletro:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.fulmine(ar.pos(l).add(V(0, .5, 0)), d, { colore: 0xb866ff, volte: 1 }); ar.simboli(d, "☠", "#e0d0ff", { n: 1, dim: .5 }); },
    "vikyeletro:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("viola", 900); ar.simboli(d, "☠", "#b866ff", { n: 4, dim: .4 }); await ar.vortice(1 - l, { giri: 2, dur: 550, colore: 0x8a3aff }); },
    "vikyeletro:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b866ff"); ar.schermo("tempesta", 2000); ar.luceScena(0x14002a, { intensita: .2, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.cloni(l, { n: 3, colore: 0xe0d0ff, dur: 450, carica: true }); for (let k = 0; k < 4; k++) { ar.proiettile(a.clone().add(V((k - 1.5) * .3, .5, 0)), d, { colore: 0xe0d0ff, simbolo: "☠", dim: .45, arco: .4, dur: 320 }); await ar.attendi(100); }
      await ar.fulmine(d.clone().add(V(0, 4, 0)), d, { colore: 0xb866ff, volte: 2, spessore: 2 }); ar.esplosione(d, 0xb866ff, 60, { velocita: 2.8 }); ar.scossa = .45; },
    // ---- Aligorgona (gorgone) ----
    "aligorgona:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .5, 0)), d, { colore: 0x8aa84a, simbolo: "🐍", dim: .5, arco: .3, dur: 320 }); ar.esplosione(d, 0x8aa84a, 14, { velocita: 1.4 }); },
    "aligorgona:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.raggio(ar.pos(l).add(V(0, .7, 0)), d, { colore: 0xffd04a, spessore: .06, dur: 420 }); ar.lampo(0xffd04a, 5, d); ar.schermo("bn", 700); },
    "aligorgona:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("bn", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 2; k++) { ar.raggio(a.clone().add(V((k - .5) * .2, .8, 0)), d, { colore: 0xffd04a, spessore: .1, dur: 600 }); } await ar.attendi(600);
      ar.crescita(1 - l, { scala: .85, dur: 600, colore: 0x8a8a8a }); ar.esplosione(d, 0x9a9a9a, 55, { velocita: 2.4 }); ar.schermo("crepe", 1000); ar.scossa = .4; },
    // ---- Giulistrega (strega) ----
    "giulistrega:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.salto(l, { h: 1.2, dur: 480, giri: 0, colore: 0xc38bff }); ar.esplosione(d, 0xc38bff, 16, { velocita: 1.5 }); },
    "giulistrega:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("pentacolo", 1100); await ar.proiettile(ar.pos(l).add(V(0, .6, 0)), d, { colore: 0xc38bff, simbolo: "✶", dim: .45, arco: .4, dur: 380 }); ar.simboli(d, "✶", "#c38bff", { n: 4, dim: .35 }); },
    "giulistrega:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff4a"); ar.schermo("verde", 1800); ar.luceScena(0x1a2a0a, { intensita: .5, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.colonna(a, 0x7dff4a, { alt: 2.5 }); for (let k = 0; k < 5; k++) { ar.proiettile(a.clone().add(V(0, 1, 0)), d.clone().add(V((k - 2) * .25, 0, 0)), { colore: 0x7dff4a, dim: .3, arco: .9, dur: 420 }); await ar.attendi(80); }
      await ar.attendi(350); ar.esplosione(d, 0x7dff4a, 60, { velocita: 2.6, su: 1.4 }); ar.simboli(d, "☠", "#7dff4a", { n: 3, dim: .45 }); ar.scossa = .4; },
    // ---- Samulupo (lupo mannaro) ----
    "samulupo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 110, ruota: .45, colore: 0x8a6a4a }); ar.schermo("tagli", 600); ar.esplosione(d, 0xa08060, 16, { velocita: 1.6 }); },
    "samulupo:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("luna", 1200); ar.simboli(p, "AUUUUU", "#f2efe0", { n: 1, dim: .55 }); await ar.crescita(l, { scala: 1.25, dur: 600, colore: 0xf2efe0 }); },
    "samulupo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2efe0"); ar.schermo("luna", 1900); const d = ar.pos(1 - l);
      ar.simboli(ar.pos(l), "AUUUUUUU", "#f2efe0", { n: 1, dim: .6 }); await ar.attendi(300);
      for (let k = 0; k < 4; k++) { await ar.scatto(l, { k: 1, andata: 70, ritorno: 60, ruota: k % 2 ? .5 : -.5, colore: 0xa08060 }); ar.fendente(d, { colore: 0xffffff, scala: 1.2 }); }
      ar.esplosione(d, 0xa08060, 60, { velocita: 2.8 }); ar.scossa = .5; },
    // ---- Simospirit (fantasma) ----
    "simospirit:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "Buuu", "#dff4ff", { n: 1, dim: .45, verso: d, durata: 450 }); await ar.attendi(380); ar.lampo(0xdff4ff, 4, d); },
    "simospirit:1": async (ar, l) => { await ar.teletrasporto(l, { colore: 0xdff4ff, dietro: false }); ar.schermo("patrono", 900); },
    "simospirit:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#dff4ff"); ar.schermo("patrono", 1800); ar.luceScena(0x9fb8d8, { intensita: .4, dur: 1800 }); const d = ar.pos(1 - l);
      await ar.teletrasporto(l, { colore: 0xdff4ff }); await ar.vortice(1 - l, { giri: 3, dur: 700, colore: 0xdff4ff }); ar.esplosione(d, 0xdff4ff, 55, { velocita: 2.5 }); ar.lampo(0xffffff, 7, d); ar.scossa = .35; },
    // ---- Auranshee (banshee) ----
    "auranshee:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "~", "#ffe08a", { n: 3, dim: .5, verso: d, durata: 450 }); await ar.attendi(380); ar.esplosione(d, 0xffe08a, 12, { velocita: 1.3 }); },
    "auranshee:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); for (let k = 0; k < 3; k++) { ar.ondaTerra(a.clone().lerp(d, k / 3), 0xffe08a, 3 + k); await ar.attendi(110); } ar.simboli(d, "!!", "#ffe08a", { n: 2, dim: .45 }); ar.scossa = .25; },
    "auranshee:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("dorato", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a, "AAAAAAH", "#ffe08a", { n: 1, dim: .6 }); for (let k = 0; k < 4; k++) { ar.ondaTerra(a, 0xffd04a, 4 + k * 2); await ar.attendi(160); }
      await ar.raggio(a.clone().add(V(0, .7, 0)), d, { colore: 0xffe08a, spessore: .25, dur: 600 }); ar.esplosione(d, 0xffd04a, 60, { velocita: 2.8 }); ar.scossa = .45; },
    // ---- Diegombie (zombie) ----
    "diegombie:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .8, andata: 260, ritorno: 340, ruota: .15, colore: 0x7dff4a }); ar.esplosione(d, 0x6a8a3a, 14, { velocita: 1.3 }); },
    "diegombie:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "…ancora qui", "#7dff4a", { n: 1, dim: .45 }); await ar.colonna(p, 0x7dff4a, { alt: 2 }); },
    "diegombie:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff4a"); ar.schermo("verde", 1800); ar.luceScena(0x0a1a0a, { intensita: .3, dur: 1800 }); const d = ar.pos(1 - l);
      await ar.cloni(l, { n: 4, colore: 0x6a8a3a, dur: 500, carica: true }); for (let k = 0; k < 4; k++) { ar.lampo(0x7dff4a, 3, d); await ar.attendi(120); } ar.esplosione(d, 0x7dff4a, 55, { velocita: 2.4 }); ar.scossa = .4; },
    // ---- Ludogargo (gargoyle) ----
    "ludogargo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .85, andata: 130, ruota: .3, colore: 0x8a8a96 }); ar.esplosione(d, 0x8a8a96, 16, { velocita: 1.5 }); },
    "ludogargo:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("bn", 800); await ar.orbita(l, { colore: 0x8a8a96, testo: "◆", n: 6, dur: 750, raggio: .9 }); ar.ondaTerra(p, 0x8a8a96, 3); },
    "ludogargo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a8a96"); ar.schermo("pipistrelli", 1600); const d = ar.pos(1 - l);
      await ar.salto(l, { h: 2.4, dur: 700, giri: 1, colore: 0x8a8a96 }); ar.ondaTerra(d, 0x8a8a96, 9); ar.schermo("crepe", 1000); ar.esplosione(d, 0x8a8a96, 60, { velocita: 2.8, su: 1.4 }); ar.scossa = .6; },
    // ---- Maurimmia (mummia) ----
    "maurimmia:0": async (ar, l) => { const d = ar.pos(1 - l); ar.linea(ar.pos(l).add(V(0, .5, 0)), d, 0xe8d8b0, { dur: 380, spessore: .05, onde: 2 }); await ar.attendi(320); ar.esplosione(d, 0xe8d8b0, 14, { velocita: 1.3 }); },
    "maurimmia:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(d, "☥", "#ffd04a", { n: 3, dim: .5 }); ar.luceScena(0x2a1a00, { intensita: .4, dur: 900 }); await ar.vortice(1 - l, { giri: 2, dur: 600, colore: 0xffd04a }); },
    "maurimmia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("calore", 1900); ar.luceScena(0x8a6a2a, { intensita: .5, dur: 1900 }); const d = ar.pos(1 - l);
      ar.pioggia(d, { colore: 0xd8b07a, n: 40, dur: 1000, larg: 2.4 }); await ar.vortice(1 - l, { giri: 4, dur: 900, colore: 0xd8b07a }); ar.esplosione(d, 0xd8b07a, 60, { velocita: 2.8 }); ar.scossa = .45; },
    // ---- Alessiaracne (ragno) ----
    "alessiaracne:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 100, ritorno: 90, colore: 0xff2a4a }); ar.simboli(d, "🕷", "#ff2a4a", { n: 1, dim: .5 }); },
    "alessiaracne:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("ragnatela", 1100); await ar.ragnatela(ar.pos(l).add(V(0, .5, 0)), d, 0xffffff); },
    "alessiaracne:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2a4a"); ar.schermo("ragnatela", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { ar.proiettile(a.clone().add(V((k - 1.5) * .3, .4, 0)), d, { colore: 0x2a0a0a, simbolo: "🕷", dim: .45, arco: .5, dur: 360 }); await ar.attendi(100); }
      await ar.attendi(300); ar.esplosione(d, 0xff2a4a, 50, { velocita: 2.4 }); ar.scossa = .35; },
    // ---- Pipkenstein (mostro di Frankenstein) ----
    "pipkenstein:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .85, andata: 200, ritorno: 280, ruota: .2, colore: 0x7dff4a }); ar.esplosione(d, 0x7dff4a, 16, { velocita: 1.5 }); },
    "pipkenstein:1": async (ar, l) => { const p = ar.pos(l); await ar.fulmine(p.clone().add(V(0, 4, 0)), p, { colore: 0xc8ffb0, volte: 2 }); ar.lampo(0xc8ffb0, 6, p); ar.simboli(p, "+3", "#7dff4a", { n: 1, dim: .5 }); },
    "pipkenstein:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff4a"); ar.schermo("tempesta", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.fulmine(a.clone().add(V(0, 4, 0)), a, { colore: 0xc8ffb0, volte: 3, spessore: 2 }); ar.simboli(a, "È VIVO!", "#7dff4a", { n: 1, dim: .55 });
      await ar.scatto(l, { k: 1, andata: 160, colore: 0x7dff4a }); ar.esplosione(d, 0x7dff4a, 60, { velocita: 2.8 }); ar.lampo(0xc8ffb0, 8, d); ar.scossa = .5; },
    // ---- Ritarena (sirena) ----
    "ritarena:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.getto(ar.pos(l), d, { colore: 0x4fd8d8, dur: 400, densita: 4 }); ar.esplosione(d, 0x9fe8ff, 14, { velocita: 1.4 }); },
    "ritarena:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "♪", "#9fe8ff", { n: 5, dim: .4, su: 1.4 }); await ar.colonna(p, 0x4fd8d8, { alt: 2.2 }); },
    "ritarena:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fd8d8"); ar.schermo("mare", 1900); ar.luceScena(0x0a2a3a, { intensita: .5, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a, "♫", "#9fe8ff", { n: 4, dim: .45, verso: d, durata: 600 }); await ar.attendi(400); await ar.colonna(d, 0x1a5a7a, { alt: 3.5, larg: .8 }); ar.esplosione(d, 0x4fd8d8, 55, { velocita: 2.6 }); ar.scossa = .4; },
    // ---- Tizidrac (vampiro) ----
    "tizidrac:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.teletrasporto(l, { colore: 0x8a0a1a }); ar.simboli(d, "♥", "#ff2a3a", { n: 3, dim: .35, verso: ar.pos(l), durata: 500 }); },
    "tizidrac:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("pipistrelli", 1300); ar.pioggia(d, { colore: 0x1a0a14, testo: "▾", n: 14, dur: 700 }); await ar.attendi(500); ar.lampo(0x8a0a1a, 4, d); },
    "tizidrac:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2a3a"); ar.schermo("rosso", 1900); ar.luceScena(0x2a0008, { intensita: .3, dur: 1900 }); const d = ar.pos(1 - l);
      ar.schermo("pipistrelli", 1400); await ar.teletrasporto(l, { colore: 0x8a0a1a }); ar.simboli(d, "♥", "#ff2a3a", { n: 8, dim: .4, verso: ar.pos(l), durata: 700 }); ar.esplosione(d, 0xff2a3a, 55, { velocita: 2.5 }); ar.scossa = .4; },

    // ================= Cyborg =================
    // ---- Alessi.AI ----
    "alessiai:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(d, "⌖", "#38e0ff", { n: 1, dim: .6 }); await ar.raggio(ar.pos(l).add(V(0, .6, 0)), d, { colore: 0x38e0ff, spessore: .06, dur: 380 }); ar.lampo(0x38e0ff, 4, d); },
    "alessiai:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("codice", 1000); await ar.orbita(l, { colore: 0x38e0ff, testo: "01", n: 6, dur: 750, raggio: .9 }); ar.simboli(p, "+3", "#38e0ff", { n: 1, dim: .5 }); },
    "alessiai:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#38e0ff"); ar.schermo("codice", 2000); ar.luceScena(0x0a2a3a, { intensita: .5, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d, "⌖", "#38e0ff", { n: 1, dim: .8 }); await ar.attendi(300); for (let k = 0; k < 5; k++) { ar.raggio(a.clone().add(V((k - 2) * .25, .8, 0)), d, { colore: 0x38e0ff, spessore: .07, dur: 300 }); await ar.attendi(80); }
      await ar.attendi(300); ar.schermo("bianco", 600); ar.esplosione(d, 0x38e0ff, 70, { velocita: 3 }); ar.scossa = .5; },
    // ---- Diegobot ----
    "diegobot:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .85, andata: 160, ruota: .2, colore: 0x4fa8ff }); ar.esplosione(d, 0xc8d0e0, 20, { velocita: 1.8 }); ar.ondaTerra(d, 0x4fa8ff, 3); },
    "diegobot:1": async (ar, l) => { const p = ar.pos(l); ar.luceScena(0x0a2a5a, { intensita: .4, dur: 800 }); await ar.orbita(l, { colore: 0x4fa8ff, testo: "⬡", n: 6, dur: 750, raggio: .9 }); },
    "diegobot:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fa8ff"); ar.schermo("allarme", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.colonna(a, 0x4fa8ff, { alt: 3 }); await ar.raggio(a.clone().add(V(0, .5, 0)), d, { colore: 0x9fd8ff, spessore: .35, dur: 700 }); ar.esplosione(d, 0x4fa8ff, 70, { velocita: 3.2, su: 1.5 }); ar.lampo(0xffffff, 9, d); ar.scossa = .6; },
    // ---- Ritron ----
    "ritron:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.raggio(ar.pos(l).add(V(.2, .5, 0)), d, { colore: 0xb866ff, spessore: .08, dur: 300 }); ar.esplosione(d, 0xb866ff, 14, { velocita: 1.4 }); },
    "ritron:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); for (let k = 0; k < 3; k++) { ar.proiettile(a.clone().add(V(.2, .5, 0)), d, { colore: 0xb866ff, dim: .16, arco: 0, dur: 200 }); await ar.attendi(90); } await ar.attendi(160); ar.esplosione(d, 0xb866ff, 20, { velocita: 1.6 }); },
    "ritron:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b866ff"); ar.schermo("viola", 1800); ar.luceScena(0x2a0a4a, { intensita: .5, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.esplosione(a.clone().add(V(0, .6, 0)), 0xb866ff, 20, { velocita: .8 }); await ar.attendi(400); await ar.raggio(a.clone().add(V(0, .6, 0)), d, { colore: 0xe0c0ff, spessore: .4, dur: 700 }); ar.schermo("bianco", 600); ar.esplosione(d, 0xb866ff, 70, { velocita: 3 }); ar.scossa = .55; },
    // ---- Piptron ----
    "piptron:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .85, andata: 140, ruota: .2, colore: 0xffd04a }); ar.esplosione(d, 0xffd04a, 16, { velocita: 1.5 }); },
    "piptron:1": async (ar, l) => { const p = ar.pos(l); ar.luceScena(0x3a2a00, { intensita: .35, dur: 800 }); await ar.colonna(p, 0xffd04a, { alt: 2.4 }); ar.ondaTerra(p, 0xffd04a, 3); },
    "piptron:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("calore", 1800); ar.luceScena(0xff9a1f, { intensita: .6, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.esplosione(a.clone().add(V(0, .4, 0)), 0xffd04a, 30, { velocita: .9 }); await ar.attendi(350); await ar.proiettile(a.clone().add(V(0, .5, 0)), d, { colore: 0xffd04a, dim: .9, arco: .2, dur: 480 }); ar.esplosione(d, 0xff9a1f, 70, { velocita: 3 }); ar.scossa = .5; },
    // ---- Senetron ----
    "senetron:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "</>", "#7dff4a", { n: 2, dim: .4, verso: d, durata: 450 }); await ar.attendi(380); ar.lampo(0x7dff4a, 4, d); },
    "senetron:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("codice", 1100); ar.simboli(d, "ERROR", "#7dff4a", { n: 1, dim: .5 }); await ar.vortice(1 - l, { giri: 2, dur: 550, colore: 0x7dff4a }); },
    "senetron:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff4a"); ar.schermo("codice", 2000); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.simboli(a, ["0", "1", "</>", "#", "%", "@"][k], "#7dff4a", { n: 2, dim: .4, verso: d, durata: 450 }); await ar.attendi(90); }
      await ar.attendi(400); ar.simboli(d, "100%", "#7dff4a", { n: 1, dim: .6 }); ar.esplosione(d, 0x7dff4a, 55, { velocita: 2.5 }); ar.scossa = .35; },
    // ---- Tizitron ----
    "tizitron:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(.2, .5, 0)), d, { colore: 0xc8d0e0, simbolo: "✊", dim: .5, arco: .1, dur: 280 }); ar.esplosione(d, 0x4fa8ff, 16, { velocita: 1.6 }); },
    "tizitron:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("rosso", 900); await ar.crescita(l, { scala: 1.2, dur: 500, colore: 0xff2a3a }); ar.simboli(p, "!!", "#ff2a3a", { n: 2, dim: .45 }); },
    "tizitron:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fa8ff"); ar.schermo("allarme", 1600); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.missili(a.clone().add(V(0, .6, 0)), d, { n: 8, colore: 0xff7a45, dur: 520 }); ar.esplosione(d, 0xff7a45, 65, { velocita: 3 }); ar.scossa = .5; },
    // ---- Vikybyte ----
    "vikybyte:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.teletrasporto(l, { colore: 0xff9a3a }); ar.lampo(0xff9a3a, 4, d); ar.esplosione(d, 0xff9a3a, 14, { velocita: 1.4 }); },
    "vikybyte:1": async (ar, l) => { ar.schermo("ubriaco", 900); await ar.cloni(l, { n: 3, colore: 0xff9a3a, dur: 500 }); },
    "vikybyte:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff9a3a"); ar.schermo("codice", 1800); const d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { await ar.teletrasporto(l, { colore: 0xff9a3a }); ar.lampo(0xff9a3a, 5, d); } ar.esplosione(d, 0xff9a3a, 60, { velocita: 2.8 }); ar.scossa = .4; },
    // ---- GiuliByte ----
    "giulibyte:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .5, 0)), d, { colore: 0x7dff4a, dim: .3, arco: .2, dur: 300 }); ar.esplosione(d, 0x7dff4a, 14, { velocita: 1.4 }); },
    "giulibyte:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "⚙", "#7dff4a", { n: 4, dim: .35, su: 1.3 }); await ar.colonna(p, 0x7dff4a, { alt: 2.2 }); },
    "giulibyte:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff4a"); ar.schermo("verde", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { ar.linea(a.clone().add(V((k - 1) * .3, .3, 0)), d, 0x7dff4a, { dur: 500, spessore: .04, onde: 3 }); await ar.attendi(90); } await ar.attendi(350); ar.esplosione(d, 0x7dff4a, 50, { velocita: 2.3 }); ar.scossa = .3; },
    // ---- Lolloborg ----
    "lolloborg:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.raggio(ar.pos(l).add(V(0, .7, 0)), d, { colore: 0x9d7bff, spessore: .06, dur: 340 }); ar.lampo(0x9d7bff, 4, d); },
    "lolloborg:1": async (ar, l) => { const d = ar.pos(1 - l); ar.luceScena(0x1a0a3a, { intensita: .3, dur: 900 }); await ar.ragnatela(ar.pos(l).add(V(0, .5, 0)), d, 0x9d7bff); ar.simboli(d, "⬡", "#9d7bff", { n: 4, dim: .35 }); },
    "lolloborg:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9d7bff"); ar.schermo("viola", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a, "SARAI ASSIMILATO", "#9d7bff", { n: 1, dim: .45 }); await ar.attendi(400); await ar.raggio(a.clone().add(V(0, .7, 0)), d, { colore: 0x9d7bff, spessore: .3, dur: 600 }); ar.esplosione(d, 0x9d7bff, 60, { velocita: 2.8 }); ar.scossa = .45; },
    // ---- Ludovolt ----
    "ludovolt:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.fulmine(ar.pos(l).add(V(0, .5, 0)), d, { colore: 0xffe04a, volte: 1 }); ar.lampo(0xffe04a, 4, d); },
    "ludovolt:1": async (ar, l) => { const a = ar.pos(l).add(V(0, .5, 0)), d = ar.pos(1 - l); for (let k = 0; k < 3; k++) { ar.fulmine(a, d, { colore: 0xffe04a, volte: 1 }); await ar.attendi(120); } ar.esplosione(d, 0xff9a1f, 22, { velocita: 1.7 }); },
    "ludovolt:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffe04a"); ar.schermo("tempesta", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.colonna(a, 0xffe04a, { alt: 3 }); for (let k = 0; k < 4; k++) { await ar.fulmine(a.clone().add(V(0, .6, 0)), d, { colore: 0xffe04a, volte: 2, spessore: 2 }); ar.lampo(0xffffff, 6, d); } ar.esplosione(d, 0xffe04a, 60, { velocita: 2.8 }); ar.scossa = .45; },
    // ---- Samulex ----
    "samulex:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.fulmine(ar.pos(l).add(V(0, .5, 0)), d, { colore: 0x4fc3ff, volte: 1 }); ar.esplosione(d, 0x4fc3ff, 14, { velocita: 1.4 }); },
    "samulex:1": async (ar, l) => { const p = ar.pos(l); ar.luceScena(0x0a2a5a, { intensita: .4, dur: 800 }); await ar.vortice(l, { giri: 2, dur: 500, colore: 0x4fc3ff }); ar.simboli(p, "⚡", "#4fc3ff", { n: 4, dim: .35, su: 1.3 }); },
    "samulex:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fc3ff"); ar.schermo("tempesta", 1800); const d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { await ar.fulmine(d.clone().add(V((k - 1) * .5, 4, 0)), d, { colore: 0x4fc3ff, volte: 2, spessore: 2 }); ar.lampo(0xffffff, 6, d); } ar.esplosione(d, 0x4fc3ff, 60, { velocita: 2.8 }); ar.scossa = .45; },
    // ---- Alicircuit ----
    "alicircuit:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 100, ritorno: 90, colore: 0xd06aff }); ar.fendente(d, { colore: 0xd06aff }); },
    "alicircuit:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(d, "⌖", "#ff4a4a", { n: 1, dim: .6 }); await ar.attendi(300); await ar.raggio(ar.pos(l).add(V(.3, .7, 0)), d, { colore: 0xff4a4a, spessore: .05, dur: 280 }); ar.esplosione(d, 0xd06aff, 20, { velocita: 1.8 }); },
    "alicircuit:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d06aff"); ar.schermo("laser", 1600); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d, "⌖", "#ff4a4a", { n: 1, dim: .8 }); await ar.attendi(500); await ar.proiettile(a.clone().add(V(.3, .7, 0)), d, { colore: 0xffffff, dim: .25, arco: 0, dur: 180 }); ar.lampo(0xffffff, 8, d); ar.esplosione(d, 0xd06aff, 55, { velocita: 2.6 }); ar.scossa = .35; },
    // ---- Auroroid ----
    "auroroide:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .85, andata: 130, ruota: .25, colore: 0xffd04a }); ar.esplosione(d, 0xffd04a, 14, { velocita: 1.4 }); },
    "auroroide:1": async (ar, l) => { const p = ar.pos(l); await ar.colonna(p, 0xffd04a, { alt: 2.3 }); ar.simboli(p, "+3", "#ffd04a", { n: 1, dim: .5 }); },
    "auroroide:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("dorato", 1600); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.raggio(a.clone().add(V(0, .6, 0)), d, { colore: 0xffd04a, spessore: .25, dur: 650 }); ar.esplosione(d, 0xffd04a, 55, { velocita: 2.5 }); ar.scossa = .35; },
    // ---- Mauriborg ----
    "mauriborg:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .8, andata: 200, ritorno: 260, ruota: .15, colore: 0xff9a1f }); ar.esplosione(d, 0xc8d0e0, 18, { velocita: 1.6 }); ar.ondaTerra(d, 0xff9a1f, 3); },
    "mauriborg:1": async (ar, l) => { const p = ar.pos(l); await ar.orbita(l, { colore: 0xff9a1f, testo: "▣", n: 6, dur: 750, raggio: .9 }); ar.ondaTerra(p, 0xff9a1f, 3); },
    "mauriborg:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff9a1f"); ar.schermo("terremoto", 1600); const d = ar.pos(1 - l);
      await ar.salto(l, { h: 1.4, dur: 560, giri: 0, colore: 0xff9a1f }); ar.ondaTerra(d, 0xff9a1f, 9); ar.esplosione(d, 0xff9a1f, 60, { velocita: 2.8, su: 1.4 }); ar.scossa = .6; },
    // ---- Simonex ----
    "simonex:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.raggio(ar.pos(l).add(V(0, .6, 0)), d, { colore: 0xff2a3a, spessore: .07, dur: 320 }); ar.lampo(0xff2a3a, 4, d); },
    "simonex:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("allarme", 900); ar.simboli(d, "ERRORE", "#ff2a3a", { n: 1, dim: .5 }); await ar.vortice(1 - l, { giri: 2, dur: 500, colore: 0xff2a3a }); },
    "simonex:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2a3a"); ar.schermo("allarme", 2000); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 3; k > 0; k--) { ar.simboli(a, String(k), "#ff2a3a", { n: 1, dim: .7 }); await ar.attendi(280); }
      await ar.scatto(l, { k: 1, andata: 160, colore: 0xff2a3a }); ar.schermo("bianco", 700); ar.esplosione(d, 0xff2a3a, 80, { velocita: 3.4, su: 1.6 }); ar.lampo(0xffffff, 10, d); ar.scossa = .6; },
    // ================= Carte da Gioco =================
    // ---- Alire (Re di Coppe) ----
    "alire:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .6, 0)), d, { colore: 0xd89a2a, simbolo: "🍷", dim: .45, arco: .5, dur: 360 }); ar.esplosione(d, 0xc82a2a, 16, { velocita: 1.5 }); },
    "alire:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("corona", 1100); ar.simboli(p, "🍷", "#e8b04a", { n: 4, dim: .4, su: 1.3 }); await ar.colonna(p, 0xe8b04a, { alt: 2.4 }); },
    "alire:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c82a2a"); ar.schermo("mazzo", 1900); ar.luceScena(0x5a0a0a, { intensita: .5, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.proiettile(a.clone().add(V((k - 2) * .3, .6, 0)), d, { colore: 0xf4ead2, simbolo: "♥", dim: .45, arco: .4, dur: 360, ruota: 3 }); await ar.attendi(80); }
      await ar.attendi(320); ar.esplosione(d, 0xc82a2a, 65, { velocita: 3 }); ar.lampo(0xe8b04a, 8, d); ar.scossa = .5; },
    // ---- Maurire (Re di Bastoni) ----
    "maurire:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 130, ruota: .5, colore: 0x8a5a2a }); ar.esplosione(d, 0x8a5a2a, 18, { velocita: 1.7 }); ar.ondaTerra(d, 0x8a5a2a, 3); },
    "maurire:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "BRISCOLA!", "#e8b04a", { n: 1, dim: .5 }); await ar.scatto(l, { k: 1, andata: 110, ruota: .6, colore: 0xe8b04a }); ar.esplosione(d, 0xe8b04a, 26, { velocita: 2 }); ar.scossa = .25; },
    "maurire:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e8b04a"); ar.schermo("corona", 1700); const d = ar.pos(1 - l);
      await ar.salto(l, { h: 1.8, dur: 620, giri: 1, colore: 0xe8b04a }); ar.ondaTerra(d, 0x8a5a2a, 10); ar.schermo("terremoto", 1000); ar.esplosione(d, 0xe8b04a, 70, { velocita: 3.2, su: 1.5 }); ar.scossa = .65; },
    // ---- Tizire (Re di Spade) ----
    "tizire:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 110, ruota: .4, colore: 0x9fb8ff }); ar.fendente(d, { colore: 0xdfe8ff }); },
    "tizire:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .6, 0)), d, { colore: 0xf4ead2, simbolo: "♠", dim: .55, arco: 0, dur: 260, ruota: 4 }); ar.lampo(0x9fb8ff, 5, d); ar.simboli(d, "✦", "#ffffff", { n: 3, dim: .3 }); },
    "tizire:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2a4a8a"); ar.schermo("tagli", 1500); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a, "SCOPA!", "#e8b04a", { n: 1, dim: .7 }); await ar.attendi(300);
      for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .95, andata: 70, ritorno: 60, ruota: k % 2 ? .5 : -.5, colore: 0x9fb8ff }); ar.fendente(d, { colore: 0xffffff, scala: 1.4 }); }
      ar.schermo("mazzo", 1200); ar.esplosione(d, 0x9fb8ff, 65, { velocita: 3 }); ar.scossa = .5; },
    // ---- Giulasso (Asso di Bastoni) ----
    "giulasso:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 120, ruota: .5, colore: 0x8a5a2a }); ar.esplosione(d, 0x8a5a2a, 18, { velocita: 1.6 }); },
    "giulasso:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(d, "◆", "#e8b04a", { n: 3, dim: .35, verso: ar.pos(l), durata: 500 }); await ar.scatto(l, { k: .9, andata: 110, colore: 0xe8b04a }); },
    "giulasso:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a2a"); ar.schermo("mazzo", 1600); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.proiettile(a.clone().add(V(0, 1.2, 0)), d, { colore: 0x7a4a1a, simbolo: "▮", dim: .9, arco: .8, dur: 500, ruota: 3 }); ar.ondaTerra(d, 0x8a5a2a, 8); ar.esplosione(d, 0xe8b04a, 60, { velocita: 2.8 }); ar.scossa = .5; },
    // ---- Lollocallo (Cavallo di Denari) ----
    "lollocallo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 110, ritorno: 120, ruota: .2, colore: 0xe8b04a }); ar.esplosione(d, 0xe8b04a, 16, { velocita: 1.6 }); },
    "lollocallo:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("velocita", 700); await ar.scatto(l, { k: 1, andata: 90, colore: 0xe8b04a }); ar.simboli(d, "◉", "#e8b04a", { n: 4, dim: .35, verso: ar.pos(l), durata: 500 }); },
    "lollocallo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e8b04a"); ar.schermo("velocita", 1600); const d = ar.pos(1 - l);
      ar.simboli(ar.pos(l), "♞", "#e8b04a", { n: 1, dim: .8 }); for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: 1, andata: 70, ritorno: 60, ruota: .2, colore: 0xe8b04a }); ar.lampo(0xe8b04a, 4, d); }
      ar.pioggia(d, { colore: 0xe8b04a, testo: "◉", n: 18, dur: 700 }); ar.esplosione(d, 0xe8b04a, 60, { velocita: 2.8 }); ar.scossa = .45; },
    // ---- Ludasso (Asso di Coppe) ----
    "ludasso:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.getto(ar.pos(l), d, { colore: 0xa01a3a, dur: 380, densita: 3 }); ar.esplosione(d, 0xa01a3a, 12, { velocita: 1.3 }); },
    "ludasso:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "🍷", "#e8b04a", { n: 3, dim: .4, su: 1.2 }); await ar.colonna(p, 0xc82a4a, { alt: 2.2 }); },
    "ludasso:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c82a4a"); ar.schermo("mazzo", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.getto(a, d, { colore: 0xc82a4a, dur: 700, densita: 8, dimensione: .2, apertura: .45 }); ar.esplosione(d, 0xc82a4a, 55, { velocita: 2.5 }); ar.simboli(d, "♥", "#c82a2a", { n: 5, dim: .4 }); ar.scossa = .35; },
    // ---- Samasso (Asso di Denari) ----
    "samasso:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .6, 0)), d, { colore: 0xe8b04a, simbolo: "◉", dim: .4, arco: .6, dur: 340, ruota: 5 }); ar.esplosione(d, 0xe8b04a, 14, { velocita: 1.4 }); },
    "samasso:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("soldi", 1000); ar.simboli(p, "7◆", "#e8b04a", { n: 1, dim: .6 }); await ar.colonna(p, 0xe8b04a, { alt: 2.3 }); },
    "samasso:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e8b04a"); ar.schermo("soldi", 1800); ar.luceScena(0x5a4a0a, { intensita: .5, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 7; k++) { ar.proiettile(a.clone().add(V((k - 3) * .2, .6, 0)), d, { colore: 0xe8b04a, simbolo: "◉", dim: .35, arco: .6, dur: 360, ruota: 5 }); await ar.attendi(70); }
      await ar.attendi(300); ar.esplosione(d, 0xe8b04a, 60, { velocita: 2.8 }); ar.scossa = .45; },
    // ---- Pipsante (Fante di Coppe) ----
    "pipsante:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .6, 0)), d, { colore: 0xd89a2a, simbolo: "🍷", dim: .4, arco: .5, dur: 340, ruota: 3 }); ar.esplosione(d, 0xd89a2a, 14, { velocita: 1.4 }); },
    "pipsante:1": async (ar, l) => { const p = ar.pos(l); await ar.orbita(l, { colore: 0xf4ead2, testo: "▯", n: 6, dur: 750, raggio: .9 }); ar.ondaTerra(p, 0xe8b04a, 3); },
    "pipsante:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d89a2a"); ar.schermo("mazzo", 1500); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.proiettile(a.clone().add(V(0, 1, 0)), d, { colore: 0xf4ead2, simbolo: "▯", dim: .9, arco: .6, dur: 460, ruota: 4 }); ar.esplosione(d, 0xd89a2a, 55, { velocita: 2.5 }); ar.scossa = .4; },
    // ---- Ritare (Re di Denari) ----
    "ritare:0": async (ar, l) => { const d = ar.pos(1 - l); ar.pioggia(d, { colore: 0xe8b04a, testo: "◉", n: 8, dur: 600 }); await ar.attendi(450); ar.esplosione(d, 0xe8b04a, 12, { velocita: 1.3 }); },
    "ritare:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "3·2·A", "#e8b04a", { n: 1, dim: .5, verso: d, durata: 500 }); await ar.attendi(400); await ar.vortice(1 - l, { giri: 2, dur: 500, colore: 0xe8b04a }); },
    "ritare:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e8b04a"); ar.schermo("soldi", 1900); ar.luceScena(0x5a4a0a, { intensita: .5, dur: 1900 }); const d = ar.pos(1 - l);
      ar.pioggia(d, { colore: 0xe8b04a, testo: "◉", n: 30, dur: 1000, larg: 2 }); await ar.colonna(d, 0xe8b04a, { alt: 3.5, larg: .8 }); ar.esplosione(d, 0xe8b04a, 60, { velocita: 2.8 }); ar.scossa = .4; },
    // ---- Senecallo (Cavallo di Spade) ----
    "senecallo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .7, 0)), d, { colore: 0xc8d0e0, simbolo: "†", dim: .55, arco: .1, dur: 280 }); ar.esplosione(d, 0x9fb8ff, 14, { velocita: 1.4 }); },
    "senecallo:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "Cucù!", "#9fb8ff", { n: 1, dim: .5 }); await ar.scatto(l, { k: 1, andata: 100, colore: 0x9fb8ff }); ar.esplosione(d, 0x9fb8ff, 22, { velocita: 1.8 }); },
    "senecallo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2a4a8a"); ar.schermo("velocita", 1600); const d = ar.pos(1 - l);
      ar.simboli(ar.pos(l), "♞", "#9fb8ff", { n: 1, dim: .8 }); await ar.scatto(l, { k: 1, andata: 180, colore: 0x9fb8ff }); ar.fendente(d, { colore: 0xffffff, scala: 1.5 }); ar.esplosione(d, 0x9fb8ff, 60, { velocita: 2.8 }); ar.scossa = .45; },
    // ---- Vikante (Fante di Bastoni) ----
    "vikante:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 110, ruota: .4, colore: 0x8a5a2a }); ar.esplosione(d, 0x8a5a2a, 14, { velocita: 1.4 }); },
    "vikante:1": async (ar, l) => { ar.schermo("mazzo", 900); await ar.teletrasporto(l, { colore: 0xe8b04a }); },
    "vikante:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a2a"); ar.schermo("mazzo", 1600); const d = ar.pos(1 - l);
      ar.simboli(ar.pos(l), "7½", "#e8b04a", { n: 1, dim: .8 }); await ar.attendi(300); await ar.teletrasporto(l, { colore: 0xe8b04a }); for (let k = 0; k < 2; k++) await ar.scatto(l, { k: .95, andata: 70, ritorno: 60, ruota: k % 2 ? .5 : -.5, colore: 0x8a5a2a });
      ar.esplosione(d, 0xe8b04a, 55, { velocita: 2.5 }); ar.scossa = .4; },
    // ---- Alessante (Fante di Spade) ----
    "alessante:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 100, ritorno: 90, colore: 0x9fb8ff }); ar.fendente(d, { colore: 0xdfe8ff, scala: .8 }); },
    "alessante:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "😏", "#ffffff", { n: 1, dim: .6 }); await ar.attendi(350); ar.simboli(d, "?", "#9fb8ff", { n: 3, dim: .45 }); ar.lampo(0x9fb8ff, 3, d); },
    "alessante:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2a4a8a"); ar.schermo("tagli", 1400); const d = ar.pos(1 - l);
      for (let k = 0; k < 2; k++) { await ar.scatto(l, { k: .95, andata: 80, ritorno: 70, ruota: k % 2 ? .5 : -.5, colore: 0x9fb8ff }); ar.fendente(d, { colore: 0xffffff, scala: 1.2 }); } ar.esplosione(d, 0x9fb8ff, 50, { velocita: 2.4 }); ar.scossa = .35; },
    // ---- Aurante (Fante di Denari) ----
    "aurante:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .6, 0)), d, { colore: 0xe8b04a, simbolo: "◉", dim: .4, arco: .5, dur: 320, ruota: 5 }); ar.simboli(d, "◉", "#e8b04a", { n: 1, dim: .35, verso: ar.pos(l), durata: 450 }); },
    "aurante:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.teletrasporto(l, { colore: 0xe8b04a }); ar.esplosione(d, 0xe8b04a, 20, { velocita: 1.8 }); },
    "aurante:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e8b04a"); ar.schermo("soldi", 1500); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { ar.proiettile(a.clone().add(V((k - 1.5) * .25, .6, 0)), d, { colore: 0xe8b04a, simbolo: "◉", dim: .4, arco: .5, dur: 320, ruota: 5 }); await ar.attendi(110); } await ar.attendi(250); ar.esplosione(d, 0xe8b04a, 45, { velocita: 2.2 }); ar.scossa = .3; },
    // ---- Diegallo (Cavallo di Coppe) ----
    "diegallo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .85, andata: 150, ruota: .2, colore: 0xc82a4a }); ar.esplosione(d, 0xc82a4a, 16, { velocita: 1.5 }); ar.ondaTerra(d, 0x8a5a2a, 3); },
    "diegallo:1": async (ar, l) => { await ar.orbita(l, { colore: 0xd89a2a, testo: "🍷", n: 5, dur: 750, raggio: .9 }); },
    "diegallo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c82a4a"); ar.schermo("velocita", 1400); const d = ar.pos(1 - l);
      ar.simboli(ar.pos(l), "♞", "#c82a4a", { n: 1, dim: .8 }); await ar.scatto(l, { k: 1, andata: 200, colore: 0xc82a4a }); ar.ondaTerra(d, 0x8a5a2a, 8); ar.esplosione(d, 0xc82a4a, 55, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Simocallo (Cavallo di Bastoni) ----
    "simocallo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 120, ruota: .5, colore: 0x8a5a2a }); ar.esplosione(d, 0x8a5a2a, 16, { velocita: 1.6 }); },
    "simocallo:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("ubriaco", 800); await ar.vortice(1 - l, { giri: 2, dur: 500, colore: 0x8a5a2a }); ar.simboli(d, "💫", "#e8b04a", { n: 2, dim: .4 }); },
    "simocallo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a2a"); ar.schermo("ubriaco", 1500); const d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) await ar.scatto(l, { k: .95, andata: 70, ritorno: 70, ruota: (k - 1) * .6, colore: 0x8a5a2a }); ar.ondaTerra(d, 0x8a5a2a, 7); ar.esplosione(d, 0xe8b04a, 55, { velocita: 2.6 }); ar.scossa = .45; },
    // ================= Paesi del Mondo =================
    // ---- Aurorecia (Grecia) ----
    "aurorecia:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .7, 0)), d, { colore: 0xe8d8a8, simbolo: "↗", dim: .55, arco: .2, dur: 300 }); ar.esplosione(d, 0xe8d8a8, 16, { velocita: 1.6 }); },
    "aurorecia:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("dorato", 1000); ar.simboli(p, "Ω", "#f2e6b0", { n: 3, dim: .45, su: 1.3 }); await ar.colonna(p, 0xf2e6b0, { alt: 2.6 }); },
    "aurorecia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3a6ad8"); ar.schermo("dorato", 1900); ar.luceScena(0xf2e6b0, { intensita: .6, dur: 1900 }); const d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { await ar.fulmine(d.clone().add(V((k - 1) * .5, 4, 0)), d, { colore: 0xfff6c8, volte: 1, spessore: 2 }); ar.lampo(0xffffff, 6, d); }
      await ar.colonna(d, 0xf2e6b0, { alt: 4, larg: .8 }); ar.esplosione(d, 0xf2e6b0, 70, { velocita: 3 }); ar.scossa = .5; },
    // ---- Pipscozia (Scozia) ----
    "pipscozia:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 120, ruota: .5, colore: 0x3a6ad8 }); ar.fendente(d, { colore: 0xdfe8ff, scala: 1.2 }); ar.esplosione(d, 0x3a6ad8, 18, { velocita: 1.7 }); },
    "pipscozia:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.simboli(a, "♫", "#c8d8ff", { n: 4, dim: .45, verso: d, durata: 600 }); for (let k = 0; k < 3; k++) { ar.ondaTerra(a.clone().lerp(d, k / 3), 0x3a6ad8, 3 + k); await ar.attendi(120); } ar.scossa = .25; },
    "pipscozia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3a6ad8"); ar.schermo("tagli", 1500); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a, "FREEDOM!", "#ffffff", { n: 1, dim: .6 }); await ar.salto(l, { h: 2, dur: 650, giri: 1, colore: 0x3a6ad8 });
      ar.fendente(d, { colore: 0xffffff, scala: 1.8 }); ar.ondaTerra(d, 0x3a6ad8, 10); ar.esplosione(d, 0x3a6ad8, 70, { velocita: 3.2 }); ar.lampo(0xffffff, 8, d); ar.scossa = .65; },
    // ---- Simonusa (Stati Uniti) ----
    "simonusa:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .6, 0)), d, { colore: 0xff2a3a, dim: .3, arco: .7, dur: 360 }); ar.esplosione(d, 0xffffff, 16, { velocita: 2 }); ar.esplosione(d, 0x3a6ad8, 12, { velocita: 1.6 }); },
    "simonusa:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "★", "#ffffff", { n: 6, dim: .35, su: 1.4 }); await ar.colonna(p, 0x3a6ad8, { alt: 2.4 }); ar.esplosione(p.clone().add(V(0, 1.4, 0)), 0xff2a3a, 30, { velocita: 2, su: 1.2 }); },
    "simonusa:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2a3a"); ar.schermo("notte", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { ar.proiettile(a.clone().add(V((k - 1.5) * .3, .6, 0)), d.clone().add(V((k - 1.5) * .3, .8, 0)), { colore: [0xff2a3a, 0xffffff, 0x3a6ad8, 0xffd04a][k], dim: .3, arco: .9, dur: 420 }); await ar.attendi(140); }
      await ar.attendi(300); for (const c of [0xff2a3a, 0xffffff, 0x3a6ad8]) { ar.esplosione(d.clone().add(V(0, .8, 0)), c, 50, { velocita: 3, su: 1.3 }); await ar.attendi(120); } ar.scossa = .45; },
    // ---- Aleghilterra (Inghilterra) ----
    "aleghilterra:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .6, 0)), d, { colore: 0xffffff, simbolo: "☕", dim: .45, arco: .5, dur: 360 }); ar.esplosione(d, 0xc8a070, 14, { velocita: 1.4 }); },
    "aleghilterra:1": async (ar, l) => { const p = ar.pos(l); await ar.orbita(l, { colore: 0xc82a3a, testo: "♛", n: 5, dur: 750, raggio: .9 }); ar.ondaTerra(p, 0xc82a3a, 3); },
    "aleghilterra:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c82a3a"); ar.schermo("corona", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.proiettile(a.clone().add(V(0, 1.2, 0)), d, { colore: 0xffd04a, simbolo: "♛", dim: .9, arco: .7, dur: 520 }); ar.esplosione(d, 0xffd04a, 60, { velocita: 2.8 }); ar.esplosione(d, 0xc82a3a, 40, { velocita: 2.2 }); ar.scossa = .45; },
    // ---- Diegspagna (Spagna) ----
    "diegspagna:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 100, ritorno: 90, colore: 0xffd04a }); ar.fendente(d, { colore: 0xffd04a, scala: .8 }); },
    "diegspagna:1": async (ar, l) => { ar.schermo("rosso", 800); ar.simboli(ar.pos(l), "¡OLÉ!", "#ffd04a", { n: 1, dim: .55 }); await ar.teletrasporto(l, { colore: 0xc82a3a }); },
    "diegspagna:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c82a3a"); ar.schermo("rosso", 1600); const d = ar.pos(1 - l);
      ar.simboli(ar.pos(l), "¡OLÉ!", "#ffd04a", { n: 1, dim: .7 }); for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .95, andata: 70, ritorno: 60, ruota: k % 2 ? .5 : -.5, colore: 0xc82a3a }); ar.fendente(d, { colore: 0xffd04a, scala: 1.2 }); }
      ar.esplosione(d, 0xc82a3a, 60, { velocita: 2.8 }); ar.scossa = .45; },
    // ---- Ritalia (Italia) ----
    "ritalia:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 110, ruota: .4, colore: 0x2fbf71 }); ar.simboli(d, "✋", "#ffffff", { n: 1, dim: .5 }); ar.esplosione(d, 0xff2a3a, 14, { velocita: 1.5 }); },
    "ritalia:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "MAMMA MIA!", "#ffffff", { n: 1, dim: .5 }); await ar.vortice(1 - l, { giri: 2, dur: 550, colore: 0x2fbf71 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "ritalia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2fbf71"); ar.schermo("terremoto", 1600); const d = ar.pos(1 - l);
      for (const c of [0x2fbf71, 0xffffff, 0xff2a3a]) { ar.proiettile(d.clone().add(V(0, 4, 0)), d, { colore: c, dim: .6, arco: 0, dur: 350 }); await ar.attendi(140); }
      await ar.attendi(250); ar.ondaTerra(d, 0xd8b878, 9); ar.esplosione(d, 0xd8b878, 60, { velocita: 2.8 }); ar.scossa = .55; },
    // ---- Samubrasil (Brasile) ----
    "samubrasil:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.salto(l, { h: .7, dur: 380, giri: 1, colore: 0x2fbf71 }); ar.esplosione(d, 0xffd04a, 16, { velocita: 1.6 }); },
    "samubrasil:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("festa", 1100); ar.pioggia(p, { colore: 0xffd04a, testo: "✦", n: 16, dur: 800 }); await ar.vortice(l, { giri: 2, dur: 500, colore: 0x2fbf71 }); },
    "samubrasil:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2fbf71"); ar.schermo("festa", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.salto(l, { h: 2, dur: 650, giri: 2, colore: 0xffd04a }); await ar.proiettile(a.clone().add(V(0, 1.5, 0)), d, { colore: 0xffffff, simbolo: "⚽", dim: .7, arco: .2, dur: 260 });
      ar.esplosione(d, 0x2fbf71, 55, { velocita: 2.8 }); ar.esplosione(d, 0xffd04a, 40, { velocita: 2.4 }); ar.scossa = .45; },
    // ---- Maurigitto (Egitto) ----
    "maurigitto:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.raggio(ar.pos(l).add(V(0, .7, 0)), d, { colore: 0xffd04a, spessore: .06, dur: 340 }); ar.lampo(0xffd04a, 4, d); },
    "maurigitto:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(d, "☥", "#ffd04a", { n: 3, dim: .5 }); ar.luceScena(0x2a1a00, { intensita: .4, dur: 900 }); await ar.vortice(1 - l, { giri: 2, dur: 600, colore: 0xffd04a }); },
    "maurigitto:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("calore", 1900); ar.luceScena(0x8a6a2a, { intensita: .5, dur: 1900 }); const d = ar.pos(1 - l);
      ar.pioggia(d, { colore: 0xd8b07a, n: 40, dur: 1000, larg: 2.4 }); await ar.vortice(1 - l, { giri: 4, dur: 900, colore: 0xd8b07a }); ar.esplosione(d, 0xd8b07a, 60, { velocita: 2.8 }); ar.scossa = .45; },
    // ---- Senesia (Tunisia) ----
    "senesia:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .6, 0)), d, { colore: 0xff4a1a, simbolo: "🌶", dim: .45, arco: .5, dur: 340 }); ar.esplosione(d, 0xff4a1a, 16, { velocita: 1.6 }); },
    "senesia:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("calore", 900); await ar.getto(ar.pos(l), d, { colore: 0xd8b07a, dur: 600, densita: 6 }); },
    "senesia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c82a3a"); ar.schermo("inferno", 1700); ar.luceScena(0xff6a1a, { intensita: .6, dur: 1700 }); const d = ar.pos(1 - l);
      await ar.raggio(d.clone().add(V(0, 4, 0)), d, { colore: 0xffd04a, spessore: .4, dur: 600 }); await ar.colonna(d, 0xff6a1a, { alt: 3.5 }); ar.esplosione(d, 0xff6a1a, 60, { velocita: 2.8 }); ar.scossa = .45; },
    // ---- Tizgeria (Algeria) ----
    "tizgeria:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(.2, .6, 0)), d, { colore: 0xc8d0e0, simbolo: "†", dim: .45, arco: .1, dur: 260, ruota: 4 }); ar.esplosione(d, 0x2fbf71, 14, { velocita: 1.4 }); },
    "tizgeria:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); for (let k = 0; k < 3; k++) { ar.proiettile(a.clone().add(V((k - 1) * .3, .6, 0)), d, { colore: 0xd8b07a, dim: .2, arco: .2, dur: 280 }); await ar.attendi(100); } await ar.attendi(200); ar.esplosione(d, 0xd8b07a, 22, { velocita: 1.8 }); },
    "tizgeria:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2fbf71"); ar.schermo("calore", 1600); const d = ar.pos(1 - l);
      ar.simboli(ar.pos(l), "☪", "#ffffff", { n: 1, dim: .6 }); await ar.teletrasporto(l, { colore: 0x2fbf71 }); for (let k = 0; k < 2; k++) await ar.scatto(l, { k: .95, andata: 70, ritorno: 60, ruota: k ? .5 : -.5, colore: 0x2fbf71 });
      ar.esplosione(d, 0x2fbf71, 55, { velocita: 2.6 }); ar.esplosione(d, 0xff2a3a, 25, { velocita: 2 }); ar.scossa = .4; },
    // ---- Vikappone (Giappone) ----
    "vikappone:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "❀", "#ffb0d0", { n: 4, dim: .35, verso: d, durata: 450 }); await ar.attendi(380); ar.esplosione(d, 0xffb0d0, 14, { velocita: 1.4 }); },
    "vikappone:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("fiori", 1200); ar.simboli(p, "🍵", "#ffffff", { n: 1, dim: .5 }); await ar.colonna(p, 0xffb0d0, { alt: 2.2 }); },
    "vikappone:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff5a8a"); ar.schermo("fiori", 1900); ar.luceScena(0x5a1a2a, { intensita: .4, dur: 1900 }); const d = ar.pos(1 - l);
      ar.pioggia(d, { colore: 0xffb0d0, testo: "❀", n: 34, dur: 1100, larg: 2.2 }); await ar.vortice(1 - l, { giri: 4, dur: 900, colore: 0xffb0d0 }); ar.esplosione(d, 0xffb0d0, 60, { velocita: 2.6 }); ar.scossa = .35; },
    // ---- Alirtogallo (Portogallo) ----
    "alirtogallo:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "♪", "#ffd04a", { n: 2, dim: .4, verso: d, durata: 450 }); await ar.attendi(380); ar.simboli(d, "◉", "#ffd04a", { n: 1, dim: .35, verso: ar.pos(l), durata: 450 }); },
    "alirtogallo:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "♫", "#9fb8ff", { n: 3, dim: .45, verso: d, durata: 600 }); await ar.attendi(500); ar.lampo(0x6a8aff, 3, d); },
    "alirtogallo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2fbf71"); ar.schermo("mare", 1800); ar.luceScena(0x0a3a7a, { intensita: .5, dur: 1800 }); const d = ar.pos(1 - l);
      ar.pioggia(d, { colore: 0x9fd8ff, n: 30, dur: 900, larg: 2 }); await ar.colonna(d, 0x4fb8ff, { alt: 4.5, larg: .9 }); ar.ondaTerra(d, 0x4fb8ff, 9); ar.esplosione(d, 0x9fd8ff, 60, { velocita: 3 }); ar.scossa = .5; },
    // ---- Giulancia (Francia) ----
    "giulancia:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 120, ruota: .5, colore: 0xd8a860 }); ar.simboli(d, "🥖", "#ffffff", { n: 1, dim: .5 }); ar.esplosione(d, 0xd8a860, 14, { velocita: 1.5 }); },
    "giulancia:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "🥐", "#ffffff", { n: 1, dim: .55 }); await ar.colonna(p, 0x3a6ad8, { alt: 2.2 }); ar.simboli(p, "+3", "#ffd04a", { n: 1, dim: .45 }); },
    "giulancia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3a6ad8"); ar.schermo("corona", 1500); const d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 2, 0)), "🗼", "#ffffff", { n: 1, dim: 1.1 }); await ar.attendi(400); await ar.proiettile(d.clone().add(V(0, 4, 0)), d, { colore: 0x8a8a96, dim: .8, arco: 0, dur: 380 });
      ar.ondaTerra(d, 0x3a6ad8, 9); ar.esplosione(d, 0x3a6ad8, 45, { velocita: 2.6 }); ar.esplosione(d, 0xff2a3a, 30, { velocita: 2.2 }); ar.scossa = .5; },
    // ---- Lollirlanda (Irlanda) ----
    "lollirlanda:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .85, andata: 140, ruota: .25, colore: 0x2fbf71 }); ar.esplosione(d, 0x2fbf71, 16, { velocita: 1.5 }); },
    "lollirlanda:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "🍺", "#ffffff", { n: 1, dim: .55 }); await ar.colonna(p, 0x2fbf71, { alt: 2.2 }); ar.simboli(p, "☘", "#2fbf71", { n: 4, dim: .35, su: 1.3 }); },
    "lollirlanda:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2fbf71"); ar.schermo("tempesta", 1700); const d = ar.pos(1 - l);
      await ar.salto(l, { h: 1.6, dur: 560, giri: 0, colore: 0x2fbf71 }); ar.ondaTerra(d, 0x6a7a6a, 10); ar.schermo("crepe", 1000); ar.esplosione(d, 0x2fbf71, 55, { velocita: 2.8, su: 1.4 }); ar.scossa = .6; },
    // ---- Ludormania (Germania) ----
    "ludormania:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .6, 0)), d, { colore: 0xffd04a, simbolo: "🍺", dim: .5, arco: .6, dur: 360, ruota: 3 }); ar.esplosione(d, 0xffd04a, 16, { velocita: 1.5 }); },
    "ludormania:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("festa", 1100); ar.simboli(p, "PROST!", "#ffd04a", { n: 1, dim: .55 }); await ar.colonna(p, 0xffd04a, { alt: 2.3 }); },
    "ludormania:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("festa", 1600); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { await ar.proiettile(a.clone().add(V((k - 1) * .3, .6, 0)), d, { colore: 0xffd04a, simbolo: "🍺", dim: .5, arco: .6, dur: 300, ruota: 3 }); ar.esplosione(d, 0xffd04a, 20, { velocita: 2 }); }
      ar.esplosione(d, 0xffffff, 40, { velocita: 2.6 }); ar.scossa = .4; },
    // ================= Far West =================
    // ---- Seneloon (Ultra) ----
    "seneloon:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .7, 0)), d, { colore: 0x6a9a4a, simbolo: "🍾", dim: .5, arco: .6, dur: 360, ruota: 5 }); ar.esplosione(d, 0x9ad87a, 18, { velocita: 1.8 }); ar.esplosione(d, 0xffffff, 8, { velocita: 1.2 }); },
    "seneloon:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("polvere", 1100); ar.simboli(d, "💥", "#ffd04a", { n: 3, dim: .45 }); for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .9, andata: 70, ritorno: 60, ruota: k % 2 ? .4 : -.4, colore: 0xd9893b }); ar.esplosione(d, 0xd9893b, 12, { velocita: 1.5 }); } },
    "seneloon:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d9893b"); ar.schermo("inferno", 1800); ar.luceScena(0xff7a2a, { intensita: .6, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.proiettile(a.clone().add(V(0, 1, 0)), d, { colore: 0xffb040, simbolo: "🥃", dim: .7, arco: .8, dur: 480, ruota: 4 });
      ar.lampo(0xffa030, 7, d); await ar.colonna(d, 0xff6a1a, { alt: 3.6, larg: .8 }); ar.esplosione(d, 0xff6a1a, 70, { velocita: 3 }); ar.esplosione(d, 0xffd04a, 40, { velocita: 2.4 }); ar.scossa = .55; },
    // ---- Giuvlass ----
    "giuvlass:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "😉", "#ffffff", { n: 1, dim: .45 }); await ar.attendi(200); await ar.raggio(ar.pos(l).add(V(0, .7, 0)), d, { colore: 0xffe0a0, spessore: .04, dur: 160 }); ar.lampo(0xffe0a0, 4, d); ar.esplosione(d, 0xd9893b, 12, { velocita: 1.4 }); },
    "giuvlass:1": async (ar, l) => { ar.simboli(ar.pos(l), "♥", "#ff6a8a", { n: 4, dim: .35, su: 1.2 }); await ar.teletrasporto(l, { colore: 0xd9893b }); },
    "giuvlass:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d9893b"); ar.schermo("mira", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 1.6, 0)), "🕛", "#ffffff", { n: 1, dim: .7 }); await ar.attendi(550); ar.lampo(0xffffff, 9, a);
      await ar.raggio(a.clone().add(V(0, .7, 0)), d, { colore: 0xfff0c0, spessore: .12, dur: 220 }); ar.esplosione(d, 0xd9893b, 60, { velocita: 3 }); ar.esplosione(d, 0xffffff, 30, { velocita: 2.4 }); ar.scossa = .55; },
    // ---- Ludobunty ----
    "ludobunty:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.lampo(0xffd890, 4, a); await ar.proiettile(a.clone().add(V(0, .6, 0)), d, { colore: 0xffe0a0, dim: .16, arco: 0, dur: 180 }); ar.esplosione(d, 0xd9893b, 14, { velocita: 1.6 }); },
    "ludobunty:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("mira", 1000); ar.simboli(d, "$", "#ffd04a", { n: 5, dim: .4, su: 1.3 }); await ar.vortice(1 - l, { giri: 2, dur: 550, colore: 0xffd04a }); },
    "ludobunty:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d9893b"); ar.schermo("mira", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 1.6, 0)), "WANTED", "#ffd04a", { n: 1, dim: .7 }); await ar.attendi(400);
      for (let k = 0; k < 3; k++) { ar.lampo(0xffd890, 5, a); await ar.proiettile(a.clone().add(V(0, .6, 0)), d, { colore: 0xffe0a0, dim: .2, arco: 0, dur: 160 }); ar.esplosione(d, 0xd9893b, 20, { velocita: 2 }); await ar.attendi(90); }
      ar.esplosione(d, 0xffd04a, 55, { velocita: 2.8 }); ar.scossa = .5; },
    // ---- Alicolt ----
    "alicolt:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.lampo(0xffe0a0, 4, a); await ar.proiettile(a.clone().add(V(0, .4, 0)), d, { colore: 0xe8e8f0, dim: .16, arco: 0, dur: 160 }); ar.esplosione(d, 0xe8e8f0, 12, { velocita: 1.4 }); },
    "alicolt:1": async (ar, l) => { const p = ar.pos(l); await ar.orbita(l, { colore: 0xe8e8f0, testo: "◉", n: 6, dur: 700, raggio: .8 }); ar.colonna(p, 0xffd04a, { alt: 2 }); },
    "alicolt:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("mira", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.lampo(0xffe0a0, 4, a); ar.proiettile(a.clone().add(V(0, .5, 0)), d.clone().add(V((k % 3 - 1) * .25, .3 + (k % 2) * .4, 0)), { colore: 0xe8e8f0, dim: .16, arco: 0, dur: 150 }); await ar.attendi(110); }
      await ar.attendi(150); ar.esplosione(d, 0xffd04a, 55, { velocita: 2.8 }); ar.scossa = .45; },
    // ---- Auroraider ----
    "auroraider:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 110, ruota: .5, colore: 0x8a5a2a }); ar.esplosione(d, 0x8a5a2a, 14, { velocita: 1.5 }); ar.simboli(d, "◉", "#ffd04a", { n: 1, dim: .35, verso: ar.pos(l), durata: 450 }); },
    "auroraider:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("polvere", 1200); await ar.teletrasporto(l, { colore: 0xd9893b }); ar.esplosione(d, 0xd9893b, 20, { velocita: 1.8 }); ar.simboli(d, "$", "#ffd04a", { n: 3, dim: .4, verso: ar.pos(l), durata: 500 }); },
    "auroraider:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d9893b"); ar.schermo("polvere", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.6, 0)), "$5000", "#ffd04a", { n: 1, dim: .7 }); await ar.attendi(300);
      for (let k = 0; k < 4; k++) { ar.proiettile(a.clone().add(V(0, .6, 0)), d.clone().add(V((k - 1.5) * .2, .5, 0)), { colore: 0xffe0a0, dim: .18, arco: .1, dur: 200 }); ar.lampo(0xffd890, 4, a); await ar.attendi(100); }
      await ar.scatto(l, { k: .95, andata: 90, ruota: .6, colore: 0xd9893b }); ar.esplosione(d, 0xd9893b, 60, { velocita: 2.8 }); ar.scossa = .45; },
    // ---- Lollawless ----
    "lollawless:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 120, ruota: .3, colore: 0x8a5a2a }); ar.esplosione(d, 0xd9893b, 16, { velocita: 1.6 }); ar.simboli(d, "💥", "#ffd04a", { n: 1, dim: .4 }); },
    "lollawless:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("polvere", 1000); await ar.vortice(l, { giri: 2, dur: 450, colore: 0xd9893b }); ar.simboli(d, "✦", "#ffd04a", { n: 4, dim: .35 }); ar.esplosione(d, 0xd9893b, 18, { velocita: 1.8 }); },
    "lollawless:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a2a"); ar.schermo("polvere", 1600); const d = ar.pos(1 - l);
      ar.simboli(ar.pos(l), "SENZA LEGGE", "#ffffff", { n: 1, dim: .55 }); await ar.salto(l, { h: 1.8, dur: 600, giri: 1, colore: 0xd9893b });
      ar.ondaTerra(d, 0xb06a34, 10); ar.schermo("crepe", 900); ar.esplosione(d, 0xd9893b, 65, { velocita: 3 }); ar.scossa = .6; },
    // ---- Simarshal ----
    "simarshal:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 110, ruota: .4, colore: 0x8a8a96 }); ar.esplosione(d, 0xc8c8d0, 14, { velocita: 1.4 }); },
    "simarshal:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "✶", "#ffd04a", { n: 1, dim: .8 }); await ar.colonna(p, 0xffd04a, { alt: 2.4 }); ar.ondaTerra(p, 0xffd04a, 3); },
    "simarshal:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("dorato", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.proiettile(a.clone().add(V(0, 1.2, 0)), d, { colore: 0xffd04a, simbolo: "✶", dim: 1, arco: .5, dur: 520, ruota: 3 });
      ar.lampo(0xffd04a, 7, d); ar.esplosione(d, 0xffd04a, 60, { velocita: 2.8 }); ar.ondaTerra(d, 0xffd04a, 8); ar.scossa = .45; },
    // ---- Alessoutlaw ----
    "alessoutlaw:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "👓", "#ffffff", { n: 1, dim: .45 }); await ar.raggio(ar.pos(l).add(V(0, .9, 0)), d, { colore: 0xd9893b, spessore: .05, dur: 260 }); ar.esplosione(d, 0xd9893b, 12, { velocita: 1.3 }); },
    "alessoutlaw:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("polvere", 1000); await ar.getto(ar.pos(l), d, { colore: 0xd8b07a, dur: 550, densita: 6 }); },
    "alessoutlaw:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a2a"); ar.schermo("polvere", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(-1.5, .8, 0)), "🚂", "#ffffff", { n: 1, dim: .9, verso: d, durata: 700 }); await ar.attendi(650);
      ar.esplosione(d, 0x5a5a60, 40, { velocita: 2.2, su: 1.2 }); ar.esplosione(d, 0xd9893b, 45, { velocita: 2.8 }); ar.simboli(d, "$", "#ffd04a", { n: 5, dim: .4, verso: a, durata: 600 }); ar.scossa = .5; },
    // ---- Dieganger ----
    "dieganger:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .85, andata: 130, ruota: .3, colore: 0x6a4a2a }); ar.esplosione(d, 0x8a5a2a, 14, { velocita: 1.5 }); },
    "dieganger:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "🔥", "#ffb040", { n: 1, dim: .6 }); ar.luceScena(0xff9a3a, { intensita: .3, dur: 900 }); await ar.colonna(p, 0xffb040, { alt: 2 }); },
    "dieganger:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a2a"); ar.schermo("mira", 1600); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 2; k++) { ar.lampo(0xffd890, 5, a); await ar.proiettile(a.clone().add(V(0, .7, 0)), d, { colore: 0xffe0a0, dim: .22, arco: 0, dur: 190 }); ar.esplosione(d, 0xd9893b, 22, { velocita: 2 }); await ar.attendi(160); }
      ar.ondaTerra(d, 0x8a5a2a, 7); ar.esplosione(d, 0xd9893b, 45, { velocita: 2.6 }); ar.scossa = .4; },
    // ---- Mauribandit ----
    "mauribandit:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .6, 0)), d, { colore: 0xff4a1a, simbolo: "✸", dim: .35, arco: .6, dur: 360 }); ar.esplosione(d, 0xff6a1a, 18, { velocita: 1.6 }); },
    "mauribandit:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .7, 0)), d, { colore: 0xc82a2a, simbolo: "🧨", dim: .5, arco: .8, dur: 420, ruota: 4 }); ar.lampo(0xffa030, 5, d); ar.esplosione(d, 0xff6a1a, 30, { velocita: 2.2 }); ar.scossa = .25; },
    "mauribandit:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c82a2a"); ar.schermo("inferno", 1800); ar.luceScena(0xff6a1a, { intensita: .6, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { ar.proiettile(a.clone().add(V((k - 1) * .3, .7, 0)), d.clone().add(V((k - 1) * .4, 0, 0)), { colore: 0xc82a2a, simbolo: "🧨", dim: .45, arco: .9, dur: 450, ruota: 4 }); await ar.attendi(120); }
      await ar.attendi(380); ar.schermo("bianco", 300); ar.lampo(0xffffff, 10, d); ar.esplosione(d, 0xff6a1a, 80, { velocita: 3.4, su: 1.3 }); ar.esplosione(d, 0x3a2a1a, 40, { velocita: 2 }); ar.ondaTerra(d, 0xff6a1a, 10); ar.scossa = .75; },
    // ---- Samuero ----
    "samuero:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.raggio(ar.pos(l).add(V(0, .8, 0)), d, { colore: 0xc8a060, spessore: .05, dur: 300 }); ar.simboli(d, "◯", "#c8a060", { n: 1, dim: .6 }); ar.esplosione(d, 0xc8a060, 10, { velocita: 1.2 }); },
    "samuero:1": async (ar, l) => { ar.schermo("polvere", 1000); await ar.salto(l, { h: 1, dur: 500, giri: 1, colore: 0xd9893b }); },
    "samuero:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a2a"); ar.schermo("polvere", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.proiettile(a.clone().add(V(0, .2 + (k % 2) * .3, (k - 2) * .3)), d, { colore: 0x6a4a2a, simbolo: "🐂", dim: .55, arco: .1, dur: 380 }); await ar.attendi(110); }
      await ar.attendi(250); ar.ondaTerra(d, 0xb06a34, 9); ar.esplosione(d, 0xd9893b, 60, { velocita: 2.8 }); ar.scossa = .55; },
    // ---- Pipstolero ----
    "pipstolero:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.lampo(0xffe0a0, 5, a); await ar.proiettile(a.clone().add(V(0, .9, 0)), d, { colore: 0xe8e8f0, dim: .15, arco: 0, dur: 140 }); ar.esplosione(d, 0xd9893b, 12, { velocita: 1.5 }); },
    "pipstolero:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); for (let k = 0; k < 2; k++) { ar.lampo(0xffe0a0, 4, a); await ar.proiettile(a.clone().add(V(0, .8, 0)), d.clone().add(V(0, .3 * k, 0)), { colore: 0xe8e8f0, dim: .15, arco: 0, dur: 150 }); ar.esplosione(d, 0xd9893b, 10, { velocita: 1.4 }); await ar.attendi(80); } },
    "pipstolero:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d9893b"); ar.schermo("mira", 1700); ar.luceScena(0xffa060, { intensita: .4, dur: 1700 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.attendi(500); ar.lampo(0xffffff, 9, a); await ar.raggio(a.clone().add(V(0, .9, 0)), d, { colore: 0xfff0c0, spessore: .1, dur: 200 });
      ar.esplosione(d, 0xd9893b, 55, { velocita: 2.8 }); ar.esplosione(d, 0xffffff, 25, { velocita: 2 }); ar.scossa = .45; },
    // ---- Ritaloon ----
    "ritaloon:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .8, 0)), d, { colore: 0xc8c8d0, simbolo: "◎", dim: .55, arco: .3, dur: 340, ruota: 6 }); ar.esplosione(d, 0xc8c8d0, 12, { velocita: 1.4 }); },
    "ritaloon:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "🥃", "#ffffff", { n: 2, dim: .45, su: 1.2 }); await ar.colonna(p, 0xffb040, { alt: 2.2 }); },
    "ritaloon:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff5a8a"); ar.schermo("note", 1700); const d = ar.pos(1 - l);
      ar.simboli(ar.pos(l), "♪", "#ff8ab0", { n: 5, dim: .4, su: 1.4 }); for (let k = 0; k < 4; k++) await ar.scatto(l, { k: .9, andata: 60, ritorno: 50, ruota: k % 2 ? .5 : -.5, colore: 0xff5a8a });
      ar.esplosione(d, 0xff5a8a, 50, { velocita: 2.6 }); ar.scossa = .35; },
    // ---- Tiziariffo ----
    "tiziariffo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .6, 0)), d, { colore: 0xc8c8d0, simbolo: "⛓", dim: .45, arco: .3, dur: 320, ruota: 3 }); ar.esplosione(d, 0xc8c8d0, 12, { velocita: 1.3 }); },
    "tiziariffo:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "★", "#ffd04a", { n: 1, dim: .8 }); await ar.orbita(l, { colore: 0xffd04a, testo: "★", n: 5, dur: 700, raggio: .9 }); },
    "tiziariffo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("dorato", 1600); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.6, 0)), "SHERIFF", "#ffd04a", { n: 1, dim: .6 }); await ar.attendi(300); ar.lampo(0xffd890, 6, a);
      await ar.proiettile(a.clone().add(V(0, .7, 0)), d, { colore: 0xffd04a, simbolo: "★", dim: .8, arco: .2, dur: 300, ruota: 4 }); ar.ondaTerra(d, 0xffd04a, 8); ar.esplosione(d, 0xffd04a, 55, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Vikylasso ----
    "vikylasso:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.raggio(ar.pos(l).add(V(0, .8, 0)), d, { colore: 0xc8a060, spessore: .05, dur: 260 }); ar.lampo(0xc8a060, 3, d); ar.esplosione(d, 0xc8a060, 10, { velocita: 1.3 }); },
    "vikylasso:1": async (ar, l) => { const p = ar.pos(l); await ar.orbita(l, { colore: 0xc8a060, testo: "◯", n: 3, dur: 700, raggio: 1 }); ar.colonna(p, 0x7dffb0, { alt: 2 }); },
    "vikylasso:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8a060"); ar.schermo("polvere", 1600); const d = ar.pos(1 - l);
      await ar.orbita(l, { colore: 0xc8a060, testo: "◯", n: 4, dur: 600, raggio: 1.1 }); await ar.raggio(ar.pos(l).add(V(0, .8, 0)), d, { colore: 0xc8a060, spessore: .08, dur: 300 });
      await ar.vortice(1 - l, { giri: 3, dur: 700, colore: 0xc8a060 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.esplosione(d, 0xd9893b, 45, { velocita: 2.4 }); ar.scossa = .4; },
    // ================= Circo Intergalattico =================
    // ---- Simoonauta (Ultra) ----
    "simoonauta:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.proiettile(a.clone().add(V(0, .7, 0)), d, { colore: 0xff8a3a, simbolo: "🚀", dim: .5, arco: .1, dur: 260 }); ar.esplosione(d, 0xff8a3a, 16, { velocita: 1.7 }); },
    "simoonauta:1": async (ar, l) => { const p = ar.pos(l); for (const n of ["3", "2", "1"]) { ar.simboli(p.clone().add(V(0, 1.4, 0)), n, "#ffe08a", { n: 1, dim: .7 }); await ar.attendi(220); } ar.colonna(p, 0x9b4dff, { alt: 2.6 }); },
    "simoonauta:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9b4dff"); ar.schermo("spazio", 2200); ar.luceScena(0x2a1650, { intensita: .7, dur: 2200 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.6, 0)), "UOMO CANNONE!", "#ffe08a", { n: 1, dim: .55 }); ar.ondaTerra(a, 0xff8a3a, 4); await ar.salto(l, { h: 2.8, dur: 650, giri: 1, colore: 0xff8a3a });
      ar.schermo("bianco", 250); await ar.scatto(l, { k: 1, andata: 120, ritorno: 120, ruota: 1, colore: 0xff8a3a });
      ar.lampo(0xffffff, 10, d); ar.esplosione(d, 0xff8a3a, 80, { velocita: 3.3 }); ar.esplosione(d, 0x9b4dff, 40, { velocita: 2.4 }); ar.simboli(d, "★", "#ffe08a", { n: 5, dim: .35, su: 1.4 }); ar.scossa = .7; },
    // ---- Aliena ----
    "aliena:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.raggio(ar.pos(l).add(V(0, .9, 0)), d, { colore: 0xb06aff, spessore: .06, dur: 220 }); ar.esplosione(d, 0xb06aff, 14, { velocita: 1.5 }); },
    "aliena:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("viola", 1000); ar.simboli(d.clone().add(V(0, 2.2, 0)), "🛸", "#ffffff", { n: 1, dim: .8 }); await ar.colonna(d, 0xb06aff, { alt: 3, larg: .6 }); ar.simboli(d, "⬇", "#c8a8ff", { n: 2, dim: .4 }); },
    "aliena:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b06aff"); ar.schermo("spazio", 2100); ar.luceScena(0x3a1a6a, { intensita: .7, dur: 2100 }); const d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 1.8, 0)), "INVASIONE", "#c8a8ff", { n: 1, dim: .6 });
      for (let k = 0; k < 4; k++) { ar.simboli(d.clone().add(V((k - 1.5) * .6, 2.6, 0)), "🛸", "#ffffff", { n: 1, dim: .6 }); ar.raggio(d.clone().add(V((k - 1.5) * .6, 2.4, 0)), d.clone().add(V((k - 1.5) * .2, .2, 0)), { colore: 0xb06aff, spessore: .08, dur: 260 }); await ar.attendi(140); }
      await ar.attendi(200); ar.esplosione(d, 0xb06aff, 70, { velocita: 3 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .45 }); ar.scossa = .6; },
    // ---- Mauriziano ----
    "mauriziano:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.linea(ar.pos(l).add(V(0, .8, 0)), d, 0x6a3a1a, { dur: 180, spessore: .04 }); ar.lampo(0xffe08a, 3, d); ar.esplosione(d, 0x8a4a2a, 14, { velocita: 1.5 }); },
    "mauriziano:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(d, "CRACK!", "#ffe08a", { n: 1, dim: .5 }); await ar.linea(ar.pos(l).add(V(0, .8, 0)), d, 0x6a3a1a, { dur: 160, spessore: .04 }); ar.lampo(0xffffff, 5, d); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "mauriziano:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#5adc8c"); ar.schermo("terremoto", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.5, 0)), "ALLE BESTIE!", "#ffe08a", { n: 1, dim: .55 });
      for (let k = 0; k < 4; k++) { ar.proiettile(a.clone().add(V(0, .3, (k - 1.5) * .3)), d.clone().add(V((k - 1.5) * .15, .3, 0)), { colore: [0x5adc8c, 0x3fd8ff, 0xff7ab8, 0xffd04a][k], simbolo: ["👾", "🦎", "🐙", "👽"][k], dim: .6, arco: .4, dur: 380 }); await ar.attendi(150); }
      await ar.attendi(250); ar.ondaTerra(d, 0x5adc8c, 9); ar.esplosione(d, 0x5adc8c, 70, { velocita: 3 }); ar.scossa = .7; },
    // ---- Lollovni ----
    "lollovni:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 120, ruota: .6, colore: 0xf2c14e }); ar.esplosione(d, 0xf2c14e, 16, { velocita: 1.6 }); },
    "lollovni:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("festa", 1100); ar.simboli(p, "🎩", "#ffffff", { n: 1, dim: .6 }); await ar.colonna(p, 0xf2c14e, { alt: 2.5 }); ar.ondaTerra(p, 0x9b4dff, 4); },
    "lollovni:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); ar.schermo("festa", 2000); ar.luceScena(0x3a1a6a, { intensita: .6, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 1.8, 0)), "GRAN FINALE!", "#ffe08a", { n: 1, dim: .6 }); await ar.orbita(l, { colore: 0xf2c14e, testo: "★", n: 8, dur: 600, raggio: 1.2 });
      await ar.raggio(a.clone().add(V(0, 1, 0)), d, { colore: 0xf2c14e, spessore: .22, dur: 420 }); ar.schermo("bianco", 250);
      ar.esplosione(d, 0xf2c14e, 80, { velocita: 3.2 }); ar.esplosione(d, 0x9b4dff, 40, { velocita: 2.4 }); ar.scossa = .55; },
    // ---- Samufo ----
    "samufo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .8, 0)), d, { colore: 0xffffff, simbolo: "🂡", dim: .45, arco: .1, dur: 220, ruota: 10 }); ar.esplosione(d, 0x9b4dff, 12, { velocita: 1.4 }); },
    "samufo:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(d.clone().add(V(0, 2.2, 0)), "🛸", "#ffffff", { n: 1, dim: .7 }); await ar.colonna(d, 0x7ad8ff, { alt: 3, larg: .5 }); ar.simboli(d, "🐄", "#ffffff", { n: 1, dim: .45, su: 1.4 }); },
    "samufo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9b4dff"); ar.schermo("incanto", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.6, 0)), "ABRACADABRA", "#ffe08a", { n: 1, dim: .55 }); await ar.teletrasporto(l, { colore: 0x9b4dff });
      for (let k = 0; k < 5; k++) { ar.proiettile(a.clone().add(V((k - 2) * .25, 1.2, 0)), d.clone().add(V((k - 2) * .12, .3, 0)), { colore: 0xffffff, simbolo: ["🂡", "🂱", "🃁", "🃑", "🃏"][k], dim: .45, arco: .4, dur: 300, ruota: 8 }); await ar.attendi(100); }
      await ar.attendi(200); ar.esplosione(d, 0x9b4dff, 55, { velocita: 2.8 }); ar.scossa = .45; },
    // ---- Senebula ----
    "senebula:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .8, 0)), d, { colore: 0xffb8f0, simbolo: "✦", dim: .4, arco: .4, dur: 320 }); ar.esplosione(d, 0xffb8f0, 14, { velocita: 1.4 }); },
    "senebula:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("viola", 1000); await ar.orbita(l, { colore: 0xffb8f0, testo: "✦", n: 6, dur: 700, raggio: 1 }); ar.colonna(p, 0x7dffb0, { alt: 2.2 }); ar.simboli(p, "♥", "#ffb8f0", { n: 3, dim: .35, su: 1.3 }); },
    "senebula:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffb8f0"); ar.schermo("spazio", 1900); ar.luceScena(0x6a2a8a, { intensita: .6, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.vortice(1 - l, { giri: 3, dur: 800, colore: 0xffb8f0 }); ar.schermo("bianco", 300); ar.lampo(0xffffff, 10, d);
      ar.esplosione(d, 0xffb8f0, 70, { velocita: 3 }); ar.esplosione(d, 0x9b4dff, 40, { velocita: 2.4 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .45 }); ar.scossa = .5; },
    // ---- Alessiastro ----
    "alessiastro:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, 1.4, 0)), d, { colore: 0xffe08a, simbolo: "★", dim: .5, arco: -.2, dur: 260 }); ar.esplosione(d, 0xffe08a, 14, { velocita: 1.5 }); },
    "alessiastro:1": async (ar, l) => { const p = ar.pos(l); ar.luceScena(0x000000, { intensita: .5, dur: 900 }); await ar.colonna(p, 0xffe08a, { alt: 3.5, larg: .7 }); ar.simboli(p, "★", "#ffe08a", { n: 3, dim: .35, su: 1.3 }); },
    "alessiastro:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffe08a"); ar.schermo("spazio", 2000); ar.luceScena(0x1a0a3a, { intensita: .7, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.colonna(a, 0xffe08a, { alt: 4, larg: .4 }); ar.simboli(d.clone().add(V(0, 1.8, 0)), "SUPERNOVA", "#ffe08a", { n: 1, dim: .6 });
      await ar.raggio(a.clone().add(V(0, 1.2, 0)), d, { colore: 0xfff0c0, spessore: .2, dur: 350 }); ar.schermo("bianco", 300); ar.lampo(0xffffff, 12, d);
      ar.esplosione(d, 0xffe08a, 90, { velocita: 3.5 }); ar.ondaTerra(d, 0xffe08a, 9); ar.scossa = .6; },
    // ---- Aurorbit ----
    "aurorbit:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 90, ritorno: 80, ruota: 1, colore: 0xf2c14e }); ar.esplosione(d, 0xf2c14e, 12, { velocita: 1.4 }); },
    "aurorbit:1": async (ar, l) => { await ar.orbita(l, { colore: 0xf2c14e, testo: "◯", n: 1, dur: 700, raggio: 1 }); await ar.teletrasporto(l, { colore: 0x9b4dff }); },
    "aurorbit:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); ar.schermo("velocita", 1800); const d = ar.pos(1 - l);
      await ar.salto(l, { h: 3, dur: 800, giri: 2, colore: 0xf2c14e }); ar.lampo(0xff8a3a, 6, d);
      ar.esplosione(d, 0xff8a3a, 55, { velocita: 2.8 }); ar.esplosione(d, 0xf2c14e, 30, { velocita: 2.2 }); ar.scossa = .45; },
    // ---- Ludovolo ----
    "ludovolo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .85, andata: 110, ruota: .5, colore: 0x7ad8ff }); ar.simboli(d, "🪐", "#ffffff", { n: 1, dim: .45 }); },
    "ludovolo:1": async (ar, l) => { const p = ar.pos(l); await ar.orbita(l, { colore: 0x7ad8ff, testo: "●", n: 4, dur: 700, raggio: 1 }); ar.colonna(p, 0x7dd8ff, { alt: 2 }); },
    "ludovolo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7ad8ff"); ar.schermo("spazio", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.orbita(1 - l, { colore: 0xffd04a, testo: "●", n: 8, dur: 800, raggio: 1.2 }); ar.simboli(d.clone().add(V(0, 1.6, 0)), "☉", "#ffd04a", { n: 1, dim: 1 });
      ar.esplosione(d, 0x7ad8ff, 55, { velocita: 2.6 }); ar.esplosione(d, 0xffd04a, 30, { velocita: 2 }); ar.scossa = .4; },
    // ---- Diegolo ----
    "diegolo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .9, 0)), d, { colore: 0x3fd8ff, dim: .3, arco: .7, dur: 340 }); ar.esplosione(d, 0x3fd8ff, 12, { velocita: 1.4 }); ar.simboli(d, "◆", "#7dd8ff", { n: 1, dim: .35, verso: ar.pos(l), durata: 450 }); },
    "diegolo:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); for (let k = 0; k < 3; k++) { ar.proiettile(a.clone().add(V(0, 1, 0)), d.clone().add(V((k - 1) * .2, .4, 0)), { colore: [0xff8a3a, 0x3fd8ff, 0xb06aff][k], dim: .3, arco: .8, dur: 360 }); await ar.attendi(110); } await ar.attendi(250); ar.esplosione(d, 0xb06aff, 16, { velocita: 1.6 }); },
    "diegolo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3fd8ff"); ar.schermo("spazio", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.orbita(l, { colore: 0x3fd8ff, testo: "●", n: 5, dur: 500, raggio: .9 });
      for (let k = 0; k < 6; k++) { ar.proiettile(d.clone().add(V((k - 2.5) * .3, 3, 0)), d.clone().add(V((k - 2.5) * .15, .2, 0)), { colore: [0xff8a3a, 0x3fd8ff, 0xb06aff][k % 3], dim: .35, arco: 0, dur: 360 }); await ar.attendi(90); }
      await ar.attendi(200); ar.esplosione(d, 0x3fd8ff, 55, { velocita: 2.7 }); ar.simboli(d, "◆", "#7dd8ff", { n: 2, dim: .35, verso: a, durata: 500 }); ar.scossa = .45; },
    // ---- Pipstronauta ----
    "pipstronauta:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .85, andata: 160, ruota: .3, colore: 0xc8c8d8 }); ar.esplosione(d, 0xc8c8d8, 14, { velocita: 1.5 }); },
    "pipstronauta:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "🧑‍🚀", "#ffffff", { n: 1, dim: .6 }); await ar.colonna(p, 0x7ad8ff, { alt: 2.3 }); ar.ondaTerra(p, 0x7ad8ff, 3); },
    "pipstronauta:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8c8d8"); ar.schermo("terremoto", 1700); const d = ar.pos(1 - l);
      await ar.salto(l, { h: 3, dur: 750, giri: 0, colore: 0xc8c8d8 }); ar.schermo("crepe", 1000); ar.ondaTerra(d, 0xc8c8d8, 11); ar.esplosione(d, 0x8a8a96, 70, { velocita: 3, su: 1.3 }); ar.scossa = .8; },
    // ---- Giullia ----
    "giullia:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "♪", "#ffe08a", { n: 2, dim: .35 }); await ar.scatto(l, { k: .85, andata: 100, ruota: .3, colore: 0xff8a3a }); ar.esplosione(d, 0xff8a3a, 12, { velocita: 1.4 }); },
    "giullia:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("calore", 900); await ar.getto(ar.pos(l), d, { colore: 0xb06aff, dur: 600, densita: 7 }); ar.esplosione(d, 0xb06aff, 14, { velocita: 1.5 }); },
    "giullia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8a3a"); ar.schermo("inferno", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.4, 0)), "🤡", "#ffffff", { n: 1, dim: .6 }); await ar.getto(a, d, { colore: 0xff8a3a, dur: 900, densita: 10 });
      ar.esplosione(d, 0xff6a1a, 55, { velocita: 2.6 }); ar.scossa = .4; },
    // ---- Tiziclown ----
    "tiziclown:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .8, 0)), d, { colore: 0xffffff, simbolo: "🎳", dim: .5, arco: .5, dur: 320, ruota: 8 }); ar.esplosione(d, 0xff2e46, 12, { velocita: 1.4 }); },
    "tiziclown:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "🥧", "#ffffff", { n: 1, dim: .6 }); await ar.orbita(l, { colore: 0xff2e46, testo: "●", n: 5, dur: 600, raggio: .9 }); ar.ondaTerra(p, 0xff2e46, 3); },
    "tiziclown:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e46"); ar.schermo("festa", 1700); const d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(-1.4, .4, 0)), "🚗", "#ffffff", { n: 1, dim: .9, verso: d, durata: 600 }); await ar.attendi(600);
      ar.simboli(d, "HONK!", "#ffe08a", { n: 1, dim: .6 }); ar.esplosione(d, 0xff2e46, 50, { velocita: 2.6 }); ar.esplosione(d, 0xffe08a, 25, { velocita: 2 }); ar.scossa = .4; },
    // ---- Ritacrobata ----
    "ritacrobata:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 90, ritorno: 80, ruota: 1, colore: 0xffb8f0 }); ar.esplosione(d, 0xffb8f0, 12, { velocita: 1.4 }); },
    "ritacrobata:1": async (ar, l) => { await ar.salto(l, { h: 1.6, dur: 500, giri: 2, colore: 0xffb8f0 }); await ar.teletrasporto(l, { colore: 0xffb8f0 }); },
    "ritacrobata:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffb8f0"); ar.schermo("velocita", 1700); const d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .97, andata: 55, ritorno: 45, ruota: k % 2 ? 1 : -1, colore: 0xffb8f0 }); ar.esplosione(d, 0xffb8f0, 14, { velocita: 1.6 }); }
      ar.esplosione(d, 0x9b4dff, 40, { velocita: 2.4 }); ar.scossa = .35; },
    // ---- Vikyrobata ----
    "vikyrobata:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .9, 0)), d, { colore: 0xf2c14e, simbolo: "◯", dim: .6, arco: .2, dur: 280, ruota: 6 }); ar.esplosione(d, 0xf2c14e, 12, { velocita: 1.4 }); },
    "vikyrobata:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.orbita(1 - l, { colore: 0xf2c14e, testo: "◯", n: 2, dur: 600, raggio: .8 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "vikyrobata:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); ar.schermo("spazio", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.salto(l, { h: 2.2, dur: 600, giri: 1, colore: 0xf2c14e }); await ar.proiettile(a.clone().add(V(0, 1.6, 0)), d, { colore: 0xf2c14e, simbolo: "◯", dim: .9, arco: .3, dur: 380, ruota: 8 });
      ar.esplosione(d, 0xf2c14e, 55, { velocita: 2.7 }); ar.simboli(d, "★", "#ffe08a", { n: 4, dim: .35, su: 1.3 }); ar.scossa = .4; },
    // ================= Jolly (carte fuori dal gruppo) =================
    // ---- Arciulo ----
    "arciulo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 120, ritorno: 160, ruota: .6, colore: 0x2a2a2a }); ar.simboli(d, "🪶", "#ffffff", { n: 2, dim: .35 }); ar.esplosione(d, 0xd8d0c8, 14, { velocita: 1.4 }); },
    "arciulo:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("bianco", 260); await ar.orbita(l, { colore: 0xffffff, testo: "✨", n: 6, dur: 700, raggio: .9 }); ar.colonna(p, 0x7dffb0, { alt: 2.2 }); ar.simboli(p, "♥", "#7dffb0", { n: 3, dim: .35, su: 1.3 }); },
    "arciulo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e8443a"); ar.schermo("festa", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.6, 0)), "🧹", "#ffffff", { n: 1, dim: .7 }); for (let k = 0; k < 5; k++) { ar.proiettile(a.clone().add(V((k - 2) * .15, 1.1, 0)), d.clone().add(V((k - 2) * .1, .3, 0)), { colore: 0xffffff, simbolo: k % 2 ? "🧽" : "🪶", dim: .45, arco: .5, dur: 300, ruota: 7 }); await ar.attendi(90); }
      await ar.scatto(l, { k: 1, andata: 110, ritorno: 150, ruota: 1.2, colore: 0x2a2a2a }); ar.esplosione(d, 0xffffff, 55, { velocita: 2.8 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .5; },
    // ---- Tomm (producer) ----
    "tomm:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 120, ritorno: 160, ruota: .4, colore: 0x8a4aff }); ar.simboli(d, "🥁", "#ffffff", { n: 1, dim: .4 }); ar.ondaTerra(d, 0x8a4aff, 2); ar.esplosione(d, 0xb08aff, 14, { velocita: 1.4 }); },
    "tomm:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("festa", 700); ar.simboli(p.clone().add(V(0, 1.6, 0)), "🎧", "#ffffff", { n: 1, dim: .6 }); await ar.orbita(l, { colore: 0x8a4aff, testo: "♪", n: 6, dur: 700, raggio: .9 }); ar.simboli(p, "⚡", "#ffd04a", { n: 3, dim: .35, su: 1.3 }); },
    "tomm:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a4aff"); ar.luceScena(0x2a0a5a, { intensita: .7, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.7, 0)), "3… 2… 1…", "#ffffff", { n: 1, dim: .5 }); for (let k = 0; k < 4; k++) { ar.colonna(a.clone().add(V((k - 1.5) * .35, 0, 0)), [0x8a4aff, 0xff4fd8, 0x4ad8ff, 0xffd04a][k], { alt: 1 + k * .4, larg: .25 }); await ar.attendi(160); }
      ar.schermo("festa", 1200); await ar.scatto(l, { k: 1, andata: 110, ritorno: 150, ruota: 1, colore: 0x8a4aff }); ar.simboli(d.clone().add(V(0, 1.4, 0)), "DROP!", "#ff4fd8", { n: 1, dim: .6 });
      ar.ondaTerra(d, 0xff4fd8, 9); ar.esplosione(d, 0x8a4aff, 60, { velocita: 3 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .6; },
    // ---- Yaska.wav (rapper) ----
    "yaska:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.proiettile(a.clone().add(V(0, 1, 0)), d.clone().add(V(0, .4, 0)), { colore: 0xff7a2a, simbolo: "🎤", dim: .4, arco: .3, dur: 280, ruota: 4 }); await ar.attendi(280); ar.esplosione(d, 0xff7a2a, 16, { velocita: 1.6 }); ar.simboli(d, "🔥", "#ff7a2a", { n: 2, dim: .3 }); },
    "yaska:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.simboli(a.clone().add(V(0, 1.6, 0)), "DISS!", "#ffffff", { n: 1, dim: .55 }); for (let k = 0; k < 3; k++) { ar.proiettile(a.clone().add(V(0, 1.1, 0)), d.clone().add(V((k - 1) * .2, .5, 0)), { colore: 0xe8443a, simbolo: "💬", dim: .4, arco: .4, dur: 300 }); await ar.attendi(110); } await ar.attendi(200); ar.simboli(d, "⬇", "#b06aff", { n: 2, dim: .35 }); },
    "yaska:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7a2a"); ar.schermo("calore", 1900); ar.luceScena(0x5a1a00, { intensita: .7, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.7, 0)), "🎤", "#ffffff", { n: 1, dim: .7 }); for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .12, 1.1, 0)), d.clone().add(V((k - 2.5) * .1, .3, 0)), { colore: 0xff7a2a, simbolo: k % 2 ? "🔥" : "♪", dim: .45, arco: .5, dur: 300, ruota: 5 }); await ar.attendi(80); }
      await ar.attendi(200); ar.colonna(d, 0xff7a2a, { alt: 2.6, larg: 1 }); ar.esplosione(d, 0xffb04a, 60, { velocita: 3 }); ar.simboli(d, "🔥", "#ff7a2a", { n: 4, dim: .4, su: 1.4 }); ar.scossa = .6; },
    // ---- Michele ----
    "michele:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 150, ritorno: 200, ruota: .3, colore: 0x8a1a2a }); ar.ondaTerra(d, 0x8a1a2a, 3); ar.esplosione(d, 0xc8843a, 16, { velocita: 1.6 }); },
    "michele:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("calore", 900); ar.simboli(p.clone().add(V(0, 1.6, 0)), "💪", "#ffffff", { n: 1, dim: .6 }); await ar.colonna(p, 0x8a1a2a, { alt: 2.4, larg: 1 }); ar.simboli(p, "🛡", "#ffffff", { n: 1, dim: .5 }); },
    "michele:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a1a2a"); ar.schermo("terremoto", 1800); ar.luceScena(0x4a1010, { intensita: .6, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.7, 0)), "RRRIP!", "#ff6a6a", { n: 1, dim: .6 }); for (let k = 0; k < 6; k++) ar.simboli(a.clone().add(V((k - 2.5) * .2, 1.1, 0)), "▰", "#8a1a2a", { n: 1, dim: .3, su: 1.6 });
      await ar.attendi(300); await ar.salto(l, { h: 1.8, dur: 600, giri: 0, colore: 0x8a1a2a }); ar.ondaTerra(d, 0x8a1a2a, 10);
      ar.esplosione(d, 0xc8843a, 65, { velocita: 3 }); ar.esplosione(d, 0x8a1a2a, 30, { velocita: 2.3 }); ar.scossa = .7; },
    // ================= Opere d'Arte =================
    // ---- Monnarita (Ultra) ----
    "monnarita:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l).add(V(0, 1.5, 0)), "🙂", "#ffffff", { n: 1, dim: .45 }); await ar.raggio(ar.pos(l).add(V(0, 1.1, 0)), d, { colore: 0xd8b890, spessore: .06, dur: 240 }); ar.esplosione(d, 0xd8a84a, 14, { velocita: 1.5 }); },
    "monnarita:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("incanto", 1100); ar.simboli(d.clone().add(V(0, 1.7, 0)), "👀", "#ffffff", { n: 1, dim: .55 }); await ar.orbita(1 - l, { colore: 0xd8a84a, testo: "👁", n: 4, dur: 700, raggio: .9 }); ar.simboli(d, "⬇", "#d8a84a", { n: 2, dim: .4 }); },
    "monnarita:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8a84a"); ar.schermo("dorato", 2100); ar.luceScena(0x4a3a1a, { intensita: .75, dur: 2100 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 2.2, 0)), "🖼", "#ffffff", { n: 1, dim: 1.1 }); for (let k = 0; k < 4; k++) { ar.colonna(d.clone().add(V((k - 1.5) * .5, 0, 0)), 0xd8a84a, { alt: 2.2, larg: .35 }); await ar.attendi(110); }
      ar.simboli(a.clone().add(V(0, 1.7, 0)), "🙂", "#ffffff", { n: 1, dim: .6 }); await ar.raggio(a.clone().add(V(0, 1.1, 0)), d, { colore: 0xffe29a, spessore: .18, dur: 420 }); ar.schermo("bianco", 240);
      ar.ondaTerra(d, 0xd8a84a, 9); ar.esplosione(d, 0xd8a84a, 80, { velocita: 3.3 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .45 }); ar.scossa = .65; },
    // ---- L'Urlo di Samu ----
    "urlosamu:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.simboli(a.clone().add(V(0, 1.5, 0)), "AAAH!", "#ff7a2a", { n: 1, dim: .5 }); ar.ondaTerra(a, 0xff7a2a, 3); await ar.getto(a.clone().add(V(0, 1.1, 0)), d, { colore: 0xff9a3a, dur: 360, densita: 5, apertura: .5 }); ar.esplosione(d, 0xff7a2a, 16, { velocita: 1.6 }); },
    "urlosamu:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("ubriaco", 1100); await ar.vortice(l, { giri: 3, dur: 700, colore: 0xff7a2a }); ar.colonna(p, 0xff4a1a, { alt: 2.4 }); ar.simboli(p, "⬆", "#ff9a3a", { n: 2, dim: .4 }); },
    "urlosamu:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7a2a"); ar.schermo("inferno", 2000); ar.luceScena(0x8a2a0a, { intensita: .8, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { ar.simboli(a.clone().add(V(0, 1.4 + k * .25, 0)), "A".repeat(3 + k * 2) + "H!", ["#ff4a1a", "#ff9a3a", "#2a6aff", "#ffd27a"][k], { n: 1, dim: .45 + k * .08 }); ar.ondaTerra(a, 0xff7a2a, 3 + k * 2); ar.scossa = .2 + k * .12; await ar.attendi(230); }
      await ar.getto(a.clone().add(V(0, 1.1, 0)), d, { colore: 0xff4a1a, dur: 600, densita: 10, apertura: .6 }); ar.schermo("bianco", 220);
      ar.esplosione(d, 0xff7a2a, 70, { velocita: 3.2 }); ar.esplosione(d, 0x2a6aff, 30, { velocita: 2.4 }); ar.scossa = .75; },
    // ---- Alice con l'orecchino di perla ----
    "aliceperla:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, 1.1, 0)), d, { colore: 0xffffff, simbolo: "⚪", dim: .3, arco: .15, dur: 220 }); ar.esplosione(d, 0xf4f0e8, 14, { velocita: 1.5 }); },
    "aliceperla:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("buio", 900); ar.simboli(p.clone().add(V(0, 1.5, 0)), "💎", "#ffffff", { n: 1, dim: .45 }); await ar.teletrasporto(l, { colore: 0x2a6aff, dietro: false }); },
    "aliceperla:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2a5aaa"); ar.schermo("buio", 1900); ar.luceScena(0x0a1020, { intensita: .8, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      const p = a.clone().add(V(0, 1.2, 0)); ar.simboli(p, "⚪", "#ffffff", { n: 1, dim: .6 }); await ar.attendi(450);
      ar.luceScena(0xffe8b0, { intensita: .9, dur: 600 }); await ar.raggio(p, d, { colore: 0xffffff, spessore: .12, dur: 380 }); ar.lampo(0xffffff, 8, d);
      ar.esplosione(d, 0xffffff, 70, { velocita: 3.1 }); ar.esplosione(d, 0x2a5aaa, 25, { velocita: 2.2 }); ar.scossa = .55; },
    // ---- Bonaparte di Tiziano ----
    "bonaparte:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 130, ritorno: 170, ruota: .5, colore: 0xc8102e }); ar.esplosione(d, 0xc8102e, 16, { velocita: 1.6 }); ar.simboli(d, "🐎", "#ffffff", { n: 1, dim: .4 }); },
    "bonaparte:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("corona", 1000); ar.simboli(p.clone().add(V(0, 1.6, 0)), "👉", "#ffffff", { n: 1, dim: .5 }); await ar.colonna(p, 0xc8102e, { alt: 2.5 }); ar.ondaTerra(p, 0xf2c14e, 4); },
    "bonaparte:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8102e"); ar.schermo("tempesta", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.8, 0)), "VIVE L'EMPEREUR!", "#ffd27a", { n: 1, dim: .45 }); await ar.salto(l, { h: 2.2, dur: 620, giri: 0, colore: 0xc8102e });
      ar.schermo("bianco", 220); ar.ondaTerra(d, 0xc8102e, 9); ar.esplosione(d, 0xc8102e, 70, { velocita: 3.1 }); ar.esplosione(d, 0xffffff, 30, { velocita: 2.4 }); ar.scossa = .7; },
    // ---- Lollante sul mare di nebbia ----
    "lollante:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .85, andata: 160, ritorno: 200, ruota: .3, colore: 0x8a9aaa }); ar.esplosione(d, 0xbac8d8, 14, { velocita: 1.4 }); },
    "lollante:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("polvere", 1100); ar.getto(p.clone().add(V(0, .2, 0)), p.clone().add(V(0, .3, 0)), { colore: 0xdfe8f0, dur: 700, densita: 6, apertura: 1 }); await ar.colonna(p, 0xbac8d8, { alt: 2.2, larg: .9 }); ar.simboli(p, "🛡", "#ffffff", { n: 1, dim: .5 }); },
    "lollante:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a9aaa"); ar.schermo("polvere", 1900); ar.luceScena(0x5a6a7a, { intensita: .6, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { ar.getto(a.clone().add(V(0, .3, 0)), d.clone().add(V(0, .2 * k, 0)), { colore: 0xdfe8f0, dur: 500, densita: 6, apertura: .8 }); await ar.attendi(200); }
      await ar.salto(l, { h: 1.6, dur: 560, giri: 0, colore: 0x8a9aaa }); ar.ondaTerra(d, 0xbac8d8, 8); ar.esplosione(d, 0xdfe8f0, 65, { velocita: 3 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .55; },
    // ---- Senèbertà che guida il popolo ----
    "seneberta:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, 1, 0)), d, { colore: 0x2a4aaa, simbolo: "🚩", dim: .45, arco: .3, dur: 300, ruota: 4 }); ar.esplosione(d, 0xff6a2a, 14, { velocita: 1.5 }); },
    "seneberta:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("calore", 900); await ar.getto(ar.pos(l).add(V(0, 1, 0)), d, { colore: 0xff6a2a, dur: 500, densita: 6, apertura: .4 }); ar.esplosione(d, 0xff4a1a, 22, { velocita: 1.8 }); },
    "seneberta:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2a4aaa"); ar.schermo("inferno", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      for (const [k, c] of [0x2a4aaa, 0xffffff, 0xc8102e].entries()) { ar.colonna(a.clone().add(V((k - 1) * .4, 0, 0)), c, { alt: 2.4, larg: .35 }); await ar.attendi(140); }
      ar.simboli(a.clone().add(V(0, 1.9, 0)), "AVANTI!", "#ffd27a", { n: 1, dim: .55 }); await ar.scatto(l, { k: 1, andata: 130, ritorno: 160, colore: 0xff6a2a });
      ar.esplosione(d, 0xff6a2a, 60, { velocita: 2.9 }); ar.esplosione(d, 0x2a4aaa, 25, { velocita: 2.2 }); ar.scossa = .55; },
    // ---- Pips Gothic ----
    "pipsgothic:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 130, ritorno: 170, ruota: .2, colore: 0x8a8a8a }); ar.simboli(d, "🔱", "#d8d8d8", { n: 1, dim: .45 }); ar.esplosione(d, 0x8a7a5a, 14, { velocita: 1.5 }); },
    "pipsgothic:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l).add(V(0, 1.6, 0)), "😐", "#ffffff", { n: 1, dim: .5 }); await ar.raggio(ar.pos(l).add(V(0, 1.2, 0)), d, { colore: 0x6a6a6a, spessore: .05, dur: 300 }); ar.simboli(d, "⬇", "#aaaaaa", { n: 2, dim: .4 }); },
    "pipsgothic:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a5a3a"); ar.schermo("polvere", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 2.1, 0)), "🏠", "#ffffff", { n: 1, dim: .9 }); for (let k = 0; k < 3; k++) { ar.proiettile(a.clone().add(V(0, 1.1, 0)), d.clone().add(V((k - 1) * .2, .3, 0)), { colore: 0xd8c890, simbolo: "🌾", dim: .45, arco: .5, dur: 320, ruota: 4 }); await ar.attendi(120); }
      await ar.scatto(l, { k: 1, andata: 120, ritorno: 160, colore: 0x6a5a3a }); ar.simboli(d, "🔱", "#d8d8d8", { n: 1, dim: .6 }); ar.ondaTerra(d, 0x8a7a5a, 8); ar.esplosione(d, 0x8a7a5a, 65, { velocita: 3 }); ar.scossa = .6; },
    // ---- Aurora con l'ermellino ----
    "auroraermellino:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .8, 0)), d, { colore: 0xf4f0e8, simbolo: "🦦", dim: .45, arco: .4, dur: 300 }); ar.simboli(d, "⚡", "#ffd27a", { n: 1, dim: .35 }); ar.esplosione(d, 0xf4f0e8, 12, { velocita: 1.4 }); },
    "auroraermellino:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 100, ritorno: 140, ruota: .4, colore: 0x8a1a2a }); ar.fendente(d, { colore: 0xf4f0e8, scala: .8 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "auroraermellino:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a1a2a"); ar.schermo("dorato", 1800); ar.luceScena(0x3a1a10, { intensita: .6, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 2, 0)), "🖌", "#ffffff", { n: 1, dim: .8 }); await ar.orbita(1 - l, { colore: 0xf4f0e8, testo: "🦦", n: 4, dur: 800, raggio: 1 });
      ar.esplosione(d, 0x8a1a2a, 55, { velocita: 2.8 }); ar.simboli(d, "⚡", "#ffd27a", { n: 1, dim: .45 }); ar.scossa = .45; },
    // ---- Shot Sage Giuvv ----
    "giuvvsage:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(d.clone().add(V(0, 1.5, 0)), "POP!", "#ff4fd8", { n: 1, dim: .5 }); await ar.proiettile(ar.pos(l).add(V(0, 1, 0)), d, { colore: 0xffd90f, simbolo: "●", dim: .35, arco: .2, dur: 230 }); ar.esplosione(d, 0x4fc3ff, 14, { velocita: 1.5 }); },
    "giuvvsage:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("disco", 1000); await ar.getto(ar.pos(l).add(V(0, 1, 0)), d, { colore: 0xff4fd8, dur: 450, densita: 6 }); ar.simboli(d, "⬇", "#ffd90f", { n: 2, dim: .4 }); },
    "giuvvsage:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff4fd8"); ar.schermo("disco", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      const cc = [0xff4fd8, 0xffd90f, 0x4fc3ff, 0x3adc7a, 0xff7a2a, 0x9b4dff];
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .2, 1.2, 0)), d.clone().add(V((k - 2.5) * .1, .3, 0)), { colore: cc[k], simbolo: "😁", dim: .45, arco: .4, dur: 280 }); ar.simboli(d, "POP", "#" + cc[k].toString(16).padStart(6, "0"), { n: 1, dim: .35 }); await ar.attendi(90); }
      await ar.attendi(220); ar.esplosione(d, 0xff4fd8, 50, { velocita: 2.8 }); ar.esplosione(d, 0xffd90f, 25, { velocita: 2.2 }); ar.scossa = .45; },
    // ---- Vikith e Oloferne ----
    "vikith:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .92, andata: 100, ritorno: 150, ruota: .7, colore: 0xd8d8e8 }); ar.fendente(d, { colore: 0xd8d8e8, scala: 1 }); ar.esplosione(d, 0x8a1a2a, 14, { velocita: 1.5 }); },
    "vikith:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("buio", 1000); ar.simboli(p.clone().add(V(0, 1.5, 0)), "🕯", "#ffd27a", { n: 1, dim: .45 }); await ar.teletrasporto(l, { colore: 0x3a0a1a, dietro: false }); },
    "vikith:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a1a2a"); ar.schermo("buio", 1800); ar.luceScena(0x2a0a0a, { intensita: .8, dur: 1800 }); const d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 1.9, 0)), "🗡", "#ffffff", { n: 1, dim: .8 }); await ar.teletrasporto(l, { colore: 0x8a1a2a, dietro: true });
      ar.fendente(d, { colore: 0xffffff, scala: 1.5 }); ar.schermo("rosso", 300); ar.esplosione(d, 0x8a1a2a, 60, { velocita: 2.9 }); ar.scossa = .55; },
    // ---- La morte di Simons ----
    "mortesimons:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, 1, 0)), d, { colore: 0xf4f0e8, simbolo: "🪶", dim: .45, arco: .25, dur: 280, ruota: 3 }); ar.esplosione(d, 0xf4f0e8, 12, { velocita: 1.4 }); },
    "mortesimons:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.4, 0)), "🛁", "#ffffff", { n: 1, dim: .5 }); await ar.orbita(l, { colore: 0xbfe8ff, testo: "○", n: 5, dur: 600, raggio: .8 }); ar.colonna(p, 0xf2c14e, { alt: 2 }); },
    "mortesimons:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a5a4a"); ar.schermo("bn", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.6, 0)), "✉", "#f4f0e8", { n: 1, dim: .6 }); await ar.proiettile(a.clone().add(V(0, 1.2, 0)), d, { colore: 0xf4f0e8, simbolo: "✉", dim: .6, arco: .5, dur: 500, ruota: 2 });
      ar.esplosione(d, 0x6a5a4a, 55, { velocita: 2.8 }); ar.simboli(d, "⬇", "#d8c8a8", { n: 2, dim: .4 }); ar.scossa = .45; },
    // ---- Il Diegazzo con la pipa ----
    "diegazzo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.getto(ar.pos(l).add(V(0, 1.1, 0)), d, { colore: 0xc8c0b8, dur: 380, densita: 4, apertura: .4 }); ar.esplosione(d, 0x8a7a6a, 12, { velocita: 1.3 }); },
    "diegazzo:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("polvere", 1000); ar.getto(p.clone().add(V(0, 1.1, 0)), p.clone().add(V(0, 2.2, 0)), { colore: 0xd8d0c8, dur: 700, densita: 7, apertura: 1 }); await ar.teletrasporto(l, { colore: 0xc8c0b8, dietro: false }); },
    "diegazzo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a6a4a"); ar.schermo("polvere", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.simboli(a.clone().add(V((k - 2) * .15, 1.3 + k * .15, 0)), "○", "#d8d0c8", { n: 1, dim: .3 + k * .08, su: 1.5 }); await ar.attendi(100); }
      await ar.getto(a.clone().add(V(0, 1.1, 0)), d, { colore: 0xb8b0a8, dur: 600, densita: 9, apertura: .6 }); ar.esplosione(d, 0x8a7a6a, 50, { velocita: 2.6 }); ar.scossa = .4; },
    // ---- Il dinosauro Ludovico ----
    "dinoludovico:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .85, andata: 200, ritorno: 260, ruota: 1, colore: 0x6a8a4a }); ar.esplosione(d, 0x6a8a4a, 14, { velocita: 1.5 }); },
    "dinoludovico:1": async (ar, l) => { const a = ar.pos(l); ar.simboli(a.clone().add(V(0, 1.6, 0)), "ROAAAR!", "#a6e22e", { n: 1, dim: .55 }); ar.ondaTerra(a, 0x6a8a4a, 5); await ar.colonna(a, 0x6a8a4a, { alt: 2.4 }); ar.simboli(a, "⬆", "#a6e22e", { n: 2, dim: .4 }); },
    "dinoludovico:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a8a4a"); ar.schermo("terremoto", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 2.4, 0)), "☄", "#ff8a3a", { n: 1, dim: 1 }); await ar.salto(l, { h: 1.4, dur: 650, giri: 0, colore: 0x6a8a4a });
      ar.ondaTerra(d, 0x6a8a4a, 10); ar.esplosione(d, 0x6a8a4a, 60, { velocita: 3 }); ar.esplosione(d, 0xff8a3a, 25, { velocita: 2.4 }); ar.scossa = .7; },
    // ---- La Dama di Alessiott ----
    "damaalessiott:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, 1, 0)), d, { colore: 0xbfe8ff, simbolo: "🪞", dim: .45, arco: .3, dur: 280, ruota: 6 }); ar.esplosione(d, 0xbfe8ff, 14, { velocita: 1.4 }); },
    "damaalessiott:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("viola", 1000); await ar.vortice(1 - l, { giri: 2, dur: 600, colore: 0x6a4a8a }); ar.simboli(d, "⬇", "#b89aff", { n: 2, dim: .4 }); },
    "damaalessiott:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4a7a8a"); ar.schermo("mare", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .15, .5, 0)), d.clone().add(V((k - 2.5) * .1, .3, 0)), { colore: 0x8ad8ff, simbolo: k % 2 ? "🌸" : "≈", dim: .4, arco: .2, dur: 300 }); await ar.attendi(90); }
      await ar.attendi(220); ar.esplosione(d, 0x4a7a8a, 50, { velocita: 2.7 }); ar.scossa = .4; },
    // ---- La famiglia Pecorella ----
    "pecorella:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .85, andata: 180, ritorno: 230, ruota: .3, colore: 0xc8843a }); ar.esplosione(d, 0xc8843a, 14, { velocita: 1.4 }); },
    "pecorella:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("festa", 1000); await ar.orbita(l, { colore: 0xffe08a, testo: "🍝", n: 5, dur: 650, raggio: .9 }); ar.colonna(p, 0x7dffb0, { alt: 2.2 }); ar.simboli(p, "♥", "#7dffb0", { n: 3, dim: .35, su: 1.3 }); },
    "pecorella:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8843a"); ar.schermo("terremoto", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.7, 0)), "👨‍👩‍👦‍👦", "#ffffff", { n: 1, dim: .8 }); await ar.salto(l, { h: 1.5, dur: 600, giri: 0, colore: 0xc8843a });
      ar.ondaTerra(d, 0xc8843a, 10); ar.esplosione(d, 0xc8843a, 55, { velocita: 2.8 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .65; },
    // ================= Pirati =================
    // ---- Capitan Barbaludo (Ultra) ----
    "capbarbaludo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 110, ritorno: 150, ruota: .5, colore: 0x2a2a2a }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xd8e0e8, scala: 1.1 }); ar.esplosione(d, 0xd8e0e8, 14, { velocita: 1.5 }); },
    "capbarbaludo:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("mare", 900); ar.simboli(p.clone().add(V(0, 1.7, 0)), "ALL'ARREMBAGGIO!", "#ffe08a", { n: 1, dim: .5 }); await ar.colonna(p, 0x2f8fa8, { alt: 2.4 }); ar.simboli(p, "⚔", "#ffffff", { n: 3, dim: .35, su: 1.3 }); },
    "capbarbaludo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2f8fa8"); ar.schermo("tempesta", 2000); ar.luceScena(0x0a1a2a, { intensita: .8, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 2, 0)), "🏴‍☠️", "#ffffff", { n: 1, dim: 1 }); for (let k = 0; k < 5; k++) { ar.proiettile(a.clone().add(V((k - 2) * .2, 1, 0)), d.clone().add(V((k - 2) * .15, .3, 0)), { colore: 0x222222, simbolo: "●", dim: .4, arco: .6, dur: 320 }); await ar.attendi(90); }
      await ar.attendi(200); await ar.scatto(l, { k: 1, andata: 110, ritorno: 150, ruota: 1, colore: 0x2a2a2a }); ar.fendente(d.clone().add(V(0, .7, 0)), { colore: 0xffffff, scala: 1.8 });
      ar.esplosione(d, 0xff9a3a, 60, { velocita: 3 }); ar.esplosione(d, 0x2a2a2a, 30, { velocita: 2.2 }); ar.ondaTerra(d, 0x2f8fa8, 9); ar.scossa = .65; },
    // ---- Giulisirena ----
    "giulisirena:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); for (let k = 0; k < 3; k++) { ar.proiettile(a.clone().add(V(0, 1.1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0x4fd8e8, simbolo: "♪", dim: .4, arco: .35, dur: 320 }); await ar.attendi(100); } await ar.attendi(200); ar.esplosione(d, 0x4fd8e8, 14, { velocita: 1.4 }); },
    "giulisirena:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("mare", 1100); await ar.orbita(1 - l, { colore: 0x2f8fa8, testo: "≋", n: 5, dur: 700, raggio: .9 }); ar.simboli(d, "⬇", "#4fd8e8", { n: 2, dim: .4 }); },
    "giulisirena:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fd8e8"); ar.schermo("tempesta", 2100); ar.luceScena(0x0a2030, { intensita: .8, dur: 2100 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.7, 0)), "🧜‍♀️", "#ffffff", { n: 1, dim: .8 }); ar.pioggia(d, { colore: 0x9fe8ff, n: 30, dur: 1200, larg: 2 }); await ar.attendi(400);
      await ar.fulmine(d.clone().add(V(0, 4, 0)), d, { colore: 0x9fe8ff, volte: 3 }); ar.colonna(d, 0x2f8fa8, { alt: 3, larg: 1.1 });
      ar.ondaTerra(d, 0x4fd8e8, 10); ar.esplosione(d, 0x4fd8e8, 70, { velocita: 3.1 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .45 }); ar.scossa = .6; },
    // ---- Cannonessia ----
    "cannonessia:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.lampo(0xffd27a, 4, a.clone().add(V(0, 1, 0))); await ar.raggio(a.clone().add(V(0, 1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0xffe8b0, spessore: .03, dur: 160 }); ar.esplosione(d, 0xffd27a, 14, { velocita: 1.6 }); },
    "cannonessia:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("polvere", 1000); ar.esplosione(p, 0xd8d8d8, 40, { velocita: 1.2 }); await ar.teletrasporto(l, { colore: 0xbfbfbf, dietro: false }); },
    "cannonessia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e8c27a"); ar.schermo("mira", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 1.5, 0)), "◎", "#ff4a4a", { n: 1, dim: .9 }); await ar.attendi(350);
      for (let k = 0; k < 6; k++) { ar.lampo(0xffb04a, 5, a.clone().add(V(0, 1, 0))); ar.proiettile(a.clone().add(V(0, 1, 0)), d.clone().add(V((k - 2.5) * .12, .4, 0)), { colore: 0x1a1a1a, simbolo: "●", dim: .45, arco: .25, dur: 240 }); await ar.attendi(110); }
      await ar.attendi(200); ar.schermo("bianco", 200); ar.esplosione(d, 0xff9a3a, 70, { velocita: 3.2 }); ar.esplosione(d, 0x3a3a3a, 35, { velocita: 2 }); ar.ondaTerra(d, 0xff9a3a, 9); ar.scossa = .7; },
    // ---- Vikysciabola ----
    "vikysciabola:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 90, ritorno: 120, ruota: .4, colore: 0xd8e0e8 }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xffffff, rot: .5 }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xffffff, rot: 2.2 }); ar.esplosione(d, 0xd8e0e8, 14, { velocita: 1.5 }); },
    "vikysciabola:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.7, 0)), "YAAAH!", "#ff6a4a", { n: 1, dim: .55 }); await ar.vortice(l, { giri: 2, dur: 600, colore: 0xd8e0e8 }); ar.colonna(p, 0xff6a4a, { alt: 2.2 }); ar.simboli(p, "⬆", "#ff6a4a", { n: 2, dim: .4 }); },
    "vikysciabola:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8e0e8"); ar.schermo("tagli", 1800); const d = ar.pos(1 - l);
      await ar.salto(l, { h: 1.6, dur: 450, giri: 1, colore: 0xd8e0e8 });
      for (let k = 0; k < 6; k++) { ar.fendente(d.clone().add(V((Math.random() - .5) * .4, .5 + Math.random() * .5, 0)), { colore: k % 2 ? 0xffffff : 0xffd27a, rot: k * 1.1, scala: 1.3 }); ar.esplosione(d, 0xffffff, 8, { velocita: 1.4 }); await ar.attendi(110); }
      ar.esplosione(d, 0xd8e0e8, 55, { velocita: 2.9 }); ar.scossa = .55; },
    // ---- Ritimone ----
    "ritimone:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 120, ritorno: 160, ruota: 1.2, colore: 0x8a5a2b }); ar.simboli(d, "☸", "#c89a5a", { n: 1, dim: .5 }); ar.esplosione(d, 0xc89a5a, 14, { velocita: 1.4 }); },
    "ritimone:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("mare", 800); await ar.vortice(l, { giri: 2, dur: 600, colore: 0x2f8fa8 }); ar.colonna(p, 0x4fd8e8, { alt: 2.4, larg: 1 }); ar.simboli(p, "🛡", "#ffffff", { n: 1, dim: .5 }); },
    "ritimone:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c89a5a"); ar.schermo("tempesta", 1900); ar.luceScena(0x0a1a2a, { intensita: .7, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.8, 0)), "☸", "#c89a5a", { n: 1, dim: 1 }); ar.pioggia(d, { colore: 0x9fd8ff, n: 26, dur: 1100, larg: 1.8 }); await ar.vortice(1 - l, { giri: 3, dur: 800, colore: 0x2f8fa8 });
      await ar.scatto(l, { k: 1, andata: 110, ritorno: 150, ruota: 1.5, colore: 0x8a5a2b }); ar.ondaTerra(d, 0x2f8fa8, 9); ar.esplosione(d, 0x4fd8e8, 60, { velocita: 3 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .55; },
    // ---- Aurorum ----
    "aurorum:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.proiettile(a.clone().add(V(0, 1, 0)), d.clone().add(V(0, .4, 0)), { colore: 0x8a5a2b, simbolo: "🍾", dim: .45, arco: .5, dur: 320, ruota: 6 }); ar.esplosione(d, 0xff7a2a, 18, { velocita: 1.6 }); ar.simboli(d, "🔥", "#ff7a2a", { n: 2, dim: .3 }); },
    "aurorum:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.simboli(a.clone().add(V(0, 1.5, 0)), "🧨", "#ffffff", { n: 1, dim: .5 }); await ar.proiettile(a.clone().add(V(0, 1, 0)), d.clone().add(V(0, .3, 0)), { colore: 0x5a3a1a, simbolo: "🛢", dim: .5, arco: .6, dur: 380, ruota: 4 }); ar.lampo(0xff7a2a, 6, d); ar.esplosione(d, 0xff7a2a, 30, { velocita: 2 }); },
    "aurorum:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7a2a"); ar.schermo("inferno", 2000); ar.luceScena(0x5a1a00, { intensita: .8, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.7, 0)), "🧨", "#ffffff", { n: 1, dim: .7 }); for (let k = 0; k < 3; k++) { ar.proiettile(a.clone().add(V(0, 1, 0)), d.clone().add(V((k - 1) * .3, .3, 0)), { colore: 0x5a3a1a, simbolo: "🛢", dim: .45, arco: .6, dur: 340, ruota: 5 }); await ar.attendi(120); }
      await ar.attendi(300); ar.simboli(d.clone().add(V(0, 1.5, 0)), "BOOM!", "#ffd27a", { n: 1, dim: .8 }); ar.schermo("bianco", 220); ar.lampo(0xff9a3a, 9, d);
      ar.colonna(d, 0xff4a1a, { alt: 3, larg: 1.2 }); ar.esplosione(d, 0xff7a2a, 80, { velocita: 3.4 }); ar.esplosione(d, 0x3a2a1a, 30, { velocita: 2.2 }); ar.scossa = .75; },
    // ---- Tiziancora ----
    "tiziancora:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 150, ritorno: 200, ruota: .3, colore: 0x6a6a6a }); ar.simboli(d, "⚓", "#c8d0d8", { n: 1, dim: .5 }); ar.ondaTerra(d, 0x6a6a6a, 3); ar.esplosione(d, 0xa8b0b8, 14, { velocita: 1.4 }); },
    "tiziancora:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("mare", 900); await ar.proiettile(ar.pos(l).add(V(0, 1.4, 0)), d, { colore: 0x6a6a6a, simbolo: "⚓", dim: .6, arco: .6, dur: 400, ruota: 3 }); ar.ondaTerra(d, 0x2f8fa8, 5); ar.simboli(d, "⬇", "#4fd8e8", { n: 2, dim: .4 }); },
    "tiziancora:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#a8b0b8"); ar.schermo("terremoto", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.8, 0)), "⚓", "#c8d0d8", { n: 1, dim: 1.1 }); await ar.salto(l, { h: 1.8, dur: 600, giri: 0, colore: 0x6a6a6a });
      ar.simboli(d.clone().add(V(0, 2.5, 0)), "⚓", "#c8d0d8", { n: 1, dim: 1.2, verso: d, durata: 400 }); await ar.attendi(380);
      ar.ondaTerra(d, 0x6a6a6a, 11); ar.esplosione(d, 0xa8b0b8, 60, { velocita: 2.9 }); ar.esplosione(d, 0x2f8fa8, 30, { velocita: 2.3 }); ar.scossa = .75; },
    // ---- Senèbottino ----
    "senebottino:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 80, ritorno: 110, ruota: .3, colore: 0xf2c14e }); ar.simboli(d, "💰", "#f2c14e", { n: 2, dim: .35, verso: ar.pos(l) }); ar.esplosione(d, 0xf2c14e, 10, { velocita: 1.3 }); },
    "senebottino:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 90, ritorno: 120, ruota: -.5, colore: 0xf2c14e }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.ondaTerra(d, 0xf2c14e, 3); },
    "senebottino:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); ar.schermo("soldi", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.teletrasporto(l, { colore: 0xf2c14e }); for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .95, andata: 55, ritorno: 45, ruota: k % 2 ? 1 : -1, colore: 0xf2c14e }); ar.esplosione(d, 0xf2c14e, 12, { velocita: 1.5 }); }
      ar.simboli(d, "💰", "#f2c14e", { n: 6, dim: .35, verso: a, durata: 700 }); ar.simboli(d, "💎", "#9fe8ff", { n: 3, dim: .3, verso: a, durata: 700 }); ar.esplosione(d, 0xf2c14e, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Pipagallo ----
    "pipagallo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 80, ritorno: 110, ruota: .8, colore: 0x3fd84a }); ar.simboli(d, "🪶", "#ff4a4a", { n: 3, dim: .3 }); ar.esplosione(d, 0x3fd84a, 12, { velocita: 1.5 }); },
    "pipagallo:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.simboli(a.clone().add(V(0, 1.6, 0)), "SQUAAAK!", "#ffe14a", { n: 1, dim: .55 }); ar.ondaTerra(a, 0xffe14a, 4); await ar.getto(a.clone().add(V(0, 1.1, 0)), d, { colore: 0xffe14a, dur: 360, densita: 4 }); ar.simboli(d, "⬇", "#b06aff", { n: 2, dim: .35 }); },
    "pipagallo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3fd84a"); ar.schermo("festa", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.7, 0)), "🦜", "#ffffff", { n: 1, dim: .8 });
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .15, 1.3, 0)), d.clone().add(V((k - 2.5) * .12, .5, 0)), { colore: [0x3fd84a, 0xff4a4a, 0x4a8aff, 0xffe14a][k % 4], simbolo: "🦜", dim: .45, arco: .7, dur: 300 }); ar.esplosione(d, [0x3fd84a, 0xff4a4a, 0x4a8aff, 0xffe14a][k % 4], 8, { velocita: 1.5 }); await ar.attendi(100); }
      ar.simboli(d, "🪶", "#ffffff", { n: 8, dim: .3 }); ar.esplosione(d, 0x3fd84a, 40, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Alicorsara ----
    "alicorsara:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 90, ritorno: 120, ruota: .3, colore: 0x8a1a2a }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xff4a5a, scala: .8 }); ar.esplosione(d, 0x8a1a2a, 14, { velocita: 1.5 }); },
    "alicorsara:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("notte", 1000); ar.esplosione(p, 0xb8c0c8, 30, { velocita: 1 }); await ar.teletrasporto(l, { colore: 0x6a7a8a, dietro: false }); },
    "alicorsara:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a1a2a"); ar.schermo("notte", 1900); ar.luceScena(0x0a0a1a, { intensita: .85, dur: 1900 }); const d = ar.pos(1 - l);
      await ar.teletrasporto(l, { colore: 0x2a2a3a }); ar.simboli(d.clone().add(V(0, 1.6, 0)), "🗡", "#ffffff", { n: 1, dim: .8 }); await ar.attendi(250);
      ar.fendente(d.clone().add(V(0, .7, 0)), { colore: 0xff4a5a, rot: .8, scala: 1.8 }); ar.lampo(0xff4a5a, 6, d); ar.esplosione(d, 0x8a1a2a, 60, { velocita: 3 }); ar.simboli(d, "✖", "#ff4a5a", { n: 3, dim: .4 }); ar.scossa = .6; },
    // ---- Diegobussola ----
    "diegobussola:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, 1, 0)), d, { colore: 0xc89a5a, simbolo: "🔭", dim: .45, arco: .3, dur: 280, ruota: 5 }); ar.esplosione(d, 0xc89a5a, 12, { velocita: 1.4 }); },
    "diegobussola:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.7, 0)), "🗺", "#ffffff", { n: 1, dim: .7 }); await ar.orbita(l, { colore: 0xf2c14e, testo: "✕", n: 3, dur: 600, raggio: .8 }); ar.colonna(p, 0x4ad8ff, { alt: 2.2 }); ar.simboli(p, "⚡", "#ffd04a", { n: 3, dim: .35, su: 1.3 }); },
    "diegobussola:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c89a5a"); ar.schermo("mira", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.7, 0)), "🧭", "#ffffff", { n: 1, dim: .8 }); await ar.attendi(300); ar.simboli(d.clone().add(V(0, 1.4, 0)), "✕", "#ff3a3a", { n: 1, dim: 1.2 }); await ar.attendi(400);
      await ar.proiettile(a.clone().add(V(0, 2.5, 0)), d, { colore: 0x8a5a2b, simbolo: "📦", dim: .8, arco: .8, dur: 450, ruota: 2 }); ar.esplosione(d, 0xf2c14e, 50, { velocita: 2.8 }); ar.simboli(d, "🪙", "#f2c14e", { n: 6, dim: .3 }); ar.scossa = .5; },
    // ---- Samozzo ----
    "samozzo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 90, ritorno: 120, ruota: .6, colore: 0xc8a87a }); ar.simboli(d, "🧹", "#ffffff", { n: 1, dim: .45 }); ar.esplosione(d, 0x9fd8ff, 12, { velocita: 1.4 }); },
    "samozzo:1": async (ar, l) => { await ar.salto(l, { h: 2, dur: 550, giri: 1, colore: 0xc8a87a }); await ar.teletrasporto(l, { colore: 0xc8a87a }); },
    "samozzo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8a87a"); ar.schermo("mare", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.salto(l, { h: 2, dur: 500, giri: 1, colore: 0xc8a87a }); ar.simboli(d.clone().add(V(0, 2, 0)), "🪣", "#ffffff", { n: 1, dim: .8 }); await ar.attendi(250);
      ar.pioggia(d, { colore: 0x4fd8e8, n: 24, dur: 700, larg: 1 }); await ar.attendi(400); ar.esplosione(d, 0x4fd8e8, 45, { velocita: 2.4 }); ar.simboli(d, "💦", "#4fd8e8", { n: 4, dim: .35 }); ar.scossa = .4; },
    // ---- Maurigamba ----
    "maurigamba:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 130, ritorno: 170, ruota: .7, colore: 0x8a5a2b }); ar.simboli(d, "TOC!", "#c89a5a", { n: 1, dim: .45 }); ar.esplosione(d, 0xc89a5a, 14, { velocita: 1.5 }); },
    "maurigamba:1": async (ar, l) => { const p = ar.pos(l); for (let k = 0; k < 3; k++) { ar.simboli(p.clone().add(V((k - 1) * .4, 1.3, 0)), "TOC", "#c89a5a", { n: 1, dim: .35 }); ar.ondaTerra(p, 0x8a5a2b, 2 + k); await ar.attendi(180); } ar.colonna(p, 0xff6a4a, { alt: 2 }); ar.simboli(p, "⬆", "#ff6a4a", { n: 2, dim: .4 }); },
    "maurigamba:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a2b"); ar.schermo("terremoto", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(-.8, .3, 0)), "🦈", "#ffffff", { n: 1, dim: .7 }); await ar.salto(l, { h: 1.6, dur: 550, giri: 1, colore: 0x8a5a2b });
      ar.simboli(d, "CRACK!", "#ffe08a", { n: 1, dim: .6 }); ar.ondaTerra(d, 0x8a5a2b, 9); ar.esplosione(d, 0xc89a5a, 55, { velocita: 2.8 }); ar.scossa = .6; },
    // ---- Simonfantasma ----
    "simonfantasma:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.linea(a.clone().add(V(0, 1, 0)), d.clone().add(V(0, .5, 0)), 0x8a9a8a, { dur: 300, spessore: .05, onde: 3 }); ar.simboli(d, "⛓", "#a8b8a8", { n: 1, dim: .45 }); ar.esplosione(d, 0x8adfa8, 12, { velocita: 1.3 }); },
    "simonfantasma:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("verde", 1000); await ar.orbita(1 - l, { colore: 0x8adfa8, testo: "💀", n: 3, dur: 700, raggio: .8 }); ar.simboli(d, "⬇", "#8adfa8", { n: 2, dim: .4 }); },
    "simonfantasma:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8adfa8"); ar.schermo("notte", 1900); ar.luceScena(0x0a2a1a, { intensita: .8, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.8, 0)), "👻", "#ffffff", { n: 1, dim: .9 }); await ar.cloni(l, { n: 3, colore: 0x8adfa8, dur: 500 });
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .2, 1.2, 0)), d.clone().add(V((k - 2.5) * .1, .5, 0)), { colore: 0x8adfa8, simbolo: "👻", dim: .4, arco: .5, dur: 300 }); await ar.attendi(90); }
      ar.esplosione(d, 0x8adfa8, 45, { velocita: 2.6 }); ar.simboli(d, "⛓", "#a8b8a8", { n: 3, dim: .4 }); ar.scossa = .45; },
    // ---- Lollocambusa ----
    "lollocambusa:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 110, ritorno: 150, ruota: .8, colore: 0xd8d0c0 }); ar.simboli(d, "🥄", "#ffffff", { n: 1, dim: .45 }); ar.esplosione(d, 0xd8b890, 12, { velocita: 1.4 }); },
    "lollocambusa:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.6, 0)), "🍲", "#ffffff", { n: 1, dim: .6 }); ar.simboli(p.clone().add(V(0, 1.2, 0)), "♨", "#ffffff", { n: 3, dim: .3, su: 1.4 }); await ar.colonna(p, 0x7dffb0, { alt: 2.2 }); ar.simboli(p, "♥", "#7dffb0", { n: 3, dim: .35, su: 1.3 }); },
    "lollocambusa:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8b890"); ar.schermo("calore", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.proiettile(a.clone().add(V(0, 1.4, 0)), d.clone().add(V(0, .6, 0)), { colore: 0x5a5a5a, simbolo: "🍲", dim: .9, arco: .7, dur: 450, ruota: 3 });
      ar.simboli(d, "BONG!", "#ffe08a", { n: 1, dim: .6 }); ar.ondaTerra(d, 0xd8b890, 8); ar.esplosione(d, 0xd8b890, 50, { velocita: 2.7 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .55; },
    // ================= Leggende Italiane =================
    // ---- Pips Mammone (Ultra) ----
    "pipsmammone:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 120, ritorno: 160, ruota: .5, colore: 0x1a1a1a }); for (const r of [.4, .9, 1.4]) ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xffe14a, rot: r, scala: .9 }); ar.esplosione(d, 0xffe14a, 14, { velocita: 1.5 }); },
    "pipsmammone:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("notte", 900); ar.simboli(p.clone().add(V(0, 1.7, 0)), "PRRRR…", "#ffe14a", { n: 1, dim: .5 }); ar.ondaTerra(p, 0x2a2a2a, 5); await ar.crescita(l, { scala: 1.3, dur: 600, colore: 0xffe14a }); ar.simboli(p, "⬆", "#ffe14a", { n: 2, dim: .4 }); },
    "pipsmammone:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffe14a"); ar.schermo("notte", 2100); ar.luceScena(0x05050a, { intensita: .9, dur: 2100 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(-.25, 1.9, 0)), "●", "#ffe14a", { n: 1, dim: .5 }); ar.simboli(a.clone().add(V(.25, 1.9, 0)), "●", "#ffe14a", { n: 1, dim: .5 }); await ar.crescita(l, { scala: 1.6, dur: 700, colore: 0x1a1a1a });
      ar.simboli(a.clone().add(V(0, 2.2, 0)), "MIAAAOOO!", "#ffe14a", { n: 1, dim: .7 }); ar.scossa = .4; await ar.salto(l, { h: 2, dur: 600, giri: 0, colore: 0x1a1a1a });
      for (const r of [.3, .9, 1.5, 2.1]) ar.fendente(d.clone().add(V(0, .7, 0)), { colore: 0xffe14a, rot: r, scala: 1.8 }); ar.schermo("bianco", 200);
      ar.ondaTerra(d, 0xffe14a, 11); ar.esplosione(d, 0x2a2a2a, 60, { velocita: 3 }); ar.esplosione(d, 0xffe14a, 40, { velocita: 2.5 }); ar.scossa = .8; },
    // ---- Janaviky ----
    "janaviky:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.linea(a.clone().add(V(0, 1.1, 0)), d.clone().add(V(0, .6, 0)), 0x9b4dff, { dur: 280, spessore: .04, onde: 4 }); ar.esplosione(d, 0x9b4dff, 14, { velocita: 1.5 }); },
    "janaviky:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("pentacolo", 1000); await ar.getto(a.clone().add(V(0, 1.1, 0)), d, { colore: 0x6a2aa8, dur: 450, densita: 5, apertura: .4 }); ar.simboli(d, "⬇", "#b06aff", { n: 2, dim: .4 }); },
    "janaviky:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9b4dff"); ar.schermo("luna", 2100); ar.luceScena(0x1a0a2a, { intensita: .85, dur: 2100 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.8, 0)), "🧹", "#ffffff", { n: 1, dim: .8 }); await ar.salto(l, { h: 2.4, dur: 650, giri: 1, colore: 0x9b4dff });
      for (let k = 0; k < 7; k++) { const t = k / 7 * Math.PI * 2; ar.simboli(d.clone().add(V(Math.cos(t) * 1.1, .3, Math.sin(t) * .5)), "🔥", "#ff9a3a", { n: 1, dim: .35, su: .6 }); await ar.attendi(70); }
      await ar.fulmine(d.clone().add(V(0, 4, 0)), d, { colore: 0xb06aff, volte: 3 }); ar.colonna(d, 0x9b4dff, { alt: 3, larg: 1.1 });
      ar.esplosione(d, 0x9b4dff, 70, { velocita: 3.1 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .45 }); ar.scossa = .6; },
    // ---- Befanè ----
    "befane:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, 1.1, 0)), d.clone().add(V(0, .6, 0)), { colore: 0x1a1a1a, simbolo: "⬛", dim: .35, arco: .25, dur: 240, ruota: 8 }); ar.esplosione(d, 0x3a3a3a, 16, { velocita: 1.6 }); },
    "befane:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("notte", 900); ar.simboli(p.clone().add(V(0, 1.5, 0)), "🧹", "#ffffff", { n: 1, dim: .6 }); await ar.salto(l, { h: 2.2, dur: 500, giri: 0, colore: 0xc89a5a }); await ar.teletrasporto(l, { colore: 0xc8b8a8, dietro: false }); },
    "befane:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c89a5a"); ar.schermo("notte", 2000); ar.luceScena(0x0a0a1a, { intensita: .8, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.8, 0)), "🧦", "#ff4a4a", { n: 1, dim: .9 }); await ar.salto(l, { h: 2.2, dur: 550, giri: 0, colore: 0xc89a5a });
      for (let k = 0; k < 7; k++) { ar.proiettile(a.clone().add(V((k - 3) * .1, 1.6, 0)), d.clone().add(V((k - 3) * .12, .4, 0)), { colore: 0x1a1a1a, simbolo: k % 3 ? "⬛" : "🍬", dim: .4, arco: .5, dur: 280, ruota: 7 }); await ar.attendi(80); }
      await ar.attendi(200); ar.esplosione(d, 0x2a2a2a, 70, { velocita: 3.1 }); ar.esplosione(d, 0xff4a4a, 20, { velocita: 2.2 }); ar.ondaTerra(d, 0x3a3a3a, 9); ar.scossa = .65; },
    // ---- Ludorco ----
    "ludorco:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 150, ritorno: 200, ruota: .4, colore: 0x5a7a3a }); ar.ondaTerra(d, 0x5a7a3a, 3); ar.esplosione(d, 0x8a6a3a, 16, { velocita: 1.6 }); },
    "ludorco:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.7, 0)), "UCCI UCCI…", "#9fd85a", { n: 1, dim: .5 }); await ar.crescita(l, { scala: 1.25, dur: 550, colore: 0x5a7a3a }); ar.colonna(p, 0x9fd85a, { alt: 2.2 }); ar.simboli(p, "⬆", "#9fd85a", { n: 2, dim: .4 }); },
    "ludorco:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#5a7a3a"); ar.schermo("terremoto", 1900); ar.luceScena(0x1a2a0a, { intensita: .6, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.9, 0)), "GNAM!", "#9fd85a", { n: 1, dim: .7 }); await ar.crescita(l, { scala: 1.5, dur: 600, colore: 0x5a7a3a }); await ar.salto(l, { h: 1.8, dur: 600, giri: 0, colore: 0x5a7a3a });
      ar.ondaTerra(d, 0x5a7a3a, 11); ar.esplosione(d, 0x8a6a3a, 65, { velocita: 3 }); ar.esplosione(d, 0x5a7a3a, 30, { velocita: 2.2 }); ar.scossa = .75; },
    // ---- Bella 'Mbrita ----
    "bellambrita:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 110, ritorno: 150, ruota: .3, colore: 0xffb8d8 }); ar.esplosione(d, 0xffb8d8, 14, { velocita: 1.4 }); ar.simboli(d, "✿", "#ffb8d8", { n: 2, dim: .3 }); },
    "bellambrita:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("sole", 900); ar.simboli(p.clone().add(V(0, 1.7, 0)), "🏠", "#ffffff", { n: 1, dim: .6 }); await ar.colonna(p, 0xffd8a8, { alt: 2.4, larg: 1 }); ar.simboli(p, "🛡", "#ffffff", { n: 1, dim: .5 }); },
    "bellambrita:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffb8d8"); ar.schermo("sole", 1900); ar.luceScena(0x4a2a1a, { intensita: .6, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.8, 0)), "🏠", "#ffffff", { n: 1, dim: .9 }); await ar.orbita(l, { colore: 0xffb8d8, testo: "✿", n: 6, dur: 700, raggio: 1 });
      await ar.raggio(a.clone().add(V(0, 1.2, 0)), d, { colore: 0xffd8a8, spessore: .16, dur: 420 }); ar.schermo("bianco", 200);
      ar.ondaTerra(d, 0xffb8d8, 9); ar.esplosione(d, 0xffd8a8, 60, { velocita: 3 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .55; },
    // ---- Aurofatua ----
    "aurofatua:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, 1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0x4ad8ff, simbolo: "🔵", dim: .35, arco: .4, dur: 320 }); ar.esplosione(d, 0x4ad8ff, 16, { velocita: 1.5 }); },
    "aurofatua:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("notte", 1000); await ar.orbita(1 - l, { colore: 0x4ad8ff, testo: "✦", n: 6, dur: 700, raggio: .9 }); ar.esplosione(d, 0x4ad8ff, 24, { velocita: 1.6 }); },
    "aurofatua:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4ad8ff"); ar.schermo("notte", 2000); ar.luceScena(0x0a1a2a, { intensita: .85, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 8; k++) { ar.proiettile(a.clone().add(V((Math.random() - .5) * 1.5, .8 + Math.random(), 0)), d.clone().add(V((Math.random() - .5) * .5, .4, 0)), { colore: 0x4ad8ff, simbolo: "✦", dim: .35, arco: .8, dur: 420 }); await ar.attendi(70); }
      await ar.attendi(300); ar.colonna(d, 0x4ad8ff, { alt: 3, larg: 1.1 }); ar.lampo(0x4ad8ff, 8, d); ar.esplosione(d, 0x4ad8ff, 70, { velocita: 3.1 }); ar.esplosione(d, 0xffffff, 20, { velocita: 2 }); ar.scossa = .6; },
    // ---- Colalice ----
    "colalice:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 120, ritorno: 160, ruota: .8, colore: 0x2f8fa8 }); ar.simboli(d, "💦", "#4fd8e8", { n: 2, dim: .35 }); ar.esplosione(d, 0x4fd8e8, 14, { velocita: 1.5 }); },
    "colalice:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("mare", 1000); await ar.vortice(1 - l, { giri: 2, dur: 650, colore: 0x2f8fa8 }); ar.simboli(d, "⬇", "#4fd8e8", { n: 2, dim: .4 }); },
    "colalice:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2f8fa8"); ar.schermo("mare", 1900); ar.luceScena(0x0a2030, { intensita: .7, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.colonna(a, 0xc8b8a0, { alt: 3.5, larg: .7 }); ar.simboli(a.clone().add(V(0, 2.2, 0)), "🏛", "#ffffff", { n: 1, dim: .9 }); await ar.attendi(500);
      ar.simboli(d.clone().add(V(0, 2.6, 0)), "🏛", "#e8dcc8", { n: 1, dim: 1.3, verso: d, durata: 420 }); await ar.attendi(400);
      ar.ondaTerra(d, 0x2f8fa8, 11); ar.esplosione(d, 0xc8b8a0, 55, { velocita: 2.9 }); ar.esplosione(d, 0x4fd8e8, 35, { velocita: 2.4 }); ar.scossa = .75; },
    // ---- Monaciellollo ----
    "monaciellollo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 80, ritorno: 110, ruota: .3, colore: 0x6a4a2a }); ar.simboli(d, "🪙", "#f2c14e", { n: 2, dim: .3, verso: ar.pos(l) }); ar.esplosione(d, 0xf2c14e, 10, { velocita: 1.3 }); },
    "monaciellollo:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.vortice(l, { giri: 3, dur: 600, colore: 0x6a4a2a }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "monaciellollo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a6a4a"); ar.schermo("soldi", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.teletrasporto(l, { colore: 0x6a4a2a }); ar.simboli(d.clone().add(V(0, 1.5, 0)), "🙏", "#ffffff", { n: 1, dim: .6 }); await ar.attendi(250);
      for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .95, andata: 50, ritorno: 40, ruota: k % 2 ? 1 : -1, colore: 0x6a4a2a }); ar.esplosione(d, 0xf2c14e, 10, { velocita: 1.4 }); }
      ar.simboli(d, "🪙", "#f2c14e", { n: 8, dim: .3, verso: a, durata: 700 }); ar.esplosione(d, 0xf2c14e, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Tizzamurello ----
    "tizzamurello:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.teletrasporto(l, { colore: 0xa8784a }); ar.simboli(d, "😜", "#ffffff", { n: 1, dim: .4 }); ar.esplosione(d, 0xa8784a, 12, { velocita: 1.4 }); },
    "tizzamurello:1": async (ar, l) => { const d = ar.pos(1 - l); for (let k = 0; k < 3; k++) { ar.simboli(d.clone().add(V((k - 1) * .5, 1.4, 0)), "TOC TOC", "#c8a87a", { n: 1, dim: .3 }); await ar.attendi(160); } ar.simboli(d, "⬇", "#b06aff", { n: 2, dim: .35 }); },
    "tizzamurello:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#a8784a"); ar.schermo("ubriaco", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      const og = ["🪑", "🔑", "🍽", "🖼", "🧦", "🥄"];
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((Math.random() - .5) * 1.4, 1.5 + Math.random() * .6, 0)), d.clone().add(V((k - 2.5) * .12, .5, 0)), { colore: 0xa8784a, simbolo: og[k], dim: .45, arco: .7, dur: 320, ruota: 6 }); ar.esplosione(d, 0xa8784a, 8, { velocita: 1.4 }); await ar.attendi(110); }
      ar.esplosione(d, 0xc8a87a, 40, { velocita: 2.5 }); ar.simboli(d, "😜", "#ffffff", { n: 2, dim: .4 }); ar.scossa = .45; },
    // ---- Samannaro ----
    "samannaro:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 90, ritorno: 120, ruota: .4, colore: 0x6a5a4a }); ar.simboli(d, "🦷", "#ffffff", { n: 2, dim: .3 }); ar.esplosione(d, 0x8a1a2a, 14, { velocita: 1.5 }); },
    "samannaro:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("luna", 1100); ar.simboli(p.clone().add(V(0, 2, 0)), "🌕", "#ffffff", { n: 1, dim: .8 }); await ar.teletrasporto(l, { colore: 0x4a4a5a, dietro: false }); },
    "samannaro:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a5a4a"); ar.schermo("luna", 2000); ar.luceScena(0x0a0a20, { intensita: .85, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 2.2, 0)), "🌕", "#ffffff", { n: 1, dim: 1 }); ar.simboli(a.clone().add(V(0, 1.6, 0)), "AUUUUU!", "#c8d0ff", { n: 1, dim: .6 }); ar.ondaTerra(a, 0x8a9aff, 6); await ar.attendi(500);
      await ar.scatto(l, { k: 1, andata: 90, ritorno: 120, ruota: .5, colore: 0x6a5a4a }); for (const r of [.5, 1.3, 2.1]) ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xff4a5a, rot: r, scala: 1.5 });
      ar.esplosione(d, 0x8a1a2a, 60, { velocita: 3 }); ar.simboli(d, "✖", "#ff4a5a", { n: 3, dim: .4 }); ar.scossa = .6; },
    // ---- Giulibilla ----
    "giulibilla:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, 1.1, 0)), d, { colore: 0xe8d8a8, simbolo: "📜", dim: .45, arco: .3, dur: 300, ruota: 4 }); ar.esplosione(d, 0xe8d8a8, 12, { velocita: 1.4 }); },
    "giulibilla:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("incanto", 900); ar.simboli(p.clone().add(V(0, 1.7, 0)), "🔮", "#ffffff", { n: 1, dim: .6 }); await ar.orbita(l, { colore: 0xb06aff, testo: "✦", n: 5, dur: 600, raggio: .8 }); ar.colonna(p, 0x4ad8ff, { alt: 2.2 }); ar.simboli(p, "⚡", "#ffd04a", { n: 3, dim: .35, su: 1.3 }); },
    "giulibilla:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b06aff"); ar.schermo("incanto", 1900); ar.luceScena(0x1a0a2a, { intensita: .7, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.8, 0)), "🔮", "#ffffff", { n: 1, dim: .9 }); ar.simboli(d.clone().add(V(0, 1.6, 0)), "👁", "#ffffff", { n: 1, dim: .9 }); await ar.attendi(450);
      await ar.raggio(a.clone().add(V(0, 1.3, 0)), d, { colore: 0xd8a8ff, spessore: .14, dur: 400 }); ar.esplosione(d, 0xb06aff, 55, { velocita: 2.8 }); ar.simboli(d, "⬇", "#b06aff", { n: 3, dim: .4 }); ar.scossa = .5; },
    // ---- Scazzadiego ----
    "scazzadiego:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.salto(l, { h: 1, dur: 350, giri: 1, colore: 0xe8443a }); ar.esplosione(d, 0xe8443a, 12, { velocita: 1.4 }); },
    "scazzadiego:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.6, 0)), "🎩", "#e8443a", { n: 1, dim: .6 }); await ar.teletrasporto(l, { colore: 0xe8443a }); },
    "scazzadiego:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e8443a"); ar.schermo("notte", 1700); const d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { await ar.salto(l, { h: 1.2 + k * .4, dur: 330, giri: 1, colore: 0xe8443a }); ar.simboli(d, "HIHI", "#ffe08a", { n: 1, dim: .35 }); }
      await ar.scatto(l, { k: 1, andata: 90, ritorno: 120, ruota: 1, colore: 0xe8443a }); ar.esplosione(d, 0xe8443a, 45, { velocita: 2.5 }); ar.scossa = .4; },
    // ---- Mauribau ----
    "mauribau:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l).add(V(0, 1.6, 0)), "BU!", "#ffe14a", { n: 1, dim: .5 }); await ar.scatto(l, { k: 1, andata: 120, ritorno: 160, ruota: .3, colore: 0x3a2a1a }); ar.esplosione(d, 0x3a2a1a, 14, { velocita: 1.5 }); },
    "mauribau:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("buio", 1000); ar.simboli(p.clone().add(V(-.2, 1.5, 0)), "●", "#ffe14a", { n: 1, dim: .3 }); ar.simboli(p.clone().add(V(.2, 1.5, 0)), "●", "#ffe14a", { n: 1, dim: .3 }); await ar.crescita(l, { scala: 1.25, dur: 550, colore: 0x3a2a1a }); ar.simboli(p, "⬆", "#ff6a4a", { n: 2, dim: .4 }); },
    "mauribau:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a4a2a"); ar.schermo("buio", 1800); ar.luceScena(0x050505, { intensita: .9, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(-.25, 1.6, 0)), "●", "#ffe14a", { n: 1, dim: .45 }); ar.simboli(d.clone().add(V(.25, 1.6, 0)), "●", "#ffe14a", { n: 1, dim: .45 }); await ar.attendi(500);
      ar.simboli(d.clone().add(V(0, 1.3, 0)), "BAAAU!", "#ffe14a", { n: 1, dim: .8 }); ar.schermo("bianco", 160); await ar.scatto(l, { k: 1, andata: 110, ritorno: 150, ruota: .4, colore: 0x3a2a1a });
      ar.ondaTerra(d, 0x3a2a1a, 8); ar.esplosione(d, 0x6a4a2a, 50, { velocita: 2.7 }); ar.scossa = .6; },
    // ---- Morgalessia ----
    "morgalessia:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.raggio(a.clone().add(V(0, 1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0x9fe8ff, spessore: .04, dur: 220 }); ar.lampo(0x9fe8ff, 3, d); ar.esplosione(d, 0x9fe8ff, 14, { velocita: 1.4 }); },
    "morgalessia:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("specchio", 1000); await ar.cloni(l, { n: 2, colore: 0x9fe8ff, dur: 500 }); ar.simboli(d, "⬇", "#9fe8ff", { n: 2, dim: .4 }); },
    "morgalessia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9fe8ff"); ar.schermo("specchio", 1900); ar.luceScena(0x0a2a3a, { intensita: .6, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) ar.simboli(d.clone().add(V((k - 2) * .5, 2.2 + (k % 2) * .3, 0)), "🏰", "#bfe6f5", { n: 1, dim: .5 }); await ar.attendi(400);
      for (let k = 0; k < 6; k++) { ar.raggio(a.clone().add(V((k - 2.5) * .15, 1.2, 0)), d.clone().add(V((k - 2.5) * .1, .5, 0)), { colore: 0x9fe8ff, spessore: .05, dur: 200 }); ar.esplosione(d, 0x9fe8ff, 8, { velocita: 1.4 }); await ar.attendi(110); }
      ar.esplosione(d, 0x9fe8ff, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Simanguana ----
    "simanguana:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.getto(a.clone().add(V(0, 1, 0)), d, { colore: 0x4fd8e8, dur: 320, densita: 4, apertura: .3 }); ar.esplosione(d, 0x4fd8e8, 12, { velocita: 1.4 }); },
    "simanguana:1": async (ar, l) => { const p = ar.pos(l); ar.pioggia(p, { colore: 0x7dffb0, n: 16, dur: 800, larg: .9 }); await ar.colonna(p, 0x7dffb0, { alt: 2.2 }); ar.simboli(p, "♥", "#7dffb0", { n: 3, dim: .35, su: 1.3 }); },
    "simanguana:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fd8e8"); ar.schermo("mare", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.7, 0)), "⛰", "#ffffff", { n: 1, dim: .8 }); ar.pioggia(d, { colore: 0x4fd8e8, n: 30, dur: 900, larg: 1.2 }); await ar.attendi(400);
      ar.colonna(d, 0x4fd8e8, { alt: 3, larg: 1 }); ar.ondaTerra(d, 0x4fd8e8, 8); ar.esplosione(d, 0x9fe8ff, 50, { velocita: 2.7 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .5; },
    // ================= Sogni e Incubi =================
    // ---- Lollucido ----
    "lollucido:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.simboli(a.clone().add(V(0, 1.5, 0)), "✨", "#ffffff", { n: 1, dim: .4 }); await ar.raggio(a.clone().add(V(0, 1.1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0xb8a8ff, spessore: .05, dur: 220 }); ar.esplosione(d, 0xb8a8ff, 14, { velocita: 1.5 }); },
    "lollucido:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("incanto", 1100); await ar.vortice(1 - l, { giri: 2, dur: 650, colore: 0x8a7aff }); ar.simboli(d, "⬇", "#b8a8ff", { n: 2, dim: .4 }); },
    "lollucido:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a7aff"); ar.schermo("spazio", 2100); ar.luceScena(0x1a1040, { intensita: .85, dur: 2100 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.salto(l, { h: 1.4, dur: 600, giri: 0, colore: 0x8a7aff }); ar.simboli(a.clone().add(V(0, 1.9, 0)), "👁", "#ffffff", { n: 1, dim: .8 });
      for (let k = 0; k < 6; k++) { ar.simboli(d.clone().add(V((k - 2.5) * .35, 2, 0)), ["⏰", "🌙", "⭐", "☁", "🔑", "🚪"][k], "#ffffff", { n: 1, dim: .45, verso: d, durata: 500 }); await ar.attendi(80); }
      await ar.attendi(400); ar.schermo("bianco", 200); ar.colonna(d, 0x8a7aff, { alt: 3, larg: 1.1 });
      ar.esplosione(d, 0xb8a8ff, 70, { velocita: 3.1 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .45 }); ar.scossa = .6; },
    // ---- Tizincubo (Ultra) ----
    "tizincubo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 110, ritorno: 150, ruota: .4, colore: 0x1a0a1a }); for (const r of [.5, 1.2]) ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xff2a2a, rot: r, scala: .9 }); ar.esplosione(d, 0x2a0a1a, 16, { velocita: 1.6 }); },
    "tizincubo:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("buio", 1100); ar.simboli(p.clone().add(V(0, 1.8, 0)), "3:00", "#ff3a3a", { n: 1, dim: .6 }); await ar.crescita(l, { scala: 1.3, dur: 600, colore: 0x2a0a1a }); ar.simboli(p, "⬆", "#ff3a3a", { n: 2, dim: .4 }); },
    "tizincubo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2a2a"); ar.schermo("buio", 2200); ar.luceScena(0x050005, { intensita: .95, dur: 2200 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(-.3, 1.7, 0)), "●", "#ff2a2a", { n: 1, dim: .5 }); ar.simboli(d.clone().add(V(.3, 1.7, 0)), "●", "#ff2a2a", { n: 1, dim: .5 }); await ar.attendi(600);
      await ar.crescita(l, { scala: 1.6, dur: 700, colore: 0x1a0a1a }); ar.simboli(a.clone().add(V(0, 2.3, 0)), "GRAAAH!", "#ff2a2a", { n: 1, dim: .8 }); ar.scossa = .5;
      await ar.teletrasporto(l, { colore: 0x1a0a1a }); for (const r of [.3, .9, 1.5, 2.1]) ar.fendente(d.clone().add(V(0, .7, 0)), { colore: 0xff2a2a, rot: r, scala: 1.9 });
      ar.lampo(0xff2a2a, 8, d); ar.ondaTerra(d, 0x2a0a1a, 11); ar.esplosione(d, 0x1a0a1a, 70, { velocita: 3.2 }); ar.esplosione(d, 0xff2a2a, 40, { velocita: 2.5 }); ar.scossa = .85; },
    // ---- Maurivolo ----
    "maurivolo:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.proiettile(a.clone().add(V(0, 1.5, 0)), d.clone().add(V(0, .4, 0)), { colore: 0xffe8a8, simbolo: "★", dim: .4, arco: .4, dur: 260, ruota: 8 }); ar.esplosione(d, 0xffe8a8, 14, { velocita: 1.6 }); },
    "maurivolo:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("spazio", 900); await ar.salto(l, { h: 2.4, dur: 500, giri: 0, colore: 0xffe8a8 }); ar.simboli(p.clone().add(V(0, 1.6, 0)), "☁", "#ffffff", { n: 3, dim: .4 }); await ar.teletrasporto(l, { colore: 0xd8d0ff, dietro: false }); },
    "maurivolo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffe8a8"); ar.schermo("spazio", 2000); ar.luceScena(0x0a0a2a, { intensita: .8, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.salto(l, { h: 2.6, dur: 600, giri: 1, colore: 0xffe8a8 });
      for (let k = 0; k < 7; k++) { ar.proiettile(d.clone().add(V((k - 3) * .4 + 1, 4, 0)), d.clone().add(V((k - 3) * .12, .3, 0)), { colore: 0xffd27a, simbolo: "☄", dim: .5, arco: 0, dur: 360 }); await ar.attendi(90); }
      await ar.attendi(300); ar.schermo("bianco", 200); ar.esplosione(d, 0xffd27a, 70, { velocita: 3.2 }); ar.esplosione(d, 0x8a7aff, 30, { velocita: 2.3 }); ar.ondaTerra(d, 0xffd27a, 9); ar.scossa = .65; },
    // ---- Ludosveglia ----
    "ludosveglia:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 110, ritorno: 150, ruota: .5, colore: 0xd8a84a }); ar.simboli(d, "🔔", "#ffffff", { n: 1, dim: .45 }); ar.ondaTerra(d, 0xd8a84a, 3); ar.esplosione(d, 0xd8a84a, 14, { velocita: 1.5 }); },
    "ludosveglia:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.8, 0)), "DRIIIN!", "#ffe14a", { n: 1, dim: .6 }); for (let k = 0; k < 3; k++) { ar.ondaTerra(p, 0xffe14a, 3 + k * 2); await ar.attendi(150); } ar.colonna(p, 0xffe14a, { alt: 2.2 }); ar.simboli(p, "⬆", "#ffe14a", { n: 3, dim: .35, su: 1.3 }); },
    "ludosveglia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8a84a"); ar.schermo("allarme", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.9, 0)), "⏰", "#ffffff", { n: 1, dim: 1 }); for (let k = 0; k < 4; k++) { ar.simboli(a.clone().add(V((k - 1.5) * .4, 1.3, 0)), "DRIIIN", "#ffe14a", { n: 1, dim: .35 }); ar.scossa = .2 + k * .1; await ar.attendi(160); }
      await ar.scatto(l, { k: 1, andata: 110, ritorno: 150, ruota: 1, colore: 0xd8a84a }); ar.simboli(d.clone().add(V(0, 1.4, 0)), "SONO LE 7!", "#ffffff", { n: 1, dim: .6 });
      ar.ondaTerra(d, 0xd8a84a, 10); ar.esplosione(d, 0xffe14a, 60, { velocita: 3 }); ar.scossa = .65; },
    // ---- Cuscinrita ----
    "cuscinrita:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, 1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0xf4eeff, simbolo: "▭", dim: .6, arco: .4, dur: 300, ruota: 4 }); ar.simboli(d, "🪶", "#ffffff", { n: 4, dim: .3 }); ar.esplosione(d, 0xf4eeff, 12, { velocita: 1.3 }); },
    "cuscinrita:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.7, 0)), "🏰", "#ffffff", { n: 1, dim: .7 }); await ar.orbita(l, { colore: 0xf4eeff, testo: "▭", n: 6, dur: 700, raggio: .9 }); ar.colonna(p, 0xd8d0ff, { alt: 2.4, larg: 1 }); ar.simboli(p, "🛡", "#ffffff", { n: 1, dim: .5 }); },
    "cuscinrita:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8d0ff"); ar.schermo("festa", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 7; k++) { ar.proiettile(a.clone().add(V((k - 3) * .15, 1.2, 0)), d.clone().add(V((k - 3) * .12, .5, 0)), { colore: 0xf4eeff, simbolo: "▭", dim: .6, arco: .6, dur: 300, ruota: 5 }); await ar.attendi(80); }
      await ar.attendi(200); ar.pioggia(d, { colore: 0xffffff, testo: "🪶", n: 20, dur: 900, larg: 1.4 }); ar.esplosione(d, 0xf4eeff, 50, { velocita: 2.6 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .5; },
    // ---- Senèfebbre ----
    "senefebbre:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.getto(a.clone().add(V(0, 1, 0)), d, { colore: 0xff7a2a, dur: 320, densita: 4, apertura: .3 }); ar.esplosione(d, 0xff7a2a, 14, { velocita: 1.5 }); ar.simboli(d, "🔥", "#ff7a2a", { n: 2, dim: .3 }); },
    "senefebbre:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("ubriaco", 1100); await ar.orbita(1 - l, { colore: 0xff7a2a, testo: "🌡", n: 3, dur: 700, raggio: .8 }); ar.esplosione(d, 0xb06aff, 20, { velocita: 1.6 }); ar.simboli(d, "🔥", "#ff7a2a", { n: 3, dim: .3 }); },
    "senefebbre:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7a2a"); ar.schermo("calore", 2000); ar.luceScena(0x5a1a2a, { intensita: .8, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.8, 0)), "🌡", "#ffffff", { n: 1, dim: .8 }); ar.simboli(a.clone().add(V(0, 2.3, 0)), "40°", "#ff4a1a", { n: 1, dim: .6 }); await ar.vortice(l, { giri: 3, dur: 700, colore: 0xff7a2a });
      await ar.getto(a.clone().add(V(0, 1.1, 0)), d, { colore: 0xff4a1a, dur: 600, densita: 10, apertura: .6 }); ar.colonna(d, 0xb06aff, { alt: 2.6, larg: 1 });
      ar.esplosione(d, 0xff7a2a, 70, { velocita: 3.2 }); ar.esplosione(d, 0xb06aff, 30, { velocita: 2.3 }); ar.scossa = .65; },
    // ---- Pipsonnambulo ----
    "pipsonnambulo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 220, ritorno: 260, ruota: 0, colore: 0x8aa8e8 }); ar.simboli(d, "💤", "#d8d0ff", { n: 2, dim: .35 }); ar.ondaTerra(d, 0x8aa8e8, 3); ar.esplosione(d, 0x8aa8e8, 12, { velocita: 1.3 }); },
    "pipsonnambulo:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 200, ritorno: 240, ruota: 0, colore: 0x8aa8e8 }); ar.simboli(d, "⬇", "#8aa8e8", { n: 2, dim: .4 }); ar.simboli(ar.pos(l).add(V(0, 1.6, 0)), "Zzz", "#d8d0ff", { n: 1, dim: .45 }); },
    "pipsonnambulo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8aa8e8"); ar.schermo("luna", 1900); ar.luceScena(0x0a1030, { intensita: .7, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.8, 0)), "Zzz…", "#d8d0ff", { n: 1, dim: .7 });
      for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .6 + k * .2, andata: 260, ritorno: 120, ruota: 0, colore: 0x8aa8e8 }); ar.ondaTerra(d, 0x8aa8e8, 3 + k * 3); }
      ar.esplosione(d, 0x8aa8e8, 60, { velocita: 2.9 }); ar.esplosione(d, 0xd8d0ff, 25, { velocita: 2.1 }); ar.scossa = .7; },
    // ---- Dentalice ----
    "dentalice:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 80, ritorno: 110, ruota: .3, colore: 0xf4eeff }); ar.simboli(d, "🦷", "#ffffff", { n: 1, dim: .35, verso: ar.pos(l) }); ar.esplosione(d, 0xf4eeff, 10, { velocita: 1.3 }); },
    "dentalice:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.orbita(1 - l, { colore: 0xffd8f0, testo: "✨", n: 6, dur: 650, raggio: .8 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "dentalice:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd8f0"); ar.schermo("incanto", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.teletrasporto(l, { colore: 0xffd8f0 }); for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .95, andata: 50, ritorno: 40, ruota: k % 2 ? 1 : -1, colore: 0xffd8f0 }); ar.esplosione(d, 0xffd8f0, 10, { velocita: 1.4 }); }
      ar.simboli(d, "🦷", "#ffffff", { n: 5, dim: .3, verso: a, durata: 700 }); ar.simboli(d, "🪙", "#f2c14e", { n: 4, dim: .3, verso: a, durata: 700 }); ar.esplosione(d, 0xffd8f0, 45, { velocita: 2.5 }); ar.scossa = .45; },
    // ---- Aurassurda ----
    "aurassurda:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, 1.2, 0)), d.clone().add(V(0, .5, 0)), { colore: 0x4ad8ff, simbolo: "🐟", dim: .5, arco: .6, dur: 320, ruota: 3 }); ar.esplosione(d, 0x4ad8ff, 14, { velocita: 1.5 }); },
    "aurassurda:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("ubriaco", 1100); ar.simboli(d.clone().add(V(0, 1.7, 0)), "?!", "#ffffff", { n: 1, dim: .6 }); await ar.orbita(1 - l, { colore: 0xffb8f0, testo: "🌀", n: 4, dur: 700, raggio: .8 }); ar.simboli(d, "⬇", "#b06aff", { n: 2, dim: .35 }); },
    "aurassurda:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffb8f0"); ar.schermo("festa", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      const og = ["🐟", "🚂", "🎩", "🦒", "☂", "🍉"];
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((Math.random() - .5) * 1.4, 1.6 + Math.random() * .6, 0)), d.clone().add(V((k - 2.5) * .12, .5, 0)), { colore: 0xffb8f0, simbolo: og[k], dim: .5, arco: .8, dur: 340, ruota: 4 }); ar.esplosione(d, [0x4ad8ff, 0xffb8f0, 0xffe14a][k % 3], 8, { velocita: 1.4 }); await ar.attendi(110); }
      ar.esplosione(d, 0xffb8f0, 40, { velocita: 2.5 }); ar.scossa = .45; },
    // ---- Diegombra ----
    "diegombra:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.teletrasporto(l, { colore: 0x1a1a2a }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0x8a7aff, scala: .8 }); ar.esplosione(d, 0x2a2a4a, 14, { velocita: 1.5 }); },
    "diegombra:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("buio", 1000); ar.esplosione(p, 0x1a1a2a, 30, { velocita: 1 }); await ar.teletrasporto(l, { colore: 0x1a1a2a, dietro: false }); },
    "diegombra:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4a4a8a"); ar.schermo("buio", 1900); ar.luceScena(0x05050f, { intensita: .9, dur: 1900 }); const d = ar.pos(1 - l);
      await ar.cloni(l, { n: 3, colore: 0x1a1a2a, dur: 500 }); await ar.teletrasporto(l, { colore: 0x1a1a2a }); ar.simboli(d.clone().add(V(0, 1.6, 0)), "PRESO!", "#ff4a5a", { n: 1, dim: .6 });
      ar.fendente(d.clone().add(V(0, .7, 0)), { colore: 0x8a7aff, rot: .8, scala: 1.8 }); ar.lampo(0x8a7aff, 6, d); ar.esplosione(d, 0x2a2a4a, 60, { velocita: 3 }); ar.simboli(d, "✖", "#ff4a5a", { n: 3, dim: .4 }); ar.scossa = .6; },
    // ---- Giulabirinto ----
    "giulabirinto:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, 1.1, 0)), d, { colore: 0xa85a34, simbolo: "🚪", dim: .45, arco: .3, dur: 300, ruota: 3 }); ar.esplosione(d, 0xa85a34, 12, { velocita: 1.4 }); },
    "giulabirinto:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.7, 0)), "🗝", "#ffffff", { n: 1, dim: .6 }); await ar.orbita(l, { colore: 0xa85a34, testo: "🚪", n: 4, dur: 650, raggio: .9 }); ar.colonna(p, 0x4ad8ff, { alt: 2.2 }); ar.simboli(p, "⚡", "#ffd04a", { n: 3, dim: .35, su: 1.3 }); },
    "giulabirinto:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#a85a34"); ar.schermo("specchio", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.simboli(d.clone().add(V((k - 2.5) * .35, 1.2 + (k % 2) * .4, 0)), "🚪", "#ffffff", { n: 1, dim: .5 }); await ar.attendi(90); }
      await ar.vortice(1 - l, { giri: 3, dur: 700, colore: 0xa85a34 }); ar.simboli(d.clone().add(V(0, 1.5, 0)), "NESSUNA USCITA", "#ffe08a", { n: 1, dim: .45 });
      ar.esplosione(d, 0xa85a34, 50, { velocita: 2.7 }); ar.simboli(d, "⬇", "#b06aff", { n: 3, dim: .4 }); ar.scossa = .5; },
    // ---- Vikyvuoto ----
    "vikyvuoto:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.salto(l, { h: .9, dur: 320, giri: 0, colore: 0xb8a8ff }); ar.esplosione(d, 0xb8a8ff, 12, { velocita: 1.4 }); },
    "vikyvuoto:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("spazio", 900); await ar.salto(l, { h: 2.2, dur: 600, giri: 2, colore: 0xb8a8ff }); await ar.teletrasporto(l, { colore: 0xb8a8ff }); },
    "vikyvuoto:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b8a8ff"); ar.schermo("spazio", 1800); const d = ar.pos(1 - l);
      await ar.salto(l, { h: 2.6, dur: 700, giri: 2, colore: 0xb8a8ff }); ar.simboli(d.clone().add(V(0, 2.5, 0)), "⬇", "#ffffff", { n: 3, dim: .5, verso: d, durata: 400 }); await ar.attendi(350);
      ar.ondaTerra(d, 0xb8a8ff, 8); ar.esplosione(d, 0xb8a8ff, 45, { velocita: 2.5 }); ar.scossa = .45; },
    // ---- Esamuele ----
    "esamuele:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, 1.1, 0)), d, { colore: 0xf4f0e4, simbolo: "📄", dim: .45, arco: .3, dur: 280, ruota: 5 }); ar.simboli(d, "?", "#ffffff", { n: 2, dim: .35 }); ar.esplosione(d, 0xf4f0e4, 12, { velocita: 1.4 }); },
    "esamuele:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.7, 0)), "📚", "#ffffff", { n: 1, dim: .6 }); await ar.colonna(p, 0xff6a4a, { alt: 2.2 }); ar.simboli(p, "⬆", "#ff6a4a", { n: 2, dim: .4 }); },
    "esamuele:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d02a2a"); ar.schermo("rosso", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.proiettile(a.clone().add(V((k - 2) * .2, 1.4, 0)), d.clone().add(V((k - 2) * .1, .5, 0)), { colore: 0x8a4a2a, simbolo: "📚", dim: .5, arco: .6, dur: 300, ruota: 4 }); await ar.attendi(90); }
      await ar.attendi(200); ar.simboli(d.clone().add(V(0, 1.6, 0)), "2", "#ff2a2a", { n: 1, dim: 1.2 }); ar.simboli(d.clone().add(V(0, 1.1, 0)), "BOCCIATO!", "#ff2a2a", { n: 1, dim: .5 });
      ar.ondaTerra(d, 0xd02a2a, 8); ar.esplosione(d, 0xf4f0e4, 50, { velocita: 2.7 }); ar.scossa = .55; },
    // ---- Déjàlessia ----
    "dejalessia:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); for (let k = 0; k < 2; k++) { ar.raggio(a.clone().add(V(0, 1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0xb06aff, spessore: .04, dur: 180 }); await ar.attendi(120); } ar.esplosione(d, 0xb06aff, 14, { velocita: 1.4 }); },
    "dejalessia:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("specchio", 1000); await ar.cloni(l, { n: 3, colore: 0xb06aff, dur: 500 }); ar.simboli(d, "⬇", "#b06aff", { n: 2, dim: .4 }); },
    "dejalessia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b06aff"); ar.schermo("specchio", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.8, 0)), "DÉJÀ VU", "#d8b8ff", { n: 1, dim: .5 }); await ar.cloni(l, { n: 4, colore: 0xb06aff, dur: 450 });
      for (let k = 0; k < 6; k++) { ar.raggio(a.clone().add(V(0, 1.1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0xb06aff, spessore: .06, dur: 160 }); ar.esplosione(d, 0xb06aff, 8, { velocita: 1.4 }); await ar.attendi(120); }
      ar.esplosione(d, 0xd8b8ff, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Simoninna ----
    "simoninna:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, 1, 0)), d.clone().add(V(0, .4, 0)), { colore: 0xffffff, simbolo: "🐑", dim: .5, arco: .7, dur: 340 }); ar.esplosione(d, 0xffffff, 12, { velocita: 1.3 }); },
    "simoninna:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.6, 0)), "♪", "#d8d0ff", { n: 4, dim: .35, su: 1.3 }); await ar.colonna(p, 0x7dffb0, { alt: 2.2 }); ar.simboli(p, "♥", "#7dffb0", { n: 3, dim: .35, su: 1.3 }); },
    "simoninna:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8aa8e8"); ar.schermo("luna", 1800); ar.luceScena(0x0a1030, { intensita: .6, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.proiettile(a.clone().add(V(-.5, .8, 0)), d.clone().add(V((k - 2) * .15, .4, 0)), { colore: 0xffffff, simbolo: "🐑", dim: .5, arco: .9, dur: 380 }); ar.simboli(a.clone().add(V(0, 1.6, 0)), String(k + 1), "#ffffff", { n: 1, dim: .4 }); await ar.attendi(150); }
      await ar.attendi(250); ar.simboli(d.clone().add(V(0, 1.5, 0)), "Zzz", "#d8d0ff", { n: 1, dim: .7 }); ar.esplosione(d, 0xffffff, 45, { velocita: 2.5 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .45; },
    // ================= Mitologia Norrena =================
    // ---- Odiego (Ultra) ----
    "odiego:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.proiettile(a.clone().add(V(0, 1.2, 0)), d.clone().add(V(0, .5, 0)), { colore: 0xd8e8ff, simbolo: "➶", dim: .6, arco: .15, dur: 240 }); ar.lampo(0x8fb8d8, 4, d); ar.esplosione(d, 0x8fb8d8, 14, { velocita: 1.5 }); },
    "odiego:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("incanto", 1100); ar.simboli(ar.pos(l).add(V(0, 1.8, 0)), "👁", "#ffffff", { n: 1, dim: .7 }); await ar.orbita(1 - l, { colore: 0x1a1a1a, testo: "🐦", n: 2, dur: 700, raggio: .9 }); ar.simboli(d, "⬇", "#8fb8d8", { n: 2, dim: .4 }); },
    "odiego:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8fb8d8"); ar.schermo("tempesta", 2200); ar.luceScena(0x0a1a2a, { intensita: .85, dur: 2200 }); const a = ar.pos(l), d = ar.pos(1 - l);
      const rune = ["✶", "✷", "✦", "✸", "✹", "✧"]; for (let k = 0; k < 6; k++) { ar.simboli(a.clone().add(V((k - 2.5) * .3, 1.6 + (k % 2) * .3, 0)), rune[k], "#4ad8ff", { n: 1, dim: .5, su: .4 }); await ar.attendi(80); }
      await ar.attendi(300); for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .3, 1.7, 0)), d.clone().add(V((k - 2.5) * .1, .5, 0)), { colore: 0x4ad8ff, simbolo: rune[k], dim: .5, arco: .3, dur: 300 }); await ar.attendi(70); }
      await ar.attendi(250); await ar.fulmine(d.clone().add(V(0, 4, 0)), d, { colore: 0x9fd8ff, volte: 3 }); ar.colonna(d, 0x8fb8d8, { alt: 3.2, larg: 1.2 }); ar.schermo("bianco", 200);
      ar.esplosione(d, 0x8fb8d8, 80, { velocita: 3.3 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .45 }); ar.scossa = .7; },
    // ---- Thorsenè ----
    "thorsene:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 120, ritorno: 160, ruota: .5, colore: 0x9fd8ff }); ar.lampo(0x9fd8ff, 5, d); ar.ondaTerra(d, 0x9fd8ff, 3); ar.esplosione(d, 0x9fd8ff, 16, { velocita: 1.6 }); },
    "thorsene:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("tempesta", 1000); await ar.fulmine(p.clone().add(V(0, 4, 0)), p, { colore: 0x9fd8ff, volte: 2 }); ar.colonna(p, 0x9fd8ff, { alt: 2.6 }); ar.simboli(p, "⬆", "#9fd8ff", { n: 2, dim: .4 }); },
    "thorsene:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9fd8ff"); ar.schermo("tempesta", 2100); ar.luceScena(0x0a1020, { intensita: .9, dur: 2100 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 2, 0)), "🔨", "#ffffff", { n: 1, dim: 1 }); for (let k = 0; k < 3; k++) { ar.fulmine(a.clone().add(V((k - 1) * .5, 4, 0)), a.clone().add(V(0, 1.6, 0)), { colore: 0x9fd8ff, volte: 1 }); await ar.attendi(150); }
      await ar.salto(l, { h: 2.2, dur: 600, giri: 1, colore: 0x9fd8ff }); await ar.fulmine(d.clone().add(V(0, 4, 0)), d, { colore: 0xffffff, volte: 4, spessore: 1.6 }); ar.schermo("bianco", 220);
      ar.ondaTerra(d, 0x9fd8ff, 12); ar.esplosione(d, 0x9fd8ff, 80, { velocita: 3.4 }); ar.esplosione(d, 0xffffff, 30, { velocita: 2.4 }); ar.scossa = .85; },
    // ---- Heimpips ----
    "heimpips:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.raggio(a.clone().add(V(0, 1.1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0xffe14a, spessore: .03, dur: 180 }); ar.esplosione(d, 0xffe14a, 14, { velocita: 1.6 }); },
    "heimpips:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("spazio", 900); ar.colonna(p, 0x4ad86a, { alt: 2.6, larg: .4 }); ar.colonna(p, 0xff4a4a, { alt: 2.2, larg: .6 }); await ar.teletrasporto(l, { colore: 0xffe14a, dietro: false }); },
    "heimpips:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffe14a"); ar.schermo("mira", 2000); ar.luceScena(0x10101a, { intensita: .7, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.8, 0)), "📯", "#ffffff", { n: 1, dim: .8 }); ar.ondaTerra(a, 0xffe14a, 6); await ar.attendi(400);
      const colori = [0xff4a4a, 0xff9a3a, 0xffe14a, 0x4ad86a, 0x4a8aff, 0x9a4aff];
      for (let k = 0; k < 6; k++) { ar.raggio(a.clone().add(V(0, 1.1, 0)), d.clone().add(V((k - 2.5) * .08, .5, 0)), { colore: colori[k], spessore: .05, dur: 200 }); ar.esplosione(d, colori[k], 8, { velocita: 1.5 }); await ar.attendi(110); }
      ar.schermo("bianco", 200); ar.esplosione(d, 0xffe14a, 70, { velocita: 3.2 }); ar.ondaTerra(d, 0xffe14a, 9); ar.scossa = .65; },
    // ---- Valchirita ----
    "valchirita:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 100, ritorno: 140, ruota: .3, colore: 0xd8e0e8 }); ar.simboli(d, "🪽", "#ffffff", { n: 2, dim: .3 }); ar.esplosione(d, 0xd8e0e8, 14, { velocita: 1.5 }); },
    "valchirita:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.8, 0)), "⚔", "#ffffff", { n: 1, dim: .6 }); await ar.orbita(l, { colore: 0xd8e0e8, testo: "🪽", n: 4, dur: 700, raggio: .9 }); ar.colonna(p, 0xffe08a, { alt: 2.4 }); ar.simboli(p, "⬆", "#ffe08a", { n: 3, dim: .35, su: 1.3 }); },
    "valchirita:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8e0e8"); ar.schermo("oro", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.salto(l, { h: 2.4, dur: 600, giri: 0, colore: 0xd8e0e8 }); for (let k = 0; k < 3; k++) ar.proiettile(a.clone().add(V((k - 1) * .5, 2.4, 0)), d.clone().add(V((k - 1) * .2, .5, 0)), { colore: 0xd8e0e8, simbolo: "🪽", dim: .6, arco: .3, dur: 380 });
      await ar.attendi(380); await ar.scatto(l, { k: 1, andata: 110, ritorno: 150, ruota: .4, colore: 0xffe08a }); ar.esplosione(d, 0xffe08a, 60, { velocita: 3 }); ar.ondaTerra(d, 0xd8e0e8, 9); ar.scossa = .6; },
    // ---- Baldovico ----
    "baldovico:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.raggio(a.clone().add(V(0, 1.1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0xfff2c8, spessore: .05, dur: 220 }); ar.esplosione(d, 0xfff2c8, 14, { velocita: 1.4 }); },
    "baldovico:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("sole", 900); await ar.colonna(p, 0xfff2c8, { alt: 2.8, larg: 1.1 }); ar.simboli(p, "🛡", "#ffffff", { n: 1, dim: .5 }); ar.simboli(p.clone().add(V(0, 1.6, 0)), "✨", "#ffffff", { n: 3, dim: .3 }); },
    "baldovico:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#fff2c8"); ar.schermo("sole", 1900); ar.luceScena(0x4a3a10, { intensita: .7, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.colonna(a, 0xfff2c8, { alt: 3, larg: 1.2 }); await ar.attendi(400); await ar.raggio(a.clone().add(V(0, 1.2, 0)), d, { colore: 0xffe8a8, spessore: .2, dur: 450 }); ar.schermo("bianco", 240);
      ar.ondaTerra(d, 0xfff2c8, 9); ar.esplosione(d, 0xffe8a8, 65, { velocita: 3 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .55; },
    // ---- Surtalice ----
    "surtalice:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 100, ritorno: 140, ruota: .4, colore: 0xff6a1a }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xff6a1a }); ar.esplosione(d, 0xff6a1a, 16, { velocita: 1.6 }); ar.simboli(d, "🔥", "#ff7a2a", { n: 2, dim: .3 }); },
    "surtalice:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.getto(a.clone().add(V(0, 1, 0)), d, { colore: 0xff4a1a, dur: 450, densita: 6, apertura: .4 }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xffb84a, scala: 1.2 }); ar.simboli(d, "🔥", "#ff7a2a", { n: 3, dim: .3 }); },
    "surtalice:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6a1a"); ar.schermo("inferno", 2100); ar.luceScena(0x6a1a00, { intensita: .9, dur: 2100 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.crescita(l, { scala: 1.4, dur: 600, colore: 0xff4a1a }); ar.simboli(a.clone().add(V(0, 2.2, 0)), "🗡", "#ffb84a", { n: 1, dim: 1.1 });
      for (let k = 0; k < 4; k++) { ar.fendente(d.clone().add(V(0, .7, 0)), { colore: k % 2 ? 0xff4a1a : 0xffd27a, rot: k * .8, scala: 1.8 }); await ar.attendi(130); }
      ar.colonna(d, 0xff4a1a, { alt: 3.4, larg: 1.3 }); ar.esplosione(d, 0xff6a1a, 80, { velocita: 3.4 }); ar.esplosione(d, 0x3a1a0a, 30, { velocita: 2.2 }); ar.scossa = .75; },
    // ---- Samuymir ----
    "samuymir:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 150, ritorno: 200, ruota: .3, colore: 0xbfe6f8 }); ar.ondaTerra(d, 0xbfe6f8, 3); ar.esplosione(d, 0xbfe6f8, 16, { velocita: 1.5 }); },
    "samuymir:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("gelo", 1000); ar.pioggia(d, { colore: 0xffffff, testo: "❄", n: 16, dur: 800, larg: 1.2 }); await ar.attendi(400); ar.simboli(d, "⬇", "#bfe6f8", { n: 2, dim: .4 }); },
    "samuymir:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#bfe6f8"); ar.schermo("gelo", 2000); ar.luceScena(0x0a2a3a, { intensita: .7, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.crescita(l, { scala: 1.5, dur: 650, colore: 0xbfe6f8 }); ar.pioggia(d, { colore: 0xffffff, testo: "❄", n: 30, dur: 1100, larg: 2 }); await ar.attendi(400);
      ar.simboli(d.clone().add(V(0, 2.6, 0)), "🏔", "#ffffff", { n: 1, dim: 1.3, verso: d, durata: 420 }); await ar.attendi(400);
      ar.ondaTerra(d, 0xbfe6f8, 12); ar.esplosione(d, 0xffffff, 65, { velocita: 3 }); ar.esplosione(d, 0x6aa8d8, 30, { velocita: 2.2 }); ar.scossa = .8; },
    // ---- Lokiessia ----
    "lokiessia:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.teletrasporto(l, { colore: 0x3ad86a }); ar.simboli(d, "✨", "#3ad86a", { n: 2, dim: .3, verso: ar.pos(l) }); ar.esplosione(d, 0x3ad86a, 12, { velocita: 1.4 }); },
    "lokiessia:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.cloni(l, { n: 2, colore: 0x3ad86a, dur: 500 }); ar.simboli(d, "🐍", "#3ad86a", { n: 2, dim: .35 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "lokiessia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3ad86a"); ar.schermo("verde", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.cloni(l, { n: 4, colore: 0x3ad86a, dur: 500 }); ar.simboli(a.clone().add(V(0, 1.8, 0)), "😏", "#ffffff", { n: 1, dim: .7 });
      for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .95, andata: 50, ritorno: 40, ruota: k % 2 ? 1 : -1, colore: 0x3ad86a }); ar.esplosione(d, 0x3ad86a, 10, { velocita: 1.4 }); }
      ar.simboli(d, "🐍", "#3ad86a", { n: 4, dim: .35 }); ar.simboli(d, "✨", "#ffd04a", { n: 5, dim: .3, verso: a, durata: 700 }); ar.esplosione(d, 0x3ad86a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Vikytosk ----
    "vikytosk:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 70, ritorno: 90, ruota: .9, colore: 0xc8743a }); ar.simboli(d, "🐿", "#ffffff", { n: 1, dim: .4 }); ar.esplosione(d, 0xc8743a, 12, { velocita: 1.4 }); },
    "vikytosk:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.simboli(a.clone().add(V(0, 1.6, 0)), "BLA BLA", "#ffe08a", { n: 1, dim: .45 }); await ar.getto(a.clone().add(V(0, 1.1, 0)), d, { colore: 0xffe08a, dur: 350, densita: 4 }); ar.simboli(d, "⬇", "#b06aff", { n: 2, dim: .35 }); },
    "vikytosk:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8743a"); ar.schermo("velocita", 1800); const d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { await ar.scatto(l, { k: .97, andata: 45, ritorno: 35, ruota: k % 2 ? 1.2 : -1.2, colore: 0xc8743a }); ar.esplosione(d, 0xc8743a, 8, { velocita: 1.4 }); }
      ar.simboli(d, "🌰", "#ffffff", { n: 6, dim: .3 }); ar.esplosione(d, 0xc8743a, 40, { velocita: 2.5 }); ar.scossa = .45; },
    // ---- Aurofenrir ----
    "aurofenrir:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 90, ritorno: 120, ruota: .4, colore: 0x8a9aa8 }); ar.simboli(d, "🦷", "#ffffff", { n: 2, dim: .3 }); ar.esplosione(d, 0x8a9aa8, 14, { velocita: 1.5 }); },
    "aurofenrir:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("gelo", 1000); ar.simboli(p.clone().add(V(0, 1.6, 0)), "AUUU!", "#bfe6f8", { n: 1, dim: .5 }); ar.esplosione(p, 0xffffff, 30, { velocita: 1 }); await ar.teletrasporto(l, { colore: 0xbfe6f8, dietro: false }); },
    "aurofenrir:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a9aa8"); ar.schermo("gelo", 2000); ar.luceScena(0x0a1020, { intensita: .85, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.8, 0)), "⛓", "#a8b0b8", { n: 1, dim: .9 }); await ar.attendi(300); ar.simboli(a.clone().add(V(0, 1.8, 0)), "💥", "#ffffff", { n: 1, dim: .9 }); ar.esplosione(a.clone().add(V(0, 1.4, 0)), 0xa8b0b8, 20, { velocita: 2 });
      await ar.scatto(l, { k: 1, andata: 90, ritorno: 120, ruota: .5, colore: 0x8a9aa8 }); for (const r of [.5, 1.3, 2.1]) ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xffd84a, rot: r, scala: 1.6 });
      ar.esplosione(d, 0x8a9aa8, 60, { velocita: 3 }); ar.simboli(d, "✖", "#ff4a5a", { n: 3, dim: .4 }); ar.scossa = .65; },
    // ---- Giulinorna ----
    "giulinorna:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.linea(a.clone().add(V(0, 1.1, 0)), d.clone().add(V(0, .5, 0)), 0xffd27a, { dur: 280, spessore: .03, onde: 2 }); ar.esplosione(d, 0xffd27a, 12, { velocita: 1.4 }); },
    "giulinorna:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("oro", 900); await ar.orbita(l, { colore: 0xffd27a, testo: "🧵", n: 4, dur: 650, raggio: .8 }); ar.colonna(p, 0x4ad8ff, { alt: 2.2 }); ar.simboli(p, "⚡", "#ffd04a", { n: 3, dim: .35, su: 1.3 }); },
    "giulinorna:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd27a"); ar.schermo("oro", 1900); ar.luceScena(0x2a1a0a, { intensita: .6, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.linea(a.clone().add(V((k - 2) * .2, 1.2, 0)), d.clone().add(V((k - 2) * .1, .5, 0)), 0xffd27a, { dur: 400, spessore: .03, onde: 3 }); await ar.attendi(90); }
      await ar.attendi(350); ar.simboli(d.clone().add(V(0, 1.5, 0)), "✂", "#ffffff", { n: 1, dim: .8 }); await ar.attendi(250);
      ar.esplosione(d, 0xffd27a, 55, { velocita: 2.8 }); ar.simboli(d, "⬇", "#b06aff", { n: 3, dim: .4 }); ar.scossa = .5; },
    // ---- Simunin ----
    "simunin:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 80, ritorno: 110, ruota: .6, colore: 0x1a1a1a }); ar.simboli(d, "🪶", "#2a2a2a", { n: 3, dim: .3 }); ar.esplosione(d, 0x3a3a4a, 12, { velocita: 1.4 }); },
    "simunin:1": async (ar, l) => { await ar.salto(l, { h: 2.2, dur: 500, giri: 1, colore: 0x1a1a1a }); await ar.teletrasporto(l, { colore: 0x1a1a1a }); },
    "simunin:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3a3a4a"); ar.schermo("notte", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((Math.random() - .5) * 1.2, 1.8 + Math.random() * .5, 0)), d.clone().add(V((k - 2.5) * .1, .5, 0)), { colore: 0x1a1a1a, simbolo: "🐦", dim: .5, arco: .4, dur: 320 }); await ar.attendi(90); }
      ar.simboli(d, "🪶", "#2a2a2a", { n: 6, dim: .3 }); ar.esplosione(d, 0x3a3a4a, 40, { velocita: 2.5 }); ar.scossa = .4; },
    // ---- Lolloberserk ----
    "lolloberserk:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 120, ritorno: 160, ruota: .6, colore: 0x8a5a3a }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xd8e0e8, scala: 1.1 }); ar.esplosione(d, 0x8a1a1a, 14, { velocita: 1.5 }); },
    "lolloberserk:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("rosso", 900); ar.simboli(p.clone().add(V(0, 1.8, 0)), "RAAAH!", "#ff4a4a", { n: 1, dim: .6 }); await ar.vortice(l, { giri: 3, dur: 600, colore: 0x8a1a1a }); ar.colonna(p, 0xff4a4a, { alt: 2.2 }); ar.simboli(p, "⬆", "#ff4a4a", { n: 2, dim: .4 }); },
    "lolloberserk:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a1a1a"); ar.schermo("rosso", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.9, 0)), "PER IL VALHALLA!", "#ff6a4a", { n: 1, dim: .5 }); ar.ondaTerra(a, 0x8a1a1a, 5); await ar.attendi(350);
      await ar.scatto(l, { k: 1, andata: 110, ritorno: 150, ruota: .8, colore: 0x8a5a3a }); for (const r of [.4, 1.6]) ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xd8e0e8, rot: r, scala: 1.6 });
      ar.ondaTerra(d, 0x8a1a1a, 8); ar.esplosione(d, 0x8a1a1a, 55, { velocita: 2.8 }); ar.scossa = .6; },
    // ---- Tizirune ----
    "tizirune:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, 1.1, 0)), d.clone().add(V(0, .4, 0)), { colore: 0x7a8a96, simbolo: "✶", dim: .5, arco: .4, dur: 300, ruota: 4 }); ar.esplosione(d, 0x4ad8ff, 12, { velocita: 1.4 }); },
    "tizirune:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("gelo", 900); await ar.orbita(1 - l, { colore: 0x4ad8ff, testo: "✷", n: 4, dur: 650, raggio: .8 }); ar.simboli(d, "⬇", "#4ad8ff", { n: 2, dim: .4 }); },
    "tizirune:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4ad8ff"); ar.schermo("gelo", 1900); ar.luceScena(0x0a1a2a, { intensita: .7, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      const rune = ["✶", "✷", "✦", "✸", "✹", "✧"]; for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .2, 1.5, 0)), d.clone().add(V((k - 2.5) * .1, .5, 0)), { colore: 0x4ad8ff, simbolo: rune[k], dim: .5, arco: .5, dur: 300, ruota: 3 }); ar.esplosione(d, 0x4ad8ff, 8, { velocita: 1.4 }); await ar.attendi(110); }
      ar.esplosione(d, 0x4ad8ff, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Mauridunn ----
    "mauridunn:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, 1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0xf2c14e, simbolo: "🍎", dim: .45, arco: .5, dur: 300, ruota: 6 }); ar.esplosione(d, 0xf2c14e, 12, { velocita: 1.4 }); },
    "mauridunn:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.6, 0)), "🍏", "#f2c14e", { n: 1, dim: .6 }); await ar.colonna(p, 0x7dffb0, { alt: 2.2 }); ar.simboli(p, "♥", "#7dffb0", { n: 3, dim: .35, su: 1.3 }); },
    "mauridunn:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); ar.schermo("oro", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .15, 1.6, 0)), d.clone().add(V((k - 2.5) * .1, .4, 0)), { colore: 0xf2c14e, simbolo: "🍎", dim: .45, arco: .7, dur: 320, ruota: 6 }); await ar.attendi(80); }
      await ar.attendi(200); ar.esplosione(d, 0xf2c14e, 50, { velocita: 2.7 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .5; },
    // ================= Arcade 8-bit =================
    // ---- Giuliboss (Ultra) ----
    "giuliboss:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.raggio(a.clone().add(V(0, 1.3, 0)), d.clone().add(V(0, .5, 0)), { colore: 0xff3a3a, spessore: .08, dur: 260 }); ar.esplosione(d, 0xff3a3a, 16, { velocita: 1.6 }); ar.simboli(d, "■", "#ff3fa4", { n: 4, dim: .25 }); },
    "giuliboss:1": async (ar, l) => { const p = ar.pos(l), d = ar.pos(1 - l); ar.schermo("rosso", 1000); ar.simboli(p.clone().add(V(0, 1.9, 0)), "FORMA 2", "#ff3fa4", { n: 1, dim: .5 }); await ar.crescita(l, { scala: 1.3, dur: 550, colore: 0xff3fa4 }); ar.ondaTerra(p, 0xff3fa4, 5); ar.simboli(d, "⬇", "#b06aff", { n: 2, dim: .4 }); },
    "giuliboss:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3fa4"); ar.schermo("rosso", 2200); ar.luceScena(0x2a0a2a, { intensita: .9, dur: 2200 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 2.2, 0)), "FORMA FINALE", "#ff3fa4", { n: 1, dim: .55 }); await ar.crescita(l, { scala: 1.6, dur: 700, colore: 0xff3a3a });
      for (let k = 0; k < 8; k++) { ar.proiettile(a.clone().add(V((k - 3.5) * .25, 1.8, 0)), d.clone().add(V((k - 3.5) * .08, .5, 0)), { colore: 0xff3fa4, simbolo: "■", dim: .4, arco: .4, dur: 300 }); await ar.attendi(70); }
      await ar.attendi(200); await ar.raggio(a.clone().add(V(0, 1.6, 0)), d, { colore: 0xff3a3a, spessore: .25, dur: 450 }); ar.schermo("bianco", 220);
      ar.colonna(d, 0xff3fa4, { alt: 3.2, larg: 1.3 }); ar.esplosione(d, 0xff3fa4, 80, { velocita: 3.4 }); ar.esplosione(d, 0xffe14a, 30, { velocita: 2.4 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .45 }); ar.scossa = .8; },
    // ---- Ritaknight ----
    "ritaknight:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 110, ritorno: 150, ruota: .4, colore: 0xd8e0f8 }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0x4ad8ff }); ar.esplosione(d, 0x4ad8ff, 14, { velocita: 1.5 }); ar.simboli(d, "■", "#4ad8ff", { n: 3, dim: .22 }); },
    "ritaknight:1": async (ar, l) => { const p = ar.pos(l); await ar.salto(l, { h: 2, dur: 550, giri: 1, colore: 0xffe14a }); ar.colonna(p, 0xffe14a, { alt: 2.4 }); ar.simboli(p, "⬆", "#ffe14a", { n: 2, dim: .4 }); ar.simboli(p.clone().add(V(0, 1.8, 0)), "★", "#ffe14a", { n: 3, dim: .3 }); },
    "ritaknight:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4ad8ff"); ar.schermo("inferno", 2000); ar.luceScena(0x3a1000, { intensita: .7, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 2, 0)), "🗡", "#4ad8ff", { n: 1, dim: .9 }); ar.colonna(a, 0x4ad8ff, { alt: 2.6 }); await ar.attendi(300);
      await ar.salto(l, { h: 2.6, dur: 650, giri: 2, colore: 0x4ad8ff }); for (const r of [.3, 1.2, 2.1, 3]) ar.fendente(d.clone().add(V(0, .7, 0)), { colore: r > 2 ? 0xffe14a : 0x4ad8ff, rot: r, scala: 1.8 });
      ar.schermo("bianco", 200); ar.ondaTerra(d, 0x4ad8ff, 10); ar.esplosione(d, 0x4ad8ff, 75, { velocita: 3.3 }); ar.simboli(d, "■", "#ffe14a", { n: 8, dim: .25 }); ar.scossa = .75; },
    // ---- Aurocket ----
    "aurocket:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); for (let k = 0; k < 2; k++) { ar.raggio(a.clone().add(V(0, 1.1 + k * .1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0xff3fa4, spessore: .03, dur: 150 }); await ar.attendi(90); } ar.esplosione(d, 0xff3fa4, 14, { velocita: 1.5 }); },
    "aurocket:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("spazio", 900); await ar.orbita(l, { colore: 0x4ad8ff, testo: "◆", n: 6, dur: 650, raggio: .9 }); ar.colonna(p, 0x4ad8ff, { alt: 2.2, larg: 1.1 }); await ar.teletrasporto(l, { colore: 0x4ad8ff, dietro: false }); },
    "aurocket:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3fa4"); ar.schermo("spazio", 2100); ar.luceScena(0x0a0420, { intensita: .85, dur: 2100 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.salto(l, { h: 1.6, dur: 450, giri: 0, colore: 0x4ad8ff }); const col = [0xff3fa4, 0x4ad8ff, 0xffe14a];
      for (let k = 0; k < 9; k++) { ar.raggio(a.clone().add(V((k % 3 - 1) * .2, 1.5, 0)), d.clone().add(V((k % 3 - 1) * .15, .5, 0)), { colore: col[k % 3], spessore: .05, dur: 130 }); ar.esplosione(d, col[k % 3], 6, { velocita: 1.4 }); await ar.attendi(80); }
      ar.schermo("bianco", 200); ar.esplosione(d, 0xff3fa4, 70, { velocita: 3.2 }); ar.ondaTerra(d, 0x4ad8ff, 9); ar.simboli(d, "★", "#ffe14a", { n: 5, dim: .3 }); ar.scossa = .65; },
    // ---- Pipsfighter ----
    "pipsfighter:0": async (ar, l) => { const d = ar.pos(1 - l); for (let k = 0; k < 2; k++) { await ar.scatto(l, { k: .95, andata: 60, ritorno: 50, ruota: k ? .5 : -.5, colore: 0xff4a4a }); ar.esplosione(d, 0xffe14a, 8, { velocita: 1.4 }); } ar.simboli(d, "POW!", "#ffe14a", { n: 1, dim: .4 }); },
    "pipsfighter:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("rosso", 900); ar.simboli(p.clone().add(V(0, 1.8, 0)), "FIGHT!", "#ff4a4a", { n: 1, dim: .5 }); await ar.vortice(l, { giri: 2, dur: 500, colore: 0xff4a4a }); ar.colonna(p, 0xff9a3a, { alt: 2.2 }); ar.simboli(p, "⬆", "#ff9a3a", { n: 3, dim: .35, su: 1.3 }); },
    "pipsfighter:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff4a4a"); ar.schermo("velocita", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { await ar.scatto(l, { k: .97, andata: 45, ritorno: 35, ruota: k % 2 ? 1 : -1, colore: 0xff4a4a }); ar.esplosione(d, 0xffe14a, 7, { velocita: 1.3 }); }
      ar.simboli(d.clone().add(V(0, 1.4, 0)), "COMBO x10", "#ffe14a", { n: 1, dim: .45 }); ar.colonna(a, 0x4ad8ff, { alt: 1.8, larg: .7 }); await ar.attendi(250);
      await ar.proiettile(a.clone().add(V(0, 1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0x4ad8ff, dim: 1.1, arco: 0, dur: 320 }); ar.schermo("bianco", 180);
      ar.esplosione(d, 0x4ad8ff, 65, { velocita: 3 }); ar.ondaTerra(d, 0x4ad8ff, 8); ar.simboli(d, "K.O.!", "#ff4a4a", { n: 1, dim: .6 }); ar.scossa = .65; },
    // ---- Simonstro ----
    "simonstro:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 150, ritorno: 190, ruota: .3, colore: 0x5a8a3a }); ar.ondaTerra(d, 0x5a8a3a, 3); for (let k = 0; k < 6; k++) ar.simboli(d.clone().add(V((k - 2.5) * .2, .8, 0)), "■", "#8a8aa8", { n: 1, dim: .25 }); ar.esplosione(d, 0x8a8aa8, 14, { velocita: 1.5 }); },
    "simonstro:1": async (ar, l) => { const p = ar.pos(l), d = ar.pos(1 - l); ar.simboli(p.clone().add(V(0, 1.8, 0)), "GRAAAH!", "#7dff5a", { n: 1, dim: .55 }); await ar.getto(p.clone().add(V(0, 1.2, 0)), d, { colore: 0x7dff5a, dur: 400, densita: 5, apertura: .3 }); ar.scossa = .3; ar.simboli(d, "⬇", "#b06aff", { n: 2, dim: .4 }); },
    "simonstro:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#5a8a3a"); ar.schermo("notte", 2000); ar.luceScena(0x0a1a0a, { intensita: .8, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.crescita(l, { scala: 1.7, dur: 700, colore: 0x5a8a3a }); ar.simboli(a.clone().add(V(0, 2.4, 0)), "GRAAAAH!", "#7dff5a", { n: 1, dim: .6 });
      for (let k = 0; k < 8; k++) { ar.proiettile(a.clone().add(V((k - 3.5) * .2, 2, 0)), d.clone().add(V((k - 3.5) * .15, .3, 0)), { colore: 0x8a8aa8, simbolo: "■", dim: .4, arco: .6, dur: 340, ruota: 4 }); await ar.attendi(60); }
      await ar.attendi(250); ar.ondaTerra(d, 0x5a8a3a, 12); ar.esplosione(d, 0x8a8aa8, 70, { velocita: 3.2 }); ar.esplosione(d, 0xffe14a, 25, { velocita: 2 }); ar.scossa = .85; },
    // ---- Senèturbo ----
    "seneturbo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1.05, andata: 80, ritorno: 120, ruota: 0, colore: 0xff3a3a }); ar.esplosione(d, 0xff9a3a, 14, { velocita: 1.6 }); ar.simboli(d, "VROOM", "#ffe14a", { n: 1, dim: .35 }); },
    "seneturbo:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("velocita", 900); ar.simboli(p.clone().add(V(0, 1.6, 0)), "TURBO", "#ff9a3a", { n: 1, dim: .5 }); ar.esplosione(p, 0xff6a1a, 20, { velocita: 1.2 }); await ar.teletrasporto(l, { colore: 0xff6a1a, dietro: false }); },
    "seneturbo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3a3a"); ar.schermo("velocita", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.8, 0)), "3… 2… 1… VIA!", "#ffe14a", { n: 1, dim: .45 }); await ar.attendi(400);
      for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: 1.05, andata: 60, ritorno: 60, ruota: 0, colore: k % 2 ? 0xffe14a : 0xff3a3a }); ar.esplosione(d, 0xff6a1a, 12, { velocita: 1.6 }); }
      ar.simboli(d.clone().add(V(0, 1.3, 0)), "🏁", "#ffffff", { n: 1, dim: .7 }); ar.esplosione(d, 0xff3a3a, 55, { velocita: 3 }); ar.ondaTerra(d, 0xff9a3a, 8); ar.scossa = .55; },
    // ---- Aliglitch ----
    "aliglitch:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.teletrasporto(l, { colore: 0x3aff9a }); ar.simboli(d, "■", "#3aff9a", { n: 4, dim: .25 }); ar.simboli(d, "■", "#ff3fa4", { n: 3, dim: .25 }); ar.esplosione(d, 0x3aff9a, 12, { velocita: 1.4 }); },
    "aliglitch:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("verde", 800); await ar.cloni(l, { n: 3, colore: 0x3aff9a, dur: 450 }); await ar.teletrasporto(l, { colore: 0xff3fa4 }); ar.simboli(d, "ERR", "#ff3fa4", { n: 1, dim: .4 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "aliglitch:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3aff9a"); ar.schermo("spazio", 2000); ar.luceScena(0x0a1aa0, { intensita: .7, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.cloni(l, { n: 4, colore: 0x3aff9a, dur: 450 });
      for (let k = 0; k < 6; k++) { await ar.teletrasporto(l, { colore: k % 2 ? 0xff3fa4 : 0x3aff9a }); ar.esplosione(d, k % 2 ? 0xff3fa4 : 0x3aff9a, 8, { velocita: 1.4 }); ar.simboli(d.clone().add(V((Math.random() - .5), .6, 0)), "■", k % 2 ? "#ff3fa4" : "#3aff9a", { n: 2, dim: .25 }); }
      ar.simboli(d.clone().add(V(0, 1.4, 0)), ":(", "#ffffff", { n: 1, dim: .7 }); ar.esplosione(d, 0x2a4aff, 50, { velocita: 2.7 }); ar.scossa = .5; },
    // ---- Tizinja ----
    "tizinja:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, 1.1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0xd8e0f8, simbolo: "✦", dim: .4, arco: .15, dur: 220, ruota: 8 }); ar.esplosione(d, 0xd8e0f8, 12, { velocita: 1.4 }); },
    "tizinja:1": async (ar, l) => { const p = ar.pos(l); ar.esplosione(p, 0x8a8aa8, 30, { velocita: .9 }); ar.simboli(p, "■", "#8a8aa8", { n: 6, dim: .3 }); await ar.teletrasporto(l, { colore: 0x3a3a6a }); },
    "tizinja:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3a3a8a"); ar.schermo("notte", 1900); ar.luceScena(0x0a0a20, { intensita: .85, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) ar.proiettile(a.clone().add(V((k - 1.5) * .3, 1.4, 0)), d.clone().add(V((k - 1.5) * .1, .5, 0)), { colore: 0xd8e0f8, simbolo: "✦", dim: .4, arco: .2, dur: 260, ruota: 8 });
      await ar.attendi(260); await ar.teletrasporto(l, { colore: 0x3a3a6a }); for (const r of [.8, 2.4]) ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xd8e0f8, rot: r, scala: 1.7 });
      ar.esplosione(d, 0xd8e0f8, 55, { velocita: 2.9 }); ar.simboli(d, "✖", "#ff4a5a", { n: 2, dim: .4 }); ar.scossa = .55; },
    // ---- Mauricoin ----
    "mauricoin:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, 1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0xffd04a, simbolo: "●", dim: .45, arco: .5, dur: 300, ruota: 6 }); ar.esplosione(d, 0xffd04a, 12, { velocita: 1.4 }); },
    "mauricoin:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.7, 0)), "1UP", "#3aff9a", { n: 1, dim: .55 }); await ar.colonna(p, 0x3aff9a, { alt: 2.2 }); ar.simboli(p, "♥", "#ff4a6a", { n: 3, dim: .35, su: 1.3 }); },
    "mauricoin:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("oro", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.9, 0)), "JACKPOT!", "#ffd04a", { n: 1, dim: .55 }); ar.pioggia(d, { colore: 0xffd04a, testo: "●", n: 24, dur: 900, larg: 1.4 }); await ar.attendi(600);
      ar.esplosione(d, 0xffd04a, 55, { velocita: 2.8 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .5; },
    // ---- Ludocontinue ----
    "ludocontinue:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.simboli(a.clone().add(V(0, 1.6, 0)), "9", "#4ad8ff", { n: 1, dim: .5 }); await ar.proiettile(a.clone().add(V(0, 1.1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0x4ad8ff, simbolo: "⌛", dim: .4, arco: .3, dur: 280 }); ar.esplosione(d, 0x4ad8ff, 12, { velocita: 1.4 }); },
    "ludocontinue:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.7, 0)), "CONTINUA?", "#4ad8ff", { n: 1, dim: .5 }); await ar.orbita(l, { colore: 0x4ad8ff, testo: "⌛", n: 3, dur: 600, raggio: .8 }); ar.simboli(p, "⚡", "#ffd04a", { n: 3, dim: .35, su: 1.3 }); },
    "ludocontinue:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4ad8ff"); ar.schermo("notte", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      for (const n of ["3", "2", "1"]) { ar.simboli(d.clone().add(V(0, 1.5, 0)), n, "#4ad8ff", { n: 1, dim: .7 }); await ar.attendi(280); }
      ar.simboli(d.clone().add(V(0, 1.5, 0)), "TEMPO SCADUTO", "#ff4a5a", { n: 1, dim: .45 }); await ar.raggio(a.clone().add(V(0, 1.2, 0)), d, { colore: 0x4ad8ff, spessore: .15, dur: 350 });
      ar.esplosione(d, 0x4ad8ff, 55, { velocita: 2.8 }); ar.simboli(d, "⬇", "#b06aff", { n: 3, dim: .4 }); ar.scossa = .5; },
    // ---- Vikyblock ----
    "vikyblock:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(d.clone().add(V(0, 3, 0)), d.clone().add(V(0, .6, 0)), { colore: 0xb06aff, simbolo: "■", dim: .6, arco: 0, dur: 280 }); ar.esplosione(d, 0xb06aff, 12, { velocita: 1.4 }); },
    "vikyblock:1": async (ar, l) => { const d = ar.pos(1 - l); const c = ["#ff4a4a", "#ffe14a", "#4ad86a", "#4a8aff"]; for (let k = 0; k < 4; k++) { ar.simboli(d.clone().add(V((k - 1.5) * .3, 1.2, 0)), "■", c[k], { n: 1, dim: .35 }); await ar.attendi(80); } ar.simboli(d, "⬇", "#b06aff", { n: 2, dim: .4 }); },
    "vikyblock:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b06aff"); ar.schermo("spazio", 1900); const d = ar.pos(1 - l); const c = [0xff4a4a, 0xffe14a, 0x4ad86a, 0x4a8aff, 0xb06aff, 0x4ad8ff];
      for (let k = 0; k < 6; k++) { ar.proiettile(d.clone().add(V((k - 2.5) * .25, 3.2, 0)), d.clone().add(V((k - 2.5) * .25, .4, 0)), { colore: c[k], simbolo: "■", dim: .55, arco: 0, dur: 260 }); ar.esplosione(d, c[k], 6, { velocita: 1.2 }); await ar.attendi(100); }
      await ar.attendi(200); ar.simboli(d.clone().add(V(0, 1.3, 0)), "RIGA PERFETTA!", "#ffffff", { n: 1, dim: .45 }); ar.schermo("bianco", 180); ar.esplosione(d, 0xffffff, 50, { velocita: 2.7 }); ar.scossa = .5; },
    // ---- Diegoblin ----
    "diegoblin:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 80, ritorno: 110, ruota: .6, colore: 0x5aa83a }); ar.simboli(d, "●", "#ffd04a", { n: 1, dim: .35, verso: ar.pos(l) }); ar.esplosione(d, 0x5aa83a, 10, { velocita: 1.3 }); },
    "diegoblin:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.salto(l, { h: 1.6, dur: 450, giri: 0, colore: 0x5aa83a }); await ar.scatto(l, { k: 1, andata: 90, ritorno: 120, ruota: .2, colore: 0x5aa83a }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "diegoblin:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#5aa83a"); ar.schermo("verde", 1700); const d = ar.pos(1 - l);
      await ar.cloni(l, { n: 4, colore: 0x5aa83a, dur: 450 }); for (let k = 0; k < 6; k++) { await ar.scatto(l, { k: .96, andata: 40, ritorno: 30, ruota: k % 2 ? .8 : -.8, colore: 0x5aa83a }); ar.esplosione(d, 0x5aa83a, 7, { velocita: 1.3 }); }
      ar.esplosione(d, 0x5aa83a, 40, { velocita: 2.5 }); ar.scossa = .4; },
    // ---- Samucartuccia ----
    "samucartuccia:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.getto(a.clone().add(V(0, 1, 0)), d, { colore: 0xd8d0c0, dur: 320, densita: 4 }); ar.esplosione(d, 0xd8d0c0, 12, { velocita: 1.3 }); },
    "samucartuccia:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.7, 0)), "RESET", "#4ad8ff", { n: 1, dim: .5 }); await ar.colonna(p, 0x4ad8ff, { alt: 2.4, larg: 1.1 }); ar.simboli(p, "🛡", "#ffffff", { n: 1, dim: .5 }); },
    "samucartuccia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a8aa8"); ar.schermo("bianco", 300); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { ar.simboli(a.clone().add(V(0, 1.6, 0)), "FFF", "#d8d0c0", { n: 1, dim: .4 }); await ar.attendi(250); }
      ar.simboli(a.clone().add(V(0, 1.9, 0)), "START!", "#3aff9a", { n: 1, dim: .5 }); ar.colonna(a, 0x3aff9a, { alt: 2.4 }); await ar.scatto(l, { k: 1, andata: 120, ritorno: 160, ruota: .3, colore: 0x3aff9a });
      ar.esplosione(d, 0x3aff9a, 45, { velocita: 2.6 }); ar.ondaTerra(d, 0x3aff9a, 6); ar.scossa = .45; },
    // ---- Lollover ----
    "lollover:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, 1.1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0xff4a6a, simbolo: "♥", dim: .45, arco: .3, dur: 280 }); ar.esplosione(d, 0xff4a6a, 12, { velocita: 1.4 }); },
    "lollover:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("rosso", 900); ar.simboli(p.clone().add(V(0, 1.7, 0)), "♥", "#ff4a6a", { n: 1, dim: .7 }); await ar.colonna(p, 0xff4a6a, { alt: 2.2 }); ar.simboli(p, "⬆", "#ff4a6a", { n: 2, dim: .4 }); },
    "lollover:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff4a6a"); ar.schermo("notte", 1900); ar.luceScena(0x1a0008, { intensita: .9, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.pioggia(d, { colore: 0xff4a6a, testo: "♥", n: 14, dur: 800, larg: 1.2 }); await ar.attendi(500);
      ar.simboli(d.clone().add(V(0, 1.5, 0)), "GAME OVER", "#ff4a6a", { n: 1, dim: .6 }); await ar.attendi(300); ar.schermo("bianco", 160);
      ar.esplosione(d, 0xff4a6a, 50, { velocita: 2.7 }); ar.esplosione(d, 0x1a0008, 20, { velocita: 2 }); ar.scossa = .5; },
    // ---- Pausalessia ----
    "pausalessia:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 70, ritorno: 90, ruota: .5, colore: 0x6ad8ff }); ar.esplosione(d, 0x6ad8ff, 12, { velocita: 1.4 }); },
    "pausalessia:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("gelo", 1000); ar.simboli(d.clone().add(V(0, 1.6, 0)), "PAUSA", "#6ad8ff", { n: 1, dim: .55 }); await ar.orbita(1 - l, { colore: 0x6ad8ff, testo: "❚❚", n: 3, dur: 650, raggio: .8 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "pausalessia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6ad8ff"); ar.schermo("gelo", 2000); ar.luceScena(0x0a2a3a, { intensita: .7, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.8, 0)), "❚❚", "#ffffff", { n: 1, dim: .9 }); ar.ondaTerra(a, 0x6ad8ff, 10); await ar.attendi(400);
      for (let k = 0; k < 4; k++) { await ar.scatto(l, { k: .96, andata: 45, ritorno: 35, ruota: k % 2 ? 1 : -1, colore: 0x6ad8ff }); ar.esplosione(d, 0x6ad8ff, 8, { velocita: 1.3 }); }
      ar.simboli(d.clone().add(V(0, 1.4, 0)), "▶", "#ffffff", { n: 1, dim: .8 }); ar.esplosione(d, 0x6ad8ff, 50, { velocita: 2.7 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .5; },
    // ================= Commedia dell'Arte =================
    // ---- Colombalice (Ultra) ----
    "colombalice:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, 1.1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0xd8e0f0, simbolo: "🍽", dim: .5, arco: .3, dur: 280, ruota: 6 }); ar.esplosione(d, 0xd8e0f0, 14, { velocita: 1.5 }); ar.simboli(d, "✦", "#ffffff", { n: 3, dim: .25 }); },
    "colombalice:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("oro", 900); ar.simboli(p.clone().add(V(0, 1.8, 0)), "😉", "#ffffff", { n: 1, dim: .7 }); await ar.orbita(l, { colore: 0x8ab8f0, testo: "✉", n: 4, dur: 650, raggio: .8 }); ar.simboli(p, "⚡", "#ffd04a", { n: 3, dim: .35, su: 1.3 }); },
    "colombalice:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8ab8f0"); ar.schermo("oro", 2200); ar.luceScena(0x2a1a0a, { intensita: .85, dur: 2200 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.colonna(a, 0xfff2c8, { alt: 3.2, larg: 1.1 }); ar.simboli(a.clone().add(V(0, 2.2, 0)), "🎭", "#ffffff", { n: 1, dim: .9 }); await ar.attendi(400);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .25, 1.6, 0)), d.clone().add(V((k - 2.5) * .1, .5, 0)), { colore: k % 2 ? 0xff9ab8 : 0x8ab8f0, simbolo: k % 2 ? "🌹" : "✉", dim: .45, arco: .5, dur: 320, ruota: 3 }); await ar.attendi(80); }
      await ar.attendi(250); ar.schermo("bianco", 220); ar.simboli(d.clone().add(V(0, 1.5, 0)), "BRAVA!", "#ffd04a", { n: 1, dim: .6 });
      ar.ondaTerra(d, 0xffd04a, 10); ar.esplosione(d, 0xffd04a, 75, { velocita: 3.3 }); ar.esplosione(d, 0xff9ab8, 30, { velocita: 2.4 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .45 }); ar.scossa = .7; },
    // ---- Ludecchino ----
    "ludecchino:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 90, ritorno: 130, ruota: .8, colore: 0xff4a4a }); ar.simboli(d, "◆", "#ff4a4a", { n: 2, dim: .25 }); ar.simboli(d, "◆", "#4ad86a", { n: 2, dim: .25 }); ar.esplosione(d, 0xffe14a, 14, { velocita: 1.5 }); },
    "ludecchino:1": async (ar, l) => { const p = ar.pos(l); await ar.salto(l, { h: 2, dur: 550, giri: 2, colore: 0x4ad86a }); ar.simboli(p, "◆", "#ffe14a", { n: 4, dim: .25 }); await ar.teletrasporto(l, { colore: 0xff4a4a, dietro: false }); },
    "ludecchino:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff4a4a"); ar.schermo("velocita", 2000); const a = ar.pos(l), d = ar.pos(1 - l); const c = [0xff4a4a, 0x4ad86a, 0xffe14a, 0x4a8aff];
      await ar.salto(l, { h: 1.8, dur: 450, giri: 2, colore: 0xffe14a });
      for (let k = 0; k < 6; k++) { await ar.scatto(l, { k: .97, andata: 45, ritorno: 35, ruota: k % 2 ? 1.2 : -1.2, colore: c[k % 4] }); ar.esplosione(d, c[k % 4], 8, { velocita: 1.4 }); ar.simboli(d.clone().add(V((Math.random() - .5), .7, 0)), "◆", "#" + c[k % 4].toString(16).padStart(6, "0"), { n: 1, dim: .3 }); }
      ar.esplosione(d, 0xffe14a, 60, { velocita: 3 }); ar.ondaTerra(d, 0xff4a4a, 8); ar.scossa = .6; },
    // ---- Pulcinziano ----
    "pulcinziano:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 110, ritorno: 150, ruota: .5, colore: 0xf8f8f0 }); ar.simboli(d, "BONK!", "#ffffff", { n: 1, dim: .4 }); ar.esplosione(d, 0xf8f8f0, 14, { velocita: 1.5 }); },
    "pulcinziano:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("oro", 900); ar.simboli(p.clone().add(V(0, 1.8, 0)), "AH AH AH!", "#ffffff", { n: 1, dim: .5 }); await ar.vortice(l, { giri: 2, dur: 500, colore: 0xf8f8f0 }); ar.colonna(p, 0xffd04a, { alt: 2.2 }); ar.simboli(p, "⬆", "#ffd04a", { n: 2, dim: .4 }); },
    "pulcinziano:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f8f8f0"); ar.schermo("inferno", 2000); ar.luceScena(0x2a1008, { intensita: .7, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 2.2, 0)), "🌋", "#ffffff", { n: 1, dim: .8 }); await ar.crescita(l, { scala: 1.4, dur: 550, colore: 0xf8f8f0 });
      await ar.salto(l, { h: 2.2, dur: 600, giri: 1, colore: 0xffd04a }); for (const r of [.4, 1.6]) ar.fendente(d.clone().add(V(0, .7, 0)), { colore: 0xf8f8f0, rot: r, scala: 1.9 });
      ar.schermo("bianco", 200); ar.simboli(d.clone().add(V(0, 1.5, 0)), "BONK!!!", "#ffffff", { n: 1, dim: .7 }); ar.ondaTerra(d, 0xf8f8f0, 12); ar.esplosione(d, 0xffd04a, 75, { velocita: 3.3 }); ar.scossa = .8; },
    // ---- Alessabella ----
    "alessabella:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.linea(a.clone().add(V(0, 1.3, 0)), d.clone().add(V(0, .9, 0)), 0xff9ab8, { dur: 280, spessore: .03, onde: 2 }); ar.simboli(d, "♥", "#ff6a9a", { n: 3, dim: .3 }); },
    "alessabella:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.7, 0)), "✉", "#ff9ab8", { n: 1, dim: .6 }); await ar.colonna(p, 0xff9ab8, { alt: 2.3 }); ar.simboli(p, "♥", "#ff6a9a", { n: 4, dim: .35, su: 1.3 }); },
    "alessabella:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff9ab8"); ar.schermo("oro", 1900); ar.luceScena(0x3a0a1a, { intensita: .7, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.pioggia(d, { colore: 0xff6a9a, testo: "🌹", n: 14, dur: 800, larg: 1.2 }); await ar.attendi(450);
      ar.simboli(d.clone().add(V(0, 1.4, 0)), "💔", "#ff4a6a", { n: 1, dim: .9 }); await ar.attendi(300);
      ar.esplosione(d, 0xff6a9a, 55, { velocita: 2.8 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .5; },
    // ---- Giulanzona ----
    "giulanzona:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, 1.1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0x8a5a3a, simbolo: "📕", dim: .5, arco: .4, dur: 300, ruota: 3 }); ar.simboli(d, "LATINUM", "#ffe8a8", { n: 1, dim: .35 }); ar.esplosione(d, 0x8a5a3a, 12, { velocita: 1.4 }); },
    "giulanzona:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.simboli(a.clone().add(V(0, 1.7, 0)), "☝", "#ffffff", { n: 1, dim: .6 }); await ar.getto(a.clone().add(V(0, 1.1, 0)), d, { colore: 0xffe8a8, dur: 380, densita: 4 }); ar.simboli(d.clone().add(V(0, 1.2, 0)), "DIAGNOSI", "#ffe8a8", { n: 1, dim: .4 }); ar.simboli(d, "⬇", "#b06aff", { n: 2, dim: .4 }); },
    "giulanzona:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a3a"); ar.schermo("notte", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.proiettile(a.clone().add(V((k - 2) * .3, 1.6, 0)), d.clone().add(V((k - 2) * .1, .5, 0)), { colore: 0x8a5a3a, simbolo: "📚", dim: .5, arco: .6, dur: 340, ruota: 4 }); await ar.attendi(90); }
      await ar.attendi(250); ar.simboli(d.clone().add(V(0, 1.5, 0)), "Q.E.D.", "#ffe8a8", { n: 1, dim: .6 }); ar.esplosione(d, 0xffe8a8, 55, { velocita: 2.8 }); ar.ondaTerra(d, 0x8a5a3a, 7); ar.scossa = .55; },
    // ---- Spaventaurora ----
    "spaventaurora:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 110, ritorno: 150, ruota: .4, colore: 0xffd04a }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xd8e0e8, scala: 1.3 }); ar.esplosione(d, 0xd8e0e8, 14, { velocita: 1.5 }); },
    "spaventaurora:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.8, 0)), "MILLE NEMICI!", "#ffd04a", { n: 1, dim: .45 }); await ar.crescita(l, { scala: 1.25, dur: 450, colore: 0xff4a4a }); ar.colonna(p, 0xffd04a, { alt: 2.2 }); ar.simboli(p, "⬆", "#ffd04a", { n: 3, dim: .35, su: 1.3 }); },
    "spaventaurora:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff4a4a"); ar.schermo("rosso", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 2, 0)), "🪶", "#ffffff", { n: 1, dim: .8 }); await ar.cloni(l, { n: 3, colore: 0xffd04a, dur: 450 });
      await ar.scatto(l, { k: 1, andata: 110, ritorno: 150, ruota: .6, colore: 0xffd04a }); for (const r of [.3, 1.2, 2.1]) ar.fendente(d.clone().add(V(0, .6, 0)), { colore: r > 2 ? 0xffd04a : 0xd8e0e8, rot: r, scala: 1.7 });
      ar.esplosione(d, 0xffd04a, 60, { velocita: 3 }); ar.ondaTerra(d, 0xff4a4a, 8); ar.scossa = .6; },
    // ---- Simontalone ----
    "simontalone:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, 1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0x8a5a2a, simbolo: "💰", dim: .55, arco: .4, dur: 300, ruota: 4 }); ar.simboli(d, "●", "#ffd04a", { n: 3, dim: .2 }); ar.esplosione(d, 0xffd04a, 12, { velocita: 1.4 }); },
    "simontalone:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.7, 0)), "🧰", "#ffd04a", { n: 1, dim: .7 }); await ar.colonna(p, 0xffd04a, { alt: 2.4, larg: 1.1 }); ar.simboli(p, "🛡", "#ffffff", { n: 1, dim: .5 }); },
    "simontalone:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("oro", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 2, 0)), "💰", "#ffd04a", { n: 1, dim: .9 }); ar.pioggia(d, { colore: 0xffd04a, testo: "●", n: 30, dur: 1000, larg: 1.6 }); await ar.attendi(700);
      ar.ondaTerra(d, 0xffd04a, 9); ar.esplosione(d, 0xffd04a, 60, { velocita: 3 }); ar.scossa = .6; },
    // ---- Maurighella ----
    "maurighella:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.teletrasporto(l, { colore: 0x5aa85a }); ar.simboli(d, "●", "#ffd04a", { n: 2, dim: .25, verso: ar.pos(l) }); ar.esplosione(d, 0x5aa85a, 12, { velocita: 1.4 }); },
    "maurighella:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 70, ritorno: 90, ruota: -.4, colore: 0x5aa85a }); ar.simboli(d.clone().add(V(0, 1.2, 0)), "OPS!", "#ffffff", { n: 1, dim: .4 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "maurighella:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#5aa85a"); ar.schermo("verde", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.cloni(l, { n: 3, colore: 0x5aa85a, dur: 450 }); for (let k = 0; k < 3; k++) { await ar.teletrasporto(l, { colore: 0x5aa85a }); ar.esplosione(d, 0x5aa85a, 10, { velocita: 1.4 }); }
      ar.simboli(d, "●", "#ffd04a", { n: 6, dim: .25, verso: a, durata: 700 }); ar.esplosione(d, 0x5aa85a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Senèghino ----
    "seneghino:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 110, ritorno: 140, ruota: .7, colore: 0xc8a86a }); ar.getto(d.clone().add(V(0, .2, 0)), d.clone().add(V(.6, .2, 0)), { colore: 0xc8b8a0, dur: 250, densita: 3 }); ar.esplosione(d, 0xc8a86a, 12, { velocita: 1.4 }); },
    "seneghino:1": async (ar, l) => { const p = ar.pos(l); await ar.colonna(p, 0x4ad86a, { alt: 2.4, larg: 1.1 }); ar.simboli(p, "🛡", "#ffffff", { n: 1, dim: .5 }); ar.simboli(p.clone().add(V(0, 1.6, 0)), "♥", "#4ad86a", { n: 2, dim: .3 }); },
    "seneghino:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4ad86a"); ar.schermo("gelo", 1700); const d = ar.pos(1 - l);
      await ar.scatto(l, { k: 1, andata: 120, ritorno: 160, ruota: .3, colore: 0x4ad86a }); ar.simboli(d.clone().add(V(0, 1.3, 0)), "✋", "#ffffff", { n: 1, dim: .9 }); ar.schermo("bianco", 150);
      ar.esplosione(d, 0x4ad86a, 50, { velocita: 2.7 }); ar.ondaTerra(d, 0x4ad86a, 6); ar.scossa = .5; },
    // ---- Smeraldita ----
    "smeraldita:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.simboli(a.clone().add(V(0, 1.6, 0)), "😛", "#ffffff", { n: 1, dim: .6 }); await ar.getto(a.clone().add(V(0, 1.1, 0)), d, { colore: 0x3ad88a, dur: 300, densita: 3 }); ar.esplosione(d, 0x3ad88a, 12, { velocita: 1.4 }); },
    "smeraldita:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.simboli(a.clone().add(V(0, 1.6, 0)), "PSS PSS", "#3ad88a", { n: 1, dim: .45 }); await ar.orbita(1 - l, { colore: 0x3ad88a, testo: "💬", n: 3, dur: 600, raggio: .8 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "smeraldita:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3ad88a"); ar.schermo("verde", 1800); const d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { await ar.scatto(l, { k: .97, andata: 45, ritorno: 35, ruota: k % 2 ? 1 : -1, colore: 0x3ad88a }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0x3ad88a, rot: k * .6, scala: 1 }); }
      ar.esplosione(d, 0x3ad88a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Samugantino ----
    "samugantino:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 100, ritorno: 140, ruota: .4, colore: 0xc8202e }); ar.simboli(d, "👊", "#ffffff", { n: 1, dim: .4 }); ar.esplosione(d, 0xc8202e, 14, { velocita: 1.5 }); },
    "samugantino:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.7, 0)), "AHÒ!", "#ffffff", { n: 1, dim: .5 }); ar.esplosione(p, 0xc8a86a, 20, { velocita: 1 }); await ar.teletrasporto(l, { colore: 0xc8202e, dietro: false }); },
    "samugantino:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8202e"); ar.schermo("rosso", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.9, 0)), "🏛", "#ffffff", { n: 1, dim: .7 }); await ar.attendi(250); await ar.scatto(l, { k: 1, andata: 90, ritorno: 120, ruota: .5, colore: 0xc8202e });
      for (const r of [.6, 1.8]) ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xd8e0e8, rot: r, scala: 1.6 }); ar.esplosione(d, 0xc8202e, 55, { velocita: 2.9 }); ar.simboli(d, "✖", "#ff4a5a", { n: 2, dim: .4 }); ar.scossa = .55; },
    // ---- Pipsterello ----
    "pipsterello:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 70, ritorno: 90, ruota: .6, colore: 0x6ab8f0 }); ar.simboli(d, "🍞", "#ffffff", { n: 1, dim: .4, verso: ar.pos(l) }); ar.esplosione(d, 0x6ab8f0, 12, { velocita: 1.4 }); },
    "pipsterello:1": async (ar, l) => { const p = ar.pos(l); ar.esplosione(p, 0xc8b8a0, 18, { velocita: .9 }); await ar.teletrasporto(l, { colore: 0x6ab8f0 }); },
    "pipsterello:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6ab8f0"); ar.schermo("velocita", 1700); const d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { await ar.scatto(l, { k: .97, andata: 40, ritorno: 30, ruota: k % 2 ? 1 : -1, colore: 0x6ab8f0 }); ar.esplosione(d, 0x6ab8f0, 7, { velocita: 1.3 }); }
      ar.simboli(d, "🍗", "#ffffff", { n: 2, dim: .35, verso: ar.pos(l) }); ar.esplosione(d, 0x6ab8f0, 40, { velocita: 2.5 }); ar.scossa = .4; },
    // ---- Tartadiego ----
    "tartadiego:0": async (ar, l) => { const d = ar.pos(1 - l); for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .9, andata: 40, ritorno: 40, ruota: .2, colore: 0x9ac87a }); } ar.simboli(d, "B-B-B", "#9ac87a", { n: 1, dim: .35 }); ar.esplosione(d, 0x9ac87a, 12, { velocita: 1.4 }); },
    "tartadiego:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.simboli(a.clone().add(V(0, 1.6, 0)), "P-P-P…", "#9ac87a", { n: 1, dim: .45 }); await ar.attendi(350); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.simboli(d.clone().add(V(0, 1.2, 0)), "…?", "#ffffff", { n: 1, dim: .4 }); },
    "tartadiego:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9ac87a"); ar.schermo("tempesta", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V(0, 1.3, 0)), d.clone().add(V((k - 2.5) * .1, .5, 0)), { colore: 0x9ac87a, simbolo: "T", dim: .45, arco: .3, dur: 260 }); ar.esplosione(d, 0x9ac87a, 6, { velocita: 1.3 }); await ar.attendi(110); }
      ar.simboli(d.clone().add(V(0, 1.4, 0)), "…TEMPESTA!", "#ffffff", { n: 1, dim: .45 }); ar.esplosione(d, 0x9ac87a, 40, { velocita: 2.5 }); ar.scossa = .45; },
    // ---- Pedroviky ----
    "pedroviky:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.raggio(a.clone().add(V(0, 1.2, 0)), d.clone().add(V(0, .5, 0)), { colore: 0xfff4d0, spessore: .04, dur: 220 }); ar.esplosione(d, 0xfff4d0, 12, { velocita: 1.4 }); },
    "pedroviky:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.simboli(a.clone().add(V(0, 1.6, 0)), "💧", "#8ad8ff", { n: 1, dim: .6 }); await ar.proiettile(a.clone().add(V(0, 1.4, 0)), d.clone().add(V(0, .6, 0)), { colore: 0x8ad8ff, simbolo: "💧", dim: .4, arco: .4, dur: 320 }); ar.simboli(d, "⬇", "#b06aff", { n: 2, dim: .4 }); },
    "pedroviky:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#fff4d0"); ar.schermo("notte", 1900); ar.luceScena(0x0a0a20, { intensita: .8, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 2.2, 0)), "🌕", "#ffffff", { n: 1, dim: 1 }); await ar.attendi(400); await ar.raggio(a.clone().add(V(0, 2, 0)), d, { colore: 0xfff4d0, spessore: .16, dur: 420 });
      ar.esplosione(d, 0xfff4d0, 50, { velocita: 2.7 }); ar.ondaTerra(d, 0xfff4d0, 6); ar.scossa = .45; },
    // ---- Scaramollo ----
    "scaramollo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 90, ritorno: 120, ruota: .2, colore: 0x2a2a3a }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xd8e0e8, scala: .9 }); ar.esplosione(d, 0xd8e0e8, 12, { velocita: 1.4 }); },
    "scaramollo:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.7, 0)), "🎸", "#ffffff", { n: 1, dim: .6 }); await ar.orbita(l, { colore: 0xffd04a, testo: "♪", n: 4, dur: 650, raggio: .8 }); ar.simboli(p, "⬆", "#ffd04a", { n: 2, dim: .4 }); },
    "scaramollo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2a2a3a"); ar.schermo("notte", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.9, 0)), "EN GARDE!", "#ffd04a", { n: 1, dim: .45 }); await ar.attendi(300);
      for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .97, andata: 50, ritorno: 40, ruota: 0, colore: 0xd8e0e8 }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xd8e0e8, rot: k * .9, scala: 1.3 }); }
      ar.esplosione(d, 0xd8e0e8, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ================= Invasione Aliena =================
    // ---- Cervellonè (Ultra) ----
    "cervellone:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.ondaTerra(a.clone().add(V(0, 1.4, 0)), 0xf2b8d8, 3); await ar.linea(a.clone().add(V(0, 1.5, 0)), d.clone().add(V(0, 1, 0)), 0xf2b8d8, { dur: 280, spessore: .04, onde: 4 }); ar.esplosione(d, 0xf2b8d8, 14, { velocita: 1.5 }); },
    "cervellone:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("incanto", 1000); await ar.orbita(1 - l, { colore: 0x7dff5a, testo: "@", n: 4, dur: 650, raggio: .8 }); ar.simboli(d, "🌀", "#7dff5a", { n: 2, dim: .4 }); ar.simboli(d, "⬇", "#b06aff", { n: 2, dim: .4 }); },
    "cervellone:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2b8d8"); ar.schermo("incanto", 2300); ar.luceScena(0x1a0a2a, { intensita: .9, dur: 2300 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 2.2, 0)), "🧠", "#ffffff", { n: 1, dim: 1.1 }); await ar.crescita(l, { scala: 1.4, dur: 600, colore: 0xf2b8d8 });
      for (let k = 0; k < 4; k++) { ar.ondaTerra(a.clone().add(V(0, 1.5, 0)), k % 2 ? 0x7dff5a : 0xf2b8d8, 4 + k * 2); await ar.attendi(160); }
      for (let k = 0; k < 3; k++) ar.linea(a.clone().add(V((k - 1) * .3, 1.8, 0)), d.clone().add(V((k - 1) * .1, .8, 0)), k === 1 ? 0x7dff5a : 0xf2b8d8, { dur: 450, spessore: .06, onde: 5 });
      await ar.attendi(450); ar.schermo("bianco", 220); ar.colonna(d, 0xf2b8d8, { alt: 3.2, larg: 1.2 });
      ar.esplosione(d, 0xf2b8d8, 80, { velocita: 3.4 }); ar.esplosione(d, 0x7dff5a, 30, { velocita: 2.4 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .45 }); ar.scossa = .75; },
    // ---- Samurobot ----
    "samurobot:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 150, ritorno: 200, ruota: .2, colore: 0xc8c8d8 }); ar.simboli(d, "CLANG!", "#c8c8d8", { n: 1, dim: .4 }); ar.ondaTerra(d, 0xc8c8d8, 3); ar.esplosione(d, 0xc8c8d8, 14, { velocita: 1.5 }); },
    "samurobot:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("tempesta", 900); ar.simboli(p.clone().add(V(0, 1.8, 0)), "⚛", "#7dff5a", { n: 1, dim: .7 }); await ar.colonna(p, 0x7dff5a, { alt: 2.6 }); ar.simboli(p, "⬆", "#7dff5a", { n: 3, dim: .35, su: 1.3 }); },
    "samurobot:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8c8d8"); ar.schermo("rosso", 2000); ar.luceScena(0x1a0a0a, { intensita: .85, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.crescita(l, { scala: 1.5, dur: 600, colore: 0xc8c8d8 }); ar.simboli(a.clone().add(V(0, 2, 0)), "⚡", "#ff3a3a", { n: 2, dim: .5 }); await ar.attendi(250);
      for (const dx of [-.12, .12]) ar.raggio(a.clone().add(V(dx, 1.6, 0)), d.clone().add(V(dx, .6, 0)), { colore: 0xff3a3a, spessore: .08, dur: 500 });
      await ar.attendi(500); ar.schermo("bianco", 200); ar.ondaTerra(d, 0xff3a3a, 11); ar.esplosione(d, 0xff3a3a, 75, { velocita: 3.3 }); ar.esplosione(d, 0xc8c8d8, 25, { velocita: 2.2 }); ar.scossa = .8; },
    // ---- Venusviky ----
    "venusviky:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.raggio(a.clone().add(V(0, 1.1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0xd86aff, spessore: .04, dur: 180 }); ar.esplosione(d, 0xd86aff, 14, { velocita: 1.6 }); },
    "venusviky:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("spazio", 900); await ar.colonna(p, 0xd86aff, { alt: 2.6, larg: 1.2 }); await ar.teletrasporto(l, { colore: 0xd86aff, dietro: false }); },
    "venusviky:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d86aff"); ar.schermo("spazio", 2000); ar.luceScena(0x1a0a2a, { intensita: .8, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.9, 0)), "♀", "#d86aff", { n: 1, dim: .8 }); ar.colonna(a, 0xd86aff, { alt: 2.4 }); await ar.attendi(400);
      await ar.raggio(a.clone().add(V(0, 1.2, 0)), d, { colore: 0xd86aff, spessore: .22, dur: 500 }); ar.schermo("bianco", 200);
      ar.esplosione(d, 0xd86aff, 70, { velocita: 3.2 }); ar.ondaTerra(d, 0xd86aff, 9); ar.simboli(d, "✦", "#ffffff", { n: 6, dim: .3 }); ar.scossa = .65; },
    // ---- Discopips ----
    "discopips:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(d.clone().add(V(0, 2.4, 0)), "🛸", "#ffffff", { n: 1, dim: .7 }); await ar.colonna(d, 0xbfff8a, { alt: 2.4, larg: .8 }); ar.esplosione(d, 0xbfff8a, 12, { velocita: 1.4 }); },
    "discopips:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(d.clone().add(V(0, 2.4, 0)), "🛸", "#ffffff", { n: 1, dim: .8 }); ar.colonna(d, 0xbfff8a, { alt: 2.6, larg: 1 }); await ar.salto(1 - l, { h: 1.4, dur: 600, giri: 1, colore: 0xbfff8a }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "discopips:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff5a"); ar.schermo("notte", 1900); const d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(d.clone().add(V((k % 2 ? 1 : -1) * 2, 2.6, 0)), d.clone().add(V((k - 2.5) * .12, .5, 0)), { colore: 0xbfff8a, simbolo: "🛸", dim: .5, arco: .1, dur: 320 }); ar.esplosione(d, 0xbfff8a, 7, { velocita: 1.4 }); await ar.attendi(110); }
      ar.esplosione(d, 0x7dff5a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Alessiatomica ----
    "alessiatomica:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, 1.1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0x7dff5a, simbolo: "🧪", dim: .45, arco: .5, dur: 300, ruota: 5 }); ar.esplosione(d, 0x7dff5a, 14, { velocita: 1.4 }); },
    "alessiatomica:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.7, 0)), "⚛", "#7dff5a", { n: 1, dim: .6 }); await ar.colonna(p, 0x7dffb0, { alt: 2.3 }); ar.simboli(p, "♥", "#7dffb0", { n: 3, dim: .35, su: 1.3 }); },
    "alessiatomica:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff5a"); ar.schermo("verde", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.9, 0)), "E=mc²", "#ffffff", { n: 1, dim: .5 }); await ar.attendi(350);
      for (let k = 0; k < 3; k++) { ar.proiettile(a.clone().add(V((k - 1) * .3, 1.4, 0)), d.clone().add(V((k - 1) * .1, .5, 0)), { colore: 0x7dff5a, simbolo: "🧪", dim: .45, arco: .6, dur: 320, ruota: 5 }); await ar.attendi(90); }
      await ar.attendi(250); ar.schermo("bianco", 180); ar.esplosione(d, 0x7dff5a, 60, { velocita: 3 }); ar.ondaTerra(d, 0x7dff5a, 8); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .55; },
    // ---- Ritarazzo ----
    "ritarazzo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.salto(l, { h: 1.2, dur: 300, giri: 0, colore: 0xff9a3a }); await ar.scatto(l, { k: 1, andata: 80, ritorno: 120, ruota: .3, colore: 0xff9a3a }); ar.esplosione(d, 0xff9a3a, 14, { velocita: 1.5 }); },
    "ritarazzo:1": async (ar, l) => { const p = ar.pos(l); ar.esplosione(p, 0xff9a3a, 20, { velocita: 1.2 }); await ar.salto(l, { h: 2.6, dur: 550, giri: 0, colore: 0xff6a1a }); await ar.teletrasporto(l, { colore: 0xff9a3a, dietro: false }); },
    "ritarazzo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff9a3a"); ar.schermo("velocita", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.salto(l, { h: 2.8, dur: 600, giri: 1, colore: 0xff6a1a }); ar.getto(a.clone().add(V(0, 2, 0)), d, { colore: 0xff6a1a, dur: 400, densita: 6, apertura: .2 });
      await ar.scatto(l, { k: 1.05, andata: 90, ritorno: 140, ruota: .4, colore: 0xff9a3a }); ar.esplosione(d, 0xff9a3a, 60, { velocita: 3 }); ar.ondaTerra(d, 0xff6a1a, 8); ar.scossa = .6; },
    // ---- Lolloblob ----
    "lolloblob:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 160, ritorno: 220, ruota: 0, colore: 0xff8ac8 }); ar.simboli(d, "GLOP", "#ff8ac8", { n: 1, dim: .4 }); ar.esplosione(d, 0xff8ac8, 16, { velocita: 1.2 }); },
    "lolloblob:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.getto(a.clone().add(V(0, .8, 0)), d, { colore: 0xff8ac8, dur: 420, densita: 5, apertura: .4 }); ar.simboli(d, "⬇", "#b06aff", { n: 2, dim: .4 }); },
    "lolloblob:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8ac8"); ar.schermo("rosso", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.crescita(l, { scala: 1.8, dur: 800, colore: 0xff8ac8 }); ar.simboli(a.clone().add(V(0, 2.2, 0)), "GLOOOP!", "#ff8ac8", { n: 1, dim: .6 });
      await ar.scatto(l, { k: 1.05, andata: 200, ritorno: 260, ruota: 0, colore: 0xff8ac8 }); ar.ondaTerra(d, 0xff8ac8, 11); ar.esplosione(d, 0xff8ac8, 70, { velocita: 2.6 }); ar.scossa = .7; },
    // ---- Tiziformica ----
    "tiziformica:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 90, ritorno: 120, ruota: .3, colore: 0x6a3a1a }); for (const r of [.5, -.5]) ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0x8a5a2a, rot: r, scala: .9 }); ar.esplosione(d, 0x8a5a2a, 12, { velocita: 1.4 }); },
    "tiziformica:1": async (ar, l) => { const p = ar.pos(l); ar.esplosione(p, 0xc8a06a, 28, { velocita: 1 }); ar.simboli(p, "🐜", "#ffffff", { n: 3, dim: .35 }); await ar.teletrasporto(l, { colore: 0xc8a06a }); },
    "tiziformica:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff5a"); ar.schermo("inferno", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.9, 0)), "☢", "#7dff5a", { n: 1, dim: .7 }); await ar.crescita(l, { scala: 1.4, dur: 500, colore: 0x7dff5a });
      await ar.scatto(l, { k: 1, andata: 90, ritorno: 120, ruota: .5, colore: 0x6a3a1a }); for (const r of [.4, 1.4, 2.4]) ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0x7dff5a, rot: r, scala: 1.6 });
      ar.esplosione(d, 0x7dff5a, 55, { velocita: 2.9 }); ar.simboli(d, "✖", "#ff4a5a", { n: 2, dim: .4 }); ar.scossa = .55; },
    // ---- Mauribaccello ----
    "mauribaccello:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.cloni(l, { n: 1, colore: 0x7dff5a, dur: 350 }); ar.simboli(d, "⚡", "#ffd04a", { n: 1, dim: .3, verso: ar.pos(l) }); ar.esplosione(d, 0x7dff5a, 12, { velocita: 1.4 }); },
    "mauribaccello:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(d.clone().add(V(0, 1.4, 0)), "🌱", "#7dff5a", { n: 1, dim: .7 }); await ar.attendi(300); ar.esplosione(d, 0x7dff5a, 16, { velocita: 1.2 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "mauribaccello:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff5a"); ar.schermo("verde", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.cloni(l, { n: 4, colore: 0x7dff5a, dur: 500 }); for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .97, andata: 50, ritorno: 40, ruota: k % 2 ? 1 : -1, colore: 0x7dff5a }); ar.esplosione(d, 0x7dff5a, 9, { velocita: 1.4 }); }
      ar.simboli(d.clone().add(V(0, 1.3, 0)), "👀", "#7dff5a", { n: 1, dim: .7 }); ar.esplosione(d, 0x7dff5a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Verdiego ----
    "verdiego:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 70, ritorno: 90, ruota: .6, colore: 0x7dff5a }); ar.simboli(d, "BZZT", "#7dff5a", { n: 1, dim: .35 }); ar.esplosione(d, 0x7dff5a, 12, { velocita: 1.4 }); },
    "verdiego:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 2.4, 0)), "🛸", "#ffffff", { n: 1, dim: .7 }); await ar.colonna(p, 0xbfff8a, { alt: 2.6 }); ar.simboli(p, "⬆", "#7dff5a", { n: 3, dim: .35, su: 1.3 }); },
    "verdiego:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff5a"); ar.schermo("verde", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.cloni(l, { n: 5, colore: 0x7dff5a, dur: 500 });
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((Math.random() - .5) * 1.4, 1 + Math.random() * .5, 0)), d.clone().add(V((k - 2.5) * .12, .5, 0)), { colore: 0x7dff5a, simbolo: "👽", dim: .45, arco: .5, dur: 300 }); await ar.attendi(80); }
      ar.esplosione(d, 0x7dff5a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Ludostein ----
    "ludostein:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.fulmine(a.clone().add(V(0, 1.4, 0)), d.clone().add(V(0, .6, 0)), { colore: 0x6ab8ff, volte: 1 }); ar.esplosione(d, 0x6ab8ff, 12, { velocita: 1.4 }); },
    "ludostein:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("tempesta", 900); await ar.orbita(1 - l, { colore: 0x6ab8ff, testo: "⚡", n: 4, dur: 600, raggio: .8 }); ar.simboli(d, "⬇", "#b06aff", { n: 2, dim: .4 }); },
    "ludostein:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6ab8ff"); ar.schermo("tempesta", 1900); ar.luceScena(0x0a1020, { intensita: .8, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.fulmine(a.clone().add(V((k - 2) * .2, 1.6, 0)), d.clone().add(V((k - 2) * .15, .5, 0)), { colore: k % 2 ? 0xbfe8ff : 0x6ab8ff, volte: 1 }); ar.esplosione(d, 0x6ab8ff, 7, { velocita: 1.4 }); await ar.attendi(110); }
      ar.simboli(d.clone().add(V(0, 1.4, 0)), "BOOM!", "#ffd04a", { n: 1, dim: .6 }); ar.esplosione(d, 0xffd04a, 50, { velocita: 2.7 }); ar.esplosione(d, 0x3a3a3a, 20, { velocita: 2 }); ar.scossa = .55; },
    // ---- Simonauta ----
    "simonauta:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 120, ritorno: 160, ruota: .2, colore: 0xc8c8d8 }); ar.simboli(d, "BONG", "#9ad8ff", { n: 1, dim: .35 }); ar.esplosione(d, 0xc8c8d8, 12, { velocita: 1.3 }); },
    "simonauta:1": async (ar, l) => { const p = ar.pos(l); await ar.colonna(p, 0x9ad8ff, { alt: 2.4, larg: 1.1 }); ar.simboli(p, "🛡", "#ffffff", { n: 1, dim: .5 }); },
    "simonauta:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9ad8ff"); ar.schermo("spazio", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (const n of ["3", "2", "1"]) { ar.simboli(a.clone().add(V(0, 1.8, 0)), n, "#ffffff", { n: 1, dim: .6 }); await ar.attendi(220); }
      ar.esplosione(a, 0xff9a3a, 20, { velocita: 1.2 }); await ar.salto(l, { h: 2.4, dur: 550, giri: 0, colore: 0xff9a3a }); await ar.scatto(l, { k: 1, andata: 110, ritorno: 150, ruota: .2, colore: 0xc8c8d8 });
      ar.esplosione(d, 0xff9a3a, 45, { velocita: 2.6 }); ar.ondaTerra(d, 0x9ad8ff, 6); ar.scossa = .45; },
    // ---- Auroradar ----
    "auroradar:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.ondaTerra(a, 0x7dff5a, 3); await ar.proiettile(a.clone().add(V(0, 1.1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0x7dff5a, simbolo: "●", dim: .3, arco: .1, dur: 260 }); ar.esplosione(d, 0x7dff5a, 12, { velocita: 1.4 }); },
    "auroradar:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.7, 0)), "📡", "#ffffff", { n: 1, dim: .6 }); for (let k = 0; k < 3; k++) { ar.ondaTerra(p, 0x7dff5a, 3 + k * 2); await ar.attendi(150); } ar.simboli(p, "⚡", "#ffd04a", { n: 3, dim: .35, su: 1.3 }); },
    "auroradar:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff4a4a"); ar.schermo("rosso", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.9, 0)), "🚨", "#ffffff", { n: 1, dim: .7 }); for (let k = 0; k < 3; k++) { ar.lampo(0xff3a3a, 4, d); await ar.attendi(200); }
      ar.simboli(d.clone().add(V(0, 1.3, 0)), "ALLARME!", "#ff4a4a", { n: 1, dim: .5 }); ar.esplosione(d, 0xff4a4a, 45, { velocita: 2.6 }); ar.simboli(d, "⬇", "#b06aff", { n: 2, dim: .4 }); ar.scossa = .45; },
    // ---- Urlalice ----
    "urlalice:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.simboli(a.clone().add(V(0, 1.6, 0)), "AAH!", "#ffffff", { n: 1, dim: .45 }); await ar.getto(a.clone().add(V(0, 1.2, 0)), d, { colore: 0xffd8e8, dur: 280, densita: 3 }); ar.esplosione(d, 0xffd8e8, 12, { velocita: 1.4 }); },
    "urlalice:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.simboli(a.clone().add(V(0, 1.7, 0)), "AAAAAH!", "#ff6a9a", { n: 1, dim: .55 }); for (let k = 0; k < 3; k++) { ar.ondaTerra(a.clone().add(V(0, 1.2, 0)), 0xff6a9a, 3 + k * 2); await ar.attendi(120); } ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "urlalice:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6a9a"); ar.schermo("rosso", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.9, 0)), "AAAAAAAAAH!!!", "#ff6a9a", { n: 1, dim: .55 });
      for (let k = 0; k < 6; k++) { ar.ondaTerra(a.clone().add(V(0, 1.2, 0)), 0xff6a9a, 3 + k * 1.5); ar.simboli(d.clone().add(V((Math.random() - .5), .9, 0)), "◇", "#bfe8ff", { n: 2, dim: .3 }); await ar.attendi(110); }
      ar.esplosione(d, 0xbfe8ff, 45, { velocita: 2.7 }); ar.scossa = .5; },
    // ---- Meteogiulia ----
    "meteogiulia:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, 1.1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0x8a6a5a, simbolo: "🌑", dim: .45, arco: .4, dur: 280, ruota: 5 }); ar.esplosione(d, 0xff9a3a, 12, { velocita: 1.4 }); },
    "meteogiulia:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("inferno", 900); await ar.colonna(p, 0xff6a1a, { alt: 2.4 }); ar.simboli(p, "🔥", "#ff7a2a", { n: 3, dim: .3 }); ar.simboli(p, "⬆", "#ff9a3a", { n: 2, dim: .4 }); },
    "meteogiulia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6a1a"); ar.schermo("inferno", 1900); ar.luceScena(0x3a1000, { intensita: .8, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.salto(l, { h: 3, dur: 600, giri: 2, colore: 0xff6a1a }); await ar.proiettile(d.clone().add(V(-1.5, 4, 0)), d.clone().add(V(0, .3, 0)), { colore: 0xff6a1a, simbolo: "☄", dim: 1, arco: 0, dur: 380 });
      ar.schermo("bianco", 200); ar.ondaTerra(d, 0xff6a1a, 12); ar.esplosione(d, 0xff6a1a, 65, { velocita: 3 }); ar.esplosione(d, 0x5a3a2a, 25, { velocita: 2 }); ar.scossa = .7; },
    // ================= Natale =================
    // ---- Babbo Lollo (Ultra) ----
    "babbolollo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 130, ritorno: 170, ruota: .3, colore: 0xd8283a }); ar.simboli(d, "🎁", "#ffffff", { n: 2, dim: .35 }); ar.esplosione(d, 0xd8283a, 16, { velocita: 1.5 }); },
    "babbolollo:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("oro", 1000); ar.simboli(p.clone().add(V(0, 1.9, 0)), "OH OH OH!", "#ffffff", { n: 1, dim: .6 }); await ar.crescita(l, { scala: 1.25, dur: 500, colore: 0xd8283a }); ar.colonna(p, 0xffd04a, { alt: 2.4 }); ar.simboli(p, "⬆", "#ffd04a", { n: 3, dim: .35, su: 1.3 }); },
    "babbolollo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); ar.schermo("notte", 2300); ar.luceScena(0x0a1030, { intensita: .85, dur: 2300 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 2.2, 0)), "🛷", "#ffffff", { n: 1, dim: 1 }); ar.pioggia(a, { colore: 0xffffff, testo: "❄", n: 14, dur: 900, larg: 1.4 });
      await ar.salto(l, { h: 2.6, dur: 650, giri: 0, colore: 0xffd04a });
      for (let k = 0; k < 8; k++) { ar.proiettile(a.clone().add(V((k - 3.5) * .25, 2.2, 0)), d.clone().add(V((k - 3.5) * .1, .5, 0)), { colore: [0xd8283a, 0x2a8a4a, 0xffd04a, 0x4a6ad8][k % 4], simbolo: "🎁", dim: .5, arco: .5, dur: 320, ruota: 4 }); await ar.attendi(70); }
      await ar.attendi(250); ar.schermo("bianco", 220); ar.simboli(d.clone().add(V(0, 1.5, 0)), "BUON NATALE!", "#ffd04a", { n: 1, dim: .55 });
      ar.ondaTerra(d, 0xffd04a, 11); ar.esplosione(d, 0xd8283a, 70, { velocita: 3.3 }); ar.esplosione(d, 0xffffff, 40, { velocita: 2.6 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .45 }); ar.scossa = .75; },
    // ---- Nevalessia ----
    "nevalessia:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.getto(a.clone().add(V(0, 1.2, 0)), d, { colore: 0xbfe8ff, dur: 350, densita: 5 }); ar.simboli(d, "❄", "#ffffff", { n: 3, dim: .3 }); ar.esplosione(d, 0xbfe8ff, 14, { velocita: 1.4 }); },
    "nevalessia:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("gelo", 1000); await ar.orbita(1 - l, { colore: 0xbfe8ff, testo: "❄", n: 6, dur: 650, raggio: .9 }); ar.simboli(d, "💙", "#bfe8ff", { n: 1, dim: .5 }); ar.simboli(d, "⬇", "#b06aff", { n: 2, dim: .4 }); },
    "nevalessia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#bfe8ff"); ar.schermo("gelo", 2200); ar.luceScena(0x0a2a4a, { intensita: .8, dur: 2200 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.colonna(a, 0xbfe8ff, { alt: 3, larg: 1.1 }); ar.simboli(a.clone().add(V(0, 2.1, 0)), "👑", "#dff4ff", { n: 1, dim: .8 }); await ar.attendi(350);
      ar.pioggia(d, { colore: 0xffffff, testo: "❄", n: 36, dur: 1200, larg: 2 }); await ar.getto(a.clone().add(V(0, 1.2, 0)), d, { colore: 0xbfe8ff, dur: 600, densita: 8, apertura: .5 });
      ar.schermo("bianco", 200); ar.colonna(d, 0xdff4ff, { alt: 3, larg: 1.3 }); ar.esplosione(d, 0xbfe8ff, 75, { velocita: 3.2 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .45 }); ar.scossa = .7; },
    // ---- Simokrampus ----
    "simokrampus:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 110, ritorno: 150, ruota: .5, colore: 0x5a3a2a }); for (const r of [.4, 1.2]) ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0x8a6a4a, rot: r, scala: 1.1 }); ar.esplosione(d, 0x5a3a2a, 14, { velocita: 1.5 }); },
    "simokrampus:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("rosso", 900); ar.simboli(p.clone().add(V(0, 1.8, 0)), "DLEN DLEN", "#ffd04a", { n: 1, dim: .5 }); await ar.vortice(l, { giri: 2, dur: 500, colore: 0x5a3a2a }); ar.colonna(p, 0xff4a2a, { alt: 2.3 }); ar.simboli(p, "⬆", "#ff6a4a", { n: 2, dim: .4 }); },
    "simokrampus:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a2a1a"); ar.schermo("inferno", 2100); ar.luceScena(0x2a0a00, { intensita: .9, dur: 2100 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 2.1, 0)), "🔔", "#ffd04a", { n: 3, dim: .4 }); await ar.crescita(l, { scala: 1.5, dur: 600, colore: 0x8a2a1a }); ar.ondaTerra(a, 0x8a2a1a, 6);
      await ar.scatto(l, { k: 1, andata: 110, ritorno: 150, ruota: .7, colore: 0x5a3a2a }); for (const r of [.3, 1, 1.7, 2.4]) ar.fendente(d.clone().add(V(0, .7, 0)), { colore: r > 2 ? 0xff6a2a : 0x8a6a4a, rot: r, scala: 1.8 });
      ar.schermo("bianco", 180); ar.ondaTerra(d, 0x8a2a1a, 11); ar.esplosione(d, 0x8a2a1a, 75, { velocita: 3.3 }); ar.esplosione(d, 0xff6a2a, 25, { velocita: 2.2 }); ar.scossa = .8; },
    // ---- Diegorenna ----
    "diegorenna:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 100, ritorno: 140, ruota: .3, colore: 0x8a5a2a }); ar.simboli(d, "🔔", "#ffd04a", { n: 1, dim: .3 }); ar.esplosione(d, 0x8a5a2a, 14, { velocita: 1.5 }); },
    "diegorenna:1": async (ar, l) => { const p = ar.pos(l); await ar.salto(l, { h: 2.4, dur: 550, giri: 0, colore: 0xffd04a }); ar.simboli(p, "✦", "#ffd04a", { n: 5, dim: .25 }); await ar.teletrasporto(l, { colore: 0xffd04a, dietro: false }); },
    "diegorenna:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a2a"); ar.schermo("notte", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.salto(l, { h: 2.8, dur: 600, giri: 0, colore: 0xffd04a }); ar.getto(a.clone().add(V(0, 2, 0)), d, { colore: 0xffd04a, dur: 400, densita: 5, apertura: .2 });
      await ar.scatto(l, { k: 1.05, andata: 90, ritorno: 140, ruota: .3, colore: 0x8a5a2a }); ar.esplosione(d, 0xffd04a, 55, { velocita: 2.9 }); ar.ondaTerra(d, 0x8a5a2a, 8); ar.scossa = .55; },
    // ---- Giulifana ----
    "giulifana:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, 1.1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0x2a2a2a, simbolo: "●", dim: .45, arco: .4, dur: 280, ruota: 4 }); ar.esplosione(d, 0x3a3a3a, 14, { velocita: 1.4 }); },
    "giulifana:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.salto(l, { h: 1.6, dur: 450, giri: 1, colore: 0xc8a06a }); await ar.scatto(l, { k: 1, andata: 80, ritorno: 110, ruota: .5, colore: 0xc8a06a }); ar.simboli(d, "🧹", "#ffffff", { n: 1, dim: .5 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "giulifana:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8a06a"); ar.schermo("notte", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 2, 0)), "🧦", "#ff4a4a", { n: 1, dim: .8 }); await ar.attendi(300);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .2, 1.7, 0)), d.clone().add(V((k - 2.5) * .1, .5, 0)), { colore: k % 2 ? 0x2a2a2a : 0xff8ad8, simbolo: k % 2 ? "●" : "🍬", dim: .4, arco: .6, dur: 300, ruota: 5 }); ar.esplosione(d, k % 2 ? 0x3a3a3a : 0xff8ad8, 6, { velocita: 1.3 }); await ar.attendi(100); }
      ar.esplosione(d, 0x3a3a3a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Schiaccialudo ----
    "schiaccialudo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 120, ritorno: 160, ruota: .2, colore: 0xd8283a }); ar.simboli(d, "CRAC!", "#ffd04a", { n: 1, dim: .4 }); ar.simboli(d, "🌰", "#ffffff", { n: 2, dim: .3 }); ar.esplosione(d, 0xd8283a, 12, { velocita: 1.4 }); },
    "schiaccialudo:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.8, 0)), "🎖", "#ffffff", { n: 1, dim: .6 }); await ar.colonna(p, 0xd8283a, { alt: 2.4, larg: 1.1 }); ar.simboli(p, "🛡", "#ffd04a", { n: 1, dim: .5 }); },
    "schiaccialudo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); ar.schermo("rosso", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.cloni(l, { n: 4, colore: 0xd8283a, dur: 500 }); ar.simboli(a.clone().add(V(0, 1.9, 0)), "AVANTI, MARSCH!", "#ffd04a", { n: 1, dim: .45 });
      for (let k = 0; k < 4; k++) { await ar.scatto(l, { k: .97, andata: 50, ritorno: 40, ruota: 0, colore: k % 2 ? 0xffd04a : 0xd8283a }); ar.esplosione(d, 0xd8283a, 8, { velocita: 1.4 }); }
      ar.esplosione(d, 0xd8283a, 55, { velocita: 2.9 }); ar.ondaTerra(d, 0xffd04a, 7); ar.scossa = .55; },
    // ---- Aurocometa ----
    "aurocometa:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.proiettile(a.clone().add(V(0, 1.2, 0)), d.clone().add(V(0, .5, 0)), { colore: 0xffd04a, simbolo: "⭐", dim: .45, arco: .2, dur: 260 }); ar.simboli(d, "✦", "#ffd04a", { n: 4, dim: .25 }); },
    "aurocometa:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("oro", 900); await ar.colonna(p, 0xfff2c8, { alt: 2.8, larg: 1.1 }); await ar.teletrasporto(l, { colore: 0xffd04a, dietro: false }); },
    "aurocometa:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("notte", 2000); ar.luceScena(0x0a1030, { intensita: .8, dur: 2000 }); const d = ar.pos(1 - l);
      await ar.proiettile(d.clone().add(V(-3, 4, 0)), d.clone().add(V(0, .4, 0)), { colore: 0xffd04a, simbolo: "☄", dim: 1, arco: 0, dur: 500 });
      ar.schermo("bianco", 200); ar.colonna(d, 0xfff2c8, { alt: 3.2, larg: 1.2 }); ar.esplosione(d, 0xffd04a, 65, { velocita: 3 }); ar.simboli(d, "✦", "#ffd04a", { n: 8, dim: .3 }); ar.scossa = .6; },
    // ---- Tizielfo ----
    "tizielfo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, 1.1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0x8a8a9a, simbolo: "🔨", dim: .45, arco: .4, dur: 280, ruota: 6 }); ar.esplosione(d, 0x2a8a4a, 12, { velocita: 1.4 }); },
    "tizielfo:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.7, 0)), "🧸", "#ffffff", { n: 1, dim: .6 }); await ar.orbita(l, { colore: 0x2a8a4a, testo: "🔧", n: 3, dur: 600, raggio: .8 }); ar.simboli(p, "⚡", "#ffd04a", { n: 3, dim: .35, su: 1.3 }); },
    "tizielfo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2a8a4a"); ar.schermo("verde", 1800); const a = ar.pos(l), d = ar.pos(1 - l); const g = ["🧸", "🚂", "🎲", "🎈", "🥁", "🎁"];
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .2, 1.5, 0)), d.clone().add(V((k - 2.5) * .1, .5, 0)), { colore: 0x2a8a4a, simbolo: g[k], dim: .45, arco: .5, dur: 300, ruota: 4 }); ar.esplosione(d, 0x2a8a4a, 6, { velocita: 1.3 }); await ar.attendi(100); }
      ar.esplosione(d, 0xffd04a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Pupazzenè ----
    "pupazzene:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, 1.1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0xffffff, simbolo: "●", dim: .5, arco: .4, dur: 300 }); ar.esplosione(d, 0xffffff, 18, { velocita: 1.4 }); },
    "pupazzene:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.7, 0)), "🧣", "#ff4a4a", { n: 1, dim: .6 }); await ar.colonna(p, 0xffffff, { alt: 2.4, larg: 1.1 }); ar.simboli(p, "🛡", "#bfe8ff", { n: 1, dim: .5 }); },
    "pupazzene:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#bfe8ff"); ar.schermo("gelo", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.crescita(l, { scala: 1.4, dur: 500, colore: 0xffffff }); for (let k = 0; k < 5; k++) { ar.proiettile(a.clone().add(V((k - 2) * .25, 1.6, 0)), d.clone().add(V((k - 2) * .12, .5, 0)), { colore: 0xffffff, simbolo: "●", dim: .55, arco: .6, dur: 320 }); await ar.attendi(80); }
      await ar.attendi(200); ar.ondaTerra(d, 0xffffff, 10); ar.esplosione(d, 0xffffff, 65, { velocita: 2.8 }); ar.scossa = .6; },
    // ---- Ritaconfetto ----
    "ritaconfetto:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, 1.1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0xff8ad8, simbolo: "🍬", dim: .45, arco: .3, dur: 280, ruota: 6 }); ar.esplosione(d, 0xff8ad8, 12, { velocita: 1.4 }); },
    "ritaconfetto:1": async (ar, l) => { const p = ar.pos(l); ar.pioggia(p, { colore: 0xff8ad8, testo: "🍬", n: 10, dur: 700, larg: 1 }); await ar.colonna(p, 0xffb8e8, { alt: 2.3 }); ar.simboli(p, "♥", "#ff8ad8", { n: 3, dim: .35, su: 1.3 }); },
    "ritaconfetto:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8ad8"); ar.schermo("oro", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.vortice(l, { giri: 3, dur: 650, colore: 0xff8ad8 }); ar.pioggia(d, { colore: 0xff8ad8, testo: "🍭", n: 16, dur: 800, larg: 1.3 }); await ar.attendi(500);
      ar.esplosione(d, 0xff8ad8, 50, { velocita: 2.7 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .45; },
    // ---- Scroopips ----
    "scroopips:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.simboli(a.clone().add(V(0, 1.6, 0)), "BAH!", "#c8c8d8", { n: 1, dim: .45 }); await ar.scatto(l, { k: .95, andata: 80, ritorno: 100, ruota: .3, colore: 0x4a4a5a }); ar.simboli(d, "⚡", "#ffd04a", { n: 1, dim: .3, verso: a }); },
    "scroopips:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.simboli(a.clone().add(V(0, 1.6, 0)), "💰", "#ffd04a", { n: 1, dim: .6 }); await ar.proiettile(a.clone().add(V(0, 1.2, 0)), d.clone().add(V(0, .6, 0)), { colore: 0xffd04a, simbolo: "●", dim: .35, arco: .4, dur: 280 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "scroopips:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4a4a5a"); ar.schermo("notte", 1800); ar.luceScena(0x0a0a10, { intensita: .9, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.9, 0)), "🕯", "#ffd04a", { n: 1, dim: .7 }); ar.simboli(d.clone().add(V(0, 1.4, 0)), "🎁", "#ffffff", { n: 3, dim: .4, verso: a, durata: 700 }); await ar.attendi(500);
      await ar.scatto(l, { k: 1, andata: 100, ritorno: 140, ruota: .4, colore: 0x4a4a5a }); ar.esplosione(d, 0x4a4a5a, 50, { velocita: 2.8 }); ar.simboli(d.clone().add(V(0, 1.2, 0)), "SCIOCCHEZZE!", "#c8c8d8", { n: 1, dim: .45 }); ar.scossa = .5; },
    // ---- Samuzenzero ----
    "samuzenzero:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 70, ritorno: 90, ruota: .6, colore: 0xc8743a }); ar.simboli(d, "🍪", "#ffffff", { n: 2, dim: .3 }); ar.esplosione(d, 0xc8743a, 12, { velocita: 1.4 }); },
    "samuzenzero:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.6, 0)), "NON MI PRENDI!", "#ffd04a", { n: 1, dim: .4 }); ar.esplosione(p, 0xc8743a, 16, { velocita: 1 }); await ar.teletrasporto(l, { colore: 0xc8743a }); },
    "samuzenzero:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8743a"); ar.schermo("velocita", 1700); const d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { await ar.scatto(l, { k: .97, andata: 40, ritorno: 30, ruota: k % 2 ? 1 : -1, colore: 0xc8743a }); ar.esplosione(d, 0xc8743a, 7, { velocita: 1.3 }); }
      ar.simboli(d, "🍪", "#ffffff", { n: 4, dim: .3 }); ar.esplosione(d, 0xff9a3a, 40, { velocita: 2.5 }); ar.scossa = .4; },
    // ---- Maurizampogna ----
    "maurizampogna:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.simboli(a.clone().add(V(0, 1.6, 0)), "♪", "#ffd04a", { n: 2, dim: .4 }); await ar.getto(a.clone().add(V(0, 1.1, 0)), d, { colore: 0xffd04a, dur: 300, densita: 3 }); ar.esplosione(d, 0xc8a06a, 12, { velocita: 1.4 }); },
    "maurizampogna:1": async (ar, l) => { const p = ar.pos(l); await ar.orbita(l, { colore: 0xffd04a, testo: "♫", n: 4, dur: 650, raggio: .8 }); ar.colonna(p, 0x7dffb0, { alt: 2.2 }); ar.simboli(p, "♥", "#7dffb0", { n: 3, dim: .35, su: 1.3 }); },
    "maurizampogna:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8a06a"); ar.schermo("oro", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.proiettile(a.clone().add(V(0, 1.4, 0)), d.clone().add(V((k - 2) * .15, .7, 0)), { colore: 0xffd04a, simbolo: k % 2 ? "♪" : "♫", dim: .5, arco: .4, dur: 320 }); await ar.attendi(110); }
      ar.ondaTerra(d, 0xffd04a, 7); ar.esplosione(d, 0xffd04a, 45, { velocita: 2.6 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .45; },
    // ---- Pattinalice ----
    "pattinalice:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 90, ritorno: 120, ruota: 1.2, colore: 0xd8283a }); ar.fendente(d.clone().add(V(0, .3, 0)), { colore: 0xbfe8ff, rot: 1.57, scala: .9 }); ar.esplosione(d, 0xbfe8ff, 12, { velocita: 1.4 }); },
    "pattinalice:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.vortice(l, { giri: 3, dur: 500, colore: 0xbfe8ff }); await ar.scatto(l, { k: 1, andata: 80, ritorno: 100, ruota: .3, colore: 0xd8283a }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "pattinalice:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); ar.schermo("gelo", 1800); const d = ar.pos(1 - l);
      await ar.vortice(l, { giri: 4, dur: 700, colore: 0xbfe8ff });
      for (let k = 0; k < 6; k++) { await ar.scatto(l, { k: .97, andata: 40, ritorno: 30, ruota: k % 2 ? 1.5 : -1.5, colore: 0xbfe8ff }); ar.fendente(d.clone().add(V(0, .4, 0)), { colore: 0xbfe8ff, rot: k * .5, scala: 1 }); }
      ar.esplosione(d, 0xbfe8ff, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Fioccoviky ----
    "fioccoviky:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, 1.1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0xffffff, simbolo: "❄", dim: .45, arco: .2, dur: 260, ruota: 6 }); ar.esplosione(d, 0xbfe8ff, 12, { velocita: 1.4 }); },
    "fioccoviky:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("gelo", 900); ar.pioggia(d, { colore: 0xffffff, testo: "❄", n: 14, dur: 700, larg: 1.1 }); await ar.attendi(350); ar.simboli(d, "⬇", "#b06aff", { n: 2, dim: .4 }); },
    "fioccoviky:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#bfe8ff"); ar.schermo("gelo", 1900); ar.luceScena(0x0a2a4a, { intensita: .7, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.vortice(l, { giri: 3, dur: 600, colore: 0xffffff }); for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((Math.random() - .5) * 1.2, 1.6, 0)), d.clone().add(V((k - 2.5) * .12, .5, 0)), { colore: 0xffffff, simbolo: "❄", dim: .45, arco: .3, dur: 280, ruota: 6 }); await ar.attendi(90); }
      ar.esplosione(d, 0xffffff, 50, { velocita: 2.7 }); ar.scossa = .45; },
    // ================= Rick & Morty =================
    // ---- Simorty (Ultra) ----
    "simorty:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 100, ritorno: 140, ruota: .5, colore: 0xffd04a }); ar.esplosione(d, 0xffd04a, 14, { velocita: 1.5 }); ar.simboli(d, "✦", "#b8ff7a", { n: 3, dim: .25 }); },
    "simorty:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("spazio", 1000); await ar.cloni(l, { n: 4, colore: 0xffd04a, dur: 550 }); ar.colonna(p, 0xb8ff7a, { alt: 2.4 }); ar.simboli(p, "⬆", "#b8ff7a", { n: 3, dim: .35, su: 1.3 }); },
    "simorty:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("spazio", 2300); ar.luceScena(0x0a0818, { intensita: .85, dur: 2300 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.cloni(l, { n: 6, colore: 0xffd04a, dur: 600 }); ar.simboli(a.clone().add(V(0, 2, 0)), "×100", "#ffd04a", { n: 1, dim: .6 });
      for (let k = 0; k < 8; k++) { await ar.scatto(l, { k: .97, andata: 40, ritorno: 30, ruota: k % 2 ? 1.2 : -1.2, colore: k % 2 ? 0xb8ff7a : 0xffd04a }); ar.esplosione(d, 0xffd04a, 7, { velocita: 1.4 }); }
      ar.schermo("bianco", 220); ar.ondaTerra(d, 0xb8ff7a, 11); ar.esplosione(d, 0xffd04a, 75, { velocita: 3.3 }); ar.esplosione(d, 0xb8ff7a, 30, { velocita: 2.4 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .45 }); ar.scossa = .75; },
    // ---- Rickollo ----
    "rickollo:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.raggio(a.clone().add(V(0, 1.1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0xb8ff7a, spessore: .05, dur: 200 }); ar.esplosione(d, 0xb8ff7a, 14, { velocita: 1.6 }); },
    "rickollo:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.proiettile(a.clone().add(V(0, 1.2, 0)), d.clone().add(V(0, .6, 0)), { colore: 0xb8ff7a, simbolo: "🧪", dim: .5, arco: .6, dur: 340, ruota: 5 }); ar.esplosione(d, 0xb8ff7a, 18, { velocita: 1.2 }); ar.simboli(d, "⬇", "#b06aff", { n: 2, dim: .4 }); },
    "rickollo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b8ff7a"); ar.schermo("verde", 2200); ar.luceScena(0x0a1a08, { intensita: .85, dur: 2200 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 2, 0)), "⚗", "#b8ff7a", { n: 1, dim: .9 }); ar.colonna(a, 0xb8ff7a, { alt: 2.6 }); await ar.attendi(350);
      for (let k = 0; k < 4; k++) { ar.proiettile(a.clone().add(V((k - 1.5) * .3, 1.5, 0)), d.clone().add(V((k - 1.5) * .12, .5, 0)), { colore: [0xb8ff7a, 0x6ad8ff, 0xff8ad8, 0xffd04a][k], simbolo: "🧪", dim: .45, arco: .6, dur: 330, ruota: 5 }); await ar.attendi(90); }
      await ar.attendi(250); await ar.raggio(a.clone().add(V(0, 1.2, 0)), d, { colore: 0xb8ff7a, spessore: .2, dur: 420 }); ar.schermo("bianco", 220);
      ar.colonna(d, 0xb8ff7a, { alt: 3.2, larg: 1.2 }); ar.esplosione(d, 0xb8ff7a, 80, { velocita: 3.4 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .45 }); ar.scossa = .75; },
    // ---- Diesquanch ----
    "diesquanch:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 100, ritorno: 140, ruota: .5, colore: 0xff9a3a }); for (const r of [.4, .8, 1.2]) ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xff9a3a, rot: r, scala: 1 }); ar.esplosione(d, 0xff9a3a, 14, { velocita: 1.5 }); },
    "diesquanch:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("inferno", 900); ar.simboli(p.clone().add(V(0, 1.8, 0)), "ROAAR!", "#ff9a3a", { n: 1, dim: .55 }); await ar.vortice(l, { giri: 2, dur: 500, colore: 0xff9a3a }); ar.colonna(p, 0xff9a3a, { alt: 2.3 }); ar.simboli(p, "⬆", "#ff9a3a", { n: 3, dim: .35, su: 1.3 }); },
    "diesquanch:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff9a3a"); ar.schermo("inferno", 2100); ar.luceScena(0x2a1000, { intensita: .85, dur: 2100 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.crescita(l, { scala: 1.4, dur: 500, colore: 0xff9a3a }); await ar.salto(l, { h: 2.2, dur: 550, giri: 1, colore: 0xff9a3a });
      for (let k = 0; k < 6; k++) { ar.fendente(d.clone().add(V(0, .7, 0)), { colore: k % 2 ? 0xff9a3a : 0x8a3ad8, rot: k * .55, scala: 1.8 }); await ar.attendi(90); }
      ar.schermo("bianco", 180); ar.ondaTerra(d, 0xff9a3a, 11); ar.esplosione(d, 0xff9a3a, 80, { velocita: 3.4 }); ar.simboli(d, "✖", "#ff4a5a", { n: 3, dim: .4 }); ar.scossa = .8; },
    // ---- Pippoopy ----
    "pippoopy:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 80, ritorno: 110, ruota: .8, colore: 0xffe14a }); ar.simboli(d, "🎩", "#ffffff", { n: 1, dim: .4 }); ar.esplosione(d, 0xffe14a, 12, { velocita: 1.4 }); },
    "pippoopy:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.simboli(a.clone().add(V(0, 1.7, 0)), "🎩", "#ffffff", { n: 1, dim: .6 }); await ar.attendi(300); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.simboli(d.clone().add(V(0, 1.2, 0)), "PREGO!", "#ffe14a", { n: 1, dim: .4 }); },
    "pippoopy:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffe14a"); ar.schermo("oro", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .2, 1.6, 0)), d.clone().add(V((k - 2.5) * .1, .5, 0)), { colore: [0xff4a8a, 0xffd04a, 0x4ad8ff][k % 3], simbolo: ["🎉", "🎈", "🎂"][k % 3], dim: .45, arco: .6, dur: 320, ruota: 3 }); ar.esplosione(d, 0xffe14a, 6, { velocita: 1.3 }); await ar.attendi(100); }
      ar.esplosione(d, 0xff4a8a, 50, { velocita: 2.7 }); ar.scossa = .45; },
    // ---- Seneseeks ----
    "seneseeks:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 90, ritorno: 120, ruota: .3, colore: 0x6ab8ff }); ar.simboli(d, "👋", "#ffffff", { n: 1, dim: .4 }); ar.esplosione(d, 0x6ab8ff, 12, { velocita: 1.4 }); },
    "seneseeks:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.6, 0)), "📦", "#ffffff", { n: 1, dim: .6 }); await ar.cloni(l, { n: 3, colore: 0x6ab8ff, dur: 500 }); ar.simboli(p, "⚡", "#ffd04a", { n: 3, dim: .35, su: 1.3 }); },
    "seneseeks:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6ab8ff"); ar.schermo("spazio", 1900); const d = ar.pos(1 - l);
      await ar.cloni(l, { n: 6, colore: 0x6ab8ff, dur: 550 });
      for (let k = 0; k < 6; k++) { await ar.scatto(l, { k: .97, andata: 40, ritorno: 30, ruota: k % 2 ? 1 : -1, colore: 0x6ab8ff }); ar.esplosione(d, 0x6ab8ff, 7, { velocita: 1.3 }); }
      ar.simboli(d.clone().add(V(0, 1.4, 0)), "FATTO!", "#6ab8ff", { n: 1, dim: .55 }); ar.esplosione(d, 0x6ab8ff, 55, { velocita: 2.8 }); ar.scossa = .55; },
    // ---- Alice-9000 ----
    "alice9000:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); for (const dx of [-.06, .06]) ar.raggio(a.clone().add(V(dx, 1.35, 0)), d.clone().add(V(dx, .8, 0)), { colore: 0x4ad8ff, spessore: .03, dur: 180 }); await ar.attendi(180); ar.esplosione(d, 0x4ad8ff, 14, { velocita: 1.5 }); },
    "alice9000:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("spazio", 900); for (let k = 0; k < 3; k++) { ar.ondaTerra(d, 0x4ad8ff, 2 + k * 2); await ar.attendi(150); } await ar.teletrasporto(l, { colore: 0x4ad8ff, dietro: false }); },
    "alice9000:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4ad8ff"); ar.schermo("spazio", 2000); ar.luceScena(0x0a1428, { intensita: .8, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.9, 0)), "9000", "#4ad8ff", { n: 1, dim: .6 }); ar.colonna(d, 0x4ad8ff, { alt: 2.6, larg: .6 }); await ar.attendi(400);
      await ar.raggio(a.clone().add(V(0, 1.35, 0)), d, { colore: 0x4ad8ff, spessore: .22, dur: 500 }); ar.schermo("bianco", 200);
      ar.esplosione(d, 0x4ad8ff, 65, { velocita: 3 }); ar.ondaTerra(d, 0x4ad8ff, 9); ar.scossa = .6; },
    // ---- Vikyvoid ----
    "vikyvoid:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.proiettile(a.clone().add(V(0, 1.2, 0)), d.clone().add(V(0, .6, 0)), { colore: 0xb06aff, simbolo: "●", dim: .5, arco: .3, dur: 300 }); ar.esplosione(d, 0xb06aff, 14, { velocita: 1.4 }); },
    "vikyvoid:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("incanto", 1000); await ar.orbita(1 - l, { colore: 0xb06aff, testo: "✦", n: 6, dur: 650, raggio: .9 }); ar.simboli(d, "⬇", "#b06aff", { n: 2, dim: .4 }); },
    "vikyvoid:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b06aff"); ar.schermo("incanto", 2100); ar.luceScena(0x0a0018, { intensita: .9, dur: 2100 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.9, 0)), "🌌", "#ffffff", { n: 1, dim: .8 }); await ar.vortice(1 - l, { giri: 3, dur: 800, colore: 0xb06aff });
      ar.colonna(d, 0x1a0a2a, { alt: 3, larg: 1.3 }); ar.esplosione(d, 0xb06aff, 70, { velocita: 3.1 }); ar.esplosione(d, 0xff9a3a, 20, { velocita: 2 }); ar.scossa = .65; },
    // ---- Samuzilla ----
    "samuzilla:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 150, ritorno: 200, ruota: .3, colore: 0x5aa83a }); ar.ondaTerra(d, 0x5aa83a, 3); ar.esplosione(d, 0x5aa83a, 14, { velocita: 1.5 }); },
    "samuzilla:1": async (ar, l) => { const p = ar.pos(l); await ar.colonna(p, 0x5aa83a, { alt: 2.4, larg: 1.1 }); ar.simboli(p, "🛡", "#b8ff7a", { n: 1, dim: .5 }); },
    "samuzilla:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#5aa83a"); ar.schermo("verde", 2000); ar.luceScena(0x0a1a08, { intensita: .8, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.crescita(l, { scala: 1.7, dur: 700, colore: 0x5aa83a }); ar.simboli(a.clone().add(V(0, 2.4, 0)), "GRAAAOOR!", "#b8ff7a", { n: 1, dim: .6 });
      await ar.getto(a.clone().add(V(0, 1.6, 0)), d, { colore: 0x6ad8ff, dur: 550, densita: 8, apertura: .3 });
      ar.ondaTerra(d, 0x5aa83a, 12); ar.esplosione(d, 0x6ad8ff, 60, { velocita: 3 }); ar.scossa = .75; },
    // ---- Tiziuccello ----
    "tiziuccello:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 90, ritorno: 120, ruota: .4, colore: 0x8a5a2a }); ar.simboli(d, "🪶", "#c8a06a", { n: 3, dim: .3 }); ar.esplosione(d, 0x8a5a2a, 12, { velocita: 1.4 }); },
    "tiziuccello:1": async (ar, l) => { await ar.salto(l, { h: 2.4, dur: 550, giri: 0, colore: 0xc8a06a }); await ar.teletrasporto(l, { colore: 0xc8a06a }); },
    "tiziuccello:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8a06a"); ar.schermo("notte", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.salto(l, { h: 2.6, dur: 550, giri: 0, colore: 0xc8a06a }); for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .25, 2.2, 0)), d.clone().add(V((k - 2.5) * .1, .5, 0)), { colore: 0xc8a06a, simbolo: "🪶", dim: .45, arco: .2, dur: 260 }); await ar.attendi(70); }
      await ar.scatto(l, { k: 1, andata: 90, ritorno: 120, ruota: .4, colore: 0xc8a06a }); ar.esplosione(d, 0xc8a06a, 55, { velocita: 2.9 }); ar.simboli(d, "✖", "#ff4a5a", { n: 2, dim: .4 }); ar.scossa = .55; },
    // ---- Aurorsummer ----
    "aurorsummer:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.raggio(a.clone().add(V(0, 1.1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0xff4a8a, spessore: .04, dur: 180 }); ar.esplosione(d, 0xff4a8a, 12, { velocita: 1.5 }); },
    "aurorsummer:1": async (ar, l) => { const p = ar.pos(l); ar.esplosione(p, 0xff4a8a, 16, { velocita: 1 }); await ar.teletrasporto(l, { colore: 0xff4a8a, dietro: false }); },
    "aurorsummer:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff4a8a"); ar.schermo("rosso", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.raggio(a.clone().add(V(0, 1.1, 0)), d.clone().add(V((k - 2.5) * .1, .5, 0)), { colore: k % 2 ? 0xff4a8a : 0xffd04a, spessore: .04, dur: 120 }); ar.esplosione(d, 0xff4a8a, 6, { velocita: 1.3 }); await ar.attendi(100); }
      ar.esplosione(d, 0xff4a8a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Alenessia ----
    "alenessia:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.linea(a.clone().add(V(0, .8, 0)), d.clone().add(V(0, .6, 0)), 0xff6ab8, { dur: 300, spessore: .06, onde: 3 }); ar.esplosione(d, 0xff6ab8, 12, { velocita: 1.4 }); },
    "alenessia:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.7, 0)), "👑", "#ffd04a", { n: 1, dim: .6 }); await ar.colonna(p, 0xff8ad8, { alt: 2.3 }); ar.simboli(p, "♥", "#ff8ad8", { n: 3, dim: .35, su: 1.3 }); },
    "alenessia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6ab8"); ar.schermo("incanto", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { ar.linea(a.clone().add(V((k - 1.5) * .3, .6, 0)), d.clone().add(V((k - 1.5) * .15, .6, 0)), 0xff6ab8, { dur: 450, spessore: .06, onde: 4 }); await ar.attendi(90); }
      await ar.attendi(300); ar.esplosione(d, 0xff6ab8, 50, { velocita: 2.7 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .45; },
    // ---- Ritellite ----
    "ritellite:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.ondaTerra(a.clone().add(V(0, 1.2, 0)), 0x6ab8ff, 2); await ar.raggio(a.clone().add(V(0, 1.4, 0)), d.clone().add(V(0, .5, 0)), { colore: 0x6ab8ff, spessore: .03, dur: 200 }); ar.esplosione(d, 0x6ab8ff, 12, { velocita: 1.4 }); },
    "ritellite:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.7, 0)), "📡", "#ffffff", { n: 1, dim: .6 }); await ar.colonna(p, 0x6ab8ff, { alt: 2.4, larg: 1.1 }); ar.simboli(p, "🛡", "#6ab8ff", { n: 1, dim: .5 }); },
    "ritellite:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6ab8ff"); ar.schermo("spazio", 1800); const d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 3.2, 0)), "🛰", "#ffffff", { n: 1, dim: .7 }); await ar.attendi(300); await ar.raggio(d.clone().add(V(0, 4, 0)), d, { colore: 0x6ab8ff, spessore: .2, dur: 450 });
      ar.esplosione(d, 0x6ab8ff, 45, { velocita: 2.6 }); ar.ondaTerra(d, 0x6ab8ff, 6); ar.scossa = .45; },
    // ---- Maurizord ----
    "maurizord:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 130, ritorno: 170, ruota: .2, colore: 0x5a7aa8 }); ar.simboli(d, "CLANG", "#c8d8e8", { n: 1, dim: .35 }); ar.esplosione(d, 0x5a7aa8, 12, { velocita: 1.4 }); },
    "maurizord:1": async (ar, l) => { const p = ar.pos(l); ar.esplosione(p, 0xff9a3a, 18, { velocita: 1.2 }); await ar.colonna(p, 0xff9a3a, { alt: 2.2 }); ar.simboli(p, "⬆", "#ff9a3a", { n: 2, dim: .4 }); },
    "maurizord:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#5a7aa8"); ar.schermo("tempesta", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.esplosione(a, 0xff9a3a, 25, { velocita: 1.4 }); await ar.salto(l, { h: 2.2, dur: 550, giri: 0, colore: 0xff9a3a }); await ar.scatto(l, { k: 1, andata: 110, ritorno: 150, ruota: .2, colore: 0x5a7aa8 });
      ar.ondaTerra(d, 0x5a7aa8, 9); ar.esplosione(d, 0x5a7aa8, 50, { velocita: 2.7 }); ar.scossa = .6; },
    // ---- Ludonator ----
    "ludonator:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 100, ritorno: 140, ruota: .4, colore: 0xff6a1a }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xffb84a, scala: 1.1 }); ar.esplosione(d, 0xff6a1a, 12, { velocita: 1.4 }); },
    "ludonator:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.8, 0)), "⚔", "#ffb84a", { n: 1, dim: .6 }); await ar.colonna(p, 0xff6a1a, { alt: 2.2 }); ar.simboli(p, "⬆", "#ffb84a", { n: 3, dim: .35, su: 1.3 }); },
    "ludonator:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6a1a"); ar.schermo("inferno", 1800); const d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { await ar.scatto(l, { k: .97, andata: 45, ritorno: 35, ruota: k % 2 ? 1 : -1, colore: 0xff6a1a }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xffb84a, rot: k * .6, scala: 1.2 }); }
      ar.esplosione(d, 0xff6a1a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Giuli-Tron ----
    "giulitron:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 80, ritorno: 110, ruota: 1.3, colore: 0xff8ad8 }); ar.esplosione(d, 0xff8ad8, 12, { velocita: 1.4 }); },
    "giulitron:1": async (ar, l) => { const p = ar.pos(l); await ar.vortice(l, { giri: 3, dur: 500, colore: 0xff8ad8 }); ar.simboli(p, "✦", "#ff8ad8", { n: 4, dim: .25 }); await ar.teletrasporto(l, { colore: 0xff8ad8, dietro: false }); },
    "giulitron:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8ad8"); ar.schermo("spazio", 1800); const d = ar.pos(1 - l);
      await ar.vortice(l, { giri: 4, dur: 700, colore: 0xff8ad8 }); for (let k = 0; k < 4; k++) { await ar.scatto(l, { k: .97, andata: 45, ritorno: 35, ruota: k % 2 ? 1.4 : -1.4, colore: 0xff8ad8 }); ar.esplosione(d, 0xff8ad8, 8, { velocita: 1.3 }); }
      ar.esplosione(d, 0xc8d8e8, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ================= SpongeBob =================
    // ---- Ritapuff (Ultra) ----
    "ritapuff:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 100, ritorno: 140, ruota: .3, colore: 0xff4a3a }); ar.simboli(d.clone().add(V(0, 1.2, 0)), "STOP", "#ff4a3a", { n: 1, dim: .45 }); ar.esplosione(d, 0xff4a3a, 14, { velocita: 1.5 }); },
    "ritapuff:1": async (ar, l) => { const p = ar.pos(l); await ar.crescita(l, { scala: 1.5, dur: 550, colore: 0xffe0a0 }); ar.colonna(p, 0xffe0a0, { alt: 2.3, larg: 1.2 }); ar.simboli(p, "🛡", "#ffd04a", { n: 1, dim: .5 }); },
    "ritapuff:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff4a3a"); ar.schermo("mare", 2200); ar.luceScena(0x0a2a3a, { intensita: .8, dur: 2200 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 2, 0)), "🚦", "#ffffff", { n: 1, dim: .8 }); await ar.crescita(l, { scala: 1.7, dur: 600, colore: 0xffe0a0 });
      for (let k = 0; k < 4; k++) { ar.proiettile(a.clone().add(V((k - 1.5) * .3, 1.4, 0)), d.clone().add(V((k - 1.5) * .12, .4, 0)), { colore: 0xff8a2a, simbolo: "▲", dim: .45, arco: .7, dur: 330, ruota: 4 }); await ar.attendi(90); }
      await ar.scatto(l, { k: 1, andata: 110, ritorno: 150, ruota: .3, colore: 0xff4a3a }); ar.schermo("bianco", 200);
      ar.simboli(d.clone().add(V(0, 1.5, 0)), "BOCCIATO!", "#ff4a3a", { n: 1, dim: .6 }); ar.ondaTerra(d, 0xffe0a0, 11); ar.esplosione(d, 0xff4a3a, 75, { velocita: 3.3 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .45 }); ar.scossa = .75; },
    // ---- SponAlice ----
    "sponalice:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 90, ritorno: 120, ruota: .6, colore: 0xffd93b }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xc8c8d8, scala: 1 }); ar.esplosione(d, 0xffd93b, 14, { velocita: 1.5 }); },
    "sponalice:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.8, 0)), "🍔", "#ffffff", { n: 1, dim: .7 }); await ar.colonna(p, 0xffd93b, { alt: 2.3 }); ar.simboli(p, "⬆", "#ffd93b", { n: 3, dim: .35, su: 1.3 }); },
    "sponalice:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd93b"); ar.schermo("mare", 2000); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .2, 1.5, 0)), d.clone().add(V((k - 2.5) * .1, .5, 0)), { colore: 0xffd93b, simbolo: ["🍔", "🍟", "🥤"][k % 3], dim: .45, arco: .5, dur: 300, ruota: 3 }); ar.esplosione(d, 0xffd93b, 6, { velocita: 1.3 }); await ar.attendi(100); }
      await ar.scatto(l, { k: 1, andata: 90, ritorno: 120, ruota: .8, colore: 0xffd93b }); ar.esplosione(d, 0xffd93b, 60, { velocita: 3 }); ar.simboli(d, "○", "#bfe8ff", { n: 6, dim: .35, su: 1.4 }); ar.scossa = .6; },
    // ---- Samtrick ----
    "samtrick:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 130, ritorno: 170, ruota: 1.2, colore: 0xff8a9a }); ar.simboli(d, "★", "#ff8a9a", { n: 2, dim: .35 }); ar.esplosione(d, 0xff8a9a, 14, { velocita: 1.5 }); },
    "samtrick:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.8, 0)), "🍕", "#ffffff", { n: 1, dim: .7 }); await ar.colonna(p, 0x7aff9a, { alt: 2.2 }); ar.simboli(p, "♥", "#7aff9a", { n: 3, dim: .35, su: 1.3 }); },
    "samtrick:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8a9a"); ar.schermo("mare", 2100); ar.luceScena(0x2a0a1a, { intensita: .8, dur: 2100 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.salto(l, { h: 2.8, dur: 650, giri: 2, colore: 0xff8a9a }); ar.simboli(a.clone().add(V(0, 2.6, 0)), "★", "#ff8a9a", { n: 1, dim: .9 });
      await ar.scatto(l, { k: 1, andata: 120, ritorno: 160, ruota: 2, colore: 0xff8a9a }); ar.schermo("bianco", 200);
      ar.ondaTerra(d, 0xff8a9a, 12); ar.esplosione(d, 0xff8a9a, 80, { velocita: 3.4 }); ar.esplosione(d, 0xbfe8ff, 25, { velocita: 2 }); ar.simboli(d, "✖", "#ff4a5a", { n: 3, dim: .4 }); ar.scossa = .8; },
    // ---- Ludolandese ----
    "ludolandese:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 100, ritorno: 140, ruota: .4, colore: 0x7aff9a }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0x7aff9a, scala: 1.2 }); ar.esplosione(d, 0x7aff9a, 14, { velocita: 1.4 }); },
    "ludolandese:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("verde", 900); await ar.orbita(1 - l, { colore: 0x7aff9a, testo: "☠", n: 5, dur: 600, raggio: .9 }); ar.simboli(d, "⬇", "#7aff9a", { n: 2, dim: .4 }); },
    "ludolandese:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7aff9a"); ar.schermo("verde", 2000); ar.luceScena(0x0a2a14, { intensita: .85, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 2, 0)), "⚓", "#7aff9a", { n: 1, dim: .9 }); await ar.teletrasporto(l, { colore: 0x7aff9a });
      for (let k = 0; k < 4; k++) { ar.fendente(d.clone().add(V(0, .7, 0)), { colore: 0x7aff9a, rot: k * .7, scala: 1.6 }); await ar.attendi(110); }
      ar.colonna(d, 0x7aff9a, { alt: 3, larg: 1.2 }); ar.esplosione(d, 0x7aff9a, 65, { velocita: 3 }); ar.scossa = .65; },
    // ---- Auraren ----
    "auraren:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.linea(a.clone().add(V(0, 1, 0)), d.clone().add(V(0, .6, 0)), 0x6ad8ff, { dur: 250, spessore: .05, onde: 6 }); ar.esplosione(d, 0x6ad8ff, 14, { velocita: 1.5 }); },
    "auraren:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.8, 0)), "01", "#6ad8ff", { n: 3, dim: .35, su: 1 }); await ar.colonna(p, 0x6ad8ff, { alt: 2.3 }); ar.simboli(p, "⚡", "#ffd04a", { n: 3, dim: .35, su: 1.3 }); },
    "auraren:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6ad8ff"); ar.schermo("spazio", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 2, 0)), "✓", "#7aff9a", { n: 1, dim: .8 }); for (let k = 0; k < 3; k++) { ar.ondaTerra(d, 0x6ad8ff, 2 + k * 2); await ar.attendi(140); }
      await ar.raggio(a.clone().add(V(0, 1.2, 0)), d, { colore: 0x6ad8ff, spessore: .2, dur: 450 }); ar.esplosione(d, 0x6ad8ff, 55, { velocita: 2.8 }); ar.scossa = .55; },
    // ---- Alessandy ----
    "alessandy:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); for (let k = 0; k < 3; k++) { ar.proiettile(a.clone().add(V(0, 1.1, 0)), d.clone().add(V((k - 1) * .15, .6, 0)), { colore: 0xbfe8ff, simbolo: "○", dim: .4, arco: .2, dur: 260 }); await ar.attendi(60); } await ar.attendi(200); ar.esplosione(d, 0xbfe8ff, 14, { velocita: 1.4 }); },
    "alessandy:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "○", "#bfe8ff", { n: 6, dim: .4, su: 1.4 }); await ar.teletrasporto(l, { colore: 0xbfe8ff, dietro: false }); },
    "alessandy:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8a3a"); ar.schermo("mare", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 2, 0)), "🔬", "#ffffff", { n: 1, dim: .7 }); await ar.getto(a.clone().add(V(0, 1.1, 0)), d, { colore: 0xbfe8ff, dur: 550, densita: 8, apertura: .25 });
      await ar.raggio(a.clone().add(V(0, 1.1, 0)), d, { colore: 0xff8a3a, spessore: .14, dur: 350 }); ar.esplosione(d, 0xbfe8ff, 55, { velocita: 2.8 }); ar.simboli(d, "○", "#bfe8ff", { n: 6, dim: .35, su: 1.4 }); ar.scossa = .55; },
    // ---- Diegobass ----
    "diegobass:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 150, ritorno: 200, ruota: .2, colore: 0x8aba4a }); ar.ondaTerra(d, 0x8aba4a, 3); ar.esplosione(d, 0x8aba4a, 14, { velocita: 1.4 }); },
    "diegobass:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.8, 0)), "🍔", "#ffffff", { n: 1, dim: .6 }); await ar.colonna(p, 0x7aff9a, { alt: 2.2 }); ar.simboli(p, "♥", "#7aff9a", { n: 3, dim: .35, su: 1.3 }); },
    "diegobass:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8aba4a"); ar.schermo("mare", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 2, 0)), "🔍", "#ffffff", { n: 1, dim: .8 }); await ar.attendi(300); ar.simboli(d.clone().add(V(0, 1.5, 0)), "0/10", "#ff4a5a", { n: 1, dim: .6 });
      await ar.salto(l, { h: 2, dur: 500, giri: 0, colore: 0x8aba4a }); ar.ondaTerra(d, 0x8aba4a, 9); ar.esplosione(d, 0x8aba4a, 55, { velocita: 2.8 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .6; },
    // ---- Squillollo ----
    "squillollo:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.proiettile(a.clone().add(V(0, 1.2, 0)), d.clone().add(V(0, .7, 0)), { colore: 0x9ad8c8, simbolo: "♪", dim: .5, arco: .4, dur: 320, ruota: 2 }); ar.esplosione(d, 0x9ad8c8, 12, { velocita: 1.4 }); },
    "squillollo:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); for (let k = 0; k < 5; k++) { ar.proiettile(a.clone().add(V(0, 1.3, 0)), d.clone().add(V((k - 2) * .2, 1, 0)), { colore: 0x9ad8c8, simbolo: ["♪", "♫", "♬"][k % 3], dim: .4, arco: .6, dur: 360, ruota: 2 }); await ar.attendi(80); } await ar.attendi(250); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "squillollo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9ad8c8"); ar.schermo("viola", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V(0, 1.3, 0)), d.clone().add(V((k - 2.5) * .12, .6, 0)), { colore: 0x9ad8c8, simbolo: ["♪", "♫", "♬"][k % 3], dim: .45, arco: .5, dur: 300, ruota: 2 }); ar.esplosione(d, 0x9ad8c8, 6, { velocita: 1.2 }); await ar.attendi(100); }
      ar.esplosione(d, 0x9ad8c8, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Maurilarry ----
    "maurilarry:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 110, ritorno: 150, ruota: .3, colore: 0xe84a2a }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xe84a2a, scala: 1.1 }); ar.esplosione(d, 0xe84a2a, 14, { velocita: 1.4 }); },
    "maurilarry:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.8, 0)), "💪", "#ffffff", { n: 1, dim: .6 }); await ar.colonna(p, 0xe84a2a, { alt: 2.2 }); ar.simboli(p, "⬆", "#e84a2a", { n: 3, dim: .35, su: 1.3 }); },
    "maurilarry:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e84a2a"); ar.schermo("mare", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.crescita(l, { scala: 1.4, dur: 500, colore: 0xe84a2a }); ar.simboli(a.clone().add(V(0, 2.4, 0)), "🏋", "#ffffff", { n: 1, dim: .7 });
      await ar.salto(l, { h: 2.2, dur: 550, giri: 0, colore: 0xe84a2a }); ar.ondaTerra(d, 0xe84a2a, 9); ar.esplosione(d, 0xe84a2a, 50, { velocita: 2.7 }); ar.scossa = .6; },
    // ---- Senedoodle ----
    "senedoodle:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.proiettile(a.clone().add(V(0, 1.2, 0)), d.clone().add(V(0, .6, 0)), { colore: 0xffd04a, simbolo: "✏", dim: .5, arco: .2, dur: 260, ruota: 1 }); ar.esplosione(d, 0x3a3a3a, 12, { velocita: 1.4 }); },
    "senedoodle:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("bn", 900); await ar.orbita(1 - l, { colore: 0x3a3a3a, testo: "✎", n: 5, dur: 600, raggio: .9 }); ar.simboli(d, "⬇", "#8a8a8a", { n: 2, dim: .4 }); },
    "senedoodle:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e8e8e8"); ar.schermo("bn", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.linea(a.clone().add(V((k - 2) * .25, 1.4, 0)), d.clone().add(V((k - 2) * .12, .6, 0)), 0x2a2a2a, { dur: 380, spessore: .05, onde: 5 }); await ar.attendi(80); }
      await ar.attendi(250); ar.simboli(d.clone().add(V(0, 1.4, 0)), "✎", "#2a2a2a", { n: 3, dim: .5 }); ar.esplosione(d, 0x3a3a3a, 50, { velocita: 2.7 }); ar.scossa = .5; },
    // ---- Vikyplankton ----
    "vikyplankton:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 130, ritorno: 170, ruota: .2, colore: 0x7a8a9a }); ar.simboli(d, "CLANG", "#c8d8e8", { n: 1, dim: .35 }); ar.esplosione(d, 0x7a8a9a, 12, { velocita: 1.4 }); },
    "vikyplankton:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.8, 0)), "📋", "#ffffff", { n: 1, dim: .6 }); await ar.colonna(p, 0x4aba6a, { alt: 2.2 }); ar.simboli(p, "⚡", "#ffd04a", { n: 2, dim: .35, su: 1.3 }); },
    "vikyplankton:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4aba6a"); ar.schermo("tempesta", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.crescita(l, { scala: 1.6, dur: 600, colore: 0x7a8a9a }); ar.simboli(a.clone().add(V(0, 2.4, 0)), "🤖", "#ffffff", { n: 1, dim: .7 });
      for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .97, andata: 60, ritorno: 50, ruota: .2, colore: 0x7a8a9a }); ar.esplosione(d, 0x7a8a9a, 8, { velocita: 1.3 }); }
      ar.ondaTerra(d, 0x4aba6a, 8); ar.esplosione(d, 0x4aba6a, 45, { velocita: 2.6 }); ar.scossa = .5; },
    // ---- Simokrabs ----
    "simokrabs:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 100, ritorno: 140, ruota: .3, colore: 0xe84a3a }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xe84a3a, scala: 1 }); ar.esplosione(d, 0xe84a3a, 12, { velocita: 1.4 }); },
    "simokrabs:1": async (ar, l) => { const p = ar.pos(l); await ar.colonna(p, 0xe84a3a, { alt: 2.2, larg: 1.1 }); ar.simboli(p, "🛡", "#e84a3a", { n: 1, dim: .5 }); },
    "simokrabs:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e84a3a"); ar.schermo("oro", 1800); const d = ar.pos(1 - l);
      for (let k = 0; k < 8; k++) { ar.proiettile(d.clone().add(V((k - 3.5) * .2, 3.5, 0)), d.clone().add(V((k - 3.5) * .1, .4, 0)), { colore: 0xffd04a, simbolo: "$", dim: .4, arco: 0, dur: 280, ruota: 3 }); await ar.attendi(70); }
      await ar.attendi(200); ar.esplosione(d, 0xffd04a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Giulperla ----
    "giulperla:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 80, ritorno: 110, ruota: 1, colore: 0xff8ad8 }); ar.simboli(d, "👜", "#ffffff", { n: 1, dim: .4 }); ar.esplosione(d, 0xff8ad8, 12, { velocita: 1.4 }); },
    "giulperla:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.8, 0)), "%", "#ff4a8a", { n: 3, dim: .45, su: 1 }); await ar.teletrasporto(l, { colore: 0xff8ad8, dietro: false }); },
    "giulperla:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8ad8"); ar.schermo("festa", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.proiettile(a.clone().add(V((k - 2) * .25, 1.5, 0)), d.clone().add(V((k - 2) * .12, .5, 0)), { colore: 0xff8ad8, simbolo: ["👜", "🛍", "👠"][k % 3], dim: .45, arco: .6, dur: 320, ruota: 3 }); await ar.attendi(100); }
      await ar.attendi(200); ar.esplosione(d, 0xff8ad8, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Tizigary ----
    "tizigary:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 70, ritorno: 100, ruota: 1.4, colore: 0xb86aff }); ar.esplosione(d, 0xb86aff, 12, { velocita: 1.4 }); },
    "tizigary:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.linea(a.clone().add(V(0, .2, 0)), d.clone().add(V(0, .2, 0)), 0x9ad8ff, { dur: 300, spessore: .12, onde: 2 }); ar.simboli(d, "⬇", "#9ad8ff", { n: 2, dim: .4 }); },
    "tizigary:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b86aff"); ar.schermo("velocita", 1700); const d = ar.pos(1 - l);
      await ar.salto(l, { h: 2, dur: 500, giri: 2, colore: 0xb86aff }); for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .97, andata: 45, ritorno: 35, ruota: k % 2 ? 1.4 : -1.4, colore: 0xb86aff }); ar.esplosione(d, 0xb86aff, 8, { velocita: 1.3 }); }
      ar.esplosione(d, 0xb86aff, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Pipsman ----
    "pipsman:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 100, ritorno: 140, ruota: .3, colore: 0x8a4ad8 }); ar.simboli(d, "POW", "#ffd04a", { n: 1, dim: .35 }); ar.esplosione(d, 0x8a4ad8, 12, { velocita: 1.4 }); },
    "pipsman:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.8, 0)), "⚓", "#ffd04a", { n: 1, dim: .6 }); await ar.colonna(p, 0x8a4ad8, { alt: 2.2 }); ar.simboli(p, "⬆", "#ffd04a", { n: 3, dim: .35, su: 1.3 }); },
    "pipsman:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a4ad8"); ar.schermo("viola", 1800); const d = ar.pos(1 - l);
      await ar.cloni(l, { n: 4, colore: 0x8a4ad8, dur: 500 }); for (let k = 0; k < 6; k++) { await ar.scatto(l, { k: .97, andata: 40, ritorno: 30, ruota: k % 2 ? 1 : -1, colore: 0x8a4ad8 }); ar.esplosione(d, 0x8a4ad8, 6, { velocita: 1.3 }); }
      ar.esplosione(d, 0xffd04a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ================= Winx =================
    // ---- Aurisha (Ultra) ----
    "aurisha:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.proiettile(a.clone().add(V(0, 1.2, 0)), d.clone().add(V(0, .6, 0)), { colore: 0x6ad8ff, simbolo: "💧", dim: .45, arco: .4, dur: 300 }); ar.esplosione(d, 0x6ad8ff, 16, { velocita: 1.5 }); },
    "aurisha:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("mare", 1000); for (let k = 0; k < 6; k++) { ar.proiettile(p.clone().add(V((k - 2.5) * .25, 3, 0)), p.clone().add(V((k - 2.5) * .15, .8, 0)), { colore: 0x9ad8ff, simbolo: "💧", dim: .3, arco: 0, dur: 300 }); await ar.attendi(60); } await ar.colonna(p, 0x6ad8ff, { alt: 2.4 }); ar.simboli(p, "♥", "#7affb0", { n: 3, dim: .35, su: 1.3 }); },
    "aurisha:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6ad8ff"); ar.schermo("mare", 2300); ar.luceScena(0x0a2a4a, { intensita: .85, dur: 2300 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.8, 0)), "✦", "#e8f8ff", { n: 6, dim: .3, su: 1.4 }); await ar.crescita(l, { scala: 1.4, dur: 500, colore: 0x6ad8ff });
      await ar.vortice(1 - l, { giri: 4, dur: 900, colore: 0x6ad8ff }); await ar.getto(a.clone().add(V(0, 1.2, 0)), d, { colore: 0x9ad8ff, dur: 550, densita: 9, apertura: .35 });
      ar.schermo("bianco", 200); ar.colonna(d, 0x6ad8ff, { alt: 3.2, larg: 1.3 }); ar.esplosione(d, 0x6ad8ff, 80, { velocita: 3.4 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .45 }); ar.scossa = .75; },
    // ---- Giutecna ----
    "giutecna:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.linea(a.clone().add(V(0, 1.1, 0)), d.clone().add(V(0, .6, 0)), 0xc86aff, { dur: 260, spessore: .05, onde: 7 }); ar.esplosione(d, 0xc86aff, 16, { velocita: 1.5 }); },
    "giutecna:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.8, 0)), "01", "#c86aff", { n: 4, dim: .35, su: 1.1 }); await ar.orbita(l, { colore: 0xc86aff, testo: "▣", n: 6, dur: 600, raggio: .8 }); ar.simboli(p, "⚡", "#ffd04a", { n: 3, dim: .35, su: 1.3 }); },
    "giutecna:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c86aff"); ar.schermo("spazio", 2100); ar.luceScena(0x1a0a2a, { intensita: .85, dur: 2100 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 1.8, 0)), "ERROR", "#ff4a5a", { n: 1, dim: .55 }); for (let k = 0; k < 3; k++) { ar.ondaTerra(d, 0xc86aff, 2 + k * 2.5); await ar.attendi(140); }
      for (let k = 0; k < 4; k++) { ar.linea(a.clone().add(V((k - 1.5) * .25, 1.3, 0)), d.clone().add(V((k - 1.5) * .12, .6, 0)), 0xc86aff, { dur: 380, spessore: .05, onde: 8 }); await ar.attendi(80); }
      await ar.attendi(300); ar.schermo("bianco", 200); ar.esplosione(d, 0xc86aff, 75, { velocita: 3.2 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .45 }); ar.scossa = .7; },
    // ---- Ludoriven ----
    "ludoriven:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.raggio(a.clone().add(V(0, 1, 0)), d.clone().add(V(0, .6, 0)), { colore: 0xb86aff, spessore: .04, dur: 180 }); ar.esplosione(d, 0xb86aff, 16, { velocita: 1.6 }); },
    "ludoriven:1": async (ar, l) => { const p = ar.pos(l); ar.esplosione(p, 0x6a3a8a, 18, { velocita: 1 }); await ar.teletrasporto(l, { colore: 0xb86aff, dietro: false }); },
    "ludoriven:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b86aff"); ar.schermo("notte", 2000); ar.luceScena(0x10061a, { intensita: .9, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.teletrasporto(l, { colore: 0xb86aff }); for (let k = 0; k < 5; k++) { ar.raggio(a.clone().add(V((k - 2) * .2, 1.4, 0)), d.clone().add(V((k - 2) * .1, .6, 0)), { colore: k % 2 ? 0xb86aff : 0xffffff, spessore: .04, dur: 140 }); await ar.attendi(90); }
      await ar.scatto(l, { k: 1, andata: 90, ritorno: 120, ruota: .5, colore: 0xb86aff }); ar.fendente(d.clone().add(V(0, .7, 0)), { colore: 0xb86aff, scala: 1.8 });
      ar.schermo("bianco", 180); ar.esplosione(d, 0xb86aff, 75, { velocita: 3.3 }); ar.simboli(d, "✖", "#ff4a5a", { n: 3, dim: .4 }); ar.scossa = .75; },
    // ---- Sambrandon ----
    "sambrandon:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 100, ritorno: 140, ruota: .4, colore: 0x3adc7a }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0x3adc7a, scala: 1.2 }); ar.esplosione(d, 0x3adc7a, 14, { velocita: 1.5 }); },
    "sambrandon:1": async (ar, l) => { const p = ar.pos(l); await ar.colonna(p, 0x3adc7a, { alt: 2.3 }); ar.simboli(p, "⬆", "#3adc7a", { n: 3, dim: .35, su: 1.3 }); },
    "sambrandon:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3adc7a"); ar.schermo("verde", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.colonna(a, 0x3adc7a, { alt: 2.8, larg: .5 }); await ar.attendi(300); await ar.salto(l, { h: 2.2, dur: 500, giri: 1, colore: 0x3adc7a });
      for (let k = 0; k < 3; k++) { ar.fendente(d.clone().add(V(0, .7, 0)), { colore: 0x3adc7a, rot: k * .9, scala: 1.7 }); await ar.attendi(110); }
      ar.esplosione(d, 0x3adc7a, 60, { velocita: 3 }); ar.scossa = .6; },
    // ---- Simsky ----
    "simsky:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 100, ritorno: 140, ruota: .3, colore: 0x6ab8ff }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xbfe8ff, scala: 1.1 }); ar.esplosione(d, 0x6ab8ff, 14, { velocita: 1.5 }); },
    "simsky:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.8, 0)), "👑", "#ffd04a", { n: 1, dim: .6 }); await ar.colonna(p, 0x6ab8ff, { alt: 2.3 }); ar.simboli(p, "⬆", "#6ab8ff", { n: 3, dim: .35, su: 1.3 }); },
    "simsky:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6ab8ff"); ar.schermo("tempesta", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.esplosione(a, 0xbfe8ff, 24, { velocita: 1.2 }); await ar.scatto(l, { k: 1, andata: 160, ritorno: 200, ruota: .2, colore: 0x6ab8ff });
      ar.colonna(d, 0xbfe8ff, { alt: 2.6, larg: 1 }); ar.esplosione(d, 0x6ab8ff, 60, { velocita: 3 }); ar.simboli(d, "❄", "#bfe8ff", { n: 4, dim: .3 }); ar.scossa = .6; },
    // ---- Vikbloom ----
    "vikbloom:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.proiettile(a.clone().add(V(0, 1.2, 0)), d.clone().add(V(0, .6, 0)), { colore: 0xff8a2a, simbolo: "🔥", dim: .45, arco: .3, dur: 300 }); ar.esplosione(d, 0xff8a2a, 16, { velocita: 1.5 }); },
    "vikbloom:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("inferno", 900); await ar.getto(a.clone().add(V(0, 1.2, 0)), d, { colore: 0xff6a1a, dur: 450, densita: 7, apertura: .3 }); ar.simboli(d, "🔥", "#ff8a2a", { n: 3, dim: .35 }); },
    "vikbloom:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8a2a"); ar.schermo("inferno", 2100); ar.luceScena(0x2a0a00, { intensita: .9, dur: 2100 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 2.2, 0)), "🐉", "#ffffff", { n: 1, dim: 1 }); await ar.vortice(l, { giri: 3, dur: 700, colore: 0xff8a2a });
      await ar.proiettile(a.clone().add(V(0, 1.8, 0)), d.clone().add(V(0, .6, 0)), { colore: 0xff6a1a, simbolo: "🐉", dim: .9, arco: .6, dur: 480 });
      ar.schermo("bianco", 200); ar.colonna(d, 0xff6a1a, { alt: 3, larg: 1.3 }); ar.esplosione(d, 0xff8a2a, 75, { velocita: 3.3 }); ar.ondaTerra(d, 0xff6a1a, 10); ar.scossa = .7; },
    // ---- Maurix ----
    "maurix:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.linea(a.clone().add(V(0, .8, 0)), d.clone().add(V(0, .6, 0)), 0xc8c8d8, { dur: 280, spessore: .07, onde: 3 }); ar.simboli(d, "CLANG", "#c8d8e8", { n: 1, dim: .35 }); ar.esplosione(d, 0xff4a3a, 12, { velocita: 1.4 }); },
    "maurix:1": async (ar, l) => { const p = ar.pos(l); await ar.colonna(p, 0xc8c8d8, { alt: 2.4, larg: 1.2 }); ar.simboli(p, "🛡", "#ffd04a", { n: 1, dim: .5 }); },
    "maurix:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff4a3a"); ar.schermo("rosso", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { ar.linea(a.clone().add(V(0, .6 + k * .3, 0)), d.clone().add(V(0, .4 + k * .25, 0)), 0xc8c8d8, { dur: 420, spessore: .07, onde: 3 }); await ar.attendi(100); }
      await ar.attendi(300); ar.orbita(1 - l, { colore: 0xc8c8d8, testo: "⛓", n: 5, dur: 600, raggio: .8 }); await ar.attendi(500);
      ar.esplosione(d, 0xff4a3a, 55, { velocita: 2.8 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .6; },
    // ---- Lollotor ----
    "lollotor:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.proiettile(a.clone().add(V(0, 1.1, 0)), d.clone().add(V(0, .6, 0)), { colore: 0x9a4aff, simbolo: "●", dim: .5, arco: .3, dur: 300 }); ar.esplosione(d, 0x9a4aff, 14, { velocita: 1.4 }); },
    "lollotor:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("incanto", 900); await ar.orbita(1 - l, { colore: 0x9a4aff, testo: "✦", n: 6, dur: 600, raggio: .9 }); ar.simboli(d, "⬇", "#9a4aff", { n: 2, dim: .4 }); },
    "lollotor:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9a4aff"); ar.schermo("incanto", 1900); const d = ar.pos(1 - l);
      await ar.vortice(1 - l, { giri: 3, dur: 750, colore: 0x9a4aff }); ar.colonna(d, 0x2a0a4a, { alt: 2.8, larg: 1.2 }); ar.esplosione(d, 0x9a4aff, 55, { velocita: 2.8 }); ar.scossa = .5; },
    // ---- Alistella ----
    "alistella:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.raggio(a.clone().add(V(0, 1.3, 0)), d.clone().add(V(0, .6, 0)), { colore: 0xffd04a, spessore: .05, dur: 200 }); ar.esplosione(d, 0xffd04a, 14, { velocita: 1.5 }); },
    "alistella:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("bianco", 250); ar.simboli(p.clone().add(V(0, 1.8, 0)), "☀", "#ffd04a", { n: 1, dim: .7 }); await ar.teletrasporto(l, { colore: 0xffd04a, dietro: false }); },
    "alistella:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("notte", 1900); const d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.proiettile(d.clone().add(V(-2 + k * .3, 4, 0)), d.clone().add(V((k - 2) * .12, .5, 0)), { colore: 0xffd04a, simbolo: "⭐", dim: .45, arco: 0, dur: 320, ruota: 4 }); await ar.attendi(90); }
      await ar.attendi(250); ar.esplosione(d, 0xffd04a, 55, { velocita: 2.8 }); ar.scossa = .5; },
    // ---- Ritafora ----
    "ritafora:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.linea(a.clone().add(V(0, .6, 0)), d.clone().add(V(0, .6, 0)), 0x4aba4a, { dur: 300, spessore: .06, onde: 4 }); ar.simboli(d, "🌿", "#ffffff", { n: 2, dim: .3 }); ar.esplosione(d, 0x4aba4a, 12, { velocita: 1.3 }); },
    "ritafora:1": async (ar, l) => { const p = ar.pos(l); await ar.colonna(p, 0x4aba4a, { alt: 2.3, larg: 1.2 }); ar.simboli(p, "🌸", "#ffffff", { n: 4, dim: .3, su: 1.2 }); ar.simboli(p, "🛡", "#4aba4a", { n: 1, dim: .5 }); },
    "ritafora:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8ad8"); ar.schermo("verde", 1900); const d = ar.pos(1 - l);
      ar.ondaTerra(d, 0x4aba4a, 6); for (let k = 0; k < 4; k++) { ar.colonna(d.clone().add(V((k - 1.5) * .3, 0, 0)), 0x4aba4a, { alt: 1.6 + k * .2, larg: .3 }); await ar.attendi(90); }
      ar.simboli(d.clone().add(V(0, 1.3, 0)), "🌸", "#ffffff", { n: 5, dim: .35 }); ar.esplosione(d, 0xff8ad8, 50, { velocita: 2.7 }); ar.scossa = .45; },
    // ---- Pipdark ----
    "pipdark:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 90, ritorno: 120, ruota: .6, colore: 0x8a1a2a }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xd8283e, scala: 1 }); ar.esplosione(d, 0x8a1a2a, 12, { velocita: 1.4 }); },
    "pipdark:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.simboli(a.clone().add(V(0, 1.8, 0)), "MUAHAHA", "#d8283e", { n: 1, dim: .5 }); await ar.attendi(350); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "pipdark:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283e"); ar.schermo("notte", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .2, 1.6, 0)), d.clone().add(V((k - 2.5) * .1, .5, 0)), { colore: 0x8a1a2a, simbolo: "●", dim: .4, arco: .5, dur: 300 }); ar.esplosione(d, 0xd8283e, 6, { velocita: 1.3 }); await ar.attendi(100); }
      ar.simboli(d.clone().add(V(0, 1.4, 0)), "🐉", "#ffffff", { n: 1, dim: .7 }); ar.esplosione(d, 0x8a1a2a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Tizimmy ----
    "tizimmy:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 100, ritorno: 140, ruota: .8, colore: 0xc8c8d8 }); ar.simboli(d, "🔧", "#ffffff", { n: 1, dim: .4 }); ar.esplosione(d, 0x3adc7a, 12, { velocita: 1.4 }); },
    "tizimmy:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.8, 0)), "🔋", "#ffffff", { n: 1, dim: .6 }); await ar.colonna(p, 0x3adc7a, { alt: 2.2 }); ar.simboli(p, "⚡", "#ffd04a", { n: 2, dim: .35, su: 1.3 }); },
    "tizimmy:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3adc7a"); ar.schermo("tempesta", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      for (const n of ["3", "2", "1"]) { ar.simboli(d.clone().add(V(0, 1.6, 0)), n, "#ff4a5a", { n: 1, dim: .6 }); await ar.attendi(280); }
      await ar.proiettile(a.clone().add(V(0, 1.2, 0)), d.clone().add(V(0, .5, 0)), { colore: 0x3adc7a, simbolo: "⚙", dim: .5, arco: .6, dur: 330, ruota: 6 });
      ar.schermo("bianco", 180); ar.esplosione(d, 0xff8a2a, 50, { velocita: 2.8 }); ar.ondaTerra(d, 0x3adc7a, 7); ar.scossa = .5; },
    // ---- Senroxy ----
    "senroxy:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); for (let k = 0; k < 3; k++) { ar.proiettile(a.clone().add(V(0, .4, (k - 1) * .3)), d.clone().add(V(0, .4, (k - 1) * .2)), { colore: 0x8aba4a, simbolo: "🐾", dim: .35, arco: .2, dur: 260 }); await ar.attendi(60); } await ar.attendi(200); ar.esplosione(d, 0x8aba4a, 12, { velocita: 1.4 }); },
    "senroxy:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "🦋", "#ffffff", { n: 4, dim: .3, su: 1.4 }); await ar.teletrasporto(l, { colore: 0x8aba4a, dietro: false }); },
    "senroxy:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8aba4a"); ar.schermo("verde", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .2, .5, 0)), d.clone().add(V((k - 2.5) * .1, .5, 0)), { colore: 0x8aba4a, simbolo: ["🐾", "🦋", "🐦"][k % 3], dim: .4, arco: .4, dur: 300 }); await ar.attendi(90); }
      await ar.attendi(200); ar.esplosione(d, 0x8aba4a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Diegannus ----
    "diegannus:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 110, ritorno: 150, ruota: .3, colore: 0x6a3aa8 }); ar.simboli(d, "🔱", "#ffd04a", { n: 1, dim: .4 }); ar.esplosione(d, 0x6a3aa8, 12, { velocita: 1.4 }); },
    "diegannus:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("mare", 800); await ar.colonna(p, 0x2a6ab8, { alt: 2.3 }); ar.simboli(p, "⬆", "#6ad8ff", { n: 3, dim: .35, su: 1.3 }); },
    "diegannus:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a3aa8"); ar.schermo("mare", 1900); const d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.linea(d.clone().add(V((k - 2.5) * .35, -.2, 0)), d.clone().add(V((k - 2.5) * .08, .9, 0)), 0x6a3aa8, { dur: 260, spessore: .08, onde: 2 }); ar.esplosione(d, 0x6a3aa8, 6, { velocita: 1.2 }); await ar.attendi(100); }
      ar.esplosione(d, 0x2a6ab8, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Alesmusa ----
    "alesmusa:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.proiettile(a.clone().add(V(0, 1.2, 0)), d.clone().add(V(0, .7, 0)), { colore: 0xff6ab8, simbolo: "♪", dim: .5, arco: .4, dur: 300, ruota: 2 }); ar.esplosione(d, 0xff6ab8, 12, { velocita: 1.4 }); },
    "alesmusa:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.simboli(a.clone().add(V(0, 1.8, 0)), "🎤", "#ffffff", { n: 1, dim: .5 }); for (let k = 0; k < 4; k++) { ar.proiettile(a.clone().add(V(0, 1.3, 0)), d.clone().add(V((k - 1.5) * .2, 1, 0)), { colore: 0xff6ab8, simbolo: ["♪", "♫"][k % 2], dim: .4, arco: .6, dur: 340 }); await ar.attendi(80); } await ar.attendi(200); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "alesmusa:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6ab8"); ar.schermo("viola", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V(0, 1.3, 0)), d.clone().add(V((k - 2.5) * .12, .6, 0)), { colore: k % 2 ? 0xff6ab8 : 0x9a6aff, simbolo: ["♪", "♫", "♬"][k % 3], dim: .45, arco: .5, dur: 300, ruota: 2 }); ar.esplosione(d, 0xff6ab8, 6, { velocita: 1.2 }); await ar.attendi(100); }
      ar.esplosione(d, 0xff6ab8, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ================= Ninjago =================
    // ---- Diegarmadon (Ultra) ----
    "diegarmadon:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 110, ritorno: 150, ruota: .3, colore: 0x8a4ad8 }); for (let k = 0; k < 4; k++) { ar.esplosione(d.clone().add(V((k - 1.5) * .2, .4 + (k % 2) * .4, 0)), 0x8a4ad8, 6, { velocita: 1.3 }); } ar.simboli(d, "✊", "#ffffff", { n: 2, dim: .35 }); },
    "diegarmadon:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("incanto", 1000); await ar.cloni(l, { n: 4, colore: 0x2a2a3a, dur: 550 }); ar.colonna(p, 0x8a4ad8, { alt: 2.4 }); ar.simboli(p, "⬆", "#b86aff", { n: 3, dim: .35, su: 1.3 }); },
    "diegarmadon:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a4ad8"); ar.schermo("incanto", 2300); ar.luceScena(0x0a0414, { intensita: .9, dur: 2300 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.colonna(a, 0x8a4ad8, { alt: 3, larg: .8 }); await ar.crescita(l, { scala: 1.5, dur: 600, colore: 0x8a4ad8 });
      for (let k = 0; k < 8; k++) { await ar.scatto(l, { k: .97, andata: 40, ritorno: 30, ruota: k % 2 ? 1.2 : -1.2, colore: k % 2 ? 0x8a4ad8 : 0x2a2a3a }); ar.esplosione(d.clone().add(V((k % 4 - 1.5) * .15, .3 + (k % 2) * .5, 0)), 0x8a4ad8, 7, { velocita: 1.4 }); }
      ar.schermo("bianco", 200); ar.ondaTerra(d, 0x8a4ad8, 12); ar.esplosione(d, 0x8a4ad8, 80, { velocita: 3.4 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .45 }); ar.scossa = .8; },
    // ---- Ludorro ----
    "ludorro:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 80, ritorno: 110, ruota: .5, colore: 0x5adc8c }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0x5adc8c, scala: 1.2 }); ar.esplosione(d, 0x5adc8c, 14, { velocita: 1.6 }); },
    "ludorro:1": async (ar, l) => { const p = ar.pos(l); await ar.vortice(l, { giri: 2, dur: 450, colore: 0x5adc8c }); ar.esplosione(p, 0xc8ffd8, 16, { velocita: 1 }); await ar.teletrasporto(l, { colore: 0x5adc8c, dietro: false }); },
    "ludorro:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#5adc8c"); ar.schermo("tempesta", 2100); ar.luceScena(0x0a2014, { intensita: .85, dur: 2100 }); const d = ar.pos(1 - l);
      await ar.vortice(1 - l, { giri: 5, dur: 1000, colore: 0x5adc8c }); await ar.teletrasporto(l, { colore: 0x5adc8c });
      for (let k = 0; k < 4; k++) { ar.fendente(d.clone().add(V(0, .7, 0)), { colore: k % 2 ? 0xc8ffd8 : 0x5adc8c, rot: k * .8, scala: 1.8 }); await ar.attendi(100); }
      ar.schermo("bianco", 180); ar.colonna(d, 0x5adc8c, { alt: 3.2, larg: 1.3 }); ar.esplosione(d, 0x5adc8c, 75, { velocita: 3.3 }); ar.simboli(d, "✖", "#ff4a5a", { n: 3, dim: .4 }); ar.scossa = .75; },
    // ---- Tizcole ----
    "tizcole:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 150, ritorno: 200, ruota: .2, colore: 0x8a6a3a }); ar.ondaTerra(d, 0x8a6a3a, 3); ar.esplosione(d, 0x8a6a3a, 16, { velocita: 1.5 }); },
    "tizcole:1": async (ar, l) => { const p = ar.pos(l); await ar.colonna(p, 0x8a6a3a, { alt: 2.4, larg: 1.3 }); ar.simboli(p, "🛡", "#c8a06a", { n: 1, dim: .55 }); },
    "tizcole:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8a06a"); ar.schermo("rosso", 2100); ar.luceScena(0x201008, { intensita: .85, dur: 2100 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.salto(l, { h: 2.6, dur: 600, giri: 0, colore: 0xc8a06a }); ar.schermo("bianco", 160);
      for (let k = 0; k < 3; k++) { ar.ondaTerra(a.clone().lerp(d, .4 + k * .3), 0x8a6a3a, 5 + k * 3); await ar.attendi(130); }
      for (let k = 0; k < 5; k++) ar.colonna(d.clone().add(V((k - 2) * .3, 0, 0)), 0x8a6a3a, { alt: 1.2 + (k % 2) * .6, larg: .3 });
      ar.esplosione(d, 0xc8a06a, 75, { velocita: 3.2 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .45 }); ar.scossa = .85; },
    // ---- Simoyd ----
    "simoyd:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.proiettile(a.clone().add(V(0, 1.1, 0)), d.clone().add(V(0, .6, 0)), { colore: 0x5adc5a, simbolo: "●", dim: .5, arco: .2, dur: 260 }); ar.esplosione(d, 0x5adc5a, 14, { velocita: 1.5 }); },
    "simoyd:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("verde", 900); await ar.orbita(1 - l, { colore: 0x5adc5a, testo: "✦", n: 6, dur: 600, raggio: .9 }); ar.simboli(d, "⬇", "#5adc5a", { n: 2, dim: .4 }); },
    "simoyd:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#5adc5a"); ar.schermo("verde", 2000); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.colonna(a, 0x5adc5a, { alt: 3, larg: .6 }); ar.simboli(a.clone().add(V(0, 2.2, 0)), "🐉", "#ffffff", { n: 1, dim: .9 }); await ar.attendi(400);
      await ar.raggio(a.clone().add(V(0, 1.2, 0)), d, { colore: 0x5adc5a, spessore: .22, dur: 500 }); ar.schermo("bianco", 200);
      ar.esplosione(d, 0x5adc5a, 70, { velocita: 3.1 }); ar.ondaTerra(d, 0x5adc5a, 9); ar.scossa = .65; },
    // ---- Sam-Wu ----
    "samwu:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 90, ritorno: 120, ruota: .9, colore: 0xf2c14e }); ar.esplosione(d, 0xf2c14e, 12, { velocita: 1.4 }); },
    "samwu:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.8, 0)), "🍵", "#ffffff", { n: 1, dim: .6 }); await ar.colonna(p, 0x7affb0, { alt: 2.3 }); ar.simboli(p, "♥", "#7affb0", { n: 3, dim: .35, su: 1.3 }); },
    "samwu:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); ar.schermo("oro", 1900); const d = ar.pos(1 - l);
      await ar.vortice(l, { giri: 4, dur: 750, colore: 0xf2c14e }); await ar.scatto(l, { k: 1, andata: 90, ritorno: 120, ruota: 2, colore: 0xf2c14e });
      ar.esplosione(d, 0xf2c14e, 55, { velocita: 2.8 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .55; },
    // ---- Pipthor ----
    "pipthor:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.linea(a.clone().add(V(0, .5, 0)), d.clone().add(V(0, .6, 0)), 0x8a4ad8, { dur: 300, spessore: .07, onde: 4 }); ar.simboli(d, "🐍", "#ffffff", { n: 1, dim: .4 }); ar.esplosione(d, 0x8a4ad8, 12, { velocita: 1.4 }); },
    "pipthor:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.8, 0)), "📜", "#ffffff", { n: 1, dim: .6 }); await ar.colonna(p, 0x8a4ad8, { alt: 2.2 }); ar.simboli(p, "⚡", "#ffd04a", { n: 3, dim: .35, su: 1.3 }); },
    "pipthor:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a4ad8"); ar.schermo("incanto", 1900); const d = ar.pos(1 - l);
      await ar.orbita(1 - l, { colore: 0x8a4ad8, testo: "🐍", n: 6, dur: 800, raggio: 1 }); ar.colonna(d, 0x8a4ad8, { alt: 2.4, larg: 1 });
      ar.esplosione(d, 0x8a4ad8, 55, { velocita: 2.8 }); ar.scossa = .55; },
    // ---- Ritaxal ----
    "ritaxal:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 90, ritorno: 120, ruota: .4, colore: 0xff8ad8 }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xff8ad8, scala: 1.1 }); ar.esplosione(d, 0xff8ad8, 12, { velocita: 1.4 }); },
    "ritaxal:1": async (ar, l) => { const p = ar.pos(l); await ar.colonna(p, 0x6ad8ff, { alt: 2.3, larg: 1.2 }); ar.simboli(p, "🛡", "#ff8ad8", { n: 1, dim: .5 }); },
    "ritaxal:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8ad8"); ar.schermo("spazio", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { ar.ondaTerra(d, 0xff8ad8, 2 + k * 2); await ar.attendi(130); }
      for (let k = 0; k < 4; k++) { ar.raggio(a.clone().add(V((k - 1.5) * .15, 1.2, 0)), d.clone().add(V((k - 1.5) * .1, .6, 0)), { colore: 0xff8ad8, spessore: .04, dur: 140 }); await ar.attendi(90); }
      ar.esplosione(d, 0xff8ad8, 55, { velocita: 2.8 }); ar.scossa = .55; },
    // ---- Alessylor ----
    "alessylor:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 90, ritorno: 120, ruota: .4, colore: 0xffa83a }); ar.esplosione(d, 0xffa83a, 14, { velocita: 1.4 }); },
    "alessylor:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.linea(d.clone().add(V(0, .6, 0)), a.clone().add(V(0, .8, 0)), 0xffa83a, { dur: 380, spessore: .06, onde: 5 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "alessylor:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffa83a"); ar.schermo("oro", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V(0, 1.2, 0)), d.clone().add(V((k - 2.5) * .1, .6, 0)), { colore: [0xff6a1a, 0x6ad8ff, 0x8a6a3a, 0xc8ffd8, 0x5adc5a, 0xffa83a][k], simbolo: "●", dim: .4, arco: .4, dur: 280 }); ar.esplosione(d, 0xffa83a, 6, { velocita: 1.2 }); await ar.attendi(100); }
      ar.esplosione(d, 0xffa83a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Senpheera ----
    "senpheera:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.linea(a.clone().add(V(0, .6, 0)), d.clone().add(V(0, .6, 0)), 0x4aba4a, { dur: 300, spessore: .07, onde: 5 }); ar.esplosione(d, 0x4aba4a, 12, { velocita: 1.4 }); },
    "senpheera:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.proiettile(a.clone().add(V(0, 1.2, 0)), d.clone().add(V(0, .6, 0)), { colore: 0x7aff4a, simbolo: "●", dim: .45, arco: .5, dur: 320 }); ar.simboli(d, "☠", "#7aff4a", { n: 2, dim: .35 }); },
    "senpheera:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4aba4a"); ar.schermo("verde", 1900); const d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 1.4, 0)), "🐍", "#ffffff", { n: 4, dim: .45 }); for (let k = 0; k < 5; k++) { ar.colonna(d.clone().add(V((k - 2) * .3, 0, 0)), 0x4aba4a, { alt: 1.4, larg: .25 }); await ar.attendi(80); }
      ar.esplosione(d, 0x4aba4a, 50, { velocita: 2.7 }); ar.scossa = .5; },
    // ---- Lollkai ----
    "lollkai:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 110, ritorno: 150, ruota: .3, colore: 0xff4a1a }); ar.esplosione(d, 0xff6a1a, 16, { velocita: 1.6 }); ar.simboli(d, "🔥", "#ff8a2a", { n: 1, dim: .35 }); },
    "lollkai:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("inferno", 800); await ar.colonna(p, 0xff4a1a, { alt: 2.3 }); ar.simboli(p, "⬆", "#ff8a2a", { n: 3, dim: .35, su: 1.3 }); },
    "lollkai:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff4a1a"); ar.schermo("inferno", 1900); const d = ar.pos(1 - l);
      await ar.vortice(l, { giri: 4, dur: 700, colore: 0xff4a1a }); await ar.scatto(l, { k: 1, andata: 100, ritorno: 140, ruota: 2, colore: 0xff4a1a });
      ar.colonna(d, 0xff4a1a, { alt: 2.8, larg: 1.1 }); ar.esplosione(d, 0xff8a2a, 55, { velocita: 2.8 }); ar.scossa = .55; },
    // ---- Alinya ----
    "alinya:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.getto(a.clone().add(V(0, 1.1, 0)), d.clone().add(V(0, .6, 0)), { colore: 0x4aa8ff, dur: 280, densita: 5, apertura: .15 }); ar.esplosione(d, 0x4aa8ff, 12, { velocita: 1.4 }); },
    "alinya:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("mare", 800); ar.colonna(p, 0x4aa8ff, { alt: 2.2, larg: 1.2 }); await ar.teletrasporto(l, { colore: 0x4aa8ff, dietro: false }); },
    "alinya:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4aa8ff"); ar.schermo("mare", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.ondaTerra(a, 0x4aa8ff, 4); await ar.getto(a.clone().add(V(0, 1.2, 0)), d, { colore: 0x4aa8ff, dur: 550, densita: 9, apertura: .4 });
      ar.ondaTerra(d, 0x4aa8ff, 9); ar.esplosione(d, 0x4aa8ff, 55, { velocita: 2.8 }); ar.scossa = .55; },
    // ---- Aurakita ----
    "aurakita:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 80, ritorno: 110, ruota: .5, colore: 0xbfe8ff }); ar.simboli(d, "❄", "#bfe8ff", { n: 3, dim: .3 }); ar.esplosione(d, 0xbfe8ff, 12, { velocita: 1.4 }); },
    "aurakita:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "🐺", "#ffffff", { n: 1, dim: .5 }); await ar.teletrasporto(l, { colore: 0xbfe8ff, dietro: false }); },
    "aurakita:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#bfe8ff"); ar.schermo("tempesta", 1800); const d = ar.pos(1 - l);
      for (let k = 0; k < 8; k++) { ar.proiettile(d.clone().add(V(-1.5 + k * .4, 3.6, 0)), d.clone().add(V((k - 3.5) * .1, .4, 0)), { colore: 0xbfe8ff, simbolo: "❄", dim: .35, arco: 0, dur: 300, ruota: 3 }); await ar.attendi(60); }
      await ar.attendi(200); ar.esplosione(d, 0xbfe8ff, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Giuvania ----
    "giuvania:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 110, ritorno: 150, ruota: .2, colore: 0x8a4ad8 }); ar.simboli(d, "🛡", "#f2c14e", { n: 1, dim: .4 }); ar.esplosione(d, 0x8a4ad8, 12, { velocita: 1.4 }); },
    "giuvania:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.8, 0)), "👑", "#f2c14e", { n: 1, dim: .6 }); await ar.colonna(p, 0x8a4ad8, { alt: 2.2 }); ar.simboli(p, "⬆", "#f2c14e", { n: 3, dim: .35, su: 1.3 }); },
    "giuvania:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a4ad8"); ar.schermo("viola", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .2, .8, 0)), d.clone().add(V((k - 2.5) * .1, .4, 0)), { colore: 0x8a7a6a, simbolo: "●", dim: .4, arco: 1, dur: 380, ruota: 2 }); ar.esplosione(d, 0x8a7a6a, 6, { velocita: 1.3 }); await ar.attendi(100); }
      ar.esplosione(d, 0x8a4ad8, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Maurareth ----
    "maurareth:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 80, ritorno: 110, ruota: 1.4, colore: 0x8a5a2a }); ar.esplosione(d, 0xf2c14e, 12, { velocita: 1.4 }); },
    "maurareth:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.vortice(l, { giri: 2, dur: 400, colore: 0x8a5a2a }); ar.simboli(a.clone().add(V(0, 1.8, 0)), "HIYA!", "#f2c14e", { n: 1, dim: .45 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "maurareth:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a2a"); ar.schermo("oro", 1800); const d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { await ar.scatto(l, { k: .97, andata: 40, ritorno: 30, ruota: k % 2 ? 1.4 : -1.4, colore: 0x8a5a2a }); ar.esplosione(d, 0xf2c14e, 6, { velocita: 1.3 }); }
      ar.esplosione(d, 0x8a5a2a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Vikyrumi ----
    "vikyrumi:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 80, ritorno: 110, ruota: .4, colore: 0xb86aff }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xffffff, scala: 1 }); ar.esplosione(d, 0xb86aff, 12, { velocita: 1.4 }); },
    "vikyrumi:1": async (ar, l) => { const p = ar.pos(l); ar.esplosione(p, 0xb86aff, 16, { velocita: 1 }); await ar.teletrasporto(l, { colore: 0xb86aff }); },
    "vikyrumi:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b86aff"); ar.schermo("notte", 1800); const d = ar.pos(1 - l);
      await ar.cloni(l, { n: 4, colore: 0xb86aff, dur: 500 }); await ar.teletrasporto(l, { colore: 0xb86aff });
      ar.fendente(d.clone().add(V(0, .7, 0)), { colore: 0xffffff, scala: 1.6 }); ar.esplosione(d, 0xb86aff, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ================= Minecraft =================
    // ---- Maurigolem (Ultra) ----
    "maurigolem:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 150, ritorno: 200, ruota: .2, colore: 0xc8c8c8 }); ar.ondaTerra(d, 0xc8c8c8, 3); ar.esplosione(d, 0xc8c8c8, 16, { velocita: 1.5 }); },
    "maurigolem:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.8, 0)), "🌼", "#ffffff", { n: 1, dim: .5 }); await ar.colonna(p, 0xc8c8c8, { alt: 2.4, larg: 1.3 }); ar.simboli(p, "🛡", "#e8e8e8", { n: 1, dim: .55 }); },
    "maurigolem:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8c8c8"); ar.schermo("tempesta", 2200); ar.luceScena(0x14181c, { intensita: .85, dur: 2200 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.crescita(l, { scala: 1.6, dur: 600, colore: 0xc8c8c8 }); await ar.scatto(l, { k: 1, andata: 120, ritorno: 160, ruota: .2, colore: 0xc8c8c8 });
      await ar.salto(1 - l, { h: 2.8, dur: 600, giri: 1, colore: 0xc8c8c8 }); ar.schermo("bianco", 200);
      ar.ondaTerra(d, 0xc8c8c8, 12); ar.esplosione(d, 0xc8c8c8, 80, { velocita: 3.4 }); ar.esplosione(d, 0x5aa83a, 25, { velocita: 2 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .45 }); ar.scossa = .85; },
    // ---- Pipblaze ----
    "pipblaze:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.proiettile(a.clone().add(V(0, 1.3, 0)), d.clone().add(V(0, .6, 0)), { colore: 0xff8a1a, simbolo: "🔥", dim: .5, arco: .3, dur: 300 }); ar.esplosione(d, 0xff8a1a, 16, { velocita: 1.5 }); },
    "pipblaze:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); for (let k = 0; k < 3; k++) { ar.proiettile(a.clone().add(V((k - 1) * .2, 1.3, 0)), d.clone().add(V((k - 1) * .12, .6, 0)), { colore: 0xff6a1a, simbolo: "🔥", dim: .4, arco: .3, dur: 280 }); await ar.attendi(110); } await ar.attendi(200); ar.simboli(d, "🔥", "#ff8a1a", { n: 3, dim: .35 }); },
    "pipblaze:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffb84a"); ar.schermo("inferno", 2200); ar.luceScena(0x2a1000, { intensita: .9, dur: 2200 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.orbita(l, { colore: 0xffb84a, testo: "▮", n: 8, dur: 700, raggio: .9 }); ar.colonna(a, 0xff8a1a, { alt: 2.8 });
      for (let k = 0; k < 8; k++) { ar.proiettile(a.clone().add(V((k % 4 - 1.5) * .3, 1.6, 0)), d.clone().add(V((k % 4 - 1.5) * .12, .5, 0)), { colore: 0xff6a1a, simbolo: "🔥", dim: .45, arco: .4, dur: 280 }); await ar.attendi(70); }
      await ar.attendi(250); ar.schermo("bianco", 180); ar.colonna(d, 0xff6a1a, { alt: 3, larg: 1.3 }); ar.esplosione(d, 0xff8a1a, 80, { velocita: 3.4 }); ar.scossa = .75; },
    // ---- Giulipper ----
    "giulipper:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 80, ritorno: 110, ruota: .2, colore: 0x5adc5a }); ar.simboli(d, "SSS…", "#5adc5a", { n: 1, dim: .35 }); ar.esplosione(d, 0x5adc5a, 12, { velocita: 1.4 }); },
    "giulipper:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); for (const n of ["3", "2", "1"]) { ar.simboli(a.clone().add(V(0, 1.8, 0)), n, "#ff4a5a", { n: 1, dim: .5 }); await ar.attendi(200); } ar.esplosione(d, 0xffffff, 20, { velocita: 1.6 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "giulipper:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#5adc5a"); ar.schermo("verde", 2200); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.scatto(l, { k: .9, andata: 90, ritorno: 0, ruota: 0, colore: 0x5adc5a }); await ar.crescita(l, { scala: 1.5, dur: 500, colore: 0xffffff });
      for (let k = 0; k < 6; k++) { ar.esplosione(d.clone().add(V((Math.random() - .5) * .8, .3 + Math.random() * .6, 0)), k % 2 ? 0x5adc5a : 0xffffff, 18, { velocita: 2 }); ar.schermo("bianco", 80); await ar.attendi(110); }
      ar.ondaTerra(d, 0x5adc5a, 12); ar.esplosione(d, 0x5adc5a, 85, { velocita: 3.6 }); ar.simboli(d, "BOOM", "#ffffff", { n: 1, dim: .7 }); ar.scossa = .9; },
    // ---- Simender ----
    "simender:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.getto(a.clone().add(V(0, 1.4, 0)), d.clone().add(V(0, .6, 0)), { colore: 0xc86aff, dur: 300, densita: 5, apertura: .2 }); ar.esplosione(d, 0xc86aff, 14, { velocita: 1.5 }); },
    "simender:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("incanto", 900); ar.simboli(p.clone().add(V(0, 1.9, 0)), "🎂", "#ffffff", { n: 1, dim: .55 }); await ar.colonna(p, 0xc86aff, { alt: 2.4 }); ar.simboli(p, "⬆", "#c86aff", { n: 3, dim: .35, su: 1.3 }); },
    "simender:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c86aff"); ar.schermo("incanto", 2000); ar.luceScena(0x0a0414, { intensita: .9, dur: 2000 }); const d = ar.pos(1 - l);
      await ar.salto(l, { h: 3.2, dur: 650, giri: 0, colore: 0xc86aff }); ar.simboli(d.clone().add(V(0, 2.6, 0)), "🐉", "#ffffff", { n: 1, dim: .9 });
      await ar.scatto(l, { k: 1, andata: 100, ritorno: 140, ruota: .3, colore: 0xc86aff }); ar.schermo("bianco", 180);
      ar.esplosione(d, 0xc86aff, 65, { velocita: 3 }); ar.ondaTerra(d, 0x1a1020, 9); ar.scossa = .65; },
    // ---- Senèleton ----
    "seneleton:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.proiettile(a.clone().add(V(0, 1.2, 0)), d.clone().add(V(0, .7, 0)), { colore: 0xe8e8e8, simbolo: "➶", dim: .45, arco: .15, dur: 220 }); ar.esplosione(d, 0xe8e8e8, 12, { velocita: 1.4 }); },
    "seneleton:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "🌳", "#ffffff", { n: 1, dim: .6 }); await ar.teletrasporto(l, { colore: 0xe8e8e8, dietro: false }); },
    "seneleton:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e8e8e8"); ar.schermo("notte", 1900); const d = ar.pos(1 - l);
      for (let k = 0; k < 9; k++) { ar.proiettile(d.clone().add(V(-2 + k * .25, 4, 0)), d.clone().add(V((k - 4) * .1, .5, 0)), { colore: 0xe8e8e8, simbolo: "➷", dim: .4, arco: 0, dur: 300 }); await ar.attendi(60); }
      await ar.attendi(200); ar.esplosione(d, 0xe8e8e8, 55, { velocita: 2.8 }); ar.scossa = .55; },
    // ---- Lollother ----
    "lollother:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 90, ritorno: 120, ruota: .4, colore: 0x8a4ad8 }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xc86aff, scala: 1.2 }); ar.esplosione(d, 0x8a4ad8, 14, { velocita: 1.5 }); },
    "lollother:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.8, 0)), "🧪", "#ffffff", { n: 1, dim: .5 }); ar.esplosione(p, 0x8a4ad8, 16, { velocita: 1 }); await ar.teletrasporto(l, { colore: 0x8a4ad8 }); },
    "lollother:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a4ad8"); ar.schermo("inferno", 1900); const d = ar.pos(1 - l);
      await ar.teletrasporto(l, { colore: 0x8a4ad8 }); for (let k = 0; k < 3; k++) { ar.fendente(d.clone().add(V(0, .7, 0)), { colore: k % 2 ? 0xc86aff : 0xffffff, rot: k * .8, scala: 1.7 }); await ar.attendi(110); }
      ar.simboli(d.clone().add(V(0, 1.5, 0)), "CRITICO!", "#ffd04a", { n: 1, dim: .5 }); ar.esplosione(d, 0x8a4ad8, 60, { velocita: 3 }); ar.scossa = .6; },
    // ---- Alicex ----
    "alicex:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 100, ritorno: 140, ruota: .8, colore: 0x8a8a8a }); ar.simboli(d, "⛏", "#ffffff", { n: 1, dim: .4 }); ar.esplosione(d, 0x8a8a8a, 12, { velocita: 1.4 }); },
    "alicex:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.8, 0)), "💎", "#ffffff", { n: 1, dim: .6 }); await ar.colonna(p, 0x4ae8e8, { alt: 2.2 }); ar.simboli(p, "⚡", "#ffd04a", { n: 3, dim: .35, su: 1.3 }); },
    "alicex:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4ae8e8"); ar.schermo("tempesta", 1900); const d = ar.pos(1 - l);
      for (let k = 0; k < 7; k++) { ar.proiettile(d.clone().add(V((Math.random() - .5) * 1.6, 3.6, 0)), d.clone().add(V((k - 3) * .1, .4, 0)), { colore: 0x8a8a8a, simbolo: "■", dim: .45, arco: 0, dur: 300, ruota: 2 }); await ar.attendi(70); }
      await ar.attendi(200); ar.esplosione(d, 0x8a8a8a, 55, { velocita: 2.8 }); ar.simboli(d, "💎", "#ffffff", { n: 3, dim: .3 }); ar.scossa = .55; },
    // ---- Ludobrine ----
    "ludobrine:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); for (const dx of [-.06, .06]) ar.raggio(a.clone().add(V(dx, 1.35, 0)), d.clone().add(V(dx, .8, 0)), { colore: 0xffffff, spessore: .03, dur: 180 }); await ar.attendi(180); ar.esplosione(d, 0xffffff, 12, { velocita: 1.4 }); },
    "ludobrine:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("notte", 800); await ar.teletrasporto(l, { colore: 0xffffff }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "ludobrine:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffffff"); ar.schermo("notte", 1800); const d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { await ar.teletrasporto(l, { colore: 0xffffff }); ar.esplosione(d, 0xc86aff, 6, { velocita: 1.3 }); }
      ar.esplosione(d, 0xffffff, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Diegombie ----
    "diegozombie:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 160, ritorno: 200, ruota: .1, colore: 0x5a8a4a }); ar.esplosione(d, 0x5a8a4a, 12, { velocita: 1.4 }); },
    "diegozombie:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.8, 0)), "UUUGH", "#5a8a4a", { n: 1, dim: .45 }); await ar.colonna(p, 0x5a8a4a, { alt: 2.2 }); ar.simboli(p, "⬆", "#7aba5a", { n: 3, dim: .35, su: 1.3 }); },
    "diegozombie:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#5a8a4a"); ar.schermo("notte", 1900); const d = ar.pos(1 - l);
      await ar.cloni(l, { n: 5, colore: 0x5a8a4a, dur: 600 }); for (let k = 0; k < 4; k++) { await ar.scatto(l, { k: .97, andata: 50, ritorno: 40, ruota: .1, colore: 0x5a8a4a }); ar.esplosione(d, 0x5a8a4a, 7, { velocita: 1.3 }); }
      ar.esplosione(d, 0x5a8a4a, 50, { velocita: 2.7 }); ar.scossa = .5; },
    // ---- Tiziglin ----
    "tiziglin:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 100, ritorno: 140, ruota: .4, colore: 0xffd04a }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xffd04a, scala: 1 }); ar.esplosione(d, 0xffd04a, 12, { velocita: 1.4 }); },
    "tiziglin:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.8, 0)), "🪙", "#ffd04a", { n: 1, dim: .5 }); await ar.colonna(p, 0xffd04a, { alt: 2.2 }); ar.simboli(p, "⚡", "#ffd04a", { n: 2, dim: .35, su: 1.3 }); },
    "tiziglin:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("inferno", 1800); const d = ar.pos(1 - l);
      await ar.scatto(l, { k: 1, andata: 160, ritorno: 200, ruota: .3, colore: 0xffd04a }); ar.esplosione(d, 0xffd04a, 50, { velocita: 2.7 }); ar.simboli(d, "✦", "#ffd04a", { n: 4, dim: .3 }); ar.scossa = .5; },
    // ---- Ritwitch ----
    "ritwitch:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.proiettile(a.clone().add(V(0, 1.3, 0)), d.clone().add(V(0, .6, 0)), { colore: 0xc86aff, simbolo: "🧪", dim: .45, arco: .7, dur: 340, ruota: 6 }); ar.esplosione(d, 0xc86aff, 14, { velocita: 1.3 }); },
    "ritwitch:1": async (ar, l) => { const p = ar.pos(l); ar.esplosione(p.clone().add(V(0, 1, 0)), 0xff6ab8, 18, { velocita: 1 }); await ar.colonna(p, 0xff6ab8, { alt: 2.2 }); ar.simboli(p, "♥", "#ff8ad8", { n: 3, dim: .35, su: 1.3 }); },
    "ritwitch:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c86aff"); ar.schermo("incanto", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.proiettile(a.clone().add(V((k - 2) * .2, 1.4, 0)), d.clone().add(V((k - 2) * .15, .5, 0)), { colore: [0xc86aff, 0x5adc5a, 0xff6ab8, 0x4ae8e8, 0xffd04a][k], simbolo: "🧪", dim: .4, arco: .7, dur: 330, ruota: 6 }); await ar.attendi(90); }
      await ar.attendi(300); ar.esplosione(d, 0xc86aff, 50, { velocita: 2.7 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .5; },
    // ---- Samve ----
    "samve:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 100, ritorno: 140, ruota: .3, colore: 0x4ab8e8 }); ar.esplosione(d, 0x8a5a2a, 12, { velocita: 1.4 }); ar.simboli(d, "■", "#8a5a2a", { n: 3, dim: .25 }); },
    "samve:1": async (ar, l) => { const p = ar.pos(l); for (let k = 0; k < 4; k++) { ar.simboli(p.clone().add(V((k - 1.5) * .3, .4 + (k % 2) * .3, .6)), "■", "#8a5a2a", { n: 1, dim: .4 }); await ar.attendi(80); } ar.simboli(p, "🛡", "#8a5a2a", { n: 1, dim: .5 }); },
    "samve:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4ab8e8"); ar.schermo("oro", 1800); const d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(d.clone().add(V((k - 2.5) * .25, 3.4, 0)), d.clone().add(V((k - 2.5) * .12, .4, 0)), { colore: 0x8a5a2a, simbolo: "■", dim: .45, arco: 0, dur: 280 }); await ar.attendi(80); }
      await ar.attendi(200); ar.esplosione(d, 0x8a5a2a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Alessay ----
    "alessay:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 70, ritorno: 100, ruota: 1, colore: 0x6ad8ff }); ar.esplosione(d, 0x6ad8ff, 12, { velocita: 1.4 }); },
    "alessay:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "✦", "#6ad8ff", { n: 5, dim: .25, su: 1.4 }); await ar.teletrasporto(l, { colore: 0x6ad8ff, dietro: false }); },
    "alessay:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6ad8ff"); ar.schermo("spazio", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .2, 1.6, 0)), d.clone().add(V((k - 2.5) * .1, .5, 0)), { colore: 0x6ad8ff, simbolo: ["💎", "🍎", "🗝", "⭐", "🔔", "🎵"][k], dim: .4, arco: .6, dur: 320, ruota: 3 }); await ar.attendi(90); }
      await ar.attendi(200); ar.esplosione(d, 0x6ad8ff, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Aurorillager ----
    "aurorillager:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 90, ritorno: 120, ruota: .2, colore: 0x8a5a2a }); ar.simboli(d, "💚", "#ffffff", { n: 1, dim: .35 }); ar.esplosione(d, 0x5adc8c, 12, { velocita: 1.4 }); },
    "aurorillager:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.8, 0)), "HMM", "#c8a06a", { n: 1, dim: .45 }); await ar.colonna(p, 0x5adc8c, { alt: 2.2 }); ar.simboli(p, "⬆", "#5adc8c", { n: 3, dim: .35, su: 1.3 }); },
    "aurorillager:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#5adc8c"); ar.schermo("oro", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V(0, 1.2, 0)), d.clone().add(V((k - 2.5) * .12, .5, 0)), { colore: 0x5adc8c, simbolo: "◆", dim: .4, arco: .5, dur: 300, ruota: 4 }); ar.esplosione(d, 0x5adc8c, 6, { velocita: 1.2 }); await ar.attendi(100); }
      ar.simboli(d.clone().add(V(0, 1.4, 0)), "×64", "#5adc8c", { n: 1, dim: .5 }); ar.esplosione(d, 0x5adc8c, 45, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Vikyzombie ----
    "vikyzombie:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 70, ritorno: 120, ruota: .1, colore: 0x8a8a8a }); ar.esplosione(d, 0x5a8a4a, 12, { velocita: 1.4 }); },
    "vikyzombie:1": async (ar, l) => { const p = ar.pos(l); ar.esplosione(p, 0x5a5a5a, 16, { velocita: 1 }); await ar.teletrasporto(l, { colore: 0x5a8a4a }); },
    "vikyzombie:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#5a8a4a"); ar.schermo("velocita", 1700); const d = ar.pos(1 - l);
      await ar.scatto(l, { k: 1, andata: 60, ritorno: 140, ruota: .1, colore: 0x8a8a8a }); ar.esplosione(d, 0x8a8a8a, 30, { velocita: 2 }); ar.ondaTerra(d, 0x8a8a8a, 6);
      ar.esplosione(d, 0x5a8a4a, 40, { velocita: 2.6 }); ar.scossa = .5; },
    // ================= Colori =================
    // ---- Aurormo (Ultra) ----
    "aurormo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .8, 0)), d, { colore: 0xf4f0e8, simbolo: "◆", dim: .4, arco: .3, dur: 280, ruota: 7 }); ar.esplosione(d, 0xffffff, 14, { velocita: 1.5 }); },
    "aurormo:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("bianco", 300); ar.luceScena(0xffffff, { intensita: .5, dur: 900 }); await ar.colonna(p, 0xffffff, { alt: 2.8, larg: .9 }); ar.simboli(p, "✦", "#ffffff", { n: 5, dim: .35, su: 1.4 }); },
    "aurormo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f4f0e8"); ar.schermo("bianco", 260); ar.luceScena(0xffffff, { intensita: .8, dur: 2100 }); const a = ar.pos(l), d = ar.pos(1 - l);
      const arco = [0xff2e46, 0xff9a1f, 0xffd90f, 0x3adc7a, 0x2a8adf, 0x9b4dff];
      for (const [k, c] of arco.entries()) { ar.raggio(a.clone().add(V(0, .7 + k * .12, 0)), d.clone().add(V(0, .3 + k * .1, 0)), { colore: c, spessore: .07, dur: 300 }); await ar.attendi(70); }
      await ar.attendi(200); ar.simboli(d.clone().add(V(0, 1.8, 0)), "🗿", "#ffffff", { n: 1, dim: 1 }); ar.schermo("bianco", 300); ar.ondaTerra(d, 0xffffff, 9);
      ar.esplosione(d, 0xffffff, 80, { velocita: 3.3 }); for (const c of arco) ar.esplosione(d, c, 10, { velocita: 2.4 }); ar.scossa = .65; },
    // ---- Pipscuro ----
    "pipscuro:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.teletrasporto(l, { colore: 0x2a2a3a, dietro: true }); ar.fendente(d, { colore: 0x6a6a8a, scala: 1 }); ar.esplosione(d, 0x1a1a2a, 16, { velocita: 1.6 }); },
    "pipscuro:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("buio", 1100); ar.luceScena(0x0a0a14, { intensita: .8, dur: 1100 }); await ar.vortice(l, { giri: 2, dur: 600, colore: 0x2a2a3a }); ar.simboli(p, "☾", "#fff1b8", { n: 1, dim: .5 }); },
    "pipscuro:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2a2a3a"); ar.schermo("buio", 2000); ar.luceScena(0x05050a, { intensita: .9, dur: 2000 }); const d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 2.1, 0)), "🌕", "#ffffff", { n: 1, dim: .8 }); for (let k = 0; k < 4; k++) { ar.fendente(d.clone().add(V((k % 2 ? .2 : -.2), .2 * k, 0)), { colore: 0x8a8aa8, scala: 1.2 }); await ar.attendi(140); }
      ar.getto(ar.pos(l).add(V(0, 1, 0)), d, { colore: 0x0a0a14, dur: 450, densita: 8 }); await ar.attendi(380);
      ar.esplosione(d, 0x1a1a2a, 70, { velocita: 3 }); ar.simboli(d, "⬇", "#8a8aa8", { n: 2, dim: .4 }); ar.scossa = .6; },
    // ---- Lolloblitz ----
    "lolloblitz:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.fulmine(ar.pos(l).add(V(0, 1, 0)), d, { colore: 0x2a6aff, volte: 1 }); ar.esplosione(d, 0x4fa8ff, 16, { velocita: 1.6 }); },
    "lolloblitz:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("tempesta", 900); await ar.fulmine(d.clone().add(V(0, 4, 0)), d, { colore: 0x9ad8ff, volte: 2 }); ar.simboli(d.clone().add(V(0, 1.6, 0)), "🏛", "#ffffff", { n: 1, dim: .6 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "lolloblitz:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2a6aff"); ar.schermo("tempesta", 2000); ar.luceScena(0x0a1a5a, { intensita: .7, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.fulmine(d.clone().add(V((k - 2) * .5, 4, 0)), d.clone().add(V((k - 2) * .1, .2, 0)), { colore: k % 2 ? 0x9ad8ff : 0x2a6aff, volte: 1 }); ar.schermo("bianco", 80); await ar.attendi(150); }
      ar.scatto(l, { k: 1, andata: 110, ritorno: 160, colore: 0x2a6aff }); ar.ondaTerra(d, 0x2a6aff, 9); ar.esplosione(d, 0x4fa8ff, 75, { velocita: 3.2 }); ar.scossa = .7; },
    // ---- Mauzzurro ----
    "mauzzurro:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.getto(ar.pos(l).add(V(0, .9, 0)), d, { colore: 0x4fb8ff, dur: 420, densita: 5 }); ar.esplosione(d, 0xbfe8ff, 14, { velocita: 1.5 }); },
    "mauzzurro:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("mare", 1000); ar.simboli(p.clone().add(V(0, 1.5, 0)), "⛵", "#ffffff", { n: 1, dim: .5 }); await ar.colonna(p, 0x4fb8ff, { alt: 2.4, larg: .8 }); ar.simboli(p, "🛡", "#ffffff", { n: 1, dim: .5 }); },
    "mauzzurro:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2a8adf"); ar.schermo("mare", 2000); ar.luceScena(0x0a3a8a, { intensita: .6, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { ar.ondaTerra(a.clone().lerp(d, .3 + k * .25), 0x4fb8ff, 4 + k * 2); await ar.attendi(200); }
      await ar.getto(a.clone().add(V(0, 1.2, 0)), d, { colore: 0x2a8adf, dur: 700, densita: 10, apertura: .5 }); ar.pioggia(d, { colore: 0xbfe8ff, n: 24, dur: 700, larg: 1.2 });
      ar.esplosione(d, 0x4fb8ff, 70, { velocita: 3.1 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .6; },
    // ---- Giulilla ----
    "giulilla:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .9, 0)), d, { colore: 0xc8a0ff, simbolo: "❀", dim: .4, arco: .35, dur: 300, ruota: 6 }); ar.esplosione(d, 0xc8a0ff, 14, { velocita: 1.4 }); },
    "giulilla:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("viola", 1000); await ar.getto(ar.pos(l).add(V(0, 1, 0)), d, { colore: 0xd8b8ff, dur: 550, densita: 5, apertura: .5 }); ar.simboli(d, "❀", "#c8a0ff", { n: 4, dim: .3 }); ar.simboli(d, "⬇", "#c8a0ff", { n: 2, dim: .4 }); },
    "giulilla:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b88aff"); ar.schermo("luna", 1900); ar.luceScena(0x3a1a6a, { intensita: .6, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 2.1, 0)), "🌕", "#ffffff", { n: 1, dim: .8 }); await ar.orbita(1 - l, { colore: 0xc8a0ff, testo: "❀", n: 8, dur: 900, raggio: 1.1 });
      await ar.raggio(a.clone().add(V(0, 1.1, 0)), d, { colore: 0xb88aff, spessore: .14, dur: 360 }); ar.esplosione(d, 0xc8a0ff, 65, { velocita: 3 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .5; },
    // ---- Simoborg ----
    "simoborg:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .9, 0)), d, { colore: 0x8a1a3a, simbolo: "🍷", dim: .45, arco: .3, dur: 280, ruota: 5 }); ar.esplosione(d, 0x8a1a3a, 16, { velocita: 1.6 }); },
    "simoborg:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("rosso", 900); await ar.orbita(l, { colore: 0x8a1a3a, testo: "🍇", n: 5, dur: 650, raggio: .9 }); ar.colonna(p, 0x8a1a3a, { alt: 2.3 }); ar.simboli(p, "⬆", "#ff6a8a", { n: 2, dim: .4 }); },
    "simoborg:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a1a3a"); ar.schermo("rosso", 1900); ar.luceScena(0x4a0a1a, { intensita: .7, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 2.1, 0)), "🌕", "#ff6a6a", { n: 1, dim: .8 }); await ar.salto(l, { h: 2.1, dur: 600, giri: 1, colore: 0x8a1a3a });
      ar.ondaTerra(d, 0x8a1a3a, 9); ar.esplosione(d, 0x8a1a3a, 80, { velocita: 3.2 }); ar.esplosione(d, 0xff4a6a, 30, { velocita: 2.3 }); ar.scossa = .7; },
    // ---- Vikfuchsia ----
    "vikfuchsia:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .9, 0)), d, { colore: 0xff4fd8, simbolo: "✿", dim: .4, arco: .3, dur: 260, ruota: 8 }); ar.esplosione(d, 0xff4fd8, 14, { velocita: 1.4 }); },
    "vikfuchsia:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "🌺", "#ffffff", { n: 4, dim: .35, su: 1.3 }); await ar.teletrasporto(l, { colore: 0xff4fd8, dietro: false }); },
    "vikfuchsia:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff4fd8"); ar.schermo("viola", 1800); ar.luceScena(0x6a0a4a, { intensita: .6, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 7; k++) { ar.proiettile(a.clone().add(V((k - 3) * .15, 1.2, 0)), d.clone().add(V((k - 3) * .1, .3, 0)), { colore: 0xff4fd8, simbolo: k % 2 ? "🌺" : "✿", dim: .45, arco: .5, dur: 320, ruota: 8 }); await ar.attendi(80); }
      await ar.attendi(240); ar.esplosione(d, 0xff4fd8, 65, { velocita: 3 }); ar.esplosione(d, 0xffa0e8, 25, { velocita: 2.2 }); ar.scossa = .5; },
    // ---- Diegosa ----
    "diegosa:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .9, 0)), d, { colore: 0xff8fb8, simbolo: "🌹", dim: .45, arco: .3, dur: 280 }); ar.esplosione(d, 0xff8fb8, 14, { velocita: 1.4 }); },
    "diegosa:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("festa", 1000); ar.simboli(p.clone().add(V(0, 1.5, 0)), "♛", "#ffd27a", { n: 1, dim: .5 }); await ar.colonna(p, 0xff8fb8, { alt: 2.3 }); ar.ondaTerra(p, 0xff8fb8, 3); },
    "diegosa:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8fb8"); ar.schermo("corona", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 1.9, 0)), "🌅", "#ffffff", { n: 1, dim: .8 }); await ar.scatto(l, { k: 1, andata: 130, ritorno: 150, ruota: .6, colore: 0xff8fb8 });
      ar.fendente(d, { colore: 0x3a8a3a, scala: 1.3 }); ar.esplosione(d, 0xff8fb8, 60, { velocita: 2.9 }); ar.simboli(d, "🌹", "#ffffff", { n: 3, dim: .35 }); ar.scossa = .5; },
    // ---- Ritavola ----
    "ritavola:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .9, 0)), d, { colore: 0x9b4dff, simbolo: "❀", dim: .4, arco: .35, dur: 300, ruota: 6 }); ar.esplosione(d, 0x9b4dff, 12, { velocita: 1.4 }); },
    "ritavola:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("viola", 900); await ar.orbita(l, { colore: 0x9b4dff, testo: "⚡", n: 4, dur: 600, raggio: .8 }); ar.colonna(p, 0xf2c14e, { alt: 2 }); },
    "ritavola:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9b4dff"); ar.schermo("viola", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.pioggia(d, { colore: 0xb88aff, n: 30, dur: 1000, larg: 1.3 }); for (let k = 0; k < 4; k++) { ar.simboli(d.clone().add(V((k - 1.5) * .3, 2, 0)), "❀", "#c8a0ff", { n: 1, dim: .4 }); await ar.attendi(150); }
      await ar.attendi(250); ar.esplosione(d, 0x9b4dff, 60, { velocita: 2.8 }); ar.simboli(d, "⬇", "#c8a0ff", { n: 2, dim: .4 }); ar.scossa = .45; },
    // ---- Samuarancio ----
    "samuarancio:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .9, 0)), d, { colore: 0xff9a1f, simbolo: "🍊", dim: .45, arco: .4, dur: 300, ruota: 6 }); ar.esplosione(d, 0xffb84d, 16, { velocita: 1.5 }); },
    "samuarancio:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("calore", 900); await ar.getto(ar.pos(l).add(V(0, 1, 0)), d, { colore: 0xff9a1f, dur: 500, densita: 6, apertura: .4 }); ar.esplosione(d, 0xff6a1a, 24, { velocita: 1.9 }); },
    "samuarancio:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff9a1f"); ar.schermo("sole", 1900); ar.luceScena(0x8a3a0a, { intensita: .6, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 2.1, 0)), "☀", "#ffd27a", { n: 1, dim: 1 }); for (let k = 0; k < 5; k++) { ar.proiettile(a.clone().add(V((k - 2) * .2, 1.2, 0)), d.clone().add(V((k - 2) * .12, .3, 0)), { colore: 0xff9a1f, simbolo: "🍊", dim: .5, arco: .6, dur: 340, ruota: 6 }); await ar.attendi(100); }
      await ar.attendi(260); ar.esplosione(d, 0xff9a1f, 60, { velocita: 2.9 }); ar.esplosione(d, 0xff4a1a, 30, { velocita: 2.3 }); ar.scossa = .5; },
    // ---- Ludovirde ----
    "ludovirde:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.raggio(ar.pos(l).add(V(0, 1, 0)), d, { colore: 0x3fe0c0, spessore: .06, dur: 220 }); ar.esplosione(d, 0x3fe0c0, 14, { velocita: 1.5 }); },
    "ludovirde:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("mare", 900); await ar.proiettile(ar.pos(l).add(V(0, 1.2, 0)), d, { colore: 0x9affe8, simbolo: "🪼", dim: .55, arco: .4, dur: 420 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "ludovirde:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3fe0c0"); ar.schermo("mare", 1900); ar.luceScena(0x0a4a4a, { intensita: .65, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 10; k++) ar.simboli(a.clone().add(V((Math.random() - .5) * 2, Math.random() * .5, 0)), "○", "#9affe8", { n: 1, dim: .25, su: 2 });
      await ar.attendi(300); await ar.raggio(a.clone().add(V(0, 1.1, 0)), d, { colore: 0x3fe0c0, spessore: .18, dur: 450 }); ar.ondaTerra(d, 0x3fe0c0, 7);
      ar.esplosione(d, 0x3fe0c0, 65, { velocita: 3 }); ar.scossa = .5; },
    // ---- Alessiallo ----
    "alessiallo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .9, 0)), d, { colore: 0xffd21a, simbolo: "🌻", dim: .45, arco: .3, dur: 280, ruota: 6 }); ar.esplosione(d, 0xffd21a, 12, { velocita: 1.4 }); },
    "alessiallo:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("sole", 900); await ar.colonna(p, 0xffd21a, { alt: 2.3, larg: .8 }); ar.simboli(p, "🛡", "#ffffff", { n: 1, dim: .5 }); },
    "alessiallo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd21a"); ar.schermo("sole", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .18, 1.1, 0)), d.clone().add(V((k - 2.5) * .1, .3, 0)), { colore: 0xffd21a, simbolo: "🌻", dim: .45, arco: .5, dur: 320, ruota: 5 }); await ar.attendi(90); }
      await ar.attendi(240); ar.esplosione(d, 0xffd21a, 55, { velocita: 2.8 }); ar.scossa = .45; },
    // ---- Aliverde ----
    "aliverde:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .9, 0)), d, { colore: 0xe8ff7a, simbolo: "✦", dim: .35, arco: .25, dur: 260 }); ar.simboli(d, "⚡", "#e8ff7a", { n: 1, dim: .35 }); ar.esplosione(d, 0x3adc7a, 12, { velocita: 1.4 }); },
    "aliverde:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("verde", 900); ar.pioggia(d, { colore: 0xc8fff0, n: 26, dur: 700, larg: .8 }); await ar.attendi(450); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "aliverde:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3adc7a"); ar.schermo("verde", 1800); ar.luceScena(0x0a4a2a, { intensita: .6, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.orbita(1 - l, { colore: 0xe8ff7a, testo: "✦", n: 10, dur: 900, raggio: 1.1 }); ar.getto(a.clone().add(V(0, 1, 0)), d, { colore: 0x3adc7a, dur: 450, densita: 6 }); await ar.attendi(400);
      ar.esplosione(d, 0x3adc7a, 55, { velocita: 2.8 }); ar.simboli(d, "⚡", "#e8ff7a", { n: 1, dim: .4 }); ar.scossa = .45; },
    // ---- Tizianverde ----
    "tizianverde:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 120, ritorno: 160, ruota: .8, colore: 0x8ad83a }); ar.fendente(d, { colore: 0x8ad83a, scala: .9 }); ar.esplosione(d, 0x8ad83a, 12, { velocita: 1.4 }); },
    "tizianverde:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.getto(ar.pos(l).add(V(0, 1, 0)), d, { colore: 0xa6e22e, dur: 450, densita: 5, apertura: .5 }); ar.simboli(d, "🍃", "#ffffff", { n: 4, dim: .3 }); ar.simboli(d, "⬇", "#a6e22e", { n: 2, dim: .4 }); },
    "tizianverde:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8ad83a"); ar.schermo("verde", 1700); const d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.fendente(d.clone().add(V((k % 2 ? .2 : -.2), .1 * k, 0)), { colore: k % 2 ? 0xa6e22e : 0x3a8a1a, scala: 1 }); ar.simboli(d, "🍃", "#ffffff", { n: 1, dim: .3 }); await ar.attendi(110); }
      ar.esplosione(d, 0x8ad83a, 55, { velocita: 2.8 }); ar.scossa = .45; },
    // ---- Senèocra ----
    "seneocra:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .8, 0)), d, { colore: 0xc8902a, simbolo: "●", dim: .4, arco: .4, dur: 300 }); ar.esplosione(d, 0xc8902a, 14, { velocita: 1.4 }); },
    "seneocra:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("sole", 900); await ar.colonna(p, 0xe8b04a, { alt: 2.2 }); ar.simboli(p, "♥", "#7dffb0", { n: 3, dim: .35, su: 1.3 }); },
    "seneocra:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8902a"); ar.schermo("polvere", 1700); ar.luceScena(0x6a3a0a, { intensita: .55, dur: 1700 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 2, 0)), "🌅", "#ffffff", { n: 1, dim: .8 }); await ar.ondaTerra(a, 0xc8902a, 4); await ar.raggio(a.clone().add(V(0, 1, 0)), d, { colore: 0xe8b04a, spessore: .14, dur: 380 });
      ar.esplosione(d, 0xc8902a, 55, { velocita: 2.8 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .45; },
    // ================= Dei Inutili =================
    // ---- Lollimpo (Ultra) ----
    "lollimpo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .8, 0)), d, { colore: 0x2a2a3a, simbolo: "📺", dim: .45, arco: .35, dur: 300, ruota: 6 }); ar.esplosione(d, 0x9b6ac8, 14, { velocita: 1.5 }); },
    "lollimpo:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("luna", 1100); ar.simboli(p.clone().add(V(0, 1.4, 0)), "5 MIN…", "#ffffff", { n: 1, dim: .5 }); await ar.orbita(l, { colore: 0xffffff, testo: "z", n: 5, dur: 700, raggio: .9 }); ar.colonna(p, 0x9b6ac8, { alt: 2.2 }); },
    "lollimpo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7a3aa8"); ar.schermo("buio", 2100); ar.luceScena(0x4a1a6a, { intensita: .7, dur: 2100 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.7, 0)), "NON MI ALZO", "#ffe08a", { n: 1, dim: .55 }); ar.simboli(d.clone().add(V(0, 2.4, 0)), "🛋", "#ffffff", { n: 1, dim: 1.1 }); await ar.attendi(380);
      await ar.vortice(1 - l, { giri: 2, dur: 650, colore: 0x9b6ac8 }); ar.schermo("bianco", 220); ar.ondaTerra(d, 0x7a3aa8, 8);
      ar.esplosione(d, 0x9b6ac8, 80, { velocita: 3.2 }); ar.esplosione(d, 0xf2c14e, 35, { velocita: 2.3 }); ar.simboli(d, "💤", "#ffffff", { n: 3, dim: .45, su: 1.4 }); ar.scossa = .7; },
    // ---- Vikyber ----
    "vikyber:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .9, 0)), d, { colore: 0xff4a6a, simbolo: "🔔", dim: .45, arco: .2, dur: 240 }); ar.simboli(d, "!", "#ff4a6a", { n: 3, dim: .35 }); ar.esplosione(d, 0xff4a6a, 12, { velocita: 1.4 }); },
    "vikyber:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("codice", 1100); for (let k = 0; k < 5; k++) { ar.simboli(d.clone().add(V((k - 2) * .35, 1.6 + (k % 2) * .3, 0)), "▭", "#bfe8ff", { n: 1, dim: .45 }); await ar.attendi(90); } ar.colonna(d, 0x4fc3ff, { alt: 2.4 }); ar.simboli(d, "⬇", "#4fc3ff", { n: 2, dim: .4 }); },
    "vikyber:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fc3ff"); ar.schermo("allarme", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 1.8, 0)), "ERRORE 404", "#ff4a6a", { n: 1, dim: .55 });
      for (let k = 0; k < 5; k++) { ar.fulmine(a.clone().add(V(0, 1, 0)), d.clone().add(V((k - 2) * .15, .3, 0)), { colore: [0x4fc3ff, 0xff4a6a, 0xffe08a, 0x7dffb0, 0xff7ab8][k], volte: 1 }); ar.simboli(d, ["📱", "💬", "🎮", "🔋", "📶"][k], "#ffffff", { n: 1, dim: .4 }); await ar.attendi(140); }
      ar.schermo("bn", 300); ar.esplosione(d, 0x4fc3ff, 65, { velocita: 3 }); ar.scossa = .55; },
    // ---- Pipposeidon ----
    "pipposeidon:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.getto(ar.pos(l).add(V(0, 1, 0)), d, { colore: 0x8ad8ff, dur: 420, densita: 5 }); ar.esplosione(d, 0xbfe8ff, 14, { velocita: 1.5 }); },
    "pipposeidon:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("mare", 1000); ar.pioggia(d, { colore: 0xbfe8ff, n: 26, dur: 800, larg: 1 }); await ar.attendi(500); ar.simboli(d, "❄", "#bfe8ff", { n: 4, dim: .35 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "pipposeidon:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fa8ff"); ar.schermo("mare", 2100); ar.luceScena(0x1a4a8a, { intensita: .6, dur: 2100 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.6, 0)), "ANCORA 5 MINUTI!", "#bfe8ff", { n: 1, dim: .5 }); ar.simboli(a.clone().add(V(.5, .3, 0)), "🦆", "#ffffff", { n: 1, dim: .5 });
      ar.pioggia(d, { colore: 0x8ad8ff, n: 40, dur: 1300, larg: 1.6 }); await ar.getto(a.clone().add(V(0, 1.2, 0)), d, { colore: 0x4fa8ff, dur: 900, densita: 9, dimensione: .22 });
      ar.ondaTerra(d, 0x4fa8ff, 8); ar.esplosione(d, 0x8ad8ff, 75, { velocita: 3.1 }); ar.scossa = .6; },
    // ---- Alicronos ----
    "alicronos:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .8, 0)), d, { colore: 0xf2c14e, simbolo: "⌛", dim: .45, arco: .3, dur: 300, ruota: 6 }); ar.esplosione(d, 0xf2c14e, 12, { velocita: 1.4 }); },
    "alicronos:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("dorato", 1000); ar.simboli(d.clone().add(V(0, 1.6, 0)), "TRA 5 MIN…", "#ffe08a", { n: 1, dim: .5 }); await ar.vortice(1 - l, { giri: 2, dur: 600, colore: 0xf2c14e }); ar.simboli(d, "⬇", "#f2c14e", { n: 2, dim: .4 }); },
    "alicronos:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); ar.schermo("bn", 1900); ar.luceScena(0x5a4a2a, { intensita: .6, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 2, 0)), "🕰", "#ffffff", { n: 1, dim: 1 }); await ar.orbita(1 - l, { colore: 0xf2c14e, testo: "⌛", n: 6, dur: 900, raggio: 1.1 });
      await ar.raggio(a.clone().add(V(0, 1, 0)), d, { colore: 0xf2c14e, spessore: .16, dur: 380 }); ar.schermo("bianco", 220);
      ar.esplosione(d, 0xf2c14e, 70, { velocita: 3 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .45 }); ar.scossa = .5; },
    // ---- Maurizap ----
    "maurizap:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .8, 0)), d, { colore: 0xd8a84a, simbolo: "🍺", dim: .45, arco: .4, dur: 300, ruota: 5 }); ar.esplosione(d, 0xff8a3a, 14, { velocita: 1.5 }); },
    "maurizap:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.simboli(a.clone().add(V(0, 1.4, 0)), "BURP!", "#a6e22e", { n: 1, dim: .6 }); await ar.getto(a.clone().add(V(0, 1.1, 0)), d, { colore: 0xa6e22e, dur: 500, densita: 6, apertura: .4 }); ar.esplosione(d, 0xff8a3a, 22, { velocita: 1.8 }); },
    "maurizap:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#a6e22e"); ar.schermo("verde", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      for (const [k, t] of ["BURP!", "BUUURP!", "BUUUUURP!!"].entries()) { ar.simboli(a.clone().add(V(0, 1.4 + k * .3, 0)), t, "#a6e22e", { n: 1, dim: .5 + k * .1 }); ar.ondaTerra(a, 0xa6e22e, 3 + k * 2); ar.scossa = .2 + k * .15; await ar.attendi(330); }
      await ar.getto(a.clone().add(V(0, 1.1, 0)), d, { colore: 0xff8a3a, dur: 650, densita: 9, apertura: .5 }); ar.schermo("calore", 500);
      ar.esplosione(d, 0xa6e22e, 55, { velocita: 2.8 }); ar.esplosione(d, 0xff6a2a, 40, { velocita: 2.4 }); ar.scossa = .6; },
    // ---- Diegigante ----
    "diegigante:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 140, ruota: .9, colore: 0xc8384a }); ar.simboli(d, "OPS!", "#ffe08a", { n: 1, dim: .45 }); ar.esplosione(d, 0xc8384a, 14, { velocita: 1.5 }); },
    "diegigante:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("festa", 1000); ar.simboli(p, "👏", "#ffffff", { n: 4, dim: .4, su: 1.3 }); await ar.colonna(p, 0xc8384a, { alt: 2.4 }); ar.ondaTerra(p, 0xf2c14e, 3); },
    "diegigante:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8384a"); ar.schermo("corona", 2000); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.6, 0)), "🎭", "#ffffff", { n: 1, dim: .9 }); await ar.salto(l, { h: 2.2, dur: 620, giri: 2, colore: 0xc8384a });
      ar.simboli(d.clone().add(V(0, 1.8, 0)), "FIGURACCIA!", "#ffe08a", { n: 1, dim: .6 }); ar.schermo("bianco", 240); ar.ondaTerra(d, 0xc8384a, 9);
      ar.esplosione(d, 0xc8384a, 80, { velocita: 3.2 }); ar.esplosione(d, 0xf2c14e, 30, { velocita: 2.2 }); ar.simboli(d, "😳", "#ffffff", { n: 3, dim: .4, su: 1.4 }); ar.scossa = .65; },
    // ---- Samufi ----
    "samufi:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.raggio(ar.pos(l).add(V(0, 1, 0)), d, { colore: 0x4fc3ff, spessore: .05, dur: 220 }); ar.simboli(d, "📶", "#4fc3ff", { n: 1, dim: .4 }); ar.esplosione(d, 0x4fc3ff, 12, { velocita: 1.4 }); },
    "samufi:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("bn", 900); ar.simboli(d.clone().add(V(0, 1.6, 0)), "LAG…", "#ffffff", { n: 1, dim: .55 }); await ar.attendi(400); ar.orbita(1 - l, { colore: 0xffffff, testo: "◌", n: 6, dur: 700, raggio: .8 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "samufi:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fc3ff"); ar.schermo("codice", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 1.8, 0)), "CONNESSIONE PERSA", "#ff4a6a", { n: 1, dim: .5 }); for (let k = 0; k < 3; k++) { ar.ondaTerra(a, 0x4fc3ff, 3 + k * 2); await ar.attendi(160); }
      await ar.fulmine(a.clone().add(V(0, 1.2, 0)), d, { colore: 0x4fc3ff, volte: 3 }); ar.schermo("bn", 300);
      ar.esplosione(d, 0x4fc3ff, 65, { velocita: 3 }); ar.simboli(d, "✕", "#ff4a6a", { n: 3, dim: .45 }); ar.scossa = .5; },
    // ---- Alessietra ----
    "alessietra:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .9, 0)), d, { colore: 0xff4a6a, simbolo: "📵", dim: .45, arco: .2, dur: 250 }); ar.esplosione(d, 0xff4a6a, 12, { velocita: 1.4 }); },
    "alessietra:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.5, 0)), "VISUALIZZATO", "#bfe8ff", { n: 1, dim: .45 }); await ar.teletrasporto(l, { colore: 0xa88aff, dietro: false }); ar.simboli(p, "✓✓", "#3fa8ff", { n: 2, dim: .35 }); },
    "alessietra:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#a88aff"); ar.schermo("viola", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V(0, 1.2 + (k % 3) * .2, 0)), d.clone().add(V((k - 2.5) * .12, .3, 0)), { colore: 0x3fa8ff, simbolo: "✓✓", dim: .4, arco: .3, dur: 300 }); await ar.attendi(90); }
      await ar.attendi(240); ar.simboli(d.clone().add(V(0, 1.7, 0)), "…", "#ffffff", { n: 1, dim: .8 }); ar.esplosione(d, 0x3fa8ff, 55, { velocita: 2.8 }); ar.scossa = .45; },
    // ---- Simondo ----
    "simondo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .8, 0)), d, { colore: 0xd8a84a, simbolo: "🍔", dim: .45, arco: .4, dur: 300, ruota: 4 }); ar.esplosione(d, 0xd8a84a, 12, { velocita: 1.4 }); },
    "simondo:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("festa", 1000); await ar.orbita(l, { colore: 0xffe08a, testo: "🍕", n: 5, dur: 700, raggio: .9 }); ar.colonna(p, 0x7dffb0, { alt: 2.2 }); ar.simboli(p, "♥", "#7dffb0", { n: 3, dim: .35, su: 1.3 }); },
    "simondo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8a84a"); ar.schermo("ubriaco", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (const [k, cibo] of ["🍕", "🍔", "🍟", "🌭", "🍝"].entries()) { ar.proiettile(a.clone().add(V(0, 1, 0)), d.clone().add(V((k - 2) * .14, .3, 0)), { colore: 0xd8a84a, simbolo: cibo, dim: .5, arco: .5, dur: 340, ruota: 5 }); await ar.attendi(110); }
      await ar.attendi(250); ar.simboli(d, "🤢", "#ffffff", { n: 1, dim: .6, su: 1.4 }); ar.esplosione(d, 0xa6e22e, 50, { velocita: 2.6 }); ar.scossa = .45; },
    // ---- Giulimbuto ----
    "giulimbuto:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .9, 0)), d, { colore: 0xa88aff, simbolo: "🔑", dim: .4, arco: .3, dur: 260, ruota: 8 }); ar.esplosione(d, 0xa88aff, 12, { velocita: 1.4 }); },
    "giulimbuto:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("incanto", 1000); await ar.vortice(1 - l, { giri: 3, dur: 650, colore: 0xa88aff }); ar.simboli(d, "?", "#ffffff", { n: 3, dim: .4 }); ar.simboli(d, "⬇", "#a88aff", { n: 2, dim: .4 }); },
    "giulimbuto:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#a88aff"); ar.schermo("incanto", 1900); ar.luceScena(0x3a1a6a, { intensita: .6, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 1.8, 0)), "DOV'È FINITO?", "#ffe08a", { n: 1, dim: .5 });
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .2, 1.3, 0)), d.clone().add(V((k - 2.5) * .1, .3, 0)), { colore: 0xa88aff, simbolo: ["🔑", "🧦", "🎧", "📺", "👓", "💍"][k], dim: .4, arco: .5, dur: 300, ruota: 9 }); await ar.attendi(95); }
      await ar.vortice(1 - l, { giri: 2, dur: 500, colore: 0xa88aff }); ar.esplosione(d, 0xa88aff, 55, { velocita: 2.8 }); ar.scossa = .45; },
    // ---- Tizifone ----
    "tizifone:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .8, 0)), d, { colore: 0xf2e2b0, simbolo: "📜", dim: .45, arco: .3, dur: 280, ruota: 6 }); ar.esplosione(d, 0xf2e2b0, 12, { velocita: 1.4 }); },
    "tizifone:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.5, 0)), "NON HO SENTITO", "#ffffff", { n: 1, dim: .45 }); await ar.colonna(p, 0xf2e2b0, { alt: 2.2, larg: .7 }); ar.simboli(p, "🛡", "#ffffff", { n: 1, dim: .5 }); },
    "tizifone:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7a3aa8"); ar.schermo("dorato", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (const [k, t] of ["ERA TARDI", "MI SCADEVA IL TELEFONO", "È COLPA DEL WI-FI!"].entries()) { ar.simboli(a.clone().add(V(0, 1.4 + k * .3, 0)), t, "#ffe08a", { n: 1, dim: .4 + k * .06 }); await ar.attendi(300); }
      await ar.scatto(l, { k: 1, andata: 130, ritorno: 140, ruota: .5, colore: 0x7a3aa8 }); ar.lampo(0xffffff, 6, d);
      ar.esplosione(d, 0x7a3aa8, 55, { velocita: 2.8 }); ar.esplosione(d, 0xf2e2b0, 25, { velocita: 2 }); ar.scossa = .45; },
    // ---- Auroronfla ----
    "auroronfla:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .8, 0)), d, { colore: 0xffffff, simbolo: "☁", dim: .5, arco: .3, dur: 300 }); ar.esplosione(d, 0xffe8f0, 14, { velocita: 1.3 }); },
    "auroronfla:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("notte", 900); await ar.orbita(l, { colore: 0xffffff, testo: "z", n: 4, dur: 600, raggio: .8 }); ar.colonna(p, 0xf2c14e, { alt: 2 }); },
    "auroronfla:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8a8ff"); ar.schermo("luna", 1800); ar.luceScena(0x2a2a5a, { intensita: .6, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { ar.proiettile(a.clone().add(V(0, .6, (k - 1) * .3)), d.clone().add(V((k - 1) * .2, .3, 0)), { colore: 0xffffff, simbolo: "🐑", dim: .55, arco: .7, dur: 420 }); await ar.attendi(170); }
      await ar.attendi(250); ar.simboli(d.clone().add(V(0, 1.5, 0)), "ZZZ", "#ffffff", { n: 1, dim: .7 }); ar.esplosione(d, 0xc8a8ff, 50, { velocita: 2.5 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .4; },
    // ---- Ludosbadiglio ----
    "ludosbadiglio:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .85, andata: 220, ritorno: 320, ruota: .2, colore: 0x9b6ac8 }); ar.esplosione(d, 0x9b6ac8, 12, { velocita: 1.3 }); },
    "ludosbadiglio:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.simboli(a.clone().add(V(0, 1.4, 0)), "AAAAWN…", "#ffffff", { n: 1, dim: .5 }); ar.ondaTerra(a, 0xc8a8ff, 4); await ar.attendi(350); ar.simboli(d.clone().add(V(0, 1.4, 0)), "aawn…", "#c8a8ff", { n: 1, dim: .4 }); ar.simboli(d, "⬇", "#c8a8ff", { n: 2, dim: .4 }); },
    "ludosbadiglio:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9b6ac8"); ar.schermo("notte", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.6, 0)), "LETARGO", "#c8a8ff", { n: 1, dim: .55 }); await ar.salto(l, { h: 1.6, dur: 650, giri: 0, colore: 0x9b6ac8 });
      ar.ondaTerra(d, 0x9b6ac8, 8); ar.esplosione(d, 0x9b6ac8, 60, { velocita: 2.8 }); ar.simboli(d, "💤", "#ffffff", { n: 3, dim: .4, su: 1.3 }); ar.scossa = .55; },
    // ---- Ricaos ----
    "ricaos:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .92, andata: 110, ritorno: 160, ruota: .8, colore: 0xd8a84a }); ar.fendente(d, { colore: 0xd8a84a, scala: .9 }); ar.esplosione(d, 0xd8a84a, 14, { velocita: 1.5 }); },
    "ricaos:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .9, 0)), d, { colore: 0xffffff, simbolo: "🧺", dim: .6, arco: .6, dur: 380 }); ar.simboli(d, "🧦", "#ffffff", { n: 3, dim: .35 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "ricaos:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7ab8"); ar.schermo("tempesta", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 1.8, 0)), "CAOS!", "#ffe08a", { n: 1, dim: .6 });
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .15, 1.1, 0)), d.clone().add(V((k - 2.5) * .12, .3, 0)), { colore: 0xff7ab8, simbolo: ["🧦", "👕", "🍽", "🧹", "📦", "🧸"][k], dim: .45, arco: .5, dur: 300, ruota: 8 }); await ar.attendi(85); }
      await ar.attendi(220); ar.esplosione(d, 0xff7ab8, 55, { velocita: 2.8 }); ar.scossa = .45; },
    // ---- Senevolta ----
    "senevolta:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.getto(ar.pos(l).add(V(0, 1, 0)), d, { colore: 0xd8c8f0, dur: 380, densita: 4, apertura: .35 }); ar.simboli(d, "uff…", "#ffffff", { n: 1, dim: .35 }); ar.esplosione(d, 0xd8c8f0, 10, { velocita: 1.3 }); },
    "senevolta:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("rosso", 900); ar.simboli(p.clone().add(V(0, 1.5, 0)), "CHE DRAMMA!", "#ffe08a", { n: 1, dim: .5 }); await ar.colonna(p, 0xff4a6a, { alt: 2.3 }); ar.simboli(p, "😭", "#ffffff", { n: 2, dim: .35, su: 1.2 }); },
    "senevolta:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#a88aff"); ar.schermo("viola", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (const [k, t] of ["TROPPO STRESS", "NON È GIUSTO", "UFFA!!"].entries()) { ar.simboli(a.clone().add(V(0, 1.4 + k * .3, 0)), t, "#ffffff", { n: 1, dim: .42 + k * .05 }); await ar.attendi(280); }
      await ar.scatto(l, { k: 1, andata: 120, ritorno: 140, ruota: .6, colore: 0xa88aff }); ar.lampo(0xffffff, 6, d);
      ar.esplosione(d, 0xa88aff, 55, { velocita: 2.8 }); ar.simboli(d, "🎭", "#ffffff", { n: 2, dim: .4 }); ar.scossa = .45; },
    // ================= Mitologia Giapponese =================
    // ---- Samuruele (Ultra) ----
    "samuruele:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 80, ritorno: 70, colore: 0xe84a7f }); ar.fendente(d, { colore: 0xf4f0ff, scala: 1 }); ar.esplosione(d, 0xffb8cc, 14, { velocita: 1.6 }); },
    "samuruele:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("fiori", 1100); ar.simboli(p, "武", "#ffffff", { n: 1, dim: .8 }); await ar.colonna(p, 0xe84a7f, { alt: 2.4 }); ar.ondaTerra(p, 0xffb8cc, 3); },
    "samuruele:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e84a7f"); ar.schermo("fiori", 2000); ar.luceScena(0x8a1a3a, { intensita: .6, dur: 2000 }); const d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 1.7, 0)), "斬", "#ffffff", { n: 1, dim: .9 }); await ar.attendi(350);
      for (let k = 0; k < 4; k++) { await ar.scatto(l, { k: .97, andata: 55, ritorno: 45, ruota: k % 2 ? .7 : -.7, colore: 0xe84a7f }); ar.fendente(d, { colore: k % 2 ? 0xffb8cc : 0xf4f0ff, scala: 1.2 }); }
      ar.schermo("tagli", 700); ar.esplosione(d, 0xffb8cc, 70, { velocita: 3 }); ar.esplosione(d, 0xd8283a, 30, { velocita: 2.2 }); ar.scossa = .55; },
    // ---- Lollorochi ----
    "lollorochi:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .92, andata: 110, ruota: .4, colore: 0x3a6a4a }); ar.simboli(d, "🐍", "#7ad89a", { n: 1, dim: .5 }); ar.esplosione(d, 0x3a6a4a, 16, { velocita: 1.6 }); },
    "lollorochi:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("contagio", 1000); await ar.getto(ar.pos(l), d, { colore: 0x7ad89a, dur: 600, densita: 6 }); ar.simboli(d, "☠", "#7ad89a", { n: 2, dim: .4 }); },
    "lollorochi:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3a6a4a"); ar.schermo("luna", 2200); ar.luceScena(0x8a0a1a, { intensita: .7, dur: 2200 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 1.8, 0)), "八岐大蛇", "#ff5a4a", { n: 1, dim: .6 });
      for (let k = 0; k < 8; k++) { ar.proiettile(a.clone().add(V((k - 3.5) * .3, 1.4 + (k % 2) * .4, 0)), d.clone().add(V((k - 3.5) * .12, .4, 0)), { colore: 0x4a8a5a, simbolo: "🐍", dim: .45, arco: .3, dur: 300 }); await ar.attendi(90); }
      await ar.attendi(200); ar.esplosione(d, 0x3a6a4a, 70, { velocita: 3 }); ar.esplosione(d, 0xd8283a, 30, { velocita: 2.4 }); ar.scossa = .6; },
    // ---- Tizunagi ----
    "tizunagi:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .9, 0)), d, { colore: 0xe8e0ff, simbolo: "⚚", dim: .55, arco: .1, dur: 260 }); ar.lampo(0x9ad8ff, 3, d); ar.esplosione(d, 0x9ad8ff, 14, { velocita: 1.5 }); },
    "tizunagi:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("tempesta", 1100); await ar.vortice(1 - l, { giri: 2, dur: 600, colore: 0x6a8ad8 }); ar.simboli(d, "⤓", "#9ad8ff", { n: 2, dim: .45 }); },
    "tizunagi:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9ad8ff"); ar.schermo("tempesta", 2200); ar.luceScena(0x1a2a6a, { intensita: .7, dur: 2200 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.colonna(a, 0x9ad8ff, { alt: 4, larg: .5 }); ar.simboli(d.clone().add(V(0, 1.8, 0)), "国生み", "#ffffff", { n: 1, dim: .6 });
      for (let k = 0; k < 3; k++) { await ar.fulmine(d.clone().add(V((k - 1) * .4, 3, 0)), d, { colore: 0x9ad8ff, volte: 1, spessore: 2 }); ar.lampo(0x9ad8ff, 7, d); await ar.attendi(120); }
      ar.ondaTerra(d, 0x6a8ad8, 10); ar.esplosione(d, 0x9ad8ff, 70, { velocita: 3.2, su: 1.3 }); ar.scossa = .7; },
    // ---- Diegami ----
    "diegami:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.simboli(a, "◎", "#ffd04a", { n: 1, dim: .5 }); await ar.raggio(a.clone().add(V(0, .8, 0)), d, { colore: 0xffe08a, spessore: .05, dur: 150 }); ar.lampo(0xffe08a, 4, d); },
    "diegami:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.fulmine(d.clone().add(V(0, 3, 0)), d, { colore: 0xffe08a, volte: 2, spessore: 2 }); ar.lampo(0xffffff, 6, d); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "diegami:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("tempesta", 2000); ar.luceScena(0x2a2a5a, { intensita: .7, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.6, 0)), "雷神", "#ffd04a", { n: 1, dim: .7 }); await ar.orbita(l, { colore: 0xffd04a, testo: "◎", n: 6, dur: 600, raggio: 1.1 });
      for (let k = 0; k < 4; k++) { ar.fulmine(d.clone().add(V((k - 1.5) * .35, 3.2, 0)), d, { colore: 0xffe08a, volte: 1, spessore: 2 }); await ar.attendi(110); }
      ar.schermo("bianco", 250); ar.lampo(0xffffff, 10, d); ar.esplosione(d, 0xffe08a, 70, { velocita: 3 }); ar.scossa = .6; },
    // ---- Aurokitsune ----
    "aurokitsune:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .8, 0)), d, { colore: 0x6ab8ff, simbolo: "🔥", dim: .45, arco: .4, dur: 330 }); ar.esplosione(d, 0x6ab8ff, 16, { velocita: 1.6 }); },
    "aurokitsune:1": async (ar, l) => { ar.schermo("incanto", 1000); await ar.cloni(l, { n: 3, colore: 0xffffff, dur: 600 }); await ar.teletrasporto(l, { colore: 0x6ab8ff }); },
    "aurokitsune:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6ab8ff"); ar.schermo("incanto", 2000); ar.luceScena(0x1a2a5a, { intensita: .6, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.6, 0)), "九尾", "#ffffff", { n: 1, dim: .7 });
      for (let k = 0; k < 9; k++) { ar.proiettile(a.clone().add(V(Math.cos(k * .7) * .8, 1 + Math.sin(k * .7) * .5, 0)), d.clone().add(V((k - 4) * .08, .4, 0)), { colore: k % 2 ? 0x6ab8ff : 0xffffff, simbolo: "🔥", dim: .35, arco: .5, dur: 320 }); await ar.attendi(70); }
      await ar.attendi(200); ar.esplosione(d, 0x6ab8ff, 60, { velocita: 2.8 }); ar.scossa = .45; },
    // ---- Maurioni ----
    "maurioni:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 150, ruota: .8, colore: 0xd8283a }); ar.esplosione(d, 0x8a4a2a, 18, { velocita: 1.7 }); ar.scossa = .25; },
    "maurioni:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("calore", 1000); await ar.getto(ar.pos(l), d, { colore: 0xff5a2a, dur: 650, densita: 8 }); ar.simboli(d, "鬼", "#ff3a2a", { n: 1, dim: .6 }); },
    "maurioni:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); ar.schermo("inferno", 2000); ar.luceScena(0xff3a10, { intensita: .7, dur: 2000 }); const d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 1.7, 0)), "鬼", "#ff3a2a", { n: 1, dim: 1 }); await ar.salto(l, { h: 2, dur: 600, giri: 0, colore: 0xd8283a });
      ar.schermo("crepe", 1000); ar.ondaTerra(d, 0xff5a2a, 11); await ar.colonna(d, 0xff4a10, { alt: 3.6, larg: .9 }); ar.esplosione(d, 0xff6a1a, 80, { velocita: 3.3, su: 1.3 }); ar.scossa = .8; },
    // ---- Simotengu ----
    "simotengu:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 110, ruota: .5, colore: 0x2a2030 }); ar.esplosione(d, 0x6a5a7a, 14, { velocita: 1.5 }); ar.simboli(d, "◆", "#7dd8ff", { n: 1, dim: .35, verso: ar.pos(l), durata: 450 }); },
    "simotengu:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("velocita", 900); ar.pioggia(d, { colore: 0x2a2030, n: 18, dur: 700 }); await ar.vortice(1 - l, { giri: 2, dur: 550, colore: 0x6a5a7a }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "simotengu:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a5a7a"); ar.schermo("velocita", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.salto(l, { h: 2.6, dur: 700, giri: 1, colore: 0x2a2030 }); ar.pioggia(d, { colore: 0x2a2030, n: 30, dur: 900 }); ar.simboli(d.clone().add(V(0, 1.7, 0)), "天狗", "#ffffff", { n: 1, dim: .7 });
      await ar.scatto(l, { k: .98, andata: 70, ritorno: 60, ruota: .8, colore: 0x6a5a7a }); ar.esplosione(d, 0x6a5a7a, 60, { velocita: 2.8 }); ar.simboli(d, "◆", "#7dd8ff", { n: 2, dim: .35, verso: a, durata: 500 }); ar.scossa = .45; },
    // ---- Alikami ----
    "alikami:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .85, andata: 110, ritorno: 90, colore: 0xffe8c0 }); ar.esplosione(d, 0xffe8c0, 12, { velocita: 1.4 }); },
    "alikami:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("fiori", 1100); ar.simboli(p, "神", "#ffffff", { n: 1, dim: .6 }); await ar.colonna(p, 0x7dffb0, { alt: 2.4 }); ar.simboli(p, "✿", "#ffb8cc", { n: 4, dim: .35, su: 1.3 }); },
    "alikami:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffe8c0"); ar.schermo("dorato", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.colonna(a, 0xffe8c0, { alt: 3 }); await ar.raggio(a.clone().add(V(0, 1, 0)), d, { colore: 0xffe8c0, spessore: .18, dur: 380 });
      ar.esplosione(d, 0xffe8c0, 55, { velocita: 2.6 }); ar.simboli(d, "✿", "#ffb8cc", { n: 5, dim: .35, su: 1.3 }); ar.scossa = .35; },
    // ---- Giulyokai ----
    "giulyokai:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .8, 0)), d, { colore: 0x6ab8ff, simbolo: "🏮", dim: .5, arco: .5, dur: 360 }); ar.esplosione(d, 0x6ab8ff, 14, { velocita: 1.5 }); },
    "giulyokai:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("notte", 1000); await ar.orbita(1 - l, { colore: 0x6ab8ff, testo: "●", n: 5, dur: 700, raggio: .9 }); ar.simboli(d, "👻", "#ffffff", { n: 1, dim: .5 }); },
    "giulyokai:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6ab8ff"); ar.schermo("notte", 2000); ar.luceScena(0x0a1a3a, { intensita: .7, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 1.7, 0)), "百鬼夜行", "#6ab8ff", { n: 1, dim: .55 });
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .3, 1.2, 0)), d.clone().add(V((k - 2.5) * .15, .3, 0)), { colore: 0x6ab8ff, simbolo: ["👻", "🏮", "👹"][k % 3], dim: .45, arco: .4, dur: 340 }); await ar.attendi(100); }
      await ar.attendi(200); ar.esplosione(d, 0x6ab8ff, 55, { velocita: 2.6 }); ar.scossa = .4; },
    // ---- Ludoninja ----
    "ludoninja:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .7, 0)), d, { colore: 0xc8c8d0, simbolo: "✴", dim: .4, arco: .05, dur: 200, ruota: 12 }); ar.esplosione(d, 0xc8c8d0, 12, { velocita: 1.5 }); },
    "ludoninja:1": async (ar, l) => { ar.schermo("polvere", 1000); ar.pioggia(ar.pos(l), { colore: 0x8a8a96, n: 16, dur: 700 }); await ar.teletrasporto(l, { colore: 0x3a3a46 }); },
    "ludoninja:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3a3a46"); ar.schermo("buio", 1800); ar.luceScena(0x000000, { intensita: .6, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.teletrasporto(l, { colore: 0x3a3a46 }); ar.simboli(d.clone().add(V(0, 1.6, 0)), "忍", "#ffffff", { n: 1, dim: .8 });
      for (let k = 0; k < 3; k++) { ar.fendente(d, { colore: 0xd8283a, scala: 1.1 }); await ar.attendi(140); }
      ar.esplosione(d, 0xd8283a, 55, { velocita: 2.8 }); ar.scossa = .45; },
    // ---- Alesshogun ----
    "alesshogun:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 100, ritorno: 90, colore: 0xc8a24a }); ar.fendente(d, { colore: 0xffe8a0, scala: .9 }); },
    "alesshogun:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "将軍", "#ffd04a", { n: 1, dim: .6 }); ar.ondaTerra(p, 0xc8a24a, 4); await ar.colonna(p, 0xd8283a, { alt: 2.4 }); },
    "alesshogun:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8a24a"); ar.schermo("tagli", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.cloni(l, { n: 4, colore: 0xd8283a, dur: 700 });
      for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .96, andata: 60, ritorno: 50, ruota: k % 2 ? .6 : -.6, colore: 0xc8a24a }); ar.fendente(d, { colore: 0xffe8a0, scala: 1.1 }); }
      ar.esplosione(d, 0xc8a24a, 60, { velocita: 2.8 }); ar.scossa = .5; },
    // ---- Ritamiko ----
    "ritamiko:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .85, andata: 110, ruota: .3, colore: 0xffffff }); ar.simboli(d, "ϟ", "#ffffff", { n: 1, dim: .45 }); ar.esplosione(d, 0xffffff, 12, { velocita: 1.4 }); },
    "ritamiko:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "⛩", "#d8283a", { n: 1, dim: .8 }); await ar.orbita(l, { colore: 0xd8283a, testo: "✦", n: 5, dur: 700, raggio: .9 }); ar.ondaTerra(p, 0xffb8cc, 3); },
    "ritamiko:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); ar.schermo("bianco", 300); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 1.6, 0)), "祓", "#ffffff", { n: 1, dim: .8 }); await ar.attendi(300);
      await ar.raggio(a.clone().add(V(0, .9, 0)), d, { colore: 0xffffff, spessore: .16, dur: 360 }); ar.esplosione(d, 0xffffff, 50, { velocita: 2.6 }); ar.simboli(d, "✦", "#ffb8cc", { n: 4, dim: .35, su: 1.3 }); ar.scossa = .35; },
    // ---- Pipsuki ----
    "pipsuki:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .8, 0)), d, { colore: 0xe8dcc4, simbolo: "🍶", dim: .5, arco: .6, dur: 360, ruota: 6 }); ar.esplosione(d, 0xe8dcc4, 12, { velocita: 1.4 }); },
    "pipsuki:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "🍶", "#ffffff", { n: 1, dim: .6 }); await ar.orbita(l, { colore: 0x7dd8ff, testo: "◆", n: 3, dur: 600, raggio: .9 }); },
    "pipsuki:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#a8784a"); ar.schermo("festa", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a, "💨", "#ffffff", { n: 3, dim: .5 }); await ar.crescita(l, { scala: 1.6, dur: 600 });
      ar.simboli(d.clone().add(V(0, 1.6, 0)), "化け狸", "#ffd04a", { n: 1, dim: .6 }); await ar.scatto(l, { k: .95, andata: 120, ruota: .4, colore: 0xa8784a });
      ar.esplosione(d, 0xa8784a, 50, { velocita: 2.6 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .4; },
    // ---- Seneko ----
    "seneko:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .8, 0)), d, { colore: 0xe8e8f0, simbolo: "➶", dim: .45, arco: .1, dur: 220 }); ar.esplosione(d, 0xd8283a, 12, { velocita: 1.4 }); },
    "seneko:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("mira", 900); ar.simboli(p, "🐱", "#ffffff", { n: 1, dim: .6 }); await ar.colonna(p, 0xe84a7f, { alt: 2 }); },
    "seneko:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e84a7f"); ar.schermo("fiori", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.salto(l, { h: 1.6, dur: 450, giri: 0, colore: 0xe84a7f });
      for (let k = 0; k < 6; k++) { ar.proiettile(d.clone().add(V((k - 2.5) * .35, 4, 0)), d.clone().add(V((k - 2.5) * .15, .2, 0)), { colore: 0xe8e8f0, simbolo: "➶", dim: .4, arco: 0, dur: 360 }); await ar.attendi(90); }
      await ar.attendi(200); ar.esplosione(d, 0xe84a7f, 50, { velocita: 2.6 }); ar.scossa = .35; },
    // ---- Vikitsune ----
    "vikitsune:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .92, andata: 100, ritorno: 90, colore: 0xff8a3a }); ar.fendente(d, { colore: 0xffb070, scala: .8 }); },
    "vikitsune:1": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .8, 0)), d, { colore: 0xff8a3a, simbolo: "🔥", dim: .5, arco: .5, dur: 340 }); ar.schermo("calore", 800); ar.esplosione(d, 0xff8a3a, 18, { velocita: 1.7 }); },
    "vikitsune:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8a3a"); ar.schermo("incanto", 1700); const d = ar.pos(1 - l);
      await ar.cloni(l, { n: 5, colore: 0xff8a3a, dur: 700 });
      for (let k = 0; k < 5; k++) { ar.esplosione(d.clone().add(V((k - 2) * .2, .3, 0)), 0xff8a3a, 14, { velocita: 1.6 }); await ar.attendi(110); }
      ar.simboli(d.clone().add(V(0, 1.5, 0)), "🦊", "#ffffff", { n: 1, dim: .7 }); ar.esplosione(d, 0xffb070, 40, { velocita: 2.4 }); ar.scossa = .35; },
    // ================= Apocalisse =================
    // ---- Dieghunter (Ultra) ----
    "dieghunter:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .7, 0)), d, { colore: 0xc8c8d0, simbolo: "➶", dim: .45, arco: .05, dur: 200 }); ar.esplosione(d, 0xb02a1a, 14, { velocita: 1.6 }); },
    "dieghunter:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(d, "⚙", "#8a8a96", { n: 1, dim: .8 }); await ar.vortice(1 - l, { giri: 2, dur: 500, colore: 0x8a8a96 }); ar.lampo(0xffffff, 3, d); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "dieghunter:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e0552e"); ar.schermo("mira", 1900); ar.luceScena(0x8a2a14, { intensita: .5, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.salto(l, { h: 1.2, dur: 450, giri: 0, colore: 0xe0552e });
      for (let k = 0; k < 4; k++) { ar.proiettile(a.clone().add(V(0, .8, 0)), d.clone().add(V((k - 1.5) * .25, .3 + (k % 2) * .4, 0)), { colore: 0xe8e8f0, simbolo: "➶", dim: .45, arco: .05, dur: 190 }); await ar.attendi(130); }
      await ar.attendi(150); ar.esplosione(d, 0xb02a1a, 60, { velocita: 2.8 }); ar.esplosione(d, 0xe0552e, 30, { velocita: 2.2 }); ar.scossa = .5; },
    // ---- Pipscience ----
    "pipscience:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .8, 0)), d, { colore: 0x9aff3a, simbolo: "🧪", dim: .45, arco: .7, dur: 380, ruota: 5 }); ar.esplosione(d, 0x9aff3a, 18, { velocita: 1.6 }); },
    "pipscience:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("contagio", 1100); await ar.getto(ar.pos(l), d, { colore: 0x9aff3a, dur: 550, densita: 6 }); ar.simboli(d, "☣", "#9aff3a", { n: 2, dim: .45 }); },
    "pipscience:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7ad82a"); ar.schermo("contagio", 1900); ar.luceScena(0x3a8a10, { intensita: .6, dur: 1900 }); const d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 1.7, 0)), "PAZIENTE ZERO", "#9aff3a", { n: 1, dim: .6 }); await ar.vortice(1 - l, { giri: 3, dur: 800, colore: 0x9aff3a });
      await ar.colonna(d, 0x7ad82a, { alt: 3.5, larg: .8 }); ar.esplosione(d, 0x9aff3a, 70, { velocita: 3 }); ar.simboli(d, "☣", "#9aff3a", { n: 4, dim: .4, su: 1.4 }); ar.scossa = .45; },
    // ---- Ritageddon ----
    "ritageddon:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 110, ruota: .5, colore: 0x6a4a2a }); ar.esplosione(d, 0xb02a1a, 16, { velocita: 1.6 }); },
    "ritageddon:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); for (let k = 0; k < 3; k++) { ar.proiettile(a.clone().add(V(0, .7, 0)), d.clone().add(V((k - 1) * .25, .4, 0)), { colore: 0xc8c8d0, simbolo: "➶", dim: .4, arco: .05, dur: 200 }); await ar.attendi(110); } await ar.attendi(150); ar.esplosione(d, 0xb02a1a, 20, { velocita: 1.8 }); },
    "ritageddon:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e0552e"); ar.schermo("inferno", 2000); ar.luceScena(0xff4a10, { intensita: .7, dur: 2000 }); const d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.proiettile(d.clone().add(V((k - 2) * .5, 5, 0)), d.clone().add(V((k - 2) * .3, 0, 0)), { colore: 0xff6a1a, dim: .6, arco: 0, dur: 420 }); await ar.attendi(110); }
      await ar.attendi(300); ar.schermo("bianco", 300); ar.lampo(0xffffff, 10, d); ar.ondaTerra(d, 0xff4a10, 11); ar.schermo("crepe", 1000); ar.esplosione(d, 0xff6a1a, 90, { velocita: 3.5, su: 1.4 }); ar.scossa = .8; },
    // ---- Alesshack ----
    "alesshack:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "</>", "#ff3a2a", { n: 2, dim: .35, verso: d, durata: 450 }); await ar.attendi(400); ar.lampo(0xff3a2a, 3, d); ar.simboli(d, "◆", "#7dd8ff", { n: 1, dim: .35, verso: ar.pos(l), durata: 450 }); },
    "alesshack:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("codice", 1100); ar.luceScena(0x000000, { intensita: .6, dur: 900 }); await ar.attendi(400); ar.lampo(0xff3a2a, 5, d); ar.simboli(d, "⚠", "#ff3a2a", { n: 1, dim: .6 }); },
    "alesshack:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3a2a"); ar.schermo("codice", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 1.6, 0)), "SYSTEM HACKED", "#ff3a2a", { n: 1, dim: .55 }); for (let k = 0; k < 3; k++) { await ar.raggio(a.clone().add(V(0, .7, 0)), d, { colore: 0xff3a2a, spessore: .05, dur: 150 }); ar.lampo(0xff3a2a, 4, d); }
      ar.esplosione(d, 0xff3a2a, 55, { velocita: 2.6 }); ar.simboli(d, "◆", "#7dd8ff", { n: 2, dim: .35, verso: a, durata: 500 }); ar.scossa = .4; },
    // ---- Maurizomb ----
    "maurizomb:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 150, ruota: .7, colore: 0x6a6a74 }); ar.esplosione(d, 0x8a8a96, 16, { velocita: 1.6 }); ar.scossa = .2; },
    "maurizomb:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "⛨", "#c8c8d0", { n: 1, dim: .8 }); await ar.colonna(p, 0x8a8a96, { alt: 2.2 }); ar.ondaTerra(p, 0x8a8a96, 3); },
    "maurizomb:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a8a96"); ar.schermo("terremoto", 1700); const d = ar.pos(1 - l);
      await ar.salto(l, { h: 2, dur: 650, giri: 0, colore: 0x8a8a96 }); ar.schermo("crepe", 1000); ar.ondaTerra(d, 0x6a5a4a, 11); ar.esplosione(d, 0x6a5a4a, 70, { velocita: 3, su: 1.3 }); ar.scossa = .8; },
    // ---- Tizianator ----
    "tizianator:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.getto(ar.pos(l), d, { colore: 0xff6a1a, dur: 350, densita: 4 }); ar.esplosione(d, 0xff6a1a, 12, { velocita: 1.4 }); },
    "tizianator:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("calore", 1000); await ar.getto(ar.pos(l), d, { colore: 0xff8a2a, dur: 700, densita: 8 }); ar.esplosione(d, 0xff4a10, 20, { velocita: 1.8 }); },
    "tizianator:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6a1a"); ar.schermo("inferno", 1900); ar.luceScena(0xff6a1a, { intensita: .7, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.getto(a, d, { colore: 0xff6a1a, dur: 900, densita: 10 }); await ar.colonna(d, 0xff4a10, { alt: 3.8, larg: .9 }); ar.esplosione(d, 0xff6a1a, 70, { velocita: 3 }); ar.scossa = .5; },
    // ---- Vikydead ----
    "vikydead:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .7, 0)), d, { colore: 0xe8e8f0, dim: .14, arco: 0, dur: 160 }); ar.esplosione(d, 0xb02a1a, 12, { velocita: 1.4 }); },
    "vikydead:1": async (ar, l) => { ar.schermo("contagio", 1000); ar.pioggia(ar.pos(l), { colore: 0x8aa07a, n: 16, dur: 700 }); await ar.teletrasporto(l, { colore: 0x6a7a5a }); },
    "vikydead:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a7a5a"); ar.schermo("mira", 1800); ar.luceScena(0x0a0a10, { intensita: .5, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.attendi(600); ar.lampo(0xffffff, 8, a); await ar.raggio(a.clone().add(V(0, .7, 0)), d, { colore: 0xfff0c0, spessore: .1, dur: 200 }); ar.esplosione(d, 0xb02a1a, 55, { velocita: 2.8 }); ar.scossa = .45; },
    // ---- Alizombie ----
    "alizombie:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 110, ruota: .3, colore: 0x6a8a4a }); ar.simboli(d, "🦷", "#ffffff", { n: 1, dim: .45 }); ar.esplosione(d, 0xb02a1a, 14, { velocita: 1.5 }); },
    "alizombie:1": async (ar, l) => { const d = ar.pos(1 - l); ar.schermo("contagio", 1000); ar.simboli(d, "☣", "#9aff3a", { n: 3, dim: .4 }); await ar.vortice(1 - l, { giri: 2, dur: 500, colore: 0x6a8a4a }); },
    "alizombie:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a8a4a"); ar.schermo("contagio", 1700); const d = ar.pos(1 - l);
      await ar.cloni(l, { n: 4, colore: 0x6a8a4a, dur: 700 }); for (let k = 0; k < 5; k++) { ar.esplosione(d.clone().add(V((k - 2) * .2, .3, 0)), 0x6a8a4a, 14, { velocita: 1.6 }); await ar.attendi(110); } ar.esplosione(d, 0xb02a1a, 40, { velocita: 2.4 }); ar.scossa = .4; },
    // ---- Auroravive ----
    "auroravive:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 100, ritorno: 90, colore: 0xe8e8f0 }); ar.fendente(d, { colore: 0xe8e8f0, scala: .7 }); },
    "auroravive:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "✚", "#ff3a3a", { n: 3, dim: .45, su: 1.3 }); await ar.colonna(p, 0x7dffb0, { alt: 2.2 }); },
    "auroravive:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3a3a"); ar.schermo("bianco", 300); const d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 1.4, 0)), "LIBERA!", "#ffffff", { n: 1, dim: .6 }); await ar.attendi(350);
      for (let k = 0; k < 2; k++) { await ar.fulmine(d.clone().add(V(0, 2.5, 0)), d, { colore: 0x9ad8ff, volte: 1, spessore: 2 }); ar.lampo(0x9ad8ff, 7, d); await ar.attendi(150); }
      ar.esplosione(d, 0x9ad8ff, 50, { velocita: 2.6 }); ar.scossa = .4; },
    // ---- Lollivor ----
    "lollivor:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 120, ruota: .6, colore: 0x6a4a2a }); ar.esplosione(d, 0xb02a1a, 16, { velocita: 1.6 }); },
    "lollivor:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p, "📻", "#ffffff", { n: 1, dim: .5 }); ar.ondaTerra(p, 0xe0552e, 4); await ar.colonna(p, 0xe0552e, { alt: 2.3 }); },
    "lollivor:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e0552e"); ar.schermo("tagli", 1500); const d = ar.pos(1 - l);
      ar.simboli(ar.pos(l), "SOPRAVVIVO!", "#ffffff", { n: 1, dim: .55 }); for (let k = 0; k < 3; k++) await ar.scatto(l, { k: .95, andata: 70, ritorno: 60, ruota: k % 2 ? .6 : -.6, colore: 0xe0552e });
      ar.esplosione(d, 0xe0552e, 60, { velocita: 2.8 }); ar.scossa = .5; },
    // ---- Simopter ----
    "simopter:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); for (let k = 0; k < 3; k++) { ar.proiettile(a.clone().add(V(0, 2.2, 0)), d.clone().add(V((k - 1) * .3, 0, 0)), { colore: 0xffd890, dim: .12, arco: 0, dur: 200 }); await ar.attendi(80); } ar.esplosione(d, 0xe0552e, 14, { velocita: 1.5 }); },
    "simopter:1": async (ar, l) => { const p = ar.pos(l); ar.proiettile(p.clone().add(V(0, 3, 0)), p.clone().add(V(0, .4, 0)), { colore: 0x6a7a5a, simbolo: "📦", dim: .6, arco: 0, dur: 500 }); await ar.attendi(500); ar.colonna(p, 0x7dd8ff, { alt: 2 }); },
    "simopter:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a7a5a"); ar.schermo("velocita", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(-1.2, 2.2, 0)), "🚁", "#ffffff", { n: 1, dim: 1, verso: d.clone().add(V(1.2, 2.2, 0)), durata: 900 });
      for (let k = 0; k < 6; k++) { ar.proiettile(d.clone().add(V((k - 2.5) * .3, 2.4, 0)), d.clone().add(V((k - 2.5) * .2, 0, 0)), { colore: 0xffd890, dim: .14, arco: 0, dur: 200 }); await ar.attendi(90); }
      ar.esplosione(d, 0xe0552e, 55, { velocita: 2.8 }); ar.ondaTerra(d, 0xc8c8d0, 7); ar.scossa = .45; },
    // ---- Giulimort ----
    "giulimort:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 90, ritorno: 80, colore: 0xc8c8d0 }); ar.fendente(d, { colore: 0xdfe8ff, scala: .8 }); },
    "giulimort:1": async (ar, l) => { ar.simboli(ar.pos(l), "CORRI!", "#ffffff", { n: 1, dim: .5 }); await ar.teletrasporto(l, { colore: 0xe0552e }); },
    "giulimort:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e0552e"); ar.schermo("velocita", 1500); const d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .95, andata: 60, ritorno: 50, ruota: k % 2 ? .5 : -.5, colore: 0xe0552e }); ar.fendente(d, { colore: 0xdfe8ff, scala: 1 }); }
      ar.esplosione(d, 0x6a5a4a, 40, { velocita: 2.4 }); ar.esplosione(d, 0xe0552e, 25, { velocita: 2 }); ar.scossa = .35; },
    // ---- Ludovirus ----
    "ludovirus:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .7, 0)), d, { colore: 0xc8c8d0, simbolo: "🔧", dim: .5, arco: .5, dur: 340, ruota: 6 }); ar.esplosione(d, 0xc8c8d0, 12, { velocita: 1.4 }); },
    "ludovirus:1": async (ar, l) => { const p = ar.pos(l); await ar.orbita(l, { colore: 0x7dd8ff, testo: "✈", n: 3, dur: 700, raggio: 1 }); ar.colonna(p, 0x7dd8ff, { alt: 2 }); },
    "ludovirus:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dd8ff"); ar.schermo("laser", 1600); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.orbita(l, { colore: 0x7dd8ff, testo: "✈", n: 6, dur: 500, raggio: 1.1 });
      for (let k = 0; k < 6; k++) { ar.raggio(a.clone().add(V((k - 2.5) * .25, 1.6, 0)), d.clone().add(V((k - 2.5) * .15, .3, 0)), { colore: 0xff3a2a, spessore: .03, dur: 160 }); await ar.attendi(90); }
      ar.esplosione(d, 0x7dd8ff, 45, { velocita: 2.6 }); ar.esplosione(d, 0xff6a1a, 25, { velocita: 2 }); ar.scossa = .4; },
    // ---- Samudead ----
    "samudead:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.lampo(0xffd890, 4, a); await ar.proiettile(a.clone().add(V(0, .6, 0)), d, { colore: 0xffe0a0, dim: .16, arco: 0, dur: 170 }); ar.esplosione(d, 0xb02a1a, 12, { velocita: 1.5 }); },
    "samudead:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("mira", 900); await ar.colonna(p, 0xe0552e, { alt: 2 }); },
    "samudead:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e0552e"); ar.schermo("mira", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.attendi(500); ar.lampo(0xffffff, 8, a); await ar.raggio(a.clone().add(V(0, .7, 0)), d.clone().add(V(0, .9, 0)), { colore: 0xfff0c0, spessore: .09, dur: 180 });
      ar.esplosione(d.clone().add(V(0, .9, 0)), 0xb02a1a, 50, { velocita: 2.8 }); ar.simboli(d, "☠", "#ffffff", { n: 1, dim: .6 }); ar.scossa = .45; },
    // ---- Senemune ----
    "senemune:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .85, andata: 130, ruota: .3, colore: 0x7dffb0 }); ar.esplosione(d, 0x7dffb0, 12, { velocita: 1.4 }); },
    "senemune:1": async (ar, l) => { const p = ar.pos(l); await ar.orbita(l, { colore: 0x7dffb0, testo: "✚", n: 5, dur: 700, raggio: .9 }); ar.ondaTerra(p, 0x7dffb0, 3); },
    "senemune:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dffb0"); ar.schermo("dorato", 1600); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.colonna(a, 0x7dffb0, { alt: 3 }); await ar.raggio(a.clone().add(V(0, .9, 0)), d, { colore: 0x7dffb0, spessore: .2, dur: 400 });
      ar.esplosione(d, 0x7dffb0, 55, { velocita: 2.6 }); ar.simboli(a, "♥", "#7dffb0", { n: 4, dim: .35, su: 1.3 }); ar.scossa = .35; },
    // ================= Cars =================
    // ---- Alesspark ----
    "alesspark:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.linea(a.clone().add(V(0, .3, 0)), d.clone().add(V(0, .3, 0)), 0xffd23a, { dur: 260, spessore: .03 }); await ar.scatto(l, { k: 1, andata: 90, ritorno: 140, ruota: .1, colore: 0xffd23a }); ar.esplosione(d, 0xffd23a, 14, { velocita: 1.6 }); },
    "alesspark:1": async (ar, l) => { const p = ar.pos(l); await ar.teletrasporto(l, { colore: 0xffd23a, dietro: false }); ar.simboli(p.clone().add(V(0, 1.6, 0)), "P", "#4aa8ff", { n: 1, dim: .55 }); ar.esplosione(p, 0xffd23a, 12, { velocita: 1, su: 2, gravita: -.3 }); },
    "alesspark:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd23a"); ar.schermo("velocita", 1800); const d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .55 + k * .2, andata: 80, ritorno: 90, ruota: k % 2 ? -.4 : .4, colore: 0xffd23a }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xffd23a, scala: 1.1 }); }
      await ar.scatto(l, { k: 1, andata: 70, ritorno: 160, ruota: .2, colore: 0xffffff }); ar.ondaTerra(d, 0xffd23a, 8); ar.esplosione(d, 0xffd23a, 60, { velocita: 3 }); ar.scossa = .6; },
    // ---- Alicebrio ----
    "alicebrio:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 160, ritorno: 220, ruota: .15, colore: 0x7fe8c0 }); ar.simboli(d, "✦", "#d8fff0", { n: 5, dim: .25 }); ar.esplosione(d, 0x7fe8c0, 12, { velocita: 1.3 }); },
    "alicebrio:1": async (ar, l) => { const p = ar.pos(l); ar.simboli(p.clone().add(V(0, 1.6, 0)), "🔧", "#7fe8c0", { n: 1, dim: .45 }); await ar.orbita(l, { colore: 0x7fe8c0, testo: "✦", n: 6, dur: 800 }); },
    "alicebrio:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7fe8c0"); ar.schermo("fiori", 2000); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.crescita(l, { scala: 1.3, dur: 500, colore: 0x7fe8c0 }); await ar.raggio(a.clone().add(V(0, .6, 0)), d.clone().add(V(0, .6, 0)), { colore: 0x7fe8c0, spessore: .2, dur: 600 });
      ar.esplosione(d, 0x7fe8c0, 55, { velocita: 2.8 }); ar.scossa = .45; ar.colonna(a, 0x7fe8c0, { alt: 2.6, larg: .9 }); ar.simboli(a, "+", "#7fe8c0", { n: 6, dim: .35 }); },
    // ---- Auroray ----
    "auroray:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.proiettile(a.clone().add(V(0, .6, 0)), d.clone().add(V(0, .6, 0)), { colore: 0xbfe6ff, dim: .4, arco: 0, dur: 260 }); ar.esplosione(d, 0xbfe6ff, 14, { velocita: 1.5 }); },
    "auroray:1": async (ar, l) => { const p = ar.pos(l); ar.luceScena(0x0c1626, { intensita: .5, dur: 900 }); await ar.colonna(p, 0xbfe6ff, { alt: 2.6, larg: 1.2 }); ar.simboli(p, "🛡", "#e8f4ff", { n: 1, dim: .55 }); },
    "auroray:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e8f4ff"); ar.schermo("bianco", 300); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { ar.ondaTerra(a, 0xbfe6ff, 3 + k * 2); await ar.attendi(140); }
      ar.simboli(d, "📯", "#ffffff", { n: 1, dim: .55 }); ar.schermo("terremoto", 900); ar.ondaTerra(d, 0xbfe6ff, 10); ar.esplosione(d, 0xe8f4ff, 60, { velocita: 3 }); ar.scossa = .65; },
    // ---- Ludorally ----
    "ludorally:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 130, ritorno: 200, ruota: .6, colore: 0x2f8a4a }); ar.esplosione(d, 0xb08a5a, 18, { velocita: 1.8, su: .6 }); ar.fendente(d.clone().add(V(0, .4, 0)), { colore: 0x8ad08a, rot: .2 }); },
    "ludorally:1": async (ar, l) => { const p = ar.pos(l); await ar.vortice(l, { giri: 2, dur: 600, colore: 0xb08a5a }); ar.esplosione(p, 0xb08a5a, 30, { velocita: 1.4, su: 1.5, gravita: .4, durata: 1300 }); },
    "ludorally:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2f8a4a"); ar.schermo("polvere", 2000); const d = ar.pos(1 - l);
      await ar.salto(l, { h: 1.8, dur: 520, giri: 1, sulBersaglio: true, colore: 0x2f8a4a }); ar.ondaTerra(d, 0xb08a5a, 10);
      ar.esplosione(d, 0xb08a5a, 50, { velocita: 2.6, su: .8 }); ar.esplosione(d, 0x2f8a4a, 30, { velocita: 2.2 }); ar.scossa = .6; },
    // ---- Giulight ----
    "giulight:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.proiettile(a.clone().add(V(0, .8, 0)), d.clone().add(V(0, .6, 0)), { colore: 0xc8a0ff, dim: .45, arco: .25, dur: 320 }); ar.simboli(d, "✧", "#e8d8ff", { n: 5, dim: .25 }); },
    "giulight:1": async (ar, l) => { const p = ar.pos(l); await ar.vortice(l, { giri: 2, dur: 650, colore: 0xc8a0ff }); ar.simboli(p.clone().add(V(0, .8, 0)), "〰", "#c8a0ff", { n: 4, dim: .3 }); },
    "giulight:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8a0ff"); ar.schermo("incanto", 2000); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.orbita(l, { colore: 0xc8a0ff, testo: "✦", n: 8, dur: 700, raggio: .9 }); await ar.raggio(a.clone().add(V(0, .7, 0)), d.clone().add(V(0, .6, 0)), { colore: 0xe8d8ff, spessore: .22, dur: 650 });
      ar.schermo("bianco", 160); ar.esplosione(d, 0xc8a0ff, 65, { velocita: 3.2 }); ar.simboli(d, "🏁", "#ffffff", { n: 1, dim: .5 }); ar.scossa = .55; },
    // ---- Senèsprint ----
    "senesprint:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.simboli(a.clone().add(V(0, 1.4, 0)), "📯", "#d49a2a", { n: 1, dim: .4 }); await ar.scatto(l, { k: .95, andata: 120, ritorno: 180, ruota: .2, colore: 0xd49a2a }); ar.esplosione(d, 0xd49a2a, 14, { velocita: 1.5 }); },
    "senesprint:1": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(d.clone().add(V(0, 1.4, 0)), "⚠", "#ffd04a", { n: 1, dim: .55 }); ar.schermo("allarme", 900); await ar.attendi(300); ar.simboli(d, "💫", "#ffd04a", { n: 3, dim: .35 }); },
    "senesprint:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d49a2a"); ar.schermo("rosso", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.proiettile(a.clone().add(V(0, 1, 0)), d.clone().add(V((k - 2) * .15, .5, 0)), { colore: 0xd49a2a, simbolo: "📄", dim: .4, arco: .5, dur: 300 }); ar.esplosione(d, 0xd49a2a, 10, { velocita: 1.6 }); await ar.attendi(130); }
      await ar.attendi(200); ar.simboli(d, "!!", "#ffffff", { n: 1, dim: .6 }); ar.esplosione(d, 0xffd04a, 40, { velocita: 2.6 }); ar.scossa = .5; },
    // ---- Pipster ----
    "pipster:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.proiettile(a.clone().add(V(0, 1, 0)), d.clone().add(V(0, .6, 0)), { colore: 0x9aa3ad, simbolo: "🪝", dim: .5, arco: .4, dur: 340, ritorno: true }); ar.esplosione(d, 0x9aa3ad, 14, { velocita: 1.5 }); },
    "pipster:1": async (ar, l) => { const p = ar.pos(l); for (const s of ["🔧", "🔩", "⚙"]) { ar.simboli(p.clone().add(V(0, 1.4, 0)), s, "#c8ccd2", { n: 1, dim: .4 }); await ar.attendi(180); } ar.colonna(p, 0x8ad08a, { alt: 2.2, larg: .9 }); },
    "pipster:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9aa3ad"); ar.schermo("allarme", 2000); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.linea(a.clone().add(V(0, 1, 0)), d.clone().add(V(0, .7, 0)), 0xc8ccd2, { dur: 900, spessore: .04, onde: 2 }); await ar.attendi(300);
      await ar.salto(1 - l, { h: 2.2, dur: 600, giri: 1, colore: 0x9aa3ad }); ar.ondaTerra(d, 0x9aa3ad, 10); ar.esplosione(d, 0x9aa3ad, 60, { velocita: 3 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .7; },
    // ---- Samupick ----
    "samupick:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 170, ritorno: 220, ruota: .1, colore: 0xff8a2a }); ar.ondaTerra(d, 0xff8a2a, 3); ar.esplosione(d, 0xff8a2a, 16, { velocita: 1.6 }); },
    "samupick:1": async (ar, l) => { const p = ar.pos(l); await ar.crescita(l, { scala: 1.25, dur: 500, colore: 0xff8a2a }); ar.simboli(p.clone().add(V(0, 1.5, 0)), "📦", "#ff8a2a", { n: 1, dim: .45 }); ar.esplosione(p, 0xff8a2a, 20, { velocita: 1.2, su: 2, gravita: -.4 }); },
    "samupick:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8a2a"); ar.schermo("polvere", 2000); ar.luceScena(0x2a1200, { intensita: .7, dur: 2000 }); const d = ar.pos(1 - l);
      await ar.crescita(l, { scala: 1.4, dur: 450, colore: 0xff8a2a }); await ar.scatto(l, { k: 1, andata: 110, ritorno: 200, ruota: .1, colore: 0xff8a2a });
      ar.schermo("terremoto", 900); ar.ondaTerra(d, 0xb08a5a, 12); ar.esplosione(d, 0xff8a2a, 70, { velocita: 3.4 }); ar.esplosione(d, 0xb08a5a, 30, { velocita: 2, su: .6 }); ar.scossa = .75; },
    // ---- Diegofumo ----
    "diegofumo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 110, ritorno: 170, ruota: .8, colore: 0xff2e2e }); ar.fendente(d.clone().add(V(0, .5, 0)), { colore: 0xff2e2e, rot: .1 }); ar.esplosione(d, 0x8a8a8a, 14, { velocita: 1.2, su: 1.5, gravita: -.3 }); },
    "diegofumo:1": async (ar, l) => { const p = ar.pos(l); await ar.vortice(l, { giri: 3, dur: 650, colore: 0xaaaaaa }); ar.esplosione(p, 0xbbbbbb, 40, { velocita: 1.3, su: 1.4, gravita: -.2, durata: 1400, dimensione: .2 }); },
    "diegofumo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e2e"); ar.schermo("calore", 2000); const d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .6 + k * .15, andata: 90, ritorno: 80, ruota: 1, colore: 0xff2e2e }); ar.esplosione(d, 0xaaaaaa, 18, { velocita: 1.4, su: 1.5, gravita: -.3 }); }
      await ar.teletrasporto(l, { colore: 0xff2e2e, dietro: true }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xff2e2e, scala: 1.6 }); ar.esplosione(d, 0xff2e2e, 60, { velocita: 3 }); ar.scossa = .7; },
    // ---- Vikyrush ----
    "vikyrush:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.raggio(a.clone().add(V(0, .6, 0)), d.clone().add(V(0, .6, 0)), { colore: 0xff3aa8, spessore: .1, dur: 300 }); ar.esplosione(d, 0xff3aa8, 14, { velocita: 1.6 }); },
    "vikyrush:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("disco", 900); ar.lampo(0xff3aa8, 6, p.clone().add(V(0, 1, 0))); await ar.teletrasporto(l, { colore: 0xff3aa8, dietro: false }); ar.simboli(p, "✦", "#ff9ad8", { n: 6, dim: .3 }); },
    "vikyrush:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3aa8"); ar.schermo("spazio", 2000); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.cloni(l, { n: 3, colore: 0xff3aa8, dur: 500 }); ar.missili(a.clone().add(V(0, 1, 0)), d.clone().add(V(0, .6, 0)), { n: 6, colore: 0xff3aa8 });
      await ar.scatto(l, { k: 1, andata: 80, ritorno: 160, ruota: .2, colore: 0xff9ad8 }); ar.schermo("bianco", 160); ar.esplosione(d, 0xff3aa8, 70, { velocita: 3.4 }); ar.simboli(d, "⭐", "#ffe9a8", { n: 3, dim: .4 }); ar.scossa = .65; },
    // ---- Tizitank ----
    "tizitank:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 200, ritorno: 240, ruota: .05, colore: 0xa8ff2a }); ar.ondaTerra(d, 0xa8ff2a, 3); ar.esplosione(d, 0xa8ff2a, 14, { velocita: 1.4 }); },
    "tizitank:1": async (ar, l) => { const p = ar.pos(l); ar.ondaTerra(p, 0x8a7a5a, 4); await ar.colonna(p, 0xa8ff2a, { alt: 2.4, larg: 1.3 }); ar.simboli(p, "⛰", "#a8ff2a", { n: 1, dim: .55 }); },
    "tizitank:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#a8ff2a"); ar.schermo("terremoto", 2000); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.pioggia(d, { colore: 0x9aa3ad, testo: "▮", n: 14, dur: 900, larg: 1.4 }); await ar.attendi(400);
      await ar.scatto(l, { k: 1, andata: 160, ritorno: 220, ruota: .05, colore: 0xa8ff2a }); ar.ondaTerra(d, 0xa8ff2a, 12); ar.esplosione(d, 0xa8ff2a, 55, { velocita: 3 }); ar.esplosione(d, 0x9aa3ad, 30, { velocita: 2.2 }); ar.scossa = .8; },
    // ---- Simonator ----
    "simonator:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.esplosione(a, 0xff5a1a, 12, { velocita: 1.2, su: .4 }); await ar.scatto(l, { k: 1, andata: 100, ritorno: 180, ruota: .1, colore: 0xff5a1a }); ar.esplosione(d, 0xff5a1a, 16, { velocita: 1.7 }); },
    "simonator:1": async (ar, l) => { const p = ar.pos(l); ar.luceScena(0x2a0800, { intensita: .6, dur: 900 }); await ar.crescita(l, { scala: 1.3, dur: 550, colore: 0xff5a1a }); ar.colonna(p, 0xff5a1a, { alt: 2.6 }); ar.esplosione(p, 0xff8a2a, 25, { velocita: 1.6, su: 2, gravita: -.4 }); },
    "simonator:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff5a1a"); ar.schermo("inferno", 2000); ar.luceScena(0x1a0600, { intensita: .9, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.esplosione(a, k % 2 ? 0x777777 : 0xff5a1a, 16, { velocita: 1.6, su: .5 }); ar.scossa = .25; await ar.attendi(90); }
      await ar.scatto(l, { k: 1, andata: 90, ritorno: 180, ruota: .15, colore: 0xff5a1a }); ar.schermo("bianco", 160); ar.ondaTerra(d, 0xff5a1a, 12); ar.esplosione(d, 0xff5a1a, 75, { velocita: 3.6 }); ar.scossa = .8; },
    // ---- Mauriboss ----
    "mauriboss:0": async (ar, l) => { const d = ar.pos(1 - l); ar.simboli(ar.pos(l).clone().add(V(0, 1.5, 0)), "☝", "#d8dde4", { n: 1, dim: .45 }); await ar.attendi(200); ar.colonna(d, 0xd8dde4, { alt: 2, larg: .6, dur: 500 }); ar.esplosione(d, 0xd8dde4, 16, { velocita: 1.5 }); },
    "mauriboss:1": async (ar, l) => { const p = ar.pos(l); await ar.orbita(l, { colore: 0xd8dde4, testo: "◆", n: 6, dur: 700 }); ar.colonna(p, 0xd8dde4, { alt: 2.6, larg: 1.3 }); ar.simboli(p, "🛡", "#d8dde4", { n: 1, dim: .55 }); },
    "mauriboss:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8dde4"); ar.schermo("dorato", 2200); ar.luceScena(0x101216, { intensita: .85, dur: 2200 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { ar.proiettile(a.clone().add(V((k - 1.5) * .3, 1.2, 0)), d.clone().add(V((k - 1.5) * .2, .4, 0)), { colore: 0xff2e2e, simbolo: "🚦", dim: .45, arco: .5, dur: 330 }); await ar.attendi(110); }
      await ar.attendi(250); ar.schermo("allarme", 900); ar.ondaTerra(d, 0xd8dde4, 12); ar.esplosione(d, 0xd8dde4, 70, { velocita: 3.2 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .45 }); ar.scossa = .75; },
    // ---- Lollostorm (Ultra) ----
    "lollostorm:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.linea(a.clone().add(V(0, .35, 0)), d.clone().add(V(0, .35, 0)), 0x2a8aff, { dur: 300, spessore: .035 }); await ar.scatto(l, { k: 1, andata: 80, ritorno: 140, ruota: .1, colore: 0x2a8aff }); ar.fulmine(d.clone().add(V(0, 2, 0)), d, { colore: 0x8fd0ff, volte: 1 }); ar.esplosione(d, 0x2a8aff, 16, { velocita: 1.8 }); },
    "lollostorm:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("tempesta", 1000); await ar.orbita(l, { colore: 0x2a8aff, testo: "⚡", n: 6, dur: 750, raggio: .85 }); ar.fulmine(p.clone().add(V(0, 3, 0)), p, { colore: 0x8fd0ff, volte: 2 }); ar.colonna(p, 0x2a8aff, { alt: 2.8 }); },
    "lollostorm:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2a8aff"); ar.schermo("tempesta", 2400); ar.luceScena(0x040a1c, { intensita: .9, dur: 2400 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.crescita(l, { scala: 1.4, dur: 500, colore: 0x2a8aff }); ar.linea(a.clone().add(V(0, .35, 0)), d.clone().add(V(0, .35, 0)), 0x8fd0ff, { dur: 700, spessore: .06, onde: 1 });
      await ar.scatto(l, { k: 1, andata: 70, ritorno: 200, ruota: .1, colore: 0x2a8aff });
      for (let k = 0; k < 3; k++) { ar.fulmine(d.clone().add(V((k - 1) * .6, 3.2, 0)), d, { colore: 0x8fd0ff, volte: 1 }); await ar.attendi(120); }
      ar.schermo("bianco", 200); ar.ondaTerra(d, 0x2a8aff, 12); ar.esplosione(d, 0x2a8aff, 85, { velocita: 3.8 }); ar.esplosione(d, 0xffffff, 30, { velocita: 2.4 }); ar.scossa = .9; },
    // ---- Ritruck ----
    "ritruck:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.salto(l, { h: 1.2, dur: 480, giri: 0, sulBersaglio: true, colore: 0xff6a1f }); ar.ondaTerra(d, 0xff6a1f, 5); ar.esplosione(d, 0xff6a1f, 18, { velocita: 1.8 }); ar.scossa = .3; },
    "ritruck:1": async (ar, l) => { const p = ar.pos(l); for (let k = 0; k < 3; k++) { ar.ondaTerra(p, 0xff6a1f, 2 + k); await ar.attendi(160); } await ar.colonna(p, 0xff6a1f, { alt: 2.4, larg: 1.3 }); ar.simboli(p, "🛡", "#ffb07a", { n: 1, dim: .55 }); },
    "ritruck:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6a1f"); ar.schermo("terremoto", 2400); ar.luceScena(0x1c0a00, { intensita: .85, dur: 2400 }); const d = ar.pos(1 - l);
      await ar.crescita(l, { scala: 1.6, dur: 600, colore: 0xff6a1f }); await ar.salto(l, { h: 3, dur: 700, giri: 0, sulBersaglio: true, colore: 0xff6a1f });
      ar.schermo("crepe", 1200); ar.ondaTerra(d, 0xff6a1f, 14); ar.esplosione(d, 0xff6a1f, 85, { velocita: 3.8 }); ar.esplosione(d, 0x9aa3ad, 40, { velocita: 2.6 }); ar.scossa = 1; },
    // ================= Brand Vestiti (dic 2026) =================
    // ---- Pip Lauren ----
    "piplauren:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 140, ritorno: 200, ruota: .3, colore: 0x1f3a6a }); ar.fendente(ALTO(d, .4), { colore: 0xf0e2c0, rot: .6 }); ar.esplosione(d, 0xf0e2c0, 14, { velocita: 1.5 }); },
    "piplauren:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.simboli(ALTO(a, 1.5), "☕", "#f0e2c0", { n: 1, dim: .45 }); await ar.attendi(300); ar.simboli(ALTO(d, .8), "⬇", "#8a9ad8", { n: 3, dim: .35 }); },
    "piplauren:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#1f3a6a"); ar.schermo("polvere", 1900); const d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { ar.ondaTerra(d, 0x8a6a3a, 2 + k); await ar.attendi(120); }
      await ar.scatto(l, { k: 1, andata: 110, ritorno: 200, ruota: .1, colore: 0x1f3a6a }); ar.fendente(ALTO(d, .5), { colore: 0xf0e2c0, scala: 1.4 }); ar.esplosione(d, 0x8a6a3a, 40, { velocita: 2.4, su: .6 }); ar.scossa = .55; },
    // ---- Diegidas ----
    "diegidas:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); for (let k = 0; k < 3; k++) ar.linea(ALTO(a, .25 + k * .12), ALTO(d, .25 + k * .12), 0xffffff, { dur: 260, spessore: .025 }); await ar.scatto(l, { k: 1, andata: 90, ritorno: 140, ruota: .2, colore: 0x3a7bff }); ar.esplosione(d, 0xffffff, 14, { velocita: 1.6 }); },
    "diegidas:1": async (ar, l) => { const p = ar.pos(l); await ar.teletrasporto(l, { colore: 0x3a7bff, dietro: false }); ar.simboli(ALTO(p, .4), "⚽", "#ffffff", { n: 2, dim: .35 }); },
    "diegidas:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3a7bff"); ar.schermo("velocita", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.salto(l, { h: 1.6, dur: 520, giri: 1, sulBersaglio: false, colore: 0x3a7bff }); await ar.proiettile(ALTO(a, 1.2), ALTO(d, .5), { colore: 0xffffff, simbolo: "⚽", dim: .5, arco: .3, dur: 340, ruota: 1 });
      ar.schermo("bianco", 140); ar.esplosione(d, 0x3a7bff, 55, { velocita: 3 }); ar.simboli(d, "GOL!", "#ffffff", { n: 1, dim: .5 }); ar.scossa = .55; },
    // ---- Ludostone ----
    "ludostone:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 180, ritorno: 230, ruota: .05, colore: 0x6a7a3a }); ar.ondaTerra(d, 0x6a7a3a, 3); ar.esplosione(d, 0x6a7a3a, 14, { velocita: 1.4 }); },
    "ludostone:1": async (ar, l) => { const p = ar.pos(l); await ar.colonna(p, 0x9adf4a, { alt: 2.4, larg: 1.2 }); ar.simboli(p, "🧭", "#9adf4a", { n: 1, dim: .55 }); },
    "ludostone:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a7a3a"); ar.schermo("mare", 1900); const d = ar.pos(1 - l);
      await ar.orbita(l, { colore: 0x9adf4a, testo: "✦", n: 4, dur: 650, raggio: .9 }); ar.pioggia(d, { colore: 0x8a8a6a, testo: "▮", n: 10, dur: 800, larg: 1.2 }); await ar.attendi(350);
      await ar.scatto(l, { k: 1, andata: 150, ritorno: 220, ruota: .05, colore: 0x6a7a3a }); ar.ondaTerra(d, 0x9adf4a, 9); ar.esplosione(d, 0x6a7a3a, 45, { velocita: 2.6 }); ar.scossa = .6; },
    // ---- Senè Vuitton ----
    "senevuitton:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 120, ritorno: 170, ruota: .5, colore: 0xb07a3a }); ar.fendente(ALTO(d, .4), { colore: 0xf2c14e, rot: -.4 }); ar.esplosione(d, 0xb07a3a, 14, { velocita: 1.5 }); },
    "senevuitton:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.proiettile(ALTO(a, .8), ALTO(d, .6), { colore: 0xb07a3a, simbolo: "🧳", dim: .5, arco: .6, dur: 420, ruota: .6 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .35 }); },
    "senevuitton:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b07a3a"); ar.schermo("soldi", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.orbita(l, { colore: 0xf2c14e, testo: "✧", n: 8, dur: 700, raggio: .9 }); ar.pioggia(d, { colore: 0xf2c14e, testo: "✦", n: 14, dur: 800, larg: 1.3 }); await ar.attendi(300);
      await ar.scatto(l, { k: 1, andata: 100, ritorno: 180, ruota: .2, colore: 0xb07a3a }); ar.esplosione(d, 0xf2c14e, 55, { velocita: 3 }); ar.scossa = .55; },
    // ---- Ritachino ----
    "ritachino:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.proiettile(ALTO(a, .8), ALTO(d, .5), { colore: 0xffd23a, simbolo: "🧸", dim: .55, arco: .9, dur: 420, ruota: 1 }); ar.esplosione(d, 0xff4fa8, 14, { velocita: 1.6 }); },
    "ritachino:1": async (ar, l) => { const p = ar.pos(l), d = ar.pos(1 - l); ar.schermo("disco", 900); ar.lampo(0xffffff, 6, ALTO(p, 1)); await ar.attendi(250); ar.simboli(d, "💫", "#ff4fa8", { n: 3, dim: .35 }); },
    "ritachino:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd23a"); ar.schermo("festa", 2000); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.proiettile(ALTO(a, .9), ALTO(d, .5).add(V((k - 2) * .2, 0, 0)), { colore: k % 2 ? 0xff4fa8 : 0xffd23a, simbolo: k % 2 ? "❤" : "🧸", dim: .45, arco: .5 + k * .15, dur: 380 }); await ar.attendi(110); }
      await ar.attendi(250); ar.esplosione(d, 0xff4fa8, 45, { velocita: 2.8 }); ar.esplosione(d, 0xffd23a, 30, { velocita: 2.2 }); ar.scossa = .5; },
    // ---- Alidior ----
    "alidior:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .9, andata: 160, ritorno: 220, ruota: .15, colore: 0xf4ead0 }); ar.simboli(d, "✦", "#f4ead0", { n: 5, dim: .25 }); ar.esplosione(d, 0x1a1a1a, 12, { velocita: 1.3 }); },
    "alidior:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("fiori", 900); await ar.orbita(l, { colore: 0xf4ead0, testo: "❀", n: 6, dur: 800 }); ar.colonna(p, 0x7fe8a0, { alt: 2.2, larg: .9 }); ar.simboli(p, "+", "#7fe8a0", { n: 4, dim: .3 }); },
    "alidior:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f4ead0"); ar.schermo("fiori", 2000); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.crescita(l, { scala: 1.3, dur: 500, colore: 0xf4ead0 }); await ar.raggio(ALTO(a, .6), ALTO(d, .6), { colore: 0xf4ead0, spessore: .2, dur: 600 });
      ar.esplosione(d, 0xf4ead0, 50, { velocita: 2.8 }); ar.scossa = .45; ar.colonna(a, 0x7fe8a0, { alt: 2.6, larg: .9 }); ar.simboli(a, "+", "#7fe8a0", { n: 6, dim: .35 }); },
    // ---- Aurorcler ----
    "aurorcler:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.proiettile(ALTO(a, .8), ALTO(d, .5), { colore: 0xffffff, simbolo: "❄", dim: .45, arco: .7, dur: 380 }); ar.esplosione(d, 0xeaf4ff, 16, { velocita: 1.5 }); },
    "aurorcler:1": async (ar, l) => { const p = ar.pos(l); ar.luceScena(0x0c1626, { intensita: .5, dur: 900 }); await ar.colonna(p, 0xeaf4ff, { alt: 2.6, larg: 1.3 }); ar.simboli(p, "🛡", "#eaf4ff", { n: 1, dim: .55 }); },
    "aurorcler:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#eaf4ff"); ar.schermo("gelo", 2000); const d = ar.pos(1 - l);
      ar.pioggia(d, { colore: 0xffffff, testo: "❄", n: 18, dur: 900, larg: 1.4 }); await ar.attendi(450);
      ar.ondaTerra(d, 0xeaf4ff, 10); ar.esplosione(d, 0xffffff, 60, { velocita: 3 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .6; },
    // ---- Suprimo ----
    "suprimo:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.salto(l, { h: 1, dur: 420, giri: 1, sulBersaglio: true, colore: 0xe0202a }); ar.esplosione(d, 0xe0202a, 16, { velocita: 1.7 }); },
    "suprimo:1": async (ar, l) => { const p = ar.pos(l); ar.luceScena(0x200404, { intensita: .5, dur: 900 }); await ar.crescita(l, { scala: 1.3, dur: 500, colore: 0xe0202a }); ar.colonna(p, 0xe0202a, { alt: 2.4 }); ar.simboli(ALTO(p, 1.4), "★", "#ffffff", { n: 3, dim: .3 }); },
    "suprimo:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e0202a"); ar.schermo("rosso", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.cloni(l, { n: 4, colore: 0xe0202a, dur: 450 }); for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .6 + k * .15, andata: 80, ritorno: 80, ruota: .4, colore: 0xe0202a }); ar.esplosione(d, 0xe0202a, 16, { velocita: 1.6 }); }
      ar.schermo("bianco", 140); ar.ondaTerra(d, 0xe0202a, 9); ar.esplosione(d, 0xffffff, 40, { velocita: 2.6 }); ar.scossa = .6; },
    // ---- Tizike ----
    "tizike:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.salto(l, { h: 1.4, dur: 460, giri: 0, sulBersaglio: true, colore: 0xff7a1a }); ar.fendente(ALTO(d, .3), { colore: 0xff7a1a, rot: -.3 }); ar.esplosione(d, 0xff7a1a, 16, { velocita: 1.8 }); },
    "tizike:1": async (ar, l) => { const p = ar.pos(l); await ar.vortice(l, { giri: 3, dur: 600, colore: 0xff7a1a }); ar.esplosione(p, 0xffffff, 24, { velocita: 1.2, su: 1.6, gravita: -.2, durata: 1200, dimensione: .18 }); },
    "tizike:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7a1a"); ar.schermo("velocita", 2000); const d = ar.pos(1 - l);
      await ar.salto(l, { h: 2.4, dur: 600, giri: 1, sulBersaglio: false, colore: 0xff7a1a }); await ar.teletrasporto(l, { colore: 0xff7a1a, dietro: true });
      ar.fendente(ALTO(d, .5), { colore: 0xff7a1a, scala: 1.7, rot: -.5 }); ar.schermo("bianco", 140); ar.esplosione(d, 0xff7a1a, 65, { velocita: 3.2 }); ar.scossa = .7; },
    // ---- Giuliaga ----
    "giuliaga:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.linea(ALTO(a, .9), ALTO(d, .7), 0xc8ccd8, { dur: 320, spessore: .04 }); await ar.attendi(200); ar.esplosione(d, 0x2a2a34, 14, { velocita: 1.4 }); ar.simboli(d, "✦", "#c8ccd8", { n: 3, dim: .25 }); },
    "giuliaga:1": async (ar, l) => { const p = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x08080e, { intensita: .6, dur: 900 }); await ar.crescita(l, { scala: 1.4, dur: 500, colore: 0x2a2a34 }); ar.simboli(ALTO(d, .8), "⬇", "#b84aff", { n: 3, dim: .35 }); },
    "giuliaga:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8ccd8"); ar.schermo("notte", 2000); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.pioggia(d, { colore: 0x9fb8d8, testo: "│", n: 18, dur: 900, larg: 1.5 }); await ar.cloni(l, { n: 3, colore: 0x2a2a34, dur: 500 });
      await ar.raggio(ALTO(a, .6), ALTO(d, .6), { colore: 0xc8ccd8, spessore: .2, dur: 600 }); ar.esplosione(d, 0x8a8ea8, 60, { velocita: 3 }); ar.simboli(ALTO(d, .8), "⬇", "#b84aff", { n: 3, dim: .35 }); ar.scossa = .6; },
    // ---- Mauriface ----
    "mauriface:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: .95, andata: 150, ritorno: 210, ruota: .3, colore: 0xd8282a }); ar.fendente(ALTO(d, .5), { colore: 0xffffff, rot: 1 }); ar.esplosione(d, 0xd8282a, 14, { velocita: 1.5 }); },
    "mauriface:1": async (ar, l) => { const p = ar.pos(l); ar.luceScena(0x0c1422, { intensita: .5, dur: 900 }); await ar.colonna(p, 0xd8282a, { alt: 2.6, larg: 1.3 }); ar.simboli(p, "🛡", "#ffffff", { n: 1, dim: .55 }); },
    "mauriface:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8282a"); ar.schermo("gelo", 2000); const d = ar.pos(1 - l);
      ar.pioggia(d, { colore: 0xffffff, testo: "❄", n: 16, dur: 900, larg: 1.4 }); await ar.crescita(l, { scala: 1.4, dur: 500, colore: 0xd8282a });
      await ar.salto(l, { h: 2.6, dur: 650, giri: 0, sulBersaglio: true, colore: 0xd8282a }); ar.ondaTerra(d, 0xffffff, 11); ar.esplosione(d, 0xd8282a, 60, { velocita: 3.2 }); ar.scossa = .8; },
    // ---- Lollo Culture ----
    "lolloculture:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.proiettile(ALTO(a, .8), ALTO(d, .5), { colore: 0x9fd8ff, simbolo: "❄", dim: .45, arco: .2, dur: 300 }); ar.esplosione(d, 0x9fd8ff, 16, { velocita: 1.6 }); },
    "lolloculture:1": async (ar, l) => { const p = ar.pos(l); ar.schermo("gelo", 900); await ar.crescita(l, { scala: 1.3, dur: 500, colore: 0x9fd8ff }); ar.colonna(p, 0x9fd8ff, { alt: 2.6 }); },
    "lolloculture:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9fd8ff"); ar.schermo("notte", 2000); ar.luceScena(0x060a14, { intensita: .8, dur: 2000 }); const d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.colonna(d.clone().add(V((k - 2) * .45, 0, -.4)), 0xc8c0b0, { alt: 2, larg: .3, dur: 500 }); await ar.attendi(80); }
      await ar.scatto(l, { k: 1, andata: 100, ritorno: 200, ruota: .1, colore: 0x9fd8ff }); ar.schermo("bianco", 140); ar.esplosione(d, 0x9fd8ff, 60, { velocita: 3.2 }); ar.scossa = .7; },
    // ---- Alessikors (Ultra) ----
    "alessikors:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.proiettile(ALTO(a, .8), ALTO(d, .5), { colore: 0xd8b25a, simbolo: "👜", dim: .5, arco: .6, dur: 380, ruota: .5 }); ar.esplosione(d, 0xd8b25a, 18, { velocita: 1.8 }); },
    "alessikors:1": async (ar, l) => { const p = ar.pos(l); ar.luceScena(0x1a1006, { intensita: .5, dur: 900 }); await ar.orbita(l, { colore: 0xd8b25a, testo: "◆", n: 6, dur: 700 }); ar.colonna(p, 0xd8b25a, { alt: 2.8, larg: 1.2 }); ar.simboli(ALTO(p, 1.4), "⌚", "#f2c14e", { n: 1, dim: .5 }); },
    "alessikors:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8b25a"); ar.schermo("dorato", 2300); ar.luceScena(0x1a1006, { intensita: .85, dur: 2300 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.colonna(d.clone().add(V((k - 2) * .45, 0, -.5)), 0xd8b25a, { alt: 2 + (k % 3) * .5, larg: .3, dur: 500 }); await ar.attendi(90); }
      await ar.raggio(ALTO(a, .6), ALTO(d, .6), { colore: 0xffd98a, spessore: .25, dur: 700 }); ar.schermo("bianco", 160); ar.esplosione(d, 0xd8b25a, 80, { velocita: 3.6 }); ar.scossa = .85; },
    // ---- Viky White ----
    "vikywhite:0": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); for (const sx of [-1, 1]) ar.proiettile(ALTO(a, .8).add(V(sx * .5, .3, 0)), ALTO(d, .5), { colore: 0xffffff, simbolo: "➶", dim: .45, arco: .2, dur: 320 }); await ar.attendi(320); ar.esplosione(d, 0xff7a1a, 16, { velocita: 1.8 }); },
    "vikywhite:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); ar.linea(ALTO(a, .6), ALTO(d, .6), 0xff7a1a, { dur: 400, spessore: .05 }); await ar.attendi(350); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    "vikywhite:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7a1a"); ar.schermo("tagli", 2200); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(ALTO(a, .9).add(V((k % 2 ? 1 : -1) * .6, .3, 0)), ALTO(d, .5).add(V((k - 2.5) * .15, 0, 0)), { colore: k % 2 ? 0xff7a1a : 0xffffff, simbolo: "➶", dim: .45, arco: .25, dur: 320 }); await ar.attendi(90); }
      await ar.attendi(280); for (let k = -2; k <= 2; k++) ar.linea(ALTO(d, .4).add(V(-1, k * .2 - .3, 0)), ALTO(d, .4).add(V(1, k * .2 + .3, 0)), k % 2 ? 0x141414 : 0xffffff, { dur: 500, spessore: .05 });
      ar.esplosione(d, 0xff7a1a, 70, { velocita: 3.4 }); ar.scossa = .8; },
    // ---- Samiesel ----
    "samiesel:0": async (ar, l) => { const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 120, ritorno: 180, ruota: .3, colore: 0x3a5a8a }); ar.fendente(ALTO(d, .4), { colore: 0xc8ccd8, rot: .8 }); ar.esplosione(d, 0x3a5a8a, 16, { velocita: 1.6 }); },
    "samiesel:1": async (ar, l) => { const a = ar.pos(l), d = ar.pos(1 - l); await ar.getto(ALTO(a, .4), ALTO(d, .4), { colore: 0xff5a1a }); ar.esplosione(d, 0xff2e2e, 20, { velocita: 1.6, su: 1 }); },
    "samiesel:2": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e2e"); ar.schermo("inferno", 2200); ar.luceScena(0x1c0404, { intensita: .85, dur: 2200 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.crescita(l, { scala: 1.4, dur: 500, colore: 0x3a5a8a }); await ar.getto(ALTO(a, .4), ALTO(d, .4), { colore: 0xff5a1a });
      await ar.scatto(l, { k: 1, andata: 100, ritorno: 200, ruota: .2, colore: 0x3a5a8a }); ar.ondaTerra(d, 0xff2e2e, 10); ar.esplosione(d, 0xff5a1a, 75, { velocita: 3.6 }); ar.scossa = .9; },
  };

  // ============================================================
  //  APERTURA BUSTINA
  // ============================================================
  // Apertura della bustina:
  //  1. tocchi la bustina: trema e si illumina del colore della carta migliore che c'è dentro (più è rara, più a lungo)
  //  2. le carte escono in un mazzetto coperto: a ogni tocco se ne scopre una, la più rara è sempre l'ultima
  //  3. leggendarie e Ultra hanno un'entrata speciale: buio, serie, ruolo e tipo, poi la carta
  const VAL_RARITA = { comune: 0, rara: 1, epica: 2, leggendaria: 3, ultra: 4, jolly: 3.5 };
  const suono = (nome, ...a) => { try { if (typeof Suoni !== "undefined") Suoni[nome](...a); } catch (e) {} };
  class Apertura extends Base {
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

  // la stanza delle bustine usa gli stessi effetti della battaglia
  for (const k of ["attivaNuovi", "_prendiLuce", "fermo", "_sfx", "_luce", "_nPunti", "nEsplosione", "nGuscio", "nFulmine"]) Apertura.prototype[k] = Arena.prototype[k];
  Apertura.prototype.nOnda = () => Promise.resolve();   // le onde a terra qui non servono: ci sono gli anelli
  return { get disponibile() { return disponibile; }, Arena, Apertura, texFronte, imposta(o) { Object.assign(imp, o); }, get impostazioni() { return { ...imp }; }, _mosse: MOSSE_FX, _mosseNuove: MOSSE_NUOVE, svuotaCache() { for (const k in cacheFronte) { cacheFronte[k].dispose(); delete cacheFronte[k]; } } };
})();
