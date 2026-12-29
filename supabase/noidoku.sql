-- ============================================================
--  NOIDOKU — classifica su Supabase
--  Incolla tutto questo file in: Supabase → SQL Editor → New query → Run.
--  Usa gli stessi account di Noiverso e non tocca i dati di Noiverso. Si può eseguire più volte.
--  Versione 4 (28 dic 2026): lingotti salvati × serie di vittorie + bonus tempo; il Caveau (ogni 10 livelli) vale 5 lingotti. Livelli e lingotti già fatti restano.
--  (Solo per chi arriva dalla versione 1, con i punti in migliaia: quei punti si azzerano, i livelli restano.)
-- ============================================================

-- A che livello è arrivato ogni giocatore. «banca» è il tempo di gioco già usato (serve contro i trucchi, vedi sotto).
create table if not exists public.noidoku_giocatori (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  livello    integer not null default 1,
  punti      bigint  not null default 0,
  volto      text    not null default 'rojo',
  banca      timestamptz not null default now() - interval '24 hours',
  molt       integer not null default 1,      -- serie di vittorie: vale per il prossimo livello, da 1 a 5
  borsa      jsonb,                           -- cassaforte e aiuti, per ritrovarli su un altro telefono
  aggiornato timestamptz not null default now()
);
-- Punti di ogni giorno (ora italiana): la classifica riparte da zero a mezzanotte
create table if not exists public.noidoku_giorni (
  giorno     date not null,
  user_id    uuid not null references auth.users (id) on delete cascade,
  punti      integer not null default 0,
  livelli    integer not null default 0,
  aggiornato timestamptz not null default now(),
  primary key (giorno, user_id)
);
create index if not exists noidoku_giorni_punti on public.noidoku_giorni (giorno, punti desc);

-- Passaggio dalla versione 1 (succede una volta sola)
do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'noidoku_giocatori' and column_name = 'molt') then
    alter table public.noidoku_giocatori add column molt integer not null default 1, add column borsa jsonb;
    update public.noidoku_giocatori set punti = 0;
    delete from public.noidoku_giorni;
  end if;
end $$;
drop function if exists public.noidoku_segna(integer, integer, integer, integer, integer, integer);
drop function if exists public.noidoku_punti(integer, integer, integer, integer, integer, integer);
drop function if exists public.noidoku_punti(integer, integer, integer);
drop function if exists public.noidoku_velocita(integer, integer);

-- Tabelle chiuse a tutti: si passa solo dalle funzioni qui sotto
alter table public.noidoku_giocatori enable row level security;
alter table public.noidoku_giorni    enable row level security;
revoke all on public.noidoku_giocatori, public.noidoku_giorni from anon, authenticated;

create or replace function public.noidoku_oggi() returns date language sql stable set search_path = public as $$ select (now() at time zone 'Europe/Rome')::date $$;

-- Grandezza dello schema a ogni livello (uguale a «lato» in fabbrica.js)
create or replace function public.noidoku_lato(l integer) returns integer language sql immutable set search_path = public as $$
  select case when l <= 2 then 5 when l <= 6 then 6 when l <= 14 then 7 when l <= 29 then 8 when l % 5 = 1 then 8 else 9 end $$;

-- Lingotti vinti: salvati (3 meno gli errori) × serie + bonus tempo (entro 1 minuto +5, entro 2 +4 … oltre 5 niente).
-- Ogni 10 livelli c'è il Caveau: una vita sola, ma i lingotti salvati sono 5. Uguale a «punti» in fabbrica.js.
-- Esempi, con serie ×4 e 1 minuto e 20: livello 12 con un errore → 2 × 4 + 4 = 12; Caveau del livello 20 → 5 × 4 + 4 = 24
create or replace function public.noidoku_punti(l integer, errori integer, serie integer, secondi integer) returns integer language sql immutable set search_path = public as $$
  select (case when l % 10 = 0 and errori = 0 then 5 else 3 - errori end) * serie + greatest(0, 6 - greatest(1, ceil(secondi / 60.0)::int)) $$;

