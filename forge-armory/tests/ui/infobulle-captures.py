import os, struct, subprocess, sys, zlib
from playwright.sync_api import sync_playwright

racine = os.getcwd()
sortie = os.path.abspath(sys.argv[1])
os.makedirs(sortie, exist_ok=True)
reference = os.path.abspath(sys.argv[2]) if len(sys.argv) > 2 else None
for page in ("infobulle-build-analyzer", "infobulle-doctrine", "inventaire", "simulation-mods", "artefact"):
    if subprocess.run(["node", "tests/ui/build.mjs", page], capture_output=True).returncode != 0:
        print("❌ construction impossible :", page)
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
    return largeur, hauteur, bytes(resultat)

with sync_playwright() as p:
    navigateur = p.chromium.launch()
    ctx = navigateur.new_context(viewport={"width": 1400, "height": 1600})
    erreurs = []

    def page(nom, params=""):
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: erreurs.append(str(e)))
        pg.goto("file://" + racine + "/tests/ui/_sortie/" + nom + ".html" + params)
        pg.wait_for_function("window.__pret===true")
        pg.wait_for_timeout(600)
        return pg

    def capturer(pg, nom, selecteur):
        cible = pg.locator(selecteur).first
        cible.wait_for(state="attached")
        pg.mouse.move(5, 5)
        pg.wait_for_timeout(400)
        pg.screenshot(path=os.path.join(sortie, nom + "-ferme.png"), full_page=True, animations="disabled")
        cible.hover()
        pg.wait_for_timeout(550)
        bulle = pg.locator("[data-infobulle-perk]")
        if bulle.count() != 1:
            raise RuntimeError("Bulle absente pour " + nom)
        box = bulle.bounding_box()
        pg.mouse.move(box["x"] + 18, box["y"] + 18)
        pg.wait_for_timeout(250)
        pg.screenshot(path=os.path.join(sortie, nom + "-ouvert.png"), full_page=True, animations="disabled")
        print("CAPTURE", nom)
        pg.mouse.move(5, 5)
        pg.wait_for_timeout(400)
        if pg.locator("[data-infobulle-perk]").count():
            pg.keyboard.press("Escape")
            pg.wait_for_timeout(200)
        pg.close()

    pg = page("infobulle-build-analyzer")
    pg.locator("[data-test-inventaire]").get_by_role("button", name="Charger mon inventaire").click()
    pg.wait_for_timeout(700)
    capturer(pg, "mon-build", "[data-test-monbuild] img[alt='Canon X']")
    pg.close()

    pg = page("infobulle-build-analyzer")
    pg.locator("[data-test-inventaire]").get_by_role("button", name="Charger mon inventaire").click()
    pg.wait_for_timeout(700)
    pg.evaluate("document.querySelectorAll('[data-test-inventaire] details:not([open]) > summary').forEach(s => s.click())")
    pg.wait_for_timeout(300)
    capturer(pg, "mon-inventaire", "[data-test-inventaire] img[alt='Canon X']")
    pg.close()

    pg = page("infobulle-build-analyzer")
    capturer(pg, "souhaits", "[data-test-souhaits] [data-perk-visee='6901']")
    pg.close()

    pg = page("infobulle-doctrine")
    pg.wait_for_timeout(1200)
    capturer(pg, "doctrine", ".carte-classe:has-text('Aspect solaire A')")
    pg.close()

    pg = page("inventaire", "?casquechatoyant&plugliste")
    pg.get_by_role("button", name="Charger mon inventaire").click()
    pg.wait_for_timeout(600)
    pg.evaluate("document.querySelectorAll('details').forEach(d => d.open = true)")
    pg.locator("li").filter(has_text="Casque chatoyant").first.get_by_role("button", name="Détails").click()
    pg.wait_for_selector("[data-fenetre-details]")
    pg.wait_for_timeout(400)
    capturer(pg, "details-armure", "[data-fenetre-details] [data-plug='9501']")
    pg.close()

    pg = page("simulation-mods", "?raid=1")
    if pg.locator("[data-simulation-ouverte]").count() == 0:
        pg.locator("[data-basculer-modifier]").click()
        pg.wait_for_timeout(300)
    capturer(pg, "simulation", "[data-bloc=autres] [data-plug='9801']")
    pg.close()

    pg = page("artefact")
    capturer(pg, "artefact", "[data-emplacement='0']")
    pg.close()

    ctx.close()
    navigateur.close()
    if erreurs:
        print("❌ erreurs JavaScript", erreurs[:5])
        sys.exit(1)

if reference:
    echecs = 0
    for nom in ("mon-build", "mon-inventaire", "souhaits", "doctrine", "details-armure", "simulation", "artefact"):
        for etat in ("ferme", "ouvert"):
            fichier = nom + "-" + etat + ".png"
            a = lire_png(os.path.join(reference, fichier))
            b = lire_png(os.path.join(sortie, fichier))
            identiques = a == b
            if not identiques:
                echecs += 1
            details = "identiques" if identiques else "différents"
            if a[:2] == b[:2] and not identiques:
                differences = sum(x != y for x, y in zip(a[2], b[2]))
                details += f" ({differences} octets de pixels)"
            print(("✅" if identiques else "❌"), "COMPARAISON", fichier, details)
    print(f"\n{14 - echecs}/14 comparaisons pixel identiques")
    sys.exit(0 if echecs == 0 else 1)
