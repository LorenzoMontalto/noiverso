/* Account di Noiverso e classifica. Senza rete (o nell'anteprima) il gioco funziona lo stesso e la coda dei risultati aspetta */
{
  const C = window.NOIVERSO_CONFIG || {}, attiva = !!(C.supabaseUrl && C.supabaseKey && window.supabase), DOM = "giocatori.noiverso.app";
  // stessa memoria di Noiverso: chi e' gia' entrato la' risulta entrato anche qui
  const sb = attiva ? window.supabase.createClient(C.supabaseUrl, C.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: "noiverso-sessione" } }) : null;
  const pulisci = n => String(n || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9_.-]/g, ""), err = (c, t) => Object.assign(new Error(t), { code: c });
  const rpc = async (f, p) => { const { data, error } = await sb.rpc(f, p); if (error) throw err(error.code === "PGRST202" || /could not find the function/i.test(error.message) ? "manca" : /fetch|network|load failed/i.test(error.message) ? "rete" : "server", error.message); return data; };
  window.RETE = {
    attiva,
    async dentro() { if (!sb) return false; try { return !!(await sb.auth.getSession()).data.session; } catch (e) { return false; } },
    async entra(nick, pw) { const { error } = await sb.auth.signInWithPassword({ email: `${pulisci(nick)}@${DOM}`, password: pw }); if (error) throw /invalid/i.test(error.message) ? err("credenziali", "Nickname o password sbagliati.") : err("rete", "Non riesco a collegarmi. Riprova tra poco."); },
    async registra(nick, pw) {
      const n = pulisci(nick); if (n.length < 3 || n.length > 20) throw err("nick", "Il nickname va da 3 a 20 caratteri: lettere, numeri, punto, trattino."); if (String(pw).length < 6) throw err("password", "La password deve avere almeno 6 caratteri.");
      const { data: lib } = await sb.rpc("nickname_libero", { n }); if (lib === false) throw err("preso", "Questo nickname è già preso.");
      const { data, error } = await sb.auth.signUp({ email: `${n}@${DOM}`, password: pw, options: { data: { nickname: String(nick).trim() } } }); if (error) throw /registered|exists/i.test(error.message) ? err("preso", "Questo nickname è già preso.") : err("rete", "Non riesco a creare l'account. Riprova tra poco.");
      if (data.user) await sb.from("nickname").insert({ nick: n, user_id: data.user.id }).then(() => {}, () => {});
    },
    stato: async () => { const s = await rpc("noidoku_stato"); if (s.versione !== 4) throw err("manca", "Database da aggiornare"); return s; }, classifica: quale => rpc("noidoku_classifica", { quale }), volto: v => rpc("noidoku_volto", { v }),
    sb, async io() { try { const u = (await sb.auth.getSession()).data.session.user; return { id: u.id, nome: String((u.user_metadata || {}).nickname || "") }; } catch (e) { return null; } },
    amici: () => rpc("noidoku_amici"), sfidaNuova: (amico, grande, schema_) => rpc("noidoku_sfida_nuova", { amico, grande, schema_ }), sfidaApri: sfida => rpc("noidoku_sfida_apri", { sfida }),
    sfidaChiudi: x => rpc("noidoku_sfida_chiudi", { sfida: x.id, secondi: x.t, errori: x.err, piazzati: x.n }), sfidaVista: sfida => rpc("noidoku_sfida_vista", { sfida }),
    segna: r => rpc("noidoku_vinto", { l: r.L, errori: r.err, tentativo: r.tent, secondi: Math.round(r.t) }), borsa: b => rpc("noidoku_borsa", { b })
  };
}
