# FR : ⚠️ AJOUT (19/12/2026, ergonomie lot C1, sous-lot C1-2) - TEST D'INTERFACE de l'INFOBULLE DE PERK dans Build Analyzer (spec C1 §2.2 endroits 3 à 7, critères 6, 7 et 9) : Mon Build `ResumeBuild` (endroits 4 icônes de perks ET de mods d'armure, 5 particularité d'origine avec sa mention, 6 résumé de pièce sur la VIGNETTE), Mon Inventaire `SelecteurInventaire` (endroit 7, même rendu) et Souhaits (endroit 3, icônes des perks visées avec la mention « ✔ obtenue sur un de vos exemplaires »). Le composant `InfobullePerk` (C1-1) est réutilisé TEL QUEL. Contrôles, pour chaque endroit : survol → bulle avec le bon nom et la bonne mention (critère 9) ; Tab → bulle ; aucun `title` (critère 6) ; le résumé de pièce s'ouvre sur la vignette avec le MÊME texte qu'avant (comparé au `texteSurvol` actuel exposé par la page, option B décidée par Ory le 19/12/2026) ; le clic garde son rôle (critère 7 : « + Ajouter » dans Mon Inventaire, rien sur une icône de Mon Build). GARDE-FOUS repris des tours Converge n° 1-2 de C1-1 : contrôle explicite « aucune bulle ouverte » nommant l'étape avant chaque survol (récupération par Échap), et jamais de survol vers une icône recouverte (les changements de puce se font dans la MÊME rangée, la bulle s'ouvrant SOUS elle). Page montée : `tests/ui/entree-infobulle-build-analyzer.tsx` (VRAIS composants sur faux Manifest + faux inventaire + souhait semé). Depuis la racine : python3 tests/ui/infobulle-build-analyzer.py (le test construit lui-même la page).
# EN: ⚠️ ADDED - UI test of the PERK TOOLTIP in Build Analyzer (spec C1 §2.2 places 3 to 7, criteria 6, 7, 9): Mon Build (places 4, 5, 6), Inventory (place 7) and Wishes (place 3). The C1-1 `InfobullePerk` component is reused AS-IS. Guards reused from C1-1 Converge tours 1-2: explicit "no bubble open" control naming the step before every hover (Escape recovery), and never hovering a covered icon (chip changes happen within the SAME row, the bubble opening BELOW it).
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

def norm(s):
    return "\n".join(l.strip() for l in s.strip().split("\n"))

