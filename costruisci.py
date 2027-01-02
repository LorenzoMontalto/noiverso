#!/usr/bin/env python3
"""Costruisce la cartella sito/ (quella pubblicata) a partire da sorgente/.
I file con il codice prendono nel nome un'impronta del contenuto (es. app.1a2b3c4d.js):
così ogni aggiornamento arriva subito a tutti, senza copie vecchie in memoria."""
import hashlib, os, re, shutil
QUI = os.path.dirname(os.path.abspath(__file__))
SRC, OUT = os.path.join(QUI, "sorgente"), os.path.join(QUI, "sito")
CODICE = ["carte", "zone-motore", "zone-carte", "varianti", "effetti", "suoni", "scena3d", "finali", "mappe", "storia", "leggenda", "tutorial", "missioni", "sociale", "collezione", "diretta", "online", "reazioni", "eventi", "progressi", "extra", "telaio", "stili", "sfondi", "arredi", "pannelli", "schermate", "blocco", "gara", "coppa", "banco", "lobby", "stagioni", "giorno", "minigiochi", "zone", "chat", "soglia", "app", "supabase-ponte", "immagini"]
LIBRERIE = ["three.min", "supabase.min"]

# Il server deve sapere la rarità di ogni carta (per gli scambi): la copia da carte.js dentro schema.sql
carte_js = open(os.path.join(SRC, "carte.js"), encoding="utf-8").read()
coppie = re.findall(r'\{ id: "([a-z0-9_-]+)",[^}]*?rarita: "(comune|rara|epica|leggendaria|ultra|jolly)"', carte_js)
assert len(coppie) >= 60, len(coppie)
blocco = ("-- INIZIO RARITA (scritto da costruisci.py a partire da sorgente/carte.js: non modificarlo a mano)\n"
  "create or replace function public.rarita_base(carta text) returns text language sql immutable as $$\n  select case carta\n"
  + "".join(f"    when '{i}' then '{r}'\n" for i, r in coppie) + "  end;\n$$;\n-- FINE RARITA")
schema_p = os.path.join(QUI, "supabase", "schema.sql")
schema = open(schema_p, encoding="utf-8").read()
nuovo_schema = re.sub(r"-- INIZIO RARITA.*?-- FINE RARITA", lambda m: blocco, schema, flags=re.S)
# Versione del database (nov 2026): un'impronta di schema.sql. Il gioco la conosce e il server la restituisce con
# versione_schema(): se sono diverse, il pannello admin avvisa che schema.sql va eseguito di nuovo su Supabase.
senza = re.sub(r"-- INIZIO VERSIONE.*?-- FINE VERSIONE", "", nuovo_schema, flags=re.S)
VERSIONE_SCHEMA = hashlib.sha256(senza.encode()).hexdigest()[:10]
blocco_v = ("-- INIZIO VERSIONE (scritto da costruisci.py: non modificarlo a mano)\n"
  f"create or replace function public.versione_schema() returns text language sql immutable as $$ select '{VERSIONE_SCHEMA}'::text $$;\n"
  "grant execute on function public.versione_schema() to anon, authenticated;\n-- FINE VERSIONE")
if "-- INIZIO VERSIONE" in nuovo_schema: nuovo_schema = re.sub(r"-- INIZIO VERSIONE.*?-- FINE VERSIONE", lambda m: blocco_v, nuovo_schema, flags=re.S)
else: nuovo_schema = nuovo_schema.rstrip() + "\n\n-- ---------------- Versione del database ----------------\n" + blocco_v + "\n"
if nuovo_schema != schema: open(schema_p, "w", encoding="utf-8").write(nuovo_schema)
shutil.rmtree(OUT, ignore_errors=True)
os.makedirs(OUT)
for cartella in ["icone", "suoni"]:   # le immagini delle carte stanno nello spazio privato di Supabase
    shutil.copytree(os.path.join(SRC, cartella), os.path.join(OUT, cartella))
# dic 2026: foto delle carte cifrate (foto/<nome>.bin): sul sito, senza la chiave non si vedono
import json as _json
FOTO = sorted(f[:-4] for f in os.listdir(os.path.join(SRC, "foto")) if f.endswith(".bin")) if os.path.isdir(os.path.join(SRC, "foto")) else []
if FOTO: shutil.copytree(os.path.join(SRC, "foto"), os.path.join(OUT, "foto"), ignore=shutil.ignore_patterns("*.webp", "*.jpg", "*.png"))
# 28 dic 2026: sfondi dei campi e della lobby. Nel nome c'è l'impronta: se ne cambio uno, i giocatori scaricano solo quello
ARENE = {}
os.makedirs(os.path.join(OUT, "arene"))
for f in sorted(os.listdir(os.path.join(SRC, "arene"))) if os.path.isdir(os.path.join(SRC, "arene")) else []:
    if f.endswith(".webp"):
        d = open(os.path.join(SRC, "arene", f), "rb").read(); ARENE[f[:-5]] = f"{f[:-5]}.{hashlib.sha256(d).hexdigest()[:8]}.webp"
        open(os.path.join(OUT, "arene", ARENE[f[:-5]]), "wb").write(d)
for f in ["config.js", "manifest.webmanifest", "installa.html", "emoji-it.json"]:
    shutil.copy(os.path.join(SRC, f), os.path.join(OUT, f))
