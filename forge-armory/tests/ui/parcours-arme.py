# FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A12) - PARCOURS « arme » : dans la Forge › Inventaire › Armes (faux Manifest sql.js + faux inventaire), retrouver « Fusil à paliers » par le filtre perks, ouvrir sa fenêtre Détails, la fermer avec Échap, et vérifier que le focus revient au bouton d'origine (A8). La page montée est la Forge seule (`?parcours=arme`) car les filtres élément/perk ont besoin du faux Manifest. Aucun appel réseau réel. Depuis la racine : python3 tests/ui/parcours-arme.py   (le test construit lui-même la page)
# EN: "arme" parcours: find an owned weapon via the Forge's perk filter, open Details, close with Escape, focus returns to the origin button (A8).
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
        q.goto("file://" + racine + "/tests/ui/_sortie/parcours.html?parcours=arme")
        q.wait_for_function("window.__pret===true"); q.wait_for_timeout(300)
        q.click('[data-sous-menu="inventaire"]'); q.click('[data-sous-menu="armes"]')
        try: q.wait_for_selector("[data-arme-possedee]", timeout=6000)
        except Exception:
            bouton = q.locator('button:visible', has_text="Charger mon inventaire")
            if bouton.count(): bouton.first.click(); q.wait_for_selector("[data-arme-possedee]", timeout=8000)
        ok("INVENTAIRE : les armes possédées sont listées", q.locator("[data-arme-possedee]").count() >= 2, q.locator("[data-arme-possedee]").count())
        # ---------- filtre par perk : ne reste que « Fusil à paliers » ----------
        q.locator('input[data-input-perks]:visible').fill("Canon X")   # ⚠️ A12 : deux panneaux (armes/armures) portent cet input ; on prend le visible ; « Canon X » = perk 6901 de w1 dans le faux Manifest
        q.wait_for_selector("button[data-suggestion-perk]", timeout=6000)
        q.locator('button[data-suggestion-perk]:not(:has-text("amélioré"))', has_text="Canon X").first.click()
        q.wait_for_timeout(400)
        restantes = q.locator("[data-arme-possedee]")
        ok("FILTRE PERK : une seule arme reste et c'est « Fusil à paliers »", restantes.count() == 1 and "Fusil à paliers" in restantes.first.inner_text(), restantes.all_inner_texts())
        # ---------- Détails, Échap, focus rendu ----------
        cible = restantes.first
        cible.click()
        q.wait_for_selector('div[role="dialog"]', timeout=8000)
        ok("DÉTAILS : la fenêtre de la pièce s'ouvre", q.locator('div[role="dialog"]').count() == 1)
        q.keyboard.press("Escape")
        q.wait_for_function("document.querySelectorAll('div[role=\"dialog\"]').length === 0", timeout=8000)
        ok("ÉCHAP : la fenêtre Détails se ferme", True)
        ok("FOCUS : après Échap, le focus revient au bouton d'origine (la carte de l'arme) (A8)", q.evaluate("() => document.activeElement?.hasAttribute('data-arme-possedee') === true"), q.evaluate("() => document.activeElement?.outerHTML?.slice(0, 120)"))
        ok("aucune erreur JavaScript", len(erreurs) == 0, erreurs[:3])
        b.close()
except Exception:
    traceback.print_exc(); res.append(False)
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
