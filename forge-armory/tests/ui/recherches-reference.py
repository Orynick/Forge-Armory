# FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-0) - instantanés UI R11 à R14 et R16. Après C2-0, REGENERER_INSTANTANES=1 est INTERDIT sauf décision d'Ory consignée au DEVLOG ; sans cette variable, un instantané manquant fait échouer la série. / EN: ⚠️ ADDED (2026-12-24, ergonomics lot C2, C2-0) - UI snapshots R11 to R14 and R16. After C2-0, REGENERER_INSTANTANES=1 is FORBIDDEN unless Ory's decision is recorded in DEVLOG; without it, a missing snapshot fails the series.
import glob, json, os, subprocess, sys
from playwright.sync_api import sync_playwright

racine = os.getcwd()
CHEMIN = "tests/logique/instantanes/recherches-reference-ui.json"
REGENERER = os.environ.get("REGENERER_INSTANTANES") == "1"
if not REGENERER and not os.path.exists(CHEMIN):
    print(f"❌ Instantané absent : {CHEMIN}. Sa recréation silencieuse est interdite.")
    sys.exit(1)
if subprocess.run(["node", "tests/ui/build.mjs", "recherches-reference"], capture_output=True).returncode != 0:
    print("❌ construction de la page impossible")
    sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
URL = "file://" + racine + "/tests/ui/_sortie/recherches-reference.html"
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:700]) if (detail and not cond) else "")

references = []
erreurs = []
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    ctx = browser.new_context(viewport={"width": 1280, "height": 900})
    PNG = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000001e221bc330000000049454e44ae426082")
    ctx.route("**/www.bungie.net/**", lambda r: r.fulfill(status=200, content_type="image/png", body=PNG))

    def ouvrir(armures=False):
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: erreurs.append(str(e)))
        pg.goto(URL + "?inventaire=1&faconnees=1")
        pg.wait_for_function("window.__pret===true")
        pg.get_by_role("tab", name="Inventaire").click()
        if armures:
            pg.get_by_role("tab", name="Armures").click()
            pg.wait_for_selector("[data-armure-possedee]", timeout=8000)
        else:
            pg.wait_for_selector("[data-arme-possedee]", timeout=8000)
        pg.wait_for_timeout(250)
        return pg

    def cartes(pg, attribut):
        return pg.locator(f"[{attribut}]").evaluate_all("(elements, attr) => elements.map(e => ({ instance: e.getAttribute(attr), nom: e.querySelector('strong')?.textContent?.trim() ?? '' }))", attribut)

    def relever(id_ref, ou, entree, pg, attribut, total_avant):
        resultats = cartes(pg, attribut)
        references.append({"id": id_ref, "ou": ou, "entree": entree, "resultats": resultats, "ecartes": total_avant - len(resultats)})
        pg.close()

    # ⚠️ CHANGÉ (24/12/2026, C2-4a) : pilotage adapté au nouvel explorateur (champ à étiquettes, menus à puces, « Plus de filtres ») ; le champ `entree` et l'instantané ne changent pas.
    pg = ouvrir()
    total = len(cartes(pg, "data-arme-possedee"))
    panneau = pg.get_by_role("tabpanel", name="Inventaire")
    panneau.get_by_label("Rechercher une arme").fill("fusil")
    pg.wait_for_timeout(150)
    relever("R11", "Inventaire › Armes", {"texte": "fusil"}, pg, "data-arme-possedee", total)

    pg = ouvrir()
    total = len(cartes(pg, "data-arme-possedee"))
    panneau = pg.get_by_role("tabpanel", name="Inventaire")
    panneau.get_by_role("button", name="Plus de filtres").click()
    panneau.locator('[data-ligne-filtre="lieu"] [data-option="coffre"]').click()
    panneau.locator('[data-menu-choix="armes-element"] > button').click()
    panneau.locator('[data-menu-choix="armes-element"] [data-option="Solaire"]').click()
    pg.wait_for_timeout(150)
    relever("R12", "Inventaire › Armes", {"lieu": "coffre", "element": "solaire"}, pg, "data-arme-possedee", total)

    pg = ouvrir()
    total = len(cartes(pg, "data-arme-possedee"))
    panneau = pg.get_by_role("tabpanel", name="Inventaire")
    panneau.get_by_role("button", name="Plus de filtres").click()
    panneau.locator('[data-ligne-filtre="faconnee"] [data-option="faconnees"]').click()
    pg.wait_for_timeout(150)
    relever("R13", "Inventaire › Armes", {"seulementFaconnees": True}, pg, "data-arme-possedee", total)

    pg = ouvrir()
    total = len(cartes(pg, "data-arme-possedee"))
    pg.get_by_role("tabpanel", name="Inventaire").get_by_label("Rechercher une arme").fill("perk:Frénésie")
    pg.wait_for_timeout(200)
    relever("R14", "Inventaire › Armes", {"texte": "Frénésie", "perk": "frenesie", "perksTirees": True, "perksColonnesDifferentes": True}, pg, "data-arme-possedee", total)

    pg = ouvrir(armures=True)
    total = len(cartes(pg, "data-armure-possedee"))
    # ⚠️ CHANGÉ (26/12/2026, C2-5a) : nouveau champ commun « Rechercher une armure » (attendu inchangé).
    pg.get_by_role("tabpanel", name="Inventaire").get_by_label("Rechercher une armure", exact=True).fill("casque")
    pg.wait_for_timeout(150)
    relever("R16", "Inventaire › Armures", {"texte": "casque"}, pg, "data-armure-possedee", total)
    browser.close()

for reference in references:
    ok(f"{reference['id']} : au moins deux résultats ({len(reference['resultats'])})", len(reference["resultats"]) >= 2, reference["resultats"])
    ok(f"{reference['id']} : au moins un objet écarté ({reference['ecartes']})", reference["ecartes"] >= 1, reference["ecartes"])
ok("aucune erreur JavaScript pendant les cinq recherches", len(erreurs) == 0, erreurs[:3])
structure_valide = len(references) == 5 and all(r["resultats"] and len(r["resultats"]) >= 2 and r["ecartes"] >= 1 for r in references) and not erreurs
if REGENERER:
    if structure_valide:
        with open(CHEMIN, "w", encoding="utf-8") as f:
            json.dump({"references": references}, f, ensure_ascii=False, indent=2)
            f.write("\n")
    ok("instantané UI généré une fois sur le code actuel", structure_valide, CHEMIN)
else:
    with open(CHEMIN, encoding="utf-8") as f:
        instantane = json.load(f)
    for reference in references:
        attendu = next((r for r in instantane["references"] if r["id"] == reference["id"]), None)
        ok(f"{reference['id']} : résultat et ordre identiques à l'instantané", reference == attendu, {"obtenu": reference, "attendu": attendu})
    ok("instantané UI : exactement les mêmes références, sans ajout ni retrait", len(instantane["references"]) == len(references) and all(r["id"] == references[i]["id"] for i, r in enumerate(instantane["references"])), [r["id"] for r in instantane["references"]])

print(f"\n{sum(res)}/{len(res)} contrôles réussis")
sys.exit(0 if all(res) else 1)