create or replace function public.noidoku_nome(u uuid) returns text language sql stable security definer set search_path = public as $$
  select left(coalesce(nullif((select c.dati->>'nome' from public.classifica c where c.user_id = u), ''),
    nullif((select a.raw_user_meta_data->>'nickname' from auth.users a where a.id = u), ''), 'Giocatore'), 24) $$;

-- La mia situazione: livello, punti di oggi, posizione, chi ho davanti
create or replace function public.noidoku_stato() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid(); g public.noidoku_giocatori; oggi date := public.noidoku_oggi(); p int; q timestamptz; pos int; sopra record;
begin
  if me is null then raise exception 'Devi fare l''accesso'; end if;
  select * into g from public.noidoku_giocatori where user_id = me;
  select punti, aggiornato into p, q from public.noidoku_giorni where giorno = oggi and user_id = me;
  p := coalesce(p, 0);
  if p > 0 then
    select count(*) + 1 into pos from public.noidoku_giorni where giorno = oggi and (punti > p or (punti = p and aggiornato < q));
    select user_id, punti into sopra from public.noidoku_giorni where giorno = oggi and (punti > p or (punti = p and aggiornato < q)) order by punti, aggiornato desc limit 1;
  else select user_id, punti into sopra from public.noidoku_giorni where giorno = oggi and punti > 0 order by punti, aggiornato desc limit 1; end if;
  return jsonb_build_object('io', me, 'nome', public.noidoku_nome(me), 'livello', coalesce(g.livello, 1), 'punti', coalesce(g.punti, 0), 'volto', coalesce(g.volto, 'rojo'),
    'versione', 4, 'molt', coalesce(g.molt, 1), 'borsa', g.borsa,
    'oggi', p, 'posizione', pos, 'giocatori', (select count(*) from public.noidoku_giorni where giorno = oggi and punti > 0), 'giorno', oggi,
    'sopra', case when sopra.user_id is null then null else jsonb_build_object('nome', public.noidoku_nome(sopra.user_id), 'punti', sopra.punti) end,
    'fine', ((oggi + 1)::timestamp at time zone 'Europe/Rome'));
end $$;

-- Livello superato. Il gioco manda solo com'è andata: i punti li calcola il server.
-- Contro i trucchi: si può segnare solo il proprio livello attuale, uno alla volta; e il tempo di gioco dichiarato non può
-- superare quello passato davvero (la «banca» parte 24 ore indietro, così chi gioca senza rete può mandare tutto dopo).
-- La serie la tiene il server: sale di 1 a ogni vittoria di fila (massimo 5) e riparte da 1 se il livello è stato perso (tentativo > 1).
create or replace function public.noidoku_vinto(l integer, errori integer, tentativo integer, secondi integer) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); g public.noidoku_giocatori; oggi date := public.noidoku_oggi(); p int; m int; b timestamptz; prima jsonb;
begin
  if me is null then raise exception 'Devi fare l''accesso'; end if;
  if l is null or errori is null or tentativo is null or secondi is null or errori not between 0 and 2 or tentativo not between 1 and 1000 then raise exception 'Risultato non valido'; end if;
  perform pg_advisory_xact_lock(hashtext('noidoku:' || me::text));
  insert into public.noidoku_giocatori (user_id) values (me) on conflict do nothing;
  select * into g from public.noidoku_giocatori where user_id = me for update;
  if l <> g.livello then return public.noidoku_stato() || jsonb_build_object('segnato', false); end if;   -- già segnato da un altro dispositivo
  if secondi < public.noidoku_lato(l) or secondi > 86400 then raise exception 'Tempo non valido'; end if;
  b := greatest(g.banca, now() - interval '24 hours') + make_interval(secs => least(secondi, 3600));
  if b > now() + interval '20 seconds' then raise exception 'Troppo in fretta'; end if;
  prima := public.noidoku_stato();
  m := case when tentativo > 1 then 1 else g.molt end;
  p := public.noidoku_punti(l, errori, m, secondi);
  update public.noidoku_giocatori set livello = l + 1, punti = g.punti + p, molt = least(5, m + 1), banca = b, aggiornato = now() where user_id = me;
  insert into public.noidoku_giorni as x (giorno, user_id, punti, livelli) values (oggi, me, p, 1)
    on conflict (giorno, user_id) do update set punti = x.punti + excluded.punti, livelli = x.livelli + 1, aggiornato = now();
  return public.noidoku_stato() || jsonb_build_object('segnato', true, 'presi', p, 'posizione_prima', prima->'posizione', 'giocatori_prima', prima->'giocatori');
