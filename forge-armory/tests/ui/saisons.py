# FR : ⚠️ AJOUT (14/10/2026, v0.4.11), RÉÉCRIT le 15/10/2026 (l'utilisateur a rejeté la pastille agrandie puis alignée : « remets l'icône à la taille qu'on avait au début ») - TEST D'INTERFACE de l'ICÔNE DE SAISON : (1) sur les VIGNETTES d'armes ET d'armures (Mon Inventaire, Coffre, Mon Build, liste de la Forge, Collection) : le FILIGRANE de Bungie superposé TEL QUEL (symbole en haut à gauche, comme en jeu), l'icône façonnée à sa taille d'origine (un tiers de la vignette) en bas à gauche ; (2) dans les fenêtres Détails (Mon Inventaire, Coffre, Mon Build, Forge, Collection) : « directement à droite du nom », cadrée sur le symbole ; (3) PAS DE CADRE NOIR : mesuré sur les PIXELS dans le navigateur avec un filigrane d'essai qui reproduit la bande sombre translucide du vrai filigrane (mesurée sur la capture du jeu de l'utilisateur) ; (4) le NOM déduit des autres objets de même filigrane, y compris pour une fenêtre ouverte PENDANT le balayage.
# VRAIS composants, faux Manifest (`?saisons`). Depuis la racine : python3 tests/ui/saisons.py   (construit les pages lui-même ; demande Pillow pour lire les pixels)
# ⚠️ Ne dit RIEN de la présence réelle du filigrane dans le Manifest de l'utilisateur, ni de la forme des symboles des autres saisons. EN: ⚠️ ADDED, REWRITTEN - season icon: watermark overlaid as in the game on thumbnails, cropped icon in the Details windows (no dark frame, pixel-measured), deduced season name.
import glob, io, os, struct, subprocess, sys, zlib
from PIL import Image
from playwright.sync_api import sync_playwright
racine = os.getcwd()
for page in ("resumebuild", "forge"):   # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-3) : plus aucune ouverture de inventaire.html — la partie « Mon Inventaire » passe sur la vraie Forge.
    if subprocess.run(["node", "tests/ui/build.mjs", page], capture_output=True).returncode != 0: print("❌ construction impossible :", page); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:520]) if (detail and not cond) else "")
def png_rgba(w, h, pixel):
    brut = b"".join(b"\x00" + b"".join(bytes(pixel(x, y)) for x in range(w)) for y in range(h))
    morceau = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    return b"\x89PNG\r\n\x1a\n" + morceau(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)) + morceau(b"IDAT", zlib.compress(brut)) + morceau(b"IEND", b"")
PNG = png_rgba(1, 1, lambda x, y: (52, 60, 78, 255))
# filigrane d'ESSAI à l'image du vrai (mesures de la capture du jeu) : une BANDE SOMBRE TRANSLUCIDE de 0 à 25,9 % de la largeur sur toute la hauteur, et un symbole blanc (disque) de 5,7 % à 20,3 % x 3,8 % à 19,3 %
def filigrane(x, y):
    px, py = (x + 0.5) / 96, (y + 0.5) / 96
    cx, cy, r = 0.130, 0.1155, 0.073
    if (px - cx) ** 2 + (py - cy) ** 2 <= r * r: return (255, 255, 255, 255)
    return (0, 0, 0, 128) if px < 0.259 else (0, 0, 0, 0)
