# FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B5.4) - TEST D'INTERFACE de l'espace « Compte » (5ᵉ onglet) : vrai PageCompte + vrai sélecteur + vraie barre « Prêt ».
# Contrôles : (1) le bouton « Compte » est le 5ᵉ du sélecteur et s'allume sur la vue compte ; (2) rubrique par défaut Carrière ; (3) rubrique Connexion : ligne compte
# avec la bonne plateforme (3 = « Steam », type inconnu = « plateforme inconnue »), « Déconnexion », et sur le site seulement « Télécharger l'application » ;
# (4) l'interrupteur de diagnostic n'est PAS en pied de page (contrôle de code) — dans Compte › Connexion en build dev (propriétaire/dev), absent sinon ;
# (5) « Déconnexion » remet la barre « Prêt » sur « Connexion à Bungie » ; (6) setVue("carriere")/("accomplissements") (via window.__changerVue) ouvre Compte sur la bonne rubrique ;
# (7) non connecté : message de prérequis « voir votre compte ». Aucun appel réseau réel.
# Depuis la racine : node tests/ui/build.mjs compte && node tests/ui/build.mjs compte dev && python3 tests/ui/compte.py
# EN: UI test of the Account space (5th tab): tab lit, default rubric, Connection rubric content, logout → bar back to "Connexion à Bungie", legacy vue values, signed-out fallback.
import glob, os, re, subprocess, sys
from playwright.sync_api import sync_playwright
racine = os.getcwd()
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
SORTIE = "file://" + racine + "/tests/ui/_sortie/"
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:420]) if (detail and not cond) else "")
lire = lambda f: open(f"{racine}/{f}", encoding="utf-8").read()
subprocess.run(["node", "tests/ui/build.mjs", "compte"], capture_output=True, text=True, cwd=racine)
subprocess.run(["node", "tests/ui/build.mjs", "compte", "dev"], capture_output=True, text=True, cwd=racine)

# ---------- 0. code source ----------
sel, dash, pc = lire("src/components/SelecteurVues.tsx"), lire("src/pages/DashboardPage.tsx"), lire("src/components/PageCompte.tsx")
sans_com = lambda t: re.sub(r"//[^\n]*", "", re.sub(r"/\*.*?\*/", "", t, flags=re.S))
ok("CODE : sélecteur — CINQ onglets, « compte » EN DERNIER ({ valeur: \"compte\", libelle: \"Compte\" }) ; VueApp gagne \"compte\"",
   len(re.findall(r'\{ valeur: "', sel)) == 5 and 'valeur: "compte", libelle: "Compte"' in sel and '"compte"' in sans_com(sel).split("VueApp =")[1].split(";")[0])
ok("CODE : PageCompte — tablist « Rubriques du compte » avec les 3 BoutonVue du catalogue (selecteur.carriere-large / selecteur.accomplissements / selecteur.connexion-large, role=tab + aria-selected), BlocRepliable id=\"connexion-compte\", BoutonAction actions.deconnexion « Déconnexion », RappelAppliPC, InterrupteurModeDiagnostic, et non connecté → MessagePr requis compteManquant quoi=\"voir votre compte\"",
   'aria-label="Rubriques du compte"' in pc and 'cle="selecteur.carriere-large"' in pc and 'cle="selecteur.accomplissements"' in pc and 'cle="selecteur.connexion-large"' in pc and 'id="connexion-compte"' in pc and 'id="actions.deconnexion"' in pc and "<RappelAppliPC" in pc and "<InterrupteurModeDiagnostic" in pc and 'compteManquant quoi="voir votre compte"' in pc and "plateformeDe" in pc)
ok("CODE : DashboardPage monte <PageCompte> pour la vue « compte », aiguille les valeurs legacy carriere/accomplissements (changerVue), et NE rend PLUS <InterrupteurModeDiagnostic> (parti dans PageCompte)",
   # ⚠️ CHANGÉ (15/12/2026, lot B, B6.1) : assertion adaptée — changerVue navigue vers cheminDeVue(v) au lieu de setVue("compte").
   "<PageCompte" in dash and "changerVue" in sans_com(dash) and 'navigate(cheminDeVue(v))' in sans_com(dash) and "<InterrupteurModeDiagnostic" not in sans_com(dash) and 'import InterrupteurModeDiagnostic' not in sans_com(dash))
ok("CODE : mapping des plateformes (1 Xbox, 2 PlayStation, 3 Steam, 5 Stadia, 6 Epic Games, 10 Demon, 254 Bungie.net, autre « plateforme inconnue »)",
   all(x in pc for x in ['case 1: return "Xbox"', 'case 2: return "PlayStation"', 'case 3: return "Steam"', 'case 5: return "Stadia"', 'case 6: return "Epic Games"', 'case 10: return "Demon"', 'case 254: return "Bungie.net"', 'return "plateforme inconnue"']))

def ouvrir(pg, params=""):
    pg.goto(SORTIE + "compte.html" + params); pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(500)

