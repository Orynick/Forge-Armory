# FR : ⚠️ AJOUT (15/10/2026, v0.4.12) - TEST D'INTERFACE de la FORGE DES ARMURES (étape 1) : le choix « Armes / Armures » de la vue Inventaire, la liste des armures possédées et ses filtres, la fenêtre d'une armure (emplacements fixes, modifiables, cosmétiques), la SIMULATION LOCALE des mods avec l'effet sur les six statistiques, sa persistance, et surtout l'ISOLATION : une simulation d'armure ne change NI le score (espion) NI le réseau (aucun appel d'écriture chez Bungie). VRAIS composants `PageForge` et `InventaireArmures`, faux Manifest et faux inventaire (`?inventaire=1&armures=1`). Depuis la racine : python3 tests/ui/forge-armures.py   (construit la page lui-même)
# ⚠️ Ne dit RIEN de la structure réelle des armures du compte de l'utilisateur (non vérifiée : diagnostic en `npm run dev`). EN: ⚠️ ADDED - UI test of the armor Forge step 1.
import glob, os, subprocess, sys
from playwright.sync_api import sync_playwright
racine = os.getcwd()
for args in (["forge"], ["forge", "dev"]):   # la page normale ET la page en mode développement (diagnostic)
    if subprocess.run(["node", "tests/ui/build.mjs", *args], capture_output=True).returncode != 0: print("❌ construction impossible :", args); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:520]) if (detail and not cond) else "")
