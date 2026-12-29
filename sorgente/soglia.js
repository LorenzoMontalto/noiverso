// ============================================================
//  LA SOGLIA (29 dicembre 2026): la schermata d'apertura
//  Un portale sospeso sulla città, con le tue carte che gli girano attorno. È lo stesso sfondo per
//  caricamento, accesso e «Bentornato»: così non si vede nessun salto. Toccando GIOCA ci si vola dentro.
//  Prima dell'accesso le carte mostrano solo il retro: le foto sono private.
// ============================================================
const Soglia = (() => {
  const $s = q => document.querySelector(q), NUM = 9;
  const fermo = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const CONSIGLI = [
    "Vinci 2 zone su 3 e la partita è tua.", "Hai una energia in più a ogni turno: al sesto ne hai 6.", "Tocca una carta per vederla grande, con la sua abilità.",
    "Chi sta vincendo gira per primo: chi gira dopo ha il vantaggio di rispondere.", "Le zone si aprono una alla volta: leggile prima di riempire quella centrale.",
    "4 carte della stessa serie nel mazzo? Quelle carte partono con +1.", "Il contatore in alto a sinistra ti dice cosa resta nel tuo mazzo.", "Le carte che costano poco ti fanno giocare in ogni turno: mettine almeno quattro.",
    "«Alla scoperta» scatta una volta sola, «Continuo» vale finché la carta è in campo.", "In una zona ci stanno 4 carte per parte: non riempirla troppo presto.",
  ];
  let attiva = false, girando = null, timer = null;
  const el = () => $s("#soglia");

  function retro() { return `<span class="sg-c-dietro"><b>N</b></span>`; }
  // le carte dell'anello: prima il mazzo in uso, poi le più forti che hai; se mancano restano coperte
  function scelte() {
    try {
      if (typeof S === "undefined" || !S || !S.carte || !S.profilo) return [];
      const mie = Zone.stato ? Zone.mazzoMio(Zone.stato().a) : [], altre = possedute().map(c => c.id).filter(i => !mie.includes(i)).sort((a, b) => livello(b) - livello(a));
      return [...mie, ...altre].filter(i => PER_ID[i]).slice(0, NUM);
    } catch (e) { return []; }
  }
  function anello(ids = []) {
    const a = $s(".sg-giro"); if (!a) return;
    a.innerHTML = Array.from({ length: NUM }, (_, i) => { const c = ids[i] && PER_ID[ids[i]]; return `<div class="sg-c${c ? "" : " coperta"}" style="--i:${i};--rc:var(--r-${c ? rarCarta(c.id) : "comune"})"><span class="sg-c-davanti">${c ? `<img src="${imgCarta(c.id)}" alt="" decoding="async" draggable="false" onerror="this.remove()">` : retro()}</span>${retro()}</div>`; }).join("");
  }
  const attesa = ms => new Promise(r => setTimeout(r, ms));

  function mostra(modulo) {
    const e = el(); if (!e) return; clearTimeout(girando);
    e.hidden = false; e.classList.remove("vola"); e.classList.toggle("con-modulo", !!modulo); attiva = true;
    if (!$s(".sg-giro").children.length) anello();
  }
  function carte() { const ids = scelte(); anello(ids); return ids.length; }
  // avanzamento vero: ogni passo dell'avvio sposta la barra
  function passo(p, testo) {
    const c = $s("#caricamento"); if (!c) return;
    const b = $s(".sg-barra i"); if (b) b.style.transform = `scaleX(${p})`;
    const t = $s(".sg-stato"); if (t && testo) t.textContent = testo;
  }
  function consiglio() { const c = $s(".sg-consiglio"); if (c) c.textContent = CONSIGLI[Math.floor(Math.random() * CONSIGLI.length)]; }
  function caricamento(si) {
    const c = $s("#caricamento"); if (!c) return; clearInterval(timer); timer = null;
    if (si) { mostra(false); consiglio(); passo(.06, "Mi collego…"); c.hidden = false; timer = setInterval(consiglio, 4200); }
    else c.hidden = true;
  }
  // il volo dentro il portale: finisce quando lo schermo è tutto bianco, lì sotto si cambia pagina
  async function vola() {
    const e = el(); if (!e || !attiva) return;
    if (fermo) return;
    e.classList.add("vola"); try { Suoni.effetto("magia", .7); } catch (x) {}
    await attesa(880);
  }
  function chiudi() {
    const e = el(); if (!e || !attiva) return; attiva = false;
    e.classList.add("esce"); clearTimeout(girando);
    girando = setTimeout(() => { e.hidden = true; e.classList.remove("esce", "vola", "con-modulo"); const a = $s(".sg-giro"); if (a) a.innerHTML = ""; }, fermo ? 0 : 520);
  }
  // sul computer la scena segue un poco il mouse
  if (!fermo && window.matchMedia && matchMedia("(hover: hover)").matches) addEventListener("pointermove", ev => {
    if (!attiva) return; const e = el(), x = ev.clientX / innerWidth - .5, y = ev.clientY / innerHeight - .5;
    e.style.setProperty("--px", (-x * 22).toFixed(1) + "px"); e.style.setProperty("--py", (-y * 14).toFixed(1) + "px"); e.style.setProperty("--ry", (x * 16).toFixed(1) + "deg"); e.style.setProperty("--rx", (-y * 10).toFixed(1) + "deg");
  }, { passive: true });
  anello();
  return { mostra, carte, passo, caricamento, vola, chiudi, get attiva() { return attiva; } };
})();
