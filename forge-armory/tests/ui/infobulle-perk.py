# FR : ⚠️ AJOUT (19/12/2026, ergonomie lot C1, sous-lot C1-1) - TEST D'INTERFACE de l'INFOBULLE DE PERK (`src/components/InfobullePerk.tsx`, spec C1 §2.1, maquette validée « option 1 ») dans les deux fenêtres d'arme (spec §2.2 endroits 1 et 2 : fenêtre Détails et fenêtre de la Collection) et le retrait de la section Clarity (§2.3). Critères couverts : 1 (survol ≈ 300 ms, contenu : nom, « Bungie », description, « Version améliorée » avec seulement ce qui change ou « Même texte… », bloc Clarity + crédit à deux liens, aperçu de stats), 2 en partie (la souris passe du perk à la bulle sans la fermer ; le clic sur le lien Discord ouvre le lien ; après ce clic, la souris qui quitte la bulle la ferme — quel que soit le focus), 3 (Tab ouvre aussitôt, Échap ferme la bulle SEULE, un second Échap ferme la fenêtre), 4 (une seule bulle ouverte — preuve souris sur une puce VÉRIFIÉE non recouverte par elementFromPoint, et preuve clavier par Tab d'une puce à la suivante : une bulle ouverte peut légitimement recouvrir les puces du dessous, décision d'Ory du 19/12/2026 relecture PR #121), 5 (émulation tactile `has_touch` + `hover: none` : « i » de 24 × 24 px, toucher ouvre/ferme, toucher ailleurs ferme ; à la souris aucun « i »), 6 (aucun `title` sur les puces des deux fenêtres), 8 (section Clarity absente, ligne de crédit présente avec la fausse base Clarity de la page `?clarity`, absente sans), 10 (à 1 050 px et 1 400 px : bulle entière à l'écran, marge 8 px, et au-dessus de la fenêtre). ⚠️ CHANGÉ (19/12/2026, relecture PR #121, Converge tour n° 1) : chaque `hover()` est précédé d'un contrôle explicite « aucune bulle ouverte » (message `ok` nommant l'étape — en cas d'échec CI, le journal nomme l'étape au lieu de planter sur un hover intercepté) ; le critère 4 ne vise plus une puce potentiellement recouverte ; contrôle ajouté « bulle fermée après clic sur un lien Clarity ». ⚠️ CHANGÉ (19/12/2026, Converge tour n° 2) : deux contrôles « survol rapide » ajoutés (départ à 100 ms puis balayage de 3 puces de la même rangée en 80 ms chacune → aucune bulle ne doit s'ouvrir après le départ de la souris ; régression du tour n° 1 où programmerFermeture testait le mode avant d'annuler le minuteur d'ouverture — constatés rouges sur aab2d41 avant le correctif). Page montée : `tests/ui/entree-infobulle-perk.tsx` (vraie `PageForge` sur faux Manifest + fausse base Clarity au format réel). Depuis la racine : python3 tests/ui/infobulle-perk.py (le test construit lui-même la page).
# EN: ⚠️ ADDED - UI test of the PERK TOOLTIP in both weapon windows and the Clarity section removal. Criteria 1, 2 (partial), 3, 4, 5 (touch emulation), 6, 8, 10. ⚠️ CHANGED (PR #121 review): every hover() is preceded by an explicit "no bubble open" ok() control naming the step; criterion 4 never targets a possibly-covered chip; added control "bubble closed after clicking a Clarity link". ⚠️ CHANGED (Converge tour 2): two "quick hover" controls added (leave after 100 ms, then sweep across 3 same-row chips at 80 ms each → no bubble may open after the mouse has left; tour 1 regression where programmerFermeture tested the mode before cancelling the opening timer — proven red on aab2d41 before the fix).
# ⚠️ CHANGÉ (19/12/2026, lot C1, C1-3a) : parties G (Détails d'une ARMURE, endroit 8) et H (SIMULATION des mods, endroit 9 : bloc « autres », puce non bloquée → bulle, plus de `title` ; puce bloquée → `title` de raison gardé, pas de bulle) — pages `inventaire?casquechatoyant&plugliste` et `simulation-mods?raid=1` construites par le script. / EN: ⚠️ CHANGED - parts G (armor Details, place 8) and H (mod simulation, place 9) added.
# ⚠️ CHANGÉ (20/12/2026, lot C1, C1-3a, Converge tour n° 1 — décision d'Ory du 20/12/2026) : partie G — les puces FIXES des Détails d'une armure (archétype, amélioration) ont AUSSI la bulle : rendues en `<span data-fixe="1">` sous InfobullePerk (même aspect, sans `title`, focusable au Tab), survol et Tab ouvrent la bulle au contenu standard, clic sans effet ; les puces modifiables gardent leur bouton (clic = simuler). / EN: ⚠️ CHANGED - part G: FIXED chips of armor Details also have the bubble (Ory decision 2026-12-20): rendered as `<span data-fixe="1">` under InfobullePerk (same look, no `title`, Tab-focusable); hover and Tab open the standard bubble, click has no effect; modifiable chips keep their button (click = simulate).
# ⚠️ AJOUT (20/12/2026, lot C1, C1-3b) : parties I (ARTEFACT, endroits 10/11 : emplacement rempli → bulle sans title ; emplacement vide → title gardé, pas de bulle ; perk de grille non bloqué → bulle sans title ; perk bloqué → title effet+raison gardé, pas de bulle ; clic = basculer) et J (DOCTRINE, endroit 12 : carte d'option → bulle avec mention « 🎮 Équipé en jeu en ce moment » si équipée en jeu, sans title ; Tab → bulle ; clic = choix d'option). Bug préexistant documenté dans la partie J (premier clic avalé dans un bloc pas encore actif — décision Ory du 20/12/2026 : ne pas fixer dans C1-3b). / EN: ⚠️ ADDED - parts I (artifact, places 10/11) and J (Doctrine, place 12 with the "🎮 Equipped in game right now" mention). Pre-existing bug documented in part J (first click swallowed in a not-yet-active block — Ory decision 2026-12-20: not fixed in C1-3b).
# ⚠️ CHANGÉ (20/12/2026, lot C1, C1-4, BUG-premier-clic-doctrine) : ajout du contrôle J0 sur page fraîche — constaté rouge sur 4fe63da (105/106, seul le critère 18 bis échoue), vert après le correctif (106/106) ; le contournement « activer le bloc d'abord » de la partie J est retiré. / EN: ⚠️ CHANGED - fresh-page J0 control, proven red on 4fe63da then green after the fix; the old “activate the block first” workaround is removed.
import glob, json, os, subprocess, sys, traceback
from playwright.sync_api import sync_playwright

