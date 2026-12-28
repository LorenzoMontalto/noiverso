-- 28 dic 2026: il livello giocatore non si ferma più a 200 (classifica e profilo degli amici).
-- Si incolla una volta sola nell'SQL Editor di Supabase. Non aggiunge tabelle né dati.
create or replace function public.livello_giocatore(d jsonb) returns integer
language sql immutable as $$
  select case when p >= 57420 then least(1000000, 100 + floor((p - 57420) / 1070))::int
    else least(100, greatest(1, floor((-85 + sqrt(7225 + 20 * p)) / 10)::int + 1)) end
  from (select greatest(0, coalesce(case when d->'lv'->>'punti' ~ '^[0-9]+(\.[0-9]+)?$' then (d->'lv'->>'punti')::numeric end, 0)) as p) x
$$;
-- il pannello admin così sa che il database è aggiornato (solo se lo era già prima di questa modifica)
do $do$ begin
  if public.versione_schema() = '3ae11aa662' then
    execute $q$create or replace function public.versione_schema() returns text language sql immutable as $$ select '859e5e0aa1'::text $$$q$;
  end if;
end $do$;
