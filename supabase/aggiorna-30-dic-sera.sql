-- 30 dic 2026: da incollare tutto insieme in Supabase → SQL Editor → New query → Run. Non cancella niente e si può rilanciare senza danni.
-- Contiene anche le modifiche del 29 dicembre: e quelle della mattina del 30: se non avevi ancora eseguito gli altri file, basta questo.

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


-- 5) la classifica della settimana con le corone, la posta e la Coppa
drop function if exists public.azzera_classifica();
drop function if exists public.titolo_classifica(text);
-- ---------------- Classifica della settimana: le corone (30 dic 2026) ----------------
-- Si gioca da soli, quando si vuole: partite «classificate» contro il mazzo vero di un amico (o uno fatto dal gioco), guidato
-- dal computer. I livelli delle carte non contano. Chi vince prende corone = zone vinte × serie di vittorie (da ×1 a ×5).
-- Esempio: vinci 2 zone con la serie a ×3 → 6 corone, e la prossima vale ×4. Se perdi prendi 1 corona per ogni zona vinta e la
-- serie torna a ×1; il pareggio dà 1 corona e non tocca la serie.
-- Le prime 10 partite del giorno valgono così; dalla undicesima una vittoria vale 1 corona e la serie resta ferma, così
-- chi ha meno tempo non resta indietro. Una vittoria dal vivo contro un amico vale 10 corone (le prime 5 del giorno).
-- LA POSTA: durante la partita si può rilanciare, una volta a testa (da 1 a 2, da 2 a 4). La vittoria vale il doppio o il quadruplo;
-- se perdi lasci corone = serie × (posta − 1). Esempio con la serie a ×3: 2 zone valgono 6 corone, con la posta a 2 ne valgono 12, e
-- se perdi ne lasci 3. Chi si ritira paga lo stesso, ma la serie scende di uno solo invece di tornare a ×1. Sotto zero non si va mai.
-- La classifica riparte da sola ogni lunedì a mezzanotte (ora italiana): ogni settimana ha le sue righe, non c'è niente da azzerare.
create table if not exists public.gara_giocatori (
  user_id uuid primary key references auth.users (id) on delete cascade,
  serie   integer not null default 1,
  ultimo  uuid                                  -- l'ultimo amico incontrato: se si può, il prossimo è un altro
);
create table if not exists public.gara_settimane (
  settimana  date not null,                     -- il lunedì
  user_id    uuid not null references auth.users (id) on delete cascade,
  corone     integer not null default 0,
  vinte      integer not null default 0,
  giocate    integer not null default 0,
  aggiornato timestamptz not null default now(),
  primary key (settimana, user_id)
);
create table if not exists public.gara_partite (
  id      uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  creata  timestamptz not null default now(),
  piena   boolean not null default true,        -- una delle prime 10 del giorno
  chiusa  boolean not null default false,
  corone  integer not null default 0
);
alter table public.gara_partite add column if not exists posta integer not null default 1;   -- 1, 2 o 4: si segna quando il rilancio viene accettato
create index if not exists gara_partite_utente on public.gara_partite (user_id, creata desc);
-- le settimane finite a cui sono già stati dati i premi
create table if not exists public.gara_premiate (settimana date primary key);
alter table public.gara_giocatori enable row level security;
alter table public.gara_settimane enable row level security;
alter table public.gara_partite   enable row level security;
alter table public.gara_premiate  enable row level security;
revoke all on public.gara_giocatori, public.gara_settimane, public.gara_partite, public.gara_premiate from anon, authenticated;

create or replace function public.gara_settimana() returns date language sql stable set search_path = public as $$ select date_trunc('week', now() at time zone 'Europe/Rome')::date $$;
create or replace function public.gara_oggi(u uuid) returns integer language sql stable security definer set search_path = public as $$
  select count(*)::int from public.gara_partite where user_id = u and chiusa and piena and creata >= date_trunc('day', now() at time zone 'Europe/Rome') at time zone 'Europe/Rome' $$;