end $$;

-- Cassaforte e aiuti: una copia, per ritrovarli cambiando telefono. Non contano per la classifica.
create or replace function public.noidoku_borsa(b jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Devi fare l''accesso'; end if;
  if b is null or jsonb_typeof(b) <> 'object' or length(b::text) > 400 then raise exception 'Dati non validi'; end if;
  insert into public.noidoku_giocatori (user_id, borsa) values (auth.uid(), b) on conflict (user_id) do update set borsa = excluded.borsa;
end $$;

-- Classifica: 'oggi', 'ieri' oppure 'sempre'. Le corone sono i giorni finiti al primo posto (oggi non conta ancora).
create or replace function public.noidoku_classifica(quale text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid(); oggi date := public.noidoku_oggi();
begin
  if me is null then raise exception 'Devi fare l''accesso'; end if;
  return jsonb_build_object('io', me, 'fine', ((oggi + 1)::timestamp at time zone 'Europe/Rome'), 'righe', coalesce((
    with corone as (select user_id, count(*)::int n from (select user_id, row_number() over (partition by giorno order by punti desc, aggiornato) r from public.noidoku_giorni where giorno < oggi and punti > 0) t where r = 1 group by user_id),
    r as (
      select user_id, punti::bigint, livelli, aggiornato from public.noidoku_giorni where quale in ('oggi', 'ieri') and giorno = oggi - (case when quale = 'ieri' then 1 else 0 end) and punti > 0
      union all select user_id, punti, livello - 1, aggiornato from public.noidoku_giocatori where quale = 'sempre' and punti > 0
      order by 2 desc, 4 limit 100)
    select jsonb_agg(jsonb_build_object('id', r.user_id, 'nome', public.noidoku_nome(r.user_id), 'volto', coalesce(g.volto, 'rojo'), 'punti', r.punti, 'livelli', r.livelli, 'corone', coalesce(c.n, 0)) order by r.punti desc, r.aggiornato)
    from r left join public.noidoku_giocatori g using (user_id) left join corone c using (user_id)), '[]'::jsonb));
end $$;

-- Il volto con cui ti vedono gli altri in classifica
create or replace function public.noidoku_volto(v text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Devi fare l''accesso'; end if;
  if v is null or v not in ('pelado','tigre','reina','chapo','ombra','lobo','bruja','fiesta','rojo','cuervo','diablo') then raise exception 'Volto sconosciuto'; end if;
  insert into public.noidoku_giocatori (user_id, volto) values (auth.uid(), v) on conflict (user_id) do update set volto = excluded.volto;
end $$;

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

revoke all on function public.noidoku_stato(), public.noidoku_vinto(integer, integer, integer, integer), public.noidoku_borsa(jsonb), public.noidoku_classifica(text), public.noidoku_volto(text),
  public.noidoku_nome(uuid), public.noidoku_oggi(), public.noidoku_lato(integer), public.noidoku_punti(integer, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.noidoku_stato(), public.noidoku_vinto(integer, integer, integer, integer), public.noidoku_borsa(jsonb), public.noidoku_classifica(text), public.noidoku_volto(text) to authenticated;
notify pgrst, 'reload schema';
