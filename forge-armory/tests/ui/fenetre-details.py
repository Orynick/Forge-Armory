# FR : ⚠️ AJOUT (30/10/2026, branche draft-mod-armures) - TEST D'INTERFACE de la FENÊTRE DE DÉTAILS UNIQUE (`FenetreDetailsPiece`) : demande de l'utilisateur : « les pop-up de détails qui sont dans le Build Analyzer et Forge devraient être identiques et montrer les mêmes infos aux mêmes endroits » + « le bouton Lire le Lore doit aussi être visible dans Build Analyzer » + intégration des visuels de l'archive « boutons-action-final ». Il vérifie : (1) « Lire le Lore » visible dans l'Inventaire ET dans MON BUILD (et absent sans Lore) ; (2) MÊME ORDRE des sections dans les trois fenêtres d'ARMURE et dans les trois fenêtres d'ARME ; (3) même largeur ; (4) fermeture (croix « Fermer », Échap, clic à côté) ; (5) les boutons VISUELS de la charte (Lore, Mettre dans Mon Build, Retour, Actualisation) ; (6) rechargement de l'inventaire. Depuis la racine : python3 tests/ui/fenetre-details.py (le test construit lui-même les pages).
# EN: ⚠️ ADDED - UI test of the single details window: Lore button in My Build, same section order everywhere, same width, closing, charter-artwork buttons.
import glob, os, subprocess, sys
from playwright.sync_api import sync_playwright
racine = os.getcwd()
for page in (["inventaire"], ["resumebuild"], ["forge"]):
    if subprocess.run(["node", "tests/ui/build.mjs", *page], capture_output=True).returncode != 0: print("❌ construction impossible :", page); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:700]) if (detail and not cond) else "")
