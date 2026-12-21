# FR : ⚠️ AJOUT (21/12/2026, lot C1, C1-6) - TEST D'INTERFACE des équerres = trait : styles calculés sur les vraies feuilles, angle sans chevauchement et atténuation mesurés sur captures Chromium à deviceScaleFactor 8. Le script construit sa page et enregistre les captures dans tests/ui/_sortie/equerres/. / EN: ⚠️ ADDED - UI test for brackets matching the horizontal rule: computed styles, clean corners and attenuation measured on scale-8 Chromium captures.
import glob, io, os, re, statistics, subprocess, sys
from playwright.sync_api import sync_playwright
from PIL import Image

racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "equerres"], capture_output=True).returncode != 0:
    print("❌ construction de la page impossible"); sys.exit(1)
sortie = racine + "/tests/ui/_sortie/equerres"
os.makedirs(sortie, exist_ok=True)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:500]) if (detail and not cond) else "")
def normalise(texte):
    return re.sub(r"\s+", "", texte or "").lower()
def couleur_presente(fond, rgb, alpha):
    n = normalise(fond); r, g, b = rgb
    formes = {f"{alpha:g}", f"{alpha:.2f}", f"{alpha:.2f}".lstrip("0")}
    for a in formes:
        if any(v in n for v in (f"rgb({r},{g},{b}/{a})", f"rgb({r},{g},{b},{a})", f"rgba({r},{g},{b},{a})")):
            return True
    return False
INTERDITS = ["rgb(255,255,255)", "#ffffff", "rgb(255,251,230)", "#fffbe6", "rgb(255,243,196)", "#fff3c4", "rgb(143,243,255)", "#8ff3ff", "rgb(233,255,210)", "#e9ffd2", "rgb(227,236,255)", "#e3ecff", "rgb(255,214,214)", "#ffd6d6", "rgb(217,221,226)", "#d9dde2", "rgb(90,95,107)", "#5a5f6b"]
CASES = [
    ("eq", "bouton .fa-eq", (232, 235, 239), False),
    ("eq-compact", "bouton compact", (232, 235, 239), False),
    ("eq-actif", "bouton aria-pressed", (143, 243, 255), False),
    ("eq", "bouton :focus-visible", (143, 243, 255), True),
    ("eq-enjeu", "bouton doré .fa-eq--enjeu", (255, 233, 168), False),
    ("eq-enjeu", "bouton doré :focus-visible", (255, 233, 168), True),
    ("eq-desactive", "bouton désactivé", (90, 95, 107), False),
    ("pastille-pret", "pastille prête", (127, 216, 143), False),
    ("pastille-en-cours", "pastille en cours", (147, 180, 249), False),
    ("pastille-perime", "pastille périmée", (232, 197, 71), False),
    ("pastille-simule", "pastille simulée", (232, 197, 71), False),
    ("pastille-erreur", "pastille erreur", (240, 138, 138), False),
    ("pastille-attente", "pastille attente", (107, 111, 122), False),
    ("carte", "carte choisie", (28, 198, 255), False),
    ("carte-compacte", "carte compacte non choisie", (232, 235, 239), False),
    ("encart", "fenêtre .fa-encart", (232, 235, 239), False),
    ("encart-compact", "encart compact", (232, 235, 239), False),
    ("encart-enjeu", "fenêtre dorée", (255, 233, 168), False),
    ("infobulle", "bulle .fa-encart.fa-infobulle", (232, 235, 239), False),
]
def coordonnees(im, box, x, y):
    return (max(0, min(im.width - 1, round(x * im.width / box["width"]))), max(0, min(im.height - 1, round(y * im.height / box["height"]))))
def median_pixel(im, x, y):
    pixels = []
    for xx in range(max(0, x - 1), min(im.width, x + 2)):
        for yy in range(max(0, y - 1), min(im.height, y + 2)):
            pixels.append(im.getpixel((xx, yy)))
    return tuple(int(statistics.median(p[i] for p in pixels)) for i in range(3))
def echantillon(im, box, x, y):
    return median_pixel(im, *coordonnees(im, box, x, y))
def somme(c):
    return sum(c[:3])
def contraste(c, fond):
    return sum(abs(c[i] - fond[i]) for i in range(3))
def capture(page, selecteur, nom):
    loc = page.locator(selecteur); box = loc.bounding_box(); chemin = sortie + "/" + nom
    loc.screenshot(path=chemin)
    return Image.open(chemin).convert("RGB"), box

