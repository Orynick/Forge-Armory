# FR : ⚠️ AJOUT (12/10/2026, v0.4.2) - TEST D'INTERFACE de « TRANSFÉRER VERS » avec le VRAI enchaînement (bouton, module de déplacement, lecture du profil, appel de transfert) et une FAUSSE API BUNGIE À ÉTAT (`tests/ui/faux/bungie.ts`) qui applique vraiment les déplacements et refuse comme Bungie. Depuis la racine du projet :
#   python3 tests/ui/transfert.py        (construit la page elle-même)
# FR : ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-4b) - la page `inventaire.html` monte le vrai « Trouver un objet » (ExplorateurCompact, au-dessus du VRAI InventairePartageProvider) : « Transférer vers » se teste dans la FENÊTRE DÉTAILS ouverte depuis un résultat (Article II : même composant), et la mise à jour de l'écran se lit sur le lieu affiché par la ligne (`data-compact-lieu`), relu réellement après le transfert. / EN: transfer tested in the Details window opened from the real "Find an item".
import glob, os, re, subprocess, sys
from playwright.sync_api import sync_playwright
racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "inventaire"], capture_output=True).returncode != 0: print("❌ construction de la page impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:360]) if (detail and not cond) else "")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    pg = b.new_page(viewport={"width": 1280, "height": 900}); erreurs = []
    pg.on("pageerror", lambda e: erreurs.append(str(e))); pg.on("console", lambda m: erreurs.append(m.text) if m.type == "error" else None)
    pg.route("**/www.bungie.net/**", lambda r: r.fulfill(status=200, content_type="image/png", body=bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000001e221bc330000000049454e44ae426082")))   # ⚠️ AJOUT (01/01/2027, nettoyage, N4b-4b) : les icônes résolues par le VRAI listerObjetsPossedes pointent vers www.bungie.net
    pg.goto("file://" + racine + "/tests/ui/_sortie/inventaire.html"); pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(300)
    NOMS = {"a1": ("Arme A", "armes"), "a2": ("Arme A", "armes"), "b1": ("Arme B", "armes"), "c1": ("Casque C", "armures"), "d1": ("Arme D", "armes")}
    def ouvrir_fen(id):
        # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-4b) : la fenêtre s'ouvre depuis le vrai « Trouver un objet » : Où = Inventaire, Quoi = Armes/Armures, nom tapé dans le champ, clic sur la ligne de l'exemplaire.
        nom, quoi = NOMS[id]
        pg.locator('[data-groupe-compact=ou] [data-sous-menu=inventaire]').click()
        pg.locator(f'[data-groupe-compact=quoi] [data-sous-menu={quoi}]').click()
        pg.locator("[data-explorateur-compact] input[type=text]").fill(nom)
        pg.wait_for_selector(f'[data-compact-ligne="{id}"]', timeout=8000)
        pg.locator(f'[data-compact-ligne="{id}"]').locator("button").first.click()
        pg.wait_for_selector("[data-fenetre-details]"); pg.wait_for_timeout(300)
        return pg.locator("[data-fenetre-details]")
    def fermer_fen():
        pg.keyboard.press("Escape"); pg.mouse.click(5, 5); pg.wait_for_timeout(150)
    bouton = lambda i: pg.locator(f'[data-fenetre-details] [data-transfert-bouton="{i}"]')
    bandeau = lambda: pg.locator("[data-message-transfert-details]")
    modele = lambda: pg.evaluate("Object.fromEntries(Object.entries(window.__bungie.modele).map(([k,v]) => [k, v.endroit + (v.equipe ? '*' : '')]))")
    appels = lambda: pg.evaluate("window.__bungie.appels.map(a => a.op + ':' + a.characterId + ':' + a.itemId)")
    lieu_ligne = lambda i: pg.locator(f'[data-compact-ligne="{i}"]').get_attribute("data-compact-lieu")
    def options(fen, i):
        bouton(i).click(); pg.wait_for_timeout(150)
        return pg.evaluate("[...document.querySelectorAll('[data-fenetre-details] [data-transfert] button')].map(x => x.textContent.trim())")
    def choisir_et_confirmer(fen, i, libelle):
        bouton(i).click(); pg.wait_for_timeout(100)
        pg.locator("[data-fenetre-details] [data-transfert] button", has_text=re.compile(f"^{libelle}$")).click(); pg.wait_for_timeout(100)
        pg.get_by_role("button", name="Confirmer").click(); pg.wait_for_timeout(500)
    # ---------- 1. objet équipé ----------
    fen = ouvrir_fen("a1")
    ok("OBJET ÉQUIPÉ (« Arme A » du Titan, équipée) : le bouton « Transférer vers » de la fenêtre est GRISÉ et son infobulle explique pourquoi", bouton("a1").is_disabled() and "équipé" in (bouton("a1").get_attribute("title") or ""), bouton("a1").get_attribute("title"))
    fermer_fen()
    # ---------- 2. destinations d'une arme du Coffre ; annulation ----------
    fen = ouvrir_fen("a2")
    opts = options(fen, "a2")
    ok("une ARME du Coffre : les destinations sont Chasseur, Titan, Arcaniste (pas le Coffre où elle est déjà)", opts == ["Chasseur", "Titan", "Arcaniste"], opts)
    pg.locator("[data-fenetre-details] [data-transfert] button", has_text=re.compile("^Titan$")).click(); pg.wait_for_timeout(100)
    txt = pg.locator("[data-fenetre-details] [data-transfert]").inner_text()
    ok("après le choix, une CONFIRMATION est demandée, qui nomme l'objet, le départ et l'arrivée (« le Coffre → le Titan ») ; rien n'est encore envoyé", "Arme A" in txt and "le Coffre → le Titan" in txt and "deux opérations" not in txt and appels() == [], [txt, appels()])
    pg.get_by_role("button", name="Annuler").click(); pg.wait_for_timeout(100)
    ok("« Annuler » referme tout : aucun appel à Bungie, rien n'a bougé", pg.locator("[data-fenetre-details] [data-transfert]").count() == 0 and appels() == [] and modele()["a2"] == "coffre", [appels(), modele()])
    # ---------- 3. réussite directe : Coffre → Titan ----------
    choisir_et_confirmer(fen, "a2", "Titan")
    ok("Coffre → Titan : UN seul appel (tirer vers le Titan), l'objet est bien chez le Titan dans l'API, et le bandeau de la fenêtre annonce la réussite", appels() == ["tirer:id-titan:a2"] and modele()["a2"] == "titan" and "✅" in bandeau().inner_text() and "le Coffre → le Titan" in bandeau().inner_text(), [appels(), modele(), bandeau().all_inner_texts()])
    pg.wait_for_function("document.querySelector('[data-compact-ligne=\"a2\"]')?.getAttribute('data-compact-lieu') === 'titan'", timeout=8000); pg.wait_for_timeout(200)
    ok("l'ÉCRAN est mis à jour : la ligne du résultat « Trouver un objet » affiche maintenant le Titan (lieu relu réellement après le transfert, sans recharger)", lieu_ligne("a2") == "titan", lieu_ligne("a2"))   # ⚠️ CHANGÉ (01/01/2027, N4b-4b) : T — ExplorateurCompact affiche l'origine de l'exemplaire (data-compact-lieu) et le VRAI fournisseur relit après le transfert
    fermer_fen()
    # ---------- 4. d'un personnage à un autre : par le Coffre ----------
    fen = ouvrir_fen("b1")
    opts = options(fen, "b1")
    ok("une arme du Chasseur : destinations Titan, Arcaniste et Coffre", opts == ["Titan", "Arcaniste", "Coffre"], opts)
    pg.locator("[data-fenetre-details] [data-transfert] button", has_text=re.compile("^Arcaniste$")).click(); pg.wait_for_timeout(100)
    ok("Chasseur → Arcaniste : la confirmation PRÉVIENT du passage par le Coffre (deux opérations)", "en passant par le Coffre" in pg.locator("[data-fenetre-details] [data-transfert]").inner_text(), pg.locator("[data-fenetre-details] [data-transfert]").inner_text())
    pg.get_by_role("button", name="Confirmer").click(); pg.wait_for_timeout(600)
    pg.wait_for_function("document.querySelector('[data-compact-ligne=\"b1\"]')?.getAttribute('data-compact-lieu') === 'arcaniste'", timeout=8000)
    ok("Chasseur → Arcaniste : DEUX appels dans le bon ordre (envoyer au Coffre depuis le Chasseur, PUIS tirer vers l'Arcaniste), l'objet est chez l'Arcaniste, le bandeau le dit, et la ligne du résultat affiche l'Arcaniste", appels()[1:] == ["envoyer:id-chasseur:b1", "tirer:id-arcaniste:b1"] and modele()["b1"] == "arcaniste" and "en passant par le Coffre" in bandeau().inner_text() and lieu_ligne("b1") == "arcaniste", [appels(), modele(), lieu_ligne("b1")])
    fermer_fen()
    # ---------- 5. armure : propre à une classe ----------
    fen = ouvrir_fen("c1")
    opts = options(fen, "c1")
    ok("ARMURE d'Arcaniste portée par l'Arcaniste : la seule destination est le Coffre (une armure ne va pas chez un autre personnage)", opts == ["Coffre"], opts)
    pg.locator("[data-fenetre-details] [data-transfert] button", has_text=re.compile("^Coffre$")).click(); pg.wait_for_timeout(100); pg.get_by_role("button", name="Confirmer").click(); pg.wait_for_timeout(500)
    opts = options(fen, "c1")
    ok("l'armure est au Coffre ; depuis le Coffre, la SEULE destination est sa propre classe (Arcaniste), jamais le Titan ni le Chasseur", modele()["c1"] == "coffre" and opts == ["Arcaniste"], [modele()["c1"], opts])
    bouton("c1").click(); pg.wait_for_timeout(100)   # referme le panneau
    fermer_fen()
    # ---------- 6. échec à la première étape ----------
    pg.evaluate("window.__bungie.echecs = ['DestinyNoRoomInDestination']"); avant = len(appels())
    fen = ouvrir_fen("d1")
    choisir_et_confirmer(fen, "d1", "Titan")
    # ⚠️ CHANGÉ (15/12/2026, lot B, B7.3) : le bandeau d'échec est un <MessageDefaut> FA- (plus de ⚠️) ; « Rien n'a été déplacé » = champ « ce qui n'a pas bougé ».
    ok("ÉCHEC à la première étape (plus de place) : message clair, « Rien n'a été déplacé », l'objet est toujours au Coffre dans l'API ET sur la ligne du résultat", bandeau().locator('[data-code-defaut="FA-INV-02"]').count() == 1 and "Plus de place" in bandeau().inner_text() and "Rien n'a été déplacé" in bandeau().inner_text() and modele()["d1"] == "coffre" and lieu_ligne("d1") == "coffre" and len(appels()) == avant + 1, [bandeau().all_inner_texts(), modele()["d1"], lieu_ligne("d1")])   # ⚠️ CHANGÉ (01/01/2027, N4b-4b) : « à l'écran » = lieu de la ligne du résultat (T)
    fermer_fen()
    # ---------- 7. échec à la seconde étape ----------
    pg.evaluate("window.__bungie.echecs = [null, 'DestinyNoRoomInDestination']")
    fen = ouvrir_fen("a2")
    choisir_et_confirmer(fen, "a2", "Chasseur")
    # ⚠️ CHANGÉ (15/12/2026, lot B, B7.3) : FA-INV-07 (catalogue), « maintenant dans le Coffre » → « dans le Coffre ».
    ok("ÉCHEC à la SECONDE étape (Titan → Chasseur) : le bandeau dit que l'objet est maintenant dans le Coffre, l'API le confirme, et la ligne du résultat affiche le Coffre", bandeau().locator('[data-code-defaut="FA-INV-07"]').count() == 1 and "dans le Coffre" in bandeau().inner_text() and modele()["a2"] == "coffre" and lieu_ligne("a2") == "coffre", [bandeau().all_inner_texts(), modele()["a2"], lieu_ligne("a2")])   # ⚠️ CHANGÉ (01/01/2027, N4b-4b) : « à l'écran » = lieu de la ligne (T)
    fermer_fen()
    # ---------- 8. un seul transfert à la fois ----------
    pg.evaluate("window.__bungie.delai = 900")
    fen = ouvrir_fen("d1")
    bouton("d1").click(); pg.wait_for_timeout(80); pg.locator("[data-fenetre-details] [data-transfert] button", has_text=re.compile("^Chasseur$")).click(); pg.wait_for_timeout(80); pg.get_by_role("button", name="Confirmer").click(); pg.wait_for_timeout(250)
    # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-4b) : la clause « le bouton de TOUTES les autres lignes est grisé » est S et retirée (nommée dans la PR) : les lignes d'ExplorateurCompact n'ont pas de bouton de transfert (grep data-transfert-bouton dans ExplorateurCompact.tsx : aucun — le bouton n'existe que dans la fenêtre Détails, Article II).
    ok("PENDANT un transfert : « ⏳ Transfert en cours » est affiché dans la fenêtre et son bouton est grisé (un seul transfert à la fois)", fen.get_by_text("Transfert en cours").count() == 1 and bouton("d1").is_disabled(), [fen.get_by_text("Transfert en cours").count(), bouton("d1").is_disabled()])
    pg.wait_for_function("document.querySelectorAll('[data-message-transfert-details]').length === 1 && document.querySelector('[data-message-transfert-details]').textContent.includes('Transféré')", timeout=8000); pg.evaluate("window.__bungie.delai = 0"); pg.wait_for_timeout(300)
    ok("après le transfert, le bouton de la fenêtre est de nouveau actif", not bouton("d1").is_disabled() and modele()["d1"] == "chasseur")
    fermer_fen()
    # ---------- 9. l'objet a changé en jeu : la position RÉELLE prime ----------
    pg.wait_for_function("document.querySelector('[data-compact-ligne=\"d1\"]')?.getAttribute('data-compact-lieu') === 'chasseur'", timeout=8000); pg.wait_for_timeout(200)   # ⚠️ CHANGÉ (01/01/2027, N4b-4b) : attendre la relecture du provider avant de changer l'API
    pg.evaluate("window.__bungie.modele.d1 = { hash: 444, endroit: 'titan', equipe: true }"); avant = len(appels())
    fen = ouvrir_fen("d1")
    choisir_et_confirmer(fen, "d1", "Coffre")
    ok("l'objet est devenu ÉQUIPÉ en jeu alors que l'écran le croyait rangé : la position réelle est lue AVANT d'agir, le transfert est REFUSÉ avec l'explication, AUCUN appel de transfert n'est envoyé", "équipé" in bandeau().inner_text() and len(appels()) == avant and modele()["d1"] == "titan*", [bandeau().all_inner_texts(), len(appels()) - avant, modele()["d1"]])
    fermer_fen()
    # ---------- 10. session expirée ----------
    pg.evaluate("window.__bungie.sessionExpiree = true"); avant = len(appels())
    fen = ouvrir_fen("a2")
    choisir_et_confirmer(fen, "a2", "Titan")
    # ⚠️ CHANGÉ (15/12/2026, lot B, B7.3) : session expirée → <MessageDefaut> FA-CNX-01.
    ok("SESSION EXPIRÉE : le bandeau demande de se reconnecter, rien n'est déplacé, aucun appel de transfert", bandeau().locator('[data-code-defaut="FA-CNX-01"]').count() == 1 and "session Bungie a expiré" in bandeau().inner_text() and len(appels()) == avant and modele()["a2"] == "coffre", bandeau().all_inner_texts())
    pg.evaluate("window.__bungie.sessionExpiree = false")
    fermer_fen()
    # ---------- 11. console ----------
    # ⚠️ RETIRÉ (01/01/2027, nettoyage, N4b-4b) — contrôle S nommé : « ✕ Fermer retire le bandeau » : le bandeau de page `[data-bandeau-transfert]` (avec son ✕) n'existe que dans SelecteurInventaire (src/components/SelecteurInventaire.tsx:756-761) ; le bandeau de la fenêtre `[data-message-transfert-details]` (FenetreDetailsPiece.tsx:271-276) n'a pas de bouton fermer — la fenêtre se ferme par Échap/croix, ce qui est déjà testé ailleurs.
    ok("aucune erreur dans la console du navigateur pendant tout le scénario", len(erreurs) == 0, erreurs[:3])
    b.close()
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
