# FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A12) - PARCOURS « perks » : dans la Forge › Inventaire › Armes (faux Manifest), simuler un perk dans la fenêtre Détails de « Fusil à paliers » (w1) par un VRAI clic sur `button[data-perk]`, et vérifier que la simulation est enregistrée (sonde `window.__sims`), que la carte passe `data-simulee="1"` et que le bouton « ✕ Effacer toutes les simulations » apparaît.
# ⚠️ CHANGÉ (17/12/2026, lot B, B12b) : la page montée est l'APPLI COMPLÈTE (`?parcours=perks` → DashboardPage, comme connexion/enregistrer) et l'entrée sème un brouillon « Mon Build » portant w1 — la pastille `data-pastille-simulation` du panneau Résultat (Mon Build) est ALORS vérifiée après la simulation (point de la spec B12). / EN: the page is now the full app and the entry seeds a w1 draft — the Result panel's simulation pill is then checked after the simulation. Aucun appel réseau réel. Depuis la racine : python3 tests/ui/parcours-perks.py   (le test construit lui-même la page)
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
        q.click('[data-vue="forge"]'); q.wait_for_timeout(300)   # ⚠️ AJOUT (17/12/2026, lot B, B12b) : appli complète — d'abord la vue Forge (comme parcours-connexion). / EN: full app — Forge view first.
        q.click('[data-sous-menu="inventaire"]'); q.click('[data-sous-menu="armes"]')
        q.wait_for_selector("[data-arme-possedee]", timeout=8000)   # ⚠️ CHANGÉ (12/12/2026, revue #76) : PAS de repli sur « Charger mon inventaire » — le contrôle A4 doit échouer si le chargement n'est pas automatique
        ok("INVENTAIRE : les armes possédées sont listées", q.locator("[data-arme-possedee]").count() >= 2, q.locator("[data-arme-possedee]").count())
        q.locator('[data-arme-possedee="w1"]').click()
        q.wait_for_selector('div[role="dialog"]', timeout=8000)
        ok("DÉTAILS : la fenêtre de « Fusil à paliers » s'ouvre avec des colonnes de perks", q.locator('div[role="dialog"] button[data-perk]').count() > 0, q.locator('div[role="dialog"]').inner_text()[:200])
        q.locator('div[role="dialog"] button[data-perk="6903"]').click()   # ⚠️ A12 : « Canon Y » (6903), ni équipée ni simulée — cliquer la perk réelle RETIRE la simulation
        q.wait_for_timeout(500)
        ok("SIMULATION : le magasin contient la perk simulée pour w1 (sonde window.__sims)", q.evaluate("!!(window.__sims && window.__sims.armes && window.__sims.armes.w1 && Object.keys(window.__sims.armes.w1).length > 0)"), q.evaluate("JSON.stringify(window.__sims?.armes ?? null)"))
        ok("SIMULATION : la carte de w1 porte data-simulee=\"1\" et le bouton « ✕ Effacer toutes les simulations (1) » apparaît", q.locator('[data-arme-possedee="w1"]').get_attribute("data-simulee") == "1" and q.locator("[data-effacer-simulations]").count() == 1 and "1" in q.locator("[data-effacer-simulations]").inner_text(), q.locator("[data-effacer-simulations]").all_inner_texts())
        # ⚠️ CHANGÉ (19/12/2026, lot C1, C1-1) : le clic sur la puce laisse la souris dessus → l'infobulle de perk s'ouvre au survol (300 ms) ; Échap ferme D'ABORD la bulle seule (spec C1 §2.1, critère 3). On éloigne la souris (la bulle se ferme après 150 ms) pour que Échap ferme la fenêtre comme avant.
        q.mouse.move(5, 5); q.wait_for_timeout(300)
        q.keyboard.press("Escape")
        q.wait_for_function("document.querySelectorAll('div[role=\"dialog\"]').length === 0", timeout=8000)
        ok("ÉCHAP : la fenêtre Détails se ferme", True)
        # ⚠️ AJOUT (17/12/2026, lot B, B12b) : point de la spec B12 — la simulation faite dans la Forge se voit dans le panneau Résultat de « Mon Build » : pastille `data-pastille-simulation` exactement 1, visible. / EN: spec B12 point — the Forge simulation shows in the Result panel of "My Build": exactly 1 visible simulation pill.
        q.click('[data-vue="analyseur"]'); q.wait_for_timeout(700)
        pastille = q.locator('[data-panneau-resultat] [data-pastille-simulation]')
        ok("PANNEAU RÉSULTAT (Mon Build) : la pastille de simulation est affichée après la simulation (exactement 1, visible)", pastille.count() == 1 and pastille.first.is_visible(), {"count": pastille.count(), "panneau": q.locator("[data-panneau-resultat]").count(), "sims": q.evaluate("JSON.stringify(window.__sims?.armes ?? null)")})
        ok("aucune erreur JavaScript", len(erreurs) == 0, erreurs[:3])
        b.close()
except Exception:
    traceback.print_exc(); res.append(False)
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