FILIGRANE = png_rgba(96, 96, filigrane)
URL = "https://www.bungie.net/img/saison-sorciere.png"
# filigrane d'une ligne ou d'une carte : position et taille relatives à la vignette, et icône façonnée éventuelle
FILI = """(el) => { const img = el.querySelector('img:not([data-filigrane-saison])'); const f = el.querySelector('[data-filigrane-saison]'); const c = el.querySelector('[data-badge-faconnee]'); if (!img) return { absent: !f }; const a = img.getBoundingClientRect(); const out = { tw: a.width, absent: !f, faconnee: !!c }; if (f) { const b = f.getBoundingClientRect(); out.dx = b.left - a.left; out.dy = b.top - a.top; out.w = b.width; out.h = b.height; out.src = f.getAttribute('src'); out.aria = f.getAttribute('aria-hidden'); } if (c) { const s = c.querySelector('svg').getBoundingClientRect(), r = c.getBoundingClientRect(); out.glypheFaconnee = Math.round(s.width * 100) / 100; out.fx = r.left - a.left; out.fy = r.top - a.top; out.retraitBas = a.bottom - r.bottom; out.carreFaconnee = Math.round(r.width * 100) / 100; } return out; }"""
# icône de saison d'une FENÊTRE : place par rapport au nom et à l'élément suivant
ICONE = """() => { const toutes = [...document.querySelectorAll('[data-icone-saison]')]; const i = toutes[0]; if (!i) return null; const conteneur = i.parentElement; const nom = [...conteneur.children].find(c => c !== i && !c.hasAttribute('data-icone-titre-faconnee') && c.textContent.trim().length > 0 && !c.hasAttribute('data-icones-fenetre')); const suivant = i.nextElementSibling; const a = i.getBoundingClientRect(), n = nom.getBoundingClientRect(); const img = i.querySelector('img'); const im = img.getBoundingClientRect(); const s = suivant ? suivant.getBoundingClientRect() : null; return { droiteDuNom: a.left >= n.right - 1, ecart: Math.round(a.left - n.right), memeLigne: Math.abs((a.top + a.height / 2) - (n.top + n.height / 2)) <= 8, avantSuivant: !s || a.right <= s.left + 1, cote: Math.round(a.width * 10) / 10, imgCote: Math.round(im.width * 100) / 100, decalX: Math.round((im.left - a.left) * 100) / 100, decalY: Math.round((im.top - a.top) * 100) / 100, melange: getComputedStyle(img).mixBlendMode, titre: i.getAttribute('title'), aria: i.getAttribute('aria-label'), role: i.getAttribute('role'), src: img.getAttribute('src'), nb: toutes.length, x: a.left, y: a.top }; }"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1280, "height": 1100}); erreurs = []
    ctx.route("**/www.bungie.net/**", lambda r: r.fulfill(status=200, content_type="image/png", body=PNG))
    def ouvrir(page, params, contexte=None):
        q = (contexte or ctx).new_page(); q.on("pageerror", lambda e: erreurs.append(str(e))); q.on("dialog", lambda d: d.dismiss())
        q.goto("file://" + racine + f"/tests/ui/_sortie/{page}.html{params}"); q.wait_for_function("window.__pret===true"); q.wait_for_timeout(350); return q
    # ---------- 1. Forge › Inventaire (armes puis armures) : vignettes ----------
    # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-3) : l'ancien « Mon Inventaire / Coffre » (SelecteurInventaire) est remplacé par la vraie Forge (`forge.html?inventaire=1…` : InventaireArmes / InventaireArmures, même VignetteArme). Vignette de 44 px sur la Forge (31 px dans l'ancienne liste — mesuré, voir PR).
    pg = ouvrir("forge", "?inventaire=1&saisons=1&faconnees=1&armures=1&sansimage=1")
    pg.get_by_role("tab", name="Inventaire").click(); pg.wait_for_selector("[data-arme-possedee]", timeout=8000); pg.wait_for_timeout(400)
    carte = lambda i: pg.locator(f'[data-arme-possedee="{i}"]')
    g = {i: carte(i).evaluate(FILI) for i in ("w1", "w4", "w3", "w7")}
    nb_fili_armes = pg.evaluate("[...document.querySelectorAll('[data-arme-possedee]')].filter(e => e.querySelector('[data-filigrane-saison]')).length")
    pg.get_by_role("tab", name="Armures").click(); pg.wait_for_selector("[data-armure-possedee]", timeout=8000); pg.wait_for_timeout(400)
    g["a1"] = pg.locator('[data-armure-possedee="a1"]').evaluate(FILI)
    nb_fili_armures = pg.evaluate("[...document.querySelectorAll('[data-armure-possedee]')].filter(e => e.querySelector('[data-filigrane-saison]')).length")
    ok("VIGNETTES (Forge › Inventaire, onglet armes puis armures) : le filigrane de saison est posé sur l'ARME (w1) et sur l'ARMURE (a1) dont le Manifest en a un ; absent d'une arme sans filigrane (w3) et d'une arme sans vignette (w7)", not g["w1"]["absent"] and not g["a1"]["absent"] and g["w3"]["absent"] and g["w7"]["absent"], g)
    ok("TAILLE D'ORIGINE (demande de l'utilisateur) : le filigrane recouvre EXACTEMENT la vignette de 44 px (même position, même taille : c'est l'image de Bungie telle quelle, symbole en haut à gauche, comme en jeu), avec la bonne image, et il est décoratif (aria-hidden) — 44 px sur la Forge, 31 px dans l'ancienne liste (mesuré)", all(abs(g[i]["dx"]) <= 0.6 and abs(g[i]["dy"]) <= 0.6 and abs(g[i]["w"] - 44) <= 0.6 and g[i]["tw"] == 44 and g[i]["src"] == URL and g[i]["aria"] == "true" for i in ("w1", "w4", "a1")), g)
    ok("l'icône FAÇONNÉE est à sa taille d'origine : un dessin de 14 px (un tiers de la vignette) dans sa pastille de 18 px, en bas à gauche, à 2 px du bord ; l'arme façonnée porte les deux marques (filigrane de saison, icône façonnée) — 14/18 px sur la Forge, 10/12 px dans l'ancienne liste (mesuré)", g["w4"]["faconnee"] and g["w4"]["glypheFaconnee"] == 14 and g["w4"]["carreFaconnee"] == 18 and g["w4"]["fx"] == 2 and g["w4"]["retraitBas"] == 2 and not g["w4"]["absent"], g["w4"])
    ok("en tout, EXACTEMENT quatre filigranes de saison sur les vignettes de l'onglet armes (w1, w2, w4, w5) et un seul sur l'onglet armures (a1)", nb_fili_armes == 4 and nb_fili_armures == 1, (nb_fili_armes, nb_fili_armures))
    pg.get_by_role("tab", name="Armes").click(); pg.wait_for_selector("[data-arme-possedee]", timeout=8000); pg.wait_for_timeout(300)
    carte("w1").click(); pg.wait_for_selector("[role=dialog]"); pg.wait_for_timeout(300)
    d = pg.evaluate(ICONE)
    ok("DÉTAILS d'une arme (Forge › Inventaire) : l'icône de saison est DIRECTEMENT à DROITE DU NOM (à moins de 12 px), sur la même ligne, AVANT les icônes de type d'arme, d'élément et de munitions ; une seule fois", d and d["droiteDuNom"] and 0 <= d["ecart"] <= 12 and d["memeLigne"] and d["avantSuivant"] and d["nb"] == 1, d)
    ok("l'icône est CADRÉE SERRÉ sur le symbole (l'image est 5,26 fois plus grande que l'icône, décalée de 4 % et 2,5 % : on ne voit que le coin du symbole, AVANT le bord de la bande sombre), de 18 px, mélangée en mode « écran », avec le nom ET le numéro de la saison en infobulle", d and d["cote"] == 18 and abs(d["imgCote"] - 94.74) <= 0.1 and abs(d["decalX"] + 3.79) <= 0.1 and abs(d["decalY"] + 2.37) <= 0.1 and d["melange"] == "screen" and d["titre"] == "Saison de la Sorcière (saison 22)" and d["aria"] == d["titre"] and d["role"] == "img" and d["src"] == URL, d)
    pg.keyboard.press("Escape"); pg.mouse.click(5, 5); pg.wait_for_timeout(150)
    pg.get_by_role("tab", name="Armures").click(); pg.wait_for_selector("[data-armure-possedee]", timeout=8000); pg.wait_for_timeout(300)
    pg.locator('[data-armure-possedee="a1"]').click(); pg.wait_for_selector("[role=dialog]"); pg.wait_for_timeout(300)
    da = pg.evaluate(ICONE)
    ok("DÉTAILS d'une ARMURE (casque) : l'icône de saison est aussi à droite du nom", da and da["droiteDuNom"] and da["memeLigne"] and da["nb"] == 1, da)
    pg.keyboard.press("Escape"); pg.mouse.click(5, 5); pg.wait_for_timeout(150)
    pg.get_by_role("tab", name="Armes").click(); pg.wait_for_selector("[data-arme-possedee]", timeout=8000); pg.wait_for_timeout(300)
    carte("w3").click(); pg.wait_for_selector("[role=dialog]"); pg.wait_for_timeout(300)
    ok("DÉTAILS d'un objet sans filigrane (w3) : pas d'icône de saison", pg.evaluate(ICONE) is None)
    pg.close()
    # ---------- 1 bis. NOM DÉDUIT : les objets n'ont PAS de seasonHash (cas des armes de l'utilisateur), un autre objet de même filigrane connaît la saison ----------
    nv = ouvrir("forge", "?inventaire=1&saisonsvoisin=1&faconnees=1")
    nv.get_by_role("tab", name="Inventaire").click(); nv.wait_for_selector("[data-arme-possedee]", timeout=8000); nv.wait_for_timeout(300)
    nv.locator('[data-arme-possedee="w1"]').click(); nv.wait_for_selector("[role=dialog]"); nv.wait_for_timeout(300)
    nv.wait_for_function("() => { const i = document.querySelector('[data-icone-saison]'); return i && i.getAttribute('title') === 'Saison de la Sorcière (saison 22)'; }", timeout=8000)
    dn = nv.evaluate(ICONE)
    ok("NOM DÉDUIT : un objet SANS seasonHash (comme tes armes) mais dont l'image de saison est partagée avec un autre objet qui connaît la sienne reçoit son vrai nom « Saison de la Sorcière (saison 22) » en infobulle et en nom accessible, tout seul, après le balayage en arrière-plan, toujours directement à droite du nom de l'arme", dn and dn["titre"] == "Saison de la Sorcière (saison 22)" and dn["aria"] == dn["titre"] and dn["droiteDuNom"] and 0 <= dn["ecart"] <= 12, dn)
    nv.close()
    # ---------- 1 ter. RÉAFFICHAGE : une fenêtre Détails ouverte PENDANT le balayage se met à jour toute seule ----------
    lent = ouvrir("forge", "?inventaire=1&saisonsvoisin=1&lent=1&faconnees=1")
    lent.get_by_role("tab", name="Inventaire").click(); lent.wait_for_selector("[data-arme-possedee]", timeout=8000); lent.wait_for_timeout(200)
    lent.locator('[data-arme-possedee="w1"]').click(); lent.wait_for_selector("[role=dialog]"); lent.wait_for_timeout(120)
    avant_nom = lent.evaluate(ICONE)
    ok("BALAYAGE EN COURS (rendu volontairement lent : 100 objets de référence à 15 ms) : la fenêtre s'ouvre tout de suite, l'icône est déjà là mais SANS nom (« Saison de l'objet ») : l'affichage n'attend pas le balayage", avant_nom and avant_nom["titre"] == "Saison de l'objet", avant_nom)
    lent.wait_for_function("() => { const i = document.querySelector('[data-icone-saison]'); return i && i.getAttribute('title') === 'Saison de la Sorcière (saison 22)'; }", timeout=12000)
    apres_nom = lent.evaluate(ICONE)
    ok("la MÊME fenêtre, restée ouverte, reçoit son vrai nom « Saison de la Sorcière (saison 22) » toute seule dès que le balayage est fini (sans la rouvrir) : la fenêtre se réaffiche à la fin du balayage", apres_nom and apres_nom["titre"] == "Saison de la Sorcière (saison 22)" and apres_nom["aria"] == apres_nom["titre"], apres_nom)
    lent.close()
    # ---------- 2. PAS DE CADRE NOIR : mesure sur les pixels avec un filigrane qui reproduit la bande sombre ----------
    ctx2 = b.new_context(viewport={"width": 1280, "height": 1100}, device_scale_factor=2)
    ctx2.route("**/www.bungie.net/**", lambda r: r.fulfill(status=200, content_type="image/png", body=PNG))
    ctx2.route("**/www.bungie.net/img/saison-sorciere.png", lambda r: r.fulfill(status=200, content_type="image/png", body=FILIGRANE))
    def pixels(q, i):
        q.wait_for_timeout(200)
        im = Image.open(io.BytesIO(q.screenshot(clip={"x": i["x"] - 8, "y": i["y"] - 2, "width": 8 + i["cote"] + 2, "height": i["cote"] + 4}))).convert("RGB")
        k = 2; s = int(i["cote"] * k); ox = 8 * k; oy = 2 * k
        ref = im.getpixel((ox - 3 * k, oy + s // 2))                                    # le fond de la fenêtre, juste à gauche de l'icône
        coins = [im.getpixel((ox + 2, oy + 2)), im.getpixel((ox + s - 3, oy + 2)), im.getpixel((ox + 2, oy + s - 3)), im.getpixel((ox + s - 3, oy + s - 3))]
        centre = im.getpixel((ox + s // 2, oy + s // 2))
        return ref, coins, centre
    pf = ouvrir("forge", "?inventaire=1&saisons=1&faconnees=1", ctx2)   # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-3) : vraie Forge au lieu de l'ancienne liste
    pf.get_by_role("tab", name="Inventaire").click(); pf.wait_for_selector("[data-arme-possedee]", timeout=8000); pf.wait_for_timeout(400)
    pf.locator('[data-arme-possedee="w1"]').click(); pf.wait_for_selector("[role=dialog]"); pf.wait_for_timeout(350)
    di = pf.evaluate(ICONE); ref, coins, centre = pixels(pf, di)
    ecart = max(max(abs(c[j] - ref[j]) for j in range(3)) for c in coins)
    ok("PAS DE CADRE NOIR (mesuré sur les PIXELS, avec un filigrane d'essai qui reproduit la bande sombre translucide du vrai) : autour du symbole, l'icône a EXACTEMENT la couleur du fond de la fenêtre (écart maximal sur les quatre coins : %d sur 255) ; le symbole, lui, reste blanc au centre %s" % (ecart, centre), ecart <= 3 and min(centre) >= 200, [ref, coins, centre])
    pf.add_style_tag(content="[data-icone-saison] img { mix-blend-mode: normal !important; }"); pf.wait_for_timeout(250)
    _, coins2, _ = pixels(pf, di)
    ecart2 = max(max(abs(c[j] - ref[j]) for j in range(3)) for c in coins2)
    ok("LE TEST SAIT VOIR LE CADRE : sans le mode « écran » (mélange normal), la bande sombre redevient visible (écart %d sur 255 par rapport au fond) : c'est bien le cadre noir signalé, et la correction le supprime" % ecart2, ecart2 >= 6 and ecart2 > ecart, [ref, coins2])
    pf.close(); ctx2.close()
    # ---------- 3. Mon Build ----------
    mb = ouvrir("resumebuild", "?saisons=1")
    rang = lambda q, nom: q.locator("li").filter(has_text=nom).first
    gm = {n: rang(mb, n).evaluate(FILI) for n in ("Fusil à paliers", "Casque d'essai", "Fusil d'essai", "Lance-roquettes d'essai")}
    ok("MON BUILD, vignettes : le filigrane de saison est sur l'arme (Fusil à paliers) et sur l'armure (casque), pas sur l'arme sans filigrane (Fusil d'essai) ni sur l'arme non possédée sans image de saison", not gm["Fusil à paliers"]["absent"] and not gm["Casque d'essai"]["absent"] and gm["Fusil d'essai"]["absent"] and gm["Lance-roquettes d'essai"]["absent"], gm)
    ok("dans Mon Build aussi : le filigrane recouvre exactement la vignette de 31 px (taille d'origine)", all(abs(gm[n]["dx"]) <= 0.6 and abs(gm[n]["dy"]) <= 0.6 and abs(gm[n]["w"] - 31) <= 0.6 and gm[n]["tw"] == 31 for n in ("Fusil à paliers", "Casque d'essai")), gm)
    rang(mb, "Fusil à paliers").get_by_role("button", name="Détails").click(); mb.wait_for_timeout(300)
    dm = mb.evaluate(ICONE)
    ok("DÉTAILS (Mon Build) : l'icône de saison est directement à droite du nom de l'arme, même celle aux perks simulés (Fusil à paliers), sur la même ligne, avant les autres icônes", dm and dm["droiteDuNom"] and 0 <= dm["ecart"] <= 12 and dm["memeLigne"] and dm["avantSuivant"] and dm["titre"] == "Saison de la Sorcière (saison 22)", dm)
    mb.get_by_role("button", name="Fermer").first.click(); mb.wait_for_timeout(150)
    rang(mb, "Fusil d'essai").get_by_role("button", name="Détails").click(); mb.wait_for_timeout(300)
    ok("DÉTAILS (Mon Build) d'une arme sans filigrane : pas d'icône de saison", mb.evaluate(ICONE) is None)
    mb.close()
    # ---------- 4. Forge (liste et fenêtre) et Collection (liste et fenêtre) ----------
    fg = ouvrir("forge", "?inventaire=1&faconnees=1&pool=1&saisons=1")
    fg.get_by_role("tab", name="Inventaire").click(); fg.get_by_role("button", name="Charger mon inventaire").click(); fg.wait_for_selector("[data-arme-possedee]"); fg.wait_for_timeout(250)
    carte = lambda i: fg.locator(f'[data-arme-possedee="{i}"]')
    gf = {i: carte(i).evaluate(FILI) for i in ("w1", "w8", "w4", "w3")}
    ok("FORGE, liste : le filigrane est sur les cartes dont l'arme en a un (w1, w8 Mesure corrective façonnée, w4) et pas sur w3 ; il recouvre la vignette de 44 px (taille d'origine) ; l'icône façonnée de w8 est à sa taille d'origine (14 px dans une pastille de 18 px)", not gf["w1"]["absent"] and not gf["w8"]["absent"] and not gf["w4"]["absent"] and gf["w3"]["absent"] and all(abs(gf[i]["dx"]) <= 0.6 and abs(gf[i]["dy"]) <= 0.6 and abs(gf[i]["w"] - 44) <= 0.6 and gf[i]["tw"] == 44 for i in ("w1", "w8", "w4")) and gf["w8"]["glypheFaconnee"] == 14 and gf["w8"]["carreFaconnee"] == 18, gf)
    carte("w8").click(); fg.wait_for_selector("[role=dialog]"); fg.wait_for_timeout(300)
    ordre = fg.evaluate("""() => { const d = document.querySelector('[role=dialog]'); const r = (s) => { const e = d.querySelector(s); return e ? e.getBoundingClientRect() : null; }; const f = r('[data-icone-titre-faconnee]'), n = d.querySelector('[data-icone-titre-faconnee]').parentElement.querySelector('strong').getBoundingClientRect(), s = r('[data-icone-saison]'), q = r('[data-icones-fenetre]'); if (!f || !s || !q) return null; return { ordre: f.right <= n.left + 1 && n.right <= s.left + 1 && s.right <= q.left + 1, ecartNomSaison: Math.round(s.left - n.right), memeLigne: Math.abs((s.top + s.height / 2) - (n.top + n.height / 2)) <= 8 }; }""")
    ok("FORGE, fenêtre : de gauche à droite sur la même ligne : icône façonnée, NOM, ICÔNE DE SAISON (directement à droite du nom), puis les quatre icônes", ordre and ordre["ordre"] and ordre["memeLigne"] and 0 <= ordre["ecartNomSaison"] <= 12, ordre)
    fg.close()
    co = ouvrir("forge", "?saisons=1")
    co.wait_for_selector("[data-arme]"); co.wait_for_timeout(300)
    gc = {h: co.locator(f'[data-arme="{h}"]').evaluate(FILI) for h in (5001, 5002)}
    ok("COLLECTION, liste : le filigrane est sur la carte de l'arme qui en a un (5001) et pas sur celle qui n'en a pas (5002) ; il recouvre la vignette de 44 px (taille d'origine)", not gc[5001]["absent"] and gc[5002]["absent"] and abs(gc[5001]["dx"]) <= 1.1 and abs(gc[5001]["dy"]) <= 1.1 and abs(gc[5001]["w"] - 44) <= 0.6, gc)
    co.locator('[data-arme="5001"]').click(); co.wait_for_selector("[role=dialog]"); co.wait_for_timeout(300)
    dc = co.evaluate(ICONE)
    ok("COLLECTION, fenêtre : l'icône de saison est directement à droite du nom de l'arme, sur la même ligne, avec le nom de la saison en infobulle", dc and dc["droiteDuNom"] and 0 <= dc["ecart"] <= 12 and dc["memeLigne"] and dc["titre"] == "Saison de la Sorcière (saison 22)" and dc["nb"] == 1, dc)
    co.close()
    # ---------- 5. sans filigrane nulle part : rien ne change ----------
    sans = ouvrir("forge", "?inventaire=1&faconnees=1")
    sans.get_by_role("tab", name="Inventaire").click(); sans.get_by_role("button", name="Charger mon inventaire").click(); sans.wait_for_selector("[data-arme-possedee]"); sans.wait_for_timeout(250)
    sans.locator('[data-arme-possedee="w1"]').click(); sans.wait_for_selector("[role=dialog]"); sans.wait_for_timeout(250)
    ok("SANS FILIGRANE dans le Manifest : aucune icône de saison, ni sur les vignettes ni dans la fenêtre (rien n'est deviné)", sans.locator("[data-filigrane-saison]").count() == 0 and sans.locator("[data-icone-saison]").count() == 0)
    sans.close()
    ok("aucune erreur JavaScript pendant tout le scénario", len(erreurs) == 0, erreurs[:3])
    b.close()
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
