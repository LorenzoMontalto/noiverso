// ============================================================
//  MOSSE FINALI (29 dic 2026)
//  Le vecchie mosse finali delle carte (una per ognuna delle 559), riprese dalla battaglia 5 contro 5: adesso sono il modo in cui
//  ogni carta entra in campo. La mossa parte dal lato di chi la gioca e colpisce il posto della carta, che si gira sul colpo.
//  È solo disegno: niente cambia nelle regole. Usa gli effetti di scena3d.js (Effetti, particelle, bagliore) su una tela trasparente
//  sopra il tavolo. Il file si scarica quando comincia una battaglia (zone.js, caricaFinali), non all'apertura del gioco.
//  MOSSE: id carta → ricetta (ar = il palco, l = chi gioca: 0 tu, 1 l'altro, e = { id, nome })
// ============================================================
const Finali = (() => {
  if (!Scena3D.disponibile) return null;
  const { T, V, Effetti, TEMI, EXTRA, ARCOBALENO, aloneSprite, caldo, casuale, easing, forma, glifo, imp, lerp, luminosita, matAdditivo, matNastro, nastro, numCol, piuChiaro, puntino, qualitaFx, scelta, sfera, tieni, VS_UV, VS_FRESNEL, FS_GUSCIO, FS_ANELLO, FS_COLONNA } = Scena3D._interni;
  class Palco extends Effetti {
    constructor(box, fx, palco) {
      super(box); this.fx = fx; this.palco = palco; this.vel = 1; this.attivo = false; this.fino = 0;
      const s = this.scena; s.fog = new T.Fog(0x000000, 60, 200);
      s.add(new T.AmbientLight(0xffffff, .8)); const su = new T.DirectionalLight(0xffffff, .7); su.position.set(0, 7, 5); s.add(su);
      this.flash = new T.PointLight(0xffffff, 0, 14); s.add(this.flash); this.deriva = V(0, 0, 0); this.punta = V(0, 0, 0); this.inclina = -.3;
      // chi gioca e il posto della carta: due segnaposto invisibili, le ricette li spostano e gli effetti partono da lì
      this.lati = [0, 1].map(() => { const gruppo = new T.Group(), m = new T.MeshStandardMaterial({ transparent: true, opacity: 0, depthWrite: false }), g = new T.PlaneGeometry(.01, .01); tieni(m); tieni(g); const carta = new T.Mesh(g, [m, m]); carta.visible = false; carta.userData.materiali = [m, m]; gruppo.add(carta); s.add(gruppo); return { gruppo, carta, serie: "", occupata: false }; });
      this.elev = .62; this.attivaNuovi(true); this.punto = { x: 0, y: 0, w: 60 }; this.adattaCamera();
    }
    // scossa: quasi tutte le ricette la danno nel momento del colpo, ed è lì che la carta si gira
    get scossa() { return this._sc || 0; } set scossa(v) { if (v >= .24 && v > (this._sc || 0) + .05) this.colpo(); this._sc = Math.min(.3, v); }
    colpo() { const f = this.alColpo; this.alColpo = null; if (f) f(); }
    anima(durata, fn, ease = easing.out) { return new Promise(res => this.tween.push({ inizio: performance.now(), durata: Math.max(1, durata / (this.vel || 1)), fn, ease, res })); }
    attendi(ms) { return new Promise(f => setTimeout(f, ms / (this.vel || 1))); }
    fermo() {}   // i fermi immagine rallentavano troppo
    _u(l) { return this.lati[l]; } attiva(l) { return this.lati[l]; } pos(l) { return this.lati[l].gruppo.position.clone(); }
    adattaCamera() {
      if (!this.punto) return; const W = this.box.clientWidth || 300, H = this.box.clientHeight || 300, w = this.punto.w * 1.55, d = H / (2 * Math.tan(20 * Math.PI / 180) * w);
      const mira = this.guarda = V(0, 1.1, 0); this.camBase = mira.clone().addScaledVector(V(0, Math.sin(this.elev), Math.cos(this.elev)), d);
      this.cam.setViewOffset(W, H, W / 2 - this.punto.x, H / 2 - this.punto.y, W, H);   // il colpo cade esattamente sulla carta
    }
    _frame() { if (!this.attivo && performance.now() > this.fino) { if (!this.pulito) { this.pulito = true; this.r.setRenderTarget(null); this.r.clear(); } this._ult = performance.now(); return; } this.pulito = false; super._frame(); }
    // le ricette vecchie coloravano le luci dell'arena: qui si scurisce il tavolo per un momento
    luceScena(col, { dur = 1200 } = {}) { if (!this.attivo) return this.attendi(1); const e = document.createElement("div"); e.className = "fin-luce"; const c = new T.Color(col).multiplyScalar(.35); e.style.background = `rgb(${[c.r, c.g, c.b].map(x => Math.round(x * 255)).join(",")})`; e.style.setProperty("--dur", dur / this.vel + "ms"); this.fx.appendChild(e); setTimeout(() => e.remove(), dur / this.vel + 40); return this.attendi(dur); }
    lampo(col = 0xffffff, forza = 6, pos = null) { this._sfx(0, .03 * Math.min(2, forza / 6)); this.flash.color.setHex(col); if (pos) this.flash.position.copy(pos); return this.anima(380, t => { this.flash.intensity = (1 - t) * forza; }); }
    zoom() { return Promise.resolve(async () => {}); } cutin() { return Promise.resolve(); } _barra() {} cura() { return Promise.resolve(); }
    scritta() {}
    schermo(tipo, dur = 1200) {
      if (!this.fx || !this.attivo) return this.attendi(10);
      dur = dur / this.vel;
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
      const palco = this.palco;
      const scuoti = { terremoto: "scuoti-forte", crepe: "scuoti-forte", rosso: "scuoti-medio", tempesta: "scuoti-medio", ubriaco: "ubriaco", specchio: "specchio" }[tipo];
      if (palco && scuoti) { palco.classList.remove(scuoti); void palco.offsetWidth; palco.classList.add(scuoti); setTimeout(() => palco.classList.remove(scuoti), dur); }
      setTimeout(() => el.remove(), dur + 50);
      return this.attendi(80);
    }
    nOnda(pos, colore, raggio = 2.5, dur = 650) {
      const m = matAdditivo(VS_UV, FS_ANELLO, { uCol: { value: new T.Color(colore) }, uK: { value: 0 }, uI: { value: 2.2 } });
      const a = new T.Mesh(new T.PlaneGeometry(raggio * 2, raggio * 2), m); a.rotation.x = -Math.PI / 2; a.position.copy(pos); a.renderOrder = 4; this.scena.add(a);
      return this.anima(dur, t => { m.uniforms.uK.value = t; }, easing.out).then(() => this.scena.remove(a));
    }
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
    _nScudo(pos, colore, dur = 900) {
      const m = matAdditivo(VS_FRESNEL, FS_GUSCIO, { uCol: { value: new T.Color(colore) }, uK: { value: 0 }, uI: { value: 0 } });
      const b = new T.Mesh(new T.SphereGeometry(.95, 32, 16), m); b.position.copy(pos); b.scale.set(1, 1.15, .6); this.scena.add(b);
      forma(this.px, "runa", V(pos.x, .08, pos.z), V(0, 0, 0), { col: colore, I: 2, vita: dur / 1000, dim: 1.8 });
      return this.anima(dur, t => { m.uniforms.uI.value = 2.4 * Math.sin(t * Math.PI); b.rotation.y = t * 2; }, easing.lin).then(() => this.scena.remove(b));
    }
    _nColonna(pos, colore, { alt = 4, larg = .45, dur = 900 } = {}) {
      const P = this.px, mC = matAdditivo(VS_UV, FS_COLONNA, { uCol: { value: new T.Color(colore) }, uI: { value: 0 }, uT: { value: 0 } });
      const c = new T.Mesh(new T.CylinderGeometry(larg, larg * 1.2, alt, 32, 1, true), mC); c.position.set(pos.x, alt / 2, pos.z); this.scena.add(c);
      const n = Math.round(30 * qualitaFx());
      for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, r = larg * casuale(.6, 1.2); P.luce.emetti(V(pos.x + Math.cos(a) * r, casuale(0, alt * .3), pos.z + Math.sin(a) * r * .7), V(0, casuale(1.5, 3.5) * alt / 4, 0), { col: piuChiaro(colore, .3), I: 2.2, vita: casuale(.5, .9), dim: casuale(.04, .08), tipo: "bagliore", att: .4, ritardo: Math.random() * dur / 2000 }); }
      this.nOnda(V(pos.x, .04, pos.z), colore, larg * 3 + .6, dur * .8);
      return this.anima(dur, t => { mC.uniforms.uI.value = 1.6 * Math.sin(t * Math.PI); mC.uniforms.uT.value = t * dur / 1000; c.scale.set(1 + t * .3, .2 + t * .8, 1 + t * .3); c.position.y = alt / 2 * (.2 + t * .8); }, easing.lin).then(() => this.scena.remove(c));
    }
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
    // e = { id, nome, l, x, y, w (posto della carta sullo schermo), vel, max }. Risolve quando la carta si deve girare; gli effetti finiscono da soli
    entra(e) {
      const fai = MOSSE[e.id]; if (!fai) return Promise.resolve(); const io = this.giro = (this.giro || 0) + 1, D = V(0, 1.1, 0), A = V(e.l ? .9 : -.9, e.l ? 1.7 : 1.1, e.l ? -3 : 3);
      this.punto = { x: e.x, y: e.y, w: e.w }; this.adattaCamera(); this.cam.updateProjectionMatrix(); this.vel = e.vel || 1.6; this.attivo = true; this.fino = performance.now() + 6000; this._ult = performance.now(); this._sc = 0; this._daTornare = [];
      this.lati[e.l].gruppo.position.copy(A); this.lati[1 - e.l].gruppo.position.copy(D); for (const u of this.lati) { u.gruppo.scale.setScalar(1); u.gruppo.rotation.set(0, 0, 0); u.occupata = false; }
      const serie = PER_ID[e.id].serie; this.lati[e.l].serie = serie; this._tema = TEMI[serie] || null;
      return new Promise(ok => {
        this.alColpo = ok; const t = setTimeout(() => this.colpo(), e.max || 1500);
        Promise.resolve().then(() => fai(this, e.l, e)).catch(() => {}).then(() => { clearTimeout(t); if (this.giro !== io) return; this.colpo(); return this.attendi(1100); }).then(() => { if (this.giro === io) { this.attivo = false; this.fino = performance.now() + 900; } });
      });
    }
    // la prima volta la scheda grafica deve preparare i disegni: si fa fuori dallo schermo, prima che serva
    scalda() { this.punto = { x: -4000, y: -4000, w: 60 }; this.adattaCamera(); this.cam.updateProjectionMatrix(); this.fino = performance.now() + 500; const p = V(0, 1, 0); try { this.nEsplosione(p, 0xffffff, .5); this.nFuoco(p, { dur: 100 }); this.nRaggio(p, V(1, 1, 0), { dur: 100 }); this.nFulmine(p, V(1, 1, 0), { volte: 1 }); this.nOnda(p, 0xffffff, 1, 100); } catch (x) {} }
  }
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
    finale(ar, d, col, f = 1.3) { ar.schermo("bianco", 160); ar.colpo(); return ar.nEsplosione(d, col, f); },
    // gli effetti secondari delle mosse, uguali per tutte: brucia, indebolisce, stordisce, ruba
    brucia(ar, d) { return ar.nFuoco(d.clone().add(V(0, -.2, 0)), { colore: 0xff6a1a, dur: 700, larg: .4, forza: .7 }); },
    giu(ar, d) { return ar.simboli(ALTO(d, 1), "⬇", "#b84aff", { n: 3, dim: .4 }); },
    stordito(ar, d) { return ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); },
    ruba(ar, d, a, col = 0xf2c14e) { const P = ar.px; for (let i = 0; i < 18; i++) { const t = casuale(.5, .8); P.luce.emetti(ALTO(d, casuale(0, .6)), a.clone().sub(d).multiplyScalar(1 / t).add(V(0, 1.5, 0)), { col, I: 2.4, vita: t, dim: .08, tipo: "bagliore", g: 3, ritardo: i * .03 }); } },
  };
  const ALTO = (p, h) => p.clone().add(V(0, h, 0));
  const MOSSE = {
    "loca": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e46"); const d = ar.pos(1 - l); ar.schermo("rosso", 2200); ar.luceScena(0x14040a, { intensita: .85, dur: 2200 });
      for (let k = 0; k < 4; k++) { await ar.teletrasporto(l, { colore: 0xff2e46, dietro: k % 2 === 1 }); ar.fendente(ALTO(d, casuale(0, .5)), { colore: 0xff9aa8, scala: 1.4, rot: Math.random() * 3 }); ar.fermo(50); await ar.attendi(120); }
      EXTRA.neon(ar, d, 0xff2e46, 1.2); NV.finale(ar, d, 0xff2e46, 1.3); ar.scossa = .8; },
    "fuego": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7a45"); ar.schermo("calore", 2000); ar.luceScena(0xff5a1f, { intensita: .9, dur: 2000 }); const d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { ar.colonna(d.clone().add(V((k - 1) * .7, 0, (k % 2) * .4)), 0xff7a45, { alt: 4.5, larg: .35, dur: 1000 }); await ar.attendi(180); }
      await ar.pioggia(d, { colore: 0xffb347, n: 22, dur: 700 }); ar.scossa = .3; },
    "reina": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e46"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x14040a, { intensita: .85, dur: 2400 });
      EXTRA.neon(ar, a, 0xff2e46, 1);
      await Promise.all([NV.raffica(ar, a.clone().add(V(-1.2, .6, .3)), d, { col: 0xffd04a, n: 6, dim: .18 }), NV.raffica(ar, a.clone().add(V(1.2, .6, .3)), d, { col: 0xffd04a, n: 6, dim: .18 })]);
      NV.pioggia(ar, d, { fo: "rombo", colori: [0xf2c14e, 0xffe08a], n: 24 }); NV.finale(ar, d, 0xff2e46, 1.3); ar.scossa = .7; },
    "chapo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fd38a"); ar.schermo("soldi", 2000); ar.schermo("oro", 900); const d = ar.pos(1 - l);
      const p = ar.pioggia(d, { colore: 0x4fd38a, testo: "$", n: 26, dur: 900 }); await ar.proiettile(ar.pos(l), d, { colore: 0xf2c14e, dim: 1.1, arco: 1.4, dur: 700 }); ar.lampo(0xf2c14e, 7, d); ar.scossa = .3; await p; },
    "rojo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e46"); ar.schermo("rosso", 1700); ar.luceScena(0xff1a1a, { intensita: 1, dur: 1700 }); await ar.crescita(l, { scala: 1.35, dur: 600 });
      await ar.scatto(l, { k: .92, andata: 160, ritorno: 420, ruota: .6, colore: 0xff2e46 }); ar.ondaTerra(ar.pos(1 - l), 0xff2e46, 6); ar.scossa = .4; ar.lampo(0xff2e46, 8, ar.pos(1 - l)); },
    "ombra": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a5aff"); const d = ar.pos(1 - l); ar.schermo("buio", 2200); ar.luceScena(0x020206, { intensita: .95, dur: 2200 });
      EXTRA.notte(ar, ar.pos(l), 0x6a5aff, 1.2); await ar.attendi(300); await ar.teletrasporto(l, { colore: 0x1a1a2a, dietro: true });
      ar.fermo(150); ar.fendente(ALTO(d, .3), { colore: 0xffffff, scala: 2, rot: .3 }); await ar.attendi(200); NV.finale(ar, d, 0x6a5aff, 1.3); EXTRA.neon(ar, d, 0x6a5aff, .8); ar.scossa = .8; },
    "pelado": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#bbbbbb"); await ar.salto(l, { h: 2.6, dur: 750, giri: 0, colore: 0xbbbbbb }); ar.schermo("terremoto", 1300); ar.schermo("crepe", 1400); ar.scossa = .55;
      const d = ar.pos(1 - l); ar.ondaTerra(d, 0xbbbbbb, 8); ar.ondaTerra(d, 0xff7a45, 5); ar.esplosione(V(d.x, .1, d.z), 0x8a7a6a, 80, { velocita: 3, su: 1.5, gravita: 4, dimensione: .18, durata: 1300 }); await ar.attendi(400); },
    "fiesta": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b866ff"); ar.schermo("disco", 2200); ar.luceScena(0xb866ff, { intensita: .7, dur: 2200 }); await ar.orbita(1 - l, { colore: 0xff6bd6, n: 7, dur: 900, raggio: 1 });
      await ar.getto(ar.pos(1 - l), ar.pos(l), { colore: 0x4fd38a, dur: 700, densita: 5, apertura: .15 }); ar.lampo(0xb866ff, 6); },
    "diablo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e2e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("inferno", 2200); ar.luceScena(0x140202, { intensita: .85, dur: 2200 });
      forma(ar.px, "runa", ALTO(a, .3), V(0, 0, 0), { col: 0xff2e2e, I: 2.2, vita: .9, dim: 1.2 }); await ar.nGetto(ALTO(a, .5), d, { colore: 0xff3a1a, dur: 800 });
      EXTRA.inferno(ar, d, 0xff3a1a, 1.2); NV.finale(ar, d, 0xff2e2e, 1.2); ar.scossa = .8; },
    "bandita": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e8b04a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("rosso", 2000);
      await ar.teletrasporto(l, { colore: 0xe8b04a, dietro: true }); ar.fendente(ALTO(d, .3), { colore: 0xffffff, scala: 1.5, rot: .4 }); ar.fermo(80);
      NV.ruba(ar, d, a); EXTRA.neon(ar, d, 0xe8b04a, .8); NV.finale(ar, d, 0xe8b04a, 1.1); ar.scossa = .7; },
    "gossip": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2200);
      await NV.risucchio(ar, ALTO(a, .3), { col: 0xffd04a, n: 60, r: 1.5, dur: .7 }); await ar.nRaggio(ALTO(a, .3), d, { colore: 0xffd04a, dur: 700, spessore: 1.6 });
      EXTRA.fumetto(ar, d, 0xffd04a, 1.2); NV.finale(ar, d, 0xffd04a, 1.3); ar.scossa = .8; },
    "comora": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fd38a"); ar.schermo("tagli", 1400); const t = await ar.teletrasporto(l, { colore: 0x1e5a3a, dietro: true }); if (!t) return;
      ar.fendente(ar.pos(1 - l), { colore: 0x4fd38a, rot: .78, scala: 1.6, dur: 500 }); ar.fendente(ar.pos(1 - l), { colore: 0x4fd38a, rot: -.78, scala: 1.6, dur: 500 }); ar.lampo(0x4fd38a, 7, ar.pos(1 - l)); ar.scossa = .3; await ar.attendi(420); await t.torna(); },
    "vedovagreca": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e46"); ar.schermo("laser", 1800); const t = await ar.teletrasporto(l, { colore: 0x111111, dietro: true }); if (!t) return;
      await ar.fulmine(ar.pos(l), ar.pos(1 - l), { colore: 0x3fd8ff, volte: 4 }); ar.scossa = .3; await t.torna(); },
    "spidertoto": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("velocita", 2000);
      ar.linea(ALTO(a, .8), ALTO(d, 2), 0xffffff, { dur: 800, spessore: .015 }); await ar.salto(l, { h: 2.2, dur: 600, giri: 1, sulBersaglio: true, colore: 0xd8283a });
      EXTRA.fumetto(ar, d, 0xd8283a, 1); NV.finale(ar, d, 0xd8283a, 1.2); ar.scossa = .8; },
    "wonderrita": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); ar.schermo("dorato", 1800); ar.luceScena(0xf2c14e, { intensita: 1.1, dur: 1800 }); const p = ar.pos(l);
      for (let k = -1; k <= 1; k++) ar.colonna(p.clone().add(V(k * .8, 0, 0)), 0xffe9a8, { alt: 5, larg: .25, dur: 900 }); await ar.attendi(400);
      await ar.scatto(l, { k: .9, andata: 180, ritorno: 380, ruota: .2, colore: 0xf2c14e }); ar.ondaTerra(ar.pos(1 - l), 0xf2c14e, 6); ar.lampo(0xf2c14e, 7); ar.scossa = .35; },
    "stellascura": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b866ff"); ar.schermo("spazio", 2000); ar.luceScena(0x2a0a4a, { intensita: .15, dur: 2000 }); const sfera = aloneSprite(0xb866ff, .3); sfera.add(aloneSprite(0x7dff9a, .4));
      sfera.position.copy(ar.pos(l)).add(V(0, 1.6, 0)); ar.scena.add(sfera); await ar.anima(650, t => { sfera.scale.setScalar(.3 + t * 2); if (Math.random() < .5) ar.esplosione(sfera.position.clone().add(V((Math.random() - .5) * 2, (Math.random() - .5) * 2, 0)), 0xb866ff, 2, { velocita: .2, gravita: 0 }); });
      const da = sfera.position.clone(), d = ar.pos(1 - l); await ar.anima(420, t => sfera.position.lerpVectors(da, d, t), easing.in); ar.scena.remove(sfera); ar.lampo(0xb866ff, 9, d); ar.esplosione(d, 0xd08cff, 90, { velocita: 4 }); ar.scossa = .4; },
    "mieloki": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3adc7a"); const d = ar.pos(1 - l); ar.schermo("verde", 2200);
      await ar.cloni(l, { n: 4, colore: 0x3adc7a, dur: 600 }); for (let k = 0; k < 3; k++) { ar.fendente(ALTO(d, .3), { colore: 0xf2c14e, scala: 1.3, rot: Math.random() * 3 }); await ar.attendi(150); }
      EXTRA.cerchioMagico(ar, d, 0x3adc7a, 1); NV.finale(ar, d, 0x3adc7a, 1.1); NV.giu(ar, d); ar.scossa = .7; },
    "ironlus": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4c95ff"); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.luceScena(0x0a1020, { intensita: .7, dur: 2300 }); await ar.nCarica(l, { colore: 0xbfe6ff, dur: 750 });
      await ar.nRaggio(ALTO(a, .15), d, { colore: 0x8fd8ff, dur: 1100, spessore: 1.7 }); NV.finale(ar, d, 0xffd04a, 1.3); EXTRA.fumetto(ar, d, 0xffd04a, 1.2); ar.scossa = .8; },
    "cypips": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e46"); ar.schermo("allarme", 2000); const d = ar.pos(1 - l); const voli = [];
      for (let k = 0; k < 7; k++) voli.push(ar.attendi(k * 110).then(() => ar.proiettile(V(d.x + (Math.random() - .5) * 2.5, 5, d.z + (Math.random() - .5) * 1.5), d.clone().add(V((Math.random() - .5) * 1.2, -.3, (Math.random() - .5) * .6)), { colore: 0xff7a45, dim: .35, arco: 0, dur: 420 }).then(() => { ar.scossa = Math.max(ar.scossa, .2); ar.lampo(0xff7a45, 4, d); })));
      await Promise.all(voli); ar.ondaTerra(d, 0xff7a45, 6); },
    "mauthor": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4c95ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("tempesta", 2600); ar.luceScena(0x04060e, { intensita: .9, dur: 2600 });
      ar.nFulmine(ALTO(a, 5), a, { colore: 0x9ad8ff, volte: 2, spessore: 1.2, rami: 3 }); await ar.nCarica(l, { colore: 0x9ad8ff, dur: 700 });
      await ar.salto(l, { h: 2.4, dur: 600, giri: 0, sulBersaglio: true, colore: 0x9ad8ff });
      for (let k = 0; k < 3; k++) { ar.nFulmine(d.clone().add(V(casuale(-1, 1), 5, 0)), d, { colore: 0xbfe6ff, volte: 1, spessore: 1.2, rami: 3 }); await ar.attendi(140); }
      EXTRA.fumetto(ar, d, 0x4c95ff, 1.3); NV.finale(ar, d, 0x4c95ff, 1.5); ar.scossa = 1; },
    "undercut": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4c95ff"); ar.schermo("velocita", 1500); await ar.scatto(l, { k: .9, andata: 200, ritorno: 300, ruota: .2, colore: 0x4c95ff });
      await ar.proiettile(ar.pos(l), ar.pos(1 - l), { colore: 0xff2e46, simbolo: "◉", dim: .8, arco: .6, dur: 420, ruota: .6, ritorno: true }); ar.lampo(0x4c95ff, 6); ar.scossa = .35; },
    "ligulk": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fd38a"); const d = ar.pos(1 - l); ar.schermo("verde", 2400);
      await ar.crescita(l, { scala: 1.9, dur: 700, colore: 0x4fd38a }); await ar.salto(l, { h: 3, dur: 700, giri: 0, sulBersaglio: true, colore: 0x4fd38a });
      ar.nOnda(V(d.x, .04, d.z), 0x4fd38a, 4, 900); EXTRA.ki(ar, d, 0x4fd38a, 1.6); EXTRA.fumetto(ar, d, 0x4fd38a, 1.2); NV.finale(ar, d, 0x4fd38a, 1.6); ar.scossa = 1; },
    "wandessia": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("rosso", 2300);
      NV.elica(ar, a, { col: 0xff2e46, n: 50, dur: .7 }); await ar.nFulmine(ALTO(a, .5), d, { colore: 0xff2e46, volte: 2, spessore: 1.1, rami: 4 });
      NV.elica(ar, d, { col: 0xff2e46, n: 60, dur: .8 }); NV.finale(ar, d, 0xff2e46, 1.3); ar.scossa = .8; },
    "waspy": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); ar.schermo("allarme", 1200); const v = []; for (let k = 0; k < 10; k++) v.push(ar.attendi(k * 60).then(() => ar.proiettile(ar.pos(l), ar.pos(1 - l).add(V((Math.random() - .5) * .8, (Math.random() - .5) * .6, 0)), { colore: 0xffe066, dim: .2, arco: (Math.random() - .5) * 2, dur: 380 })));
      await Promise.all(v); ar.fulmine(ar.pos(1 - l).add(V(0, 1.5, 0)), ar.pos(1 - l), { colore: 0xffe066, volte: 2 }); ar.scossa = .3; },
    "diegkeye": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b866ff"); ar.schermo("velocita", 1200); await ar.pioggia(ar.pos(1 - l), { colore: 0xb866ff, testo: "➤", n: 20, dur: 800 }); ar.scossa = .25; },
    "gokiele": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff9a1f"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("ki", 2600);
      NV.elica(ar, a, { col: 0xffd04a, n: 60, dur: 1 }); EXTRA.ki(ar, V(a.x, .2, a.z), 0x4fa8ff, 1); await ar.nCarica(l, { colore: 0x4fa8ff, dur: 1000 });
      await ar.nRaggio(ALTO(a, .2), d, { colore: 0x4fa8ff, dur: 1300, spessore: 2.3 }); NV.finale(ar, d, 0x4fa8ff, 1.6); EXTRA.ki(ar, d, 0x4fa8ff, 1.4); ar.scossa = 1; },
    "vegerizio": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4c62ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("ki", 2500);
      NV.elica(ar, a, { col: 0xffe066, n: 70, dur: 1 }); await ar.nCarica(l, { colore: 0xffe066, dur: 900 });
      await ar.nRaggio(ALTO(a, .3), d, { colore: 0xffe066, dur: 1000, spessore: 2.4 }); NV.finale(ar, d, 0xffe066, 1.6); EXTRA.ki(ar, d, 0xffe066, 1.4); ar.scossa = 1; },
    "brolymone": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff5a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("ki", 2600);
      await ar.crescita(l, { scala: 1.6, dur: 600, colore: 0x7dff5a }); EXTRA.ki(ar, a, 0x7dff5a, 1.2);
      const su = ALTO(a, 2.8); const P = ar.px; P.luce.emetti(su, V(0, 0, 0), { col: 0x7dff5a, I: 2.4, vita: 1.2, dim: 1.6, tipo: "bagliore", cresce: 1.6 }); await NV.risucchio(ar, su, { col: 0x7dff5a, n: 60, r: 1.6, dur: .8 });
      await ar.proiettile(su, d, { colore: 0x7dff5a, dim: 1.4, arco: .3, dur: 700 }); NV.finale(ar, d, 0x7dff5a, 1.7); EXTRA.ki(ar, d, 0x7dff5a, 1.6); ar.scossa = 1; },
    "freezovico": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b866ff"); ar.schermo("viola", 2000); ar.luceScena(0x5a1a8a, { intensita: .25, dur: 2000 }); const p = ar.pos(l).add(V(0, 2.2, 0)); const sole = aloneSprite(0xffb347, .2); sole.add(aloneSprite(0xff2e46, .5)); sole.position.copy(p); ar.scena.add(sole);
      await ar.anima(800, t => { sole.scale.setScalar(.2 + t * 3.4); if (Math.random() < .5) ar.esplosione(p.clone(), 0xffb347, 2, { velocita: 1.5, gravita: 0 }); }); await ar.anima(600, t => sole.position.lerpVectors(p, ar.pos(1 - l), t), easing.in); ar.scena.remove(sole);
      ar.lampo(0xff7a45, 10, ar.pos(1 - l)); ar.esplosione(ar.pos(1 - l), 0xffb347, 120, { velocita: 5 }); ar.ondaTerra(ar.pos(1 - l), 0xff2e46, 9); ar.scossa = .5; },
    "gohanlollo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3fd8ff"); ar.schermo("ki", 2000); const fantasma = aloneSprite(0x9fe6ff, 1.4); fantasma.position.copy(ar.pos(l)).add(V(.6, .6, l ? .4 : -.4)); fantasma.material.opacity = .4; ar.scena.add(fantasma);
      await ar.attendi(400); ar.schermo("bianco", 900); const r1 = ar.raggio(ar.pos(l), ar.pos(1 - l), { colore: 0x3fd8ff, spessore: .45, dur: 1000 }); const r2 = ar.raggio(fantasma.position.clone(), ar.pos(1 - l), { colore: 0x9fe6ff, spessore: .25, dur: 1000 }); await Promise.all([r1, r2]); ar.scena.remove(fantasma); ar.scossa = .5; },
    "pipsccolo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff5a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("ki", 2200);
      await ar.nCarica(l, { colore: 0xffd04a, dur: 700 }); NV.elica(ar, a.clone().lerp(d, .5), { col: 0xffd04a, n: 60, raggio: .3, alt: .8, dur: .5, giri: 6 });
      await ar.nRaggio(ALTO(a, .3), d, { colore: 0xffd04a, dur: 700, spessore: .7 }); EXTRA.ki(ar, d, 0xffd04a, 1.2); NV.finale(ar, d, 0x7dff5a, 1.3); ar.scossa = .9; },
    "caulifrita": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3fa4"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("ki", 2200);
      for (let k = 0; k < 3; k++) { await ar.proiettile(ALTO(a, .4), d.clone().add(V((k - 1) * .3, .2, 0)), { colore: 0xff3fa4, dim: .55, arco: .3, dur: 260 }); ar.nEsplosione(d, 0xff3fa4, .6, { fermo: false }); }
      EXTRA.ki(ar, d, 0xff3fa4, 1.3); NV.finale(ar, d, 0xff3fa4, 1.3); ar.scossa = .9; },
    "criliziano": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffe066"); ar.schermo("tagli", 1400); const p = ar.pos(l).add(V(0, 1.3, 0)); const disco = glifo("◎", "#ffe066", .3); disco.position.copy(p); ar.scena.add(disco);
      await ar.anima(500, t => { const k = .3 + t * 1.6; disco.scale.set(k * 1.6, k * .6, 1); disco.material.rotation += .4; }); await ar.anima(380, t => disco.position.lerpVectors(p, ar.pos(1 - l), t), easing.in); ar.scena.remove(disco);
      ar.fendente(ar.pos(1 - l), { colore: 0xffe066, rot: 0, scala: 1.8, dur: 500 }); ar.lampo(0xffe066, 7, ar.pos(1 - l)); ar.scossa = .35; },
    "bulsene": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fa8ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("allarme", 2200);
      await ar.proiettile(ALTO(a, .8), ALTO(d, .4), { colore: 0xffffff, simbolo: "💊", dim: .4, arco: 1, dur: 450 }); EXTRA.nuvole(ar, d, 0xffffff, 1.2);
      await ar.attendi(300); await NV.raffica(ar, ALTO(d, 1.2).add(V(-.8, 0, 0)), d, { col: 0x4fa8ff, n: 5, dim: .16 }); EXTRA.officina(ar, d, 0x4fa8ff, 1); NV.finale(ar, d, 0x4fa8ff, 1.2); ar.scossa = .8; },
    "c18ora": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8d8ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("ki", 2200);
      for (let k = 0; k < 8; k++) { ar.proiettile(ALTO(a, .4).add(V(casuale(-.4, .4), casuale(0, .4), 0)), d.clone().add(V(casuale(-.4, .4), casuale(0, .5), 0)), { colore: 0xbfe6ff, dim: .3, arco: .15, dur: 220 }); await ar.attendi(70); }
      await ar.attendi(250); EXTRA.ki(ar, d, 0xbfe6ff, 1); NV.finale(ar, d, 0xbfe6ff, 1.3); ar.scossa = .9; },
    "diego17": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fd38a"); ar.schermo("verde", 1500); const p = ar.pos(l); const sc = new T.Mesh(new T.SphereGeometry(1, 24, 16), new T.MeshBasicMaterial({ color: 0x4fd38a, transparent: true, opacity: .35, blending: T.AdditiveBlending, depthWrite: false })); sc.position.copy(p); ar.scena.add(sc);
      await ar.anima(900, t => { sc.scale.setScalar(.2 + t * 3.2); sc.position.lerpVectors(p, ar.pos(1 - l), t * .6); sc.material.opacity = .35 * (1 - t * .5); }); ar.scena.remove(sc); ar.lampo(0x4fd38a, 8, ar.pos(1 - l)); ar.esplosione(ar.pos(1 - l), 0x4fd38a, 80, { velocita: 3.5 }); ar.scossa = .4; },
    "chichice": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e46"); ar.schermo("rosso", 1500); for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .85, andata: 100, ritorno: 140, ruota: k % 2 ? .6 : -.6, colore: 0xff2e46 }); ar.simboli(ar.pos(1 - l), "!", "#ff2e46", { n: 2 }); await ar.attendi(60); }
      await ar.getto(ar.pos(1 - l), ar.pos(l), { colore: 0x4fd38a, dur: 400, densita: 4 }); },
    "vidalessia": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7a45"); ar.schermo("velocita", 1400); const u = ar._u(l); if (!u) return; u.occupata = true; const p0 = u.gruppo.position.clone(), d = ar.pos(1 - l);
      await ar.anima(400, t => { u.gruppo.position.y = p0.y + t * 2.5; }); await ar.anima(300, t => { u.gruppo.position.set(lerp(p0.x, d.x, t), p0.y + 2.5 - t * 2.3, lerp(p0.z, d.z, t)); }, easing.in); ar.ondaTerra(d, 0xff7a45, 6); ar.esplosione(d, 0xff7a45, 60, { velocita: 3 }); ar.scossa = .35;
      await ar.anima(350, t => u.gruppo.position.lerpVectors(d, p0, t)); u.occupata = false; },
    "panky": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7a45"); ar.schermo("ki", 1500); for (let k = 0; k < 5; k++) { await ar.scatto(l, { k: .8, andata: 70, ritorno: 90, ruota: k % 2 ? .5 : -.5, colore: [0xff7a45, 0xffe066][k % 2] }); } ar.scossa = .3; },
    "giulmai": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff4fd8"); ar.schermo("viola", 1600); const p = ar.pos(l).add(V(0, .8, 0)); const s = aloneSprite(0xb866ff, .2); s.add(aloneSprite(0xff4fd8, .6)); s.position.copy(p); ar.scena.add(s);
      await ar.anima(600, t => s.scale.setScalar(.2 + t * 1.8)); await ar.anima(400, t => s.position.lerpVectors(p, ar.pos(1 - l), t), easing.in); ar.scena.remove(s); ar.lampo(0xff4fd8, 9, ar.pos(1 - l)); ar.esplosione(ar.pos(1 - l), 0xff4fd8, 80, { velocita: 4 }); ar.scossa = .4; },
    "zeutiz": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("tempesta", 2600); ar.luceScena(0x06060e, { intensita: .9, dur: 2600 });
      ar._nColonna(a, 0xf2c14e, { alt: 3.5, larg: .6, dur: 900 }); await ar.attendi(400);
      for (let k = 0; k < 4; k++) { ar.nFulmine(d.clone().add(V(casuale(-1.2, 1.2), 4.5, casuale(-.4, .4))), d.clone().add(V(casuale(-.5, .5), -.3, 0)), { colore: 0xfff0b0, volte: 1, spessore: .8, rami: 2 }); await ar.attendi(170); }
      await ar.nFulmine(ALTO(d, 5), d, { colore: 0xf2c14e, volte: 3, spessore: 1.8, rami: 4 }); NV.finale(ar, d, 0xf2c14e, 1.5); EXTRA.raggiOro(ar, d, 0xf2c14e, 1); ar.scossa = 1; },
    "poseludovico": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2f8fa8"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("mare", 2400);
      ar.nGetto(ALTO(a, .3), d, { colore: 0x4fb8ff, dur: 900 }); await ar.attendi(500); NV.elica(ar, d, { colori: [0x4fb8ff, 0xffffff], fo: "goccia", n: 70, dur: .9, dim: .1 });
      EXTRA.mare(ar, d, 0x4fb8ff, 1.5); NV.finale(ar, d, 0x2f8fa8, 1.3); ar.scossa = .8; },
    "adelrizio": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff9a"); ar.schermo("buio", 2000); ar.schermo("verde", 1600); ar.luceScena(0x0a2a14, { intensita: .08, dur: 2000 }); const d = ar.pos(1 - l);
      for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; ar.colonna(V(d.x + Math.cos(a) * 1.2, 0, d.z + Math.sin(a) * .8), 0x7dff9a, { alt: 3, larg: .18, dur: 1000 }); } await ar.attendi(500);
      ar.esplosione(V(d.x, .1, d.z), 0x7dff9a, 80, { velocita: 2, su: 2.5, gravita: -.5, durata: 1400 }); await ar.getto(d, ar.pos(l), { colore: 0x7dff9a, dur: 600, densita: 6, apertura: .15 }); ar.scossa = .35; },
    "aresorenzo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const d = ar.pos(1 - l); ar.schermo("rosso", 2200);
      await ar.scatto(l, { k: .9, andata: 150, ritorno: 0, ruota: .2, colore: 0xd8283a }); for (const r of [.3, 2.6, 1.4]) { ar.fendente(ALTO(d, .3), { colore: 0xffd27a, scala: 1.6, rot: r }); ar.fermo(60); await ar.attendi(160); }
      EXTRA.inferno(ar, d, 0xd8283a, .8); NV.finale(ar, d, 0xd8283a, 1.3); ar.scossa = .9; },
    "atharita": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8d8ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x0a0e18, { intensita: .8, dur: 2300 });
      ar._nScudo(a, 0xf2c14e, 1100); EXTRA.raggiOro(ar, a, 0xf2c14e, 1); await ar.attendi(500);
      await ar.proiettile(ALTO(a, 1), d, { colore: 0xfff0b0, dim: .5, arco: .2, dur: 300 }); ar.fermo(90); EXTRA.cerchioMagico(ar, d, 0xf2c14e, 1.2); NV.finale(ar, d, 0xf2c14e, 1.4); ar.scossa = .8; },
    "artalice": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#cfe8ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("luna", 2200); ar.luceScena(0x04060e, { intensita: .85, dur: 2200 });
      ar.px.luce.emetti(a.clone().add(V(0, 3, -1)), V(0, 0, 0), { col: 0xeaf2ff, I: 2.2, vita: 1.4, dim: 1.3, tipo: "bagliore" }); await ar.attendi(400);
      await ar.proiettile(ALTO(a, .6), ALTO(d, .3), { colore: 0xcfe8ff, dim: .3, arco: .05, dur: 160 }); ar.fermo(120); EXTRA.sogno(ar, d, 0xcfe8ff, 1); NV.finale(ar, d, 0xcfe8ff, 1.2); ar.scossa = .8; },
    "aurera": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b84aff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2200);
      EXTRA.raggiOro(ar, a, 0xf2c14e, 1); for (let i = 0; i < 12; i++) forma(ar.px, "petalo", ALTO(a, .5), d.clone().sub(a).multiplyScalar(2).add(sfera(1)), { col: scelta([0x2a8adf, 0x3adc7a, 0xb84aff]), vita: .55, dim: .3, ritardo: i * .03 });
      await ar.attendi(700); NV.finale(ar, d, 0xb84aff, 1.2); NV.giu(ar, d); ar.scossa = .7; },
    "herdiego": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffe9a8"); ar.schermo("velocita", 1600); for (let k = 0; k < 4; k++) { await ar.scatto(l, { k: .95, andata: 70, ritorno: 90, ruota: k % 2 ? .4 : -.4, colore: 0xffe9a8 }); } ar.simboli(ar.pos(1 - l), "✉", "#ffe9a8", { n: 6, dim: .35 }); ar.scossa = .3; },
    "efesamuele": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7a45"); ar.schermo("calore", 2000); ar.schermo("terremoto", 1200); ar.luceScena(0xff3a0a, { intensita: .9, dur: 2000 }); const d = ar.pos(1 - l);
      ar.colonna(d, 0xff7a45, { alt: 6, larg: .8, dur: 1100 }); for (let k = 0; k < 14; k++) setTimeout(() => ar.esplosione(V(d.x, .1, d.z), 0xff7a45, 8, { velocita: 2.5, su: 3, gravita: 4, dimensione: .18 }), k * 60); await ar.pioggia(d, { colore: 0xff7a45, n: 16, dur: 700 }); ar.scossa = .5; },
    "dionpips": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b0305a"); ar.schermo("ubriaco", 2000); ar.schermo("disco", 2000); ar.luceScena(0x6a0a3a, { intensita: .6, dur: 2000 }); await ar.vortice(l, { giri: 3, dur: 700, colore: 0xb0305a });
      const d = ar.pos(1 - l); for (let k = 0; k < 5; k++) { ar.proiettile(ar.pos(l), d.clone().add(V((Math.random() - .5) * .8, 0, 0)), { colore: [0xb0305a, 0x7dff6b, 0xd08cff][k % 3], dim: .45, arco: .6 + Math.random(), dur: 450 }); await ar.attendi(90); } await ar.attendi(400); ar.scossa = .35; },
    "nikulia": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#fff0b0"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2200);
      NV.elica(ar, a, { colori: [0xffffff, 0xfff0b0], fo: "petalo", n: 40, dur: .6, dim: .14 }); await ar.salto(l, { h: 2.4, dur: 600, giri: 1, sulBersaglio: true, colore: 0xfff0b0 });
      EXTRA.raggiOro(ar, d, 0xf2c14e, 1.3); NV.pioggia(ar, d, { fo: "stella", colori: [0xf2c14e, 0xffffff], n: 20 }); NV.finale(ar, d, 0xf2c14e, 1.4); ar.scossa = .8; },
    "solmone": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd36b"); ar.schermo("sole", 1900); ar.luceScena(0xffb347, { intensita: 1.1, dur: 1900 }); const s = aloneSprite(0xffd36b, .4); s.add(aloneSprite(0xffffff, .5)); const p = V(ar.pos(l).x - 2.5, 3, ar.pos(l).z); s.position.copy(p); ar.scena.add(s);
      await ar.anima(1000, t => { s.position.set(lerp(p.x, ar.pos(1 - l).x, t), 3 - Math.sin(t * Math.PI) * -.8 - t * 2.2, lerp(p.z, ar.pos(1 - l).z, t)); s.scale.setScalar(.4 + t * 2); if (Math.random() < .7) ar.esplosione(s.position.clone(), 0xffb347, 2, { velocita: .4, gravita: 0, durata: 500 }); }, easing.inOut);
      ar.scena.remove(s); ar.lampo(0xffd36b, 10, ar.pos(1 - l)); ar.esplosione(ar.pos(1 - l), 0xffd36b, 90, { velocita: 4 }); ar.scossa = .4; },
    "aphroalessia": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6bd6"); ar.schermo("fiori", 2000); ar.luceScena(0xff6bd6, { intensita: .8, dur: 2000 }); await ar.pioggia(ar.pos(1 - l), { colore: 0xff6bd6, testo: "♥", n: 18, dur: 800 });
      await ar.getto(ar.pos(1 - l), ar.pos(l), { colore: 0xff6bd6, dur: 500, densita: 5, apertura: .15 }); },
    "demviky": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff6b"); ar.schermo("fiori", 1900); ar.schermo("verde", 1500); const d = ar.pos(1 - l); for (let k = 0; k < 5; k++) ar.linea(V(d.x + (k - 2) * .6, 0, d.z + .4), d.clone(), 0x7dff6b, { dur: 900, spessore: .04, onde: .4 });
      await ar.attendi(700); ar.esplosione(d, 0xf2c14e, 60, { velocita: 2.5 }); await ar.getto(d, ar.pos(l), { colore: 0x7dff6b, dur: 500, densita: 5 }); },
    "persene": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a1a3a"); ar.schermo("fiori", 1900); ar.schermo("buio", 1600); ar.luceScena(0x3a0a1a, { intensita: .15, dur: 1900 }); const d = ar.pos(1 - l);
      await ar.pioggia(d, { colore: 0xff6bd6, testo: "✿", n: 16, dur: 700 }); ar.colonna(d, 0x8a1a3a, { alt: 4, larg: .6 }); ar.lampo(0x8a1a3a, 8, d); ar.scossa = .3; },
    "ellobo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9aa3ad"); const d = ar.pos(1 - l); ar.schermo("luna", 2200); ar.luceScena(0x04040a, { intensita: .85, dur: 2200 });
      await ar.cloni(l, { n: 3, colore: 0x9aa3ad, dur: 500 }); for (let k = 0; k < 4; k++) { ar.fendente(ALTO(d, casuale(0, .5)), { colore: 0xffffff, scala: 1.2, rot: Math.random() * 3 }); ar.fermo(40); await ar.attendi(120); }
      EXTRA.notte(ar, d, 0x9aa3ad, 1); NV.finale(ar, d, 0x9aa3ad, 1.2); ar.scossa = .8; },
    "eltigre": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff9a1f"); const d = ar.pos(1 - l); ar.schermo("tagli", 2000);
      await ar.attendi(300); await ar.salto(l, { h: 1.6, dur: 420, giri: 0, sulBersaglio: true, colore: 0xff9a1f });
      for (const r of [.5, 2.7]) { ar.fendente(ALTO(d, .3), { colore: 0xff9a1f, scala: 1.6, rot: r }); ar.fermo(70); await ar.attendi(140); } NV.finale(ar, d, 0xff9a1f, 1.3); ar.scossa = .8; },
    "elcuervo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a6a8a"); ar.schermo("buio", 1900); ar.luceScena(0x0a0a14, { intensita: .08, dur: 1900 }); const d = ar.pos(1 - l); const v = [];
      for (let k = 0; k < 12; k++) v.push(ar.attendi(k * 60).then(() => ar.proiettile(V(d.x + (Math.random() - .5) * 4, 2 + Math.random() * 2, d.z + (Math.random() - .5) * 2), d.clone(), { colore: 0x4a4a6a, simbolo: "v", dim: .4, arco: .3, dur: 420, scia: false })));
      await Promise.all(v); ar.lampo(0xff2e46, 7, d); ar.scossa = .4; },
    "labruja": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b866ff"); ar.schermo("pentacolo", 1800); ar.schermo("viola", 1800); ar.luceScena(0x2a0a4a, { intensita: .15, dur: 1800 }); await ar.orbita(1 - l, { colore: 0xb866ff, testo: "✶", n: 7, dur: 900, raggio: 1 });
      ar.colonna(ar.pos(1 - l), 0x7dff6b, { alt: 4, larg: .5 }); ar.lampo(0xb866ff, 8, ar.pos(1 - l)); ar.scossa = .3; await ar.attendi(400); },
    "lasombra": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e46"); ar.schermo("soldi", 1800); ar.schermo("rosso", 1200); const semi = ["♠", "♥", "♦", "♣"]; const d = ar.pos(1 - l);
      for (let k = 0; k < 8; k++) { ar.proiettile(ar.pos(l), d.clone().add(V((Math.random() - .5) * .8, (Math.random() - .5) * .5, 0)), { colore: k % 2 ? 0xff2e46 : 0xf4ece8, simbolo: semi[k % 4], dim: .45, arco: (Math.random() - .5) * 2, dur: 420, ruota: .4 }); await ar.attendi(60); }
      await ar.attendi(400); ar.lampo(0xf2c14e, 8, d); ar.scossa = .35; },
    "samulett": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("incanto", 2300);
      const t = a.clone().lerp(d, .5); ar.nRaggio(ALTO(a, .4), ALTO(t, .4), { colore: 0xff2e2e, dur: 1100, spessore: 1 }); ar.nRaggio(ALTO(d, .4), ALTO(t, .4), { colore: 0x3aff6a, dur: 1100, spessore: 1 });
      await ar.attendi(600); EXTRA.cerchioMagico(ar, t, 0xf2c14e, 1); await ar.attendi(500); await ar.nRaggio(ALTO(a, .4), d, { colore: 0xff2e2e, dur: 500, spessore: 1.4 }); NV.finale(ar, d, 0xf2c14e, 1.3); ar.scossa = .8; },
    "mauriziente": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7a1a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("inferno", 2300);
      ar.nFuoco(a.clone().add(V(0, -.2, 0)), { colore: 0xff7a1a, dur: 700, larg: .5 }); await ar.attendi(400);
      await ar.proiettile(ALTO(a, 1.4), d, { colore: 0xff7a1a, simbolo: "🐦‍🔥", dim: .7, arco: .8, dur: 600 }); ar.nGetto(ALTO(a, 1.2), d, { colore: 0xff9a1a, dur: 400 });
      NV.brucia(ar, d); NV.finale(ar, d, 0xff7a1a, 1.3); ar.scossa = .8; },
    "simoldemort": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#43d39e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x020a06, { intensita: .9, dur: 2500 });
      EXTRA.cerchioMagico(ar, a, 0x3aff6a, 1.3); EXTRA.notte(ar, a, 0x3aff6a, 1); await ar.nCarica(l, { colore: 0x3aff6a, dur: 800 });
      await ar.nFulmine(ALTO(a, .3), d, { colore: 0x3aff6a, volte: 2, spessore: 1.4, rami: 4 }); await ar.nRaggio(ALTO(a, .3), d, { colore: 0x3aff6a, dur: 600, spessore: 1.2 });
      ar.simboli(ALTO(d, 1.2), "☠", "#3aff6a", { n: 1, dim: .7 }); NV.finale(ar, d, 0x3aff6a, 1.4); EXTRA.notte(ar, d, 0x3aff6a, 1.2); ar.scossa = .8; },
    "pipverus": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2f8f5a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x020804, { intensita: .9, dur: 2300 });
      EXTRA.cerchioMagico(ar, a, 0x2f8f5a, 1.2); for (let k = 0; k < 3; k++) { ar.proiettile(ALTO(a, .8), d, { colore: scelta([0x3aff6a, 0xb84aff]), dim: .35, arco: .9, dur: 420 }); await ar.attendi(160); }
      await ar.attendi(350); await ar.nFulmine(ALTO(a, .4), d, { colore: 0xffffff, volte: 2, spessore: 1, rami: 2 }); EXTRA.tossico(ar, d, 0x3aff6a, 1.2); NV.finale(ar, d, 0x2f8f5a, 1.3); ar.scossa = .8; },
    "vikatrix": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b84aff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("buio", 2300); ar.luceScena(0x0a020e, { intensita: .9, dur: 2300 });
      for (let k = 0; k < 4; k++) { ar.nFulmine(ALTO(a, .5), d.clone().add(V(casuale(-.3, .3), casuale(0, .4), 0)), { colore: k % 2 ? 0xb84aff : 0xff3aa8, volte: 1, spessore: .9, rami: 2 }); await ar.attendi(200); }
      EXTRA.notte(ar, d, 0xb84aff, 1.3); NV.finale(ar, d, 0xb84aff, 1.4); ar.scossa = .8; },
    "alessmione": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("incanto", 2300);
      const P = ar.px; for (let i = 0; i < 10; i++) { const an = i / 10 * Math.PI * 2; forma(P, "rombo", V(a.x + Math.cos(an) * .9, 1 + Math.sin(an) * .4, a.z + .3), V(0, .4, 0), { col: scelta([0xd8a84a, 0x8a5a2a, 0xc8283a]), vita: 1, dim: .3, ritardo: i * .04 }); }
      EXTRA.cerchioMagico(ar, a, 0xf2c14e, 1.2); await ar.attendi(700);
      for (const c of [0xff6a1a, 0x4fa8ff, 0x3aff6a]) { ar.nRaggio(ALTO(a, .4), d, { colore: c, dur: 500, spessore: .8 }); await ar.attendi(200); }
      await ar.attendi(400); NV.finale(ar, d, 0xf2c14e, 1.4); EXTRA.stelle(ar, d, 0xf2c14e, 1); ar.scossa = .8; },
    "seneverr": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2f6a4a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("terremoto", 2200);
      for (let k = 0; k < 4; k++) forma(ar.px, "cubo", ALTO(a, -.3).add(V((k - 1.5) * .5, 0, .4)), d.clone().sub(a).multiplyScalar(1.3).add(V(0, 2.5, 0)), { col: 0x9aa3ad, vita: .8, dim: .35, g: 5, ritardo: k * .1 });
      await ar.attendi(900); EXTRA.cubi(ar, d, 0x9aa3ad, 1.3); NV.finale(ar, d, 0x2f6a4a, 1.2); ar.scossa = .9; },
    "diegirius": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3a3a44"); const d = ar.pos(1 - l); ar.schermo("buio", 2200); ar.luceScena(0x040406, { intensita: .85, dur: 2200 });
      EXTRA.notte(ar, ar.pos(l), 0x3a3a44, 1); await ar.scatto(l, { k: .95, andata: 140, ritorno: 200, ruota: .5, colore: 0x6a6a7a });
      for (const r of [.4, 2.5]) { ar.fendente(ALTO(d, .3), { colore: 0xffffff, scala: 1.4, rot: r }); await ar.attendi(120); } NV.finale(ar, d, 0x6a6a7a, 1.2); ar.scossa = .8; },
    "ludraco": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2fd47a"); ar.schermo("verde", 1800); ar.luceScena(0x0a2a14, { intensita: .2, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { await ar.proiettile(a.clone().add(V(0, .4, 0)), d.clone().add(V((k - 1.5) * .2, 0, 0)), { colore: 0x2fd47a, simbolo: "S", dim: .5, arco: (k % 2 ? 1 : -1) * .9, dur: 300, ruota: .4 }); ar.esplosione(d, 0x2fd47a, 16, { velocita: 1.6 }); }
      ar.lampo(0xc0c0c0, 7, d); ar.scossa = .3; },
    "ritadora": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6bd6"); ar.schermo("velocita", 1600); ar.luceScena(0xff6bd6, { intensita: .6, dur: 1700 }); const t = await ar.teletrasporto(l, { colore: 0xff6bd6, dietro: false }); if (!t) return;
      const d = ar.pos(1 - l); await ar.fulmine(t.u.gruppo.position.clone(), d, { colore: 0xff6bd6, volte: 3 }); ar.esplosione(d, 0xff6bd6, 60, { velocita: 3 }); ar.lampo(0xff6bd6, 8, d); ar.scossa = .35; await ar.attendi(300); await t.torna(); },
    "lollon": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff9a1f"); ar.schermo("terremoto", 1800); ar.luceScena(0x2a1a0a, { intensita: .3, dur: 1800 }); const d = ar.pos(1 - l);
      await ar.proiettile(V(d.x - 2, 5, d.z - 1), d, { colore: 0xf4ece8, simbolo: "♜", dim: 1.1, arco: .2, dur: 500, scia: false }); ar.ondaTerra(d, 0xf4ece8, 6); ar.scossa = .35;
      await ar.proiettile(V(d.x + 2, 5, d.z - 1), d, { colore: 0xf2c14e, simbolo: "♛", dim: 1.2, arco: .2, dur: 480, scia: false }); ar.ondaTerra(d, 0xf2c14e, 8); ar.esplosione(d, 0xf2c14e, 70, { velocita: 3 }); ar.lampo(0xf2c14e, 8, d); ar.scossa = .55; },
    "ginice": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e46"); ar.schermo("velocita", 1600); ar.luceScena(0x3a0a0a, { intensita: .3, dur: 1700 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.salto(l, { h: 1.6, giri: 0, sulBersaglio: false, colore: 0xff2e46 }); await ar.proiettile(a.clone().add(V(0, .6, 0)), d, { colore: 0xff2e46, dim: 1, arco: 1.2, dur: 520 });
      ar.esplosione(d, 0xff2e46, 80, { velocita: 3.4 }); ar.ondaTerra(d, 0xff2e46, 6); ar.lampo(0xff2e46, 8, d); ar.scossa = .45; },
    "tizievil": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); ar.schermo("dorato", 1800); ar.luceScena(0xf2c14e, { intensita: .7, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.proiettile(V(a.x, 5, a.z), a.clone().add(V(0, .6, 0)), { colore: 0xffe9a8, simbolo: "†", dim: 1, arco: 0, dur: 450, scia: true }); ar.lampo(0xf2c14e, 8, a);
      await ar.scatto(l, { k: .85, andata: 160, colore: 0xf2c14e }); ar.fendente(d, { colore: 0xf2c14e, rot: 2.2, scala: 2, dur: 520 }); ar.esplosione(d, 0xffe9a8, 60, { velocita: 3 }); ar.scossa = .45;
      await ar.getto(d, a, { colore: 0x7dff6b, dur: 450, densita: 4 }); },
    "auroruna": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#bfd8ff"); ar.schermo("patrono", 2200); ar.luceScena(0xdfe8ff, { intensita: 1, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.esplosione(a.clone().add(V(0, .5, 0)), 0xdfe8ff, 50, { velocita: 1.5, su: 1.5, gravita: -.3, durata: 1200 }); let p = a.clone().add(V(0, .5, 0));
      for (let k = 1; k <= 3; k++) { const q = a.clone().lerp(d, k / 3); q.y = d.y; await ar.proiettile(p, q, { colore: 0xbfe8ff, dim: 1, arco: 1.3, dur: 380 }); ar.ondaTerra(V(q.x, .05, q.z), 0xbfe8ff, 3); p = q; }
      ar.esplosione(d, 0xdfe8ff, 80, { velocita: 3 }); ar.lampo(0xdfe8ff, 10, d); ar.scossa = .35; },
    "giulifleur": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4c95ff"); ar.schermo("incanto", 2000); ar.luceScena(0x4c95ff, { intensita: .6, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.colonna(a, 0x4c95ff, { alt: 3.5, larg: .45, dur: 700 });
      for (const c of [0xff3344, 0x4fd38a, 0x4c95ff]) { ar.proiettile(a.clone().add(V(0, 1.2, 0)), d, { colore: c, dim: .7, arco: 1.4, dur: 560 }); await ar.attendi(140); }
      await ar.attendi(420); ar.esplosione(d, 0x9fd8ff, 80, { velocita: 3.2 }); ar.lampo(0x4c95ff, 8, d); ar.scossa = .4; },
    "lollifer": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d4145a"); const d = ar.pos(1 - l); ar.schermo("inferno", 2400); ar.luceScena(0x1a0200, { intensita: .9, dur: 2400 });
      const cielo = d.clone().add(V(-2.5, 6, -1)); ar.nGetto(cielo, d, { colore: 0xff3a1a, dur: 900 }); await ar.proiettile(cielo, d, { colore: 0xff5a1a, dim: 1.1, arco: 0, dur: 850 });
      EXTRA.inferno(ar, d, 0xff3a1a, 1.4); NV.finale(ar, d, 0xff3a1a, 1.6); ar.nOnda(V(d.x, .04, d.z), 0xff3a1a, 3.5, 800); ar.scossa = 1; },
    "samuzebub": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6f8f3a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("buio", 2300); ar.luceScena(0x060802, { intensita: .9, dur: 2300 });
      const P = ar.px; for (let i = 0; i < 90 * qualitaFx(); i++) { const t = casuale(.5, .9); P.fumo.emetti(ALTO(a, casuale(0, .8)).add(sfera(.5)), d.clone().sub(a).multiplyScalar(1 / t).add(sfera(1.2)), { col: 0x0a0a0a, vita: t + .3, dim: .05, tipo: "cubo", att: .2, ritardo: Math.random() * .8 }); }
      await ar.attendi(1100); EXTRA.inferno(ar, d, 0x6f8f3a, 1); NV.finale(ar, d, 0x6f8f3a, 1.3); ar.simboli(ALTO(d, 1), "⬇", "#b84aff", { n: 3, dim: .4 }); ar.scossa = .7; },
    "simothan": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2f8fa8"); const d = ar.pos(1 - l); ar.schermo("mare", 2400); ar.luceScena(0x020608, { intensita: .9, dur: 2400 });
      NV.elica(ar, d, { colori: [0x2f8fa8, 0x0a3a4a, 0x9ad8ff], fo: "goccia", n: 100, raggio: 1.4, alt: 3, dur: 1.1, dim: .12, giri: 4 }); await ar.attendi(700);
      EXTRA.inferno(ar, d, 0x2f8fa8, .6); EXTRA.mare(ar, d, 0x2f8fa8, 1.4); NV.finale(ar, d, 0x2f8fa8, 1.3); ar.scossa = .9; },
    "alissith": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b84aff"); const d = ar.pos(1 - l); ar.schermo("luna", 2400); ar.luceScena(0x08020e, { intensita: .9, dur: 2400 });
      const luna = d.clone().add(V(0, 3, -.5)), P = ar.px; P.fumo.emetti(luna, V(0, 0, 0), { col: 0x050208, vita: 2, dim: 1.6, tipo: "fumo", cresce: 1 }); P.luce.emetti(luna, V(0, 0, 0), { col: 0xb84aff, I: 2, vita: 2, dim: 2.2, tipo: "bagliore" });
      await ar.attendi(600); await ar.nRaggio(luna, d, { colore: 0xb84aff, dur: 800, spessore: 1.6 }); EXTRA.notte(ar, d, 0xb84aff, 1.3); NV.finale(ar, d, 0xb84aff, 1.4); ar.scossa = .8; },
    "mauriphomet": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6a2a"); ar.schermo("pentacolo", 2200); ar.schermo("calore", 1600); ar.luceScena(0x3a0a04, { intensita: .3, dur: 2100 }); const d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { const ang = k / 5 * Math.PI * 2 - Math.PI / 2; ar.colonna(V(d.x + Math.cos(ang) * .8, 0, d.z + Math.sin(ang) * .5), 0xff6a2a, { alt: 2.4, larg: .25, dur: 900 }); await ar.attendi(110); }
      await ar.attendi(200); ar.colonna(d, 0xff3a2a, { alt: 4.5, larg: .7 }); ar.esplosione(d, 0xff6a2a, 90, { velocita: 3.2, su: 1.6, durata: 1200 }); ar.lampo(0xff6a2a, 9, d); ar.scossa = .45; },
    "ludomodeus": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2200);
      for (const s of ["🍷", "🎲", "💰", "🍰"]) { ar.proiettile(ALTO(a, .6), d, { colore: 0xf2c14e, simbolo: s, dim: .45, arco: .6, dur: 400 }); await ar.attendi(130); }
      await ar.attendi(350); EXTRA.inferno(ar, d, 0xf2c14e, .8); NV.finale(ar, d, 0xf2c14e, 1.2); ar.scossa = .7; },
    "tiziazel": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b01020"); ar.schermo("tagli", 1800); ar.schermo("buio", 1600); ar.luceScena(0x1a0404, { intensita: .1, dur: 1900 }); const t = await ar.teletrasporto(l, { colore: 0x1a0a0a, dietro: true }); if (!t) return;
      const d = ar.pos(1 - l); for (let k = 0; k < 4; k++) { ar.fendente(d.clone().add(V((k - 1.5) * .15, 0, 0)), { colore: k === 3 ? 0xffffff : 0xb01020, rot: 1.8 + k * .6, scala: 1.6, dur: 420 }); await ar.attendi(80); }
      ar.lampo(0xb01020, 8, d); ar.esplosione(d, 0xb01020, 60, { velocita: 3 }); ar.scossa = .45; await ar.attendi(350); await t.torna(); },
    "aurorrigan": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("rosso", 2300); ar.luceScena(0x0e0204, { intensita: .9, dur: 2300 });
      const P = ar.px; for (let i = 0; i < 24; i++) { const t = casuale(.6, 1); forma(P, "petalo", ALTO(a, casuale(.4, 1.6)).add(sfera(.4)), d.clone().sub(a).multiplyScalar(1 / t).add(sfera(.6)), { col: 0x0a0a0e, vita: t, dim: .22, ritardo: i * .03 }); }
      await ar.attendi(1000); for (let i = 0; i < 20; i++) forma(P, "goccia", ALTO(d, 1.5).add(sfera(.6)), V(0, -2, 0), { col: 0xd8283a, vita: .8, dim: .12, g: 6, ritardo: i * .02 });
      NV.finale(ar, d, 0xd8283a, 1.3); EXTRA.notte(ar, d, 0xd8283a, 1); ar.scossa = .8; },
    "pipmon": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); ar.schermo("soldi", 2000); ar.schermo("oro", 1600); ar.luceScena(0x2a1a04, { intensita: .5, dur: 2000 }); const d = ar.pos(1 - l);
      await ar.pioggia(d, { colore: 0xf2c14e, testo: "●", n: 26, dur: 900, larg: 1.4 });
      ar.esplosione(d, 0xf2c14e, 70, { velocita: 3 }); ar.simboli(d, "$", "#ffe066", { n: 5, dim: .45 }); ar.lampo(0xf2c14e, 8, d); ar.scossa = .35; },
    "diegial": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3a2a"); ar.schermo("inferno", 1900); ar.schermo("crepe", 1500); ar.luceScena(0x3a0804, { intensita: .3, dur: 1900 }); const d = ar.pos(1 - l);
      await ar.salto(l, { h: 2, giri: 1, colore: 0xff3a2a }); ar.ondaTerra(d, 0xff6a2a, 8);
      for (let k = 0; k < 3; k++) { ar.colonna(V(d.x + (k - 1) * .5, 0, d.z + .3), 0xff6a2a, { alt: 2.6, larg: .3, dur: 800 }); await ar.attendi(100); }
      ar.esplosione(d, 0xff3a2a, 90, { velocita: 3.4 }); ar.lampo(0xff3a2a, 9, d); ar.scossa = .5; },
    "ritacubus": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3a6a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("luna", 2200); ar.luceScena(0x0a0206, { intensita: .85, dur: 2200 });
      await ar.vortice(l, { giri: 2, dur: 600, colore: 0xff3a6a }); for (let i = 0; i < 14; i++) forma(ar.px, "cuore", ALTO(a, .5), d.clone().sub(a).multiplyScalar(1.8).add(sfera(.8)), { col: scelta([0xff3a6a, 0x8a0a2a]), vita: .6, dim: .25, ritardo: i * .04 });
      await ar.attendi(700); EXTRA.notte(ar, d, 0xff3a6a, 1); NV.finale(ar, d, 0xff3a6a, 1.2); ar.scossa = .7; },
    "alistaroth": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e0203a"); ar.schermo("corona", 2000); ar.schermo("rosso", 1500); ar.luceScena(0x3a0408, { intensita: .3, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.proiettile(a.clone().add(V(0, 1.2, 0)), d.clone().add(V(0, 1.4, 0)), { colore: 0xf2c14e, simbolo: "♛", dim: 1, arco: 1, dur: 600 });
      await ar.proiettile(d.clone().add(V(0, 1.4, 0)), d, { colore: 0xe0203a, dim: .9, arco: 0, dur: 260 });
      ar.ondaTerra(d, 0xe0203a, 7); ar.esplosione(d, 0xe0203a, 80, { velocita: 3 }); ar.lampo(0xe0203a, 8, d); ar.scossa = .4; },
    "giulimaah": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff5a1a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("inferno", 2200);
      for (let k = 0; k < 5; k++) { ar.nGuscio(ALTO(a.clone().lerp(d, k / 4), .3), 0xff5a1a, .8 + k * .2, 450); ar.simboli(ALTO(a, .9), k % 2 ? "♪" : "♫", "#ff9a1a", { n: 1, dim: .35, verso: d }); await ar.attendi(150); }
      ar.nFuoco(d.clone().add(V(0, -.2, 0)), { colore: 0xff5a1a, dur: 700, larg: .5 }); NV.finale(ar, d, 0xff5a1a, 1.2); ar.scossa = .8; },
    "vikamashtu": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7a45"); ar.schermo("calore", 1800); ar.schermo("inferno", 1500); ar.luceScena(0xff4a1a, { intensita: .6, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.getto(a, d, { colore: 0xff7a45, dur: 800, densita: 8, dimensione: .2, apertura: .3 }); ar.colonna(d, 0xff7a45, { alt: 3.5, larg: .6 });
      ar.esplosione(d, 0xff7a45, 80, { velocita: 3, su: 1.5 }); ar.lampo(0xff7a45, 8, d); ar.scossa = .35; },
    "senecate": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2fd47a"); ar.schermo("luna", 1900); ar.schermo("verde", 1500); ar.luceScena(0x0a2a14, { intensita: .25, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { await ar.proiettile(a.clone().add(V((k - 1) * .5, 1.4, 0)), d, { colore: 0xdfe8ff, simbolo: "☾", dim: .6, arco: (k - 1) * .8, dur: 360 }); ar.esplosione(d, 0x2fd47a, 22, { velocita: 1.8 }); }
      ar.lampo(0x2fd47a, 7, d); ar.scossa = .3; await ar.getto(d, a, { colore: 0x7dff6b, dur: 450, densita: 4 }); },
    "ludhacker": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#a6e22e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("codice", 2400); ar.luceScena(0x020a02, { intensita: .9, dur: 2400 });
      const P = ar.px; for (let i = 0; i < 70 * qualitaFx(); i++) { const t = casuale(.35, .6); forma(P, "cubo", ALTO(a, casuale(-.4, .6)), d.clone().sub(a).multiplyScalar(1 / t).add(V(0, casuale(-.6, .6), 0)), { col: scelta([0x3aff6a, 0xa6e22e, 0xffffff]), I: 2.2, vita: t, dim: casuale(.05, .1), ritardo: Math.random() * .9 }); }
      await ar.attendi(1000); for (let k = 0; k < 3; k++) { EXTRA.glitch(ar, d, 0x3aff6a, 1); await ar.attendi(140); }
      NV.finale(ar, d, 0x3aff6a, 1.2); ar.simboli(ALTO(d, 1.3), "✖", "#ff2e46", { n: 2, dim: .5 }); ar.scossa = .7; },
    "lollinista": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); ar.schermo("dorato", 2200); ar.schermo("corona", 1600); ar.luceScena(0x2a1a04, { intensita: .4, dur: 2200 }); const a = ar.pos(l), d = ar.pos(1 - l), note = ["♩", "♪", "♫", "♬"];
      for (let k = 0; k < 8; k++) { ar.proiettile(a.clone().add(V((Math.random() - .5) * 1.2, .5 + Math.random(), 0)), d.clone().add(V((Math.random() - .5) * .5, 0, 0)), { colore: k % 2 ? 0xf2c14e : 0xf4ece8, simbolo: note[k % 4], dim: .55, arco: (Math.random() - .5) * 1.6, dur: 460 }); await ar.attendi(70); }
      await ar.attendi(400); ar.ondaTerra(d, 0xf2c14e, 8); ar.esplosione(d, 0xf2c14e, 100, { velocita: 3.6 }); ar.lampo(0xf2c14e, 10, d); ar.scossa = .5; },
    "tiziegista": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); const d = ar.pos(1 - l); ar.luceScena(0x0a0806, { intensita: .9, dur: 2400 });
      ar._nColonna(d, 0xfff0b0, { alt: 4, larg: .7, dur: 1400 }); await ar.attendi(300);
      for (const c of [0xff2e46, 0x4fa8ff, 0xffd04a]) { ar.nEsplosione(d.clone().add(V(casuale(-.6, .6), casuale(0, .6), 0)), c, .7, { fermo: false }); await ar.attendi(180); }
      EXTRA.fumetto(ar, d, 0xf2c14e, 1.2); NV.finale(ar, d, 0xf2c14e, 1.3); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .8; },
    "alispia": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e46"); const d = ar.pos(1 - l); ar.schermo("mira", 2300); ar.luceScena(0x020204, { intensita: .9, dur: 2300 });
      const P = ar.px; for (let k = 0; k < 5; k++) { const y = .1 + k * .3; for (let i = -10; i <= 10; i++) P.luce.emetti(d.clone().add(V(i * .12, y, .4)), V(0, 0, 0), { col: 0xff2e46, I: 2, vita: 1, dim: .05, tipo: "bagliore", ritardo: k * .05 }); }
      await ar.attendi(500); await ar.teletrasporto(l, { colore: 0xff2e46, dietro: true }); ar.fermo(120);
      ar.fendente(ALTO(d, .3), { colore: 0xffffff, scala: 1.6, rot: 2.4 }); NV.finale(ar, d, 0xff2e46, 1.3); ar.scossa = .8; },
    "senebroker": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2f9a4a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2300);
      const P = ar.px; for (let k = 0; k < 12; k++) forma(P, "su", ALTO(a, -.3 + k * .05).add(V(casuale(-.5, .5), 0, 0)), V(0, 2, 0), { col: 0x3adc7a, vita: .8, dim: .3, ritardo: k * .05 });
      await ar.attendi(700); NV.pioggia(ar, d, { fo: "rombo", colori: [0xf2c14e, 0xffe08a], n: 34, dim: .16 });
      for (let k = 0; k < 10; k++) forma(P, "giu", ALTO(d, 1.4).add(V(casuale(-.5, .5), 0, 0)), V(0, -2, 0), { col: 0xff2e46, vita: .8, dim: .3, ritardo: .3 + k * .05 });
      await ar.attendi(600); NV.finale(ar, d, 0x2f9a4a, 1.3); ar.scossa = .7; },
    "maurialpinista": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#dfe8ff"); ar.schermo("tempesta", 2000); ar.schermo("terremoto", 1600); ar.luceScena(0xdfe8ff, { intensita: .7, dur: 2000 }); const d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(V(d.x - 3 + Math.random(), 4 + Math.random() * 2, d.z - 1), d.clone().add(V((Math.random() - .5) * .8, 0, 0)), { colore: 0xf4f8ff, dim: .5 + Math.random() * .5, arco: .3, dur: 520 }); await ar.attendi(80); }
      await ar.attendi(400); ar.ondaTerra(d, 0xf4f8ff, 9); ar.esplosione(d, 0xf4f8ff, 110, { velocita: 3, gravita: 2.5, dimensione: .16 }); ar.lampo(0xdfe8ff, 9, d); ar.scossa = .55; },
    "pipciatore": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2a8adf"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("velocita", 2100);
      await ar.proiettile(ALTO(a, -.4), ALTO(d, .2), { colore: 0xffffff, simbolo: "⚽", dim: .45, arco: 1.1, dur: 500, ruota: .4 }); ar.fermo(120);
      EXTRA.coriandoli(ar, d, 0, 1.4); NV.finale(ar, d, 0x2a8adf, 1.2); ar.scossa = .8; },
    "simonducer": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b866ff"); ar.schermo("disco", 2200); ar.schermo("viola", 1500); ar.luceScena(0x2a0a3a, { intensita: .4, dur: 2200 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { ar.ondaTerra(d, [0xb866ff, 0xff4fd8, 0x3fd8ff, 0xf2c14e][k], 4 + k); ar.esplosione(d, [0xb866ff, 0xff4fd8, 0x3fd8ff, 0xf2c14e][k], 20, { velocita: 2 }); ar.scossa = .18; await ar.attendi(230); }
      ar.simboli(d, "DROP", "#ff4fd8", { n: 2, dim: .5 }); ar.lampo(0xb866ff, 8, d); ar.scossa = .4; },
    "diegarman": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d9893b"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x140a04, { intensita: .7, dur: 2200 });
      await ar.vortice(l, { giri: 3, dur: 600, colore: 0xd9893b }); ar.nFuoco(ALTO(a, .4), { colore: 0x4fa8ff, dur: 500, larg: .3, forza: .7 });
      await ar.proiettile(ALTO(a, .8), d, { colore: 0xd9893b, simbolo: "🍸", dim: .4, arco: .9, dur: 450, ruota: .3 }); ar.nFuoco(d.clone().add(V(0, -.2, 0)), { colore: 0x4fa8ff, dur: 700, larg: .5 }); NV.finale(ar, d, 0xd9893b, 1.2); ar.scossa = .7; },
    "samutografo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff9a1f"); ar.schermo("bianco", 700); ar.luceScena(0xffffff, { intensita: .5, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { ar.lampo(0xffffff, 7, d); await ar.raggio(a, d.clone().add(V((k - 1.5) * .15, 0, 0)), { colore: 0xffffff, spessore: .1, dur: 200 }); ar.esplosione(d, 0xff9a1f, 18, { velocita: 2 }); await ar.attendi(80); }
      ar.simboli(d, "📷", "#ff9a1f", { n: 3, dim: .5 }); ar.scossa = .3; },
    "alessiologa": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff5a"); const d = ar.pos(1 - l); ar.schermo("verde", 2200);
      const P = ar.px; for (let i = 0; i < 60; i++) { const t = i / 60, an = t * Math.PI * 6; for (const s of [0, Math.PI]) P.luce.emetti(V(d.x + Math.cos(an + s) * .45, .1 + t * 2.4, d.z + Math.sin(an + s) * .3), V(0, .2, 0), { col: s ? 0x7dff5a : 0x38e0ff, I: 2.2, vita: .9, dim: .09, tipo: "bagliore", ritardo: t * .6 }); }
      await ar.attendi(900); EXTRA.tossico(ar, d, 0x7dff5a, 1); NV.finale(ar, d, 0x7dff5a, 1.2); ar.scossa = .7; },
    "vikyventura": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d9a84a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("polvere", 2200);
      forma(ar.px, "croce", ALTO(d, -.4), V(0, 0, 0), { col: 0xd8283a, I: 2.2, vita: 1, dim: .8 }); await ar.attendi(400);
      ar.nEsplosione(ALTO(d, -.3), 0xd9a84a, .9); NV.pioggia(ar, d, { fo: "rombo", colori: [0xf2c14e, 0xffe08a], n: 26, alt: .3 }); EXTRA.polvere(ar, d, 0xc8a878, 1.2); NV.ruba(ar, d, a); NV.finale(ar, d, 0xd9a84a, 1.2); ar.scossa = .8; },
    "auroressa": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9fd8ff"); ar.schermo("incanto", 1800); ar.luceScena(0x9fd8ff, { intensita: .5, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l), segni = ["4", "+", "x²", "=", "?", "π"];
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .3, 1.2, 0)), d, { colore: 0xf4f4f4, simbolo: segni[k], dim: .45, arco: (k - 2.5) * .4, dur: 420 }); await ar.attendi(80); }
      await ar.attendi(360); ar.esplosione(d, 0x9fd8ff, 60, { velocita: 2.8 }); ar.simboli(d, "4-", "#ff3344", { n: 1, dim: .6 }); ar.lampo(0x9fd8ff, 7, d); ar.scossa = .3; },
    "ritanimatrice": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("sole", 1800); ar.schermo("fiori", 1400); ar.luceScena(0xffd04a, { intensita: .6, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.cloni(l, { n: 3, colore: 0xffd04a, dur: 500, carica: true }); ar.simboli(a, "♪", "#ffd04a", { n: 5, dim: .4 });
      await ar.missili(a, d, { n: 6, colore: 0xffd04a, dur: 480 }); ar.esplosione(d, 0xffd04a, 60, { velocita: 2.8 }); ar.lampo(0xffd04a, 7, d); ar.scossa = .3; await ar.getto(d, a, { colore: 0x4fd38a, dur: 450, densita: 4 }); },
    "giudella": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6bd6"); ar.schermo("fiori", 1800); ar.luceScena(0xff6bd6, { intensita: .5, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { ar.lampo(0xffffff, 5, a); await ar.attendi(90); }
      await ar.scatto(l, { k: .9, andata: 260, ritorno: 400, colore: 0xff6bd6 }); ar.esplosione(d, 0xff6bd6, 70, { velocita: 3 }); ar.simboli(d, "♥", "#ff6bd6", { n: 4, dim: .45 }); ar.lampo(0xff6bd6, 8, d); ar.scossa = .35; },
    "tizomer": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd90f"); const d = ar.pos(1 - l); ar.schermo("allarme", 2300);
      EXTRA.stelle(ar, ar.pos(l), 0xffd90f, .6); await ar.attendi(300); ar.nGuscio(ALTO(d, .4), 0x9aff3a, 2.5, 700);
      EXTRA.tossico(ar, d, 0x9aff3a, 1.4); NV.brucia(ar, d); NV.finale(ar, d, 0x9aff3a, 1.4); ar.scossa = 1; },
    "lollart": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd90f"); const d = ar.pos(1 - l); ar.schermo("velocita", 2200);
      EXTRA.stelle(ar, ar.pos(l), 0xffd90f, .8); await ar.scatto(l, { k: .9, andata: 200, ritorno: 0, ruota: .6, colore: 0xffd90f });
      await ar.salto(l, { h: 1.8, dur: 500, giri: 2, sulBersaglio: true, colore: 0xffd90f }); EXTRA.stelle(ar, d, 0xffd90f, 1.5); EXTRA.fumetto(ar, d, 0xffd90f, 1); NV.finale(ar, d, 0xffd90f, 1.3); ar.scossa = .8; },
    "alisa": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd90f"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x1a1206, { intensita: .7, dur: 2300 });
      for (let k = 0; k < 5; k++) { ar.nOnda(V(a.x + (d.x - a.x) * k / 5, .05, a.z + (d.z - a.z) * k / 5), 0xffd90f, 1 + k * .2, 600); ar.simboli(ALTO(a, .8), k % 2 ? "♪" : "♫", "#ffd90f", { n: 2, dim: .35, verso: d }); await ar.attendi(200); }
      EXTRA.stelle(ar, d, 0xffd90f, 1.3); NV.finale(ar, d, 0xffd90f, 1.2); ar.scossa = .6; },
    "simarney": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("ubriaco", 1600); await ar.scatto(l, { k: 1, andata: 200, ruota: .3, colore: 0xffffff }); const d = ar.pos(1 - l);
      ar.getto(ar.pos(l), d, { colore: 0xffffff, dur: 500, densita: 5 }); await ar.attendi(400); ar.esplosione(d, 0xffffff, 60, { velocita: 2.4 }); ar.simboli(d, "PLOW KING", "#e04a4a", { n: 1, dim: .5 }); ar.scossa = .4; },
    "maurilanders": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3adc7a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("fiori", 2100);
      EXTRA.stelle(ar, a, 0x3adc7a, 1); for (let k = 0; k < 4; k++) { ar.proiettile(ALTO(a, .5), d.clone().add(V(casuale(-.3, .3), casuale(0, .4), 0)), { colore: 0x3adc7a, dim: .3, arco: .4, dur: 300 }); await ar.attendi(100); }
      await ar.attendi(300); EXTRA.fumetto(ar, d, 0x3adc7a, 1); NV.finale(ar, d, 0x3adc7a, 1.2); ar.scossa = .8; },
    "samusty": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3ac06a"); ar.schermo("disco", 1800); ar.luceScena(0xe04a8a, { intensita: .5, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.missili(a, d, { n: 4, colore: 0xffd90f, dur: 440 }); ar.esplosione(d, 0x3ac06a, 50, { velocita: 2.6 }); ar.simboli(d, "🤡", "#ffffff", { n: 3, dim: .4 }); ar.scossa = .35; },
    "dieggum": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4c62ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("allarme", 2300);
      const P = ar.px; for (let k = 0; k < 8; k++) { P.luce.emetti(ALTO(a, 1.2).add(V(-.3, 0, 0)), V(0, 0, 0), { col: k % 2 ? 0xff2e46 : 0x4c62ff, I: 2.8, vita: .14, dim: 1.2, tipo: "bagliore", ritardo: k * .12 }); P.luce.emetti(ALTO(a, 1.2).add(V(.3, 0, 0)), V(0, 0, 0), { col: k % 2 ? 0x4c62ff : 0xff2e46, I: 2.8, vita: .14, dim: 1.2, tipo: "bagliore", ritardo: k * .12 }); }
      await ar.attendi(800); await ar.scatto(l, { k: 1, andata: 180, ritorno: 240, ruota: .1, colore: 0x4c62ff }); EXTRA.stelle(ar, d, 0xffd90f, 1.2); NV.finale(ar, d, 0x4c62ff, 1.3); ar.scossa = .8; },
    "pimoe": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6a2a"); ar.schermo("calore", 1600); const d = ar.pos(1 - l); await ar.proiettile(ar.pos(l).add(V(0, .6, 0)), d, { colore: 0xff6a2a, simbolo: "🍹", dim: .5, arco: .4, dur: 420 });
      ar.esplosione(d, 0xff6a2a, 60, { velocita: 2.6, su: 1.5 }); await ar.colonna(d, 0xff6a2a, { alt: 3 }); ar.lampo(0xff6a2a, 7, d); ar.scossa = .35; },
    "ludohouse": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9a6ae0"); ar.schermo("velocita", 1400); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.cloni(l, { n: 3, colore: 0x9a6ae0, dur: 500, carica: true }); await ar.proiettile(a.clone().add(V(0, .8, 0)), d, { colore: 0x9a6ae0, simbolo: "⚡", dim: .6, arco: .2, dur: 380 }); ar.esplosione(d, 0x9a6ae0, 55, { velocita: 2.6 }); ar.scossa = .3; },
    "alledna": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9a6ae0"); ar.schermo("incanto", 1600); const a = ar.pos(l), d = ar.pos(1 - l), segni = ["F", "x²", "π", "√", "F", "?"];
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .3, 1.1, 0)), d, { colore: 0xffffff, simbolo: segni[k], dim: .45, arco: (k - 2.5) * .4, dur: 420 }); await ar.attendi(80); }
      await ar.attendi(350); ar.esplosione(d, 0x9a6ae0, 55, { velocita: 2.6 }); ar.simboli(d, "BOCCIATO", "#ff3344", { n: 1, dim: .5 }); ar.scossa = .3; },
    "vaggie": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8fc8"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("mira", 2100); ar.luceScena(0x020204, { intensita: .8, dur: 2000 });
      await ar.attendi(500); await ar.proiettile(ALTO(a, .4), ALTO(d, .3), { colore: 0xffd27a, dim: .2, arco: 0, dur: 140 }); ar.fermo(160);
      EXTRA.stelle(ar, d, 0xffd90f, 1.2); NV.finale(ar, d, 0xff8fc8, 1.3); ar.scossa = .9; },
    "giupatty": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4a8adf"); const d = ar.pos(1 - l); ar.schermo("allarme", 2100);
      for (let k = 0; k < 6; k++) { forma(ar.px, "rombo", ALTO(d, 1.6).add(V(casuale(-.6, .6), 0, 0)), V(0, -2.5, 0), { col: 0xf4ece8, vita: .8, dim: .35, g: 3, ritardo: k * .08 }); }
      forma(ar.px, "croce", ALTO(d, .3), V(0, 0, 0), { col: 0xff2e46, I: 2.2, vita: .9, dim: 1 }); await ar.attendi(700); NV.finale(ar, d, 0x4a8adf, 1.2); ar.scossa = .7; },
    "selmene": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3ac06a"); ar.schermo("verde", 1400); const d = ar.pos(1 - l);
      await ar.proiettile(ar.pos(l).add(V(0, .6, 0)), d, { colore: 0x3ac06a, simbolo: "🦎", dim: .6, arco: .5, dur: 420, ruota: .5 }); ar.esplosione(d, 0x3ac06a, 50, { velocita: 2.4 }); ar.scossa = .3; },
    "riessica": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8ad0"); ar.schermo("fiori", 1400); const d = ar.pos(1 - l); await ar.scatto(l, { k: 1, andata: 160, colore: 0xff8ad0 }); ar.esplosione(d, 0xff8ad0, 50, { velocita: 2.4 }); ar.lampo(0xff8ad0, 6, d); ar.scossa = .3; },
    "aurrerri": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8ad0"); ar.schermo("specchio", 1400); await ar.cloni(l, { n: 2, colore: 0xff8ad0, dur: 450 }); const d = ar.pos(1 - l);
      for (let k = 0; k < 2; k++) { await ar.scatto(l, { k: .9, andata: 90, ritorno: 90, ruota: k ? .3 : -.3, colore: 0xff8ad0 }); ar.esplosione(d, 0xff8ad0, 30, { velocita: 2.2 }); } ar.scossa = .3; },
    "diegopa": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8fc8"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("fiori", 2300);
      EXTRA.bolle(ar, a, 0xff8fc8, 1); await ar.scatto(l, { k: .9, andata: 160, ritorno: 0, ruota: .1, colore: 0xff8fc8 }); ar.fendente(ALTO(d, .3), { colore: 0xff8fc8, scala: 1.7 }); await ar.attendi(250);
      await ar.nFulmine(ALTO(d, 4), d, { colore: 0xff8fc8, volte: 2, spessore: 1, rami: 2 }); EXTRA.bolle(ar, d, 0xff8fc8, 1.4); NV.finale(ar, d, 0xff8fc8, 1.2); ar.scossa = .7; },
    "pipsoba": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("polvere", 2300);
      for (const s of ["🐘", "🦁", "🦒", "🐻"]) { ar.proiettile(ALTO(a, .4), d, { colore: 0xffd04a, simbolo: s, dim: .55, arco: .5, dur: 450 }); await ar.attendi(170); }
      await ar.attendi(350); EXTRA.polvere(ar, d, 0xffd04a, 1.3); EXTRA.foglie(ar, d, 0x6f8f3a, 1); NV.finale(ar, d, 0xffd04a, 1.3); ar.scossa = .8; },
    "ritamma": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8fc8"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("fiori", 2200);
      await ar.crescita(l, { scala: 1.5, dur: 600, colore: 0xff8fc8 }); EXTRA.bolle(ar, a, 0xff8fc8, 1.3);
      await ar.scatto(l, { k: .9, andata: 160, ritorno: 260, ruota: .1, colore: 0xff8fc8 }); ar._nScudo(d, 0xff8fc8, 900);
      for (let k = 0; k < 4; k++) { forma(ar.px, "cuore", ALTO(d, .3), sfera(2).add(V(0, 1.5, 0)), { col: 0xff3a6a, vita: 1, dim: .25, g: 2 }); }
      NV.finale(ar, d, 0xff8fc8, 1.2); EXTRA.bolle(ar, d, 0xff8fc8, 1.3); ar.scossa = .6; },
    "aliottina": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8fc8"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("fiori", 2100);
      for (let k = 0; k < 6; k++) { ar.proiettile(ALTO(a, .8), d.clone().add(V(casuale(-.4, .4), casuale(0, .5), 0)), { colore: 0xff8fc8, simbolo: "📚", dim: .4, arco: .8, dur: 380, ruota: .3 }); await ar.attendi(100); }
      await ar.attendi(350); EXTRA.bolle(ar, d, 0xff8fc8, 1); NV.finale(ar, d, 0xff8fc8, 1.2); ar.scossa = .7; },
    "aurobrava": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fa8ff"); const d = ar.pos(1 - l); ar.schermo("mira", 2100);
      forma(ar.px, "bolla", ALTO(d, .3), V(0, 0, 0), { col: 0xffffff, I: 2, vita: 1, dim: 1.2 }); await ar.attendi(400);
      await ar.scatto(l, { k: 1, andata: 140, ritorno: 200, ruota: .1, colore: 0x4fa8ff }); EXTRA.bolle(ar, d, 0x4fa8ff, 1.2); NV.finale(ar, d, 0x4fa8ff, 1.2); ar.scossa = .8; },
    "ludopa": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); const d = ar.pos(1 - l); ar.schermo("fiori", 2100);
      await ar.crescita(l, { scala: 1.3, dur: 400, colore: 0xffd04a }); for (let k = 0; k < 3; k++) await ar.salto(l, { h: 1.2 - k * .3, dur: 320, giri: 1, sulBersaglio: k === 2, colore: 0xffd04a });
      EXTRA.bolle(ar, d, 0xffd04a, 1.3); NV.finale(ar, d, 0xffd04a, 1.2); ar.scossa = .8; },
    "mauriba": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e2e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("velocita", 2100);
      await ar.proiettile(ALTO(a, -.4), ALTO(d, .2), { colore: 0xffffff, simbolo: "⚽", dim: .45, arco: .5, dur: 380, ruota: .5 }); ar.fermo(100);
      EXTRA.bolle(ar, d, 0xff2e2e, 1); EXTRA.coriandoli(ar, d, 0, 1); NV.finale(ar, d, 0xff2e2e, 1.2); ar.scossa = .8; },
    "alebella": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8fc8"); ar.schermo("bianco", 900); ar.luceScena(0xffffff, { intensita: .7, dur: 1200 }); const d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { ar.lampo(0xffffff, 6, d); await ar.attendi(100); } ar.esplosione(d, 0xff8fc8, 50, { velocita: 2.4 }); ar.scossa = .3; },
    "giulialla": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dffb0"); ar.schermo("disco", 1600); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .25, 1, 0)), d, { colore: 0x7dffb0, simbolo: ["♪", "♫"][k % 2], dim: .45, arco: (k - 2.5) * .3, dur: 420 }); await ar.attendi(90); }
      await ar.attendi(320); ar.esplosione(d, 0x7dffb0, 50, { velocita: 2.4 }); ar.scossa = .3; },
    "seneforte": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8fc8"); ar.schermo("terremoto", 1400); const d = ar.pos(1 - l);
      await ar.colonna(d, 0xff8fc8, { alt: 3 }); ar.ondaTerra(d, 0xff8fc8, 8); ar.esplosione(d, 0xff8fc8, 55, { velocita: 2.4 }); ar.scossa = .5; },
    "vikylalla": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6a2a"); ar.schermo("inferno", 1600); ar.luceScena(0xff6a2a, { intensita: .5, dur: 1600 }); const d = ar.pos(1 - l);
      await ar.getto(ar.pos(l), d, { colore: 0xff6a2a, dur: 600, densita: 6 }); ar.esplosione(d, 0xff6a2a, 60, { velocita: 2.8, su: 1.5 }); ar.lampo(0xff6a2a, 7, d); ar.scossa = .35; },
    "lollapa": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8fc8"); ar.schermo("fiori", 1600); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.vortice(l, { giri: 3, dur: 600, colore: 0xff8fc8 }); await ar.proiettile(a.clone().add(V(0, .8, 0)), d, { colore: 0xff8fc8, simbolo: "✿", dim: .9, arco: .5, dur: 460, ruota: 1 }); ar.esplosione(d, 0xff8fc8, 55, { velocita: 2.5 }); ar.scossa = .3; },
    "tizoba": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#5ac05a"); ar.schermo("verde", 1400); const d = ar.pos(1 - l); ar.simboli(ar.pos(l), "🎺", "#ffd90f", { n: 1, dim: .6 });
      await ar.getto(ar.pos(l), d, { colore: 0x5ac05a, dur: 550, densita: 5 }); ar.ondaTerra(d, 0x5ac05a, 6); ar.esplosione(d, 0x5ac05a, 45, { velocita: 2.3 }); ar.scossa = .3; },
    "samuba": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fa8ff"); ar.schermo("laser", 1400); const d = ar.pos(1 - l);
      await ar.proiettile(ar.pos(l).add(V(0, .8, 0)), d, { colore: 0x4fa8ff, simbolo: "⚗", dim: .7, arco: .7, dur: 460, ruota: 1.5 }); ar.esplosione(d, 0x4fa8ff, 60, { velocita: 2.8 }); ar.simboli(d, "BOOM", "#ffffff", { n: 1, dim: .55 }); ar.scossa = .35; },
    "simopa": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3a6ae0"); ar.schermo("disco", 1400); const a = ar.pos(l), d = ar.pos(1 - l), col = [0xe04a4a, 0xffd90f, 0x3a6ae0, 0x5ac05a, 0xff8fc8];
      for (let k = 0; k < 5; k++) { ar.proiettile(a.clone().add(V((k - 2) * .3, .9, 0)), d, { colore: col[k], dim: .4, arco: (k - 2) * .4, dur: 400 }); await ar.attendi(90); }
      await ar.attendi(320); ar.simboli(d, "🖼", "#ffffff", { n: 1, dim: .6 }); ar.esplosione(d, 0xffffff, 45, { velocita: 2.3 }); ar.scossa = .3; },
    "ludowalker": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fc3ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("spazio", 2400); ar.luceScena(0x02040e, { intensita: .9, dur: 2400 });
      ar.fendente(ALTO(a, .3), { colore: 0x4fc3ff, scala: 1.3 }); await ar.attendi(300);
      await ar.proiettile(ALTO(a, .6), d.clone().add(V(0, -.2, 0)), { colore: 0xff8a3a, dim: .3, arco: 1.8, dur: 700 }); ar.fermo(140); await ar.attendi(150);
      NV.finale(ar, d, 0xff8a3a, 1.6); EXTRA.laser(ar, d, 0x4fc3ff, 1); ar.scossa = 1; },
    "giueia": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fc3ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("spazio", 2400); ar.luceScena(0x02040e, { intensita: .9, dur: 2400 });
      await Promise.all([NV.raffica(ar, a.clone().add(V(-1, 1, 0)), d, { col: 0xff3a3a, n: 7, dim: .15, dur: 160, pausa: 70 }), NV.raffica(ar, a.clone().add(V(1, 1.2, 0)), d, { col: 0x4fc3ff, n: 7, dim: .15, dur: 160, pausa: 70 })]);
      EXTRA.laser(ar, d, 0x4fc3ff, 1); NV.finale(ar, d, 0x4fc3ff, 1.4); ar.scossa = .8; },
    "mauribecca": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a2a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("terremoto", 2200);
      await ar.crescita(l, { scala: 1.6, dur: 500, colore: 0x8a5a2a }); ar.nOnda(V(a.x, .05, a.z), 0xd8a868, 2.5, 600);
      await NV.raffica(ar, ALTO(a, .6), d, { col: 0x4fc3ff, n: 6, dim: .2, dur: 170, pausa: 80 }); await ar.scatto(l, { k: .9, andata: 160, ritorno: 220, ruota: .3, colore: 0x8a5a2a });
      EXTRA.laser(ar, d, 0x4fc3ff, 1); NV.finale(ar, d, 0x8a5a2a, 1.4); ar.scossa = .9; },
    "lollakin": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fc3ff"); const d = ar.pos(1 - l); ar.schermo("inferno", 2300);
      await ar.scatto(l, { k: .85, andata: 150, ritorno: 0, ruota: .2, colore: 0x4fc3ff }); for (let k = 0; k < 4; k++) { ar.fendente(ALTO(d, .3), { colore: k % 2 ? 0x4fc3ff : 0xff2e2e, scala: 1.4, rot: Math.random() * 3 }); EXTRA.laser(ar, ALTO(d, .3), 0x4fc3ff, .5); await ar.attendi(140); }
      NV.brucia(ar, d); NV.finale(ar, d, 0x4fc3ff, 1.3); ar.scossa = .9; },
    "tizvader": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e2e"); const d = ar.pos(1 - l); ar.schermo("buio", 2300); ar.luceScena(0x0a0202, { intensita: .9, dur: 2300 });
      await ar.salto(1 - l, { h: .8, dur: 900, giri: 0, colore: 0xff2e2e }); EXTRA.notte(ar, d, 0xff2e2e, 1); EXTRA.laser(ar, d, 0xff2e2e, 1);
      NV.finale(ar, d, 0xff2e2e, 1.2); NV.giu(ar, d); ar.scossa = .8; },
    "simalpatine": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9b4dff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("tempesta", 2300); ar.luceScena(0x04020a, { intensita: .9, dur: 2300 });
      for (let k = 0; k < 3; k++) { ar.nFulmine(ALTO(a, .5).add(V(k % 2 ? .2 : -.2, 0, 0)), d, { colore: 0xb88aff, volte: 1, spessore: 1, rami: 4 }); await ar.attendi(220); }
      await NV.raffica(ar, d.clone().add(V(-1.5, .5, .6)), d, { col: 0xff3a3a, n: 6, dim: .14, dur: 150, pausa: 50 }); NV.finale(ar, d, 0x9b4dff, 1.3); ar.scossa = .9; },
    "samuwan": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fc3ff"); const d = ar.pos(1 - l); ar.schermo("tagli", 2200);
      await ar.salto(l, { h: 2.6, dur: 650, giri: 1, sulBersaglio: true, colore: 0x4fc3ff }); ar.fendente(ALTO(d, .3), { colore: 0x4fc3ff, scala: 2, rot: .2 }); ar.fermo(150);
      EXTRA.laser(ar, d, 0x4fc3ff, 1); NV.finale(ar, d, 0x4fc3ff, 1.3); ar.scossa = .9; },
    "aleadme": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("dorato", 1500); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.proiettile(a.clone().add(V((k - 2) * .25, .6, 0)), d, { colore: 0xff4a4a, dim: .16, arco: 0, dur: 230 }); await ar.attendi(90); } await ar.attendi(200); ar.esplosione(d, 0xffd04a, 45, { velocita: 2.3 }); ar.scossa = .3; },
    "alihsoka": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffffff"); ar.schermo("tagli", 1500); const d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { await ar.scatto(l, { k: .9, andata: 60, ritorno: 60, ruota: k % 2 ? .5 : -.5, colore: 0xffffff }); ar.lampo(0xffffff, 5, d); } ar.esplosione(d, 0xffffff, 50, { velocita: 2.5 }); ar.scossa = .35; },
    "pipsobafett": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#5a7a3a"); ar.schermo("calore", 1500); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.colonna(a, 0xff9a3a, { alt: 2.5 }); await ar.proiettile(a.clone().add(V(0, 2, 0)), d, { colore: 0x5a7a3a, simbolo: "▲", dim: .7, arco: .8, dur: 480 }); ar.esplosione(d, 0xff9a3a, 60, { velocita: 2.8, su: 1.4 }); ar.scossa = .4; },
    "ritey": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fa8ff"); ar.schermo("sole", 1500); const d = ar.pos(1 - l); ar.lampo(0x4fa8ff, 6, ar.pos(l));
      for (let k = 0; k < 3; k++) await ar.scatto(l, { k: .9, andata: 80, ritorno: 70, ruota: k % 2 ? .4 : -.4, colore: 0x4fa8ff }); ar.esplosione(d, 0x4fa8ff, 55, { velocita: 2.6 }); ar.scossa = .35; },
    "aurothma": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f4ece0"); ar.schermo("bianco", 900); const d = ar.pos(1 - l); ar.simboli(d, "SFIDUCIA", "#ff4a4a", { n: 1, dim: .5 });
      await ar.getto(ar.pos(l), d, { colore: 0xf4ece0, dur: 500, densita: 4 }); ar.esplosione(d, 0xf4ece0, 45, { velocita: 2.2 }); ar.scossa = .25; },
    "diegoren": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2a2a"); ar.schermo("crepe", 1400); const d = ar.pos(1 - l);
      await ar.proiettile(ar.pos(l).add(V(0, .9, 0)), d, { colore: 0x2a2a2a, simbolo: "⛑", dim: .6, arco: .6, dur: 420, ruota: 2 }); ar.esplosione(d, 0xff2a2a, 50, { velocita: 2.5 }); ar.scossa = .35; },
    "senendulla": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff9a3a"); ar.schermo("velocita", 1600); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.missili(a.clone().add(V(0, 1.5, 0)), d, { n: 6, colore: 0x5aff6a, dur: 440 }); ar.esplosione(d, 0xff9a3a, 55, { velocita: 2.6 }); ar.scossa = .35; },
    "vikyerso": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fc3ff"); ar.schermo("allarme", 1500); const d = ar.pos(1 - l); await ar.cloni(l, { n: 3, colore: 0x8a7a5a, dur: 450, carica: true });
      await ar.scatto(l, { k: 1, andata: 150, colore: 0x4fc3ff }); ar.esplosione(d, 0x4fc3ff, 50, { velocita: 2.5 }); ar.scossa = .35; },
    "auraria": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); const d = ar.pos(1 - l); ar.schermo("tempesta", 2400);
      NV.elica(ar, d, { colori: [0xf2c14e, 0xfff0b0, 0xffffff], n: 140, raggio: 1.2, alt: 3.5, dur: 1.3, giri: 6 }); ar.nOnda(V(d.x, .04, d.z), 0xf2c14e, 2.5, 1300);
      await ar.salto(1 - l, { h: 2.2, dur: 900, giri: 2, sulBersaglio: false, colore: 0xf2c14e }); NV.finale(ar, d, 0xf2c14e, 1.3); ar.scossa = .7; },
    "senesuono": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b84aff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("disco", 2300);
      for (let k = 0; k < 6; k++) { ar.nGuscio(ALTO(a.clone().lerp(d, k / 5), .3), k % 2 ? 0xb84aff : 0x4fc3ff, .9 + k * .15, 420); ar.simboli(ALTO(a, .9), k % 2 ? "♪" : "♫", "#ffffff", { n: 1, dim: .35, verso: d }); await ar.attendi(150); }
      ar.schermo("terremoto", 700); NV.finale(ar, d, 0xb84aff, 1.3); ar.simboli(ALTO(d, 1), "⬇", "#b84aff", { n: 3, dim: .4 }); ar.scossa = .9; },
    "vikytal": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8fd8ff"); const d = ar.pos(1 - l); ar.schermo("gelo", 2300);
      EXTRA.neve(ar, ar.pos(l), 0xcfe8ff, 1.2); await ar.scatto(l, { k: .9, andata: 160, ritorno: 0, ruota: .2, colore: 0x8fd8ff });
      for (const r of [.4, 2.6]) { ar.fendente(ALTO(d, .3), { colore: 0xcfe8ff, scala: 1.8, rot: r }); ar.fermo(80); await ar.attendi(200); }
      forma(ar.px, "runa", ALTO(d, .3), V(0, .4, 0), { col: 0x8fd8ff, I: 2.4, vita: 1, dim: 1.2 }); EXTRA.neve(ar, d, 0xcfe8ff, 1.5); NV.finale(ar, d, 0x8fd8ff, 1.4); ar.scossa = .9; },
    "alessieno": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9aff3a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("verde", 2200);
      for (let i = 0; i < 40; i++) { const t = i / 40; ar.px.luce.emetti(ALTO(a.clone().lerp(d, t), Math.sin(t * Math.PI * 4) * .3 + .3), V(0, 0, 0), { col: 0x9aff3a, I: 2, vita: .5, dim: .16, tipo: "bagliore", ritardo: t * .45 }); }
      await ar.attendi(500); EXTRA.tossico(ar, d, 0x9aff3a, 1.4); NV.brucia(ar, d); NV.finale(ar, d, 0x9aff3a, 1.2); ar.scossa = .8; },
    "diegaqua": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2a8adf"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("mare", 2300);
      for (let k = 0; k < 3; k++) { ar.nOnda(V(a.x + (d.x - a.x) * (k + 1) / 3, .05, a.z + (d.z - a.z) * (k + 1) / 3), 0x4fb8ff, 1.8, 600); await ar.attendi(170); }
      EXTRA.mare(ar, d, 0x2a8adf, 1.6); NV.finale(ar, d, 0x2a8adf, 1.3); ar.scossa = .8; },
    "pipgelo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9ad8ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("gelo", 2300);
      await ar.nGetto(ALTO(a, .4), d, { colore: 0xcfe8ff, dur: 800 }); ar._nScudo(d, 0x9ad8ff, 900); EXTRA.neve(ar, d, 0xcfe8ff, 1.4);
      await ar.attendi(400); NV.finale(ar, d, 0x9ad8ff, 1.2); NV.stordito(ar, d); ar.scossa = .8; },
    "ritacrys": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8fe8"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("incanto", 2200);
      forma(ar.px, "rombo", ALTO(a, 1.3), V(0, 0, 0), { col: 0xffffff, I: 2.4, vita: 1, dim: .6 }); await ar.attendi(400);
      for (const [k, c] of ARCOBALENO.entries()) { ar.nRaggio(ALTO(a, 1.3), d.clone().add(V((k - 2.5) * .12, .3, 0)), { colore: c, dur: 500, spessore: .5 }); }
      await ar.attendi(550); NV.finale(ar, d, 0xff8fe8, 1.3); ar.scossa = .8; },
    "alisombra": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b866ff"); ar.schermo("buio", 1800); ar.luceScena(0x100018, { intensita: .15, dur: 1800 }); const d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { await ar.teletrasporto(l, { colore: 0x8a3aff }); ar.fendente(d, { colore: 0xb866ff, scala: 1.3 }); } ar.esplosione(d, 0x8a3aff, 60, { velocita: 2.6 }); ar.lampo(0xb866ff, 7, d); ar.scossa = .4; },
    "giuliflora": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fd38a"); ar.schermo("fiori", 1800); ar.luceScena(0x2a6a2a, { intensita: .5, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { ar.linea(a.clone().add(V((k - 1.5) * .3, .3, 0)), d, 0x4fd38a, { dur: 500, spessore: .05, onde: 4 }); await ar.attendi(90); }
      await ar.attendi(300); ar.esplosione(d, 0xff8fd8, 55, { velocita: 2.4 }); ar.simboli(d, "❀", "#ff8fd8", { n: 8, dim: .4 }); ar.scossa = .3; },
    "simoluce": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("sole", 1800); ar.luceScena(0xffe9a8, { intensita: .7, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.colonna(a, 0xfff1bd, { alt: 3.5 }); await ar.raggio(a.clone().add(V(0, 1.2, 0)), d, { colore: 0xfff1bd, spessore: .3, dur: 700 }); ar.schermo("bianco", 600); ar.esplosione(d, 0xffd04a, 70, { velocita: 3 }); ar.scossa = .45; },
    "tiziamma": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6a2a"); ar.schermo("inferno", 1800); ar.luceScena(0xff4a1a, { intensita: .7, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.colonna(a, 0xff6a2a, { alt: 3 }); await ar.getto(a, d, { colore: 0xff7a45, dur: 800, densita: 9, dimensione: .22, apertura: .5 }); await ar.colonna(d, 0xff4a1a, { alt: 4, larg: .8 }); ar.esplosione(d, 0xff6a2a, 70, { velocita: 3, su: 1.6 }); ar.scossa = .55; },
    "lollonova": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d08cff"); ar.schermo("spazio", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.orbita(l, { colore: 0xd08cff, testo: "✦", n: 8, dur: 700, raggio: 1 }); await ar.proiettile(a.clone().add(V(0, 1, 0)), d, { colore: 0xffffff, dim: .8, arco: .4, dur: 500 });
      ar.schermo("bianco", 700); ar.esplosione(d, 0xd08cff, 80, { velocita: 3.4, su: 1.5 }); ar.lampo(0xffffff, 10, d); ar.scossa = .5; },
    "ludomagma": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff4a1a"); ar.schermo("terremoto", 1800); ar.luceScena(0xff3a0a, { intensita: .6, dur: 1800 }); const d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.proiettile(d.clone().add(V((k - 2) * .4, 4, 0)), d.clone().add(V((k - 2) * .25, 0, 0)), { colore: 0xff6a2a, dim: .45, arco: 0, dur: 380 }); await ar.attendi(90); }
      await ar.attendi(300); ar.ondaTerra(d, 0xff4a1a, 9); ar.esplosione(d, 0xff8a2a, 70, { velocita: 3 }); ar.scossa = .6; },
    "mauricore": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a6a4a"); ar.schermo("crepe", 1600); const d = ar.pos(1 - l);
      await ar.salto(l, { h: 1.6, dur: 560, giri: 0, colore: 0x8a6a4a }); ar.ondaTerra(d, 0x8a6a4a, 10); ar.schermo("terremoto", 1200); ar.esplosione(d, 0x8a6a4a, 60, { velocita: 2.8, su: 1.4 }); ar.scossa = .65; },
    "samulmine": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9fd8ff"); ar.schermo("tempesta", 1800); ar.luceScena(0x05102a, { intensita: .2, dur: 1800 }); const d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { await ar.fulmine(d.clone().add(V((k - 1.5) * .5, 4, 0)), d, { colore: 0x9fd8ff, volte: 1, spessore: 2 }); ar.lampo(0xffffff, 6, d); } ar.esplosione(d, 0x9fd8ff, 60, { velocita: 2.8 }); ar.scossa = .45; },
    "lollendigo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#cfe8ff"); const d = ar.pos(1 - l); ar.schermo("gelo", 2400); ar.luceScena(0x020408, { intensita: .9, dur: 2400 });
      EXTRA.neve(ar, d, 0xcfe8ff, 1.4); const P = ar.px; for (const x of [-.25, .25]) P.luce.emetti(d.clone().add(V(x, 1.8, -1)), V(0, 0, 0), { col: 0xbfe6ff, I: 3, vita: 1.2, dim: .3, tipo: "bagliore" });
      await ar.attendi(700); await ar.teletrasporto(l, { colore: 0xcfe8ff, dietro: false });
      for (const r of [.5, 2.6, 1.6]) { ar.fendente(ALTO(d, .3), { colore: 0xffffff, scala: 1.6, rot: r }); ar.fermo(60); await ar.attendi(150); }
      EXTRA.notte(ar, d, 0x8fd8ff, 1); NV.finale(ar, d, 0xcfe8ff, 1.3); ar.scossa = .9; },
    "senelagoon": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2f8fa8"); const d = ar.pos(1 - l); ar.schermo("mare", 2400); ar.luceScena(0x020a0e, { intensita: .85, dur: 2400 });
      ar.nOnda(V(d.x, .04, d.z), 0x2f8fa8, 3, 1200); NV.elica(ar, d, { colori: [0x2f8fa8, 0x9ad8ff], fo: "goccia", n: 70, raggio: 1, alt: 2, dur: 1, dim: .1 });
      EXTRA.foglie(ar, d, 0x6f8f3a, 1); await ar.anima(600, t => { const u = ar._u(1 - l); if (u) u.gruppo.position.y = d.y - Math.sin(t * Math.PI) * .5; });
      EXTRA.mare(ar, d, 0x2f8fa8, 1.3); NV.finale(ar, d, 0x2f8fa8, 1.2); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .7; },
    "vikyeletro": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9d7bff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("luna", 2500); ar.luceScena(0x0a041a, { intensita: .9, dur: 2500 });
      for (let k = 0; k < 4; k++) { const g = V(d.x + (k - 1.5) * .7, -.1, d.z + .6); ar.nFulmine(ALTO(a, 1.4), g, { colore: 0xb88aff, volte: 1, spessore: .7, rami: 1 }); forma(ar.px, "cubo", g, V(0, 3, 0), { col: 0xf4ece8, vita: .8, dim: .2, g: 6 }); await ar.attendi(200); }
      NV.pioggia(ar, d, { fo: "cubo", colori: [0xf4ece8, 0xd8d0c8], n: 26, alt: .2, larg: 1 }); EXTRA.notte(ar, d, 0x9d7bff, 1.2); NV.finale(ar, d, 0xb88aff, 1.4); ar.scossa = .8; },
    "aligorgona": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6f8f3a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("verde", 2200);
      const occhi = [ALTO(a, .75).add(V(-.15, 0, .3)), ALTO(a, .75).add(V(.15, 0, .3))]; await Promise.all(occhi.map(o => ar.nRaggio(o, d, { colore: 0x9aff3a, dur: 700, spessore: .6 })));
      const u = ar._u(1 - l); if (u) { u.carta.userData.materiali[1].emissive.setHex(0x8a8a8a); setTimeout(() => u.carta.userData.materiali[1].emissive.setHex(0xffffff), 1200); }
      EXTRA.cubi(ar, d, 0x9aa3ad, 1); NV.finale(ar, d, 0x6f8f3a, 1.1); NV.giu(ar, d); ar.scossa = .7; },
    "giulistrega": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9b4dff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("luna", 2200);
      EXTRA.bolle(ar, a, 0x9aff3a, 1); await ar.proiettile(ALTO(a, .6), d, { colore: 0x9aff3a, dim: .5, arco: 1.1, dur: 500 });
      EXTRA.tossico(ar, d, 0x9b4dff, 1.2); NV.brucia(ar, d); NV.finale(ar, d, 0x9b4dff, 1.2); ar.scossa = .7; },
    "samulupo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a6a4a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("luna", 2300); ar.luceScena(0x04040a, { intensita: .9, dur: 2300 });
      ar.px.luce.emetti(a.clone().add(V(0, 3, -1)), V(0, 0, 0), { col: 0xfff6d0, I: 2.4, vita: 1.6, dim: 1.4, tipo: "bagliore" }); await ar.crescita(l, { scala: 1.5, dur: 600, colore: 0x8a6a4a });
      await ar.salto(l, { h: 1.6, dur: 450, giri: 0, sulBersaglio: true, colore: 0x8a6a4a }); for (const r of [.5, 2.6]) { ar.fendente(ALTO(d, .3), { colore: 0xffffff, scala: 1.5, rot: r }); await ar.attendi(130); }
      NV.finale(ar, d, 0x8a6a4a, 1.3); ar.scossa = .9; },
    "simospirit": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#cfe8ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("buio", 2200);
      const u = ar._u(l); if (u) u.carta.userData.materiali.forEach(m => { if (m && m.opacity !== undefined) { m.transparent = true; m.opacity = .4; } });
      await ar.scatto(l, { k: 1.1, andata: 300, ritorno: 300, ruota: 0, colore: 0xcfe8ff }); if (u) u.carta.userData.materiali.forEach(m => { if (m && m.opacity !== undefined) m.opacity = 1; });
      EXTRA.sogno(ar, d, 0xcfe8ff, 1.2); NV.finale(ar, d, 0xcfe8ff, 1.1); ar.scossa = .7; },
    "auranshee": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("dorato", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a, "AAAAAAH", "#ffe08a", { n: 1, dim: .6 }); for (let k = 0; k < 4; k++) { ar.ondaTerra(a, 0xffd04a, 4 + k * 2); await ar.attendi(160); }
      await ar.raggio(a.clone().add(V(0, .7, 0)), d, { colore: 0xffe08a, spessore: .25, dur: 600 }); ar.esplosione(d, 0xffd04a, 60, { velocita: 2.8 }); ar.scossa = .45; },
    "diegombie": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff4a"); ar.schermo("verde", 1800); ar.luceScena(0x0a1a0a, { intensita: .3, dur: 1800 }); const d = ar.pos(1 - l);
      await ar.cloni(l, { n: 4, colore: 0x6a8a3a, dur: 500, carica: true }); for (let k = 0; k < 4; k++) { ar.lampo(0x7dff4a, 3, d); await ar.attendi(120); } ar.esplosione(d, 0x7dff4a, 55, { velocita: 2.4 }); ar.scossa = .4; },
    "ludogargo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a8a96"); ar.schermo("pipistrelli", 1600); const d = ar.pos(1 - l);
      await ar.salto(l, { h: 2.4, dur: 700, giri: 1, colore: 0x8a8a96 }); ar.ondaTerra(d, 0x8a8a96, 9); ar.schermo("crepe", 1000); ar.esplosione(d, 0x8a8a96, 60, { velocita: 2.8, su: 1.4 }); ar.scossa = .6; },
    "maurimmia": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("calore", 1900); ar.luceScena(0x8a6a2a, { intensita: .5, dur: 1900 }); const d = ar.pos(1 - l);
      ar.pioggia(d, { colore: 0xd8b07a, n: 40, dur: 1000, larg: 2.4 }); await ar.vortice(1 - l, { giri: 4, dur: 900, colore: 0xd8b07a }); ar.esplosione(d, 0xd8b07a, 60, { velocita: 2.8 }); ar.scossa = .45; },
    "alessiaracne": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2a4a"); ar.schermo("ragnatela", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { ar.proiettile(a.clone().add(V((k - 1.5) * .3, .4, 0)), d, { colore: 0x2a0a0a, simbolo: "🕷", dim: .45, arco: .5, dur: 360 }); await ar.attendi(100); }
      await ar.attendi(300); ar.esplosione(d, 0xff2a4a, 50, { velocita: 2.4 }); ar.scossa = .35; },
    "pipkenstein": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff4a"); ar.schermo("tempesta", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.fulmine(a.clone().add(V(0, 4, 0)), a, { colore: 0xc8ffb0, volte: 3, spessore: 2 }); ar.simboli(a, "È VIVO!", "#7dff4a", { n: 1, dim: .55 });
      await ar.scatto(l, { k: 1, andata: 160, colore: 0x7dff4a }); ar.esplosione(d, 0x7dff4a, 60, { velocita: 2.8 }); ar.lampo(0xc8ffb0, 8, d); ar.scossa = .5; },
    "ritarena": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fd8d8"); ar.schermo("mare", 1900); ar.luceScena(0x0a2a3a, { intensita: .5, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a, "♫", "#9fe8ff", { n: 4, dim: .45, verso: d, durata: 600 }); await ar.attendi(400); await ar.colonna(d, 0x1a5a7a, { alt: 3.5, larg: .8 }); ar.esplosione(d, 0x4fd8d8, 55, { velocita: 2.6 }); ar.scossa = .4; },
    "tizidrac": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2a3a"); ar.schermo("rosso", 1900); ar.luceScena(0x2a0008, { intensita: .3, dur: 1900 }); const d = ar.pos(1 - l);
      ar.schermo("pipistrelli", 1400); await ar.teletrasporto(l, { colore: 0x8a0a1a }); ar.simboli(d, "♥", "#ff2a3a", { n: 8, dim: .4, verso: ar.pos(l), durata: 700 }); ar.esplosione(d, 0xff2a3a, 55, { velocita: 2.5 }); ar.scossa = .4; },
    "alessiai": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#38e0ff"); const d = ar.pos(1 - l); ar.schermo("codice", 2500); ar.luceScena(0x00060a, { intensita: .95, dur: 2500 });
      const P = ar.px; P.fumo.emetti(ALTO(d, .3), V(0, 0, 0), { col: 0x000000, vita: 1.6, dim: 1.6, tipo: "fumo", cresce: .2 });
      await NV.risucchio(ar, ALTO(d, .3), { col: 0x38e0ff, n: 110, r: 2.6, dur: 1.2 }); EXTRA.glitch(ar, d, 0x38e0ff, 1.3);
      ar.nGuscio(ALTO(d, .3), 0xffffff, 3, 500); NV.finale(ar, d, 0x38e0ff, 1.6); ar.scossa = .9; },
    "diegobot": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#38e0ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("allarme", 2400);
      await ar.nCarica(l, { colore: 0x38e0ff, dur: 900 }); EXTRA.glitch(ar, a, 0x38e0ff, 1);
      await ar.nRaggio(ALTO(a, .1), d, { colore: 0x38e0ff, dur: 900, spessore: 2 }); EXTRA.officina(ar, d, 0x38e0ff, 1.2); NV.finale(ar, d, 0x38e0ff, 1.5); ar.scossa = 1; },
    "ritron": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3fa4"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("allarme", 2300);
      await NV.risucchio(ar, ALTO(a, .4), { col: 0xff3fa4, n: 70, r: 1.6, dur: .8 }); for (let k = 0; k < 3; k++) { await ar.proiettile(ALTO(a, .4), d, { colore: 0xff3fa4, dim: .7, arco: 0, dur: 220 }); ar.nEsplosione(d, 0xff3fa4, .7, { fermo: false }); EXTRA.glitch(ar, d, 0xff3fa4, .6); }
      NV.finale(ar, d, 0xff3fa4, 1.5); ar.scossa = .9; },
    "piptron": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffb02e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("allarme", 2200);
      await ar.nCarica(l, { colore: 0xffd04a, dur: 700 }); await ar.nRaggio(ALTO(a, .1), d, { colore: 0xffb02e, dur: 900, spessore: 1.6 });
      NV.brucia(ar, d); EXTRA.officina(ar, d, 0xffb02e, 1); NV.finale(ar, d, 0xffb02e, 1.3); ar.scossa = .9; },
    "senetron": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#38e0ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("codice", 2200);
      const P = ar.px; for (let i = 0; i < 50; i++) forma(P, "cubo", ALTO(d, casuale(-.4, .9)).add(V(casuale(-.5, .5), 0, .2)), a.clone().sub(d).multiplyScalar(casuale(1.4, 2)), { col: scelta([0x38e0ff, 0x3aff6a]), I: 2, vita: .6, dim: .06, ritardo: Math.random() * .8 });
      await ar.attendi(900); EXTRA.glitch(ar, d, 0x38e0ff, 1.2); NV.finale(ar, d, 0x38e0ff, 1.1); NV.giu(ar, d); ar.scossa = .7; },
    "tizitron": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8ccd2"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("allarme", 2300);
      ar.missili(ALTO(a, 1), ALTO(d, .3), { n: 8, colore: 0xff7a1a }); await ar.attendi(1000); EXTRA.officina(ar, d, 0xff7a1a, 1.2); NV.finale(ar, d, 0xff7a1a, 1.4); ar.scossa = 1; },
    "vikybyte": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3fa4"); const d = ar.pos(1 - l); ar.schermo("codice", 2200);
      for (let k = 0; k < 4; k++) { await ar.teletrasporto(l, { colore: 0xff3fa4, dietro: k % 2 === 1 }); EXTRA.glitch(ar, d, 0xff3fa4, .6); ar.fendente(ALTO(d, .3), { colore: 0x38e0ff, scala: 1.2, rot: Math.random() * 3 }); await ar.attendi(90); }
      NV.finale(ar, d, 0xff3fa4, 1.2); ar.scossa = .8; },
    "giulibyte": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff4a"); ar.schermo("verde", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { ar.linea(a.clone().add(V((k - 1) * .3, .3, 0)), d, 0x7dff4a, { dur: 500, spessore: .04, onde: 3 }); await ar.attendi(90); } await ar.attendi(350); ar.esplosione(d, 0x7dff4a, 50, { velocita: 2.3 }); ar.scossa = .3; },
    "lolloborg": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9d7bff"); ar.schermo("viola", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a, "SARAI ASSIMILATO", "#9d7bff", { n: 1, dim: .45 }); await ar.attendi(400); await ar.raggio(a.clone().add(V(0, .7, 0)), d, { colore: 0x9d7bff, spessore: .3, dur: 600 }); ar.esplosione(d, 0x9d7bff, 60, { velocita: 2.8 }); ar.scossa = .45; },
    "ludovolt": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffe04a"); ar.schermo("tempesta", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.colonna(a, 0xffe04a, { alt: 3 }); for (let k = 0; k < 4; k++) { await ar.fulmine(a.clone().add(V(0, .6, 0)), d, { colore: 0xffe04a, volte: 2, spessore: 2 }); ar.lampo(0xffffff, 6, d); } ar.esplosione(d, 0xffe04a, 60, { velocita: 2.8 }); ar.scossa = .45; },
    "samulex": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fc3ff"); ar.schermo("tempesta", 1800); const d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { await ar.fulmine(d.clone().add(V((k - 1) * .5, 4, 0)), d, { colore: 0x4fc3ff, volte: 2, spessore: 2 }); ar.lampo(0xffffff, 6, d); } ar.esplosione(d, 0x4fc3ff, 60, { velocita: 2.8 }); ar.scossa = .45; },
    "alicircuit": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d06aff"); ar.schermo("laser", 1600); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d, "⌖", "#ff4a4a", { n: 1, dim: .8 }); await ar.attendi(500); await ar.proiettile(a.clone().add(V(.3, .7, 0)), d, { colore: 0xffffff, dim: .25, arco: 0, dur: 180 }); ar.lampo(0xffffff, 8, d); ar.esplosione(d, 0xd06aff, 55, { velocita: 2.6 }); ar.scossa = .35; },
    "auroroide": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("dorato", 1600); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.raggio(a.clone().add(V(0, .6, 0)), d, { colore: 0xffd04a, spessore: .25, dur: 650 }); ar.esplosione(d, 0xffd04a, 55, { velocita: 2.5 }); ar.scossa = .35; },
    "mauriborg": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff9a1f"); ar.schermo("terremoto", 1600); const d = ar.pos(1 - l);
      await ar.salto(l, { h: 1.4, dur: 560, giri: 0, colore: 0xff9a1f }); ar.ondaTerra(d, 0xff9a1f, 9); ar.esplosione(d, 0xff9a1f, 60, { velocita: 2.8, su: 1.4 }); ar.scossa = .6; },
    "simonex": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2a3a"); ar.schermo("allarme", 2000); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 3; k > 0; k--) { ar.simboli(a, String(k), "#ff2a3a", { n: 1, dim: .7 }); await ar.attendi(280); }
      await ar.scatto(l, { k: 1, andata: 160, colore: 0xff2a3a }); ar.schermo("bianco", 700); ar.esplosione(d, 0xff2a3a, 80, { velocita: 3.4, su: 1.6 }); ar.lampo(0xffffff, 10, d); ar.scossa = .6; },
    "alire": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x0e0406, { intensita: .8, dur: 2300 });
      for (let k = 0; k < 3; k++) { forma(ar.px, "rombo", ALTO(a, .6), d.clone().sub(a).multiplyScalar(2.2).add(V(0, 1, 0)), { col: 0xf2c14e, vita: .45, dim: .45, g: 4, ritardo: k * .15 }); }
      await ar.attendi(700); EXTRA.mazzo(ar, d, 0xd8283a, 1.5); EXTRA.mare(ar, d, 0xd8283a, .6); NV.finale(ar, d, 0xd8283a, 1.3); ar.simboli(ALTO(d, 1), "⬇", "#b84aff", { n: 3, dim: .4 }); ar.scossa = .7; },
    "maurire": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e8b04a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2200);
      await ar.crescita(l, { scala: 1.4, dur: 500, colore: 0xe8b04a }); await ar.salto(l, { h: 2.6, dur: 650, giri: 0, sulBersaglio: true, colore: 0xe8b04a });
      ar.fendente(ALTO(d, .3), { colore: 0xe8b04a, scala: 1.8, rot: .4 }); EXTRA.mazzo(ar, d, 0xe8b04a, 1.5); NV.pioggia(ar, d, { fo: "rombo", colori: [0xf2c14e], n: 18 }); NV.finale(ar, d, 0xe8b04a, 1.4); ar.scossa = .9; },
    "tizire": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8ccd2"); const d = ar.pos(1 - l); ar.schermo("tagli", 2200);
      EXTRA.mazzo(ar, ar.pos(l), 0x1a1a2a, 1); await ar.scatto(l, { k: .9, andata: 150, ritorno: 0, ruota: .2, colore: 0xc8ccd2 });
      ar.fendente(ALTO(d, .3), { colore: 0xffffff, scala: 2.2, rot: .2 }); ar.fermo(150); await ar.attendi(250); NV.pioggia(ar, d, { fo: "rombo", colori: [0xffffff, 0xd8283a, 0x1a1a2a], n: 30 }); NV.finale(ar, d, 0xc8ccd2, 1.4); ar.scossa = .9; },
    "giulasso": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a2a"); const d = ar.pos(1 - l); ar.schermo("tagli", 2100);
      await ar.salto(l, { h: 2, dur: 550, giri: 0, sulBersaglio: true, colore: 0x8a5a2a }); ar.fendente(ALTO(d, .3), { colore: 0x8a5a2a, scala: 2, rot: 1.2 }); ar.fermo(120);
      EXTRA.mazzo(ar, d, 0x8a5a2a, 1.3); NV.finale(ar, d, 0x8a5a2a, 1.3); ar.scossa = .9; },
    "lollocallo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("velocita", 2100);
      EXTRA.polvere(ar, a, 0xc8a878, .8); await ar.scatto(l, { k: 1, andata: 170, ritorno: 230, ruota: .2, colore: 0xf2c14e });
      NV.pioggia(ar, d, { fo: "rombo", colori: [0xf2c14e], n: 24 }); NV.ruba(ar, d, a); NV.finale(ar, d, 0xf2c14e, 1.2); ar.scossa = .8; },
    "ludasso": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2100);
      await ar.proiettile(ALTO(a, .8), ALTO(d, .3), { colore: 0xd8283a, simbolo: "🏆", dim: .5, arco: 1, dur: 500, ruota: .2 });
      EXTRA.mare(ar, d, 0xd8283a, .8); EXTRA.mazzo(ar, d, 0xd8283a, 1); NV.finale(ar, d, 0xd8283a, 1.2); ar.scossa = .7; },
    "samasso": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2100);
      forma(ar.px, "rombo", ALTO(a, 1.2), V(0, 0, 0), { col: 0xf2c14e, vita: .8, dim: .8 }); await ar.attendi(400);
      await ar.proiettile(ALTO(a, 1.2), ALTO(d, .3), { colore: 0xf2c14e, dim: .7, arco: .4, dur: 380 }); EXTRA.raggiOro(ar, d, 0xf2c14e, 1); NV.pioggia(ar, d, { fo: "rombo", colori: [0xf2c14e], n: 20 }); NV.finale(ar, d, 0xf2c14e, 1.3); ar.scossa = .8; },
    "pipsante": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d89a2a"); ar.schermo("mazzo", 1500); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.proiettile(a.clone().add(V(0, 1, 0)), d, { colore: 0xf4ead2, simbolo: "▯", dim: .9, arco: .6, dur: 460, ruota: 4 }); ar.esplosione(d, 0xd89a2a, 55, { velocita: 2.5 }); ar.scossa = .4; },
    "ritare": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e8b04a"); ar.schermo("soldi", 1900); ar.luceScena(0x5a4a0a, { intensita: .5, dur: 1900 }); const d = ar.pos(1 - l);
      ar.pioggia(d, { colore: 0xe8b04a, testo: "◉", n: 30, dur: 1000, larg: 2 }); await ar.colonna(d, 0xe8b04a, { alt: 3.5, larg: .8 }); ar.esplosione(d, 0xe8b04a, 60, { velocita: 2.8 }); ar.scossa = .4; },
    "senecallo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2a4a8a"); ar.schermo("velocita", 1600); const d = ar.pos(1 - l);
      ar.simboli(ar.pos(l), "♞", "#9fb8ff", { n: 1, dim: .8 }); await ar.scatto(l, { k: 1, andata: 180, colore: 0x9fb8ff }); ar.fendente(d, { colore: 0xffffff, scala: 1.5 }); ar.esplosione(d, 0x9fb8ff, 60, { velocita: 2.8 }); ar.scossa = .45; },
    "vikante": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a2a"); ar.schermo("mazzo", 1600); const d = ar.pos(1 - l);
      ar.simboli(ar.pos(l), "7½", "#e8b04a", { n: 1, dim: .8 }); await ar.attendi(300); await ar.teletrasporto(l, { colore: 0xe8b04a }); for (let k = 0; k < 2; k++) await ar.scatto(l, { k: .95, andata: 70, ritorno: 60, ruota: k % 2 ? .5 : -.5, colore: 0x8a5a2a });
      ar.esplosione(d, 0xe8b04a, 55, { velocita: 2.5 }); ar.scossa = .4; },
    "alessante": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2a4a8a"); ar.schermo("tagli", 1400); const d = ar.pos(1 - l);
      for (let k = 0; k < 2; k++) { await ar.scatto(l, { k: .95, andata: 80, ritorno: 70, ruota: k % 2 ? .5 : -.5, colore: 0x9fb8ff }); ar.fendente(d, { colore: 0xffffff, scala: 1.2 }); } ar.esplosione(d, 0x9fb8ff, 50, { velocita: 2.4 }); ar.scossa = .35; },
    "aurante": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e8b04a"); ar.schermo("soldi", 1500); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { ar.proiettile(a.clone().add(V((k - 1.5) * .25, .6, 0)), d, { colore: 0xe8b04a, simbolo: "◉", dim: .4, arco: .5, dur: 320, ruota: 5 }); await ar.attendi(110); } await ar.attendi(250); ar.esplosione(d, 0xe8b04a, 45, { velocita: 2.2 }); ar.scossa = .3; },
    "diegallo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c82a4a"); ar.schermo("velocita", 1400); const d = ar.pos(1 - l);
      ar.simboli(ar.pos(l), "♞", "#c82a4a", { n: 1, dim: .8 }); await ar.scatto(l, { k: 1, andata: 200, colore: 0xc82a4a }); ar.ondaTerra(d, 0x8a5a2a, 8); ar.esplosione(d, 0xc82a4a, 55, { velocita: 2.6 }); ar.scossa = .45; },
    "simocallo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a2a"); ar.schermo("ubriaco", 1500); const d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) await ar.scatto(l, { k: .95, andata: 70, ritorno: 70, ruota: (k - 1) * .6, colore: 0x8a5a2a }); ar.ondaTerra(d, 0x8a5a2a, 7); ar.esplosione(d, 0xe8b04a, 55, { velocita: 2.6 }); ar.scossa = .45; },
    "aurorecia": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fa8ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2300);
      ar._nColonna(a, 0xffffff, { alt: 3.5, larg: .6, dur: 900 }); NV.elica(ar, a, { colori: [0x6f8f3a, 0xa8c85a], fo: "petalo", n: 40, dur: .7, dim: .12 }); await ar.attendi(600);
      await ar.nFulmine(ALTO(d, 4.5), d, { colore: 0xfff0b0, volte: 2, spessore: 1.3, rami: 3 }); EXTRA.coriandoli(ar, d, 0, 1); NV.finale(ar, d, 0x4fa8ff, 1.3); ar.simboli(ALTO(d, 1), "⬇", "#b84aff", { n: 3, dim: .4 }); ar.scossa = .8; },
    "pipscozia": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fb87a"); const d = ar.pos(1 - l); ar.schermo("tagli", 1800);
      await ar.scatto(l, { k: .85, andata: 140, ritorno: 0, ruota: .2, colore: 0x4fb87a });
      for (const r of [.3, 2.4, 1.2]) { ar.fendente(ALTO(d, .3), { colore: 0xd8eaff, scala: 1.7, rot: r }); ar.fermo(70); await ar.attendi(200); }
      await ar.anima(250, () => {}); NV.finale(ar, d, 0x4fb87a, 1.3); EXTRA.foglie(ar, d, 0x4fb87a, 1); ar.scossa = .8; },
    "simonusa": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2200);
      for (let k = 0; k < 5; k++) { ar.proiettile(ALTO(a, .7), d.clone().add(V(casuale(-.5, .5), casuale(0, .6), 0)), { colore: scelta([0xd8283a, 0xffffff, 0x2a4adf]), dim: .3, arco: 1, dur: 400 }); await ar.attendi(100); }
      await ar.attendi(350); NV.pioggia(ar, d, { fo: "stella", colori: [0xffffff, 0x2a4adf], n: 26 }); EXTRA.coriandoli(ar, d, 0, 1.3); NV.finale(ar, d, 0xd8283a, 1.3); ar.scossa = .8; },
    "aleghilterra": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2200);
      EXTRA.raggiOro(ar, a, 0xf2c14e, 1); NV.pioggia(ar, d, { fo: "goccia", colori: [0x9ad8ff, 0xcfe8ff], n: 40, dur: .7, dim: .08 });
      await ar.proiettile(ALTO(a, 1.3), ALTO(d, .4), { colore: 0xf2c14e, simbolo: "👑", dim: .5, arco: .6, dur: 450, ruota: .2 }); NV.finale(ar, d, 0xd8283a, 1.2); ar.scossa = .8; },
    "diegspagna": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const d = ar.pos(1 - l); ar.schermo("rosso", 2200);
      forma(ar.px, "petalo", ALTO(ar.pos(l), .4), V(0, 0, 0), { col: 0xd8283a, vita: 1, dim: 1.2 }); await ar.attendi(400);
      await ar.scatto(l, { k: 1, andata: 180, ritorno: 220, ruota: .2, colore: 0xd8283a }); EXTRA.polvere(ar, d, 0xc8a878, 1.2); EXTRA.sakura(ar, d, 0xd8283a, .8); NV.finale(ar, d, 0xd8283a, 1.3); ar.scossa = .9; },
    "ritalia": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2f9a4a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2200);
      for (const [k, c] of [0x2f9a4a, 0xffffff, 0xd8283a].entries()) { ar.nRaggio(ALTO(a, .3 + k * .1), d.clone().add(V(0, .2 + k * .1, 0)), { colore: c, dur: 700, spessore: .6 }); }
      await ar.attendi(750); EXTRA.coriandoli(ar, d, 0, 1); NV.pioggia(ar, d, { fo: "cubo", colori: [0xd8c8a8, 0xb8a888], n: 18, alt: 2.5 }); NV.finale(ar, d, 0x2f9a4a, 1.2); ar.scossa = .8; },
    "samubrasil": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd90f"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("fiori", 2200);
      await ar.salto(l, { h: 1.8, dur: 500, giri: 1, sulBersaglio: false, colore: 0x3adc7a }); await ar.proiettile(ALTO(a, 1.6), ALTO(d, .2), { colore: 0xffffff, simbolo: "⚽", dim: .45, arco: .2, dur: 280, ruota: .5 });
      ar.fermo(100); EXTRA.coriandoli(ar, d, 0, 1.5); NV.finale(ar, d, 0xffd90f, 1.2); ar.scossa = .8; },
    "maurigitto": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("calore", 1900); ar.luceScena(0x8a6a2a, { intensita: .5, dur: 1900 }); const d = ar.pos(1 - l);
      ar.pioggia(d, { colore: 0xd8b07a, n: 40, dur: 1000, larg: 2.4 }); await ar.vortice(1 - l, { giri: 4, dur: 900, colore: 0xd8b07a }); ar.esplosione(d, 0xd8b07a, 60, { velocita: 2.8 }); ar.scossa = .45; },
    "senesia": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c82a3a"); ar.schermo("inferno", 1700); ar.luceScena(0xff6a1a, { intensita: .6, dur: 1700 }); const d = ar.pos(1 - l);
      await ar.raggio(d.clone().add(V(0, 4, 0)), d, { colore: 0xffd04a, spessore: .4, dur: 600 }); await ar.colonna(d, 0xff6a1a, { alt: 3.5 }); ar.esplosione(d, 0xff6a1a, 60, { velocita: 2.8 }); ar.scossa = .45; },
    "tizgeria": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2fbf71"); ar.schermo("calore", 1600); const d = ar.pos(1 - l);
      ar.simboli(ar.pos(l), "☪", "#ffffff", { n: 1, dim: .6 }); await ar.teletrasporto(l, { colore: 0x2fbf71 }); for (let k = 0; k < 2; k++) await ar.scatto(l, { k: .95, andata: 70, ritorno: 60, ruota: k ? .5 : -.5, colore: 0x2fbf71 });
      ar.esplosione(d, 0x2fbf71, 55, { velocita: 2.6 }); ar.esplosione(d, 0xff2a3a, 25, { velocita: 2 }); ar.scossa = .4; },
    "vikappone": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff5a8a"); ar.schermo("fiori", 1900); ar.luceScena(0x5a1a2a, { intensita: .4, dur: 1900 }); const d = ar.pos(1 - l);
      ar.pioggia(d, { colore: 0xffb0d0, testo: "❀", n: 34, dur: 1100, larg: 2.2 }); await ar.vortice(1 - l, { giri: 4, dur: 900, colore: 0xffb0d0 }); ar.esplosione(d, 0xffb0d0, 60, { velocita: 2.6 }); ar.scossa = .35; },
    "alirtogallo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2fbf71"); ar.schermo("mare", 1800); ar.luceScena(0x0a3a7a, { intensita: .5, dur: 1800 }); const d = ar.pos(1 - l);
      ar.pioggia(d, { colore: 0x9fd8ff, n: 30, dur: 900, larg: 2 }); await ar.colonna(d, 0x4fb8ff, { alt: 4.5, larg: .9 }); ar.ondaTerra(d, 0x4fb8ff, 9); ar.esplosione(d, 0x9fd8ff, 60, { velocita: 3 }); ar.scossa = .5; },
    "giulancia": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3a6ad8"); ar.schermo("corona", 1500); const d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 2, 0)), "🗼", "#ffffff", { n: 1, dim: 1.1 }); await ar.attendi(400); await ar.proiettile(d.clone().add(V(0, 4, 0)), d, { colore: 0x8a8a96, dim: .8, arco: 0, dur: 380 });
      ar.ondaTerra(d, 0x3a6ad8, 9); ar.esplosione(d, 0x3a6ad8, 45, { velocita: 2.6 }); ar.esplosione(d, 0xff2a3a, 30, { velocita: 2.2 }); ar.scossa = .5; },
    "lollirlanda": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2fbf71"); ar.schermo("tempesta", 1700); const d = ar.pos(1 - l);
      await ar.salto(l, { h: 1.6, dur: 560, giri: 0, colore: 0x2fbf71 }); ar.ondaTerra(d, 0x6a7a6a, 10); ar.schermo("crepe", 1000); ar.esplosione(d, 0x2fbf71, 55, { velocita: 2.8, su: 1.4 }); ar.scossa = .6; },
    "ludormania": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("festa", 1600); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { await ar.proiettile(a.clone().add(V((k - 1) * .3, .6, 0)), d, { colore: 0xffd04a, simbolo: "🍺", dim: .5, arco: .6, dur: 300, ruota: 3 }); ar.esplosione(d, 0xffd04a, 20, { velocita: 2 }); }
      ar.esplosione(d, 0xffffff, 40, { velocita: 2.6 }); ar.scossa = .4; },
    "seneloon": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d9893b"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x1a0a02, { intensita: .7, dur: 2300 });
      await ar.proiettile(ALTO(a, .9), d, { colore: 0xd9893b, simbolo: "🍾", dim: .45, arco: 1, dur: 520, ruota: .3 });
      EXTRA.mare(ar, d, 0xd9893b, .5); await ar.nFuoco(d.clone().add(V(0, -.2, 0)), { colore: 0xff7a1a, dur: 1000, larg: .7, forza: 1.3 }); EXTRA.polvere(ar, d, 0xd9893b, 1); NV.finale(ar, d, 0xff7a1a, 1.2); ar.scossa = .7; },
    "giuvlass": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e0a04a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("mira", 2300); ar.luceScena(0x1a1206, { intensita: .7, dur: 2300 });
      EXTRA.polvere(ar, ar.pos(l), 0xc8a878, 1); await ar.attendi(800); ar.fermo(200); await ar.attendi(200);
      for (let k = 0; k < 6; k++) { ar.nEsplosione(ALTO(a, .5), 0xffd27a, .25, { fumo: false, fermo: false }); await ar.proiettile(ALTO(a, .5), d.clone().add(V(casuale(-.3, .3), casuale(0, .4), 0)), { colore: 0xffd27a, dim: .14, arco: 0, dur: 90 }); }
      EXTRA.polvere(ar, d, 0xc8a878, 1.4); NV.finale(ar, d, 0xe0a04a, 1.3); ar.scossa = .8; },
    "ludobunty": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a2a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("mira", 2300);
      forma(ar.px, "runa", ALTO(d, .3), V(0, 0, 0), { col: 0xff2e46, I: 2.4, vita: 1.1, dim: 1.2 }); await ar.attendi(700);
      await ar.proiettile(ALTO(a, .5), ALTO(d, .3), { colore: 0xffd27a, dim: .3, arco: 0, dur: 140 }); ar.fermo(160); EXTRA.polvere(ar, d, 0xc8a878, 1.5); NV.finale(ar, d, 0x8a5a2a, 1.5); ar.scossa = 1; },
    "alicolt": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("mira", 2100);
      for (let k = 0; k < 6; k++) { ar.nEsplosione(ALTO(a, .5), 0xffd27a, .2, { fumo: false, fermo: false }); await ar.proiettile(ALTO(a, .5), d.clone().add(V(casuale(-.3, .3), casuale(0, .4), 0)), { colore: 0xffd27a, dim: .12, arco: 0, dur: 80 }); await ar.attendi(60); }
      EXTRA.polvere(ar, d, 0xc8a878, 1); NV.finale(ar, d, 0xf2c14e, 1.2); ar.scossa = .8; },
    "auroraider": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8883a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("polvere", 2100);
      await ar.proiettile(ALTO(a, .7), ALTO(d, .4), { colore: 0xe8d8b8, simbolo: "📜", dim: .45, arco: .5, dur: 400, ruota: .2 }); forma(ar.px, "runa", ALTO(d, .3), V(0, 0, 0), { col: 0xff2e46, I: 2, vita: .8, dim: 1 });
      await ar.scatto(l, { k: 1, andata: 150, ritorno: 200, ruota: .2, colore: 0xc8883a }); EXTRA.polvere(ar, d, 0xc8a878, 1.2); NV.finale(ar, d, 0xc8883a, 1.2); ar.scossa = .8; },
    "lollawless": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a2a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("polvere", 2200);
      EXTRA.polvere(ar, a, 0xc8a878, 1.2); await ar.scatto(l, { k: .9, andata: 220, ritorno: 0, ruota: .3, colore: 0x8a5a2a });
      for (let k = 0; k < 3; k++) { ar.nEsplosione(ALTO(d, .3), 0xffd27a, .4, { fumo: false, fermo: false }); await ar.attendi(110); } EXTRA.polvere(ar, d, 0xc8a878, 1.3); NV.finale(ar, d, 0x8a5a2a, 1.3); ar.scossa = .9; },
    "simarshal": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("mira", 2100);
      forma(ar.px, "stella", ALTO(a, .6), V(0, 0, 0), { col: 0xf2c14e, I: 2.4, vita: .9, dim: .8 }); await ar.attendi(400);
      await ar.proiettile(ALTO(a, .5), ALTO(d, .3), { colore: 0xffd27a, dim: .2, arco: 0, dur: 130 }); ar.fermo(130); EXTRA.polvere(ar, d, 0xc8a878, 1); NV.finale(ar, d, 0xf2c14e, 1.2); NV.giu(ar, d); ar.scossa = .8; },
    "alessoutlaw": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a2a"); ar.schermo("polvere", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(-1.5, .8, 0)), "🚂", "#ffffff", { n: 1, dim: .9, verso: d, durata: 700 }); await ar.attendi(650);
      ar.esplosione(d, 0x5a5a60, 40, { velocita: 2.2, su: 1.2 }); ar.esplosione(d, 0xd9893b, 45, { velocita: 2.8 }); ar.simboli(d, "$", "#ffd04a", { n: 5, dim: .4, verso: a, durata: 600 }); ar.scossa = .5; },
    "dieganger": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a2a"); ar.schermo("mira", 1600); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 2; k++) { ar.lampo(0xffd890, 5, a); await ar.proiettile(a.clone().add(V(0, .7, 0)), d, { colore: 0xffe0a0, dim: .22, arco: 0, dur: 190 }); ar.esplosione(d, 0xd9893b, 22, { velocita: 2 }); await ar.attendi(160); }
      ar.ondaTerra(d, 0x8a5a2a, 7); ar.esplosione(d, 0xd9893b, 45, { velocita: 2.6 }); ar.scossa = .4; },
    "mauribandit": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c82a2a"); ar.schermo("inferno", 1800); ar.luceScena(0xff6a1a, { intensita: .6, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { ar.proiettile(a.clone().add(V((k - 1) * .3, .7, 0)), d.clone().add(V((k - 1) * .4, 0, 0)), { colore: 0xc82a2a, simbolo: "🧨", dim: .45, arco: .9, dur: 450, ruota: 4 }); await ar.attendi(120); }
      await ar.attendi(380); ar.schermo("bianco", 300); ar.lampo(0xffffff, 10, d); ar.esplosione(d, 0xff6a1a, 80, { velocita: 3.4, su: 1.3 }); ar.esplosione(d, 0x3a2a1a, 40, { velocita: 2 }); ar.ondaTerra(d, 0xff6a1a, 10); ar.scossa = .75; },
    "samuero": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a2a"); ar.schermo("polvere", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.proiettile(a.clone().add(V(0, .2 + (k % 2) * .3, (k - 2) * .3)), d, { colore: 0x6a4a2a, simbolo: "🐂", dim: .55, arco: .1, dur: 380 }); await ar.attendi(110); }
      await ar.attendi(250); ar.ondaTerra(d, 0xb06a34, 9); ar.esplosione(d, 0xd9893b, 60, { velocita: 2.8 }); ar.scossa = .55; },
    "pipstolero": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d9893b"); ar.schermo("mira", 1700); ar.luceScena(0xffa060, { intensita: .4, dur: 1700 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.attendi(500); ar.lampo(0xffffff, 9, a); await ar.raggio(a.clone().add(V(0, .9, 0)), d, { colore: 0xfff0c0, spessore: .1, dur: 200 });
      ar.esplosione(d, 0xd9893b, 55, { velocita: 2.8 }); ar.esplosione(d, 0xffffff, 25, { velocita: 2 }); ar.scossa = .45; },
    "ritaloon": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff5a8a"); ar.schermo("note", 1700); const d = ar.pos(1 - l);
      ar.simboli(ar.pos(l), "♪", "#ff8ab0", { n: 5, dim: .4, su: 1.4 }); for (let k = 0; k < 4; k++) await ar.scatto(l, { k: .9, andata: 60, ritorno: 50, ruota: k % 2 ? .5 : -.5, colore: 0xff5a8a });
      ar.esplosione(d, 0xff5a8a, 50, { velocita: 2.6 }); ar.scossa = .35; },
    "tiziariffo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("dorato", 1600); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.6, 0)), "SHERIFF", "#ffd04a", { n: 1, dim: .6 }); await ar.attendi(300); ar.lampo(0xffd890, 6, a);
      await ar.proiettile(a.clone().add(V(0, .7, 0)), d, { colore: 0xffd04a, simbolo: "★", dim: .8, arco: .2, dur: 300, ruota: 4 }); ar.ondaTerra(d, 0xffd04a, 8); ar.esplosione(d, 0xffd04a, 55, { velocita: 2.6 }); ar.scossa = .45; },
    "vikylasso": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8a060"); ar.schermo("polvere", 1600); const d = ar.pos(1 - l);
      await ar.orbita(l, { colore: 0xc8a060, testo: "◯", n: 4, dur: 600, raggio: 1.1 }); await ar.raggio(ar.pos(l).add(V(0, .8, 0)), d, { colore: 0xc8a060, spessore: .08, dur: 300 });
      await ar.vortice(1 - l, { giri: 3, dur: 700, colore: 0xc8a060 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.esplosione(d, 0xd9893b, 45, { velocita: 2.4 }); ar.scossa = .4; },
    "simoonauta": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9b4dff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("spazio", 2200);
      EXTRA.neon(ar, a, 0x9b4dff, .6); ar.nEsplosione(a.clone().add(V(0, -.3, -.3)), 0xffd04a, .7, { fermo: false }); ar.scossa = .5;
      const P = ar.px; await ar.anima(30, () => {}); const scia = ar.scatto(l, { k: 1, andata: 260, ritorno: 300, ruota: .4, colore: 0xffd04a });
      for (let i = 0; i < 30; i++) P.luce.emetti(ALTO(a.clone().lerp(d, i / 30), casuale(-.2, .3)), sfera(.5), { col: scelta([0xff7a1a, 0xffd04a]), I: 2.4, vita: .5, dim: .12, tipo: "fiamma", ritardo: i * .008 });
      await scia; EXTRA.coriandoli(ar, d, 0, 1.6); EXTRA.stelle(ar, d, 0xffd04a, 1); NV.finale(ar, d, 0x9b4dff, 1.3); ar.scossa = .8; },
    "aliena": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9b4dff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("spazio", 2400); ar.luceScena(0x06020e, { intensita: .9, dur: 2400 });
      EXTRA.ufo(ar, a, 0x9b4dff, 1); for (let k = 0; k < 6; k++) { ar.proiettile(ALTO(a, 2).add(V((k - 2.5) * .5, 0, -.5)), d.clone().add(V((k - 2.5) * .15, .2, 0)), { colore: scelta([0x9b4dff, 0x7dff5a]), dim: .3, arco: .2, dur: 420 }); await ar.attendi(100); }
      await ar.attendi(350); EXTRA.ufo(ar, d, 0x7dff5a, 1.3); NV.finale(ar, d, 0x9b4dff, 1.3); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .8; },
    "mauriziano": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e8b04a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("polvere", 2300);
      ar.fendente(ALTO(a, .6), { colore: 0xe8b04a, scala: 1.4, rot: 1 }); await ar.attendi(200);
      for (const s of ["👾", "🐙", "🦖"]) { ar.proiettile(ALTO(a, .3), d, { colore: 0xe8b04a, simbolo: s, dim: .6, arco: .3, dur: 380 }); await ar.attendi(160); }
      await ar.attendi(300); EXTRA.coriandoli(ar, d, 0, 1.2); EXTRA.polvere(ar, d, 0xc8a878, 1); NV.finale(ar, d, 0xe8b04a, 1.4); ar.scossa = .9; },
    "lollovni": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const d = ar.pos(1 - l); ar.luceScena(0x0a0604, { intensita: .9, dur: 2200 });
      ar._nColonna(d, 0xfff0b0, { alt: 4, larg: .7, dur: 1300 }); await ar.attendi(400); EXTRA.coriandoli(ar, d, 0, 1.4); EXTRA.stelle(ar, d, 0xffd04a, 1); await ar.attendi(300); NV.finale(ar, d, 0xd8283a, 1.3); ar.scossa = .7; },
    "samufo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9b4dff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("spazio", 2200);
      for (let i = 0; i < 10; i++) forma(ar.px, scelta(["rombo", "cuore"]), ALTO(a, .6), d.clone().sub(a).multiplyScalar(2).add(sfera(1)), { col: scelta([0xffffff, 0xd8283a]), vita: .5, dim: .25, ritardo: i * .04 });
      await ar.attendi(400); await ar.teletrasporto(l, { colore: 0x9b4dff, dietro: true }); EXTRA.ufo(ar, d, 0x9b4dff, 1); NV.finale(ar, d, 0x9b4dff, 1.2); ar.scossa = .7; },
    "senebula": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b88aff"); const d = ar.pos(1 - l); ar.schermo("bianco", 300);
      NV.elica(ar, d, { colori: [0xb88aff, 0xff8fe8, 0x8fd8ff], fo: "stella", n: 60, dur: .8, dim: .12 }); await ar.attendi(600); ar._sfx(.01, .3); NV.finale(ar, d, 0xb88aff, 1.4); NV.stordito(ar, d); ar.scossa = .8; },
    "alessiastro": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("spazio", 2200);
      await NV.risucchio(ar, ALTO(a, 1.4), { col: 0xffd04a, n: 70, r: 1.4, dur: .7 }); await ar.proiettile(ALTO(a, 1.4), d, { colore: 0xffd04a, dim: 1, arco: .3, dur: 500 });
      ar.nGuscio(d, 0xffd04a, 3, 500); EXTRA.stelle(ar, d, 0xffd04a, 1.3); NV.finale(ar, d, 0xffd04a, 1.5); ar.scossa = .9; },
    "aurorbit": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); ar.schermo("velocita", 1800); const d = ar.pos(1 - l);
      await ar.salto(l, { h: 3, dur: 800, giri: 2, colore: 0xf2c14e }); ar.lampo(0xff8a3a, 6, d);
      ar.esplosione(d, 0xff8a3a, 55, { velocita: 2.8 }); ar.esplosione(d, 0xf2c14e, 30, { velocita: 2.2 }); ar.scossa = .45; },
    "ludovolo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7ad8ff"); ar.schermo("spazio", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.orbita(1 - l, { colore: 0xffd04a, testo: "●", n: 8, dur: 800, raggio: 1.2 }); ar.simboli(d.clone().add(V(0, 1.6, 0)), "☉", "#ffd04a", { n: 1, dim: 1 });
      ar.esplosione(d, 0x7ad8ff, 55, { velocita: 2.6 }); ar.esplosione(d, 0xffd04a, 30, { velocita: 2 }); ar.scossa = .4; },
    "diegolo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3fd8ff"); ar.schermo("spazio", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.orbita(l, { colore: 0x3fd8ff, testo: "●", n: 5, dur: 500, raggio: .9 });
      for (let k = 0; k < 6; k++) { ar.proiettile(d.clone().add(V((k - 2.5) * .3, 3, 0)), d.clone().add(V((k - 2.5) * .15, .2, 0)), { colore: [0xff8a3a, 0x3fd8ff, 0xb06aff][k % 3], dim: .35, arco: 0, dur: 360 }); await ar.attendi(90); }
      await ar.attendi(200); ar.esplosione(d, 0x3fd8ff, 55, { velocita: 2.7 }); ar.simboli(d, "◆", "#7dd8ff", { n: 2, dim: .35, verso: a, durata: 500 }); ar.scossa = .45; },
    "pipstronauta": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8c8d8"); ar.schermo("terremoto", 1700); const d = ar.pos(1 - l);
      await ar.salto(l, { h: 3, dur: 750, giri: 0, colore: 0xc8c8d8 }); ar.schermo("crepe", 1000); ar.ondaTerra(d, 0xc8c8d8, 11); ar.esplosione(d, 0x8a8a96, 70, { velocita: 3, su: 1.3 }); ar.scossa = .8; },
    "giullia": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8a3a"); ar.schermo("inferno", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.4, 0)), "🤡", "#ffffff", { n: 1, dim: .6 }); await ar.getto(a, d, { colore: 0xff8a3a, dur: 900, densita: 10 });
      ar.esplosione(d, 0xff6a1a, 55, { velocita: 2.6 }); ar.scossa = .4; },
    "tiziclown": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e46"); ar.schermo("festa", 1700); const d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(-1.4, .4, 0)), "🚗", "#ffffff", { n: 1, dim: .9, verso: d, durata: 600 }); await ar.attendi(600);
      ar.simboli(d, "HONK!", "#ffe08a", { n: 1, dim: .6 }); ar.esplosione(d, 0xff2e46, 50, { velocita: 2.6 }); ar.esplosione(d, 0xffe08a, 25, { velocita: 2 }); ar.scossa = .4; },
    "ritacrobata": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffb8f0"); ar.schermo("velocita", 1700); const d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .97, andata: 55, ritorno: 45, ruota: k % 2 ? 1 : -1, colore: 0xffb8f0 }); ar.esplosione(d, 0xffb8f0, 14, { velocita: 1.6 }); }
      ar.esplosione(d, 0x9b4dff, 40, { velocita: 2.4 }); ar.scossa = .35; },
    "vikyrobata": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); ar.schermo("spazio", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.salto(l, { h: 2.2, dur: 600, giri: 1, colore: 0xf2c14e }); await ar.proiettile(a.clone().add(V(0, 1.6, 0)), d, { colore: 0xf2c14e, simbolo: "◯", dim: .9, arco: .3, dur: 380, ruota: 8 });
      ar.esplosione(d, 0xf2c14e, 55, { velocita: 2.7 }); ar.simboli(d, "★", "#ffe08a", { n: 4, dim: .35, su: 1.3 }); ar.scossa = .4; },
    "arciulo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e8443a"); ar.schermo("festa", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.6, 0)), "🧹", "#ffffff", { n: 1, dim: .7 }); for (let k = 0; k < 5; k++) { ar.proiettile(a.clone().add(V((k - 2) * .15, 1.1, 0)), d.clone().add(V((k - 2) * .1, .3, 0)), { colore: 0xffffff, simbolo: k % 2 ? "🧽" : "🪶", dim: .45, arco: .5, dur: 300, ruota: 7 }); await ar.attendi(90); }
      await ar.scatto(l, { k: 1, andata: 110, ritorno: 150, ruota: 1.2, colore: 0x2a2a2a }); ar.esplosione(d, 0xffffff, 55, { velocita: 2.8 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .5; },
    "tomm": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a4aff"); ar.luceScena(0x2a0a5a, { intensita: .7, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.7, 0)), "3… 2… 1…", "#ffffff", { n: 1, dim: .5 }); for (let k = 0; k < 4; k++) { ar.colonna(a.clone().add(V((k - 1.5) * .35, 0, 0)), [0x8a4aff, 0xff4fd8, 0x4ad8ff, 0xffd04a][k], { alt: 1 + k * .4, larg: .25 }); await ar.attendi(160); }
      ar.schermo("festa", 1200); await ar.scatto(l, { k: 1, andata: 110, ritorno: 150, ruota: 1, colore: 0x8a4aff }); ar.simboli(d.clone().add(V(0, 1.4, 0)), "DROP!", "#ff4fd8", { n: 1, dim: .6 });
      ar.ondaTerra(d, 0xff4fd8, 9); ar.esplosione(d, 0x8a4aff, 60, { velocita: 3 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .6; },
    "yaska": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7a2a"); ar.schermo("calore", 1900); ar.luceScena(0x5a1a00, { intensita: .7, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.7, 0)), "🎤", "#ffffff", { n: 1, dim: .7 }); for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .12, 1.1, 0)), d.clone().add(V((k - 2.5) * .1, .3, 0)), { colore: 0xff7a2a, simbolo: k % 2 ? "🔥" : "♪", dim: .45, arco: .5, dur: 300, ruota: 5 }); await ar.attendi(80); }
      await ar.attendi(200); ar.colonna(d, 0xff7a2a, { alt: 2.6, larg: 1 }); ar.esplosione(d, 0xffb04a, 60, { velocita: 3 }); ar.simboli(d, "🔥", "#ff7a2a", { n: 4, dim: .4, su: 1.4 }); ar.scossa = .6; },
    "michele": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a1a2a"); ar.schermo("terremoto", 1800); ar.luceScena(0x4a1010, { intensita: .6, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.7, 0)), "RRRIP!", "#ff6a6a", { n: 1, dim: .6 }); for (let k = 0; k < 6; k++) ar.simboli(a.clone().add(V((k - 2.5) * .2, 1.1, 0)), "▰", "#8a1a2a", { n: 1, dim: .3, su: 1.6 });
      await ar.attendi(300); await ar.salto(l, { h: 1.8, dur: 600, giri: 0, colore: 0x8a1a2a }); ar.ondaTerra(d, 0x8a1a2a, 10);
      ar.esplosione(d, 0xc8843a, 65, { velocita: 3 }); ar.esplosione(d, 0x8a1a2a, 30, { velocita: 2.3 }); ar.scossa = .7; },
    "monnarita": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8a84a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x140e04, { intensita: .75, dur: 2300 });
      for (const [k, c] of ARCOBALENO.entries()) { ar.proiettile(ALTO(a, .6 + k * .08), d, { colore: c, dim: .3, arco: .6 + k * .15, dur: 450 }); await ar.attendi(90); }
      await ar.attendi(400); ar._nScudo(d, 0xd8a84a, 800); EXTRA.vernice(ar, d, 0xd8a84a, 1.5); EXTRA.raggiOro(ar, d, 0xd8a84a, 1); NV.finale(ar, d, 0xd8a84a, 1.3); ar.scossa = .6; },
    "urlosamu": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6a1a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("inferno", 2400); ar.luceScena(0x1a0600, { intensita: .9, dur: 2400 });
      for (let k = 0; k < 5; k++) { ar.nGuscio(ALTO(a.clone().lerp(d, k / 4), .4), k % 2 ? 0xff6a1a : 0xffd04a, .8 + k * .25, 500); await ar.attendi(140); }
      EXTRA.vernice(ar, d, 0xff6a1a, 1.4); ar.nFuoco(d.clone().add(V(0, -.2, 0)), { colore: 0xff4a1a, dur: 800, larg: .6 }); NV.finale(ar, d, 0xff6a1a, 1.4); ar.scossa = .9; },
    "aliceperla": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2a4adf"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x020206, { intensita: .95, dur: 2300 });
      const perla = ALTO(a, .9).add(V(.25, 0, .3)); ar.px.luce.emetti(perla, V(0, 0, 0), { col: 0xffffff, I: 3, vita: 1, dim: .5, tipo: "bagliore" }); await ar.attendi(600);
      await ar.nRaggio(perla, d, { colore: 0xe8f0ff, dur: 700, spessore: 1.2 }); EXTRA.vernice(ar, d, 0x2a4adf, 1); NV.finale(ar, d, 0x2a4adf, 1.3); ar.scossa = .8; },
    "bonaparte": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const d = ar.pos(1 - l); ar.schermo("dorato", 2200);
      await ar.salto(l, { h: 1.6, dur: 450, giri: 0, sulBersaglio: false, colore: 0xffffff }); await ar.scatto(l, { k: 1, andata: 160, ritorno: 220, ruota: .3, colore: 0xd8283a });
      EXTRA.raggiOro(ar, d, 0xf2c14e, 1.2); EXTRA.vernice(ar, d, 0xd8283a, .8); NV.finale(ar, d, 0xd8283a, 1.3); ar.scossa = .9; },
    "lollante": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8fa8c8"); const d = ar.pos(1 - l); ar.schermo("gelo", 2300);
      for (let i = 0; i < 16; i++) ar.px.fumo.emetti(V(d.x + casuale(-1.5, 1.5), .2, d.z + casuale(-.6, .6)), V(casuale(-.3, .3), .2, 0), { col: 0xe8eef8, vita: 1.6, dim: .7, tipo: "fumo", cresce: 2, ritardo: i * .03 });
      await ar.attendi(700); await ar.nFulmine(ALTO(d, 3.5), d, { colore: 0xcfe8ff, volte: 1, spessore: .9, rami: 2 }); NV.finale(ar, d, 0x8fa8c8, 1.2); NV.stordito(ar, d); ar.scossa = .7; },
    "seneberta": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2a4adf"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("rosso", 2200);
      for (const [k, c] of [0x2a4adf, 0xffffff, 0xd8283a].entries()) ar.nRaggio(ALTO(a, .3 + k * .12), d.clone().add(V(0, .3 + k * .12, 0)), { colore: c, dur: 600, spessore: .5 });
      await ar.attendi(650); await NV.raffica(ar, ALTO(a, .5), d, { col: 0xffd27a, n: 5, dim: .14, dur: 140, pausa: 60 }); NV.brucia(ar, d); EXTRA.polvere(ar, d, 0x8a8a8a, 1); NV.finale(ar, d, 0xd8283a, 1.2); ar.scossa = .8; },
    "pipsgothic": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a6a4a"); const d = ar.pos(1 - l); ar.schermo("polvere", 2100);
      await ar.scatto(l, { k: .9, andata: 160, ritorno: 0, ruota: .1, colore: 0x8a6a4a }); for (let k = 0; k < 3; k++) { forma(ar.px, "su", ALTO(d, .2).add(V((k - 1) * .2, 0, .3)), V(0, 1.5, 0), { col: 0xc8ccd2, I: 1.8, vita: .5, dim: .4 }); }
      ar.fermo(80); EXTRA.foglie(ar, d, 0xd8a84a, 1.2); NV.finale(ar, d, 0x8a6a4a, 1.2); ar.scossa = .8; },
    "auroraermellino": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a1a2a"); ar.schermo("dorato", 1800); ar.luceScena(0x3a1a10, { intensita: .6, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 2, 0)), "🖌", "#ffffff", { n: 1, dim: .8 }); await ar.orbita(1 - l, { colore: 0xf4f0e8, testo: "🦦", n: 4, dur: 800, raggio: 1 });
      ar.esplosione(d, 0x8a1a2a, 55, { velocita: 2.8 }); ar.simboli(d, "⚡", "#ffd27a", { n: 1, dim: .45 }); ar.scossa = .45; },
    "giuvvsage": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff4fd8"); ar.schermo("disco", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      const cc = [0xff4fd8, 0xffd90f, 0x4fc3ff, 0x3adc7a, 0xff7a2a, 0x9b4dff];
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .2, 1.2, 0)), d.clone().add(V((k - 2.5) * .1, .3, 0)), { colore: cc[k], simbolo: "😁", dim: .45, arco: .4, dur: 280 }); ar.simboli(d, "POP", "#" + cc[k].toString(16).padStart(6, "0"), { n: 1, dim: .35 }); await ar.attendi(90); }
      await ar.attendi(220); ar.esplosione(d, 0xff4fd8, 50, { velocita: 2.8 }); ar.esplosione(d, 0xffd90f, 25, { velocita: 2.2 }); ar.scossa = .45; },
    "vikith": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a1a2a"); ar.schermo("buio", 1800); ar.luceScena(0x2a0a0a, { intensita: .8, dur: 1800 }); const d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 1.9, 0)), "🗡", "#ffffff", { n: 1, dim: .8 }); await ar.teletrasporto(l, { colore: 0x8a1a2a, dietro: true });
      ar.fendente(d, { colore: 0xffffff, scala: 1.5 }); ar.schermo("rosso", 300); ar.esplosione(d, 0x8a1a2a, 60, { velocita: 2.9 }); ar.scossa = .55; },
    "mortesimons": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a5a4a"); ar.schermo("bn", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.6, 0)), "✉", "#f4f0e8", { n: 1, dim: .6 }); await ar.proiettile(a.clone().add(V(0, 1.2, 0)), d, { colore: 0xf4f0e8, simbolo: "✉", dim: .6, arco: .5, dur: 500, ruota: 2 });
      ar.esplosione(d, 0x6a5a4a, 55, { velocita: 2.8 }); ar.simboli(d, "⬇", "#d8c8a8", { n: 2, dim: .4 }); ar.scossa = .45; },
    "diegazzo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a6a4a"); ar.schermo("polvere", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.simboli(a.clone().add(V((k - 2) * .15, 1.3 + k * .15, 0)), "○", "#d8d0c8", { n: 1, dim: .3 + k * .08, su: 1.5 }); await ar.attendi(100); }
      await ar.getto(a.clone().add(V(0, 1.1, 0)), d, { colore: 0xb8b0a8, dur: 600, densita: 9, apertura: .6 }); ar.esplosione(d, 0x8a7a6a, 50, { velocita: 2.6 }); ar.scossa = .4; },
    "dinoludovico": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a8a4a"); ar.schermo("terremoto", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 2.4, 0)), "☄", "#ff8a3a", { n: 1, dim: 1 }); await ar.salto(l, { h: 1.4, dur: 650, giri: 0, colore: 0x6a8a4a });
      ar.ondaTerra(d, 0x6a8a4a, 10); ar.esplosione(d, 0x6a8a4a, 60, { velocita: 3 }); ar.esplosione(d, 0xff8a3a, 25, { velocita: 2.4 }); ar.scossa = .7; },
    "damaalessiott": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4a7a8a"); ar.schermo("mare", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .15, .5, 0)), d.clone().add(V((k - 2.5) * .1, .3, 0)), { colore: 0x8ad8ff, simbolo: k % 2 ? "🌸" : "≈", dim: .4, arco: .2, dur: 300 }); await ar.attendi(90); }
      await ar.attendi(220); ar.esplosione(d, 0x4a7a8a, 50, { velocita: 2.7 }); ar.scossa = .4; },
    "pecorella": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8843a"); ar.schermo("terremoto", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.7, 0)), "👨‍👩‍👦‍👦", "#ffffff", { n: 1, dim: .8 }); await ar.salto(l, { h: 1.5, dur: 600, giri: 0, colore: 0xc8843a });
      ar.ondaTerra(d, 0xc8843a, 10); ar.esplosione(d, 0xc8843a, 55, { velocita: 2.8 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .65; },
    "capbarbaludo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2f8fa8"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("mare", 2400);
      for (let k = 0; k < 4; k++) { const da = a.clone().add(V((k - 1.5) * .6, .4, .3)); ar.nEsplosione(da, 0xffb35a, .35, { fermo: false }); ar.proiettile(da, d.clone().add(V((k - 1.5) * .3, 0, 0)), { colore: 0x2a2a2a, dim: .35, arco: 1.4, dur: 600 }); await ar.attendi(180); }
      await ar.attendi(450); EXTRA.mare(ar, d, 0x2f8fa8, 1.5); NV.finale(ar, d, 0xff7a1a, 1.5); ar.scossa = .9; },
    "giulisirena": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2f8fa8"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("mare", 2500); ar.luceScena(0x020a0e, { intensita: .85, dur: 2500 });
      for (let k = 0; k < 4; k++) { ar.nOnda(V(a.x + (d.x - a.x) * k / 4, .05, a.z + (d.z - a.z) * k / 4), 0x4fb8ff, 1.2 + k * .2, 600); ar.simboli(ALTO(a, .8), "♪", "#9ad8ff", { n: 1, dim: .35, verso: d }); await ar.attendi(180); }
      NV.elica(ar, d, { colori: [0x4fb8ff, 0xffffff], fo: "goccia", n: 80, raggio: 1.2, dur: 1, dim: .1 }); await ar.nFulmine(ALTO(d, 4), d, { colore: 0x9ad8ff, volte: 1, spessore: 1, rami: 2 });
      EXTRA.mare(ar, d, 0x4fb8ff, 1.4); NV.finale(ar, d, 0x2f8fa8, 1.3); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .8; },
    "cannonessia": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a2a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("mare", 2200);
      for (let k = 0; k < 6; k++) { const da = a.clone().add(V((k - 2.5) * .35, .3, .3)); ar.nEsplosione(da, 0xffb35a, .3, { fermo: false }); ar.proiettile(da, d.clone().add(V((k - 2.5) * .2, 0, 0)), { colore: 0x1a1a1a, dim: .3, arco: 1.2, dur: 500 }); await ar.attendi(100); }
      await ar.attendi(400); EXTRA.mare(ar, d, 0x2f8fa8, 1.3); NV.finale(ar, d, 0xff7a1a, 1.5); ar.scossa = 1; },
    "vikysciabola": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8ccd2"); const d = ar.pos(1 - l); ar.schermo("tagli", 2100);
      await ar.salto(l, { h: 1.4, dur: 420, giri: 1, sulBersaglio: true, colore: 0xc8ccd2 }); for (let k = 0; k < 6; k++) { ar.fendente(ALTO(d, .3), { colore: 0xffffff, scala: 1.2, rot: k * 1.05, dur: 200 }); ar.fermo(30); await ar.attendi(80); }
      EXTRA.mare(ar, d, 0x4fb8ff, .7); NV.finale(ar, d, 0xc8ccd2, 1.2); ar.scossa = .8; },
    "ritimone": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a2a"); const d = ar.pos(1 - l); ar.schermo("mare", 2200);
      forma(ar.px, "runa", ALTO(ar.pos(l), .4), V(0, 0, 0), { col: 0xc8883a, vita: 1, dim: 1 }); NV.elica(ar, d, { colori: [0x4fb8ff, 0xffffff], fo: "goccia", n: 70, dur: 1, dim: .1 });
      await ar.nFulmine(ALTO(d, 4), d, { colore: 0x9ad8ff, volte: 1, spessore: 1, rami: 2 }); EXTRA.mare(ar, d, 0x4fb8ff, 1.2); NV.finale(ar, d, 0x8a5a2a, 1.2); NV.stordito(ar, d); ar.scossa = .8; },
    "aurorum": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8883a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("inferno", 2200);
      await ar.proiettile(ALTO(a, .7), ALTO(d, .3), { colore: 0xc8883a, simbolo: "🍾", dim: .45, arco: 1, dur: 520, ruota: .3 });
      ar.nEsplosione(d, 0xff7a1a, 1.4); NV.brucia(ar, d); EXTRA.mare(ar, d, 0xc8883a, .6); await ar.attendi(300); NV.finale(ar, d, 0xff7a1a, 1.2); ar.scossa = 1; },
    "tiziancora": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a6e78"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("mare", 2200);
      await ar.proiettile(ALTO(a, 1.2), ALTO(d, .2), { colore: 0x6a6e78, simbolo: "⚓", dim: .7, arco: 1.4, dur: 600, ruota: .2 }); ar.fermo(140);
      ar.nOnda(V(d.x, .04, d.z), 0x4fb8ff, 3, 800); EXTRA.mare(ar, d, 0x4fb8ff, 1.4); NV.finale(ar, d, 0x6a6e78, 1.4); ar.scossa = 1; },
    "senebottino": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); ar.schermo("soldi", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.teletrasporto(l, { colore: 0xf2c14e }); for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .95, andata: 55, ritorno: 45, ruota: k % 2 ? 1 : -1, colore: 0xf2c14e }); ar.esplosione(d, 0xf2c14e, 12, { velocita: 1.5 }); }
      ar.simboli(d, "💰", "#f2c14e", { n: 6, dim: .35, verso: a, durata: 700 }); ar.simboli(d, "💎", "#9fe8ff", { n: 3, dim: .3, verso: a, durata: 700 }); ar.esplosione(d, 0xf2c14e, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "pipagallo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3fd84a"); ar.schermo("festa", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.7, 0)), "🦜", "#ffffff", { n: 1, dim: .8 });
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .15, 1.3, 0)), d.clone().add(V((k - 2.5) * .12, .5, 0)), { colore: [0x3fd84a, 0xff4a4a, 0x4a8aff, 0xffe14a][k % 4], simbolo: "🦜", dim: .45, arco: .7, dur: 300 }); ar.esplosione(d, [0x3fd84a, 0xff4a4a, 0x4a8aff, 0xffe14a][k % 4], 8, { velocita: 1.5 }); await ar.attendi(100); }
      ar.simboli(d, "🪶", "#ffffff", { n: 8, dim: .3 }); ar.esplosione(d, 0x3fd84a, 40, { velocita: 2.6 }); ar.scossa = .45; },
    "alicorsara": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a1a2a"); ar.schermo("notte", 1900); ar.luceScena(0x0a0a1a, { intensita: .85, dur: 1900 }); const d = ar.pos(1 - l);
      await ar.teletrasporto(l, { colore: 0x2a2a3a }); ar.simboli(d.clone().add(V(0, 1.6, 0)), "🗡", "#ffffff", { n: 1, dim: .8 }); await ar.attendi(250);
      ar.fendente(d.clone().add(V(0, .7, 0)), { colore: 0xff4a5a, rot: .8, scala: 1.8 }); ar.lampo(0xff4a5a, 6, d); ar.esplosione(d, 0x8a1a2a, 60, { velocita: 3 }); ar.simboli(d, "✖", "#ff4a5a", { n: 3, dim: .4 }); ar.scossa = .6; },
    "diegobussola": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c89a5a"); ar.schermo("mira", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.7, 0)), "🧭", "#ffffff", { n: 1, dim: .8 }); await ar.attendi(300); ar.simboli(d.clone().add(V(0, 1.4, 0)), "✕", "#ff3a3a", { n: 1, dim: 1.2 }); await ar.attendi(400);
      await ar.proiettile(a.clone().add(V(0, 2.5, 0)), d, { colore: 0x8a5a2b, simbolo: "📦", dim: .8, arco: .8, dur: 450, ruota: 2 }); ar.esplosione(d, 0xf2c14e, 50, { velocita: 2.8 }); ar.simboli(d, "🪙", "#f2c14e", { n: 6, dim: .3 }); ar.scossa = .5; },
    "samozzo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8a87a"); ar.schermo("mare", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.salto(l, { h: 2, dur: 500, giri: 1, colore: 0xc8a87a }); ar.simboli(d.clone().add(V(0, 2, 0)), "🪣", "#ffffff", { n: 1, dim: .8 }); await ar.attendi(250);
      ar.pioggia(d, { colore: 0x4fd8e8, n: 24, dur: 700, larg: 1 }); await ar.attendi(400); ar.esplosione(d, 0x4fd8e8, 45, { velocita: 2.4 }); ar.simboli(d, "💦", "#4fd8e8", { n: 4, dim: .35 }); ar.scossa = .4; },
    "maurigamba": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a2b"); ar.schermo("terremoto", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(-.8, .3, 0)), "🦈", "#ffffff", { n: 1, dim: .7 }); await ar.salto(l, { h: 1.6, dur: 550, giri: 1, colore: 0x8a5a2b });
      ar.simboli(d, "CRACK!", "#ffe08a", { n: 1, dim: .6 }); ar.ondaTerra(d, 0x8a5a2b, 9); ar.esplosione(d, 0xc89a5a, 55, { velocita: 2.8 }); ar.scossa = .6; },
    "simonfantasma": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8adfa8"); ar.schermo("notte", 1900); ar.luceScena(0x0a2a1a, { intensita: .8, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.8, 0)), "👻", "#ffffff", { n: 1, dim: .9 }); await ar.cloni(l, { n: 3, colore: 0x8adfa8, dur: 500 });
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .2, 1.2, 0)), d.clone().add(V((k - 2.5) * .1, .5, 0)), { colore: 0x8adfa8, simbolo: "👻", dim: .4, arco: .5, dur: 300 }); await ar.attendi(90); }
      ar.esplosione(d, 0x8adfa8, 45, { velocita: 2.6 }); ar.simboli(d, "⛓", "#a8b8a8", { n: 3, dim: .4 }); ar.scossa = .45; },
    "lollocambusa": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8b890"); ar.schermo("calore", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.proiettile(a.clone().add(V(0, 1.4, 0)), d.clone().add(V(0, .6, 0)), { colore: 0x5a5a5a, simbolo: "🍲", dim: .9, arco: .7, dur: 450, ruota: 3 });
      ar.simboli(d, "BONG!", "#ffe08a", { n: 1, dim: .6 }); ar.ondaTerra(d, 0xd8b890, 8); ar.esplosione(d, 0xd8b890, 50, { velocita: 2.7 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .55; },
    "pipsmammone": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6f8f3a"); const d = ar.pos(1 - l); ar.schermo("buio", 2400); ar.luceScena(0x020202, { intensita: .95, dur: 2400 });
      const P = ar.px; for (let i = 0; i < 20; i++) P.fumo.emetti(d.clone().add(V(casuale(-1.4, 1.4), casuale(1.2, 2.8), -.6)), V(0, .2, 0), { col: 0x050505, vita: 1.8, dim: casuale(.8, 1.3), tipo: "fumo", cresce: 1.4, ritardo: i * .02 });
      for (const x of [-.4, .4]) P.luce.emetti(d.clone().add(V(x, 2.2, -.4)), V(0, 0, 0), { col: 0xffd04a, I: 3, vita: 1.4, dim: .35, tipo: "bagliore", ritardo: .4 });
      await ar.attendi(900); for (const r of [.5, 2.6, 1.6]) { ar.fendente(ALTO(d, .3), { colore: 0xff2e2e, scala: 1.8, rot: r }); await ar.attendi(160); }
      EXTRA.notte(ar, d, 0x6f8f3a, 1.3); NV.finale(ar, d, 0x6f8f3a, 1.3); ar.scossa = .8; },
    "janaviky": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6f8f3a"); const d = ar.pos(1 - l); ar.schermo("luna", 2400); ar.luceScena(0x040802, { intensita: .9, dur: 2400 });
      const P = ar.px; for (let i = 0; i < 6; i++) { const an = i / 6 * Math.PI * 2; P.luce.emetti(V(d.x + Math.cos(an) * 1.3, .2, d.z + Math.sin(an) * .9), V(0, 1.2, 0), { col: 0x9aff3a, I: 2.6, vita: 1.2, dim: .2, tipo: "fiamma", ritardo: i * .08 }); }
      EXTRA.foglie(ar, d, 0x6f8f3a, 1.5); NV.elica(ar, d, { col: 0x9aff3a, n: 60, dur: 1 }); await ar.attendi(300); EXTRA.notte(ar, d, 0x6f8f3a, 1); NV.finale(ar, d, 0x6f8f3a, 1.2); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .7; },
    "befane": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x060410, { intensita: .8, dur: 2300 });
      await ar.salto(l, { h: 2.2, dur: 700, giri: 0, sulBersaglio: false, colore: 0xd8283a });
      for (let k = 0; k < 8; k++) { ar.proiettile(ALTO(a, 1.6), d.clone().add(V(casuale(-.4, .4), casuale(0, .5), 0)), { colore: scelta([0x1a1a1a, 0xd8283a, 0xf2c14e]), dim: .25, arco: .9, dur: 380 }); await ar.attendi(80); }
      await ar.attendi(350); EXTRA.neve(ar, d, 0xffffff, 1); NV.finale(ar, d, 0xd8283a, 1.3); ar.scossa = .8; },
    "ludorco": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6f8f3a"); const d = ar.pos(1 - l); ar.schermo("terremoto", 2200);
      await ar.crescita(l, { scala: 1.8, dur: 650, colore: 0x6f8f3a }); await ar.salto(l, { h: 2, dur: 550, giri: 0, sulBersaglio: true, colore: 0x6f8f3a });
      EXTRA.foglie(ar, d, 0x6f8f3a, 1.3); EXTRA.cubi(ar, d, 0x8a6a4a, 1); NV.finale(ar, d, 0x6f8f3a, 1.4); ar.scossa = 1; },
    "bellambrita": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x0e0a04, { intensita: .7, dur: 2100 });
      ar._nColonna(a, 0xffd04a, { alt: 3, larg: .6, dur: 900 }); for (let i = 0; i < 12; i++) forma(ar.px, "stella", ALTO(a, 1), d.clone().sub(a).multiplyScalar(1.6).add(sfera(.8)), { col: 0xffe08a, I: 2, vita: .7, dim: .2, ritardo: i * .04 });
      await ar.attendi(900); NV.finale(ar, d, 0xffd04a, 1.1); NV.stordito(ar, d); ar.scossa = .6; },
    "aurofatua": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fc3ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("buio", 2200); ar.luceScena(0x02040a, { intensita: .9, dur: 2200 });
      for (let k = 0; k < 5; k++) { ar.proiettile(ALTO(a, .6).add(sfera(.4)), d.clone().add(V(casuale(-.4, .4), casuale(0, .5), 0)), { colore: 0x4fc3ff, dim: .4, arco: casuale(.3, 1), dur: 600 }); await ar.attendi(130); }
      await ar.attendi(450); ar.nFuoco(d.clone().add(V(0, -.2, 0)), { colore: 0x4fc3ff, dur: 800, larg: .5 }); NV.finale(ar, d, 0x4fc3ff, 1.2); ar.scossa = .7; },
    "colalice": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2f8fa8"); const d = ar.pos(1 - l); ar.schermo("mare", 2200);
      ar._nColonna(d, 0x4fb8ff, { alt: 4, larg: .9, dur: 1200 }); NV.elica(ar, d, { colori: [0x4fb8ff, 0xffffff], fo: "bolla", n: 50, dur: 1, dim: .12 });
      await ar.attendi(800); EXTRA.mare(ar, d, 0x2f8fa8, 1.4); NV.finale(ar, d, 0x2f8fa8, 1.3); ar.scossa = .8; },
    "monaciellollo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a6a4a"); ar.schermo("soldi", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.teletrasporto(l, { colore: 0x6a4a2a }); ar.simboli(d.clone().add(V(0, 1.5, 0)), "🙏", "#ffffff", { n: 1, dim: .6 }); await ar.attendi(250);
      for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .95, andata: 50, ritorno: 40, ruota: k % 2 ? 1 : -1, colore: 0x6a4a2a }); ar.esplosione(d, 0xf2c14e, 10, { velocita: 1.4 }); }
      ar.simboli(d, "🪙", "#f2c14e", { n: 8, dim: .3, verso: a, durata: 700 }); ar.esplosione(d, 0xf2c14e, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "tizzamurello": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#a8784a"); ar.schermo("ubriaco", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      const og = ["🪑", "🔑", "🍽", "🖼", "🧦", "🥄"];
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((Math.random() - .5) * 1.4, 1.5 + Math.random() * .6, 0)), d.clone().add(V((k - 2.5) * .12, .5, 0)), { colore: 0xa8784a, simbolo: og[k], dim: .45, arco: .7, dur: 320, ruota: 6 }); ar.esplosione(d, 0xa8784a, 8, { velocita: 1.4 }); await ar.attendi(110); }
      ar.esplosione(d, 0xc8a87a, 40, { velocita: 2.5 }); ar.simboli(d, "😜", "#ffffff", { n: 2, dim: .4 }); ar.scossa = .45; },
    "samannaro": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a5a4a"); ar.schermo("luna", 2000); ar.luceScena(0x0a0a20, { intensita: .85, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 2.2, 0)), "🌕", "#ffffff", { n: 1, dim: 1 }); ar.simboli(a.clone().add(V(0, 1.6, 0)), "AUUUUU!", "#c8d0ff", { n: 1, dim: .6 }); ar.ondaTerra(a, 0x8a9aff, 6); await ar.attendi(500);
      await ar.scatto(l, { k: 1, andata: 90, ritorno: 120, ruota: .5, colore: 0x6a5a4a }); for (const r of [.5, 1.3, 2.1]) ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xff4a5a, rot: r, scala: 1.5 });
      ar.esplosione(d, 0x8a1a2a, 60, { velocita: 3 }); ar.simboli(d, "✖", "#ff4a5a", { n: 3, dim: .4 }); ar.scossa = .6; },
    "giulibilla": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b06aff"); ar.schermo("incanto", 1900); ar.luceScena(0x1a0a2a, { intensita: .7, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.8, 0)), "🔮", "#ffffff", { n: 1, dim: .9 }); ar.simboli(d.clone().add(V(0, 1.6, 0)), "👁", "#ffffff", { n: 1, dim: .9 }); await ar.attendi(450);
      await ar.raggio(a.clone().add(V(0, 1.3, 0)), d, { colore: 0xd8a8ff, spessore: .14, dur: 400 }); ar.esplosione(d, 0xb06aff, 55, { velocita: 2.8 }); ar.simboli(d, "⬇", "#b06aff", { n: 3, dim: .4 }); ar.scossa = .5; },
    "scazzadiego": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e8443a"); ar.schermo("notte", 1700); const d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { await ar.salto(l, { h: 1.2 + k * .4, dur: 330, giri: 1, colore: 0xe8443a }); ar.simboli(d, "HIHI", "#ffe08a", { n: 1, dim: .35 }); }
      await ar.scatto(l, { k: 1, andata: 90, ritorno: 120, ruota: 1, colore: 0xe8443a }); ar.esplosione(d, 0xe8443a, 45, { velocita: 2.5 }); ar.scossa = .4; },
    "mauribau": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a4a2a"); ar.schermo("buio", 1800); ar.luceScena(0x050505, { intensita: .9, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(-.25, 1.6, 0)), "●", "#ffe14a", { n: 1, dim: .45 }); ar.simboli(d.clone().add(V(.25, 1.6, 0)), "●", "#ffe14a", { n: 1, dim: .45 }); await ar.attendi(500);
      ar.simboli(d.clone().add(V(0, 1.3, 0)), "BAAAU!", "#ffe14a", { n: 1, dim: .8 }); ar.schermo("bianco", 160); await ar.scatto(l, { k: 1, andata: 110, ritorno: 150, ruota: .4, colore: 0x3a2a1a });
      ar.ondaTerra(d, 0x3a2a1a, 8); ar.esplosione(d, 0x6a4a2a, 50, { velocita: 2.7 }); ar.scossa = .6; },
    "morgalessia": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9fe8ff"); ar.schermo("specchio", 1900); ar.luceScena(0x0a2a3a, { intensita: .6, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) ar.simboli(d.clone().add(V((k - 2) * .5, 2.2 + (k % 2) * .3, 0)), "🏰", "#bfe6f5", { n: 1, dim: .5 }); await ar.attendi(400);
      for (let k = 0; k < 6; k++) { ar.raggio(a.clone().add(V((k - 2.5) * .15, 1.2, 0)), d.clone().add(V((k - 2.5) * .1, .5, 0)), { colore: 0x9fe8ff, spessore: .05, dur: 200 }); ar.esplosione(d, 0x9fe8ff, 8, { velocita: 1.4 }); await ar.attendi(110); }
      ar.esplosione(d, 0x9fe8ff, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "simanguana": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fd8e8"); ar.schermo("mare", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.7, 0)), "⛰", "#ffffff", { n: 1, dim: .8 }); ar.pioggia(d, { colore: 0x4fd8e8, n: 30, dur: 900, larg: 1.2 }); await ar.attendi(400);
      ar.colonna(d, 0x4fd8e8, { alt: 3, larg: 1 }); ar.ondaTerra(d, 0x4fd8e8, 8); ar.esplosione(d, 0x9fe8ff, 50, { velocita: 2.7 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .5; },
    "lollucido": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b8a8ff"); const d = ar.pos(1 - l); ar.schermo("incanto", 2500);
      const torna = await ar.zoom(1 - l, { quanto: .3, dur: 400 }); EXTRA.sogno(ar, d, 0xb8a8ff, 1.5); NV.elica(ar, d, { colori: [0xb8a8ff, 0xffffff], fo: "stella", n: 50, dur: 1, dim: .12 });
      await ar.salto(1 - l, { h: 1.6, dur: 900, giri: 1, colore: 0xb8a8ff }); await torna(); NV.finale(ar, d, 0xb8a8ff, 1.2); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .7; },
    "tizincubo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#5c6bc0"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("buio", 2600); ar.luceScena(0x020208, { intensita: .95, dur: 2600 });
      await ar.crescita(l, { scala: 1.7, dur: 700, colore: 0x1a1a3a }); EXTRA.notte(ar, a, 0x5c6bc0, 1.5);
      for (let k = 0; k < 3; k++) { ar.nFulmine(ALTO(a, 1.2), d, { colore: 0x6a5aff, volte: 1, spessore: 1, rami: 3 }); await ar.attendi(220); }
      NV.risucchio(ar, d, { col: 0xff2e46, n: 50, r: 1.6, dur: .5 }); await ar.attendi(500); EXTRA.sogno(ar, d, 0x5c6bc0, 1); NV.finale(ar, d, 0x6a5aff, 1.4); ar.scossa = .9; },
    "maurivolo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a9aff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("spazio", 2400); ar.luceScena(0x02040e, { intensita: .9, dur: 2400 });
      await ar.salto(l, { h: 2.5, dur: 600, giri: 1, sulBersaglio: false, colore: 0x8a9aff });
      for (let k = 0; k < 5; k++) { ar.proiettile(d.clone().add(V(-2 + casuale(-.5, .5), 4, -1)), d.clone().add(V(casuale(-.4, .4), 0, 0)), { colore: scelta([0x8a9aff, 0xffffff, 0xfff0b0]), dim: .5, arco: 0, dur: 450 }); await ar.attendi(130); }
      await ar.attendi(350); EXTRA.sogno(ar, d, 0x8a9aff, 1.2); NV.finale(ar, d, 0x8a9aff, 1.4); ar.scossa = .9; },
    "ludosveglia": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); const d = ar.pos(1 - l); ar.schermo("allarme", 2100);
      ar.simboli(ALTO(d, 1.2), "⏰", "#ffd04a", { n: 1, dim: .6 }); for (let k = 0; k < 6; k++) { ar.nGuscio(ALTO(d, .5), 0xffd04a, .8 + k * .25, 300); ar.scossa = .3; await ar.attendi(120); }
      EXTRA.sogno(ar, d, 0xffd04a, 1); NV.finale(ar, d, 0xffd04a, 1.2); ar.scossa = .8; },
    "cuscinrita": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8fc8"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("fiori", 2100);
      for (let k = 0; k < 5; k++) { ar.proiettile(ALTO(a, .5), d.clone().add(V(casuale(-.3, .3), casuale(0, .4), 0)), { colore: scelta([0xffffff, 0xff8fc8, 0x9ad8ff]), dim: .5, arco: .8, dur: 380 }); await ar.attendi(110); }
      await ar.attendi(350); for (let i = 0; i < 30; i++) forma(ar.px, "petalo", ALTO(d, .4), sfera(casuale(1, 2.5)).add(V(0, 1, 0)), { col: 0xffffff, vita: 1.4, dim: .1, g: .8, att: 1.2 });
      NV.finale(ar, d, 0xff8fc8, 1.1); NV.stordito(ar, d); ar.scossa = .6; },
    "senefebbre": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff5a1a"); const d = ar.pos(1 - l); ar.schermo("calore", 2300);
      const torna = await ar.zoom(1 - l, { quanto: .25, dur: 400 }); NV.elica(ar, d, { colori: [0xff5a1a, 0xffd04a], n: 70, dur: .9 }); await ar.attendi(500); await torna();
      NV.brucia(ar, d); NV.finale(ar, d, 0xff5a1a, 1.2); ar.scossa = .8; },
    "pipsonnambulo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b8a8ff"); const d = ar.pos(1 - l); ar.schermo("luna", 2200);
      ar.simboli(ALTO(ar.pos(l), 1), "💤", "#ffffff", { n: 3, dim: .4 }); await ar.scatto(l, { k: 1, andata: 700, ritorno: 400, ruota: 0, colore: 0xb8a8ff });
      EXTRA.sogno(ar, d, 0xb8a8ff, 1.2); NV.finale(ar, d, 0xb8a8ff, 1.2); ar.scossa = .7; },
    "dentalice": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd8f0"); ar.schermo("incanto", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.teletrasporto(l, { colore: 0xffd8f0 }); for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .95, andata: 50, ritorno: 40, ruota: k % 2 ? 1 : -1, colore: 0xffd8f0 }); ar.esplosione(d, 0xffd8f0, 10, { velocita: 1.4 }); }
      ar.simboli(d, "🦷", "#ffffff", { n: 5, dim: .3, verso: a, durata: 700 }); ar.simboli(d, "🪙", "#f2c14e", { n: 4, dim: .3, verso: a, durata: 700 }); ar.esplosione(d, 0xffd8f0, 45, { velocita: 2.5 }); ar.scossa = .45; },
    "aurassurda": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffb8f0"); ar.schermo("festa", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      const og = ["🐟", "🚂", "🎩", "🦒", "☂", "🍉"];
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((Math.random() - .5) * 1.4, 1.6 + Math.random() * .6, 0)), d.clone().add(V((k - 2.5) * .12, .5, 0)), { colore: 0xffb8f0, simbolo: og[k], dim: .5, arco: .8, dur: 340, ruota: 4 }); ar.esplosione(d, [0x4ad8ff, 0xffb8f0, 0xffe14a][k % 3], 8, { velocita: 1.4 }); await ar.attendi(110); }
      ar.esplosione(d, 0xffb8f0, 40, { velocita: 2.5 }); ar.scossa = .45; },
    "diegombra": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4a4a8a"); ar.schermo("buio", 1900); ar.luceScena(0x05050f, { intensita: .9, dur: 1900 }); const d = ar.pos(1 - l);
      await ar.cloni(l, { n: 3, colore: 0x1a1a2a, dur: 500 }); await ar.teletrasporto(l, { colore: 0x1a1a2a }); ar.simboli(d.clone().add(V(0, 1.6, 0)), "PRESO!", "#ff4a5a", { n: 1, dim: .6 });
      ar.fendente(d.clone().add(V(0, .7, 0)), { colore: 0x8a7aff, rot: .8, scala: 1.8 }); ar.lampo(0x8a7aff, 6, d); ar.esplosione(d, 0x2a2a4a, 60, { velocita: 3 }); ar.simboli(d, "✖", "#ff4a5a", { n: 3, dim: .4 }); ar.scossa = .6; },
    "giulabirinto": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#a85a34"); ar.schermo("specchio", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.simboli(d.clone().add(V((k - 2.5) * .35, 1.2 + (k % 2) * .4, 0)), "🚪", "#ffffff", { n: 1, dim: .5 }); await ar.attendi(90); }
      await ar.vortice(1 - l, { giri: 3, dur: 700, colore: 0xa85a34 }); ar.simboli(d.clone().add(V(0, 1.5, 0)), "NESSUNA USCITA", "#ffe08a", { n: 1, dim: .45 });
      ar.esplosione(d, 0xa85a34, 50, { velocita: 2.7 }); ar.simboli(d, "⬇", "#b06aff", { n: 3, dim: .4 }); ar.scossa = .5; },
    "vikyvuoto": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b8a8ff"); ar.schermo("spazio", 1800); const d = ar.pos(1 - l);
      await ar.salto(l, { h: 2.6, dur: 700, giri: 2, colore: 0xb8a8ff }); ar.simboli(d.clone().add(V(0, 2.5, 0)), "⬇", "#ffffff", { n: 3, dim: .5, verso: d, durata: 400 }); await ar.attendi(350);
      ar.ondaTerra(d, 0xb8a8ff, 8); ar.esplosione(d, 0xb8a8ff, 45, { velocita: 2.5 }); ar.scossa = .45; },
    "esamuele": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d02a2a"); ar.schermo("rosso", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.proiettile(a.clone().add(V((k - 2) * .2, 1.4, 0)), d.clone().add(V((k - 2) * .1, .5, 0)), { colore: 0x8a4a2a, simbolo: "📚", dim: .5, arco: .6, dur: 300, ruota: 4 }); await ar.attendi(90); }
      await ar.attendi(200); ar.simboli(d.clone().add(V(0, 1.6, 0)), "2", "#ff2a2a", { n: 1, dim: 1.2 }); ar.simboli(d.clone().add(V(0, 1.1, 0)), "BOCCIATO!", "#ff2a2a", { n: 1, dim: .5 });
      ar.ondaTerra(d, 0xd02a2a, 8); ar.esplosione(d, 0xf4f0e4, 50, { velocita: 2.7 }); ar.scossa = .55; },
    "dejalessia": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b06aff"); ar.schermo("specchio", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.8, 0)), "DÉJÀ VU", "#d8b8ff", { n: 1, dim: .5 }); await ar.cloni(l, { n: 4, colore: 0xb06aff, dur: 450 });
      for (let k = 0; k < 6; k++) { ar.raggio(a.clone().add(V(0, 1.1, 0)), d.clone().add(V(0, .5, 0)), { colore: 0xb06aff, spessore: .06, dur: 160 }); ar.esplosione(d, 0xb06aff, 8, { velocita: 1.4 }); await ar.attendi(120); }
      ar.esplosione(d, 0xd8b8ff, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "simoninna": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8aa8e8"); ar.schermo("luna", 1800); ar.luceScena(0x0a1030, { intensita: .6, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.proiettile(a.clone().add(V(-.5, .8, 0)), d.clone().add(V((k - 2) * .15, .4, 0)), { colore: 0xffffff, simbolo: "🐑", dim: .5, arco: .9, dur: 380 }); ar.simboli(a.clone().add(V(0, 1.6, 0)), String(k + 1), "#ffffff", { n: 1, dim: .4 }); await ar.attendi(150); }
      await ar.attendi(250); ar.simboli(d.clone().add(V(0, 1.5, 0)), "Zzz", "#d8d0ff", { n: 1, dim: .7 }); ar.esplosione(d, 0xffffff, 45, { velocita: 2.5 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .45; },
    "odiego": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8fb8d8"); const d = ar.pos(1 - l); ar.schermo("gelo", 2400); ar.luceScena(0x040a14, { intensita: .85, dur: 2400 });
      const P = ar.px; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; forma(P, "runa", V(d.x + Math.cos(a) * 1.3, .3, d.z + Math.sin(a) * .9), V(-Math.cos(a) * .4, 1.4, -Math.sin(a) * .3), { col: 0x8fd8ff, I: 2.4, vita: 1.3, dim: .32, att: .5, ritardo: i * .06 }); }
      await ar.attendi(900); await ar.nFulmine(ALTO(d, 5), d, { colore: 0xbfe6ff, volte: 3, spessore: 1.5, rami: 4 }); EXTRA.neve(ar, d, 0xcfe8ff, 1.5); NV.finale(ar, d, 0x8fd8ff, 1.4); ar.scossa = .9; },
    "thorsene": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8fb8d8"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("tempesta", 2500); ar.luceScena(0x040608, { intensita: .9, dur: 2500 });
      ar.nFulmine(ALTO(a, 5), a, { colore: 0xbfe6ff, volte: 2, spessore: 1, rami: 3 }); await ar.attendi(400);
      await ar.proiettile(ALTO(a, .8), d, { colore: 0x9aa3ad, simbolo: "🔨", dim: .6, arco: .4, dur: 380, ruota: .5, ritorno: true });
      await ar.nFulmine(ALTO(d, 5), d, { colore: 0xbfe6ff, volte: 2, spessore: 1.8, rami: 4 }); EXTRA.neve(ar, d, 0xcfe8ff, 1); NV.finale(ar, d, 0x8fb8d8, 1.5); ar.scossa = 1; },
    "heimpips": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2300);
      const P = ar.px; for (const [k, c] of ARCOBALENO.entries()) for (let i = 0; i <= 80; i++) { const t = i / 80, p = a.clone().lerp(d, t); p.y += .3 + Math.sin(t * Math.PI) * (1.6 - k * .1);   // il ponte arcobaleno, fatto di punti di luce
        P.luce.emetti(p, V(0, 0, 0), { col: c, I: 1.6, vita: 1.1, dim: .14, tipo: "bagliore", ritardo: t * .35 }); }
      await ar.attendi(300); await ar.scatto(l, { k: 1, andata: 160, ritorno: 260, ruota: .1, colore: 0xffffff }); EXTRA.raggiOro(ar, d, 0xf2c14e, 1.2); NV.finale(ar, d, 0xf2c14e, 1.3); ar.scossa = .8; },
    "valchirita": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#cfe8ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2200);
      NV.elica(ar, a, { colori: [0xffffff, 0xcfe8ff], fo: "petalo", n: 40, dur: .6, dim: .16 }); await ar.salto(l, { h: 2.8, dur: 650, giri: 0, sulBersaglio: true, colore: 0xcfe8ff });
      ar.fendente(ALTO(d, .3), { colore: 0xfff0b0, scala: 1.8 }); EXTRA.neve(ar, d, 0xcfe8ff, 1); NV.finale(ar, d, 0xcfe8ff, 1.3); ar.scossa = .9; },
    "baldovico": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#fff0b0"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2200);
      ar._nColonna(a, 0xfff0b0, { alt: 3.5, larg: .6, dur: 800 }); await ar.attendi(400); await ar.nRaggio(ALTO(a, .5), d, { colore: 0xfff0b0, dur: 700, spessore: 1.4 });
      EXTRA.raggiOro(ar, d, 0xf2c14e, 1); NV.finale(ar, d, 0xfff0b0, 1.2); NV.stordito(ar, d); ar.scossa = .7; },
    "surtalice": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3a1a"); const d = ar.pos(1 - l); ar.schermo("inferno", 2300); ar.luceScena(0x1a0400, { intensita: .9, dur: 2300 });
      await ar.crescita(l, { scala: 1.6, dur: 550, colore: 0xff3a1a }); await ar.salto(l, { h: 2.4, dur: 600, giri: 0, sulBersaglio: true, colore: 0xff3a1a });
      ar.fendente(ALTO(d, .3), { colore: 0xff7a1a, scala: 2, rot: 1.2 }); for (let i = 0; i < 4; i++) ar.nFuoco(d.clone().add(V((i - 1.5) * .6, -.3, 0)), { colore: 0xff4a1a, dur: 800, larg: .3, forza: .8 });
      NV.finale(ar, d, 0xff3a1a, 1.4); ar.scossa = 1; },
    "samuymir": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#cfe8ff"); const d = ar.pos(1 - l); ar.schermo("gelo", 2300);
      await NV.pioggia(ar, d, { fo: "cubo", colori: [0xffffff, 0xcfe8ff, 0x9ad8ff], n: 50, larg: 1.3, alt: 3.5, dur: .9, dim: .2 });
      EXTRA.neve(ar, d, 0xffffff, 1.5); ar.nOnda(V(d.x, .04, d.z), 0xcfe8ff, 3, 800); NV.finale(ar, d, 0xcfe8ff, 1.4); ar.scossa = 1; },
    "lokiessia": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3ad86a"); ar.schermo("verde", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.cloni(l, { n: 4, colore: 0x3ad86a, dur: 500 }); ar.simboli(a.clone().add(V(0, 1.8, 0)), "😏", "#ffffff", { n: 1, dim: .7 });
      for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .95, andata: 50, ritorno: 40, ruota: k % 2 ? 1 : -1, colore: 0x3ad86a }); ar.esplosione(d, 0x3ad86a, 10, { velocita: 1.4 }); }
      ar.simboli(d, "🐍", "#3ad86a", { n: 4, dim: .35 }); ar.simboli(d, "✨", "#ffd04a", { n: 5, dim: .3, verso: a, durata: 700 }); ar.esplosione(d, 0x3ad86a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "vikytosk": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8743a"); ar.schermo("velocita", 1800); const d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { await ar.scatto(l, { k: .97, andata: 45, ritorno: 35, ruota: k % 2 ? 1.2 : -1.2, colore: 0xc8743a }); ar.esplosione(d, 0xc8743a, 8, { velocita: 1.4 }); }
      ar.simboli(d, "🌰", "#ffffff", { n: 6, dim: .3 }); ar.esplosione(d, 0xc8743a, 40, { velocita: 2.5 }); ar.scossa = .45; },
    "aurofenrir": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a9aa8"); ar.schermo("gelo", 2000); ar.luceScena(0x0a1020, { intensita: .85, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.8, 0)), "⛓", "#a8b0b8", { n: 1, dim: .9 }); await ar.attendi(300); ar.simboli(a.clone().add(V(0, 1.8, 0)), "💥", "#ffffff", { n: 1, dim: .9 }); ar.esplosione(a.clone().add(V(0, 1.4, 0)), 0xa8b0b8, 20, { velocita: 2 });
      await ar.scatto(l, { k: 1, andata: 90, ritorno: 120, ruota: .5, colore: 0x8a9aa8 }); for (const r of [.5, 1.3, 2.1]) ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xffd84a, rot: r, scala: 1.6 });
      ar.esplosione(d, 0x8a9aa8, 60, { velocita: 3 }); ar.simboli(d, "✖", "#ff4a5a", { n: 3, dim: .4 }); ar.scossa = .65; },
    "giulinorna": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd27a"); ar.schermo("oro", 1900); ar.luceScena(0x2a1a0a, { intensita: .6, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.linea(a.clone().add(V((k - 2) * .2, 1.2, 0)), d.clone().add(V((k - 2) * .1, .5, 0)), 0xffd27a, { dur: 400, spessore: .03, onde: 3 }); await ar.attendi(90); }
      await ar.attendi(350); ar.simboli(d.clone().add(V(0, 1.5, 0)), "✂", "#ffffff", { n: 1, dim: .8 }); await ar.attendi(250);
      ar.esplosione(d, 0xffd27a, 55, { velocita: 2.8 }); ar.simboli(d, "⬇", "#b06aff", { n: 3, dim: .4 }); ar.scossa = .5; },
    "simunin": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3a3a4a"); ar.schermo("notte", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((Math.random() - .5) * 1.2, 1.8 + Math.random() * .5, 0)), d.clone().add(V((k - 2.5) * .1, .5, 0)), { colore: 0x1a1a1a, simbolo: "🐦", dim: .5, arco: .4, dur: 320 }); await ar.attendi(90); }
      ar.simboli(d, "🪶", "#2a2a2a", { n: 6, dim: .3 }); ar.esplosione(d, 0x3a3a4a, 40, { velocita: 2.5 }); ar.scossa = .4; },
    "lolloberserk": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a1a1a"); ar.schermo("rosso", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.9, 0)), "PER IL VALHALLA!", "#ff6a4a", { n: 1, dim: .5 }); ar.ondaTerra(a, 0x8a1a1a, 5); await ar.attendi(350);
      await ar.scatto(l, { k: 1, andata: 110, ritorno: 150, ruota: .8, colore: 0x8a5a3a }); for (const r of [.4, 1.6]) ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xd8e0e8, rot: r, scala: 1.6 });
      ar.ondaTerra(d, 0x8a1a1a, 8); ar.esplosione(d, 0x8a1a1a, 55, { velocita: 2.8 }); ar.scossa = .6; },
    "tizirune": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4ad8ff"); ar.schermo("gelo", 1900); ar.luceScena(0x0a1a2a, { intensita: .7, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      const rune = ["✶", "✷", "✦", "✸", "✹", "✧"]; for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .2, 1.5, 0)), d.clone().add(V((k - 2.5) * .1, .5, 0)), { colore: 0x4ad8ff, simbolo: rune[k], dim: .5, arco: .5, dur: 300, ruota: 3 }); ar.esplosione(d, 0x4ad8ff, 8, { velocita: 1.4 }); await ar.attendi(110); }
      ar.esplosione(d, 0x4ad8ff, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "mauridunn": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); ar.schermo("oro", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .15, 1.6, 0)), d.clone().add(V((k - 2.5) * .1, .4, 0)), { colore: 0xf2c14e, simbolo: "🍎", dim: .45, arco: .7, dur: 320, ruota: 6 }); await ar.attendi(80); }
      await ar.attendi(200); ar.esplosione(d, 0xf2c14e, 50, { velocita: 2.7 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .5; },
    "giuliboss": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3fa4"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("allarme", 2400);
      await ar.crescita(l, { scala: 1.8, dur: 700, colore: 0xff3fa4 }); for (let k = 0; k < 3; k++) { EXTRA.pixel(ar, a, 0xff3fa4, 1); await ar.attendi(120); }
      await ar.nRaggio(ALTO(a, .2), d, { colore: 0xff3fa4, dur: 900, spessore: 2 }); EXTRA.pixel(ar, d, 0xff3fa4, 1.6); NV.finale(ar, d, 0xff3fa4, 1.5); ar.scossa = 1; },
    "ritaknight": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3fa4"); const d = ar.pos(1 - l); ar.schermo("disco", 2200);
      for (let k = 0; k < 2; k++) await ar.salto(l, { h: 1.2 + k * .6, dur: 350, giri: 0, sulBersaglio: k === 1, colore: 0xff3fa4 });
      ar.fendente(ALTO(d, .3), { colore: 0xffffff, scala: 1.8 }); ar.fermo(100); EXTRA.pixel(ar, d, 0xff3fa4, 1.6); NV.pioggia(ar, d, { fo: "rombo", colori: [0xffd90f], n: 14 }); NV.finale(ar, d, 0xff3fa4, 1.3); ar.scossa = .8; },
    "aurocket": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3fd8ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("spazio", 2300);
      await Promise.all([NV.raffica(ar, ALTO(a, .5).add(V(-.4, 0, 0)), d, { col: 0x3fd8ff, n: 8, dim: .14, dur: 150, pausa: 60 }), NV.raffica(ar, ALTO(a, .5).add(V(.4, 0, 0)), d, { col: 0xff3fa4, n: 8, dim: .14, dur: 150, pausa: 60 })]);
      EXTRA.pixel(ar, d, 0x3fd8ff, 1.4); NV.finale(ar, d, 0x3fd8ff, 1.4); ar.scossa = .8; },
    "pipsfighter": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fa8ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("ki", 2200);
      await ar.nCarica(l, { colore: 0x4fa8ff, dur: 600 }); await ar.proiettile(ALTO(a, .3), ALTO(d, .3), { colore: 0x4fa8ff, dim: .9, arco: 0, dur: 450 });
      EXTRA.pixel(ar, d, 0x4fa8ff, 1); NV.finale(ar, d, 0x4fa8ff, 1.3); ar.scossa = .9; },
    "simonstro": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff5a"); const d = ar.pos(1 - l); ar.schermo("terremoto", 2300);
      await ar.crescita(l, { scala: 2, dur: 700, colore: 0x7dff5a }); await ar.salto(l, { h: 2, dur: 550, giri: 0, sulBersaglio: true, colore: 0x7dff5a });
      EXTRA.pixel(ar, d, 0x7dff5a, 1.5); NV.pioggia(ar, d, { fo: "cubo", colori: [0x6a6e78, 0xffd04a, 0x3fd8ff], n: 30, alt: .2, dim: .14 }); NV.finale(ar, d, 0x7dff5a, 1.4); ar.scossa = 1; },
    "seneturbo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3fa4"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("velocita", 2100);
      EXTRA.gomme(ar, a, 0xff3fa4, 1); await ar.scatto(l, { k: 1, andata: 100, ritorno: 200, ruota: .2, colore: 0xff3fa4 }); EXTRA.pixel(ar, d, 0xff3fa4, 1); EXTRA.gomme(ar, d, 0xff3fa4, 1); NV.finale(ar, d, 0xff3fa4, 1.2); ar.scossa = .8; },
    "aliglitch": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2a4adf"); const d = ar.pos(1 - l); ar.schermo("codice", 2200);
      for (let k = 0; k < 4; k++) { EXTRA.glitch(ar, d, 0x2a4adf, .8); await ar.attendi(120); } ar.luceScena(0x0a2aaf, { intensita: .8, dur: 600 }); await ar.attendi(400); NV.finale(ar, d, 0x2a4adf, 1.2); ar.scossa = .7; },
    "tizinja": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3a3a8a"); ar.schermo("notte", 1900); ar.luceScena(0x0a0a20, { intensita: .85, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) ar.proiettile(a.clone().add(V((k - 1.5) * .3, 1.4, 0)), d.clone().add(V((k - 1.5) * .1, .5, 0)), { colore: 0xd8e0f8, simbolo: "✦", dim: .4, arco: .2, dur: 260, ruota: 8 });
      await ar.attendi(260); await ar.teletrasporto(l, { colore: 0x3a3a6a }); for (const r of [.8, 2.4]) ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xd8e0f8, rot: r, scala: 1.7 });
      ar.esplosione(d, 0xd8e0f8, 55, { velocita: 2.9 }); ar.simboli(d, "✖", "#ff4a5a", { n: 2, dim: .4 }); ar.scossa = .55; },
    "mauricoin": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("oro", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.9, 0)), "JACKPOT!", "#ffd04a", { n: 1, dim: .55 }); ar.pioggia(d, { colore: 0xffd04a, testo: "●", n: 24, dur: 900, larg: 1.4 }); await ar.attendi(600);
      ar.esplosione(d, 0xffd04a, 55, { velocita: 2.8 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .5; },
    "ludocontinue": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4ad8ff"); ar.schermo("notte", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      for (const n of ["3", "2", "1"]) { ar.simboli(d.clone().add(V(0, 1.5, 0)), n, "#4ad8ff", { n: 1, dim: .7 }); await ar.attendi(280); }
      ar.simboli(d.clone().add(V(0, 1.5, 0)), "TEMPO SCADUTO", "#ff4a5a", { n: 1, dim: .45 }); await ar.raggio(a.clone().add(V(0, 1.2, 0)), d, { colore: 0x4ad8ff, spessore: .15, dur: 350 });
      ar.esplosione(d, 0x4ad8ff, 55, { velocita: 2.8 }); ar.simboli(d, "⬇", "#b06aff", { n: 3, dim: .4 }); ar.scossa = .5; },
    "vikyblock": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b06aff"); ar.schermo("spazio", 1900); const d = ar.pos(1 - l); const c = [0xff4a4a, 0xffe14a, 0x4ad86a, 0x4a8aff, 0xb06aff, 0x4ad8ff];
      for (let k = 0; k < 6; k++) { ar.proiettile(d.clone().add(V((k - 2.5) * .25, 3.2, 0)), d.clone().add(V((k - 2.5) * .25, .4, 0)), { colore: c[k], simbolo: "■", dim: .55, arco: 0, dur: 260 }); ar.esplosione(d, c[k], 6, { velocita: 1.2 }); await ar.attendi(100); }
      await ar.attendi(200); ar.simboli(d.clone().add(V(0, 1.3, 0)), "RIGA PERFETTA!", "#ffffff", { n: 1, dim: .45 }); ar.schermo("bianco", 180); ar.esplosione(d, 0xffffff, 50, { velocita: 2.7 }); ar.scossa = .5; },
    "diegoblin": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#5aa83a"); ar.schermo("verde", 1700); const d = ar.pos(1 - l);
      await ar.cloni(l, { n: 4, colore: 0x5aa83a, dur: 450 }); for (let k = 0; k < 6; k++) { await ar.scatto(l, { k: .96, andata: 40, ritorno: 30, ruota: k % 2 ? .8 : -.8, colore: 0x5aa83a }); ar.esplosione(d, 0x5aa83a, 7, { velocita: 1.3 }); }
      ar.esplosione(d, 0x5aa83a, 40, { velocita: 2.5 }); ar.scossa = .4; },
    "samucartuccia": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a8aa8"); ar.schermo("bianco", 300); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { ar.simboli(a.clone().add(V(0, 1.6, 0)), "FFF", "#d8d0c0", { n: 1, dim: .4 }); await ar.attendi(250); }
      ar.simboli(a.clone().add(V(0, 1.9, 0)), "START!", "#3aff9a", { n: 1, dim: .5 }); ar.colonna(a, 0x3aff9a, { alt: 2.4 }); await ar.scatto(l, { k: 1, andata: 120, ritorno: 160, ruota: .3, colore: 0x3aff9a });
      ar.esplosione(d, 0x3aff9a, 45, { velocita: 2.6 }); ar.ondaTerra(d, 0x3aff9a, 6); ar.scossa = .45; },
    "lollover": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff4a6a"); ar.schermo("notte", 1900); ar.luceScena(0x1a0008, { intensita: .9, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.pioggia(d, { colore: 0xff4a6a, testo: "♥", n: 14, dur: 800, larg: 1.2 }); await ar.attendi(500);
      ar.simboli(d.clone().add(V(0, 1.5, 0)), "GAME OVER", "#ff4a6a", { n: 1, dim: .6 }); await ar.attendi(300); ar.schermo("bianco", 160);
      ar.esplosione(d, 0xff4a6a, 50, { velocita: 2.7 }); ar.esplosione(d, 0x1a0008, 20, { velocita: 2 }); ar.scossa = .5; },
    "pausalessia": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6ad8ff"); ar.schermo("gelo", 2000); ar.luceScena(0x0a2a3a, { intensita: .7, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.8, 0)), "❚❚", "#ffffff", { n: 1, dim: .9 }); ar.ondaTerra(a, 0x6ad8ff, 10); await ar.attendi(400);
      for (let k = 0; k < 4; k++) { await ar.scatto(l, { k: .96, andata: 45, ritorno: 35, ruota: k % 2 ? 1 : -1, colore: 0x6ad8ff }); ar.esplosione(d, 0x6ad8ff, 8, { velocita: 1.3 }); }
      ar.simboli(d.clone().add(V(0, 1.4, 0)), "▶", "#ffffff", { n: 1, dim: .8 }); ar.esplosione(d, 0x6ad8ff, 50, { velocita: 2.7 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .5; },
    "colombalice": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e8b04a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x0a0604, { intensita: .9, dur: 2400 });
      ar._nColonna(d, 0xfff0b0, { alt: 4, larg: .8, dur: 1500 }); await ar.attendi(400);
      for (let k = 0; k < 6; k++) { ar.proiettile(ALTO(a, .7), d.clone().add(V(casuale(-.4, .4), casuale(0, .5), 0)), { colore: scelta(ARCOBALENO), dim: .28, arco: .8, dur: 380 }); await ar.attendi(90); }
      await ar.attendi(350); EXTRA.coriandoli(ar, d, 0, 1.6); EXTRA.stelle(ar, d, 0xffd04a, 1); NV.finale(ar, d, 0xe8b04a, 1.3); ar.scossa = .7; },
    "ludecchino": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2f9a4a"); const d = ar.pos(1 - l); ar.schermo("fiori", 2300);
      for (let k = 0; k < 3; k++) { await ar.salto(l, { h: 1.3, dur: 380, giri: 1, sulBersaglio: k === 2, colore: 0x2f9a4a }); EXTRA.coriandoli(ar, ar._u(l).gruppo.position.clone(), 0, .6); }
      ar.fendente(ALTO(d, .3), { colore: 0xffd04a, scala: 1.5 }); EXTRA.coriandoli(ar, d, 0, 1.5); NV.finale(ar, d, 0x2f9a4a, 1.3); ar.scossa = .8; },
    "pulcinziano": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffffff"); const d = ar.pos(1 - l); ar.schermo("fiori", 2200);
      await ar.scatto(l, { k: .9, andata: 160, ritorno: 0, ruota: .2, colore: 0xffffff });
      for (let k = 0; k < 3; k++) { ar.fendente(ALTO(d, .3), { colore: 0xc8883a, scala: 1.5, rot: .6 + k * .3 }); ar.fermo(70); EXTRA.fumetto(ar, d, 0xffffff, .7); await ar.attendi(180); }
      EXTRA.coriandoli(ar, d, 0, 1.2); NV.finale(ar, d, 0xc8883a, 1.3); ar.scossa = .9; },
    "alessabella": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3a6a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("fiori", 2100);
      for (let i = 0; i < 14; i++) forma(ar.px, "cuore", ALTO(a, .6), d.clone().sub(a).multiplyScalar(1.8).add(sfera(.7)), { col: 0xff3a6a, vita: .6, dim: .25, ritardo: i * .04 });
      await ar.attendi(800); forma(ar.px, "croce", ALTO(d, .5), V(0, 0, 0), { col: 0xff3a6a, I: 2, vita: .6, dim: .7 }); NV.finale(ar, d, 0xff3a6a, 1.1); NV.stordito(ar, d); ar.scossa = .6; },
    "giulanzona": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3a3a44"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("incanto", 2100);
      for (let k = 0; k < 5; k++) { ar.proiettile(ALTO(a, .8), d.clone().add(V(casuale(-.3, .3), casuale(0, .4), 0)), { colore: 0x3a3a44, simbolo: "📖", dim: .4, arco: .7, dur: 380, ruota: .3 }); await ar.attendi(110); }
      await ar.attendi(350); EXTRA.mazzo(ar, d, 0x3a3a44, .8); NV.finale(ar, d, 0x8a8aa0, 1.2); ar.scossa = .7; },
    "spaventaurora": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const d = ar.pos(1 - l); ar.schermo("tagli", 2100);
      await ar.scatto(l, { k: .9, andata: 160, ritorno: 0, ruota: .3, colore: 0xd8283a }); for (let k = 0; k < 5; k++) { ar.fendente(ALTO(d, casuale(0, .5)), { colore: 0xffffff, scala: 1.3, rot: Math.random() * 3 }); await ar.attendi(100); }
      EXTRA.coriandoli(ar, d, 0, 1); NV.finale(ar, d, 0xd8283a, 1.2); ar.scossa = .8; },
    "simontalone": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); const d = ar.pos(1 - l); ar.schermo("dorato", 2100);
      await NV.pioggia(ar, d, { fo: "rombo", colori: [0xf2c14e, 0xffe08a], n: 60, dur: .9, dim: .16 }); EXTRA.raggiOro(ar, d, 0xf2c14e, 1); NV.finale(ar, d, 0xf2c14e, 1.2); ar.scossa = .8; },
    "maurighella": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#5aa85a"); ar.schermo("verde", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.cloni(l, { n: 3, colore: 0x5aa85a, dur: 450 }); for (let k = 0; k < 3; k++) { await ar.teletrasporto(l, { colore: 0x5aa85a }); ar.esplosione(d, 0x5aa85a, 10, { velocita: 1.4 }); }
      ar.simboli(d, "●", "#ffd04a", { n: 6, dim: .25, verso: a, durata: 700 }); ar.esplosione(d, 0x5aa85a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "seneghino": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4ad86a"); ar.schermo("gelo", 1700); const d = ar.pos(1 - l);
      await ar.scatto(l, { k: 1, andata: 120, ritorno: 160, ruota: .3, colore: 0x4ad86a }); ar.simboli(d.clone().add(V(0, 1.3, 0)), "✋", "#ffffff", { n: 1, dim: .9 }); ar.schermo("bianco", 150);
      ar.esplosione(d, 0x4ad86a, 50, { velocita: 2.7 }); ar.ondaTerra(d, 0x4ad86a, 6); ar.scossa = .5; },
    "smeraldita": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3ad88a"); ar.schermo("verde", 1800); const d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { await ar.scatto(l, { k: .97, andata: 45, ritorno: 35, ruota: k % 2 ? 1 : -1, colore: 0x3ad88a }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0x3ad88a, rot: k * .6, scala: 1 }); }
      ar.esplosione(d, 0x3ad88a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "samugantino": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8202e"); ar.schermo("rosso", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.9, 0)), "🏛", "#ffffff", { n: 1, dim: .7 }); await ar.attendi(250); await ar.scatto(l, { k: 1, andata: 90, ritorno: 120, ruota: .5, colore: 0xc8202e });
      for (const r of [.6, 1.8]) ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xd8e0e8, rot: r, scala: 1.6 }); ar.esplosione(d, 0xc8202e, 55, { velocita: 2.9 }); ar.simboli(d, "✖", "#ff4a5a", { n: 2, dim: .4 }); ar.scossa = .55; },
    "pipsterello": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6ab8f0"); ar.schermo("velocita", 1700); const d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { await ar.scatto(l, { k: .97, andata: 40, ritorno: 30, ruota: k % 2 ? 1 : -1, colore: 0x6ab8f0 }); ar.esplosione(d, 0x6ab8f0, 7, { velocita: 1.3 }); }
      ar.simboli(d, "🍗", "#ffffff", { n: 2, dim: .35, verso: ar.pos(l) }); ar.esplosione(d, 0x6ab8f0, 40, { velocita: 2.5 }); ar.scossa = .4; },
    "tartadiego": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9ac87a"); ar.schermo("tempesta", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V(0, 1.3, 0)), d.clone().add(V((k - 2.5) * .1, .5, 0)), { colore: 0x9ac87a, simbolo: "T", dim: .45, arco: .3, dur: 260 }); ar.esplosione(d, 0x9ac87a, 6, { velocita: 1.3 }); await ar.attendi(110); }
      ar.simboli(d.clone().add(V(0, 1.4, 0)), "…TEMPESTA!", "#ffffff", { n: 1, dim: .45 }); ar.esplosione(d, 0x9ac87a, 40, { velocita: 2.5 }); ar.scossa = .45; },
    "pedroviky": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#fff4d0"); ar.schermo("notte", 1900); ar.luceScena(0x0a0a20, { intensita: .8, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 2.2, 0)), "🌕", "#ffffff", { n: 1, dim: 1 }); await ar.attendi(400); await ar.raggio(a.clone().add(V(0, 2, 0)), d, { colore: 0xfff4d0, spessore: .16, dur: 420 });
      ar.esplosione(d, 0xfff4d0, 50, { velocita: 2.7 }); ar.ondaTerra(d, 0xfff4d0, 6); ar.scossa = .45; },
    "scaramollo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2a2a3a"); ar.schermo("notte", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.9, 0)), "EN GARDE!", "#ffd04a", { n: 1, dim: .45 }); await ar.attendi(300);
      for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .97, andata: 50, ritorno: 40, ruota: 0, colore: 0xd8e0e8 }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xd8e0e8, rot: k * .9, scala: 1.3 }); }
      ar.esplosione(d, 0xd8e0e8, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "cervellone": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff5a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("verde", 2500); ar.luceScena(0x020a02, { intensita: .9, dur: 2500 });
      await ar.crescita(l, { scala: 1.4, dur: 500, colore: 0x7dff5a });
      for (let k = 0; k < 5; k++) { ar.nGuscio(ALTO(a.clone().lerp(d, k / 4), .3), 0x7dff5a, .8 + k * .2, 450); await ar.attendi(150); }
      EXTRA.ufo(ar, d, 0x7dff5a, 1.3); await ar.nFulmine(ALTO(d, 4), d, { colore: 0x7dff5a, volte: 2, spessore: 1.2, rami: 3 }); NV.finale(ar, d, 0x7dff5a, 1.4); ar.scossa = .8; },
    "samurobot": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8ccd2"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("allarme", 2300);
      await ar.crescita(l, { scala: 1.6, dur: 500, colore: 0xc8ccd2 }); const occhi = [ALTO(a, .7).add(V(-.18, 0, .3)), ALTO(a, .7).add(V(.18, 0, .3))];
      occhi.forEach(o => ar.px.luce.emetti(o, V(0, 0, 0), { col: 0xff2e2e, I: 3, vita: .5, dim: .3, tipo: "bagliore" })); await ar.attendi(400);
      await Promise.all(occhi.map(o => ar.nRaggio(o, d, { colore: 0xff2e2e, dur: 900, spessore: .8 }))); EXTRA.officina(ar, d, 0xff2e2e, 1.2); NV.finale(ar, d, 0xff2e2e, 1.5); ar.scossa = 1; },
    "venusviky": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff5a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("verde", 2300); ar.luceScena(0x020a04, { intensita: .9, dur: 2300 });
      await ar.nRaggio(ALTO(a, .4), d, { colore: 0x7dff5a, dur: 900, spessore: 1.2 });
      const P = ar.px; for (let i = 0; i < 40 * qualitaFx(); i++) forma(P, "cubo", ALTO(d, casuale(-.4, .8)).add(V(casuale(-.5, .5), 0, .2)), V(casuale(-.3, .3), casuale(.8, 2), 0), { col: scelta([0x7dff5a, 0xc8ffb0]), I: 2, vita: 1, dim: casuale(.04, .08) });
      EXTRA.ufo(ar, d, 0x7dff5a, 1); NV.finale(ar, d, 0x7dff5a, 1.3); ar.scossa = .8; },
    "discopips": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff5a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("spazio", 2200);
      for (let k = 0; k < 6; k++) { ar.proiettile(ALTO(a, 1.4).add(V(casuale(-.6, .6), 0, 0)), d.clone().add(V(casuale(-.4, .4), casuale(0, .4), 0)), { colore: 0xc8ccd2, dim: .45, arco: .3, dur: 420, ruota: .6 }); await ar.attendi(90); }
      await ar.attendi(400); EXTRA.ufo(ar, d, 0x7dff5a, 1); NV.finale(ar, d, 0x7dff5a, 1.2); ar.scossa = .8; },
    "alessiatomica": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#38e0ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("allarme", 2200);
      for (let k = 0; k < 3; k++) { const an = k * Math.PI / 3; for (let i = 0; i < 20; i++) { const t = i / 20 * Math.PI * 2; ar.px.luce.emetti(ALTO(a, 1.2).add(V(Math.cos(t) * .6 * Math.cos(an), Math.sin(t) * .3, Math.cos(t) * .6 * Math.sin(an))), V(0, 0, 0), { col: 0x38e0ff, I: 2, vita: .9, dim: .07, tipo: "bagliore" }); } }
      await ar.attendi(500); await ar.proiettile(ALTO(a, 1.2), d, { colore: 0x38e0ff, dim: .6, arco: .3, dur: 400 }); ar.nGuscio(d, 0x38e0ff, 2.5, 500); NV.finale(ar, d, 0x38e0ff, 1.4); NV.stordito(ar, d); ar.scossa = .9; },
    "ritarazzo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7a1a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("spazio", 2100);
      for (let i = 0; i < 20; i++) ar.px.luce.emetti(ALTO(a, -.4), V(casuale(-.3, .3), -2, 0), { col: 0xff7a1a, I: 2.4, vita: .5, dim: .2, tipo: "fiamma", ritardo: i * .02 });
      await ar.salto(l, { h: 2.6, dur: 650, giri: 0, sulBersaglio: true, colore: 0xff7a1a }); EXTRA.ufo(ar, d, 0x7dff5a, .6); NV.finale(ar, d, 0xff7a1a, 1.3); ar.scossa = .9; },
    "lolloblob": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3a6a"); const d = ar.pos(1 - l); ar.schermo("rosso", 2200);
      await ar.crescita(l, { scala: 1.7, dur: 600, colore: 0xff3a6a }); await ar.scatto(l, { k: .9, andata: 300, ritorno: 300, ruota: 0, colore: 0xff3a6a });
      for (let i = 0; i < 24; i++) forma(ar.px, "goccia", ALTO(d, .3), sfera(casuale(1.5, 3)).add(V(0, 1.5, 0)), { col: 0xff3a6a, vita: .9, dim: .14, g: 6 }); NV.finale(ar, d, 0xff3a6a, 1.3); ar.scossa = .8; },
    "tiziformica": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff5a"); ar.schermo("inferno", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.9, 0)), "☢", "#7dff5a", { n: 1, dim: .7 }); await ar.crescita(l, { scala: 1.4, dur: 500, colore: 0x7dff5a });
      await ar.scatto(l, { k: 1, andata: 90, ritorno: 120, ruota: .5, colore: 0x6a3a1a }); for (const r of [.4, 1.4, 2.4]) ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0x7dff5a, rot: r, scala: 1.6 });
      ar.esplosione(d, 0x7dff5a, 55, { velocita: 2.9 }); ar.simboli(d, "✖", "#ff4a5a", { n: 2, dim: .4 }); ar.scossa = .55; },
    "mauribaccello": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff5a"); ar.schermo("verde", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.cloni(l, { n: 4, colore: 0x7dff5a, dur: 500 }); for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .97, andata: 50, ritorno: 40, ruota: k % 2 ? 1 : -1, colore: 0x7dff5a }); ar.esplosione(d, 0x7dff5a, 9, { velocita: 1.4 }); }
      ar.simboli(d.clone().add(V(0, 1.3, 0)), "👀", "#7dff5a", { n: 1, dim: .7 }); ar.esplosione(d, 0x7dff5a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "verdiego": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff5a"); ar.schermo("verde", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.cloni(l, { n: 5, colore: 0x7dff5a, dur: 500 });
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((Math.random() - .5) * 1.4, 1 + Math.random() * .5, 0)), d.clone().add(V((k - 2.5) * .12, .5, 0)), { colore: 0x7dff5a, simbolo: "👽", dim: .45, arco: .5, dur: 300 }); await ar.attendi(80); }
      ar.esplosione(d, 0x7dff5a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "ludostein": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6ab8ff"); ar.schermo("tempesta", 1900); ar.luceScena(0x0a1020, { intensita: .8, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.fulmine(a.clone().add(V((k - 2) * .2, 1.6, 0)), d.clone().add(V((k - 2) * .15, .5, 0)), { colore: k % 2 ? 0xbfe8ff : 0x6ab8ff, volte: 1 }); ar.esplosione(d, 0x6ab8ff, 7, { velocita: 1.4 }); await ar.attendi(110); }
      ar.simboli(d.clone().add(V(0, 1.4, 0)), "BOOM!", "#ffd04a", { n: 1, dim: .6 }); ar.esplosione(d, 0xffd04a, 50, { velocita: 2.7 }); ar.esplosione(d, 0x3a3a3a, 20, { velocita: 2 }); ar.scossa = .55; },
    "simonauta": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9ad8ff"); ar.schermo("spazio", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (const n of ["3", "2", "1"]) { ar.simboli(a.clone().add(V(0, 1.8, 0)), n, "#ffffff", { n: 1, dim: .6 }); await ar.attendi(220); }
      ar.esplosione(a, 0xff9a3a, 20, { velocita: 1.2 }); await ar.salto(l, { h: 2.4, dur: 550, giri: 0, colore: 0xff9a3a }); await ar.scatto(l, { k: 1, andata: 110, ritorno: 150, ruota: .2, colore: 0xc8c8d8 });
      ar.esplosione(d, 0xff9a3a, 45, { velocita: 2.6 }); ar.ondaTerra(d, 0x9ad8ff, 6); ar.scossa = .45; },
    "auroradar": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff4a4a"); ar.schermo("rosso", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.9, 0)), "🚨", "#ffffff", { n: 1, dim: .7 }); for (let k = 0; k < 3; k++) { ar.lampo(0xff3a3a, 4, d); await ar.attendi(200); }
      ar.simboli(d.clone().add(V(0, 1.3, 0)), "ALLARME!", "#ff4a4a", { n: 1, dim: .5 }); ar.esplosione(d, 0xff4a4a, 45, { velocita: 2.6 }); ar.simboli(d, "⬇", "#b06aff", { n: 2, dim: .4 }); ar.scossa = .45; },
    "urlalice": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6a9a"); ar.schermo("rosso", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.9, 0)), "AAAAAAAAAH!!!", "#ff6a9a", { n: 1, dim: .55 });
      for (let k = 0; k < 6; k++) { ar.ondaTerra(a.clone().add(V(0, 1.2, 0)), 0xff6a9a, 3 + k * 1.5); ar.simboli(d.clone().add(V((Math.random() - .5), .9, 0)), "◇", "#bfe8ff", { n: 2, dim: .3 }); await ar.attendi(110); }
      ar.esplosione(d, 0xbfe8ff, 45, { velocita: 2.7 }); ar.scossa = .5; },
    "meteogiulia": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6a1a"); ar.schermo("inferno", 1900); ar.luceScena(0x3a1000, { intensita: .8, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.salto(l, { h: 3, dur: 600, giri: 2, colore: 0xff6a1a }); await ar.proiettile(d.clone().add(V(-1.5, 4, 0)), d.clone().add(V(0, .3, 0)), { colore: 0xff6a1a, simbolo: "☄", dim: 1, arco: 0, dur: 380 });
      ar.schermo("bianco", 200); ar.ondaTerra(d, 0xff6a1a, 12); ar.esplosione(d, 0xff6a1a, 65, { velocita: 3 }); ar.esplosione(d, 0x5a3a2a, 25, { velocita: 2 }); ar.scossa = .7; },
    "babbolollo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x060a14, { intensita: .8, dur: 2600 });
      EXTRA.neve(ar, a, 0xffffff, 1.5); ar.simboli(ALTO(a, 1.4), "★", "#f2c14e", { n: 4, dim: .35 });
      await NV.pioggia(ar, d, { fo: "cubo", colori: [0xd8283a, 0x2f9a4a, 0xf2c14e, 0xffffff], n: 40, dim: .2, dur: 1 });
      await ar.attendi(400); EXTRA.neve(ar, d, 0xffffff, 1.5); NV.finale(ar, d, 0xf2c14e, 1.4); EXTRA.stelle(ar, d, 0xf2c14e, 1); ar.scossa = .8; },
    "nevalessia": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#cfe8ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("gelo", 2500);
      const P = ar.px; for (let i = 0; i < 90 * qualitaFx(); i++) forma(P, "fiocco", ALTO(a, casuale(0, 1.2)).add(sfera(.4)), d.clone().sub(a).multiplyScalar(casuale(1.6, 2.4)).add(sfera(.8)), { col: scelta([0xffffff, 0xcfe8ff]), I: 1.8, vita: .7, dim: casuale(.08, .15), ritardo: Math.random() * 1 });
      await ar.attendi(1100); ar._nScudo(d, 0xcfe8ff, 900); EXTRA.neve(ar, d, 0xcfe8ff, 1.5); NV.finale(ar, d, 0x9ad8ff, 1.2); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .7; },
    "simokrampus": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a2a1a"); const d = ar.pos(1 - l); ar.schermo("buio", 2400); ar.luceScena(0x080202, { intensita: .9, dur: 2400 });
      for (let k = 0; k < 4; k++) { ar.simboli(ALTO(d, 1.2).add(V(casuale(-.6, .6), 0, 0)), "🔔", "#f2c14e", { n: 1, dim: .35 }); await ar.attendi(150); }
      await ar.teletrasporto(l, { colore: 0x8a2a1a, dietro: false }); for (const r of [.4, 2.6, 1.4]) { ar.fendente(ALTO(d, .3), { colore: 0x8a5a2a, scala: 1.6, rot: r }); await ar.attendi(150); }
      EXTRA.neve(ar, d, 0xffffff, 1); EXTRA.notte(ar, d, 0x8a2a1a, 1); NV.finale(ar, d, 0x8a2a1a, 1.3); ar.scossa = .9; },
    "diegorenna": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a2a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x060a14, { intensita: .8, dur: 2200 });
      for (let i = 0; i < 40; i++) { const t = i / 40; ar.px.luce.emetti(ALTO(a.clone().lerp(d, t), .5 + Math.sin(t * Math.PI) * 1.4), V(0, 0, 0), { col: 0xfff0b0, I: 2, vita: .7, dim: .1, tipo: "bagliore", ritardo: t * .4 }); }
      await ar.salto(l, { h: 1.8, dur: 600, giri: 0, sulBersaglio: true, colore: 0xd8283a }); EXTRA.neve(ar, d, 0xffffff, 1.2); NV.finale(ar, d, 0xd8283a, 1.2); ar.scossa = .8; },
    "giulifana": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a4a2a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0x060410, { intensita: .8, dur: 2200 });
      await ar.salto(l, { h: 2, dur: 600, giri: 0, sulBersaglio: false, colore: 0x6a4a2a }); NV.pioggia(ar, d, { fo: "cubo", colori: [0x1a1a1a, 0xd8283a, 0xf2c14e], n: 30, dim: .16 });
      await ar.attendi(700); EXTRA.neve(ar, d, 0xffffff, 1); NV.finale(ar, d, 0x6a4a2a, 1.2); ar.scossa = .7; },
    "schiaccialudo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2200);
      await ar.cloni(l, { n: 4, colore: 0xd8283a, dur: 500 }); await NV.raffica(ar, ALTO(a, .5), d, { col: 0xf2c14e, n: 6, dim: .14, dur: 160, pausa: 60 });
      EXTRA.neve(ar, d, 0xffffff, .8); NV.finale(ar, d, 0xd8283a, 1.2); ar.scossa = .8; },
    "aurocometa": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#fff0b0"); const d = ar.pos(1 - l); ar.luceScena(0x04060e, { intensita: .9, dur: 2200 });
      await ar.proiettile(d.clone().add(V(-3, 4, -1)), ALTO(d, .3), { colore: 0xfff0b0, dim: .9, arco: 0, dur: 650 }); EXTRA.stelle(ar, d, 0xfff0b0, 1.3); EXTRA.neve(ar, d, 0xffffff, 1); NV.finale(ar, d, 0xfff0b0, 1.4); ar.scossa = .9; },
    "tizielfo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2a8a4a"); ar.schermo("verde", 1800); const a = ar.pos(l), d = ar.pos(1 - l); const g = ["🧸", "🚂", "🎲", "🎈", "🥁", "🎁"];
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .2, 1.5, 0)), d.clone().add(V((k - 2.5) * .1, .5, 0)), { colore: 0x2a8a4a, simbolo: g[k], dim: .45, arco: .5, dur: 300, ruota: 4 }); ar.esplosione(d, 0x2a8a4a, 6, { velocita: 1.3 }); await ar.attendi(100); }
      ar.esplosione(d, 0xffd04a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "pupazzene": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#bfe8ff"); ar.schermo("gelo", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.crescita(l, { scala: 1.4, dur: 500, colore: 0xffffff }); for (let k = 0; k < 5; k++) { ar.proiettile(a.clone().add(V((k - 2) * .25, 1.6, 0)), d.clone().add(V((k - 2) * .12, .5, 0)), { colore: 0xffffff, simbolo: "●", dim: .55, arco: .6, dur: 320 }); await ar.attendi(80); }
      await ar.attendi(200); ar.ondaTerra(d, 0xffffff, 10); ar.esplosione(d, 0xffffff, 65, { velocita: 2.8 }); ar.scossa = .6; },
    "ritaconfetto": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8ad8"); ar.schermo("oro", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.vortice(l, { giri: 3, dur: 650, colore: 0xff8ad8 }); ar.pioggia(d, { colore: 0xff8ad8, testo: "🍭", n: 16, dur: 800, larg: 1.3 }); await ar.attendi(500);
      ar.esplosione(d, 0xff8ad8, 50, { velocita: 2.7 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .45; },
    "scroopips": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4a4a5a"); ar.schermo("notte", 1800); ar.luceScena(0x0a0a10, { intensita: .9, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.9, 0)), "🕯", "#ffd04a", { n: 1, dim: .7 }); ar.simboli(d.clone().add(V(0, 1.4, 0)), "🎁", "#ffffff", { n: 3, dim: .4, verso: a, durata: 700 }); await ar.attendi(500);
      await ar.scatto(l, { k: 1, andata: 100, ritorno: 140, ruota: .4, colore: 0x4a4a5a }); ar.esplosione(d, 0x4a4a5a, 50, { velocita: 2.8 }); ar.simboli(d.clone().add(V(0, 1.2, 0)), "SCIOCCHEZZE!", "#c8c8d8", { n: 1, dim: .45 }); ar.scossa = .5; },
    "samuzenzero": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8743a"); ar.schermo("velocita", 1700); const d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { await ar.scatto(l, { k: .97, andata: 40, ritorno: 30, ruota: k % 2 ? 1 : -1, colore: 0xc8743a }); ar.esplosione(d, 0xc8743a, 7, { velocita: 1.3 }); }
      ar.simboli(d, "🍪", "#ffffff", { n: 4, dim: .3 }); ar.esplosione(d, 0xff9a3a, 40, { velocita: 2.5 }); ar.scossa = .4; },
    "maurizampogna": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8a06a"); ar.schermo("oro", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.proiettile(a.clone().add(V(0, 1.4, 0)), d.clone().add(V((k - 2) * .15, .7, 0)), { colore: 0xffd04a, simbolo: k % 2 ? "♪" : "♫", dim: .5, arco: .4, dur: 320 }); await ar.attendi(110); }
      ar.ondaTerra(d, 0xffd04a, 7); ar.esplosione(d, 0xffd04a, 45, { velocita: 2.6 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .45; },
    "pattinalice": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); ar.schermo("gelo", 1800); const d = ar.pos(1 - l);
      await ar.vortice(l, { giri: 4, dur: 700, colore: 0xbfe8ff });
      for (let k = 0; k < 6; k++) { await ar.scatto(l, { k: .97, andata: 40, ritorno: 30, ruota: k % 2 ? 1.5 : -1.5, colore: 0xbfe8ff }); ar.fendente(d.clone().add(V(0, .4, 0)), { colore: 0xbfe8ff, rot: k * .5, scala: 1 }); }
      ar.esplosione(d, 0xbfe8ff, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "fioccoviky": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#bfe8ff"); ar.schermo("gelo", 1900); ar.luceScena(0x0a2a4a, { intensita: .7, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.vortice(l, { giri: 3, dur: 600, colore: 0xffffff }); for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((Math.random() - .5) * 1.2, 1.6, 0)), d.clone().add(V((k - 2.5) * .12, .5, 0)), { colore: 0xffffff, simbolo: "❄", dim: .45, arco: .3, dur: 280, ruota: 6 }); await ar.attendi(90); }
      ar.esplosione(d, 0xffffff, 50, { velocita: 2.7 }); ar.scossa = .45; },
    "simorty": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#97ce4c"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("verde", 2300);
      EXTRA.portale(ar, a, 0x97ce4c, 1.3); await ar.attendi(300); EXTRA.portale(ar, d.clone().add(V(.8, 0, .4)), 0x97ce4c, 1.3);
      await ar.teletrasporto(l, { colore: 0x97ce4c, dietro: true }); await ar.nRaggio(d.clone().add(V(.8, .2, .4)), d, { colore: 0x97ce4c, dur: 700, spessore: 1.3 });
      NV.finale(ar, d, 0x97ce4c, 1.3); EXTRA.portale(ar, d, 0x97ce4c, 1); ar.scossa = .8; },
    "rickollo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#97ce4c"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("verde", 2400);
      await ar.proiettile(ALTO(a, .8), d, { colore: 0x97ce4c, simbolo: "🧪", dim: .4, arco: 1, dur: 480, ruota: .3 }); EXTRA.portale(ar, d, 0x97ce4c, 1.3);
      await ar.nFulmine(ALTO(d, 3.5), d, { colore: 0x97ce4c, volte: 2, spessore: 1, rami: 3 }); EXTRA.tossico(ar, d, 0x97ce4c, 1); NV.finale(ar, d, 0x97ce4c, 1.3); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .8; },
    "diesquanch": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8a2a"); const d = ar.pos(1 - l); ar.schermo("tagli", 2300);
      await ar.salto(l, { h: 1.6, dur: 450, giri: 1, sulBersaglio: true, colore: 0xff8a2a });
      for (let k = 0; k < 6; k++) { ar.fendente(ALTO(d, casuale(0, .5)), { colore: k % 2 ? 0xffffff : 0xff8a2a, scala: 1.3, rot: Math.random() * 3.2, dur: 220 }); ar.fermo(35); await ar.attendi(100); }
      EXTRA.portale(ar, d, 0x97ce4c, .8); NV.finale(ar, d, 0xff8a2a, 1.3); ar.scossa = .9; },
    "pippoopy": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd90f"); const d = ar.pos(1 - l); ar.schermo("fiori", 2100);
      ar.simboli(ALTO(d, 1), "🎉", "#ffd90f", { n: 2, dim: .5 }); EXTRA.coriandoli(ar, d, 0, 1.6); await ar.attendi(400); EXTRA.portale(ar, d, 0x97ce4c, .8); NV.finale(ar, d, 0xffd90f, 1.2); ar.scossa = .7; },
    "seneseeks": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fa8ff"); const d = ar.pos(1 - l); ar.schermo("fiori", 2100);
      await ar.cloni(l, { n: 3, colore: 0x4fa8ff, dur: 500 }); await ar.scatto(l, { k: 1, andata: 160, ritorno: 220, ruota: .1, colore: 0x4fa8ff });
      forma(ar.px, "stella", ALTO(d, .9), V(0, 1, 0), { col: 0xffd04a, I: 2.2, vita: .8, dim: .5 }); EXTRA.bolle(ar, d, 0x4fa8ff, 1); NV.finale(ar, d, 0x4fa8ff, 1.2); ar.scossa = .7; },
    "alice9000": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#38e0ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("codice", 2200);
      forma(ar.px, "runa", ALTO(d, .3), V(0, 0, 0), { col: 0x38e0ff, I: 2.2, vita: 1, dim: 1 }); await ar.attendi(400);
      await Promise.all([ALTO(a, .75).add(V(-.15, 0, .3)), ALTO(a, .75).add(V(.15, 0, .3))].map(o => ar.nRaggio(o, d, { colore: 0x38e0ff, dur: 700, spessore: .6 }))); EXTRA.glitch(ar, d, 0x38e0ff, 1); NV.finale(ar, d, 0x38e0ff, 1.2); ar.scossa = .8; },
    "vikyvoid": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a2aff"); const d = ar.pos(1 - l); ar.schermo("spazio", 2300); ar.luceScena(0x020006, { intensita: .95, dur: 2300 });
      ar.px.fumo.emetti(ALTO(d, .3), V(0, 0, 0), { col: 0x000000, vita: 1.5, dim: 1.4, tipo: "fumo", cresce: .3 }); await NV.risucchio(ar, ALTO(d, .3), { col: 0xb88aff, n: 90, r: 2.4, dur: 1 });
      ar.nGuscio(ALTO(d, .3), 0xffffff, 3, 450); NV.finale(ar, d, 0x6a2aff, 1.5); ar.scossa = .9; },
    "samuzilla": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#5aa83a"); ar.schermo("verde", 2000); ar.luceScena(0x0a1a08, { intensita: .8, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.crescita(l, { scala: 1.7, dur: 700, colore: 0x5aa83a }); ar.simboli(a.clone().add(V(0, 2.4, 0)), "GRAAAOOR!", "#b8ff7a", { n: 1, dim: .6 });
      await ar.getto(a.clone().add(V(0, 1.6, 0)), d, { colore: 0x6ad8ff, dur: 550, densita: 8, apertura: .3 });
      ar.ondaTerra(d, 0x5aa83a, 12); ar.esplosione(d, 0x6ad8ff, 60, { velocita: 3 }); ar.scossa = .75; },
    "tiziuccello": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8a06a"); ar.schermo("notte", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.salto(l, { h: 2.6, dur: 550, giri: 0, colore: 0xc8a06a }); for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .25, 2.2, 0)), d.clone().add(V((k - 2.5) * .1, .5, 0)), { colore: 0xc8a06a, simbolo: "🪶", dim: .45, arco: .2, dur: 260 }); await ar.attendi(70); }
      await ar.scatto(l, { k: 1, andata: 90, ritorno: 120, ruota: .4, colore: 0xc8a06a }); ar.esplosione(d, 0xc8a06a, 55, { velocita: 2.9 }); ar.simboli(d, "✖", "#ff4a5a", { n: 2, dim: .4 }); ar.scossa = .55; },
    "aurorsummer": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff4a8a"); ar.schermo("rosso", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.raggio(a.clone().add(V(0, 1.1, 0)), d.clone().add(V((k - 2.5) * .1, .5, 0)), { colore: k % 2 ? 0xff4a8a : 0xffd04a, spessore: .04, dur: 120 }); ar.esplosione(d, 0xff4a8a, 6, { velocita: 1.3 }); await ar.attendi(100); }
      ar.esplosione(d, 0xff4a8a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "alenessia": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6ab8"); ar.schermo("incanto", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { ar.linea(a.clone().add(V((k - 1.5) * .3, .6, 0)), d.clone().add(V((k - 1.5) * .15, .6, 0)), 0xff6ab8, { dur: 450, spessore: .06, onde: 4 }); await ar.attendi(90); }
      await ar.attendi(300); ar.esplosione(d, 0xff6ab8, 50, { velocita: 2.7 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .45; },
    "ritellite": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6ab8ff"); ar.schermo("spazio", 1800); const d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 3.2, 0)), "🛰", "#ffffff", { n: 1, dim: .7 }); await ar.attendi(300); await ar.raggio(d.clone().add(V(0, 4, 0)), d, { colore: 0x6ab8ff, spessore: .2, dur: 450 });
      ar.esplosione(d, 0x6ab8ff, 45, { velocita: 2.6 }); ar.ondaTerra(d, 0x6ab8ff, 6); ar.scossa = .45; },
    "maurizord": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#5a7aa8"); ar.schermo("tempesta", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.esplosione(a, 0xff9a3a, 25, { velocita: 1.4 }); await ar.salto(l, { h: 2.2, dur: 550, giri: 0, colore: 0xff9a3a }); await ar.scatto(l, { k: 1, andata: 110, ritorno: 150, ruota: .2, colore: 0x5a7aa8 });
      ar.ondaTerra(d, 0x5a7aa8, 9); ar.esplosione(d, 0x5a7aa8, 50, { velocita: 2.7 }); ar.scossa = .6; },
    "ludonator": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6a1a"); ar.schermo("inferno", 1800); const d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { await ar.scatto(l, { k: .97, andata: 45, ritorno: 35, ruota: k % 2 ? 1 : -1, colore: 0xff6a1a }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xffb84a, rot: k * .6, scala: 1.2 }); }
      ar.esplosione(d, 0xff6a1a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "giulitron": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8ad8"); ar.schermo("spazio", 1800); const d = ar.pos(1 - l);
      await ar.vortice(l, { giri: 4, dur: 700, colore: 0xff8ad8 }); for (let k = 0; k < 4; k++) { await ar.scatto(l, { k: .97, andata: 45, ritorno: 35, ruota: k % 2 ? 1.4 : -1.4, colore: 0xff8ad8 }); ar.esplosione(d, 0xff8ad8, 8, { velocita: 1.3 }); }
      ar.esplosione(d, 0xc8d8e8, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "ritapuff": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd93b"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("allarme", 2200);
      EXTRA.bolle(ar, a, 0xffd93b, 1.5); await ar.scatto(l, { k: .9, andata: 200, ritorno: 260, ruota: .3, colore: 0xffd93b });
      forma(ar.px, "croce", ALTO(d, .4), V(0, .3, 0), { col: 0xff2e46, I: 2.6, vita: 1.2, dim: 1.4 }); ar.fermo(120);
      await ar.attendi(500); EXTRA.bolle(ar, d, 0xcff0ff, 1.6); NV.finale(ar, d, 0xff2e46, 1.2); ar.scossa = .7; },
    "sponalice": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd93b"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("velocita", 2200);
      for (let k = 0; k < 5; k++) { ar.proiettile(ALTO(a, .6), d.clone().add(V(casuale(-.4, .4), casuale(0, .5), 0)), { colore: 0xffd93b, simbolo: "🍔", dim: .4, arco: .6, dur: 320, ruota: .4 }); await ar.attendi(90); }
      await ar.attendi(300); await ar.scatto(l, { k: 1, andata: 120, ritorno: 200, ruota: .3, colore: 0xffd93b }); EXTRA.bolle(ar, d, 0xcff0ff, 1.5); NV.finale(ar, d, 0xffd93b, 1.3); ar.scossa = .8; },
    "samtrick": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8fb8"); const d = ar.pos(1 - l); ar.schermo("mare", 2300);
      await ar.crescita(l, { scala: 1.5, dur: 500, colore: 0xff8fb8 }); await ar.salto(l, { h: 3.2, dur: 800, giri: 2, sulBersaglio: true, colore: 0xff8fb8 });
      forma(ar.px, "stella", ALTO(d, .3), V(0, 0, 0), { col: 0xff8fb8, I: 2.4, vita: .6, dim: 2, cresce: 1.4 }); EXTRA.bolle(ar, d, 0xcff0ff, 1.6); NV.finale(ar, d, 0xff8fb8, 1.5); ar.scossa = 1; },
    "ludolandese": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3adc7a"); const d = ar.pos(1 - l); ar.schermo("buio", 2300); ar.luceScena(0x020a06, { intensita: .9, dur: 2300 });
      for (let i = 0; i < 14; i++) ar.px.fumo.emetti(d.clone().add(V(casuale(-1.5, 1.5), casuale(.2, 1.5), -.8)), V(.3, 0, 0), { col: 0x0a2a1a, vita: 1.6, dim: .8, tipo: "fumo", cresce: 1.6, ritardo: i * .03 });
      ar.nFuoco(ALTO(ar.pos(l), 0), { colore: 0x3adc7a, dur: 700, larg: .4 }); await ar.attendi(700); EXTRA.mare(ar, d, 0x3adc7a, 1); NV.finale(ar, d, 0x3adc7a, 1.3); ar.scossa = .8; },
    "auraren": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3adc7a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("codice", 2100);
      forma(ar.px, "runa", ALTO(a, .5), V(0, 0, 0), { col: 0x3adc7a, I: 2, vita: 1, dim: 1 }); await ar.attendi(400); await ar.nRaggio(ALTO(a, .5), d, { colore: 0x3adc7a, dur: 600, spessore: .9 });
      EXTRA.pixel(ar, d, 0x3adc7a, 1); EXTRA.bolle(ar, d, 0xcff0ff, .8); NV.finale(ar, d, 0x3adc7a, 1.2); ar.scossa = .7; },
    "alessandy": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8883a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("mare", 2100);
      await ar.proiettile(ALTO(a, .7), ALTO(d, .3), { colore: 0x9aff3a, simbolo: "🧪", dim: .4, arco: 1, dur: 480, ruota: .3 }); EXTRA.bolle(ar, d, 0xcff0ff, 1.4); EXTRA.tossico(ar, d, 0x9aff3a, .6);
      await ar.scatto(l, { k: .9, andata: 160, ritorno: 220, ruota: .3, colore: 0xc8883a }); NV.finale(ar, d, 0xc8883a, 1.2); ar.scossa = .8; },
    "diegobass": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4a8adf"); const d = ar.pos(1 - l); ar.schermo("mira", 2100);
      forma(ar.px, "bolla", ALTO(d, .4), V(0, 0, 0), { col: 0xffffff, I: 2, vita: 1, dim: 1.1 }); await ar.attendi(600);
      for (let k = 0; k < 3; k++) { forma(ar.px, "giu", ALTO(d, 1.4), V(0, -1.5, 0), { col: 0xff2e46, I: 2, vita: .6, dim: .4, ritardo: k * .1 }); } EXTRA.bolle(ar, d, 0xcff0ff, 1); await ar.attendi(400); NV.finale(ar, d, 0x4a8adf, 1.1); NV.stordito(ar, d); ar.scossa = .6; },
    "squillollo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9ad8c8"); ar.schermo("viola", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V(0, 1.3, 0)), d.clone().add(V((k - 2.5) * .12, .6, 0)), { colore: 0x9ad8c8, simbolo: ["♪", "♫", "♬"][k % 3], dim: .45, arco: .5, dur: 300, ruota: 2 }); ar.esplosione(d, 0x9ad8c8, 6, { velocita: 1.2 }); await ar.attendi(100); }
      ar.esplosione(d, 0x9ad8c8, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "maurilarry": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e84a2a"); ar.schermo("mare", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.crescita(l, { scala: 1.4, dur: 500, colore: 0xe84a2a }); ar.simboli(a.clone().add(V(0, 2.4, 0)), "🏋", "#ffffff", { n: 1, dim: .7 });
      await ar.salto(l, { h: 2.2, dur: 550, giri: 0, colore: 0xe84a2a }); ar.ondaTerra(d, 0xe84a2a, 9); ar.esplosione(d, 0xe84a2a, 50, { velocita: 2.7 }); ar.scossa = .6; },
    "senedoodle": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e8e8e8"); ar.schermo("bn", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.linea(a.clone().add(V((k - 2) * .25, 1.4, 0)), d.clone().add(V((k - 2) * .12, .6, 0)), 0x2a2a2a, { dur: 380, spessore: .05, onde: 5 }); await ar.attendi(80); }
      await ar.attendi(250); ar.simboli(d.clone().add(V(0, 1.4, 0)), "✎", "#2a2a2a", { n: 3, dim: .5 }); ar.esplosione(d, 0x3a3a3a, 50, { velocita: 2.7 }); ar.scossa = .5; },
    "vikyplankton": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4aba6a"); ar.schermo("tempesta", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.crescita(l, { scala: 1.6, dur: 600, colore: 0x7a8a9a }); ar.simboli(a.clone().add(V(0, 2.4, 0)), "🤖", "#ffffff", { n: 1, dim: .7 });
      for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .97, andata: 60, ritorno: 50, ruota: .2, colore: 0x7a8a9a }); ar.esplosione(d, 0x7a8a9a, 8, { velocita: 1.3 }); }
      ar.ondaTerra(d, 0x4aba6a, 8); ar.esplosione(d, 0x4aba6a, 45, { velocita: 2.6 }); ar.scossa = .5; },
    "simokrabs": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e84a3a"); ar.schermo("oro", 1800); const d = ar.pos(1 - l);
      for (let k = 0; k < 8; k++) { ar.proiettile(d.clone().add(V((k - 3.5) * .2, 3.5, 0)), d.clone().add(V((k - 3.5) * .1, .4, 0)), { colore: 0xffd04a, simbolo: "$", dim: .4, arco: 0, dur: 280, ruota: 3 }); await ar.attendi(70); }
      await ar.attendi(200); ar.esplosione(d, 0xffd04a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "giulperla": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8ad8"); ar.schermo("festa", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.proiettile(a.clone().add(V((k - 2) * .25, 1.5, 0)), d.clone().add(V((k - 2) * .12, .5, 0)), { colore: 0xff8ad8, simbolo: ["👜", "🛍", "👠"][k % 3], dim: .45, arco: .6, dur: 320, ruota: 3 }); await ar.attendi(100); }
      await ar.attendi(200); ar.esplosione(d, 0xff8ad8, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "tizigary": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b86aff"); ar.schermo("velocita", 1700); const d = ar.pos(1 - l);
      await ar.salto(l, { h: 2, dur: 500, giri: 2, colore: 0xb86aff }); for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .97, andata: 45, ritorno: 35, ruota: k % 2 ? 1.4 : -1.4, colore: 0xb86aff }); ar.esplosione(d, 0xb86aff, 8, { velocita: 1.3 }); }
      ar.esplosione(d, 0xb86aff, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "pipsman": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a4ad8"); ar.schermo("viola", 1800); const d = ar.pos(1 - l);
      await ar.cloni(l, { n: 4, colore: 0x8a4ad8, dur: 500 }); for (let k = 0; k < 6; k++) { await ar.scatto(l, { k: .97, andata: 40, ritorno: 30, ruota: k % 2 ? 1 : -1, colore: 0x8a4ad8 }); ar.esplosione(d, 0x8a4ad8, 6, { velocita: 1.3 }); }
      ar.esplosione(d, 0xffd04a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "aurisha": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fb8ff"); const d = ar.pos(1 - l); ar.schermo("mare", 2400); ar.luceScena(0x02081a, { intensita: .8, dur: 2400 });
      NV.elica(ar, d, { colori: [0x4fb8ff, 0x9ad8ff, 0xffffff], fo: "goccia", n: 110, raggio: 1.3, alt: 3, dur: 1.3, dim: .12, giri: 5 });
      EXTRA.bolle(ar, d, 0x9ad8ff, 1.5); ar.nOnda(V(d.x, .04, d.z), 0x4fb8ff, 3, 1200);
      await ar.salto(1 - l, { h: 1.8, dur: 900, giri: 2, sulBersaglio: false, colore: 0x4fb8ff }); NV.finale(ar, d, 0x4fb8ff, 1.3); EXTRA.mare(ar, d, 0x4fb8ff, 1.2); ar.scossa = .7; },
    "giutecna": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3fd8ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("codice", 2300);
      EXTRA.glitter(ar, a, 0x3fd8ff, 1); for (let k = 0; k < 4; k++) { forma(ar.px, "cubo", ALTO(d, .3).add(V(casuale(-.6, .6), casuale(0, .8), .3)), V(0, 0, 0), { col: 0x3fd8ff, I: 2.2, vita: .6, dim: casuale(.4, .7) }); EXTRA.glitch(ar, d, 0x3fd8ff, .7); await ar.attendi(160); }
      ar.nFulmine(ALTO(a, .5), d, { colore: 0x3fd8ff, volte: 1, spessore: .9, rami: 3 }); await ar.attendi(300); NV.finale(ar, d, 0x3fd8ff, 1.3); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .8; },
    "ludoriven": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9b4dff"); const d = ar.pos(1 - l); ar.schermo("buio", 2200); ar.luceScena(0x04020a, { intensita: .9, dur: 2200 });
      await ar.teletrasporto(l, { colore: 0x9b4dff, dietro: true }); for (const r of [.3, 2.8]) { ar.fendente(ALTO(d, .3), { colore: 0xb88aff, scala: 1.8, rot: r }); ar.fermo(90); await ar.attendi(200); }
      EXTRA.glitter(ar, d, 0x9b4dff, 1); NV.finale(ar, d, 0x9b4dff, 1.3); ar.scossa = .8; },
    "sambrandon": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3adc7a"); const d = ar.pos(1 - l); ar.schermo("tagli", 2100);
      await ar.scatto(l, { k: .9, andata: 160, ritorno: 0, ruota: .2, colore: 0x3adc7a }); for (const r of [.4, 2.6]) { ar.fendente(ALTO(d, .3), { colore: 0x3adc7a, scala: 1.7, rot: r }); ar.fermo(70); await ar.attendi(180); }
      EXTRA.glitter(ar, d, 0x3adc7a, 1); NV.finale(ar, d, 0x3adc7a, 1.2); ar.scossa = .8; },
    "simsky": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fa8ff"); const d = ar.pos(1 - l); ar.schermo("gelo", 2100);
      await ar.scatto(l, { k: 1, andata: 160, ritorno: 0, ruota: .2, colore: 0x4fa8ff }); ar.fendente(ALTO(d, .3), { colore: 0xcfe8ff, scala: 2, rot: .3 }); ar.fermo(120);
      EXTRA.neve(ar, d, 0xcfe8ff, 1.2); EXTRA.glitter(ar, d, 0x4fa8ff, .6); NV.finale(ar, d, 0x4fa8ff, 1.2); ar.scossa = .8; },
    "vikbloom": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7a1a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("inferno", 2200);
      EXTRA.glitter(ar, a, 0xffd04a, 1); await ar.nGetto(ALTO(a, .5), d, { colore: 0xff7a1a, dur: 900 }); ar.simboli(ALTO(d, 1.2), "🐉", "#ff7a1a", { n: 1, dim: .7 });
      NV.finale(ar, d, 0xff7a1a, 1.4); ar.scossa = .9; },
    "maurix": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9aa3ad"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("terremoto", 2100);
      for (let k = 0; k < 3; k++) ar.linea(ALTO(a, .4 + k * .2), ALTO(d, .2 + k * .2), 0xc8ccd2, { dur: 900, spessore: .03, onde: 1 });
      await ar.attendi(500); await ar.salto(1 - l, { h: .8, dur: 500, giri: 0, colore: 0x9aa3ad }); NV.finale(ar, d, 0x9aa3ad, 1.2); NV.stordito(ar, d); ar.scossa = .8; },
    "lollotor": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9a4aff"); ar.schermo("incanto", 1900); const d = ar.pos(1 - l);
      await ar.vortice(1 - l, { giri: 3, dur: 750, colore: 0x9a4aff }); ar.colonna(d, 0x2a0a4a, { alt: 2.8, larg: 1.2 }); ar.esplosione(d, 0x9a4aff, 55, { velocita: 2.8 }); ar.scossa = .5; },
    "alistella": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("notte", 1900); const d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.proiettile(d.clone().add(V(-2 + k * .3, 4, 0)), d.clone().add(V((k - 2) * .12, .5, 0)), { colore: 0xffd04a, simbolo: "⭐", dim: .45, arco: 0, dur: 320, ruota: 4 }); await ar.attendi(90); }
      await ar.attendi(250); ar.esplosione(d, 0xffd04a, 55, { velocita: 2.8 }); ar.scossa = .5; },
    "ritafora": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8ad8"); ar.schermo("verde", 1900); const d = ar.pos(1 - l);
      ar.ondaTerra(d, 0x4aba4a, 6); for (let k = 0; k < 4; k++) { ar.colonna(d.clone().add(V((k - 1.5) * .3, 0, 0)), 0x4aba4a, { alt: 1.6 + k * .2, larg: .3 }); await ar.attendi(90); }
      ar.simboli(d.clone().add(V(0, 1.3, 0)), "🌸", "#ffffff", { n: 5, dim: .35 }); ar.esplosione(d, 0xff8ad8, 50, { velocita: 2.7 }); ar.scossa = .45; },
    "pipdark": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283e"); ar.schermo("notte", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .2, 1.6, 0)), d.clone().add(V((k - 2.5) * .1, .5, 0)), { colore: 0x8a1a2a, simbolo: "●", dim: .4, arco: .5, dur: 300 }); ar.esplosione(d, 0xd8283e, 6, { velocita: 1.3 }); await ar.attendi(100); }
      ar.simboli(d.clone().add(V(0, 1.4, 0)), "🐉", "#ffffff", { n: 1, dim: .7 }); ar.esplosione(d, 0x8a1a2a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "tizimmy": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3adc7a"); ar.schermo("tempesta", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      for (const n of ["3", "2", "1"]) { ar.simboli(d.clone().add(V(0, 1.6, 0)), n, "#ff4a5a", { n: 1, dim: .6 }); await ar.attendi(280); }
      await ar.proiettile(a.clone().add(V(0, 1.2, 0)), d.clone().add(V(0, .5, 0)), { colore: 0x3adc7a, simbolo: "⚙", dim: .5, arco: .6, dur: 330, ruota: 6 });
      ar.schermo("bianco", 180); ar.esplosione(d, 0xff8a2a, 50, { velocita: 2.8 }); ar.ondaTerra(d, 0x3adc7a, 7); ar.scossa = .5; },
    "senroxy": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8aba4a"); ar.schermo("verde", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .2, .5, 0)), d.clone().add(V((k - 2.5) * .1, .5, 0)), { colore: 0x8aba4a, simbolo: ["🐾", "🦋", "🐦"][k % 3], dim: .4, arco: .4, dur: 300 }); await ar.attendi(90); }
      await ar.attendi(200); ar.esplosione(d, 0x8aba4a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "diegannus": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a3aa8"); ar.schermo("mare", 1900); const d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.linea(d.clone().add(V((k - 2.5) * .35, -.2, 0)), d.clone().add(V((k - 2.5) * .08, .9, 0)), 0x6a3aa8, { dur: 260, spessore: .08, onde: 2 }); ar.esplosione(d, 0x6a3aa8, 6, { velocita: 1.2 }); await ar.attendi(100); }
      ar.esplosione(d, 0x2a6ab8, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "alesmusa": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6ab8"); ar.schermo("viola", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V(0, 1.3, 0)), d.clone().add(V((k - 2.5) * .12, .6, 0)), { colore: k % 2 ? 0xff6ab8 : 0x9a6aff, simbolo: ["♪", "♫", "♬"][k % 3], dim: .45, arco: .5, dur: 300, ruota: 2 }); ar.esplosione(d, 0xff6ab8, 6, { velocita: 1.2 }); await ar.attendi(100); }
      ar.esplosione(d, 0xff6ab8, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "diegarmadon": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e8283e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("buio", 2400); ar.luceScena(0x0a0206, { intensita: .9, dur: 2400 });
      EXTRA.notte(ar, a, 0x6a2aff, 1.4); await ar.scatto(l, { k: .85, andata: 160, ritorno: 0, ruota: .2, colore: 0x6a2aff });
      for (const r of [.4, 2.7, 1.2, 3.6]) { ar.fendente(ALTO(d, .3), { colore: 0xb84aff, scala: 1.6, rot: r }); ar.fermo(60); await ar.attendi(150); }
      await ar.nFulmine(ALTO(d, 4), d, { colore: 0x8a4aff, volte: 2, spessore: 1.3, rami: 3 }); EXTRA.cubi(ar, d, 0x2a2a2a, 1.4); NV.finale(ar, d, 0x8a4aff, 1.4); ar.scossa = .9; },
    "ludorro": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#43d39e"); const d = ar.pos(1 - l); ar.schermo("tempesta", 2400);
      NV.elica(ar, d, { colori: [0x43d39e, 0xc8ffe8, 0xffffff], n: 140, raggio: 1.3, alt: 3.5, dur: 1.3, giri: 6 }); EXTRA.foglie(ar, d, 0x43d39e, 1);
      await ar.salto(1 - l, { h: 2, dur: 900, giri: 2, colore: 0x43d39e }); NV.finale(ar, d, 0x43d39e, 1.3); ar.scossa = .8; },
    "tizcole": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a6a4a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("terremoto", 2400);
      await ar.salto(l, { h: 1.8, dur: 500, giri: 0, sulBersaglio: false, colore: 0x8a6a4a });
      for (let k = 0; k < 3; k++) { ar.nOnda(V(a.x + (d.x - a.x) * (k + 1) / 3, .05, a.z + (d.z - a.z) * (k + 1) / 3), 0xc8a878, 1.5 + k * .4, 600); EXTRA.cubi(ar, a.clone().lerp(d, (k + 1) / 3), 0x8a6a4a, .7); ar.scossa = .5; await ar.attendi(200); }
      NV.finale(ar, d, 0x8a6a4a, 1.4); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = 1; },
    "simoyd": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3adc7a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2300);
      NV.elica(ar, a, { colori: [0x3adc7a, 0xfff0b0], n: 60, dur: .7 }); await ar.nCarica(l, { colore: 0x3adc7a, dur: 500 });
      await ar.nRaggio(ALTO(a, .3), d, { colore: 0x3adc7a, dur: 900, spessore: 1.8 }); ar.simboli(ALTO(d, 1.2), "🐉", "#3adc7a", { n: 1, dim: .7 }); NV.finale(ar, d, 0x3adc7a, 1.4); ar.scossa = .9; },
    "samwu": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8a84a"); const d = ar.pos(1 - l); ar.schermo("fiori", 2100);
      await ar.vortice(l, { giri: 3, dur: 600, colore: 0xd8a84a }); await ar.scatto(l, { k: 1, andata: 150, ritorno: 220, ruota: 0, colore: 0xd8a84a });
      EXTRA.foglie(ar, d, 0xd8a84a, 1); NV.finale(ar, d, 0xd8a84a, 1.1); NV.stordito(ar, d); ar.scossa = .7; },
    "pipthor": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9b4dff"); const d = ar.pos(1 - l); ar.schermo("verde", 2200);
      NV.elica(ar, d, { colori: [0x9b4dff, 0x3adc7a], n: 120, raggio: 1, alt: 2.4, dur: 1.1, giri: 5, dim: .1 }); await ar.attendi(900);
      ar.fendente(ALTO(d, .3), { colore: 0x9b4dff, scala: 1.6 }); NV.finale(ar, d, 0x9b4dff, 1.3); ar.scossa = .8; },
    "ritaxal": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8fc8"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("allarme", 2100);
      forma(ar.px, "runa", ALTO(d, .3), V(0, 0, 0), { col: 0xff8fc8, I: 2, vita: .8, dim: 1 }); await NV.raffica(ar, ALTO(a, .5), d, { col: 0xff8fc8, n: 6, dim: .16, dur: 150, pausa: 60 });
      await ar.scatto(l, { k: 1, andata: 130, ritorno: 200, ruota: .2, colore: 0xffffff }); EXTRA.cubi(ar, d, 0xff8fc8, .8); NV.finale(ar, d, 0xff8fc8, 1.2); ar.scossa = .8; },
    "alessylor": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffa83a"); ar.schermo("oro", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V(0, 1.2, 0)), d.clone().add(V((k - 2.5) * .1, .6, 0)), { colore: [0xff6a1a, 0x6ad8ff, 0x8a6a3a, 0xc8ffd8, 0x5adc5a, 0xffa83a][k], simbolo: "●", dim: .4, arco: .4, dur: 280 }); ar.esplosione(d, 0xffa83a, 6, { velocita: 1.2 }); await ar.attendi(100); }
      ar.esplosione(d, 0xffa83a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "senpheera": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4aba4a"); ar.schermo("verde", 1900); const d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 1.4, 0)), "🐍", "#ffffff", { n: 4, dim: .45 }); for (let k = 0; k < 5; k++) { ar.colonna(d.clone().add(V((k - 2) * .3, 0, 0)), 0x4aba4a, { alt: 1.4, larg: .25 }); await ar.attendi(80); }
      ar.esplosione(d, 0x4aba4a, 50, { velocita: 2.7 }); ar.scossa = .5; },
    "lollkai": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff4a1a"); ar.schermo("inferno", 1900); const d = ar.pos(1 - l);
      await ar.vortice(l, { giri: 4, dur: 700, colore: 0xff4a1a }); await ar.scatto(l, { k: 1, andata: 100, ritorno: 140, ruota: 2, colore: 0xff4a1a });
      ar.colonna(d, 0xff4a1a, { alt: 2.8, larg: 1.1 }); ar.esplosione(d, 0xff8a2a, 55, { velocita: 2.8 }); ar.scossa = .55; },
    "alinya": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4aa8ff"); ar.schermo("mare", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.ondaTerra(a, 0x4aa8ff, 4); await ar.getto(a.clone().add(V(0, 1.2, 0)), d, { colore: 0x4aa8ff, dur: 550, densita: 9, apertura: .4 });
      ar.ondaTerra(d, 0x4aa8ff, 9); ar.esplosione(d, 0x4aa8ff, 55, { velocita: 2.8 }); ar.scossa = .55; },
    "aurakita": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#bfe8ff"); ar.schermo("tempesta", 1800); const d = ar.pos(1 - l);
      for (let k = 0; k < 8; k++) { ar.proiettile(d.clone().add(V(-1.5 + k * .4, 3.6, 0)), d.clone().add(V((k - 3.5) * .1, .4, 0)), { colore: 0xbfe8ff, simbolo: "❄", dim: .35, arco: 0, dur: 300, ruota: 3 }); await ar.attendi(60); }
      await ar.attendi(200); ar.esplosione(d, 0xbfe8ff, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "giuvania": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a4ad8"); ar.schermo("viola", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .2, .8, 0)), d.clone().add(V((k - 2.5) * .1, .4, 0)), { colore: 0x8a7a6a, simbolo: "●", dim: .4, arco: 1, dur: 380, ruota: 2 }); ar.esplosione(d, 0x8a7a6a, 6, { velocita: 1.3 }); await ar.attendi(100); }
      ar.esplosione(d, 0x8a4ad8, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "maurareth": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a5a2a"); ar.schermo("oro", 1800); const d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { await ar.scatto(l, { k: .97, andata: 40, ritorno: 30, ruota: k % 2 ? 1.4 : -1.4, colore: 0x8a5a2a }); ar.esplosione(d, 0xf2c14e, 6, { velocita: 1.3 }); }
      ar.esplosione(d, 0x8a5a2a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "vikyrumi": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b86aff"); ar.schermo("notte", 1800); const d = ar.pos(1 - l);
      await ar.cloni(l, { n: 4, colore: 0xb86aff, dur: 500 }); await ar.teletrasporto(l, { colore: 0xb86aff });
      ar.fendente(d.clone().add(V(0, .7, 0)), { colore: 0xffffff, scala: 1.6 }); ar.esplosione(d, 0xb86aff, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "maurigolem": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8c8c8"); const d = ar.pos(1 - l); ar.luceScena(0x14181c, { intensita: .85, dur: 2300 });
      await ar.crescita(l, { scala: 1.6, dur: 600, colore: 0xc8c8c8 }); await ar.scatto(l, { k: 1, andata: 120, ritorno: 180, ruota: .2, colore: 0xc8c8c8 });
      EXTRA.cubi(ar, d, 0x8a8a8a, 1.3); await ar.salto(1 - l, { h: 3, dur: 700, giri: 1, colore: 0xc8c8c8 });
      EXTRA.cubi(ar, d, 0x5aa83a, 1.6); NV.finale(ar, d, 0xc8c8c8, 1.4); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .9; },
    "pipblaze": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffb02e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("inferno", 2400);
      const P = ar.px; for (let i = 0; i < 6; i++) { const an = i / 6 * Math.PI * 2; forma(P, "cubo", V(a.x + Math.cos(an) * .7, .6 + Math.sin(an * 2) * .2, a.z + Math.sin(an) * .5), V(-Math.sin(an), 0, Math.cos(an)), { col: 0xffd04a, I: 2.2, vita: 1, dim: .16 }); }
      for (let k = 0; k < 5; k++) { ar.proiettile(ALTO(a, .7), d.clone().add(V(casuale(-.3, .3), casuale(0, .4), 0)), { colore: 0xff7a1a, dim: .45, arco: .4, dur: 380 }); await ar.attendi(120); }
      await ar.attendi(300); ar.nFuoco(d.clone().add(V(0, -.2, 0)), { colore: 0xff7a1a, dur: 900, larg: .6 }); EXTRA.cubi(ar, d, 0xffb02e, 1); NV.finale(ar, d, 0xff7a1a, 1.4); ar.scossa = .9; },
    "giulipper": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#5aa83a"); const d = ar.pos(1 - l); ar.schermo("verde", 2300);
      await ar.scatto(l, { k: .85, andata: 260, ritorno: 0, ruota: 0, colore: 0x5aa83a });
      const u = ar._u(l); for (let k = 0; k < 6; k++) { if (u) u.carta.userData.materiali[1].emissive.setHex(k % 2 ? 0xffffff : 0x5aa83a); await ar.attendi(110 - k * 10); }
      if (u) u.carta.userData.materiali[1].emissive.setHex(0xffffff); ar.fermo(150); EXTRA.cubi(ar, d, 0x5aa83a, 1.8); NV.finale(ar, d, 0x5aa83a, 1.8); ar.scossa = 1;
      await ar.anima(1, () => {}); },
    "simender": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b84aff"); const d = ar.pos(1 - l); ar.schermo("buio", 2300); ar.luceScena(0x04000a, { intensita: .9, dur: 2300 });
      for (const x of [-.25, .25]) ar.px.luce.emetti(d.clone().add(V(x, 3, -1)), V(0, 0, 0), { col: 0xb84aff, I: 3, vita: 1, dim: .3, tipo: "bagliore" });
      await ar.attendi(500); await ar.salto(l, { h: 3.2, dur: 700, giri: 0, sulBersaglio: true, colore: 0xb84aff }); EXTRA.cubi(ar, d, 0x1a1a22, 1.4); NV.finale(ar, d, 0xb84aff, 1.4); ar.scossa = 1; },
    "seneleton": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e8e8e8"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("mira", 2100);
      for (let k = 0; k < 8; k++) { ar.proiettile(ALTO(a, .8), d.clone().add(V(casuale(-.5, .5), casuale(0, .4), 0)), { colore: 0xe8e8e8, dim: .18, arco: 1.4, dur: 450 }); await ar.attendi(70); }
      await ar.attendi(400); EXTRA.cubi(ar, d, 0xe8e8e8, 1); NV.finale(ar, d, 0xe8e8e8, 1.2); ar.scossa = .8; },
    "lollother": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3a3a44"); const d = ar.pos(1 - l); ar.schermo("tagli", 2100);
      await ar.salto(l, { h: 1.4, dur: 420, giri: 0, sulBersaglio: true, colore: 0x9b4dff }); ar.fendente(ALTO(d, .3), { colore: 0xffffff, scala: 2, rot: .4 }); ar.fermo(160);
      for (let i = 0; i < 12; i++) forma(ar.px, "stella", ALTO(d, .5), sfera(casuale(1.5, 3)), { col: 0xffffff, I: 2.2, vita: .5, dim: .12 }); EXTRA.cubi(ar, d, 0x3a3a44, 1); NV.finale(ar, d, 0x9b4dff, 1.3); ar.scossa = .9; },
    "alicex": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fd8e8"); const d = ar.pos(1 - l); ar.schermo("terremoto", 2200);
      await NV.pioggia(ar, d, { fo: "cubo", colori: [0x6a6a6a, 0x8a8a8a, 0x5a4a3a], n: 50, alt: 3.2, dur: .9, dim: .22 });
      NV.pioggia(ar, d, { fo: "rombo", colori: [0x4fd8e8], n: 10, alt: 1 }); EXTRA.cubi(ar, d, 0x6a6a6a, 1.2); NV.finale(ar, d, 0x4fd8e8, 1.3); ar.scossa = 1; },
    "ludobrine": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffffff"); ar.schermo("notte", 1800); const d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { await ar.teletrasporto(l, { colore: 0xffffff }); ar.esplosione(d, 0xc86aff, 6, { velocita: 1.3 }); }
      ar.esplosione(d, 0xffffff, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "diegozombie": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#5a8a4a"); ar.schermo("notte", 1900); const d = ar.pos(1 - l);
      await ar.cloni(l, { n: 5, colore: 0x5a8a4a, dur: 600 }); for (let k = 0; k < 4; k++) { await ar.scatto(l, { k: .97, andata: 50, ritorno: 40, ruota: .1, colore: 0x5a8a4a }); ar.esplosione(d, 0x5a8a4a, 7, { velocita: 1.3 }); }
      ar.esplosione(d, 0x5a8a4a, 50, { velocita: 2.7 }); ar.scossa = .5; },
    "tiziglin": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd04a"); ar.schermo("inferno", 1800); const d = ar.pos(1 - l);
      await ar.scatto(l, { k: 1, andata: 160, ritorno: 200, ruota: .3, colore: 0xffd04a }); ar.esplosione(d, 0xffd04a, 50, { velocita: 2.7 }); ar.simboli(d, "✦", "#ffd04a", { n: 4, dim: .3 }); ar.scossa = .5; },
    "ritwitch": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c86aff"); ar.schermo("incanto", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.proiettile(a.clone().add(V((k - 2) * .2, 1.4, 0)), d.clone().add(V((k - 2) * .15, .5, 0)), { colore: [0xc86aff, 0x5adc5a, 0xff6ab8, 0x4ae8e8, 0xffd04a][k], simbolo: "🧪", dim: .4, arco: .7, dur: 330, ruota: 6 }); await ar.attendi(90); }
      await ar.attendi(300); ar.esplosione(d, 0xc86aff, 50, { velocita: 2.7 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .5; },
    "samve": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4ab8e8"); ar.schermo("oro", 1800); const d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(d.clone().add(V((k - 2.5) * .25, 3.4, 0)), d.clone().add(V((k - 2.5) * .12, .4, 0)), { colore: 0x8a5a2a, simbolo: "■", dim: .45, arco: 0, dur: 280 }); await ar.attendi(80); }
      await ar.attendi(200); ar.esplosione(d, 0x8a5a2a, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "alessay": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6ad8ff"); ar.schermo("spazio", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .2, 1.6, 0)), d.clone().add(V((k - 2.5) * .1, .5, 0)), { colore: 0x6ad8ff, simbolo: ["💎", "🍎", "🗝", "⭐", "🔔", "🎵"][k], dim: .4, arco: .6, dur: 320, ruota: 3 }); await ar.attendi(90); }
      await ar.attendi(200); ar.esplosione(d, 0x6ad8ff, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "aurorillager": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#5adc8c"); ar.schermo("oro", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V(0, 1.2, 0)), d.clone().add(V((k - 2.5) * .12, .5, 0)), { colore: 0x5adc8c, simbolo: "◆", dim: .4, arco: .5, dur: 300, ruota: 4 }); ar.esplosione(d, 0x5adc8c, 6, { velocita: 1.2 }); await ar.attendi(100); }
      ar.simboli(d.clone().add(V(0, 1.4, 0)), "×64", "#5adc8c", { n: 1, dim: .5 }); ar.esplosione(d, 0x5adc8c, 45, { velocita: 2.6 }); ar.scossa = .45; },
    "vikyzombie": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#5a8a4a"); ar.schermo("velocita", 1700); const d = ar.pos(1 - l);
      await ar.scatto(l, { k: 1, andata: 60, ritorno: 140, ruota: .1, colore: 0x8a8a8a }); ar.esplosione(d, 0x8a8a8a, 30, { velocita: 2 }); ar.ondaTerra(d, 0x8a8a8a, 6);
      ar.esplosione(d, 0x5a8a4a, 40, { velocita: 2.6 }); ar.scossa = .5; },
    "aurormo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f4f0e8"); const a = ar.pos(l), d = ar.pos(1 - l); ar.luceScena(0xffffff, { intensita: .8, dur: 2300 });
      ar._nColonna(a, 0xffffff, { alt: 3.6, larg: .7, dur: 1000 }); await NV.elica(ar, a, { colori: ARCOBALENO, n: 80, dur: .9 });
      await ar.nRaggio(ALTO(a, .3), d, { colore: 0xffffff, dur: 700, spessore: 1.4 }); ar.nGuscio(d, 0xffffff, 2.2, 500);
      NV.pioggia(ar, d, { fo: "cubo", colori: [0xf4f0e8, 0xd8d4cc, 0xffffff], n: 26, alt: 3 }); EXTRA.vernice(ar, d, 0xffffff, 1); NV.finale(ar, d, 0xffffff, 1.3); ar.scossa = .7; },
    "pipscuro": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3a3a44"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("buio", 2400); ar.luceScena(0x010102, { intensita: .95, dur: 2400 });
      ar.nGetto(ALTO(a, .5), d, { colore: 0x0a0a0e, dur: 800 }); await ar.attendi(700);
      const P = ar.px; for (let i = 0; i < 26; i++) forma(P, "goccia", ALTO(d, .4), sfera(casuale(2, 4)).add(V(0, 2, 0)), { col: 0x0a0a10, vita: .9, dim: .14, g: 8 });
      P.luce.emetti(d.clone().add(V(0, 3, -1)), V(0, 0, 0), { col: 0xfff6d0, I: 2, vita: 1.4, dim: 1.2, tipo: "bagliore" }); NV.finale(ar, d, 0x8a8aa0, 1.2); ar.simboli(ALTO(d, 1), "⬇", "#b84aff", { n: 3, dim: .4 }); ar.scossa = .7; },
    "lolloblitz": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2a8adf"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("tempesta", 2400); ar.luceScena(0x02060e, { intensita: .9, dur: 2400 });
      await ar.nCarica(l, { colore: 0x4fc3ff, dur: 600 });
      for (let k = 0; k < 5; k++) { ar.nFulmine(k % 2 ? ALTO(a, .5) : d.clone().add(V(casuale(-1, 1), 4.5, 0)), d, { colore: 0x4fc3ff, volte: 1, spessore: 1, rami: 2 }); await ar.attendi(130); }
      NV.finale(ar, d, 0x2a8adf, 1.5); ar.scossa = 1; },
    "mauzzurro": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2a8adf"); const d = ar.pos(1 - l); ar.schermo("mare", 2200);
      NV.elica(ar, d, { colori: [0x2a8adf, 0x9ad8ff, 0xffffff], fo: "goccia", n: 80, dur: 1, dim: .1 }); ar.nOnda(V(d.x, .04, d.z), 0x2a8adf, 3, 900); await ar.attendi(700);
      EXTRA.mare(ar, d, 0x2a8adf, 1.3); NV.finale(ar, d, 0x2a8adf, 1.2); NV.stordito(ar, d); ar.scossa = .8; },
    "giulilla": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b88aff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("luna", 2200);
      ar.px.luce.emetti(d.clone().add(V(0, 3, -1)), V(0, 0, 0), { col: 0xd8c8ff, I: 2.2, vita: 1.6, dim: 1.3, tipo: "bagliore" }); NV.elica(ar, d, { colori: [0xb88aff, 0xd8c8ff], fo: "petalo", n: 60, dur: 1, dim: .1 });
      await ar.attendi(800); NV.finale(ar, d, 0xb88aff, 1.2); NV.stordito(ar, d); ar.scossa = .6; },
    "simoborg": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8a0a2a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("luna", 2200); ar.luceScena(0x0a0204, { intensita: .9, dur: 2200 });
      const luna = d.clone().add(V(0, 3, -1)); ar.px.luce.emetti(luna, V(0, 0, 0), { col: 0xff2e46, I: 2.4, vita: 1.6, dim: 1.4, tipo: "bagliore" }); await ar.attendi(500);
      await ar.nRaggio(luna, d, { colore: 0xd8283a, dur: 700, spessore: 1.3 }); EXTRA.mare(ar, d, 0x8a0a2a, .8); NV.finale(ar, d, 0x8a0a2a, 1.3); ar.scossa = .8; },
    "vikfuchsia": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3aa8"); const d = ar.pos(1 - l); ar.schermo("fiori", 2200); ar.luceScena(0x1a0610, { intensita: .7, dur: 2200 });
      NV.elica(ar, d, { colori: [0xff3aa8, 0xff8fc8, 0xffd04a], fo: "petalo", n: 80, raggio: 1.2, dur: 1, dim: .14 }); await ar.attendi(700); EXTRA.sakura(ar, d, 0xff3aa8, 1.2); NV.finale(ar, d, 0xff3aa8, 1.3); ar.scossa = .7; },
    "diegosa": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8fb8"); ar.schermo("corona", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 1.9, 0)), "🌅", "#ffffff", { n: 1, dim: .8 }); await ar.scatto(l, { k: 1, andata: 130, ritorno: 150, ruota: .6, colore: 0xff8fb8 });
      ar.fendente(d, { colore: 0x3a8a3a, scala: 1.3 }); ar.esplosione(d, 0xff8fb8, 60, { velocita: 2.9 }); ar.simboli(d, "🌹", "#ffffff", { n: 3, dim: .35 }); ar.scossa = .5; },
    "ritavola": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9b4dff"); ar.schermo("viola", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.pioggia(d, { colore: 0xb88aff, n: 30, dur: 1000, larg: 1.3 }); for (let k = 0; k < 4; k++) { ar.simboli(d.clone().add(V((k - 1.5) * .3, 2, 0)), "❀", "#c8a0ff", { n: 1, dim: .4 }); await ar.attendi(150); }
      await ar.attendi(250); ar.esplosione(d, 0x9b4dff, 60, { velocita: 2.8 }); ar.simboli(d, "⬇", "#c8a0ff", { n: 2, dim: .4 }); ar.scossa = .45; },
    "samuarancio": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff9a1f"); ar.schermo("sole", 1900); ar.luceScena(0x8a3a0a, { intensita: .6, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 2.1, 0)), "☀", "#ffd27a", { n: 1, dim: 1 }); for (let k = 0; k < 5; k++) { ar.proiettile(a.clone().add(V((k - 2) * .2, 1.2, 0)), d.clone().add(V((k - 2) * .12, .3, 0)), { colore: 0xff9a1f, simbolo: "🍊", dim: .5, arco: .6, dur: 340, ruota: 6 }); await ar.attendi(100); }
      await ar.attendi(260); ar.esplosione(d, 0xff9a1f, 60, { velocita: 2.9 }); ar.esplosione(d, 0xff4a1a, 30, { velocita: 2.3 }); ar.scossa = .5; },
    "ludovirde": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3fe0c0"); ar.schermo("mare", 1900); ar.luceScena(0x0a4a4a, { intensita: .65, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 10; k++) ar.simboli(a.clone().add(V((Math.random() - .5) * 2, Math.random() * .5, 0)), "○", "#9affe8", { n: 1, dim: .25, su: 2 });
      await ar.attendi(300); await ar.raggio(a.clone().add(V(0, 1.1, 0)), d, { colore: 0x3fe0c0, spessore: .18, dur: 450 }); ar.ondaTerra(d, 0x3fe0c0, 7);
      ar.esplosione(d, 0x3fe0c0, 65, { velocita: 3 }); ar.scossa = .5; },
    "alessiallo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd21a"); ar.schermo("sole", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .18, 1.1, 0)), d.clone().add(V((k - 2.5) * .1, .3, 0)), { colore: 0xffd21a, simbolo: "🌻", dim: .45, arco: .5, dur: 320, ruota: 5 }); await ar.attendi(90); }
      await ar.attendi(240); ar.esplosione(d, 0xffd21a, 55, { velocita: 2.8 }); ar.scossa = .45; },
    "aliverde": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3adc7a"); ar.schermo("verde", 1800); ar.luceScena(0x0a4a2a, { intensita: .6, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.orbita(1 - l, { colore: 0xe8ff7a, testo: "✦", n: 10, dur: 900, raggio: 1.1 }); ar.getto(a.clone().add(V(0, 1, 0)), d, { colore: 0x3adc7a, dur: 450, densita: 6 }); await ar.attendi(400);
      ar.esplosione(d, 0x3adc7a, 55, { velocita: 2.8 }); ar.simboli(d, "⚡", "#e8ff7a", { n: 1, dim: .4 }); ar.scossa = .45; },
    "tizianverde": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#8ad83a"); ar.schermo("verde", 1700); const d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.fendente(d.clone().add(V((k % 2 ? .2 : -.2), .1 * k, 0)), { colore: k % 2 ? 0xa6e22e : 0x3a8a1a, scala: 1 }); ar.simboli(d, "🍃", "#ffffff", { n: 1, dim: .3 }); await ar.attendi(110); }
      ar.esplosione(d, 0x8ad83a, 55, { velocita: 2.8 }); ar.scossa = .45; },
    "seneocra": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8902a"); ar.schermo("polvere", 1700); ar.luceScena(0x6a3a0a, { intensita: .55, dur: 1700 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 2, 0)), "🌅", "#ffffff", { n: 1, dim: .8 }); await ar.ondaTerra(a, 0xc8902a, 4); await ar.raggio(a.clone().add(V(0, 1, 0)), d, { colore: 0xe8b04a, spessore: .14, dur: 380 });
      ar.esplosione(d, 0xc8902a, 55, { velocita: 2.8 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .45; },
    "lollimpo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffa07a"); const d = ar.pos(1 - l); ar.luceScena(0x1a120c, { intensita: .6, dur: 2400 });
      for (let k = 0; k < 3; k++) { EXTRA.nuvole(ar, d.clone().add(V(0, -.3 + k * .2, 0)), 0xffffff, 1.2); await ar.attendi(220); }
      ar.simboli(ALTO(d, 1), "💤", "#ffffff", { n: 3, dim: .4 }); await ar.anima(500, t => { const u = ar._u(1 - l); if (u) u.gruppo.position.y = d.y - Math.sin(t * Math.PI) * .45; });
      EXTRA.bolle(ar, d, 0xffe0c8, 1.2); NV.finale(ar, d, 0xffa07a, 1.1); ar.scossa = .5; },
    "vikyber": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#38e0ff"); const d = ar.pos(1 - l); ar.schermo("codice", 2300);
      for (let k = 0; k < 5; k++) { EXTRA.glitch(ar, d, 0x38e0ff, .8); forma(ar.px, "croce", ALTO(d, casuale(.2, 1)).add(V(casuale(-.6, .6), 0, .3)), V(0, 0, 0), { col: 0xff2e46, I: 2.2, vita: .5, dim: .35 }); await ar.attendi(160); }
      EXTRA.pixel(ar, d, 0x38e0ff, 1.3); NV.finale(ar, d, 0x38e0ff, 1.3); ar.scossa = .8; },
    "pipposeidon": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fb8ff"); const d = ar.pos(1 - l); ar.schermo("mare", 2400);
      await NV.pioggia(ar, d, { fo: "goccia", colori: [0x4fb8ff, 0x9ad8ff, 0xffffff], n: 70, larg: .9, alt: 3.2, dur: 1.2, dim: .1 });
      EXTRA.bolle(ar, d, 0x9ad8ff, 1.5); ar.simboli(ALTO(d, 1.2), "🦆", "#ffd90f", { n: 1, dim: .5 }); NV.finale(ar, d, 0x4fb8ff, 1.2); EXTRA.mare(ar, d, 0x4fb8ff, 1); ar.scossa = .7; },
    "alicronos": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8a86a"); const d = ar.pos(1 - l); ar.schermo("incanto", 2300);
      forma(ar.px, "runa", ALTO(d, .4), V(0, 0, 0), { col: 0xc8a86a, I: 2.2, vita: 1.4, dim: 1.6 }); ar.fermo(500); await ar.attendi(700);
      NV.pioggia(ar, d, { fo: "cubo", colori: [0xe8d8a8], n: 40, larg: .3, alt: 2, dim: .05 }); await ar.attendi(400); NV.finale(ar, d, 0xc8a86a, 1.2); NV.stordito(ar, d); ar.scossa = .6; },
    "maurizap": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9aff3a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("terremoto", 2100);
      for (let k = 0; k < 4; k++) { ar.nGuscio(ALTO(a.clone().lerp(d, k / 3), .4), 0x9aff3a, .9 + k * .2, 400); await ar.attendi(140); }
      EXTRA.tossico(ar, d, 0x9aff3a, 1); NV.brucia(ar, d); NV.finale(ar, d, 0x9aff3a, 1.2); ar.scossa = .9; },
    "diegigante": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8fc8"); const d = ar.pos(1 - l); ar.schermo("fiori", 2100);
      await ar.scatto(l, { k: .7, andata: 200, ritorno: 0, ruota: 1.2, colore: 0xff8fc8 }); await ar.salto(l, { h: 1.2, dur: 400, giri: 2, sulBersaglio: true, colore: 0xff8fc8 });
      EXTRA.fumetto(ar, d, 0xff8fc8, 1); EXTRA.stelle(ar, d, 0xffd04a, 1); NV.finale(ar, d, 0xff8fc8, 1.2); ar.scossa = .8; },
    "samufi": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fa8ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("codice", 2100);
      for (let k = 0; k < 3; k++) { forma(ar.px, "runa", ALTO(d, 1.3), V(0, 0, 0), { col: 0x4fa8ff, I: 2, vita: .4, dim: .4 + k * .3, ritardo: k * .1 }); }
      await ar.attendi(400); forma(ar.px, "croce", ALTO(d, 1.3), V(0, 0, 0), { col: 0xff2e46, I: 2.2, vita: .8, dim: .6 }); EXTRA.glitch(ar, d, 0x4fa8ff, 1); NV.ruba(ar, d, a, 0x4fa8ff); NV.finale(ar, d, 0x4fa8ff, 1.1); ar.scossa = .6; },
    "alessietra": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#a88aff"); ar.schermo("viola", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V(0, 1.2 + (k % 3) * .2, 0)), d.clone().add(V((k - 2.5) * .12, .3, 0)), { colore: 0x3fa8ff, simbolo: "✓✓", dim: .4, arco: .3, dur: 300 }); await ar.attendi(90); }
      await ar.attendi(240); ar.simboli(d.clone().add(V(0, 1.7, 0)), "…", "#ffffff", { n: 1, dim: .8 }); ar.esplosione(d, 0x3fa8ff, 55, { velocita: 2.8 }); ar.scossa = .45; },
    "simondo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8a84a"); ar.schermo("ubriaco", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (const [k, cibo] of ["🍕", "🍔", "🍟", "🌭", "🍝"].entries()) { ar.proiettile(a.clone().add(V(0, 1, 0)), d.clone().add(V((k - 2) * .14, .3, 0)), { colore: 0xd8a84a, simbolo: cibo, dim: .5, arco: .5, dur: 340, ruota: 5 }); await ar.attendi(110); }
      await ar.attendi(250); ar.simboli(d, "🤢", "#ffffff", { n: 1, dim: .6, su: 1.4 }); ar.esplosione(d, 0xa6e22e, 50, { velocita: 2.6 }); ar.scossa = .45; },
    "giulimbuto": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#a88aff"); ar.schermo("incanto", 1900); ar.luceScena(0x3a1a6a, { intensita: .6, dur: 1900 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 1.8, 0)), "DOV'È FINITO?", "#ffe08a", { n: 1, dim: .5 });
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .2, 1.3, 0)), d.clone().add(V((k - 2.5) * .1, .3, 0)), { colore: 0xa88aff, simbolo: ["🔑", "🧦", "🎧", "📺", "👓", "💍"][k], dim: .4, arco: .5, dur: 300, ruota: 9 }); await ar.attendi(95); }
      await ar.vortice(1 - l, { giri: 2, dur: 500, colore: 0xa88aff }); ar.esplosione(d, 0xa88aff, 55, { velocita: 2.8 }); ar.scossa = .45; },
    "tizifone": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7a3aa8"); ar.schermo("dorato", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (const [k, t] of ["ERA TARDI", "MI SCADEVA IL TELEFONO", "È COLPA DEL WI-FI!"].entries()) { ar.simboli(a.clone().add(V(0, 1.4 + k * .3, 0)), t, "#ffe08a", { n: 1, dim: .4 + k * .06 }); await ar.attendi(300); }
      await ar.scatto(l, { k: 1, andata: 130, ritorno: 140, ruota: .5, colore: 0x7a3aa8 }); ar.lampo(0xffffff, 6, d);
      ar.esplosione(d, 0x7a3aa8, 55, { velocita: 2.8 }); ar.esplosione(d, 0xf2e2b0, 25, { velocita: 2 }); ar.scossa = .45; },
    "auroronfla": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8a8ff"); ar.schermo("luna", 1800); ar.luceScena(0x2a2a5a, { intensita: .6, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { ar.proiettile(a.clone().add(V(0, .6, (k - 1) * .3)), d.clone().add(V((k - 1) * .2, .3, 0)), { colore: 0xffffff, simbolo: "🐑", dim: .55, arco: .7, dur: 420 }); await ar.attendi(170); }
      await ar.attendi(250); ar.simboli(d.clone().add(V(0, 1.5, 0)), "ZZZ", "#ffffff", { n: 1, dim: .7 }); ar.esplosione(d, 0xc8a8ff, 50, { velocita: 2.5 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .4; },
    "ludosbadiglio": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9b6ac8"); ar.schermo("notte", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a.clone().add(V(0, 1.6, 0)), "LETARGO", "#c8a8ff", { n: 1, dim: .55 }); await ar.salto(l, { h: 1.6, dur: 650, giri: 0, colore: 0x9b6ac8 });
      ar.ondaTerra(d, 0x9b6ac8, 8); ar.esplosione(d, 0x9b6ac8, 60, { velocita: 2.8 }); ar.simboli(d, "💤", "#ffffff", { n: 3, dim: .4, su: 1.3 }); ar.scossa = .55; },
    "ricaos": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7ab8"); ar.schermo("tempesta", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 1.8, 0)), "CAOS!", "#ffe08a", { n: 1, dim: .6 });
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .15, 1.1, 0)), d.clone().add(V((k - 2.5) * .12, .3, 0)), { colore: 0xff7ab8, simbolo: ["🧦", "👕", "🍽", "🧹", "📦", "🧸"][k], dim: .45, arco: .5, dur: 300, ruota: 8 }); await ar.attendi(85); }
      await ar.attendi(220); ar.esplosione(d, 0xff7ab8, 55, { velocita: 2.8 }); ar.scossa = .45; },
    "senevolta": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#a88aff"); ar.schermo("viola", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (const [k, t] of ["TROPPO STRESS", "NON È GIUSTO", "UFFA!!"].entries()) { ar.simboli(a.clone().add(V(0, 1.4 + k * .3, 0)), t, "#ffffff", { n: 1, dim: .42 + k * .05 }); await ar.attendi(280); }
      await ar.scatto(l, { k: 1, andata: 120, ritorno: 140, ruota: .6, colore: 0xa88aff }); ar.lampo(0xffffff, 6, d);
      ar.esplosione(d, 0xa88aff, 55, { velocita: 2.8 }); ar.simboli(d, "🎭", "#ffffff", { n: 2, dim: .4 }); ar.scossa = .45; },
    "samuruele": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e84a7f"); const d = ar.pos(1 - l); ar.schermo("tagli", 2200); ar.luceScena(0x1a0610, { intensita: .8, dur: 2400 });
      NV.elica(ar, d, { colori: [0xffb8d8, 0xff8fb8, 0xffe0ee], fo: "petalo", n: 90, raggio: 1.3, dur: 1.4, dim: .14 });
      await ar.teletrasporto(l, { colore: 0xffb8d8, dietro: true });
      for (let k = 0; k < 8; k++) { ar.fendente(ALTO(d, casuale(-.2, .6)), { colore: 0xffffff, scala: casuale(1, 1.6), rot: Math.random() * Math.PI, dur: 220 }); ar.fermo(30); await ar.attendi(90); }
      await ar.attendi(200); EXTRA.sakura(ar, d, 0xe84a7f, 1.6); NV.finale(ar, d, 0xe84a7f, 1.3); ar.scossa = .8; },
    "lollorochi": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("luna", 2600); ar.luceScena(0x100204, { intensita: .9, dur: 2600 });
      for (let k = 0; k < 8; k++) { const da = a.clone().add(V((k - 3.5) * .35, 2 + Math.sin(k) * .4, -.6)); ar.nGetto(da, d.clone().add(V((k - 3.5) * .1, .2, 0)), { colore: k % 2 ? 0xff3a1a : 0xff8a1a, dur: 380 }); await ar.attendi(110); }
      await ar.attendi(300); EXTRA.inferno(ar, d, 0xff3a1a, 1.4); NV.finale(ar, d, 0xd8283a, 1.5); ar.scossa = 1; },
    "tizunagi": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fb8ff"); const d = ar.pos(1 - l); ar.schermo("mare", 2400);
      await ar.proiettile(ALTO(d, 4), ALTO(d, -.2), { colore: 0xfff0b0, dim: .4, arco: 0, dur: 400 }); ar.fermo(120);
      ar.nOnda(V(d.x, .04, d.z), 0x4fb8ff, 3.5, 1000); EXTRA.mare(ar, d, 0x4fb8ff, 1.6); NV.pioggia(ar, d, { fo: "cubo", colori: [0x6f8f3a, 0x8a6a4a], n: 18, alt: .1 }); NV.finale(ar, d, 0x4fb8ff, 1.3); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .9; },
    "diegami": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f2c14e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("tempesta", 2300); ar.luceScena(0x06060a, { intensita: .9, dur: 2300 });
      for (let i = 0; i < 8; i++) { const an = i / 8 * Math.PI * 2; forma(ar.px, "bolla", ALTO(a, 1.1).add(V(Math.cos(an) * .8, Math.sin(an) * .5, 0)), V(0, 0, 0), { col: 0xf2c14e, I: 2.2, vita: 1.2, dim: .3 }); }
      await ar.attendi(400); for (let k = 0; k < 3; k++) { ar.nFulmine(d.clone().add(V(casuale(-.8, .8), 4.5, 0)), d, { colore: 0xfff0b0, volte: 1, spessore: 1.1, rami: 3 }); await ar.attendi(160); }
      EXTRA.sakura(ar, d, 0xf2c14e, .6); NV.finale(ar, d, 0xf2c14e, 1.4); ar.scossa = 1; },
    "aurokitsune": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#4fc3ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("luna", 2300);
      for (let k = 0; k < 9; k++) { const an = (k - 4) * .25; ar.proiettile(ALTO(a, .6).add(V(Math.sin(an) * .8, Math.cos(an) * .4, -.2)), d.clone().add(V(casuale(-.3, .3), casuale(0, .4), 0)), { colore: 0x4fc3ff, dim: .4, arco: .6, dur: 450 }); await ar.attendi(70); }
      await ar.attendi(400); EXTRA.sakura(ar, d, 0x4fc3ff, 1); ar.nFuoco(d.clone().add(V(0, -.2, 0)), { colore: 0x4fc3ff, dur: 700, larg: .5 }); NV.finale(ar, d, 0x4fc3ff, 1.3); ar.scossa = .8; },
    "maurioni": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); const d = ar.pos(1 - l); ar.schermo("inferno", 2200);
      await ar.crescita(l, { scala: 1.6, dur: 550, colore: 0xd8283a }); await ar.salto(l, { h: 2, dur: 550, giri: 0, sulBersaglio: true, colore: 0xd8283a });
      ar.fendente(ALTO(d, .3), { colore: 0x3a3a44, scala: 2, rot: 1.2 }); ar.fermo(120); NV.brucia(ar, d); EXTRA.sakura(ar, d, 0xd8283a, .6); NV.finale(ar, d, 0xd8283a, 1.4); ar.scossa = 1; },
    "simotengu": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3a3a44"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("tempesta", 2200);
      for (let i = 0; i < 20; i++) forma(ar.px, "petalo", ALTO(a, casuale(.4, 1.4)).add(sfera(.4)), d.clone().sub(a).multiplyScalar(1.7).add(sfera(.8)), { col: 0x1a1a22, vita: .6, dim: .2, ritardo: i * .03 });
      await ar.salto(l, { h: 2.2, dur: 600, giri: 1, sulBersaglio: true, colore: 0x3a3a44 }); NV.ruba(ar, d, a); EXTRA.sakura(ar, d, 0x3a3a44, .8); NV.finale(ar, d, 0x6a6a7a, 1.2); ar.scossa = .8; },
    "alikami": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffe8c0"); ar.schermo("dorato", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.colonna(a, 0xffe8c0, { alt: 3 }); await ar.raggio(a.clone().add(V(0, 1, 0)), d, { colore: 0xffe8c0, spessore: .18, dur: 380 });
      ar.esplosione(d, 0xffe8c0, 55, { velocita: 2.6 }); ar.simboli(d, "✿", "#ffb8cc", { n: 5, dim: .35, su: 1.3 }); ar.scossa = .35; },
    "giulyokai": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6ab8ff"); ar.schermo("notte", 2000); ar.luceScena(0x0a1a3a, { intensita: .7, dur: 2000 }); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 1.7, 0)), "百鬼夜行", "#6ab8ff", { n: 1, dim: .55 });
      for (let k = 0; k < 6; k++) { ar.proiettile(a.clone().add(V((k - 2.5) * .3, 1.2, 0)), d.clone().add(V((k - 2.5) * .15, .3, 0)), { colore: 0x6ab8ff, simbolo: ["👻", "🏮", "👹"][k % 3], dim: .45, arco: .4, dur: 340 }); await ar.attendi(100); }
      await ar.attendi(200); ar.esplosione(d, 0x6ab8ff, 55, { velocita: 2.6 }); ar.scossa = .4; },
    "ludoninja": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3a3a46"); ar.schermo("buio", 1800); ar.luceScena(0x000000, { intensita: .6, dur: 1800 }); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.teletrasporto(l, { colore: 0x3a3a46 }); ar.simboli(d.clone().add(V(0, 1.6, 0)), "忍", "#ffffff", { n: 1, dim: .8 });
      for (let k = 0; k < 3; k++) { ar.fendente(d, { colore: 0xd8283a, scala: 1.1 }); await ar.attendi(140); }
      ar.esplosione(d, 0xd8283a, 55, { velocita: 2.8 }); ar.scossa = .45; },
    "alesshogun": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8a24a"); ar.schermo("tagli", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.cloni(l, { n: 4, colore: 0xd8283a, dur: 700 });
      for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .96, andata: 60, ritorno: 50, ruota: k % 2 ? .6 : -.6, colore: 0xc8a24a }); ar.fendente(d, { colore: 0xffe8a0, scala: 1.1 }); }
      ar.esplosione(d, 0xc8a24a, 60, { velocita: 2.8 }); ar.scossa = .5; },
    "ritamiko": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8283a"); ar.schermo("bianco", 300); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 1.6, 0)), "祓", "#ffffff", { n: 1, dim: .8 }); await ar.attendi(300);
      await ar.raggio(a.clone().add(V(0, .9, 0)), d, { colore: 0xffffff, spessore: .16, dur: 360 }); ar.esplosione(d, 0xffffff, 50, { velocita: 2.6 }); ar.simboli(d, "✦", "#ffb8cc", { n: 4, dim: .35, su: 1.3 }); ar.scossa = .35; },
    "pipsuki": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#a8784a"); ar.schermo("festa", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(a, "💨", "#ffffff", { n: 3, dim: .5 }); await ar.crescita(l, { scala: 1.6, dur: 600 });
      ar.simboli(d.clone().add(V(0, 1.6, 0)), "化け狸", "#ffd04a", { n: 1, dim: .6 }); await ar.scatto(l, { k: .95, andata: 120, ruota: .4, colore: 0xa8784a });
      ar.esplosione(d, 0xa8784a, 50, { velocita: 2.6 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .4; },
    "seneko": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e84a7f"); ar.schermo("fiori", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.salto(l, { h: 1.6, dur: 450, giri: 0, colore: 0xe84a7f });
      for (let k = 0; k < 6; k++) { ar.proiettile(d.clone().add(V((k - 2.5) * .35, 4, 0)), d.clone().add(V((k - 2.5) * .15, .2, 0)), { colore: 0xe8e8f0, simbolo: "➶", dim: .4, arco: 0, dur: 360 }); await ar.attendi(90); }
      await ar.attendi(200); ar.esplosione(d, 0xe84a7f, 50, { velocita: 2.6 }); ar.scossa = .35; },
    "vikitsune": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8a3a"); ar.schermo("incanto", 1700); const d = ar.pos(1 - l);
      await ar.cloni(l, { n: 5, colore: 0xff8a3a, dur: 700 });
      for (let k = 0; k < 5; k++) { ar.esplosione(d.clone().add(V((k - 2) * .2, .3, 0)), 0xff8a3a, 14, { velocita: 1.6 }); await ar.attendi(110); }
      ar.simboli(d.clone().add(V(0, 1.5, 0)), "🦊", "#ffffff", { n: 1, dim: .7 }); ar.esplosione(d, 0xffb070, 40, { velocita: 2.4 }); ar.scossa = .35; },
    "dieghunter": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e0552e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("mira", 2200);
      for (let k = 0; k < 3; k++) { await ar.proiettile(ALTO(a, .6), d.clone().add(V((k - 1) * .25, .3, 0)), { colore: 0xffe0b0, dim: .2, arco: 0, dur: 160 }); ar.fermo(80); ar.nEsplosione(d, 0xe0552e, .6, { fumo: false, fermo: false }); await ar.attendi(220); }
      EXTRA.tossico(ar, d, 0x9aff3a, 1.3); NV.finale(ar, d, 0xe0552e, 1.3); ar.scossa = .8; },
    "pipscience": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dff5a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("verde", 2400); ar.luceScena(0x040a02, { intensita: .9, dur: 2400 });
      await ar.proiettile(ALTO(a, .8), d, { colore: 0x7dff5a, simbolo: "🧪", dim: .45, arco: 1.2, dur: 550, ruota: .3 });
      EXTRA.tossico(ar, d, 0x7dff5a, 1.6); NV.elica(ar, d, { col: 0x7dff5a, n: 50, dur: .8, raggio: 1 }); await ar.attendi(400); NV.finale(ar, d, 0x7dff5a, 1.3); ar.simboli(ALTO(d, 1), "⬇", "#b84aff", { n: 3, dim: .4 }); ar.scossa = .8; },
    "ritageddon": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9aff3a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("rosso", 2400); ar.luceScena(0x0a0402, { intensita: .9, dur: 2400 });
      for (let k = 0; k < 3; k++) { await ar.proiettile(ALTO(a, .6), d.clone().add(V((k - 1) * .25, .3, 0)), { colore: 0x9aff3a, dim: .22, arco: .1, dur: 200 }); ar.nEsplosione(d, 0xff7a1a, .6, { fermo: false }); await ar.attendi(120); }
      for (let i = 0; i < 4; i++) ar.nFuoco(d.clone().add(V((i - 1.5) * .6, -.3, casuale(-.3, .3))), { colore: 0xff5a1a, dur: 900, larg: .3, forza: .7 });
      EXTRA.tossico(ar, d, 0x9aff3a, 1.4); await ar.attendi(400); NV.finale(ar, d, 0xff5a1a, 1.5); ar.scossa = 1; },
    "alesshack": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9aff3a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("codice", 2200);
      EXTRA.glitch(ar, d, 0x9aff3a, 1); await ar.attendi(300); NV.ruba(ar, d, a, 0x9aff3a); EXTRA.tossico(ar, d, 0x9aff3a, .8); await ar.attendi(500); NV.finale(ar, d, 0x9aff3a, 1.1); ar.scossa = .7; },
    "maurizomb": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a6a5a"); const d = ar.pos(1 - l); ar.schermo("terremoto", 2200);
      await ar.salto(l, { h: 2.4, dur: 600, giri: 0, sulBersaglio: true, colore: 0x6a6a5a }); ar.nOnda(V(d.x, .04, d.z), 0x9aa3ad, 3.5, 800);
      EXTRA.cubi(ar, d, 0x6a6a5a, 1.5); EXTRA.tossico(ar, d, 0x6a6a5a, .6); NV.finale(ar, d, 0x9aa3ad, 1.4); ar.scossa = 1; },
    "tizianator": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7a1a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("inferno", 2200);
      await ar.nGetto(ALTO(a, .4), d, { colore: 0xff7a1a, dur: 900 }); await NV.raffica(ar, ALTO(a, .4), d, { col: 0xffd27a, n: 5, dim: .14, dur: 140, pausa: 60 });
      NV.brucia(ar, d); NV.finale(ar, d, 0xff7a1a, 1.3); ar.scossa = .9; },
    "vikydead": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a6a5a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("mira", 2200); ar.luceScena(0x040404, { intensita: .8, dur: 2200 });
      forma(ar.px, "runa", ALTO(d, .4), V(0, 0, 0), { col: 0xff2e46, I: 2.2, vita: 1, dim: .9 }); await ar.attendi(800);
      await ar.proiettile(ALTO(a, .5), ALTO(d, .4), { colore: 0xffffff, dim: .15, arco: 0, dur: 100 }); ar.fermo(170); EXTRA.tossico(ar, d, 0x9aff3a, .6); NV.finale(ar, d, 0x9aa3ad, 1.4); ar.scossa = 1; },
    "alizombie": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a8a4a"); ar.schermo("contagio", 1700); const d = ar.pos(1 - l);
      await ar.cloni(l, { n: 4, colore: 0x6a8a4a, dur: 700 }); for (let k = 0; k < 5; k++) { ar.esplosione(d.clone().add(V((k - 2) * .2, .3, 0)), 0x6a8a4a, 14, { velocita: 1.6 }); await ar.attendi(110); } ar.esplosione(d, 0xb02a1a, 40, { velocita: 2.4 }); ar.scossa = .4; },
    "auroravive": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3a3a"); ar.schermo("bianco", 300); const d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(0, 1.4, 0)), "LIBERA!", "#ffffff", { n: 1, dim: .6 }); await ar.attendi(350);
      for (let k = 0; k < 2; k++) { await ar.fulmine(d.clone().add(V(0, 2.5, 0)), d, { colore: 0x9ad8ff, volte: 1, spessore: 2 }); ar.lampo(0x9ad8ff, 7, d); await ar.attendi(150); }
      ar.esplosione(d, 0x9ad8ff, 50, { velocita: 2.6 }); ar.scossa = .4; },
    "lollivor": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e0552e"); ar.schermo("tagli", 1500); const d = ar.pos(1 - l);
      ar.simboli(ar.pos(l), "SOPRAVVIVO!", "#ffffff", { n: 1, dim: .55 }); for (let k = 0; k < 3; k++) await ar.scatto(l, { k: .95, andata: 70, ritorno: 60, ruota: k % 2 ? .6 : -.6, colore: 0xe0552e });
      ar.esplosione(d, 0xe0552e, 60, { velocita: 2.8 }); ar.scossa = .5; },
    "simopter": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a7a5a"); ar.schermo("velocita", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.simboli(d.clone().add(V(-1.2, 2.2, 0)), "🚁", "#ffffff", { n: 1, dim: 1, verso: d.clone().add(V(1.2, 2.2, 0)), durata: 900 });
      for (let k = 0; k < 6; k++) { ar.proiettile(d.clone().add(V((k - 2.5) * .3, 2.4, 0)), d.clone().add(V((k - 2.5) * .2, 0, 0)), { colore: 0xffd890, dim: .14, arco: 0, dur: 200 }); await ar.attendi(90); }
      ar.esplosione(d, 0xe0552e, 55, { velocita: 2.8 }); ar.ondaTerra(d, 0xc8c8d0, 7); ar.scossa = .45; },
    "giulimort": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e0552e"); ar.schermo("velocita", 1500); const d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .95, andata: 60, ritorno: 50, ruota: k % 2 ? .5 : -.5, colore: 0xe0552e }); ar.fendente(d, { colore: 0xdfe8ff, scala: 1 }); }
      ar.esplosione(d, 0x6a5a4a, 40, { velocita: 2.4 }); ar.esplosione(d, 0xe0552e, 25, { velocita: 2 }); ar.scossa = .35; },
    "ludovirus": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dd8ff"); ar.schermo("laser", 1600); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.orbita(l, { colore: 0x7dd8ff, testo: "✈", n: 6, dur: 500, raggio: 1.1 });
      for (let k = 0; k < 6; k++) { ar.raggio(a.clone().add(V((k - 2.5) * .25, 1.6, 0)), d.clone().add(V((k - 2.5) * .15, .3, 0)), { colore: 0xff3a2a, spessore: .03, dur: 160 }); await ar.attendi(90); }
      ar.esplosione(d, 0x7dd8ff, 45, { velocita: 2.6 }); ar.esplosione(d, 0xff6a1a, 25, { velocita: 2 }); ar.scossa = .4; },
    "samudead": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e0552e"); ar.schermo("mira", 1700); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.attendi(500); ar.lampo(0xffffff, 8, a); await ar.raggio(a.clone().add(V(0, .7, 0)), d.clone().add(V(0, .9, 0)), { colore: 0xfff0c0, spessore: .09, dur: 180 });
      ar.esplosione(d.clone().add(V(0, .9, 0)), 0xb02a1a, 50, { velocita: 2.8 }); ar.simboli(d, "☠", "#ffffff", { n: 1, dim: .6 }); ar.scossa = .45; },
    "senemune": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7dffb0"); ar.schermo("dorato", 1600); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.colonna(a, 0x7dffb0, { alt: 3 }); await ar.raggio(a.clone().add(V(0, .9, 0)), d, { colore: 0x7dffb0, spessore: .2, dur: 400 });
      ar.esplosione(d, 0x7dffb0, 55, { velocita: 2.6 }); ar.simboli(a, "♥", "#7dffb0", { n: 4, dim: .35, su: 1.3 }); ar.scossa = .35; },
    "alesspark": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd23a"); ar.schermo("velocita", 1800); const d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .55 + k * .2, andata: 80, ritorno: 90, ruota: k % 2 ? -.4 : .4, colore: 0xffd23a }); ar.fendente(d.clone().add(V(0, .6, 0)), { colore: 0xffd23a, scala: 1.1 }); }
      await ar.scatto(l, { k: 1, andata: 70, ritorno: 160, ruota: .2, colore: 0xffffff }); ar.ondaTerra(d, 0xffd23a, 8); ar.esplosione(d, 0xffd23a, 60, { velocita: 3 }); ar.scossa = .6; },
    "alicebrio": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#7fe8c0"); ar.schermo("fiori", 2000); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.crescita(l, { scala: 1.3, dur: 500, colore: 0x7fe8c0 }); await ar.raggio(a.clone().add(V(0, .6, 0)), d.clone().add(V(0, .6, 0)), { colore: 0x7fe8c0, spessore: .2, dur: 600 });
      ar.esplosione(d, 0x7fe8c0, 55, { velocita: 2.8 }); ar.scossa = .45; ar.colonna(a, 0x7fe8c0, { alt: 2.6, larg: .9 }); ar.simboli(a, "+", "#7fe8c0", { n: 6, dim: .35 }); },
    "auroray": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e8f4ff"); ar.schermo("bianco", 300); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 4; k++) { ar.ondaTerra(a, 0xbfe6ff, 3 + k * 2); await ar.attendi(140); }
      ar.simboli(d, "📯", "#ffffff", { n: 1, dim: .55 }); ar.schermo("terremoto", 900); ar.ondaTerra(d, 0xbfe6ff, 10); ar.esplosione(d, 0xe8f4ff, 60, { velocita: 3 }); ar.scossa = .65; },
    "ludorally": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2f8a4a"); ar.schermo("polvere", 2000); const d = ar.pos(1 - l);
      await ar.salto(l, { h: 1.8, dur: 520, giri: 1, sulBersaglio: true, colore: 0x2f8a4a }); ar.ondaTerra(d, 0xb08a5a, 10);
      ar.esplosione(d, 0xb08a5a, 50, { velocita: 2.6, su: .8 }); ar.esplosione(d, 0x2f8a4a, 30, { velocita: 2.2 }); ar.scossa = .6; },
    "giulight": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8a0ff"); ar.schermo("incanto", 2000); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.orbita(l, { colore: 0xc8a0ff, testo: "✦", n: 8, dur: 700, raggio: .9 }); await ar.raggio(a.clone().add(V(0, .7, 0)), d.clone().add(V(0, .6, 0)), { colore: 0xe8d8ff, spessore: .22, dur: 650 });
      ar.schermo("bianco", 160); ar.esplosione(d, 0xc8a0ff, 65, { velocita: 3.2 }); ar.simboli(d, "🏁", "#ffffff", { n: 1, dim: .5 }); ar.scossa = .55; },
    "senesprint": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d49a2a"); ar.schermo("rosso", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.proiettile(a.clone().add(V(0, 1, 0)), d.clone().add(V((k - 2) * .15, .5, 0)), { colore: 0xd49a2a, simbolo: "📄", dim: .4, arco: .5, dur: 300 }); ar.esplosione(d, 0xd49a2a, 10, { velocita: 1.6 }); await ar.attendi(130); }
      await ar.attendi(200); ar.simboli(d, "!!", "#ffffff", { n: 1, dim: .6 }); ar.esplosione(d, 0xffd04a, 40, { velocita: 2.6 }); ar.scossa = .5; },
    "pipster": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9aa3ad"); ar.schermo("allarme", 2000); const a = ar.pos(l), d = ar.pos(1 - l);
      ar.linea(a.clone().add(V(0, 1, 0)), d.clone().add(V(0, .7, 0)), 0xc8ccd2, { dur: 900, spessore: .04, onde: 2 }); await ar.attendi(300);
      await ar.salto(1 - l, { h: 2.2, dur: 600, giri: 1, colore: 0x9aa3ad }); ar.ondaTerra(d, 0x9aa3ad, 10); ar.esplosione(d, 0x9aa3ad, 60, { velocita: 3 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .7; },
    "samupick": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff8a2a"); ar.schermo("polvere", 2000); ar.luceScena(0x2a1200, { intensita: .7, dur: 2000 }); const d = ar.pos(1 - l);
      await ar.crescita(l, { scala: 1.4, dur: 450, colore: 0xff8a2a }); await ar.scatto(l, { k: 1, andata: 110, ritorno: 200, ruota: .1, colore: 0xff8a2a });
      ar.schermo("terremoto", 900); ar.ondaTerra(d, 0xb08a5a, 12); ar.esplosione(d, 0xff8a2a, 70, { velocita: 3.4 }); ar.esplosione(d, 0xb08a5a, 30, { velocita: 2, su: .6 }); ar.scossa = .75; },
    "diegofumo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e2e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("calore", 2200);
      for (let k = 0; k < 3; k++) { EXTRA.gomme(ar, ar._u(l).gruppo.position.clone(), 0xff2e2e, .7); await ar.scatto(l, { k: .5 + k * .2, andata: 120, ritorno: 80, ruota: 1.2, colore: 0xff2e2e }); }
      await ar.teletrasporto(l, { colore: 0xff2e2e, dietro: true }); EXTRA.gomme(ar, d, 0xff2e2e, 1.4); NV.finale(ar, d, 0xff2e2e, 1.3); ar.scossa = .9; },
    "vikyrush": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff3aa8"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("spazio", 2200);
      await ar.cloni(l, { n: 3, colore: 0xff3aa8, dur: 500 }); for (let i = 0; i < 30; i++) ar.px.luce.emetti(ALTO(a.clone().lerp(d, i / 30), casuale(-.3, .1)), V(0, 0, 0), { col: 0xff3aa8, I: 2.4, vita: .5, dim: .12, tipo: "bagliore", ritardo: i * .005 });
      await ar.scatto(l, { k: 1, andata: 90, ritorno: 200, ruota: .2, colore: 0xff9ad8 }); EXTRA.stelle(ar, d, 0xffd04a, 1); EXTRA.gomme(ar, d, 0xff3aa8, 1); NV.finale(ar, d, 0xff3aa8, 1.3); ar.scossa = .8; },
    "tizitank": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#a8ff2a"); const d = ar.pos(1 - l); ar.schermo("terremoto", 2200);
      NV.pioggia(ar, d, { fo: "cubo", colori: [0x9aa3ad, 0x6a6e78], n: 30, dim: .2 }); await ar.attendi(400);
      await ar.scatto(l, { k: 1, andata: 220, ritorno: 260, ruota: .05, colore: 0xa8ff2a }); EXTRA.gomme(ar, d, 0xa8ff2a, 1.2); EXTRA.cubi(ar, d, 0x9aa3ad, 1); NV.finale(ar, d, 0xa8ff2a, 1.4); ar.scossa = 1; },
    "simonator": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff5a1a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("inferno", 2200); ar.luceScena(0x1a0600, { intensita: .9, dur: 2200 });
      for (let k = 0; k < 4; k++) { EXTRA.gomme(ar, a, 0xff5a1a, .6); ar.nFuoco(a.clone().add(V(0, -.4, -.3)), { colore: 0xff5a1a, dur: 300, larg: .4, forza: .6 }); ar.scossa = .25; await ar.attendi(130); }
      await ar.scatto(l, { k: 1, andata: 90, ritorno: 200, ruota: .15, colore: 0xff5a1a }); EXTRA.gomme(ar, d, 0xff5a1a, 1.4); NV.finale(ar, d, 0xff5a1a, 1.5); ar.scossa = 1; },
    "mauriboss": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8dde4"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("allarme", 2400); ar.luceScena(0x101216, { intensita: .85, dur: 2400 });
      const P = ar.px; for (let k = 0; k < 6; k++) P.luce.emetti(ALTO(d, 1.2).add(V((k - 2.5) * .3, 0, -.4)), V(0, 0, 0), { col: k % 3 === 0 ? 0xff2e2e : k % 3 === 1 ? 0xffd04a : 0x3adc7a, I: 2.6, vita: 1.2, dim: .3, tipo: "bagliore", ritardo: k * .1 });
      await ar.attendi(800); for (let k = 0; k < 3; k++) { ar.proiettile(ALTO(a, .4).add(V(0, 0, k * .1)), d, { colore: 0x6a6e78, dim: .5, arco: 0, dur: 280 }); EXTRA.gomme(ar, a, 0x6a6e78, .5); await ar.attendi(180); }
      EXTRA.gomme(ar, d, 0xd8dde4, 1.4); NV.finale(ar, d, 0xd8dde4, 1.4); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .9; },
    "lollostorm": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#2a8aff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("velocita", 2400); ar.luceScena(0x040a1c, { intensita: .9, dur: 2400 });
      await ar.nCarica(l, { colore: 0x2a8aff, dur: 700 }); EXTRA.gomme(ar, a, 0x2a8aff, 1.3);
      const P = ar.px; for (let i = 0; i < 40; i++) P.luce.emetti(ALTO(a.clone().lerp(d, i / 40), casuale(-.3, .1)), V(0, 0, 0), { col: i % 3 ? 0x2a8aff : 0xbfe6ff, I: 2.6, vita: .6, dim: .14, tipo: "bagliore", ritardo: i * .005 });
      await ar.scatto(l, { k: 1, andata: 90, ritorno: 220, ruota: .1, colore: 0x8fd0ff });
      for (let k = 0; k < 3; k++) { ar.nFulmine(d.clone().add(V((k - 1) * .6, 4, 0)), d, { colore: 0x8fd0ff, volte: 1, spessore: 1, rami: 2 }); await ar.attendi(130); }
      EXTRA.gomme(ar, d, 0x2a8aff, 1.6); NV.finale(ar, d, 0x2a8aff, 1.6); ar.scossa = 1; },
    "ritruck": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff6a1f"); const d = ar.pos(1 - l); ar.schermo("terremoto", 2500); ar.luceScena(0x1c0a00, { intensita: .85, dur: 2500 });
      await ar.crescita(l, { scala: 1.7, dur: 600, colore: 0xff6a1f }); EXTRA.gomme(ar, ar.pos(l), 0xff6a1f, 1.2);
      await ar.salto(l, { h: 3.2, dur: 750, giri: 0, sulBersaglio: true, colore: 0xff6a1f }); ar.nOnda(V(d.x, .04, d.z), 0xff6a1f, 4, 900);
      EXTRA.cubi(ar, d, 0x9aa3ad, 1.6); EXTRA.gomme(ar, d, 0xff6a1f, 1.5); NV.finale(ar, d, 0xff6a1f, 1.7); ar.scossa = 1; },
    "piplauren": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#1f3a6a"); ar.schermo("polvere", 1900); const d = ar.pos(1 - l);
      for (let k = 0; k < 3; k++) { ar.ondaTerra(d, 0x8a6a3a, 2 + k); await ar.attendi(120); }
      await ar.scatto(l, { k: 1, andata: 110, ritorno: 200, ruota: .1, colore: 0x1f3a6a }); ar.fendente(ALTO(d, .5), { colore: 0xf0e2c0, scala: 1.4 }); ar.esplosione(d, 0x8a6a3a, 40, { velocita: 2.4, su: .6 }); ar.scossa = .55; },
    "diegidas": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#3a7bff"); ar.schermo("velocita", 1800); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.salto(l, { h: 1.6, dur: 520, giri: 1, sulBersaglio: false, colore: 0x3a7bff }); await ar.proiettile(ALTO(a, 1.2), ALTO(d, .5), { colore: 0xffffff, simbolo: "⚽", dim: .5, arco: .3, dur: 340, ruota: 1 });
      ar.schermo("bianco", 140); ar.esplosione(d, 0x3a7bff, 55, { velocita: 3 }); ar.simboli(d, "GOL!", "#ffffff", { n: 1, dim: .5 }); ar.scossa = .55; },
    "ludostone": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#6a7a3a"); ar.schermo("mare", 1900); const d = ar.pos(1 - l);
      await ar.orbita(l, { colore: 0x9adf4a, testo: "✦", n: 4, dur: 650, raggio: .9 }); ar.pioggia(d, { colore: 0x8a8a6a, testo: "▮", n: 10, dur: 800, larg: 1.2 }); await ar.attendi(350);
      await ar.scatto(l, { k: 1, andata: 150, ritorno: 220, ruota: .05, colore: 0x6a7a3a }); ar.ondaTerra(d, 0x9adf4a, 9); ar.esplosione(d, 0x6a7a3a, 45, { velocita: 2.6 }); ar.scossa = .6; },
    "senevuitton": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#b07a3a"); ar.schermo("soldi", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.orbita(l, { colore: 0xf2c14e, testo: "✧", n: 8, dur: 700, raggio: .9 }); ar.pioggia(d, { colore: 0xf2c14e, testo: "✦", n: 14, dur: 800, larg: 1.3 }); await ar.attendi(300);
      await ar.scatto(l, { k: 1, andata: 100, ritorno: 180, ruota: .2, colore: 0xb07a3a }); ar.esplosione(d, 0xf2c14e, 55, { velocita: 3 }); ar.scossa = .55; },
    "ritachino": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ffd23a"); ar.schermo("festa", 2000); const a = ar.pos(l), d = ar.pos(1 - l);
      for (let k = 0; k < 5; k++) { ar.proiettile(ALTO(a, .9), ALTO(d, .5).add(V((k - 2) * .2, 0, 0)), { colore: k % 2 ? 0xff4fa8 : 0xffd23a, simbolo: k % 2 ? "❤" : "🧸", dim: .45, arco: .5 + k * .15, dur: 380 }); await ar.attendi(110); }
      await ar.attendi(250); ar.esplosione(d, 0xff4fa8, 45, { velocita: 2.8 }); ar.esplosione(d, 0xffd23a, 30, { velocita: 2.2 }); ar.scossa = .5; },
    "alidior": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#f4ead0"); ar.schermo("fiori", 2000); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.crescita(l, { scala: 1.3, dur: 500, colore: 0xf4ead0 }); await ar.raggio(ALTO(a, .6), ALTO(d, .6), { colore: 0xf4ead0, spessore: .2, dur: 600 });
      ar.esplosione(d, 0xf4ead0, 50, { velocita: 2.8 }); ar.scossa = .45; ar.colonna(a, 0x7fe8a0, { alt: 2.6, larg: .9 }); ar.simboli(a, "+", "#7fe8a0", { n: 6, dim: .35 }); },
    "aurorcler": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#eaf4ff"); ar.schermo("gelo", 2000); const d = ar.pos(1 - l);
      ar.pioggia(d, { colore: 0xffffff, testo: "❄", n: 18, dur: 900, larg: 1.4 }); await ar.attendi(450);
      ar.ondaTerra(d, 0xeaf4ff, 10); ar.esplosione(d, 0xffffff, 60, { velocita: 3 }); ar.simboli(d, "💫", "#ffd04a", { n: 2, dim: .4 }); ar.scossa = .6; },
    "suprimo": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#e0202a"); ar.schermo("rosso", 1900); const a = ar.pos(l), d = ar.pos(1 - l);
      await ar.cloni(l, { n: 4, colore: 0xe0202a, dur: 450 }); for (let k = 0; k < 3; k++) { await ar.scatto(l, { k: .6 + k * .15, andata: 80, ritorno: 80, ruota: .4, colore: 0xe0202a }); ar.esplosione(d, 0xe0202a, 16, { velocita: 1.6 }); }
      ar.schermo("bianco", 140); ar.ondaTerra(d, 0xe0202a, 9); ar.esplosione(d, 0xffffff, 40, { velocita: 2.6 }); ar.scossa = .6; },
    "tizike": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7a1a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("velocita", 2200);
      await ar.salto(l, { h: 2.6, dur: 600, giri: 1, sulBersaglio: false, colore: 0xff7a1a }); for (let i = 0; i < 26; i++) ar.px.luce.emetti(ALTO(a.clone().lerp(d, i / 26), casuale(.2, 1.4)), V(0, 0, 0), { col: i % 2 ? 0xff7a1a : 0xffffff, I: 2.4, vita: .5, dim: .12, tipo: "bagliore", ritardo: i * .006 });
      await ar.teletrasporto(l, { colore: 0xff7a1a, dietro: true }); ar.fendente(ALTO(d, .4), { colore: 0xff7a1a, scala: 2, rot: -.5 }); ar.fermo(140);
      EXTRA.paparazzi(ar, d, 0xff7a1a, 1); NV.finale(ar, d, 0xff7a1a, 1.4); ar.scossa = .9; },
    "giuliaga": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#c8ccd8"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("notte", 2300); ar.luceScena(0x08080e, { intensita: .9, dur: 2300 });
      NV.pioggia(ar, d, { fo: "goccia", colori: [0x9fb8d8, 0xc8d8ff], n: 46, alt: 3.6, dur: .9, dim: .1 }); await ar.cloni(l, { n: 3, colore: 0x2a2a34, dur: 500 });
      await ar.nRaggio(ALTO(a, .2), d, { colore: 0xc8ccd8, dur: 800, spessore: 1.2 }); NV.giu(ar, d);
      EXTRA.paparazzi(ar, d, 0xc8ccd8, 1); NV.finale(ar, d, 0x8a8ea8, 1.3); ar.scossa = .8; },
    "mauriface": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8282a"); const d = ar.pos(1 - l); ar.schermo("gelo", 2300); ar.luceScena(0x0c1422, { intensita: .8, dur: 2300 });
      NV.pioggia(ar, d, { fo: "fiocco", colori: [0xffffff, 0xcfe8ff], n: 40, dim: .12 }); await ar.crescita(l, { scala: 1.5, dur: 550, colore: 0xd8282a });
      await ar.salto(l, { h: 3, dur: 700, giri: 0, sulBersaglio: true, colore: 0xd8282a }); ar.nOnda(V(d.x, .04, d.z), 0xffffff, 4, 900); ar.fermo(130);
      EXTRA.cubi(ar, d, 0xe8f0ff, 1.2); EXTRA.paparazzi(ar, d, 0xd8282a, .8); NV.finale(ar, d, 0xd8282a, 1.4); ar.scossa = 1; },
    "lolloculture": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#9fd8ff"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("gelo", 2300); ar.luceScena(0x060a14, { intensita: .9, dur: 2300 });
      await ar.nCarica(l, { colore: 0x9fd8ff, dur: 700 }); for (let k = 0; k < 6; k++) ar._nColonna(d.clone().add(V(Math.cos(k / 6 * Math.PI * 2) * 1.1, 0, Math.sin(k / 6 * Math.PI * 2) * .6)), 0xc8c0b0, { alt: 2.2, larg: .28, dur: 800 });
      await ar.attendi(350); await ar.scatto(l, { k: 1, andata: 100, ritorno: 200, ruota: .1, colore: 0x9fd8ff }); ar.fermo(140);
      NV.pioggia(ar, d, { fo: "fiocco", colori: [0x9fd8ff, 0xffffff], n: 28, dim: .12 }); EXTRA.paparazzi(ar, d, 0x9fd8ff, 1); NV.finale(ar, d, 0x9fd8ff, 1.4); ar.scossa = .95; },
    "alessikors": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#d8b25a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("dorato", 2500); ar.luceScena(0x1a1006, { intensita: .85, dur: 2500 });
      await ar.nCarica(l, { colore: 0xd8b25a, dur: 750 }); EXTRA.paparazzi(ar, a, 0xd8b25a, .8);
      for (let k = 0; k < 5; k++) { ar._nColonna(d.clone().add(V((k - 2) * .45, 0, -.5)), k % 2 ? 0xffb870 : 0xd8b25a, { alt: 2.2 + (k % 3) * .6, larg: .35, dur: 700 }); await ar.attendi(90); }
      await ar.nRaggio(ALTO(a, .3), d, { colore: 0xffd98a, dur: 900, spessore: 1.6 }); ar.fermo(120);
      NV.pioggia(ar, d, { fo: "rombo", colori: [0xd8b25a, 0xf4e6c8, 0xffffff], n: 34, dim: .16 }); EXTRA.paparazzi(ar, d, 0xd8b25a, 1.4); NV.finale(ar, d, 0xd8b25a, 1.6); ar.scossa = .95; },
    "vikywhite": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff7a1a"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("tagli", 2300); ar.luceScena(0x140c06, { intensita: .8, dur: 2300 });
      await ar.nCarica(l, { colore: 0xffffff, dur: 600 });
      for (const sx of [-1, 1]) { ar.proiettile(ALTO(a, .9).add(V(sx * .9, .6, 0)), ALTO(d, .4).add(V(-sx * .4, 0, 0)), { colore: 0xffffff, simbolo: "➶", dim: .55, arco: .2, dur: 380 }); ar.nFulmine(ALTO(d, 2.6).add(V(sx * 1.2, 0, 0)), d, { colore: 0xff7a1a, volte: 1, spessore: .6, rami: 1 }); }
      await ar.attendi(380); for (let k = -3; k <= 3; k++) ar.linea(ALTO(d, .4).add(V(-1.2, k * .18 - .4, 0)), ALTO(d, .4).add(V(1.2, k * .18 + .4, 0)), k % 2 ? 0x141414 : 0xffffff, { dur: 600, spessore: .05 });
      ar.fermo(140); NV.pioggia(ar, d, { fo: "rombo", colori: [0xff7a1a, 0xffffff, 0x141414], n: 30, dim: .15 }); EXTRA.paparazzi(ar, d, 0xff7a1a, 1.2); NV.finale(ar, d, 0xff7a1a, 1.5); ar.scossa = .9; },
    "samiesel": async (ar, l, e) => { await ar.cutin(l, e.id, e.nome, "#ff2e2e"); const a = ar.pos(l), d = ar.pos(1 - l); ar.schermo("inferno", 2500); ar.luceScena(0x1c0404, { intensita: .9, dur: 2500 });
      await ar.crescita(l, { scala: 1.4, dur: 500, colore: 0x3a5a8a }); ar.nFuoco(a.clone().add(V(0, -.3, -.2)), { colore: 0xff2e2e, dur: 600, larg: .5, forza: .8 });
      await ar.scatto(l, { k: 1, andata: 110, ritorno: 200, ruota: .2, colore: 0x3a5a8a }); ar.fermo(130);
      ar.nFuoco(ALTO(d, -.2), { colore: 0xff5a1a, dur: 1100, larg: .7, forza: 1.1 }); NV.brucia(ar, d);
      for (let i = 0; i < 18; i++) forma(ar.px, "cubo", ALTO(d, .6), sfera(casuale(2, 4)).add(V(0, 2, 0)), { col: scelta([0x3a5a8a, 0x5a7aa8, 0x2a3a5a]), vita: casuale(.7, 1.1), dim: casuale(.08, .14), g: 10 });
      EXTRA.paparazzi(ar, d, 0xff2e2e, 1); NV.finale(ar, d, 0xff2e2e, 1.6); ar.scossa = 1; },
  };
  return { Palco, MOSSE };
})();
