# FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-4) - TEST D'INTERFACE de la présentation au lancement, des nouveautés, de l'aide et du responsive.
# EN: ADDED - UI test of launch presentation, what's new, help links and responsive layout.
# FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-4, relecture) - contrôle des rectangles des visuels et du focus initial.
# EN: CHANGED - check visual element rectangles and initial focus.
# FR : ⚠️ CHANGÉ (30/12/2026, ergonomie, C3 corrections chasse) - contrôle #2 de la classe active sans aria-pressed sur Commencer et C'est noté.
# EN: CHANGED - bug-hunt #2 control for the active class without aria-pressed on Start and Got it.
import base64
# Toutes les URL contiennent `presentation=` : le banc de test ne neutralise donc pas cette série. Le faux CHANGELOG est injecté par `changelog=1` dans entree-presentation.tsx.
# EN: every URL contains `presentation=`, so the harness does not neutralize this series. The fake CHANGELOG is injected with `changelog=1` in entree-presentation.tsx.
import glob, os, subprocess, sys, traceback
from playwright.sync_api import sync_playwright

racine = os.getcwd()
construction = subprocess.run(["node", "tests/ui/build.mjs", "presentation"], capture_output=True, text=True, cwd=racine)
if construction.returncode != 0:
    print(construction.stdout, construction.stderr)
    sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/ms-playwright/chromium-*/chrome-linux64/chrome")))), None)
URL = "file://" + racine + "/tests/ui/_sortie/presentation.html"
CAPTURES_DIR = os.environ.get("CAPTURES_DIR")
if CAPTURES_DIR:
    os.makedirs(CAPTURES_DIR, exist_ok=True)
PNG_BUNGIE = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360f8cfc0f01f0005000201f5f645400000000049454e44ae426082")
res = []
erreurs = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:600]) if (detail and not cond) else "")
def capture(page, nom):
    if CAPTURES_DIR:
        page.screenshot(path=os.path.join(CAPTURES_DIR, nom + ".png"), animations="disabled")
def capture_ci(page, nom):
    capture(page, nom)
    if os.environ.get("CI"):
        encode = base64.b64encode(page.screenshot(animations="disabled")).decode("ascii")
        morceaux = [encode[i:i + 2000] for i in range(0, len(encode), 2000)]
        for index, morceau in enumerate(morceaux):
            print(f"%%CAPTURE {nom} {index} {morceau}%%")
        print(f"%%CAPTURE_FIN {nom} {len(morceaux)}%%")
def stockage(page):
    return page.evaluate("() => { const brut = localStorage.getItem('forge-armory.presentation.v1'); return brut ? JSON.parse(brut) : null; }")
def dialogues(page):
    return page.get_by_role("dialog").count()
def attendre_presentation(page, ecran=1):
    page.wait_for_selector(f'[data-presentation][data-ecran="{ecran}"]')
def geometrie(page, pied):
    return page.evaluate("""(selecteur) => {
      const dialogue = document.querySelector('[role="dialog"]'), pied = document.querySelector(selecteur);
      return { dialogue: !!dialogue && dialogue.scrollWidth <= dialogue.clientWidth + 1, pied: !!pied && pied.scrollWidth <= pied.clientWidth + 1, largeurDialogue: dialogue?.clientWidth, largeurContenu: dialogue?.scrollWidth };
    }""", pied)
def geometrie_visuels(page, une_ligne=False):
    return page.evaluate("""(uneLigne) => {
      const zone = document.querySelector('[data-visuel-presentation]');
      if (!zone) return { presente: false, contenus: false, uneLigne: false, elements: 0 };
      const z = zone.getBoundingClientRect();
      const elements = [...zone.children].map((element) => {
        const r = element.getBoundingClientRect();
        return { gauche: r.left, droite: r.right, haut: r.top, bas: r.bottom, centreY: r.top + r.height / 2 };
      });
      const contenus = elements.length > 0 && elements.every((r) => r.gauche >= z.left - 1 && r.droite <= z.right + 1 && r.haut >= z.top - 1 && r.bas <= z.bottom + 1);
      const centreZone = z.top + z.height / 2;
      const memeLigne = !uneLigne || elements.every((r) => Math.abs(r.centreY - centreZone) <= 1);
      return { presente: true, contenus, uneLigne: memeLigne, elements: elements.length, zone: { gauche: z.left, droite: z.right, haut: z.top, bas: z.bottom }, elementsRects: elements };
    }""", une_ligne)

