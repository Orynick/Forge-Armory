# FR : ⚠️ AJOUT (26/12/2026, ergonomie lot C2, C2-6a, spec §2.6 case 22) - TEST D'INTERFACE de « Transférer vers » DANS LA FENÊTRE DÉTAILS (page `inventaire`, fausse API Bungie à état). Article II : même composant, même destinations, même appel, même confirmation. Depuis la racine du projet : python3 tests/ui/transfert-details.py
import glob, os, re, subprocess, sys
from playwright.sync_api import sync_playwright
racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "inventaire"], capture_output=True).returncode != 0: print("❌ construction de la page impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:420]) if (detail and not cond) else "")
URL = "file://" + racine + "/tests/ui/_sortie/inventaire.html"
PNG = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360f8cfc0f01f0005000201a5f645400000000049454e44ae426082")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    def ouvrir(params=""):
        pg = b.new_page(viewport={"width": 1280, "height": 900}); erreurs = []
        pg.on("pageerror", lambda e: erreurs.append(str(e))); pg.on("console", lambda m: erreurs.append(m.text) if m.type == "error" else None)
        pg.route("**/www.bungie.net/**", lambda r: r.fulfill(status=200, content_type="image/png", body=PNG))
        pg.goto(URL + params); pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(300)
        pg._erreurs = erreurs
        return pg
    NOMS = {"a1": "Arme A", "a2": "Arme A", "b1": "Arme B", "d1": "Arme D"}
    def ouvrir_details(pg, id):
        # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-4b) : la fenêtre s'ouvre depuis le vrai « Trouver un objet » (ExplorateurCompact, au-dessus du VRAI fournisseur partagé) : Où = Inventaire, Quoi = Armes, nom tapé dans le champ, clic sur la ligne de l'exemplaire.
        pg.locator('[data-groupe-compact=ou] [data-sous-menu=inventaire]').click()
        pg.locator('[data-groupe-compact=quoi] [data-sous-menu=armes]').click()
        pg.locator("[data-explorateur-compact] input[type=text]").fill(NOMS[id])
        pg.wait_for_selector(f'[data-compact-ligne="{id}"]', timeout=8000)
        pg.locator(f'[data-compact-ligne="{id}"]').locator("button").first.click()
        pg.wait_for_selector("[data-fenetre-details]"); pg.wait_for_timeout(300)
        return pg.locator("[data-fenetre-details]")
    appels = lambda pg: pg.evaluate("window.__bungie.appels.map(a => a.op + ':' + a.characterId + ':' + a.itemId)")
    modele = lambda pg: pg.evaluate("Object.fromEntries(Object.entries(window.__bungie.modele).map(([k,v]) => [k, v.endroit + (v.equipe ? '*' : '')]))")

    pg = ouvrir()
    # ---------- 1. présence, doré, place (après le séparateur, avant « Appliquer en jeu ») ----------
    fen = ouvrir_details(pg, "a2")   # « Arme A » au Coffre, non équipée
    tr = fen.locator('[data-transfert-bouton="a2"]')
    ok("fenêtre Détails d'un objet possédé non équipé (a2, au Coffre) : « Transférer vers » est PRÉSENT et DORÉ (variante enjeu)", tr.count() == 1 and "fa-eq--enjeu" in (tr.get_attribute("class") or ""), tr.get_attribute("class"))
    # simule une perk pour faire apparaître « Appliquer en jeu », puis vérifie l'ordre dans la ligne d'actions
    fen.locator("[data-perk]").first.click(); pg.wait_for_timeout(200)
    ordre = pg.evaluate("""() => { const ligne = document.querySelector('[data-fenetre-details] [data-ligne-actions]'); const els = [...ligne.children]; return { sep: els.findIndex(e => e.classList?.contains('fa-separateur')), tr: els.findIndex(e => e.hasAttribute?.('data-transfert-bouton')), app: els.findIndex(e => e.querySelector?.('[data-appliquer-en-jeu]') || e.hasAttribute?.('data-appliquer-en-jeu')) }; }""")
    ok("dans la ligne d'actions : séparateur < « Transférer vers » < « Appliquer en jeu » (règle du lot B : actions en jeu à la fin)", ordre["sep"] >= 0 and ordre["tr"] > ordre["sep"] and (ordre["app"] == -1 or ordre["tr"] < ordre["app"]), ordre)
    pg.keyboard.press("Escape"); pg.mouse.click(5, 5); pg.wait_for_timeout(150)

    # ---------- 2. transfert réussi depuis la fenêtre : destinations, confirmation, appel unique, bandeau ----------
    fen = ouvrir_details(pg, "a2")
    tr = fen.locator('[data-transfert-bouton="a2"]')
    tr.click(); pg.wait_for_timeout(150)
    opts = pg.evaluate("[...document.querySelectorAll('[data-fenetre-details] [data-transfert] button')].map(x => x.textContent.trim())")
    ok("destinations depuis le Coffre : Chasseur, Titan, Arcaniste (même liste que Mon Inventaire)", opts == ["Chasseur", "Titan", "Arcaniste"], opts)
    pg.locator("[data-fenetre-details] [data-transfert] button", has_text=re.compile("^Titan$")).click(); pg.wait_for_timeout(100)
    txt = fen.locator("[data-transfert]").inner_text()
    ok("la CONFIRMATION existante (inchangée, Article II) nomme l'objet, le départ et l'arrivée ; aucun appel avant « Confirmer »", "Arme A" in txt and "le Coffre → le Titan" in txt and appels(pg) == [], [txt, appels(pg)])
    pg.get_by_role("button", name="Confirmer").click(); pg.wait_for_timeout(500)
    bandeau = fen.locator("[data-message-transfert-details]")
    ok("« Confirmer » → UN seul appel (tirer vers le Titan), l'objet est chez le Titan dans l'API, et le bandeau de la FENÊTRE annonce ✅ « Arme A » — … le Coffre → le Titan", appels(pg) == ["tirer:id-titan:a2"] and modele(pg)["a2"] == "titan" and "✅" in bandeau.inner_text() and "le Coffre → le Titan" in bandeau.inner_text(), [appels(pg), modele(pg), bandeau.all_inner_texts()])
    # ---------- 3. après le transfert : nouvelles destinations (plus l'ancien lieu, l'origine de départ proposée) ----------
    tr.click(); pg.wait_for_timeout(150)
    opts2 = pg.evaluate("[...document.querySelectorAll('[data-fenetre-details] [data-transfert] button')].map(x => x.textContent.trim())")
    ok("après le transfert, la fenêtre montre toujours le même objet et propose Chasseur, Arcaniste, COFFRE (plus le Titan où il est ; l'origine de départ est proposée)", opts2 == ["Chasseur", "Arcaniste", "Coffre"], opts2)
    tr.click(); pg.wait_for_timeout(100)   # referme le panneau de destinations
    pg.keyboard.press("Escape"); pg.mouse.click(5, 5); pg.wait_for_timeout(150)

    # ---------- 4. un seul transfert à la fois : bouton grisé pendant ----------
    pg.evaluate("window.__bungie.delai = 900")
    fen = ouvrir_details(pg, "d1")   # au Coffre
    fen.locator('[data-transfert-bouton="d1"]').click(); pg.wait_for_timeout(100)
    pg.locator("[data-fenetre-details] [data-transfert] button", has_text=re.compile("^Chasseur$")).click(); pg.wait_for_timeout(80)
    pg.get_by_role("button", name="Confirmer").click(); pg.wait_for_timeout(250)
    ok("PENDANT le transfert : le bouton de la fenêtre est grisé (bloque, un seul à la fois)", fen.locator('[data-transfert-bouton="d1"]').is_disabled())
    pg.wait_for_function("document.querySelector('[data-fenetre-details] [data-message-transfert-details]')?.textContent?.includes('Transféré')", timeout=8000)
    pg.evaluate("window.__bungie.delai = 0"); pg.wait_for_timeout(200)
    ok("après le transfert, le bouton est de nouveau actif", not fen.locator('[data-transfert-bouton="d1"]').is_disabled())
    pg.keyboard.press("Escape"); pg.mouse.click(5, 5); pg.wait_for_timeout(150)

    # ---------- 5. échec simulé : bandeau ⚠️ FA- dans la fenêtre ----------
    pg.evaluate("window.__bungie.echecs = ['DestinyNoRoomInDestination']")
    fen = ouvrir_details(pg, "b1")   # chez le Chasseur
    fen.locator('[data-transfert-bouton="b1"]').click(); pg.wait_for_timeout(100)
    pg.locator("[data-fenetre-details] [data-transfert] button", has_text=re.compile("^Titan$")).click(); pg.wait_for_timeout(80)
    pg.get_by_role("button", name="Confirmer").click(); pg.wait_for_timeout(600)
    bandeau = fen.locator("[data-message-transfert-details]")
    ok("ÉCHEC (plus de place) : le bandeau de la fenêtre porte le <MessageDefaut> FA-INV-02 (« Rien n'a été déplacé »), l'objet n'a pas bougé", bandeau.locator('[data-code-defaut="FA-INV-02"]').count() == 1 and "Rien n'a été déplacé" in bandeau.inner_text() and modele(pg)["b1"] == "chasseur", [bandeau.all_inner_texts(), modele(pg)])
    pg.evaluate("window.__bungie.echecs = []")
    pg.keyboard.press("Escape"); pg.mouse.click(5, 5); pg.wait_for_timeout(150)

    # ---------- 6. objet équipé : refus expliqué ----------
    fen = ouvrir_details(pg, "a1")   # équipée sur le Titan
    tr1 = fen.locator('[data-transfert-bouton="a1"]')
    ok("objet ÉQUIPÉ (a1) : le bouton est grisé avec l'explication « équipé » (comportement actuel de BoutonTransfert)", tr1.count() == 1 and tr1.is_disabled() and "équipé" in (tr1.get_attribute("title") or ""), tr1.get_attribute("title"))
    pg.keyboard.press("Escape"); pg.mouse.click(5, 5); pg.wait_for_timeout(150)
    ok("aucune erreur console pendant le scénario (page principale)", len(pg._erreurs) == 0, pg._erreurs[:3])
    pg.close()

    # ---------- 7. non connecté : pas de bouton ----------
    pg3 = ouvrir("?sansCompte=1&modele=1")
    fen3 = pg3.locator("[data-fenetre-details]")
    pg3.wait_for_selector("[data-fenetre-details]", timeout=8000); pg3.wait_for_timeout(300)
    ok("non connecté (`?sansCompte`) : la fenêtre Détails n'a PAS de bouton « Transférer vers »", fen3.count() == 1 and fen3.locator("[data-transfert-bouton]").count() == 0)
    ok("aucune erreur console (?sansCompte&modele)", len(pg3._erreurs) == 0, pg3._erreurs[:3])
    pg3.close()

    # ---------- 8. objet de Collection (pas d'itemInstanceId) : pas de bouton ----------
    pg4 = ouvrir("?modele=1")
    fen4 = pg4.locator("[data-fenetre-details]")
    pg4.wait_for_selector("[data-fenetre-details]", timeout=8000); pg4.wait_for_timeout(300)
    ok("objet de Collection (`?modele`, sans itemInstanceId) : la fenêtre s'ouvre, AUCUN bouton « Transférer vers »", fen4.count() == 1 and fen4.locator("[data-transfert-bouton]").count() == 0)
    ok("aucune erreur console (?modele)", len(pg4._erreurs) == 0, pg4._erreurs[:3])
    pg4.close()

    # ---------- 9. inventaire partagé : relecture après le transfert (marquerPerime) ----------
    # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-4b) : `?partage` est implicite désormais (le VRAI fournisseur est toujours monté hors ?modele/?fenetre=) ; la fenêtre s'ouvre depuis ExplorateurCompact, chargement auto.
    pg5 = ouvrir("?partage=1")
    lectures_avant = pg5.evaluate("window.__lecturesInventaire ?? 0")
    fen5 = ouvrir_details(pg5, "a2")
    fen5.locator('[data-transfert-bouton="a2"]').click(); pg5.wait_for_timeout(120)
    pg5.locator("[data-fenetre-details] [data-transfert] button", has_text=re.compile("^Titan$")).click(); pg5.wait_for_timeout(80)
    pg5.get_by_role("button", name="Confirmer").click(); pg5.wait_for_timeout(400)
    # FR : en mode partagé, la relecture async fait changer la ligne de section (la fenêtre de la ligne se démonte) : on vérifie le transfert et la relecture, le bandeau de la fenêtre étant couvert en mode local (contrôle 2). / EN: in shared mode, the async re-read moves the row (its window unmounts): we check the transfer and the re-read; the in-window banner is covered in local mode (control 2).
    ok("avec inventaire partagé : le transfert depuis la fenêtre réussit (un appel, objet chez le Titan dans l'API)", appels(pg5) == ["tirer:id-titan:a2"] and modele(pg5)["a2"] == "titan", [appels(pg5), modele(pg5)])
    pg5.wait_for_function("(window.__lecturesInventaire ?? 0) > %d" % lectures_avant, timeout=8000); pg5.wait_for_timeout(200)
    ok("l'inventaire partagé est RELU après le transfert (marquerPerime → __lecturesInventaire +1)", pg5.evaluate("window.__lecturesInventaire ?? 0") == lectures_avant + 1, [lectures_avant, pg5.evaluate("window.__lecturesInventaire ?? 0")])
    ok("aucune erreur console (?partage)", len(pg5._erreurs) == 0, pg5._erreurs[:3])
    pg5.close()

    # ---------- 10. relecture PR #153 : origine de la fenêtre à jour AVEC inventaire partagé ----------
    # ?fenetre=a2&partage=1 : fenêtre montée directement sur a2 (possédé, au Coffre), dans le VRAI fournisseur partagé : elle ne se démonte pas à la relecture.
    pg6 = ouvrir("?fenetre=a2&partage=1")
    pg6.wait_for_selector("[data-fenetre-details]", timeout=8000); pg6.wait_for_timeout(500)
    lect_avant = pg6.evaluate("window.__lecturesInventaire ?? 0")
    fen6 = pg6.locator("[data-fenetre-details]")
    fen6.locator('[data-transfert-bouton="a2"]').click(); pg6.wait_for_timeout(150)
    pg6.locator("[data-fenetre-details] [data-transfert] button", has_text=re.compile("^Titan$")).click(); pg6.wait_for_timeout(100)
    pg6.get_by_role("button", name="Confirmer").click(); pg6.wait_for_timeout(400)
    ok("fenêtre montée directement + partage : transfert réussi, bandeau ✅ DANS la fenêtre (elle ne se démonte pas)", fen6.locator("[data-message-transfert-details]").count() == 1 and "✅" in fen6.locator("[data-message-transfert-details]").inner_text() and modele(pg6)["a2"] == "titan", [fen6.locator("[data-message-transfert-details]").count(), appels(pg6), modele(pg6)])
    pg6.wait_for_function("(window.__lecturesInventaire ?? 0) > %d" % lect_avant, timeout=8000); pg6.wait_for_timeout(300)
    ok("la relecture partagée a bien eu lieu (__lecturesInventaire +1)", pg6.evaluate("window.__lecturesInventaire ?? 0") == lect_avant + 1, [lect_avant, pg6.evaluate("window.__lecturesInventaire ?? 0")])
    fen6.locator('[data-transfert-bouton="a2"]').click(); pg6.wait_for_timeout(200)   # rouvre « Transférer vers » DANS LA MÊME fenêtre
    opts6 = pg6.evaluate("[...document.querySelectorAll('[data-fenetre-details] [data-transfert] button')].map(x => x.textContent.trim())")
    ok("dans la MÊME fenêtre, après relecture : destinations = Chasseur, Arcaniste, Coffre (plus le Titan où l'objet est ; le Coffre, origine de départ, est proposé)", opts6 == ["Chasseur", "Arcaniste", "Coffre"], opts6)
    ok("aucune erreur console (?fenetre&partage)", len(pg6._erreurs) == 0, pg6._erreurs[:3])
    pg6.close()
    b.close()
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
