# FR : ⚠️ AJOUT (14/12/2026, lot A, A13) - script de CAPTURES avant/après pour la PR A13 (workflow temporaire .github/workflows/capture-a13.yml, même patron que mesure-a11) : construit la page entree-capture-a13.tsx puis capture : bloc Artefact (hunters-journal + encrypted-data-disk) à 1150 px, tiroir Load-outs replié/déplié à 1150 et 380 px, ligne de stat ajustée de Mon Build à 1150 px. Sorties dans documentation/captures/a13/. Depuis la racine forge-armory : python3 tests/ui/capture-a13.py
# EN: before/after screenshots for PR A13: artifact block, loadouts drawer collapsed/expanded, adjusted stat line.
import glob, os, subprocess, sys
from playwright.sync_api import sync_playwright
racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "capture-a13"], capture_output=True).returncode != 0: print("❌ construction impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
sortie = "documentation/captures/a13"
os.makedirs(sortie, exist_ok=True)
def nom(f): return os.path.join(sortie, f)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    q = b.new_page(viewport={"width": 1150, "height": 900})
    q.goto("file://" + racine + "/tests/ui/_sortie/capture-a13.html")
    q.wait_for_function("window.__pret===true"); q.wait_for_timeout(400)
    # 1) bloc Artefact (les deux artefacts dont les perks citées)
    q.locator('[data-capture="bloc-artefact"]').screenshot(path=nom("artefact-1150.png"))
    # 2) ligne de stat ajustée de Mon Build
    q.locator('[data-capture="stat-ajustee"]').screenshot(path=nom("stat-ajustee-1150.png"))
    # 3) tiroir Load-outs replié (bouton charte) puis déplié (en-tête), à 1150 px
    q.screenshot(path=nom("tiroir-replie-1150.png"))
    q.click('button[aria-label^="Loadouts ("]'); q.wait_for_timeout(400)
    q.screenshot(path=nom("tiroir-deplie-1150.png"))
    # 4) idem à 380 px
    q2 = b.new_page(viewport={"width": 380, "height": 800})
    q2.goto("file://" + racine + "/tests/ui/_sortie/capture-a13.html")
    q2.wait_for_function("window.__pret===true"); q2.wait_for_timeout(400)
    q2.screenshot(path=nom("tiroir-replie-380.png"))
    q2.click('button[aria-label^="Loadouts ("]'); q2.wait_for_timeout(400)
    q2.screenshot(path=nom("tiroir-deplie-380.png"))
    b.close()
print("✅ captures dans", sortie)
