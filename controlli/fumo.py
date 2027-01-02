# Controllo automatico (gira su GitHub prima di ogni pubblicazione): apre il gioco in un browser vero,
# con un Supabase finto, e prova le cose principali come farebbe un giocatore. Se qualcosa si rompe
# (un errore nella pagina o un passaggio che non funziona) esce con errore e il sito NON viene pubblicato.
import asyncio, glob, os, shutil, subprocess, sys, tempfile, time
from playwright.async_api import async_playwright

QUI = os.path.dirname(os.path.abspath(__file__))
SITO = os.path.join(QUI, "..", "sito")
CARTELLA = tempfile.mkdtemp()
shutil.copytree(SITO, CARTELLA, dirs_exist_ok=True)
SB = os.path.basename(glob.glob(os.path.join(CARTELLA, "supabase.min.*.js"))[0])
PORTA = "8799"
srv = subprocess.Popen([sys.executable, "-m", "http.server", PORTA, "--bind", "127.0.0.1"], cwd=CARTELLA, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
URL = f"http://127.0.0.1:{PORTA}/index.html"
problemi = []

def controlla(cosa, ok):
    print(("OK   " if ok else "NO   ") + cosa)
    if not ok:
        problemi.append(cosa)
        if os.environ.get("GITHUB_ACTIONS"): print(f"::error title=Controllo non superato::{cosa}")   # così si legge anche dalla pagina pubblica

async def giro(b, nome, w, h, mobile):
    ctx = await b.new_context(viewport={"width": w, "height": h}, is_mobile=mobile, has_touch=mobile)
    errori = []
    await ctx.route(f"**/{SB}", lambda r: r.fulfill(path=os.path.join(QUI, "finto-supabase.js"), content_type="application/javascript"))
    await ctx.route("https://fonts.googleapis.com/**", lambda r: r.fulfill(body="", content_type="text/css"))
    await ctx.route("https://*.supabase.co/**", lambda r: r.fulfill(body="", content_type="image/webp"))
    pg = await ctx.new_page()
    pg.on("pageerror", lambda e: errori.append(str(e) + " | " + (getattr(e, "stack", "") or "")[:400]))
    pg.on("console", lambda m: errori.append(m.text) if m.type == "error" and "favicon" not in m.text and "Failed to load resource" not in m.text else None)
    J = pg.evaluate
    await pg.goto(URL); await pg.wait_for_timeout(1500)
    controlla(f"[{nome}] apertura: portale, logo e carte coperte", await J("!document.querySelector('#soglia').hidden && document.querySelectorAll('.sg-c').length === 9 && !document.querySelector('.sg-c img')"))
    # account nuovo
    await pg.fill("#acc-nick", "Prova" + nome); await pg.fill("#acc-pass", "segreta1"); await pg.click("#form-account button[type=submit]"); await pg.wait_for_timeout(2500)
    await pg.click("#form-profilo button[type=submit]"); await pg.wait_for_timeout(2500)
    if await J("!!document.querySelector('[data-tut=\"esci\"]')"): await pg.click('[data-tut="esci"]'); await pg.wait_for_timeout(1000)
    await J("chiudiModale()")
    controlla(f"[{nome}] il gioco parte e mostra la home", await J("vista === 'strada' && document.querySelector('#soglia').hidden && !!document.querySelector('#vista .lb-gioca')"))
    # chat (dic 2026): il tasto c'è, si apre, si scrive in pubblica e il messaggio compare
    await pg.wait_for_timeout(5500)
    await J("Chat.apri()"); await pg.wait_for_timeout(800)
    await pg.fill("#chat-testo", "Ciao dal controllo " + nome); await J("document.querySelector('[data-chat-manda]').click()"); await pg.wait_for_timeout(900)
    controlla(f"[{nome}] chat: il messaggio scritto compare", await J("[...document.querySelectorAll('#chat-pannello .chat-msg.mio p')].some(p => p.textContent.includes('Ciao dal controllo'))"))
    await J("Chat.chiudi()")
    # il premio di accesso può comparire in ritardo sui computer lenti: lo aspetto e lo chiudo, se no copre i tasti
    for _ in range(30):
        if await J("!!document.querySelector('.accesso-pop') || !Missioni.accesso().pronto || !!window._accessoVisto"): break
        await pg.wait_for_timeout(300)
    await J("chiudiModale()"); await pg.wait_for_timeout(400)
    # bustina: apertura, Skippa, riepilogo
    await J("S.inventario.normale = (S.inventario.normale || 0) + 2; salva(); vai('bustine')"); await pg.wait_for_timeout(800)
    await pg.click('[data-apri="normale"]'); await pg.wait_for_timeout(3500)
    if await J("!$('#apertura').hidden"):
        await pg.mouse.click(w / 2, h / 2); await pg.wait_for_timeout(3000)
        await J("document.querySelector('[data-azione=\"riepilogo-bustina\"]')?.click()")
    else:
        await J("document.querySelector('.apertura2d [data-azione=\"riepilogo-bustina\"]')?.click()")
    await pg.wait_for_timeout(1000)
    controlla(f"[{nome}] bustina aperta con riepilogo delle carte", await J("document.querySelectorAll('.riepilogo-bustina .rb-carta').length >= 4"))
    await J("document.querySelector('[data-azione=\"chiudi-riepilogo\"]')?.click()"); await pg.wait_for_timeout(600)
    # 30 dic 2026: tante bustine insieme, dall'inizio al riepilogo (tocco vero, carte tutte girate)
    await J("(() => { S.inventario.normale = 3; SerieCompleta.prepara = () => {}; usaBlocco('normale'); })()")
    for _ in range(60):
        await pg.wait_for_timeout(300)
        if await J("!!document.querySelector('.bk')"): await pg.mouse.click(180, 260)
        if await J("!!document.querySelector('.rs.svelato')"): break
    controlla(f"[{nome}] tante bustine insieme: le carte si girano tutte", await J("document.querySelector('#apertura').hidden && document.querySelectorAll('.rs-c').length > 3 && !document.querySelector('.rs-c:not(.su)')"))
    await J("document.querySelector('[data-azione=\"chiudi-riepilogo\"]')?.click()"); await pg.wait_for_timeout(500)
    await J("S.inventario.normale = 3; salva()")
    # il podio: foto, nome e grado al centro del loro gradino, anche con nomi lunghi
    await J("(() => { chiudiModale(); vai('classifica'); const d = document.createElement('div'); d.id = 'prova-podio'; d.style.cssText = 'position:fixed;inset:0;z-index:90;overflow:auto'; document.body.appendChild(d); d.innerHTML = Pannelli.classifica([['a', 'MassimilianoRossi22', 99], ['b', 'ilgrandelorenzo99999', 40], ['c', 'Simone De Montis Junior', 9]].map(([id, nome, punti]) => ({ id, nome, punti }))); })()"); await pg.wait_for_timeout(500)
    controlla(f"[{nome}] podio: tutto al centro del gradino", await J("[...document.querySelectorAll('#prova-podio .cl-p')].length === 3 && [...document.querySelectorAll('#prova-podio .cl-p')].every(p => { const q = p.getBoundingClientRect(), m = q.left + q.width / 2; return q.width > 40 && [...p.children].every(x => { const y = x.getBoundingClientRect(); return Math.abs(y.left + y.width / 2 - m) < 2 && y.width <= q.width + 1; }); })"))
    await J("document.querySelector('#prova-podio')?.remove()")
    # le pagine principali
    for v in ["squadra", "album", "negozio", "sfida", "pass", "storia", "classifica", "online", "strada",
              "modo-storia", "modo-leggenda", "leggenda", "modo-zone", "modo-arena", "modo-settimana", "modo-boss", "modo-bossgiorno", "modo-vivo", "modo-amici"]:
        await J(f"chiudiModale(); vai('{v}')"); await pg.wait_for_timeout(700)
        controlla(f"[{nome}] pagina {v}", await J(f"vista === '{v}' && document.querySelector('#vista').innerText.length > 40"))
        controlla(f"[{nome}] pagina {v}: niente esce di lato", await J("document.documentElement.scrollWidth <= innerWidth + 1"))
    # 30 dic 2026: album, profilo e filtri con clic veri
    async def tocca(sel, cosa, prova):
        try: await pg.click(sel, timeout=8000); await pg.wait_for_timeout(500); controlla(f"[{nome}] {cosa}", await J(prova))
        except Exception as e: controlla(f"[{nome}] {cosa}", False, str(e)[-200:])
    await J("chiudiModale(); vai('album')"); await pg.wait_for_timeout(600)
    await tocca(".al-t", "album: una serie si apre", "!!filtroAlbum && !!document.querySelector('.al-testa') && document.querySelectorAll('.al-c').length > 3")
    await tocca(".al-testa .md-ind", "album: si torna alle serie", "!filtroAlbum && document.querySelectorAll('.al-t').length === ORDINE_SERIE.length")
    await tocca("[data-scheda-album=trofei]", "album: trofei", "document.querySelectorAll('.tr').length > 20")
    await tocca("[data-scheda-album=carte]", "album: di nuovo le carte", "!!document.querySelector('.al-g')")
    for k in ["aspetto", "impostazioni", "account", "profilo"]:
        if k == "aspetto": await tocca("#profilo-btn", "profilo: si apre", "!!document.querySelector('.pf.mio')")
        await tocca(f"[data-pf-scheda={k}]", f"profilo: scheda {k}", f"Schermate.scheda === '{k}' && document.querySelector('.pf-corpo').innerText.length > 40")
    await tocca("[data-pf-posto='0']", "profilo: si sceglie una carta per la vetrina", "document.querySelectorAll('.pf-lista [data-pf-metti]').length > 0")
    await tocca(".pf-lista [data-pf-metti]", "profilo: la carta va in vetrina", "Vetrina.lista().length === 1 && document.querySelectorAll('.pf-v .zc-arte').length === 1")
    await tocca("#modale-chiudi", "profilo: si chiude", "document.querySelector('#modale').hidden")
    await J("vai('squadra')"); await pg.wait_for_timeout(500)
    await tocca("[data-fl-apri=mazzi]", "mazzi: i filtri si aprono", "!document.querySelector('#zona-filtri').classList.contains('chiusa')")
    await tocca('.fl-b[data-f=rar][data-k=comune]', "mazzi: filtro per rarità sopra la lista", "document.querySelector('.fl-b[data-f=rar][data-k=comune]').getAttribute('aria-pressed') === 'true'")
    await J("document.querySelector('[data-zona=f-via]')?.click()")
    # nov 2026: il menu a 5 sezioni e le schede del negozio
    for g, attesa in [("sfida", "sfida"), ("carte", "bustine|album|squadra"), ("negozio", "negozio"), ("amici", "classifica|online"), ("strada", "strada")]:
        await J(f"chiudiModale(); document.querySelector('.nav [data-vista=\"{g}\"]').click()"); await pg.wait_for_timeout(700)
        controlla(f"[{nome}] menu: {g}", await J(f"/^({attesa})$/.test(vista)"))
    await J("vai('negozio')"); await pg.wait_for_timeout(500)
    for sch in ["offerte", "bustine", "battaglia", "stile"]:
        await J(f"document.querySelector('[data-negozio-scheda=\"{sch}\"]').click()"); await pg.wait_for_timeout(500)
        controlla(f"[{nome}] negozio, scheda {sch}", await J(f"negozioScheda === '{sch}' && document.querySelector('#vista').innerText.length > 80"))
    await J("negozioScheda = 'offerte'")
    # la Battaglia a zone: mazzo di prova, due turni giocati, ritiro
    await J("(() => { chiudiModale(); (S.zone = S.zone || { m: [[], [], []], a: 0, pt: 0, v: 0, s: 0, g: '', r: 0 }).visto = 1; vai('modo-zone'); Zone._prova(ZONE_MAZZI[0].id); avviaSfida('sfidante'); })()")
    for t in (1, 2):
        for _ in range(60):
            if await J("Zone._p() && ['gioca', 'domanda'].includes(Zone._p().fase)"): break
            await pg.wait_for_timeout(250)
        await J("(() => { const P = Zone._p(), m = P.s.lati[0].mano.filter(c => ZM.costo(c) <= P.s.en[0])[0]; if (m) P.messe = [{ u: m.u, z: P.s.turno % 3 }]; document.querySelector('[data-zona=fine]').click(); })()"); await pg.wait_for_timeout(500)
    for _ in range(80):
        if await J("Zone._p() && Zone._p().s.turno === 3 && Zone._p().fase !== 'attesa'"): break
        await pg.wait_for_timeout(250)
    controlla(f"[{nome}] battaglia a zone: si arriva al turno 3", await J("!!Zone._p() && Zone._p().s.turno === 3"))
    await J("(() => { document.querySelector('[data-zona=menu]').click(); document.querySelector('[data-zona=ritiro-si]').click(); })()"); await pg.wait_for_timeout(900)
    # un clic vero, non dal codice: il 30 dic i tasti della fine c'erano ma non ricevevano i tocchi
    try: await pg.click("#zb-premi [data-azione=esci-battaglia]", timeout=8000); controlla(f"[{nome}] fine partita: i tasti si toccano", True)
    except Exception as e: controlla(f"[{nome}] fine partita: i tasti si toccano", False, str(e)[-200:])
    await pg.wait_for_timeout(400)
    controlla(f"[{nome}] battaglia a zone: ci si ritira e si torna alla pagina", await J("!Zone.attiva && !document.querySelector('#zb')"))
    # 30 dic 2026: la Classificata: cerca l'avversario, si gioca, le corone arrivano in classifica
    await J("vai('modo-gara')"); await pg.wait_for_timeout(900)
    try: await pg.click("[data-azione=gara-gioca]", timeout=8000)
    except Exception as e: controlla(f"[{nome}] classificata: il tasto si tocca", False, str(e)[-200:])
    for _ in range(60):
        if await J("Zone.attiva && Zone._p() && Zone._p().fase === 'gioca'"): break
        await pg.wait_for_timeout(250)
    controlla(f"[{nome}] classificata: si trova l'avversario e si gioca", await J("Zone.attiva && livelloAttuale && livelloAttuale.id === 'gara' && Zone._p().s.lati[1].mazzo.length + Zone._p().s.lati[1].mano.length === 12"))
    await J("Zone.finisci(0)")
    for _ in range(40):
        await pg.wait_for_timeout(250)
        if await J("/\\+\\d/.test((document.querySelector('.ga-prese strong') || {}).textContent || '')"): break
    controlla(f"[{nome}] classificata: la vittoria dà corone e la serie sale", await J("Gara.mia().corone > 0 && Gara.stato.serie === 2"))
    try: await pg.click("[data-azione=gara-classifica]", timeout=8000)
    except Exception as e: controlla(f"[{nome}] classificata: il tasto Classifica si tocca", False, str(e)[-200:])
    await pg.wait_for_timeout(900)
    controlla(f"[{nome}] classificata: in classifica ci sono le corone", await J("vista === 'classifica' && !Zone.attiva && /corona|corone/.test(document.querySelector('.ga-mio').innerText)"))
    # 30 dic 2026: formato della settimana, posta, codici, Coppa e replay
    controlla(f"[{nome}] classificata: il mazzo ha solo le serie della settimana", await J("(() => { const F = Gara.formato(), P = Banco.partite()[0]; return F.serie.length === 10 && new Set(F.serie).size === 10 && [...P.foto.mio, ...P.foto.ne].every(i => F.ok.has(i)); })()"))
    controlla(f"[{nome}] formato: ogni serie torna entro quattro settimane", await J("""(() => { const v = new Set(), st = Gara.stato, l = st.settimana, t = new Set(CARTE.filter(c => c.rarita !== 'jolly').map(c => c.serie)); let ok = true; for (let g = 0; g < 8; g++) { v.clear(); for (let w = 0; w < 7; w++) { const d = new Date(Date.parse(l) + (g + w) * 6048e5); st.settimana = d.toISOString().slice(0, 10); Gara.formato().serie.forEach(s => v.add(s)); } if (v.size !== t.size) ok = false; } st.settimana = l; return ok; })()"""))
    controlla(f"[{nome}] codice del mazzo: va e torna, e uno sbagliato non passa", await J("(() => { const m = ZONE_MAZZI[0].carte, c = Banco.codice(m); return new Set(CARTE.map(x => Banco.codice([x.id]).slice(2, 6))).size === CARTE.length && JSON.stringify(Banco.leggi('ecco: ' + c.toLowerCase())) === JSON.stringify(m) && !Banco.leggi(c.slice(0, 9) + (c[9] === 'A' ? 'B' : 'A') + c.slice(10)); })()"))
    controlla(f"[{nome}] ogni modo di giocare costruisce un mazzo da 12", await J("ZONE_STILI.every(T => { const m = Zone.mazzoTema(T, [...Gara.formato().ok]); return m.length === 12 && new Set(m).size === 12; })"))
    r0 = await J("Gara.mia().corone")
    await J("vai('modo-gara')"); await pg.wait_for_timeout(700)
    try: await pg.click("[data-azione=gara-gioca]", timeout=8000)
    except Exception as e: controlla(f"[{nome}] classificata: seconda partita", False, str(e)[-200:])
    for _ in range(60):
        if await J("Zone.attiva && Zone._p() && Zone._p().fase === 'gioca'"): break
        await pg.wait_for_timeout(250)
    await J("(() => { const P = Zone._p(); P.vBot = .5; document.querySelector('[data-zona=rilancia]').click(); })()"); await pg.wait_for_timeout(1600)
    controlla(f"[{nome}] posta: il rilancio raddoppia le corone", await J("Zone._p() && Zone._p().posta === 2 && /corone/.test(document.querySelector('.zb-info').innerText)"))
    await J("Zone.finisci(1)")
    for _ in range(40):
        await pg.wait_for_timeout(250)
        if await J("/\\d/.test((document.querySelector('.ga-prese strong') || {}).textContent || '')"): break
    controlla(f"[{nome}] posta: chi perde lascia serie × (posta − 1) corone", await J(f"Gara.mia().corone <= Math.max(0, {r0} - 2) + 1 && Gara.stato.serie === 1"))
    await J("document.querySelector('.zb-fin [data-banco=rivedi]').click()"); await pg.wait_for_timeout(2500)
    controlla(f"[{nome}] replay: la partita si rivede", await J("Banco.rivedo && Zone.attiva && !!document.querySelector('.zb-rv')"))
    await J("Banco.esci(); vai('modo-coppa')"); await pg.wait_for_timeout(1200)
    try: await pg.click("[data-azione=coppa-gioca]", timeout=8000)
    except Exception as e: controlla(f"[{nome}] coppa: il tasto si tocca", False, str(e)[-200:])
    for _ in range(60):
        if await J("Zone.attiva && Zone._p() && Zone._p().fase === 'gioca'"): break
        await pg.wait_for_timeout(250)
    await J("Zone.finisci(0)"); await pg.wait_for_timeout(1500)
    controlla(f"[{nome}] coppa: la partita dà punti e passa alla seconda", await J("Coppa.fatte() === 1 && !!document.querySelector('#zb-premi [data-azione=coppa-gioca]')"))
    await J("esciBattaglia()"); await pg.wait_for_timeout(500)
    # una tappa della storia giocata fino in fondo, con le mosse scelte dal computer anche per me
    await J("chiudiModale(); avviaStoria(0, 0)")
    for _ in range(600):
        f = await J("Zone._p() && Zone._p().fase")
        if f == "finita": break
        if f == "gioca": await J("(() => { const P = Zone._p(); P.messe = ZM.pensa(P.s, 0, 2).mosse; document.querySelector('[data-zona=fine]').click(); })()")
        await pg.wait_for_timeout(250)
    await pg.wait_for_timeout(600)
    controlla(f"[{nome}] la battaglia arriva alla fine", await J("!!B && B.vincitore >= 0 && document.querySelectorAll('.zb-esito span').length === 3 && !!document.querySelector('#zb-premi .fine button')"))
    controlla(f"[{nome}] fine battaglia: i tasti si vedono senza scorrere", await J("(() => { const r = document.querySelector('#zb-premi .fine .azioni button').getBoundingClientRect(); return r.top > 0 && r.bottom <= innerHeight + 1; })()"))
    await J("esciBattaglia()"); await pg.wait_for_timeout(500)
    # il tutorial: ogni passo indica qualcosa che esiste davvero
    await J("chiudiModale(); S.inventario.benvenuto = 0; Tutorial.avvia()"); vuoti, passi = [], 0
    for _ in range(40):
        await pg.wait_for_timeout(500)
        st = await J("""(() => { const t = document.querySelector('#tutorial'); if (!t) return null; const b = t.querySelector('[data-tut=avanti], [data-tut=salta-passo]');
          return { titolo: t.querySelector('.tut-testa b').textContent, vuoto: t.classList.contains('senza-buco'), fine: b && b.textContent === 'Inizia a giocare' }; })()""")
        if not st: break
        passi += 1
        if st["vuoto"] and passi > 1 and not st["fine"]: vuoti.append(st["titolo"])
        await J("document.querySelector('#tutorial [data-tut=avanti], #tutorial [data-tut=salta-passo]').click()")
    controlla(f"[{nome}] tutorial: {passi} passi, tutti indicano qualcosa {vuoti or ''}", passi > 12 and not vuoti)
    # si torna all'apertura: «Bentornato», le mie carte nell'anello, e si rientra dal portale
    await J("chiudiModale(); vaiAccesso()"); await pg.wait_for_timeout(1200)
    controlla(f"[{nome}] apertura: bentornato con le mie carte", await J("!!document.querySelector('.sg-gioca') && document.querySelectorAll('.sg-c:not(.coperta)').length > 0"))
    await J("document.querySelector('.sg-gioca').click()")
    for _ in range(40):   # il volo nel portale dura 2 secondi, ma su un computer lento anche 10
        await pg.wait_for_timeout(300)
        if await J("document.querySelector('#soglia').hidden"): break
    controlla(f"[{nome}] apertura: GIOCA porta nella home", await J("vista === 'strada' && document.querySelector('#soglia').hidden && document.querySelector('#accesso').hidden"))
    # Noidoku: si apre con lo stesso account, si vede chi è su Noiverso e la pagina Amici funziona
    nd = await ctx.new_page(); nd.on("pageerror", lambda e: errori.append("noidoku: " + str(e)))
    await nd.goto(URL.replace("index.html", "noidoku/index.html")); await nd.wait_for_timeout(2500)
    await nd.click("#b-amici"); await nd.wait_for_timeout(1200)
    controlla(f"[{nome}] noidoku: la pagina Amici si apre", await nd.evaluate("document.querySelector('#amici').classList.contains('on') && document.querySelector('#am-l').innerText.length > 20"))
    await nd.evaluate("NOIDOKU.stato().S.visto = true; NOIDOKU.vista('casa'); document.querySelector('#b-gioca').click()"); await nd.wait_for_timeout(1500)
    controlla(f"[{nome}] noidoku: un livello parte", await nd.evaluate("NOIDOKU.inGioco()")); await nd.close()
    controlla(f"[{nome}] nessun errore nella pagina", not errori)
    for e in errori[:8]: print("     errore:", e[:300])
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get("CHROME") or None, args=["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"])
        if not os.environ.get("SOLO_PC"): await giro(b, "telefono", 390, 844, True)
        await giro(b, "computer", 1366, 768, False)
        await b.close()

try: asyncio.run(main())
finally: srv.terminate()
if problemi:
    print(f"\n{len(problemi)} controlli non superati: il sito non viene pubblicato.")
    sys.exit(1)
print("\nTutti i controlli superati.")
