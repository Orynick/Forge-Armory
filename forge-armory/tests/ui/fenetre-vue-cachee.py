# FR : ⚠️ CORRIGÉ (23/12/2026, BUG-FENETRE-VUE-CACHEE) - reproduit le portail de Details qui reste visible apres le masquage du Build Analyzer, puis verifie son retour a l'etat conserve et la pile clavier.
# EN: ⚠️ FIXED (2026-12-23, BUG-FENETRE-VUE-CACHEE) - reproduces a Details portal that stays visible after Build Analyzer is hidden, then checks its restored state and the keyboard stack.
import glob, os, subprocess, sys, traceback
from playwright.sync_api import sync_playwright

racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "parcours"], capture_output=True).returncode != 0:
    print("❌ construction impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
res = []
dossier_captures = os.environ.get("CAPTURES_DIR")
if dossier_captures: os.makedirs(dossier_captures, exist_ok=True)

def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:600]) if (detail and not cond) else "")

def visibles(q):
    return q.locator('div[role="dialog"]:visible')

def labels_visibles(q):
    return visibles(q).evaluate_all("els => els.map(d => [...d.querySelectorAll('button[aria-label]')].map(b => b.getAttribute('aria-label')))")

def capture(q, etape):
    if dossier_captures: q.screenshot(path=os.path.join(dossier_captures, f"etape-{etape}.png"))

def focus_dans_fenetre_forge(q):
    return q.evaluate("""() => {
      const d = document.activeElement?.closest('div[role="dialog"]');
      const labels = d ? [...d.querySelectorAll('button[aria-label]')].map(b => b.getAttribute('aria-label')) : [];
      return !!d && d.getClientRects().length > 0 && labels.includes('Retour à Build Analyzer') && !labels.includes('Forge : choisir les perks de cette arme');
    }""")

try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
        q = b.new_context(viewport={"width": 1280, "height": 1000}).new_page()
        erreurs = []
        q.on("pageerror", lambda e: erreurs.append(str(e)))
        q.goto("file://" + racine + "/tests/ui/_sortie/parcours.html?parcours=perks")
        q.wait_for_function("window.__pret===true"); q.wait_for_timeout(500)

        bouton_details = q.locator("li").get_by_role("button", name="Détails", exact=True).first
        bouton_details.wait_for(timeout=8000)
        bouton_details.click()
        q.locator('div[role="dialog"]:visible').wait_for(timeout=8000); q.wait_for_timeout(300)
        bouton_forge = q.get_by_role("button", name="Forge : choisir les perks de cette arme", exact=True)
        ok("1. BUILD ANALYZER : Details de w1 ouvert, exactement 1 fenetre visible avec le bouton Forge", visibles(q).count() == 1 and bouton_forge.count() == 1 and bouton_forge.is_visible(), visibles(q).all_inner_texts())

        bouton_forge.click()
        q.wait_for_function("""() => [...document.querySelectorAll('div[role="dialog"]')].some(d => d.getClientRects().length > 0 && d.querySelector('button[aria-label="Retour à Build Analyzer"]'))""", timeout=8000)
        q.wait_for_timeout(400)
        labels_forge = labels_visibles(q)
        infobulles_apres_changement = q.locator("[data-infobulle-perk]:visible").count()
        ok("2. VUE FORGE : exactement 1 fenetre visible, celle de la Forge (rouge attendu : 2 sur main)", visibles(q).count() == 1 and len(labels_forge) == 1 and "Retour à Build Analyzer" in labels_forge[0] and "Forge : choisir les perks de cette arme" not in labels_forge[0], {"visibles": visibles(q).count(), "labels": labels_forge})
        capture(q, 2)

        focus_ok = True
        for _ in range(12):
            q.keyboard.press("Tab"); q.wait_for_timeout(30)
            focus_ok = focus_ok and focus_dans_fenetre_forge(q)
        ok("3. TAB : le focus reste dans la fenetre Forge visible, jamais dans la fenetre cachee", focus_ok, q.evaluate("document.activeElement?.outerHTML?.slice(0, 300)"))

        q.mouse.move(5, 5); q.wait_for_timeout(400)
        q.keyboard.press("Escape"); q.wait_for_timeout(400)
        ok("4. ÉCHAP FORGE : 0 fenetre visible et la vue Forge reste affichee", visibles(q).count() == 0 and q.locator('[role="region"][aria-label="Forge"]:visible').count() == 1, {"visibles": visibles(q).count(), "forge": q.locator('[role="region"][aria-label="Forge"]:visible').count()})

        retour = q.locator("[data-retour-bandeau]")
        try:
            retour.click(timeout=2000)
        except Exception:
            retour.evaluate("e => e.click()")
        q.wait_for_function("""() => [...document.querySelectorAll('div[role="dialog"]')].some(d => d.getClientRects().length > 0 && d.querySelector('button[aria-label="Forge : choisir les perks de cette arme"]'))""", timeout=8000)
        q.wait_for_timeout(400)
        labels_retour = labels_visibles(q)
        ok("5. RETOUR BUILD ANALYZER : la fenetre w1 conservee redevient visible, exactement 1", visibles(q).count() == 1 and len(labels_retour) == 1 and "Forge : choisir les perks de cette arme" in labels_retour[0] and q.locator('[data-vue="analyseur"][data-actif="true"]').count() == 1, {"visibles": visibles(q).count(), "labels": labels_retour})
        capture(q, 5)

        q.mouse.move(5, 5); q.wait_for_timeout(400)
        q.keyboard.press("Escape"); q.wait_for_timeout(400)
        ok("6. ÉCHAP BUILD ANALYZER : la fenetre conservee se ferme, 0 fenetre visible", visibles(q).count() == 0, visibles(q).all_inner_texts())
        ok("7. INFOBULLE : aucune bulle visible après le changement de vue ni à la fin", infobulles_apres_changement == 0 and q.locator("[data-infobulle-perk]:visible").count() == 0, {"apres_changement": infobulles_apres_changement, "fin": q.locator("[data-infobulle-perk]:visible").count()})
        ok("8. aucune erreur JavaScript", len(erreurs) == 0, erreurs[:3])
        b.close()
except Exception:
    traceback.print_exc(); res.append(False)

print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
