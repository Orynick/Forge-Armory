# FR : ⚠️ AJOUT (13/10/2026, v0.4.3) - TEST D'INTERFACE de la FORGE, vue « Collection » des armes (VRAI composant, faux Manifest d'armes, fausse API Bungie pour les collections). Depuis la racine du projet : python3 tests/ui/forge.py  (construit la page lui-même).
import glob, os, re, subprocess, sys
from playwright.sync_api import sync_playwright
racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "forge"], capture_output=True).returncode != 0: print("❌ construction de la page impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:400]) if (detail and not cond) else "")
URL = "file://" + racine + "/tests/ui/_sortie/forge.html"
CAPTURES_FORGE = os.environ.get("CAPTURES_FORGE")
if CAPTURES_FORGE:
    os.makedirs(CAPTURES_FORGE, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    erreurs = []
    def ouvrir(variante="", largeur=1280, hauteur=900):
        pg = b.new_page(viewport={"width": largeur, "height": hauteur})
        pg.on("pageerror", lambda e: erreurs.append(str(e))); pg.on("console", lambda m: erreurs.append(m.text) if m.type == "error" else None)
        # FR : les icônes des armes d'essai pointent vers www.bungie.net (pas d'accès Internet ici) : on répond par une image minimale, comme le ferait Bungie, pour que la console ne signale que de VRAIES erreurs de l'appli.
        PNG = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360f8cfc0f01f0005000201a5f645400000000049454e44ae426082")
        pg.route("**/www.bungie.net/**", lambda r: r.fulfill(status=200, content_type="image/png", body=PNG))
        pg.goto(URL + variante); pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(500)
        return pg
    noms = lambda pg: pg.evaluate("[...document.querySelectorAll('[data-arme] strong')].map(e => e.textContent)")
    # FR : ⚠️ CHANGÉ (25/12/2026, C2-4b) - le compteur est la barre de résultat de l'explorateur (« N armes sur T dans le jeu »). / EN: ⚠️ CHANGED - the counter is the explorer's result bar.
    # ⚠️ CHANGÉ (26/12/2026, C2-5a) : scopé à l'explorateur des ARMES (champ « armes ») — celui des armures (champ « armures-collection ») peut être monté en même temps.
    compteur = lambda pg: pg.get_by_role("tabpanel", name="Collection").locator('[data-explorateur-forge]:has([data-champ-recherche="armes"]) [data-barre-resultat]').inner_text()
    def ouvrir_plus_col():
        # FR : ⚠️ AJOUT (25/12/2026, C2-4b) - ouvre « Plus de filtres » seulement s'il est fermé. / EN: opens "More filters" only when closed.
        if col.locator(".fa-plus-de-filtres__panneau").count() == 0:
            col.get_by_role("button", name="Plus de filtres").click()
        col.locator(".fa-plus-de-filtres__panneau").first.wait_for(state="visible", timeout=5000)
    def menu_choisir(id, option):
        # FR : ⚠️ AJOUT (25/12/2026, C2-4b) - choisit une option d'un menu MenuChoix (le menu multiple RESTE OUVERT après un clic : on ne re-clique le bouton que s'il est fermé). / EN: picks a MenuChoix option (multiple menus stay open after a click).
        if col.locator(f'[data-menu-choix="{id}"]').get_attribute("data-menu-ouvert") != "true":
            col.locator(f'[data-menu-choix="{id}"] > button').click(); pg.wait_for_timeout(80)
        col.locator(f'[data-menu-choix="{id}"] [data-option="{option}"]').click(); pg.wait_for_timeout(120)
    def capture_barre(pg, nom):
        if not CAPTURES_FORGE:
            return
        barre = pg.locator("[data-barre-forge]")
        if barre.count() == 0:
            barre = pg.locator('[role="tablist"][aria-label="Vues de la Forge"]')
        barre.screenshot(path=os.path.join(CAPTURES_FORGE, f"{nom}.png"))
    def selection(pg, nom):
        return pg.get_by_role("tab", name=nom, exact=True).get_attribute("aria-selected")
    def clefs_stockage(pg):
        return pg.evaluate("({ local: Object.keys(localStorage).sort(), session: Object.keys(sessionStorage).sort() })")
    pg = ouvrir()
    col = pg.get_by_role("tabpanel", name="Collection")   # ⚠️ C2-4a : rescopé sur la page courante
    # ⚠️ CHANGÉ (24/12/2026, C2-4a) : les libellés des filtres de l'explorateur d'Inventaire (« Source », « Type d'arme »…) rejoignent ceux de la Collection ; les contrôles Collection sont scopés à son panneau. / EN: ⚠️ CHANGED - the Inventory explorer's filter labels now match the Collection's; Collection controls are scoped to its panel.
    col = pg.get_by_role("tabpanel", name="Collection")
    # ---------- 1. liste par défaut ----------
    ok("la page Forge s'ouvre sur la vue « Collection » (onglet sélectionné) et la lecture des armes du Manifest aboutit", pg.get_by_role("tab", name="Collection").get_attribute("aria-selected") == "true" and pg.locator("[data-arme]").count() > 0)
    ok("par défaut, SEULES les armes des Collections du jeu sont listées (2) : l'arme sans collection est mise de côté ; les armes masquées, l'armure, l'objet sans nom et l'objet factice n'apparaissent jamais", noms(pg) == ["Fusil d'essai", "Lance-roquettes d'essai"] and compteur(pg).startswith("2 armes"), [noms(pg), compteur(pg)])
    # ---------- 2. couleurs / grisé ----------
    st = lambda h: pg.evaluate("h => { const e = document.querySelector('[data-arme=\"'+h+'\"]'); const s = getComputedStyle(e); return { o: e.dataset.obtention, op: s.opacity, f: s.filter, t: e.textContent }; }", h)
    s1, s2 = st(5001), st(5002)
    ok("COMME DANS LE JEU : l'arme OBTENUE est en couleurs normales (opacité 1, aucun filtre)", s1["o"] == "obtenu" and s1["op"] == "1" and s1["f"] == "none" and "Jamais obtenue" not in s1["t"], s1)
    ok("COMME DANS LE JEU : l'arme JAMAIS OBTENUE est GRISÉE (opacité réduite, niveaux de gris) ; la mention « Jamais obtenue » est RETIRÉE (demande de l'utilisateur du 13/10/2026 : redondante avec l'effet grisé, qui reste porté par data-obtention)", s2["o"] == "jamais" and float(s2["op"]) < 0.6 and "grayscale" in s2["f"] and "Jamais obtenue" not in s2["t"], s2)
    ok("le bandeau annonce que les collections du compte ont été lues", pg.locator("[data-collections]").get_attribute("data-collections") == "lues")
    # ---------- 2 bis. cartes : les quatre icônes (v0.4.4, demande de l'utilisateur) ----------
    icones = lambda h: pg.evaluate("h => [...document.querySelector('[data-arme=\"'+h+'\"]').querySelectorAll('[data-icones-arme] > [data-icone]')].map(x => x.dataset.icone + (x.querySelector('svg,img') ? '' : '(vide)'))", h)
    carte = lambda h: pg.evaluate("h => { const e = document.querySelector('[data-arme=\"'+h+'\"]'); const m = e.querySelector('[data-icones-arme] > span:last-child'); return { texte: e.innerText, armature: e.querySelector('[data-armature]')?.textContent ?? null, masqueLargeur: m ? m.getBoundingClientRect().width : null, masqueTexte: m ? m.textContent : null }; }", h)
    ok("CARTES : les QUATRE icônes dans l'ordre demandé, type d'arme, élément de dégâts, munitions, antichampion (le Fusil d'essai en a les quatre, aucune n'est vide)", icones(5001) == ["type", "element", "munition", "champion"], icones(5001))
    ok("CARTES : une arme sans antichampion (le Lance-roquettes exotique) n'affiche que TROIS icônes : type, élément, munitions", icones(5002) == ["type", "element", "munition"], icones(5002))
    c1, c2 = carte(5001), carte(5002)
    ok("CARTES : l'ARMATURE reste affichée en texte sur chaque carte", c1["armature"] == "Armature adaptative" and c2["armature"] == "Œil d'essai", [c1["armature"], c2["armature"]])
    ok("CARTES : les mots « type · emplacement · élément » ne sont plus affichés (aucun séparateur « · »), mais un texte caché pour les lecteurs d'écran les redit (type, emplacement, élément, antichampion) : accessibilité conservée", " · " not in c1["texte"] and c1["masqueLargeur"] <= 1 and "Fusil à impulsion" in c1["masqueTexte"] and "Énergétique" in c1["masqueTexte"] and "anti-Bloqueur" in c1["masqueTexte"] and "Lourde" in c2["masqueTexte"], [c1, c2])
    # ---------- 2 ter. barre unique des sous-menus (v0.4.4, logos v5 du 19/10, ⚠️ corrigée le 21/10) ----------
    ETAT_ONGLETS = "[...document.querySelectorAll('[role=tab]')].map(t => ({ nom: t.getAttribute('aria-label'), sel: t.getAttribute('aria-selected'), sm: t.dataset.sousMenu, ol: t.dataset.objetLogo, h: Math.round(t.getBoundingClientRect().height), l: t.getBoundingClientRect().width, img: Object.fromEntries([...t.querySelectorAll('img')].map(i => [i.className.replace('bouton-vue__', '') || 'logo', [getComputedStyle(i).opacity, i.getAttribute('src').split('/').pop(), i.naturalWidth]])) }))"
    ong = pg.evaluate(ETAT_ONGLETS)
    # ⚠️ CHANGÉ (12/12/2026, ergonomie lot A, A0bis) : SIX onglets depuis 74e42c5 (01/12/2026, « Souhaits — LOT 2 », bouton Souhaits à droite).
    ok("BARRE OÙ × QUOI : SIX onglets (role=tab) — « Collection », « Inventaire », « Souhaits », puis « Armes », « Armures » et « Optimisation » — et AUCUN ancien bouton « pill » dans les panneaux", [o["nom"] for o in ong] == ["Collection", "Inventaire", "Souhaits", "Armes", "Armures", "Optimisation : optimiseur de statistiques d'armure"] and pg.locator("[data-objet]").count() == 0 and pg.locator("[data-objet-collection]").count() == 0 and pg.locator("[data-choix-objet]").count() == 0 and pg.locator("[data-choix-objet-collection]").count() == 0, [o["nom"] for o in ong])
    ok("GROUPES : deux tablist « Où chercher » et « Quoi chercher », avec les libellés visibles « Où » et « Quoi »", pg.locator('[role="tablist"][aria-label="Où chercher"]').count() == 1 and pg.locator('[role="tablist"][aria-label="Quoi chercher"]').count() == 1 and pg.locator("[data-groupe-forge]").all_inner_texts() == ["Où", "Quoi"], pg.locator("[data-groupe-forge]").all_inner_texts())
    ok("BOUTONS STYLISÉS : « Collection » et « Inventaire » ont chacun leur image de repos ET leur image sélectionnée (bouton-collection de l'archive v4 ; bouton-inventaire au format du sélecteur), toutes chargées", ong[0]["img"]["repos"][1] == "bouton-collection.svg" and ong[0]["img"]["actif"][1] == "bouton-collection-selectionne.svg" and ong[1]["img"]["repos"][1] == "bouton-inventaire.svg" and ong[1]["img"]["actif"][1] == "bouton-inventaire-selectionne.svg" and all(v[2] > 0 for o in ong[:2] for v in o["img"].values()), ong[:2])
    # ⚠️ CHANGÉ (12/12/2026, ergonomie lot A, A0bis) : classes bouton-vue__repos/actif et fichiers bouton-*.svg depuis de6a6a4 (30/10/2026).
    ok("BOUTONS LOGO : « Armes » et « Armures » portent chacun UN logo chargé (icone-armes.svg : l'épée ; icone-armures.svg : le bouclier, de l'archive v5) + leur libellé texte ; « Armes » est sélectionné par défaut (vue Collection, partie armes)", ong[3]["ol"] == "armes" and ong[4]["ol"] == "armures" and ong[3]["img"]["repos"][1] == "bouton-armes.svg" and ong[4]["img"]["repos"][1] == "bouton-armures.svg" and ong[3]["img"]["repos"][2] > 0 and ong[4]["img"]["repos"][2] > 0 and ong[3]["sel"] == "true" and ong[4]["sel"] == "false", ong[3:5])
    ok("BARRE : un SÉPARATEUR vertical entre les deux paires (après « Inventaire », avant « Armes »)", pg.locator("[data-separateur-forge]").count() == 2)  # ⚠️ 2 séparateurs depuis 74e42c5 (01/12/2026, bouton Souhaits)
    ok("BOUTONS STYLISÉS : les SIX ont la même hauteur et une largeur = 4316 / 1024 de la hauteur (cadre commun, aucun décalage de mise en page)", len({o["h"] for o in ong}) == 1 and all(abs(o["l"] - o["h"] * 4316 / 1024) < 1.5 for o in ong), [(o["h"], o["l"]) for o in ong])
    ok("BOUTONS : à l'ouverture, « Collection » est sélectionné (image sélectionnée visible, image de repos masquée) et « Inventaire » au repos (l'inverse)", ong[0]["sel"] == "true" and ong[0]["img"]["actif"][0] == "1" and ong[0]["img"]["repos"][0] == "0" and ong[1]["sel"] == "false" and ong[1]["img"]["actif"][0] == "0" and ong[1]["img"]["repos"][0] == "1", ong[:2])
    pg.evaluate("document.activeElement && document.activeElement.blur()")
    for _ in range(12):
        pg.keyboard.press("Tab")
        if pg.evaluate("document.activeElement?.dataset?.sousMenu ?? ''") == "collection": break
    anneau = pg.evaluate("(() => { const s = getComputedStyle(document.activeElement); return [s.outlineStyle, s.outlineWidth]; })()")
    ok("BOUTONS : au CLAVIER (touche Tab), le bouton prend l'anneau de focus visible du sélecteur (contour plein de 2 px)", anneau == ["solid", "2px"], anneau)
    pg.keyboard.press("Tab"); pg.keyboard.press("Enter"); pg.wait_for_timeout(350)   # ⚠️ on attend la fin du fondu (0,15 s) avant de lire les opacités
    ong2 = pg.evaluate(ETAT_ONGLETS)
    ok("BOUTONS : « Tab » puis « Entrée » sélectionne « Inventaire » : les rôles s'inversent (sélectionné / repos) sans changer de taille", ong2[1]["sel"] == "true" and ong2[1]["img"]["actif"][0] == "1" and ong2[0]["sel"] == "false" and ong2[0]["img"]["repos"][0] == "1" and ong2[0]["h"] == ong2[1]["h"] and pg.get_by_role("tabpanel", name="Inventaire").is_visible(), ong2)
    pg.keyboard.press("Shift+Tab"); pg.keyboard.press("Enter"); pg.wait_for_timeout(350)
    # ---------- 2 quater. la barre unique pilote AUSSI la partie (⚠️ corrigé le 21/10 : les pills des panneaux sont retirés) ----------
    pg.get_by_role("tab", name="Armures").click(); pg.wait_for_timeout(150)
    ok("« Armures » (bouton logo de la barre) sélectionne la partie Armures de la vue active (Collection) : le panneau Collection montre la partie Armures (montée à la demande) et « Armes » repasse au repos", pg.locator("[data-objet-logo=armures]").get_attribute("aria-selected") == "true" and pg.locator("[data-objet-logo=armes]").get_attribute("aria-selected") == "false" and pg.locator("[data-choix-objet-collection]").count() == 0)
    pg.get_by_role("tab", name="Armes").click(); pg.wait_for_timeout(150)
    ok("« Armes » revient à la partie armes, toujours sans aucun bouton pill dans les panneaux", pg.locator("[data-objet-logo=armes]").get_attribute("aria-selected") == "true" and pg.get_by_role("tabpanel", name="Collection").locator("[data-arme]").first.is_visible() and pg.locator("[data-objet]").count() == 0)
    # ---------- 3. « Définitions » (ex-menu « Source » collections/hors/tout) ----------
    # FR : ⚠️ CHANGÉ (25/12/2026, C2-4b) - « Définitions » est une ligne de « Plus de filtres » (décision C2-4b : « Façonnée » non proposée en Collection). / EN: ⚠️ CHANGED - "Definitions" is a "More filters" row.
    ouvrir_plus_col()
    lignes_col = pg.evaluate("[...document.querySelectorAll('[role=tabpanel][aria-label=\"Collection\"] .fa-plus-de-filtres__ligne')].map(l => l.dataset.ligneFiltre)")
    ok("« Plus de filtres » de la Collection a EXACTEMENT les trois lignes prévues (colonnes différentes, obtention, définitions)", lignes_col == ["colonnes", "obtention", "definitions"], lignes_col)
    # FR : ⚠️ CHANGÉ (25/12/2026, C2-4b) - scopé à l'explorateur des ARMES (la partie Armures de la Collection a encore ses <select>, hors lot C2-4b). / EN: scoped to the WEAPONS explorer (the armor Collection still has selects, out of C2-4b scope).
    ex = col.locator('[data-explorateur-forge]:has([data-champ-recherche="armes"])')   # ⚠️ CHANGÉ (26/12/2026, C2-5a) : scopé au champ « armes »
    ok("un seul champ de recherche, AUCUN <select> ni ancien champ « Perks »/compteur dans l'explorateur Collection", ex.locator("select").count() == 0 and ex.locator("[data-input-perks]").count() == 0 and ex.locator("[data-filtre-perks]").count() == 0 and ex.locator("[data-compteur]").count() == 0 and ex.locator("input").count() == 1, [ex.locator("select").count(), ex.locator("input").count()])
    ouvrir_plus_col(); col.locator('[data-ligne-filtre="definitions"] [data-option="toutes"]').click(); pg.wait_for_timeout(150)
    s3 = st(5003)
    ok("« Définitions : Toutes » : l'arme hors Collections apparaît, EN COULEURS (son état est inconnaissable : jamais grisée à tort) avec la mention « Hors Collections du jeu »", len(noms(pg)) == 3 and s3["o"] == "inconnu" and s3["op"] == "1" and "Hors Collections du jeu" in s3["t"] and compteur(pg).startswith("3 armes sur 3 dans le jeu"), [noms(pg), s3, compteur(pg)])
    ouvrir_plus_col(); col.locator('[data-ligne-filtre="definitions"] [data-option="hors"]').click(); pg.wait_for_timeout(150)
    ok("« Définitions : Hors Collections » : seulement cette arme, barre « 1 arme sur 1 dans le jeu »", noms(pg) == ["Arc d'essai"] and compteur(pg).startswith("1 arme sur 1 dans le jeu"), [noms(pg), compteur(pg)])
    col.locator("[data-tout-effacer]").first.click(); pg.wait_for_timeout(150)
    ok("« ✕ Tout effacer » remet la liste par défaut (et ne touche ni à Où ni à Quoi)", noms(pg) == ["Fusil d'essai", "Lance-roquettes d'essai"] and pg.get_by_role("tab", name="Collection").get_attribute("aria-selected") == "true" and pg.locator("[data-objet-logo=armes]").get_attribute("aria-selected") == "true", [noms(pg)])
    # ---------- 4. recherche et filtres ----------
    col.get_by_label("Rechercher une arme", exact=True).fill("ESSAI fusil"); pg.wait_for_timeout(100)
    ok("recherche SANS accents, majuscules ni ordre des mots : « ESSAI fusil » trouve le Fusil d'essai", noms(pg) == ["Fusil d'essai"], noms(pg))
    col.get_by_label("Rechercher une arme", exact=True).fill("lance roquettes"); pg.wait_for_timeout(100)
    ok("« lance roquettes » (sans le tiret) trouve le Lance-roquettes", noms(pg) == ["Lance-roquettes d'essai"], noms(pg))
    col.get_by_label("Rechercher une arme", exact=True).fill(""); pg.wait_for_timeout(100)
    def options(id):
        # FR : ⚠️ CHANGÉ (25/12/2026, C2-4b) - les options d'un MenuChoix ne sont rendues que menu ouvert. / EN: options render only when the menu is open.
        if col.locator(f'[data-menu-choix="{id}"]').get_attribute("data-menu-ouvert") != "true":
            col.locator(f'[data-menu-choix="{id}"] > button').click(); pg.wait_for_timeout(80)
        r = pg.evaluate("id => [...document.querySelectorAll('[role=tabpanel][aria-label=\"Collection\"] [data-menu-choix=\"'+id+'\"] [data-option]')].map(o => o.textContent.trim())", id)
        pg.keyboard.press("Escape"); pg.wait_for_timeout(80)
        return r
    ok("les menus sont remplis d'après les armes réellement présentes : types d'arme, éléments (« Cryo-électrique » et « Cinétique »), emplacements, raretés", "Fusil à impulsion" in options("armes-type") and "Lance-roquettes" in options("armes-type") and "Cryo-électrique" in options("armes-element") and "Cinétique" in options("armes-element") and "Énergétique" in options("armes-emplacement") and options("armes-rarete") == ["Toutes raretés", "Exotique", "Légendaire"], [options("armes-type"), options("armes-element"), options("armes-emplacement"), options("armes-rarete")])
    menu_choisir("armes-type", "Lance-roquettes")
    ok("filtre par type d'arme (menu)", noms(pg) == ["Lance-roquettes d'essai"])
    menu_choisir("armes-type", "__tous__"); menu_choisir("armes-rarete", "Exotique")
    ok("filtre par rareté (Exotique)", noms(pg) == ["Lance-roquettes d'essai"])
    menu_choisir("armes-rarete", "toutes"); menu_choisir("armes-element", "Solaire")
    ok("filtre par élément (Solaire)", noms(pg) == ["Fusil d'essai"])
    menu_choisir("armes-element", "__tous__")
    # FR : ⚠️ AJOUT (25/12/2026, C2-4b) - « élément:Solaire » tapé allume le menu Élément (une seule vérité : le texte), comme le menu pose l'étiquette.
    col.get_by_label("Rechercher une arme", exact=True).fill("élément:Solaire "); pg.wait_for_timeout(150)
    menu_el_txt = col.locator('[data-menu-choix="armes-element"] > button').inner_text()
    ok("« élément:Solaire » tapé allume le menu Élément (« Élément : Solaire ») et filtre pareil", "Solaire" in menu_el_txt and noms(pg) == ["Fusil d'essai"], [menu_el_txt, noms(pg)])
    col.locator("[data-etiquette] button").first.click(); pg.wait_for_timeout(150)
    ok("retirer l'étiquette éteint le menu (« Solaire » parti) et la liste revient", "Solaire" not in col.locator('[data-menu-choix="armes-element"] > button').inner_text() and len(noms(pg)) == 2, [col.locator('[data-menu-choix="armes-element"] > button').inner_text(), noms(pg)])
    ouvrir_plus_col(); col.locator('[data-ligne-filtre="obtention"] [data-option="jamais"]').click(); pg.wait_for_timeout(150)
    ok("« Obtenue ou non : Jamais obtenues » ne laisse que des cartes data-obtention=\"jamais\"", noms(pg) == ["Lance-roquettes d'essai"] and pg.evaluate("[...document.querySelectorAll('[data-arme]')].every(e => e.dataset.obtention === 'jamais')"), noms(pg))
    ouvrir_plus_col(); col.locator('[data-ligne-filtre="obtention"] [data-option="obtenues"]').click(); pg.wait_for_timeout(150)
    ok("« Obtenue ou non : Obtenues » ne laisse que l'arme en couleurs", noms(pg) == ["Fusil d'essai"], noms(pg))
    col.locator("[data-tout-effacer]").first.click(); pg.wait_for_timeout(150)
    # ---------- 4 bis. C2-4b : étiquette perk: posée puis retirée par « × » ----------
    col.get_by_label("Rechercher une arme", exact=True).fill('perk:"canon a" '); pg.wait_for_timeout(400)   # ⚠️ l'index se construit dès que le texte n'est pas vide
    etiq = col.locator("[data-etiquette]").count()
    ok("étiquette perk: posée, puis retirée par son « × »", etiq >= 1 and (col.locator("[data-etiquette] button").first.click() or True) and col.locator("[data-etiquette]").count() == 0, etiq)
    # ---------- 5. fenêtre des colonnes ----------
    pg.locator('[data-arme="5001"]').click(); pg.wait_for_timeout(200)
    dlg = pg.get_by_role("dialog")
    # ⚠️ CHANGÉ (19/12/2026, lot C1, C1-1, critère 6) : les puces n'ont PLUS de `title` (remplacé par l'infobulle de perk) — on les sélective par `[data-perk]`.
    cols = lambda: pg.evaluate("[...document.querySelectorAll('[data-colonne]')].map(c => ({ n: c.dataset.colonne, m: c.dataset.masquee, e: c.querySelector('strong').textContent, o: [...c.querySelectorAll('[data-perk]')].map(s => s.textContent.trim()) }))")
    c = cols()
    ok("la fenêtre de l'arme s'ouvre, en consultation seule, avec ses colonnes dans la MÊME logique que la popup Détails : « Colonne 1 » à « Colonne 4 » puis « Mods utilisables » EN BAS", dlg.count() == 1 and [x["e"] for x in c] == ["Colonne 1", "Colonne 2", "Colonne 3", "Colonne 4", "Mods utilisables"] and "consultation seule" in dlg.inner_text(), [x["e"] for x in c])
    ok("chaque colonne montre toutes ses options possibles (canons, chargeurs, traits, mods) ; l'armature est la colonne 1", c[0]["o"] == ["Armature adaptative"] and c[1]["o"] == ["Canon A", "Canon B"] and c[2]["o"] == ["Chargeur A", "Chargeur B"] and c[3]["o"] == ["Trait 1a", "Trait 1b", "Trait 1c"] and c[4]["o"] == ["Crosse de contrepoids", "Poignée de sprint"], c)
    ok("les colonnes cosmétiques (souvenir, compte-frags) sont MASQUÉES par défaut ; aucune n'est marquée", not any(x["m"] for x in c) and not any("Souvenir" in " ".join(x["o"]) or "Compte-frags" in " ".join(x["o"]) for x in c), c)
    dlg.get_by_label("Afficher les perks inutiles", exact=True).check(); pg.wait_for_timeout(150)
    c2 = cols()
    ok("« Afficher les perks inutiles » : les deux colonnes cosmétiques réapparaissent, MARQUÉES « inutile (cosmétique) » et en retrait ; les mods restent EN BAS", [x["e"] for x in c2] == ["Colonne 1", "Colonne 2", "Colonne 3", "Colonne 4", "Colonne 5 — inutile (cosmétique)", "Colonne 7 — inutile (cosmétique)", "Mods utilisables"] and [x["m"] for x in c2].count("cosmetique") == 2, [x["e"] for x in c2])
    ok("…et les colonnes utiles sont inchangées (mêmes options)", [x["o"] for x in c2 if not x["m"]] == [x["o"] for x in c], [x["o"] for x in c2])
    dlg.get_by_label("Afficher les perks inutiles", exact=True).uncheck(); pg.wait_for_timeout(150)
    ok("décocher l'interrupteur masque de nouveau ces colonnes", [x["e"] for x in cols()] == [x["e"] for x in c])
    dlg.get_by_role("button", name="Fermer").click(); pg.wait_for_timeout(100)
    ok("« ✕ » ferme la fenêtre", pg.get_by_role("dialog").count() == 0)
    pg.locator('[data-arme="5002"]').click(); pg.wait_for_timeout(150)
    ok("l'interrupteur est REMIS À ZÉRO à l'ouverture d'une autre arme (désactivé par défaut) ; l'exotique montre son armature et son perk", pg.get_by_label("Afficher les perks inutiles", exact=True).is_checked() is False and [x["o"] for x in cols()] == [["Œil d'essai"], ["Perk exotique"]], [x["o"] for x in cols()])
    pg.mouse.click(5, 5); pg.wait_for_timeout(100)
    ok("un clic en dehors de la fenêtre la ferme", pg.get_by_role("dialog").count() == 0)
    # ---------- 6. onglets : l'état est conservé ----------
    col.get_by_label("Rechercher une arme", exact=True).fill("fusil"); pg.wait_for_timeout(100)
    pg.get_by_role("tab", name="Inventaire").click(); pg.wait_for_selector("[data-arme-possedee]", timeout=8000); pg.wait_for_timeout(150)  # ⚠️ CHANGÉ (12/12/2026, A4) : chargement AUTO de l'inventaire (plus de clic sur « Charger mon inventaire »), attente courte de la liste
    ok("⚠️ v0.4.6 + ⚠️ CHANGÉ (12/12/2026, A4) : l'onglet « Inventaire » affiche sa vue, L'INVENTAIRE SE CHARGE TOUT SEUL (plus de clic), la mention « Rien n'est modifié dans le jeu » reste, et la Collection est cachée", pg.locator("[data-arme-possedee]").count() > 0 and "Rien n'est modifié dans le jeu" in pg.get_by_role("tabpanel", name="Inventaire").inner_text() and not pg.get_by_role("tabpanel", name="Collection").is_visible())
    pg.get_by_role("tab", name="Collection").click(); pg.wait_for_timeout(100)
    ok("de retour sur « Collection », la recherche est CONSERVÉE (aucune perte d'état en changeant de vue)", col.get_by_label("Rechercher une arme", exact=True).input_value() == "fusil" and noms(pg) == ["Fusil d'essai"], [col.get_by_label("Rechercher une arme", exact=True).input_value(), noms(pg)])
    pg.close()
    # ---------- 7. collections illisibles ----------
    pg = ouvrir("?collections=erreur")
    col = pg.get_by_role("tabpanel", name="Collection")   # ⚠️ C2-4a : rescopé sur la page courante
    etats = pg.evaluate("[...document.querySelectorAll('[data-arme]')].map(e => e.dataset.obtention)")
    # FR : ⚠️ CORRIGÉ (25/12/2026, C2-4b, relecture PR #150) - garantie d'origine rétablie, à la forme près : quand les collections ne sont pas lues, « Obtenue ou non » N'EST PAS proposée (panneau = [colonnes, definitions]), la liste garde TOUTES ses armes, AUCUNE n'est grisée.
    ouvrir_plus_col()
    lignes_col = pg.evaluate("[...document.querySelectorAll('[role=tabpanel][aria-label=\"Collection\"] .fa-plus-de-filtres__ligne')].map(l => l.dataset.ligneFiltre)")
    ok("collections REFUSÉES par Bungie : bandeau avec la raison, « Plus de filtres » = exactement [colonnes, definitions] (pas « Obtenue ou non »), liste intacte (2 armes), AUCUNE grisée (états « inconnu »)", pg.locator("[data-collections]").get_attribute("data-collections") == "non-lues" and "SystemDisabled" in pg.locator("[data-collections]").inner_text() and lignes_col == ["colonnes", "definitions"] and noms(pg) == ["Fusil d'essai", "Lance-roquettes d'essai"] and set(etats) == {"inconnu"}, [lignes_col, noms(pg), etats, pg.locator("[data-collections]").inner_text()])
    pg.close()
    pg = ouvrir("?sansCompte")
    col = pg.get_by_role("tabpanel", name="Collection")   # ⚠️ C2-4a : rescopé sur la page courante
    ouvrir_plus_col()
    lignes_col = pg.evaluate("[...document.querySelectorAll('[role=tabpanel][aria-label=\"Collection\"] .fa-plus-de-filtres__ligne')].map(l => l.dataset.ligneFiltre)")
    ok("non connecté à Bungie : la liste s'affiche quand même (2 armes), sans grisé, avec l'explication, et « Plus de filtres » = [colonnes, definitions] (pas « Obtenue ou non »)", pg.locator("[data-arme]").count() == 2 and "pas connecté" in pg.locator("[data-collections]").inner_text() and set(pg.evaluate("[...document.querySelectorAll('[data-arme]')].map(e => e.dataset.obtention)")) == {"inconnu"} and lignes_col == ["colonnes", "definitions"], [lignes_col, pg.locator("[data-collections]").inner_text()])   # ⚠️ CORRIGÉ (25/12/2026, C2-4b, relecture PR #150)
    pg.close()
    pg = ouvrir("?sansManifest")
    col = pg.get_by_role("tabpanel", name="Collection")   # ⚠️ C2-4a : rescopé sur la page courante
    ok("Manifest non chargé : message clair qui dit où le charger, aucune liste", "Manifest pas encore chargé" in pg.inner_text("body") and pg.locator("[data-arme]").count() == 0)
    pg.close()
    # ---------- 7 bis. mods avant des colonnes de perks ----------
    pg = ouvrir("?modPrecoce")
    col = pg.get_by_role("tabpanel", name="Collection")   # ⚠️ C2-4a : rescopé sur la page courante
    col.get_by_label("Rechercher une arme", exact=True).fill("pompe"); pg.wait_for_timeout(100); pg.locator('[data-arme="5008"]').click(); pg.wait_for_timeout(200)
    etiq = pg.evaluate("[...document.querySelectorAll('[data-colonne] strong')].map(e => e.textContent)")
    ok("ARME À MOD PRÉCOCE dans la Forge : les mods (prise 1) sont relégués EN BAS sous « Mods utilisables », les autres colonnes gardent l'ordre des prises (Colonne 1, 3, 4)", etiq == ["Colonne 1", "Colonne 3", "Colonne 4", "Mods utilisables"], etiq)
    pg.close()
    # ---------- 7 ter. perks AMÉLIORÉS (v0.4.4) : structure réelle relevée dans les diagnostics de l'utilisateur ----------
    pg = ouvrir("?paliers=1")
    col = pg.get_by_role("tabpanel", name="Collection")   # ⚠️ C2-4a : rescopé sur la page courante
    col.get_by_label("Rechercher une arme", exact=True).fill("paliers"); pg.wait_for_timeout(100)
    # FR : ⚠️ AJOUT (25/12/2026, C2-4b) - étiquette perk: → la carte affiche la ligne cyan « perks trouvés » avec le NOM affiché (« Canon X »), pas la clé.
    col.get_by_label("Rechercher une arme", exact=True).fill('paliers perk:"canon x" '); pg.wait_for_timeout(500)
    ligne = col.locator('[data-arme="5010"] [data-perks-trouves]').inner_text()
    ok("ligne data-perks-trouves de la carte : « Canon X » (nom de l'index, jamais la clé)", ligne.strip() == "Canon X", ligne)
    col.locator("[data-etiquette] button").first.click(); pg.wait_for_timeout(200)   # ⚠️ fill() ne retire pas une étiquette : on clique son « × »
    pg.locator('[data-arme="5010"]').click(); pg.wait_for_timeout(200)
    # ⚠️ CHANGÉ (19/12/2026, lot C1, C1-1, critère 6) : plus de `title` lu sur les puces — le contenu se lit dans l'infobulle de perk (voir les contrôles au survol plus bas).
    COLS = "[...document.querySelectorAll('[data-colonne]')].map(e => ({ titre: e.querySelector('strong').innerText, masq: e.dataset.masquee, puces: [...e.querySelectorAll('[data-perk]')].map(s => ({ nom: [...s.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim(), am: s.dataset.ameliore, inc: s.dataset.incertain, fleche: !!s.querySelector('[data-amelioration]') })) }))"
    cols = lambda: pg.evaluate(COLS)
    par = lambda titre: next(c for c in cols() if c["titre"].startswith(titre))["puces"]
    ok("PERKS AMÉLIORÉS : la légende « ▲ = ce perk existe aussi en version améliorée » annonce 6 perks (2 canons, 2 chargeurs, 1 attribut, 1 mod)", "(6)" in pg.locator("[data-legende-amelioration]").inner_text(), pg.locator("[data-legende-amelioration]").all_inner_texts())
    can = par("Colonne 2")
    ok("PERKS AMÉLIORÉS : colonne des canons : 2 puces (Canon X, Canon Y), chacune avec sa version améliorée incluse (▲), et les 2 canons améliorés ne sont PAS listés à part", [x["nom"] for x in can] == ["Canon X", "Canon Y"] and all(x["fleche"] for x in can) and [x["am"] for x in can] == ["6902", "6904"], can)
    chg = par("Colonne 3")
    ok("PERKS AMÉLIORÉS : colonne des chargeurs : le cas AMBIGU « Chargeur abandonné » (même type pour les deux) est fusionné d'après la position et marqué « probable » (non confirmé, `data-incertain`) ; le chargeur normal ne l'est pas", [x["nom"] for x in chg] == ["Chargeur X", "Chargeur abandonné"] and chg[0]["inc"] == "" and chg[1]["inc"] == "1" and chg[1]["am"] == "6914", chg)
    att = par("Colonne 4")
    ok("PERKS AMÉLIORÉS : un attribut SANS jumeau (Trait Q) reste une puce ordinaire, sans ▲", [x["nom"] for x in att] == ["Trait P", "Trait Q"] and att[0]["fleche"] and not att[1]["fleche"] and att[1]["am"] == "", att)
    mods = par("Mods utilisables")
    ok("PERKS AMÉLIORÉS : mods : la paire est fusionnée (Crosse de contrepoids ▲) ; un mod amélioré SANS base (« Stabilité améliorée ») reste une puce ordinaire", [x["nom"] for x in mods] == ["Crosse de contrepoids", "Stabilité améliorée"] and mods[0]["fleche"] and not mods[1]["fleche"], mods)
    org = par("Colonne 7")
    ok("GARDE : deux homonymes SANS aucun perk amélioré dans la colonne (Particularité X ×2) ne sont PAS fusionnés : rien ne prouve qu'ils soient jumeaux", [x["nom"] for x in org] == ["Particularité X", "Particularité X"] and not any(x["fleche"] for x in org), org)
    # ⚠️ CHANGÉ (19/12/2026, lot C1, C1-1, critère 6) : le contenu des deux versions se lit dans l'INFOBULLE DE PERK au survol (plus dans un `title`).
    def survoler(h):
        pg.mouse.move(5, 5); pg.wait_for_timeout(250)   # laisser la bulle précédente se fermer (150 ms)
        pg.locator(f'[data-colonne] [data-perk="{h}"]').hover(); pg.wait_for_timeout(450)   # ouverture au survol : 300 ms
        return pg.locator("[data-infobulle-perk]")
    bulle = survoler(6901)
    # ⚠️ CHANGÉ (19/12/2026, lot C1, C1-1) : les étiquettes sont en capitales (text-transform) — comparaison insensible à la casse.
    ok("PERKS AMÉLIORÉS : le survol d'un perk ouvre l'INFOBULLE qui lit les DEUX versions (base, puis « Version améliorée ») et la puce n'a PLUS de `title`", bulle.count() == 1 and "un canon x." in bulle.inner_text().lower() and "version améliorée" in bulle.inner_text().lower() and "un canon x, version améliorée." in bulle.inner_text().lower() and pg.locator('[data-perk="6901"]').get_attribute("title") is None, bulle.inner_text()[:300] if bulle.count() else "pas de bulle")
    bulle = survoler(6913)
    ok("PERKS AMÉLIORÉS : l'infobulle du cas AMBIGU « Chargeur abandonné » porte la ligne « probable »", bulle.count() == 1 and "(probable :" in bulle.inner_text(), bulle.inner_text()[:300] if bulle.count() else "pas de bulle")
    bulle = survoler(6911)
    ok("PERKS AMÉLIORÉS : l'infobulle du chargeur normal ne porte PAS la ligne « probable »", bulle.count() == 1 and "(probable :" not in bulle.inner_text(), bulle.inner_text()[:300] if bulle.count() else "pas de bulle")
    pg.mouse.move(5, 5); pg.wait_for_timeout(250)
    ok("la colonne cosmétique (Souvenir du champion ×2) est MASQUÉE par défaut", all(c["masq"] == "" for c in cols()) and not any(c["titre"].startswith("Colonne 6") for c in cols()), [c["titre"] for c in cols()])
    pg.get_by_label("Afficher les perks inutiles", exact=True).check(); pg.wait_for_timeout(150)
    inut = next(c for c in cols() if c["titre"].startswith("Colonne 6"))
    ok("« Afficher les perks inutiles » réaffiche la colonne cosmétique, marquée « inutile », avec ses 2 homonymes NON fusionnés (jamais d'appariement dans une colonne masquée)", inut["masq"] != "" and "inutile" in inut["titre"] and [x["nom"] for x in inut["puces"]] == ["Souvenir du champion", "Souvenir du champion"] and not any(x["fleche"] for x in inut["puces"]), inut)
    pg.get_by_role("button", name="Fermer").click(); col.get_by_label("Rechercher une arme", exact=True).fill("essai"); pg.wait_for_timeout(100); pg.locator('[data-arme="5001"]').click(); pg.wait_for_timeout(200)
    ok("une arme SANS perk amélioré (Fusil d'essai) : ni légende, ni ▲, ses colonnes sont inchangées", pg.locator("[data-legende-amelioration]").count() == 0 and pg.locator("[data-amelioration]").count() == 0 and [len(c["puces"]) for c in cols()][:3] == [1, 2, 2], [len(c["puces"]) for c in cols()])
    pg.close()
    # ---------- 7 quater. C2-4b : recherche en ANGLAIS (base EN chargée, différence (c)) ----------
    pg = ouvrir("?anglais=1")
    col = pg.get_by_role("tabpanel", name="Collection")
    col.get_by_label("Rechercher une arme", exact=True).fill("test rifle"); pg.wait_for_timeout(200)
    ok("ANGLAIS, Collection : « test rifle » trouve « Fusil d'essai » (5001) par son nom anglais", noms(pg) == ["Fusil d'essai"], noms(pg))
    col.get_by_label("Rechercher une arme", exact=True).fill("fusil"); pg.wait_for_timeout(150)
    ok("le nom français marche toujours", noms(pg) == ["Fusil d'essai"], noms(pg))
    pg.close()
    pg = ouvrir("?inventaire=1&faconnees=1&anglais=1")   # ⚠️ faconnees=1 : w4/w5/w7 (5001) existent
    pg.get_by_role("tab", name="Inventaire").click(); pg.wait_for_selector("[data-arme-possedee]", timeout=8000); pg.wait_for_timeout(250)
    panI = pg.get_by_role("tabpanel", name="Inventaire")
    panI.get_by_label("Rechercher une arme", exact=True).fill("test rifle"); pg.wait_for_timeout(200)
    ids_en = sorted(e.get_attribute("data-arme-possedee") for e in pg.locator("[data-arme-possedee]").all())
    ok("ANGLAIS, Inventaire : « test rifle » trouve les trois exemplaires 5001 (w2, w4, w5) par leur nom anglais", ids_en == ["w2", "w4", "w5"], ids_en)   # ⚠️ w7 exige ?sansimage=1
    pg.close()
    # ---------- 7 quinquies. C2-6b : noms et effets ANGLAIS des perks (index fusionné FR+EN) ----------
    pg = ouvrir("?reference=1&anglais=1")
    col = pg.get_by_role("tabpanel", name="Collection")
    col.get_by_label("Rechercher une arme", exact=True).fill("rampage"); pg.wait_for_timeout(400)   # ⚠️ l'index FR+EN se construit dès que le texte n'est pas vide
    ids_r = sorted(e.get_attribute("data-arme") for e in pg.locator("[data-arme]").all())
    ok("ANGLAIS PERKS, Collection : le mot libre « rampage » trouve les 5 armes à perk 6501 « Rampage » (5105 hors Collections écartée par défaut)", ids_r == ["5101", "5102", "5103", "5104", "5106"], ids_r)
    col.get_by_label("Rechercher une arme", exact=True).fill("perk:rampage "); pg.wait_for_timeout(400)
    ids_p = sorted(e.get_attribute("data-arme") for e in pg.locator("[data-arme]").all())
    ok("ANGLAIS PERKS, Collection : l'étiquette « perk:rampage » trouve les mêmes 5 armes", ids_p == ["5101", "5102", "5103", "5104", "5106"], ids_p)
    pg.close()
    pg = ouvrir("?reference=1")   # ⚠️ SANS base anglaise : preuve que rien ne change sans dbEn
    col = pg.get_by_role("tabpanel", name="Collection")
    col.get_by_label("Rechercher une arme", exact=True).fill("rampage"); pg.wait_for_timeout(400)
    ok("SANS base anglaise : « rampage » ne trouve rien (aucune arme, message « Aucun objet ne correspond. »)", pg.locator("[data-arme]").count() == 0 and "Aucun objet ne correspond" in col.locator("[data-explorateur-forge]").inner_text(), [pg.locator("[data-arme]").count()])
    pg.close()
    pg = ouvrir("?inventaire=1&reference=1&anglais=1")
    pg.get_by_role("tab", name="Inventaire").click(); pg.wait_for_selector("[data-arme-possedee]", timeout=8000); pg.wait_for_timeout(250)
    panI = pg.get_by_role("tabpanel", name="Inventaire")
    panI.get_by_label("Rechercher une arme", exact=True).fill("perk:rampage "); pg.wait_for_timeout(400)
    ids_w = sorted(e.get_attribute("data-arme-possedee") for e in pg.locator("[data-arme-possedee]").all())
    ok("ANGLAIS PERKS, Inventaire (mode « tirées ») : « perk:rampage » trouve w9 (perk tirée 6501 « Frénésie » = « Rampage »)", ids_w == ["w9"], ids_w)
    ligne_w9 = panI.locator('[data-arme-possedee="w9"] [data-perks-trouves]').inner_text()
    ok("ANGLAIS PERKS, Inventaire : la ligne « perks trouvés » de w9 affiche « Rampage » (nom anglais sous sa clé), pas la valeur tapée « rampage »", ligne_w9.strip() == "Rampage", ligne_w9)
    # ---------- C2-6c1 relecture PR #155 : l'index EN ne doit pas être effacé quand la partie Inventaire est cachée ----------
    pg.get_by_role("tab", name="Collection").click(); pg.wait_for_timeout(300)
    pg.get_by_role("tab", name="Inventaire").click()
    reindexation_au_retour = True
    try:
        pg.wait_for_selector("[data-progression-index-perks]", state="attached", timeout=800)
    except Exception:
        reindexation_au_retour = False
    pg.wait_for_timeout(150)
    ids_apres = sorted(e.get_attribute("data-arme-possedee") for e in pg.locator("[data-arme-possedee]:visible").all())
    ok("C2-6c1 relecture, Inventaire : après un aller-retour par la Collection, « perk:rampage » trouve IMMÉDIATEMENT w9 et aucune ligne « Indexation des perks… » n'apparaît au retour (l'index EN est resté en place)", ids_apres == ["w9"] and not reindexation_au_retour, {"ids_apres": ids_apres, "reindexation_au_retour": reindexation_au_retour})
    pg.close()
    # ---------- 7 sexies. C2-6b relecture PR #154 : base anglaise arrivée EN RETARD (après la construction de l'index FR) ----------
    pg = ouvrir("?reference=1&anglaisEnRetard=1")
    col = pg.get_by_role("tabpanel", name="Collection")
    col.get_by_label("Rechercher une arme", exact=True).fill("perk:frénésie "); pg.wait_for_timeout(500)   # ⚠️ construit l'index FR SEUL (dbEn pas encore arrivée)
    col.locator("[data-etiquette] button").first.click(); pg.wait_for_timeout(200)   # ⚠️ on RETIRE l'étiquette frénésie (son « × »), sinon elle s'ajoute à la suivante
    pg.evaluate("window.__chargerAnglais()"); pg.wait_for_timeout(700)   # ⚠️ la base anglaise arrive APRÈS l'index FR
    col.get_by_label("Rechercher une arme", exact=True).fill("perk:rampage "); pg.wait_for_timeout(500)
    ids_t = sorted(e.get_attribute("data-arme") for e in pg.locator("[data-arme]").all())
    ok("ANGLAIS EN RETARD, Collection : « perk:rampage » trouve les 5 armes même si dbEn est arrivée après l'index FR", ids_t == ["5101", "5102", "5103", "5104", "5106"], ids_t)
    pg.close()
    # ---------- 8. pagination ----------
    pg = ouvrir("?beaucoup")
    col = pg.get_by_role("tabpanel", name="Collection")   # ⚠️ C2-4a : rescopé sur la page courante
    ok("beaucoup d'armes : la liste est PAGINÉE (60 cartes affichées sur 132) pour garder l'écran fluide", pg.locator("[data-arme]").count() == 60 and compteur(pg).startswith("132 armes"), [pg.locator("[data-arme]").count(), compteur(pg)])
    pg.get_by_role("button", name=re.compile("Afficher plus")).click(); pg.wait_for_timeout(100)
    ok("« Afficher plus » ajoute 60 cartes (120), puis les 12 dernières, et le bouton disparaît", pg.locator("[data-arme]").count() == 120 and (pg.get_by_role("button", name=re.compile("Afficher plus")).click() or True) and pg.locator("[data-arme]").count() == 132 and pg.get_by_role("button", name=re.compile("Afficher plus")).count() == 0)
    col.get_by_label("Rechercher une arme", exact=True).fill("numéro 007"); pg.wait_for_timeout(100)
    ok("changer un filtre ramène à la première page et filtre toute la liste (pas seulement les cartes affichées)", noms(pg) == ["Arme numéro 007"], noms(pg))
    pg.close()
    # ---------- C2-3 : Barre Où × Quoi, mémoire de session et Optimisation conservée ----------
    pg = ouvrir("?memoireForge", 1150, 800)
    col = pg.get_by_role("tabpanel", name="Collection")   # ⚠️ C2-4a : rescopé sur la page courante
    tops = pg.evaluate("[...document.querySelectorAll('[role=tab]')].map(t => t.getBoundingClientRect().top)")
    ok("C2-3 T5.1 : à 1 150 px, les SIX boutons et les deux groupes tiennent sur UNE ligne (même top ± 2 px)", len(tops) == 6 and max(tops) - min(tops) <= 2 and pg.locator("[data-groupe-forge]").count() == 2, tops)
    capture_barre(pg, "collection-armes-1150")
    pg.set_viewport_size({"width": 380, "height": 800}); pg.wait_for_timeout(150)
    capture_barre(pg, "collection-armes-380")
    ok("C2-3 T5.1 bis : à 380 px, la barre passe à la ligne sans déborder horizontalement", pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), pg.evaluate("({ largeur: document.documentElement.scrollWidth, ecran: window.innerWidth })"))
    pg.set_viewport_size({"width": 1150, "height": 800}); pg.wait_for_timeout(150)

    pg.get_by_role("tab", name="Inventaire", exact=True).click(); pg.get_by_role("tab", name="Armures", exact=True).click(); pg.wait_for_timeout(400)
    ok("C2-3 T5.2 (mise en place) : Inventaire › Armures est affiché", selection(pg, "Inventaire") == "true" and selection(pg, "Armures") == "true" and pg.get_by_role("tabpanel", name="Inventaire").is_visible())
    capture_barre(pg, "inventaire-armures-1150")
    pg.set_viewport_size({"width": 380, "height": 800}); pg.wait_for_timeout(150)
    capture_barre(pg, "inventaire-armures-380")
    pg.set_viewport_size({"width": 1150, "height": 800}); pg.wait_for_timeout(150)

    pg.get_by_role("tab", name="Souhaits", exact=True).click(); pg.wait_for_timeout(300)
    capture_barre(pg, "souhaits-armures-grise-1150")
    pg.set_viewport_size({"width": 380, "height": 800}); pg.wait_for_timeout(150)
    capture_barre(pg, "souhaits-armures-grise-380")
    pg.set_viewport_size({"width": 1150, "height": 800}); pg.wait_for_timeout(150)
    desactive = pg.locator("[data-objet-logo=armures]")
    ok("C2-3 T5.2 : Souhaits affiche Armes, grise Armures avec la raison exacte et conserve le panneau Souhaits", desactive.get_attribute("aria-disabled") == "true" and desactive.get_attribute("title") == "Les Souhaits ne contiennent que des armes." and desactive.get_attribute("data-desactive") is not None and selection(pg, "Armes") == "true" and selection(pg, "Armures") == "false" and pg.get_by_role("tabpanel", name="Souhaits").is_visible(), desactive.evaluate("e => e.outerHTML"))
    style_desactive = desactive.evaluate("e => { const s = getComputedStyle(e); return { opacity: s.opacity, cursor: s.cursor, filter: s.filter }; }")
    desactive.hover(force=True); pg.wait_for_timeout(200)
    style_survol = desactive.evaluate("e => { const s = getComputedStyle(e); return { opacity: s.opacity, cursor: s.cursor, filter: s.filter }; }")
    ok("C2-3 T2 : le bouton grisé reste focusable, avec opacité 0.45, curseur default et aucune lueur, y compris au survol", style_desactive == {"opacity": "0.45", "cursor": "default", "filter": "none"} and style_survol == style_desactive and desactive.get_attribute("disabled") is None, [style_desactive, style_survol])
    pg.mouse.move(0, 0); desactive.dispatch_event("click"); desactive.focus(); pg.keyboard.press("Enter"); pg.wait_for_timeout(200)
    ok("C2-3 T5.2 : clic et Entrée sur Armures grisé ne changent ni l'affichage ni la mémoire Armures", desactive.evaluate("e => document.activeElement === e") and selection(pg, "Armes") == "true" and pg.locator("[data-memoire-forge]").get_attribute("data-memoire-forge") == "souhaits/armures", pg.locator("[data-memoire-forge]").get_attribute("data-memoire-forge"))

    pg.get_by_role("tab", name="Inventaire", exact=True).click(); pg.wait_for_timeout(250)
    ok("C2-3 T5.3 : retour sur Inventaire → on retrouve bien Inventaire › Armures", selection(pg, "Inventaire") == "true" and selection(pg, "Armures") == "true" and pg.locator("[data-vue-armures]").is_visible())
    pg.get_by_role("tab", name="Collection", exact=True).click(); pg.wait_for_timeout(250)
    ok("C2-3 T5.4 (premier côté) : Collection conserve aussi le Quoi Armures", selection(pg, "Collection") == "true" and selection(pg, "Armures") == "true")
    pg.get_by_role("tab", name="Inventaire", exact=True).click(); pg.wait_for_timeout(250)
    ok("C2-3 T5.4 : Collection › Armures puis Inventaire → Armures reste sélectionné", selection(pg, "Inventaire") == "true" and selection(pg, "Armures") == "true")

    pg.get_by_role("tab", name="Collection", exact=True).click(); pg.wait_for_timeout(200)
    pg.locator("[data-vue-autre]").click(); pg.wait_for_timeout(200)
    ok("C2-3 T5.5 (précondition) : quitter la Forge la démonte vraiment", pg.locator('[role="region"][aria-label="Forge"]').count() == 0 and pg.locator("[data-vue-autre-contenu]").count() == 1)
    pg.locator("[data-vue-forge]").click(); pg.wait_for_timeout(300)
    ok("C2-3 T5.5 : revenir dans la Forge rouvre Collection › Armures depuis la mémoire du parent", selection(pg, "Collection") == "true" and selection(pg, "Armures") == "true" and pg.locator("[data-memoire-forge]").get_attribute("data-memoire-forge") == "collection/armures", pg.locator("[data-memoire-forge]").get_attribute("data-memoire-forge"))
    pg.close()

    pg = ouvrir("?memoireForge&sansCompte", 1150, 800)
    col = pg.get_by_role("tabpanel", name="Collection")   # ⚠️ C2-4a : rescopé sur la page courante
    ok("C2-3 T5.6 : sans compte, la première ouverture est Collection › Armes", selection(pg, "Collection") == "true" and selection(pg, "Armes") == "true")
    pg.close()
    pg = ouvrir("?memoireForge", 1150, 800)
    col = pg.get_by_role("tabpanel", name="Collection")   # ⚠️ C2-4a : rescopé sur la page courante
    ok("C2-3 T5.6 bis : avec un compte mais sans inventaire partagé chargé, la première ouverture reste Collection › Armes", selection(pg, "Collection") == "true" and selection(pg, "Armes") == "true")
    pg.close()
    pg = ouvrir("?memoireForge&inventaire=1", 1150, 800); pg.wait_for_timeout(350)
    ok("C2-3 T5.6 ter : avec compte et inventaire chargé, la première ouverture est Inventaire › Armes et remonte la mémoire", selection(pg, "Inventaire") == "true" and selection(pg, "Armes") == "true" and pg.locator("[data-memoire-forge]").get_attribute("data-memoire-forge") == "inventaire/armes", pg.locator("[data-memoire-forge]").get_attribute("data-memoire-forge"))
    pg.close()

    pg = ouvrir("?memoireForge&inventaire=1&inventaireDiffere=1", 1150, 800)
    col = pg.get_by_role("tabpanel", name="Collection")   # ⚠️ C2-4a : rescopé sur la page courante
    ok("C2-3 relecture 1 : inventaire en cours au montage → Collection › Armes et mémoire remontée immédiatement", selection(pg, "Collection") == "true" and selection(pg, "Armes") == "true" and pg.locator("[data-inventaire-etat]").get_attribute("data-inventaire-etat") == "en-cours" and pg.locator("[data-memoire-forge]").get_attribute("data-memoire-forge") == "collection/armes", pg.locator("[data-memoire-forge]").get_attribute("data-memoire-forge"))
    pg.wait_for_function("document.querySelector('[data-inventaire-etat]')?.getAttribute('data-inventaire-etat') === 'pret'", timeout=3000); pg.wait_for_timeout(150)
    ok("C2-3 relecture 1 : l'arrivée de l'inventaire ne change ni l'écran ni la mémoire Collection › Armes", selection(pg, "Collection") == "true" and selection(pg, "Armes") == "true" and pg.locator("[data-memoire-forge]").get_attribute("data-memoire-forge") == "collection/armes", {"ou": selection(pg, "Collection"), "quoi": selection(pg, "Armes"), "memoire": pg.locator("[data-memoire-forge]").get_attribute("data-memoire-forge")})
    pg.close()

    pg = ouvrir("?memoireForge&inventaire=1&cible=w1", 1150, 800); pg.wait_for_timeout(300)
    ok("C2-3 T5.7 : une arme venue de Détails ouvre Inventaire › Armes avec Retour à Build Analyzer", selection(pg, "Inventaire") == "true" and selection(pg, "Armes") == "true" and pg.locator("[data-retour-forge]").count() == 1)
    pg.close()
    pg = ouvrir("?memoireForge&inventaire=1&armures=1&cible=a1", 1150, 800); pg.wait_for_timeout(400)
    ok("C2-3 T5.7 bis : une armure venue de Détails ouvre Inventaire › Armures avec Retour à Build Analyzer", selection(pg, "Inventaire") == "true" and selection(pg, "Armures") == "true" and pg.locator("[data-retour-forge]").count() == 1)
    pg.close()

    pg = ouvrir("?memoireForge&inventaire=1&armures=1", 1150, 800); pg.wait_for_timeout(300)
    pg.locator("[data-objet-logo=optimiseur]").click(); pg.wait_for_timeout(450)
    capture_barre(pg, "optimisation-1150")
    pg.set_viewport_size({"width": 380, "height": 800}); pg.wait_for_timeout(150)
    capture_barre(pg, "optimisation-380")
    pg.set_viewport_size({"width": 1150, "height": 800}); pg.wait_for_timeout(150)
    selections = {nom: selection(pg, nom) for nom in ("Collection", "Inventaire", "Souhaits", "Armes", "Armures")}
    ok("C2-3 T5.8 : Optimisation reste à droite, est sélectionné et aucun bouton Où/Quoi ne l'est", pg.locator("[data-objet-logo=optimiseur]").get_attribute("aria-selected") == "true" and all(v == "false" for v in selections.values()) and (pg.locator("[data-optimiseur]").is_visible() or pg.locator("[data-optimiseur-charger]").is_visible()), selections)
    pg.get_by_role("tab", name="Collection", exact=True).click(); pg.wait_for_timeout(300)
    ok("C2-3 T5.8 bis : un clic sur Collection referme l'optimiseur et applique Collection", selection(pg, "Collection") == "true" and pg.locator("[data-objet-logo=optimiseur]").get_attribute("aria-selected") == "false" and not pg.locator("[data-optimiseur]").is_visible())
    pg.close()

    pg = ouvrir("?memoireForge&inventaire=1&armures=1", 1150, 800); pg.wait_for_timeout(300)
    pg.get_by_role("tab", name="Armures", exact=True).click(); pg.locator("[data-objet-logo=optimiseur]").click(); pg.wait_for_timeout(250)
    pg.locator("[data-vue-autre]").click(); pg.locator("[data-vue-forge]").click(); pg.wait_for_timeout(350)
    ok("C2-3 T5.8 ter : l'optimiseur ouvert n'est pas mémorisé → retour sur Inventaire › Armures, pas sur l'optimiseur", selection(pg, "Inventaire") == "true" and selection(pg, "Armures") == "true" and pg.locator("[data-objet-logo=optimiseur]").get_attribute("aria-selected") == "false" and pg.locator("[data-memoire-forge]").get_attribute("data-memoire-forge") == "inventaire/armures", pg.locator("[data-memoire-forge]").get_attribute("data-memoire-forge"))
    pg.close()

    pg = ouvrir("?memoireForge&inventaire=1&armures=1", 1150, 800); pg.wait_for_timeout(300)
    pg.get_by_role("tab", name="Collection", exact=True).click(); pg.get_by_role("tab", name="Armures", exact=True).click(); pg.wait_for_timeout(250)
    pg.locator("[data-objet-logo=optimiseur]").click(); pg.wait_for_timeout(250); pg.get_by_role("tab", name="Armes", exact=True).click(); pg.wait_for_timeout(250)
    ok("C2-3 relecture 2 : Collection › Armures, Optimisation puis Armes → Collection › Armes", selection(pg, "Collection") == "true" and selection(pg, "Armes") == "true" and pg.locator("[data-objet-logo=optimiseur]").get_attribute("aria-selected") == "false" and pg.locator("[data-memoire-forge]").get_attribute("data-memoire-forge") == "collection/armes", {"collection": selection(pg, "Collection"), "inventaire": selection(pg, "Inventaire"), "armes": selection(pg, "Armes"), "memoire": pg.locator("[data-memoire-forge]").get_attribute("data-memoire-forge")})
    pg.close()

    pg = ouvrir("?memoireForge&inventaire=1&armures=1", 1150, 800); pg.wait_for_timeout(300)
    pg.get_by_role("tab", name="Armures", exact=True).click(); pg.get_by_role("tab", name="Souhaits", exact=True).click(); pg.wait_for_timeout(250)
    pg.locator("[data-objet-logo=optimiseur]").click(); pg.wait_for_timeout(250)
    armures_grisee_pendant_optimiseur = pg.locator("[data-objet-logo=armures]").get_attribute("aria-disabled") == "true"
    pg.get_by_role("tab", name="Inventaire", exact=True).click(); pg.wait_for_timeout(250)
    ok("C2-3 relecture 2 : Souhaits, Optimisation puis Inventaire → Inventaire › dernier Quoi, sans avoir quitté Souhaits pendant l'optimiseur", armures_grisee_pendant_optimiseur and selection(pg, "Inventaire") == "true" and selection(pg, "Armures") == "true" and pg.locator("[data-memoire-forge]").get_attribute("data-memoire-forge") == "inventaire/armures", {"grisee_pendant_optimiseur": armures_grisee_pendant_optimiseur, "inventaire": selection(pg, "Inventaire"), "armures": selection(pg, "Armures"), "memoire": pg.locator("[data-memoire-forge]").get_attribute("data-memoire-forge")})
    pg.close()

    pg = ouvrir("?memoireForge&inventaire=1&armures=1", 1150, 800); pg.wait_for_timeout(300)
    avant_stockage = clefs_stockage(pg)
    for nom in ("Armures", "Souhaits", "Inventaire", "Collection", "Armes"):
        pg.get_by_role("tab", name=nom, exact=True).click(); pg.wait_for_timeout(120)
    ok("C2-3 T5.9 : aucun changement Où/Quoi n'ajoute de clé localStorage ou sessionStorage", clefs_stockage(pg) == avant_stockage, {"avant": avant_stockage, "apres": clefs_stockage(pg)})
    pg.close()

    pg = ouvrir("?memoireForge&inventaire=1&armures=1&simulations=armures", 1150, 800); pg.wait_for_timeout(300)
    pg.get_by_role("tab", name="Armes", exact=True).click(); pg.locator("[data-demander-simulations]").click(); pg.wait_for_timeout(300)
    ok("C2-3 T4 : la demande Voir les simulations ouvre Inventaire › Armures et met la mémoire à jour", selection(pg, "Inventaire") == "true" and selection(pg, "Armures") == "true" and pg.locator("[data-memoire-forge]").get_attribute("data-memoire-forge") == "inventaire/armures", pg.locator("[data-memoire-forge]").get_attribute("data-memoire-forge"))
    pg.close()

    # ---------- B11-forge : onglet Souhaits — « Importer » en équerres, alignement de la barre d'export à 1 150 px ----------
    pg2 = b.new_page(viewport={"width": 1150, "height": 900})
    pg2.on("pageerror", lambda e: erreurs.append(str(e)))
    pg2.route("**/www.bungie.net/**", lambda r: r.fulfill(status=200, content_type="image/png", body=bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360f8cfc0f01f0005000201a5f645400000000049454e44ae426082")))
    pg2.goto(URL); pg2.wait_for_function("window.__pret===true"); pg2.wait_for_timeout(500)
    pg2.get_by_role("tab", name="Souhaits").click(); pg2.wait_for_selector("[data-vue-souhaits]", timeout=8000); pg2.wait_for_timeout(300)
    lab = pg2.evaluate("() => { const l = [...document.querySelectorAll('label')].find(x => x.textContent.includes('Importer')); return l ? l.className : null; }")
    ok("B11-forge Souhaits : le <label> « ⬆ Importer » a les classes fa-eq fa-eq--compacte (input file inchangé)", lab is not None and "fa-eq" in lab and "fa-eq--compacte" in lab, lab)
    tops = pg2.evaluate("""() => [...document.querySelectorAll('[data-exporter-souhaits], [data-exporter-infographie], label.fa-eq')].map(b => Math.round(b.getBoundingClientRect().top))""")
    ok("B11-forge Souhaits : à 1 150 px, les boutons d'export et « Importer » ont le même top (± 2 px)", len(tops) >= 2 and max(tops) - min(tops) <= 2, tops)
    pg2.close()

    # ---------- C2-6c1 : hook avec actif: false — aucun chargement, hook null ----------
    pg = ouvrir("?inactif=1"); pg.wait_for_timeout(400)
    tout_null = pg.locator("[data-sonde-inactif]").get_attribute("data-tout-null")
    nb_reseau = pg.evaluate("window.__reseau.length")
    hook = pg.evaluate("window.__hookInactif ? { armes: window.__hookInactif.armes, explorables: window.__hookInactif.explorables, contexte: window.__hookInactif.contexte, indexRecherche: window.__hookInactif.indexRecherche, obtenus: window.__hookInactif.obtenus } : null")
    ok("C2-6c1 : `?inactif` monte useExplorationCollectionArmes avec actif:false — AUCUN chargement (0 appel réseau : ni catalogue, ni collections, ni index) et le hook rend null partout", tout_null == "1" and nb_reseau == 0 and hook is not None and hook["armes"] is None and hook["explorables"] is None and hook["contexte"] is None and hook["indexRecherche"] is None and hook["obtenus"] is None, {"data-tout-null": tout_null, "reseau": nb_reseau, "hook": hook})
    pg.close()
    ok("aucune erreur dans la console du navigateur pendant tout le scénario", len(erreurs) == 0, erreurs[:3])
    b.close()
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
