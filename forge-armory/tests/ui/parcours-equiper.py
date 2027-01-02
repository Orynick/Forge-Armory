# FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A12) - PARCOURS « équiper » : avec une perk simulée sur « Fusil à paliers » (w1, vrai clic sur `button[data-perk="6903"]` dans la fenêtre Détails), ouvrir « Appliquer en jeu » sur le faux compte : le texte dit « s'appliquent à votre compte Destiny 2 » (vouvoiement A1) et RIEN n'est envoyé tant que le bouton de confirmation n'est PAS cliqué : 0 appel d'écriture (`window.__ecrituresBungie`, compteur ajouté au faux Bungie en A12). Le bouton de confirmation n'est PAS cliqué. Page montée : le vrai « Trouver un objet » (`?parcours=equiper` → ExplorateurCompact au-dessus du VRAI InventairePartageProvider, faux Manifest + faux compte) — ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-6) : SelecteurInventaire n'est plus monté ; c'est l'explorateur qui passe db + membership à la fenêtre Détails, donc « Appliquer en jeu » fonctionne. Aucun appel réseau réel. Depuis la racine : python3 tests/ui/parcours-equiper.py   (le test construit lui-même la page)
# EN: "équiper" parcours: open « Appliquer en jeu » on the fake account: text « s'appliquent à votre compte Destiny 2 » (A1) and 0 write calls until the confirm button is clicked (which is NOT clicked).
import glob, os, subprocess, sys, traceback
from playwright.sync_api import sync_playwright
racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "parcours"], capture_output=True).returncode != 0: print("❌ construction impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:500]) if (detail and not cond) else "")
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
        q = b.new_context(viewport={"width": 1150, "height": 1000}).new_page()
        erreurs = []
        q.on("pageerror", lambda e: (erreurs.append(str(e)), print("PAGEERROR:", str(e)[:300])))
        q.goto("file://" + racine + "/tests/ui/_sortie/parcours.html?parcours=equiper")
        q.wait_for_function("window.__pret===true"); q.wait_for_timeout(400)
        # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-6) : la page monte le vrai « Trouver un objet » (ExplorateurCompact, VRAI fournisseur partagé lit sur la fausse API) : Où = Inventaire, Quoi = Armes, « Fusil à paliers » tapé → la ligne apparaît avec son lieu.
        q.locator('[data-groupe-compact=ou] [data-sous-menu=inventaire]').click(); q.wait_for_timeout(200)
        q.locator('[data-groupe-compact=quoi] [data-sous-menu=armes]').click()
        q.locator("[data-explorateur-compact] input[type=text]").fill("Fusil à paliers")
        ligne = q.locator("[data-compact-ligne]").filter(has_text="Fusil à paliers").first
        q.wait_for_selector("[data-compact-ligne]", timeout=8000); q.wait_for_timeout(400)
        ok("TROUVER UN OBJET : les objets possédés sont chargés (faux inventaire via le VRAI fournisseur) : la ligne « Fusil à paliers » (w1) apparaît, et son lieu affiché est le Titan", ligne.count() == 1 and ligne.get_attribute("data-compact-lieu") == "titan", [ligne.count(), ligne.get_attribute("data-compact-lieu")])
        ligne.locator("button").first.click()
        q.wait_for_selector('div[role="dialog"]', timeout=8000)
        ok("DÉTAILS : la fenêtre de « Fusil à paliers » s'ouvre (depuis la ligne du résultat)", "Fusil à paliers" in q.locator('div[role="dialog"]').inner_text())
        q.locator('div[role="dialog"] button[data-perk="6903"]').click()   # ⚠️ A12 : « Canon Y », ni équipée ni simulée — cliquer la perk réelle RETIRE la simulation
        q.wait_for_timeout(500)
        bouton_appliquer = q.locator('div[role="dialog"] [data-appliquer-en-jeu]')
        ok("DÉTAILS : avec une simulation active, le bouton « Appliquer en jeu » apparaît", bouton_appliquer.count() >= 1, q.locator('div[role="dialog"]').inner_text()[:200])
        bouton_appliquer.first.click()
        q.wait_for_selector("[data-confirmer-en-jeu]", timeout=8000)
        modale = q.locator('div[role="dialog"]').last
        ok("APPLIQUER EN JEU : le texte dit « s'appliquent à votre compte Destiny 2 » (vouvoiement A1)", "s'appliquent à votre compte Destiny 2" in modale.inner_text(), modale.inner_text()[:300])
        ok("SÉCURITÉ : AUCUNE écriture envoyée tant que la confirmation n'est pas cliquée (0 POST, window.__ecrituresBungie)", q.evaluate("window.__ecrituresBungie ?? 0") == 0, q.evaluate("window.__ecrituresBungie"))
        ok("la confirmation « Écrire cette prise en jeu » est bien présente (mais NON cliquée)", q.locator("[data-confirmer-en-jeu]").count() == 1)   # ⚠️ CHANGÉ (02/01/2027, nettoyage, N4c, Q8 = 2) : nouveau libellé pour 1 prise
        ok("le bouton de confirmation affiche EXACTEMENT « Écrire cette prise en jeu » (1 prise simulée)", q.locator("[data-confirmer-en-jeu]").inner_text().strip() == "Écrire cette prise en jeu", q.locator("[data-confirmer-en-jeu]").inner_text())   # ⚠️ AJOUT (02/01/2027, nettoyage, N4c)
        # ⚠️ AJOUT (15/12/2026, lot B, B1.3) : la fenêtre est dorée (.fa-encart--enjeu) ; « Annuler » la ferme et toujours 0 écriture.
        ok("APPLIQUER EN JEU : la fenêtre de confirmation est dorée (classe fa-encart--enjeu, plus de boîte Windows)", "fa-encart--enjeu" in (modale.get_attribute("class") or ""), modale.get_attribute("class"))
        modale.locator('button:has-text("Annuler")').click()
        q.wait_for_function("document.querySelectorAll('div[role=dialog].fa-encart--enjeu').length === 0", timeout=5000)
        ok("ANNULER : la fenêtre dorée se ferme et toujours 0 écriture chez Bungie", q.evaluate("window.__ecrituresBungie ?? 0") == 0, q.evaluate("window.__ecrituresBungie"))
        # ---------- ⚠️ AJOUT (17/12/2026, lot B, B12b) : même contrôle pour « Équiper en jeu » d'une CARTE DE LOAD-OUT ----------
        # (onglet Load-outs de l'appli complète `?parcours=connexion`) : un load-out SANS classe est semé dans le stockage local AVANT le chargement (add_init_script,
        # comme tests/ui/loadouts.py) → « Équiper en jeu » (1ᵉʳ bouton de la grille 3 + 3, `data-appliquer-en-jeu`) ouvre le choix du personnage (cartes `fa-carte`) ;
        # un clic sur un personnage ouvre la fenêtre dorée `fa-encart--enjeu` avec 0 écriture ; « Annuler » la ferme, toujours 0 écriture. La confirmation qui écrit N'EST JAMAIS cliquée. / EN: same check for a LOADOUT card's "Equip in game": seeded class-less loadout → character choice (fa-carte) → golden fa-encart--enjeu window with 0 writes; Cancel closes it, still 0 writes. The writing confirm is NEVER clicked.
        init_lo = (
            'const piece = { itemHash: 5010, itemInstanceId: "w1", nom: "Fusil à paliers", slot: "energie", stats: {}, perkHashes: [6901, 6912, 6921, 6931], isExotic: false, rarete: "Légendaire" };'
            'const build = { id: "b-loadout-equiper", nom: "Loadout Équiper", contexte: "neutre", subclass: { classe: null, element: null, subclassItemHash: 0, superHash: 0, aspectHashes: [0, 0], fragmentHashes: [0, 0, 0], meleeHash: 0, grenadeHash: 0, classeHash: 0, sautHash: 0 }, artifact: { perkCles: [] }, armes: [piece], armure: [] };'
            'localStorage.setItem("d2-build-analyzer.loadouts.v1", JSON.stringify([{ id: "l-equiper", nom: "Loadout Équiper", description: "", enregistreLe: "2026-12-17T10:00:00.000Z", build }]));'
        )
        ctx2 = b.new_context(viewport={"width": 1150, "height": 1000})
        q2 = ctx2.new_page()
        q2.on("pageerror", lambda e: (erreurs.append(str(e)), print("PAGEERROR:", str(e)[:300])))
        q2.add_init_script(init_lo)
        q2.goto("file://" + racine + "/tests/ui/_sortie/parcours.html?parcours=connexion")
        q2.wait_for_function("window.__pret===true"); q2.wait_for_timeout(400)
        q2.wait_for_function("(window.__lecturesInventaire ?? 0) >= 1", timeout=20000)   # compte + inventaire lus → personnages chargés
        q2.wait_for_timeout(800)
        q2.click('[data-vue="loadouts"]')
        q2.wait_for_selector("[data-carte-loadout]", timeout=10000); q2.wait_for_timeout(500)
        bouton_lo = q2.locator('[data-carte-loadout] [data-appliquer-en-jeu]').first
        ok("LOAD-OUT : la carte affiche « Équiper en jeu » (1ᵉʳ bouton de la grille, data-appliquer-en-jeu)", bouton_lo.count() == 1 and bouton_lo.is_visible(), q2.locator("[data-carte-loadout]").all_inner_texts())
        bouton_lo.click()
        q2.wait_for_selector('div[role="dialog"] .fa-carte', timeout=8000)
        cartes = q2.locator('div[role="dialog"] .fa-carte')
        ok("LOAD-OUT « Équiper en jeu » : le choix du personnage s'ouvre en cartes fa-carte (build sans classe)", cartes.count() >= 1, cartes.count())
        cartes.first.click()
        q2.wait_for_selector('div[role="dialog"].fa-encart--enjeu', timeout=8000)
        modale_lo = q2.locator('div[role="dialog"].fa-encart--enjeu').last
        ok("LOAD-OUT « Équiper en jeu » : la fenêtre dorée fa-encart--enjeu s'ouvre (bouton de confirmation aria-label=\"Équiper en jeu\" présent mais NON cliqué)", modale_lo.locator('button[aria-label="Équiper en jeu"]').count() == 1 and "Ceci modifie votre personnage dans Destiny 2" in modale_lo.inner_text(), modale_lo.inner_text()[:300])
        ok("SÉCURITÉ (load-out) : 0 écriture Bungie avant confirmation (window.__ecrituresBungie)", q2.evaluate("window.__ecrituresBungie ?? 0") == 0, q2.evaluate("window.__ecrituresBungie"))
        modale_lo.locator('button:has-text("Annuler")').click()
        q2.wait_for_function("document.querySelectorAll('div[role=dialog].fa-encart--enjeu').length === 0", timeout=5000)
        ok("ANNULER (load-out) : la fenêtre dorée se ferme et toujours 0 écriture chez Bungie", q2.evaluate("window.__ecrituresBungie ?? 0") == 0, q2.evaluate("window.__ecrituresBungie"))
        ctx2.close()
        ok("aucune erreur JavaScript", len(erreurs) == 0, erreurs[:3])
        b.close()
except Exception:
    traceback.print_exc(); res.append(False)
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
