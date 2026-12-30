# FR : ⚠️ AJOUT (13/10/2026, v0.4.6) - TEST D'INTERFACE de la vue INVENTAIRE de la Forge (armes possédées, roll réel, simulation locale des perks et du mod, persistance) avec le VRAI composant `PageForge`, un faux Manifest et de fausses armes possédées (`?inventaire`). Depuis la racine du projet : python3 tests/ui/forge-inventaire.py   (construit la page lui-même)
import glob, json, os, re, subprocess, sys
from urllib.parse import quote   # ⚠️ AJOUT (28/12/2026, C2-4 ter) : encodage du paramètre `?demande=`. / EN: URL-encoding of `?demande=`.
from playwright.sync_api import sync_playwright
racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "forge"], capture_output=True).returncode != 0: print("❌ construction de la page impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
URL = "file://" + racine + "/tests/ui/_sortie/forge.html"
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:420]) if (detail and not cond) else "")
def ouvrir_plus(pan):
    # FR : ⚠️ AJOUT (24/12/2026, C2-4a) - ouvre « Plus de filtres » seulement s'il est fermé (cliquer une puce ne referme pas le panneau). / EN: ⚠️ ADDED - opens "More filters" only when closed (clicking a chip does not close the panel).
    if pan.locator(".fa-plus-de-filtres__panneau").count() == 0:
        pan.get_by_role("button", name="Plus de filtres").click()
    pan.locator(".fa-plus-de-filtres__panneau").first.wait_for(state="visible", timeout=5000)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1280, "height": 900}); erreurs = []
    PNG = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000001e221bc330000000049454e44ae426082")
    ctx.route("**/www.bungie.net/**", lambda r: r.fulfill(status=200, content_type="image/png", body=PNG))
    def ouvrir(params="?inventaire=1"):
        pg = ctx.new_page(); pg.on("pageerror", lambda e: erreurs.append(str(e))); pg.on("console", lambda m: erreurs.append(m.text) if m.type == "error" else None)
        pg.goto(URL + params); pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(300)
        pg.get_by_role("tab", name="Inventaire").click(); pg.wait_for_timeout(150)
        return pg
    def charger(pg):
        pg.wait_for_selector("[data-arme-possedee]", timeout=8000); pg.wait_for_timeout(200)  # ⚠️ CHANGÉ (12/12/2026, A4) : chargement AUTO de l'inventaire (plus de clic sur « Charger mon inventaire »), attente courte de la liste
    carte = lambda pg, i: pg.locator(f'[data-arme-possedee="{i}"]')
    puce = lambda pg, h: pg.locator(f'[role=dialog] [data-perk="{h}"]')
    def etat(pg, h): return pg.evaluate("h => { const e = document.querySelector('[role=dialog] [data-perk=\"'+h+'\"]'); return e ? { tag: e.tagName, pressed: e.getAttribute('aria-pressed'), reel: e.dataset.reel, simule: e.dataset.simule, eff: e.dataset.effectif } : null; }", h)
    stock = lambda pg: pg.evaluate("localStorage.getItem('forge-armory.forge.simulations.v1')")
    # ---------- 1. avant de charger ----------
    pg = ouvrir()
    txt = pg.get_by_role("tabpanel", name="Inventaire").inner_text()
    pg.wait_for_selector("[data-arme-possedee]", timeout=8000)  # ⚠️ CHANGÉ (12/12/2026, A4) : chargement AUTO de l'inventaire (plus de clic sur « Charger mon inventaire »), attente courte de la liste
    txt = pg.get_by_role("tabpanel", name="Inventaire").inner_text()
    ok("⚠️ CHANGÉ (12/12/2026, A4) : l'inventaire se charge TOUT SEUL à l'ouverture de l'onglet (plus de bouton « Charger mon inventaire ») ; la mention « Rien n'est modifié dans le jeu » reste et la liste apparaît", pg.locator("[data-arme-possedee]").count() > 0 and "Rien n'est modifié dans le jeu" in txt and pg.locator("[data-actualiser-inventaire]").count() == 1, txt[:200])
    pg2 = ctx.new_page(); pg2.goto(URL + "?inventaire=1&sansCompte=1"); pg2.wait_for_function("window.__pret===true"); pg2.get_by_role("tab", name="Inventaire").click()
    ok("sans compte Bungie connecté : la vue le dit et ne propose pas de charger", "pas connecté à Bungie" in pg2.get_by_role("tabpanel", name="Inventaire").inner_text() and pg2.get_by_role("button", name="Charger mon inventaire").count() == 0); pg2.close()
    # ---------- 2. la liste ----------
    charger(pg)
    ok("la liste montre les 3 ARMES possédées (le Fusil à paliers sur le Titan, le Fusil d'essai au Coffre, le Lance-roquettes chez le Chasseur) et ÉCARTE l'armure", pg.locator("[data-arme-possedee]").count() == 3 and carte(pg, "c1").count() == 0, pg.locator("[data-arme-possedee]").evaluate_all("e=>e.map(x=>x.dataset.armePossedee)"))
    ok("chaque carte dit où est l'arme (Titan · équipée, Coffre, Chasseur) et montre les quatre icônes de la Collection (type, élément, munitions)", "Titan · équipée" in carte(pg, "w1").inner_text() and "Coffre" in carte(pg, "w2").inner_text() and "Chasseur" in carte(pg, "w3").inner_text() and pg.evaluate("[...document.querySelectorAll('[data-arme-possedee=\"w1\"] [data-icones-arme] > [data-icone]')].map(x=>x.dataset.icone).slice(0,3).join()") == "type,element,munition")
    # ⚠️ CHANGÉ (24/12/2026, C2-4a) : pilotage par l'explorateur — « Plus de filtres › Où se trouve l'objet » et champ à étiquettes.
    pan = pg.get_by_role("tabpanel", name="Inventaire")
    ouvrir_plus(pan); pan.locator('[data-ligne-filtre="lieu"] [data-option="coffre"]').click(); pg.wait_for_timeout(100)
    ok("le filtre « Où se trouve l'objet » (Coffre) ne garde que l'arme du Coffre ; la recherche par nom fonctionne aussi", pg.locator("[data-arme-possedee]").count() == 1 and carte(pg, "w2").count() == 1)
    ouvrir_plus(pan); pan.locator('[data-ligne-filtre="lieu"] [data-option="tous"]').click()
    pg.keyboard.press("Escape"); pg.wait_for_timeout(80)   # ⚠️ C2-4a : referme « Plus de filtres » (le panneau ouvert intercepte les clics)
    pan.get_by_label("Rechercher une arme").fill("paliers"); pg.wait_for_timeout(100)
    ok("recherche « paliers » : une seule arme", pg.locator("[data-arme-possedee]").count() == 1 and carte(pg, "w1").count() == 1)
    pan.get_by_label("Rechercher une arme").fill("")
    # ---------- 3. le roll réel ----------
    carte(pg, "w1").click(); pg.wait_for_selector("[role=dialog]"); pg.wait_for_timeout(200)
    ok("fenêtre de l'arme : le ROLL RÉEL est marqué ✓ (Canon X, Chargeur X dont la version AMÉLIORÉE est celle de l'arme, Trait P, Crosse de contrepoids) et lui seul ; aucune simulation au départ", [etat(pg, h)["reel"] for h in (6901, 6911, 6921, 6931)] == ["1", "1", "1", "1"] and etat(pg, 6903)["reel"] == "" and etat(pg, 6923)["reel"] == "" and pg.locator("[role=dialog] [data-nb-simulees]").get_attribute("data-nb-simulees") == "0", [etat(pg, h) for h in (6901, 6911, 6921, 6931, 6903)])
    ok("colonnes SÉLECTIONNABLES : les colonnes qui proposent plusieurs perks (canons, chargeurs, traits, mods) ont des puces-boutons ; la colonne de l'armature, qui n'en propose qu'un, n'en a PAS (simples étiquettes)", etat(pg, 6901)["tag"] == "BUTTON" and etat(pg, 6911)["tag"] == "BUTTON" and etat(pg, 6931)["tag"] == "BUTTON" and pg.evaluate("[...document.querySelectorAll('[role=dialog] [data-colonne=\"0\"] [data-perk]')].every(e => e.tagName === 'SPAN')"))
    # ---------- 3 bis. les QUATRE NIVEAUX (v0.4.7, demande de l'utilisateur) ----------
    niveau = lambda h: pg.locator(f'[role=dialog] [data-perk="{h}"]').get_attribute("data-niveau")
    style = lambda h: pg.evaluate("h => { const e = document.querySelector('[role=dialog] [data-perk=\"'+h+'\"]'); const s = getComputedStyle(e); return { bord: s.borderTopColor, style: s.borderTopStyle, texte: s.color }; }", h)
    ok("QUATRE NIVEAUX : le roll réel est « reel » ; un perk disponible sur l'exemplaire mais non sélectionné en jeu est « disponible » (Chargeur abandonné, Stabilité améliorée) ; un perk seulement possible sur le modèle est « possible » (Canon Y, Trait Q)", [niveau(h) for h in (6901, 6911, 6921, 6931)] == ["reel"] * 4 and niveau(6913) == "disponible" and niveau(6933) == "disponible" and niveau(6903) == "possible" and niveau(6923) == "possible", [niveau(h) for h in (6901, 6911, 6921, 6931, 6913, 6933, 6903, 6923)])
    ok("COULEURS : le roll réel a le contour BLEU, le perk disponible le contour GRIS CLAIR (plein), le perk seulement possible un contour discret et son NOM GRISÉ", style(6901)["bord"] == "rgb(122, 162, 247)" and style(6913)["bord"] == "rgb(185, 188, 198)" and style(6913)["style"] == "solid" and style(6903)["texte"] == "rgb(107, 104, 96)" and style(6913)["texte"] != style(6903)["texte"], [style(6901), style(6913), style(6903)])
    leg = pg.locator("[role=dialog] [data-legende-niveaux]").inner_text()
    ok("LÉGENDE : la fenêtre explique les quatre niveaux (roll réel ✓, disponible sur votre exemplaire, nom grisé = possible sur ce modèle, simulé)", "roll réel" in leg and "disponible sur votre exemplaire" in leg and "nom grisé" in leg and "simulé" in leg and "non lue" not in leg, leg)
    ok("ACCESSIBILITÉ : les niveaux sont aussi dits aux lecteurs d'écran (texte caché « disponible sur votre exemplaire… », « possible sur ce modèle… »)", "disponible sur votre exemplaire, non sélectionné en jeu" in puce(pg, 6913).inner_text() and "possible sur ce modèle d'arme mais pas disponible sur votre exemplaire" in puce(pg, 6903).inner_text())
    # ---------- 4. simuler ----------
    puce(pg, 6903).click(); pg.wait_for_timeout(100)
    s = etat(pg, 6903)
    ok("SIMULER « Canon Y » : la puce devient la perk simulée (aria-pressed), le roll réel (Canon X) reste marqué mais mis de côté, et le perk à COMPTER est la version AMÉLIORÉE de Canon Y (6904) puisque l'arme est améliorée", s["pressed"] == "true" and s["simule"] == "1" and s["eff"] == "6904" and etat(pg, 6901)["reel"] == "1" and etat(pg, 6901)["simule"] == "" and etat(pg, 6901)["pressed"] == "false", [s, etat(pg, 6901)])
    ok("un perk seulement POSSIBLE (Canon Y) devient « simule » une fois choisi (doré) ; le roll réel (Canon X) reste « reel » (marqué, en pointillé car mis de côté)", niveau(6903) == "simule" and niveau(6901) == "reel" and style(6903)["bord"] == "rgb(232, 197, 71)" and style(6901)["style"] == "dashed", [niveau(6903), niveau(6901), style(6903), style(6901)])
    ok("l'écran DIT que la version améliorée est comptée : la puce simulée « Canon Y » porte « simulé (▲ comptée) »", "simulé (▲ comptée)" in puce(pg, 6903).inner_text(), puce(pg, 6903).inner_text())
    puce(pg, 6913).click(); pg.wait_for_timeout(100)
    ok("« Chargeur abandonné » (paire reconnue par la position) : choisi 6913, à compter 6914 (sa version améliorée) ; UNE seule perk simulée par colonne (Chargeur X n'est plus simulé)", etat(pg, 6913)["simule"] == "1" and etat(pg, 6913)["eff"] == "6914" and etat(pg, 6911)["simule"] == "")
    puce(pg, 6923).click(); pg.wait_for_timeout(100)
    ok("un perk SANS jumeau (Trait Q) : à compter = lui-même (6923), même sur une arme améliorée", etat(pg, 6923)["eff"] == "6923")
    puce(pg, 6933).click(); pg.wait_for_timeout(100)
    ok("le MOD : « Stabilité améliorée » (un mod amélioré sans base) devient le mod simulé de la colonne « Mods utilisables », un seul mod à la fois", etat(pg, 6933)["simule"] == "1" and etat(pg, 6931)["simule"] == "" and pg.locator("[role=dialog] [data-nb-simulees]").get_attribute("data-nb-simulees") == "4")
    ok("l'en-tête compte « 4 colonnes simulées » ; la carte de la liste porte le badge « Simulation (4 colonnes) » ; ET rien n'a été envoyé à Bungie en écriture (aucun appel autre que la lecture des collections)", "4 colonnes simulées" in pg.locator("[role=dialog]").inner_text() and "Simulation (4 colonnes)" in carte(pg, "w1").inner_text() and all(r["methode"] == "GET" or "components=800" in r["url"] for r in pg.evaluate("window.__reseau")) and not any("TransferItem" in r["url"] or "EquipItem" in r["url"] or "InsertSocketPlug" in r["url"] for r in pg.evaluate("window.__reseau")), pg.evaluate("window.__reseau"))
    # ---------- 5. persistance ----------
    sauve = json.loads(stock(pg))
    # ⚠️ CHANGÉ (12/12/2026, ergonomie lot A, A0bis) : version 2 depuis b731c48 (23/10/2026, draft-mod-armures) — bloc `armures` ajouté au magasin.
    ok("la simulation est ENREGISTRÉE localement, par exemplaire (w1) et par index de prise (1, 2, 3, 4), en format compact et versionné", sauve["version"] == 2 and sorted(sauve["armes"]["w1"].keys()) == ["1", "2", "3", "4"] and sauve["armes"]["w1"]["1"] == {"c": 6903, "e": 6904} and sauve["armes"]["w1"]["2"] == {"c": 6913, "e": 6914}, sauve)
    pg.get_by_role("button", name="Fermer").click(); pg.close()
    pg = ouvrir(); charger(pg)
    ok("RECHARGÉE au démarrage : après avoir fermé et rouvert la page, le badge « Simulation (4 colonnes) » est toujours là", "Simulation (4 colonnes)" in carte(pg, "w1").inner_text() and carte(pg, "w1").get_attribute("data-simulee") == "1" and carte(pg, "w2").get_attribute("data-simulee") == "")
    carte(pg, "w1").click(); pg.wait_for_selector("[role=dialog]"); pg.wait_for_timeout(200)
    ok("et la fenêtre rouverte montre les mêmes choix simulés (Canon Y, Chargeur abandonné, Trait Q, Stabilité améliorée) avec les mêmes perks à compter", [etat(pg, h)["simule"] for h in (6903, 6913, 6923, 6933)] == ["1"] * 4 and [etat(pg, h)["eff"] for h in (6903, 6913)] == ["6904", "6914"])
    # ---------- 6. revenir au roll réel ----------
    puce(pg, 6901).click(); pg.wait_for_timeout(100)
    ok("cliquer le ROLL RÉEL d'une colonne (Canon X) revient au roll réel de CETTE colonne seulement (3 colonnes restent simulées)", etat(pg, 6903)["simule"] == "" and etat(pg, 6901)["reel"] == "1" and pg.locator("[role=dialog] [data-nb-simulees]").get_attribute("data-nb-simulees") == "3")
    puce(pg, 6913).click(); pg.wait_for_timeout(100)
    ok("cliquer DE NOUVEAU la perk simulée la retire aussi (bascule)", etat(pg, 6913)["simule"] == "" and pg.locator("[role=dialog] [data-nb-simulees]").get_attribute("data-nb-simulees") == "2")
    pg.get_by_role("button", name="↺ Revenir au roll réel").click(); pg.wait_for_timeout(100)
    ok("« ↺ Revenir au roll réel » efface toute la simulation de l'arme ; le bouton est alors grisé ; le stockage ne garde plus l'arme", pg.locator("[role=dialog] [data-nb-simulees]").get_attribute("data-nb-simulees") == "0" and pg.get_by_role("button", name="↺ Revenir au roll réel").is_disabled() and "w1" not in json.loads(stock(pg))["armes"])
    ok("après le retour au roll réel, Canon Y redevient « possible » (nom grisé) et le roll réel « reel » en contour plein", niveau(6903) == "possible" and niveau(6901) == "reel" and style(6901)["style"] == "solid", [niveau(6903), style(6901)])
    # ---------- 7. arme sans roll réel connu ----------
    pg.get_by_role("button", name="Fermer").click(); carte(pg, "w2").click(); pg.wait_for_selector("[role=dialog]"); pg.wait_for_timeout(200)
    premiere = pg.evaluate("(() => { const e = [...document.querySelectorAll('[role=dialog] [data-colonne] button[data-perk]')][0]; return e ? e.dataset.perk : null; })()")
    ok("une arme dont le roll réel n'est pas connu (Fusil d'essai) : aucune puce n'est marquée « réel », mais on peut quand même simuler ; le perk à compter est celui de base (arme non améliorée)", pg.locator("[role=dialog] [data-reel='1']").count() == 0 and premiere is not None)
    pg.locator(f'[role=dialog] [data-perk="{premiere}"]').click(); pg.wait_for_timeout(100)
    e = etat(pg, premiere)
    ok("…et le choix est enregistré avec effectif = choisi (aucune version améliorée dans cette arme)", e["simule"] == "1" and e["eff"] == str(premiere), e)
    # ---------- 7 bis. disponibilités non lues, ou aucune alternative (v0.4.7) ----------
    niveaux_w2 = pg.evaluate("[...document.querySelectorAll('[role=dialog] [data-colonne] [data-perk]')].map(e => e.dataset.niveau)")
    leg2 = pg.locator("[role=dialog] [data-legende-niveaux]").inner_text()
    ok("DISPONIBILITÉ NON LUE (Fusil d'essai : pas de donnée du composant 310) : la légende le dit (« non lue »), aucun perk n'est grisé ni dit « possible » (niveau « inconnu » partout, sauf le simulé)", "non lue" in leg2 and "nom grisé" not in leg2 and all(n in ("inconnu", "simule", "") for n in niveaux_w2) and "possible" not in niveaux_w2, [leg2, set(niveaux_w2)])
    pg.get_by_role("button", name="Fermer").click(); carte(pg, "w3").click(); pg.wait_for_selector("[role=dialog]"); pg.wait_for_timeout(200)
    niveaux_w3 = pg.evaluate("[...document.querySelectorAll('[role=dialog] [data-colonne] [data-perk]')].map(e => e.dataset.niveau)")
    ok("AUCUNE ALTERNATIVE LUE (Lance-roquettes : table vide) : les perks non équipés sont tous « possible » (grisés), aucun n'est « disponible », et la légende ne dit pas « non lue »", len(niveaux_w3) > 0 and set(niveaux_w3) == {"possible"} and "non lue" not in pg.locator("[role=dialog] [data-legende-niveaux]").inner_text(), niveaux_w3)   # (la fenêtre reste ouverte : la section suivante la ferme)
    # ---------- 8. colonnes masquées ----------
    pg.get_by_role("button", name="Fermer").click(); carte(pg, "w1").click(); pg.wait_for_selector("[role=dialog]")
    pg.get_by_label("Afficher les perks inutiles").check(); pg.wait_for_timeout(150)
    ok("« Afficher les perks inutiles » : la colonne cosmétique réapparaît mais n'est JAMAIS sélectionnable (puces non cliquables, pas de simulation possible)", pg.evaluate("(() => { const c = document.querySelector('[role=dialog] [data-masquee=\"cosmetique\"]'); return !!c && [...c.querySelectorAll('[data-perk]')].length > 0 && [...c.querySelectorAll('[data-perk]')].every(e => e.tagName === 'SPAN'); })()"))
    pg.get_by_role("button", name="Fermer").click()
    # ---------- 8 bis. LIEN AVEC LE SCORE : le magasin partagé (v0.4.9) ----------
    carte(pg, "w1").click(); pg.wait_for_selector("[role=dialog]"); pg.wait_for_timeout(200)   # (la section précédente a refermé sa fenêtre)
    esp = lambda: pg.evaluate("(() => { const e = document.querySelector('[data-espion]'); return { n: e.dataset.simulees, h: e.dataset.hashes }; })()")
    ok("ESPION (rôle de la page principale, MÊME magasin de simulations) : avant toute simulation, 0 arme simulée et les perks comptés sont ceux du roll RÉEL (6901, 6912, 6921, 6931)", esp() == {"n": "0", "h": "6901,6912,6921,6931"}, esp())
    puce(pg, 6903).click(); pg.wait_for_timeout(120)
    ok("TEMPS RÉEL : dès le clic sur « Canon Y » dans la Forge, l'espion voit 1 arme simulée et le perk COMPTÉ de la colonne devient la version améliorée de Canon Y (6904) à la place de Canon X (6901) : c'est exactement ce que lira le score", esp() == {"n": "1", "h": "6904,6912,6921,6931"}, esp())
    puce(pg, 6923).click(); pg.wait_for_timeout(120)
    ok("une seconde colonne simulée (Trait Q, sans jumeau : lui-même, 6923) : l'espion suit aussitôt", esp() == {"n": "1", "h": "6904,6912,6923,6931"}, esp())
    puce(pg, 6903).click(); puce(pg, 6923).click(); pg.wait_for_timeout(120)
    ok("revenir au roll réel (en cliquant les perks simulés) : l'espion revient EXACTEMENT au roll réel, 0 arme simulée", esp() == {"n": "0", "h": "6901,6912,6921,6931"}, esp())
    # ---------- 8 ter. « Mettre dans Mon Build » ----------
    bouton_build = pg.locator("[role=dialog] [data-mettre-dans-build]")
    ok("« ➕ Mettre dans Mon Build » : le bouton est proposé pour une arme possédée, actif tant que l'exemplaire n'est pas dans le build", bouton_build.count() == 1 and bouton_build.is_enabled() and bouton_build.get_attribute("aria-label") == "Mettre dans Mon Build")   # ⚠️ 30/10/2026 : bouton VISUEL de la charte : reconnu à son nom accessible
    bouton_build.click(); pg.wait_for_timeout(120)
    ok("un clic pose CET exemplaire (w1) dans Mon Build, une seule fois, avec un message qui dit que le score tient compte de la simulation et que RIEN n'est équipé en jeu ; le bouton devient « ✓ Déjà dans Mon Build » et se grise", pg.evaluate("window.__ajoutsBuild") == ["w1"] and "le score tient compte de votre simulation" in pg.locator("[role=dialog] [data-message-build]").inner_text() and "Rien n'est équipé en jeu" in pg.locator("[role=dialog] [data-message-build]").inner_text() and "Déjà dans Mon Build" in bouton_build.inner_text() and bouton_build.get_attribute("data-deja") == "1", [pg.evaluate("window.__ajoutsBuild"), bouton_build.inner_text()])   # ⚠️ 30/10/2026 : après l'ajout, le visuel cède la place à la mention « ✓ Déjà dans Mon Build » (non cliquable)
    pg.get_by_role("button", name="Fermer").click(); carte(pg, "w2").click(); pg.wait_for_selector("[role=dialog]"); pg.wait_for_timeout(150)
    ok("une AUTRE arme (w2, pas dans le build) garde son bouton actif et sans message : l'état « déjà dans Mon Build » est propre à chaque exemplaire", pg.locator("[role=dialog] [data-mettre-dans-build]").is_enabled() and pg.locator("[role=dialog] [data-message-build]").count() == 0)
    pg.get_by_role("button", name="Fermer").click()
    # ---------- 8 quater. arrivée depuis un bouton « Forge » ----------
    pc = ctx.new_page(); pc.on("pageerror", lambda e: erreurs.append(str(e)))
    pc.goto(URL + "?inventaire=1&cible=1"); pc.wait_for_function("window.__pret===true"); pc.wait_for_timeout(500)
    ok("ARRIVÉE depuis « Forge » (fenêtre Détails) : la page passe SEULE sur « Inventaire » et ouvre l'arme demandée (Fusil à paliers), sans clic", pc.get_by_role("tab", name="Inventaire").get_attribute("aria-selected") == "true" and pc.locator("[role=dialog]").count() == 1 and "Fusil à paliers" in pc.locator("[role=dialog]").inner_text())   # ⚠️ CHANGÉ (12/12/2026, A4) : l'inventaire se charge AUTO même à cette arrivée, la liste apparaît sans clic (contrôle suivant)
    pc.wait_for_selector("[data-arme-possedee]", timeout=8000)
    ok("A4 : à l'arrivée depuis « Forge » aussi, l'inventaire se charge TOUT SEUL (aucun clic sur « Charger mon inventaire »)", pc.locator("[data-arme-possedee]").count() > 0)
    bandeau = pc.locator("[data-retour-forge]")
    ok("un BANDEAU propose « ← Retour à Build Analyzer » et rappelle d'où l'on vient (« Vous venez de la fenêtre « Détails » de « Fusil à paliers » »)", bandeau.count() == 1 and bandeau.locator("button").get_attribute("aria-label") == "Retour à Build Analyzer" and "Fusil à paliers" in bandeau.inner_text(), bandeau.inner_text() if bandeau.count() else "")   # ⚠️ 30/10/2026 : bouton VISUEL de la charte : reconnu à son nom accessible
    ok("l'arme arrivée est ouverte avec son roll RÉEL marqué ✓ et ses perks disponibles (les quatre niveaux fonctionnent aussi dans ce cas)", pc.locator('[role=dialog] [data-perk="6901"]').get_attribute("data-niveau") == "reel" and pc.locator('[role=dialog] [data-perk="6913"]').get_attribute("data-niveau") == "disponible" and pc.locator('[role=dialog] [data-perk="6903"]').get_attribute("data-niveau") == "possible")
    pc.get_by_role("button", name="Fermer").click(); pc.get_by_role("button", name="Retour à Build Analyzer").click(); pc.wait_for_timeout(120)
    ok("« ← Retour » prévient la page principale (une fois) et le bandeau disparaît", pc.evaluate("window.__retours") == 1 and pc.locator("[data-retour-forge]").count() == 0)
    pc.close()
    # ---------- 8 quinquies. le RETOUR est DANS la fenêtre ouverte (v0.4.10, défaut signalé par l'utilisateur) ----------
    pr = ctx.new_page(); pr.on("pageerror", lambda e: erreurs.append(str(e)))
    pr.goto(URL + "?inventaire=1&cible=1"); pr.wait_for_function("window.__pret===true"); pr.wait_for_timeout(500)
    retour_fen = pr.locator("[role=dialog] [data-retour-fenetre]")
    mettre_fen = pr.locator("[role=dialog] [data-mettre-dans-build]")
    rb, mb_ = retour_fen.bounding_box(), mettre_fen.bounding_box()
    ok("RETOUR DANS LA FENÊTRE : à l'arrivée depuis un bouton « Forge », la fenêtre de l'arme (ouverte seule, avec son fond sombre) contient « ← Retour à Build Analyzer », VISIBLE, sans avoir à la fermer", retour_fen.count() == 1 and retour_fen.is_visible() and retour_fen.get_attribute("aria-label") == "Retour à Build Analyzer", retour_fen.count())   # ⚠️ 30/10/2026 : bouton VISUEL de la charte : on le reconnaît à son nom accessible
    ok("ALIGNEMENT (demande de l'utilisateur) : « ← Retour à Build Analyzer » est sur la MÊME ligne que « ➕ Mettre dans Mon Build » et À GAUCHE de lui ; les deux boutons ont la MÊME hauteur et le même centre vertical (à un pixel près)", mettre_fen.count() == 1 and rb["x"] + rb["width"] < mb_["x"] and abs(rb["height"] - mb_["height"]) <= 1 and abs((rb["y"] + rb["height"] / 2) - (mb_["y"] + mb_["height"] / 2)) <= 1 and abs(rb["y"] - mb_["y"]) <= 1, [rb, mb_])
    retour_fen.click(); pr.wait_for_timeout(150)
    ok("un clic sur ce bouton prévient la page principale (une fois), ferme la fenêtre et fait disparaître le bandeau (la page d'origine reprend la main)", pr.evaluate("window.__retours") == 1 and pr.locator("[role=dialog]").count() == 0 and pr.locator("[data-retour-forge]").count() == 0)
    pr.close()
    pn = ctx.new_page(); pn.goto(URL + "?inventaire=1"); pn.wait_for_function("window.__pret===true"); pn.get_by_role("tab", name="Inventaire").click(); pn.wait_for_timeout(150)
    pn.wait_for_selector("[data-arme-possedee]", timeout=8000)
    # ⚠️ CHANGÉ (12/12/2026, ergonomie lot A, A4) : chargement AUTO de l'inventaire (plus de clic sur « Charger mon inventaire »), attente courte de la liste
    pn.locator('[data-arme-possedee="w1"]').click(); pn.wait_for_selector("[role=dialog]")
    ok("SANS arrivée depuis un bouton « Forge » (ouverture normale d'une arme), la fenêtre n'a PAS de bouton « Retour » (il n'y a nulle part où retourner)", pn.locator("[data-retour-fenetre]").count() == 0 and pn.locator("[data-retour-forge]").count() == 0)
    # ⚠️ AJOUT (12/12/2026, ergonomie lot A, A0ter) : bug confirmé par Ory sur le site — « Appliquer en jeu » absent de Détails (armes)
    pn.locator('[role=dialog] [data-perk="6903"]').click(); pn.wait_for_timeout(150)
    ok("A0ter : perk simulé sur l'arme possédée w1, la fenêtre Détails PROPOSE « Appliquer en jeu » (on ne clique PAS dessus)", pn.locator('[role=dialog] [data-appliquer-en-jeu="w1"]').count() == 1)
    # ⚠️ AJOUT (12/12/2026, ergonomie lot A, A0ter) : on efface la simulation de w1 pour ne pas polluer les pages suivantes (même contexte)
    pn.get_by_role("button", name="↺ Revenir au roll réel").click(); pn.wait_for_timeout(120)
    ok("simulation de w1 effacée après le contrôle A0ter (hygiène : les pages suivantes rouvrent w1)", pn.locator('[role=dialog] [data-nb-simulees]').get_attribute("data-nb-simulees") == "0")
    pn.close()
    # ---------- 8 sexies. ARMES FAÇONNÉES (v0.4.10) ----------
    pf = ctx.new_page(); pf.on("pageerror", lambda e: erreurs.append(str(e)))
    pf.goto(URL + "?inventaire=1&faconnees=1"); pf.wait_for_function("window.__pret===true"); pf.wait_for_timeout(300)
    pf.get_by_role("tab", name="Inventaire").click(); pf.wait_for_selector("[data-arme-possedee]", timeout=8000); pf.wait_for_timeout(200)  # ⚠️ CHANGÉ (12/12/2026, A4) : chargement AUTO de l'inventaire (plus de clic sur « Charger mon inventaire »), attente courte de la liste
    fac = pf.evaluate("Object.fromEntries([...document.querySelectorAll('[data-arme-possedee]')].map(e => [e.dataset.armePossedee, e.dataset.faconnee]))")
    ok("ARMES FAÇONNÉES : deux cartes sont marquées « façonnée » : w4 (reconnue par le hash du perk « Arme façonnée ») et w5 (reconnue par son NOM, autre hash) ; les trois autres armes ne le sont PAS", fac == {"w1": "", "w2": "", "w3": "", "w4": "1", "w5": "1"}, fac)
    bad = pf.locator('[data-arme-possedee="w4"] [data-badge-faconnee]')
    pos = pf.evaluate("""(() => { const c = document.querySelector('[data-arme-possedee="w4"]'); const img = c.querySelector('img').getBoundingClientRect(); const b = c.querySelector('[data-badge-faconnee]').getBoundingClientRect(); return { dx: b.left - img.left, dy: img.bottom - b.bottom, bw: b.width, iw: img.width, dedans: b.left >= img.left && b.right <= img.right && b.top >= img.top && b.bottom <= img.bottom }; })()""")
    ok("ICÔNE DU JEU (v0.4.10, remplace le texte « 🔧 Façonnée ») : elle apparaît sur ces deux cartes seulement, avec son nom accessible « Arme façonnée » et son infobulle (perks changés à la forge en jeu)", pf.locator("[data-badge-faconnee]").count() == 2 and bad.get_attribute("aria-label") == "Arme façonnée" and "forge en jeu" in (bad.get_attribute("title") or "") and pf.locator('[data-arme-possedee="w1"] [data-badge-faconnee]').count() == 0 and pf.locator("[data-badge-faconnee] svg").count() == 2)
    ok("l'icône est posée EN BAS À GAUCHE de la vignette de l'arme, à l'intérieur, comme dans le jeu (et non à côté du nom)", pos["dedans"] and pos["dx"] <= 4 and pos["dy"] <= 4 and pos["bw"] < pos["iw"] / 2, pos)
    couleur = pf.evaluate("getComputedStyle(document.querySelector('[data-arme-possedee=\"w4\"] [data-badge-faconnee] svg path')).fill")
    ok("sa teinte est le saumon corail mesuré sur la capture du jeu (#e49f87)", couleur == "rgb(228, 159, 135)", couleur)
    # ⚠️ CHANGÉ (24/12/2026, C2-4a) : la grande case grise est remplacée par « Plus de filtres › Façonnée ».
    panf = pf.get_by_role("tabpanel", name="Inventaire")
    ouvrir_plus(panf); panf.locator('[data-ligne-filtre="faconnee"] [data-option="faconnees"]').click(); pf.wait_for_timeout(120)
    ok("« Plus de filtres › Façonnée : Façonnées » ne garde que w4 et w5", pf.evaluate("[...document.querySelectorAll('[data-arme-possedee]')].map(e => e.dataset.armePossedee).sort().join()") == "w4,w5")
    ouvrir_plus(panf); panf.locator('[data-ligne-filtre="faconnee"] [data-option="toutes"]').click(); pf.wait_for_timeout(120)
    pf.keyboard.press("Escape"); pf.wait_for_timeout(80)   # ⚠️ C2-4a : referme « Plus de filtres » (le panneau ouvert intercepte les clics)
    ok("« Toutes », les cinq armes sont de nouveau là (l'armure reste écartée)", pf.locator("[data-arme-possedee]").count() == 5)
    pf.locator('[data-arme-possedee="w4"]').click(); pf.wait_for_selector("[role=dialog]"); pf.wait_for_timeout(200)
    titre = pf.evaluate("""(() => { const d = document.querySelector('[role=dialog]'); const i = d.querySelector('[data-icone-titre-faconnee]'); const n = i && i.parentElement.querySelector('strong'); if (!i || !n) return null; const a = i.getBoundingClientRect(), b = n.getBoundingClientRect(); return { aGauche: a.right <= b.left + 1, ecartY: Math.abs((a.top + a.height / 2) - (b.top + b.height / 2)), nom: i.getAttribute('aria-label'), titre: i.getAttribute('title'), fill: getComputedStyle(i.querySelector('svg path')).fill, nb: d.querySelectorAll('[data-icone-titre-faconnee]').length }; })()""")
    ok("FENÊTRE d'une arme façonnée (demande de l'utilisateur) : l'icône du jeu est À GAUCHE DU NOM (sur la même ligne), de la teinte du jeu, avec son nom accessible et son infobulle ; elle n'y est qu'UNE fois ; et l'ENCADRÉ explicatif (« la légende ») a DISPARU", titre is not None and titre["aGauche"] and titre["ecartY"] <= 4 and titre["nom"] == "Arme façonnée" and "forge en jeu" in titre["titre"] and titre["fill"] == "rgb(228, 159, 135)" and titre["nb"] == 1 and pf.locator("[role=dialog] [data-note-faconnee]").count() == 0 and "forge en jeu" not in pf.locator("[role=dialog]").inner_text().split("simulation locale")[0], titre)
    pos = pf.evaluate("""(() => { const d = document.querySelector('[role=dialog]'); const n = d.querySelector('[data-icone-titre-faconnee]').parentElement.querySelector('strong'); const w = d.querySelector('[data-icones-fenetre]'); const a = n.getBoundingClientRect(), b = w.getBoundingClientRect(); return { droite: b.left >= a.right - 1, memeLigne: Math.abs((a.top + a.height / 2) - (b.top + b.height / 2)) <= 8, pasDessous: b.top < a.bottom, ordre: [...w.querySelectorAll('[data-icone]')].map(x => x.dataset.icone).join(), largeur: Math.round(b.height) }; })()""")
    tailles = pf.evaluate("[...document.querySelectorAll('[role=dialog] [data-icones-fenetre] [data-icone]')].map(e => [e.dataset.icone, Math.round(e.querySelector('svg,img').getBoundingClientRect().width)])")
    ok("MÊMES TAILLES que dans les fenêtres Détails (mesurées dans le navigateur) : le type d'arme fait 35 px, l'élément et les munitions 16 px", tailles[0] == ["type", 35] and all(w == 16 for n, w in tailles[1:3]), tailles)
    ok("LES QUATRE ICÔNES (précision de l'utilisateur : « à droite du nom ») : dans la fenêtre de la Forge, type d'arme, élément, munitions (et antichampion s'il y en a un) sont À DROITE du nom, sur la MÊME ligne que lui (pas en dessous), dans cet ordre, comme dans les fenêtres Détails ; la description de l'arme ne répète plus le mot « façonnée » (l'icône le dit)", pos["droite"] and pos["memeLigne"] and pos["pasDessous"] and pos["ordre"].startswith("type,element,munition") and "façonnée" not in pf.locator("[role=dialog] p").nth(0).inner_text(), pos)
    ok("une arme façonnée reste SIMULABLE comme les autres (un perk cliqué devient doré « simulé »)", pf.evaluate("(() => { const b = document.querySelector('[role=dialog] button[data-perk]'); if (!b) return false; b.click(); return true; })()") and (pf.wait_for_timeout(120) or True) and pf.locator("[role=dialog] [data-simule='1']").count() == 1)
    pf.get_by_role("button", name="↺ Revenir au roll réel").click(); pf.get_by_role("button", name="Fermer").click(); pf.locator('[data-arme-possedee="w1"]').click(); pf.wait_for_selector("[role=dialog]"); pf.wait_for_timeout(150)
    ok("la fenêtre d'une arme NON façonnée (w1) n'a PAS l'icône à gauche du nom (mais garde les quatre icônes sous le nom)", pf.locator("[role=dialog] [data-icone-titre-faconnee]").count() == 0 and pf.locator("[role=dialog] [data-icones-fenetre] [data-icone]").count() >= 3)
    pf.close()
    # ---------- 8 septies. EXOTIQUE FAÇONNÉE (v0.4.10, question de l'utilisateur : « ça apparaîtra aussi sur les armes exotiques ? ») ----------
    pe = ctx.new_page(); pe.on("pageerror", lambda e: erreurs.append(str(e)))
    pe.goto(URL + "?inventaire=1&faconnees=1&exotique=1"); pe.wait_for_function("window.__pret===true"); pe.wait_for_timeout(300)
    pe.get_by_role("tab", name="Inventaire").click(); pe.wait_for_selector("[data-arme-possedee]", timeout=8000); pe.wait_for_timeout(200)  # ⚠️ CHANGÉ (12/12/2026, A4) : chargement AUTO de l'inventaire (plus de clic sur « Charger mon inventaire »), attente courte de la liste
    fe = pe.evaluate("Object.fromEntries([...document.querySelectorAll('[data-arme-possedee]')].map(e => [e.dataset.armePossedee, e.dataset.faconnee]))")
    ok("EXOTIQUE FAÇONNÉE : l'exotique façonnée (w6) est reconnue comme les autres armes façonnées (la rareté ne compte pas) ; l'autre exotique de l'essai (w3, lance-roquettes NON façonné) ne l'est PAS : être exotique ne suffit pas, c'est le perk « Arme façonnée » qui décide", fe == {"w1": "", "w2": "", "w3": "", "w4": "1", "w5": "1", "w6": "1"}, fe)
    geo = pe.evaluate("""(() => { const c = document.querySelector('[data-arme-possedee="w6"]'); const img = c.querySelector('img').getBoundingClientRect(); const b = c.querySelector('[data-badge-faconnee]'); const r = b.getBoundingClientRect(); return { present: !!b, nom: b.getAttribute('aria-label'), dx: r.left - img.left, dy: img.bottom - r.bottom, dedans: r.left >= img.left - 0.5 && r.bottom <= img.bottom + 0.5, bordure: getComputedStyle(c).borderTopColor, fill: getComputedStyle(b.querySelector('svg path')).fill }; })()""")
    ok("sur la carte de l'exotique façonnée : la MÊME icône, au MÊME endroit (en bas à gauche, à l'intérieur de la vignette), de la MÊME teinte, avec le MÊME nom accessible ; la carte garde son contour doré d'exotique", geo["present"] and geo["nom"] == "Arme façonnée" and geo["dedans"] and geo["dx"] <= 4 and geo["dy"] <= 4 and geo["fill"] == "rgb(228, 159, 135)" and geo["bordure"] == "rgb(206, 174, 51)", geo)
    ok("l'exotique NON façonnée (w3) n'a pas l'icône (une seule exotique sur deux la porte)", pe.locator('[data-arme-possedee="w3"] [data-badge-faconnee]').count() == 0 and pe.locator('[data-arme-possedee="w6"] [data-badge-faconnee]').count() == 1)
    pane = pe.get_by_role("tabpanel", name="Inventaire")
    ouvrir_plus(pane); pane.locator('[data-ligne-filtre="faconnee"] [data-option="faconnees"]').click(); pe.wait_for_timeout(120)
    pe.keyboard.press("Escape"); pe.wait_for_timeout(80)   # ⚠️ C2-4a : referme « Plus de filtres » (le panneau ouvert intercepte les clics)
    ok("« Plus de filtres › Façonnée : Façonnées » inclut l'exotique façonnée (w4, w5 et w6)", pe.evaluate("[...document.querySelectorAll('[data-arme-possedee]')].map(e => e.dataset.armePossedee).sort().join()") == "w4,w5,w6")
    pe.locator('[data-arme-possedee="w6"]').click(); pe.wait_for_selector("[role=dialog]"); pe.wait_for_timeout(200)
    ok("la fenêtre de l'exotique façonnée a, comme une légendaire, l'icône à gauche du nom et pas d'encadré explicatif", pe.locator("[role=dialog] [data-icone-titre-faconnee]").count() == 1 and pe.locator("[role=dialog] [data-note-faconnee]").count() == 0)
    pe.close()
    # ---------- 8 octies. arme façonnée SANS IMAGE : la place de la vignette est réservée (v0.4.10, composant partagé) ----------
    ps = ctx.new_page(); ps.on("pageerror", lambda e: erreurs.append(str(e)))
    ps.goto(URL + "?inventaire=1&faconnees=1&sansimage=1"); ps.wait_for_function("window.__pret===true"); ps.wait_for_timeout(300)
    ps.get_by_role("tab", name="Inventaire").click(); ps.wait_for_selector("[data-arme-possedee]", timeout=8000); ps.wait_for_timeout(200)  # ⚠️ CHANGÉ (12/12/2026, A4) : chargement AUTO de l'inventaire (plus de clic sur « Charger mon inventaire »), attente courte de la liste
    gs = ps.evaluate("""(() => { const c = document.querySelector('[data-arme-possedee="w7"]'); const b = c.querySelector('[data-badge-faconnee]'); const v = b ? b.parentElement.getBoundingClientRect() : null; return { carteImg: c.querySelectorAll('img').length, badge: !!b, l: v && v.width, h: v && v.height }; })()""")
    ok("ARME FAÇONNÉE SANS IMAGE (liste de la Forge) : la place de la vignette (44 × 44) est réservée et l'icône s'y pose quand même, sans image à côté", gs["badge"] and gs["l"] == 44 and gs["h"] == 44 and gs["carteImg"] == 0, gs)
    ps.close()
    # ---------- 8 nonies. ARME FAÇONNÉE À POOL (v0.4.11, capture de la Mesure corrective : « certaines apparaissent grisées, on ne voit pas les perks possibles ») ----------
    pp = ctx.new_page(); pp.on("pageerror", lambda e: erreurs.append(str(e)))
    pp.goto(URL + "?inventaire=1&faconnees=1&pool=1"); pp.wait_for_function("window.__pret===true"); pp.wait_for_timeout(300)
    pp.get_by_role("tab", name="Inventaire").click(); pp.wait_for_selector("[data-arme-possedee]", timeout=8000); pp.wait_for_timeout(200)  # ⚠️ CHANGÉ (12/12/2026, A4) : chargement AUTO de l'inventaire (plus de clic sur « Charger mon inventaire »), attente courte de la liste
    pp.locator('[data-arme-possedee="w8"]').click(); pp.wait_for_selector("[role=dialog]"); pp.wait_for_timeout(250)
    colonne = lambda i: pp.evaluate("(i) => [...document.querySelectorAll('[role=dialog] [data-colonne=\"'+i+'\"] [data-perk]')].map(e => [Number(e.dataset.perk), e.dataset.reel === '1', e.dataset.niveau])", i)
    ok("ARME FAÇONNÉE À POOL : les perks POSSIBLES apparaissent (canons 7211-7213, chargeurs 7221-7223, traits 1 : 7231, 7234, 7235, traits 2 : 7241-7243) au lieu d'UN seul perk par colonne", [h for h, _, _ in colonne(1)] == [7211, 7212, 7213] and [h for h, _, _ in colonne(2)] == [7221, 7222, 7223] and [h for h, _, _ in colonne(3)] == [7231, 7234, 7235] and [h for h, _, _ in colonne(4)][:3] == [7241, 7242, 7243], [colonne(i) for i in (1, 2, 3, 4)])
    ok("les perks RÉELLEMENT ÉQUIPÉS sont cochés dans leur colonne (le canon 7212, le chargeur 7222, le trait 7231) et ce sont les SEULS cochés : le perk par défaut de la liste (Rainurage polygonal, Chargeur tactique) n'est plus pris pour l'équipé ; il est grisé (« possible »)", [h for h, r, _ in colonne(1) if r] == [7212] and [h for h, r, _ in colonne(2) if r] == [7222] and [h for h, r, _ in colonne(3) if r] == [7231] and dict((h, n) for h, _, n in colonne(1))[7211] == "possible" and dict((h, n) for h, _, n in colonne(1))[7212] == "reel", colonne(1))
    ok("un perk équipé que le Manifest ne liste dans AUCUNE source (7249, « Perk équipé hors pool ») apparaît quand même, coché, à la fin de sa colonne ; il n'y a pas de doublon", colonne(4)[-1] == [7249, True, "reel"] and len(colonne(4)) == len({h for h, _, _ in colonne(4)}) == 4, colonne(4))
    ok("l'icône des armes façonnées est À GAUCHE du nom aussi pour cette arme, et la fenêtre garde la légende des quatre niveaux (seul l'encadré explicatif a été retiré)", pp.locator("[role=dialog] [data-icone-titre-faconnee]").count() == 1 and pp.locator("[role=dialog] [data-legende-niveaux]").count() == 1 and pp.locator("[role=dialog] [data-note-faconnee]").count() == 0)
    pp.close()
    # ---------- 9. effacer tout, filtre « simulées », console ----------
    # ⚠️ CHANGÉ (24/12/2026, C2-4a) : le filtre « simulées » passe par « Plus de filtres › Simulation » ; le bouton d'effacement est dans la barre de résultat.
    pan9 = pg.get_by_role("tabpanel", name="Inventaire")
    ouvrir_plus(pan9); pan9.locator('[data-ligne-filtre="simulation"] [data-option="simulees"]').click(); pg.wait_for_timeout(120)
    ok("le bouton « ✕ Effacer toutes les simulations (1) » est dans la barre de résultat quand une arme est simulée (ici le Fusil d'essai), et « Simulation : Seulement les simulées » ne garde qu'elle", pg.locator("[data-effacer-simulations]").inner_text().endswith("(1)") and pg.locator("[data-arme-possedee]").count() == 1 and carte(pg, "w2").count() == 1, [pg.locator("[data-effacer-simulations]").all_inner_texts(), pg.locator("[data-arme-possedee]").count()])
    ouvrir_plus(pan9); pan9.locator('[data-ligne-filtre="simulation"] [data-option="toutes"]').click(); pg.wait_for_timeout(100)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(80)   # ⚠️ C2-4a : referme « Plus de filtres » (le panneau ouvert intercepte les clics)
    pg.locator("[data-effacer-simulations]").click(); pg.wait_for_timeout(100)
    ok("« Effacer toutes les simulations » les efface toutes (badge disparu, stockage vide) ; aucune erreur dans la console du navigateur pendant tout le scénario", carte(pg, "w2").get_attribute("data-simulee") == "" and json.loads(stock(pg))["armes"] == {} and len(erreurs) == 0, erreurs[:3])
    # ---------- 10. l'explorateur des armes (C2-4a) : les contrôles nouveaux ----------
    px = ctx.new_page(); px.on("pageerror", lambda e: erreurs.append(str(e)))
    px.goto(URL + "?inventaire=1&faconnees=1"); px.wait_for_function("window.__pret===true"); px.wait_for_timeout(300)
    px.get_by_role("tab", name="Inventaire").click(); px.wait_for_selector("[data-arme-possedee]", timeout=8000); px.wait_for_timeout(250)
    pan = px.get_by_role("tabpanel", name="Inventaire")
    champ = pan.get_by_label("Rechercher une arme")
    etiquettes = lambda: pan.locator("[data-etiquette]")
    nb = lambda: px.locator("[data-arme-possedee]").count()
    def reset():   # ⚠️ C2-4a : « ✕ Tout effacer » entre chaque contrôle (un fill ne vide que la saisie, pas les étiquettes)
        px.keyboard.press("Escape"); px.wait_for_timeout(60)
        pan.locator("[data-tout-effacer]").first.click(); px.wait_for_timeout(120)
    ok("10.1 une seule zone de recherche ; aucun <select> ni case à cocher dans Inventaire › Armes (la grande case « façonnées » a disparu)", pan.locator("[data-champ-recherche]").count() == 1 and pan.locator("select").count() == 0 and pan.locator('input[type="checkbox"]').count() == 0, [pan.locator("[data-champ-recherche]").count(), pan.locator("select").count(), pan.locator('input[type="checkbox"]').count()])

    champ.fill("perk:Frénésie "); px.wait_for_timeout(120)   # espace finale : l'étiquette se pose
    ok("10.2 « perk:Frénésie » posé en étiquette", etiquettes().count() == 1 and "perk : Frénésie" in etiquettes().first.inner_text(), etiquettes().all_inner_texts())
    pan.locator('[data-etiquette] button').click(); px.wait_for_timeout(120)
    ok("10.2 …puis retiré par « × » (champ vide, plus d'étiquette)", etiquettes().count() == 0 and champ.input_value() == "", [etiquettes().count(), champ.input_value()])

    champ.fill("élément:Solaire"); px.wait_for_timeout(120)
    px.keyboard.press("Escape"); px.wait_for_timeout(80)   # referme les suggestions (le dropdown recouvre la rangée de filtres)
    menu_el = pan.locator('[data-menu-choix="armes-element"] > button')
    ok("10.3 « élément: Solaire » tapé allume le menu Élément (« Élément : Solaire », actif)", "Solaire" in menu_el.inner_text() and "fa-eq--actif" in (menu_el.get_attribute("class") or ""), [menu_el.inner_text(), menu_el.get_attribute("class")])
    menu_el.click(); pan.locator('[data-menu-choix="armes-element"] [data-option="Cryo-électrique"]').click(); px.wait_for_timeout(120)
    ok("10.3 choisir « Arc » dans le menu ajoute l'étiquette « élément : Cryo-électrique »", etiquettes().count() == 2 and any("Cryo-électrique" in t for t in etiquettes().all_inner_texts()), etiquettes().all_inner_texts())
    reset()

    champ.fill("élément:Solaire "); px.wait_for_timeout(100); n_sol = nb()
    reset()
    champ.fill("élément:Abyssal "); px.wait_for_timeout(100); n_aby = nb()
    reset()
    champ.fill("élément:Solaire élément:Abyssal "); px.wait_for_timeout(100)
    ok("10.4 deux éléments donnent les armes de l'un OU de l'autre (4 solaire + 1 abyssal = 5)", n_sol == 4 and n_aby == 1 and nb() == n_sol + n_aby, [n_sol, n_aby, nb()])
    reset()

    champ.fill("fusil"); px.wait_for_timeout(80); px.keyboard.press("Escape"); px.wait_for_timeout(60)
    pan.locator('[data-menu-choix="armes-element"] > button').click(); pan.locator('[data-menu-choix="armes-element"] [data-option="Solaire"]').click(); px.wait_for_timeout(80)
    px.keyboard.press("Escape"); px.wait_for_timeout(60)   # referme le menu (choix multiple : il reste ouvert)
    ouvrir_plus(pan); pan.locator('[data-ligne-filtre="faconnee"] [data-option="faconnees"]').click(); px.wait_for_timeout(120)
    avant = nb()
    px.keyboard.press("Escape"); px.wait_for_timeout(80)   # referme « Plus de filtres » (le panneau ouvert intercepte les clics)
    pan.locator("[data-tout-effacer]").first.click(); px.wait_for_timeout(150)
    ok("10.5 « ✕ Tout effacer » vide la recherche et les filtres, sans changer Où ni Quoi", champ.input_value() == "" and etiquettes().count() == 0 and nb() == 5 and 0 < avant < 5 and "fa-eq--actif" not in (pan.locator('[data-menu-choix="armes-element"] > button').get_attribute("class") or "") and "(" not in pan.get_by_role("button", name="Plus de filtres").inner_text() and px.get_by_role("tab", name="Inventaire").get_attribute("aria-selected") == "true" and px.get_by_role("tab", name="Armes").get_attribute("aria-selected") == "true", [champ.input_value(), etiquettes().count(), nb(), avant])

    ouvrir_plus(pan); pan.locator('[data-ligne-filtre="faconnee"] [data-option="faconnees"]').click()
    pan.locator('[data-ligne-filtre="lieu"] [data-option="coffre"]').click(); px.wait_for_timeout(120)
    ok("10.6 « Plus de filtres (N) » compte les lignes actives", "(2)" in pan.get_by_role("button", name="Plus de filtres").inner_text(), pan.get_by_role("button", name="Plus de filtres").inner_text())
    reset()

    ouvrir_plus(pan); pan.locator('[data-ligne-filtre="doublons"] [data-option="doublons"]').click(); px.wait_for_timeout(120)
    ok("10.7 « Seulement les doublons » ne garde que les armes en au moins deux exemplaires (w2, w4, w5 : hash 5001 ×3)", sorted(px.evaluate("[...document.querySelectorAll('[data-arme-possedee]')].map(e => e.dataset.armePossedee)")) == ["w2", "w4", "w5"], px.evaluate("[...document.querySelectorAll('[data-arme-possedee]')].map(e => e.dataset.armePossedee)"))
    reset()

    champ.fill("perk:Frénésie perk:Recharge perk:Demolition perk:Orbe perk:Y "); px.wait_for_timeout(120)
    ok("10.8 une 5ᵉ étiquette perk: n'est pas ajoutée : « 4 perks au plus. » s'affiche, 4 étiquettes restent", etiquettes().count() == 4 and "4 perks au plus." in pan.locator('[role="status"]').all_inner_texts(), [etiquettes().count(), pan.locator('[role="status"]').all_inner_texts()])
    reset()

    champ.fill('perk:"Canon X"'); px.wait_for_timeout(150)
    ok("10.9 la ligne data-perks-trouves apparaît avec perk: (w1 porte « Canon X » en cyan)", px.locator("[data-perks-trouves]").count() >= 1 and "Canon X" in px.locator('[data-arme-possedee="w1"] [data-perks-trouves]').inner_text(), [px.locator("[data-perks-trouves]").count(), px.locator('[data-arme-possedee="w1"] [data-perks-trouves]').inner_text()])
    reset()
    ok("10.9 …et disparaît sans étiquette perk:", px.locator("[data-perks-trouves]").count() == 0 and etiquettes().count() == 0)

    barre = pan.locator("[data-barre-resultat]")
    ok("10.10 la barre « N armes · sur T dans l'inventaire » est juste au pluriel", barre.inner_text().strip() == "5 armes sur 5 dans l'inventaire" and barre.get_attribute("data-nb-armes-possedees") == "5", barre.inner_text())
    champ.fill("paliers"); px.wait_for_timeout(120)
    ok("10.10 …« 1 arme sur 5 dans l'inventaire » au singulier", barre.inner_text().strip() == "1 arme sur 5 dans l'inventaire" and barre.get_attribute("data-nb-armes-possedees") == "1", barre.inner_text())
    reset()
    champ.fill("zzz-rien"); px.wait_for_timeout(120)
    ok("10.10 …« Aucune arme sur 5 dans l'inventaire » + « Aucun objet ne correspond. » + second « ✕ Tout effacer » à 0", barre.inner_text().strip() == "Aucune arme sur 5 dans l'inventaire" and "Aucun objet ne correspond." in pan.inner_text() and pan.locator("[data-tout-effacer-aucun-resultat]").count() == 1, barre.inner_text())
    pan.locator("[data-tout-effacer-aucun-resultat]").click(); px.wait_for_timeout(120)
    ok("10.10 …le second « ✕ Tout effacer » remet la liste complète", nb() == 5 and champ.input_value() == "", [nb(), champ.input_value()])

    px.locator("[data-demander-simulations]").click(); px.wait_for_timeout(200)
    ok("10.11 la demande « Voir les simulations » active « Simulation : Seulement les simulées » (ici aucune : 0 résultat)", "(1)" in pan.get_by_role("button", name="Plus de filtres").inner_text() and nb() == 0 and barre.inner_text().strip() == "Aucune arme sur 5 dans l'inventaire", [pan.get_by_role("button", name="Plus de filtres").inner_text(), nb(), barre.inner_text()])
    reset()

    # ⚠️ AJOUT (24/12/2026, C2-4a, relecture Claude PR #147) - le panneau « Plus de filtres » s'ouvre SOUS la rangée, pleine largeur, sans la casser.
    rangee = pan.locator("[data-rangée-filtres]")
    bouton_type = pan.locator('[data-menu-choix="armes-type"] > button')
    bouton_effacer = pan.locator("[data-tout-effacer]").first
    bouton_effacer.wait_for(state="visible", timeout=5000); bouton_type.wait_for(state="visible", timeout=5000)
    top_avant = bouton_effacer.bounding_box()["y"]; bb_type = bouton_type.bounding_box(); top_type = bb_type["y"]
    ouvrir_plus(pan); px.wait_for_timeout(200)
    panneau = pan.locator(".fa-plus-de-filtres__panneau").first
    bb_panneau = panneau.bounding_box(); bb_rangee = rangee.bounding_box(); bb_barre = pan.locator("[data-barre-resultat]").bounding_box()
    top_apres = bouton_effacer.bounding_box()["y"]
    # ⚠️ CHANGÉ (24/12/2026, relecture PR #147 v3) : le panneau est DANS le flux (rangée = bouton + panneau) : « sous la rangée » se mesure au bas du bouton « Type d'arme », et la barre de résultat doit être POUSSÉE (top >= bas du panneau), pas recouverte.
    ok("10.13 « Plus de filtres » ouvert : « ✕ Tout effacer » ne bouge pas (même top que « Type d'arme », ± 2 px, avant/après), le panneau est sous les boutons, pleine largeur, et la barre de résultat est poussée sous le panneau", abs(top_avant - top_type) <= 2 and abs(top_apres - top_type) <= 2 and bb_panneau["y"] > bb_type["y"] + bb_type["height"] - 1 and bb_panneau["width"] >= bb_rangee["width"] - 2 and bb_barre["y"] >= bb_panneau["y"] + bb_panneau["height"] - 1, [top_avant, top_type, top_apres, bb_panneau, bb_rangee, bb_barre])
    # les lignes du panneau : libellé à gauche (colonne fixe), puces à droite
    ligne_lieu = pan.locator('[data-ligne-filtre="lieu"]')
    geom_lieu = ligne_lieu.evaluate("l => { const lib = l.querySelector('.fa-plus-de-filtres__libelle').getBoundingClientRect(); const opts = l.querySelector('.fa-menu-choix__options').getBoundingClientRect(); const puce = l.querySelector('.fa-menu-choix__options [data-option]').getBoundingClientRect(); return { gauche: opts.left >= lib.right - 1, centreLib: lib.top + lib.height / 2, centrePuce: puce.top + puce.height / 2 }; }")
    ok("10.13 …les lignes du panneau ont leur libellé À GAUCHE des puces, aligné en baseline sur la première puce (écart de centres ≤ 4 px), y compris « Où se trouve l'objet »", geom_lieu["gauche"] and abs(geom_lieu["centreLib"] - geom_lieu["centrePuce"]) <= 4, geom_lieu)
    reset()

    # ⚠️ AJOUT (24/12/2026, C2-4a, relecture Claude PR #147) - nom affiché avec majuscule/accent même tapé en minuscules.
    champ.fill('perk:"canon x" '); px.wait_for_timeout(150)   # guillemets : « canon x » contient une espace
    ligne_w1 = px.locator('[data-arme-possedee="w1"] [data-perks-trouves]').inner_text().strip()
    ok("10.14 « perk:canon x » tapé en minuscules : la ligne data-perks-trouves affiche « Canon X » (nom de l'exemplaire, jamais la clé)", ligne_w1 == "Canon X", ligne_w1)
    reset()
    px.close()

    ctx380 = b.new_context(viewport={"width": 380, "height": 800})
    q380 = ctx380.new_page(); q380.on("pageerror", lambda e: erreurs.append(str(e)))
    q380.goto(URL + "?inventaire=1&faconnees=1"); q380.wait_for_function("window.__pret===true"); q380.wait_for_timeout(300)
    q380.get_by_role("tab", name="Inventaire").click(); q380.wait_for_selector("[data-arme-possedee]", timeout=8000); q380.wait_for_timeout(250)
    pan380 = q380.get_by_role("tabpanel", name="Inventaire")
    rangee = pan380.locator("[data-rangée-filtres]")
    y1 = pan380.locator('[data-menu-choix="armes-type"] > button').bounding_box()["y"]
    y2 = pan380.locator("[data-tout-effacer]").bounding_box()["y"]
    ok("10.12 à 380 px : rien ne déborde (scrollWidth <= innerWidth) et la rangée de filtres passe à la ligne", q380.evaluate("document.documentElement.scrollWidth <= window.innerWidth") and rangee.bounding_box()["width"] <= 380 and y2 > y1, [q380.evaluate("document.documentElement.scrollWidth"), 380, rangee.bounding_box(), y1, y2])
    pan380.get_by_role("button", name="Plus de filtres").click(); q380.wait_for_timeout(200)
    lignes380 = pan380.evaluate("[...document.querySelectorAll('.fa-plus-de-filtres__ligne')].map(l => { const lib = l.querySelector('.fa-plus-de-filtres__libelle').getBoundingClientRect(); const opts = l.querySelector('.fa-menu-choix__options').getBoundingClientRect(); return { dessus: opts.top >= lib.bottom - 1, libW: lib.width, optsW: opts.width }; })")
    ok("10.12 …à 380 px, panneau ouvert : le libellé est AU-DESSUS des puces pour TOUTES les lignes, de la même façon, sans débordement", len(lignes380) == 6 and all(l["dessus"] for l in lignes380) and all(l["libW"] <= 380 and l["optsW"] <= 380 for l in lignes380), lignes380)
    # ⚠️ AJOUT (24/12/2026, relecture PR #147 v3) : à 380 px aussi, le panneau pousse la barre de résultat (pas de recouvrement).
    # ⚠️ CHANGÉ (25/12/2026, C2-4b) : scopé au panneau Inventaire — la Collection a aussi un explorateur (caché) avec sa propre barre.
    geo380 = pan380.evaluate("pan => { const barre = pan.querySelector('[data-barre-resultat]'); barre.scrollIntoView({ block: 'center' }); const p = pan.querySelector('.fa-plus-de-filtres__panneau').getBoundingClientRect(); const b = barre.getBoundingClientRect(); const el = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return { poussee: b.top >= p.bottom - 1, elementAuCentre: el ? (barre.contains(el) ? 'barre' : (el.className || el.tagName)) : null }; }")
    ok("10.12 …à 380 px, panneau ouvert : la barre de résultat est sous le panneau et reçoit le clic (elementFromPoint = la barre, pas une puce)", geo380["poussee"] and geo380["elementAuCentre"] == "barre", geo380)
    q380.close(); ctx380.close()

    # ---------- 11. BUG-INDEX-PERKS-PARTAGE (25/12/2026, C2-4 bis) : le symptôme, sur une page neuve ----------
    # ⚠️ ROUGE sans le correctif : l'Inventaire construit l'index en premier (armes possédées seules), la Collection hérite du cache incomplet.
    px2 = ctx.new_page()
    px2.goto(URL + "?inventaire=1&faconnees=1"); px2.wait_for_function("window.__pret===true"); px2.wait_for_timeout(300)
    px2.get_by_role("tab", name="Inventaire").click(); px2.wait_for_selector("[data-arme-possedee]", timeout=8000); px2.wait_for_timeout(250)
    panI = px2.get_by_role("tabpanel", name="Inventaire")
    champI = panI.get_by_label("Rechercher une arme", exact=True)
    champI.type('perk:canon x ', delay=40); px2.wait_for_timeout(600)   # ⚠️ saisie progressive : « ca » déclenche la construction de l'index côté Inventaire (armes possédées seules)
    px2.get_by_role("tab", name="Collection").click(); px2.wait_for_selector("[data-arme]", timeout=8000); px2.wait_for_timeout(250)
    col = px2.get_by_role("tabpanel", name="Collection")
    champC = col.get_by_label("Rechercher une arme", exact=True)
    champC.type('perk:"trait 1a" ', delay=40); px2.wait_for_timeout(800)   # étiquette perk: dans le champ commun
    ok("11.1 BUG-INDEX-PERKS-PARTAGE : après l'index de l'Inventaire, la Collection trouve « Fusil à traits améliorés » (5009, absente de l'inventaire) par sa perk « Trait 1a »", col.locator('[data-arme="5009"]').count() == 1, [e.get_attribute("data-arme") for e in col.locator("[data-arme]").all()])
    px2.close()

    # ---------- 12. ⚠️ AJOUT (28/12/2026, BUG-PERKS-FACONNEES-INVENTAIRE, C2-4 ter) : les armes FAÇONNÉES ne sont plus oubliées d'une recherche par perk ----------
    # ROUGE sans le correctif : l'index des perks possibles ne démarrait que via les suggestions de `perk:` (ExplorateurForge), jamais pour un mot libre rempli d'un coup ni pour une étiquette arrivée toute faite (lien « Voir dans la Forge »).
    # Arme utilisée : « Mesure corrective d'essai » (w8, hash 5020, façonnée) : son canon TIRÉ est 7212 « Frein tête-de-flèche ». Perk choisie : « Rainurage polygonal » (7211) — possible (liste directe du canon) et NON tirée, donc présente dans l'index. « Canon lisse » (7213) n'est que dans le POOL (jeu 8211) : l'index (`indexPerksArmes.ts`, intouché) ne retient que la première source non vide de chaque prise, le pool n'en fait pas partie.
    def ouvrir_faconnees(suite=""):
        q = ctx.new_page(); q.on("pageerror", lambda e: erreurs.append(str(e)))
        q.goto(URL + "?inventaire=1&faconnees=1&pool=1" + suite); q.wait_for_function("window.__pret===true"); q.wait_for_timeout(300)
        q.get_by_role("tab", name="Inventaire").click(); q.wait_for_selector("[data-arme-possedee]", timeout=8000); q.wait_for_timeout(250)
        return q, q.get_by_role("tabpanel", name="Inventaire")
    def reset12(q, pan):
        q.keyboard.press("Escape"); q.wait_for_timeout(60)
        pan.locator("[data-tout-effacer]").first.click(); q.wait_for_timeout(120)
    def attendre_index(q):   # au plus 3 s que l'index soit construit (la ligne de progression disparaît)
        q.wait_for_timeout(300)
        q.wait_for_selector("[data-progression-index-perks]", state="detached", timeout=3000)
        q.wait_for_timeout(250)

    q, pan = ouvrir_faconnees()
    champ = pan.get_by_label("Rechercher une arme")
    reset12(q, pan)
    champ.fill("rainurage polygonal"); attendre_index(q)   # mot libre rempli d'un coup, SANS passer par les suggestions
    ok("12.1 C2-4 ter : mot libre « rainurage polygonal » rempli d'un coup (fill, sans suggestion) → la carte w8 (façonnée, perk possible non tirée) est dans les résultats", q.locator('[data-arme-possedee="w8"]').count() == 1, [e.get_attribute("data-arme-possedee") for e in q.locator("[data-arme-possedee]").all()])
    reset12(q, pan)
    champ.fill('perk:"Rainurage polygonal" '); attendre_index(q)   # étiquette perk: remplie d'un coup (espace finale la pose)
    ok("12.2 C2-4 ter : étiquette `perk:\"Rainurage polygonal\"` remplie d'un coup → w8 est dans les résultats", q.locator('[data-arme-possedee="w8"]').count() == 1, [e.get_attribute("data-arme-possedee") for e in q.locator("[data-arme-possedee]").all()])
    # 12.4 non-régression : le mode « Perks » est resté « Tirées sur l'exemplaire » ; seules les façonnées figurent (w8 porte la perk en possible)
    ouvrir_plus(pan); q.wait_for_timeout(150)
    sel_perks = pan.locator('[data-ligne-filtre="perks"] [data-option="tirees"]').get_attribute("aria-selected")
    ok("12.4 C2-4 ter : le réglage « Perks » est resté sur « Tirées sur l'exemplaire » (aria-selected) ; dans les résultats de 12.2, seules des armes FAÇONNÉES figurent (w8 a « Rainurage polygonal » en possible, aucune non façonnée ne l'a tiré)", sel_perks == "true" and all(e.get_attribute("data-faconnee") == "1" for e in q.locator('[data-arme-possedee]').all()), [sel_perks, [e.get_attribute("data-arme-possedee") for e in q.locator("[data-arme-possedee]").all()]])
    q.close()

    # 12.3 : étiquette arrivée toute faite (lien « Voir dans la Forge »), sans aucune frappe — attendre l'étiquette posée, pas une carte (sans le correctif il n'y a AUCUN résultat)
    q3 = ctx.new_page(); q3.on("pageerror", lambda e: erreurs.append(str(e)))
    q3.goto(URL + "?inventaire=1&faconnees=1&pool=1&demande=" + quote('perk:"Rainurage polygonal" ')); q3.wait_for_function("window.__pret===true"); q3.wait_for_timeout(400)
    pan3 = q3.get_by_role("tabpanel", name="Inventaire")
    pan3.locator("[data-etiquette]").first.wait_for(state="visible", timeout=8000); q3.wait_for_timeout(250)
    attendre_index(q3)
    ok("12.3 C2-4 ter : étiquette `perk:\"Rainurage polygonal\"` arrivée par une DEMANDE « Voir dans la Forge » (?demande=, sans aucune saisie : étiquette posée d'emblée) → w8 est dans les résultats", any("Rainurage polygonal" in t for t in pan3.locator("[data-etiquette]").all_inner_texts()) and q3.locator('[data-arme-possedee="w8"]').count() == 1, [pan3.locator("[data-etiquette]").all_inner_texts(), [e.get_attribute("data-arme-possedee") for e in q3.locator("[data-arme-possedee]").all()]])
    q3.close()

    # ---------- 13. ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-11) : étiquette ACCENTUÉE après une suggestion ; message pendant la frappe d'un critère ----------
    def ouvrir_ref():
        q = ctx.new_page(); q.on("pageerror", lambda e: erreurs.append(str(e)))
        q.goto(URL + "?inventaire=1&reference=1"); q.wait_for_function("window.__pret===true"); q.wait_for_timeout(300)
        q.get_by_role("tab", name="Inventaire").click(); q.wait_for_selector("[data-arme-possedee]", timeout=8000); q.wait_for_timeout(250)
        return q, q.get_by_role("tabpanel", name="Inventaire")
    def attendre_index2(q):
        q.wait_for_timeout(300)
        q.wait_for_selector("[data-progression-index-perks]", state="detached", timeout=5000)
        q.wait_for_timeout(250)

    # 11.4 : « perk:Fr » tapé, SANS choisir de suggestion
    q, pan = ouvrir_ref()
    champ = pan.get_by_label("Rechercher une arme")
    champ.type("perk:Fr", delay=50); attendre_index2(q)
    ok("11.4 C2-11 : « perk:Fr » en cours de frappe (0 résultat, suggestions présentes) → [data-critere-en-cours] avec le texte EXACT « Terminez le critère : choisissez une suggestion, ou tapez une espace. », et « Aucun objet ne correspond. » ABSENT",
       pan.locator("[data-critere-en-cours]").count() == 1 and pan.locator("[data-critere-en-cours]").inner_text() == "Terminez le critère : choisissez une suggestion, ou tapez une espace." and "Aucun objet ne correspond." not in pan.inner_text(),
       pan.locator("[data-critere-en-cours]").inner_text() if pan.locator("[data-critere-en-cours]").count() else pan.inner_text()[-250:])
    champ.fill("perk:zzz"); q.wait_for_timeout(300)
    ok("11.4 …puis « perk:zzz » (aucune suggestion) : « Aucun objet ne correspond. » reste et [data-critere-en-cours] est ABSENT",
       "Aucun objet ne correspond." in pan.inner_text() and pan.locator("[data-critere-en-cours]").count() == 0, pan.inner_text()[-250:])
    q.close()
    # 11.1 : on choisit la suggestion « Frénésie » au clic
    q, pan = ouvrir_ref()
    champ = pan.get_by_label("Rechercher une arme")
    champ.type("perk:Fr", delay=50); attendre_index2(q)
    sugg = pan.locator("[data-suggestion]", has_text="Frénésie").first
    sugg.wait_for(state="visible", timeout=5000); sugg.click(); q.wait_for_timeout(250)
    n_sugg = q.locator("[data-arme-possedee]").count()
    ok("11.1 C2-11 : suggestion « Frénésie » choisie au clic → l'étiquette affiche le NOM ACCENTUÉ « perk : Frénésie » (avant : « perk : frenesie »)",
       pan.locator("[data-etiquette]").count() == 1 and "perk : Frénésie" in pan.locator("[data-etiquette]").first.inner_text(), pan.locator("[data-etiquette]").all_inner_texts())
    pan.locator("[data-tout-effacer]").first.click(); q.wait_for_timeout(150)
    champ.fill("perk:Frénésie "); q.wait_for_timeout(250)
    n_manuel = q.locator("[data-arme-possedee]").count()
    ok("11.1 …et le nombre de résultats est IDENTIQUE à l'étiquette tapée à la main en entier (perk:Frénésie) — le filtrage ne change pas",
       n_sugg == n_manuel and n_sugg > 0, [n_sugg, n_manuel])
    q.close()
    b.close()
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
