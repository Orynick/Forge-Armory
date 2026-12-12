# FR : ⚠️ AJOUT (27/10/2026, branche draft-mod-armures), « ok » à ma proposition d'OPTIMISEUR de statistiques d'armure (étape 1 : vérifier les statistiques de base) : TEST D'INTERFACE du bouton « Diagnostic : statistiques de base des armures chargées » de l'inventaire des armures (Forge) : absent hors mode développement ; en développement : présent une fois, à côté des deux autres diagnostics, texte en lecture seule, portée GLOBALE (toutes les armures chargées, même filtrées), contenu cohérent avec les données d'essai, aucun réseau, aucune simulation créée, relançable. Depuis la racine : python3 tests/ui/diagnostic-stats-base.py   (le test construit lui-même les pages)
# EN: ⚠️ ADDED - UI test of the base-stats diagnostic button (absent outside dev mode; global scope; read-only).
import glob, os, re, subprocess, sys
from playwright.sync_api import sync_playwright
racine = os.getcwd()
for args in (["forge"], ["forge", "dev"]):
    if subprocess.run(["node", "tests/ui/build.mjs", *args], capture_output=True).returncode != 0: print("❌ construction impossible :", args); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:700]) if (detail and not cond) else "")
PNG = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000001e221bc330000000049454e44ae426082")
URL = "file://" + racine + "/tests/ui/_sortie/forge.html"
URL_DEV = "file://" + racine + "/tests/ui/_sortie/forge-dev.html"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    erreurs = []; reseau = []
    def ouvrir(params, dev):
        ctx = b.new_context(viewport={"width": 1280, "height": 1100})
        ctx.route("**/www.bungie.net/**", lambda r: r.fulfill(status=200, content_type="image/png", body=PNG))
        q = ctx.new_page(); q.on("pageerror", lambda e: erreurs.append(str(e))); q.on("request", lambda r: reseau.append(r.url) if r.resource_type in ("fetch", "xhr") else None)
        q.goto((URL_DEV if dev else URL) + params); q.wait_for_function("window.__pret===true"); q.wait_for_timeout(300)
        q.get_by_role("tab", name="Inventaire").click(); q.wait_for_timeout(150)
        q.get_by_role("tab", name="Armures").click(); q.wait_for_timeout(200)
        q.wait_for_selector("[data-armure-possedee]", timeout=8000); q.wait_for_timeout(250)  # ⚠️ CHANGÉ (12/12/2026, A4) : chargement AUTO de l'inventaire (plus de clic sur « Charger mon inventaire »), attente courte de la liste
        return q
    q = ouvrir("?inventaire=1&armures=1", dev=False)
    ok("HORS MODE DÉVELOPPEMENT (logiciel installé) : ni le bouton « statistiques de base », ni son bloc, ni son texte", q.locator("[data-diagnostic-stats-base]").count() == 0 and q.locator("[data-diagnostic-stats-base-texte]").count() == 0 and q.get_by_role("button", name="statistiques de base").count() == 0)
    q.close()
    q = ouvrir("?inventaire=1&armures=1", dev=True)
    ok("EN DÉVELOPPEMENT : ARCHIVÉ (12/12/2026, lot A, A10, b2f769f) — le bouton « statistiques de base » n'existe PLUS même en mode développement, ni son bloc ni son texte ; le diagnostic des coûts d'énergie existe toujours, celui des mods en double est archivé lui aussi", q.locator("[data-diagnostic-stats-base]").count() == 0 and q.locator("[data-diagnostic-stats-base-texte]").count() == 0 and q.locator("[data-diagnostic-energie] button").count() == 1 and q.locator("[data-diagnostic-doublons]").count() == 0)
    q.close()
    ok("aucune erreur JavaScript", len(erreurs) == 0, erreurs[:3])
    b.close()
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