PNG = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000001e221bc330000000049454e44ae426082")
URL = "file://" + racine + "/tests/ui/_sortie/forge.html"
URL_DEV = "file://" + racine + "/tests/ui/_sortie/forge-dev.html"
STAT = """(c) => { const e = document.querySelector('[role=dialog] [data-stat="' + c + '"]'); return e ? [Number(e.dataset.reelle), Number(e.dataset.simulee), Number(e.dataset.delta)] : null; }"""
PLUG = """(h) => { const e = document.querySelector('[role=dialog] [data-plug="' + h + '"]'); return e ? [e.dataset.niveau, e.dataset.fixe === '1' || e.disabled === true, e.dataset.reel === '1'] : null; }"""   # ⚠️ CHANGÉ (20/12/2026, lot C1, C1-3a, Converge tour n° 1, décision d'Ory du 20/12/2026) : 2ᵉ valeur = « inerte » — puce FIXE (span data-fixe="1", décision d'Ory : les puces fixes ont la bulle) OU bouton disabled ; avant : e.disabled seul (les puces fixes étaient des boutons disabled).
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1280, "height": 1000}); erreurs = []
    ctx.route("**/www.bungie.net/**", lambda r: r.fulfill(status=200, content_type="image/png", body=PNG))
    def ouvrir(params, charger=True, dev=False):
        q = ctx.new_page(); q.on("pageerror", lambda e: erreurs.append(str(e)))
        q.goto((URL_DEV if dev else URL) + params); q.wait_for_function("window.__pret===true"); q.wait_for_timeout(300)
        q.get_by_role("tab", name="Inventaire").click(); q.wait_for_timeout(150)
        q.get_by_role("tab", name="Armures").click(); q.wait_for_timeout(200)
        if charger:
            q.wait_for_selector("[data-armure-possedee]", timeout=8000); q.wait_for_timeout(250)  # ⚠️ CHANGÉ (12/12/2026, A4) : chargement AUTO de l'inventaire (plus de clic sur « Charger mon inventaire »), attente courte de la liste
        return q
    carte = lambda q, i: q.locator(f'[data-armure-possedee="{i}"]')
    # ---------- 1. le choix Armes / Armures ----------
    pg = ctx.new_page(); pg.on("pageerror", lambda e: erreurs.append(str(e)))
    pg.goto(URL + "?inventaire=1&armures=1"); pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(300)
    pg.get_by_role("tab", name="Inventaire").click(); pg.wait_for_selector("[data-arme-possedee]", timeout=8000); pg.wait_for_timeout(150)  # ⚠️ CHANGÉ (12/12/2026, A4) : chargement AUTO de l'inventaire (plus de clic sur « Charger mon inventaire »), attente courte de la liste
    etat = pg.evaluate("() => [...document.querySelectorAll('[data-objet-logo]')].map(b => [b.dataset.objetLogo, b.getAttribute('aria-selected')])")
    ok("VUE INVENTAIRE : la barre porte deux boutons logo « Armes » (sélectionné par défaut) et « Armures » ; la partie Armures n'est même pas encore montée ; AUCUN bouton « pill » de partie n'existe plus dans le panneau (régression du 21/10 : doublons)", etat == [["armes", "true"], ["armures", "false"], ["optimiseur", "false"]] and pg.locator("[data-armure-possedee]").count() == 0 and pg.locator("[data-actualiser-inventaire]").count() == 1 and pg.locator("[data-choix-objet]").count() == 0 and pg.locator("[data-objet]").count() == 0, etat)  # ⚠️ CHANGÉ (12/12/2026, A4) : bouton texte « Charger mon inventaire » remplacé par le visuel d'actualisation après l'auto-chargement
    pg.get_by_role("tab", name="Armures").click(); pg.wait_for_selector("[data-armure-possedee]", timeout=8000); pg.wait_for_timeout(250)  # ⚠️ CHANGÉ (12/12/2026, A4) : chargement AUTO de l'inventaire (plus de clic sur « Charger mon inventaire »), attente courte de la liste
    etat = pg.evaluate("() => [...document.querySelectorAll('[data-objet-logo]')].map(b => [b.dataset.objetLogo, b.getAttribute('aria-selected')])")
    ok("un clic sur « Armures » la sélectionne ; l'inventaire des armures se charge TOUT SEUL (visuel d'actualisation dans les deux parties chargées)", etat == [["armes", "false"], ["armures", "true"], ["optimiseur", "false"]] and pg.locator("[data-vue-armures]").is_visible() and pg.locator("[data-actualiser-inventaire]").count() == 2, etat)
    noms = pg.evaluate("() => [...document.querySelectorAll('[data-armure-possedee] strong')].map(e => e.textContent)")
    ok("l'inventaire chargé liste les QUATRE armures (jamais une arme) : casque de bastion, plastron exotique, marque de classe, casque sans emplacements", sorted(noms) == sorted(["Casque de bastion d'essai", "Casque d'essai", "Marque de classe d'essai", "Plastron exotique d'essai"]) and pg.locator("[data-arme-possedee]:visible").count() == 0, noms)
    pg.get_by_role("tab", name="Armes").click(); pg.wait_for_timeout(200)
    ok("RETOUR AUX ARMES : la partie Armures reste montée mais cachée (son inventaire chargé est gardé), la liste d'armes est de nouveau accessible", pg.locator("[data-armure-possedee]").count() == 4 and not carte(pg, "a1").is_visible() and pg.locator("[data-arme-possedee]").count() > 0)  # ⚠️ CHANGÉ (12/12/2026, A4) : liste d'armes rechargée en auto, plus de bouton texte
    pg.get_by_role("tab", name="Armures").click(); pg.wait_for_timeout(200)
    ok("on revient aux armures SANS recharger : les quatre cartes sont là et le rechargement est le VISUEL de la charte `bouton-actualisation.svg` (⚠️ 31/10/2026 : remplace le texte « ↻ Recharger mon inventaire » ; ⚠️ CHANGÉ (12/12/2026, lot A, A4, ced076a) : DEUX visuels (armes + armures, chargement auto), on vérifie le visible ; nom accessible « Actualisation de l'inventaire : recharger mon inventaire », hauteur « 2.5rem » = barre Forge, 40 px à zoom 100 %)", carte(pg, "a1").is_visible() and pg.locator("[data-actualiser-inventaire]").count() == 2 and "bouton-actualisation" in (pg.locator("[data-actualiser-inventaire]:visible img").get_attribute("src") or "") and "actualisation de l'inventaire" in (pg.locator("[data-actualiser-inventaire]:visible").get_attribute("aria-label") or "").lower() and 36 <= round(pg.locator("[data-actualiser-inventaire]:visible img").bounding_box()["height"]) <= 44 and abs(round(pg.locator("[data-actualiser-inventaire]:visible").bounding_box()["height"]) - round(pg.locator("[data-actualiser-inventaire]:visible img").bounding_box()["height"])) <= 1 and pg.locator("button", has_text="Recharger").count() == 0, {"cartes": pg.locator("[data-armure-possedee]").count(), "actu": pg.locator("[data-actualiser-inventaire]").count(), "img": (pg.locator("[data-actualiser-inventaire]:visible img").get_attribute("src") or "")[-40:] if pg.locator("[data-actualiser-inventaire]").count() else None, "aria": pg.locator("[data-actualiser-inventaire]:visible").get_attribute("aria-label") if pg.locator("[data-actualiser-inventaire]").count() else None, "imgH": (pg.locator("[data-actualiser-inventaire]:visible img").bounding_box() or {}).get("height"), "btnH": (pg.locator("[data-actualiser-inventaire]:visible").bounding_box() or {}).get("height"), "txtRecharger": pg.locator("button", has_text="Recharger").count()})  # ⚠️ CHANGÉ (12/12/2026, A0bis) : get_by_role(name=...) matche l'aria-label « … recharger mon inventaire » par sous-chaîne (51687d0, 31/10/2026, v0.5.6) — on vérifie désormais le TEXTE visible du bouton
    # ---------- 2. les cartes et les filtres ----------
    t1, t2, t3, tc = (carte(pg, i).inner_text() for i in ("a1", "a2", "a3", "c1"))
    ok("CARTES : emplacement, classe et lieu de chaque armure (casque de Titan équipé chez le Titan ; plastron exotique d'Arcaniste au Coffre ; marque de classe de Chasseur)", "Casque" in t1 and "Titan" in t1 and "équipée" in t1 and "Torse" in t2 and "Arcaniste" in t2 and "Coffre" in t2 and "Marque de classe" in t3 and "Chasseur" in t3 and "Casque" in tc and "Arcaniste" in tc, [t1, t2, t3, tc])
    # ⚠️ CHANGÉ (26/12/2026, C2-5a) : la zone de filtres est l'explorateur commun (champ « armures »).
    pan = pg.get_by_role("tabpanel", name="Inventaire")
    ex = pan.locator('[data-explorateur-forge]:has([data-champ-recherche="armures"])')
    def nombre(): return int(ex.locator("[data-barre-resultat]").first.get_attribute("data-nb-armes-possedees"))
    def menu_choisir(id, option):
        if ex.locator(f'[data-menu-choix="{id}"]').get_attribute("data-menu-ouvert") != "true":
            ex.locator(f'[data-menu-choix="{id}"] > button').click(); pg.wait_for_timeout(80)
        ex.locator(f'[data-menu-choix="{id}"] [data-option="{option}"]').click(); pg.wait_for_timeout(120)
    def ligne_choisir(id, option):
        if ex.locator(".fa-plus-de-filtres__panneau").count() == 0:
            ex.get_by_role("button", name="Plus de filtres").click(); pg.wait_for_timeout(150)
        ex.locator(f'[data-ligne-filtre="{id}"] [data-option="{option}"]').click(); pg.wait_for_timeout(150)
    champ = ex.get_by_label("Rechercher une armure", exact=True)
    ok("EXPLORATEUR (C2-5a) : un seul champ, placeholder exact « Nom ou ensemble… », AUCUN <select> ni case à cocher dans la zone de filtres", ex.locator("input").count() == 1 and champ.get_attribute("placeholder") == "Nom ou ensemble…" and ex.locator("select").count() == 0 and ex.locator('input[type="checkbox"]').count() == 0, [ex.locator("input").count(), champ.get_attribute("placeholder")])
    ok("barre exacte : « 4 armures sur 4 dans l'inventaire »", ex.locator("[data-barre-resultat]").first.inner_text().strip() == "4 armures sur 4 dans l'inventaire", ex.locator("[data-barre-resultat]").first.inner_text())
    ex.get_by_role("button", name="Plus de filtres").click(); pg.wait_for_timeout(150)
    lignes = ex.evaluate("[...document.querySelectorAll('.fa-plus-de-filtres__ligne')].map(l => l.dataset.ligneFiltre)")
    ok("« Plus de filtres » Inventaire a exactement [simulation, doublons, lieu]", lignes == ["simulation", "doublons", "lieu"], lignes)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(150)
    menu_choisir("armures-classe", "titan"); ok("FILTRE par classe (menu) : Titan → 1 armure ; Arcaniste → 2", nombre() == 1, nombre()); menu_choisir("armures-classe", "arcaniste"); ok("Arcaniste → 2 armures (le plastron et le casque)", nombre() == 2, nombre()); menu_choisir("armures-classe", "toutes")
    menu_choisir("armures-emplacement", "marque"); ok("FILTRE par emplacement : « Marque de classe » → 1 armure", nombre() == 1, nombre()); menu_choisir("armures-emplacement", "tous")
    ligne_choisir("lieu", "coffre"); ok("FILTRE par lieu (« Plus de filtres › Où se trouve l'objet : Coffre ») → 1 armure (le plastron)", nombre() == 1 and carte(pg, "a2").is_visible(), nombre()); ligne_choisir("lieu", "tous")
    menu_choisir("armures-rarete", "Exotique"); ok("« Rareté : Exotique » = l'ancien « Seulement les exotiques » : 1 armure (le plastron)", nombre() == 1 and carte(pg, "a2").is_visible(), nombre()); menu_choisir("armures-rarete", "toutes")
    menu_choisir("armures-ensemble", "Ensemble de bastion d'essai"); ok("FILTRE par ensemble : « Ensemble de bastion d'essai » → 1 armure (le casque)", nombre() == 1 and carte(pg, "a1").is_visible(), nombre()); menu_choisir("armures-ensemble", "tous")
    champ.fill("bastion"); pg.wait_for_timeout(150); ok("RECHERCHE par nom ou ensemble : « bastion » → 1 armure (le casque)", nombre() == 1 and carte(pg, "a1").is_visible(), nombre())
    champ.fill('effet:deux '); pg.wait_for_timeout(200); ok("étiquette « effet: » (bonus d'ensemble « à deux pièces ») : posée, elle ne garde que le casque", nombre() == 1 and carte(pg, "a1").is_visible() and ex.locator("[data-etiquette]").count() == 1, [nombre(), ex.locator("[data-etiquette]").count()]); ex.locator("[data-etiquette] button").first.click(); pg.wait_for_timeout(200)
    ok("l'étiquette « effet: » retirée par « × » : plus d'étiquette, le champ étant vide les 4 armures reviennent", nombre() == 4 and ex.locator("[data-etiquette]").count() == 0, [nombre(), ex.locator("[data-etiquette]").count()])
    champ.fill("")
    ligne_choisir("simulation", "simulees"); ok("« Simulation : Seulement les simulées » : aucune au départ, « Aucun objet ne correspond. »", nombre() == 0 and "Aucun objet ne correspond" in ex.inner_text() and "Aucune armure sur 4 dans l'inventaire" in ex.locator("[data-barre-resultat]").inner_text(), [nombre(), ex.locator("[data-barre-resultat]").inner_text()]); ligne_choisir("simulation", "toutes")
    ok("tous les filtres remis, les quatre armures sont de nouveau là", nombre() == 4, nombre())
    champ.fill("bastion"); menu_choisir("armures-classe", "titan"); ex.locator("[data-tout-effacer]").first.dispatch_event("click"); pg.wait_for_timeout(150)
    ok("« ✕ Tout effacer » vide recherche et filtres (retour aux 4 armures) sans changer ni Où ni Quoi", nombre() == 4 and champ.input_value() == "" and pg.get_by_role("tab", name="Inventaire").get_attribute("aria-selected") == "true" and pg.get_by_role("tab", name="Armures").get_attribute("aria-selected") == "true", [nombre(), champ.input_value()])
    pg.close()
    pv = ouvrir("?inventaire=1&armures=1&simulations=armures")
    panv = pv.get_by_role("tabpanel", name="Inventaire")
    exv = panv.locator('[data-explorateur-forge]:has([data-champ-recherche="armures"])')
    def nombrev(): return int(exv.locator("[data-barre-resultat]").first.get_attribute("data-nb-armes-possedees"))
    pv.locator("[data-demander-simulations]").click(); pv.wait_for_timeout(300)
    ok("« Voir les simulations » (?simulations=armures) bascule sur Inventaire › Armures et allume le réglage « Seulement les simulées » (liste vide + message)", pv.get_by_role("tab", name="Armures").get_attribute("aria-selected") == "true" and nombrev() == 0 and "Aucun objet ne correspond" in exv.inner_text(), [nombrev(), exv.locator("[data-barre-resultat]").inner_text()])
    pv.close()
    pg = ouvrir("?inventaire=1&armures=1")
    pan = pg.get_by_role("tabpanel", name="Inventaire")
    ex = pan.locator('[data-explorateur-forge]:has([data-champ-recherche="armures"])')
    def nombre(): return int(ex.locator("[data-barre-resultat]").first.get_attribute("data-nb-armes-possedees"))
    # ---------- 3. la fenêtre d'une armure ----------
    carte(pg, "a1").click(); pg.wait_for_selector("[role=dialog]"); pg.wait_for_timeout(250)
    colonnes = pg.evaluate("() => [...document.querySelectorAll('[role=dialog] [data-colonne]')].map(c => [Number(c.dataset.colonne), c.dataset.modifiable === '1'])")
    ok("FENÊTRE du casque (26/10/2026 : nouveau composant) : le mod et l'ajustement sont pris en charge par le composant de simulation (jauge, bouton « Modifier ») ; les emplacements FIXES (archétype, amélioration) restent listés en lecture seule, sans aucun emplacement modifiable dans cette liste ; la teinture (cosmétique) n'est pas affichée", colonnes == [[0, False], [1, False]] and pg.locator("[role=dialog] [data-mods-armure-simulation]").count() == 1, colonnes)
    pg.locator("[role=dialog] [data-basculer-modifier]").click(); pg.wait_for_timeout(200)   # ouvre les blocs « Statistique », « Ajustement »
    texte = pg.locator("[role=dialog]").inner_text()
    ok("les emplacements fixes portent le nom de leur catégorie lu dans le Manifest (« Archétype ») et disent pourquoi (« fixe »)", "Archétype" in texte and "fixe" in texte and "Casque de bastion d'essai" in texte and "Casque · Titan" in texte, texte[:400])
    ok("le mod ÉQUIPÉ (santé) est le choix actif du bloc « Statistique » ; les deux autres mods du jeu (classe, armes) sont proposés : trois statistiques", [c.get_attribute("data-stat-chip") for c in pg.locator("[role=dialog] [data-stat-chip]").all()] == ["sante", "classe", "arme"] and pg.locator('[role=dialog] [data-stat-chip="sante"]').get_attribute("aria-pressed") == "true" and pg.locator('[role=dialog] [data-stat-chip="classe"]').get_attribute("aria-pressed") == "false" and pg.locator('[role=dialog] [data-stat-chip="arme"]').get_attribute("aria-pressed") == "false")
    ok("les plugs des emplacements FIXES sont inertes (span data-fixe=\"1\", non cliquables — décision d'Ory du 20/12/2026 : ils ont l'infobulle) : l'archétype et l'amélioration ne se changent pas", pg.evaluate(PLUG, 7401) == ["reel", True, True] and pg.evaluate(PLUG, 7402) == ["reel", True, True] and pg.locator('[role=dialog] span[data-plug="7401"][data-fixe="1"]').count() == 1 and pg.locator('[role=dialog] span[data-plug="7402"][data-fixe="1"]').count() == 1)
    ok("STATISTIQUES réelles du casque : 20 / 10 / 15 / 8 / 12 / 25, SANS total (retiré à la demande de l'utilisateur) et sans aucune flèche tant qu'on ne simule rien", [pg.evaluate(STAT, c)[0] for c in ("sante", "melee", "grenade", "super", "classe", "arme")] == [20, 10, 15, 8, 12, 25] and pg.locator("[role=dialog] [data-stat-total]").count() == 0 and "Total" not in pg.locator("[role=dialog] [data-stats-armure]").inner_text() and "→" not in pg.locator("[role=dialog] [data-stats-armure]").inner_text(), [pg.evaluate(STAT, c) for c in ("sante", "classe")])
    pg.locator('[role=dialog] [data-plug="7401"]').click(force=True); pg.wait_for_timeout(150)
    ok("cliquer un plug d'un emplacement fixe ne change rien (aucune simulation)", pg.locator("[role=dialog] [data-nb-simulees]").get_attribute("data-nb-simulees") == "0")
    pg.mouse.move(5, 5); pg.wait_for_timeout(450)   # ⚠️ AJOUT (20/12/2026, Converge tour n° 1) : éloigner la souris de la puce fixe — le survol rouvrirait sa bulle 300 ms après le clic, sous elle, pouvant recouvrir les puces de stats cliquées ensuite ; Échap SEULEMENT si une bulle est encore ouverte (ouverte au clavier) : sans bulle, Échap fermerait la fenêtre (useDialogueClavier)
    if pg.locator("[data-infobulle-perk]").count() != 0:
        pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
    # ---------- 4. la simulation ----------
    espion0 = pg.evaluate("() => { const e = document.querySelector('[data-espion]'); return [e.dataset.simulees, e.dataset.hashes, e.dataset.armureHashes, e.dataset.armureStats]; }")
    pg.locator('[role=dialog] [data-stat-chip="classe"]').click(); pg.wait_for_timeout(200)
    ok("SIMULER un mod (mod de classe à la place du mod de santé) : « Classe » devient le choix actif, « Santé » ne l'est plus (le mod de santé reste l'équipement réel) ; une simulation", pg.locator('[role=dialog] [data-stat-chip="classe"]').get_attribute("aria-pressed") == "true" and pg.locator('[role=dialog] [data-stat-chip="sante"]').get_attribute("aria-pressed") == "false" and pg.locator("[role=dialog] [data-nb-simulees]").get_attribute("data-nb-simulees") == "1")
    ok("EFFET SUR LES STATISTIQUES : santé 20 → 10 (−10), classe 12 → 22 (+10), les autres inchangées ; les flèches (→) apparaissent", pg.evaluate(STAT, "sante") == [20, 10, -10] and pg.evaluate(STAT, "classe") == [12, 22, 10] and pg.evaluate(STAT, "melee") == [10, 10, 0] and "→" in pg.locator("[role=dialog] [data-stats-armure]").inner_text(), [pg.evaluate(STAT, c) for c in ("sante", "classe", "melee")])
    pg.locator('[role=dialog] [data-moins-chip="classe"]').click(); pg.wait_for_timeout(200)   # ajustement « mêlée vers classe » : le « + » de la pièce est Mêlée (lu sur son ajustement équipé) et ne se change pas ; on ne choisit que le « − » (Classe)
    ok("UN SECOND EMPLACEMENT (ajustement « mêlée vers classe », même « + » que l'ajustement équipé) : les effets s'additionnent : grenade 15 → 20 (le −5 disparaît), classe 12 → 17 (+10 du mod de classe, −5 de l'ajustement), mêlée et super inchangés ; deux emplacements simulés", pg.evaluate(STAT, "melee") == [10, 10, 0] and pg.evaluate(STAT, "grenade") == [15, 20, 5] and pg.evaluate(STAT, "super") == [8, 8, 0] and pg.evaluate(STAT, "classe") == [12, 17, 5] and pg.locator("[role=dialog] [data-nb-simulees]").get_attribute("data-nb-simulees") == "2", [pg.evaluate(STAT, k) for k in ("melee", "grenade", "super", "classe")])
    espion1 = pg.evaluate("() => { const e = document.querySelector('[data-espion]'); return [e.dataset.simulees, e.dataset.hashes, e.dataset.armureHashes, e.dataset.armureStats]; }")
    import json
    st1 = json.loads(espion1[3]) if espion1[3] else {}
    ok("LE SCORE REÇOIT LA SIMULATION D'ARMURE (espion = la page principale, AVEC le Manifest ; contrôle remplaçant l'ancienne « isolation », contraire à la décision : les mods d'armure alimentent le score) : avec deux emplacements simulés (mod de classe 7412, ajustement 7423), le build surveillé porte les mods simulés (7401,7402,7412,7423,7431) et les statistiques RECALCULÉES de l'armure (santé 10, mêlée 10, grenade 20, super 8, classe 17, arme 25) ; l'ARME du build est inchangée (aucune arme simulée, mêmes perks)", espion0[2] == "7401,7402,7411,7421,7431" and espion1[0] == espion0[0] == "0" and espion1[1] == espion0[1] and espion1[2] == "7401,7402,7412,7423,7431" and st1 == {"sante": 10, "melee": 10, "grenade": 20, "super": 8, "classe": 17, "arme": 25}, [espion0, espion1])
    ok("ISOLATION DU RÉSEAU : la Forge des armures n'a émis aucune écriture chez Bungie (aucun appel autre que GET)", pg.evaluate("() => window.__reseau.filter(r => r.methode !== 'GET').length") == 0, pg.evaluate("() => window.__reseau"))
    pg.locator('[role=dialog] [data-stat-chip="sante"]').click(); pg.wait_for_timeout(200)
    ok("cliquer le plug ÉQUIPÉ d'un emplacement revient à l'équipement réel de cet emplacement (une simulation en moins, statistiques recalculées)", pg.locator("[role=dialog] [data-nb-simulees]").get_attribute("data-nb-simulees") == "1" and pg.evaluate(STAT, "sante") == [20, 20, 0] and pg.evaluate(STAT, "melee") == [10, 10, 0] and pg.evaluate(STAT, "classe") == [12, 7, -5])   # ⚠️ 26/10/2026 : il ne reste que l'ajustement « mêlée vers classe » (classe −5, grenade +5) ; la mêlée ne bouge plus (le « + » de la pièce ne change pas)
    pg.locator('[role=dialog] [data-stat-chip="arme"]').click(); pg.wait_for_timeout(150); pg.locator('[role=dialog] [data-stat-chip="arme"]').click(); pg.wait_for_timeout(150)
    ok("cliquer deux fois le même mod simulé le retire (retour à l'équipement réel de l'emplacement)", pg.locator('[role=dialog] [data-stat-chip="arme"]').get_attribute("aria-pressed") == "false" and pg.locator("[role=dialog] [data-nb-simulees]").get_attribute("data-nb-simulees") == "1")
    pg.get_by_role("button", name="Revenir à l'équipement réel").click(); pg.wait_for_timeout(200)
    ok("« ↺ Revenir à l'équipement réel » efface toutes les simulations de l'armure : « aucune simulation », statistiques réelles, plus de flèche", pg.locator("[role=dialog] [data-nb-simulees]").get_attribute("data-nb-simulees") == "0" and pg.evaluate(STAT, "classe") == [12, 12, 0] and "→" not in pg.locator("[role=dialog] [data-stats-armure]").inner_text() and pg.get_by_role("button", name="Revenir à l'équipement réel").is_disabled())
    pg.get_by_text("Afficher les emplacements cosmétiques").click(); pg.wait_for_timeout(200)
    ok("« Afficher les emplacements cosmétiques » : l'emplacement de teinture apparaît (trois teintures), marqué cosmétique, et AUCUNE n'est cliquable malgré ses trois plugs (spans data-fixe, décision d'Ory du 20/12/2026)", pg.locator('[role=dialog] [data-colonne="4"]').count() == 1 and pg.locator('[role=dialog] [data-colonne="4"] [data-plug]').count() == 3 and all(pg.evaluate(PLUG, h)[1] for h in (7431, 7432, 7433)) and "cosmétique" in pg.locator('[role=dialog] [data-colonne="4"]').inner_text() and pg.locator('[role=dialog] [data-colonne="4"]').get_attribute("data-modifiable") == "")
    pg.get_by_text("Afficher les emplacements cosmétiques").click(); pg.wait_for_timeout(150)
    ok("décoché, l'emplacement cosmétique disparaît de nouveau", pg.locator('[role=dialog] [data-colonne="4"]').count() == 0)
    # ---------- 5. persistance ----------
    pg.locator('[role=dialog] [data-stat-chip="arme"]').click(); pg.wait_for_timeout(150)
    pg.locator("[data-fenetre-details] [role=dialog] > div:first-child").get_by_label("Fermer", exact=True).click()  # ⚠️ CHANGÉ (12/12/2026, A0bis) : borné à la ligne de titre — la bascule « Modifier » ouverte a aussi aria-label « Fermer » (de6a6a4); pg.wait_for_timeout(150)
    ok("après fermeture : la carte du casque porte le badge « Simulation (1 emplacement) » ; « Seulement les armures simulées » ne garde que lui ; le bouton d'effacement propose d'effacer 1 simulation", "Simulation (1 emplacement)" in carte(pg, "a1").inner_text() and pg.get_by_role("button", name="Effacer les simulations d'armures (1)").count() == 1)
    ligne_choisir("simulation", "simulees"); ok("filtre « simulées » (« Plus de filtres › Simulation ») : une seule armure", nombre() == 1 and carte(pg, "a1").is_visible(), nombre()); ligne_choisir("simulation", "toutes"); pg.keyboard.press("Escape"); pg.wait_for_timeout(150)
    carte(pg, "a1").click(); pg.wait_for_selector("[role=dialog]"); pg.wait_for_timeout(200)
    pg.locator("[role=dialog] [data-basculer-modifier]").click(); pg.wait_for_timeout(200)   # la fenêtre rouverte est en vue compacte
    ok("on rouvre la fenêtre : le mod d'armes est toujours simulé et les statistiques le reflètent (santé 10, armes 35)", pg.locator('[role=dialog] [data-stat-chip="arme"]').get_attribute("aria-pressed") == "true" and pg.evaluate(STAT, "sante") == [20, 10, -10] and pg.evaluate(STAT, "arme") == [25, 35, 10])
    pg.locator("[data-fenetre-details] [role=dialog] > div:first-child").get_by_label("Fermer", exact=True).click()  # ⚠️ CHANGÉ (12/12/2026, A0bis) : borné à la ligne de titre — la bascule « Modifier » ouverte a aussi aria-label « Fermer » (de6a6a4); pg.close()
    pg = ouvrir("?inventaire=1&armures=1")
    pan = pg.get_by_role("tabpanel", name="Inventaire")
    ex = pan.locator('[data-explorateur-forge]:has([data-champ-recherche="armures"])')
    def nombre(): return int(ex.locator("[data-barre-resultat]").first.get_attribute("data-nb-armes-possedees"))
    ok("APRÈS RECHARGEMENT DE LA PAGE (stockage local) : la simulation est toujours là (badge sur la carte, mod simulé dans la fenêtre)", "Simulation (1 emplacement)" in carte(pg, "a1").inner_text(), carte(pg, "a1").inner_text())
    pg.get_by_role("button", name="Effacer les simulations d'armures (1)").click(); pg.wait_for_timeout(200)
    ok("« ✕ Effacer les simulations d'armures » les retire toutes (plus de badge, plus de bouton)", "Simulation" not in carte(pg, "a1").inner_text() and pg.get_by_role("button", name="Effacer les simulations d'armures").count() == 0)
    # ---------- 5 bis. le magasin de simulations est PARTAGÉ avec les armes : effacer celles des armures ne touche pas celles des armes ----------
    pg.close()
    pm2 = ctx.new_page(); pm2.on("pageerror", lambda e: erreurs.append(str(e)))
    pm2.goto(URL + "?inventaire=1&armures=1"); pm2.wait_for_function("window.__pret===true")
    pm2.evaluate("localStorage.setItem('forge-armory.forge.simulations.v1', JSON.stringify({ version: 2, armes: { w1: { 2: { c: 6913, e: 6913 } } }, armures: { a1: { 2: { c: 7413, e: 7413 } } } }))   // format compact du stockage (`c` = choisi, `e` = effectif)")
    pm2.close()
    pg = ouvrir("?inventaire=1&armures=1")
    pan = pg.get_by_role("tabpanel", name="Inventaire")
    ex = pan.locator('[data-explorateur-forge]:has([data-champ-recherche="armures"])')
    def nombre(): return int(ex.locator("[data-barre-resultat]").first.get_attribute("data-nb-armes-possedees"))
    espion_avant = pg.evaluate("() => document.querySelector('[data-espion]').dataset.simulees")
    ok("UNE SIMULATION D'ARME (w1) et une d'armure (a1) sont enregistrées : l'espion de score voit UNE arme simulée (celle de l'arme, pas celle de l'armure), la carte du casque porte son badge, et le bouton propose d'effacer 1 simulation d'ARMURE", espion_avant == "1" and "Simulation (1 emplacement)" in carte(pg, "a1").inner_text() and pg.get_by_role("button", name="Effacer les simulations d'armures (1)").count() == 1, espion_avant)
    pg.get_by_role("button", name="Effacer les simulations d'armures (1)").click(); pg.wait_for_timeout(200)
    reste_tout = pg.evaluate("() => JSON.parse(localStorage.getItem('forge-armory.forge.simulations.v1'))")
    reste = reste_tout["armes"]
    ok("EFFACER LES SIMULATIONS D'ARMURES n'efface QUE celles des armures : la simulation de l'arme w1 est toujours enregistrée et l'espion voit toujours une arme simulée ; celle de l'armure a1 a disparu", "w1" in reste and "a1" not in reste and "a1" not in (reste_tout.get("armures") or {}) and pg.evaluate("() => document.querySelector('[data-espion]').dataset.simulees") == "1", reste_tout)
    pg.close(); pg = ouvrir("?inventaire=1&armures=1")
    # ---------- 6. les autres armures ----------
    carte(pg, "a2").click(); pg.wait_for_selector("[role=dialog]"); pg.wait_for_timeout(200)
    pg.locator("[role=dialog] [data-basculer-modifier]").click(); pg.wait_for_timeout(200)   # ouvre les blocs du composant (26/10/2026)
    ok("PLASTRON EXOTIQUE : le perk exotique est inerte (fixe) ; le mod réellement équipé (mod de classe) est coché ; simuler le mod de santé donne santé 30 → 40 (+10) et classe 10 → 0 (−10)", pg.evaluate(PLUG, 7441) == ["reel", True, True] and pg.locator('[role=dialog] [data-stat-chip="classe"]').get_attribute("aria-pressed") == "true" and (pg.locator('[role=dialog] [data-stat-chip="sante"]').click() or True) and pg.evaluate(STAT, "sante") == [30, 40, 10] and pg.evaluate(STAT, "classe") == [10, 0, -10], [pg.evaluate(STAT, c) for c in ("sante", "classe")])
    pg.get_by_role("button", name="Revenir à l'équipement réel").click(); pg.locator("[data-fenetre-details] [role=dialog] > div:first-child").get_by_label("Fermer", exact=True).click()  # ⚠️ CHANGÉ (12/12/2026, A0bis) : borné à la ligne de titre — la bascule « Modifier » ouverte a aussi aria-label « Fermer » (de6a6a4); pg.wait_for_timeout(150)
    carte(pg, "a3").click(); pg.wait_for_selector("[role=dialog]"); pg.wait_for_timeout(200)
    ok("MARQUE DE CLASSE : un seul emplacement, fixe : rien de modifiable ; aucune statistique (zéros)", pg.locator("[role=dialog] [data-modifiable='1']").count() == 0 and pg.locator("[role=dialog] [data-colonne]").count() == 1 and pg.evaluate(STAT, "sante") == [0, 0, 0])
    pg.locator("[data-fenetre-details] [role=dialog] > div:first-child").get_by_label("Fermer", exact=True).click()  # ⚠️ CHANGÉ (12/12/2026, A0bis) : borné à la ligne de titre — la bascule « Modifier » ouverte a aussi aria-label « Fermer » (de6a6a4); pg.wait_for_timeout(150)
    carte(pg, "c1").click(); pg.wait_for_selector("[role=dialog]"); pg.wait_for_timeout(200)
    ok("ARMURE SANS EMPLACEMENTS LUS (casque d'essai) : la fenêtre s'ouvre sans erreur et le dit (« Aucun emplacement lu pour cette armure »)", "Aucun emplacement lu pour cette armure" in pg.locator("[role=dialog]").inner_text())
    pg.locator("[data-fenetre-details] [role=dialog] > div:first-child").get_by_label("Fermer", exact=True).click()  # ⚠️ CHANGÉ (12/12/2026, A0bis) : borné à la ligne de titre — la bascule « Modifier » ouverte a aussi aria-label « Fermer » (de6a6a4); pg.wait_for_timeout(150)
    carte(pg, "a1").click(); pg.wait_for_selector("[role=dialog]"); pg.wait_for_timeout(200)
    ok("le bouton de DIAGNOSTIC est ABSENT de la version normale (réservé à `npm run dev`)", pg.get_by_text("Diagnostic des emplacements de cette armure").count() == 0)
    pg.close()
    pg = ouvrir("?inventaire=1&armures=1", dev=True)
    carte(pg, "a1").click(); pg.wait_for_selector("[role=dialog]"); pg.wait_for_timeout(200)
    pg.get_by_text("Diagnostic des emplacements de cette armure").click(); pg.wait_for_timeout(150)
    diag = pg.locator("[role=dialog] textarea").input_value()
    ok("DIAGNOSTIC (npm run dev) : le texte décrit l'armure et prise par prise la catégorie, le plug équipé, les plugs disponibles et « modifiable : OUI » pour le mod", "Armure : Casque de bastion d'essai" in diag and "prise 2 | catégorie « Mods d'armure »" in diag and "modifiable : OUI" in diag and "cosmétique : oui" in diag, diag[:300])
    pg.close()
    # ---------- 7. saison ----------
    ps = ouvrir("?inventaire=1&armures=1&saisons=1")
    ok("SAISON : la miniature du casque (qui a un filigrane) porte l'image de saison, pas celle du plastron ; la fenêtre du casque a l'icône de saison à droite du nom", carte(ps, "a1").locator("[data-filigrane-saison]").count() == 1 and carte(ps, "a2").locator("[data-filigrane-saison]").count() == 0, carte(ps, "a1").locator("[data-filigrane-saison]").count())
    carte(ps, "a1").click(); ps.wait_for_selector("[role=dialog]"); ps.wait_for_timeout(200)
    ok("la fenêtre : l'icône de saison est présente, sur la ligne du nom", ps.locator("[role=dialog] [data-icone-saison]").count() == 1)
    ps.close()
    # ---------- 7 bis. ARRIVÉE DEPUIS UN BOUTON « FORGE » d'une fenêtre Détails (v0.4.12) ----------
    def arriver(params):
        q = ctx.new_page(); q.on("pageerror", lambda e: erreurs.append(str(e)))
        q.goto(URL + params); q.wait_for_function("window.__pret===true"); q.wait_for_selector("[role=dialog]"); q.wait_for_timeout(300); return q
    pa = arriver("?inventaire=1&armures=1&cible=a1")
    etat = pa.evaluate("() => [...document.querySelectorAll('[data-objet-logo]')].map(b => [b.dataset.objetLogo, b.getAttribute('aria-selected')])")
    ok("ARRIVÉE D'UNE ARMURE depuis un bouton « Forge » : la Forge s'ouvre sur la vue Inventaire, partie ARMURES (sélectionnée), et la fenêtre de CETTE armure (le casque a1) s'ouvre toute seule, sans avoir chargé l'inventaire ; une seule fenêtre est ouverte (jamais une fenêtre d'arme)", pa.get_by_role("tab", name="Inventaire").get_attribute("aria-selected") == "true" and etat == [["armes", "false"], ["armures", "true"], ["optimiseur", "false"]] and pa.locator("[role=dialog]").count() == 1 and "Simulation des mods de Casque de bastion d'essai" in (pa.locator("[role=dialog]").get_attribute("aria-label") or ""), [etat, pa.locator("[role=dialog]").get_attribute("aria-label")])
    ok("la fenêtre porte, VISIBLE sans la fermer, le bouton « ← Retour à Build Analyzer » (comme pour les armes) ; la page garde aussi son bandeau de retour", pa.locator("[role=dialog] [data-retour-fenetre]").is_visible() and pa.locator("[role=dialog] [data-retour-fenetre]").get_attribute("aria-label") == "Retour à Build Analyzer" and "bouton-retour-build-analyzer" in (pa.locator("[role=dialog] [data-retour-fenetre] img").get_attribute("src") or "") and pa.locator("[data-retour-forge]").count() == 1)  # ⚠️ CHANGÉ (12/12/2026, A0bis) : visuel charte (pack v12, ca8be9b) — le texte est dans l’aria-label, plus dans le inner_text
    ok("l'armure arrivée est SIMULABLE tout de suite : ses emplacements et plugs disponibles sont là (le mod de classe simulé change la classe de 12 à 22) ; aucun avertissement de disponibilité non lue", pa.locator("[role=dialog] [data-dispo-non-lue]").count() == 0 and (pa.locator("[role=dialog] [data-basculer-modifier]").click() or True) and (pa.locator('[role=dialog] [data-stat-chip="classe"]').click() or True) and pa.evaluate(STAT, "classe") == [12, 22, 10])
    pa.get_by_role("button", name="Revenir à l'équipement réel").click()
    pa.locator("[role=dialog] [data-retour-fenetre]").click(); pa.wait_for_timeout(200)
    ok("« ← Retour » ferme la fenêtre et prévient la page d'origine, une seule fois", pa.locator("[role=dialog]").count() == 0 and pa.evaluate("window.__retours") == 1, pa.evaluate("window.__retours"))
    pa.close()
    pb = arriver("?inventaire=1&armures=1&cible=c1")
    ok("UNE ARMURE ENVOYÉE SANS DISPONIBILITÉ LUE (inventaire chargé avant la mise à jour) : la fenêtre s'ouvre, dit qu'aucun emplacement n'a été lu ET avertit qu'il faut recharger l'inventaire pour simuler", "Aucun emplacement lu pour cette armure" in pb.locator("[role=dialog]").inner_text() and pb.locator("[role=dialog] [data-dispo-non-lue]").count() == 1 and "rechargez votre inventaire" in pb.locator("[role=dialog] [data-dispo-non-lue]").inner_text())
    pb.close()
    pw = arriver("?inventaire=1&armures=1&cible=w1")
    etat_w = pw.evaluate("() => [...document.querySelectorAll('[data-objet-logo]')].map(b => [b.dataset.objetLogo, b.getAttribute('aria-selected')])")
    ok("ARRIVÉE D'UNE ARME (inchangé) : la partie ARMES reste celle qui s'ouvre, avec la fenêtre de l'arme (Fusil à paliers) ; la partie Armures n'est même pas montée", etat_w == [["armes", "true"], ["armures", "false"], ["optimiseur", "false"]] and pw.locator("[role=dialog]").count() == 1 and "Simulation des perks de Fusil à paliers" in (pw.locator("[role=dialog]").get_attribute("aria-label") or "") and pw.locator("[data-armure-possedee]").count() == 0, [etat_w, pw.locator("[role=dialog]").get_attribute("aria-label")])  # ⚠️ CHANGÉ (12/12/2026, A0bis) : 3e bouton « optimiseur » dans la barre (de6a6a4, 30/10/2026)
    pw.close()
    # ---------- 8. sans compte, sans Manifest ----------
    pc = ouvrir("?inventaire=1&armures=1&sansCompte=1", charger=False)
    ok("SANS COMPTE BUNGIE : la partie Armures dit qu'il faut se connecter, sans erreur", "pas connecté à Bungie" in pc.locator("[role=tabpanel][aria-label=Inventaire]").inner_text() and "armures" in pc.locator("[role=tabpanel][aria-label=Inventaire]").inner_text())
    pc.close()
    pm = ouvrir("?inventaire=1&armures=1&sansManifest=1", charger=False)
    ok("SANS MANIFEST : la partie Armures dit où le charger, sans erreur", "Manifest pas encore chargé" in pm.locator("[role=tabpanel][aria-label=Inventaire]").inner_text())
    pm.close()
    ok("aucune erreur JavaScript pendant tout le scénario", len(erreurs) == 0, erreurs[:3])
    b.close()
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