with sync_playwright() as p:
    navigateur = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    contexte = navigateur.new_context(viewport={"width": 1000, "height": 900}, device_scale_factor=8)
    page = contexte.new_page(); erreurs = []
    page.on("pageerror", lambda e: erreurs.append(str(e)))
    page.goto("file://" + racine + "/tests/ui/_sortie/equerres.html"); page.wait_for_function("window.__pret===true"); page.wait_for_timeout(250)
    for identifiant, nom, rgb, focus in CASES:
        loc = page.locator("#" + identifiant)
        page.evaluate("document.activeElement && document.activeElement.blur()")
        if focus: loc.focus()
        style = loc.evaluate("e => { const s = getComputedStyle(e); return { trait: s.getPropertyValue('--fa-trait').trim(), fond: s.backgroundImage }; }")
        ok(f"{nom} : --fa-trait calculé = 1px", style["trait"] == "1px", style["trait"])
        fond_normalise = normalise(style["fond"])
        couleurs_ok = couleur_presente(style["fond"], rgb, .55) and couleur_presente(style["fond"], rgb, 0)
        forme_ok = style["fond"].count("35%") == 8 and "45%" not in style["fond"]
        anciens_absents = not any(interdit in fond_normalise for interdit in INTERDITS)
        ok(f"{nom} : 8 bras C/C 35%/C0, teinte {rgb} à /.55, sans ancienne couleur vive", couleurs_ok and forme_ok and anciens_absents, style["fond"][:450])

    # FR : angle haut-droit — la référence est hors de l'ancien bras vertical (2/3 px) mais dans le premier tiers du nouveau. / EN: top-right corner — reference is outside the old vertical arm but inside the new full-intensity third.
    for identifiant, nom, décalage, zoom_largeur, zoom_hauteur in (("eq", "eq", 2.25, 24, 24), ("encart", "encart", 14, 20, 44)):
        im, box = capture(page, "#" + identifiant, f"angle-{nom}.png")
        angle = somme(im.getpixel((im.width - 1, 0)))
        reference = somme(echantillon(im, box, box["width"] - décalage, 0))
        ok(f"ANGLE NET {nom} : somme R+G+B du pixel d'angle ≤ 105 % du bras plein voisin (échelle 8)", reference > 0 and angle <= reference * 1.05, {"angle": angle, "reference": reference, "ratio": round(angle / max(1, reference), 3)})
        largeur_zoom = round(zoom_largeur * im.width / box["width"]); hauteur_zoom = round(zoom_hauteur * im.height / box["height"])
        zoom = im.crop((max(0, im.width - largeur_zoom), 0, im.width, min(im.height, hauteur_zoom)))
        zoom.resize((zoom.width * 2, zoom.height * 2), Image.Resampling.NEAREST).save(sortie + f"/zoom-angle-{nom}.png")

    # FR : atténuation du bras horizontal haut-gauche de l'encart, avec arrivée effective à transparent en plus des 50 % demandés. / EN: attenuation of the encart's top-left horizontal arm, including effective transparency in addition to the required 50% drop.
    im, box = capture(page, "#encart", "attenuation-encart.png")
    bras = page.locator("#encart").evaluate("e => parseFloat(getComputedStyle(e).getPropertyValue('--fa-bras'))")
    fond = echantillon(im, box, bras + 4, 0)
    proche = contraste(echantillon(im, box, 4, 0), fond)
    bout = contraste(echantillon(im, box, bras - .5, 0), fond)
    ok("ATTÉNUATION encart : écart au fond au bout ≥ 50 % plus faible et arrivée à transparent (échelle 8)", proche > 0 and bout <= proche * .5 and bout <= max(10, proche * .12), {"proche": proche, "bout": bout, "fond": fond, "ratio": round(bout / max(1, proche), 3)})

    contexte2 = navigateur.new_context(viewport={"width": 1000, "height": 900}, device_scale_factor=2)
    page2 = contexte2.new_page(); page2.on("pageerror", lambda e: erreurs.append(str(e)))
    page2.goto("file://" + racine + "/tests/ui/_sortie/equerres.html"); page2.wait_for_function("window.__pret===true"); page2.wait_for_timeout(200)
    for identifiant, nom in (("eq", "bouton"), ("pastille-pret", "pastille"), ("carte", "carte-choisie"), ("encart", "fenetre-normale"), ("encart-enjeu", "fenetre-doree")):
        page2.locator("#" + identifiant).screenshot(path=sortie + f"/{nom}.png")
    ok("aucune erreur JavaScript dans les deux contextes", len(erreurs) == 0, erreurs[:3])
    navigateur.close()

charte = open(racine + "/src/styles/charte.css", encoding="utf-8").read()
index = open(racine + "/src/index.css", encoding="utf-8").read()
ok("CHARTE : 7 épaisseurs à 1px, 120 arrêt à 35% et 60 bras verticaux raccourcis", charte.count("--fa-trait: 1px") == 7 and charte.count("35%") == 120 and charte.count("calc(var(--fa-bras) - var(--fa-trait))") == 60, {"trait": charte.count("--fa-trait: 1px"), "35%": charte.count("35%"), "verticaux": charte.count("calc(var(--fa-bras) - var(--fa-trait))")})
ok("INFOBULLE : épaisseur à 1px, 8 arrêt à 35% et 4 bras verticaux raccourcis", index.count("--fa-trait: 1px") == 1 and index.count("35%") == 8 and index.count("calc(var(--fa-bras) - var(--fa-trait))") == 4, {"trait": index.count("--fa-trait: 1px"), "35%": index.count("35%"), "verticaux": index.count("calc(var(--fa-bras) - var(--fa-trait))")})
print(f"\nCaptures : {sortie}")
print(f"{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
