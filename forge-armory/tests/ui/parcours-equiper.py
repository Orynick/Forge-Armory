# FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A12) - PARCOURS « équiper » : avec une perk simulée sur « Fusil à paliers » (w1, via `window.__simulerPerk` — voir l'en-tête de parcours-perks.py pour la substitution), ouvrir « Appliquer en jeu » dans la fenêtre Détails sur le faux compte : le texte dit « s'appliquent à votre compte Destiny 2 » (vouvoiement A1) et RIEN n'est envoyé tant que le bouton de confirmation n'est PAS cliqué : 0 appel d'écriture (`window.__ecrituresBungie`, compteur ajouté au faux Bungie en A12). Le bouton de confirmation n'est PAS cliqué. Aucun appel réseau réel. Depuis la racine : python3 tests/ui/parcours-equiper.py   (le test construit lui-même la page)
# EN: "équiper" parcours: open « Appliquer en jeu » on the fake account: text « s'appliquent à votre compte Destiny 2 » (A1) and 0 write calls until the confirm button is clicked (which is NOT clicked).
import glob, os, subprocess, sys
from playwright.sync_api import sync_playwright
racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "parcours"], capture_output=True).returncode != 0: print("❌ construction impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:500]) if (detail and not cond) else "")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    q = b.new_context(viewport={"width": 1150, "height": 1000}).new_page()
    erreurs = []
    q.on("pageerror", lambda e: (erreurs.append(str(e)), print("PAGEERROR:", str(e)[:300])))   # ⚠️ A12 : affiché immédiatement pour diagnostiquer en CI
    q.goto("file://" + racine + "/tests/ui/_sortie/parcours.html?parcours=equiper")
    q.wait_for_function("window.__pret===true"); q.wait_for_timeout(300)
    q.click('[data-vue="forge"]'); q.click('[data-sous-menu="inventaire"]'); q.click('[data-sous-menu="armes"]')
    try: q.wait_for_selector("[data-arme-possedee]", timeout=6000)
    except Exception:
        bouton = q.locator("button", has_text="Charger")
        if bouton.count(): bouton.first.click(); q.wait_for_selector("[data-arme-possedee]", timeout=8000)
    q.evaluate("window.__simulerPerk()")   # perk simulée sur w1
    q.wait_for_timeout(300)
    q.locator('[data-arme-possedee="w1"]').click()
    q.wait_for_selector('div[role="dialog"]', timeout=8000)
    bouton_appliquer = q.locator("[data-appliquer-en-jeu]")
    ok("DÉTAILS : avec une simulation active, le bouton « Appliquer en jeu » apparaît", bouton_appliquer.count() >= 1, q.locator('div[role="dialog"]').inner_text()[:200])
    bouton_appliquer.first.click()
    q.wait_for_selector('div[role="dialog"] [data-confirmer-en-jeu]', timeout=8000)
    modale = q.locator('div[role="dialog"]').last
    ok("APPLIQUER EN JEU : le texte dit « s'appliquent à votre compte Destiny 2 » (vouvoiement A1)", "s'appliquent à votre compte Destiny 2" in modale.inner_text(), modale.inner_text()[:300])
    ok("SÉCURITÉ : AUCUNE écriture n'est envoyée tant que la confirmation n'est pas cliquée (0 appel POST, `window.__ecrituresBungie`)", q.evaluate("window.__ecrituresBungie ?? 0") == 0, q.evaluate("window.__ecrituresBungie"))
    ok("la confirmation « Écrire ces prises en jeu » est bien présente (mais NON cliquée)", q.locator("[data-confirmer-en-jeu]").count() == 1)
    ok("aucune erreur JavaScript", len(erreurs) == 0, erreurs[:3])
    b.close()
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
