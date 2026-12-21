# FR : ⚠️ AJOUT (13/10/2026, v0.4.3) - TEST D'INTERFACE du DÉMARRAGE du Manifest avec le VRAI composant `RechercheManifest` : vérification de la version, mise à jour AUTOMATIQUE d'un Manifest périmé (et seulement dans ce cas), premier lancement, hors ligne, échec puis reprise manuelle, bouton de simulation du mode développement.
# Le réseau, le disque et l'indexation sont remplacés par des doubles (`tests/ui/faux/`) qui réutilisent le vrai code. Depuis la racine du projet : python3 tests/ui/manifest-demarrage.py   (construit les pages lui-même)
import glob, json, os, re, subprocess, sys
from playwright.sync_api import sync_playwright
racine = os.getcwd()
for args in (["manifest-demarrage"], ["manifest-demarrage", "dev"]):
    if subprocess.run(["node", "tests/ui/build.mjs", *args], capture_output=True).returncode != 0: print("❌ construction de la page impossible", args); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:360]) if (detail and not cond) else "")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch(); erreurs = []
    def ouvrir(scenario, dev=False):
        pg = b.new_page(viewport={"width": 1100, "height": 800})
        pg.on("pageerror", lambda e: erreurs.append(str(e))); pg.on("console", lambda m: erreurs.append(m.text) if m.type == "error" else None)
        # FR : le scénario ne doit dépendre d'AUCUN réseau externe (images et appel GitHub compris). / EN: the scenario must not depend on any external network (images and GitHub call included).
        pg.route("https://**/*", lambda route: route.fulfill(status=204, body=""))
        pg.add_init_script("window.__manifest = Object.assign({appels: [], simulations: [], delai: 300}, " + json.dumps(scenario) + ")")
        pg.goto("file://" + racine + "/tests/ui/_sortie/manifest-demarrage" + ("-dev" if dev else "") + ".html"); pg.wait_for_function("window.__pret===true")
        return pg
    # ⚠️ CHANGÉ (12/12/2026, ergonomie lot A, A0bis) : plus de h3 depuis 1fdcb25 (22/11/2026, encarts à équerres) — le statut « chargé / non chargé » est le dernier <span> de [data-actions-bloc].
    titre = lambda pg: pg.locator("[data-actions-bloc] > span:last-child").first.inner_text()
    message = lambda pg: pg.locator("[data-maj-auto-manifest]")
    appels = lambda pg: pg.evaluate("window.__manifest.appels")
    champ = lambda pg: pg.locator('input[type="text"]')
    corps = lambda pg: pg.locator("body").inner_text()
    durees = lambda pg: pg.evaluate("Object.keys(window.__manifest.durees || {})")
    bouton = lambda pg: pg.get_by_role("button", name=re.compile("Charger les données du jeu \\(|Vérification des données"))   # ⚠️ CHANGÉ (16/12/2026, lot B, B11-reste, décision d'Ory) : « Charger le Manifest » → « Charger les données du jeu (FR + EN) » ; la parenthèse évite de confondre avec le bouton « Charger les données du jeu » de la barre « Prêt » (sans parenthèse). / EN: renamed button; parenthesis disambiguates from the Ready bar button.   # ⚠️ CHANGÉ (15/12/2026, lot B, B2.2) : nouveau texte d’étape en français simple. / EN: new plain French step text.)
    # FR : ⚠️ AJOUT (21/12/2026, revue PR #127) - distingue le nouveau bouton EN seul de l'ancien FR+EN et permet de cliquer l'un ou l'autre pendant la preuve rouge. / EN: ⚠️ ADDED - distinguishes the new EN-only button from the old FR+EN one and clicks either during the red proof.
    boutonAjoutAnglais = lambda pg: pg.get_by_role("button", name="Ajouter l'anglais à la recherche (environ 100 Mo)", exact=True)
    boutonsManuels = lambda pg: pg.get_by_role("button", name=re.compile("Charger les données du jeu \\(|Ajouter l'anglais à la recherche"))
    attendre_fin = lambda pg: pg.wait_for_function("(() => { const e = document.querySelector('[data-actions-bloc] > span:last-child'); return e && e.innerText.includes('chargé') && !e.innerText.includes('non chargé'); })()", timeout=10000)
    attendre_bilingue = lambda pg: pg.wait_for_function("(() => { const e = document.querySelector('[data-actions-bloc] > span:last-child'); return e && e.innerText.includes('FR + EN'); })()", timeout=10000)
    # ---------- A : français périmé, anglais jamais téléchargé ----------
    pg = ouvrir({"etat": {"fr": "perime", "en": "absent"}}); pg.wait_for_timeout(100)
    ok("pendant la vérification : le bouton affiche « Vérification des données du jeu… » et est grisé", "Vérification des données du jeu" in bouton(pg).inner_text() and bouton(pg).is_disabled(), bouton(pg).inner_text())   # ⚠️ CHANGÉ (15/12/2026, lot B, B2.2) : nouveau texte. / EN: new text.
    pg.wait_for_selector("[data-maj-auto-manifest]", timeout=5000); texte = message(pg).text_content()   # ⚠️ CHANGÉ (16/12/2026, lot B, B7, revue #97) : bandeau en <MessageDefaut> FA-MAN-05 — les langues/taille sont dans le <details> (text_content), le message affiché reste le texte exact.
    # ⚠️ CHANGÉ (15/12/2026, lot B, B7 + demande d'Ory) : l'annonce « en cours » est le message exact FA-MAN-05 (plus de 🔄, plus de mot « Manifest »).
    # ⚠️ CHANGÉ (16/12/2026, revue #97) : le bandeau est un <MessageDefaut> FA-MAN-05 (role=status).
    ok("FRANÇAIS PÉRIMÉ : l'appli ANNONCE la mise à jour automatique (🔄) en nommant le français seul, sans clic de l'utilisateur", "Bungie a publié une mise à jour des données : téléchargement en cours." in texte and "Manifest" not in texte and "français" in texte and "anglais" not in texte and message(pg).locator('[data-code-defaut="FA-MAN-05"][role="status"]').count() == 1, texte)
    attendre_fin(pg); pg.wait_for_function("document.querySelector('[data-maj-auto-manifest]').innerText.includes('✅')"); pg.wait_for_timeout(500)
    ok("seul le français est téléchargé (l'anglais, jamais téléchargé, ne l'est PAS : « uniquement dans ce cas »), il est chargé, et l'annonce passe à « ✅ mis à jour automatiquement »", appels(pg) == ["fr"] and "FR chargé" in titre(pg) and "FR + EN" not in titre(pg) and "✅" in message(pg).inner_text() and pg.evaluate("window.__charges") == 1, [appels(pg), titre(pg)])
    ok("ANGLAIS ABSENT après le FR automatique : le bouton exact « Ajouter l'anglais à la recherche (environ 100 Mo) » est visible et actif", boutonAjoutAnglais(pg).count() == 1 and boutonAjoutAnglais(pg).is_enabled() and boutonsManuels(pg).count() == 1, boutonsManuels(pg).all_inner_texts()); pg.close()
    # ---------- G : les deux langues périmées, mais EN seulement à la recherche ----------
    pg = ouvrir({"etat": {"fr": "perime", "en": "perime"}}); pg.wait_for_selector("[data-maj-auto-manifest]", timeout=5000); t = message(pg).text_content()
    attendre_fin(pg); pg.wait_for_timeout(800)
    ok("FRANÇAIS ET ANGLAIS PÉRIMÉS : au démarrage, l'annonce et le téléchargement ne concernent QUE le français ; l'anglais périmé n'est ni retéléchargé ni ouvert", "français" in t and "anglais" not in t and appels(pg) == ["fr"] and "FR chargé" in titre(pg) and "FR + EN" not in titre(pg), [t, appels(pg), titre(pg)])
    ok("ANGLAIS PÉRIMÉ EN CACHE : après le démarrage, AUCUN bouton manuel « Ajouter l'anglais… » ni ancien bouton FR+EN (la première recherche s'en charge)", boutonsManuels(pg).count() == 0, boutonsManuels(pg).all_inner_texts()); pg.close()
    # ---------- B : tout est à jour, FR seul au démarrage ----------
    pg = ouvrir({"etat": {"fr": "a-jour", "en": "a-jour"}}); attendre_fin(pg); pg.wait_for_timeout(800)
    ok("TOUT À JOUR : chargement automatique du FRANÇAIS SEUL depuis le cache, SANS annonce ni ouverture anglaise au démarrage", appels(pg) == ["fr"] and "FR chargé" in titre(pg) and "FR + EN" not in titre(pg) and message(pg).count() == 0, [appels(pg), titre(pg), message(pg).count()])
    ok("ANGLAIS À JOUR EN CACHE : après le démarrage, AUCUN bouton manuel « Ajouter l'anglais… » ni ancien bouton FR+EN", boutonsManuels(pg).count() == 0, boutonsManuels(pg).all_inner_texts())
    ok("le bouton de simulation du mode développement n'existe PAS dans la version normale (ni dans le logiciel installé)", pg.get_by_role("button", name=re.compile("Manifest périmé")).count() == 0); pg.close()
    # ---------- C : premier lancement, rien en cache ----------
    pg = ouvrir({"etat": {"fr": "absent", "en": "absent"}}); pg.wait_for_timeout(1000)
    ok("PREMIER LANCEMENT (rien en cache) : AUCUN téléchargement tout seul, le bouton « Charger les données du jeu » reste affiché et actif, aucune annonce", appels(pg) == [] and "non chargé" in titre(pg) and bouton(pg).is_enabled() and "Charger les données du jeu" in bouton(pg).inner_text() and message(pg).count() == 0, [appels(pg), titre(pg), bouton(pg).inner_text()])
    bouton(pg).click(); attendre_fin(pg); pg.wait_for_function("window.__manifest.appels.length===2"); attendre_bilingue(pg); pg.wait_for_timeout(300)
    ok("le clic sur le bouton (téléchargement manuel) charge les DEUX langues comme avant, sans annonce de mise à jour automatique", appels(pg) == ["fr", "en"] and "FR + EN chargés" in titre(pg) and message(pg).count() == 0, [appels(pg), titre(pg)]); pg.close()
    # ---------- D : état inconnu ; français à jour et anglais absent ----------
    pg = ouvrir({"etat": None}); pg.wait_for_timeout(1000)
    ok("ÉTAT INCONNU (hors ligne, Bungie indisponible) : rien ne se lance, le bouton manuel reste affiché", appels(pg) == [] and "non chargé" in titre(pg) and "Charger les données du jeu" in bouton(pg).inner_text() and message(pg).count() == 0); pg.close()
    pg = ouvrir({"etat": {"fr": "a-jour", "en": "absent"}, "rechercheBilingue": True}); pg.wait_for_timeout(1200)
    ok("FRANÇAIS À JOUR et ANGLAIS ABSENT : le français SEUL est chargé automatiquement, sans téléchargement anglais", appels(pg) == ["fr"] and "FR chargé" in titre(pg) and "FR + EN" not in titre(pg), [appels(pg), titre(pg)])
    if champ(pg).count() == 1:
        champ(pg).fill("devour"); pg.wait_for_timeout(600)
        ok("ANGLAIS ABSENT à la recherche : ligne FR seule exacte, aucune préparation et aucun téléchargement en douce", "Données du jeu en anglais non chargées — recherche en français uniquement pour l'instant." in corps(pg) and "Préparation de l'anglais…" not in corps(pg) and appels(pg) == ["fr"], [appels(pg), corps(pg)[-500:]])
    else:
        ok("ANGLAIS ABSENT à la recherche : le champ FR est disponible pour contrôler la ligne et l'absence de téléchargement", False, "champ de recherche absent")
    ok("ANGLAIS ABSENT : le bouton exact « Ajouter l'anglais à la recherche (environ 100 Mo) » est visible, sans ancien bouton FR+EN", boutonAjoutAnglais(pg).count() == 1 and boutonAjoutAnglais(pg).is_enabled() and boutonsManuels(pg).count() == 1, boutonsManuels(pg).all_inner_texts())
    frAvantClic = appels(pg).count("fr")
    if boutonsManuels(pg).count() == 1:
        boutonsManuels(pg).first.click(); pg.wait_for_function("window.__manifest.appels.filter((l) => l === 'en').length === 1", timeout=5000); pg.wait_for_function("document.body.innerText.includes('Recherche bilingue active')", timeout=5000); pg.wait_for_timeout(500)
        ok("clic manuel après démarrage FR seul : SEUL l'anglais est ajouté, le français n'est PAS rouvert (compteur d'appels FR inchangé)", appels(pg) == ["fr", "en"] and appels(pg).count("fr") == frAvantClic, [appels(pg), frAvantClic])
        ok("succès du clic manuel : ligne bilingue, recherche saisie relancée avec le mot anglais trouvé et bouton masqué", "Recherche bilingue active — tapez en français ou en anglais, l'affichage reste en français." in corps(pg) and "trouvé via l'anglais" in corps(pg) and "FR + EN chargés" in titre(pg) and boutonsManuels(pg).count() == 0, [appels(pg), corps(pg)[-700:]])
    else:
        ok("clic manuel après démarrage FR seul : SEUL l'anglais devrait être ajouté", False, "bouton absent")
        ok("succès du clic manuel : recherche relancée et bouton masqué", False, "bouton absent")
    pg.close()
    # ---------- E : échec du téléchargement automatique, puis reprise manuelle ----------
    pg = ouvrir({"etat": {"fr": "perime", "en": "a-jour"}, "echec": True}); pg.wait_for_function("document.querySelector('[data-maj-auto-manifest]') && document.querySelector('[data-maj-auto-manifest]').innerText.includes('échoué')", timeout=8000); pg.wait_for_timeout(1200)
    ok("ÉCHEC du téléchargement automatique : le message dit qu'il a échoué et renvoie au bouton, la cause (503) est affichée, et il n'y a UN SEUL essai (aucune boucle de nouvelles tentatives)", "a échoué" in message(pg).inner_text() and "échoué (503)" in pg.locator("text=⚠️ Le téléchargement").first.inner_text() and appels(pg) == ["fr"], [message(pg).inner_text(), appels(pg)])   # ⚠️ CHANGÉ (15/12/2026, lot B, B2.2) : nouveau message d'erreur « Le téléchargement… ». / EN: new error message.
    ok("après l'échec, le bouton manuel est de nouveau actif et le titre dit « non chargé »", bouton(pg).is_enabled() and "non chargé" in titre(pg), [bouton(pg).inner_text(), titre(pg)])
    pg.evaluate("window.__manifest.echec = false"); bouton(pg).click(); attendre_fin(pg); pg.wait_for_function("window.__manifest.appels.length===3"); attendre_bilingue(pg); pg.wait_for_timeout(300)
    ok("REPRISE : la connexion revenue, le clic manuel charge les deux langues et l'erreur affichée disparaît", "FR + EN chargés" in titre(pg) and pg.locator("text=échoué (503)").count() == 0, [titre(pg), appels(pg)]); pg.close()
    # ---------- F : le bouton de simulation, mode développement ----------
    pg = ouvrir({"etat": {"fr": "a-jour", "en": "a-jour"}, "cachePresent": ["fr", "en"]}, dev=True); attendre_fin(pg); pg.wait_for_timeout(800)
    sim = pg.get_by_role("button", name=re.compile("Manifest périmé"))
    ok("en MODE DÉVELOPPEMENT, le bouton « 🧪 Manifest périmé (test) » est présent", sim.count() == 1)
    sim.click(); pg.wait_for_timeout(200)
    ok("son clic marque les langues en cache (une seule simulation) et dit de recharger la page (Ctrl+F5) ; il ne lance AUCUN téléchargement et ne change pas le démarrage FR seul", pg.evaluate("window.__manifest.simulations.length") == 1 and "FR et EN" in message(pg).inner_text() and "Ctrl+F5" in message(pg).inner_text() and appels(pg) == ["fr"], [message(pg).inner_text(), appels(pg)])
    pg.evaluate("window.__manifest.cachePresent = []"); sim.click(); pg.wait_for_timeout(200)
    ok("sans Manifest en cache, il le dit au lieu de prétendre avoir marqué quelque chose", "Aucun Manifest en cache" in message(pg).inner_text(), message(pg).inner_text()); pg.close()
    # ---------- H : CRITÈRE 19 — première recherche et vrai résultat via le faux Manifest EN ----------
    pg = ouvrir({"etat": {"fr": "a-jour", "en": "a-jour"}, "rechercheBilingue": True, "delai": 800, "delaiEtat": 50}); pg.wait_for_timeout(2000)
    ok("CRITÈRE 19 (démarrage PC) : dbEn reste vide, FR seul est chargé et AUCUNE étape « ouverture (EN) » n'existe dans le relevé", appels(pg) == ["fr"] and "FR chargé" in titre(pg) and "FR + EN" not in titre(pg) and "ouverture (EN)" not in durees(pg), [appels(pg), titre(pg), durees(pg)])
    champ(pg).fill("dévoration"); pg.wait_for_timeout(500)
    ok("CRITÈRE 19 (première recherche) : le résultat FR « Dévoration » est déjà visible pendant le texte EXACT « Préparation de l'anglais… la recherche en anglais s'ajoutera dans quelques secondes. »", "Dévoration" in corps(pg) and "Préparation de l'anglais… la recherche en anglais s'ajoutera dans quelques secondes." in corps(pg) and "Recherche bilingue active" not in corps(pg), corps(pg)[-700:])
    pg.wait_for_function("document.body.innerText.includes('Recherche bilingue active — tapez en français ou en anglais, l\\'affichage reste en français.')", timeout=5000)
    ok("CRITÈRE 19 (préparation terminée) : ligne bilingue exacte, UNE ouverture ET une indexation EN relevées au moment de la recherche", "Recherche bilingue active — tapez en français ou en anglais, l'affichage reste en français." in corps(pg) and appels(pg).count("en") == 1 and "ouverture (EN)" in durees(pg) and "indexation (EN)" in durees(pg), [appels(pg), durees(pg)])
    champ(pg).fill("devour"); pg.wait_for_timeout(600)
    ok("CRITÈRE 19 (mot anglais) : « devour » trouve le même hash et affiche son nom FR « Dévoration » avec la mention « trouvé via l'anglais »", "Dévoration" in corps(pg) and "Devour" in corps(pg) and "trouvé via l'anglais" in corps(pg), corps(pg)[-700:]); pg.close()
    # ---------- I : échec EN silencieux puis nouvel essai à la recherche suivante ----------
    pg = ouvrir({"etat": {"fr": "a-jour", "en": "a-jour"}, "rechercheBilingue": True, "echecEn": True, "delai": 100, "delaiEtat": 50}); pg.wait_for_timeout(1200)
    ok("échec EN (mise en place) : le démarrage ne tente déjà PLUS l'anglais", appels(pg) == ["fr"] and "FR chargé" in titre(pg), [appels(pg), titre(pg)])
    ok("ANGLAIS EN CACHE avant toute tentative : aucun bouton manuel ; il ne sera visible qu'après un échec", boutonsManuels(pg).count() == 0, boutonsManuels(pg).all_inner_texts())
    if champ(pg).count() == 1:
        champ(pg).fill("dévoration"); pg.wait_for_timeout(500)
        ok("échec de préparation EN : recherche FR conservée, ligne FR seule, AUCUN code FA- ni erreur 503, et bouton exact « Ajouter l'anglais… » toujours actif", "Données du jeu en anglais non chargées — recherche en français uniquement pour l'instant." in corps(pg) and "Dévoration" in corps(pg) and "503" not in corps(pg) and pg.locator("[data-code-defaut]").count() == 0 and boutonAjoutAnglais(pg).count() == 1 and boutonAjoutAnglais(pg).is_enabled(), corps(pg)[-700:])
        pg.evaluate("window.__manifest.echecEn = false"); champ(pg).fill("devour"); pg.wait_for_timeout(800)
        ok("recherche suivante après échec : l'anglais est RETENTÉ une fois, le mot anglais trouve son objet et le bouton est masqué", "Recherche bilingue active" in corps(pg) and "trouvé via l'anglais" in corps(pg) and appels(pg).count("en") == 2 and boutonsManuels(pg).count() == 0, [appels(pg), corps(pg)[-700:]])
    else:
        ok("échec EN : le champ FR reste disponible", False, "champ absent"); ok("recherche suivante après échec : nouvel essai possible", False, "champ absent")
    pg.close()
    # ---------- J : échec du clic manuel « Ajouter l'anglais » ----------
    pg = ouvrir({"etat": {"fr": "a-jour", "en": "absent"}, "rechercheBilingue": True, "echecEn": True, "delai": 100, "delaiEtat": 50}); pg.wait_for_timeout(1200)
    frAvantClic = appels(pg).count("fr")
    if boutonsManuels(pg).count() == 1:
        boutonsManuels(pg).first.click(); pg.wait_for_function("window.__manifest.appels.filter((l) => l === 'en').length === 1", timeout=5000); pg.wait_for_timeout(500)
        ok("ÉCHEC du clic manuel : seul EN est tenté, FR n'est pas rouvert, ligne FR seule sans FA-, et le bouton « Ajouter l'anglais… » reste visible et actif", appels(pg) == ["fr", "en"] and appels(pg).count("fr") == frAvantClic and "Données du jeu en anglais non chargées — recherche en français uniquement pour l'instant." in corps(pg) and "503" not in corps(pg) and pg.locator("[data-code-defaut]").count() == 0 and boutonAjoutAnglais(pg).count() == 1 and boutonAjoutAnglais(pg).is_enabled(), [appels(pg), corps(pg)[-700:]])
    else:
        ok("ÉCHEC du clic manuel : le bouton devrait rester visible après l'échec", False, "bouton absent")
    pg.close()
    ok("aucune erreur dans la console du navigateur pendant tous les scénarios", len(erreurs) == 0, erreurs[:3])
    b.close()
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