def verifier_resume(bulle, attendu):
    # FR : compare la bulle « résumé de pièce » au texteSurvol actuel SANS l'artefact d'inner_text entre deux <p> (un saut de ligne de bloc en plus) : le TITRE doit être la 1ʳᵉ ligne du texte, et le bloc texte doit être le RESTE du texte, au caractère près (retours à la ligne et lignes vides conservés par white-space: pre-line). Ensemble : titre + « \n » + reste = texteSurvol, strictement identique à avant (option B). / EN: compares the bubble to the current texteSurvol WITHOUT the inner_text artifact between two <p>s.
    if bulle.count() == 0:
        return False, "pas de bulle"
    titre_attendu, _, reste_attendu = attendu.partition("\n")
    titre_bulle = bulle.locator("[data-infobulle-titre-piece]").inner_text() if bulle.locator("[data-infobulle-titre-piece]").count() else ""
    bloc = bulle.locator("[data-infobulle-texte-piece]")
    reste_bulle = bloc.inner_text() if bloc.count() else ""
    ok_titre = norm(titre_bulle) == norm(titre_attendu)
    ok_reste = reste_bulle.strip("\n") == reste_attendu.strip("\n")
    return ok_titre and ok_reste, {"titre_attendu": titre_attendu, "titre_bulle": titre_bulle, "reste_identique": ok_reste, "reste_attendu": reste_attendu[:200], "reste_bulle": reste_bulle[:200]}

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    erreurs = []
    ctx = b.new_context(viewport={"width": 1400, "height": 1600})
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: erreurs.append(str(e)))
    pg.goto(URL)
    pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(500)
    pg.locator("[data-test-inventaire]").get_by_role("button", name="Charger mon inventaire").click()
    pg.wait_for_timeout(700)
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

    def tab_jusqua(js_predicat, max_coups=250):
        for _ in range(max_coups):
            pg.keyboard.press("Tab"); pg.wait_for_timeout(20)
            if pg.evaluate(js_predicat):
                return True
        return False

    # ---------- A. MON BUILD (endroits 4, 5, 6) ----------
    MB = "[data-test-monbuild]"
    bulle = survoler(f"{MB} img[alt='Canon X']", "le survol de l'icône Canon X (Mon Build, endroit 4)")
    texte = bulle.inner_text().lower() if bulle.count() else ""
    ok("ENDROIT 4 (Mon Build) : le survol d'une icône de perk ouvre la bulle avec le nom, « Bungie » et la description du perk réel", bulle.count() == 1 and "canon x" in texte and "bungie" in texte and "un canon x." in texte, texte[:200])
    ok("ENDROIT 4 (Mon Build) : PAS de rubrique « Version améliorée » (le perk réel est montré tel quel, il n'y a pas d'appariement ici)", "version améliorée" not in texte, texte[:200])
    pg.screenshot(path=f"{SORTIE}/capture-monbuild-icone.png")

    bulle = survoler(f"{MB} img[alt='Chargeur X']", "le passage à l'icône Chargeur X (Mon Build, MÊME rangée — non recouverte)")
    ok("UNE SEULE bulle opened à la fois : passer d'une icône à une autre de la MÊME rangée déplace la bulle (la bulle s'ouvre SOUS la rangée, elle ne recouvre pas les icônes voisines)", bulle.count() == 1 and "chargeur x" in bulle.inner_text().lower(), bulle.all_inner_texts() if bulle.count() else "aucune")

    bulle = survoler(f"{MB} img[alt='Particularité X']", "le survol de la particularité d'origine (Mon Build, endroit 5)")
    texte = bulle.inner_text().lower() if bulle.count() else ""
    ok("ENDROIT 5 (Mon Build) : la particularité d'origine ouvre la bulle avec son nom, sa description et la mention « particularité d'origine »", bulle.count() == 1 and "particularité x" in texte and "origine x." in texte and "particularité d'origine" in texte, texte[:250])

    bulle = survoler(f"{MB} li:has-text(\"Casque d'essai\") img[alt='Crosse de contrepoids']", "le survol du mod d'armure (Mon Build, endroit 4 — mods)")
    texte = bulle.inner_text().lower() if bulle.count() else ""
    ok("ENDROIT 4 (Mon Build, mods d'armure) : l'icône d'un mod d'armure ouvre la même bulle (nom + description)", bulle.count() == 1 and "crosse de contrepoids" in texte and "mod de crosse." in texte, texte[:200])

    ok("CRITÈRE 6 (Mon Build) : AUCUN `title` sur la ligne de la pièce ni sur les icônes de perks/origine (les badges « simulé » du groupe 5 gardent les leurs, hors C1-2)", pg.evaluate("""(() => {
        const mb = document.querySelector('[data-test-monbuild]');
        const lignes = [...mb.querySelectorAll('li > div')];
        const icones = [...mb.querySelectorAll('img')].filter(i => ['Canon X','Chargeur X','Trait P','Crosse de contrepoids','Particularité X'].includes(i.alt));
        return lignes.length > 0 && lignes.every(d => !d.hasAttribute('title')) && icones.length > 0 && icones.every(i => !i.hasAttribute('title'));
    })()"""))

    bulle = survoler(f"{MB} span[aria-label='Fusil à paliers']", "le survol de la VIGNETTE (Mon Build, endroit 6 — résumé de pièce)")
    attendu = pg.evaluate("window.__texteSurvolAttendu")
    resume_ok, detail_resume = verifier_resume(bulle, attendu)
    ok("ENDROIT 6 (Mon Build) : la bulle « résumé de pièce » s'ouvre sur la VIGNETTE avec le MÊME texte qu'avant (titre = 1ʳᵉ ligne du texteSurvol actuel, reste au caractère près — option B)", bulle.count() == 1 and resume_ok, detail_resume)
    ok("ENDROIT 6 (Mon Build) : le titre de la bulle est la 1ʳᵉ ligne du texte (nom de la pièce, suffixe compris) et il n'y a PAS de bloc Clarity", bulle.count() == 1 and bulle.locator("[data-infobulle-titre-piece]").count() == 1 and norm(bulle.locator("[data-infobulle-titre-piece]").inner_text()) == norm(attendu.split("\n")[0]) and bulle.locator("[data-infobulle-clarity]").count() == 0)
    # ⚠️ AJOUT (19/12/2026, Converge tour n° 1 de C1-2) : role="img" sur la <span> de la vignette — en ARIA 1.2, un aria-label sur un élément générique est interdit et ignoré par beaucoup de lecteurs d'écran ; avec role="img", le nom de la pièce est valide sur ce déclencheur focusable.
    ok("ACCESSIBILITÉ (Mon Build) : le déclencheur de la vignette a role=\"img\" et un aria-label égal au nom de la pièce", pg.evaluate("(() => { const e = [...document.querySelectorAll('[data-test-monbuild] span[role=\"img\"]')].find(x => x.getAttribute('aria-label') === 'Fusil à paliers'); return !!e && !!e.querySelector('img'); })()"))
    pg.screenshot(path=f"{SORTIE}/capture-monbuild-vignette.png")

    ok("CRITÈRE 7 (Mon Build) : le clic sur une icône de perk ne fait RIEN (pas de fenêtre Détails ouverte, aucun ajout)", (pg.locator(f"{MB} img[alt='Canon X']").first.click(), pg.wait_for_timeout(300), pg.locator("[data-fenetre-details]").count() == 0 and pg.evaluate("window.__ajouts.length") == 0)[2])
    pg.mouse.move(5, 5); pg.wait_for_timeout(350)
    ok("TAB (Mon Build) : Tab atteint une icône de perk et ouvre la bulle aussitôt", tab_jusqua("!!document.activeElement?.closest('[data-test-monbuild]') && document.activeElement?.alt === 'Canon X'") and (pg.wait_for_timeout(250), pg.locator("[data-infobulle-perk]").count() == 1 and "canon x" in pg.locator("[data-infobulle-perk]").inner_text().lower())[1])
    pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
    ok("Échap ferme la bulle ouverte au clavier (Mon Build)", pg.locator("[data-infobulle-perk]").count() == 0)

    # ---------- B. MON INVENTAIRE (endroit 7) ----------
    INV = "[data-test-inventaire]"
    # FR : les sections de l'inventaire sont des <details> IMBRIQUÉS repliés par défaut (Coffre › Armes › Arme énergie…, sans filtre « Aller à ») : on clique tous les résumés encore fermés pour atteindre les icônes de la pièce. / EN: the inventory sections are NESTED <details> closed by default: click every closed summary to reach the piece's icons.
    pg.evaluate("() => { document.querySelectorAll('[data-test-inventaire] details:not([open]) > summary').forEach(s => s.click()); }")
    pg.wait_for_timeout(300)
    bulle = survoler(f"{INV} img[alt='Canon X']", "le survol de l'icône Canon X (Mon Inventaire, endroit 7)")
    texte = bulle.inner_text().lower() if bulle.count() else ""
    ok("ENDROIT 7 (Mon Inventaire) : le survol d'une icône de perk ouvre la même bulle qu dans Mon Build (nom + description)", bulle.count() == 1 and "canon x" in texte and "un canon x." in texte, texte[:200])
    pg.screenshot(path=f"{SORTIE}/capture-inventaire.png")

    bulle = survoler(f"{INV} img[alt='Particularité X']", "le survol de la particularité d'origine (Mon Inventaire, endroit 7)")
    ok("ENDROIT 7 (Mon Inventaire) : la particularité d'origine porte la mention « particularité d'origine »", bulle.count() == 1 and "particularité d'origine" in bulle.inner_text().lower(), bulle.inner_text()[:200] if bulle.count() else "aucune")

    bulle = survoler(f"{INV} span[aria-label='Fusil à paliers']", "le survol de la VIGNETTE (Mon Inventaire, endroit 7 — résumé de pièce)")
    resume_ok, detail_resume = verifier_resume(bulle, attendu)
    ok("ENDROIT 7 (Mon Inventaire) : la bulle « résumé de pièce » sur la vignette a le MÊME texte qu'avant (titre = 1ʳᵉ ligne, reste au caractère près)", bulle.count() == 1 and resume_ok, detail_resume)
    # ⚠️ AJOUT (19/12/2026, Converge tour n° 1 de C1-2) : même contrôle role="img" + aria-label pour Mon Inventaire.
    ok("ACCESSIBILITÉ (Mon Inventaire) : le déclencheur de la vignette a role=\"img\" et un aria-label égal au nom de la pièce", pg.evaluate("(() => { const e = [...document.querySelectorAll('[data-test-inventaire] span[role=\"img\"]')].find(x => x.getAttribute('aria-label') === 'Fusil à paliers'); return !!e && !!e.querySelector('img'); })()"))

    ok("CRITÈRE 6 (Mon Inventaire) : AUCUN `title` sur la ligne de la pièce ni sur les icônes de perks/origine", pg.evaluate("""(() => {
        const inv = document.querySelector('[data-test-inventaire]');
        const lignes = [...inv.querySelectorAll('li > div')];
        const icones = [...inv.querySelectorAll('img')].filter(i => ['Canon X','Chargeur X','Trait P','Crosse de contrepoids','Particularité X'].includes(i.alt));
        return lignes.length > 0 && lignes.every(d => !d.hasAttribute('title')) && icones.length > 0 && icones.every(i => !i.hasAttribute('title'));
    })()"""))

    pg.locator(f"{INV} li").filter(has_text="Fusil à paliers").get_by_role("button", name="+ Ajouter").click()
    pg.wait_for_timeout(300)
    ok("CRITÈRE 7 (Mon Inventaire) : le clic sur « + Ajouter » garde son rôle (choisir la pièce : transmise à onAjouterObjet)", pg.evaluate("window.__ajouts") == ["i1"], pg.evaluate("window.__ajouts"))
    pg.mouse.move(5, 5); pg.wait_for_timeout(350)
    ok("TAB (Mon Inventaire) : Tab atteint une icône de perk et ouvre la bulle", tab_jusqua("!!document.activeElement?.closest('[data-test-inventaire]') && document.activeElement?.alt === 'Canon X'", 400) and (pg.wait_for_timeout(250), pg.locator("[data-infobulle-perk]").count() == 1)[1])
    pg.keyboard.press("Escape"); pg.wait_for_timeout(200)

    # ---------- C. SOUHAITS (endroit 3) ----------
    SOU = "[data-test-souhaits]"
    bulle = survoler(f"{SOU} [data-perk-visee='6901']", "le survol de la perk visée 6901 (Souhaits, endroit 3)")
    texte = bulle.inner_text().lower() if bulle.count() else ""
    ok("ENDROIT 3 (Souhaits) : le survol de l'icône de la perk visée ouvre la bulle avec le nom et la description du perk VISÉ", bulle.count() == 1 and "canon x" in texte and "un canon x." in texte, texte[:200])
    ok("ENDROIT 3 (Souhaits) : la mention « ✔ obtenue sur un de vos exemplaires » est dans la bulle (l'exemplaire possédé porte la perk visée)", "✔ obtenue sur un de vos exemplaires" in texte, texte[:250])
    pg.locator(f"{SOU} [data-carte-souhait]").first.scroll_into_view_if_needed(); pg.wait_for_timeout(200)
    pg.screenshot(path=f"{SORTIE}/capture-souhaits.png")

    ok("CRITÈRE 6 (Souhaits) : AUCUN `title` sur les icônes de perks visées", pg.evaluate("(() => { const el = [...document.querySelectorAll('[data-test-souhaits] [data-perk-visee]')]; return el.length > 0 && el.every(e => !e.hasAttribute('title')); })()"))
    pg.mouse.move(5, 5); pg.wait_for_timeout(350)
    ok("TAB (Souhaits) : Tab atteint l'icône de la perk visée et ouvre la bulle", tab_jusqua("document.activeElement?.dataset?.perkVisee === '6901'", 400) and (pg.wait_for_timeout(250), pg.locator("[data-infobulle-perk]").count() == 1 and "canon x" in pg.locator("[data-infobulle-perk]").inner_text().lower())[1])
    pg.keyboard.press("Escape"); pg.wait_for_timeout(200)

    # ---------- D. FINITIONS C1-4 — SOUHAITS (critère 13) ----------
    carte_souhait = pg.locator(f"{SOU} [data-carte-souhait]").first
    bouton_retirer = carte_souhait.locator("[data-retirer-souhait]")
    classe_retirer = bouton_retirer.get_attribute("class") or ""
    ok("CRITÈRE 13 : « Retirer » est un BoutonEquerre compact, avec le nom accessible exact, data-retirer-souhait conservé et aucun title", bouton_retirer.count() == 1 and bouton_retirer.inner_text().strip() == "Retirer" and "fa-eq" in classe_retirer and "fa-eq--compacte" in classe_retirer and bouton_retirer.get_attribute("aria-label") == "Retirer Fusil à paliers des Souhaits" and bouton_retirer.get_attribute("data-retirer-souhait") == "s1" and not bouton_retirer.get_attribute("title"))
    boxes = pg.evaluate("""() => {
      const carte = document.querySelector('[data-test-souhaits] [data-carte-souhait]');
      const edit = carte.querySelector('[data-editer-souhait]').getBoundingClientRect();
      const retirer = carte.querySelector('[data-retirer-souhait]').getBoundingClientRect();
      return { edit: { x: edit.x, y: edit.y, right: edit.right }, retirer: { x: retirer.x, y: retirer.y } };
    }""")
    ok("CRITÈRE 13 : « Retirer » est sur la ligne du bas, à droite de « ▸ Régler les perks visées »", boxes["retirer"]["x"] >= boxes["edit"]["right"] and abs(boxes["retirer"]["y"] - boxes["edit"]["y"]) <= 2, boxes)
    carte_souhait.scroll_into_view_if_needed(); pg.wait_for_timeout(200)
    pg.screenshot(path=f"{SORTIE}/capture-c1-4-souhaits-retirer.png")
    bouton_retirer.click(); pg.wait_for_selector('[role="dialog"]'); pg.wait_for_timeout(200)
    modale = pg.locator('[role="dialog"]').last
    texte_modale = modale.inner_text()
    ok("CRITÈRE 13 : la confirmation a le titre, le message et le bouton « Retirer » exacts, en variante standard", "Retirer « Fusil à paliers » des Souhaits" in texte_modale and "Retirer « Fusil à paliers » de votre liste de Souhaits ? Ses perks visées seront perdues." in texte_modale and modale.get_by_role("button", name="Retirer", exact=True).count() == 1 and "fa-encart--enjeu" not in (modale.get_attribute("class") or ""), texte_modale[:500])
    pg.screenshot(path=f"{SORTIE}/capture-c1-4-souhaits-confirmation.png")
    modale.get_by_role("button", name="Annuler", exact=True).click(); pg.wait_for_timeout(250)
    ok("CRITÈRE 13 : « Annuler » ne retire rien", pg.locator(f"{SOU} [data-carte-souhait]").count() == 1 and pg.evaluate("JSON.parse(localStorage.getItem('forge-armory.souhaits.v1')).souhaits.length") == 1)
    bouton_retirer.click(); pg.wait_for_selector('[role="dialog"]'); pg.wait_for_timeout(200)
    pg.locator('[role="dialog"]').last.get_by_role("button", name="Retirer", exact=True).click(); pg.wait_for_timeout(300)
    ok("CRITÈRE 13 : « Retirer » confirme la suppression de la carte et du souhait stocké", pg.locator(f"{SOU} [data-carte-souhait]").count() == 0 and pg.evaluate("JSON.parse(localStorage.getItem('forge-armory.souhaits.v1')).souhaits.length") == 0)

    ok("aucune erreur JavaScript", len(erreurs) == 0, erreurs[:3])
    b.close()

print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
