-- 29 dic 2026: da incollare una volta sola nell'SQL Editor di Supabase. Non cancella niente e si può rilanciare senza danni.
-- 1) la chat si ricorda davvero fin dove hai letto (prima la funzione andava in errore e i messaggi tornavano «nuovi»)
create or replace function public.segna_chat_letta(canale text, ultimo bigint) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Devi fare l''accesso'; end if;
  if canale <> 'pubblica' and canale !~ '^[0-9a-f-]{36}$' then raise exception 'Conversazione non valida'; end if;
  insert into public.chat_letti (user_id, canale, ultimo) values (me, segna_chat_letta.canale, coalesce(segna_chat_letta.ultimo, 0))
    on conflict on constraint chat_letti_pkey do update set ultimo = greatest(chat_letti.ultimo, excluded.ultimo);
end $$;

-- 2) il livello giocatore non si ferma più a 200 
create or replace function public.livello_giocatore(d jsonb) returns integer
language sql immutable as $$
  select case when p >= 57420 then least(1000000, 100 + floor((p - 57420) / 1070))::int
    else least(100, greatest(1, floor((-85 + sqrt(7225 + 20 * p)) / 10)::int + 1)) end
  from (select greatest(0, coalesce(case when d->'lv'->>'punti' ~ '^[0-9]+(\.[0-9]+)?$' then (d->'lv'->>'punti')::numeric end, 0)) as p) x
$$;

