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

-- 2) il livello giocatore non si ferma più a 200 (è lo stesso di livelli-infiniti.sql: se lo hai già lanciato non cambia niente)
create or replace function public.livello_giocatore(d jsonb) returns integer
language sql immutable as $$
  select case when p >= 57420 then least(1000000, 100 + floor((p - 57420) / 1070))::int
    else least(100, greatest(1, floor((-85 + sqrt(7225 + 20 * p)) / 10)::int + 1)) end
  from (select greatest(0, coalesce(case when d->'lv'->>'punti' ~ '^[0-9]+(\.[0-9]+)?$' then (d->'lv'->>'punti')::numeric end, 0)) as p) x
$$;

-- il pannello admin così sa che il database è aggiornato (solo se lo era già prima di queste modifiche)
do $do$ begin
  if public.versione_schema() in ('3ae11aa662', '859e5e0aa1') then
    execute $q$create or replace function public.versione_schema() returns text language sql immutable as $$ select '6ac7562cc1'::text $$$q$;
  end if;
end $do$;
