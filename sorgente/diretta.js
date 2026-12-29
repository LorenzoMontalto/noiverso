// ============================================================
//  GUARDARE UN AMICO (29 dicembre 2026): serve a Noiverso e a Noidoku
//  Chi gioca non manda niente finché nessuno lo guarda, così il traffico resta quasi zero.
//  1) chi vuole guardare lo chiede sul canale comune («guarda»); 2) chi gioca apre un canale suo e manda la FOTO della partita;
//  3) da lì manda solo i cambiamenti; 4) quando non guarda più nessuno, chiude il canale.
//  Se a chi guarda manca un pezzo, richiede la foto e si rimette in pari da solo.
// ============================================================
window.Diretta = (() => {
  const nomeCanale = (o, id) => `${o.gioco}-guarda-${id}`;
  // o = { gioco: "noiverso" o "noidoku", sb: () => client, comune: () => canale di tutti, io: () => id, foto: () => partita o testo del motivo del no, spettatori: nomi => … }
  function trasmetti(o) {
    let ch = null, vuoto = 0, pronto = false; const nomi = () => { const st = ch ? ch.presenceState() : {}; return Object.entries(st).filter(([k]) => k !== o.io()).map(([, l]) => String((l[l.length - 1] || {}).nome || "Amico").slice(0, 22)); };
    const manda = (ev, d) => { if (ch && pronto) try { ch.send({ type: "broadcast", event: ev, payload: d }); } catch (e) {} };
    const foto = () => { const f = o.foto(); if (f && typeof f === "object") manda("foto", f); };
    const conta = () => { const n = nomi(); o.spettatori(n); clearTimeout(vuoto); if (!n.length) vuoto = setTimeout(chiudi, 9000); };
    function chiudi() { clearTimeout(vuoto); const c = ch; ch = null; pronto = false; if (c) { try { o.sb().removeChannel(c); } catch (e) {} o.spettatori([]); } }
    function richiesta(p) {
      const f = o.foto(); if (!f || typeof f === "string") { try { o.comune().send({ type: "broadcast", event: "guarda-no", payload: { a: p.da, da: o.io(), motivo: f || "Adesso non sta giocando." } }); } catch (e) {} return; }
      if (ch) return foto();
      const c = ch = o.sb().channel(nomeCanale(o, o.io()), { config: { presence: { key: o.io() }, broadcast: { self: false } } });
      c.on("broadcast", { event: "ciao" }, foto).on("presence", { event: "sync" }, conta).on("presence", { event: "leave" }, conta)
        .subscribe(s => { if (s !== "SUBSCRIBED" || ch !== c) return; pronto = true; try { c.track({ gioca: 1 }); } catch (e) {} foto(); });
      clearTimeout(vuoto); vuoto = setTimeout(chiudi, 15000);
    }
    return { richiesta, manda, foto, chiudi, get guardato() { return !!ch; } };
  }
  // o = { sb, comune, io, nome: () => testo, chi: id, foto: f => …, cambio: d => …, fine: d => …, collegato: si => …, niente: motivo => … }
  function guarda(o) {
    let ch = null, vista = false, chiuso = false, giri = 0, assente = 0;
    const chiedi = () => { try { o.comune().send({ type: "broadcast", event: "guarda", payload: { a: o.chi, da: o.io(), nome: o.nome(), gioco: o.gioco } }); } catch (e) {} };
    const chiudi = () => { chiuso = true; clearInterval(t); clearTimeout(assente); try { if (ch) o.sb().removeChannel(ch); } catch (e) {} ch = null; };
    const ce = () => { if (!ch || !vista) return; const si = !!ch.presenceState()[o.chi]; clearTimeout(assente); if (si) return o.collegato(true); assente = setTimeout(() => { if (!chiuso) { o.collegato(false); chiedi(); } }, 3500); };
    const t = setInterval(() => { if (vista || chiuso) return clearInterval(t); if (++giri > 5) { chiudi(); return o.niente("Non riesco a collegarmi alla sua partita."); } chiedi(); }, 2500);
    const c = ch = o.sb().channel(nomeCanale(o, o.chi), { config: { presence: { key: o.io() }, broadcast: { self: false } } });
    c.on("broadcast", { event: "foto" }, ({ payload }) => { if (chiuso || !payload) return; vista = true; o.foto(payload); })
      .on("broadcast", { event: "cambio" }, ({ payload }) => { if (!chiuso && vista && payload) o.cambio(payload); })
      .on("broadcast", { event: "fine" }, ({ payload }) => { if (!chiuso && vista) o.fine(payload || {}); })
      .on("presence", { event: "sync" }, ce).on("presence", { event: "leave" }, ce)
      .subscribe(s => { if (s !== "SUBSCRIBED" || chiuso) return; try { c.track({ nome: o.nome() }); } catch (e) {} chiedi(); });
    return { chiudi, ancora: () => { try { ch.send({ type: "broadcast", event: "ciao", payload: {} }); } catch (e) {} }, no: p => { if (!vista && p && p.da === o.chi) { chiudi(); o.niente(p.motivo); } } };
  }
  return { trasmetti, guarda };
})();
