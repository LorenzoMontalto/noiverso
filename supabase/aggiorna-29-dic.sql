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

-- il pannello admin così sa che il database è aggiornato (solo se lo era già prima di queste modifiche)
do $do$ begin
  if public.versione_schema() in ('3ae11aa662', '859e5e0aa1', '6ac7562cc1') then
    execute $q$create or replace function public.versione_schema() returns text language sql immutable as $$ select '5dbcf13da2'::text $$$q$;
  end if;
end $do$;
