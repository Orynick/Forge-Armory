# FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A12) - PARCOURS « perks » : dans la Forge › Inventaire › Armes (faux Manifest), simuler un perk dans la fenêtre Détails de « Fusil à paliers » (w1) par un VRAI clic sur `button[data-perk]`, et vérifier que la simulation est enregistrée (sonde `window.__sims`), que la carte passe `data-simulee="1"` et que le bouton « ✕ Effacer toutes les simulations » apparaît. La page montée est la Forge seule (`?parcours=perks`) car le DashboardPage de test n'a pas de Manifest sql.js. NOTE (garde-fou A12) : la chaîne badge « 🔨 Score calculé avec des perks simulés » + pastille `data-pastille-simulation` + « Revenir au réel »/« Annuler » (A6) vit dans DashboardPage, dont le build de démo n'a aucune pièce possédée (pas d'itemInstanceId) dans l'environnement de test sans navigateur sql.js — ce chaînage est décrit dans la PR comme besoin de testabilité (aucune modification de src/ faite en A12). Aucun appel réseau réel. Depuis la racine : python3 tests/ui/parcours-perks.py   (le test construit lui-même la page)
# EN: "perks" parcours: simulate a perk via a real click in the Details window, check the store, the card marker and the clear-simulations button.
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
        q.on("pageerror", lambda e: (erreurs.append(str(e)), print("PAGEERROR:", str(e)[:300])))
        q.goto("file://" + racine + "/tests/ui/_sortie/parcours.html?parcours=perks")
        q.wait_for_function("window.__pret===true"); q.wait_for_timeout(300)
        q.click('[data-sous-menu="inventaire"]'); q.click('[data-sous-menu="armes"]')
        try: q.wait_for_selector("[data-arme-possedee]", timeout=6000)
        except Exception:
            bouton = q.locator('button:visible', has_text="Charger mon inventaire")
            if bouton.count(): bouton.first.click(); q.wait_for_selector("[data-arme-possedee]", timeout=8000)
        ok("INVENTAIRE : les armes possédées sont listées", q.locator("[data-arme-possedee]").count() >= 2, q.locator("[data-arme-possedee]").count())
        q.locator('[data-arme-possedee="w1"]').click()
        q.wait_for_selector('div[role="dialog"]', timeout=8000)
        ok("DÉTAILS : la fenêtre de « Fusil à paliers » s'ouvre avec des colonnes de perks", q.locator('div[role="dialog"] button[data-perk]').count() > 0, q.locator('div[role="dialog"]').inner_text()[:200])
        q.locator('div[role="dialog"] button[data-perk="6903"]').click()   # ⚠️ A12 : « Canon Y » (6903), ni équipée ni simulée — cliquer la perk réelle RETIRE la simulation
        q.wait_for_timeout(500)
        ok("SIMULATION : le magasin contient la perk simulée pour w1 (sonde window.__sims)", q.evaluate("!!(window.__sims && window.__sims.armes && window.__sims.armes.w1 && Object.keys(window.__sims.armes.w1).length > 0)"), q.evaluate("JSON.stringify(window.__sims?.armes ?? null)"))
        ok("SIMULATION : la carte de w1 porte data-simulee=\"1\" et le bouton « ✕ Effacer toutes les simulations (1) » apparaît", q.locator('[data-arme-possedee="w1"]').get_attribute("data-simulee") == "1" and q.locator("[data-effacer-simulations]").count() == 1 and "1" in q.locator("[data-effacer-simulations]").inner_text(), q.locator("[data-effacer-simulations]").all_inner_texts())
        q.keyboard.press("Escape")
        q.wait_for_function("document.querySelectorAll('div[role=\"dialog\"]').length === 0", timeout=8000)
        ok("ÉCHAP : la fenêtre Détails se ferme", True)
        ok("aucune erreur JavaScript", len(erreurs) == 0, erreurs[:3])
        b.close()
except Exception:
    traceback.print_exc(); res.append(False)
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
