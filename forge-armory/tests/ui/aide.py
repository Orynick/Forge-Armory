# FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-2) - TEST D'INTERFACE de la fenêtre d'aide et du bouton « ? Aide » sur le vrai DashboardPage, connecté et non connecté, sans appel réseau réel.
# EN: ADDED - UI test of the help window and "? Help" button on the real DashboardPage, signed in and out, without real network calls.
import glob, os, subprocess, sys
from playwright.sync_api import sync_playwright

racine = os.getcwd()
construction = subprocess.run(["node", "tests/ui/build.mjs", "aide"], capture_output=True, text=True, cwd=racine)
if construction.returncode != 0:
    print(construction.stdout, construction.stderr)
    sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
URL = "file://" + racine + "/tests/ui/_sortie/aide.html"
CAPTURES_DIR = os.environ.get("CAPTURES_DIR")
if CAPTURES_DIR:
    os.makedirs(CAPTURES_DIR, exist_ok=True)
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:500]) if (detail and not cond) else "")
def ouvrir(page, params=""):
    page.goto(URL + params); page.wait_for_function("window.__pret===true"); page.wait_for_timeout(700)
def ouvrir_aide(page):
    page.locator("[data-ouvrir-aide]").click(); page.wait_for_selector("[data-fenetre-aide]"); page.wait_for_timeout(150)
def capture(page, nom):
    if CAPTURES_DIR:
        page.screenshot(path=os.path.join(CAPTURES_DIR, nom + ".png"), animations="disabled")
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
    ok("CRÉDITS DANS L'AIDE : contenu partagé, lien du projet et version", credits_aide.count() == 1 and "Clarity (d2clarity.com)" in credits_aide.inner_text() and credits_aide.locator('a[href="https://github.com/Orynick/Forge-Armory/issues"]').count() == 1 and "Forge Armory 0.13.0-provisoire — site" in credits_aide.inner_text(), credits_aide.inner_text())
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

    ok("aucune erreur JavaScript (pageerror)", len(erreurs) == 0, erreurs[:5])
    nav.close()

print(f"\n{sum(res)}/{len(res)} contrôles réussis")
sys.exit(0 if all(res) else 1)