with sync_playwright() as p:
    nav = p.chromium.launch(executable_path=chrome, args=["--no-sandbox", "--disable-dev-shm-usage"]) if chrome else p.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
    pg = nav.new_page(viewport={"width": 1150, "height": 1000}); erreurs = []; pg.on("pageerror", lambda e: erreurs.append(str(e)))

    # ---------- 1. non connecté ----------
    ouvrir(pg, "?deconnecte=1")
    ok("NON CONNECTÉ : la barre « Prêt » affiche le bouton charte « Connexion à Bungie » ; le sélecteur a CINQ onglets (compte 5ᵉ)",
      pg.locator('[data-barre-pret] button[aria-label="Connexion à Bungie"]').count() == 1 and [e for e in pg.locator(".selecteur-vues .bouton-vue").all_inner_texts()] is not None and pg.evaluate("() => [...document.querySelectorAll('.selecteur-vues .bouton-vue')].map((e) => e.dataset.vue)") == ["analyseur", "loadouts", "forge", "bibliotheque", "compte"])
    pg.get_by_role("tab", name="Compte").click(); pg.wait_for_timeout(300)
    # ⚠️ CHANGÉ (15/12/2026, lot B, B5.2) : non connecté, PageCompte rend le message de prérequis SANS le wrapper data-vue="compte".
    ok("NON CONNECTÉ : l'espace Compte affiche le message de prérequis « voir votre compte » (pas de rubriques)",
      pg.locator('[data-prerequis="compte"]').count() == 1 and "voir votre compte" in pg.locator('[data-prerequis="compte"]').inner_text() and pg.locator("[data-rubriques-compte]").count() == 0)

    # ---------- 2. connecté : onglet Compte allumé, rubrique Carrière par défaut ----------
    ouvrir(pg)
    pg.get_by_role("tab", name="Compte").click(); pg.wait_for_timeout(400)
    g = pg.evaluate("""() => ({ ongletCompteActif: ([...document.querySelectorAll('.selecteur-vues .bouton-vue')].find((e) => e.dataset.vue === 'compte') || { getAttribute: () => null }).getAttribute('data-actif'),
      rubriques: [...document.querySelectorAll('[data-rubriques-compte] button')].map((e) => ({ label: e.getAttribute('aria-label'), role: e.getAttribute('role'), sel: e.getAttribute('aria-selected'), actif: e.getAttribute('data-actif') })),
      region: (document.querySelector('[role=region][aria-label="Carrière"]') || { getAttribute: () => null }).getAttribute('aria-label') })""")
    ok("CONNECTÉ : clic sur l'onglet « Compte » (5ᵉ) → il s'allume (data-actif=\"true\") et l'espace Compte s'ouvre sur la RUBRIQUE CARRIÈRE PAR DÉFAUT (3 onglets role=tab, Carrière aria-selected=\"true\", région « Carrière » affichée)",
      g["ongletCompteActif"] == "true" and [r["label"] for r in g["rubriques"]] == ["Carrière", "Accomplissements", "Connexion"] and all(r["role"] == "tab" for r in g["rubriques"]) and g["rubriques"][0]["sel"] == "true" and g["region"] == "Carrière", g)

    # ---------- 3. rubrique Connexion : ligne compte (Steam), Déconnexion, rappel site, pas de diagnostic hors dev ----------
    pg.get_by_role("tab", name="Connexion").click(); pg.wait_for_timeout(300)
    ligne = pg.locator("[data-ligne-compte]").inner_text() if pg.locator("[data-ligne-compte]").count() else ""
    ok("RUBRIQUE CONNEXION : la ligne compte affiche « Orygamer#4497 · Steam · 3 personnage(s) lu(s) » (membershipType 3 = « Steam »), le bouton charte « Déconnexion », et sur le site le rappel « Télécharger l'application » (lien data-lien-appli-pc) ; PAS d'interrupteur de diagnostic hors dev (jeton factice ≠ propriétaire)",
      ligne == "Orygamer#4497 · Steam · 3 personnage(s) lu(s)" and pg.get_by_role("button", name="Déconnexion").count() == 1 and pg.locator("[data-rappel-appli-pc]").count() == 1 and pg.locator("[data-lien-appli-pc]").count() == 1 and pg.locator("[data-pied-diagnostic]").count() == 0, {"ligne": ligne, "diag": pg.locator("[data-pied-diagnostic]").count()})

    # ---------- 4. plateforme inconnue ----------
    ouvrir(pg, "?type-inconnu=1"); pg.get_by_role("tab", name="Compte").click(); pg.wait_for_timeout(200)
    pg.get_by_role("tab", name="Connexion").click(); pg.wait_for_timeout(300)
    ligne2 = pg.locator("[data-ligne-compte]").inner_text() if pg.locator("[data-ligne-compte]").count() else ""
    ok("RUBRIQUE CONNEXION (?type-inconnu=1) : membershipType inconnu → « plateforme inconnue » dans la ligne compte",
      ligne2 == "Orygamer#4497 · plateforme inconnue · 3 personnage(s) lu(s)", ligne2)

    # ---------- 5. « Déconnexion » remet la barre sur « Connexion à Bungie » ----------
    ouvrir(pg); pg.get_by_role("tab", name="Compte").click(); pg.wait_for_timeout(200)
    pg.get_by_role("tab", name="Connexion").click(); pg.wait_for_timeout(300)
    pg.get_by_role("button", name="Déconnexion").click(); pg.wait_for_timeout(400)
    ok("« DÉCONNEXION » : la barre « Prêt » repasse sur « Connexion à Bungie » et l'espace Compte affiche le prérequis « voir votre compte »",
      pg.locator('[data-barre-pret] button[aria-label="Connexion à Bungie"]').count() == 1 and pg.locator('[data-prerequis="compte"]').count() == 1 and "voir votre compte" in pg.locator('[data-prerequis="compte"]').inner_text() and "deconnexion" in pg.evaluate("window.__clics"))

    # ---------- 6. valeurs legacy setVue("carriere")/("accomplissements") → Compte sur la bonne rubrique ----------
    ouvrir(pg); pg.evaluate("window.__changerVue('carriere')"); pg.wait_for_timeout(300)
    g1 = pg.evaluate("""() => ({ actif: ([...document.querySelectorAll('.selecteur-vues .bouton-vue')].find((e) => e.dataset.vue === 'compte') || { getAttribute: () => null }).getAttribute('data-actif'), rubrique: [...document.querySelectorAll('[data-rubriques-compte] button')].filter((e) => e.getAttribute('aria-selected') === 'true').map((e) => e.getAttribute('aria-label')), region: (document.querySelector('[role=region]') || { getAttribute: () => null }).getAttribute('aria-label') })""")
    pg.evaluate("window.__changerVue('accomplissements')"); pg.wait_for_timeout(300)
    g2 = pg.evaluate("""() => ({ rubrique: [...document.querySelectorAll('[data-rubriques-compte] button')].filter((e) => e.getAttribute('aria-selected') === 'true').map((e) => e.getAttribute('aria-label')), region: (document.querySelector('[role=region][aria-label="Accomplissements"]') || { getAttribute: () => null }).getAttribute('aria-label') })""")
    ok("VALEURS LEGACY : __changerVue(\"carriere\") → vue « compte » (onglet allumé) rubrique Carrière ; __changerVue(\"accomplissements\") → rubrique Accomplissements (région « Accomplissements » affichée)",
      g1["actif"] == "true" and g1["rubrique"] == ["Carrière"] and g2["rubrique"] == ["Accomplissements"] and g2["region"] == "Accomplissements", (g1, g2))
    # ⚠️ AJOUT (15/12/2026, lot B, B5.2, revue #95) : la rubrique ne doit PLUS rester bloquée sur « accomplissements » — un clic sur « Connexion » affiche bien la rubrique Connexion.
    pg.get_by_role("tab", name="Connexion").click(); pg.wait_for_timeout(300)
    g3 = pg.evaluate("""() => ({ rubrique: [...document.querySelectorAll('[data-rubriques-compte] button')].filter((e) => e.getAttribute('aria-selected') === 'true').map((e) => e.getAttribute('aria-label')), ligne: (document.querySelector('[data-ligne-compte]') || { textContent: '' }).textContent })""")
    ok("RUBRIQUE NON BLOQUÉE (revue #95) : après __changerVue(\"accomplissements\"), un clic sur « Connexion » affiche bien la rubrique Connexion (aria-selected=\"true\", ligne compte présente)",
      g3["rubrique"] == ["Connexion"] and "personnage(s) lu(s)" in g3["ligne"], g3)

    # ---------- 7. hors site : pas de « Télécharger l'application » ----------
    ouvrir(pg, "?hors-site=1"); pg.get_by_role("tab", name="Compte").click(); pg.wait_for_timeout(200)
    pg.get_by_role("tab", name="Connexion").click(); pg.wait_for_timeout(300)
    ok("HORS SITE (?hors-site=1, appli installée) : le rappel « Télécharger l'application » est ABSENT de la rubrique Connexion (ligne compte et « Déconnexion » présents)",
      pg.locator("[data-rappel-appli-pc]").count() == 0 and pg.locator("[data-ligne-compte]").count() == 1 and pg.get_by_role("button", name="Déconnexion").count() == 1)

    # ---------- 8. build dev : interrupteur de diagnostic dans Compte › Connexion ----------
    pg.goto(SORTIE + "compte-dev.html"); pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(500)
    pg.get_by_role("tab", name="Compte").click(); pg.wait_for_timeout(200)
    pg.get_by_role("tab", name="Connexion").click(); pg.wait_for_timeout(300)
    ok("BUILD DEV (compte-dev) : l'interrupteur de diagnostic (🔧 Outils de diagnostic) EST présent dans Compte › Connexion (condition du composant inchangée : dev = toujours actif)",
      pg.locator("[data-pied-diagnostic]").count() == 1 and "Outils de diagnostic" in pg.locator("[data-pied-diagnostic]").inner_text())

    ok("aucune erreur JavaScript", len(erreurs) == 0, erreurs[:3])
    nav.close()
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