create or replace function public.gara_dai(u uuid, n integer, vinta boolean) returns void
language sql security definer set search_path = public as $$
  insert into public.gara_settimane as x (settimana, user_id, corone, vinte, giocate) values (public.gara_settimana(), u, greatest(0, n), vinta::int, 1)
    on conflict (settimana, user_id) do update set corone = greatest(0, x.corone + n), vinte = x.vinte + excluded.vinte, giocate = x.giocate + 1, aggiornato = case when n > 0 then now() else x.aggiornato end $$;

-- I premi ai primi tre delle settimane finite. Non serve un orologio sul server: li assegna il primo che apre il gioco dopo il lunedì.
create or replace function public.gara_premia() returns void
language plpgsql security definer set search_path = public as $$
declare s date;
begin
  for s in select distinct settimana from public.gara_settimane where settimana < public.gara_settimana() and settimana not in (select settimana from public.gara_premiate) loop
    insert into public.gara_premiate (settimana) values (s) on conflict do nothing;
    if found then
      insert into public.premi_classifica (user_id, posizione, titolo, punti, premio, tipo)
        select user_id, pos, 'Settimana dal ' || to_char(s, 'DD/MM'), corone, public.premio_posizione(pos::int), 'settimana'
        from (select user_id, corone, row_number() over (order by corone desc, vinte desc, aggiornato) pos from public.gara_settimane where settimana = s and corone > 0) t where pos <= 3;
    end if;
  end loop;
  delete from public.gara_partite where creata < now() - interval '14 days';
end $$;

create or replace function public.gara_stato() returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); s date := public.gara_settimana();
begin
  if me is null then raise exception 'Devi fare l''accesso'; end if;
  perform public.gara_premia();
  perform public.coppa_premia();
  return jsonb_build_object('settimana', s, 'posta', true, 'fine', ((s + 7)::timestamp at time zone 'Europe/Rome'), 'adesso', now(),
    'serie', coalesce((select serie from public.gara_giocatori where user_id = me), 1), 'oggi', public.gara_oggi(me), 'piene', 10,
    'righe', coalesce((select jsonb_agg(jsonb_build_object('id', user_id, 'corone', corone, 'vinte', vinte, 'giocate', giocate) order by corone desc, vinte desc, aggiornato) from public.gara_settimane where settimana = s), '[]'::jsonb),
    -- i podi delle ultime 8 settimane finite
    'albo', coalesce((select jsonb_agg(jsonb_build_object('settimana', settimana, 'podio', podio) order by settimana desc) from (
      select settimana, jsonb_agg(jsonb_build_object('id', t.user_id, 'nome', coalesce(c.dati->>'nome', 'Giocatore'), 'corone', corone) order by pos) podio
      from (select *, row_number() over (partition by settimana order by corone desc, vinte desc, aggiornato) pos from public.gara_settimane where settimana < s and settimana >= s - 56 and corone > 0) t
        left join public.classifica c on c.user_id = t.user_id where pos <= 3 group by settimana) a), '[]'::jsonb));
end $$;

-- Inizia una partita: il server la segna e sceglie contro chi si gioca (metà delle volte il mazzo di un amico, se ce n'è uno pronto).
-- Una partita iniziata e non finita (gioco chiuso a metà) conta come persa: se no basterebbe chiudere per non perdere la serie.
create or replace function public.gara_inizia() returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); g public.gara_giocatori; p record; avv uuid; nuova uuid; n int;
begin
  if me is null then raise exception 'Devi fare l''accesso'; end if;
  perform pg_advisory_xact_lock(hashtext('gara:' || me::text));
  insert into public.gara_giocatori (user_id) values (me) on conflict do nothing;
  select * into g from public.gara_giocatori where user_id = me;
  for p in update public.gara_partite set chiusa = true where user_id = me and not chiusa returning piena, creata, posta loop
    if p.creata >= public.gara_settimana()::timestamp at time zone 'Europe/Rome' then perform public.gara_dai(me, case when p.piena then -g.serie * (p.posta - 1) else 0 end, false); end if;
    if p.piena then update public.gara_giocatori set serie = 1 where user_id = me; end if;
  end loop;
  select * into g from public.gara_giocatori where user_id = me;
  if (select count(*) from public.gara_partite where user_id = me and creata > now() - interval '1 day') >= 150 then raise exception 'Per oggi hai giocato abbastanza: riprova domani'; end if;
  n := public.gara_oggi(me);
  if random() < .5 then
    select user_id into avv from public.salvataggi s where slot = 'partita' and user_id <> me and exists (select 1 from public.classifica c where c.user_id = s.user_id)
      and jsonb_typeof(dati->'zone'->'m'->(case when dati->'zone'->>'a' in ('0', '1', '2') then (dati->'zone'->>'a')::int else 0 end)) = 'array'
      and jsonb_array_length(dati->'zone'->'m'->(case when dati->'zone'->>'a' in ('0', '1', '2') then (dati->'zone'->>'a')::int else 0 end)) = 12
      order by (user_id = g.ultimo) nulls first, random() limit 1;
  end if;
  if avv is not null then update public.gara_giocatori set ultimo = avv where user_id = me; end if;
  insert into public.gara_partite (user_id, piena) values (me, n < 10) returning id into nuova;
  return jsonb_build_object('id', nuova, 'serie', g.serie, 'piena', n < 10, 'oggi', n, 'chi', avv, 'amico', case when avv is not null then public.squadra_amico(avv) end);
