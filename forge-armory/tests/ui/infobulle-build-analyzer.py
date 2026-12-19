# FR : ⚠️ AJOUT (19/12/2026, ergonomie lot C1, sous-lot C1-2a « Souhaits ») - TEST D'INTERFACE de l'INFOBULLE DE PERK dans les Souhaits (spec C1 §2.2 endroit 3, critères 6, 7 et 9) : chaque icône de perk visée ouvre la bulle avec le contenu du perk VISÉ (nom, « Bungie », description) et la mention « ✔ obtenue sur un de vos exemplaires » quand l'exemplaire possédé porte la perk ; Tab ouvre la bulle ; aucun `title` (critère 6). Le composant `InfobullePerk` (C1-1) est réutilisé TEL QUEL. Les endroits 4 à 7 (Mon Build, Mon Inventaire) sont traités dans le sous-lot C1-2b, qui COMPLÈTE ce script (même page, mêmes garde-fous). GARDE-FOUS repris des tours Converge n° 1-2 de C1-1 : contrôle explicite « aucune bulle ouverte » nommant l'étape avant chaque survol (récupération par Échap). Page montée : `tests/ui/entree-infobulle-build-analyzer.tsx` (VRAIS composants `Souhaits`, `ResumeBuild`, `SelecteurInventaire` sur faux Manifest + faux inventaire + souhait semé en localStorage ; seules les Souhaits sont testées dans C1-2a). Depuis la racine : python3 tests/ui/infobulle-build-analyzer.py (le test construit lui-même la page).
# EN: ⚠️ ADDED - UI test of the PERK TOOLTIP in Wishes (spec C1 §2.2 place 3, criteria 6, 7, 9). The C1-1 `InfobullePerk` component is reused AS-IS. Places 4 to 7 (Mon Build, Inventory) are handled in sub-lot C1-2b, which COMPLETES this script (same page, same guards). Guards reused from C1-1 Converge tours 1-2: explicit "no bubble open" control naming the step before every hover (Escape recovery).
import glob, os, subprocess, sys
from playwright.sync_api import sync_playwright

racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "infobulle-build-analyzer"], capture_output=True).returncode != 0:
    print("❌ construction de la page impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/ms-playwright/chromium-*/chrome-linux/chrome")))), None)
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:600]) if (detail and not cond) else "")
URL = "file://" + racine + "/tests/ui/_sortie/infobulle-build-analyzer.html"
SORTIE = "/tmp/captures-c1-2"
os.makedirs(SORTIE, exist_ok=True)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    erreurs = []
    ctx = b.new_context(viewport={"width": 1400, "height": 1600})
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: erreurs.append(str(e)))
    pg.goto(URL)
    pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(500)
    pg.mouse.move(5, 5); pg.wait_for_timeout(300)

    def aucune_bulle(contexte):
        # FR : garde-fou des tours Converge n° 1-2 (C1-1) : contrôle EXPLICITE avant chaque survol — si une bulle est encore ouverte, le ok échoue en nommant l'étape au lieu de planter sur un hover intercepté. / EN: explicit control before every hover.
        n = pg.locator("[data-infobulle-perk]").count()
        ok(f"aucune bulle ouverte avant : {contexte}", n == 0, f"{n} bulle(s) encore ouverte(s)")
        return n == 0

    def survoler(selecteur, contexte, attente=550):
        pg.mouse.move(5, 5); pg.wait_for_timeout(350)   # laisser la bulle précédente se fermer (150 ms)
        if not aucune_bulle(contexte):
            pg.keyboard.press("Escape"); pg.wait_for_timeout(200)   # récupération : Échap ferme la bulle seule, pour que la suite tourne
        pg.locator(selecteur).first.hover()
        pg.wait_for_timeout(attente)   # ouverture au survol : 300 ms
        return pg.locator("[data-infobulle-perk]")

    def tab_jusqua(js_predicat, max_coups=400):
        for _ in range(max_coups):
            pg.keyboard.press("Tab"); pg.wait_for_timeout(20)
            if pg.evaluate(js_predicat):
                return True
        return False

    # ---------- SOUHAITS (endroit 3) ----------
    SOU = "[data-test-souhaits]"
    bulle = survoler(f"{SOU} [data-perk-visee='6901']", "le survol de la perk visée 6901 (Souhaits, endroit 3)")
    texte = bulle.inner_text().lower() if bulle.count() else ""
    ok("ENDROIT 3 (Souhaits) : le survol de l'icône de la perk visée ouvre la bulle avec le nom, « Bungie » et la description du perk VISÉ", bulle.count() == 1 and "canon x" in texte and "bungie" in texte and "un canon x." in texte, texte[:200])
    ok("ENDROIT 3 (Souhaits) : la mention « ✔ obtenue sur un de vos exemplaires » est dans la bulle (l'exemplaire possédé porte la perk visée)", "✔ obtenue sur un de vos exemplaires" in texte, texte[:250])
    ok("ENDROIT 3 (Souhaits) : pas de rubrique « Version améliorée » (le perk visé est montré tel quel — le hash visé peut être lui-même une version améliorée)", "version améliorée" not in texte, texte[:200])
    pg.locator(f"{SOU} [data-carte-souhait]").first.scroll_into_view_if_needed(); pg.wait_for_timeout(200)
    pg.screenshot(path=f"{SORTIE}/capture-souhaits.png")

    ok("CRITÈRE 6 (Souhaits) : AUCUN `title` sur les icônes de perks visées", pg.evaluate("(() => { const el = [...document.querySelectorAll('[data-test-souhaits] [data-perk-visee]')]; return el.length > 0 && el.every(e => !e.hasAttribute('title')); })()"))
    ok("CRITÈRE 6 (Souhaits) : l'icône de la perk visée est focusable (tabIndex posé par InfobullePerk) et garde son nom masqué pour les lecteurs d'écran", pg.evaluate("(() => { const e = document.querySelector('[data-test-souhaits] [data-perk-visee]'); return !!e && e.tabIndex === 0 && e.textContent.includes('Canon X'); })()"))
    pg.mouse.move(5, 5); pg.wait_for_timeout(350)
    ok("TAB (Souhaits) : Tab atteint l'icône de la perk visée et ouvre la bulle aussitôt", tab_jusqua("document.activeElement?.dataset?.perkVisee === '6901'") and (pg.wait_for_timeout(250), pg.locator("[data-infobulle-perk]").count() == 1 and "canon x" in pg.locator("[data-infobulle-perk]").inner_text().lower())[1])
    pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
    ok("Échap ferme la bulle ouverte au clavier (Souhaits)", pg.locator("[data-infobulle-perk]").count() == 0)

    ok("aucune erreur JavaScript", len(erreurs) == 0, erreurs[:3])
    b.close()

print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