TITRES = [
    "Connectez votre compte Bungie",
    "Les données du jeu",
    "Composez votre build, le score suit",
    "Simulez sans risque dans la Forge",
    "Gérez vos Load-outs",
    "En bonus, le Legendarium",
]

try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path=chrome, args=["--no-sandbox", "--disable-dev-shm-usage"]) if chrome else p.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        def ouvrir(query="", largeur=1150, hauteur=1000):
            page = nav.new_page(viewport={"width": largeur, "height": hauteur})
            page.route("**/www.bungie.net/**", lambda r: r.fulfill(status=200, content_type="image/png", body=PNG_BUNGIE))
            page.on("pageerror", lambda e: erreurs.append(str(e)))
            page.on("console", lambda m: erreurs.append(f"{m.text} {m.location}") if m.type == "error" else None)
            page.goto(URL + "?presentation=1" + query)
            page.wait_for_function("window.__pret===true")
            page.wait_for_timeout(500)
            return page

        # 1. Nouveau stockage : présentation à l'écran 1, case cochée, pas de Précédent.
        page = ouvrir()
        attendre_presentation(page, 1)
        titre1 = page.locator("[data-presentation] h3").inner_text()
        precedent1 = page.get_by_role("button", name="Précédent", exact=True).count()
        case1 = page.locator("[data-ne-plus-afficher]").is_checked()
        passer1 = page.locator("[data-passer-presentation]").count()
        ok("1. Stockage vide → présentation écran 1, bon titre, Précédent absent, case cochée et bouton Passer", titre1 == TITRES[0] and precedent1 == 0 and case1 and passer1 == 1, {"titre": titre1, "precedent": precedent1, "case": case1, "passer": passer1})
        capture(page, "presentation-ecran-1-1150")
        focus1 = page.evaluate("() => document.activeElement === document.querySelector('[data-suivant-presentation]')")
        page.locator("[data-suivant-presentation]").focus()
        page.keyboard.press("ArrowRight"); attendre_presentation(page, 2)
        page.keyboard.press("ArrowLeft"); attendre_presentation(page, 1)
        ok("2 bis. Ouverture : focus sur Suivant ; les flèches gauche/droite changent d'écran depuis ce bouton", focus1, {"focusSuivant": focus1})

        # 2. Six écrans, visuels chargés, Suivant ×5 et clavier (y compris exclusion de la case).
        ecrans_ok = []
        geometries_1150 = {}
        for numero in range(1, 7):
            if numero > 1:
                page.locator("[data-suivant-presentation]").click()
                attendre_presentation(page, numero)
            page.wait_for_function("() => [...document.querySelectorAll('[data-visuel-presentation] img')].every(i => i.complete && i.naturalWidth > 0)")
            titre = page.locator("[data-presentation] h3").inner_text()
            visuels = page.locator("[data-visuel-presentation] img").evaluate_all("imgs => imgs.every(i => i.complete && i.naturalWidth > 0)")
            ecrans_ok.append(titre == TITRES[numero - 1] and visuels)
            if numero in (2, 3, 4):
                geometries_1150[numero] = geometrie_visuels(page, une_ligne=True)
            capture(page, f"presentation-ecran-{numero}-1150")
        commencer = page.locator("[data-commencer-presentation]").inner_text()
        # FR : ⚠️ CHANGÉ (30/12/2026, ergonomie, C3 corrections chasse) - #2 : Commencer garde l'aspect actif par sa classe, sans état aria-pressed.
        # EN: CHANGED - bug-hunt #2: Start keeps its active appearance through its class, without aria-pressed.
        style_commencer = page.locator("[data-commencer-presentation]").evaluate("""b => ({ ariaPressed: b.getAttribute('aria-pressed'), actif: b.classList.contains('fa-eq--actif'), couleur: getComputedStyle(b).color })""")
        ok("C3 corrections · #2 : Commencer n'a pas d'aria-pressed, porte fa-eq--actif et reste cyan rgb(143, 243, 255)", style_commencer["ariaPressed"] is None and style_commencer["actif"] and style_commencer["couleur"] == "rgb(143, 243, 255)", style_commencer)
        capture_ci(page, "c3-corrections-presentation-ecran-6-1150")
        page.keyboard.press("ArrowLeft"); attendre_presentation(page, 5)
        page.keyboard.press("ArrowRight"); attendre_presentation(page, 6)
        page.locator("[data-ne-plus-afficher]").focus(); page.keyboard.press("ArrowLeft"); page.wait_for_timeout(150)
        ecran_apres_case = page.locator("[data-presentation]").get_attribute("data-ecran")
        ok("2. Suivant ×5 → écran 6/Commencer, six titres et visuels chargés ; flèches changent d'écran sauf sur la case", all(ecrans_ok) and commencer == "Commencer" and ecran_apres_case == "6", {"ecrans": ecrans_ok, "commencer": commencer, "ecranCase": ecran_apres_case})
        geometries_1150_ok = all(g["presente"] and g["contenus"] and g["uneLigne"] for g in geometries_1150.values()) and set(geometries_1150) == {2, 3, 4}
        ok("2 ter. Écrans 2/3/4 à 1 150 px : tous les éléments du visuel sont contenus et sur une seule ligne (tolérance 1 px)", geometries_1150_ok, geometries_1150)

        # 3. Commencer enregistre l'état et le rechargement n'ouvre rien.
        page.locator("[data-commencer-presentation]").click()
        page.wait_for_selector("[data-presentation]", state="detached")
        etat3 = stockage(page)
        page.reload(); page.wait_for_function("window.__pret===true"); page.wait_for_timeout(500)
        ok("3. Commencer ferme et écrit {nePlusAfficher:true, versionVue:0.13.0} ; rechargement sans fenêtre", etat3 == {"nePlusAfficher": True, "versionVue": "0.13.0"} and dialogues(page) == 0, {"etat": etat3, "dialogues": dialogues(page)})
        page.context.close()

        # 4. Case décochée + Passer : l'état false est écrit et la présentation revient au rechargement.
        page = ouvrir(); attendre_presentation(page, 1)
        page.locator("[data-ne-plus-afficher]").uncheck()
        page.locator("[data-passer-presentation]").click(); page.wait_for_selector("[data-presentation]", state="detached")
        etat4 = stockage(page)
        page.reload(); page.wait_for_function("window.__pret===true"); page.wait_for_timeout(500)
        revient4 = page.locator("[data-presentation][data-ecran='1']").count() == 1
        ok("4. Case décochée + Passer → nePlusAfficher:false ; rechargement → présentation de retour", etat4 == {"nePlusAfficher": False, "versionVue": "0.13.0"} and revient4, {"etat": etat4, "revient": revient4})
        page.context.close()

        # 5. Le fond ne ferme pas ; Échap ferme comme Passer et enregistre la case.
        page = ouvrir(); attendre_presentation(page, 1)
        page.mouse.click(5, 5); page.wait_for_timeout(150)
        ouvert_apres_fond = page.locator("[data-presentation]").count() == 1
        page.keyboard.press("Escape"); page.wait_for_selector("[data-presentation]", state="detached")
        etat5 = stockage(page)
        ok("5. Clic sur le fond sans effet ; Échap ferme comme Passer et enregistre l'état", ouvert_apres_fond and dialogues(page) == 0 and etat5 == {"nePlusAfficher": True, "versionVue": "0.13.0"}, {"fond": ouvert_apres_fond, "etat": etat5, "dialogues": dialogues(page)})
        page.context.close()

        # 6. Ancienne version + section : nouveautés, C'est noté enregistre puis rechargement silencieux.
        page = ouvrir("&ancienne=1&changelog=1")
        page.wait_for_selector("[data-nouveautes]")
        titre6 = page.get_by_role("dialog", name="Les nouveautés de la 0.13.0", exact=True).count()
        texte6 = page.locator("[data-nouveautes]").inner_text()
        focus6 = page.evaluate("() => document.activeElement === document.querySelector('[data-c-est-note]')")
        ok("6 bis. Ouverture des nouveautés : le focus est sur le bouton C'est noté, pas sur le cadre", focus6, {"focusCEstNote": focus6})
        # FR : ⚠️ CHANGÉ (30/12/2026, ergonomie, C3 corrections chasse) - #2 : même contrôle de classe active sans aria-pressed pour C'est noté.
        # EN: CHANGED - bug-hunt #2: same active-class control without aria-pressed for Got it.
        style_note = page.locator("[data-c-est-note]").evaluate("""b => ({ ariaPressed: b.getAttribute('aria-pressed'), actif: b.classList.contains('fa-eq--actif'), couleur: getComputedStyle(b).color })""")
        ok("C3 corrections · #2 : C'est noté n'a pas d'aria-pressed, porte fa-eq--actif et reste cyan rgb(143, 243, 255)", style_note["ariaPressed"] is None and style_note["actif"] and style_note["couleur"] == "rgb(143, 243, 255)", style_note)
        capture(page, "nouveautes-1150")
        capture_ci(page, "c3-corrections-nouveautes-1150")
        page.locator("[data-c-est-note]").click(); page.wait_for_selector("[data-nouveautes]", state="detached")
        etat6 = stockage(page)
        page.reload(); page.wait_for_function("window.__pret===true"); page.wait_for_timeout(500)
        ok("6. Ancienne version + section → Les nouveautés de la 0.13.0 avec le texte ; C'est noté écrit la version et recharge sans fenêtre", titre6 == 1 and "Forge : un seul explorateur" in texte6 and "La présentation explique les six écrans" in texte6 and etat6 == {"nePlusAfficher": True, "versionVue": "0.13.0"} and dialogues(page) == 0, {"titre": titre6, "etat": etat6, "dialogues": dialogues(page), "texte": texte6})
        page.context.close()

        # 7. Voir toute la présentation remplace les nouveautés par l'écran 1, une seule fenêtre.
        page = ouvrir("&ancienne=1&changelog=1"); page.wait_for_selector("[data-nouveautes]")
        page.locator("[data-voir-presentation]").click(); attendre_presentation(page, 1)
        ok("7. Voir toute la présentation → écran 1, nouveautés fermées et UN seul dialog", page.locator("[data-nouveautes]").count() == 0 and dialogues(page) == 1 and stockage(page)["versionVue"] == "0.13.0", {"dialogues": dialogues(page), "etat": stockage(page)})
        page.context.close()

        # 8. Ancienne version SANS section : rien ne s'ouvre et la clé ne change pas.
        page = ouvrir("&ancienne=1&changelog=vide")   # ⚠️ CHANGÉ (30/12/2026, C3-5) : CHANGELOG sans section injecté (le vrai fichier a maintenant sa section). / EN: section-less CHANGELOG injected.
        avant8 = stockage(page); page.wait_for_timeout(700); apres8 = stockage(page)
        ok("8. Ancienne version sans section → aucune fenêtre et clé strictement inchangée", dialogues(page) == 0 and avant8 == apres8 == {"nePlusAfficher": True, "versionVue": "0.12.0"}, {"avant": avant8, "apres": apres8, "dialogues": dialogues(page)})
        page.context.close()

        # 9. Utilisateur existant sans état + section : nouveautés, pas présentation.
        page = ouvrir("&utilisateur=1&changelog=1"); page.wait_for_selector("[data-nouveautes]")
        ok("9. Joueur déjà installé (clé Souhaits, sans état) + section → nouveautés, pas présentation", page.locator("[data-nouveautes]").count() == 1 and page.locator("[data-presentation]").count() == 0, {"nouveautes": page.locator("[data-nouveautes]").count(), "presentation": page.locator("[data-presentation]").count()})
        page.context.close()

        # 10. Session expirée : rien tant que FA-CNX-01 est là, décision au moment où elle part.
        page = ouvrir("&expiree=1&changelog=1")
        banniere = page.locator('[data-code-defaut="FA-CNX-01"]')
        banniere.wait_for()
        rien10 = dialogues(page) == 0
        banniere.get_by_role("button", name="Se reconnecter", exact=True).click()
        page.wait_for_selector("[data-presentation], [data-nouveautes]")
        decision10 = dialogues(page) == 1 and page.locator('[data-code-defaut="FA-CNX-01"]').count() == 0
        ok("10. FA-CNX-01 au lancement → rien ; disparition de la bannière → exactement une décision selon l'état et la section", rien10 and decision10, {"rienAuDépart": rien10, "decision": decision10, "dialogues": dialogues(page), "stockage": stockage(page)})
        page.context.close()

        # 11. Aide : Revoir la présentation, puis Nouveautés sans section et Voir tout le Changelog.
        page = ouvrir("&vue=1&changelog=vide")   # ⚠️ CHANGÉ (30/12/2026, C3-5) : CHANGELOG sans section injecté. / EN: section-less CHANGELOG injected.
        page.locator("[data-ouvrir-aide]").click(); page.wait_for_selector("[data-fenetre-aide]")
        page.locator('[data-rubrique="presentation"]').click(); page.wait_for_timeout(150)
        capture(page, "aide-revoir-presentation-1150")
        page.locator("[data-revoir-presentation]").click(); attendre_presentation(page, 1)
        revue11 = page.locator("[data-fenetre-aide]").count() == 0 and dialogues(page) == 1
        page.locator("[data-passer-presentation]").click(); page.wait_for_selector("[data-presentation]", state="detached")
        page.locator("[data-ouvrir-aide]").click(); page.wait_for_selector("[data-fenetre-aide]")
        page.locator('[data-rubrique="nouveautes"]').click(); page.wait_for_timeout(150)
        texte_aide11 = page.locator("[data-fenetre-aide]").inner_text()
        capture(page, "aide-nouveautes-sans-section-1150")
        page.locator("[data-voir-changelog]").click(); page.wait_for_selector("[data-changelog]")
        changelog11 = page.locator("[data-fenetre-aide]").count() == 0 and dialogues(page) == 1
        ok("11. Aide → Revoir la présentation (écran 1, aide fermée) ; Nouveautés sans section → phrase + Voir tout le Changelog", revue11 and "Les nouveautés de cette version seront écrites à sa sortie." in texte_aide11 and changelog11, {"revue": revue11, "changelog": changelog11, "texte": texte_aide11[:500]})
        page.context.close()

        # 12. À 380 px : écrans 1 et 6, nouveautés et pieds sans défilement horizontal.
        page = ouvrir("", 380, 1000); attendre_presentation(page, 1)
        capture(page, "presentation-ecran-1-380")
        geo1 = geometrie(page, "[data-pied-presentation]")
        geometries_380 = {}
        for numero in range(2, 7):
            page.locator("[data-suivant-presentation]").click()
            attendre_presentation(page, numero)
            page.wait_for_function("() => [...document.querySelectorAll('[data-visuel-presentation] img')].every(i => i.complete && i.naturalWidth > 0)")
            if numero in (2, 3, 4):
                geometries_380[numero] = geometrie_visuels(page)
            if numero == 3:
                capture(page, "presentation-ecran-3-380")
        capture(page, "presentation-ecran-6-380")
        geo6 = geometrie(page, "[data-pied-presentation]")
        page.context.close()
        page = ouvrir("&ancienne=1&changelog=1", 380, 1000); page.wait_for_selector("[data-nouveautes]")
        capture(page, "nouveautes-380")
        geoN = geometrie(page, "[data-pied-nouveautes]")
        ok("12. À 380 px : présentation écrans 1/6 et nouveautés sans défilement horizontal, pieds inclus", all(g["dialogue"] and g["pied"] for g in [geo1, geo6, geoN]), {"ecran1": geo1, "ecran6": geo6, "nouveautes": geoN})
        geometries_380_ok = all(g["presente"] and g["contenus"] for g in geometries_380.values()) and set(geometries_380) == {2, 3, 4}
        ok("12 bis. Écrans 2/3/4 à 380 px : tous les éléments du visuel restent entièrement contenus (tolérance 1 px)", geometries_380_ok, geometries_380)
        page.context.close()

        ok("13. Aucune erreur JavaScript ou console dans tous les scénarios", len(erreurs) == 0, erreurs[:8])
        nav.close()
except Exception:
    traceback.print_exc()
    res.append(False)

print(f"\n{sum(res)}/{len(res)} contrôles réussis")
sys.exit(0 if all(res) else 1)
