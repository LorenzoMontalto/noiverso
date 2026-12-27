-- ============================================================
--  NOIDOKU — classifica su Supabase
--  Incolla tutto questo file in: Supabase → SQL Editor → New query → Run.
--  Usa gli stessi account di Noiverso e non tocca i dati di Noiverso. Si può eseguire più volte.
--  Versione 2 (27 dic 2026): si contano i lingotti, come lingotti salvati × serie di vittorie × velocità.
--  La prima volta azzera i punti fatti con la vecchia formula (erano in migliaia, non si possono confrontare);
--  il livello a cui è arrivato ognuno resta.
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

-- Passaggio dalla versione 1 alla 2 (succede una volta sola)
do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'noidoku_giocatori' and column_name = 'molt') then
    alter table public.noidoku_giocatori add column molt integer not null default 1, add column borsa jsonb;
    update public.noidoku_giocatori set punti = 0;
    delete from public.noidoku_giorni;
  end if;
end $$;
drop function if exists public.noidoku_segna(integer, integer, integer, integer, integer, integer);
drop function if exists public.noidoku_punti(integer, integer, integer, integer, integer, integer);

-- Tabelle chiuse a tutti: si passa solo dalle funzioni qui sotto
alter table public.noidoku_giocatori enable row level security;
alter table public.noidoku_giorni    enable row level security;
revoke all on public.noidoku_giocatori, public.noidoku_giorni from anon, authenticated;

create or replace function public.noidoku_oggi() returns date language sql stable set search_path = public as $$ select (now() at time zone 'Europe/Rome')::date $$;

-- Grandezza dello schema a ogni livello (uguale a «lato» in fabbrica.js)
create or replace function public.noidoku_lato(l integer) returns integer language sql immutable set search_path = public as $$
  select case when l <= 2 then 5 when l <= 6 then 6 when l <= 14 then 7 when l <= 29 then 8 when l % 5 = 1 then 8 else 9 end $$;

-- Velocità: ×3, ×2 o ×1 secondo i secondi impiegati (uguale a «perTempo» in fabbrica.js)
create or replace function public.noidoku_velocita(l integer, secondi integer) returns integer language sql immutable set search_path = public as $$
  select case when secondi <= t.a then 3 when secondi <= t.b then 2 else 1 end
  from (values (5, 20, 50), (6, 35, 80), (7, 60, 150), (8, 100, 240), (9, 150, 360)) t(n, a, b) where t.n = public.noidoku_lato(l) $$;
-- Lingotti vinti: salvati (3 meno gli errori) × serie × velocità. Esempio: un errore, serie ×4, veloce ×3 → 2 × 4 × 3 = 24
create or replace function public.noidoku_punti(l integer, errori integer, serie integer, secondi integer) returns integer language sql immutable set search_path = public as $$
  select (3 - errori) * serie * public.noidoku_velocita(l, secondi) $$;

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
    'versione', 2, 'molt', coalesce(g.molt, 1), 'borsa', g.borsa,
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

revoke all on function public.noidoku_stato(), public.noidoku_vinto(integer, integer, integer, integer), public.noidoku_borsa(jsonb), public.noidoku_classifica(text), public.noidoku_volto(text),
  public.noidoku_nome(uuid), public.noidoku_oggi(), public.noidoku_lato(integer), public.noidoku_punti(integer, integer, integer, integer), public.noidoku_velocita(integer, integer) from public, anon, authenticated;
grant execute on function public.noidoku_stato(), public.noidoku_vinto(integer, integer, integer, integer), public.noidoku_borsa(jsonb), public.noidoku_classifica(text), public.noidoku_volto(text) to authenticated;
notify pgrst, 'reload schema';
