# FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-2) -Tests des trois pièces de la charte dans un vrai navigateur. / EN: ⚠️ ADDED - browser tests of the three charter components.
import json, os, subprocess, sys
from playwright.sync_api import sync_playwright

racine = os.getcwd()
construction = subprocess.run(["node", "tests/ui/build.mjs", "menu-choix"], capture_output=True, text=True, cwd=racine)
if construction.returncode != 0:
    print(construction.stdout, construction.stderr)
    print("0/1 contrôles réussis")
    sys.exit(1)
res = []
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
    ok("Tab ferme la liste", not ouvert("simple"))

    ok("choix multiple : aria-multiselectable et texte initial « + 1 »", option("multiple", "arc").count() == 0 and bouton("multiple").get_attribute("aria-expanded") == "false")
    bouton("multiple").click()
    ok("liste multiple ouverte avec aria-multiselectable", menu("multiple").locator('[role="listbox"][aria-multiselectable="true"]').count() == 1)
    option("multiple", "stase").click()
    ok("choix multiple : ajout sans fermeture et « + 2 »", ouvert("multiple") and etat()["multiple"] == ["arc", "solaire", "stase"] and "+ 2" in bouton("multiple").inner_text(), bouton("multiple").inner_text())
    option("multiple", "arc").click()
    ok("choix multiple : retrait sans fermeture", ouvert("multiple") and etat()["multiple"] == ["solaire", "stase"])
    menu("multiple").locator("[data-tout-deselectionner]").click()
    ok("Tout désélectionner remet la valeur neutre sans fermer", etat()["multiple"] == ["tous"] and ouvert("multiple") and "fa-eq--actif" not in (bouton("multiple").get_attribute("class") or ""))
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

    ok("ChampRecherche initial : trois étiquettes exactes et seulement « fusil » dans le champ",
       etiquettes("recherche") == ["perk : Frénésie", "+Saladin", '"Bannière de Fer"'] and saisie("recherche") == "fusil", (etiquettes("recherche"), saisie("recherche")))
    pg.locator("[data-texte-sans-espace]").click()
    ok("ChampRecherche sans espace finale : le mot libre reste dans le champ", etiquettes("recherche") == ["perk : Frénésie", "+Saladin", '"Bannière de Fer"'] and saisie("recherche") == "fusil")
    pg.locator("[data-texte-en-cours]").click()
    ok("morceau en cours : perk:Fré reste dans le champ sans étiquette", etiquettes("recherche") == [] and saisie("recherche") == "perk:Fré")
    for index, attendues in enumerate((["+Saladin", '"Bannière de Fer"'], ["perk : Frénésie", '"Bannière de Fer"'], ["perk : Frénésie", "+Saladin"])):
        pg.locator("[data-texte-termine]").click()
        champ("recherche").locator(f'[data-etiquette="e{index}"] button').click()
        ok(f"× de l'étiquette e{index} : elle est retirée et les autres conservées", etiquettes("recherche") == attendues and saisie("recherche") == "fusil", (etiquettes("recherche"), saisie("recherche")))
    pg.locator("[data-texte-sans-libre]").click()
    champ("recherche").locator("input").focus(); pg.keyboard.press("Backspace")
    ok("retour arrière dans un champ vide retire la dernière étiquette", etiquettes("recherche") == ["perk : Frénésie"] and "+Saladin" not in etat()["texte"], etat()["texte"])

    ok("clés rubrique seules : perk:x reste libre et seule +Saladin est étiquetée", etiquettes("recherche-rubrique") == ["+Saladin"] and saisie("recherche-rubrique") == "perk:x", (etiquettes("recherche-rubrique"), saisie("recherche-rubrique")))
    champ("recherche-rubrique").locator('[data-etiquette="e0"] button').click()
    ok("relecture PR #143 : le × retire +Saladin et garde perk:x", etiquettes("recherche-rubrique") == [] and saisie("recherche-rubrique") == "perk:x" and etat()["texteRubrique"] == "perk:x", etat()["texteRubrique"])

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

    pg.set_viewport_size({"width": 380, "height": 900})
    bouton("long").scroll_into_view_if_needed(); bouton("long").click()
    boite = menu("long").locator('[role="listbox"]').bounding_box()
    ok("à 380 px, la liste ouverte reste dans l'écran et la page ne déborde pas", boite and boite["x"] >= 0 and boite["x"] + boite["width"] <= 380 and pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), boite)
    ok("aucune erreur JavaScript", not erreurs, erreurs[:3])
    nav.close()

print(f"\n{sum(res)}/{len(res)} contrôles réussis")
sys.exit(0 if all(res) else 1)