end $$;

-- Un rilancio accettato: si segna subito, così chiudere il gioco a metà costa quanto perdere.
create or replace function public.gara_rilancia(partita uuid, posta integer) returns integer
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if auth.uid() is null then raise exception 'Devi fare l''accesso'; end if;
  if gara_rilancia.posta is null or gara_rilancia.posta not in (2, 4) then raise exception 'Posta non valida'; end if;
  update public.gara_partite p set posta = greatest(p.posta, gara_rilancia.posta) where p.id = partita and p.user_id = auth.uid() and not p.chiusa and p.piena returning p.posta into n;
  return n;
end $$;

-- Fine partita. Il gioco dice solo com'è andata: le corone le conta il server. Ogni partita si chiude una volta sola.
drop function if exists public.gara_chiudi(uuid, text, integer);
create or replace function public.gara_chiudi(partita uuid, esito text, zone integer, posta integer default 1, ritiro boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); p public.gara_partite; g public.gara_giocatori; n int := 0; nuova int; po int := 1; ho int;
begin
  if me is null then raise exception 'Devi fare l''accesso'; end if;
  if esito is null or esito not in ('vinta', 'persa', 'pari') or zone is null or zone not between 0 and 3 or (esito = 'persa' and zone > 1) or gara_chiudi.posta is null or gara_chiudi.posta not in (1, 2, 4) then raise exception 'Risultato non valido'; end if;
  perform pg_advisory_xact_lock(hashtext('gara:' || me::text));
  select * into p from public.gara_partite where id = partita and user_id = me for update;
  if p.id is null then raise exception 'Partita non trovata'; end if;
  select * into g from public.gara_giocatori where user_id = me;
  if p.chiusa then return public.gara_stato() || jsonb_build_object('prese', p.corone, 'segnata', false); end if;
  if p.creata < now() - interval '3 hours' then raise exception 'Partita troppo vecchia'; end if;
  if esito = 'vinta' and p.creata > now() - interval '20 seconds' then raise exception 'Troppo in fretta'; end if;
  nuova := g.serie;
  if p.piena then
    po := greatest(p.posta, gara_chiudi.posta);
    n := case esito when 'vinta' then greatest(1, zone) * g.serie * po when 'pari' then 1 else (case when ritiro then 0 else zone end) - g.serie * (po - 1) end;
    nuova := case esito when 'vinta' then least(5, g.serie + 1) when 'persa' then (case when ritiro then greatest(1, g.serie - 1) else 1 end) else g.serie end;
    if n < 0 then
      select corone into ho from public.gara_settimane where settimana = public.gara_settimana() and user_id = me;
      n := greatest(n, -coalesce(ho, 0));
    end if;
  elsif esito = 'vinta' then n := 1; end if;
  update public.gara_partite set chiusa = true, corone = n where id = partita;
  update public.gara_giocatori set serie = nuova where user_id = me;
  perform public.gara_dai(me, n, esito = 'vinta');
  return public.gara_stato() || jsonb_build_object('prese', n, 'valeva', g.serie, 'posta', po, 'piena', p.piena, 'segnata', true);
