# FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A12) - PARCOURS « enregistrer » : enregistrer le build (la fenêtre affiche « Donnez un nom à ce build… » — vouvoiement A1), puis le retrouver dans l'onglet Load-outs APRÈS rechargement de la page (stockage local du navigateur de test). Page montée : l'appli complète (`?parcours=enregistrer`). Aucun appel réseau réel. Depuis la racine : python3 tests/ui/parcours-enregistrer.py   (le test construit lui-même la page)
# EN: "enregistrer" parcours: save the build (« Donnez un nom à ce build… » — A1), find it in the Load-outs tab after a page reload.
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
        ctx = b.new_context(viewport={"width": 1150, "height": 1000})
        q = ctx.new_page()
        erreurs = []
        q.on("pageerror", lambda e: (erreurs.append(str(e)), print("PAGEERROR:", str(e)[:300])))
        # ⚠️ CHANGÉ (15/12/2026, lot B, B1.3) : plus de boîte navigateur — la confirmation « doctrine incomplète » est la fenêtre fa-encart de l'appli ; on clique « Enregistrer quand même » plus bas. / EN: no browser dialog anymore.
        url = "file://" + racine + "/tests/ui/_sortie/parcours.html?parcours=enregistrer"
        q.goto(url); q.wait_for_function("window.__pret===true"); q.wait_for_timeout(400)
        q.click("[data-enregistrer-build]")
        q.wait_for_selector('div[role="dialog"]', timeout=8000)
        ok("ENREGISTRER : la fenêtre « Enregistrer le build » affiche « Donnez un nom à ce build… » (vouvoiement A1)", "Donnez un nom à ce build" in q.locator('div[role="dialog"]').inner_text(), q.locator('div[role="dialog"]').inner_text()[:200])
        q.fill("#loadout-nom", "Parcours Test")
        q.press("#loadout-nom", "Enter")   # ⚠️ A12 : Entrée valide (onKeyDown du champ nom)
        # ⚠️ CHANGÉ (15/12/2026, lot B, B1.3) : la confirmation « Doctrine incomplète » s'ouvre (fenêtre fa-encart au-dessus) ; on confirme par « Enregistrer quand même ».
        # ⚠️ CHANGÉ (15/12/2026, lot B, B1.3) : si la doctrine est incomplète, la confirmation maison s'ouvre (fa-encart) ; on clique « Enregistrer quand même ». Sinon la fenêtre d'enregistrement se ferme directement.
        # ⚠️ CHANGÉ (15/12/2026, lot B, B1.3) : plus de boîte navigateur — si la doctrine est incomplète, la confirmation maison (fa-encart) s'ouvre au-dessus ; on clique « Enregistrer quand » (boucle anti-flake), sinon la fenêtre d'enregistrement se ferme seule.
        confirmation_vue = False
        for _ in range(4):
            if q.evaluate("document.querySelectorAll('div[role=\"dialog\"]').length") == 0: break
            btn = q.locator('div[role="dialog"] button:has-text("Enregistrer quand")')
            if btn.count() > 0:
                if not confirmation_vue:
                    ok("ENREGISTRER : la fenêtre de confirmation maison « Doctrine incomplète » s'ouvre (fa-encart, plus de boîte Windows)", q.evaluate("!!document.querySelector('div[role=dialog].fa-encart')"))
                    confirmation_vue = True
                btn.first.click()
                q.wait_for_timeout(500)
            else:
                q.wait_for_timeout(500)
        if not confirmation_vue:
            ok("ENREGISTRER : pas de doctrine incomplète dans ce parcours (pas de confirmation, comme avant)", True)
        try:
            q.wait_for_function("document.querySelectorAll('div[role=\"dialog\"]').length === 0", timeout=8000)
        except Exception:
            print('DEBUG_DIALOGS:', q.evaluate("[...document.querySelectorAll('div[role=dialog]')].map(d => d.className + ' | ' + (d.textContent||'').slice(0,150))"))
            raise
        ok("ENREGISTRER : le build « Parcours Test » est enregistré (fenêtre fermée)", True)
        # ---------- rechargement : le loadout est retrouvé dans l'onglet Load-outs ----------
        q.goto(url); q.wait_for_function("window.__pret===true"); q.wait_for_timeout(400)
        q.click('[data-vue="loadouts"]')
        q.wait_for_selector("[data-carte-loadout]", timeout=8000)
        carte = q.locator("[data-carte-loadout]").filter(has_text="Parcours Test")
        ok("APRÈS RECHARGEMENT : « Parcours Test » est retrouvé dans l'onglet Load-outs (stockage local)", carte.count() == 1, q.locator("[data-carte-loadout]").all_inner_texts())
        ok("aucune erreur JavaScript", len(erreurs) == 0, erreurs[:3])
        b.close()
except Exception:
    traceback.print_exc(); res.append(False)
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
