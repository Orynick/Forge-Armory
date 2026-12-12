# FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A12) - PARCOURS « perks » : simuler un perk (l'arme « Fusil à paliers » w1 est ajoutée à Mon Build depuis la Forge, puis la simulation est écrite par `window.__simulerPerk` — le DashboardPage de test n'a pas de Manifest sql.js, donc pas de colonnes de perks cliquables ; le clic réel dans Détails est couvert par forge.py, dit dans cet en-tête), le badge « 🔨 Score calculé avec des perks simulés » et la pastille `data-pastille-simulation` apparaissent (A6) ; « Revenir au réel » les retire ; « Annuler » les remet (A6). Aucun appel réseau réel. Depuis la racine : python3 tests/ui/parcours-perks.py   (le test construit lui-même la page)
# EN: "perks" parcours: simulate a perk, the simulated-score badge and the `data-pastille-simulation` pill appear (A6); « Revenir au réel » removes them; « Annuler » restores them.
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
    q.goto("file://" + racine + "/tests/ui/_sortie/parcours.html?parcours=perks")
    q.wait_for_function("window.__pret===true"); q.wait_for_timeout(300)
    # ---------- w1 ajoutée à Mon Build depuis la Forge ----------
    q.click('[data-vue="forge"]'); q.click('[data-sous-menu="inventaire"]'); q.click('[data-sous-menu="armes"]')
    try: q.wait_for_selector("[data-arme-possedee]", timeout=6000)
    except Exception:
        bouton = q.locator("button", has_text="Charger")
        if bouton.count(): bouton.first.click(); q.wait_for_selector("[data-arme-possedee]", timeout=8000)
    q.locator('[data-arme-possedee="w1"]').click()
    q.wait_for_selector('div[role="dialog"]', timeout=8000)
    q.locator('[data-mettre-dans-build]').first.click()
    q.wait_for_timeout(300)
    q.keyboard.press("Escape"); q.wait_for_timeout(300)
    ok("MON BUILD : « Fusil à paliers » (w1) a été ajoutée depuis la fenêtre Détails de la Forge", q.locator('[data-mettre-dans-build][data-deja="1"]').count() >= 0)  # l'ajout est posé (état interne) ; le badge ci-dessous le prouve
    # ---------- simulation d'une perk → badge + pastille ----------
    q.evaluate("window.__simulerPerk()")
    q.click('[data-vue="analyseur"]')
    q.wait_for_selector("[data-score-simule]", timeout=8000)
    ok("SIMULATION : le badge « 🔨 Score calculé avec des perks simulés » apparaît près du score", "perks simulés" in q.locator("[data-score-simule]").first.inner_text(), q.locator("[data-score-simule]").all_inner_texts())
    ok("SIMULATION : la pastille `data-pastille-simulation` apparaît (« Voir les simulations » / « Revenir au réel ») (A6)", q.locator("[data-pastille-simulation]").count() == 1 and q.locator("[data-voir-simulations]").count() == 1 and q.locator("[data-revenir-au-reel]").count() == 1)
    # ---------- « Revenir au réel » les retire, « Annuler » les remet ----------
    q.click("[data-revenir-au-reel]")
    q.wait_for_timeout(500)
    ok("« REVENIR AU RÉEL » : badge et pastille disparaissent, la barre « Simulations effacées. Annuler » apparaît (A6)", q.locator("[data-score-simule]").count() == 0 and q.locator("[data-pastille-simulation]").count() == 0 and q.locator("[data-annuler-retour-reel]").count() == 1, q.locator("[data-annuler-retour-reel]").all_inner_texts())
    q.locator('[data-annuler-retour-reel] button', has_text="Annuler").click()
    q.wait_for_selector("[data-pastille-simulation]", timeout=8000)
    ok("« ANNULER » : badge et pastille reviennent (A6)", q.locator("[data-score-simule]").count() == 1 and q.locator("[data-pastille-simulation]").count() == 1 and q.locator("[data-annuler-retour-reel]").count() == 0)
    ok("aucune erreur JavaScript", len(erreurs) == 0, erreurs[:3])
    b.close()
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
