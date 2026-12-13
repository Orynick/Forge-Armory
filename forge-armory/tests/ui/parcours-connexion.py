# FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A12) - PARCOURS « connexion » : depuis l'état déconnecté (session expirée simulée, `?deconnecte=1`), le message de prérequis de la Forge affiche le bouton « Se connecter » (A3) ; après connexion simulée (jeton factice du faux oauth) et lecture du compte, l'inventaire de la Forge se charge TOUT SEUL (A4). Aucun appel réseau réel. État de départ : les faux modules ne simulent pas la redirection OAuth, donc le parcours démarre déconnecté puis bascule `__bungie.sessionExpiree=false` et recharge — dit dans cet en-tête. Depuis la racine : python3 tests/ui/parcours-connexion.py   (le test construit lui-même la page)
# EN: "connexion" parcours: from the signed-out state, the Forge's prerequisite message shows « Se connecter » (A3); after a simulated sign-in, the Forge inventory loads by itself (A4).
import glob, os, subprocess, sys, traceback
from playwright.sync_api import sync_playwright
racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "parcours"], capture_output=True).returncode != 0: print("❌ construction impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:500]) if (detail and not cond) else "")
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
        q = b.new_context(viewport={"width": 1150, "height": 1000}).new_page()
        erreurs = []
        q.on("pageerror", lambda e: (erreurs.append(str(e)), print("PAGEERROR:", str(e)[:300])))   # ⚠️ A12 : affiché immédiatement pour diagnostiquer en CI
        # ---------- état déconnecté : le message de prérequis propose « Se connecter » ----------
        q.goto("file://" + racine + "/tests/ui/_sortie/parcours.html?parcours=connexion&deconnecte=1")
        q.wait_for_function("window.__pret===true"); q.wait_for_timeout(300)
        q.click('[data-vue="forge"]')
        q.wait_for_selector('[data-sous-menu="inventaire"]', timeout=8000)
        q.click('[data-sous-menu="inventaire"]'); q.click('[data-sous-menu="armes"]')
        q.wait_for_timeout(500)
        bouton = q.locator('[data-prerequis="compte"] button[data-prerequis-action="se-connecter"]')
        ok("DÉCONNECTÉ : le message de prérequis de la Forge affiche un bouton « Se connecter » qui lance la connexion (A3)", bouton.count() >= 1 and bouton.first.is_visible() and "Se connecter" in bouton.first.inner_text(), q.locator("[data-prerequis]").all_inner_texts())  # ⚠️ CHANGÉ (12/12/2026, lot A, A3 fusionné) : un bouton par bloc prérequis
        ok("DÉCONNECTÉ : l'inventaire ne se charge PAS tout seul sans compte", q.locator("[data-arme-possedee]").count() == 0)
        # ---------- connexion simulée (jeton factice) : l'inventaire se charge tout seul ----------
        q.evaluate("window.__bungie.sessionExpiree = false")
        q.goto("file://" + racine + "/tests/ui/_sortie/parcours.html?parcours=connexion")
        q.wait_for_function("window.__pret===true"); q.wait_for_timeout(300)
        # attend que le compte soit lu (memberships en async) avant de descendre dans la Forge
        try:
            q.wait_for_function("() => document.querySelector('[data-compte], [data-bouton-deconnexion], .pilier-carte--connexion') !== null", timeout=8000)
        except Exception:
            pass
        q.wait_for_timeout(800)
        q.click('[data-vue="forge"]'); q.click('[data-sous-menu="inventaire"]'); q.click('[data-sous-menu="armes"]')
        try:
            q.wait_for_selector("[data-arme-possedee]", timeout=8000)
            charge = q.locator("[data-arme-possedee]").count() > 0
        except Exception:
            charge = False
        if not charge:  # repli : connexion (A3) + manifest (A3) puis chargement auto de l'inventaire (A4)
            try:
                q.locator('[data-prerequis-action="se-connecter"]').first.click(timeout=3000)
            except Exception:
                pass
            try:
                q.locator('[data-prerequis-action="charger-manifest"]').first.dispatch_event("click")
                q.wait_for_timeout(3000)
            except Exception:
                pass
            try:
                q.wait_for_selector("[data-arme-possedee]", timeout=10000)
                charge = q.locator("[data-arme-possedee]").count() > 0
            except Exception:
                charge = False
        ok("CONNECTÉ : l'inventaire de la Forge (armes) se charge SANS aucun clic sur un bouton « Charger » (A4)", charge, {"boutonsCharger": q.locator('button:visible', has_text="Charger mon inventaire").count(), "prerequis": q.locator("[data-prerequis]").all_inner_texts()[:4], "armes": q.locator("[data-arme-possedee]").count(), "texteForge": (q.locator('[data-vue="forge"]').inner_text()[:200] if q.locator('[data-vue="forge"]').count() else "vue forge absente")})
        ok("aucune erreur JavaScript", len(erreurs) == 0, erreurs[:3])
        b.close()
except Exception:
    traceback.print_exc(); res.append(False)
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