-- 3) nelle sfide tra amici il computer usa il vero mazzo da 12 dell'amico (prima il server mandava ancora la vecchia squadra da 5)
create or replace function public.squadra_amico(amico uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare d jsonb; att int; mz int;
begin
  if auth.uid() is null then raise exception 'Devi fare l''accesso'; end if;
  select dati into d from public.salvataggi where user_id = amico and slot = 'partita';
  if d is null then raise exception 'Questo giocatore non ha ancora un salvataggio'; end if;
  att := coalesce((d->>'attiva')::int, 0);
  mz := case when d->'zone'->>'a' in ('0', '1', '2') then (d->'zone'->>'a')::int else 0 end;
  return jsonb_build_object(
    'nome', coalesce(nullif(d->'profilo'->>'nome', ''), 'Giocatore'),
    'avatar', case when coalesce((d->'carte'->>(d->'profilo'->>'avatar'))::int, 0) > 0 then d->'profilo'->>'avatar' else '' end,
    -- il graffito della squadra che l'amico ha in campo, con il livello vero (copie, massimo 5)
    'graffito', (select case when coalesce(g, '') <> '' and coalesce((d->'graffiti'->>g)::int, 0) > 0
        then jsonb_build_object('id', g, 'liv', least(5, (d->'graffiti'->>g)::int)) end
      from (select coalesce(d->'squadre'->att->>'graffito', d->>'graffito') as g) x),
    'squadra', coalesce((select jsonb_agg(jsonb_build_object(
        'id', x,
        'liv', least(30, greatest(1, coalesce((d->'liv'->>x)::int, 1))),
        'lode', coalesce((d->'liv'->>x)::int, 1) >= 30 and coalesce((d->'lodeXp'->>x)::int, 0) >= 2000,
        'olo', coalesce((d->'olo'->>x)::boolean, false),
        'ultra', coalesce((d->'ultra'->>x)::boolean, false),
        -- Ascesa: quante volte la carta è salita di rarità (0-3)
        'asc', least(3, greatest(0, case when d->'asc'->>x ~ '^[0-9]+$' then (d->'asc'->>x)::int else 0 end)),
        -- nov 2026: stelle della maestria (si vedono sulla carta in battaglia, non cambiano la forza)
        'stelle', least(5, case when jsonb_typeof(d->'maestria'->x->'presi') = 'array' then jsonb_array_length(d->'maestria'->x->'presi') else 0 end),
        -- nov 2026: cornice della carta (la Cornice del Maestro solo con 5 stelle su quella carta, le altre solo se sbloccate)
        'cc', case
          when coalesce(d->'cosm'->'carte'->>x, '') = 'cc-maestro' then
            case when jsonb_typeof(d->'maestria'->x->'presi') = 'array' and jsonb_array_length(d->'maestria'->x->'presi') >= 5 then 'cc-maestro' else '' end
          when coalesce(d->'cosm'->'carte'->>x, '') ~ '^cc-[a-z]{1,15}$' and coalesce(d->'cosm'->'have'->>(d->'cosm'->'carte'->>x), '') = 'true' then d->'cosm'->'carte'->>x
          else '' end,
        -- nov 2026: carte Jolly: a quale sinergia si unisce (la sceglie il giocatore; vuoto = automatico)
        'js', case when coalesce(d->'squadre'->att->>'jolly', '') ~ '^[a-z]{1,20}$' then d->'squadre'->att->>'jolly' else '' end,
        -- modo del Jolly (rinforzo / camaleonte / imbucato) e tipo scelto per il Camaleonte
        'jm', case when d->'squadre'->att->>'jollyModo' in ('rinforzo', 'camaleonte', 'imbucato') then d->'squadre'->att->>'jollyModo' else 'rinforzo' end,
        'jt', case when d->'squadre'->att->>'jollyTipo' in ('FOR', 'DIF', 'VEL') then d->'squadre'->att->>'jollyTipo' else '' end) order by n)
      from jsonb_array_elements_text(coalesce(d->'squadre'->att->'carte', '[]'::jsonb)) with ordinality as t(x, n)), '[]'::jsonb),
    -- 29 dic 2026: il mazzo da 12 della battaglia a zone, quello che l'amico sta usando (solo carte che possiede davvero)
    'mazzo', coalesce((select jsonb_agg(jsonb_build_object(
        'id', x,
        'liv', least(30, greatest(1, coalesce((d->'liv'->>x)::int, 1))),
        'lode', coalesce((d->'liv'->>x)::int, 1) >= 30 and coalesce((d->'lodeXp'->>x)::int, 0) >= 2000) order by n)
      from jsonb_array_elements_text(case when jsonb_typeof(d->'zone'->'m'->mz) = 'array' then d->'zone'->'m'->mz else '[]'::jsonb end) with ordinality as t(x, n)
      where coalesce((d->'carte'->>x)::int, 0) > 0), '[]'::jsonb));
end $$;

-- 4) Noidoku: sfide tra amici sullo stesso schema (serve che noidoku.sql sia già stato eseguito, come è adesso)
-- ---------------- Sfide tra amici (29 dic 2026) ----------------
-- Tutti e due giocano LO STESSO schema: lo prepara chi sfida e resta scritto nella riga. Vince chi fa più punti.
-- Si parte da 1000. Ogni secondo toglie qualcosa (6×6: 5, 7×7: 3, 8×8: 2, 9×9: 1), ogni errore ne toglie 150; chi finisce ne ha almeno 200.
-- Chi perde le tre vite prende 20 punti per ogni personaggio piazzato (al massimo 160: finire vale sempre di più).
-- Esempio 7×7: finito in 90 secondi con un errore → 1000 − 270 − 150 = 580.
-- Il tempo lo controlla il server: parte quando apri lo schema e non si ferma, così non si può guardarlo e tornare dopo.
create table if not exists public.noidoku_sfide (
  id uuid primary key default gen_random_uuid(),
  da uuid not null references auth.users (id) on delete cascade,
  a  uuid not null references auth.users (id) on delete cascade,
  lato integer not null check (lato between 6 and 9),
  testo text not null check (length(testo) between 20 and 400),
  creata timestamptz not null default now(),
  da_inizio timestamptz, a_inizio timestamptz,
  da_esito jsonb, a_esito jsonb,               -- { punti, secondi, errori, piazzati }
  da_vista boolean not null default false, a_vista boolean not null default false,
  check (da <> a)
);
create index if not exists noidoku_sfide_da on public.noidoku_sfide (da, creata desc);
create index if not exists noidoku_sfide_a  on public.noidoku_sfide (a, creata desc);
alter table public.noidoku_sfide enable row level security;
revoke all on public.noidoku_sfide from anon, authenticated;

create or replace function public.noidoku_sfida_punti(lato integer, secondi integer, errori integer, piazzati integer) returns integer language sql immutable set search_path = public as $$
  select case when piazzati >= lato then greatest(200, 1000 - secondi * (array[5, 3, 2, 1])[lato - 5] - errori * 150) else greatest(0, piazzati) * 20 end $$;