end $$;
revoke all on function public.gara_settimana(), public.gara_oggi(uuid), public.gara_dai(uuid, integer, boolean), public.gara_premia(), public.gara_stato(), public.gara_inizia(), public.gara_rilancia(uuid, integer), public.gara_chiudi(uuid, text, integer, integer, boolean) from public, anon, authenticated;
grant execute on function public.gara_stato(), public.gara_inizia(), public.gara_rilancia(uuid, integer), public.gara_chiudi(uuid, text, integer, integer, boolean) to authenticated;

-- ---------------- Coppa della settimana: a carte uguali (30 dic 2026) ----------------
-- Cinque partite uguali per tutti: stesso mazzo, stesse carte pescate, stesso avversario. Ognuna si gioca una volta sola.
-- Punti di una partita: 10 per ogni zona vinta, più (solo se vinci) il vantaggio di potenza, al massimo 20.
-- Esempio: vinci 2 zone con 48 a 35 → 20 + 13 = 33 punti. Il massimo è 50 a partita, 250 in tutto.
-- Una partita si segna quando comincia: chiudere il gioco e ricominciarla sapendo già cosa succede non si può.
create table if not exists public.coppa (
  settimana date not null,
  user_id   uuid not null references auth.users (id) on delete cascade,
  n         integer not null check (n between 1 and 5),
  punti     integer,                            -- vuoto = cominciata e non finita
  vinta     boolean not null default false,
  creata    timestamptz not null default now(),
  chiusa    timestamptz,
  primary key (settimana, user_id, n)
);
create table if not exists public.coppa_premiate (settimana date primary key);
alter table public.coppa enable row level security;
alter table public.coppa_premiate enable row level security;
revoke all on public.coppa, public.coppa_premiate from anon, authenticated;

create or replace function public.coppa_classifica(s date) returns table (user_id uuid, punti bigint, fatte bigint, vinte bigint, pos bigint)
language sql stable security definer set search_path = public as $$
  select c.user_id, coalesce(sum(c.punti), 0), count(c.punti), count(*) filter (where c.vinta), row_number() over (order by coalesce(sum(c.punti), 0) desc, count(*) filter (where c.vinta) desc, max(c.chiusa) nulls last)
  from public.coppa c where c.settimana = s group by c.user_id $$;

create or replace function public.coppa_premia() returns void
language plpgsql security definer set search_path = public as $$
declare s date;
begin
  for s in select distinct settimana from public.coppa where settimana < public.gara_settimana() and settimana not in (select settimana from public.coppa_premiate) loop
    insert into public.coppa_premiate (settimana) values (s) on conflict do nothing;
    if found then
      insert into public.premi_classifica (user_id, posizione, titolo, punti, premio, tipo)
        select c.user_id, c.pos, 'Coppa della settimana dal ' || to_char(s, 'DD/MM'), c.punti, (case c.pos when 1 then '{"monete": 900, "bustine": {"epica": 1}}' when 2 then '{"monete": 500, "bustine": {"normale": 1}}' else '{"monete": 300}' end)::jsonb, 'torneo'
        from public.coppa_classifica(s) c where c.pos <= 3 and c.punti > 0;
    end if;
  end loop;
end $$;

create or replace function public.coppa_stato() returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); s date := public.gara_settimana();
begin
  if me is null then raise exception 'Devi fare l''accesso'; end if;
  perform public.coppa_premia();
  return jsonb_build_object('settimana', s, 'fine', ((s + 7)::timestamp at time zone 'Europe/Rome'), 'adesso', now(),
    'mie', coalesce((select jsonb_agg(jsonb_build_object('n', n, 'punti', punti, 'vinta', vinta) order by n) from public.coppa where settimana = s and user_id = me), '[]'::jsonb),
    'righe', coalesce((select jsonb_agg(jsonb_build_object('id', c.user_id, 'nome', coalesce(nullif(x.dati->'profilo'->>'nome', ''), 'Giocatore'), 'avatar', coalesce(x.dati->'profilo'->>'avatar', ''), 'punti', c.punti, 'fatte', c.fatte, 'vinte', c.vinte) order by c.pos)
      from public.coppa_classifica(s) c left join public.salvataggi x on x.user_id = c.user_id and x.slot = 'partita'), '[]'::jsonb),
    'scorsa', coalesce((select jsonb_agg(jsonb_build_object('nome', coalesce(nullif(x.dati->'profilo'->>'nome', ''), 'Giocatore'), 'punti', c.punti) order by c.pos)
      from public.coppa_classifica(s - 7) c left join public.salvataggi x on x.user_id = c.user_id and x.slot = 'partita' where c.pos <= 3 and c.punti > 0), '[]'::jsonb));
