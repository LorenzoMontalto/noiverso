// Tasti «Reattore» (1 gen 2027): l'energia si accende sotto il dito e, quando lo alzi, esplode dal punto premuto.
// È solo un effetto: non tocca i clic. Gli strati stanno dentro al tasto solo mentre servono, lo stile è in index.html.
(() => {
  const QUALI = ".btn:not(.link), .lb-gioca, .lb-modo, .lb-t, .lb-nome button, .zb-b, .sg-gioca, #chat-tasto, #modale-chiudi, .lb-pannello > header button";
  const fermo = matchMedia("(prefers-reduced-motion: reduce)");
  let giu = null;
  const pulisci = t => { clearTimeout(t._tt); t.classList.remove("tt-giu", "tt-via"); t.querySelectorAll(":scope > .tt-en, :scope > .tt-on").forEach(x => x.remove()); };
  function premi(e, x, y) {
    let t = e.target.closest && e.target.closest(QUALI); if (!t || t.disabled || fermo.matches) return;
    t = t.classList.contains("lb-t") ? t.querySelector(".lb-ico") : t; if (!t) return;
    const r = t.getBoundingClientRect(), dentro = x !== undefined; pulisci(t);
    for (const c of ["tt-en", "tt-on"]) { const i = document.createElement("i"); i.className = c; i.setAttribute("aria-hidden", "true"); if (c === "tt-en") { i.style.setProperty("--px", (dentro ? Math.max(0, Math.min(r.width, x - r.x)) : r.width / 2) + "px"); i.style.setProperty("--py", (dentro ? Math.max(0, Math.min(r.height, y - r.y)) : r.height / 2) + "px"); } t.append(i); }
    t.classList.add("tt-giu"); giu = t;
  }
  function lascia(esplode) { const t = giu; if (!t) return; giu = null; if (!esplode) return pulisci(t); t.classList.remove("tt-giu"); t.classList.add("tt-via"); t._tt = setTimeout(() => pulisci(t), 520); }
  document.addEventListener("pointerdown", e => { if (e.button) return; lascia(false); premi(e, e.clientX, e.clientY); }, { capture: true, passive: true });
  document.addEventListener("pointerup", () => lascia(true), { capture: true, passive: true });
  document.addEventListener("pointercancel", () => lascia(false), { capture: true, passive: true });   // il dito stava scorrendo la pagina
  document.addEventListener("keydown", e => { if (!e.repeat && (e.key === "Enter" || e.key === " ")) premi(e); }, true);
  document.addEventListener("keyup", () => lascia(true), true);
})();