-- Una sfida come la vede chi chiede: «io» e «lui». Dopo due giorni si chiude: chi non ha giocato perde.
create or replace function public.noidoku_sfida_vedi(s public.noidoku_sfide, me uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', s.id, 'lato', s.lato, 'creata', s.creata, 'mia', s.da = me, 'iniziata', io_i is not null, 'io', io_e, 'lui', lui_e, 'lui_gioca', lui_i is not null and lui_e is null, 'vista', vista,
    'chi', jsonb_build_object('id', altro, 'nome', public.noidoku_nome(altro), 'volto', coalesce((select volto from public.noidoku_giocatori g where g.user_id = altro), 'rojo')),
    'scade', s.creata + interval '2 days', 'finita', finita,
    'esito', case when not finita then null when io_e is null and lui_e is null then 'niente' when lui_e is null then 'vinta' when io_e is null then 'persa'
      when (io_e->>'punti')::int > (lui_e->>'punti')::int then 'vinta' when (io_e->>'punti')::int < (lui_e->>'punti')::int then 'persa' else 'pari' end)
  from (select case when s.da = me then s.a else s.da end altro, case when s.da = me then s.da_esito else s.a_esito end io_e, case when s.da = me then s.a_esito else s.da_esito end lui_e,
      case when s.da = me then s.da_inizio else s.a_inizio end io_i, case when s.da = me then s.a_inizio else s.da_inizio end lui_i, case when s.da = me then s.da_vista else s.a_vista end vista,
      (s.da_esito is not null and s.a_esito is not null) or s.creata < now() - interval '2 days' finita) x $$;

create or replace function public.noidoku_sfida_nuova(amico uuid, grande integer, schema_ text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); s public.noidoku_sfide;
begin
  if me is null then raise exception 'Devi fare l''accesso'; end if;
  if amico is null or amico = me or not exists (select 1 from auth.users where id = amico) then raise exception 'Giocatore non trovato'; end if;
  if grande not between 6 and 9 or schema_ is null or length(schema_) not between 20 and 400 then raise exception 'Schema non valido'; end if;
  perform pg_advisory_xact_lock(hashtext('noidoku-sfida:' || me::text));
  if (select count(*) from public.noidoku_sfide where da = me and noidoku_sfide.a = amico and a_esito is null and creata > now() - interval '2 days') >= 3 then raise exception 'Ha già 3 sfide tue da giocare: aspetta che risponda'; end if;
  if (select count(*) from public.noidoku_sfide where da = me and creata > now() - interval '1 day') >= 30 then raise exception 'Per oggi hai lanciato abbastanza sfide'; end if;
  delete from public.noidoku_sfide where creata < now() - interval '60 days';
  insert into public.noidoku_sfide (da, a, lato, testo) values (me, amico, grande, schema_) returning * into s;
  return public.noidoku_sfida_vedi(s, me);
end $$;

-- Apre lo schema: da qui il tempo corre. Se la pagina si chiude si può riprendere, ma il tempo intanto è andato avanti.
create or replace function public.noidoku_sfida_apri(sfida uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); s public.noidoku_sfide;
begin
  if me is null then raise exception 'Devi fare l''accesso'; end if;
  select * into s from public.noidoku_sfide where id = sfida and me in (da, a) for update;
  if s.id is null then raise exception 'Sfida non trovata'; end if;
  if s.creata < now() - interval '2 days' then raise exception 'Questa sfida è scaduta'; end if;
  if (case when s.da = me then s.da_esito else s.a_esito end) is not null then raise exception 'L''hai già giocata'; end if;
  if s.da = me then update public.noidoku_sfide set da_inizio = coalesce(da_inizio, now()) where id = sfida returning * into s;
  else update public.noidoku_sfide set a_inizio = coalesce(a_inizio, now()) where id = sfida returning * into s; end if;
  return public.noidoku_sfida_vedi(s, me) || jsonb_build_object('testo', s.testo, 'passati', floor(extract(epoch from now() - (case when s.da = me then s.da_inizio else s.a_inizio end)))::int);
end $$;

