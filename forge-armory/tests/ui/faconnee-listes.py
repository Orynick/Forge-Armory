# FR : ⚠️ AJOUT (14/10/2026, v0.4.10) - TEST D'INTERFACE de l'ICÔNE DES ARMES FAÇONNÉES dans Mon INVENTAIRE (chez le Titan), le COFFRE et MON BUILD (demande de l'utilisateur : « il faut la mettre partout »). VRAIS composants `SelecteurInventaire` et `ResumeBuild`, fausses données : deux armes façonnées (Titan, Coffre), une arme normale à image (témoin), une ARMURE qui porte le même perk (ne doit PAS recevoir l'icône), et pour Mon Build une arme façonnée, une arme à perks SIMULÉS (façonnée ou non), une arme non possédée et une armure.
# La Forge a déjà son test (`forge-inventaire.py`). Depuis la racine : python3 tests/ui/faconnee-listes.py   (construit les deux pages lui-même)
# FR : ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-3) - la partie « Mon Inventaire / Coffre » passe sur la vraie Forge (`forge.html?inventaire=1…`, InventaireArmes / InventaireArmures, même VignetteArme) : SelecteurInventaire n'est plus affiché par l'appli depuis C2. Un contrôle S est retiré et nommé (bouton « Forge » de la fenêtre : la Forge ne passe pas onOuvrirForge, on y est déjà — cablage-forge.test.ts:49). / EN: inventory part moved to the real Forge; one S control removed and named.
import glob, os, subprocess, sys
from playwright.sync_api import sync_playwright
racine = os.getcwd()
for page in ("forge", "resumebuild"):   # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-3) : plus de construction de inventaire.html
    if subprocess.run(["node", "tests/ui/build.mjs", page], capture_output=True).returncode != 0: print("❌ construction impossible :", page); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:420]) if (detail and not cond) else "")
