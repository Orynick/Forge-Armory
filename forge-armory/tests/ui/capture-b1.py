# FR : ⚠️ AJOUT (15/12/2026, lot B, B1) - script de CAPTURES avant/après pour la PR B1 (workflow temporaire .github/workflows/capture-b1.yml) : carte d'une pièce de Mon Build (bouton « Équiper » doré), carte d'un load-out (option A : noms sous les icônes, « Équiper en jeu » en dernier), fenêtre de confirmation dorée (fa-encart--enjeu). Sorties dans documentation/captures/b1/. Depuis la racine forge-armory : python3 tests/ui/capture-b1.py
# EN: before/after screenshots for PR B1: piece card, loadout card, gold confirmation window.
import glob, os, subprocess, sys
from playwright.sync_api import sync_playwright
racine = os.getcwd()
for page in ("resumebuild", "confirmation", "capture-b1"):
    if subprocess.run(["node", "tests/ui/build.mjs", page], capture_output=True).returncode != 0: print("❌ construction impossible:", page); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
sortie = "documentation/captures/b1"
os.makedirs(sortie, exist_ok=True)
def nom(f): return os.path.join(sortie, f)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    q = b.new_page(viewport={"width": 1150, "height": 900})
    q.goto("file://" + racine + "/tests/ui/_sortie/resumebuild.html")
    q.wait_for_function("window.__pret===true"); q.wait_for_timeout(400)
    q.locator("li").filter(has_text="Fusil à paliers").first.screenshot(path=nom("carte-piece-1150.png"))
    q2 = b.new_page(viewport={"width": 1150, "height": 900})
    q2.goto("file://" + racine + "/tests/ui/_sortie/capture-b1.html")
    q2.wait_for_function("window.__pret===true"); q2.wait_for_timeout(400)
    q2.locator("[data-carte-loadout]").first.screenshot(path=nom("carte-loadout-1150.png"))
    q3 = b.new_page(viewport={"width": 1150, "height": 900})
    q3.goto("file://" + racine + "/tests/ui/_sortie/confirmation.html")
    q3.wait_for_function("window.__pret===true"); q3.wait_for_timeout(300)
    q3.click("[data-ouvrir-enjeu]")
    q3.wait_for_selector('div[role="dialog"].fa-encart--enjeu', timeout=8000)
    q3.locator('div[role="dialog"]').screenshot(path=nom("confirmation-enjeu-1150.png"))
    b.close()
print("✅ captures dans", sortie)