create or replace function public.noidoku_sfida_chiudi(sfida uuid, secondi integer, errori integer, piazzati integer) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); s public.noidoku_sfide; veri int; e jsonb;
begin
  if me is null then raise exception 'Devi fare l''accesso'; end if;
  select * into s from public.noidoku_sfide where id = sfida and me in (da, a) for update;
  if s.id is null then raise exception 'Sfida non trovata'; end if;
  if (case when s.da = me then s.da_esito else s.a_esito end) is not null then return public.noidoku_sfida_vedi(s, me); end if;   -- già mandata: la risposta si era persa
  if (case when s.da = me then s.da_inizio else s.a_inizio end) is null or secondi is null or secondi < 0 or errori not between 0 and 3 or piazzati not between 0 and s.lato then raise exception 'Risultato non valido'; end if;
  -- fino a 10 secondi di differenza sono rete lenta; oltre, vale il tempo del server (un'ora al massimo)
  veri := floor(extract(epoch from now() - (case when s.da = me then s.da_inizio else s.a_inizio end)))::int;
  veri := least(3600, greatest(least(secondi, veri), veri - 10));
  e := jsonb_build_object('punti', public.noidoku_sfida_punti(s.lato, veri, errori, piazzati), 'secondi', veri, 'errori', errori, 'piazzati', piazzati);
  if s.da = me then update public.noidoku_sfide set da_esito = e where id = sfida returning * into s;
  else update public.noidoku_sfide set a_esito = e where id = sfida returning * into s; end if;
  return public.noidoku_sfida_vedi(s, me);
end $$;

-- Risultato visto: torna i lingotti da mettere in cassaforte, una volta sola (3 se hai vinto, 1 se pari; al massimo 5 premi al giorno)
create or replace function public.noidoku_sfida_vista(sfida uuid) returns integer
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); s public.noidoku_sfide; v jsonb; oggi int;
begin
  if me is null then raise exception 'Devi fare l''accesso'; end if;
  select * into s from public.noidoku_sfide where id = sfida and me in (da, a) for update;
  if s.id is null then return 0; end if;
  v := public.noidoku_sfida_vedi(s, me);
  if not (v->>'finita')::boolean or (v->>'vista')::boolean then return 0; end if;
  if s.da = me then update public.noidoku_sfide set da_vista = true where id = sfida; else update public.noidoku_sfide set a_vista = true where id = sfida; end if;
  if v->'io' = 'null'::jsonb or v->>'esito' not in ('vinta', 'pari') then return 0; end if;
  select count(*) into oggi from public.noidoku_sfide x where me in (x.da, x.a) and x.id <> sfida and (case when x.da = me then x.da_vista else x.a_vista end)
    and (case when x.da = me then x.da_inizio else x.a_inizio end) >= date_trunc('day', now() at time zone 'Europe/Rome') at time zone 'Europe/Rome' and public.noidoku_sfida_vedi(x, me)->>'esito' in ('vinta', 'pari');
  return case when oggi >= 5 then 0 when v->>'esito' = 'vinta' then 3 else 1 end;
end $$;

-- La pagina Amici: chi posso sfidare e le mie sfide (quelle aperte e le ultime finite)
create or replace function public.noidoku_amici() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Devi fare l''accesso'; end if;
  return jsonb_build_object('io', me,
    'sfide', coalesce((select jsonb_agg(public.noidoku_sfida_vedi(s, me) order by s.creata desc) from (select * from public.noidoku_sfide where me in (da, a) and creata > now() - interval '7 days' order by creata desc limit 30) s), '[]'::jsonb),
    'vinte', (select count(*) from public.noidoku_sfide s where me in (da, a) and public.noidoku_sfida_vedi(s, me)->>'esito' = 'vinta'),
    'perse', (select count(*) from public.noidoku_sfide s where me in (da, a) and public.noidoku_sfida_vedi(s, me)->>'esito' = 'persa'),
    'amici', coalesce((select jsonb_agg(jsonb_build_object('id', g.user_id, 'nome', public.noidoku_nome(g.user_id), 'volto', g.volto, 'livello', g.livello) order by g.aggiornato desc nulls last)
      from (select * from public.noidoku_giocatori where user_id <> me order by aggiornato desc nulls last limit 60) g), '[]'::jsonb));
end $$;

revoke all on function public.noidoku_sfida_punti(integer, integer, integer, integer), public.noidoku_sfida_vedi(public.noidoku_sfide, uuid), public.noidoku_sfida_nuova(uuid, integer, text), public.noidoku_sfida_apri(uuid),
  public.noidoku_sfida_chiudi(uuid, integer, integer, integer), public.noidoku_sfida_vista(uuid), public.noidoku_amici() from public, anon, authenticated;
grant execute on function public.noidoku_sfida_nuova(uuid, integer, text), public.noidoku_sfida_apri(uuid), public.noidoku_sfida_chiudi(uuid, integer, integer, integer), public.noidoku_sfida_vista(uuid), public.noidoku_amici() to authenticated;

-- il pannello admin così sa che il database è aggiornato (solo se lo era già prima di queste modifiche)
do $do$ begin
  if public.versione_schema() in ('3ae11aa662', '859e5e0aa1', '6ac7562cc1') then
    execute $q$create or replace function public.versione_schema() returns text language sql immutable as $$ select '5dbcf13da2'::text $$$q$;
  end if;
end $do$;
notify pgrst, 'reload schema';