PNG = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000001e221bc330000000049454e44ae426082")
GEO = """(li) => { const img = li.querySelector('img').getBoundingClientRect(); const b = li.querySelector('[data-badge-faconnee]'); if (!b) return null; const r = b.getBoundingClientRect(); const p = b.querySelector('svg path'); return { dx: r.left - img.left, dy: img.bottom - r.bottom, dedans: r.left >= img.left - 0.5 && r.bottom <= img.bottom + 0.5 && r.right <= img.right + 0.5, bw: r.width, iw: img.width, nom: b.getAttribute('aria-label'), titre: b.getAttribute('title'), fill: getComputedStyle(p).fill }; }"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1280, "height": 1000}); erreurs = []
    ctx.route("**/www.bungie.net/**", lambda r: r.fulfill(status=200, content_type="image/png", body=PNG))
    # ---------- Forge › Inventaire (remplace l'ancien « Mon Inventaire (Titan) et Coffre ») ----------
    # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-3) : SelecteurInventaire n'est plus affiché par l'appli depuis C2 ; la vraie Forge liste les armes possédées (Titan ET Coffre) dans InventaireArmes / InventaireArmures.
    pg = ctx.new_page(); pg.on("pageerror", lambda e: erreurs.append(str(e)))
    pg.goto("file://" + racine + "/tests/ui/_sortie/forge.html?inventaire=1&faconnees=1&armures=1&sansimage=1"); pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(300)
    pg.get_by_role("tab", name="Inventaire").click(); pg.wait_for_selector("[data-arme-possedee]", timeout=8000); pg.wait_for_timeout(400)
    carte = lambda i: pg.locator(f'[data-arme-possedee="{i}"]')
    badges = lambda i: carte(i).locator("[data-badge-faconnee]").count()
    ok("FORGE › INVENTAIRE : l'arme façonnée (w4) porte l'icône ; l'arme NORMALE à image (w2, même modèle) n'en porte PAS", badges("w4") == 1 and badges("w2") == 0, [badges("w4"), badges("w2")])
    ok("l'arme façonnée du Coffre (w5) porte aussi l'icône (la Forge liste les deux origines, sans les séparer)", badges("w5") == 1, badges("w5"))
    pg.get_by_role("tab", name="Armures").click(); pg.wait_for_selector("[data-armure-possedee]", timeout=8000); pg.wait_for_timeout(400)
    ok("une ARMURE qui porte le même perk « Arme façonnée » (a3, avec image) ne reçoit PAS l'icône : elle ne concerne que les armes", pg.locator('[data-armure-possedee="a3"] img').count() >= 1 and pg.locator('[data-armure-possedee="a3"] [data-badge-faconnee]').count() == 0)
    pg.get_by_role("tab", name="Armes").click(); pg.wait_for_selector("[data-arme-possedee]", timeout=8000); pg.wait_for_timeout(300)
    # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-3) : l'ancienne clause « une arme sans image n'a pas d'icône » était propre à SelecteurInventaire (classe S, retirée et nommée dans la PR) : dans la vraie Forge, la place de la vignette est réservée et l'icône s'y pose quand même (conception, entree-forge.tsx:107-109, déjà vérifié dans forge-inventaire.py:219).
    ok("une arme façonnée SANS image (w7) a AUSSI l'icône (la Forge réserve la place de la vignette) ; en tout, EXACTEMENT trois icônes sur l'onglet armes (w4, w5 et w7)", badges("w7") == 1 and pg.locator("[data-arme-possedee] [data-badge-faconnee]").count() == 3, pg.locator("[data-arme-possedee] [data-badge-faconnee]").count())
    g1, g2 = carte("w4").evaluate(GEO), carte("w5").evaluate(GEO)
    ok("l'icône est posée EN BAS À GAUCHE de la vignette de 44 px (à l'intérieur, comme en jeu), à une taille proportionnée (moins de la moitié de la vignette) — 44 px sur la Forge, 31 px dans l'ancienne liste (mesuré)", all(g and g["dedans"] and g["dx"] <= 4 and g["dy"] <= 4 and g["bw"] < g["iw"] / 2 for g in (g1, g2)) and g1["iw"] == 44, [g1, g2])
    ok("sa teinte est le saumon corail du jeu (#e49f87), son nom accessible est « Arme façonnée » et son infobulle dit que les perks se changent à la forge en jeu", g1["fill"] == "rgb(228, 159, 135)" and g1["nom"] == "Arme façonnée" and "forge en jeu" in g1["titre"], g1)
    # ⚠️ RETIRÉ (01/01/2027, nettoyage, N4b-3) — contrôle S : « la fenêtre Détails de cette arme façonnée s'ouvre normalement (le bouton « Forge » y est toujours) » n'a pas d'équivalent depuis la Forge : la fenêtre ouverte depuis la Forge ne reçoit PAS onOuvrirForge (on y est déjà) — preuve : cablage-forge.test.ts:49 assert !/<FenetreDetailsPiece[^\n]*onOuvrirForge=/.test(forgeInv + forgeArm).
    pg.close()
    # ---------- Mon Build ----------
    def build_page(param):
        q = ctx.new_page(); q.on("pageerror", lambda e: erreurs.append(str(e)))
        q.goto("file://" + racine + "/tests/ui/_sortie/resumebuild.html" + param); q.wait_for_function("window.__pret===true"); q.wait_for_timeout(400)
        return q
    mb = build_page("?faconnees=2")
    rang = lambda q, nom: q.locator("li").filter(has_text=nom).first
    nb = lambda q, nom: rang(q, nom).locator("[data-badge-faconnee]").count()
    ok("MON BUILD : le « Fusil d'essai » façonné et le « Fusil à paliers » façonné portent l'icône ; l'arme NON POSSÉDÉE et l'ARMURE n'en portent pas ; deux icônes en tout", nb(mb, "Fusil d'essai") == 1 and nb(mb, "Fusil à paliers") == 1 and nb(mb, "Lance-roquettes d'essai") == 0 and nb(mb, "Casque d'essai") == 0 and mb.locator("[data-badge-faconnee]").count() == 2, mb.locator("[data-badge-faconnee]").count())
    ok("une arme façonnée dont des perks sont SIMULÉS garde son icône (lue sur ses perks réels) ET porte aussi le badge « simulé »", rang(mb, "Fusil à paliers").locator("[data-badge-faconnee]").count() == 1 and rang(mb, "Fusil à paliers").locator("[data-badge-simule]").count() == 1)
    gm = rang(mb, "Fusil d'essai").evaluate(GEO)
    ok("dans Mon Build aussi : en bas à gauche de la vignette de 31 px, à l'intérieur, même teinte, même nom accessible", gm and gm["dedans"] and gm["dx"] <= 4 and gm["dy"] <= 4 and gm["iw"] == 31 and gm["fill"] == "rgb(228, 159, 135)" and gm["nom"] == "Arme façonnée", gm)
    mb.close()
    mb1 = build_page("?faconnees=1")
    ok("SANS être façonnée, une arme aux perks simulés n'a PAS l'icône (la simulation ne rend pas une arme façonnée) : seul le « Fusil d'essai » l'a", nb(mb1, "Fusil à paliers") == 0 and rang(mb1, "Fusil à paliers").locator("[data-badge-simule]").count() == 1 and nb(mb1, "Fusil d'essai") == 1 and mb1.locator("[data-badge-faconnee]").count() == 1)
    mb1.close()
    mb0 = build_page("")
    ok("sans aucune arme façonnée, aucune icône dans Mon Build", mb0.locator("[data-badge-faconnee]").count() == 0)
    mb0.close()
    # ---------- v0.4.11 : icône À GAUCHE du nom dans les fenêtres Détails ----------
    TITRE = """() => { const i = document.querySelector('[data-icone-titre-faconnee]'); if (!i) return null; const n = i.parentElement.querySelector(':scope > span:not([data-icone-titre-faconnee])'); const a = i.getBoundingClientRect(), b = n.getBoundingClientRect(); return { aGauche: a.right <= b.left + 1, ecartY: Math.abs((a.top + a.height / 2) - (b.top + b.height / 2)), nom: i.getAttribute('aria-label'), fill: getComputedStyle(i.querySelector('svg path')).fill, nb: document.querySelectorAll('[data-icone-titre-faconnee]').length }; }"""
    pi = ctx.new_page(); pi.on("pageerror", lambda e: erreurs.append(str(e)))
    pi.goto("file://" + racine + "/tests/ui/_sortie/forge.html?inventaire=1&faconnees=1"); pi.wait_for_function("window.__pret===true"); pi.get_by_role("tab", name="Inventaire").click(); pi.wait_for_selector("[data-arme-possedee]", timeout=8000); pi.wait_for_timeout(300)   # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-3) : vraie Forge
    rangee = lambda q, i: q.locator(f'[data-arme-possedee="{i}"]')
    rangee(pi, "w4").click(); pi.wait_for_selector("[role=dialog]"); pi.wait_for_timeout(250)
    ti = pi.evaluate(TITRE)
    ok("DÉTAILS (Forge › Inventaire) : l'icône des armes façonnées est À GAUCHE du nom, sur la même ligne, une seule fois, de la teinte du jeu, avec son nom accessible ; les quatre icônes restent à droite du nom", ti and ti["aGauche"] and ti["ecartY"] <= 4 and ti["nom"] == "Arme façonnée" and ti["fill"] == "rgb(228, 159, 135)" and ti["nb"] == 1, ti)
    pi.keyboard.press("Escape"); pi.mouse.click(5, 5); pi.wait_for_timeout(150)
    rangee(pi, "w2").click(); pi.wait_for_selector("[role=dialog]"); pi.wait_for_timeout(250)
    ok("DÉTAILS d'une arme NON façonnée (w2) : pas d'icône à gauche du nom", pi.evaluate(TITRE) is None)
    pi.close()
    pm = build_page("?faconnees=1")
    rang(pm, "Fusil d'essai").get_by_role("button", name="Détails").click(); pm.wait_for_timeout(300)
    tm = pm.evaluate(TITRE)
    ok("DÉTAILS (Mon Build) : l'icône est à gauche du nom pour l'arme façonnée (Fusil d'essai)", tm and tm["aGauche"] and tm["ecartY"] <= 4 and tm["nom"] == "Arme façonnée" and tm["nb"] == 1, tm)
    pm.get_by_role("button", name="Fermer").first.click(); pm.wait_for_timeout(150)
    rang(pm, "Fusil à paliers").get_by_role("button", name="Détails").click(); pm.wait_for_timeout(300)
    ok("DÉTAILS (Mon Build) d'une arme NON façonnée, même aux perks simulés (Fusil à paliers) : pas d'icône à gauche du nom", pm.evaluate(TITRE) is None)
    pm.close()
    # ---------- v0.4.11 : arme façonnée à pool dans les fenêtres Détails (capture de la Mesure corrective) ----------
    pl = ctx.new_page(); pl.on("pageerror", lambda e: erreurs.append(str(e)))
    pl.goto("file://" + racine + "/tests/ui/_sortie/forge.html?inventaire=1&faconnees=1&pool=1"); pl.wait_for_function("window.__pret===true"); pl.get_by_role("tab", name="Inventaire").click(); pl.wait_for_selector("[data-arme-possedee]", timeout=8000); pl.wait_for_timeout(300)   # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-3) : vraie Forge
    rangee(pl, "w8").click(); pl.wait_for_selector("[role=dialog]"); pl.wait_for_timeout(300)
    texte = pl.inner_text("body")
    ok("DÉTAILS (Forge › Inventaire) d'une arme façonnée à pool : les perks POSSIBLES apparaissent (Rainurage polygonal, Frein tête-de-flèche, Canon lisse ; Chargeur en alliage, Gros chargeur ; Rafale d'élan ; Démoralisation), et les perks RÉELLEMENT équipés sont cochés (Frein tête-de-flèche, Chargeur en alliage, Munitions déstabilisantes, et le perk absent du Manifest) sans que le perk par défaut de la liste le soit", all(n in texte for n in ("Rainurage polygonal", "Canon lisse", "Gros chargeur", "Rafale d'élan", "Démoralisation")) and all(f"✓\n{n}" in texte for n in ("Frein tête-de-flèche", "Chargeur en alliage", "Munitions déstabilisantes", "Perk équipé hors pool")) and "✓\nRainurage polygonal" not in texte and "✓\nChargeur tactique" not in texte, [m for m in ("✓\nFrein tête-de-flèche", "✓\nRainurage polygonal") if m in texte])   # ⚠️ 30/10/2026 : fenêtre unique : le ✓ et le nom sont sur deux lignes dans le texte de la page
    pl.close()
    pb = build_page("?pool=1")
    rang(pb, "Mesure corrective d'essai").get_by_role("button", name="Détails").click(); pb.wait_for_timeout(300)
    texte = pb.inner_text("body")
    ok("DÉTAILS (Mon Build) d'une arme façonnée à pool : même résultat (perks possibles visibles, perks équipés cochés, perk par défaut non coché) et icône à gauche du nom", all(n in texte for n in ("Rainurage polygonal", "Canon lisse", "Gros chargeur", "Démoralisation")) and all(f"✓\n{n}" in texte for n in ("Frein tête-de-flèche", "Chargeur en alliage", "Munitions déstabilisantes", "Perk équipé hors pool")) and "✓\nRainurage polygonal" not in texte and pb.evaluate(TITRE) is not None, pb.evaluate(TITRE))   # ⚠️ 30/10/2026 : fenêtre unique : le ✓ et le nom sont sur deux lignes dans le texte de la page
    pb.close()
    ok("aucune erreur JavaScript pendant tout le scénario", len(erreurs) == 0, erreurs[:3])
    b.close()
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
