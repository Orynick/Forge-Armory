# FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-2) - TEST D'INTERFACE de la fenêtre d'aide et du bouton « ? Aide » sur le vrai DashboardPage, connecté et non connecté, sans appel réseau réel.
# EN: ADDED - UI test of the help window and "? Help" button on the real DashboardPage, signed in and out, without real network calls.
# FR : ⚠️ CHANGÉ (30/12/2026, ergonomie, C3 corrections chasse) - contrôles #1 (Changelog au-dessus des Détails) et #3 (longue requête sans espace).
# EN: CHANGED - bug-hunt #1 (Changelog above Details) and #3 (long query without spaces) controls.
import glob, os, subprocess, sys
from playwright.sync_api import sync_playwright

racine = os.getcwd()
# FR : ⚠️ CHANGÉ (31/12/2026, ergonomie, livraison 0.13.0) - la version attendue dans les crédits est lue dans package.json (elle était écrite en dur « 0.13.0-provisoire » et aurait cassé à la livraison).
# EN: CHANGED - the expected version in credits is read from package.json (it was hard-coded and would break at release).
VERSION_PAQUET = __import__("json").load(open(os.path.join(racine, "package.json"), encoding="utf-8"))["version"]
# FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-3) - construits aussi l'inventaire pour tester l'aide au-dessus de la VRAIE fenêtre Détails.
# EN: also builds inventory to test help above the REAL Details window.
for entree in ("aide", "inventaire"):
    construction = subprocess.run(["node", "tests/ui/build.mjs", entree], capture_output=True, text=True, cwd=racine)
    if construction.returncode != 0:
        print(construction.stdout, construction.stderr)
        sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
URL = "file://" + racine + "/tests/ui/_sortie/aide.html"
URL_INVENTAIRE = "file://" + racine + "/tests/ui/_sortie/inventaire.html"
PNG_BUNGIE = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360f8cfc0f01f0005000201f5f645400000000049454e44ae426082")
CAPTURES_DIR = os.environ.get("CAPTURES_DIR")
# FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-3) - comme dans blocs-score.py, injecte la vraie feuille des blocs que build.mjs extrait sans l'inliner.
# EN: as in blocs-score.py, injects the real block stylesheet that build.mjs extracts without inlining it.
CSS_BLOCS = open("src/components/BlocRepliable.css").read()
if CAPTURES_DIR:
    os.makedirs(CAPTURES_DIR, exist_ok=True)
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:500]) if (detail and not cond) else "")
def ouvrir(page, params=""):
    page.goto(URL + params); page.add_style_tag(content=CSS_BLOCS); page.wait_for_function("window.__pret===true"); page.wait_for_timeout(700)
def ouvrir_aide(page):
    page.locator("[data-ouvrir-aide]").click(); page.wait_for_selector("[data-fenetre-aide]"); page.wait_for_timeout(150)
def capture(page, nom):
    if CAPTURES_DIR:
        page.screenshot(path=os.path.join(CAPTURES_DIR, nom + ".png"), animations="disabled")
def capture_element(localisateur, nom):
    if CAPTURES_DIR:
        localisateur.screenshot(path=os.path.join(CAPTURES_DIR, nom + ".png"), animations="disabled")
def servir_faux_bungie(page):
    page.route("**/www.bungie.net/**", lambda r: r.fulfill(status=200, content_type="image/png", body=PNG_BUNGIE))
def geometrie_bouton(page):
    return page.evaluate("""() => {
      const bouton = document.querySelector('[data-ouvrir-aide]');
      const badge = [...document.querySelectorAll('div')].find((e) => e.childElementCount === 0 && e.textContent?.startsWith('Destiny 2 · version'));
      if (!bouton || !badge) return null;
      const b = bouton.getBoundingClientRect(), a = badge.getBoundingClientRect();
      return { visible: !!(bouton.offsetWidth || bouton.offsetHeight), dessous: b.top >= a.bottom - 1, dansEcran: b.left >= 0 && b.right <= innerWidth + 1 };
    }""")