end $$;

-- Comincia una delle 5 partite. Se era già cominciata risponde nuova = false: il gioco la riprende da dove era rimasta, o la chiude a zero.
create or replace function public.coppa_inizia(settimana date, n integer) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); c public.coppa; k int;
begin
  if me is null then raise exception 'Devi fare l''accesso'; end if;
  if coppa_inizia.settimana is distinct from public.gara_settimana() then raise exception 'La settimana è cambiata: ricarica la pagina'; end if;
  if coppa_inizia.n is null or coppa_inizia.n not between 1 and 5 then raise exception 'Partita non valida'; end if;
  insert into public.coppa (settimana, user_id, n) values (coppa_inizia.settimana, me, coppa_inizia.n) on conflict do nothing;
  get diagnostics k = row_count;
  select * into c from public.coppa x where x.settimana = coppa_inizia.settimana and x.user_id = me and x.n = coppa_inizia.n;
  return jsonb_build_object('nuova', k = 1, 'chiusa', c.punti is not null, 'punti', c.punti);
end $$;

create or replace function public.coppa_chiudi(settimana date, n integer, vinta boolean, zone integer, vantaggio integer) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); c public.coppa; p int;
begin
  if me is null then raise exception 'Devi fare l''accesso'; end if;
  if vinta is null or zone is null or zone not between 0 and 3 or vantaggio is null then raise exception 'Risultato non valido'; end if;
  select * into c from public.coppa x where x.settimana = coppa_chiudi.settimana and x.user_id = me and x.n = coppa_chiudi.n for update;
  if c.user_id is null then raise exception 'Partita non trovata'; end if;
  if c.punti is null then
    if c.settimana <> public.gara_settimana() then raise exception 'La settimana è finita'; end if;
    if vinta and c.creata > now() - interval '20 seconds' then raise exception 'Troppo in fretta'; end if;
    p := zone * 10 + case when vinta then least(20, greatest(0, vantaggio)) else 0 end;
    update public.coppa x set punti = p, vinta = coppa_chiudi.vinta, chiusa = now() where x.settimana = c.settimana and x.user_id = me and x.n = c.n;
  end if;
  return public.coppa_stato() || jsonb_build_object('presi', coalesce(p, c.punti));
end $$;
revoke all on function public.coppa_classifica(date), public.coppa_premia(), public.coppa_stato(), public.coppa_inizia(date, integer), public.coppa_chiudi(date, integer, boolean, integer, integer) from public, anon, authenticated;
grant execute on function public.coppa_stato(), public.coppa_inizia(date, integer), public.coppa_chiudi(date, integer, boolean, integer, integer) to authenticated;


-- 6) funzioni che c'erano già e ora conoscono le corone
create or replace function public.chiudi_partita_vivo(partita uuid, avversario uuid, sono_a boolean, chi_vince uuid, firma text, motivo text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); p public.partite_vivo; v uuid; st text := 'attesa'; pt int := 0; n int;
  inizio timestamptz := date_trunc('day', now() at time zone 'Europe/Rome') at time zone 'Europe/Rome';
