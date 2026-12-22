import glob, os, statistics, subprocess, sys
from playwright.sync_api import sync_playwright

racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "infobulle-poids"], capture_output=True).returncode != 0:
    print("❌ construction de la page impossible")
    sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/ms-playwright/chromium-*/chrome-linux/chrome")))), None)
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond))
    print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:800]) if detail and not cond else "")

URL = "file://" + racine + "/tests/ui/_sortie/infobulle-poids.html"
with sync_playwright() as p:
    navigateur = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    erreurs = []
    ctx = navigateur.new_context(viewport={"width": 1280, "height": 1400})
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: erreurs.append(str(e)))
    pg.add_init_script("""
window.__appelsMatchMediaHoverNone = 0;
const matchMediaOriginal = window.matchMedia.bind(window);
window.matchMedia = (requete) => {
  if (requete === "(hover: none)") window.__appelsMatchMediaHoverNone += 1;
  return matchMediaOriginal(requete);
};
""")
    pg.goto(URL)
    pg.wait_for_function("window.__pret===true")
    pg.wait_for_function("document.querySelectorAll('#bloc-corps-inventaire [data-infobulle-declencheur]').length === 2100")
    appels_match_media = pg.evaluate("window.__appelsMatchMediaHoverNone")
    print(f"MESURE PC matchMedia (hover: none) appels au montage={appels_match_media}")
    ok("PC : matchMedia « (hover: none) » est appelé au plus 2 fois pendant le montage", appels_match_media <= 2, appels_match_media)
    ok("PC : la requête (hover: none) est fausse", pg.evaluate("matchMedia('(hover: none)').matches") is False)
    ok("PC : 300 armes produisent 2 100 déclencheurs (1 800 perks/origines + 300 résumés)", pg.locator("#bloc-corps-inventaire [data-infobulle-declencheur]").count() == 2100)
    total = pg.locator("#bloc-corps-inventaire *").count()
    enveloppes = pg.locator("#bloc-corps-inventaire .fa-infobulle-declencheur").count()
    boutons = pg.locator("#bloc-corps-inventaire [data-infobulle-i]").count()
    reference = total - enveloppes - boutons
    print(f"MESURE PC DOM éléments={total} enveloppes={enveloppes} boutons_i={boutons} reference={reference}")
    ok("PC : aucun bouton « i » dans le DOM", boutons == 0, boutons)
    ok("PC : aucune enveloppe .fa-infobulle-declencheur dans le DOM", enveloppes == 0, enveloppes)
    ok("PC : le nombre d'éléments ne dépasse pas la même liste sans enveloppes ni « i »", total <= reference, {"total": total, "reference": reference})
    mesures = [pg.evaluate("window.__mesurerMontage()") for _ in range(5)]
    durees = [float(m["duree"]) for m in mesures]
    mediane = statistics.median(durees)
    print("MESURE PC premier montage (ms) : " + ", ".join(f"{d:.2f}" for d in durees) + f" ; médiane={mediane:.2f}")
    ok("PC : cinq montages mesurés et médiane affichée, sans seuil bloquant", len(durees) == 5 and mediane >= 0, durees)
    pg.close()
    ctx.close()

    ctx_touch = navigateur.new_context(has_touch=True, is_mobile=True, viewport={"width": 1280, "height": 1400})
    tactile = ctx_touch.new_page()
    tactile.on("pageerror", lambda e: erreurs.append(str(e)))
    tactile.goto(URL)
    tactile.wait_for_function("window.__pret===true")
    tactile.wait_for_function("document.querySelectorAll('#bloc-corps-inventaire [data-infobulle-i]').length === 2100")
    ok("Tactile : la requête (hover: none) est vraie", tactile.evaluate("matchMedia('(hover: none)').matches") is True)
    nb_i = tactile.locator("#bloc-corps-inventaire [data-infobulle-i]").count()
    ok("Tactile : un « i » pour chacun des 2 100 déclencheurs", nb_i == 2100, nb_i)
    tactile.evaluate("document.querySelectorAll('#bloc-corps-inventaire details').forEach(d => d.open = true)")
    tactile.wait_for_timeout(200)
    tactile.locator(".fa-infobulle-declencheur:has(img[alt='Armature adaptative']) [data-infobulle-i]:visible").first.tap()
    tactile.wait_for_timeout(350)
    bulle = tactile.locator("[data-infobulle-perk]")
    ok("Tactile : le « i » ouvre la bulle avec le contenu du perk", bulle.count() == 1 and "armature adaptative" in bulle.inner_text().lower(), bulle.all_inner_texts())
    tactile.close()
    ctx_touch.close()
    ok("aucune erreur JavaScript", len(erreurs) == 0, erreurs[:3])
    navigateur.close()

print(f"\n{sum(res)}/{len(res)} contrôles réussis")
sys.exit(0 if all(res) else 1)