with sync_playwright() as p:
    nav = p.chromium.launch(executable_path=chrome, args=["--no-sandbox", "--disable-dev-shm-usage"]) if chrome else p.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
    page = nav.new_page(viewport={"width": 1150, "height": 1000})
    erreurs = []
    page.on("pageerror", lambda e: erreurs.append(str(e)))
    vues = ["Build Analyzer", "Load-outs", "Forge", "Legendarium", "Compte"]

    ouvrir(page)
    for vue in vues:
        page.get_by_role("tab", name=vue, exact=True).click(); page.wait_for_timeout(200)
        geo = geometrie_bouton(page)
        ok(f"CONNECTÉ : « ? Aide » est visible sous le badge sur la vue {vue}", geo and geo["visible"] and geo["dessous"] and geo["dansEcran"], geo)
    page.get_by_role("tab", name="Build Analyzer", exact=True).click(); page.wait_for_timeout(200)
    capture(page, "apres-entete-1150")
    page.set_viewport_size({"width": 380, "height": 1000}); page.wait_for_timeout(250)
    capture(page, "apres-entete-380")
    page.set_viewport_size({"width": 1150, "height": 1000}); page.wait_for_timeout(250)

    ouvrir(page, "?deconnecte=1")
    for vue in vues:
        page.get_by_role("tab", name=vue, exact=True).click(); page.wait_for_timeout(200)
        geo = geometrie_bouton(page)
        ok(f"NON CONNECTÉ : « ? Aide » est visible sous le badge sur la vue {vue}", geo and geo["visible"] and geo["dessous"] and geo["dansEcran"], geo)

    ouvrir(page)
    page.get_by_role("tab", name="Build Analyzer", exact=True).click(); page.wait_for_timeout(200)
    ouvrir_aide(page)
    dialogue = page.get_by_role("dialog", name="Aide", exact=True)
    focus_initial = page.evaluate("document.activeElement?.hasAttribute('data-recherche-aide') === true")
    rubrique_score = page.locator('[data-rubrique="score"]').get_attribute("aria-current")
    ok("OUVERTURE : rôle dialog « Aide », focus dans « Chercher un mot » et rubrique « Comprendre le score » active", dialogue.count() == 1 and focus_initial and rubrique_score == "true", {"dialogues": dialogue.count(), "focus": focus_initial, "score": rubrique_score})
    capture(page, "apres-score-1150")

    attendu = page.evaluate("""() => window.__ordrePiliers.map((cle) => ['neutre', 'roaming', 'dps', 'pvp'].map((contexte) => `${Math.round(window.__poidsPiliers[contexte][cle] * 100)} %`))""")
    reel = page.locator("[data-poids-piliers] tbody tr").evaluate_all("rows => rows.map((row) => [...row.querySelectorAll('td[data-contexte]')].map((td) => td.textContent.trim()))")
    ok("TABLEAU : les poids sont lus dans POIDS_PILIERS ; Neutre affiche 10 / 20 / 15 / 30 / 25 %", reel == attendu and [ligne[0] for ligne in reel] == ["10 %", "20 %", "15 %", "30 %", "25 %"], {"reel": reel, "attendu": attendu})
    # FR : ⚠️ CHANGÉ (31/12/2026, ergonomie, C3 recette d'Ory) - à 1 150 px, chaque en-tête de contexte (Neutre, Roaming, DPS, PvP) tient sur une seule ligne, sans coupure en plein mot.
    # EN: CHANGED - at 1150px, each context header fits on one line, without a mid-word break.
    entetes_contextes = page.locator("[data-poids-piliers] thead th").evaluate_all("""cellules => cellules.slice(2).map((th) => {
      const plage = document.createRange(); plage.selectNodeContents(th);
      const lignes = new Set([...plage.getClientRects()].map((r) => Math.round(r.top)));
      return { texte: th.textContent.trim(), lignes: lignes.size };
    })""")
    ok("TABLEAU : à 1 150 px, les en-têtes Neutre / Roaming / DPS / PvP tiennent chacun sur une ligne (Roaming n'est plus coupé)", [e["texte"] for e in entetes_contextes] == ["Neutre", "Roaming", "DPS", "PvP"] and all(e["lignes"] == 1 for e in entetes_contextes), entetes_contextes)

    page.evaluate("window.__ouvrirAide({ lexique: 'aspect' })"); page.wait_for_timeout(150)
    ok("CIBLE LEXIQUE : une seconde ouverture change le contenu sans créer une seconde modale", page.get_by_role("dialog", name="Aide", exact=True).count() == 1 and page.locator('[data-definition-lexique="aspect"]').count() == 1)
    page.evaluate("window.__ouvrirAide({ fiche: 'FA-CNX-02' })"); page.wait_for_timeout(150)
    ok("CIBLE FICHE : ouverture directe de FA-CNX-02 dans l'unique modale", page.get_by_role("dialog", name="Aide", exact=True).count() == 1 and page.locator('[data-fiche-aide-ouverte="FA-CNX-02"]').count() == 1)

    champ = page.locator("[data-recherche-aide]")
    champ.fill("fabriquée"); page.wait_for_timeout(200)
    nombre = page.evaluate("window.__nbResultatsFabriquee")
    compteur = page.locator("[data-compte-resultats-aide]").inner_text()
    premier = page.locator("[data-resultat-aide]").first.inner_text()
    ok("RECHERCHE « fabriquée » : compteur exact recalculé et premier résultat « Façonnée »", nombre >= 1 and compteur == f"{nombre} résultat{'s' if nombre != 1 else ''}" and premier.startswith("Façonnée"), {"nombre": nombre, "compteur": compteur, "premier": premier})
    synonyme = page.locator("[data-synonyme-aide]").inner_text()
    surlignes = page.locator("[data-fenetre-aide] mark.fa-surlignage").all_inner_texts()
    ok("RECHERCHE « fabriquée » : ligne de synonyme exacte et mot surligné", synonyme == "Lexique · « fabriquée » vous a mené à Façonnée, le terme du jeu" and "fabriquée" in surlignes, {"synonyme": synonyme, "surlignes": surlignes})
    capture(page, "apres-recherche-fabriquee")
    page.get_by_role("button", name="← Revenir aux rubriques", exact=True).click(); page.wait_for_timeout(150)
    ok("RETOUR AUX RUBRIQUES : le champ est vide et le sommaire revient", champ.input_value() == "" and page.locator('[data-sommaire-rubriques=""]').count() == 1)

    champ.fill("FA-CNX-02"); page.wait_for_timeout(200)
    fiche = page.locator('[data-fiche-aide-ouverte="FA-CNX-02"]')
    texte_fiche = fiche.inner_text()
    pastille = fiche.locator(".fa-pastille").inner_text()
    ok("FICHE FA-CNX-02 : pastille Attention, message, ce qui n'a pas bougé, pourquoi et action", fiche.count() == 1 and pastille == "Attention" and all(texte in texte_fiche for texte in ["Ce qui n'a pas bougé : Rien n'a été modifié.", "Pourquoi : La page de connexion de Bungie a été fermée ou n'a pas répondu.", "Bouton proposé : « Réessayer »"]), texte_fiche)
    capture(page, "apres-fiche-fa-cnx-02")
    ok("RECHERCHE : aucun lien de retour de liste pendant une recherche", page.locator("[data-retour-lexique], [data-retour-fiches]").count() == 0)

    champ.fill("zzz"); page.wait_for_timeout(200)
    ok("AUCUN RÉSULTAT : message exact pour « zzz »", page.locator("[data-aucun-resultat-aide]").inner_text() == "Aucun résultat pour « zzz ». Essayez un autre mot, ou parcourez les rubriques.")
    # FR : ⚠️ CHANGÉ (30/12/2026, ergonomie, C3 corrections chasse) - #3 : 200 caractères sans espace à 380 puis 1 150 px, sans défilement horizontal du dialogue.
    # EN: CHANGED - bug-hunt #3: 200 characters without spaces at 380 then 1150 px, without horizontal dialog overflow.
    geometries_longueur = {}
    for largeur in (380, 1150):
        page.set_viewport_size({"width": largeur, "height": 1000}); page.wait_for_timeout(200)
        champ.fill("x" * 200); page.locator("[data-aucun-resultat-aide]").wait_for(); page.wait_for_timeout(100)
        geometries_longueur[largeur] = page.evaluate("""() => {
          const dialogue = document.querySelector('[role="dialog"][aria-label="Aide"]');
          return { present: !!document.querySelector('[data-aucun-resultat-aide]'), scrollWidth: dialogue.scrollWidth, clientWidth: dialogue.clientWidth, sansDefilement: dialogue.scrollWidth <= dialogue.clientWidth };
        }""")
        if largeur == 380:
            capture(page, "c3-corrections-requete-longue-380")
    ok("C3 corrections · #3 : 200 « x » sans espace affichent le message sans déborder du dialogue à 380 et 1 150 px", all(g["present"] and g["sansDefilement"] for g in geometries_longueur.values()), geometries_longueur)
    page.get_by_role("button", name="← Revenir aux rubriques", exact=True).click(); page.wait_for_timeout(150)

    page.locator('[data-rubrique="lexique"]').click(); page.wait_for_timeout(150)
    termes = page.locator("[data-liste-lexique] [data-terme-lexique]").all_inner_texts()
    attendus = page.evaluate("window.__termesLexique")
    ok("LEXIQUE : 18 termes triés de A à Z", len(termes) == 18 and termes == attendus, termes)
    page.locator('[data-liste-lexique] [data-terme-lexique="aspect"]').click(); page.wait_for_timeout(150)
    page.locator('[data-definition-lexique="aspect"] [data-terme-lexique="doctrine"]').click(); page.wait_for_timeout(150)
    ok("LEXIQUE : « Voir aussi » ouvre le terme lié", page.locator('[data-definition-lexique="doctrine"]').count() == 1 and "Voir aussi :" in page.locator('[data-definition-lexique="doctrine"]').inner_text())
    capture(page, "apres-lexique")
    page.locator("[data-retour-lexique]").click(); page.wait_for_timeout(150)
    ok("RETOUR LEXIQUE : « ← Tous les termes » ramène aux 18 termes", page.locator("[data-liste-lexique] [data-terme-lexique]").count() == 18)

    page.locator('[data-rubrique="que-faire-si"]').click(); page.wait_for_timeout(150)
    lignes_fiches = page.locator("[data-liste-fiches] [data-fiche-aide]")
    ligne_cnx02 = page.locator('[data-liste-fiches] [data-fiche-aide="FA-CNX-02"]').inner_text()
    ok("LISTE « Que faire si… » : 34 lignes et message du catalogue sur FA-CNX-02", lignes_fiches.count() == 34 and "FA-CNX-02" in ligne_cnx02 and "La connexion à Bungie n'a pas abouti." in ligne_cnx02, ligne_cnx02)
    capture(page, "apres-liste-fiches")
    page.locator('[data-liste-fiches] [data-fiche-aide="FA-CNX-02"]').click(); page.wait_for_timeout(150)
    page.locator("[data-retour-fiches]").click(); page.wait_for_timeout(150)
    ok("RETOUR FICHES : « ← Tous les codes » ramène aux 34 lignes", page.locator("[data-liste-fiches] [data-fiche-aide]").count() == 34)

    page.keyboard.press("Escape"); page.wait_for_timeout(200)
    focus_rendu = page.evaluate("document.activeElement?.hasAttribute('data-ouvrir-aide') === true")
    ok("ÉCHAP : la fenêtre se ferme et le focus revient sur « ? Aide »", page.locator("[data-fenetre-aide]").count() == 0 and focus_rendu, focus_rendu)
    ouvrir_aide(page); page.mouse.click(5, 5); page.wait_for_timeout(200)
    ok("CLIC SUR LE FOND : la fenêtre se ferme", page.locator("[data-fenetre-aide]").count() == 0)
    ouvrir_aide(page); page.get_by_role("dialog", name="Aide", exact=True).get_by_role("button", name="Fermer", exact=True).click(); page.wait_for_timeout(200)
    ok("BOUTON « Fermer » : la fenêtre se ferme", page.locator("[data-fenetre-aide]").count() == 0)

    page.locator("[data-ouvrir-credits]").click(); page.wait_for_selector("[data-credits]"); page.wait_for_timeout(150)
    credits = page.get_by_role("dialog", name="Crédits", exact=True)
    classes_credits = credits.get_attribute("class")
    clarity = page.locator('[data-credits] a[href="https://d2clarity.com"]')
    ok("CRÉDITS DU PIED : Modale à équerres, 3 paragraphes et lien Clarity exact", credits.count() == 1 and "fa-encart" in (classes_credits or "") and page.locator("[data-credits] p").count() == 3 and clarity.count() == 1, classes_credits)
    capture(page, "apres-credits-pied")
    page.keyboard.press("Escape"); page.wait_for_timeout(200)

    ouvrir_aide(page)
    page.locator('[data-rubrique="credits"]').click(); page.wait_for_timeout(150)
    credits_aide = page.locator("[data-credits-aide]")
    ok("CRÉDITS DANS L'AIDE : contenu partagé, lien du projet et version", credits_aide.count() == 1 and "Clarity (d2clarity.com)" in credits_aide.inner_text() and credits_aide.locator('a[href="https://github.com/Orynick/Forge-Armory/issues"]').count() == 1 and f"Forge Armory {VERSION_PAQUET} — site" in credits_aide.inner_text(), credits_aide.inner_text())
    capture(page, "apres-credits-aide")

    page.locator('[data-rubrique="que-faire-si"]').click(); page.wait_for_timeout(150)
    page.set_viewport_size({"width": 380, "height": 1000}); page.wait_for_timeout(300)
    geo_liste_380 = page.evaluate("""() => {
      const dialogue = document.querySelector('[role="dialog"]');
      const lignes = [...document.querySelectorAll('[data-liste-fiches] [data-fiche-aide]')];
      return { nombre: lignes.length, sansDefilement: dialogue.scrollWidth <= dialogue.clientWidth + 1, lignesSansDebordement: lignes.every((ligne) => ligne.scrollWidth <= ligne.clientWidth + 1) };
    }""")
    ok("380 PX : les 34 lignes de fiches et leurs messages ne débordent pas", geo_liste_380["nombre"] == 34 and geo_liste_380["sansDefilement"] and geo_liste_380["lignesSansDebordement"], geo_liste_380)
    capture(page, "apres-liste-fiches-380")

    page.locator('[data-rubrique="score"]').click(); page.wait_for_timeout(150)
    geo380 = page.evaluate("""() => {
      const dialogue = document.querySelector('[role="dialog"]');
      const sommaire = document.querySelector('[data-colonne-sommaire]').getBoundingClientRect();
      const contenu = document.querySelector('[data-colonne-contenu]').getBoundingClientRect();
      return { auDessus: contenu.top >= sommaire.bottom - 1, sansDefilement: dialogue.scrollWidth <= dialogue.clientWidth + 1, largeurDialogue: dialogue.clientWidth, largeurContenu: dialogue.scrollWidth };
    }""")
    ok("380 PX : le sommaire passe au-dessus du contenu et la fenêtre n'a pas de défilement horizontal", geo380["auDessus"] and geo380["sansDefilement"], geo380)
    capture(page, "apres-fenetre-380")

    # ---------- C3-3 : l'aide au bon endroit ----------
    # FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-3) - six « ? », messages FA-, bulle ⓘ, empilement Détails et 380 px ; les 33 contrôles C3-2 ci-dessus sont inchangés.
    # EN: ADDED - six "?" buttons, FA- messages, ⓘ bubble, Details stacking and 380 px; the 33 C3-2 controls above are unchanged.
    c3 = nav.new_page(viewport={"width": 1150, "height": 1000})
    servir_faux_bungie(c3)
    c3.on("pageerror", lambda e: erreurs.append(str(e)))
    c3.on("console", lambda m: erreurs.append(f"{m.text} {m.location}") if m.type == "error" else None)
    ouvrir(c3)
    c3.get_by_role("tab", name="Build Analyzer", exact=True).click(); c3.wait_for_timeout(250)
    attendus_blocs = {
        "trouver-objet": "Trouver un objet",
        "doctrine": "Doctrine et Élément",
        "mon-build": "Mon Build",
        "artefact": "Artefact",
        "sauvegarde": "Sauvegarde et partage du build",
        "contexte": "0. Contexte du build",
    }
    ids_reels = c3.locator("[data-aide-bloc]").evaluate_all("els => els.map(e => e.getAttribute('data-aide-bloc'))")
    labels_reels = c3.locator("[data-aide-bloc]").evaluate_all("els => Object.fromEntries(els.map(e => [e.getAttribute('data-aide-bloc'), e.getAttribute('aria-label')]))")
    labels_attendus = {id: f"Aide : {libelle}" for id, libelle in attendus_blocs.items()}
    ok("C3-3 · BLOCS : exactement les six « ? » prévus, aucun autre, avec aria-label « Aide : {libellé} »", len(ids_reels) == 6 and set(ids_reels) == set(attendus_blocs) and labels_reels == labels_attendus, {"ids": ids_reels, "labels": labels_reels})
    style_bouton = c3.locator("[data-aide-bloc]").first.evaluate("""e => { const s = getComputedStyle(e); return { largeur: s.width, hauteur: s.height, rayon: s.borderRadius, bordure: s.borderTopColor, fond: s.backgroundColor, couleur: s.color, taille: s.fontSize, graisse: s.fontWeight }; }""")
    ok("C3-3 · BLOCS : bouton rond de 22 × 22 px, bordure #8a939c, fond #0b0f14, texte #cfd6de, 12 px et graisse 600", style_bouton == {"largeur": "22px", "hauteur": "22px", "rayon": "50%", "bordure": "rgb(138, 147, 156)", "fond": "rgb(11, 15, 20)", "couleur": "rgb(207, 214, 222)", "taille": "12px", "graisse": "600"}, style_bouton)

    titre_trouver = c3.locator('section[data-bloc-repliable="trouver-objet"] .bloc__titre')
    aide_trouver = c3.locator('[data-aide-bloc="trouver-objet"]')
    etat_initial = titre_trouver.get_attribute("aria-expanded")
    aide_trouver.scroll_into_view_if_needed(); capture(c3, "c3-3-trouver-objet-deplie-1150")
    aide_trouver.click(); c3.locator('[data-definition-lexique="etiquettes-recherche"]').wait_for()
    definition_trouver = c3.locator('[data-definition-lexique="etiquettes-recherche"] h3').inner_text()
    etat_deplie_apres = titre_trouver.get_attribute("aria-expanded")
    c3.keyboard.press("Escape"); c3.wait_for_timeout(200)
    titre_trouver.click(); c3.wait_for_timeout(500)
    etat_replie_avant = titre_trouver.get_attribute("aria-expanded")
    aide_trouver.scroll_into_view_if_needed(); capture(c3, "c3-3-trouver-objet-replie-1150")
    aide_trouver.click(); c3.locator('[data-definition-lexique="etiquettes-recherche"]').wait_for()
    etat_replie_apres = titre_trouver.get_attribute("aria-expanded")
    ok("C3-3 · TROUVER-OBJET : « ? » ouvre « Étiquettes de recherche » sans changer l'état, déplié puis replié", etat_initial == "true" and etat_deplie_apres == "true" and etat_replie_avant == "false" and etat_replie_apres == "false" and definition_trouver == "Étiquettes de recherche", {"etats": [etat_initial, etat_deplie_apres, etat_replie_avant, etat_replie_apres], "definition": definition_trouver})
    c3.keyboard.press("Escape"); c3.wait_for_timeout(200)

    aide_contexte = c3.locator('[data-aide-bloc="contexte"]')
    aide_contexte.scroll_into_view_if_needed(); capture(c3, "c3-3-contexte-piliers-1150")
    aide_contexte.click(); c3.locator("[data-fenetre-aide]").wait_for()
    score_actif = c3.locator('[data-rubrique="score"]').get_attribute("aria-current")
    ok("C3-3 · CONTEXTE : « ? » ouvre l'aide sur « Comprendre le score »", c3.get_by_role("dialog", name="Aide", exact=True).count() == 1 and score_actif == "true" and "Comprendre le score" in c3.locator("[data-fenetre-aide]").inner_text(), score_actif)
    c3.keyboard.press("Escape"); c3.wait_for_timeout(200)

    c3.locator("[data-info-score]").first.click()
    dialogue_info = c3.get_by_role("dialog", name="Ce que mesure ce score", exact=True)
    dialogue_info.wait_for()
    lien_info = c3.locator("[data-en-savoir-plus-score]")
    texte_lien_info = lien_info.inner_text()
    capture(c3, "c3-3-info-score-1150")
    lien_info.click(); c3.locator("[data-fenetre-aide]").wait_for(); c3.wait_for_timeout(200)
    dialogues_apres_info = c3.get_by_role("dialog").count()
    ok("C3-3 · ⓘ : le lien « En savoir plus : Comprendre le score » ferme la fenêtre info et laisse UN seul dialog, l'aide sur score", texte_lien_info == "En savoir plus : Comprendre le score" and dialogue_info.count() == 0 and dialogues_apres_info == 1 and c3.locator('[data-rubrique="score"]').get_attribute("aria-current") == "true", {"texte": texte_lien_info, "info": dialogue_info.count(), "dialogues": dialogues_apres_info})
    capture(c3, "c3-3-aide-score-1150")
    c3.keyboard.press("Escape"); c3.wait_for_timeout(200)

    c3.set_viewport_size({"width": 380, "height": 1000}); c3.wait_for_timeout(400)
    tout = c3.locator("[data-tout-replier]")
    if tout.count() and tout.inner_text().strip() == "Tout replier":
        tout.click(); c3.wait_for_timeout(600)
    geo380 = c3.evaluate("""() => {
      const intersecte = (a, b) => !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
      return [...document.querySelectorAll('section[data-bloc-repliable]')].map(s => {
        const titre = s.querySelector('.bloc__titre'), aide = s.querySelector('[data-aide-bloc]'), droite = s.querySelector('[data-a-droite]');
        const elements = [titre, aide, droite].filter(Boolean).map(e => ({ e, r: e.getBoundingClientRect() }));
        let chevauche = false;
        for (let i = 0; i < elements.length; i++) for (let j = i + 1; j < elements.length; j++) if (intersecte(elements[i].r, elements[j].r)) chevauche = true;
        const rA = aide?.getBoundingClientRect(), rS = s.getBoundingClientRect();
        return { id: s.getAttribute('data-bloc-repliable'), aide: !!aide, visible: aide ? !!(aide.offsetWidth || aide.offsetHeight) : true, horsEcran: aide ? rA.left < -1 || rA.right > innerWidth + 1 : false, sectionHorsEcran: rS.right > innerWidth + 1, chevauche };
      });
    }""")
    ok("C3-3 · 380 PX : les six « ? » restent visibles et dans l'écran, sans chevaucher titre/note ni déborder les onze blocs", len(geo380) == 11 and sum(1 for e in geo380 if e["aide"]) == 6 and all(e["visible"] and not e["horsEcran"] and not e["sectionHorsEcran"] and not e["chevauche"] for e in geo380), geo380)
    for id in attendus_blocs:
        c3.locator(f'section[data-bloc-repliable="{id}"]').scroll_into_view_if_needed(); c3.wait_for_timeout(120)
        capture(c3, f"c3-3-{id}-380")
    c3.context.close()

    messages = nav.new_page(viewport={"width": 1150, "height": 1000})
    servir_faux_bungie(messages)
    messages.on("pageerror", lambda e: erreurs.append(str(e)))
    messages.on("console", lambda m: erreurs.append(f"{m.text} {m.location}") if m.type == "error" else None)
    ouvrir(messages, "?messages=1")
    message_action = messages.locator('[data-messages-test] [data-code-defaut="FA-CNX-01"]')
    message_info = messages.locator('[data-messages-test] [data-code-defaut="FA-MAN-05"]')
    geo_messages = messages.evaluate("""() => {
      const action = document.querySelector('[data-messages-test] [data-code-defaut="FA-CNX-01"]');
      const info = document.querySelector('[data-messages-test] [data-code-defaut="FA-MAN-05"]');
      const bouton = [...action.querySelectorAll('button')].find(b => b.textContent.trim() === 'Se reconnecter');
      const lien = action.querySelector('[data-en-savoir-plus]'), lienInfo = info.querySelector('[data-en-savoir-plus]');
      const rB = bouton.getBoundingClientRect(), rL = lien.getBoundingClientRect(), s = getComputedStyle(lien);
      return { ecart: rL.left - rB.right, memeLigne: Math.abs((rL.top + rL.height / 2) - (rB.top + rB.height / 2)) < 2, infoSeul: lienInfo.parentElement.children.length === 1 && lienInfo.parentElement.textContent.trim() === 'En savoir plus', couleur: s.color, souligne: s.textDecorationLine.includes('underline'), hauteurMin: s.minHeight };
    }""")
    ok("C3-3 · MESSAGES FA- : « En savoir plus » est à droite de l'action (12 px, même ligne), seul sans action, avec le style lien #93b4f9 souligné de 22 px min", abs(geo_messages["ecart"] - 12) <= 1 and geo_messages["memeLigne"] and geo_messages["infoSeul"] and geo_messages["couleur"] == "rgb(147, 180, 249)" and geo_messages["souligne"] and geo_messages["hauteurMin"] == "22px", geo_messages)
    capture_element(messages.locator("[data-messages-test]"), "c3-3-messages-fa-1150")
    message_action.locator("[data-en-savoir-plus]").click(); messages.locator('[data-fiche-aide-ouverte="FA-CNX-01"]').wait_for()
    ouvre_cnx = messages.locator('[data-fiche-aide-ouverte="FA-CNX-01"]').count() == 1 and messages.get_by_role("dialog").count() == 1
    messages.keyboard.press("Escape"); messages.wait_for_timeout(200)
    message_info.locator("[data-en-savoir-plus]").click(); messages.locator('[data-fiche-aide-ouverte="FA-MAN-05"]').wait_for()
    ouvre_man = messages.locator('[data-fiche-aide-ouverte="FA-MAN-05"]').count() == 1 and messages.get_by_role("dialog").count() == 1
    ok("C3-3 · MESSAGES FA- : les liens ouvrent les fiches FA-CNX-01 (avec action) et FA-MAN-05 (sans action)", ouvre_cnx and ouvre_man, {"CNX-01": ouvre_cnx, "MAN-05": ouvre_man})
    messages.keyboard.press("Escape"); messages.wait_for_timeout(200); messages.context.close()

    details_page = nav.new_page(viewport={"width": 1150, "height": 1000})
    servir_faux_bungie(details_page)
    details_page.on("pageerror", lambda e: erreurs.append(str(e)))
    details_page.on("console", lambda m: erreurs.append(f"{m.text} {m.location}") if m.type == "error" else None)
    details_page.goto(URL_INVENTAIRE + "?fenetre=a2&aide=1"); details_page.wait_for_function("window.__pret===true")
    fenetre = details_page.locator("[data-fenetre-details]"); fenetre.wait_for(); details_page.wait_for_timeout(400)
    details_page.evaluate("window.__bungie.echecs = ['DestinyNoRoomInDestination']")
    fenetre.locator('[data-transfert-bouton="a2"]').click(); details_page.wait_for_timeout(150)
    details_page.locator('[data-fenetre-details] [data-transfert]').get_by_role("button", name="Titan", exact=True).click(); details_page.wait_for_timeout(100)
    details_page.get_by_role("button", name="Confirmer", exact=True).click()
    message_details = fenetre.locator('[data-code-defaut="FA-INV-02"]'); message_details.wait_for(timeout=8000)
    capture(details_page, "c3-3-details-message-1150")
    message_details.locator("[data-en-savoir-plus]").click(); details_page.locator("[data-fenetre-aide]").wait_for(); details_page.wait_for_timeout(250)
    empilement = details_page.evaluate("""() => {
      const details = document.querySelector('[data-fenetre-details]'), aide = document.querySelector('[role="dialog"][aria-label="Aide"]');
      return { detailsVisible: !!details && details.getClientRects().length > 0, aideVisible: !!aide && aide.getClientRects().length > 0, dialogues: document.querySelectorAll('[role="dialog"]').length, auDessus: aide ? Number(getComputedStyle(aide.parentElement).zIndex) > Number(getComputedStyle(details).zIndex) : false, fiche: !!document.querySelector('[data-fiche-aide-ouverte="FA-INV-02"]') };
    }""")
    ok("C3-3 · DÉTAILS : « En savoir plus » ouvre la fiche FA-INV-02 AU-DESSUS de la vraie fenêtre, qui reste ouverte (deux dialogs)", all(empilement.values()) and empilement["dialogues"] == 2, empilement)
    capture(details_page, "c3-3-details-aide-1150")
    details_page.keyboard.press("Escape"); details_page.wait_for_timeout(300)
    ok("C3-3 · DÉTAILS : Échap ferme SEULEMENT l'aide ; la fenêtre Détails et son message FA- restent ouverts", details_page.locator("[data-fenetre-aide]").count() == 0 and fenetre.is_visible() and message_details.is_visible(), {"aide": details_page.locator("[data-fenetre-aide]").count(), "details": fenetre.is_visible(), "message": message_details.is_visible()})
    # FR : ⚠️ CHANGÉ (30/12/2026, ergonomie, C3 corrections chasse) - #1 : depuis les mêmes Détails, le Changelog doit être visible au centre et contenir le focus, puis Échap ne ferme que lui.
    # EN: CHANGED - bug-hunt #1: from the same Details, Changelog must be visible at its center and focused, then Escape closes only it.
    message_details.locator("[data-en-savoir-plus]").click(); details_page.locator("[data-fenetre-aide]").wait_for(); details_page.wait_for_timeout(200)
    details_page.locator('[data-rubrique="nouveautes"]').click(); details_page.locator("[data-voir-changelog]").click()
    details_page.locator("[data-changelog]").wait_for(); details_page.wait_for_timeout(250)
    capture(details_page, "c3-corrections-changelog-details-1150")
    empilement_changelog = details_page.evaluate("""() => {
      const boite = document.querySelector('[data-changelog]');
      if (!boite) return { visible: false, auCentre: false, focus: false };
      const r = boite.getBoundingClientRect();
      const element = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { visible: boite.getClientRects().length > 0 && getComputedStyle(boite).visibility === 'visible', auCentre: !!element && boite.contains(element), focus: boite.contains(document.activeElement), zIndex: Number(getComputedStyle(boite.parentElement).zIndex) };
    }""")
    ok("C3 corrections · #1 : le Changelog ouvert depuis l'aide est visible au-dessus des Détails et contient le focus", empilement_changelog["visible"] and empilement_changelog["auCentre"] and empilement_changelog["focus"], empilement_changelog)
    details_page.keyboard.press("Escape"); details_page.locator("[data-changelog]").wait_for(state="detached"); details_page.wait_for_timeout(200)
    ok("C3 corrections · #1 : Échap ferme le Changelog sans fermer la fenêtre Détails ni son message FA-", details_page.locator("[data-changelog]").count() == 0 and fenetre.is_visible() and message_details.is_visible(), {"changelog": details_page.locator("[data-changelog]").count(), "details": fenetre.is_visible(), "message": message_details.is_visible()})
    details_page.context.close()

    ok("aucune erreur JavaScript ou console (pageerror/console)", len(erreurs) == 0, erreurs[:5])
    nav.close()

print(f"\n{sum(res)}/{len(res)} contrôles réussis")
sys.exit(0 if all(res) else 1)