begin
  if me is null then raise exception 'Devi fare l''accesso'; end if;
  if avversario is null or avversario = me then raise exception 'Avversario non valido'; end if;
  if chi_vince is not null and chi_vince <> me and chi_vince <> avversario then raise exception 'Vincitore non valido'; end if;
  if not exists (select 1 from public.salvataggi where user_id = avversario and slot = 'partita') then raise exception 'Giocatore non trovato'; end if;
  motivo := left(coalesce(motivo, ''), 20);
  insert into public.partite_vivo (id, a, b) values (partita, case when sono_a then me else avversario end, case when sono_a then avversario else me end)
    on conflict (id) do nothing;
  select * into p from public.partite_vivo where id = partita for update;
  if not ((sono_a and p.a = me and p.b = avversario) or (not sono_a and p.b = me and p.a = avversario)) then raise exception 'Partita non tua'; end if;
  if p.creata < now() - interval '3 hours' then raise exception 'Partita troppo vecchia'; end if;
  -- ognuno lo dice una volta sola
  if (sono_a and p.detto_a) or (not sono_a and p.detto_b) then return jsonb_build_object('stato', p.stato, 'punti', p.punti); end if;
  if sono_a then update public.partite_vivo set detto_a = true, vince_a = chi_vince, motivo_a = motivo where id = partita returning * into p;
  else update public.partite_vivo set detto_b = true, vince_b = chi_vince, motivo_b = motivo where id = partita returning * into p; end if;

  if coalesce(p.motivo_a, '') = 'contestata' or coalesce(p.motivo_b, '') = 'contestata' then st := 'contestata';
  elsif p.detto_a and p.detto_b then
    if p.vince_a is not null and p.vince_a = p.vince_b then st := 'ok'; v := p.vince_a; else st := 'contestata'; end if;
  else
    -- ha parlato uno solo
    v := coalesce(p.vince_a, p.vince_b);
    if v is null then st := 'contestata';
    elsif v = avversario then st := 'ok';                                  -- ammette di aver perso: vale subito
    elsif motivo = 'abbandono' then st := 'abbandono';                     -- l'altro è sparito
    else st := 'attesa'; v := null; end if;
  end if;

  if st = 'ok' then
    pt := 3;
  elsif st = 'abbandono' then
    select count(*) into n from public.partite_vivo where id <> partita and stato = 'abbandono' and creata >= inizio
      and ((a = p.a and b = p.b) or (a = p.b and b = p.a));
    pt := case when n < 1 then 3 else 0 end;
  end if;
  update public.partite_vivo set stato = st, vincitore = case when st in ('ok', 'abbandono') then v end, punti = pt where id = partita;
  -- se i due avevano una partita del torneo da giocare, questa vale per il torneo
  if st in ('ok', 'abbandono') and v is not null then perform public.torneo_esito(p.a, p.b, v); end if;
  -- 30 dic 2026: una vittoria dal vivo vale 10 corone nella classifica della settimana (le prime 5 del giorno)
  if pt > 0 and v is not null and (select count(*) from public.partite_vivo where vincitore = v and punti > 0 and creata >= inizio) <= 5 then perform public.gara_dai(v, 10, true); end if;
  update public.classifica set aggiornato = now() where user_id in (p.a, p.b);
  return jsonb_build_object('stato', st, 'punti', pt);
end $$;

