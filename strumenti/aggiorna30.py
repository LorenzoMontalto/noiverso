# Compone supabase/aggiorna-30-dic-sera.sql prendendo i pezzi da schema.sql, così i due file non possono dire cose diverse.
import re, os
Q = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "supabase"); S = open(f"{Q}/schema.sql", encoding="utf-8").read(); V = open(f"{Q}/aggiorna-29-dic.sql", encoding="utf-8").read()
def funzione(n):
    i = S.index(f"create or replace function public.{n}("); return S[i:S.index("\nend $$;", i) + 8] + "\n"
corone = S[S.index("-- ---------------- Classifica della settimana: le corone"):S.index("-- Livello giocatore (nov 2026) dai punti Fama")]
ver = re.search(r"-- INIZIO VERSIONE.*?\n(create.*?\n)", S, re.S).group(1)
vecchio = V[V.index("-- 1)"):V.index("-- il pannello admin così sa")]
open(f"{Q}/aggiorna-30-dic-sera.sql", "w", encoding="utf-8").write(f"""-- 30 dic 2026: da incollare tutto insieme in Supabase → SQL Editor → New query → Run. Non cancella niente e si può rilanciare senza danni.
-- Contiene anche le modifiche del 29 dicembre: e quelle della mattina del 30: se non avevi ancora eseguito gli altri file, basta questo.

{vecchio}
-- 5) la classifica della settimana con le corone, la posta e la Coppa
drop function if exists public.azzera_classifica();
drop function if exists public.titolo_classifica(text);
{corone}
-- 6) funzioni che c'erano già e ora conoscono le corone
{funzione("chiudi_partita_vivo")}
{funzione("classifica_vera")}
{funzione("annulla_sfide_di")}
-- il pannello admin così sa che il database è aggiornato
{ver}notify pgrst, 'reload schema';
""")
print("scritto aggiorna-30-dic-sera.sql")