html = open(os.path.join(SRC, "index.html"), encoding="utf-8").read()
html = re.sub(r"/\*IMG:([\w-]+)\*/", lambda m: f"url(arene/{ARENE[m[1]]})" if m[1] in ARENE else "none", html)   # sfondi citati negli stili
nomi = []
for nome in CODICE + LIBRERIE:
    dati = open(os.path.join(SRC, nome + ".js"), "rb").read().replace(b"__VERSIONE_SCHEMA__", VERSIONE_SCHEMA.encode())
    if nome == "lobby": dati = dati.replace(b"/*ARENE*/{}/*ARENE*/", _json.dumps(ARENE).encode())
    if nome == "immagini": dati = dati.replace(b"/*FOTO*/[]/*FOTO*/", _json.dumps(FOTO).encode())
    impronta = hashlib.sha256(dati).hexdigest()[:8]
    nuovo = f"{nome}.{impronta}.js"
    open(os.path.join(OUT, nuovo), "wb").write(dati)
    html, n = re.subn(rf'src="{re.escape(nome)}\.js"', f'src="{nuovo}"', html)
    assert n == 1, nome
    nomi.append(nuovo)
open(os.path.join(OUT, "index.html"), "w", encoding="utf-8").write(html)
versione = hashlib.sha256(("".join(nomi) + html).encode()).hexdigest()[:8]   # anche index.html (stili), così ogni modifica arriva a tutti
base = ["./", "installa.html", "manifest.webmanifest", "icone/icona-192.png", "icone/icona-512.png", "icone/apple-touch-icon.png"] + nomi
sw = open(os.path.join(SRC, "sw.js"), encoding="utf-8").read().replace("__VERSIONE__", versione).replace("__FILE__", ", ".join(f'"{x}"' for x in base))
open(os.path.join(OUT, "sw.js"), "w", encoding="utf-8").write(sw)
open(os.path.join(OUT, ".nojekyll"), "w").close()

# dic 2026: Noidoku, il rompicapo (sorgente/noidoku/ → sito/noidoku/). Sta nello stesso sito, così usa lo stesso accesso di Noiverso.
NS, NO = os.path.join(SRC, "noidoku"), os.path.join(OUT, "noidoku")
os.makedirs(NO); shutil.copytree(os.path.join(NS, "icone"), os.path.join(NO, "icone")); shutil.copy(os.path.join(NS, "manifest.webmanifest"), NO)
n_html, n_nomi = open(os.path.join(NS, "index.html"), encoding="utf-8").read(), {}
for nome in ["motore", "fabbrica", "livelli", "volti", "rete", "lavoratore", "gioco", "amici"]:   # lavoratore e gioco per ultimi: citano gli altri
    testo = open(os.path.join(NS, nome + ".js"), encoding="utf-8").read()
    if nome in ("lavoratore", "gioco"):
        for k, v in n_nomi.items(): testo = testo.replace(f'"{k}.js"', f'"{v}"')
    n_nomi[nome] = f"{nome}.{hashlib.sha256(testo.encode()).hexdigest()[:8]}.js"
    open(os.path.join(NO, n_nomi[nome]), "w", encoding="utf-8").write(testo)
    if nome != "lavoratore":
        assert n_html.count(f'src="{nome}.js"') == 1, nome
        n_html = n_html.replace(f'src="{nome}.js"', f'src="{n_nomi[nome]}"')
n_sb = "../" + next(x for x in nomi if x.startswith("supabase.min."))
assert n_html.count("<!-- RETE -->") == 1 and n_html.count("</title>") == 1
n_html = n_html.replace("<!-- RETE -->", f'<script src="../config.js"></script><script src="{n_sb}"></script>')
n_dir = "../" + next(x for x in nomi if x.startswith("diretta."))   # lo stesso file che usa Noiverso
assert n_html.count("<!-- DIRETTA -->") == 1; n_html = n_html.replace("<!-- DIRETTA -->", f'<script src="{n_dir}"></script>')
n_html = n_html.replace("</title>", '</title>\n<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icone/icona-192.png"><link rel="apple-touch-icon" href="icone/apple-touch-icon.png"><meta name="theme-color" content="#0a0822"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Noidoku"><meta name="apple-mobile-web-app-status-bar-style" content="black">\n<script>if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));</script>')
open(os.path.join(NO, "index.html"), "w", encoding="utf-8").write(n_html)
n_base = ["./", "../config.js", n_sb, n_dir, "manifest.webmanifest", "icone/icona-192.png"] + list(n_nomi.values())
open(os.path.join(NO, "sw.js"), "w", encoding="utf-8").write(open(os.path.join(NS, "sw.js"), encoding="utf-8").read().replace("__VERSIONE__", hashlib.sha256((n_html + "".join(n_nomi.values())).encode()).hexdigest()[:8]).replace("__FILE__", ", ".join(f'"{x}"' for x in n_base)))

print("sito/ pronto · versione", versione, "· database", VERSIONE_SCHEMA, "· foto cifrate", len(FOTO))

# Controllo (nov 2026): ogni serie nuova deve avere la data di uscita in USCITA_SERIE (eventi.js),
# altrimenti entra subito nella rotazione e sposta le prossime settimane in evidenza e i boss.
import re as _re
_carte = open("sorgente/carte.js", encoding="utf8").read()
_serie = _re.findall(r"^  (\w+):\s+\{ nome:", _carte[_carte.index("const SERIE = {"):_carte.index("};", _carte.index("const SERIE = {"))], _re.M)
_ev = open("sorgente/eventi.js", encoding="utf8").read()
_usc = _ev[_ev.index("const USCITA_SERIE = {"):]; _usc = _usc[:_usc.index("};") + 2]
_senza = [x for x in _serie[17:] if x + ":" not in _usc.replace(" ", "")]
if _senza: print("ATTENZIONE: serie senza data di uscita in USCITA_SERIE (eventi.js):", ", ".join(_senza))