create or replace function public.classifica_vera() returns trigger
language plpgsql security definer set search_path = public as $$
declare s jsonb;
begin
  -- i numeri in classifica arrivano dal salvataggio, non da quello che manda il dispositivo
  select dati into s from public.salvataggi where user_id = new.user_id and slot = 'partita';
  -- i punti sono le corone di questa settimana (il gioco le legge comunque da gara_stato, sempre aggiornata)
  new.punti := coalesce((select corone from public.gara_settimane where user_id = new.user_id and settimana = public.gara_settimana()), 0);
  -- il titolo si vede solo se il trofeo risulta davvero conquistato (altrimenti finisce nel registro)
  if new.dati ? 'titolo_id' and coalesce(new.dati->>'titolo_id', '') <> '' and not public.titolo_valido(new.user_id, new.dati->>'titolo_id', s)
     and coalesce((select dati->>'titolo_id' from public.classifica where user_id = new.user_id), '') <> new.dati->>'titolo_id' then
    insert into public.registro (user_id, tipo, dettagli) values (new.user_id, 'titolo', jsonb_build_object('titolo', new.dati->>'titolo_id'));
  end if;
  new.dati := (coalesce(new.dati, '{}'::jsonb) - 'titolo') || jsonb_build_object('titolo',
    case when public.titolo_valido(new.user_id, new.dati->>'titolo_id', s) then public.testo_titolo(new.dati->>'titolo_id') end);
  -- l'avatar in classifica dev'essere una carta che il giocatore ha davvero trovato
  if coalesce(new.dati->>'avatar', '') <> '' and coalesce((s->'carte'->>(new.dati->>'avatar'))::int, 0) <= 0 then
    new.dati := new.dati || jsonb_build_object('avatar', '');
  end if;
  new.dati := coalesce(new.dati, '{}'::jsonb) || jsonb_build_object(
    'punti', new.punti,
    'vittorie', coalesce((s->'stats'->>'vittorie')::int, 0),
    'sconfitte', coalesce((s->'stats'->>'sconfitte')::int, 0),
    'carte', (select count(*) from jsonb_object_keys(coalesce(s->'carte', '{}'::jsonb))),
    'vinte_amici', (select count(*) from public.sfide_amici where (sfidante = new.user_id and vinto) or (sfidato = new.user_id and not vinto)),
    'vinte_vivo', (select count(*) from public.partite_vivo where vincitore = new.user_id and stato in ('ok', 'abbandono') and punti > 0 and creata >= public.inizio_classifica()),
    'giocate_vivo', (select count(*) from public.partite_vivo where (a = new.user_id or b = new.user_id) and stato in ('ok', 'abbandono') and creata >= public.inizio_classifica()),
    'livello', public.livello_giocatore(s));   -- nov 2026: il livello giocatore viene dal salvataggio, non dal dispositivo
  -- nov 2026: vetrina, cosmetici e statistiche del profilo (dal salvataggio; la vetrina solo con carte trovate davvero)
  new.dati := new.dati || jsonb_build_object(
    'vetrina', coalesce((select jsonb_agg(v) from (select v from jsonb_array_elements_text(case when jsonb_typeof(s->'vetrina') = 'array' then s->'vetrina' else '[]'::jsonb end) v
                 where v ~ '^[a-z0-9_-]{1,40}$' and coalesce((s->'carte'->>v)::int, 0) > 0 limit 3) x), '[]'::jsonb),
    'cornice', public.cosm_valido(s, 'cornice'),
    'stileNome', public.cosm_valido(s, 'nome'),
    'sfondo', public.cosm_valido(s, 'sfondo'),
    'stelle', (select coalesce(sum(jsonb_array_length(m->'presi')), 0) from jsonb_each(case when jsonb_typeof(s->'maestria') = 'object' then s->'maestria' else '{}'::jsonb end) e(k, m)
               where jsonb_typeof(m->'presi') = 'array'),
    'preferita', coalesce((select k from jsonb_each_text(case when jsonb_typeof(s->'usi') = 'object' then s->'usi' else '{}'::jsonb end) e(k, v)
               where v ~ '^[0-9]{1,9}$' and coalesce((s->'carte'->>k)::int, 0) > 0 order by v::int desc limit 1), ''),
    'seriePref', case when coalesce(new.dati->>'seriePref', '') ~ '^[a-z0-9]{1,20}$' then new.dati->>'seriePref' else '' end,
    -- nov 2026: Lunga Notte e Scalata (classifica tra amici: albe di sempre e piano più alto della settimana)
    'albe', case when coalesce(s->'stats'->>'albe', '') ~ '^[0-9]{1,6}$' then (s->'stats'->>'albe')::int else 0 end,
    'scalataSett', case when coalesce(s->'stats'->'scalataSett'->>'sett', '') ~ '^[0-9]{4}-W[0-9]{2}$' then s->'stats'->'scalataSett'->>'sett' else '' end,
    'scalataPiano', case when coalesce(s->'stats'->'scalataSett'->>'piano', '') ~ '^[0-9]{1,4}$' then (s->'stats'->'scalataSett'->>'piano')::int else 0 end,
    -- record nel profilo (anche per gli amici): fermata più lontana della Notte, piano più alto della Scalata, miglior Arena
    'notteMax', case when coalesce(s->'stats'->>'notteMax', '') ~ '^[0-9]{1,2}$' then least((s->'stats'->>'notteMax')::int, 10) else 0 end,
    'scalataMax', case when coalesce(s->'stats'->>'scalataMax', '') ~ '^[0-9]{1,4}$' then (s->'stats'->>'scalataMax')::int else 0 end,
    'arenaMax', case when coalesce(s->'stats'->>'arenaMax', '') ~ '^[0-9]{1,2}$' then least((s->'stats'->>'arenaMax')::int, 7) else 0 end,
    'arene', case when coalesce(s->'stats'->>'arene', '') ~ '^[0-9]{1,6}$' then (s->'stats'->>'arene')::int else 0 end,
    -- le carte della vetrina come sono nella collezione: livello, lode, olografica, Ultra, ascese, cornice e maestria
    'vetrinaDett', coalesce((select jsonb_agg(jsonb_build_object(
        'id', v,
        'liv', least(30, greatest(1, case when coalesce(s->'liv'->>v, '') ~ '^[0-9]{1,2}$' then (s->'liv'->>v)::int else 1 end)),
        'lode', coalesce(s->'liv'->>v, '') ~ '^[0-9]{1,2}$' and (s->'liv'->>v)::int >= 30 and coalesce(s->'lodeXp'->>v, '') ~ '^[0-9]{1,7}$' and (s->'lodeXp'->>v)::int >= 2000,
        'olo', coalesce(s->'olo'->>v, '') = 'true',
        'ultra', coalesce(s->'ultra'->>v, '') = 'true',
        'asc', case when coalesce(s->'asc'->>v, '') ~ '^[0-3]$' then (s->'asc'->>v)::int else 0 end,
        'stelle', case when jsonb_typeof(s->'maestria'->v->'presi') = 'array' then least(5, jsonb_array_length(s->'maestria'->v->'presi')) else 0 end,
        'cc', case when coalesce(s->'cosm'->'carte'->>v, '') ~ '^cc-[a-z0-9-]{1,30}$'
                    and ((s->'cosm'->'carte'->>v) <> 'cc-maestro' and coalesce(s->'cosm'->'have'->>(s->'cosm'->'carte'->>v), '') = 'true'
                      or (s->'cosm'->'carte'->>v) = 'cc-maestro' and jsonb_typeof(s->'maestria'->v->'presi') = 'array' and jsonb_array_length(s->'maestria'->v->'presi') >= 5)
                   then s->'cosm'->'carte'->>v else '' end))
      from (select v from jsonb_array_elements_text(case when jsonb_typeof(s->'vetrina') = 'array' then s->'vetrina' else '[]'::jsonb end) v
            where v ~ '^[a-z0-9_-]{1,40}$' and coalesce((s->'carte'->>v)::int, 0) > 0 limit 3) x), '[]'::jsonb));
  new.aggiornato := now();
  return new;
end $$;

create or replace function public.annulla_sfide_di(u uuid, giorni integer default 14) returns integer
language plpgsql security definer set search_path = public as $$
declare n int; vittime uuid[];
begin
  if not public.sono_admin() then raise exception 'Solo l''admin'; end if;
  select array_agg(distinct sfidato) into vittime from public.sfide_amici where sfidante = u and quando > now() - make_interval(days => giorni);
  delete from public.sfide_amici where sfidante = u and quando > now() - make_interval(days => giorni);
  get diagnostics n = row_count;
  delete from public.gara_settimane where user_id = u and settimana = public.gara_settimana();   -- e le corone di questa settimana
  delete from public.coppa where user_id = u and settimana = public.gara_settimana();   -- e la coppa
  update public.classifica set aggiornato = now() where user_id = u or user_id = any (coalesce(vittime, '{}'));
  insert into public.registro (user_id, tipo, dettagli) values (u, 'rimedio', jsonb_build_object('cosa', 'sfide annullate', 'quante', n));
  return n;
end $$;

-- il pannello admin così sa che il database è aggiornato
create or replace function public.versione_schema() returns text language sql immutable as $$ select '7095bd6f9e'::text $$;
notify pgrst, 'reload schema';
