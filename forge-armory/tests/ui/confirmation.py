# FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B0.6) - TEST D'INTERFACE de la confirmation maison (`src/components/charte/Confirmation.tsx`) : la fenêtre s'ouvre avec la classe fa-encart, le focus est sur « Annuler » (data-focus-initial) ; Échap → false, « Annuler » → false, bouton de confirmation → true ; variante « enjeu » → fa-encart--enjeu. Depuis la racine : python3 tests/ui/confirmation.py   (le test construit lui-même la page)
# EN: UI test of the in-app confirmation: opens with fa-encart class, focus on "Cancel"; Escape → false, Cancel → false, confirm button → true; "enjeu" variant → fa-encart--enjeu.
import glob, os, subprocess, sys
from playwright.sync_api import sync_playwright
racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "confirmation"], capture_output=True).returncode != 0: print("❌ construction impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:500]) if (detail and not cond) else "")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    q = b.new_page(viewport={"width": 900, "height": 700})
    erreurs = []
    q.on("pageerror", lambda e: erreurs.append(str(e)))
    q.goto("file://" + racine + "/tests/ui/_sortie/confirmation.html")
    q.wait_for_function("window.__pret===true"); q.wait_for_timeout(200)
    fenetre = q.locator('div[role="dialog"]')
    # ---------- ouverture standard ----------
    q.click("[data-ouvrir-standard]")
    q.wait_for_selector('div[role="dialog"]')
    ok("OUVERTURE : la fenêtre a la classe fa-encart", q.evaluate("document.querySelector('div[role=dialog]').className.includes('fa-encart')"))
    ok("FOCUS : à l'ouverture, le focus est sur « Annuler » (data-focus-initial)", q.evaluate("document.activeElement && document.activeElement.textContent.trim() === 'Annuler'"), q.evaluate("document.activeElement && document.activeElement.textContent"))
    # ---------- Échap → false ----------
    q.keyboard.press("Escape")
    q.wait_for_function("document.querySelectorAll('div[role=dialog]').length === 0")
    q.wait_for_function("window.__derniere !== undefined")
    ok("ÉCHAP : la fenêtre se ferme et résout false", q.evaluate("window.__derniere === false"), q.evaluate("window.__derniere"))
    # ---------- Annuler → false ----------
    q.click("[data-ouvrir-standard]")
    q.wait_for_selector('div[role="dialog"]')
    q.evaluate("window.__derniere = undefined")
    q.click('div[role="dialog"] button:has-text("Annuler")')
    q.wait_for_function("document.querySelectorAll('div[role=dialog]').length === 0 && window.__derniere !== undefined")
    ok("« Annuler » : résout false", q.evaluate("window.__derniere === false"), q.evaluate("window.__derniere"))
    # ---------- bouton de confirmation → true ----------
    q.click("[data-ouvrir-standard]")
    q.wait_for_selector('div[role="dialog"]')
    q.evaluate("window.__derniere = undefined")
    q.click('div[role="dialog"] button:has-text("Supprimer")')
    q.wait_for_function("document.querySelectorAll('div[role=dialog]').length === 0 && window.__derniere !== undefined")
    ok("bouton « Supprimer » : résout true", q.evaluate("window.__derniere === true"), q.evaluate("window.__derniere"))
    # ---------- variante enjeu ----------
    q.click("[data-ouvrir-enjeu]")
    q.wait_for_selector('div[role="dialog"]')
    ok("variante « enjeu » : la fenêtre a la classe fa-encart--enjeu", q.evaluate("document.querySelector('div[role=dialog]').className.includes('fa-encart--enjeu')"))
    q.keyboard.press("Escape")
    q.wait_for_function("document.querySelectorAll('div[role=dialog]').length === 0")
    ok("aucune erreur JS", not erreurs, erreurs)
    b.close()
print(f"\n{sum(res)}/{len(res)} contrôles réussis")
sys.exit(0 if all(res) else 1)
