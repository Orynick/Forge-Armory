# FR : ⚠️ CHANGÉ (22/12/2026, C1-7, clarification Ory) - tests du vrai composant RechercheManifest avec doubles réseau/disque/indexation : démarrage FR+EN, FR depuis le cache puis EN automatique si FR à jour + EN absent, filets manuels et reprise après échec. EN: ⚠️ CHANGED - real RechercheManifest startup tests with network/disk/indexing doubles: FR+EN startup, cached FR then automatic EN when FR is current and EN absent, manual fallbacks and retry after failure.
# Aucun réseau externe ni vraie base Bungie : les compteurs ci-dessous utilisent uniquement tests/ui/faux/. EN: no external network or real Bungie database; all counters use tests/ui/faux/ only.
import glob, json, os, re, subprocess, sys
from playwright.sync_api import sync_playwright

racine = os.getcwd()
for args in (["manifest-demarrage"], ["manifest-demarrage", "dev"]):
    if subprocess.run(["node", "tests/ui/build.mjs", *args], capture_output=True).returncode != 0:
        print("❌ construction de la page impossible", args); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:500]) if detail and not cond else "")

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    erreurs = []
    def ouvrir(scenario, mobile=False, dev=False):
        pg = browser.new_page(viewport={"width": 800 if mobile else 1100, "height": 800}, user_agent="Mozilla/5.0 (Linux; Android 14; Mobile) ForgeArmoryTest" if mobile else None, has_touch=mobile)
        pg.on("pageerror", lambda e: erreurs.append(str(e)))
        pg.on("console", lambda m: erreurs.append(m.text) if m.type == "error" else None)
        pg.route("https://**/*", lambda route: route.fulfill(status=204, body=""))
        pg.add_init_script("window.__manifest = Object.assign({appels: [], simulations: [], delai: 60, delaiEtat: 10}, " + json.dumps(scenario) + ")")
        pg.goto("file://" + racine + "/tests/ui/_sortie/manifest-demarrage" + ("-dev" if dev else "") + ".html")
        pg.wait_for_function("window.__pret===true")
        return pg
    def attendre(pg, expression, timeout=2500):
        try:
            pg.wait_for_function(expression, timeout=timeout); return True
        except Exception:
            return False
    def appels(pg): return pg.evaluate("window.__manifest.appels")
    def corps(pg): return pg.locator("body").inner_text()
    def titre(pg):
        loc = pg.locator("[data-actions-bloc] > span:last-child")
        return loc.first.inner_text() if loc.count() else ""
    def durees(pg): return pg.evaluate("Object.keys(window.__manifest.durees || {})")
    def champ(pg): return pg.locator('input[type="text"]')
    def bouton_initial(pg): return pg.get_by_role("button", name=re.compile("Charger les données du jeu \\(|Vérification des données"))
    def bouton_ajout(pg): return pg.get_by_role("button", name="Ajouter l'anglais à la recherche (environ 100 Mo)", exact=True)
    def attendre_appels(pg, n, timeout=2500): return attendre(pg, f"window.__manifest.appels.length >= {n}", timeout)
    # ⚠️ CHANGÉ (29/12/2026, ergonomie lot C2, C2-14) : « Recherche bilingue active… » n'est plus affiché quand EN est prêt → l'attente « bilingue » devient : titre du statut VIDE (plus de « FR + EN chargés ») et les deux appels faits. / EN: CHANGED - the "bilingual" wait becomes: empty status title + both calls done.
    def attendre_bilingue(pg, timeout=3500): return attendre(pg, "window.__manifest.appels.length >= 2 && (document.querySelector('[data-actions-bloc] > span:last-child')?.textContent ?? '') === ''", timeout)
    def boutons_manuels(pg): return pg.get_by_role("button", name=re.compile("Charger les données du jeu \\(|Ajouter l'anglais à la recherche"))

    # A — cas normal C1-7 : les deux langues en cache sont prêtes sans recherche.
    pg = ouvrir({"etat": {"fr": "a-jour", "en": "a-jour"}, "rechercheBilingue": True})
    attendre_appels(pg, 2); attendre_bilingue(pg); pg.wait_for_timeout(150)
    # ⚠️ CHANGÉ (29/12/2026, ergonomie lot C2, C2-14) : quand les deux langues sont prêtes, le statut est VIDE (plus de « ✅ FR + EN chargés ») et la ligne bilingue n'est plus affichée — contrôles A1/A2 réécrits. / EN: rewritten: empty status + no bilingual line when both ready.
    ok("C1-7 A1 — ⚠️ réécrit C2-14 : FR+EN à jour : les deux langues sont ouvertes au démarrage, sans recherche préalable, et le statut est VIDE (plus de « FR + EN chargés »)", appels(pg) == ["fr", "en"] and titre(pg) == "" and champ(pg).input_value() == "", [appels(pg), titre(pg)])
    ok("C1-7 A2 — ⚠️ réécrit C2-14 (contrôle 14.1, bilingue prêt) : « ✅ FR + EN chargés » et « Recherche bilingue active… » sont ABSENTS du bloc, sans ligne de préparation résiduelle", "FR + EN" not in corps(pg) and "Recherche bilingue active" not in corps(pg) and "Préparation de l'anglais…" not in corps(pg), corps(pg)[-700:])
    ok("C1-7 A3 — les durées ouverture/indexation EN sont relevées au démarrage", "ouverture (EN)" in durees(pg) and "indexation (EN)" in durees(pg), durees(pg))
    champ(pg).fill("devour"); pg.wait_for_timeout(700)
    ok("C1-7 A4 — ⚠️ C2-6c2 : après le démarrage bilingue, un mot anglais trouve son arme dans le bloc compact « Trouver un objet » (perk 6503 « Devour » de l'arme 5103)", pg.locator("[data-compact-ligne]").count() >= 1 and "Fusil jumeau de référence" in corps(pg), corps(pg)[-700:])
    ok("C1-7 A5 — aucun bouton d'ajout manuel quand EN est déjà prêt", boutons_manuels(pg).count() == 0, boutons_manuels(pg).all_inner_texts())
    ok("C1-7 A6 — démarrage FR+EN à jour sans annonce de mise à jour ni outil de développement en version normale", pg.locator("[data-maj-auto-manifest]").count() == 0 and pg.get_by_role("button", name=re.compile("Manifest périmé")).count() == 0 and pg.evaluate("window.__charges") == 1, [pg.locator("[data-maj-auto-manifest]").count(), pg.evaluate("window.__charges")]); pg.close()

    # B — les deux caches périmés sont retéléchargés et annoncés ensemble.
    pg = ouvrir({"etat": {"fr": "perime", "en": "perime"}, "rechercheBilingue": True, "delai": 400})
    attendre(pg, "document.querySelector('[data-maj-auto-manifest]')?.textContent.includes('français et anglais')", 3500)
    texte_maj = pg.locator("[data-maj-auto-manifest]").text_content() if pg.locator("[data-maj-auto-manifest]").count() else ""
    annonce_statut = pg.locator('[data-maj-auto-manifest] [data-code-defaut="FA-MAN-05"][role="status"]').count() == 1
    attendre_appels(pg, 2); attendre_bilingue(pg); pg.wait_for_timeout(150)
    ok("C1-7 B1 — FR+EN périmés : annonce FA-MAN-05 exacte et chargement concernent le français ET l'anglais", "Bungie a publié une mise à jour des données : téléchargement en cours." in texte_maj and "Manifest" not in texte_maj and "français et anglais" in texte_maj and annonce_statut and appels(pg) == ["fr", "en"] and titre(pg) == "", [texte_maj, annonce_statut, appels(pg), titre(pg)]); pg.close()  # ⚠️ réécrit C2-14 : statut vide quand FR+EN prêts

    # C — clarification Ory du 22/12 : FR à jour + EN absent ouvre FR depuis le cache, puis télécharge EN.
    pg = ouvrir({"etat": {"fr": "a-jour", "en": "absent"}, "rechercheBilingue": True})
    attendre_appels(pg, 2); attendre_bilingue(pg); pg.wait_for_timeout(150)
    ok("C1-7 C1 — FR à jour + EN absent : les appels sont FR puis EN, dans cet ordre", appels(pg) == ["fr", "en"], appels(pg))
    # ⚠️ réécrit C2-14 : le titre final n'est plus « FR + EN chargés » mais VIDE.
    ok("C1-7 C2 — ⚠️ réécrit C2-14 : FR est ouvert et notifié, puis le statut final est VIDE (plus de « FR + EN chargés ») quand EN est prêt", pg.evaluate("window.__charges") == 1 and "ouverture (FR)" in durees(pg) and titre(pg) == "", [pg.evaluate("window.__charges"), durees(pg), titre(pg)])
    ok("C1-7 C3 — EN est ouvert et indexé après le bloc FR", "ouverture (EN)" in durees(pg) and "indexation (EN)" in durees(pg), durees(pg))
    ok("C1-7 C4 — après le succès, aucun bouton manuel ni bandeau de mise à jour", boutons_manuels(pg).count() == 0 and pg.locator("[data-maj-auto-manifest]").count() == 0, [boutons_manuels(pg).all_inner_texts(), pg.locator("[data-maj-auto-manifest]").count()]); pg.close()

    # C5 — même cas avec une panne EN : FR reste utilisable et le bouton de reprise est visible sans FA-.
    pg = ouvrir({"etat": {"fr": "a-jour", "en": "absent"}, "rechercheBilingue": True, "echecEn": True, "delai": 400})
    attendre_appels(pg, 2, 3500); pg.wait_for_timeout(700)
    if champ(pg).count() == 1:
        champ(pg).fill("dévoration"); pg.wait_for_timeout(450)
        ok("C1-7 C5 — échec EN après FR cache : résultat FR dans le bloc compact, ligne FR seule exacte, bouton Ajouter l'anglais actif et aucun code FA-", appels(pg) == ["fr", "en"] and "FR chargé" in titre(pg) and pg.evaluate("window.__charges") == 1 and "Fusil jumeau de référence" in corps(pg) and "Données du jeu en anglais non chargées — recherche en français uniquement pour l'instant." in corps(pg) and bouton_ajout(pg).count() == 1 and bouton_ajout(pg).is_enabled() and pg.locator("[data-code-defaut]").count() == 0, [appels(pg), titre(pg), corps(pg)[-700:]])
    else:
        ok("C1-7 C5 — échec EN après FR cache : le champ FR doit rester utilisable", False, [appels(pg), titre(pg), corps(pg)[-500:]])
    pg.close()

    # D — autre cas EN absent : FR périmé reste FR seul, puis le bouton manuel ajoute EN sans rouvrir FR.
    pg = ouvrir({"etat": {"fr": "perime", "en": "absent"}, "rechercheBilingue": True})
    attendre_appels(pg, 1); pg.wait_for_timeout(250)
    ok("C1-7 D1 — FR périmé + EN absent : seul FR est chargé automatiquement, notifié, et le bouton d'ajout exact est visible", appels(pg) == ["fr"] and "FR chargé" in titre(pg) and pg.evaluate("window.__charges") == 1 and bouton_ajout(pg).count() == 1 and bouton_ajout(pg).is_enabled(), [appels(pg), titre(pg), pg.evaluate("window.__charges"), boutons_manuels(pg).all_inner_texts()])
    if bouton_ajout(pg).count() == 1:
        bouton_ajout(pg).click(); attendre_appels(pg, 2); attendre_bilingue(pg); pg.wait_for_timeout(200)
        ok("C1-7 D2 — ⚠️ réécrit C2-14 : le bouton manuel ajoute EN seul, sans réouverture FR, puis masque le bouton ; statut final VIDE", appels(pg) == ["fr", "en"] and appels(pg).count("fr") == 1 and titre(pg) == "" and boutons_manuels(pg).count() == 0, [appels(pg), titre(pg)])  # ⚠️ réécrit C2-14 : statut vide quand FR+EN prêts (plus de « FR + EN chargés ») ; bouton masqué : inchangé
        champ(pg).fill("devour"); pg.wait_for_timeout(600)
        ok("C1-7 D3 — ⚠️ C2-6c2 : la recherche anglaise fonctionne dans le bloc compact après l'ajout manuel", "Fusil jumeau de référence" in corps(pg), corps(pg)[-600:])
    else:
        ok("C1-7 D2 — le bouton manuel devrait être présent", False, "bouton absent")
        ok("C1-7 D3 — la recherche anglaise après ajout devrait être testable", False, "bouton absent")
    pg.close()

    # D bis — EN absent après un démarrage FR seul : la recherche ne télécharge toujours rien.
    pg = ouvrir({"etat": {"fr": "perime", "en": "absent"}, "rechercheBilingue": True})
    attendre_appels(pg, 1); pg.wait_for_timeout(200)
    champ(pg).fill("dévoration"); pg.wait_for_timeout(450)
    ok("C1-7 D4 — EN absent après FR seul : résultat FR dans le bloc compact et ligne exacte, aucune préparation ni téléchargement EN à la recherche", "Fusil jumeau de référence" in corps(pg) and "Données du jeu en anglais non chargées — recherche en français uniquement pour l'instant." in corps(pg) and "Préparation de l'anglais…" not in corps(pg) and appels(pg) == ["fr"] and bouton_ajout(pg).count() == 1, [appels(pg), corps(pg)[-600:]])
    pg.close()

    # E — premier lancement : rien automatique, le bouton initial charge toujours FR+EN sur PC.
    pg = ouvrir({"etat": {"fr": "absent", "en": "absent"}, "rechercheBilingue": True})
    pg.wait_for_timeout(250)
    ok("C1-7 E1 — premier lancement FR absent : aucun téléchargement ni annonce, titre « non chargé » et bouton initial actif", appels(pg) == [] and "non chargé" in titre(pg) and pg.locator("[data-maj-auto-manifest]").count() == 0 and bouton_initial(pg).count() == 1 and bouton_initial(pg).is_enabled(), [appels(pg), titre(pg), boutons_manuels(pg).all_inner_texts()])
    if bouton_initial(pg).count() == 1:
        bouton_initial(pg).click(); attendre_appels(pg, 2); attendre_bilingue(pg); pg.wait_for_timeout(150)
        ok("C1-7 E2 — ⚠️ réécrit C2-14 : le premier chargement manuel PC conserve FR+EN, sans annonce ni ligne bilingue (statut vide)", appels(pg) == ["fr", "en"] and titre(pg) == "" and pg.locator("[data-maj-auto-manifest]").count() == 0, [appels(pg), titre(pg)])  # ⚠️ réécrit C2-14 : statut vide quand FR+EN prêts
    else:
        ok("C1-7 E2 — le bouton initial devrait être present", False, "bouton absent")
    pg.close()

    # F — échec EN au démarrage : le filet de la première recherche réessaie avec le texte de préparation.
    pg = ouvrir({"etat": {"fr": "a-jour", "en": "a-jour"}, "rechercheBilingue": True, "echecEn": True, "delai": 400})
    attendre_appels(pg, 2, 3500); pg.wait_for_timeout(700)
    ok("C1-7 F1 — échec EN au démarrage : FR reste chargé, EN a bien été tenté et le bouton de reprise est visible", appels(pg) == ["fr", "en"] and "FR chargé" in titre(pg) and bouton_ajout(pg).count() == 1, [appels(pg), titre(pg), boutons_manuels(pg).all_inner_texts()])
    # ⚠️ AJOUT (29/12/2026, ergonomie lot C2, C2-14) — contrôle 14.1, cas FR SEUL : « ✅ FR chargé » et « Données du jeu en anglais non chargées… » sont TOUJOURS là (seul le cas FR+EN masque les deux textes).
    ok("14.1 C2-14 — FR seul : « ✅ FR chargé » dans le statut et « Données du jeu en anglais non chargées… » toujours présents (seul FR+EN les masque)", "✅ FR chargé" in titre(pg) and "Données du jeu en anglais non chargées — recherche en français uniquement pour l'instant." in corps(pg), [titre(pg), corps(pg)[-400:]])
    ok("C1-7 F2 — après l'échec initial : ligne FR seule et aucun code FA-", "Données du jeu en anglais non chargées — recherche en français uniquement pour l'instant." in corps(pg) and pg.locator("[data-code-defaut]").count() == 0, corps(pg)[-700:])
    pg.evaluate("window.__manifest.echecEn = false; window.__manifest.delai = 800")
    if champ(pg).count() == 1:
        champ(pg).fill("dévoration"); pg.wait_for_timeout(450)
        ok("C1-7 F3 — première recherche après échec : résultats FR dans le bloc compact et texte exact « Préparation de l'anglais… »", "Fusil jumeau de référence" in corps(pg) and "Préparation de l'anglais… la recherche en anglais s'ajoutera dans quelques secondes." in corps(pg), corps(pg)[-800:])
        attendre_bilingue(pg, 5000); pg.wait_for_timeout(200)
        # ⚠️ réécrit C2-14 : après la reprise, EN est prêt → plus de ligne « Recherche bilingue active », statut vide.
        ok("C1-7 F4 — ⚠️ réécrit C2-14 : le filet réessaie EN une seconde fois ; une fois EN prêt, la ligne bilingue a DISPARU et le statut est vide", appels(pg) == ["fr", "en", "en"] and "Recherche bilingue active" not in corps(pg) and titre(pg) == "" and boutons_manuels(pg).count() == 0, [appels(pg), corps(pg)[-600:]])
        champ(pg).fill("devour"); pg.wait_for_timeout(600)
        ok("C1-7 F5 — après reprise, le mot anglais trouve son arme dans le bloc compact sans code FA-", "Fusil jumeau de référence" in corps(pg) and pg.locator("[data-code-defaut]").count() == 0, corps(pg)[-700:])
    else:
        for n in range(3, 6): ok(f"C1-7 F{n} — champ de recherche disponible pour le filet", False, "champ absent")
    pg.close()

    # G — échec du bouton manuel : pas de FA-, FR non rouvert, bouton toujours visible.
    pg = ouvrir({"etat": {"fr": "perime", "en": "absent"}, "rechercheBilingue": True, "echecEn": True})
    attendre_appels(pg, 1); pg.wait_for_timeout(200)
    if bouton_ajout(pg).count() == 1:
        bouton_ajout(pg).click(); attendre_appels(pg, 2); pg.wait_for_timeout(250)
        ok("C1-7 G1 — échec du bouton manuel : EN seul tenté, FR non rouvert, ligne FR seule sans FA- et bouton visible", appels(pg) == ["fr", "en"] and appels(pg).count("fr") == 1 and "Données du jeu en anglais non chargées — recherche en français uniquement pour l'instant." in corps(pg) and "503" not in corps(pg) and pg.locator("[data-code-defaut]").count() == 0 and bouton_ajout(pg).count() == 1 and bouton_ajout(pg).is_enabled(), [appels(pg), corps(pg)[-700:]])
    else:
        ok("C1-7 G1 — le bouton manuel devrait être visible avant son échec", False, "bouton absent")
    pg.close()

    # H — téléphone inchangé : jamais EN, même si les deux caches sont à jour.
    pg = ouvrir({"etat": {"fr": "a-jour", "en": "a-jour"}, "rechercheBilingue": True}, mobile=True)
    attendre_appels(pg, 1); pg.wait_for_timeout(250)
    ok("C1-7 H1 — téléphone : FR seul est chargé, jamais EN ni bouton d'ajout", appels(pg) == ["fr"] and "FR chargé" in titre(pg) and "FR + EN" not in titre(pg) and bouton_ajout(pg).count() == 0, [appels(pg), titre(pg)])
    ok("C1-7 H2 — téléphone : ligne FR seule exacte", "Données du jeu en anglais non chargées — recherche en français uniquement pour l'instant." in corps(pg), corps(pg)[-500:]); pg.close()

    # I — état inconnu et outil de développement conservés.
    pg = ouvrir({"etat": None}); pg.wait_for_timeout(250)
    ok("C1-7 I1 — état inconnu : aucun chargement ni annonce, titre « non chargé » et bouton initial conservé", appels(pg) == [] and "non chargé" in titre(pg) and pg.locator("[data-maj-auto-manifest]").count() == 0 and bouton_initial(pg).count() == 1 and bouton_initial(pg).is_enabled(), [appels(pg), titre(pg)]); pg.close()
    pg = ouvrir({"etat": {"fr": "a-jour", "en": "a-jour"}, "cachePresent": ["fr", "en"]}, dev=True)
    attendre_appels(pg, 2); attendre_bilingue(pg); pg.wait_for_timeout(150)
    sim = pg.get_by_role("button", name=re.compile("Manifest périmé"))
    ok("C1-7 I2 — mode développement : outil de simulation toujours présent", sim.count() == 1)
    if sim.count() == 1:
        sim.click(); pg.wait_for_timeout(150)
        ok("C1-7 I3 — simulation sans téléchargement, mention FR et EN et consigne Ctrl+F5 conservées", pg.evaluate("window.__manifest.simulations.length") == 1 and "FR et EN" in pg.locator("[data-maj-auto-manifest]").inner_text() and "Ctrl+F5" in pg.locator("[data-maj-auto-manifest]").inner_text() and appels(pg) == ["fr", "en"], [appels(pg), pg.locator("[data-maj-auto-manifest]").inner_text()])
        pg.evaluate("window.__manifest.cachePresent = []"); sim.click(); pg.wait_for_timeout(150)
        ok("C1-7 I4 — simulation sans cache : le message « Aucun Manifest en cache » est conservé", "Aucun Manifest en cache" in pg.locator("[data-maj-auto-manifest]").inner_text(), pg.locator("[data-maj-auto-manifest]").inner_text())
    else:
        ok("C1-7 I3 — outil de simulation cliquable", False, "bouton absent")
        ok("C1-7 I4 — simulation sans cache contrôlable", False, "bouton absent")
    pg.close()

    # J — échec FR automatique puis reprise manuelle, garantie historique toujours applicable.
    pg = ouvrir({"etat": {"fr": "perime", "en": "a-jour"}, "rechercheBilingue": True, "echec": True})
    attendre(pg, "document.querySelector('[data-maj-auto-manifest]')?.innerText.includes('échoué')", 3500); pg.wait_for_timeout(150)
    ok("C1-7 J1 — échec FR automatique : message d'échec et cause 503, un seul essai, titre « non chargé » et bouton de nouveau actif", "a échoué" in corps(pg) and "échoué (503)" in corps(pg) and appels(pg) == ["fr"] and "non chargé" in titre(pg) and bouton_initial(pg).count() == 1 and bouton_initial(pg).is_enabled(), [appels(pg), titre(pg), corps(pg)[-600:]])
    pg.evaluate("window.__manifest.echec = false")
    if bouton_initial(pg).count() == 1:
        bouton_initial(pg).click(); attendre_appels(pg, 3); attendre_bilingue(pg); pg.wait_for_timeout(150)
        ok("C1-7 J2 — ⚠️ réécrit C2-14 : reprise manuelle après échec FR : FR+EN prêts (statut vide) et erreur 503 effacée", appels(pg) == ["fr", "fr", "en"] and titre(pg) == "" and "503" not in corps(pg), [appels(pg), titre(pg), corps(pg)[-500:]])  # ⚠️ réécrit C2-14 : statut vide quand FR+EN prêts
    else:
        ok("C1-7 J2 — bouton de reprise après échec FR disponible", False, "bouton absent")
    pg.close()

    # K — pendant la vérification, le bouton initial affiche l'étape et reste grisé.
    pg = ouvrir({"etat": {"fr": "perime", "en": "absent"}, "delaiEtat": 400, "delai": 400})
    verification_visible = attendre(pg, "document.body.innerText.includes('Vérification des données du jeu…')", 1500)
    ok("C1-7 K1 — pendant la vérification : étape « Vérification des données du jeu… » visible et bouton initial grisé", verification_visible and bouton_initial(pg).count() == 1 and "Vérification des données du jeu" in bouton_initial(pg).inner_text() and bouton_initial(pg).is_disabled(), bouton_initial(pg).all_inner_texts())
    attendre_appels(pg, 1, 3500); pg.wait_for_timeout(500); pg.close()

    ok("C1-7 Z — aucune erreur JavaScript/console pendant tous les scénarios", len(erreurs) == 0, erreurs[:4])
    browser.close()
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