racine = os.getcwd()
for page in ("infobulle-perk", "inventaire", "simulation-mods", "artefact", "infobulle-doctrine"):   # ⚠️ AJOUT (19/12/2026, lot C1, C1-3a) : les parties G et H montent aussi les pages inventaire (Détails d'une armure, endroit 8) et simulation-mods (bloc « autres », endroit 9) ; ⚠️ AJOUT (20/12/2026, C1-3b) : + artefact (endroits 10/11) et infobulle-doctrine (endroit 12)
    if subprocess.run(["node", "tests/ui/build.mjs", page], capture_output=True).returncode != 0:
        print("❌ construction de la page impossible :", page); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/ms-playwright/chromium-*/chrome-linux/chrome")))), None)
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:600]) if (detail and not cond) else "")
URL = "file://" + racine + "/tests/ui/_sortie/infobulle-perk.html"
SORTIE = "/tmp/captures-c1-1"
os.makedirs(SORTIE, exist_ok=True)
CAPTURES_MOLETTE = os.environ.get("CAPTURES_MOLETTE")
if CAPTURES_MOLETTE:
    os.makedirs(CAPTURES_MOLETTE, exist_ok=True)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    erreurs = []

    def nouvelle_page(ctx, params="?clarity", largeur=1280, hauteur=1400):
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: erreurs.append(str(e)))
        pg.set_viewport_size({"width": largeur, "height": hauteur})
        pg.goto(URL + params)
        pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(400)
        return pg

    def ouvrir_details(pg):
        pg.get_by_role("tab", name="Inventaire").click(); pg.wait_for_timeout(400)
        pg.locator('[data-arme-possedee="w1"]').first.click()
        pg.wait_for_selector("[data-fenetre-details]"); pg.wait_for_timeout(300)
        # ⚠️ AJOUT (19/12/2026, relecture PR #121) : éloigner la souris garée — sinon, selon la mise en page (polices CI), elle repose sur une puce de la fenêtre ouverte et le re-ciblage du survol (ouverture, défilement) ouvre une bulle involontaire.
        pg.mouse.move(5, 5); pg.wait_for_timeout(300)

    def ouvrir_details_compact(pg):
        # ⚠️ AJOUT (01/01/2027, nettoyage, N4b-4a) : la fenêtre s'ouvre depuis le vrai « Trouver un objet » (ExplorateurCompact) : Où = Inventaire, Quoi = Armures, texte tapé dans le champ, clic sur le bouton de la ligne « Casque chatoyant ».
        pg.locator('[data-groupe-compact=ou] [data-sous-menu=inventaire]').click()
        pg.locator('[data-groupe-compact=quoi] [data-sous-menu=armures]').click()
        pg.locator("[data-explorateur-compact] input[type=text]").fill("Casque chatoyant")
        pg.wait_for_selector("[data-compact-ligne]")
        pg.locator("[data-compact-ligne]").filter(has_text="Casque chatoyant").first.locator("button").first.click()
        pg.wait_for_selector("[data-fenetre-details]"); pg.wait_for_timeout(400)

    def aucune_bulle(pg, contexte):
        # FR : ⚠️ AJOUT (19/12/2026, relecture PR #121) - contrôle EXPLICITE avant chaque hover() : si une bulle est encore ouverte, le `ok` échoue en nommant l'étape (le journal CI dira où), au lieu de planter sur un hover intercepté par la bulle. / EN: explicit control before every hover(): if a bubble is still open, the ok() fails naming the step (CI log says where) instead of crashing on an intercepted hover.
        n = pg.locator("[data-infobulle-perk]").count()
        ok(f"aucune bulle ouverte avant : {contexte}", n == 0, f"{n} bulle(s) encore ouverte(s)")
        return n == 0

    def survoler(pg, hash_):
        pg.mouse.move(5, 5); pg.wait_for_timeout(300)   # laisser la bulle précédente se fermer (150 ms)
        if not aucune_bulle(pg, f"le survol de la puce {hash_} (Détails)"):
            pg.keyboard.press("Escape"); pg.wait_for_timeout(200)   # récupération : Échap ferme la bulle seule, pour que la suite tourne et que le journal CI montre le ❌ ci-dessus
        pg.locator(f"[data-fenetre-details] [data-perk='{hash_}']").hover()
        pg.wait_for_timeout(500)   # ouverture au survol : 300 ms
        return pg.locator("[data-infobulle-perk]")

    ctx = b.new_context(viewport={"width": 1280, "height": 1400})
    # FR : réseau factice pour les liens Clarity : le popup s'ouvre sur la VRAIE url, sans dépendre du réseau (CI ou local). / EN: fake network for Clarity links: the popup opens on the REAL url, network-independent.
    ctx.route("**/d2clarity.com/**", lambda r: r.fulfill(status=200, content_type="text/html", body="<html>ok</html>"))

    # ---------- A. SOURIS, fenêtre Détails (critères 1, 2 partiel, 4, 6) ----------
    pg = nouvelle_page(ctx)
    ouvrir_details(pg)
    puce = pg.locator("[data-fenetre-details] [data-perk='6901']")
    aucune_bulle(pg, "le premier survol de la puce 6901 (Détails, partie A)")
    puce.hover(); pg.wait_for_timeout(150)
    ok("CRITÈRE 1 (délai) : au survol, la bulle ne s'ouvre PAS avant ~300 ms (pas de clignotement en traversant une rangée)", pg.locator("[data-infobulle-perk]").count() == 0)
    pg.wait_for_timeout(400)
    bulle = pg.locator("[data-infobulle-perk]")
    ok("CRITÈRE 1 : la bulle s'ouvre au survol (~300 ms) avec role=" + "tooltip" + " et un id", bulle.count() == 1 and bulle.get_attribute("role") == "tooltip" and bool(bulle.get_attribute("id")))
    ok("CRITÈRE 1 (accessibilité) : la puce porte aria-describedby vers la bulle QUAND elle est ouverte", puce.get_attribute("aria-describedby") == bulle.get_attribute("id"))
    box_puce, box_bulle = puce.bounding_box(), bulle.bounding_box()
    ok("CRITÈRE 1/10 (position) : la bulle s'ouvre SOUS la puce, alignée sur son bord gauche", box_bulle["y"] >= box_puce["y"] + box_puce["height"] - 2 and abs(box_bulle["x"] - box_puce["x"]) <= 2, [box_puce, box_bulle])
    texte = bulle.inner_text().lower()
    ok("CRITÈRE 1 (contenu) : nom en gras, étiquette « Bungie » puis la description du jeu", "canon x" in texte and "bungie" in texte and "un canon x." in texte, bulle.inner_text()[:200])
    ok("CRITÈRE 1 (version améliorée) : « Version améliorée » ne montre que ce qui change", "version améliorée" in texte and "un canon x, version améliorée." in texte, bulle.inner_text()[:300])
    ok("CRITÈRE 1 (Clarity) : bloc « Clarity · recherche communautaire, en anglais », lignes PvE/liens comme aujourd'hui, « Version améliorée — Clarity" + "" + "», crédit avec les DEUX liens et la version", "clarity · recherche communautaire, en anglais" in texte and "pve" in texte and "version améliorée — clarity" in texte and "enhanced: grants 15 range." in texte and "données : clarity" in texte and "version 999" in texte and bulle.locator("a[href='https://d2clarity.com']").count() >= 1 and bulle.locator("a[href='https://d2clarity.com/discord']").count() >= 1, bulle.inner_text()[:400])
    pg.screenshot(path=f"{SORTIE}/capture-souris-details.png")

    # critère 2 (partie) : la souris passe du perk À la bulle sans la fermer, et le lien Discord s'ouvre
    box_b = bulle.bounding_box()
    pg.mouse.move(box_b["x"] + box_b["width"] / 2, box_b["y"] + box_b["height"] / 2); pg.wait_for_timeout(400)
    ok("CRITÈRE 2 (partie) : la souris passe du perk à la bulle SANS la fermer (on peut y cliquer les liens)", pg.locator("[data-infobulle-perk]").count() == 1)
    with pg.expect_popup() as info_popup:
        bulle.locator("a[href='https://d2clarity.com/discord']").click()
    popup = info_popup.value
    popup.wait_for_timeout(600)
    ok("CRITÈRE 2 (partie) : un clic sur « signaler une erreur sur leur Discord » ouvre le lien", "d2clarity.com/discord" in popup.url, popup.url)
    popup.close()
    # ⚠️ AJOUT (19/12/2026, relecture PR #121, Converge tour n° 1) : cas (b) — après un clic sur un lien Clarity, le lien garde le focus DANS la bulle ; la bulle ouverte À LA SOURIS doit quand même se fermer quand la souris s'en va (150 ms), QUEL QUE SOIT le focus (bug de la PR #121 : bulle coincée ouverte si le navigateur tient le lien pour :focus-visible, puis hover suivant intercepté en CI).
    pg.mouse.move(5, 5); pg.wait_for_timeout(400)
    ok("CRITÈRE 2 (partie, cas du lien cliqué) : après le clic sur le lien Discord et la fermeture du popup, la souris quitte la bulle → elle est FERMÉE (quel que soit le focus)", pg.locator("[data-infobulle-perk]").count() == 0, pg.locator("[data-infobulle-perk]").count())
    # même cas avec la modalité clavier qui rend le lien :focus-visible (mécanisme reproduit localement puis corrigé — mode d'ouverture mémorisé dans InfobullePerk)
    bulle = survoler(pg, 6901)
    with pg.expect_popup() as info_popup2:
        bulle.locator("a[href='https://d2clarity.com/discord']").click()
    popup2 = info_popup2.value; popup2.wait_for_timeout(400); popup2.close()
    pg.keyboard.press("Shift")   # modalité clavier : le lien focusé devient :focus-visible
    pg.mouse.move(5, 5); pg.wait_for_timeout(400)
    ok("CRITÈRE 2 (partie, cas du lien cliqué + focus :focus-visible) : même si le lien cliqué garde le focus :focus-visible, la bulle ouverte à la souris se ferme quand la souris s'en va", pg.locator("[data-infobulle-perk]").count() == 0, pg.locator("[data-infobulle-perk]").count())

    bulle = survoler(pg, 6907)
    texte_am = bulle.locator("[data-infobulle-amelioree]").inner_text().lower()
    ok("CRITÈRE 1 (ce qui change) : pour un perk à plusieurs phrases, « Version améliorée » ne montre QUE la phrase ajoutée", "troisième phrase ajoutée." in texte_am and "première phrase." not in texte_am, texte_am[:200])
    ok("CRITÈRE 1 (aperçu de stats) : l'aperçu « Si choisi : Portée +10 » est dans la bulle (puces sélectionnables de Détails)", "si choisi : portée +10" in bulle.inner_text().lower(), bulle.inner_text()[:300])
    bulle = survoler(pg, 6905)
    ok("CRITÈRE 1 (« Même texte… ») : descriptions identiques + Clarity connue → « Même texte que la version de base dans le jeu ; les chiffres sont dans Clarity ci-dessous. »", "même texte que la version de base dans le jeu ; les chiffres sont dans clarity ci-dessous." in bulle.inner_text().lower() and bulle.locator("[data-infobulle-clarity]").count() == 1, bulle.inner_text()[:300])
    bulle = survoler(pg, 6909)
    ok("CRITÈRE 1 (« Même texte… » seul) : descriptions identiques SANS Clarity → « Même texte que la version de base dans le jeu. » (sans la proposition Clarity) et pas de bloc Clarity", "même texte que la version de base dans le jeu." in bulle.inner_text().lower() and "ci-dessous" not in bulle.inner_text().lower() and bulle.locator("[data-infobulle-clarity]").count() == 0, bulle.inner_text()[:300])
    bulle = survoler(pg, 6903)
    ok("CRITÈRE 1 (règle unique Clarity) : perk inconnu de la base → PAS de bloc Clarity (jamais d'encart vide)", bulle.count() == 1 and bulle.locator("[data-infobulle-clarity]").count() == 0, bulle.inner_text()[:200])

    # critère 4 : une seule bulle ouverte dans toute l'appli. ⚠️ CHANGÉ (19/12/2026, relecture PR #121, décision d'Ory) : une bulle ouverte peut légitimement RECOUVRIR les puces du dessous (bulle « attrapable ») — on ne vise donc JAMAIS une puce potentiellement recouverte : la cible est la puce d'armature 6001, en Colonne 1 AU-DESSUS de la colonne des canons (une bulle ouverte sous 6901 ne peut pas la recouvrir), et on le VÉRIFIE par elementFromPoint avant de survoler.
    bulle = survoler(pg, 6901)
    ok("CRITÈRE 4 (mise en place) : la bulle de Canon X est ouverte", bulle.count() == 1)
    armature = pg.locator("[data-fenetre-details] [data-perk='6001']")
    box_a = armature.bounding_box()
    non_recouverte = pg.evaluate("(b) => { const el = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); const c = document.querySelector('[data-fenetre-details] [data-perk=\\'6001\\']'); return !!el && !!c && (el === c || c.contains(el) || el.contains(c)); }", box_a)
    ok("CRITÈRE 4 (précondition, elementFromPoint) : la puce visée (armature 6001, colonne AU-DESSUS) n'est PAS recouverte par la bulle ouverte", non_recouverte, box_a)
    armature.hover(); pg.wait_for_timeout(500)
    bulles = pg.locator("[data-infobulle-perk]")
    ok("CRITÈRE 4 (souris) : une SEULE bulle ouverte à la fois (survoler une autre puce non recouverte ferme la précédente)", bulles.count() == 1 and "armature adaptative" in bulles.inner_text().lower(), bulles.all_inner_texts())
    pg.mouse.move(5, 5); pg.wait_for_timeout(300)

    # ⚠️ AJOUT (19/12/2026, relecture PR #121, Converge tour n° 2) : survol RAPIDE — une bulle ne doit JAMAIS s'ouvrir après que la souris est déjà partie (spec §2.1 : « pas de clignotement en traversant une rangée »). Régression du tour n° 1 : programmerFermeture testait le mode AVANT d'annuler le minuteur d'ouverture (refMode valant null tant que la bulle n'est pas ouverte) → la bulle s'ouvrait 300 ms après l'entrée alors que la souris avait quitté le perk, et restait coincée ouverte (aucun mouseleave ne viendrait la refermer). Constatés ROUGES sur aab2d41 avant le correctif.
    box_rapide = pg.locator("[data-fenetre-details] [data-perk='6911']").bounding_box()
    pg.mouse.move(box_rapide["x"] + box_rapide["width"] / 2, box_rapide["y"] + box_rapide["height"] / 2)
    pg.wait_for_timeout(100)   # moins de 300 ms : la bulle ne doit PAS s'ouvrir
    pg.mouse.move(5, 5)       # point neutre, loin de toute puce
    pg.wait_for_timeout(500)
    ok("CRITÈRE 1 (survol rapide) : souris partie après 100 ms (< 300 ms) vers un point neutre → AUCUNE bulle ne s'ouvre après le départ (minuteur d'ouverture annulé)", pg.locator("[data-infobulle-perk]").count() == 0, pg.locator("[data-infobulle-perk]").count())
    if pg.locator("[data-infobulle-perk]").count() != 0:
        pg.keyboard.press("Escape"); pg.wait_for_timeout(200)   # récupération : Échap ferme la bulle seule, pour que la suite tourne et que le journal montre le ❌ ci-dessus
    # variante « balayage » : 3 puces voisines de la MÊME rangée (6901 → 6903 → 6905), 80 ms sur chacune, fin sur un point neutre
    for h in ("6901", "6903", "6905"):
        bx = pg.locator(f"[data-fenetre-details] [data-perk='{h}']").bounding_box()
        pg.mouse.move(bx["x"] + bx["width"] / 2, bx["y"] + bx["height"] / 2)
        pg.wait_for_timeout(80)
    pg.mouse.move(5, 5)
    pg.wait_for_timeout(500)
    ok("CRITÈRE 1 (balayage) : 3 puces voisines de la même rangée traversées en 80 ms chacune, fin sur un point neutre → AUCUNE bulle ouverte", pg.locator("[data-infobulle-perk]").count() == 0, pg.locator("[data-infobulle-perk]").count())
    if pg.locator("[data-infobulle-perk]").count() != 0:
        pg.keyboard.press("Escape"); pg.wait_for_timeout(200)

    ok("CRITÈRE 6 (Détails) : AUCUNE puce de perk n'a d'attribut `title` (plus de double bulle navigateur)", pg.evaluate("[...document.querySelectorAll('[data-fenetre-details] [data-perk]')].every(e => !e.hasAttribute('title'))") and pg.locator("[data-fenetre-details] [data-perk]").count() > 0)
    ok("CRITÈRE 6 (Détails) : une puce qui n'est pas un bouton (armature) reçoit tabIndex=0 pour être atteinte au Tab", pg.evaluate("(() => { const s = document.querySelector('[data-fenetre-details] span[data-perk]'); return !!s && s.tabIndex === 0; })()"))
    pg.close()

    # ---------- B. CLAVIER (critère 3) ----------
    pg = nouvelle_page(ctx)
    ouvrir_details(pg)
    def tab_jusqua_puce(hash_, max_coups=90):
        for _ in range(max_coups):
            pg.keyboard.press("Tab"); pg.wait_for_timeout(25)
            if pg.evaluate("document.activeElement?.dataset?.perk ?? null") == str(hash_):
                return True
        return False
    ok("CRITÈRE 3 : Tab atteint une puce de perk (bouton sélectionnable)", tab_jusqua_puce(6901))
    pg.wait_for_timeout(150)
    bulle = pg.locator("[data-infobulle-perk]")
    ok("CRITÈRE 3 : le focus clavier ouvre la bulle AUSSOITÔT (pas d'attente de 300 ms)", bulle.count() == 1)
    ok("CRITÈRE 3 (accessibilité) : aria-describedby porté par la puce focusée", pg.evaluate("document.activeElement?.getAttribute('aria-describedby')") == bulle.get_attribute("id"))
    # ⚠️ AJOUT (19/12/2026, relecture PR #121) : preuve CLAVIER du critère 4 — Tab d'une puce à la suivante : la bulle suit le focus, UNE SEULE ouverte (preuve indépendante de la mise en page, une bulle ouverte pouvant recouvrir les puces du dessous — décision d'Ory du 19/12/2026).
    pg.keyboard.press("Tab"); pg.wait_for_timeout(250)
    bulle = pg.locator("[data-infobulle-perk]")
    puce_focus = pg.evaluate("document.activeElement?.dataset?.perk ?? null")
    ok("CRITÈRE 4 (clavier) : Tab passe à la puce suivante (Canon Y) et UNE SEULE bulle est ouverte, sur la nouvelle puce", puce_focus == "6903" and bulle.count() == 1 and "canon y" in bulle.inner_text().lower(), [puce_focus, bulle.count()])
    pg.screenshot(path=f"{SORTIE}/capture-clavier.png")
    pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
    ok("CRITÈRE 3 : Échap ferme la bulle SEULE — la fenêtre Détails reste ouverte (la bulle intercepte la touche avant useDialogueClavier)", pg.locator("[data-infobulle-perk]").count() == 0 and pg.locator("[data-fenetre-details]").count() == 1)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
    ok("CRITÈRE 3 : un second Échap ferme la fenêtre Détails (comme aujourd'hui)", pg.locator("[data-fenetre-details]").count() == 0)
    pg.close()

    pg = nouvelle_page(ctx)
    ouvrir_details(pg)
    pg.locator("[data-fenetre-details] [data-perk='6901']").hover()
    pg.wait_for_timeout(500)
    ok("C1-8 (précondition) : la bulle est ouverte avant la fermeture de la fenêtre", pg.locator("[data-infobulle-perk]").count() == 1)
    pg.locator("[data-fenetre-details]").get_by_role("button", name="Fermer", exact=True).evaluate("e => e.click()")
    pg.wait_for_timeout(500)
    ok("C1-8 : fenêtre fermée pendant l'ouverture → bulle libérée et déclencheur déconnecté", pg.locator("[data-fenetre-details]").count() == 0 and pg.locator("[data-infobulle-perk]").count() == 0)
    pg.wait_for_timeout(400)
    ok("C1-8 : minuteurs annulés après la disparition du déclencheur, aucune réouverture tardive", pg.locator("[data-infobulle-perk]").count() == 0)
    pg.close()

    # ---------- C. TACTILE (critère 5) ----------
    ctx_touch = b.new_context(has_touch=True, viewport={"width": 1280, "height": 1400})
    pg = nouvelle_page(ctx_touch)
    ok("CRITÈRE 5 (émulation) : le contexte tactile fait correspondre `@media (hover: none)`", pg.evaluate("matchMedia('(hover: none)').matches") is True)
    ouvrir_details(pg)
    i_visibles = pg.locator("[data-fenetre-details] [data-infobulle-i]:visible")
    ok("CRITÈRE 5 : un « i » est visible sur chaque puce concernée en écran tactile", i_visibles.count() > 0 and i_visibles.count() == pg.locator("[data-fenetre-details] [data-perk]").count(), [i_visibles.count(), pg.locator("[data-fenetre-details] [data-perk]").count()])
    box_i = i_visibles.first.bounding_box()
    ok("CRITÈRE 5 : le « i » fait 24 × 24 px (cible du doigt)", box_i and round(box_i["width"]) == 24 and round(box_i["height"]) == 24, box_i)
    cadre = pg.locator("[data-infobulle-declencheur]").filter(has=pg.locator("[data-perk='6901']"))
    bouton_i = cadre.locator("[data-infobulle-i]")
    bouton_i.tap(); pg.wait_for_timeout(300)
    ok("CRITÈRE 5 : toucher le « i » ouvre la bulle", pg.locator("[data-infobulle-perk]").count() == 1)
    pg.screenshot(path=f"{SORTIE}/capture-tactile.png")
    box_dlg = pg.locator("[data-fenetre-details] [role=dialog]").bounding_box()
    pg.touchscreen.tap(box_dlg["x"] + 40, box_dlg["y"] + 24); pg.wait_for_timeout(300)
    ok("CRITÈRE 5 : toucher ailleurs ferme la bulle (et la fenêtre reste ouverte)", pg.locator("[data-infobulle-perk]").count() == 0 and pg.locator("[data-fenetre-details]").count() == 1)
    bouton_i.tap(); pg.wait_for_timeout(300)
    ok("CRITÈRE 5 : toucher le « i » à nouveau rouvre la bulle (bascule)", pg.locator("[data-infobulle-perk]").count() == 1)
    bouton_i.tap(); pg.wait_for_timeout(300)
    ok("CRITÈRE 5 : toucher le « i » referme la bulle (bascule)", pg.locator("[data-infobulle-perk]").count() == 0)
    pg.close(); ctx_touch.close()

    pg = nouvelle_page(ctx)
    ouvrir_details(pg)
    ok("CRITÈRE 5 (souris, C1-8) : à la souris, AUCUN « i » dans le DOM (le survol suffit)", pg.locator("[data-infobulle-i]").count() == 0)
    pg.close()

    # ---------- D. fenêtre de la COLLECTION (critères 6 et 8) ----------
    pg = nouvelle_page(ctx)
    pg.get_by_label("Rechercher une arme", exact=True).fill("paliers"); pg.wait_for_timeout(150)
    pg.locator('[data-arme="5010"]').click(); pg.wait_for_timeout(300)
    pg.mouse.move(5, 5); pg.wait_for_timeout(300)   # souris garée éloignée (même raison que dans ouvrir_details)
    ok("CRITÈRE 6 (Collection) : AUCUNE puce de la fenêtre de la Collection n'a d'attribut `title`", pg.evaluate("(() => { const d = document.querySelector('[role=dialog]'); return !!d && d.querySelectorAll('[data-perk]').length > 0 && [...d.querySelectorAll('[data-perk]')].every(e => !e.hasAttribute('title')); })()"))
    ok("CRITÈRE 8 (Collection) : la section « Community Research — Clarity » n'existe PLUS", pg.locator("[data-section-clarity]").count() == 0)
    credit = pg.locator("[role=dialog] [data-ligne-credit-clarity]")
    ok("CRITÈRE 8 (Collection) : la ligne de crédit est là (Clarity connaît des perks de l'arme), texte mot pour mot + les deux liens", credit.count() == 1 and "Les textes « Clarity » des infobulles viennent de la recherche communautaire Clarity, en anglais, affichés tels quels —" in credit.inner_text() and credit.locator("a[href='https://d2clarity.com']").count() == 1 and credit.locator("a[href='https://d2clarity.com/discord']").count() == 1, credit.inner_text()[:300] if credit.count() else "absente")
    aucune_bulle(pg, "le survol de la puce 6901 (fenêtre de la Collection)")
    pg.locator("[role=dialog] [data-perk='6901']").hover(); pg.wait_for_timeout(500)
    ok("CRITÈRE 1 (Collection) : le survol d'une puce de la Collection ouvre la même bulle (contenu standard perk)", pg.locator("[data-infobulle-perk]").count() == 1 and "un canon x." in pg.locator("[data-infobulle-perk]").inner_text().lower())
    pg.close()

    # ---------- E. SANS base Clarity (critère 8, cas limite) ----------
    pg = nouvelle_page(ctx, params="")
    ouvrir_details(pg)
    ok("CRITÈRE 8 (Détails, sans Clarity) : pas de section Clarity, pas de ligne de crédit", pg.locator("[data-section-clarity]").count() == 0 and pg.locator("[data-ligne-credit-clarity]").count() == 0)
    bulle = survoler(pg, 6901)
    ok("CRITÈRE 8 (sans Clarity) : la bulle s'ouvre quand même, SANS bloc Clarity ni crédit", bulle.count() == 1 and bulle.locator("[data-infobulle-clarity]").count() == 0 and "un canon x." in bulle.inner_text().lower(), bulle.inner_text()[:200])
    pg.close()
    pg = nouvelle_page(ctx, params="?clarity")
    ouvrir_details(pg)
    ok("CRITÈRE 8 (Détails, avec la fausse base) : section absente, ligne de crédit PRÉSENTE avec le texte exact et les deux liens", pg.locator("[data-section-clarity]").count() == 0 and pg.locator("[data-fenetre-details] [data-ligne-credit-clarity]").count() == 1 and "affichés tels quels —" in pg.locator("[data-fenetre-details] [data-ligne-credit-clarity]").inner_text())
    pg.close()

    # ---------- F. POSITION (critère 10) : 1 050 px et 1 400 px ----------
    for largeur, hauteur in ((1050, 800), (1400, 900)):
        pg = nouvelle_page(ctx, largeur=largeur, hauteur=hauteur)
        ouvrir_details(pg)
        pg.evaluate("(() => { const d = document.querySelector('[data-fenetre-details] [role=dialog]'); d.scrollTop = d.scrollHeight; })()")
        pg.wait_for_timeout(200)
        derniere = pg.locator("[data-fenetre-details] [data-perk]").last
        aucune_bulle(pg, f"le survol de la dernière puce (position, {largeur} px)")
        derniere.hover(); pg.wait_for_timeout(500)
        bulle = pg.locator("[data-infobulle-perk]")
        box = bulle.bounding_box() if bulle.count() else None
        ok(f"CRITÈRE 10 ({largeur} px) : la bulle d'une puce en bas de fenêtre reste ENTIÈRE à l'écran (marge 8 px)", box and box["x"] >= 7 and box["y"] >= 7 and box["x"] + box["width"] <= largeur - 7 and box["y"] + box["height"] <= hauteur - 7, box)
        ok(f"CRITÈRE 10 ({largeur} px) : la bulle passe AU-DESSUS de la fenêtre (z-index 1200 > 1000, elementFromPoint la touche)", pg.evaluate("(() => { const b = document.querySelector('[data-infobulle-perk]'); if (!b) return false; const r = b.getBoundingClientRect(); const el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return getComputedStyle(b).zIndex === '1200' && !!el && b.contains(el); })()"))
        pg.close()

    # ---------- G. DÉTAILS D'UNE ARMURE — puces data-plug (endroit 8, critères 6 et 7) ----------
    # ⚠️ AJOUT (19/12/2026, lot C1, C1-3a) : page `inventaire?casquechatoyant&plugliste` — le casque porte une colonne de plugs LISTÉE et MODIFIABLE (variante de fixture locale à la page, Analyze C1-3 constat 1 : aucune fixture existante ne produit de puce active) → puces ACTIVES 9501/9502 ; les plugs fixes 9001/9002 sont DÉSACTIVÉS (exception §2.1).
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: erreurs.append(str(e)))
    pg.set_viewport_size({"width": 1280, "height": 1400})
    pg.goto("file://" + racine + "/tests/ui/_sortie/inventaire.html?casquechatoyant&plugliste")
    pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(300)
    ouvrir_details_compact(pg)   # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-4a) : fenêtre ouverte depuis ExplorateurCompact
    pg.mouse.move(5, 5); pg.wait_for_timeout(300)   # souris garée éloignée (même raison que dans ouvrir_details)
    ok("ENDROIT 8 (mise en place) : la fenêtre Détails de l'armure liste des puces MODIFIABLES (9501/9502, boutons) et des puces FIXES (9001/9002, span data-fixe=\"1\" — décision d'Ory du 20/12/2026, Converge tour n° 1)", pg.locator("[data-fenetre-details] button[data-plug='9501']").count() == 1 and pg.locator("[data-fenetre-details] button[data-plug='9502']").count() == 1 and pg.locator("[data-fenetre-details] span[data-plug='9001'][data-fixe='1']").count() == 1 and pg.locator("[data-fenetre-details] span[data-plug='9002'][data-fixe='1']").count() == 1)
    ok("CRITÈRE 6 (endroit 8) : AUCUNE puce — modifiable OU fixe — n'a d'attribut `title`", pg.locator("[data-fenetre-details] [data-plug]").count() >= 4 and pg.evaluate("[...document.querySelectorAll('[data-fenetre-details] [data-plug]')].every(e => !e.hasAttribute('title'))"))
    aucune_bulle(pg, "le survol de la puce 9501 (Détails armure, endroit 8)")
    pg.locator("[data-fenetre-details] [data-plug='9501']").hover(); pg.wait_for_timeout(500)
    bulle = pg.locator("[data-infobulle-perk]")
    ok("ENDROIT 8 : le survol d'une puce modifiable ouvre la bulle avec le contenu standard (nom, « Bungie », description)", bulle.count() == 1 and "perk listé a" in bulle.inner_text().lower() and "bungie" in bulle.inner_text().lower() and "effet du perk listé a." in bulle.inner_text().lower(), bulle.inner_text()[:200] if bulle.count() else "absente")
    ok("ENDROIT 8 (accessibilité) : la puce modifiable porte aria-describedby vers la bulle QUAND elle est ouverte", bulle.count() == 1 and pg.locator("[data-fenetre-details] [data-plug='9501']").get_attribute("aria-describedby") == bulle.get_attribute("id"))
    pg.screenshot(path=f"{SORTIE}/capture-c1-3a-details-armure.png")
    pg.mouse.move(5, 5); pg.wait_for_timeout(400)
    # ⚠️ CHANGÉ (20/12/2026, Converge tour n° 1, décision d'Ory du 20/12/2026) : les puces FIXES ont AUSSI la bulle (avant : bouton disabled + title, inaccessible au clavier et au doigt) — rendues en span data-fixe="1" sous InfobullePerk, même aspect, sans title.
    aucune_bulle(pg, "le survol de la puce fixe 9001 (Détails armure)")
    pg.locator("[data-fenetre-details] [data-plug='9001']").hover(); pg.wait_for_timeout(500)
    bulle = pg.locator("[data-infobulle-perk]")
    ok("ENDROIT 8 (puce FIXE, décision d'Ory du 20/12/2026) : le survol d'une puce fixe ouvre la bulle avec le contenu standard (nom, « Bungie », description)", bulle.count() == 1 and "spécialiste" in bulle.inner_text().lower() and "bungie" in bulle.inner_text().lower() and "effet de l'archétype spécialiste." in bulle.inner_text().lower(), bulle.inner_text()[:200] if bulle.count() else "absente")
    ok("ENDROIT 8 (puce fixe, accessibilité) : la puce fixe porte aria-describedby vers la bulle QUAND elle est ouverte", bulle.count() == 1 and pg.locator("[data-fenetre-details] [data-plug='9001']").get_attribute("aria-describedby") == bulle.get_attribute("id"))
    pg.screenshot(path=f"{SORTIE}/capture-c1-3a-details-armure-fixe.png")
    pg.mouse.move(5, 5); pg.wait_for_timeout(400)
    if pg.locator("[data-infobulle-perk]").count() != 0:
        pg.keyboard.press("Escape"); pg.wait_for_timeout(200)   # récupération : Échap ferme la bulle seule
    # Tab jusqu'à la puce fixe : focusable (tabIndex=0 posé par InfobullePerk), le focus ouvre la bulle aussitôt
    for _ in range(90):
        pg.keyboard.press("Tab"); pg.wait_for_timeout(25)
        if pg.evaluate("document.activeElement?.dataset?.plug ?? null") == "9001":
            break
    pg.wait_for_timeout(200)
    ok("ENDROIT 8 (puce fixe, clavier) : Tab atteint la puce fixe et le focus ouvre la bulle AUSSOITÔT", pg.evaluate("document.activeElement?.dataset?.plug ?? null") == "9001" and pg.locator("[data-infobulle-perk]").count() == 1)
    if pg.locator("[data-infobulle-perk]").count() != 0:
        pg.keyboard.press("Escape"); pg.wait_for_timeout(200)   # bulle ouverte au clavier : Échap la ferme SEULE — sans bulle, ne pas toucher Échap (fermerait la fenêtre)
    ok("ENDROIT 8 (puce fixe, clavier) : Échap ferme la bulle SEULE — la fenêtre Détails reste ouverte", pg.locator("[data-infobulle-perk]").count() == 0 and pg.locator("[data-fenetre-details]").count() == 1)
    # clic sur la puce fixe : sans effet (pas de simulation) — le clic la focus et ouvre la bulle (mode clavier), Échap la referme
    niveau_avant = pg.locator("[data-fenetre-details] [data-plug='9001']").get_attribute("data-niveau")
    pg.locator("[data-fenetre-details] [data-plug='9001']").click(); pg.wait_for_timeout(300)
    ok("CRITÈRE 7 (endroit 8, puce fixe) : le clic sur une puce fixe ne change RIEN (data-niveau inchangé, aucune simulation)", pg.locator("[data-fenetre-details] [data-plug='9001']").get_attribute("data-niveau") == niveau_avant and pg.locator("[data-fenetre-details] [data-nb-simulees]").get_attribute("data-nb-simulees") == "0", [niveau_avant, pg.locator("[data-fenetre-details] [data-plug='9001']").get_attribute("data-niveau")])
    pg.mouse.move(5, 5); pg.wait_for_timeout(450)   # souris loin de la puce : la bulle de survol (mode souris) se ferme 150 ms après le départ
    if pg.locator("[data-infobulle-perk]").count() != 0:
        pg.keyboard.press("Escape"); pg.wait_for_timeout(200)   # bulle encore ouverte (mode clavier) : Échap la ferme SEULE — sans bulle, ne pas toucher Échap (fermerait la fenêtre)
    aucune_bulle(pg, "le clic de la puce modifiable 9502 (Détails armure)")
    pg.locator("[data-fenetre-details] [data-plug='9502']").click(); pg.wait_for_timeout(300)
    ok("CRITÈRE 7 (endroit 8) : le clic sur une puce modifiable fait toujours ce qu'il faisait (simuler : la puce 9502 passe à data-niveau=\"simule\")", pg.locator("[data-fenetre-details] [data-plug='9502']").get_attribute("data-niveau") == "simule", pg.locator("[data-fenetre-details] [data-plug='9502']").get_attribute("data-niveau"))
    pg.mouse.move(5, 5); pg.wait_for_timeout(450)
    if pg.locator("[data-infobulle-perk]").count() != 0:
        pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
    pg.close()

    # ---------- H. SIMULATION DES MODS — puces « autres » (endroit 9, critères 6 et 7) ----------
    # ⚠️ AJOUT (19/12/2026, lot C1, C1-3a) : page `simulation-mods?raid=1` — le bloc « autres » liste une puce non bloquée (9801) et une puce bloquée (9802, raison d'énergie) ; les descriptions des mods de raid sont remplies par la page pour que la bulle ait un contenu « Bungie ».
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: erreurs.append(str(e)))
    pg.set_viewport_size({"width": 1280, "height": 1400})
    pg.goto("file://" + racine + "/tests/ui/_sortie/simulation-mods.html?raid=1")
    pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(300)
    if pg.locator("[data-simulation-ouverte]").count() == 0:
        pg.locator("[data-basculer-modifier]").click(); pg.wait_for_timeout(300)
    pg.mouse.move(5, 5); pg.wait_for_timeout(300)
    ok("ENDROIT 9 (mise en place) : le bloc « autres » liste une puce non bloquée (9801) et une puce bloquée (9802)", pg.locator("[data-bloc=autres] [data-plug='9801']:not([disabled])").count() == 1 and pg.locator("[data-bloc=autres] [data-plug='9802'][disabled]").count() == 1)
    ok("CRITÈRE 6 (endroit 9) : la puce non bloquée n'a PLUS d'attribut `title`", pg.locator("[data-bloc=autres] [data-plug='9801']").get_attribute("title") is None)
    ok("CRITÈRE 6 (endroit 9, exception §2.1) : la puce BLOQUÉE garde son `title` actuel (raison d'énergie)", pg.locator("[data-bloc=autres] [data-plug='9802']").get_attribute("title") == "Pas assez d'énergie : il reste 0", pg.locator("[data-bloc=autres] [data-plug='9802']").get_attribute("title"))
    aucune_bulle(pg, "le survol de la puce 9801 (simulation, endroit 9)")
    pg.locator("[data-bloc=autres] [data-plug='9801']").hover(); pg.wait_for_timeout(500)
    bulle = pg.locator("[data-infobulle-perk]")
    ok("ENDROIT 9 : le survol d'une puce non bloquée ouvre la bulle avec le contenu standard (nom, « Bungie », description)", bulle.count() == 1 and "mod de raid a" in bulle.inner_text().lower() and "bungie" in bulle.inner_text().lower() and "effet du mod de raid a." in bulle.inner_text().lower(), bulle.inner_text()[:200] if bulle.count() else "absente")
    pg.screenshot(path=f"{SORTIE}/capture-c1-3a-simulation.png")
    pg.mouse.move(5, 5); pg.wait_for_timeout(400)
    aucune_bulle(pg, "le survol de la puce bloquée 9802 (simulation)")
    pg.locator("[data-bloc=autres] [data-plug='9802']").hover(); pg.wait_for_timeout(500)
    ok("ENDROIT 9 (exception §2.1) : le survol d'une puce BLOQUÉE n'ouvre PAS de bulle (elle garde son `title`)", pg.locator("[data-infobulle-perk]").count() == 0, pg.locator("[data-infobulle-perk]").count())
    pg.close()

    pg = ctx.new_page()
    pg.on("pageerror", lambda e: erreurs.append(str(e)))
    pg.set_viewport_size({"width": 1280, "height": 1400})
    pg.goto("file://" + racine + "/tests/ui/_sortie/simulation-mods.html")
    pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(300)
    if pg.locator("[data-simulation-ouverte]").count() == 0:
        pg.locator("[data-basculer-modifier]").click(); pg.wait_for_timeout(300)
    pg.mouse.move(5, 5); pg.wait_for_timeout(300)
    ok("ENDROIT 9 (cumulables pleins) : les quatre puces sont disabled avec la raison « 3 emplacements pleins : retirez-en un »", pg.locator("[data-cumulable][disabled]").count() == 4 and pg.evaluate("[...document.querySelectorAll('[data-cumulable]')].every(b => b.title === '3 emplacements pleins : retirez-en un')"), pg.evaluate("[...document.querySelectorAll('[data-cumulable]')].map(b => ({ hash: b.dataset.cumulable, disabled: b.disabled, title: b.title }))"))
    aucune_bulle(pg, "le survol d'un cumulable lorsque les trois emplacements sont pleins")
    pg.locator("[data-cumulable='9201']").hover(); pg.wait_for_timeout(500)
    ok("ENDROIT 9 (cumulables pleins) : le survol d'une puce bloquée n'ouvre PAS de bulle", pg.locator("[data-infobulle-perk]").count() == 0, pg.locator("[data-infobulle-perk]").count())

    pg.locator("[data-cumulable-retirer='9203']").click(); pg.wait_for_timeout(300)
    pg.mouse.move(5, 5); pg.wait_for_timeout(300)
    ok("ENDROIT 9 (cumulable actif) : après retrait du Siphon, la puce 9203 est active, avec 2 énergies restantes, et n'a PLUS de `title`", pg.locator("[data-cumulable='9203']:not([disabled])").count() == 1 and pg.locator("[data-energie]").get_attribute("data-energie-restante") == "2" and pg.locator("[data-cumulable='9203']").get_attribute("title") is None, pg.locator("[data-cumulable='9203']").get_attribute("title"))
    aucune_bulle(pg, "le survol du cumulable actif 9203")
    pg.locator("[data-cumulable='9203']").hover(); pg.wait_for_timeout(500)
    bulle = pg.locator("[data-infobulle-perk]")
    ok("ENDROIT 9 (cumulable actif) : le survol ouvre la bulle avec le nom, « Bungie » et la description du mod", bulle.count() == 1 and "siphon harmonieux" in bulle.inner_text().lower() and "bungie" in bulle.inner_text().lower() and "effet du siphon harmonieux." in bulle.inner_text().lower(), bulle.inner_text()[:240] if bulle.count() else "absente")
    ok("ENDROIT 9 (cumulables, PC) : aucun « i » et aucune enveloppe `.fa-infobulle-declencheur` dans le DOM", pg.locator("[data-infobulle-i]").count() == 0 and pg.locator(".fa-infobulle-declencheur").count() == 0, {"i": pg.locator("[data-infobulle-i]").count(), "enveloppes": pg.locator(".fa-infobulle-declencheur").count()})

    pg.mouse.move(5, 5); pg.wait_for_timeout(450)
    aucune_bulle(pg, "le focus clavier du cumulable 9203")
    if pg.locator("[data-infobulle-perk]").count() != 0:
        pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
    pg.evaluate("document.activeElement?.blur()")
    for _ in range(80):
        pg.keyboard.press("Tab"); pg.wait_for_timeout(20)
        if pg.evaluate("document.activeElement?.dataset?.cumulable ?? null") == "9203":
            break
    ouverte_clavier = pg.evaluate("document.activeElement?.dataset?.cumulable ?? null") == "9203" and pg.locator("[data-infobulle-perk]").count() == 1
    pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
    ok("ENDROIT 9 (cumulable actif, clavier) : Tab atteint la puce et ouvre la bulle ; Échap la ferme sans fermer la simulation", ouverte_clavier and pg.locator("[data-infobulle-perk]").count() == 0 and pg.locator("[data-simulation-ouverte]").count() == 1, {"focus": pg.evaluate("document.activeElement?.dataset?.cumulable ?? null"), "bulle_ouverte_avant_echap": ouverte_clavier})

    ok("ENDROIT 9 (cumulable trop cher) : les puces 9201 et 9206 gardent disabled et la raison « Pas assez d'énergie : il reste 2 »", pg.locator("[data-cumulable='9201'][disabled]").count() == 1 and pg.locator("[data-cumulable='9206'][disabled]").count() == 1 and pg.locator("[data-cumulable='9201']").get_attribute("title") == "Pas assez d'énergie : il reste 2" and pg.locator("[data-cumulable='9206']").get_attribute("title") == "Pas assez d'énergie : il reste 2", pg.evaluate("[...document.querySelectorAll('[data-cumulable]')].map(b => ({ hash: b.dataset.cumulable, disabled: b.disabled, title: b.title }))"))
    aucune_bulle(pg, "le survol du cumulable trop cher 9201")
    pg.locator("[data-cumulable='9201']").hover(); pg.wait_for_timeout(500)
    ok("ENDROIT 9 (cumulable trop cher) : le survol d'une puce bloquée par l'énergie n'ouvre PAS de bulle", pg.locator("[data-infobulle-perk]").count() == 0, pg.locator("[data-infobulle-perk]").count())

    compteur_avant = pg.locator("[data-compteur]").inner_text()
    pg.locator("[data-cumulable='9203']").click(); pg.wait_for_timeout(300)
    compteur_apres = pg.locator("[data-compteur]").inner_text()
    ok("ENDROIT 9 (cumulable actif) : le clic ajoute toujours le mod et le compteur suit le même comportement (2 / 3 puis 3 / 3)", compteur_avant.startswith("2 / 3 emplacements cumulables") and compteur_apres.startswith("3 / 3 emplacements cumulables") and pg.locator("[data-cumulable='9203']").get_attribute("data-n") == "1", {"avant": compteur_avant, "apres": compteur_apres, "n": pg.locator("[data-cumulable='9203']").get_attribute("data-n")})
    pg.close()

    # ---------- I. ARTEFACT — emplacements et grille (endroits 10 et 11, critères 6 et 7) ----------
    # ⚠️ AJOUT (20/12/2026, lot C1, C1-3b) : page `artefact` (vraie SelecteurArtefact, 7 perks placés). Rappel Converge C1-3a / décision Ory : emplacement REMPLI → bulle (nom + description nettoyés, pas de hash Manifest → pas de Clarity), plus de title ; emplacement VIDE → title « Emplacement vide — accepte les perks jusqu'au Tier N » gardé, pas de bulle ; perk de grille NON BLOQUÉ → bulle, plus de title ; perk BLOQUÉ (raison) → title gardé (effet + raison), pas de bulle. ORDRE des contrôles : tant que les 7 emplacements sont remplis, tous les perks non sélectionnés sont bloqués — les contrôles « bloqué » passent donc AVANT tout clic qui libererait un emplacement.
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: erreurs.append(str(e)))
    pg.set_viewport_size({"width": 1280, "height": 1400})
    pg.goto("file://" + racine + "/tests/ui/_sortie/artefact.html")
    pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(400)
    pg.mouse.move(5, 5); pg.wait_for_timeout(300)
    ok("ENDROITS 10/11 (mise en place) : 7 emplacements remplis, perks de grille bloqués et non bloqués présents", pg.locator("[data-emplacement]").count() == 7 and pg.locator("[data-emplacement][title]").count() == 0 and pg.locator("[data-perk-grille][disabled]").count() > 0 and pg.locator("[data-perk-grille]:not([disabled])").count() > 0)
    ok("CRITÈRE 6 (endroit 10) : les emplacements REMPLIS n'ont plus de `title`", pg.evaluate("[...document.querySelectorAll('[data-emplacement]')].every(e => !e.hasAttribute('title'))"))
    aucune_bulle(pg, "le survol de l'emplacement 0 (artefact, endroit 10)")
    pg.locator("[data-emplacement='0']").hover(); pg.wait_for_timeout(500)
    bulle = pg.locator("[data-infobulle-perk]")
    ok("ENDROIT 10 : le survol d'un emplacement rempli ouvre la bulle au contenu standard (nom, « Bungie », description ; pas de bloc Clarity — pas de hash Manifest)", bulle.count() == 1 and "profiter de l'avantage" in bulle.inner_text().lower() and "bungie" in bulle.inner_text().lower() and "briser le bouclier" in bulle.inner_text().lower() and bulle.locator("[data-infobulle-clarity]").count() == 0, bulle.inner_text()[:200] if bulle.count() else "absente")
    ok("ENDROIT 10 (accessibilité) : l'emplacement rempli porte aria-describedby vers la bulle QUAND elle est ouverte", bulle.count() == 1 and pg.locator("[data-emplacement='0']").get_attribute("aria-describedby") == bulle.get_attribute("id"))
    pg.screenshot(path=f"{SORTIE}/capture-c1-3b-artefact-emplacement.png")
    pg.mouse.move(5, 5); pg.wait_for_timeout(450)
    if pg.locator("[data-infobulle-perk]").count() != 0:
        pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
    ok("CRITÈRE 6 (endroit 11) : les perks de grille NON BLOQUÉS n'ont plus de `title`", pg.evaluate("[...document.querySelectorAll('[data-perk-grille]:not([disabled])')].every(e => !e.hasAttribute('title'))"))
    actif = pg.locator("[data-perk-grille]:not([disabled])").first
    aucune_bulle(pg, "le survol d'un perk de grille non bloqué (artefact, endroit 11)")
    actif.hover(); pg.wait_for_timeout(500)
    bulle = pg.locator("[data-infobulle-perk]")
    ok("ENDROIT 11 : le survol d'un perk de grille non bloqué ouvre la bulle au contenu standard (nom, « Bungie », description ; pas de Clarity)", bulle.count() == 1 and "bungie" in bulle.inner_text().lower() and bulle.locator("[data-infobulle-clarity]").count() == 0, bulle.inner_text()[:200] if bulle.count() else "absente")
    pg.screenshot(path=f"{SORTIE}/capture-c1-3b-artefact-grille.png")
    pg.mouse.move(5, 5); pg.wait_for_timeout(450)
    if pg.locator("[data-infobulle-perk]").count() != 0:
        pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
    bloque = pg.locator("[data-perk-grille][disabled]").first
    title_bloque = bloque.get_attribute("title")
    ok("ENDROIT 11 (perk bloqué, exception §2.1) : le perk BLOQUÉ garde son `title` (effet + raison sur plusieurs lignes)", bool(title_bloque) and len(title_bloque.splitlines()) > 1, title_bloque[:80] if title_bloque else None)
    aucune_bulle(pg, "le survol d'un perk de grille bloqué (artefact)")
    bloque.hover(); pg.wait_for_timeout(500)
    ok("ENDROIT 11 (perk bloqué) : le survol d'un perk bloqué n'ouvre PAS de bulle", pg.locator("[data-infobulle-perk]").count() == 0, pg.locator("[data-infobulle-perk]").count())
    pg.mouse.move(5, 5); pg.wait_for_timeout(450)
    # critère 7 (endroit 11) : le clic sur un perk non bloqué bascule toujours sa sélection (tant que les 7 emplacements sont remplis, les perks non bloqués sont les perks SÉLECTIONNÉS : le clic les retire → le nombre de ✓ diminue)
    nb_coches_avant = pg.evaluate("[...document.querySelectorAll('[data-perk-grille]')].filter(b => b.textContent.trim().startsWith('✓')).length")
    actif.click(); pg.wait_for_timeout(300)
    pg.mouse.move(5, 5); pg.wait_for_timeout(450)
    if pg.locator("[data-infobulle-perk]").count() != 0:
        pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
    nb_coches_apres = pg.evaluate("[...document.querySelectorAll('[data-perk-grille]')].filter(b => b.textContent.trim().startsWith('✓')).length")
    ok("CRITÈRE 7 (endroit 11) : le clic sur un perk de grille non bloqué fait toujours ce qu'il faisait (basculer la sélection : le nombre de ✓ change)", nb_coches_apres != nb_coches_avant, [nb_coches_avant, nb_coches_apres])
    # endpoint 10, cas « emplacement vide » (en dernier : vider un emplacement débloque des perks de grille) — clic sur le DERNIER emplacement encore rempli (les remplis n'ont pas de title, les vides en ont un)
    dernier_rempli = pg.locator("[data-emplacement]:not([title])").last
    dernier_rempli.click(); pg.wait_for_timeout(300)
    pg.mouse.move(5, 5); pg.wait_for_timeout(450)
    if pg.locator("[data-infobulle-perk]").count() != 0:
        pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
    vide = pg.locator("[data-emplacement][title]").first
    title_vide = vide.get_attribute("title")
    ok("ENDROIT 10 (emplacement vide, rappel Converge C1-3a) : après retrait du perk, l'emplacement vide GARDE son `title` « Emplacement vide — accepte les perks jusqu'au Tier N »", bool(title_vide) and title_vide.startswith("Emplacement vide — accepte les perks jusqu'au Tier"), title_vide)
    aucune_bulle(pg, "le survol de l'emplacement vide (artefact)")
    vide.hover(); pg.wait_for_timeout(500)
    ok("ENDROIT 10 (emplacement vide) : le survol d'un emplacement vide n'ouvre PAS de bulle (il ne montre aucun effet)", pg.locator("[data-infobulle-perk]").count() == 0, pg.locator("[data-infobulle-perk]").count())
    pg.mouse.move(5, 5); pg.wait_for_timeout(300)
    pg.close()

    # ---------- J0. BUG DOCTRINE — un seul clic sur une page fraîche (critère 18 bis) ----------
    pg_clic = ctx.new_page()
    pg_clic.on("pageerror", lambda e: erreurs.append(str(e)))
    pg_clic.set_viewport_size({"width": 1280, "height": 1400})
    pg_clic.goto("file://" + racine + "/tests/ui/_sortie/infobulle-doctrine.html")
    pg_clic.wait_for_function("window.__pret===true"); pg_clic.wait_for_timeout(1500)
    carte_clic = pg_clic.locator(".carte-classe", has_text="Aspect solaire B")
    ok("CRITÈRE 18 bis (précondition) : le bloc Doctrine est bien NON ACTIF avant le clic", pg_clic.locator('[data-bloc-repliable="doctrine"]').evaluate("e => !e.classList.contains('bloc--actif')"))
    try:
        carte_clic.click(); pg_clic.wait_for_timeout(400)
        classe_apres_clic = carte_clic.get_attribute("class") or ""
    except Exception as e:
        classe_apres_clic = f"clic intercepté par le remontage : {e}"
    ok("CRITÈRE 18 bis — bloc Doctrine non actif → UN SEUL clic sur une carte d'option → l'option est choisie", "selectionnee" in classe_apres_clic, classe_apres_clic)
    pg_clic.close()

    # ---------- J. DOCTRINE — cartes d'options (endroit 12, critères 6, 7 et 9) ----------
    # ⚠️ CHANGÉ (20/12/2026, lot C1, C1-4, BUG-premier-clic-doctrine) : page `infobulle-doctrine` (vrai GrilleDoctrine, profil Bungie factice : aspect 7701 socketé en jeu → mention « 🎮 Équipé en jeu en ce moment »). Le bug du premier clic est corrigé par `rendreBlocGroupe` ; J0 prouve le cas sur page fraîche et la partie J ci-dessous ne l'active plus artificiellement. / EN: ⚠️ CHANGED - the first-click bug is fixed by `rendreBlocGroupe`; J0 proves the fresh-page case and part J no longer activates the block artificially.
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: erreurs.append(str(e)))
    pg.set_viewport_size({"width": 1280, "height": 1400})
    pg.goto("file://" + racine + "/tests/ui/_sortie/infobulle-doctrine.html")
    pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(1500)
    pg.mouse.move(5, 5); pg.wait_for_timeout(300)
    carteA = pg.locator(".carte-classe", has_text="Aspect solaire A")
    carteB = pg.locator(".carte-classe", has_text="Aspect solaire B")
    ok("ENDROIT 12 (mise en place) : 2 cartes d'options, la A marquée 🎮 (équipée en jeu)", carteA.count() == 1 and carteB.count() == 1 and carteA.locator("span[title='Équipé en jeu']").count() == 1)
    ok("CRITÈRE 6 (endroit 12) : les cartes d'options n'ont pas de `title` — le badge 🎮 garde le sien (complément, groupes 5/6 inchangés)", carteA.evaluate("e => !e.hasAttribute('title')") and carteB.evaluate("e => !e.hasAttribute('title')") and carteA.locator("span[title='Équipé en jeu']").count() == 1)
    aucune_bulle(pg, "le survol de la carte A (Doctrine, endroit 12)")
    carteA.hover(); pg.wait_for_timeout(500)
    bulle = pg.locator("[data-infobulle-perk]")
    ok("CRITÈRE 9 (endroit 12) : le survol de la carte équipée en jeu ouvre la bulle avec la mention « 🎮 Équipé en jeu en ce moment » + nom + « Bungie » + description", bulle.count() == 1 and "🎮 équipé en jeu en ce moment" in bulle.inner_text().lower() and "aspect solaire a" in bulle.inner_text().lower() and "bungie" in bulle.inner_text().lower() and "effet de l'aspect solaire a." in bulle.inner_text().lower(), bulle.inner_text()[:250] if bulle.count() else "absente")
    ok("ENDROIT 12 (accessibilité) : la carte porte aria-describedby vers la bulle QUAND elle est ouverte", bulle.count() == 1 and carteA.get_attribute("aria-describedby") == bulle.get_attribute("id"))
    pg.screenshot(path=f"{SORTIE}/capture-c1-3b-doctrine.png")
    pg.mouse.move(5, 5); pg.wait_for_timeout(450)
    if pg.locator("[data-infobulle-perk]").count() != 0:
        pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
    aucune_bulle(pg, "le survol de la carte B (Doctrine)")
    carteB.hover(); pg.wait_for_timeout(500)
    bulle = pg.locator("[data-infobulle-perk]")
    ok("ENDROIT 12 : le survol d'une carte NON équipée en jeu ouvre la bulle SANS mention 🎮", bulle.count() == 1 and "aspect solaire b" in bulle.inner_text().lower() and "équipé en jeu" not in bulle.inner_text().lower(), bulle.inner_text()[:200] if bulle.count() else "absente")
    pg.mouse.move(5, 5); pg.wait_for_timeout(450)
    if pg.locator("[data-infobulle-perk]").count() != 0:
        pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
    # Tab jusqu'à une carte d'option : focusable, le focus ouvre la bulle aussitôt
    for _ in range(90):
        pg.keyboard.press("Tab"); pg.wait_for_timeout(25)
        if "Aspect solaire" in (pg.evaluate("document.activeElement?.textContent ?? ''")):
            break
    pg.wait_for_timeout(200)
    ok("ENDROIT 12 (clavier) : Tab atteint une carte d'option et le focus ouvre la bulle AUSSOITÔT", "Aspect solaire" in (pg.evaluate("document.activeElement?.textContent ?? ''")) and pg.locator("[data-infobulle-perk]").count() == 1)
    if pg.locator("[data-infobulle-perk]").count() != 0:
        pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
    # critère 7 : le clic sur une carte choisit toujours l'option, sans activation préalable du bloc (bug corrigé en C1-4).
    pg.mouse.move(5, 5); pg.wait_for_timeout(300)
    carteB.click(); pg.wait_for_timeout(400)
    pg.mouse.move(5, 5); pg.wait_for_timeout(450)
    if pg.locator("[data-infobulle-perk]").count() != 0:
        pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
    ok("CRITÈRE 7 (endroit 12) : le clic sur une carte d'option fait toujours ce qu'il faisait (choisir l'option : la carte B passe à « selectionnee »)", "selectionnee" in (carteB.get_attribute("class") or ""), carteB.get_attribute("class"))
    pg.close()

    # ---------- K. BUG-MOLETTE-BULLE — vraie molette, page bloquée et bulle longue ----------
    def etat_molette(q):
        return q.evaluate("""() => {
          const d = document.querySelector('[data-fenetre-details] [role=dialog]');
          const b = document.querySelector('[data-infobulle-perk]');
          const r = b?.getBoundingClientRect();
          const html = getComputedStyle(document.documentElement);
          const body = getComputedStyle(document.body);
          return {
            pageY: window.scrollY,
            pageHeight: document.documentElement.scrollHeight,
            viewportWidth: window.innerWidth,
            viewportHeight: window.innerHeight,
            bodyWidth: document.body.clientWidth,
            htmlOverflow: document.documentElement.style.overflow,
            htmlOverflowComputed: html.overflow,
            bodyOverflow: document.body.style.overflow,
            bodyOverflowComputed: body.overflow,
            bodyPaddingRight: document.body.style.paddingRight,
            bodyPaddingRightComputed: body.paddingRight,
            dialogTop: d?.scrollTop ?? null,
            dialogHeight: d?.clientHeight ?? null,
            dialogScrollHeight: d?.scrollHeight ?? null,
            bubbleTop: b?.scrollTop ?? null,
            bubbleHeight: b?.clientHeight ?? null,
            bubbleScrollHeight: b?.scrollHeight ?? null,
            bubbleRect: r ? { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height } : null,
          };
        }""")

    def point_dans_bulle(q):
        e = etat_molette(q)
        r = e["bubbleRect"]
        if not r:
            raise RuntimeError("bulle absente pour viser la molette")
        x = min(max(r["left"] + r["width"] / 2, 1), e["viewportWidth"] - 1)
        y = min(max(r["top"] + min(r["height"] / 2, 120), 1), e["viewportHeight"] - 1)
        return x, y

    def roue(q, x, y, delta=300):
        q.mouse.move(x, y)
        q.mouse.wheel(0, delta)
        q.wait_for_timeout(300)

    def roue_sur_bulle(q, delta=300):
        x, y = point_dans_bulle(q)
        roue(q, x, y, delta)

    def capture_molette(q, nom):
        if not CAPTURES_MOLETTE:
            return
        e = etat_molette(q)
        q.screenshot(path=os.path.join(CAPTURES_MOLETTE, f"{nom}.png"))
        with open(os.path.join(CAPTURES_MOLETTE, "mesures.jsonl"), "a", encoding="utf-8") as f:
            f.write(json.dumps({"capture": nom, **e}, ensure_ascii=False) + "\n")

    def styles_identiques(a, b):
        cles = ("htmlOverflow", "htmlOverflowComputed", "bodyOverflow", "bodyOverflowComputed", "bodyPaddingRight", "bodyPaddingRightComputed")
        return all(a[c] == b[c] for c in cles)

    def fermer_details(q):
        q.locator("[data-fenetre-details]").get_by_role("button", name="Fermer", exact=True).evaluate("e => e.click()")
        q.wait_for_timeout(350)

    try:
        # K1 à K3, K5 et K6 : page haute,bulle, fond sombre, témoin dans la fenêtre, restauration et largeur.
        pg = nouvelle_page(ctx, params="?clarity&molette", largeur=1150, hauteur=730)
        initial = etat_molette(pg)
        barre_initiale = pg.evaluate("window.innerWidth - document.documentElement.clientWidth")
        ok("BUG-MOLETTE K0 (précondition) : la page d'essai est plus haute que l'écran", initial["pageHeight"] > initial["viewportHeight"], initial)
        ouvrir_details(pg)
        pg.evaluate("window.scrollTo(0, Math.max(0, (document.documentElement.scrollHeight - window.innerHeight) / 2))")
        pg.wait_for_timeout(200)
        ouverte = etat_molette(pg)
        ok("BUG-MOLETTE K0 (précondition) : la fenêtre Détails déborde et la page est à mi-hauteur", ouverte["dialogScrollHeight"] > ouverte["dialogHeight"] and ouverte["pageY"] > 0, ouverte)
        ok("BUG-MOLETTE K5 : la première fenêtre bloque html et compense la barre de défilement sur body", ouverte["htmlOverflow"] == "hidden" and ouverte["bodyPaddingRight"] == f"{barre_initiale}px", ouverte)
        pg.mouse.move(5, 5); pg.wait_for_timeout(300)
        pg.locator("[data-fenetre-details] [data-perk='6901']").hover(); pg.wait_for_timeout(500)
        bulle = pg.locator("[data-infobulle-perk]")
        ok("BUG-MOLETTE K1 (précondition) : la bulle est ouverte dans les Détails", bulle.count() == 1)
        avant = etat_molette(pg)
        capture_molette(pg, "bulle-avant-molette")
        roue_sur_bulle(pg, 300)
        apres = etat_molette(pg)
        capture_molette(pg, "bulle-apres-molette")
        ok("BUG-MOLETTE K1 : molette sur la bulle → la fenêtre défile, pas la page", apres["pageY"] == avant["pageY"] and apres["dialogTop"] > avant["dialogTop"], {"avant": avant, "apres": apres})

        pg.mouse.move(12, 360); pg.wait_for_timeout(450)
        avant = etat_molette(pg)
        roue(pg, 12, 360, 300)
        apres = etat_molette(pg)
        ok("BUG-MOLETTE K2 : molette sur le fond sombre → la page ne défile pas", apres["pageY"] == avant["pageY"], {"avant": avant["pageY"], "apres": apres["pageY"]})

        box_d = pg.locator("[data-fenetre-details] [role=dialog]").bounding_box()
        x_d, y_d = box_d["x"] + 24, box_d["y"] + box_d["height"] - 24
        avant = etat_molette(pg)
        roue(pg, x_d, y_d, 300)
        apres = etat_molette(pg)
        ok("BUG-MOLETTE K3 (témoin) : molette dans la fenêtre hors bulle → la fenêtre défile, pas la page", apres["dialogTop"] > avant["dialogTop"] and apres["pageY"] == avant["pageY"], {"avant": avant, "apres": apres})

        fermer_details(pg)
        ferme = etat_molette(pg)
        ok("BUG-MOLETTE K5 : après la dernière fenêtre, les styles html/body sont exactement restaurés", styles_identiques(initial, ferme), {"initial": initial, "ferme": ferme})
        ok("BUG-MOLETTE K6 : body.clientWidth ne saute pas à l'ouverture ni à la fermeture (± 1 px)", abs(initial["bodyWidth"] - ouverte["bodyWidth"]) <= 1 and abs(initial["bodyWidth"] - ferme["bodyWidth"]) <= 1, {"initial": initial["bodyWidth"], "ouverte": ouverte["bodyWidth"], "ferme": ferme["bodyWidth"]})
        pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(150)
        avant = etat_molette(pg)
        roue(pg, 12, 360, 300)
        apres = etat_molette(pg)
        ok("BUG-MOLETTE K5 : fenêtre fermée → la page défile de nouveau à la molette", apres["pageY"] > avant["pageY"], {"avant": avant["pageY"], "apres": apres["pageY"]})
        pg.close()

        # K4 : bulle volontairement longue, avec Clarity et lien Discord, dans un écran de 730 px.
        pg = nouvelle_page(ctx, params="?clarity&molette", largeur=1150, hauteur=730)
        ouvrir_details(pg)
        pg.mouse.move(5, 5); pg.wait_for_timeout(300)
        pg.locator("[data-fenetre-details] [data-perk='6913']").first.hover(); pg.wait_for_timeout(700)
        bulle = pg.locator("[data-infobulle-perk]")
        long_initial = etat_molette(pg)
        ok("BUG-MOLETTE K4 (précondition) : le perk long et son bloc Clarity produisent une bulle débordante", bulle.count() == 1 and long_initial["bubbleScrollHeight"] > long_initial["viewportHeight"], long_initial)
        capture_molette(pg, "bulle-longue-avant")
        r = long_initial["bubbleRect"]
        ok("BUG-MOLETTE K4 : la bulle longue reste dans l'écran avec 8 px de marge", r and r["top"] >= 8 and r["bottom"] <= long_initial["viewportHeight"] - 8, r)
        avant = etat_molette(pg)
        roue_sur_bulle(pg, 500)
        apres = etat_molette(pg)
        ok("BUG-MOLETTE K4 : la molette fait défiler la bulle sans bouger la fenêtre ni la page", apres["bubbleTop"] > avant["bubbleTop"] and apres["dialogTop"] == avant["dialogTop"] and apres["pageY"] == avant["pageY"], {"avant": avant, "apres": apres})
        for _ in range(10):
            courant = etat_molette(pg)
            if courant["bubbleTop"] + courant["bubbleHeight"] >= courant["bubbleScrollHeight"] - 2:
                break
            roue_sur_bulle(pg, 500)
        bas = etat_molette(pg)
        capture_molette(pg, "bulle-longue-apres")
        ok("BUG-MOLETTE K4 : le bas de la bulle est atteignable à la vraie molette", bas["bubbleScrollHeight"] > bas["bubbleHeight"] and bas["bubbleTop"] > 0 and bas["bubbleTop"] + bas["bubbleHeight"] >= bas["bubbleScrollHeight"] - 2, bas)
        lien = bulle.locator("a[href='https://d2clarity.com/discord']")
        box_lien = lien.bounding_box() if lien.count() else None
        r = bas["bubbleRect"]
        ok("BUG-MOLETTE K4 : le dernier lien Discord est visible dans la bulle et dans l'écran", box_lien and r and box_lien["y"] >= r["top"] - 2 and box_lien["y"] + box_lien["height"] <= min(r["bottom"], bas["viewportHeight"] - 8) + 2, {"lien": box_lien, "bulle": r})
        avant = etat_molette(pg)
        roue_sur_bulle(pg, 300)
        apres = etat_molette(pg)
        ok("BUG-MOLETTE K4 : arrivé en bas de la bulle, la molette suivante fait défiler la fenêtre, jamais la page", apres["dialogTop"] > avant["dialogTop"] and apres["pageY"] == avant["pageY"], {"avant": avant, "apres": apres})
        pg.close()

        # K7 : hors fenêtre, le comportement de la page reste inchangé.
        pg = nouvelle_page(ctx, params="?clarity&molette", largeur=1150, hauteur=730)
        declencheur = pg.locator("[data-perk-hors-fenetre]")
        declencheur.hover(); pg.wait_for_timeout(500)
        ok("BUG-MOLETTE K7 (précondition) : la bulle hors fenêtre est ouverte sans Détails", pg.locator("[data-infobulle-perk]").count() == 1 and pg.locator("[data-fenetre-details]").count() == 0)
        avant = etat_molette(pg)
        roue_sur_bulle(pg, 300)
        apres = etat_molette(pg)
        ok("BUG-MOLETTE K7 : bulle hors fenêtre → la page défile comme aujourd'hui", apres["pageY"] > avant["pageY"], {"avant": avant["pageY"], "apres": apres["pageY"]})
        pg.close()

        # K8 : deux vraies fenêtres empilées ; seule la dernière fermeture débloque la page.
        pg = nouvelle_page(ctx, params="?clarity&molette", largeur=1150, hauteur=730)
        initial = etat_molette(pg)
        ouvrir_details(pg)
        pg.locator("[data-ouvrir-modale-molette]").evaluate("e => e.click()"); pg.wait_for_timeout(350)
        empile = etat_molette(pg)
        ok("BUG-MOLETTE K8 (précondition) : Détails et Modale sont empilées et la page est bloquée", pg.locator("[role=dialog]:visible").count() == 2 and empile["htmlOverflow"] == "hidden", empile)
        pg.get_by_role("dialog", name="Fenêtre empilée", exact=True).get_by_role("button", name="Fermer", exact=True).evaluate("e => e.click()")
        pg.wait_for_timeout(350)
        avant = etat_molette(pg)
        roue(pg, 12, 360, 300)
        apres = etat_molette(pg)
        ok("BUG-MOLETTE K8 : fermer la fenêtre du dessus garde la page bloquée", pg.locator("[data-fenetre-details]").count() == 1 and pg.get_by_role("dialog", name="Fenêtre empilée", exact=True).count() == 0 and apres["pageY"] == avant["pageY"] and apres["htmlOverflow"] == "hidden", {"avant": avant, "apres": apres})
        fermer_details(pg)
        ferme = etat_molette(pg)
        ok("BUG-MOLETTE K8 : fermer la dernière fenêtre restaure exactement les styles", styles_identiques(initial, ferme), {"initial": initial, "ferme": ferme})
        pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(150)
        avant = etat_molette(pg)
        roue(pg, 12, 360, 300)
        apres = etat_molette(pg)
        ok("BUG-MOLETTE K8 : fermer la dernière fenêtre rend le défilement de la page", apres["pageY"] > avant["pageY"], {"avant": avant["pageY"], "apres": apres["pageY"]})
        pg.close()

        # K9 : Échap ferme d'abord la bulle, puis la fenêtre, et débloque la page.
        pg = nouvelle_page(ctx, params="?clarity&molette", largeur=1150, hauteur=730)
        initial = etat_molette(pg)
        ouvrir_details(pg)
        pg.locator("[data-fenetre-details] [data-perk='6901']").hover(); pg.wait_for_timeout(500)
        pg.keyboard.press("Escape"); pg.wait_for_timeout(250)
        ok("BUG-MOLETTE K9 : Échap ferme la bulle seule et garde la page bloquée", pg.locator("[data-infobulle-perk]").count() == 0 and pg.locator("[data-fenetre-details]").count() == 1 and etat_molette(pg)["htmlOverflow"] == "hidden")
        pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
        ferme = etat_molette(pg)
        ok("BUG-MOLETTE K9 : second Échap → fenêtre fermée et styles restaurés", pg.locator("[data-fenetre-details]").count() == 0 and styles_identiques(initial, ferme), ferme)
        pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(150)
        avant = etat_molette(pg)
        roue(pg, 12, 360, 300)
        apres = etat_molette(pg)
        ok("BUG-MOLETTE K9 : après les deux Échap, la page défile de nouveau", apres["pageY"] > avant["pageY"], {"avant": avant["pageY"], "apres": apres["pageY"]})
        pg.close()

        # K10 : actif=false dépile une fenêtre masquée sans la démonter et restaure la page.
        pg = nouvelle_page(ctx, params="?clarity&molette", largeur=1150, hauteur=730)
        initial = etat_molette(pg)
        pg.locator("[data-ouvrir-modale-inactive]").evaluate("e => e.click()"); pg.wait_for_timeout(300)
        ok("BUG-MOLETTE K10 : une Modale active bloque la page", etat_molette(pg)["htmlOverflow"] == "hidden", etat_molette(pg))
        pg.locator("[data-basculer-visibilite-molette]").evaluate("e => e.click()"); pg.wait_for_timeout(350)
        inactive = etat_molette(pg)
        modale_inactive = pg.locator('[role="dialog"][aria-label="Fenêtre inactive"]')
        ok("BUG-MOLETTE K10 : actif=false restaure les styles sans démonter la Modale", modale_inactive.count() == 1 and not modale_inactive.is_visible() and styles_identiques(initial, inactive), inactive)
        pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(150)
        avant = etat_molette(pg)
        roue(pg, 12, 360, 300)
        apres = etat_molette(pg)
        ok("BUG-MOLETTE K10 : la page défile lorsque la seule fenêtre devient inactive", apres["pageY"] > avant["pageY"], {"avant": avant["pageY"], "apres": apres["pageY"]})
        pg.close()
    except Exception:
        traceback.print_exc()
        res.append(False)

    # ---------- N4b-1 : repris de la série infobulle-poids (retirée, décision d'Ory Q7 = A) ----------
    # FR : ⚠️ AJOUT (01/01/2027, nettoyage, N4b-1) - repris de la série infobulle-poids (retirée) : vérifié désormais sur la vraie PageForge, fenêtre Détails ouverte. / EN: taken over from the removed infobulle-poids series; now checked on the real PageForge with the Details window open.
    # FR : décision de Claude (relecture PR #182) : la vraie PageForge montre 11 déclencheurs fenêtre Détails ouverte (0 au repos) ; il en faut au moins 3 pour que « au plus 2 appels » prouve que matchMedia n'est pas appelé une fois par déclencheur. / EN: Claude's decision (PR #182 review): the real PageForge shows 11 triggers with the Details window open (0 at rest); at least 3 are needed for "at most 2 calls" to prove matchMedia is not called per trigger.
    ctx_pc = b.new_context(viewport={"width": 1280, "height": 1400})
    pg_pc = ctx_pc.new_page()
    pg_pc.on("pageerror", lambda e: erreurs.append(str(e)))
    pg_pc.add_init_script("""
window.__appelsMatchMediaHoverNone = 0;
const matchMediaOriginal = window.matchMedia.bind(window);
window.matchMedia = (requete) => {
  if (requete === "(hover: none)") window.__appelsMatchMediaHoverNone += 1;
  return matchMediaOriginal(requete);
};
""")
    pg_pc.goto(URL + "?clarity")
    pg_pc.wait_for_function("window.__pret===true")
    ouvrir_details(pg_pc)
    pg_pc.wait_for_function("document.querySelectorAll('[data-infobulle-declencheur]').length >= 3")
    n_declencheurs = pg_pc.evaluate("document.querySelectorAll('[data-infobulle-declencheur]').length")
    appels_match_media = pg_pc.evaluate("window.__appelsMatchMediaHoverNone")
    ok(f"PC : matchMedia « (hover: none) » est appelé au plus 2 fois pendant le montage ({n_declencheurs} déclencheurs sur la page, au moins 3 exigés)", n_declencheurs >= 3 and appels_match_media <= 2, {"declencheurs": n_declencheurs, "appels": appels_match_media})
    ok("PC : la requête (hover: none) est fausse", pg_pc.evaluate("matchMedia('(hover: none)').matches") is False)
    ctx_pc.close()

    ok("aucune erreur JavaScript", len(erreurs) == 0, erreurs[:3])
    b.close()

print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
