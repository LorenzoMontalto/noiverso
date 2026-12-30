// ============================================================
//  30 dic 2026: tante bustine aperte insieme.
//  Le bustine (tutte, una per una) volano dentro e girano in cerchio nella stanza dell'apertura; toccando si stringono al
//  centro, la luce sale di colore fino alla carta migliore, poi scoppiano e i dorsi volano verso di te. Le carte si girano
//  nel riepilogo (schermate.js, «svela»): prima le normali, per ultime olografiche, leggendarie e Ultra.
// ============================================================
const Blocco = (() => {
  const COLORI = { comune: "#9fabc8", rara: "#3f9dff", epica: "#b45cff", leggendaria: "#ffc83a", ultra: "#fff0b0", jolly: "#ff5fc0" }, SCALA = ["comune", "rara", "epica", "leggendaria", "ultra"];
  const rar = e => e.ultra ? "ultra" : PER_ID[e.id].rarita, molla = t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2), lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  function mostra() {
    const u = ultimaBustina; if (!u) return;
    if (ridotto) { mostraRiepilogoBustina(true); return; }   // chi riduce le animazioni va dritto alle carte
    const T = TIPI_BUSTINA[u.tipo] || {}, n = u.blocco, img = "pr-bustina-" + (Ambienti.ha("pr-bustina-" + u.tipo) ? u.tipo : "serie"), ov = $("#apertura");
    // il livello della carta migliore decide quanto dura la carica e fin dove sale il colore
    const top = Math.max(...u.esiti.map(e => rar(e) === "jolly" ? 3 : SCALA.indexOf(rar(e)))), dur = 1050 + top * 260;
    ov.hidden = false; ov.innerHTML = `${htmlStanza()}<div class="bk" style="--c:${T.colore || "#35d6ff"}"><i class="bk-raggi"></i><i class="bk-luce"></i><i class="bk-terra"></i>${Array.from({ length: n }, () => `<img class="bk-b" src="${Ambienti.url(img)}" alt="" draggable="false">`).join("")}
      <div class="bk-testo"><h2>${n} × ${esc(T.nome || "Bustina")}</h2><p>${u.esiti.length} carte in un colpo solo</p><span>Tocca per aprirle</span></div></div>`;
    avviaStanza(ov);
    const box = $(".bk", ov), b = [...box.querySelectorAll(".bk-b")], tinta = $(".ap-tinta", ov), luce = $(".bk-luce", box), raggi = $(".bk-raggi", box);
    let t0 = performance.now(), prima = t0, ang = 0, carica = 0, finita = false, passo = -1, posate = 0;
    const colore = c => { box.style.setProperty("--c", c); tinta.style.setProperty("--c", c); };
    const apri = () => { if (carica || finita) return; carica = performance.now(); box.classList.add("carica"); Suoni.carica(dur, Math.min(4, top)); };
    function giro(ora) {
      if (finita || !box.isConnected) return;
      const dt = Math.min(.05, (ora - prima) / 1000), t = ora - t0, q = carica ? lim((ora - carica) / dur) : 0; prima = ora;
      const W = box.clientWidth, H = box.clientHeight, base = Math.min(W * .34, H * .3, 250), Rx = Math.min(W * .36, base * 1.9) * (1 - .9 * q * q), Ry = base * .26 * (1 - q);
      ang += dt * (.75 + 15 * q * q * q);
      b.forEach((el, i) => {
        const e = lim((t - i * 80) / 620), f = molla(e), a = ang + i / n * 6.2832, z = (Math.cos(a) + 1) / 2, trema = q * q * base * .05;
        if (e >= 1 && i === posate) { posate++; if (i < 10) Suoni.esce(); }
        const x = W / 2 + Math.sin(a) * Rx + (Math.random() - .5) * trema, y = H * .44 + Math.cos(a) * Ry + (1 - f) * H * .8 + Math.sin(ora / 700 + i) * 5 * (1 - q) + (Math.random() - .5) * trema, s = (.62 + .38 * z) * (1 + .22 * q) * (.4 + .6 * f);
        el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${s}) rotate(${(1 - f) * 200 + Math.sin(a) * 7}deg)`; el.style.zIndex = 10 + Math.round(z * 20); el.style.opacity = e ? 1 : 0; el.style.filter = `brightness(${(.55 + .45 * z + q * q * 1.3).toFixed(2)})`;
      });
      luce.style.opacity = .35 + .65 * q; luce.style.scale = .8 + 1.1 * q; raggi.style.opacity = q * .9;
      // il colore sale un gradino alla volta: comune, rara, epica… e si ferma sulla carta migliore
      if (q) { const p = Math.min(top, Math.floor(q * (top + 1.2))); if (p !== passo) { passo = p; colore(COLORI[SCALA[p]]); tinta.style.opacity = .35 + p * .13; box.animate([{ scale: 1.06 }, { scale: 1 }], { duration: 260, easing: "ease-out" }); if (p) Suoni.posa(); } }
      if (q >= 1) { scoppia(W / 2, H * .44, base); return; }
      if (!carica && t > 620 + n * 80 + 1700) apri();   // se non tocchi, parte da sola
      requestAnimationFrame(giro);
    }
    function scoppia(x, y, base) {
      finita = true; const c = COLORI[SCALA[top]], R = Math.hypot(innerWidth, innerHeight) * .62; box.classList.add("scoppio"); Suoni.strappo(); setTimeout(() => Suoni.mazzo(), 90);
      if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) {}
      b.forEach((el, i) => { const a = i / n * 6.2832 + ang; el.animate([{ opacity: 1 }, { transform: `translate(${x + Math.sin(a) * base * 1.5}px, ${y + Math.cos(a) * base * 1.5}px) translate(-50%, -50%) scale(.5) rotate(${Math.sin(a) * 220}deg)`, opacity: 0 }], { duration: 420, easing: "cubic-bezier(.1, .8, .3, 1)", fill: "forwards" }); });
      const m = Math.min(u.esiti.length, 28);
      for (let i = 0; i < m; i++) {
        const d = document.createElement("i"), a = i * 2.39996 + Math.random() * .3, g = (Math.random() - .5) * 500; d.className = "bk-d rt rt-noi"; box.appendChild(d);
        const tr = (r, s, k) => `translate(${x + Math.sin(a) * r}px, ${y + Math.cos(a) * r}px) translate(-50%, -50%) scale(${s}) rotate(${g * k}deg)`;
        d.animate([{ transform: tr(0, .15, 0), opacity: 0 }, { opacity: 1, offset: .12 }, { transform: tr(R * .45, .75, .6), opacity: 1, offset: .5 }, { transform: tr(R * 1.25, 1.7, 1), opacity: 1 }], { duration: 760, delay: i * 9, easing: "cubic-bezier(.2, .6, .5, 1)", fill: "both" });
      }
      for (let i = 0; i < 3; i++) { const o = document.createElement("i"); o.className = "bk-onda"; o.style.cssText = `left:${x}px;top:${y}px;animation-delay:${i * 110}ms`; box.appendChild(o); }
      FX.esplosione(x, y, { n: 70 + top * 25, colori: [c, "#ffffff", "#35d6ff"], velocita: 12 }); if (top >= 3) setTimeout(() => FX.esplosione(x, y, { n: 60, forma: "stella", colori: [c, "#ffffff"], velocita: 9 }), 160);
      // il lampo copre il passaggio dal palco alle carte
      const l = document.createElement("i"); l.className = "bk-lampo"; l.style.setProperty("--c", c); document.body.appendChild(l); setTimeout(() => l.remove(), 1500);
      setTimeout(() => { ov.hidden = true; ov.innerHTML = ""; if (ultimaBustina === u) mostraRiepilogoBustina(true); }, 640);
    }
    box.addEventListener("click", apri); requestAnimationFrame(giro);
  }
  // Il riepilogo: le carte entrano coperte e si girano. In che ordine: le normali sparse e veloci, le speciali alla fine
  // una alla volta, e solo dopo compare la scritta («Hai trovato…»), se no svelerebbe tutto prima.
  // Esempio: 40 carte di cui 2 olografiche e 1 Ultra → 37 in circa un secondo e mezzo, poi le tre speciali.
  function svela(box, speciali) {
    const c = [...box.querySelectorAll(".rs-c")], sp = c.filter((x, i) => speciali[i]).reverse(), no = c.filter((x, i) => !speciali[i]).sort(() => Math.random() - .5), a = Math.min(60, 1500 / Math.max(1, no.length)), b = Math.min(480, 2600 / Math.max(1, sp.length)), da = 420, meta = da + no.length * a + (no.length && sp.length ? 260 : 0), fine = meta + sp.length * b + 320, tempi = [];
    let chiuso = false; box.classList.add("svela");
    c.forEach((x, i) => { x.querySelector(".rs-q").insertAdjacentHTML("beforeend", `<i class="rs-dorso rt rt-noi"></i>`); x.style.setProperty("--k", Math.min(i, 24)); });
    const gira = (x, s) => { if (x.classList.contains("su")) return; x.classList.add("su"); if (!s) return; const r = x.querySelector(".rs-q").getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) FX.esplosione(r.left + r.width / 2, r.top + r.height / 2, { n: 34, forma: "stella", colori: [x.classList.contains("ol") ? "#7de0ff" : "#ffd24a", "#ffffff"], velocita: 7 }); Suoni.gira(x.classList.contains("ul") ? "ultra" : "leggendaria"); };
    no.forEach((x, i) => tempi.push(setTimeout(() => { gira(x); if (i % 3 === 0) Suoni.gira("comune"); }, da + i * a)));
    sp.forEach((x, i) => tempi.push(setTimeout(() => gira(x, true), meta + i * b)));
    const chiudi = () => { if (chiuso) return; chiuso = true; tempi.forEach(clearTimeout); c.forEach(x => gira(x)); box.classList.add("svelato"); if (box.isConnected) SerieCompleta.svuota(); };
    tempi.push(setTimeout(chiudi, fine));
    // un tocco mentre si girano le scopre tutte subito (e non apre la scheda di una carta ancora coperta)
    box.addEventListener("click", e => { if (chiuso) return; if (!e.target.closest(".azioni")) { e.stopPropagation(); e.preventDefault(); } chiudi(); }, true);
  }
  return { mostra, svela };
})();
