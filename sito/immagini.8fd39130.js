// ============================================================
//  IMMAGINI DELLE CARTE
//  Nella versione pubblicata le immagini stanno in uno spazio privato di Supabase (bucket "carte"):
//  le vede solo chi ha fatto l'accesso. Per mostrarle il gioco chiede a Supabase dei link firmati
//  che valgono 7 giorni e li tiene in memoria, così il browser può riusare le immagini già scaricate.
//  Nella versione su Claude (senza Supabase) restano nella cartella img/.
// ============================================================
const ImmaginiCarte = (() => {
  const BUCKET = "carte", DURATA = 7 * 24 * 3600, CHIAVE = "noiverso-immagini";
  // segnaposto scuro (prima dell'accesso, o se un'immagine manca)
  const VUOTA = "data:image/svg+xml;charset=utf-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 5 7"><rect width="5" height="7" fill="#1d151b"/></svg>');
  let mappa = {};
  const supa = () => window.NOIVERSO_SUPABASE && window.NoiversoAccesso && window.NoiversoAccesso.sb;
  // dic 2026: le foto stanno anche sul sito (GitHub Pages), cifrate: così non consumano il traffico di Supabase.
  // CIFRATE = i nomi dei file che ci sono (lo scrive costruisci.py). La chiave la dà il server dopo l'accesso
  // (chiave_foto) e la tengo nella memoria del dispositivo; il service worker (sw.js) la usa per decifrare
  // foto/<nome>.bin e rispondere come se fosse una normale foto foto/<nome>.webp.
  // Se il service worker non c'è ancora (primissima apertura) o manca la chiave, uso i link di Supabase come prima.
  const CIFRATE = new Set(["adelrizio", "adelrizio.s", "aleadme", "aleadme.s", "alebella", "alebella.s", "aleghilterra", "aleghilterra.s", "alenessia", "alesmusa", "alesmusa.s", "alessabella", "alessabella.s", "alessandy", "alessandy.s", "alessante", "alessante.s", "alessay", "alessay.s", "alesshack", "alesshack.s", "alesshogun", "alesshogun.s", "alessiai", "alessiai.s", "alessiallo-v1", "alessiallo-v1.s", "alessiaracne", "alessiaracne.s", "alessiastro", "alessiastro.s", "alessiatomica", "alessiatomica.s", "alessieno", "alessieno.s", "alessietra", "alessietra.s", "alessikors", "alessikors.s", "alessiologa", "alessiologa.s", "alessmione", "alessmione.s", "alessoutlaw", "alessoutlaw.s", "alesspark-v1", "alesspark-v1.s", "alessylor", "alessylor.s", "alice9000", "alice9000.s", "alicebrio-v1", "alicebrio-v1.s", "aliceperla", "aliceperla.s", "alicex", "alicex.s", "alicircuit", "alicircuit.s", "alicolt", "alicolt.s", "alicorsara", "alicorsara.s", "alicronos", "alicronos.s", "alidior", "alidior.s", "aliena", "aliena.s", "aliglitch", "aliglitch.s", "aligorgona", "aligorgona.s", "alihsoka", "alihsoka.s", "alikami", "alikami.s", "alinya", "alinya.s", "aliottina", "aliottina.s", "alire", "alire.s", "alirtogallo", "alirtogallo.s", "alisa", "alisa.s", "alisombra", "alisombra.s", "alispia", "alispia.s", "alissith", "alissith.s", "alistaroth", "alistaroth.s", "alistella", "alistella.s", "aliverde-v1", "aliverde-v1.s", "alizombie", "alizombie.s", "alledna", "alledna.s", "aphroalessia", "aphroalessia.s", "arciulo", "arciulo.s", "aresorenzo", "aresorenzo.s", "artalice", "artalice.s", "atharita", "atharita.s", "aurakita", "aurakita.s", "auranshee", "auranshee.s", "aurante", "aurante.s", "auraren", "auraren.s", "auraria", "auraria.s", "aurassurda", "aurassurda.s", "aurera", "aurera.s", "aurisha", "aurisha.s", "aurobrava", "aurobrava.s", "aurocket", "aurocometa", "aurocometa.s", "aurofatua", "aurofatua.s", "aurofenrir", "aurofenrir.s", "aurokitsune", "aurokitsune.s", "auroradar", "auroradar.s", "auroraermellino", "auroraermellino.s", "auroraider", "auroraider.s", "auroravive", "auroravive.s", "auroray-v1", "auroray-v1.s", "aurorbit", "aurorbit.s", "aurorcler", "aurorcler.s", "aurorecia", "aurorecia.s", "auroressa", "auroressa.s", "aurorillager", "aurorillager.s", "aurormo-v1", "aurormo-v1.s", "auroroide", "auroroide.s", "auroronfla", "auroronfla.s", "aurorrigan", "aurorrigan.s", "aurorsummer", "aurorsummer.s", "aurorum", "aurorum.s", "auroruna", "auroruna.s", "aurothma", "aurothma.s", "aurrerri", "aurrerri.s", "babbolollo", "babbolollo.s", "baldovico", "baldovico.s", "bandita", "bandita.s", "befane", "befane.s", "bellambrita", "bellambrita.s", "bonaparte", "bonaparte.s", "brolymone", "brolymone.s", "bulsene", "bulsene.s", "c18ora", "c18ora.s", "cannonessia", "cannonessia.s", "capbarbaludo", "capbarbaludo.s", "caulifrita", "caulifrita.s", "cervellone", "cervellone.s", "chapo", "chapo.s", "chichice", "chichice.s", "colalice", "colalice.s", "colombalice", "colombalice.s", "comora", "comora.s", "criliziano", "criliziano.s", "cuscinrita", "cuscinrita.s", "cypips", "cypips.s", "damaalessiott", "damaalessiott.s", "dejalessia", "dejalessia.s", "demviky", "demviky.s", "dentalice", "dentalice.s", "diablo", "diablo.s", "diegallo", "diegallo.s", "diegami", "diegami.s", "dieganger", "dieganger.s", "diegannus", "diegaqua", "diegaqua.s", "diegarmadon", "diegarmadon.s", "diegarman", "diegarman.s", "diegazzo", "diegazzo.s", "dieggum", "dieggum.s", "dieghunter", "dieghunter.s", "diegial", "diegial.s", "diegidas", "diegidas.s", "diegigante", "diegigante.s", "diegirius", "diegirius.s", "diegkeye", "diegkeye.s", "diego17", "diego17.s", "diegobass", "diegobass.s", "diegoblin", "diegobot", "diegobot.s", "diegobussola", "diegobussola.s", "diegofumo-v1", "diegofumo-v1.s", "diegolo", "diegolo.s", "diegombie", "diegombie.s", "diegombra", "diegombra.s", "diegopa", "diegopa.s", "diegoren", "diegoren.s", "diegorenna", "diegorenna.s", "diegosa-v1", "diegosa-v1.s", "diegozombie", "diegozombie.s", "diegspagna", "diegspagna.s", "diesquanch", "diesquanch.s", "dinoludovico", "dinoludovico.s", "dionpips", "dionpips.s", "discopips", "discopips.s", "efesamuele", "efesamuele.s", "elcuervo", "elcuervo.s", "ellobo", "ellobo.s", "eltigre", "eltigre.s", "esamuele", "esamuele.s", "fiesta", "fiesta.s", "fioccoviky", "fioccoviky.s", "freezovico", "freezovico.s", "fuego", "fuego.s", "ginice", "ginice.s", "giudella", "giudella.s", "giueia", "giueia.s", "giulabirinto", "giulabirinto.s", "giulancia", "giulancia.s", "giulanzona", "giulanzona.s", "giulasso", "giulasso.s", "giuliaga", "giuliaga.s", "giulialla", "giulialla.s", "giulibilla", "giulibilla.s", "giuliboss", "giulibyte", "giulibyte.s", "giulifana", "giulifana.s", "giulifleur", "giulifleur.s", "giuliflora", "giuliflora.s", "giulight-v1", "giulight-v1.s", "giulilla-v1", "giulilla-v1.s", "giulimaah", "giulimaah.s", "giulimbuto", "giulimbuto.s", "giulimort", "giulimort.s", "giulinorna", "giulinorna.s", "giulipper", "giulipper.s", "giulisirena", "giulisirena.s", "giulistrega", "giulistrega.s", "giulitron", "giulitron.s", "giullia", "giullia.s", "giulperla", "giulperla.s", "giulyokai", "giulyokai.s", "giupatty", "giupatty.s", "giutecna", "giutecna.s", "giuvania", "giuvania.s", "giuvlass", "giuvlass.s", "giuvv21", "giuvv21.s", "giuvvsage", "giuvvsage.s", "gohanlollo", "gohanlollo.s", "gokiele", "gokiele.s", "gossip", "gossip.s", "heimpips", "heimpips.s", "herdiego", "herdiego.s", "ironlus", "ironlus.s", "janaviky", "janaviky.s", "labruja", "labruja.s", "lasombra", "lasombra.s", "ligulk", "ligulk.s", "loca", "loca.s", "lokiessia", "lokiessia.s", "lollakin", "lollakin.s", "lollante", "lollante.s", "lollapa", "lollapa.s", "lollart", "lollart.s", "lollawless", "lollawless.s", "lollendigo", "lollendigo.s", "lollifer", "lollifer.s", "lollimpo", "lollimpo.s", "lollinista", "lollinista.s", "lollirlanda", "lollirlanda.s", "lollivor", "lollivor.s", "lollkai", "lollkai.s", "lolloberserk", "lolloberserk.s", "lolloblitz-v1", "lolloblitz-v1.s", "lolloblob", "lolloblob.s", "lolloborg", "lolloborg.s", "lollocallo", "lollocallo.s", "lollocambusa", "lollocambusa.s", "lolloculture", "lolloculture.s", "lollon", "lollon.s", "lollonova", "lollonova.s", "lollorochi", "lollorochi.s", "lollostorm-v1", "lollostorm-v1.s", "lollother", "lollother.s", "lollotor", "lollotor.s", "lollover", "lollover.s", "lollovni", "lollovni.s", "lollucido", "lollucido.s", "ludasso", "ludasso.s", "ludecchino", "ludecchino.s", "ludhacker", "ludhacker.s", "ludobrine", "ludobrine.s", "ludobunty", "ludobunty.s", "ludocontinue", "ludocontinue.s", "ludogargo", "ludogargo.s", "ludohouse", "ludohouse.s", "ludolandese", "ludomagma", "ludomagma.s", "ludomodeus", "ludomodeus.s", "ludonator", "ludonator.s", "ludoninja", "ludoninja.s", "ludopa", "ludopa.s", "ludorally-v1", "ludorally-v1.s", "ludorco", "ludorco.s", "ludoriven", "ludoriven.s", "ludormania", "ludormania.s", "ludorro", "ludosbadiglio", "ludosbadiglio.s", "ludostein", "ludostein.s", "ludostone", "ludostone.s", "ludosveglia", "ludosveglia.s", "ludovirde-v1", "ludovirde-v1.s", "ludovirus", "ludovirus.s", "ludovolo", "ludovolo.s", "ludovolt", "ludovolt.s", "ludowalker", "ludowalker.s", "ludraco", "ludraco.s", "maurareth", "maurareth.s", "maurialpinista", "maurialpinista.s", "mauriba", "mauriba.s", "mauribaccello", "mauribaccello.s", "mauribandit", "mauribandit.s", "mauribau", "mauribau.s", "mauribecca", "mauribecca.s", "mauriborg", "mauriborg.s", "mauriboss-v1", "mauriboss-v1.s", "mauricoin", "mauricoin.s", "mauricore", "mauricore.s", "mauridunn", "mauridunn.s", "mauriface", "mauriface.s", "maurigamba", "maurigamba.s", "maurighella", "maurighella.s", "maurigitto", "maurigitto.s", "maurigolem", "maurigolem.s", "maurilanders", "maurilanders.s", "maurilarry", "maurilarry.s", "maurimmia", "maurimmia.s", "maurioni", "maurioni.s", "mauriphomet", "mauriphomet.s", "maurire", "maurire.s", "maurivolo", "maurivolo.s", "maurix", "maurix.s", "maurizampogna", "maurizampogna.s", "maurizap", "maurizap.s", "mauriziano", "mauriziano.s", "mauriziente", "mauriziente.s", "maurizomb", "maurizomb.s", "maurizord", "maurizord.s", "mauthor", "mauthor.s", "mauzzurro-v1", "mauzzurro-v1.s", "meteogiulia", "meteogiulia.s", "michele", "michele.s", "mieloki", "mieloki.s", "monaciellollo", "monaciellollo.s", "monnarita", "monnarita.s", "morgalessia", "morgalessia.s", "mortesimons", "mortesimons.s", "nevalessia", "nevalessia.s", "nikulia", "nikulia.s", "odiego", "odiego.s", "ombra", "ombra.s", "panky", "panky.s", "pattinalice", "pattinalice.s", "pausalessia", "pausalessia.s", "pecorella", "pecorella.s", "pedroviky", "pedroviky.s", "pelado", "pelado.s", "persene", "persene.s", "pimoe", "pimoe.s", "pipagallo", "pipagallo.s", "pipblaze", "pipciatore", "pipciatore.s", "pipdark", "pipgelo", "pipgelo.s", "pipkenstein", "pipkenstein.s", "piplauren", "piplauren.s", "pipmon", "pipmon.s", "pippoopy", "pippoopy.s", "pipposeidon", "pipposeidon.s", "pipsante", "pipsante.s", "pipsccolo", "pipsccolo.s", "pipscience", "pipscience.s", "pipscozia", "pipscozia.s", "pipscuro-v1", "pipscuro-v1.s", "pipsfighter", "pipsfighter.s", "pipsgothic", "pipsgothic.s", "pipsmammone", "pipsmammone.s", "pipsman", "pipsoba", "pipsoba.s", "pipsobafett", "pipsobafett.s", "pipsonnambulo", "pipsonnambulo.s", "pipster-v1", "pipster-v1.s", "pipsterello", "pipsterello.s", "pipstolero", "pipstolero.s", "pipstronauta", "pipstronauta.s", "pipsuki", "pipsuki.s", "pipthor", "pipthor.s", "piptron", "piptron.s", "pipverus", "pipverus.s", "poseludovico", "poseludovico.s", "pulcinziano", "pulcinziano.s", "pupazzene", "pupazzene.s", "reina", "reina.s", "ricaos", "ricaos.s", "rickollo", "rickollo.s", "riessica", "riessica.s", "ritachino", "ritachino.s", "ritaconfetto", "ritaconfetto.s", "ritacrobata", "ritacrobata.s", "ritacrys", "ritacrys.s", "ritacubus", "ritacubus.s", "ritadora", "ritadora.s", "ritafora", "ritafora.s", "ritageddon", "ritageddon.s", "ritaknight", "ritaknight.s", "ritalia", "ritalia.s", "ritaloon", "ritaloon.s", "ritamiko", "ritamiko.s", "ritamma", "ritamma.s", "ritanimatrice", "ritanimatrice.s", "ritapuff", "ritapuff.s", "ritarazzo", "ritarazzo.s", "ritare", "ritare.s", "ritarena", "ritarena.s", "ritavola-v1", "ritavola-v1.s", "ritaxal", "ritaxal.s", "ritellite", "ritellite.s", "ritey", "ritey.s", "ritimone", "ritimone.s", "ritron", "ritron.s", "ritruck-v1", "ritruck-v1.s", "ritwitch", "ritwitch.s", "rojo", "rojo.s", "samannaro", "samannaro.s", "samasso", "samasso.s", "sambrandon", "sambrandon.s", "samiesel", "samiesel.s", "samozzo", "samozzo.s", "samtrick", "samtrick.s", "samuarancio-v1", "samuarancio-v1.s", "samuba", "samuba.s", "samubrasil", "samubrasil.s", "samucartuccia", "samucartuccia.s", "samudead", "samudead.s", "samuero", "samuero.s", "samufi", "samufi.s", "samufo", "samufo.s", "samugantino", "samugantino.s", "samulett", "samulett.s", "samulex", "samulex.s", "samulmine", "samulmine.s", "samulupo", "samulupo.s", "samupick-v1", "samupick-v1.s", "samurobot", "samurobot.s", "samuruele", "samuruele.s", "samusty", "samusty.s", "samutografo", "samutografo.s", "samuwan", "samuwan.s", "samuymir", "samuymir.s", "samuzebub", "samuzebub.s", "samuzenzero", "samuzenzero.s", "samuzilla", "samuzilla.s", "samve", "samve.s", "samwu", "samwu.s", "scaramollo", "scaramollo.s", "scazzadiego", "scazzadiego.s", "schiaccialudo", "schiaccialudo.s", "scroopips", "scroopips.s", "selmene", "selmene.s", "seneberta", "senebottino", "senebottino.s", "senebroker", "senebroker.s", "senebula", "senebula.s", "senecallo", "senecallo.s", "senecate", "senecate.s", "senedoodle", "senefebbre", "senefebbre.s", "seneforte", "seneforte.s", "seneghino", "seneghino.s", "seneko", "seneko.s", "senelagoon", "senelagoon.s", "seneleton", "seneleton.s", "seneloon", "seneloon.s", "senemune", "senemune.s", "senendulla", "senendulla.s", "seneocra-v1", "seneocra-v1.s", "seneseeks", "senesia", "senesia.s", "senesprint-v1", "senesprint-v1.s", "senesuono", "senesuono.s", "senetron", "senetron.s", "seneturbo", "seneturbo.s", "seneverr", "seneverr.s", "senevolta", "senevolta.s", "senevuitton", "senevuitton.s", "senpheera", "senpheera.s", "senroxy", "simalpatine", "simalpatine.s", "simanguana", "simanguana.s", "simarney", "simarney.s", "simarshal", "simarshal.s", "simender", "simender.s", "simoborg-v1", "simoborg-v1.s", "simocallo", "simocallo.s", "simokrabs", "simokrabs.s", "simokrampus", "simokrampus.s", "simoldemort", "simoldemort.s", "simoluce", "simoluce.s", "simonator-v1", "simonator-v1.s", "simonauta", "simonauta.s", "simondo", "simondo.s", "simonducer", "simonducer.s", "simonex", "simonex.s", "simonfantasma", "simonfantasma.s", "simoninna", "simoninna.s", "simonstro", "simonstro.s", "simontalone", "simontalone.s", "simonusa", "simonusa.s", "simoonauta", "simoonauta.s", "simopa", "simopa.s", "simopter", "simopter.s", "simorty", "simorty.s", "simospirit", "simospirit.s", "simotengu", "simotengu.s", "simothan", "simothan.s", "simoyd", "simoyd.s", "simsky", "simsky.s", "simunin", "simunin.s", "smeraldita", "smeraldita.s", "solmone", "solmone.s", "spaventaurora", "spaventaurora.s", "spidertoto", "spidertoto.s", "sponalice", "sponalice.s", "squillollo", "squillollo.s", "stellascura", "stellascura.s", "suprimo", "suprimo.s", "surtalice", "surtalice.s", "tartadiego", "tartadiego.s", "thorsene", "thorsene.s", "tizcole", "tizcole.s", "tizgeria", "tizgeria.s", "tiziamma", "tiziamma.s", "tizianator", "tizianator.s", "tiziancora", "tiziancora.s", "tizianverde-v1", "tizianverde-v1.s", "tiziariffo", "tiziariffo.s", "tiziazel", "tiziazel.s", "tiziclown", "tiziclown.s", "tizidrac", "tizidrac.s", "tiziegista", "tiziegista.s", "tizielfo", "tizielfo.s", "tizievil", "tizievil.s", "tizifone", "tizifone.s", "tiziformica", "tiziformica.s", "tizigary", "tizigary.s", "tiziglin", "tizike", "tizike.s", "tizimmy", "tizimmy.s", "tizincubo", "tizincubo.s", "tizinja", "tizinja.s", "tizire", "tizire.s", "tizirune", "tizirune.s", "tizitank-v1", "tizitank-v1.s", "tizitron", "tizitron.s", "tiziuccello", "tiziuccello.s", "tizoba", "tizoba.s", "tizomer", "tizomer.s", "tizunagi", "tizunagi.s", "tizvader", "tizvader.s", "tizzamurello", "tizzamurello.s", "tomm", "tomm.s", "undercut", "undercut.s", "urlalice", "urlalice.s", "urlosamu", "urlosamu.s", "vaggie", "vaggie.s", "valchirita", "valchirita.s", "vedovagreca", "vedovagreca.s", "vegerizio", "vegerizio.s", "venusviky", "venusviky.s", "verdiego", "verdiego.s", "vidalessia", "vidalessia.s", "vikamashtu", "vikamashtu.s", "vikante", "vikante.s", "vikappone", "vikappone.s", "vikatrix", "vikatrix.s", "vikbloom", "vikbloom.s", "vikfuchsia-v1", "vikfuchsia-v1.s", "vikith", "vikith.s", "vikitsune", "vikitsune.s", "vikyber", "vikyber.s", "vikyblock", "vikyblock.s", "vikybyte", "vikybyte.s", "vikydead", "vikydead.s", "vikyeletro", "vikyeletro.s", "vikyerso", "vikyerso.s", "vikylalla", "vikylalla.s", "vikylasso", "vikylasso.s", "vikyplankton", "vikyplankton.s", "vikyrobata", "vikyrobata.s", "vikyrumi", "vikyrumi.s", "vikyrush-v1", "vikyrush-v1.s", "vikysciabola", "vikysciabola.s", "vikytal", "vikytal.s", "vikytosk", "vikytosk.s", "vikyventura", "vikyventura.s", "vikyvoid", "vikyvoid.s", "vikyvuoto", "vikyvuoto.s", "vikywhite", "vikywhite.s", "vikyzombie", "vikyzombie.s", "wandessia", "wandessia.s", "waspy", "waspy.s", "wonderrita", "wonderrita.s", "yaska", "yaska.s", "zeutiz", "zeutiz.s"]);
  const DEPOSITO_CHIAVE = "noiverso-chiave", URL_CHIAVE = "/__chiave-foto";
  let cifrateOk = false;
  const daSito = f => cifrateOk && CIFRATE.has(f);
  async function preparaChiave() {
    if (!CIFRATE.size || !("caches" in window) || !navigator.serviceWorker || !navigator.serviceWorker.controller) return false;
    try {
      const dep = await caches.open(DEPOSITO_CHIAVE);
      if (await dep.match(URL_CHIAVE)) return true;
      const sb = supa(); if (!sb) return false;
      const { data, error } = await sb.rpc("chiave_foto");
      if (error || !data) return false;
      await dep.put(URL_CHIAVE, new Response(String(data)));
      return true;
    } catch (e) { return false; }
  }

  // nome del file di una carta: di solito è il suo codice, ma una carta può averne uno suo (campo img) quando cambia foto
  const file = id => (typeof PER_ID !== "undefined" && PER_ID[id] && PER_ID[id].img) || id;
  function url(id) {
    if (!window.NOIVERSO_SUPABASE) return `img/${file(id)}.webp`;
    const f = file(id);
    if (daSito(f)) return `foto/${f}.webp`;
    return mappa[f] || VUOTA;
  }

  // sagoma del personaggio (foto/<nome>.s.bin): serve a farlo uscire dalla cornice. Se non c'è, la carta resta piatta
  function sagoma(id) { const f = file(id) + ".s"; return daSito(f) ? `foto/${f}.webp` : ""; }

  // Prepara i link firmati (dopo l'accesso). Riusa quelli salvati finché mancano più di 2 giorni alla scadenza.
  async function prepara(ids, forza) {
    ids = [...new Set(ids.map(file))];
    const sb = supa();
    if (!sb || !(await window.NoiversoAccesso.sessione())) return;
    cifrateOk = await preparaChiave();
    if (cifrateOk) ids = ids.filter(f => !CIFRATE.has(f));   // per queste niente link di Supabase
    if (!ids.length) return;
    let salvate = null;
    try { salvate = JSON.parse(localStorage.getItem(CHIAVE)); } catch (e) {}
    const ancoraBuone = salvate && salvate.scade - Date.now() > 2 * 24 * 3600 * 1000 && ids.every(id => salvate.mappa[id]);
    if (ancoraBuone && !forza) { mappa = salvate.mappa; return; }
    try {
      const { data, error } = await sb.storage.from(BUCKET).createSignedUrls(ids.map(id => `${id}.webp`), DURATA);
      if (error) throw error;
      const nuova = {};
      for (const x of data || []) if (x.signedUrl && !x.error) nuova[x.path.replace(/\.webp$/, "")] = x.signedUrl;
      mappa = nuova;
      try { localStorage.setItem(CHIAVE, JSON.stringify({ scade: Date.now() + DURATA * 1000, mappa: nuova })); } catch (e) {}
    } catch (e) { if (salvate) mappa = salvate.mappa; }
  }

  // ---------- strumenti admin: elenco e caricamento ----------
  async function elenco() {
    const sb = supa(); if (!sb) return [];
    const { data, error } = await sb.storage.from(BUCKET).list("", { limit: 1000 });
    if (error) throw error;
    return (data || []).map(f => f.name.replace(/\.webp$/, ""));
  }
  // Porta un'immagine qualsiasi al formato delle carte: 520×728 (5:7), ritagliata al centro, in webp
  async function inFormatoCarta(blob) {
    const bmp = await createImageBitmap(blob);
    const W = 520, H = 728, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const g = cv.getContext("2d"), r = Math.max(W / bmp.width, H / bmp.height);
    const w = bmp.width * r, h = bmp.height * r;
    g.drawImage(bmp, (W - w) / 2, Math.min(0, (H - h) * .25), w, h);   // un po' spostata in alto: lì ci sono i volti
    return await new Promise(ok => cv.toBlob(ok, "image/webp", .85));
  }
  // nuova = true (foto cambiate dal pannello admin): la carico in un file nuovo "<nome>-v<n>" e restituisco n; poi chi
  // chiama salva la versione nella configurazione delle carte, così tutti passano alla foto nuova.
  async function carica(id, blob, giaPronta, nuova) {
    const sb = supa();
    const dati = giaPronta ? blob : await inFormatoCarta(blob);
    if (nuova) {
      const v = ((PER_ID[id] && PER_ID[id].foto) || 0) + 1, base = (typeof CARTE_ORIGINALI !== "undefined" && CARTE_ORIGINALI[id] && CARTE_ORIGINALI[id].img) || id;
      const { error } = await sb.storage.from(BUCKET).upload(`${base}-v${v}.webp`, dati, { upsert: true, contentType: "image/webp", cacheControl: String(DURATA) });
      if (error) throw error;
      return v;
    }
    const { error } = await sb.storage.from(BUCKET).upload(`${file(id)}.webp`, dati, { upsert: true, contentType: "image/webp", cacheControl: String(DURATA) });
    if (error) throw error;
    dimenticaMini(file(id));
    try { const k = await caches.open("noiverso-foto"); for (const q of await k.keys()) if (q.url.endsWith(`/${file(id)}.webp`)) await k.delete(q); } catch (e) {}
  }
  function dimentica() { try { localStorage.removeItem(CHIAVE); } catch (e) {} }
  // ---------- esportazione (admin, dic 2026) ----------
  // Scarica in un file zip tutte le foto attuali delle carte dallo spazio di Supabase, per metterle (cifrate) sul sito.
  // Zip "senza compressione" (le webp sono già compresse): intestazioni + dati + indice finale, con il CRC32 di ognuna.
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zip(file) {
    const parti = [], indice = []; let pos = 0;
    const u16 = v => [v & 255, (v >>> 8) & 255], u32 = v => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
    for (const { nome, dati } of file) {
      const n = new TextEncoder().encode(nome), c = crc32(dati);
      const testa = new Uint8Array([...u32(0x04034b50), ...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(dati.length), ...u32(dati.length), ...u16(n.length), ...u16(0), ...n]);
      indice.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(dati.length), ...u32(dati.length), ...u16(n.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(pos), ...n]));
      parti.push(testa, dati); pos += testa.length + dati.length;
    }
    const lung = indice.reduce((a, x) => a + x.length, 0);
    const fine = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(file.length), ...u16(file.length), ...u32(lung), ...u32(pos), ...u16(0)]);
    return new Blob([...parti, ...indice, fine], { type: "application/zip" });
  }
  async function esporta(avanza) {
    const sb = supa(); if (!sb) throw new Error("Serve la versione online");
    const nomi = [...new Set(CARTE.map(c => file(c.id)))], file_ = [], mancano = [];
    for (let i = 0; i < nomi.length; i += 100) {
      const { data, error } = await sb.storage.from(BUCKET).createSignedUrls(nomi.slice(i, i + 100).map(n => `${n}.webp`), 3600);
      if (error) throw error;
      for (const x of data || []) {
        const nome = x.path.replace(/\.webp$/, "");
        if (avanza) avanza(file_.length + mancano.length + 1, nomi.length, nome);
        try { if (!x.signedUrl) throw 0; const r = await fetch(x.signedUrl, { cache: "no-store" }); if (!r.ok) throw 0; file_.push({ nome: x.path, dati: new Uint8Array(await r.arrayBuffer()) }); }
        catch (e) { mancano.push(nome); }
      }
    }
    return { blob: zip(file_), n: file_.length, mancano };
  }
  // toglie dal server i file delle foto vecchie (dopo che tutti sono passati a quelle nuove): occupano spazio e basta
  async function cancellaFile(nomi) { const sb = supa(); if (!sb || !nomi.length) return; try { await sb.storage.from(BUCKET).remove(nomi.map(n => `${n}.webp`)); } catch (e) {} }

  // ---------- miniature (nov 2026) ----------
  // Squadre, album e negozio mostrano tante carte piccole. Con le immagini intere (520×728), ogni volta che
  // rientri in una pagina il telefono le deve ricaricare e ridecodificare tutte, e per un paio di secondi le
  // carte restano vuote. Così invece ne faccio una copia piccola (300×420) una volta sola, la tengo nella
  // memoria del dispositivo e la uso da lì: compare subito. Le immagini intere restano per il dettaglio e la battaglia.
  const MINI_W = 300, MINI_H = 420, DEPOSITO = "noiverso-miniature";
  const mini = {}, coda = [], inCoda = new Set();
  let deposito = null, inCorso = 0;
  const chiaveMini = f => `https://miniature.noiverso/v1/${encodeURIComponent(f)}.jpg`;
  function urlMini(id) {
    const f = file(id);
    if (mini[f]) return mini[f];
    const u = url(id);
    if (u !== VUOTA && window.NOIVERSO_SUPABASE) accoda(f, u);
    return u;
  }
  async function apriMiniature() {
    if (!window.NOIVERSO_SUPABASE || !("caches" in window)) return;
    try {
      deposito = await caches.open(DEPOSITO);
      for (const r of await deposito.keys()) {
        const nome = decodeURIComponent(new URL(r.url).pathname.split("/").pop().replace(/\.jpg$/, ""));
        if (mini[nome]) continue;
        const res = await deposito.match(r); if (res) mini[nome] = URL.createObjectURL(await res.blob());
      }
    } catch (e) { deposito = null; }
    for (const f of coda.splice(0)) inCoda.delete(f.f), accoda(f.f, f.u);
  }
  function accoda(f, u) {
    if (mini[f] || inCoda.has(f)) return;
    inCoda.add(f); coda.push({ f, u });
    if (deposito) avanti();
  }
  function avanti() {
    while (inCorso < 2 && coda.length) {
      const x = coda.shift(); inCorso++;
      crea(x.f, x.u).catch(() => {}).finally(() => { inCorso--; inCoda.delete(x.f); setTimeout(avanti, 30); });
    }
  }
  async function crea(f, u) {
    if (mini[f] || !deposito) return;
    const res = await fetch(u); if (!res.ok) return;
    const bmp = await createImageBitmap(await res.blob());
    const cv = document.createElement("canvas"); cv.width = MINI_W; cv.height = MINI_H;
    const g = cv.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(bmp, 0, 0, MINI_W, MINI_H);
    if (bmp.close) bmp.close();
    const piccola = await new Promise(ok => cv.toBlob(ok, "image/jpeg", .85)); if (!piccola) return;
    try { await deposito.put(chiaveMini(f), new Response(piccola, { headers: { "Content-Type": "image/jpeg" } })); } catch (e) {}
    mini[f] = URL.createObjectURL(piccola);
  }
  // dopo l'accesso: carico quelle già pronte e preparo, con calma, quelle delle carte che hai
  async function preparaMiniature(ids) {
    await apriMiniature();
    for (const id of ids) { const u = url(id); if (u !== VUOTA) accoda(file(id), u); }
  }
  async function dimenticaMini(f) { delete mini[f]; try { if (deposito) await deposito.delete(chiaveMini(f)); } catch (e) {} }

  return { url, urlMini, sagoma, file, prepara, preparaMiniature, dimenticaMini, elenco, carica, cancellaFile, dimentica, esporta, VUOTA, get cifrate() { return CIFRATE.size; } };
})();
function imgCarta(id) { return ImmaginiCarte.url(id); }
function imgMini(id) { return ImmaginiCarte.urlMini(id); }   // carte piccole nelle liste
