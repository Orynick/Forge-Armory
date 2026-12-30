# FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B3.5) - PARCOURS « inventaire partagé » : avec le fournisseur (DashboardPage complet, `?parcours=connexion`), ouvrir Build Analyzer, Forge › Armes, Forge › Armures, la vue Optimiseur (bouton « Optimiseur » de Mon Build, ⚠️ CHANGÉ 28/12/2026 C2-9b1 : l'optimiseur n'est plus dans la Forge) et Forge › Souhaits ne fait qu'UN SEUL appel de lecture d'inventaire (`window.__lecturesInventaire`, compteur ajouté au faux Bungie en B3.5). Un équipement RÉUSSI déclenche exactement UNE relecture ; un équipement ANNULÉ n'en déclenche aucune (et 0 écriture). Aucun appel réseau réel. Depuis la racine : python3 tests/ui/parcours-inventaire.py   (le test construit lui-même la page)
# EN: "shared inventory" parcours: with the provider, opening Build Analyzer, Forge › Weapons, Forge › Armor, Forge › Optimizer and Forge › Wishlist makes only ONE inventory read; a successful equip triggers exactly ONE re-read; a cancelled equip triggers none.
import glob, os, subprocess, sys, traceback
from playwright.sync_api import sync_playwright
racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "parcours"], capture_output=True).returncode != 0: print("❌ construction impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:500]) if (detail and not cond) else "")
def lectures(q): return q.evaluate("window.__lecturesInventaire ?? 0")
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
        q = b.new_context(viewport={"width": 1150, "height": 1000}).new_page()
        erreurs = []
        q.on("pageerror", lambda e: (erreurs.append(str(e)), print("PAGEERROR:", str(e)[:300])))
        q.goto("file://" + racine + "/tests/ui/_sortie/parcours.html?parcours=connexion")
        q.wait_for_function("window.__pret===true"); q.wait_for_timeout(300)
        # le fournisseur lit l'inventaire UNE fois dès que compte + manifest sont prêts (auto A4/B2/B3)
        q.wait_for_function("(window.__lecturesInventaire ?? 0) >= 1", timeout=20000)
        ok("CONNECTÉ + MANIFEST PRÊT : l'inventaire partagé se lit TOUT SEUL, une seule lecture", lectures(q) == 1, lectures(q))
        # ---------- navigation dans les 5 vues : toujours UNE seule lecture ----------
        q.click('[data-vue="analyseur"]'); q.wait_for_timeout(400)
        q.click('[data-vue="forge"]'); q.wait_for_timeout(300)
        q.click('[data-sous-menu="inventaire"]'); q.wait_for_timeout(200)
        q.click('[data-objet-logo="armes"]'); q.wait_for_timeout(400)
        q.click('[data-objet-logo="armures"]'); q.wait_for_timeout(400)
        # ⚠️ CHANGÉ (28/12/2026, ergonomie lot C2, C2-9b1) : l'optimiseur a quitté la Forge — on l'ouvre par le bouton « Optimiseur » de Mon Build (vue `optimiseur`), qui lit le MÊME inventaire partagé.
        q.click('[data-vue="analyseur"]'); q.wait_for_timeout(400)
        q.click('[data-ouvrir-optimiseur]'); q.wait_for_timeout(600)
        # ⚠️ CHANGÉ (28/12/2026, C2-9b1) : sans classe choisie dans Mon Build, le groupe de mode n'apparaît pas (message « Choisissez d'abord une classe… ») — le choix du mode est testé dans page-optimiseur.py. / EN: without a chosen class the mode group is hidden; covered in page-optimiseur.py.
        ok("VUE OPTIMISEUR (bouton « Optimiseur » de Mon Build, ⚠️ C2-9b1) : la page optimiseur fusionnée s'ouvre (data-page-optimiseur, inventaire partagé déjà prêt, message de classe), TOUJOURS une seule lecture", q.locator("[data-page-optimiseur]").count() == 1 and "Choisissez d'abord une classe" in q.locator("[data-page-optimiseur]").inner_text() and lectures(q) == 1, lectures(q))
        q.click('[data-vue="forge"]'); q.wait_for_timeout(300)
        q.click('[data-sous-menu="souhaits"]'); q.wait_for_timeout(400)
        q.click('[data-vue="analyseur"]'); q.wait_for_timeout(400)
        ok("Build Analyzer + Forge (Armes, Armures, Souhaits) + vue Optimiseur ouverts : UNE SEULE lecture d'inventaire au total", lectures(q) == 1, lectures(q))
        # ---------- équipement ANNULÉ : aucune relecture, 0 écriture ----------
        # ⚠️ CHANGÉ (15/12/2026, lot B, B3.5) : dans la page connexion, la carte « Mon Build » n'a pas de bouton Équiper : le contrôle passe par Forge › Armes (InventaireArmes, qui branche onAppliqueEnJeu → marquerPerime) → carte w1 → Détails → perk 6903 simulée → « Appliquer en jeu ».
        q.click('[data-vue="forge"]'); q.wait_for_timeout(300)
        q.click('[data-sous-menu="inventaire"]'); q.wait_for_timeout(200)
        q.click('[data-objet-logo="armes"]'); q.wait_for_timeout(400)
        q.wait_for_selector('[data-arme-possedee="w1"]', timeout=8000)
        ok("FORGE › ARMES : la carte de « w1 » (Fusil à paliers) vient de l'inventaire PARTAGÉ (toujours 1 lecture)", lectures(q) == 1, lectures(q))
        q.click('[data-arme-possedee="w1"]')
        q.wait_for_selector('div[role="dialog"]', timeout=8000)
        q.locator('div[role="dialog"] button[data-perk="6903"]').click()   # simule la perk 6903 (Canon Y)
        q.wait_for_timeout(500)
        bouton_appliquer = q.locator('div[role="dialog"] [data-appliquer-en-jeu]')
        ok("DÉTAILS : avec une simulation active, « Appliquer en jeu » apparaît", bouton_appliquer.count() >= 1)
        bouton_appliquer.first.click()
        q.wait_for_selector("[data-confirmer-en-jeu]", timeout=8000)
        modale = q.locator('div[role="dialog"].fa-encart--enjeu').last
        ok("SÉCURITÉ : 0 écriture tant que la confirmation n'est pas cliquée", q.evaluate("window.__ecrituresBungie ?? 0") == 0, q.evaluate("window.__ecrituresBungie ?? 0"))
        modale.locator('button:has-text("Annuler")').click()
        q.wait_for_function("document.querySelectorAll('div[role=dialog].fa-encart--enjeu').length === 0", timeout=5000)
        q.wait_for_timeout(600)
        ok("ÉQUIPEMENT ANNULÉ : 0 écriture Bungie et AUCUNE relecture (toujours 1 lecture)", q.evaluate("window.__ecrituresBungie ?? 0") == 0 and lectures(q) == 1, { "lectures": lectures(q), "ecritures": q.evaluate("window.__ecrituresBungie ?? 0") })
        # ---------- équipement RÉUSSI : exactement UNE relecture ----------
        q.locator('div[role="dialog"] [data-appliquer-en-jeu]').first.click()   # la simulation est toujours active
        q.wait_for_selector("[data-confirmer-en-jeu]", timeout=8000)
        q.locator("[data-confirmer-en-jeu]").first.click()
        q.wait_for_function("(window.__ecrituresBungie ?? 0) >= 1", timeout=8000)
        q.wait_for_function("(window.__lecturesInventaire ?? 0) >= 2", timeout=8000)
        q.wait_for_timeout(800)
        ok("ÉQUIPEMENT RÉUSSI : 1 écriture et EXACTEMENT UNE relecture (2 lectures au total)", q.evaluate("window.__ecrituresBungie ?? 0") == 1 and lectures(q) == 2, { "lectures": lectures(q), "ecritures": q.evaluate("window.__ecrituresBungie ?? 0") })
        # ---------- revue #93 : fermer la modale et la fenêtre Détails ----------
        q.keyboard.press("Escape"); q.wait_for_timeout(300)
        q.keyboard.press("Escape"); q.wait_for_timeout(300)
        q.wait_for_function("document.querySelectorAll('div[role=dialog]').length === 0", timeout=5000)
        # ---------- mettre w1 et w3 dans Mon Build (via Forge › Armes › Détails), sans lecture ni écriture ----------
        for id_piece in ["w1", "w3"]:
            q.click('[data-arme-possedee="%s"]' % id_piece)
            q.wait_for_selector('div[role="dialog"] [data-mettre-dans-build]', timeout=8000)
            q.click('div[role="dialog"] [data-mettre-dans-build]')
            q.wait_for_timeout(300)
            q.keyboard.press("Escape"); q.wait_for_timeout(300)
        q.wait_for_function("document.querySelectorAll('div[role=dialog]').length === 0", timeout=5000)
        ok("METTRE DANS MON BUILD (w1 + w3) : aucune lecture ni écriture en plus", lectures(q) == 2 and q.evaluate("window.__ecrituresBungie ?? 0") == 1, { "lectures": lectures(q), "ecritures": q.evaluate("window.__ecrituresBungie ?? 0") })
        # ---------- revue #93 : équiper UNE pièce depuis Mon Build → UNE relecture + message exact ----------
        q.click('[data-vue="analyseur"]'); q.wait_for_timeout(500)
        # ⚠️ CHANGÉ (15/12/2026, lot B, B3.5, revue #93) : la Forge reste montée (cachée) — on cible le <li> VISIBLE de Mon Build. On équipe « w3 » (Arc d'essai, au Coffre) et PAS w1 : w1 est DÉJÀ équipée sur le Titan, equiperObjet retourne alors sans aucun POST. / EN: the Forge stays mounted (hidden) — target the VISIBLE <li> of My Build. Equip "w3" (in the vault), NOT w1: w1 is already equipped on the Titan, so equiperObjet returns with no POST.
        carte_w3 = q.locator("li:visible").filter(has_text="Arc d'essai").first
        ok("MON BUILD : la carte de « Arc d'essai » est bien dans le build", carte_w3.count() == 1, q.locator("li").filter(has_text="Arc d'essai").count())
        carte_w3.locator("button").filter(has_text="Équiper").first.click()
        q.wait_for_selector('div[role="dialog"].fa-encart--enjeu', timeout=8000)
        ok("ÉQUIPER UNE PIÈCE : 0 écriture tant que la confirmation « Équiper en jeu » n'est pas cliquée", q.evaluate("window.__ecrituresBungie ?? 0") == 1, q.evaluate("window.__ecrituresBungie ?? 0"))
        q.locator('div[role="dialog"].fa-encart--enjeu button[aria-label="Équiper en jeu"]').first.click()   # ⚠️ AJOUT (15/12/2026, lot B, B3.5, revue #93) : le bouton de confirmation enjeu a un VISUEL (BoutonAction) — le texte est dans aria-label. / EN: the enjeu confirm button is a visual (BoutonAction) — text is in aria-label.
        q.wait_for_function("(window.__ecrituresBungie ?? 0) >= 3", timeout=8000)   # transfert (coffre → Titan) + EquipItem
        q.wait_for_function("(window.__lecturesInventaire ?? 0) >= 3", timeout=8000)
        q.wait_for_timeout(800)
        msg = q.locator("p", has_text="équipé avec succès").first.inner_text() if q.locator("p", has_text="équipé avec succès").count() else ""
        ok("ÉQUIPER UNE PIÈCE RÉUSSI : 2 écritures de plus (transfert + équipement) et EXACTEMENT UNE relecture (3 lectures)", q.evaluate("window.__ecrituresBungie ?? 0") == 3 and lectures(q) == 3, { "lectures": lectures(q), "ecritures": q.evaluate("window.__ecrituresBungie ?? 0") })
        ok("ÉQUIPER UNE PIÈCE : le message de succès est exact (« \"Arc d'essai\" équipé avec succès. » + note éventuelle), sans code ni commentaire", msg.startswith("✅ \"Arc d'essai\" équipé avec succès.") and "marquerPerime" not in msg and "⚠️" not in msg, repr(msg[:200]))
        q.keyboard.press("Escape"); q.wait_for_timeout(300)
        # ---------- revue #93 : équiper le BUILD avec succès partiel (1 réussite, 1 échec) → UNE relecture ----------
        q.evaluate("window.__bungie.echecsEquip = ['DestinyItemNotFound']")   # le PREMIER POST /EquipItem/ échoue
        q.locator('button[aria-label*="Équiper le build en jeu"]').first.click()   # ⚠️ CHANGÉ (15/12/2026, lot B, B3.5, revue #93) : BoutonAction visuel — texte dans aria-label. / EN: visual BoutonAction — text in aria-label.
        q.wait_for_selector('div[role="dialog"].fa-encart--enjeu', timeout=8000)
        q.locator('div[role="dialog"].fa-encart--enjeu button[aria-label="Équiper en jeu"]').first.click()   # ⚠️ AJOUT (15/12/2026, lot B, B3.5, revue #93) : le bouton de confirmation enjeu a un VISUEL (BoutonAction) — le texte est dans aria-label. / EN: the enjeu confirm button is a visual (BoutonAction) — text is in aria-label.
        q.wait_for_function("(window.__lecturesInventaire ?? 0) >= 4", timeout=10000)
        q.wait_for_timeout(800)
        ok("ÉQUIPEMENT DU BUILD EN SUCCÈS PARTIEL (1 équipée, 1 en échec) : EXACTEMENT UNE relecture (4 lectures au total)", lectures(q) == 4, { "lectures": lectures(q), "ecritures": q.evaluate("window.__ecrituresBungie ?? 0") })
        ok("aucune erreur JavaScript", len(erreurs) == 0, erreurs[:3])
        b.close()
except Exception:
    traceback.print_exc(); res.append(False)
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
