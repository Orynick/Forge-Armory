# FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-2) - Tests des trois pièces de la charte dans un vrai navigateur. / EN: ⚠️ ADDED - browser tests of the three charter components.
import json, os, subprocess, sys
from playwright.sync_api import sync_playwright

racine = os.getcwd()
# FR : ⚠️ CHANGÉ (24/12/2026, ergonomie lot C2, C2-2) - la série contrôle aussi l'effet réel des cinq menus convertis dans les écrans existants. / EN: ⚠️ CHANGED - the series also checks the real effect of the five converted menus in existing screens.
for entree in ("menu-choix", "parcours"):
    construction = subprocess.run(["node", "tests/ui/build.mjs", entree], capture_output=True, text=True, cwd=racine)
    if construction.returncode != 0:
        print(construction.stdout, construction.stderr)
        print("0/1 contrôles réussis")
        sys.exit(1)
res = []

def script_stockage(cle, valeur):
    return f"localStorage.setItem({json.dumps(cle)}, {json.dumps(json.dumps(valeur, ensure_ascii=False))});"
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:500]) if detail and not cond else "")

with sync_playwright() as p:
    nav = p.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
    pg = nav.new_page(viewport={"width": 1150, "height": 900})
    erreurs = []
    pg.on("pageerror", lambda e: erreurs.append(str(e)))
    pg.goto("file://" + racine + "/tests/ui/_sortie/menu-choix.html")
    pg.wait_for_function("window.__pret===true")

    def menu(identifiant):
        return pg.locator(f'[data-menu-choix="{identifiant}"]')
    def bouton(identifiant):
        return menu(identifiant).locator(":scope > button").first
    def option(identifiant, valeur):
        return menu(identifiant).locator(f'[data-option="{valeur}"]')
    def ouvert(identifiant):
        return menu(identifiant).locator("[data-menu-ouvert]").count() == 1 or menu(identifiant).get_attribute("data-menu-ouvert") is not None
    def etat():
        return json.loads(pg.locator("[data-etat]").inner_text())
    def champ(identifiant):
        return pg.locator(f'[data-champ-recherche="{identifiant}"]')
    def saisie(identifiant):
        return champ(identifiant).locator("input").input_value()
    def etiquettes(identifiant):
        return champ(identifiant).locator("[data-etiquette] .fa-champ-recherche__libelle").all_inner_texts()
    def focus_sur(loc):
        return loc.evaluate("e => document.activeElement === e")
    def choisir_sur(page, identifiant, valeur):
        cible = page.locator(f'[data-menu-choix="{identifiant}"]')
        cible.locator(":scope > button").first.click()
        cible.locator(f'[data-option="{valeur}"]').click()
        page.wait_for_timeout(200)

    ok("MenuChoix simple : valeur neutre sans allumage, choix multiple initial avec « + 1 » et allumage",
       "fa-eq--actif" not in (bouton("simple").get_attribute("class") or "") and "+ 1" in bouton("multiple").inner_text() and "fa-eq--actif" in (bouton("multiple").get_attribute("class") or ""))
    bouton("simple").click()
    ok("ouverture au clic : aria-expanded et data-menu-ouvert", bouton("simple").get_attribute("aria-expanded") == "true" and ouvert("simple"))
    option("simple", "arc").click()
    ok("choix simple : valeur changée, liste fermée, libellé et allumage cyan",
       etat()["simple"] == ["arc"] and not ouvert("simple") and "Type d'arme : Arc" in bouton("simple").inner_text() and "fa-eq--actif" in (bouton("simple").get_attribute("class") or ""), bouton("simple").inner_text())
    bouton("simple").click(); option("simple", "tous").click()
    ok("retour à la valeur neutre : allumage retiré", "fa-eq--actif" not in (bouton("simple").get_attribute("class") or ""))

    bouton("simple").focus(); pg.keyboard.press("Enter")
    ok("ouverture avec Entrée", ouvert("simple"))
    pg.keyboard.press("End")
    ok("Fin va à la dernière puce", focus_sur(option("simple", "fusil")))
    pg.keyboard.press("Home")
    ok("Début va à la première puce", focus_sur(option("simple", "tous")))
    pg.keyboard.press("ArrowDown")
    ok("flèche bas déplace le focus", focus_sur(option("simple", "arc")))
    pg.keyboard.press("ArrowUp")
    ok("flèche haut déplace le focus", focus_sur(option("simple", "tous")))
    pg.keyboard.press("ArrowRight")
    ok("flèche droite déplace le focus dans la grille", focus_sur(option("simple", "arc")))
    pg.keyboard.press("ArrowLeft")
    ok("flèche gauche déplace le focus dans la grille", focus_sur(option("simple", "tous")))
    pg.keyboard.press("Enter")
    ok("Entrée choisit et ferme", etat()["simple"] == ["tous"] and not ouvert("simple"))
    bouton("simple").focus(); pg.keyboard.press("Space")
    ok("ouverture avec Espace", ouvert("simple"))
    pg.keyboard.press("Escape")
    ok("Échap ferme et rend le focus au bouton", not ouvert("simple") and focus_sur(bouton("simple")))
    bouton("simple").focus(); pg.keyboard.press("ArrowDown")
    ok("ouverture avec flèche bas et focus sur une puce", ouvert("simple") and focus_sur(option("simple", "tous")))
    pg.keyboard.press("Tab")
    ok("Tab ferme la liste et continue au contrôle suivant", not ouvert("simple") and focus_sur(bouton("multiple")))
    bouton("simple").click()
    pg.keyboard.press("Tab")
    ok("Tab depuis le bouton ouvert ferme la liste par focusout", not ouvert("simple") and focus_sur(bouton("multiple")))

    ok("choix multiple : aria-multiselectable et texte initial « + 1 »", option("multiple", "arc").count() == 0 and bouton("multiple").get_attribute("aria-expanded") == "false")
    bouton("multiple").click()
    ok("liste multiple ouverte avec aria-multiselectable", menu("multiple").locator('[role="listbox"][aria-multiselectable="true"]').count() == 1)
    option("multiple", "stase").click()
    ok("choix multiple : ajout sans fermeture et « + 2 »", ouvert("multiple") and etat()["multiple"] == ["arc", "solaire", "stase"] and "+ 2" in bouton("multiple").inner_text(), bouton("multiple").inner_text())
    option("multiple", "arc").click()
    ok("choix multiple : retrait sans fermeture", ouvert("multiple") and etat()["multiple"] == ["solaire", "stase"])
    menu("multiple").locator("[data-tout-deselectionner]").click()
    ok("Tout désélectionner remet la valeur neutre sans fermer", etat()["multiple"] == ["tous"] and ouvert("multiple") and "fa-eq--actif" not in (bouton("multiple").get_attribute("class") or ""))
    option("multiple", "solaire").click()
    ok("choix multiple avec neutre : une valeur active retire la puce neutre", etat()["multiple"] == ["solaire"] and option("multiple", "tous").get_attribute("aria-selected") == "false" and ouvert("multiple"), etat()["multiple"])
    option("multiple", "solaire").click()
    ok("choix multiple avec neutre : retirer la dernière valeur active remet le neutre", etat()["multiple"] == ["tous"] and option("multiple", "tous").get_attribute("aria-selected") == "true", etat()["multiple"])
    option("multiple", "arc").click(); option("multiple", "tous").click()
    ok("choix multiple avec neutre : choisir le neutre efface toutes les autres valeurs", etat()["multiple"] == ["tous"] and option("multiple", "arc").get_attribute("aria-selected") == "false" and ouvert("multiple"), etat()["multiple"])
    pg.keyboard.press("Escape")

    bouton("registre").click(); option("registre", "manuel").click()
    ok("menu de réglage sans valeur neutre : choix conservé et jamais allumé", etat()["registre"] == "manuel" and "fa-eq--actif" not in (bouton("registre").get_attribute("class") or ""))
    bouton("simple").click(); bouton("multiple").click()
    ok("une seule liste ouverte à la fois", not ouvert("simple") and ouvert("multiple"))
    pg.locator("[data-autre]").click()
    ok("clic ailleurs ferme la liste", not ouvert("multiple"))

    bouton("dans-fenetre").click(); pg.keyboard.press("Escape")
    ok("Échap dans une fenêtre : menu fermé, focus rendu et fenêtre reste ouverte", not ouvert("dans-fenetre") and focus_sur(bouton("dans-fenetre")) and etat()["fenetreOuverte"] is True, etat())

    bouton("long").scroll_into_view_if_needed(); bouton("long").click()
    liste_longue = menu("long").locator('[role="listbox"]')
    liste_longue.evaluate("e => { e.scrollTop = e.scrollHeight; }")
    avant_defilement = pg.evaluate("window.scrollY")
    liste_longue.hover(); pg.mouse.wheel(0, 500); pg.wait_for_timeout(250)
    ok("molette en fin de liste longue : la page ne défile pas", pg.evaluate("window.scrollY") == avant_defilement, (avant_defilement, pg.evaluate("window.scrollY")))
    hauteurs = menu("long").locator("[data-option]").evaluate_all("els => els.map(e => e.getBoundingClientRect().height)")
    ok("aucune puce de moins de 24 px de haut", len(hauteurs) == 31 and min(hauteurs) >= 24, min(hauteurs) if hauteurs else None)
    pg.keyboard.press("Escape")

    ok("ChampRecherche initial : trois étiquettes exactes et « fusil » avec son espace finale dans le champ",
       etiquettes("recherche") == ["perk : Frénésie", "+Saladin", '"Bannière de Fer"'] and saisie("recherche") == "fusil ", (etiquettes("recherche"), saisie("recherche")))
    pg.locator("[data-texte-sans-espace]").click()
    ok("ChampRecherche sans espace finale : le mot libre reste dans le champ", etiquettes("recherche") == ["perk : Frénésie", "+Saladin", '"Bannière de Fer"'] and saisie("recherche") == "fusil")
    pg.locator("[data-texte-en-cours]").click()
    ok("morceau en cours : perk:Fré reste dans le champ sans étiquette", etiquettes("recherche") == [] and saisie("recherche") == "perk:Fré")
    for index, attendues in enumerate((["+Saladin", '"Bannière de Fer"'], ["perk : Frénésie", '"Bannière de Fer"'], ["perk : Frénésie", "+Saladin"])):
        pg.locator("[data-texte-termine]").click()
        champ("recherche").locator(f'[data-etiquette="e{index}"] button').click()
        ok(f"× de l'étiquette e{index} : elle est retirée et les autres conservées", etiquettes("recherche") == attendues and saisie("recherche") == "fusil ", (etiquettes("recherche"), saisie("recherche")))
    pg.locator("[data-texte-doublon]").click()
    champ("recherche").locator('[data-etiquette="e0"] button').click()
    ok("× ne retire qu'une étiquette parmi deux libellés identiques", etiquettes("recherche") == ["perk : Frénésie", "+Saladin"] and etat()["texte"] == "perk:Frénésie +Saladin ", etat()["texte"])
    pg.locator("[data-texte-sans-libre]").click()
    champ("recherche").locator("input").focus(); pg.keyboard.press("Backspace")
    ok("retour arrière dans un champ vide retire la dernière étiquette", etiquettes("recherche") == ["perk : Frénésie"] and "+Saladin" not in etat()["texte"], etat()["texte"])

    # FR : ⚠️ AJOUT (24/12/2026, C2-2, relecture Claude PR #144) - frappe réelle caractère par caractère, sans fill. / EN: ⚠️ ADDED - real character-by-character typing, without fill.
    pg.locator("[data-texte-vide]").click()
    champ("recherche").locator("input").focus(); pg.keyboard.type("fusil pompe")
    ok("frappe au clavier : fusil pompe garde l'espace entre les mots", saisie("recherche") == "fusil pompe" and etiquettes("recherche") == [] and etat()["texte"] == "fusil pompe", (saisie("recherche"), etat()["texte"]))
    pg.locator("[data-texte-vide]").click()
    champ("recherche").locator("input").focus(); pg.keyboard.type('"Bannière de')
    ok("frappe au clavier : le guillemet ouvert et son texte restent dans le champ", saisie("recherche") == '"Bannière de' and etiquettes("recherche") == [], saisie("recherche"))
    pg.keyboard.type(" ")
    ok("frappe au clavier : une phrase non fermée garde aussi son espace finale", saisie("recherche") == '"Bannière de ' and etiquettes("recherche") == [], saisie("recherche"))
    pg.keyboard.type('Fer" ')
    ok("frappe au clavier : la phrase fermée puis suivie d'une espace devient une étiquette", saisie("recherche") == "" and etiquettes("recherche") == ['"Bannière de Fer"'] and etat()["texte"] == '"Bannière de Fer" ', (saisie("recherche"), etiquettes("recherche"), etat()["texte"]))
    pg.locator("[data-texte-vide]").click()
    champ("recherche").locator("input").focus(); pg.keyboard.type("perk: Frénésie ")
    ok("frappe au clavier : perk avec espace après deux-points forme la bonne étiquette", saisie("recherche") == "" and etiquettes("recherche") == ["perk : Frénésie"] and etat()["texte"] == "perk: Frénésie ", (saisie("recherche"), etiquettes("recherche"), etat()["texte"]))
    pg.locator("[data-texte-vide]").click()
    champ("recherche").locator("input").focus(); pg.keyboard.type("fusil perk:Frénésie pompe")
    ok("frappe au clavier : un mot libre avant une étiquette garde les espaces suivantes", saisie("recherche") == "fusil pompe" and etiquettes("recherche") == ["perk : Frénésie"], (saisie("recherche"), etiquettes("recherche"), etat()["texte"]))

    ok("clés rubrique seules : perk:x reste libre et seule +Saladin est étiquetée", etiquettes("recherche-rubrique") == ["+Saladin"] and saisie("recherche-rubrique") == "perk:x ", (etiquettes("recherche-rubrique"), saisie("recherche-rubrique")))
    champ("recherche-rubrique").locator('[data-etiquette="e0"] button').click()
    ok("relecture PR #143 : le × retire +Saladin et garde perk:x avec son espace finale", etiquettes("recherche-rubrique") == [] and saisie("recherche-rubrique") == "perk:x " and etat()["texteRubrique"] == "perk:x ", etat()["texteRubrique"])

    pg.locator("[data-texte-vide]").click()
    champ("recherche").locator("input").fill("perk:fr")
    suggestion = champ("recherche").locator('[data-suggestion="Frénésie"]')
    ok("suggestion après perk:fr", suggestion.count() == 1 and suggestion.is_visible())
    champ("recherche").locator("input").focus(); pg.keyboard.press("ArrowDown"); pg.keyboard.press("Enter")
    ok("choix de suggestion au clavier : étiquette posée et espace finale conservée", etiquettes("recherche") == ["perk : Frénésie"] and etat()["texte"].endswith(" ") and saisie("recherche") == "", etat()["texte"])
    pg.locator("[data-texte-vide]").click()
    champ("recherche").locator("input").fill("perk:ma")
    suggestion_espace = champ("recherche").locator('[data-suggestion="Main de maître"]')
    ok("suggestion dont la valeur contient une espace", suggestion_espace.count() == 1)
    suggestion_espace.click()
    ok("valeur avec espace mise entre guillemets", etiquettes("recherche") == ["perk : Main de maître"] and 'perk:"Main de maître" ' in etat()["texte"], etat()["texte"])
    pg.locator("[data-texte-vide]").click()
    champ("recherche").locator("input").fill("perk:fr")
    champ("recherche").locator("input").focus(); pg.keyboard.press("Tab")
    ok("Tab depuis le champ avec suggestions ouvertes les ferme par focusout", champ("recherche").locator('[role="listbox"]').count() == 0)

    plus = pg.locator("[data-plus-de-filtres]")
    bouton_plus = plus.locator(":scope > button").first
    ok("PlusDeFiltres initial sans compteur ni allumage", "fa-eq--actif" not in (bouton_plus.get_attribute("class") or ""))
    bouton_plus.click()
    panneau = plus.locator(".fa-plus-de-filtres__panneau")
    ok("PlusDeFiltres ouvert dans le flux, pas en position absolue", panneau.is_visible() and panneau.evaluate("e => getComputedStyle(e).position") != "absolute")
    plus.locator('[data-ligne-filtre="rarete"] [data-option="legendaire"]').click()
    plus.locator('[data-ligne-filtre="source"] [data-option="raid"]').click()
    ok("choix dans deux lignes : compteur (2), allumage et panneau conservé", etat()["rarete"] == "legendaire" and etat()["source"] == "raid" and "(2)" in bouton_plus.inner_text() and "fa-eq--actif" in (bouton_plus.get_attribute("class") or "") and panneau.is_visible(), bouton_plus.inner_text())
    pg.keyboard.press("Escape")
    ok("Échap de PlusDeFiltres ferme et rend le focus", not panneau.is_visible() and focus_sur(bouton_plus))
    bouton_plus.click(); pg.keyboard.press("Tab")
    ok("Tab depuis le bouton PlusDeFiltres ouvert ferme le panneau par focusout", not panneau.is_visible())

    pg.set_viewport_size({"width": 380, "height": 900})
    bouton("long").scroll_into_view_if_needed(); bouton("long").click()
    boite = menu("long").locator('[role="listbox"]').bounding_box()
    ok("à 380 px, la liste ouverte reste dans l'écran et la page ne déborde pas", boite and boite["x"] >= 0 and boite["x"] + boite["width"] <= 380 and pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), boite)
    pg.close()

    # FR : les écrans réels prouvent que la conversion conserve l'effet de chaque ancien select. / EN: real screens prove that conversion preserves each former select's effect.
    ponderation = {
        "reglages": [{"id": "p-test", "nom": "Réglage test", "poids": {
            "element_doctrine": 20, "verbes_element": 20, "perks_artefact": 20,
            "loot_coherence": 20, "stats_2_0": 20,
        }}],
        "actif": None,
    }
    ctx = nav.new_context(viewport={"width": 1150, "height": 1000})
    q = ctx.new_page(); q.on("pageerror", lambda e: erreurs.append(str(e)))
    q.add_init_script(script_stockage("d2-build-analyzer.ponderations.v1", ponderation))
    q.goto("file://" + racine + "/tests/ui/_sortie/parcours.html?parcours=connexion")
    q.wait_for_function("window.__pret===true")
    # ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-13) : le bloc Contexte est un bloc repliable REPLIÉ au départ → on l'ouvre avant d'atteindre le menu « Pondération » (contenu inert sinon). / EN: the Context block is a collapsible block, folded by default → open it before reaching the "Pondération" menu.
    if q.locator('section[data-bloc-repliable="contexte"] .bloc__titre').count():
        q.locator('section[data-bloc-repliable="contexte"] .bloc__titre').click(); q.wait_for_timeout(600)
    q.locator('[data-menu-choix="ponderation"]').wait_for(timeout=20000)
    q.locator('[data-menu-choix="equiper-sur"]').wait_for(timeout=20000)
    choisir_sur(q, "ponderation", "p-test")
    etat_ponderation = json.loads(q.evaluate("localStorage.getItem('d2-build-analyzer.ponderations.v1')"))
    ok("BlocContexte converti : choisir « Réglage test » le rend actif et le persiste", etat_ponderation["actif"] == "p-test" and "Réglage test" in q.locator('[data-menu-choix="ponderation"] > button').inner_text(), etat_ponderation)
    choisir_sur(q, "ponderation", "")
    etat_ponderation = json.loads(q.evaluate("localStorage.getItem('d2-build-analyzer.ponderations.v1')"))
    ok("BlocContexte converti : revenir à Automatique persiste actif=null", etat_ponderation["actif"] is None)
    menu_personnage = q.locator('[data-menu-choix="equiper-sur"]')
    menu_personnage.locator(":scope > button").first.click()
    puce_personnage = menu_personnage.locator('[data-option="id-chasseur"]')
    libelle_personnage = puce_personnage.inner_text()
    puce_personnage.click(); q.wait_for_timeout(200)
    ok("ResumeBuild converti : choisir le Chasseur change bien la cible affichée", libelle_personnage in menu_personnage.locator(":scope > button").inner_text() and menu_personnage.locator(":scope > button").get_attribute("aria-expanded") == "false", libelle_personnage)
    ctx.close()

    def build_loadout(identifiant, classe, element, contexte):
        return {
            "id": identifiant, "nom": identifiant, "contexte": contexte,
            "subclass": {"classe": classe, "element": element, "subclassItemHash": 0, "superHash": 0, "aspectHashes": [0, 0], "fragmentHashes": [0, 0, 0], "meleeHash": 0, "grenadeHash": 0, "classeHash": 0, "sautHash": 0},
            "artifact": {"perkCles": []}, "armes": [], "armure": [],
        }
    loadouts = [
        {"id": "l1", "nom": "Build Titan", "classeFigee": "titan", "elementFige": "solaire", "enregistreLe": "2026-12-24T00:00:00.000Z", "build": build_loadout("b1", "titan", "solaire", "neutre")},
        {"id": "l2", "nom": "Build Chasseur", "classeFigee": "chasseur", "elementFige": "arc", "enregistreLe": "2026-12-24T00:00:00.000Z", "build": build_loadout("b2", "chasseur", "arc", "pvp")},
    ]
    ctx = nav.new_context(viewport={"width": 1150, "height": 1000})
    q = ctx.new_page(); q.on("pageerror", lambda e: erreurs.append(str(e)))
    q.add_init_script(script_stockage("d2-build-analyzer.loadouts.v1", loadouts))
    q.goto("file://" + racine + "/tests/ui/_sortie/parcours.html?parcours=enregistrer")
    q.wait_for_function("window.__pret===true")
    q.locator('[data-vue="loadouts"]').click()
    q.locator('[data-recherche-loadouts]').wait_for(timeout=20000)
    q.wait_for_timeout(400)
    for identifiant, valeur, attendu in (("loadouts-classe", "titan", "l1"), ("loadouts-element", "arc", "l2"), ("loadouts-contexte", "pvp", "l2")):
        choisir_sur(q, identifiant, valeur)
        ids = q.locator("[data-carte-loadout]").evaluate_all("els => els.map(e => e.getAttribute('data-carte-loadout'))")
        actif = "fa-eq--actif" in (q.locator(f'[data-menu-choix="{identifiant}"] > button').get_attribute("class") or "")
        ok(f"{identifiant} converti : le choix filtre réellement les cartes", ids == [attendu] and actif, ids)
        choisir_sur(q, identifiant, "")
        ok(f"{identifiant} converti : la valeur neutre réaffiche les deux cartes", q.locator("[data-carte-loadout]").count() == 2)
    ctx.close()

    souhait = {"version": 1, "souhaits": [{"id": "s1", "hashArme": 5010, "nomArme": "Fusil à paliers", "categorie": "energie", "perksVisées": {}, "ajouteLe": "2026-12-24T00:00:00.000Z"}]}
    ctx = nav.new_context(viewport={"width": 1150, "height": 1000})
    q = ctx.new_page(); q.on("pageerror", lambda e: erreurs.append(str(e)))
    q.add_init_script(script_stockage("forge-armory.souhaits.v1", souhait))
    q.goto("file://" + racine + "/tests/ui/_sortie/parcours.html?parcours=arme")
    q.wait_for_function("window.__pret===true")
    q.locator('[data-sous-menu="souhaits"]').click()
    q.locator("[data-editer-souhait]").first.wait_for(timeout=20000)
    q.locator("[data-editer-souhait]").first.click()
    menu_souhait = q.locator("[data-editeur-perks] [data-menu-choix]").first
    menu_souhait.wait_for(timeout=20000)
    identifiant_souhait = menu_souhait.get_attribute("data-menu-choix")
    colonne = identifiant_souhait.rsplit("-", 1)[1]
    menu_souhait.locator(":scope > button").first.click()
    puce_perk = menu_souhait.locator("[data-option]").nth(1)
    hash_choisi = int(puce_perk.get_attribute("data-option"))
    puce_perk.click(); q.wait_for_timeout(300)
    etat_souhait = json.loads(q.evaluate("localStorage.getItem('forge-armory.souhaits.v1')"))
    ok("Souhaits converti : le choix écrit le bon hash dans la bonne colonne", etat_souhait["souhaits"][0]["perksVisées"].get(colonne) == hash_choisi, etat_souhait)
    choisir_sur(q, identifiant_souhait, "")
    etat_souhait = json.loads(q.evaluate("localStorage.getItem('forge-armory.souhaits.v1')"))
    ok("Souhaits converti : « sans souhait » retire le hash de la colonne", colonne not in etat_souhait["souhaits"][0]["perksVisées"], etat_souhait)
    q.set_viewport_size({"width": 380, "height": 1000}); q.wait_for_timeout(300)
    menu_souhait.scroll_into_view_if_needed()
    boite_menu = menu_souhait.bounding_box()
    menu_souhait.locator(":scope > button").first.click(); q.wait_for_timeout(200)
    boite_liste = menu_souhait.locator('[role="listbox"]').bounding_box()
    ok("Souhaits converti à 380 px : la carte en édition donne une largeur réelle au menu et à sa liste", boite_menu and boite_menu["width"] >= 24 and boite_liste and boite_liste["width"] >= 24 and boite_liste["x"] >= 0 and boite_liste["x"] + boite_liste["width"] <= 380, (boite_menu, boite_liste))
    q.keyboard.press("Escape")
    ctx.close()

    ok("aucune erreur JavaScript", not erreurs, erreurs[:3])
    nav.close()

print(f"\n{sum(res)}/{len(res)} contrôles réussis")
sys.exit(0 if all(res) else 1)