PNG = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000001e221bc330000000049454e44ae426082")
PAGES = "file://" + racine + "/tests/ui/_sortie/"
REPERES = "(() => { const r = { titre: '[data-fenetre-details] [role=dialog] > div:first-child', lore: '[data-ligne-lire-lore]', meta: '[data-meta-fenetre]', source: '[data-source-fenetre]', set: '[data-set-fenetre]', origine: '[data-origine-fenetre]', actions: '[data-ligne-actions]', simulation: '[data-mods-armure-simulation]', legende: '[data-legende-niveaux]' }; return Object.entries(r).map(([k, s]) => [k, document.querySelector(s)]).filter(([, e]) => e).map(([k, e]) => [k, Math.round(e.getBoundingClientRect().top)]).sort((a, b) => a[1] - b[1]).map(([k]) => k); })()"
LARGEUR = "(() => { const d = document.querySelector('[data-fenetre-details] [role=dialog]'); return d ? Math.round(d.getBoundingClientRect().width) : null; })()"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    erreurs = []
    def ctx():
        c = b.new_context(viewport={"width": 1280, "height": 1500}); c.route("**/www.bungie.net/**", lambda r: r.fulfill(status=200, content_type="image/png", body=PNG)); return c
    def inventaire(params=""):
        # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-4b) : plus de SelecteurInventaire dans la page — plus de clic « Charger mon inventaire » ni de <details>.
        q = ctx().new_page(); q.on("pageerror", lambda e: erreurs.append(str(e)))
        q.goto(PAGES + "inventaire.html" + params); q.wait_for_function("window.__pret===true"); q.wait_for_timeout(300)
        return q
    def inventaire_compact(params):
        # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-4a) : avec ?casquechatoyant, la page monte le vrai « Trouver un objet » (ExplorateurCompact) à la place de SelecteurInventaire — plus de bouton « Charger mon inventaire » ni de <details>.
        q = ctx().new_page(); q.on("pageerror", lambda e: erreurs.append(str(e)))
        q.goto(PAGES + "inventaire.html" + params); q.wait_for_function("window.__pret===true"); q.wait_for_timeout(300)
        return q
    def monbuild(params):
        q = ctx().new_page(); q.on("pageerror", lambda e: erreurs.append(str(e)))
        q.goto(PAGES + "resumebuild.html" + params); q.wait_for_function("window.__pret===true"); q.wait_for_timeout(400); return q
    def forge(params, partie):
        q = ctx().new_page(); q.on("pageerror", lambda e: erreurs.append(str(e)))
        q.goto(PAGES + "forge.html" + params); q.wait_for_function("window.__pret===true"); q.wait_for_timeout(300)
        q.get_by_role("tab", name="Inventaire").click(); q.wait_for_timeout(150)
        if partie == "armures": q.get_by_role("tab", name="Armures").click(); q.wait_for_timeout(200)
        q.wait_for_selector("[data-armure-possedee]" if partie == "armures" else "[data-arme-possedee]", timeout=8000); q.wait_for_timeout(250)  # ⚠️ CHANGÉ (12/12/2026, A4) : chargement AUTO de l'inventaire (plus de clic sur « Charger mon inventaire »), attente courte de la liste
        return q
    ouvrir_ligne = lambda q, nom: (q.locator("li").filter(has_text=nom).first.get_by_role("button", name="Détails").click(), q.wait_for_selector("[data-fenetre-details]"), q.wait_for_timeout(300))
    def ouvrir_details_compact(q, nom="Casque chatoyant", quoi="armures", id=None):
        # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-4a/4b) : la fenêtre s'ouvre depuis le vrai « Trouver un objet » (ExplorateurCompact) : Où = Inventaire, Quoi = Armures/Armes, texte tapé dans le champ, clic sur le bouton de la ligne du résultat.
        q.locator('[data-groupe-compact=ou] [data-sous-menu=inventaire]').click()
        q.locator(f'[data-groupe-compact=quoi] [data-sous-menu={quoi}]').click()
        q.locator("[data-explorateur-compact] input[type=text]").fill(nom)
        q.wait_for_selector("[data-compact-ligne]")
        lig = q.locator(f'[data-compact-ligne="{id}"]') if id else q.locator("[data-compact-ligne]").filter(has_text=nom).first
        lig.locator("button").first.click()
        q.wait_for_selector("[data-fenetre-details]"); q.wait_for_timeout(300)

    # ---------- 1. « Lire le Lore » ----------
    qi = inventaire_compact("?casquechatoyant&lore"); ouvrir_details_compact(qi)   # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-4a) : fenêtre ouverte depuis ExplorateurCompact
    ok("LORE, INVENTAIRE / COFFRE : le bouton « Lire le Lore » est visible dans la fenêtre Détails, c'est le VISUEL de la charte (`bouton-lore.svg`), son nom accessible est « Lire le Lore » ; il est justifié À DROITE et SOUS la croix de fermeture", qi.locator("[data-bouton-lire-lore]").count() == 1 and "bouton-lire-le-lore" in (qi.locator("[data-bouton-lire-lore] img").get_attribute("src") or "") and qi.locator("[data-bouton-lire-lore]").get_attribute("aria-label") == "Lire le Lore" and qi.locator("[data-bouton-lire-lore]").bounding_box()["y"] > qi.get_by_role("button", name="Fermer").bounding_box()["y"] + qi.get_by_role("button", name="Fermer").bounding_box()["height"] - 2 and abs((qi.locator("[data-bouton-lire-lore]").bounding_box()["x"] + qi.locator("[data-bouton-lire-lore]").bounding_box()["width"]) - (qi.get_by_role("button", name="Fermer").bounding_box()["x"] + qi.get_by_role("button", name="Fermer").bounding_box()["width"])) <= 24, {"count": qi.locator("[data-bouton-lire-lore]").count(), "img": (qi.locator("[data-bouton-lire-lore] img").get_attribute("src") or "")[-40:], "aria": qi.locator("[data-bouton-lire-lore]").get_attribute("aria-label"), "yLore": qi.locator("[data-bouton-lire-lore]").bounding_box()["y"] if qi.locator("[data-bouton-lire-lore]").count() else None, "fermer": (lambda b: {"y": b["y"], "h": b["height"], "r": b["x"] + b["width"]})((qi.get_by_role("button", name="Fermer").bounding_box() or {"y": -1, "height": -1, "x": -1, "width": -1})) if qi.get_by_role("button", name="Fermer").count() == 1 else "STRICT?"})
    qi.locator("[data-bouton-lire-lore]").click(); qi.wait_for_timeout(150)
    ok("LORE, INVENTAIRE : un clic appelle la lecture du Lore avec le hash et le nom de l'objet (5400, « Casque chatoyant d'essai »)", qi.evaluate("window.__lore") == [[5400, "Casque chatoyant d'essai"]], qi.evaluate("window.__lore"))
    qm = monbuild("?casquechatoyant&lore"); ouvrir_ligne(qm, "Casque chatoyant")
    ok("⚠️ LORE, MON BUILD (la demande de l'utilisateur : il MANQUAIT ici) : le bouton « Lire le Lore » est visible dans la fenêtre Détails de Mon Build, même visuel, même place (sous la croix, à droite) ; un clic appelle la lecture du Lore une fois", qm.locator("[data-bouton-lire-lore]").count() == 1 and "bouton-lire-le-lore" in (qm.locator("[data-bouton-lire-lore] img").get_attribute("src") or "") and qm.locator("[data-bouton-lire-lore]").bounding_box()["y"] > qm.get_by_role("button", name="Fermer").bounding_box()["y"] and (qm.locator("[data-bouton-lire-lore]").click(), qm.wait_for_timeout(150), qm.evaluate("window.__lore"))[2] == [[5400, "Casque chatoyant d'essai"]])
    qs = inventaire_compact("?casquechatoyant"); ouvrir_details_compact(qs)   # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-4a) : fenêtre ouverte depuis ExplorateurCompact
    qn = monbuild("?casquechatoyant"); ouvrir_ligne(qn, "Casque chatoyant")
    ok("SANS LORE : aucun bouton « Lire le Lore » ni ligne vide, dans l'Inventaire comme dans Mon Build (le bouton n'apparaît que si l'objet possède un Lore)", qs.locator("[data-bouton-lire-lore]").count() == 0 and qs.locator("[data-ligne-lire-lore]").count() == 0 and qn.locator("[data-bouton-lire-lore]").count() == 0 and qn.locator("[data-ligne-lire-lore]").count() == 0)

    # ---------- 2. même ordre des sections : ARMURE ----------
    qf = forge("?inventaire=1&armures=1", "armures"); qf.click('[data-armure-possedee="a1"]'); qf.wait_for_selector("[data-fenetre-details]"); qf.wait_for_timeout(300)
    oi, om, of = qs.evaluate(REPERES), qn.evaluate(REPERES), qf.evaluate(REPERES)
    ok("MÊME ORDRE DES SECTIONS, ARMURE : titre, description, source, set, actions (si présentes), simulation : dans l'Inventaire, dans Mon Build et dans la Forge, la liste ordonnée des repères est la MÊME (on compare sur les repères présents dans les trois fenêtres)", [x for x in oi if x in om and x in of] == [x for x in om if x in oi and x in of] == [x for x in of if x in oi and x in om] and [x for x in oi if x in om and x in of] == ["titre", "meta", "source", "set", "actions", "simulation"], [oi, om, of])
    ok("…et l'ORDRE est celui de la spécification : titre < description < source < set < (actions) < simulation, dans chacune des trois fenêtres", all(o.index("titre") < o.index("meta") < o.index("source") < o.index("set") < o.index("simulation") for o in (oi, om, of)) and all(("actions" not in o) or o.index("set") < o.index("actions") < o.index("simulation") for o in (oi, om, of)), [oi, om, of])
    wi, wm, wf = qs.evaluate(LARGEUR), qn.evaluate(LARGEUR), qf.evaluate(LARGEUR)
    ok("MÊME LARGEUR : les trois fenêtres d'armure ont la même largeur (à 1 px près)", wi and abs(wi - wm) <= 1 and abs(wi - wf) <= 1, [wi, wm, wf])
    ok("MÊME CONTENU D'EN-TÊTE : la description (type · classe · rareté · lieu) et la ligne de source existent dans les trois fenêtres ; la source vaut « Source inconnue » quand le Manifest n'en donne pas", all(q.locator("[data-meta-fenetre]").count() == 1 and q.locator("[data-source-fenetre]").count() == 1 for q in (qs, qn, qf)) and "Casque" in qs.inner_text("[data-meta-fenetre]") and "Casque" in qn.inner_text("[data-meta-fenetre]") and "Casque" in qf.inner_text("[data-meta-fenetre]") and qs.inner_text("[data-source-fenetre]") == "Source inconnue")
    ok("SET : « Cette armure ne fait partie d'aucun set » dans l'Inventaire et dans Mon Build (même texte) ; la Forge (armure d'un ensemble) affiche le set et ses bonus à la MÊME place", "aucun set" in qs.inner_text("[data-set-fenetre]") and "aucun set" in qn.inner_text("[data-set-fenetre]") and "Ensemble de bastion" in qf.inner_text("[data-set-fenetre]"))

    # ---------- 3. même ordre des sections : ARME ----------
    qai = inventaire(""); ouvrir_details_compact(qai, "Arme A", "armes", "a2")   # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-4b) : fenêtre d'arme ouverte depuis ExplorateurCompact (exemplaire a2)
    qam = monbuild(""); ouvrir_ligne(qam, "Arme cinétique")
    qaf = forge("?inventaire=1", "armes"); qaf.locator("[data-arme-possedee]").first.click(); qaf.wait_for_selector("[data-fenetre-details]"); qaf.wait_for_timeout(300)
    ai, am, af = qai.evaluate(REPERES), qam.evaluate(REPERES), qaf.evaluate(REPERES)
    commun = [x for x in ai if x in am and x in af]
    ok("MÊME ORDRE DES SECTIONS, ARME : dans l'Inventaire, dans Mon Build et dans la Forge, les repères présents dans les trois fenêtres (titre, description, source, légende des perks) sont dans le MÊME ordre ; une particularité d'origine, si l'arme en a une, vient après la source et avant les actions", commun == [x for x in am if x in commun] == [x for x in af if x in commun] and commun[:3] == ["titre", "meta", "source"] and "legende" in commun and all(o.index("source") < o.index("legende") for o in (ai, am, af)) and all(("origine" not in o) or o.index("source") < o.index("origine") < o.index("legende") for o in (ai, am, af)), [ai, am, af])
    ok("MÊME CORPS D'ARME : la simulation des perks (légende des niveaux, « Afficher les perks inutiles », « Revenir au roll réel », colonnes) est dans les trois fenêtres d'arme (avant : l'Inventaire et Mon Build n'avaient que des listes en lecture seule)", all(q.locator("[data-fenetre-details] [data-legende-niveaux]").count() == 1 and "Afficher les perks inutiles" in q.locator("[data-fenetre-details]").inner_text() and "Revenir au roll réel" in q.locator("[data-fenetre-details]").inner_text() for q in (qai, qam, qaf)))
    la = [q.evaluate(LARGEUR) for q in (qai, qam, qaf)]
    ok("MÊME LARGEUR pour les trois fenêtres d'arme", abs(la[0] - la[1]) <= 1 and abs(la[0] - la[2]) <= 1 and la[0] == wi, la)

    # ---------- 4. fermeture ----------
    for nom, q in (("Inventaire", qs), ("Mon Build", qn), ("Forge", qf)):
        q.get_by_role("button", name="Fermer").click(); q.wait_for_timeout(150); a = q.locator("[data-fenetre-details]").count()
    ok("FERMETURE PAR LA CROIX : le bouton « Fermer » ferme la fenêtre dans l'Inventaire, Mon Build et la Forge (même nom accessible partout)", all(q.locator("[data-fenetre-details]").count() == 0 for q in (qs, qn, qf)))
    for q in (qai, qam, qaf): q.keyboard.press("Escape"); q.wait_for_timeout(150)
    ok("FERMETURE PAR ÉCHAP : la touche Échap ferme la fenêtre d'arme dans les trois endroits", all(q.locator("[data-fenetre-details]").count() == 0 for q in (qai, qam, qaf)))
    ouvrir_details_compact(qs); qs.mouse.click(8, 8); qs.wait_for_timeout(150)   # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-4a) : réouverture via ExplorateurCompact
    ok("FERMETURE PAR UN CLIC À CÔTÉ (sur le fond sombre) ; un clic DANS la fenêtre ne la ferme pas", qs.locator("[data-fenetre-details]").count() == 0 and (ouvrir_details_compact(qs), qs.locator("[role=dialog]").click(position={"x": 30, "y": 60}), qs.wait_for_timeout(150), qs.locator("[data-fenetre-details]").count())[3] == 1)   # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-4a) : réouverture via ExplorateurCompact

    # ---------- 5. boutons visuels de la charte ----------
    qs.keyboard.press("Escape"); qs.wait_for_timeout(100); ouvrir_details_compact(qs)   # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-4a)
    # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-4a) : la clause « la fenêtre n’a PLUS de bouton « Mettre dans Mon Build » » est S et retirée (nommée dans la PR) : elle ne valait que pour la fenêtre de SelecteurInventaire (qui ne recevait pas onAjouterAuBuild) ; la fenêtre du vrai « Trouver un objet » la reçoit (ExplorateurCompact.tsx:301 `onAjouterAuBuild={onAjouterObjet}`), comme dans l'appli. Le contrôle gardé vérifie la même chose qu'avant : le bouton de la LIGNE ajoute CETTE pièce (c1) au build.
    ok("AJOUT AU BUILD (« Trouver un objet ») : c’est le bouton « + Mon Build » de la LIGNE du résultat qui ajoute CETTE pièce (c1) au build", (qs.keyboard.press("Escape"), qs.wait_for_timeout(150), qs.locator("[data-compact-ligne]").filter(has_text="Casque chatoyant").first.locator("[data-compact-ajouter]").click(), qs.wait_for_timeout(150), qs.evaluate("window.__ajouts"))[4] == ["c1"], qs.evaluate("window.__ajouts"))
    ouvrir_ligne(qn, "Casque chatoyant")
    ok("MON BUILD : la pièce y est déjà : la fenêtre affiche « ✓ Déjà dans Mon Build » (jamais le bouton d'ajout, aucun visuel « Mettre dans Mon Build ») ; le bouton « Forge : choisir les mods de cette armure » est présent", qn.locator("[data-fenetre-details] [data-mettre-dans-build]").count() == 1 and "Déjà dans Mon Build" in qn.locator("[data-fenetre-details] [data-mettre-dans-build]").inner_text() and qn.locator("[data-fenetre-details] [data-mettre-dans-build] img").count() == 0 and qn.locator("[data-fenetre-details] [data-ouvrir-forge]").get_attribute("aria-label") == "Forge : choisir les mods de cette armure" and "bouton-forge-mods-armure" in (qn.locator("[data-fenetre-details] [data-ouvrir-forge] img").get_attribute("src") or ""))  # ⚠️ CHANGÉ (12/12/2026, A0bis) : fichier renommé par le pack v12 (ca8be9b)
    hauteurs = qi.evaluate("[...document.querySelectorAll('[data-fenetre-details] .bouton-action')].map(b => Math.round(b.getBoundingClientRect().height))")   # ⚠️ 31/10/2026 : hauteur lue sur le <button>, unité « 2.5rem » = barre Forge (40 px à zoom 100 %)
    ok("HAUTEUR DES BOUTONS VISUELS : tous les boutons de la fenêtre ont la MÊME hauteur sur le <button>, dans la plage de la charte (36 à 44 px à zoom 100 %) — unité « 2.5rem » comme la barre Forge, donc même taille à tout zoom ; la largeur suit le texte (ratio respecté)", hauteurs and all(h == hauteurs[0] for h in hauteurs) and all(36 <= h <= 44 for h in hauteurs), hauteurs)
    # rechargement de l'inventaire : on ferme d'abord la fenêtre
    qs.keyboard.press("Escape"); qs.wait_for_timeout(150)
    # ⚠️ RETIRÉ (01/01/2027, nettoyage, N4b-4a) — 1 contrôle S nommé : « ACTUALISATION DE L'INVENTAIRE (Build Analyzer) : après le chargement, le VISUEL `bouton-actualisation.svg`… » — redondant avec les contrôles FORGE (armures/armes) juste dessous (même visuel, même nom accessible, mêmes hauteurs) ; et le Build Analyzer n'a plus de bouton d'actualisation : `[data-actualiser-inventaire]` / « Charger mon inventaire » n'est rendu que par SelecteurInventaire (src/components/SelecteurInventaire.tsx:740) et les écrans Forge (InventaireArmes.tsx:174, InventaireArmures.tsx:156) — PAS par ExplorateurCompact (grep « data-actualiser-inventaire » dans ExplorateurCompact.tsx : aucun). Les 2 autres contrôles (« AVANT le chargement… » et « un clic relance le chargement… ») sont T : rétablis sur la Forge ci-dessous (correction de relecture PR #185).
    # Forge : actualisation + retour (bandeau)
    ok("FORGE (armures) : après chargement, le rechargement est le VISUEL d'actualisation `bouton-actualisation.svg` (⚠️ 31/10/2026 : il remplace aussi le texte « ↻ Recharger mon inventaire » des armures ; nom accessible contient « recharger mon inventaire », hauteur « 2.5rem » = barre Forge, 40 px à zoom 100 %) ; la page n'a plus de bouton texte « ↻ Recharger »", qf.locator("[data-actualiser-inventaire]").count() == 2 and "bouton-actualisation" in (qf.locator("[data-actualiser-inventaire]:visible img").get_attribute("src") or "") and "recharger mon inventaire" in (qf.locator("[data-actualiser-inventaire]:visible").get_attribute("aria-label") or "").lower() and 36 <= round(qf.locator("[data-actualiser-inventaire]:visible img").bounding_box()["height"]) <= 44 and qf.locator("button", has_text="Recharger").count() == 0)  # ⚠️ CHANGÉ (12/12/2026, A0bis) : nom accessible en sous-chaîne (51687d0) -> on teste le TEXTE visible  # ⚠️ CHANGÉ (12/12/2026, lot A, A4, ced076a) : 2 visuels (armes+armures), on vérifie le visible
    ok("FORGE (armes) : même chose pour le rechargement de l'inventaire des armes", qaf.locator("[data-actualiser-inventaire]:visible").count() == 1)
    # ⚠️ AJOUT (01/01/2027, nettoyage, N4b-4a, correction de relecture PR #185) — contrôle T rétabli : « un clic sur le visuel d'actualisation relance le chargement sans erreur (l'inventaire reste affiché ensuite) », transposé sur la Forge (partie armures chargée).
    ok("FORGE : un clic sur le visuel d'actualisation relance le chargement sans erreur (l'inventaire reste affiché ensuite)", (qf.locator("[data-actualiser-inventaire]:visible").click(), qf.wait_for_timeout(600), qf.locator("[data-armure-possedee]").count())[2] >= 1, qf.locator("[data-armure-possedee]").count())
    # ⚠️ AJOUT (01/01/2027, nettoyage, N4b-4a, correction de relecture PR #185) — contrôle T rétabli : « AVANT le chargement : le bouton texte « Charger mon inventaire » est là, le visuel d'actualisation n'y est pas », transposé sur la Forge via `?inventaireErreur` (nouveau paramètre de entree-forge.tsx : état « erreur » de l'inventaire partagé, objets null, lecture non en cours).
    qe = ctx().new_page(); qe.on("pageerror", lambda e: erreurs.append(str(e)))
    qe.goto(PAGES + "forge.html?inventaire=1&memoireForge&inventaireErreur"); qe.wait_for_function("window.__pret===true"); qe.wait_for_timeout(300)   # ⚠️ `?memoireForge` monte le provider d'inventaire partagé (c'est lui qui porte l'état « erreur »)
    qe.get_by_role("tab", name="Inventaire").click(); qe.wait_for_selector('button:has-text("Charger mon inventaire")', timeout=8000); qe.wait_for_timeout(300)
    ok("FORGE : AVANT le chargement (lecture échouée, `?inventaireErreur`) : le bouton texte « Charger mon inventaire » est là, le visuel d'actualisation n'y est pas", qe.get_by_role("button", name="Charger mon inventaire", exact=True).count() == 1 and qe.locator("[data-actualiser-inventaire]").count() == 0, {"texte": qe.get_by_role("button", name="Charger mon inventaire", exact=True).count(), "visuel": qe.locator("[data-actualiser-inventaire]").count()})
    qe.close()

    # ---------- 6. les deux boutons de la 2e archive : « Forge : choisir les mods… » et « Modifier » ----------
    qs.keyboard.press("Escape"); qs.wait_for_timeout(100); ouvrir_details_compact(qs)   # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-4a)
    fm = qs.locator("[data-fenetre-details] [data-ouvrir-forge]")
    bm = qs.locator("[data-fenetre-details] [data-basculer-modifier]")
    ok("« FORGE : CHOISIR LES MODS DE CETTE ARMURE » : VISUEL de la charte (`bouton-forgemods.svg`), nom accessible « Forge : choisir les mods de cette armure », hauteur « 2.5rem » (40 px à zoom 100 %, plage charte 36–44), ratio du visuel respecté (largeur = 6,941 × hauteur à 1 px près)", fm.count() == 1 and "bouton-forge-mods-armure" in (fm.locator("img").get_attribute("src") or "") and fm.get_attribute("aria-label") == "Forge : choisir les mods de cette armure" and 36 <= round(fm.locator("img").bounding_box()["height"]) <= 44 and abs(fm.locator("img").bounding_box()["width"] - fm.locator("img").bounding_box()["height"] * 6.941) <= 1.5, fm.locator("img").bounding_box())  # ⚠️ CHANGÉ (12/12/2026, A0bis) : fichier bouton-forge-mods-armure.svg renommé par le pack v12 (ca8be9b)
    ok("« MODIFIER » (vue compacte) : VISUEL de la charte (`bouton-modifier.svg`), nom accessible « Modifier », `aria-expanded` faux, hauteur « 2.5rem » (40 px à zoom 100 %, plage 36–44)", bm.count() == 1 and "bouton-modifier" in (bm.locator("img").get_attribute("src") or "") and bm.get_attribute("aria-label") == "Modifier" and bm.get_attribute("aria-expanded") == "false" and 36 <= round(bm.locator("img").bounding_box()["height"]) <= 44)
    bm.click(); qs.wait_for_timeout(200)
    bm2 = qs.locator("[data-fenetre-details] [data-basculer-modifier]")
    ok("« MODIFIER » est une BASCULE entre les DEUX VISUELS de la charte (⚠️ 31/10/2026 : 7e bouton « Fermer » ajouté par l'utilisateur) : ouvert → `bouton-fermer.svg`, nom accessible « Fermer », `aria-expanded` vrai, MÊME hauteur que « Modifier » (aucun décalage) ; un second clic referme et le VISUEL « Modifier » revient", bm2.count() == 1 and "bouton-fermer" in (bm2.locator("img").get_attribute("src") or "") and bm2.get_attribute("aria-label") == "Fermer" and bm2.get_attribute("aria-expanded") == "true" and abs(round(bm2.locator("img").bounding_box()["height"]) - round(bm.locator("img").bounding_box()["height"])) <= 1 and (bm2.click(), qs.wait_for_timeout(200), "bouton-modifier" in (qs.locator("[data-fenetre-details] [data-basculer-modifier] img").get_attribute("src") or "") and qs.locator("[data-fenetre-details] [data-basculer-modifier]").get_attribute("aria-expanded") == "false")[2])
    ok("ARME : le bouton « Forge : choisir les perks de cette arme » est LUI AUSSI le VISUEL de la charte (`bouton-forge-perks-arme.svg`, pack v11 02/11, renommé v12 ca8be9b), même nom accessible", qai.evaluate("1") == 1 and (ouvrir_details_compact(qai, "Arme A", "armes", "a2"), qai.locator("[data-fenetre-details] [data-ouvrir-forge]").count())[1] == 1 and qai.locator("[data-fenetre-details] [data-ouvrir-forge]").get_attribute("aria-label") == "Forge : choisir les perks de cette arme" and "bouton-forge-perks-arme" in (qai.locator("[data-fenetre-details] [data-ouvrir-forge] img").get_attribute("src") or ""))  # ⚠️ CHANGÉ (01/01/2027, N4b-4b) : réouverture via ExplorateurCompact

    ok("aucune erreur JavaScript", len(erreurs) == 0, erreurs[:3])
    b.close()
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
