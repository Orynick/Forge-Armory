# FR : ⚠️ AJOUT (13/10/2026, v0.4.3) - NON-RÉGRESSION de la popup « DÉTAILS » de l'Inventaire (critère 10 de la spécification de la Forge : « le tri des colonnes est conforme à la logique documentée, sans régression dans la pop-up Détails »). VRAI composant `SelecteurInventaire`, qui utilise désormais les règles d'ordre et d'étiquette PARTAGÉES
# avec la Forge (`colonnesArme.ts`) : colonnes dans l'ordre des prises, mods connus EN BAS sous le nom « Mods utilisables », colonnes cosmétiques masquées, « Colonne N » = numéro de prise + 1. Depuis la racine : python3 tests/ui/detail-popup.py
import glob, os, subprocess, sys
from playwright.sync_api import sync_playwright
racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "inventaire"], capture_output=True).returncode != 0: print("❌ construction de la page impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:400]) if (detail and not cond) else "")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    pg = b.new_page(viewport={"width": 1280, "height": 900}); erreurs = []
    pg.on("pageerror", lambda e: erreurs.append(str(e)))
    pg.route("**/www.bungie.net/**", lambda r: r.fulfill(status=200, content_type="image/png", body=bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360f8cfc0f01f0005000201a5f645400000000049454e44ae426082")))
    pg.goto("file://" + racine + "/tests/ui/_sortie/inventaire.html"); pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(300)
    def ouvrir_details_compact(id, nom, quoi="armes"):
        # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-4b) : la fenêtre s'ouvre depuis le vrai « Trouver un objet » (ExplorateurCompact) : Où = Inventaire, Quoi = Armes/Armures, nom tapé dans le champ, clic sur la ligne de l'exemplaire.
        pg.locator('[data-groupe-compact=ou] [data-sous-menu=inventaire]').click()
        pg.locator(f'[data-groupe-compact=quoi] [data-sous-menu={quoi}]').click()
        pg.locator("[data-explorateur-compact] input[type=text]").fill(nom)
        pg.wait_for_selector(f'[data-compact-ligne="{id}"]', timeout=8000)
        pg.locator(f'[data-compact-ligne="{id}"]').locator("button").first.click()
        pg.wait_for_selector("[data-fenetre-details]"); pg.wait_for_timeout(300)
    # l'arme 111 (« Arme A ») porte les colonnes de l'arme d'essai : on ouvre SES « Détails » (l'exemplaire a2, une copie de 111 rangée au Coffre)
    ouvrir_details_compact("a2", "Arme A", "armes")
    etiquettes = pg.evaluate("[...document.querySelectorAll('strong')].map(e => e.textContent.trim()).filter(t => /^(Colonne \\d+|Mods utilisables)$/.test(t))")
    ok("popup Détails de l'Inventaire : colonnes « Colonne 1 » à « Colonne 4 » dans l'ordre des prises, puis « Mods utilisables » EN BAS (mods jamais masqués, seulement reléguées)", etiquettes == ["Colonne 1", "Colonne 2", "Colonne 3", "Colonne 4", "Mods utilisables"], etiquettes)
    texte = pg.inner_text("body")
    ok("les options de chaque colonne sont toutes là (armature, canons, chargeurs, traits, mods)", all(n in texte for n in ["Armature adaptative", "Canon A", "Canon B", "Chargeur A", "Chargeur B", "Trait 1a", "Trait 1b", "Trait 1c", "Crosse de contrepoids", "Poignée de sprint"]))
    ok("les colonnes cosmétiques (souvenir, compte-frags) restent MASQUÉES dans la popup : l'interrupteur de la Forge ne change rien ici", "Souvenir: Test" not in texte and "Compte-frags" not in texte)
    # « Arme B » (hash 222, chez le Chasseur) a ses MODS en prise 1, AVANT des colonnes de perks : seule une telle arme prouve le tri
    pg.keyboard.press("Escape"); pg.mouse.click(5, 5); pg.wait_for_timeout(150)
    ouvrir_details_compact("b1", "Arme B", "armes")   # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-4b)
    etiqB = pg.evaluate("[...document.querySelectorAll('strong')].map(e => e.textContent.trim()).filter(t => /^(Colonne \\d+|Mods utilisables)$/.test(t))")
    ok("popup Détails d'une arme dont les mods précèdent des colonnes de perks : « Colonne 1, Colonne 3, Colonne 4 » puis « Mods utilisables » EN BAS (le tri est bien appliqué, pas seulement présent)", "Mods utilisables" in etiqB and etiqB[-1] == "Mods utilisables" and "Colonne 3" in etiqB and etiqB.index("Colonne 3") < etiqB.index("Mods utilisables"), etiqB)
    # ---------- v0.4.9 : le bouton « Forge » de la fenêtre Détails (spécification du 12/10/2026, §1) ----------
    pg.keyboard.press("Escape"); pg.mouse.click(5, 5); pg.wait_for_timeout(150)
    ouvrir_details_compact("a2", "Arme A", "armes")   # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-4b)
    bouton = pg.get_by_role("button", name="Forge : choisir les perks de cette arme")
    ok("BOUTON FORGE (v0.4.9) : la fenêtre Détails d'une ARME possédée (« Arme A », exemplaire a2 du Coffre) propose « Forge : choisir les perks de cette arme »", bouton.count() == 1)
    bouton.click(); pg.wait_for_timeout(150)
    ok("un clic envoie cet exemplaire précis (a2) à la Forge, une seule fois", pg.evaluate("window.__forge") == ["a2"], pg.evaluate("window.__forge"))
    pg.keyboard.press("Escape"); pg.mouse.click(5, 5); pg.wait_for_timeout(150)
    ouvrir_details_compact("c1", "Casque C", "armures")   # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-4b) : l'armure se cherche avec Quoi = Armures
    bouton_a = pg.get_by_role("button", name="Forge : choisir les mods de cette armure")
    ok("BOUTON FORGE DES ARMURES (v0.4.12, spécification du 12/10/2026 : « le bouton Détails des armes et armures ») : la fenêtre Détails d'une ARMURE possédée (« Casque C », exemplaire c1) propose « Forge : choisir les mods de cette armure » ; le libellé des ARMES n'y est PAS", bouton_a.count() == 1 and pg.get_by_role("button", name="Forge : choisir les perks de cette arme").count() == 0)
    bouton_a.click(); pg.wait_for_timeout(150)
    ok("un clic envoie cette armure précise (c1) à la Forge, après l'arme (a2), une seule fois chacune", pg.evaluate("window.__forge") == ["a2", "c1"], pg.evaluate("window.__forge"))
    ok("aucune erreur JavaScript", len(erreurs) == 0, erreurs[:3])
    b.close()
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
