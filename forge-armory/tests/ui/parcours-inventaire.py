# FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B3.5) - PARCOURS « inventaire partagé » : avec le fournisseur (DashboardPage complet, `?parcours=connexion`), ouvrir Build Analyzer, Forge › Armes, Forge › Armures, Forge › Optimiseur et Forge › Souhaits ne fait qu'UN SEUL appel de lecture d'inventaire (`window.__lecturesInventaire`, compteur ajouté au faux Bungie en B3.5). Un équipement RÉUSSI déclenche exactement UNE relecture ; un équipement ANNULÉ n'en déclenche aucune (et 0 écriture). Aucun appel réseau réel. Depuis la racine : python3 tests/ui/parcours-inventaire.py   (le test construit lui-même la page)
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
        q.click('[data-objet-logo="optimiseur"]'); q.wait_for_timeout(400)
        q.click('[data-sous-menu="souhaits"]'); q.wait_for_timeout(400)
        q.click('[data-vue="analyseur"]'); q.wait_for_timeout(400)
        ok("Build Analyzer + Forge (Armes, Armures, Optimiseur) + Souhaits ouverts : UNE SEULE lecture d'inventaire au total", lectures(q) == 1, lectures(q))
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
        ok("aucune erreur JavaScript", len(erreurs) == 0, erreurs[:3])
        b.close()
except Exception:
    traceback.print_exc(); res.append(False)
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
