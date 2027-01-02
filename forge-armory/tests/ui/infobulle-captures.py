import os, struct, subprocess, sys, zlib
from playwright.sync_api import sync_playwright

if len(sys.argv) != 5:
    print("usage : infobulle-captures.py <racine-avant> <racine-apres> <sortie-avant> <sortie-apres>")
    sys.exit(2)
racine_avant, racine_apres = map(os.path.abspath, sys.argv[1:3])
sortie_avant, sortie_apres = map(os.path.abspath, sys.argv[3:5])
os.makedirs(sortie_avant, exist_ok=True)
os.makedirs(sortie_apres, exist_ok=True)

def construire(racine):
    for page in ("infobulle-build-analyzer", "infobulle-doctrine", "inventaire", "simulation-mods", "artefact"):
        if subprocess.run(["node", "tests/ui/build.mjs", page], cwd=racine, capture_output=True).returncode != 0:
            print("❌ construction impossible :", racine, page)
            sys.exit(1)

def lire_png(chemin):
    data = open(chemin, "rb").read()
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError("PNG invalide : " + chemin)
    pos = 8
    idat = []
    while pos < len(data):
        longueur = struct.unpack(">I", data[pos:pos + 4])[0]
        type_chunk = data[pos + 4:pos + 8]
        corps = data[pos + 8:pos + 8 + longueur]
        if type_chunk == b"IHDR":
            largeur, hauteur, profondeur, couleur, _, _, entrelace = struct.unpack(">IIBBBBB", corps)
        elif type_chunk == b"IDAT":
            idat.append(corps)
        pos += longueur + 12
    if profondeur != 8 or couleur not in (2, 6) or entrelace != 0:
        raise ValueError("Format PNG non pris en charge : " + chemin)
    bpp = 4 if couleur == 6 else 3
    stride = largeur * bpp
    brut = zlib.decompress(b"".join(idat))
    resultat = bytearray()
    precedent = bytearray(stride)
    offset = 0
    for _ in range(hauteur):
        filtre = brut[offset]
        offset += 1
        ligne = bytearray(brut[offset:offset + stride])
        offset += stride
        for x in range(stride):
            gauche = ligne[x - bpp] if x >= bpp else 0
            haut = precedent[x]
            diagonale = precedent[x - bpp] if x >= bpp else 0
            if filtre == 1:
                ligne[x] = (ligne[x] + gauche) & 255
            elif filtre == 2:
                ligne[x] = (ligne[x] + haut) & 255
            elif filtre == 3:
                ligne[x] = (ligne[x] + ((gauche + haut) // 2)) & 255
            elif filtre == 4:
                p = gauche + haut - diagonale
                pa, pb, pc = abs(p - gauche), abs(p - haut), abs(p - diagonale)
                predict = gauche if pa <= pb and pa <= pc else (haut if pb <= pc else diagonale)
                ligne[x] = (ligne[x] + predict) & 255
            elif filtre != 0:
                raise ValueError("Filtre PNG inconnu")
        resultat.extend(ligne)
        precedent = ligne
    return largeur, hauteur, bpp, bytes(resultat)

def capturer_serie(navigateur, racine, sortie):
    ctx = navigateur.new_context(viewport={"width": 1400, "height": 1600}, device_scale_factor=2)
    erreurs = []

    def page(nom, params=""):
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: erreurs.append(str(e)))
        pg.goto("file://" + racine + "/tests/ui/_sortie/" + nom + ".html" + params)
        pg.wait_for_function("window.__pret===true")
        pg.wait_for_timeout(600)
        return pg

    def stabiliser(pg):
        pg.evaluate("document.fonts.ready")
        pg.wait_for_function("Array.from(document.images).every(i => i.complete)")
        pg.evaluate("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")

    def capturer(pg, nom, selecteur):
        cible = pg.locator(selecteur).first
        cible.wait_for(state="attached")
        cible.evaluate("e => e.scrollIntoView({ block: 'center' })")
        pg.mouse.move(5, 5)
        pg.wait_for_timeout(400)
        stabiliser(pg)
        pg.screenshot(path=os.path.join(sortie, nom + "-ferme.png"), animations="disabled")
        cible.hover()
        pg.wait_for_timeout(550)
        bulle = pg.locator("[data-infobulle-perk]")
        if bulle.count() != 1:
            raise RuntimeError("Bulle absente pour " + nom)
        box = bulle.bounding_box()
        pg.mouse.move(box["x"] + 18, box["y"] + 18)
        pg.wait_for_timeout(250)
        stabiliser(pg)
        pg.screenshot(path=os.path.join(sortie, nom + "-ouvert.png"), animations="disabled")
        print("CAPTURE", os.path.basename(racine), nom)
        pg.mouse.move(5, 5)
        pg.wait_for_timeout(400)
        if pg.locator("[data-infobulle-perk]").count():
            pg.keyboard.press("Escape")
            pg.wait_for_timeout(200)
        pg.close()

    def capturer_sans_bulle(pg, nom, selecteur):
        # ⚠️ AJOUT (01/01/2027, nettoyage, N4b-5) : capture SANS bulle (l'ancien endroit 7 n'existe plus dans ExplorateurCompact) : une seule image « -ferme.png ».
        cible = pg.locator(selecteur).first
        cible.wait_for(state="attached")
        cible.evaluate("e => e.scrollIntoView({ block: 'center' })")
        pg.mouse.move(5, 5)
        pg.wait_for_timeout(400)
        stabiliser(pg)
        pg.screenshot(path=os.path.join(sortie, nom + "-ferme.png"), animations="disabled")
        print("CAPTURE", os.path.basename(racine), nom)
        pg.close()

    pg = page("infobulle-build-analyzer")
    capturer(pg, "mon-build", "[data-test-monbuild] img[alt='Canon X']")

    pg = page("infobulle-build-analyzer")
    # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-5) : « mon-inventaire » renommé « trouver-un-objet » — la section `[data-test-inventaire]` monte désormais le vrai ExplorateurCompact. L'ancien endroit 7 (bulle de perk sur une ligne) est S et retiré : on capture le RÉSULTAT DE RECHERCHE SANS bulle (pas de bulle à ouvrir sur les lignes du compact).
    pg.locator('[data-groupe-compact=ou] [data-sous-menu=inventaire]').click()
    pg.locator('[data-groupe-compact=quoi] [data-sous-menu=armes]').click()
    pg.locator("[data-explorateur-compact] input[type=text]").fill("Fusil à paliers")
    pg.wait_for_selector('[data-compact-ligne="i1"]', timeout=8000); pg.wait_for_timeout(400)
    capturer_sans_bulle(pg, "trouver-un-objet", "[data-test-inventaire]")

    pg = page("infobulle-build-analyzer")
    capturer(pg, "souhaits", "[data-test-souhaits] [data-perk-visee='6901']")

    pg = page("infobulle-doctrine")
    pg.wait_for_timeout(1200)
    capturer(pg, "doctrine", ".carte-classe:has-text('Aspect solaire A')")

    pg = page("inventaire", "?casquechatoyant&plugliste")
    # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-4a) : la fenêtre s'ouvre depuis le vrai « Trouver un objet » (ExplorateurCompact).
    pg.locator('[data-groupe-compact=ou] [data-sous-menu=inventaire]').click()
    pg.locator('[data-groupe-compact=quoi] [data-sous-menu=armures]').click()
    pg.locator("[data-explorateur-compact] input[type=text]").fill("Casque chatoyant")
    pg.wait_for_selector("[data-compact-ligne]")
    pg.locator("[data-compact-ligne]").filter(has_text="Casque chatoyant").first.locator("button").first.click()
    pg.wait_for_selector("[data-fenetre-details]")
    pg.wait_for_timeout(400)
    capturer(pg, "details-armure", "[data-fenetre-details] [data-plug='9501']")

    pg = page("simulation-mods", "?raid=1")
    if pg.locator("[data-simulation-ouverte]").count() == 0:
        pg.locator("[data-basculer-modifier]").click()
        pg.wait_for_timeout(300)
    capturer(pg, "simulation", "[data-bloc=autres] [data-plug='9801']")

    pg = page("artefact")
    capturer(pg, "artefact", "[data-emplacement='0']")
    ctx.close()
    if erreurs:
        print("❌ erreurs JavaScript", erreurs[:5])
        sys.exit(1)

construire(racine_avant)
construire(racine_apres)
with sync_playwright() as p:
    navigateur = p.chromium.launch()
    capturer_serie(navigateur, racine_avant, sortie_avant)
    capturer_serie(navigateur, racine_apres, sortie_apres)
    navigateur.close()

echecs = 0
for nom in ("mon-build", "trouver-un-objet", "souhaits", "doctrine", "details-armure", "simulation", "artefact"):   # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-5) : « mon-inventaire » renommé « trouver-un-objet » (capture sans bulle : un seul état « ferme »)
    for etat in (("ferme",) if nom == "trouver-un-objet" else ("ferme", "ouvert")):
        fichier = nom + "-" + etat + ".png"
        a = lire_png(os.path.join(sortie_avant, fichier))
        b = lire_png(os.path.join(sortie_apres, fichier))
        identiques = a == b
        if not identiques:
            echecs += 1
        details = "identiques" if identiques else "différents"
        if a[:2] == b[:2] and not identiques:
            bpp = a[2]
            pixels = [(i // bpp) for i in range(0, len(a[3]), bpp) if a[3][i:i + bpp] != b[3][i:i + bpp]]
            xs = [pixel % a[0] for pixel in pixels]
            ys = [pixel // a[0] for pixel in pixels]
            zone = f"x={min(xs)}..{max(xs)}, y={min(ys)}..{max(ys)}" if pixels else "zone vide"
            details += f" ({len(pixels)} pixels, {zone})"
        print(("✅" if identiques else "❌"), "COMPARAISON", fichier, details)
print(f"\n{14 - echecs}/14 comparaisons pixel identiques")
sys.exit(0 if echecs == 0 else 1)
