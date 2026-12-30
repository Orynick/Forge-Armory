# FR : ⚠️ AJOUT (26/12/2026, ergonomie lot C2, C2-5b) - TEST D'INTERFACE de la vue « Souhaits » de la Forge avec l'explorateur des armes (VRAI composant PageForge, faux Manifest, fixture `?souhaits` = 4 souhaits en localStorage). Depuis la racine du projet : python3 tests/ui/forge-souhaits.py  (construit la page lui-même).
import glob, json, os, subprocess, sys
from playwright.sync_api import sync_playwright
racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "forge"], capture_output=True).returncode != 0: print("❌ construction de la page impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:420]) if (detail and not cond) else "")
URL = "file://" + racine + "/tests/ui/_sortie/forge.html"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1150, "height": 900}, accept_downloads=True)
    erreurs = []
    PNG = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360f8cfc0f01f0005000201a5f645400000000049454e44ae426082")
    ctx.route("**/www.bungie.net/**", lambda r: r.fulfill(status=200, content_type="image/png", body=PNG))
    def ouvrir(params="?souhaits&sansCompte=1", largeur=1150, hauteur=900):
        pg = ctx.new_page() if (largeur, hauteur) == (1150, 900) else b.new_context(viewport={"width": largeur, "height": hauteur}, accept_downloads=True).new_page()
        pg.on("pageerror", lambda e: erreurs.append(str(e))); pg.on("console", lambda m: erreurs.append(m.text) if m.type == "error" else None)
        pg.goto(URL + params); pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(400)
        pg.get_by_role("tab", name="Souhaits").click(); pg.wait_for_timeout(150)
        pg.wait_for_selector("[data-vue-souhaits] [data-carte-souhait]", timeout=8000); pg.wait_for_timeout(400)   # ⚠️ le catalogue se construit en tâche de fond : on attend qu'il soit prêt pour les menus
        return pg
    pg = ouvrir()
    sou = pg.locator("[data-vue-souhaits]")
    ex = sou.locator("[data-explorateur-forge]")
    champ = sou.get_by_label("Rechercher une arme", exact=True)
    cartes = lambda: sou.locator("[data-carte-souhait]").count()
    ids_cartes = lambda: pg.evaluate("[...document.querySelectorAll('[data-vue-souhaits] [data-editer-souhait]')].map(e => e.dataset.editerSouhait)")
    sections = lambda: pg.evaluate("[...document.querySelectorAll('[data-vue-souhaits] [data-categorie-souhaits]')].map(s => [s.dataset.categorieSouhaits, s.querySelector('h4').textContent.trim()])")
    barre = lambda: ex.locator("[data-barre-resultat]").inner_text().strip()
    def ouvrir_plus():
        if sou.locator(".fa-plus-de-filtres__panneau").count() == 0:
            sou.get_by_role("button", name="Plus de filtres").click()
        sou.locator(".fa-plus-de-filtres__panneau").first.wait_for(state="visible", timeout=5000)
    def menu_choisir(id, option):
        if sou.locator(f'[data-menu-choix="{id}"]').get_attribute("data-menu-ouvert") != "true":
            sou.locator(f'[data-menu-choix="{id}"] > button').click(); pg.wait_for_timeout(80)
        sou.locator(f'[data-menu-choix="{id}"] [data-option="{option}"]').click(); pg.wait_for_timeout(120)
    def selection(nom): return pg.get_by_role("tab", name=nom, exact=True).get_attribute("aria-selected")

    # ---------- 1. au repos : écran identique à avant (3 sections, compteurs, ordre), + l'explorateur au-dessus ----------
    ok("au repos : 3 sections dans l'ordre cinétique → énergie → lourde, compteurs (1)/(2)/(1), 4 cartes dans l'ordre s1, s2, s4, s3 (ordre de classerSouhaits, pas alphabétique)", sections() == [["cinetique", "Armes cinétiques (1)"], ["energie", "Armes énergétiques (2)"], ["lourde", "Armes lourdes (1)"]] and ids_cartes() == ["s1", "s2", "s4", "s3"] and cartes() == 4, [sections(), ids_cartes()])
    ok("l'explorateur est au-dessus des sections : un seul champ, placeholder « Nom, type ou perk… », AUCUN <select> dans la zone de filtres", ex.count() == 1 and ex.locator("input").count() == 1 and champ.get_attribute("placeholder") == "Nom, type ou perk…" and ex.locator("select").count() == 0, [ex.count(), ex.locator("input").count(), champ.get_attribute("placeholder")])
    ok("barre de résultat au repos : « 4 armes sur 4 dans vos Souhaits »", barre() == "4 armes sur 4 dans vos Souhaits", barre())
    ouvrir_plus()
    lignes = pg.evaluate("[...document.querySelectorAll('[data-vue-souhaits] .fa-plus-de-filtres__ligne')].map(l => l.dataset.ligneFiltre)")
    ok("« Plus de filtres » a exactement UNE ligne : « colonnes »", lignes == ["colonnes"], lignes)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(100)

    # ---------- 2. mot libre : filtre + section vide masquée + compteur suit ----------
    champ.fill("arc"); pg.wait_for_timeout(200)
    ok("mot libre « arc » : 1 carte (s1 « Arc d'essai »), seule la section cinétique reste avec compteur (1), barre « 1 arme sur 4 dans vos Souhaits »", cartes() == 1 and sections() == [["cinetique", "Armes cinétiques (1)"]] and ids_cartes() == ["s1"] and barre() == "1 arme sur 4 dans vos Souhaits", [cartes(), sections(), barre()])
    champ.fill(""); pg.wait_for_timeout(150)
    ok("champ vidé : retour au repos (3 sections, 4 cartes)", cartes() == 4 and len(sections()) == 3, [cartes(), sections()])

    # ---------- 3. élément: ⇄ menu Élément ----------
    champ.fill("élément:Solaire "); pg.wait_for_timeout(200)
    menu_el = sou.locator('[data-menu-choix="armes-element"] > button').inner_text()
    ok("« élément:Solaire » tapé allume le menu Élément et ne garde que s2 + s4 (section énergie seule, compteur (2))", "Solaire" in menu_el and cartes() == 2 and sections() == [["energie", "Armes énergétiques (2)"]] and ids_cartes() == ["s2", "s4"], [menu_el, cartes(), sections(), ids_cartes()])
    sou.locator("[data-etiquette] button").first.click(); pg.wait_for_timeout(150)
    ok("étiquette retirée par « × » : menu Éteint, 4 cartes de retour", "Solaire" not in sou.locator('[data-menu-choix="armes-element"] > button').inner_text() and cartes() == 4, sou.locator('[data-menu-choix="armes-element"] > button').inner_text())
    menu_choisir("armes-element", "Solaire")
    ok("menu Élément → Solaire pose l'étiquette et filtre pareil (2 cartes, énergie seule)", cartes() == 2 and sections() == [["energie", "Armes énergétiques (2)"]] and sou.locator("[data-etiquette]").count() == 1, [cartes(), sections()])
    menu_choisir("armes-element", "__tous__")
    ok("menu Élément → tous : 4 cartes", cartes() == 4)

    # ---------- 4. étiquette perk: posée puis retirée par « × » ----------
    champ.fill('perk:"canon x" '); pg.wait_for_timeout(600)   # ⚠️ l'index des perks possibles se construit dès que le texte n'est pas vide
    ok("étiquette perk: « Canon X » (perk possible du modèle 5010) : posée, 1 seule carte (s4), barre « 1 arme sur 4 dans vos Souhaits »", sou.locator("[data-etiquette]").count() == 1 and cartes() == 1 and ids_cartes() == ["s4"] and barre() == "1 arme sur 4 dans vos Souhaits", [sou.locator("[data-etiquette]").count(), ids_cartes(), barre()])
    sou.locator("[data-etiquette] button").first.click(); pg.wait_for_timeout(200)
    ok("étiquette perk: retirée par « × » : plus d'étiquette, 4 cartes de retour", sou.locator("[data-etiquette]").count() == 0 and cartes() == 4, [sou.locator("[data-etiquette]").count(), cartes()])

    # ---------- 5. aucun résultat ----------
    champ.fill("zzz"); pg.wait_for_timeout(200)
    ok("aucun résultat : message « Aucun objet ne correspond. », barre « Aucune arme sur 4 dans vos Souhaits », TOUTES les sections masquées", "Aucun objet ne correspond." in ex.inner_text() and barre() == "Aucune arme sur 4 dans vos Souhaits" and sou.locator("[data-categorie-souhaits]").count() == 0, [barre(), sou.locator("[data-categorie-souhaits]").count()])

    # ---------- 6. « ✕ Tout effacer » rend le repos sans changer Où ni Quoi ----------
    ex.locator("[data-tout-effacer]").first.click(); pg.wait_for_timeout(200)
    ok("« ✕ Tout effacer » : champ vidé, 3 sections, compteurs (1)/(2)/(1), 4 cartes ; Où = Souhaits et Quoi = Armes inchangés, « Armures » toujours grisé", champ.input_value() == "" and sections() == [["cinetique", "Armes cinétiques (1)"], ["energie", "Armes énergétiques (2)"], ["lourde", "Armes lourdes (1)"]] and cartes() == 4 and selection("Souhaits") == "true" and selection("Armes") == "true" and pg.get_by_role("tab", name="Armures").get_attribute("aria-disabled") == "true", [sections(), selection("Souhaits"), selection("Armes")])

    # ---------- 7. les cartes ne changent pas ----------
    ok("cartes inchangées : pastilles de perks visées (5 au total : s1×1, s2×2, s3×1, s4×1), ligne de possession, AUCUNE ligne data-perks-trouves sur les cartes de Souhaits", sou.locator("[data-perk-visee]").count() == 5 and sou.locator("[data-possession-souhait]").count() == 4 and sou.locator("[data-perks-trouves]").count() == 0, [sou.locator("[data-perk-visee]").count(), sou.locator("[data-possession-souhait]").count()])
    sou.locator('[data-editer-souhait="s2"]').click(); pg.wait_for_timeout(200)
    ok("édition d'une perk visée : l'éditeur s'ouvre toujours (MenuChoix par colonne)", sou.locator("[data-editeur-perks]").count() == 1 and sou.locator("[data-editeur-perks] [data-menu-choix]").count() > 0, sou.locator("[data-editeur-perks]").count())
    sou.locator('[data-editer-souhait="s2"]').click(); pg.wait_for_timeout(150)
    sou.locator('[data-retirer-souhait="s3"]').click(); pg.wait_for_timeout(200)
    fenetre = pg.locator('div[role="dialog"]')
    ok("« Retirer » demande TOUJOURS confirmation (fenêtre avec le nom de l'arme), sans confirmer la carte reste", fenetre.count() == 1 and "Lance-roquettes d'essai" in fenetre.inner_text() and cartes() == 4, fenetre.inner_text()[:120] if fenetre.count() else None)
    fenetre.get_by_role("button", name="Annuler").click(); pg.wait_for_timeout(200)
    ok("annulation : la fenêtre se ferme, le souhait est toujours là", pg.locator('div[role="dialog"]').count() == 0 and cartes() == 4, cartes())

    # ---------- 8. export JSON garde TOUTE la liste, filtre actif ----------
    champ.fill("arc"); pg.wait_for_timeout(200)
    with pg.expect_download() as dl:
        sou.locator("[data-exporter-souhaits]").click()
    contenu = json.loads(open(dl.value.path(), encoding="utf-8").read())
    ok("avec le filtre « arc » actif, l'export JSON contient bien les 4 souhaits (le filtre sert à chercher, pas à exporter)", cartes() == 1 and [s["id"] for s in contenu["souhaits"]] == ["s1", "s2", "s3", "s4"], [cartes(), [s["id"] for s in contenu["souhaits"]]])
    champ.fill(""); pg.wait_for_timeout(150)

    # ---------- 10. relecture PR #152 : l'index des perks est COMPLÉTÉ quand la liste grandit ----------
    champ.fill('perk:"canon x" '); pg.wait_for_timeout(600)   # ⚠️ l'index est construit sur les 4 souhaits du moment
    ok("perk: « Canon X » : s4 seul (l'index est construit sur les 4 souhaits)", cartes() == 1 and ids_cartes() == ["s4"], [cartes(), ids_cartes()])
    sou.locator("[data-etiquette] button").first.click(); pg.wait_for_timeout(200)   # ⚠️ une étiquette posée se retire par son « × », pas par fill("")
    pg.evaluate("""() => { const cle = 'forge-armory.souhaits.v1'; const s = JSON.parse(localStorage.getItem(cle)); s.souhaits.push({ id: 's5', hashArme: 5020, nomArme: "Mesure corrective d'essai", categorie: 'energie', perksVisées: { 2: 7221 }, ajouteLe: '2026-12-26T01:00:00.000Z' }); localStorage.setItem(cle, JSON.stringify(s)); window.dispatchEvent(new Event('forge-armory-souhaits-modifies')); }""")
    pg.wait_for_timeout(400)
    ok("5e souhait ajouté en direct (modèle 5020 « Mesure corrective d'essai », hors de la liste) : 5 cartes, section énergie au compteur (3)", cartes() == 5 and sections() == [["cinetique", "Armes cinétiques (1)"], ["energie", "Armes énergétiques (3)"], ["lourde", "Armes lourdes (1)"]] and ids_cartes() == ["s1", "s2", "s4", "s5", "s3"], [cartes(), sections(), ids_cartes()])
    champ.fill('perk:"rainurage polygonal" '); pg.wait_for_timeout(600)   # perk que SEUL le nouveau modèle 5020 porte
    ok("perk: « Rainurage polygonal » (seul le NOUVEAU modèle 5020 la porte) : le nouveau souhait s5 est affiché (index complété)", cartes() == 1 and ids_cartes() == ["s5"], [cartes(), ids_cartes()])
    champ.fill(""); pg.wait_for_timeout(150)
    pg.close()

    # ---------- 11. C2-6b : mot libre ANGLAIS d'une perk possible (index fusionné FR+EN, 5e souhait s6 sur 5103 « Devour ») ----------
    pg = ouvrir("?souhaits&reference=1&anglais=1&sansCompte=1")
    sou = pg.locator("[data-vue-souhaits]"); ex = sou.locator("[data-explorateur-forge]"); champ = sou.get_by_label("Rechercher une arme", exact=True)   # ⚠️ on rebranche les helpers (lambdas à liaison tardive) sur la nouvelle page
    ok("C2-6b, au repos : 5 souhaits (s6 ajouté), barre « 5 armes sur 5 dans vos Souhaits »", cartes() == 5 and barre() == "5 armes sur 5 dans vos Souhaits", [cartes(), barre()])
    champ.fill("devour"); pg.wait_for_timeout(500)   # ⚠️ « Devour » = nom anglais de la perk 6503, portée par le seul modèle 5103 (s6)
    ok("ANGLAIS PERKS, Souhaits : le mot libre « devour » ne trouve que s6 (modèle 5103, perk 6503 « Dévoration » = « Devour »), barre « 1 arme sur 5 dans vos Souhaits »", cartes() == 1 and ids_cartes() == ["s6"] and barre() == "1 arme sur 5 dans vos Souhaits", [cartes(), ids_cartes(), barre()])
    pg.close()

    # ---------- 12. C2-6b relecture PR #154 : base anglaise arrivée EN RETARD (après la construction de l'index FR) ----------
    pg = ouvrir("?souhaits&reference=1&anglaisEnRetard=1&sansCompte=1")
    sou = pg.locator("[data-vue-souhaits]"); ex = sou.locator("[data-explorateur-forge]"); champ = sou.get_by_label("Rechercher une arme", exact=True)
    champ.fill("perk:dévoration "); pg.wait_for_timeout(600)   # ⚠️ construit l'index FR SEUL (dbEn pas encore arrivée)
    sou.locator("[data-etiquette] button").first.click(); pg.wait_for_timeout(200)   # ⚠️ on RETIRE l'étiquette (son « × »), sinon elle s'ajoute au mot suivant
    pg.evaluate("window.__chargerAnglais()"); pg.wait_for_timeout(700)   # ⚠️ la base anglaise arrive APRÈS l'index FR
    champ.fill("devour"); pg.wait_for_timeout(500)
    ok("ANGLAIS EN RETARD, Souhaits : « devour » trouve s6 même si dbEn est arrivée après l'index FR", cartes() == 1 and ids_cartes() == ["s6"], [cartes(), ids_cartes()])
    pg.close()

    # ---------- 9. liste vide : pas d'explorateur, message seul ----------
    # FR : on ouvre SANS `?souhaits` (qui réinjecterait la fixture), après avoir vidé le localStorage partagé du contexte. / EN: open WITHOUT `?souhaits` (which would re-inject the fixture), after clearing the context's shared localStorage.
    pg2 = ctx.new_page()
    pg2.on("pageerror", lambda e: erreurs.append(str(e)))
    pg2.goto(URL + "?sansCompte=1"); pg2.wait_for_function("window.__pret===true"); pg2.wait_for_timeout(200)
    pg2.evaluate("localStorage.removeItem('forge-armory.souhaits.v1')"); pg2.reload(); pg2.wait_for_function("window.__pret===true"); pg2.wait_for_timeout(300)
    pg2.get_by_role("tab", name="Souhaits").click(); pg2.wait_for_selector("[data-vue-souhaits]", timeout=8000); pg2.wait_for_timeout(300)
    ok("liste vide : aucun explorateur, le message « Aucun souhait pour l'instant » reste seul", pg2.locator("[data-vue-souhaits] [data-explorateur-forge]").count() == 0 and "Aucun souhait pour l'instant." in pg2.locator("[data-vue-souhaits]").inner_text() and pg2.locator("[data-vue-souhaits] [data-carte-souhait]").count() == 0, pg2.locator("[data-vue-souhaits]").inner_text()[:150])
    pg2.close()

    # ---------- C2-11 (28/12/2026) : Souhaits — une suggestion de perk posée au clic garde ses ACCENTS ----------
    pg3 = ouvrir("?souhaits&sansCompte=1&reference=1")   # s6 = 5103, perk visée 6503 « Dévoration » (accentuée)
    sou3 = pg3.locator("[data-vue-souhaits]")
    champ3 = sou3.get_by_label("Rechercher une arme", exact=True)
    champ3.type("perk:Dé", delay=50)
    pg3.wait_for_timeout(300); pg3.wait_for_selector("[data-progression-index-perks]", state="detached", timeout=5000); pg3.wait_for_timeout(250)
    sug3 = sou3.locator("[data-suggestion]", has_text="Dévoration").first
    sug3.wait_for(state="visible", timeout=5000); sug3.click(); pg3.wait_for_timeout(250)
    ok("11.2 C2-11, Souhaits : suggestion « Dévoration » choisie au clic → étiquette « perk : Dévoration » (accentuée, avant : « perk : devoration »)", sou3.locator("[data-etiquette]").count() == 1 and "perk : Dévoration" in sou3.locator("[data-etiquette]").first.inner_text(), sou3.locator("[data-etiquette]").all_inner_texts())
    pg3.close()

    ok("aucune erreur dans la console du navigateur pendant tout le scénario", len(erreurs) == 0, erreurs[:3])
    b.close()
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
