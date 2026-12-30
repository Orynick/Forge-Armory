# FR : ⚠️ AJOUT (29/10/2026, branche draft-mod-armures), OPTIMISEUR, ÉCRAN B (maquette validée par l'utilisateur) : TEST D'INTERFACE de `OptimiseurArmures` : état initial, objectifs (boutons et saisie), calcul, onglets des trois solutions, COHÉRENCE des totaux avec les pièces affichées, ce qui change en bleu, « Simuler » / « Annuler » (le magasin des simulations), « Ajouter à Mon Build », règles de l'EXOTIQUE (une seule, marque comprise) et de la DOCTRINE PRISMATIQUE, pièces écartées avec leur raison, classes, énergie libre, mémorisation des réglages, intégration à la Forge des armures. Depuis la racine : python3 tests/ui/optimiseur-ecran.py   (le test construit lui-même les pages)
# EN: ⚠️ ADDED - UI test of the optimizer screen.
import glob, json, os, re, subprocess, sys
from playwright.sync_api import sync_playwright
racine = os.getcwd()
for page in (["optimiseur"], ["resumebuild"]):   # ⚠️ 29/10/2026 : « resumebuild » aussi (le bouton de Mon Build) ; ⚠️ RETIRÉ (28/12/2026, C2-9b1) : « forge » — l'optimiseur n'est plus dans la Forge (voir forge.py et page-optimiseur.py)
    if subprocess.run(["node", "tests/ui/build.mjs", *page], capture_output=True).returncode != 0: print("❌ construction impossible :", page); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:700]) if (detail and not cond) else "")
PNG = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000001e221bc330000000049454e44ae426082")
URL = "file://" + racine + "/tests/ui/_sortie/optimiseur.html"
CLE_SIM = "forge-armory.forge.simulations.v1"
STATS = ["sante", "melee", "grenade", "super", "classe", "arme"]
NOMS = {"sante": "Santé", "melee": "Mêlée", "grenade": "Grenade", "super": "Super", "classe": "Classe", "arme": "Arme"}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    erreurs = []
    def ouvrir(params="", ctx=None, conserver=False):
        ctx = ctx or b.new_context(viewport={"width": 1160, "height": 1700})
        ctx.route("**/www.bungie.net/**", lambda r: r.fulfill(status=200, content_type="image/png", body=PNG))
        q = ctx.new_page(); q.on("pageerror", lambda e: erreurs.append(str(e)))
        q.goto(URL + params); q.wait_for_function("window.__pret===true"); q.wait_for_timeout(250)
        return q
    texte = lambda q, sel: (q.locator(sel).first.inner_text().replace("\n", " ") if q.locator(sel).count() else "")
    def fixer(q, cibles):
        for k, v in cibles.items(): q.fill(f"[data-cible={k}]", str(v))
    def calculer(q):
        q.click("[data-calculer]"); q.wait_for_selector("[data-resultat]", timeout=30000); q.wait_for_timeout(250)
    CIBLES = {"arme": 200, "super": 140, "classe": 170}

    # ---------- 1. état initial ----------
    q = ouvrir()
    # ---------- B11-forge (charte) : cartes classe / exotique en équerres compactes ----------
    def bilan_cartes(q):
        # ⚠️ CHANGÉ (28/12/2026, C2-9b1) : [data-exotique] compte seulement les BOUTONS cartes (le 4ᵉ choix « Un précis… » est un MenuChoix enveloppé dans un span data-exotique). / EN: only the card BUTTONS; "A specific…" is a MenuChoix wrapped in a span.
        return q.evaluate("""() => ['[data-classe]', 'button[data-exotique]'].map(sel => [...document.querySelectorAll(sel)].map(b => ({ sel: b.getAttribute('aria-pressed'), cls: b.className, radius: getComputedStyle(b).borderRadius })))""")
    bc = bilan_cartes(q)
    ok("B11-forge : cartes [data-classe] et [data-exotique] (boutons) ont toutes les classes fa-encart fa-carte fa-carte--compacte ; exactement UNE selectionnee par groupe, c'est celle à aria-pressed=\"true\" ; border-radius calculé = 0",
       all("fa-encart" in c["cls"] and "fa-carte" in c["cls"] and "fa-carte--compacte" in c["cls"] for g in bc for c in g)
       and all(sum(1 for c in g if "selectionnee" in c["cls"]) == 1 and [c for c in g if "selectionnee" in c["cls"]][0]["sel"] == "true" for g in bc)
       and all(c["radius"] == "0px" for g in bc for c in g), bc)
    ok("C2-9b1 : exotique à QUATRE choix (data-exotique = choix, monBuild, precis, aucune) ; « Un précis… » est un MenuChoix (id exotique-precis) ; « Supposer masterwork » est un MenuChoix (id masterwork-optimiseur) ; le libellé de la doctrine est « Doctrine prismatique »", sorted(q.evaluate("[...document.querySelectorAll('[data-exotique]')].map(e => e.getAttribute('data-exotique'))")) == ["aucune", "choix", "monBuild", "precis"] and q.locator('[data-menu-choix="exotique-precis"]').count() == 1 and q.locator('[data-menu-choix="masterwork-optimiseur"]').count() == 1 and "Doctrine prismatique" in texte(q, "[data-reglages]") and "équipée" not in texte(q, "[data-reglages]"))
    ok("ÉTAT INITIAL : le bouton de la classe Titan est choisi (une seule classe présente) ; « Doctrine prismatique » décochée ; exotique « Au choix de l'outil » ; ⚠️ C2-9b1 : AUCUN contrôle « Énergie libre » ; les six objectifs sont « — »", q.locator("[data-classe=titan]").get_attribute("aria-pressed") == "true" and q.locator("[data-classe]").count() == 1 and not q.locator("[data-prismatique]").is_checked() and q.locator("[data-exotique=choix]").get_attribute("aria-pressed") == "true" and q.locator("[data-energie-libre],[data-energie-plus],[data-energie-moins]").count() == 0 and all(q.input_value(f"[data-cible={k}]") == "" for k in STATS))
    ok("LES TOTAUX ACTUELS (les cinq pièces « A » portées) sont lus sur l'équipement : Santé 0, Mêlée 25, Grenade 25, Super 125, Classe 200, Arme 125", all(texte(q, f"[data-actuel={k}]") == f"actuel {v}" for k, v in zip(STATS, [0, 25, 25, 125, 200, 125])), [texte(q, f"[data-actuel={k}]") for k in STATS])
    ok("SANS OBJECTIF : « Calculer » est désactivé et une aide le dit ; aucun résultat n'est affiché", q.locator("[data-calculer]").is_disabled() and q.locator("[data-aide-cibles]").count() == 1 and q.locator("[data-resultat]").count() == 0)

    # ---------- 2. les objectifs ----------
    q.click("[data-plus=arme]")
    v1 = q.input_value("[data-cible=arme]")
    q.click("[data-plus=arme]"); v2 = q.input_value("[data-cible=arme]")
    q.click("[data-moins=arme]"); q.click("[data-moins=arme]"); q.click("[data-moins=arme]"); v3 = q.input_value("[data-cible=arme]")
    q.click("[data-moins=grenade]"); vg = q.input_value("[data-cible=grenade]")
    ok("BOUTONS DES OBJECTIFS : « + » sur « — » part de l'actuel arrondi aux 5 (Armes : 125), puis +5 par clic (130), « − » retire 5 (130 → 125 → 120 → 115) ; « − » sur une statistique non ciblée ne fait rien", v1 == "125" and v2 == "130" and v3 == "115" and vg == "", [v1, v2, v3, vg])
    fixer(q, {"arme": 200}); q.fill("[data-cible=super]", "140"); q.fill("[data-cible=classe]", "170")
    q.fill("[data-cible=melee]", "40"); q.fill("[data-cible=melee]", "")
    ok("SAISIE DIRECTE : on tape le total voulu ; un champ vidé (ou 0) retire l'objectif ; l'équipement actuel manque alors 90 points (Armes 75, Super 15, Classe 0) et l'écran l'écrit", q.input_value("[data-cible=arme]") == "200" and q.input_value("[data-cible=melee]") == "" and q.locator("[data-manque-actuel='90']").count() == 1 and q.locator("[data-calculer]").is_enabled(), texte(q, "[data-manque-actuel]"))

    # ---------- 3. le calcul ----------
    calculer(q)
    ok("CALCUL : le bilan dit la classe, la doctrine et le nombre de pièces étudiées (10) ; trois onglets « Solution 1 / 2 / 3 » ; la première est celle qui manque le moins", "Titan" in texte(q, "[data-bilan]") and "10 pièces étudiées" in texte(q, "[data-bilan]") and q.locator("[data-onglet]").count() == 3 and "Manque 60" in texte(q, "[data-onglet='0']") and q.locator("[data-onglet='0']").get_attribute("aria-selected") == "true", [texte(q, "[data-bilan]"), [texte(q, f"[data-onglet='{i}']") for i in range(3)]])
    ok("OBJECTIFS NON ATTEINTS : un message clair (« Aucune combinaison de vos armures n'atteint tous vos objectifs… manque 60 points ») ; Armes « 155 manque 45 », Super « 125 manque 15 », Classe « 170 atteinte », les statistiques non ciblées « non ciblée »", "n'atteint tous vos objectifs" in texte(q, "[data-objectifs-non-atteints]") and "manque 60 point" in texte(q, "[data-objectifs-non-atteints]") and "155 manque 45" in texte(q, "[data-etat=arme]") and "125 manque 15" in texte(q, "[data-etat=super]") and "170 atteinte" in texte(q, "[data-etat=classe]") and "non ciblée" in texte(q, "[data-etat=sante]"), [texte(q, f"[data-etat={k}]") for k in STATS])
    lignes = q.locator("[data-piece-ligne]")
    ok("LE TABLEAU : cinq lignes dans l'ordre Casque, Gants, Torse, Jambes, Objet de classe ; chaque ligne dit le nom, d'où vient la pièce (« ★ équipée » — ⚠️ CHANGÉ 28/12/2026, C2-9b1), l'archétype et la tertiaire, les six statistiques, le mod de statistique et l'ajustement avec le ⇅ vert sur une légendaire", [lignes.nth(i).get_attribute("data-piece-ligne") for i in range(lignes.count())] == ["casque", "gants", "torse", "jambes", "marque"] and all("★ équipée" in lignes.nth(i).inner_text() for i in range(5)) and "Spécialiste · tertiaire Super" in lignes.nth(0).inner_text() and re.search(r"Santé \d+ · Mêlée \d+ · Grenade \d+ · Super \d+ · Classe \d+ · Arme \d+", lignes.nth(0).inner_text()) is not None and "⇅" in lignes.nth(0).inner_text(), lignes.nth(0).inner_text())
    modifies = [i for i in range(5) if lignes.nth(i).locator("[data-mod-avant]").count() > 0]
    ok("CE QUI CHANGE : trois pièces changent de mod (Torse, Jambes, Objet de classe : « Mod de classe » → « Mods d'arme ») : le nouveau mod est en BLEU et « avant : Mod de classe » est écrit ; les deux autres lignes n'ont rien en bleu ; l'onglet dit « 3 modifications »", modifies == [2, 3, 4] and all(lignes.nth(i).locator("[data-mod]").evaluate("e => getComputedStyle(e).color") == "rgb(122, 162, 247)" and "Mods d'arme" in texte(lignes.nth(i), "[data-mod]") and "avant : Mod de classe" in texte(lignes.nth(i), "[data-mod-avant]") for i in modifies) and lignes.nth(0).locator("[data-mod]").evaluate("e => getComputedStyle(e).color") != "rgb(122, 162, 247)" and "3 modifications" in texte(q, "[data-onglet='0']"), [texte(lignes.nth(i), "[data-mod]") for i in range(5)])
    # cohérence : les totaux affichés sont la somme des statistiques des cinq pièces affichées
    somme = {k: 0 for k in STATS}
    for i in range(lignes.count()):
        for k, v in re.findall(r"(Santé|Mêlée|Grenade|Super|Classe|Arme) (-?\d+)", texte(lignes.nth(i), "[data-stats-piece]")):
            somme[[c for c, n in NOMS.items() if n == k][0]] += int(v)
    affiches = {k: int(re.match(r"(-?\d+)", texte(q, f"[data-etat={k}]")).group(1)) for k in STATS}
    ok("COHÉRENCE : les totaux du panneau « Statistiques de l'ensemble » sont EXACTEMENT la somme des statistiques des cinq pièces du tableau (Santé, Mêlée, Grenade, Super, Classe, Arme)", somme == affiches, [somme, affiches])
    ok("AUCUNE SOLUTION N'EST DITE « SIMULÉE » AVANT D'AVOIR ÉTÉ SIMULÉE (défaut trouvé pendant la construction : les solutions sans changement de mod l'étaient « par construction »)", q.locator("[data-onglet-simulee]").count() == 0)

    # ---------- 4. les onglets ----------
    noms1 = [texte(lignes.nth(i), "[data-nom-piece]") for i in range(5)]
    q.click("[data-onglet='1']"); q.wait_for_timeout(200)
    noms2 = [texte(q.locator("[data-piece-ligne]").nth(i), "[data-nom-piece]") for i in range(5)]
    ok("ONGLETS : un clic sur « Solution 2 » la sélectionne et change le tableau (autres pièces) ; une solution SANS changement de mod le dit (« ne demande aucun changement de mod »)", q.locator("[data-onglet='1']").get_attribute("aria-selected") == "true" and noms1 != noms2 and q.locator("[data-aucune-modification]").count() == 1, [noms1, noms2])
    q.click("[data-onglet='0']"); q.wait_for_timeout(200)

    # ---------- 5. simuler / annuler ----------
    q.click("[data-simuler]"); q.wait_for_timeout(300)
    sim = json.loads(q.evaluate(f"localStorage.getItem('{CLE_SIM}')") or "{}")
    armures = sim.get("armures", {})
    ok("SIMULER CETTE SOLUTION : les simulations des TROIS pièces modifiées (torseA, jambesA, marqueA) sont écrites dans le magasin partagé avec les fenêtres Détails et la Forge, une par pièce ; les deux autres pièces n'en ont aucune ; le bouton devient « Solution simulée » (désactivé), l'onglet porte « simulée », le bouton « Annuler » apparaît", sorted(armures.keys()) == ["jambesA", "marqueA", "torseA"] and all(len(v) == 1 for v in armures.values()) and "Solution simulée" in texte(q, "[data-simuler]") and q.locator("[data-simuler]").is_disabled() and q.locator("[data-onglet-simulee='0']").count() == 1 and q.locator("[data-annuler]").count() == 1, armures)
    ok("L'ONGLET 2 (aucune modification) N'EST PAS « simulé » même après avoir simulé la solution 1", q.locator("[data-onglet-simulee='1']").count() == 0)
    q.click("[data-annuler]"); q.wait_for_timeout(300)
    sim2 = json.loads(q.evaluate(f"localStorage.getItem('{CLE_SIM}')") or "{}")
    ok("ANNULER : les simulations des pièces de la solution sont retirées (retour à l'équipement réel) ; le bouton redevient « Simuler cette solution » ; plus de badge « simulée » ; le bouton « Annuler » disparaît", len(sim2.get("armures", {})) == 0 and "Simuler cette solution" in texte(q, "[data-simuler]") and q.locator("[data-onglet-simulee]").count() == 0 and q.locator("[data-annuler]").count() == 0, sim2)

    # ---------- 6. Mon Build ----------
    q.click("[data-ajouter-build]"); q.wait_for_timeout(200)
    ajoutees = q.evaluate("window.__ajoutes.map(p => p.nom)")
    ok("AJOUTER À MON BUILD : les CINQ pièces de la solution sont remises à la page principale (les mêmes que dans le tableau) et l'écran le confirme (« 5 pièces ajoutées à Mon Build : le score en tient compte »)", ajoutees == noms1 and q.locator("[data-ajoutees='5']").count() == 1 and "le score en tient compte" in texte(q, "[data-ajoutees]"), [ajoutees, noms1])

    # ---------- 7. un changement d'objectif efface le résultat ; la mémorisation ----------
    q.click("[data-plus=arme]"); q.wait_for_timeout(150)
    ok("UN CHANGEMENT D'OBJECTIF EFFACE LE RÉSULTAT affiché (il ne correspondrait plus aux objectifs) ; il faut recalculer", q.locator("[data-resultat]").count() == 0)
    q.fill("[data-cible=arme]", "200"); q.wait_for_timeout(150)
    calculer(q); q.fill("[data-cible=super]", "141"); q.wait_for_timeout(150)
    ok("…ET LA SAISIE D'UN OBJECTIF AUSSI : taper un autre total efface le résultat affiché", q.locator("[data-resultat]").count() == 0)
    q.fill("[data-cible=super]", "140"); q.wait_for_timeout(150)
    ctx = q.context; q.close()
    q2 = ouvrir("", ctx)
    ok("MÉMORISATION : après un rechargement de la page, les objectifs (Armes 200, Super 140, Classe 170) sont revenus ; le résultat, lui, n'est pas conservé", q2.input_value("[data-cible=arme]") == "200" and q2.input_value("[data-cible=super]") == "140" and q2.input_value("[data-cible=classe]") == "170" and q2.locator("[data-resultat]").count() == 0)
    q2.close()

    # ---------- 7 bis. ⚠️ RELECTURE PR #160 (28/12/2026, C2-9b1) : `prefs.exotique` persiste « choix »/« aucune » ; « Celle de Mon Build »/« Un précis… » restent en mémoire seulement ----------
    CLE_PREFS = "forge-armory.optimiseur.v1"
    prefs_exo = lambda q: json.loads(q.evaluate(f"localStorage.getItem('{CLE_PREFS}')") or "{}").get("exotique")
    ctxe = b.new_context(viewport={"width": 1160, "height": 1500})
    qe = ouvrir("?exotiques&exotiqueBuild", ctx=ctxe)
    qe.click("[data-exotique=aucune]"); qe.wait_for_timeout(200)
    ok("RELECTURE #160 — exotique « Aucune » : prefs.exotique === \"aucune\" dans forge-armory.optimiseur.v1, bouton sélectionné", prefs_exo(qe) == "aucune" and qe.locator("[data-exotique=aucune]").get_attribute("aria-pressed") == "true", prefs_exo(qe))
    qe2 = ouvrir("?exotiques&exotiqueBuild", ctx=ctxe)
    ok("…au rechargement, « Aucune » est sélectionné (valeur relue du stockage)", qe2.locator("[data-exotique=aucune]").get_attribute("aria-pressed") == "true" and prefs_exo(qe2) == "aucune", qe2.locator("[data-exotique=aucune]").get_attribute("aria-pressed"))
    qe2.click("[data-exotique=choix]"); qe2.wait_for_timeout(200)
    ok("RELECTURE #160 — retour à « Au choix de l'outil » : prefs.exotique === \"choix\" (bug corrigé : le bouton écrivait seulement l'état local, le stockage gardait \"aucune\")", prefs_exo(qe2) == "choix" and qe2.locator("[data-exotique=choix]").get_attribute("aria-pressed") == "true", prefs_exo(qe2))
    qe3 = ouvrir("?exotiques&exotiqueBuild", ctx=ctxe)
    ok("…au rechargement, « Au choix de l'outil » est sélectionné", qe3.locator("[data-exotique=choix]").get_attribute("aria-pressed") == "true")
    qe3.locator('[data-menu-choix="exotique-precis"] > button').click(); qe3.wait_for_timeout(150)
    qe3.locator('[data-menu-choix="exotique-precis"] [data-option="torseX"]').click(); qe3.wait_for_timeout(150)
    qe3.click("[data-exotique=monBuild]"); qe3.wait_for_timeout(200)
    ok("« Un précis… » puis « Celle de Mon Build » : prefs.exotique INCHANGÉ (\"choix\") — ces deux choix vivent en mémoire seulement (format de stockage inchangé)", prefs_exo(qe3) == "choix" and qe3.locator("[data-exotique=monBuild]").get_attribute("aria-pressed") == "true", [prefs_exo(qe3), qe3.locator("[data-exotique=monBuild]").get_attribute("aria-pressed")])
    ctxe.close()

    # ---------- 8. exotique et doctrine prismatique ----------
    EXO = {"arme": 330}
    q = ouvrir("?exotiques"); fixer(q, EXO)
    ok("C2-9b1 : sans exotique dans Mon Build (entrée sans ?exotiqueBuild), « Celle de Mon Build » est grisée (aria-disabled) avec sa raison au survol « Mon Build ne porte pas d'armure exotique. »", q.locator("[data-exotique=monBuild]").get_attribute("aria-disabled") == "true" and q.locator("[data-exotique=monBuild]").get_attribute("title") == "Mon Build ne porte pas d'armure exotique.")
    q.locator('[data-menu-choix="exotique-precis"] > button').click(); q.wait_for_timeout(150)
    ok("C2-9b1 : « Un précis… » liste les exotiques de la classe, une ligne par pièce : « {nom} · {emplacement} »", q.locator('[data-menu-choix="exotique-precis"] [data-option]').all_inner_texts() == ["Torse exotique d'essai · Torse", "Objet de classe exotique d'essai · Objet de classe"], q.locator('[data-menu-choix="exotique-precis"] [data-option]').all_inner_texts())
    q.locator('[data-menu-choix="exotique-precis"] [data-option="torseX"]').click(); q.wait_for_timeout(150)
    ok("C2-9b1 : choisir une ligne du menu sélectionne « Un précis… » (aria-pressed sur le choix precis)", q.locator("[data-exotique=precis]").get_attribute("aria-pressed") == "true")
    calculer(q)
    exo_noms_precis = lambda: [texte(q.locator("[data-piece-ligne]").nth(i), "[data-nom-piece]") for i in range(q.locator("[data-piece-ligne]").count())]
    ok("C2-9b1 : « Un précis… » (torseX) : le calcul garde la pièce choisie dans la solution", "Torse exotique d'essai" in exo_noms_precis(), exo_noms_precis())
    # ⚠️ exotique introuvable : « Un précis… » sur l'objet de classe exotique SANS doctrine prismatique → message data-exotique-introuvable
    q.locator('[data-menu-choix="exotique-precis"] > button').click(); q.wait_for_timeout(150)
    q.locator('[data-menu-choix="exotique-precis"] [data-option="marqueX"]').click(); q.wait_for_timeout(150)
    calculer(q)
    ok("C2-9b1 : exotique introuvable (« Un précis… » sur un objet de classe exotique sans doctrine prismatique) : le message exact « Cette armure exotique n'est pas utilisable pour cette classe et cette doctrine. » et aucune solution", q.locator("[data-exotique-introuvable]").count() == 1 and "Cette armure exotique n'est pas utilisable pour cette classe et cette doctrine." in texte(q, "[data-exotique-introuvable]") and q.locator("[data-onglet]").count() == 0, texte(q, "[data-exotique-introuvable]"))
    q.click("[data-exotique=choix]"); q.wait_for_timeout(150)
    calculer(q)
    exo_noms = lambda: [texte(q.locator("[data-piece-ligne]").nth(i), "[data-nom-piece]") for i in range(q.locator("[data-piece-ligne]").count())]
    q.click("[data-voir-ecartees]"); q.wait_for_timeout(150)
    ok("SANS DOCTRINE PRISMATIQUE : l'objet de classe exotique n'est dans AUCUNE solution (les trois onglets) et « Voir pourquoi » l'explique (« exige une doctrine prismatique équipée ») ; le torse exotique, lui, est permis", all((q.click(f"[data-onglet='{i}']"), q.wait_for_timeout(120), "Objet de classe exotique d'essai" not in exo_noms())[2] for i in range(q.locator("[data-onglet]").count())) and "Objet de classe exotique d'essai" in texte(q, "[data-ecartees]") and "doctrine prismatique" in texte(q, "[data-ecartees]"), texte(q, "[data-ecartees]"))
    q.click("[data-onglet='0']"); torse_ok = "Torse exotique d'essai" in exo_noms()
    ok("…et le torse exotique, très avantageux, est bien dans la meilleure solution", torse_ok, exo_noms())
    q.check("[data-prismatique]"); q.wait_for_timeout(150); ok("COCHER LA DOCTRINE PRISMATIQUE EFFACE LE RÉSULTAT (il faut recalculer avec la nouvelle règle)", q.locator("[data-resultat]").count() == 0)
    calculer(q)
    nb_exo = []
    for i in range(q.locator("[data-onglet]").count()):
        q.click(f"[data-onglet='{i}']"); q.wait_for_timeout(120)
        nb_exo.append(q.locator("[data-piece-ligne]").filter(has_text="exotique").count() - sum(1 for n in exo_noms() if "exotique d'essai" not in n and False))
    q.click("[data-onglet='0']")
    exos = [n for n in exo_noms() if "exotique d'essai" in n]
    ok("AVEC UNE DOCTRINE PRISMATIQUE : l'objet de classe exotique (le plus avantageux) est PRIS dans la meilleure solution ; mais JAMAIS avec le torse exotique : chaque solution a au plus UNE exotique (règle de l'utilisateur : « un objet de classe exotique compte comme une armure exotique ») ; le bilan dit « doctrine prismatique équipée »", exos == ["Objet de classe exotique d'essai"] and all(n <= 1 for n in nb_exo) and q.locator("[data-bilan]").inner_text().count("prismatique équipée") == 1, [exos, nb_exo])
    q.click("[data-exotique=aucune]"); q.wait_for_timeout(150)
    ok("B11-forge : clic sur un autre exotique DÉPLACE la sélection (selectionnee + aria-pressed sur « aucune »)",
       q.locator("[data-exotique=aucune]").get_attribute("aria-pressed") == "true" and "selectionnee" in (q.locator("[data-exotique=aucune]").get_attribute("class") or "") and "selectionnee" not in (q.locator("[data-exotique=choix]").get_attribute("class") or ""))
    calculer(q)
    ok("EXOTIQUE « AUCUNE » : aucune pièce exotique dans la meilleure solution (ni torse, ni objet de classe)", all("exotique d'essai" not in n for n in exo_noms()), exo_noms())
    q.context.close()
    qb = ouvrir("?exotiques&prismatiqueBuild")
    ok("LA DOCTRINE DU BUILD DE L'UTILISATEUR EST LA VALEUR DE DÉPART : build en prismatique : la case est cochée d'emblée (tant que l'utilisateur n'a rien choisi)", qb.is_checked("[data-prismatique]"))
    qb.context.close()
    qm = ouvrir("?exotiques&exotiqueBuild"); fixer(qm, EXO)
    ok("C2-9b1 : AVEC un exotique dans Mon Build (?exotiqueBuild), « Celle de Mon Build » est active", qm.locator("[data-exotique=monBuild]").get_attribute("aria-disabled") is None)
    qm.click("[data-exotique=monBuild]"); qm.wait_for_timeout(150); calculer(qm)
    noms_mb = [texte(qm.locator("[data-piece-ligne]").nth(i), "[data-nom-piece]") for i in range(qm.locator("[data-piece-ligne]").count())]
    ok("C2-9b1 : « Celle de Mon Build » : le calcul garde l'exotique du build (Torse exotique d'essai) dans chaque solution", all("Torse exotique d'essai" in (qm.click(f"[data-onglet='{i}']") or qm.wait_for_timeout(120) or " ".join([texte(qm.locator('[data-piece-ligne]').nth(j), '[data-nom-piece]') for j in range(qm.locator('[data-piece-ligne]').count())])) for i in range(qm.locator("[data-onglet]").count())), noms_mb)
    qm.context.close()

    # ---------- 9. pièces écartées ----------
    q = ouvrir("?ecartee"); fixer(q, CIBLES); calculer(q)
    ok("PIÈCES ÉCARTÉES : le bilan compte 1 pièce écartée ; « Voir pourquoi » liste « Casque aux statistiques incomplètes » avec la raison « statistiques incomplètes » (jamais écartée en silence)", "1 écartée" in texte(q, "[data-bilan]") and (q.click("[data-voir-ecartees]"), q.wait_for_timeout(150), "Casque aux statistiques incomplètes" in texte(q, "[data-ecartees]") and "statistiques incomplètes" in texte(q, "[data-ecartees]"))[2], texte(q, "[data-bilan]"))
    q.context.close()

    # ---------- 10. les classes ----------
    q = ouvrir("?chasseur"); fixer(q, CIBLES)
    ok("DEUX CLASSES : deux boutons (Titan, Chasseur) ; Titan est choisi (classe du build)", q.locator("[data-classe]").count() == 2 and q.locator("[data-classe=titan]").get_attribute("aria-pressed") == "true")
    calculer(q); q.click("[data-classe=chasseur]"); q.wait_for_timeout(150)
    ok("B11-forge : clic sur une autre classe DÉPLACE la sélection (selectionnee + aria-pressed sur Chasseur, plus sur Titan)",
       q.locator("[data-classe=chasseur]").get_attribute("aria-pressed") == "true" and "selectionnee" in (q.locator("[data-classe=chasseur]").get_attribute("class") or "") and "selectionnee" not in (q.locator("[data-classe=titan]").get_attribute("class") or ""), [q.locator("[data-classe=titan]").get_attribute("class"), q.locator("[data-classe=chasseur]").get_attribute("class")])
    ok("CHANGER DE CLASSE EFFACE LE RÉSULTAT ; l'équipement actuel Chasseur n'existe pas : « actuel — »", q.locator("[data-resultat]").count() == 0 and texte(q, "[data-actuel=arme]") == "actuel —")
    calculer(q)
    ok("UNE CLASSE QUI N'A QU'UN CASQUE : l'écran DIT que les emplacements Gants, Torse, Jambes, Objet de classe n'ont aucune armure et la solution ne contient que le casque", all(m in texte(q, "[data-slots-manquants]") for m in ["Gants", "Torse", "Jambes", "Objet de classe"]) and q.locator("[data-piece-ligne]").count() == 1, texte(q, "[data-slots-manquants]"))
    q.context.close()

    # ---------- 11. ⚠️ C2-9b1 : « Énergie libre » RETIRÉE (contrôle d'absence, nommé dans la PR) ----------
    q = ouvrir(); fixer(q, CIBLES); calculer(q)
    ok("⚠️ C2-9b1 - ÉNERGIE LIBRE RETIRÉE : aucun attribut data-energie-* dans tout l'écran ; le pied du tableau dit « Énergie : chaque pièce tient dans sa capacité. Les autres mods (Source de Super, Siphon…) ne sont pas touchés. »", q.evaluate("[...document.querySelectorAll('*')].filter(e => [...e.attributes].some(a => a.name.startsWith('data-energie-'))).length") == 0 and "Énergie : chaque pièce tient dans sa capacité. Les autres mods (Source de Super, Siphon…) ne sont pas touchés." in texte(q, "[data-pieces-solution]"), texte(q, "[data-pieces-solution]")[-200:])
    q.context.close()

    # ---------- 11 bis. ⚠️ RELECTURE PR #160 : contrôle du message data-aucune-solution (texte exact, au caractère près) — cas : toutes les pièces exotiques + exotique « Aucune » → aucun candidat → aucune solution ----------
    q = ouvrir("?queExotiques"); fixer(q, CIBLES)
    q.click("[data-exotique=aucune]"); q.wait_for_timeout(200)
    calculer(q)
    ok("AUCUNE SOLUTION (?queExotiques + « Aucune » : plus aucun candidat) : le message EXACT « Aucune combinaison possible avec ces réglages (essayez d'autoriser une armure exotique ou de vérifier la doctrine prismatique). » et AUCUN onglet", texte(q, "[data-aucune-solution]") == "Aucune combinaison possible avec ces réglages (essayez d'autoriser une armure exotique ou de vérifier la doctrine prismatique)." and q.locator("[data-onglet]").count() == 0 and q.locator("[data-exotique-introuvable]").count() == 0, [texte(q, "[data-aucune-solution]"), q.locator("[data-onglet]").count()])
    q.context.close()
    # contraste : inventaire normal + « Aucune » → des solutions existent (le message n'apparaît que quand aucun candidat ne reste)
    q = ouvrir(); fixer(q, CIBLES)
    q.click("[data-exotique=aucune]"); q.wait_for_timeout(200)
    calculer(q)
    ok("…contraste : inventaire normal + « Aucune » → des solutions existent, AUCUN message data-aucune-solution", q.locator("[data-aucune-solution]").count() == 0 and q.locator("[data-onglet]").count() > 0, [q.locator("[data-aucune-solution]").count(), q.locator("[data-onglet]").count()])
    q.context.close()

    # ---------- 13. la liste « à chasser » et le plan « à faire en jeu » ----------
    ctxp = b.new_context(viewport={"width": 1160, "height": 2400}); ctxp.grant_permissions(["clipboard-read", "clipboard-write"])
    q = ouvrir("", ctxp); fixer(q, CIBLES); calculer(q)
    ok("À CHASSER, SANS PROPOSITION : la meilleure solution manque 60 points mais aucune pièce hypothétique (une seule remplacée) ne ferait mieux : la carte « À chasser » le dit (« ne rapprocherait pas davantage de vos objectifs ») au lieu de rester vide", q.locator("[data-a-chasser]").count() == 1 and q.locator("[data-chasse]").count() == 0 and "ne rapprocherait pas davantage" in texte(q, "[data-chasser-vide]"))
    ok("PLAN : masqué par défaut (bouton « Voir le plan à suivre en jeu ») ; aucun texte de plan tant qu'on ne l'a pas demandé", q.locator("[data-plan-etape]").count() == 0 and "Voir le plan" in texte(q, "[data-voir-plan]") and q.locator("[data-voir-plan]").get_attribute("aria-expanded") == "false")
    q.click("[data-voir-plan]"); q.wait_for_timeout(150)
    etapes = q.locator("[data-plan-etape]")
    ok("PLAN DE LA SOLUTION 1 (cinq pièces déjà portées, trois changements de mod) : TROIS étapes « mod » seulement, dans l'ordre Torse, Jambes, Objet de classe, chacune « Mod de classe → Mods d'arme. » ; aucun transfert ni équipement", etapes.count() == 3 and all(etapes.nth(i).get_attribute("data-plan-etape") == "mod" for i in range(3)) and "Torse · Pièce torseA" in etapes.nth(0).inner_text() and "Mod de classe → Mods d'arme." in etapes.nth(0).inner_text() and "Objet de classe · Pièce marqueA" in etapes.nth(2).inner_text(), [etapes.nth(i).inner_text() for i in range(etapes.count())])
    etapes.nth(0).locator("input").check(); q.wait_for_timeout(100)
    barre = etapes.nth(0).locator("strong").evaluate("e => getComputedStyle(e).textDecorationLine")
    etapes.nth(0).locator("input").uncheck(); q.wait_for_timeout(100)
    ok("CASES À COCHER : cocher une étape la barre (texte barré), la décocher la rétablit ; les autres étapes ne sont pas touchées", barre == "line-through" and etapes.nth(0).locator("strong").evaluate("e => getComputedStyle(e).textDecorationLine") == "none" and not etapes.nth(1).locator("input").is_checked())
    q.click("[data-onglet='1']"); q.wait_for_timeout(200)
    ok("PLAN DE LA SOLUTION 2 (une pièce du Coffre à la place d'une pièce portée) : un TRANSFERT « Du Coffre vers votre Titan. » puis « Équiper la pièce » (l'objet de classe) avec « Les 4 autres pièces sont déjà portées. » : les transferts d'abord", q.locator("[data-plan-etape]").nth(0).get_attribute("data-plan-etape") == "transfert" and "Du Coffre vers votre Titan." in q.locator("[data-plan-etape]").nth(0).inner_text() and q.locator("[data-plan-etape]").nth(1).get_attribute("data-plan-etape") == "equipement" and "Les 4 autres pièces sont déjà portées." in q.locator("[data-plan-etape]").nth(1).inner_text(), [q.locator("[data-plan-etape]").nth(i).inner_text() for i in range(q.locator("[data-plan-etape]").count())])
    q.click("[data-copier-plan]"); q.wait_for_timeout(300)
    presse = q.evaluate("navigator.clipboard.readText()")
    ok("COPIER LA LISTE : le presse-papiers contient le plan numéroté (« 1. [Transfert] Pièce marqueB : Du Coffre vers votre Titan. » puis « 2. [Équipement] … ») et l'écran écrit « Liste copiée. »", presse.split("\n")[0] == "1. [Transfert] Pièce marqueB : Du Coffre vers votre Titan." and presse.split("\n")[1].startswith("2. [Équipement] Équiper la pièce : Objet de classe.") and q.locator("[data-copie=ok]").count() == 1, presse)
    q.click("[data-calculer]"); q.wait_for_selector("[data-resultat]"); q.wait_for_timeout(250)
    ok("UN NOUVEAU CALCUL REFERME LE PLAN (il ne correspondrait plus à la solution affichée) et efface les cases cochées", q.locator("[data-plan-etape]").count() == 0 and q.locator("[data-copie]").count() == 0)
    q.close()
    q = ouvrir("", ctxp); fixer(q, {"arme": 200, "super": 140, "classe": 120}); calculer(q)
    lig = q.locator("[data-chasse]")
    par_slot = {}
    for i in range(lig.count()):
        sl = lig.nth(i).inner_text().split("\n")[1] if False else re.search(r"(Casque|Gants|Torse|Jambes|Objet de classe)", lig.nth(i).inner_text()).group(1); par_slot[sl] = par_slot.get(sl, 0) + 1
    ok("À CHASSER, AVEC PROPOSITIONS (objectifs Armes 200, Super 140, Classe 120 : la meilleure solution manque 40) : six lignes, au plus deux par emplacement ; la première : Casque, archétype Maître (« primaire Arme 30 · secondaire Super 25 »), tertiaire Classe, « remplace : Pièce casqueA », « manque 35 », gain −5", lig.count() == 6 and all(n <= 2 for n in par_slot.values()) and all(m in lig.nth(0).inner_text() for m in ["Casque", "Maître", "primaire Arme 30 · secondaire Super 25", "tertiaire Classe", "remplace : Pièce casqueA", "manque 35", "−5"]), [lig.nth(i).inner_text().replace("\n", " | ") for i in range(lig.count())])
    ok("LES HYPOTHÈSES SONT ÉCRITES SUR L'ÉCRAN (pièce de palier 5 maîtrisée, mod +10, sans ajustement ; exotiques non proposées) : l'utilisateur sait ce que la liste suppose", all(m in texte(q, "[data-a-chasser]") for m in ["palier 5 maîtrisée", "mod +10", "sans ajustement", "exotiques ne sont pas proposées"]), texte(q, "[data-a-chasser]")[:400])
    q.close()
    q = ouvrir("?exotiques", ctxp); fixer(q, {"arme": 150, "super": 110, "classe": 120}); calculer(q)
    ok("OBJECTIFS ATTEINTS : la carte « À chasser » n'est PAS affichée (rien à chasser) ; le plan de la solution 1 : un transfert du torse exotique puis « Équiper la pièce » (Torse)", q.locator("[data-a-chasser]").count() == 0 and (q.click("[data-voir-plan]"), q.wait_for_timeout(150), "Torse exotique d'essai" in q.locator("[data-plan-etape]").nth(0).inner_text() and "Du Coffre vers votre Titan." in q.locator("[data-plan-etape]").nth(0).inner_text() and "Équiper la pièce" in q.locator("[data-plan-etape]").nth(1).inner_text())[2])
    q.close()
    q = ouvrir("", ctxp); fixer(q, {"arme": 100}); calculer(q); q.click("[data-voir-plan]"); q.wait_for_timeout(150)
    ok("RIEN À FAIRE : une solution faite de pièces déjà portées, sans changement de mod : le plan dit « Rien à faire » (au lieu de rester vide) et n'a pas de bouton « Copier la liste »", q.locator("[data-plan-vide]").count() == 1 and "Rien à faire" in texte(q, "[data-plan-vide]") and q.locator("[data-copier-plan]").count() == 0)
    ctxp.close()

    # ---------- 12. ⚠️ C2-9b1 : l'optimiseur a QUITTÉ la Forge — contrôle d'absence (les contrôles équivalents vivent dans forge.py et page-optimiseur.py) ----------
    q = ouvrir()
    ok("C2-9b1 : l'écran des valeurs n'a PAS de titre propre « Optimiseur de statistiques d'armure » (la page porte « ⚙️ Optimiseur d'armures ») et n'affiche AUCUN data-optimisation-forge / data-optimiseur-charger (plus dans la Forge)", "Optimiseur de statistiques" not in q.locator("[data-optimiseur]").inner_text() and q.locator("[data-optimisation-forge],[data-optimiseur-charger]").count() == 0)
    q.context.close()

    # ---------- 14. le bouton « Optimiseur » de Mon Build ----------
    ctxm = b.new_context(viewport={"width": 1100, "height": 2000}); ctxm.route("**/www.bungie.net/**", lambda r: r.fulfill(status=200, content_type="image/png", body=PNG))
    m = ctxm.new_page(); m.on("pageerror", lambda e: erreurs.append(str(e)))
    m.goto("file://" + racine + "/tests/ui/_sortie/resumebuild.html?casquechatoyant"); m.wait_for_function("window.__pret===true"); m.wait_for_timeout(400)
    cadre, bouton_opt = m.locator("[data-bloc-stats-build]"), m.locator("[data-ouvrir-optimiseur]")
    bc, bb = cadre.bounding_box(), bouton_opt.bounding_box()
    ok("MON BUILD : le bouton « Optimiseur » existe UNE fois, JUSTE SOUS le cadre « Statistiques du build » (sous le bord bas du cadre, à moins de 20 px) et ALIGNÉ avec lui : même bord gauche, même largeur (à 1 px près)", bouton_opt.count() == 1 and cadre.count() == 1 and 0 <= bb["y"] - (bc["y"] + bc["height"]) < 20 and abs(bb["x"] - bc["x"]) <= 1 and abs(bb["width"] - bc["width"]) <= 1, [bc, bb])
    ok("MON BUILD : le bouton porte l'icône « optimisation » et le mot « Optimiseur » ; un clic appelle la demande d'ouverture de l'optimiseur (une fois par clic)", "Optimiseur" in bouton_opt.inner_text() and "optimisation" in (bouton_opt.locator("img").get_attribute("src") or "") and (bouton_opt.click(), m.wait_for_timeout(150), m.evaluate("window.__optimiseur"))[2] == 1 and (bouton_opt.click(), m.wait_for_timeout(100), m.evaluate("window.__optimiseur"))[2] == 2)
    # ⚠️ AJOUT (28/12/2026, C2-9b1, Clarify Q5) : le SECOND bouton « Optimiser le build » existe aussi et déclenche lui-même l'ouverture (dans l'appli : les deux mènent à la vue « optimiseur » — voir cablage-forge.test.ts).
    bouton_opt_build = m.locator("[data-bouton-optimiseur-build]")
    ok("C2-9b1 - MON BUILD : le bouton « ⚙️ Optimiser le build » existe UNE fois et un clic appelle aussi l'ouverture de l'optimiseur fusionné", bouton_opt_build.count() == 1 and "Optimiser le build" in bouton_opt_build.inner_text() and (bouton_opt_build.click(), m.wait_for_timeout(150), m.evaluate("window.__optimiseurBuild"))[2] == 1)
    ctxm.close()

    # ---------- 15. ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-9b2) : mode « Atteindre des minimums » (?minimums) ----------
    CLE_PREFS = "forge-armory.optimiseur.v1"
    # ⚠️ `?exotiques` : le moteur « minimums » (« tous » = un groupe PAR exotique, inchangé) rend des solutions quand des exotiques sont chargés — avec zéro exotique, « Au choix de l'outil » ne rend aucun groupe (comportement du moteur, spec §2.9).
    q = ouvrir("?minimums&exotiques")
    ok("C2-9b2 MINIMUMS : intro du mode « Cherche, parmi vos armures chargées, les pièces qui atteignent vos minimums, puis les meilleures selon votre ordre de priorité. Rien n'est modifié en jeu. » ; les cartes disent « minimum » (pas « objectif »), champ `data-minimum` ×6 et AUCUN `data-cible`",
       "atteignent vos minimums, puis les meilleures selon votre ordre de priorité" in texte(q, "[data-optimiseur]") and "Rien n'est modifié en jeu." in texte(q, "[data-optimiseur]") and "minimum" in texte(q, "[data-objectifs]") and "objectif" not in texte(q, "[data-objectifs]") and q.locator("[data-minimum]").count() == 6 and q.locator("[data-cible]").count() == 0, texte(q, "[data-objectifs]")[:200])
    ok("C2-9b2 MINIMUMS : « + » sur « — » part de l'actuel arrondi aux 5 (Armes : 125) ; SAISIE bornée à 200 (250 → 200) et 0/vide retire le minimum (« — »)",
       (q.click("[data-plus=arme]"), q.input_value("[data-minimum=arme]"))[1] == "125" and (q.fill("[data-minimum=arme]", "250"), q.input_value("[data-minimum=arme]"))[1] == "200" and (q.fill("[data-minimum=arme]", "0"), q.input_value("[data-minimum=arme]"))[1] == "", [q.input_value("[data-minimum=arme]")])
    ok("C2-9b2 MINIMUMS : sans aucun minimum, aide « Fixez au moins un minimum (bouton « + » d'une statistique). » et « Calculer » grisé",
       texte(q, "[data-aide-cibles]") == "Fixez au moins un minimum (bouton « + » d'une statistique)." and q.locator("[data-calculer]").is_disabled(), texte(q, "[data-aide-cibles]"))
    # pastilles de priorité
    q.click("[data-plus=sante]"); q.click("[data-plus=grenade]"); q.click("[data-plus=arme]"); q.wait_for_timeout(150)
    ordre_txt = lambda: texte(q, "[data-ordre-priorite]")
    ok("C2-9b2 PASTILLES : trois minimums (Santé, Grenade, Arme) → pastilles 1, 2, 3 dans cet ordre, et la ligne EXACTE « Ordre de priorité : 1 Santé · 2 Grenade · 3 Arme — glissez une pastille ou utilisez ← → pour le changer. »",
       [texte(q, f"[data-pastille-priorite={k}]") for k in ["sante", "grenade", "arme"]] == ["1", "2", "3"] and ordre_txt() == "Ordre de priorité : 1 Santé · 2 Grenade · 3 Arme — glissez une pastille ou utilisez ← → pour le changer.", [texte(q, f"[data-pastille-priorite={k}]") for k in ["sante", "grenade", "arme"]], )
    pa = q.locator("[data-pastille-priorite=arme]")
    ok("C2-9b2 PASTILLES : aria-label « Priorité 3 : Arme. Utilisez ← et → pour changer l'ordre. » ; draggable", pa.get_attribute("aria-label") == "Priorité 3 : Arme. Utilisez ← et → pour changer l'ordre." and pa.get_attribute("draggable") == "true")
    # ⚠️ AJOUT (28/12/2026, relecture PR #161, C2-9b2) : la pastille est au CYAN de la sélection (#8ff3ff = rgb(143, 243, 255)), jamais au doré #e8c547 = rgb(232, 197, 71) réservé au « simulé » ; focus clavier = contour cyan 2 px (charte.css).
    coul = pa.evaluate("e => { const s = getComputedStyle(e); return [s.color, s.borderTopColor] }")
    q.keyboard.press("Tab")   # interaction clavier : un focus programmatique suivant passera :focus-visible
    pa.focus(); q.wait_for_timeout(120)
    focus_coul = q.evaluate("(() => { const e = document.activeElement; const s = getComputedStyle(e); return [e.getAttribute('data-pastille-priorite'), e.matches(':focus-visible'), s.outlineColor, s.outlineWidth, s.outlineStyle] })()")
    ok("C2-9b2 PASTILLES (relecture #161) : couleur calculée CYAN de la sélection rgb(143, 243, 255) (texte ET bordure) — PAS le doré du « simulé » rgb(232, 197, 71) ; au focus clavier (:focus-visible), contour 2 px cyan", coul == ["rgb(143, 243, 255)", "rgb(143, 243, 255)"] and focus_coul[0] == "arme" and focus_coul[1] == True and focus_coul[2] == "rgb(143, 243, 255)" and focus_coul[3] == "2px" and focus_coul[4] == "solid", [coul, focus_coul])
    pa.focus(); q.keyboard.press("ArrowLeft"); q.wait_for_timeout(150)
    focus_sur = q.evaluate("document.activeElement && document.activeElement.getAttribute('data-pastille-priorite')")
    ok("C2-9b2 CLAVIER : focus sur la pastille Arme + ← → « 1 Santé · 2 Arme · 3 Grenade », et le focus RESTE sur la pastille Arme", ordre_txt() == "Ordre de priorité : 1 Santé · 2 Arme · 3 Grenade — glissez une pastille ou utilisez ← → pour le changer." and focus_sur == "arme", [ordre_txt(), focus_sur])
    q.keyboard.press("ArrowRight"); q.wait_for_timeout(150)
    ok("C2-9b2 CLAVIER : → remet Arme en 3ᵉ (« 1 Santé · 2 Grenade · 3 Arme »)", ordre_txt() == "Ordre de priorité : 1 Santé · 2 Grenade · 3 Arme — glissez une pastille ou utilisez ← → pour le changer.", ordre_txt())
    q.locator("[data-pastille-priorite=sante]").focus(); q.keyboard.press("ArrowLeft"); q.wait_for_timeout(150)
    ok("C2-9b2 CLAVIER : ← sur la pastille 1 ne change rien (bornée)", ordre_txt() == "Ordre de priorité : 1 Santé · 2 Grenade · 3 Arme — glissez une pastille ou utilisez ← → pour le changer.", ordre_txt())
    # glisser-déposer natif (Playwright drag_to) : Grenade déposée sur Santé
    q.locator("[data-pastille-priorite=grenade]").drag_to(q.locator("[data-pastille-priorite=sante]")); q.wait_for_timeout(200)
    ok("C2-9b2 GLISSER-DÉPOSER (Playwright `drag_to`, événements natifs) : la pastille Grenade déposée sur Santé → « 1 Grenade · 2 Santé · 3 Arme »", ordre_txt() == "Ordre de priorité : 1 Grenade · 2 Santé · 3 Arme — glissez une pastille ou utilisez ← → pour le changer.", ordre_txt())
    # retirer le minimum de Grenade : sa pastille disparaît, les rangs se resserrent
    for _ in range(5): q.click("[data-moins=grenade]")
    q.wait_for_timeout(150)
    ok("C2-9b2 RETRAIT : enlever le minimum de Grenade (5 clics « − » depuis 25) fait disparaître sa pastille et resserre les rangs → « 1 Santé · 2 Arme »", q.locator("[data-pastille-priorite=grenade]").count() == 0 and ordre_txt() == "Ordre de priorité : 1 Santé · 2 Arme — glissez une pastille ou utilisez ← → pour le changer.", ordre_txt())
    # calcul en mode minimums (exotiques chargés : « Solution {i} · {nom de l'exotique} ») — minimums ATTEIGNABLES (le moteur « minimums » ne rend que les ensembles qui satisfont tous les minimums)
    q.fill("[data-minimum=arme]", "200"); q.fill("[data-minimum=sante]", "40"); q.wait_for_timeout(100)
    calculer(q)
    onglets = q.locator("[data-onglet]")
    ok("C2-9b2 CALCUL : onglets « Solution {i} · {nom de l'exotique} » (ici « Solution 1 · Torse exotique d'essai »), pastille « objectifs atteints » ; NI compte de « modifications » NI marque « simulée » dans les onglets",
       onglets.count() >= 1 and "Solution 1 · Torse exotique d'essai" in onglets.nth(0).inner_text() and "objectifs atteints" in onglets.nth(0).inner_text() and "modification" not in onglets.nth(0).inner_text() and q.locator("[data-onglet-simulee]").count() == 0, [onglets.nth(i).inner_text() for i in range(onglets.count())])
    lignes = q.locator("[data-piece-ligne]")
    ok("C2-9b2 TABLEAU : titre « Les 5 pièces » ; colonne « Masterwork supposé » (5 lignes `data-masterwork-suppose`) ; AUCUNE colonne « Mod de statistique » (`data-mod`) ni « Ajustement » (`data-ajustement`) ; pied EXACT « Ce mode choisit des pièces sans régler leurs mods. » ; AUCUN « Simuler cette solution » ; AUCUN `data-a-chasser`/`data-chasse`",
       "Les 5 pièces" in texte(q, "[data-pieces-solution]") and "Masterwork supposé" in texte(q, "[data-pieces-solution]") and lignes.count() == 5 and q.locator("[data-masterwork-suppose]").count() == 5 and q.locator("[data-mod]").count() == 0 and q.locator("[data-ajustement]").count() == 0 and texte(q, "[data-sans-mods]") == "Ce mode choisit des pièces sans régler leurs mods." and q.locator("[data-simuler],[data-annuler]").count() == 0 and q.locator("[data-a-chasser],[data-chasse]").count() == 0, texte(q, "[data-pieces-solution]")[:300])
    # plan en mode minimums : aucune étape « mod »
    q.click("[data-voir-plan]"); q.wait_for_timeout(200)
    etapes = q.locator("[data-plan-etape]")
    ok("C2-9b2 PLAN : uniquement des étapes « transfert » ou « équipement » (`data-plan-etape`), AUCUNE étape « mod »", etapes.count() > 0 and all(etapes.nth(i).get_attribute("data-plan-etape") in ("transfert", "equipement") for i in range(etapes.count())), [etapes.nth(i).get_attribute("data-plan-etape") for i in range(etapes.count())])
    # les minimums ne sont PAS écrits dans le stockage
    prefs = json.loads(q.evaluate(f"localStorage.getItem('{CLE_PREFS}')") or "{}")
    ok("C2-9b2 STOCKAGE : les minimums et l'ordre de priorité ne sont PAS écrits dans `forge-armory.optimiseur.v1` (format inchangé : aucune clé « minimums » ni « ordre », `cibles` vide en mode minimums)", "minimums" not in prefs and "ordre" not in prefs and not prefs.get("cibles"), prefs)
    q.context.close()
    # masterwork « Tout » en mode minimums, avec une pièce masterworkée (?masterworked) : oui/non
    q = ouvrir("?minimums&exotiques&masterworked")
    q.locator('[data-menu-choix="masterwork-optimiseur"] > button').click(); q.wait_for_timeout(150)
    q.locator('[data-menu-choix="masterwork-optimiseur"] [data-option="tout"]').click(); q.wait_for_timeout(150)
    ok("C2-9b2 MASTERWORK : « Supposer masterwork : Tout » → le rappel `data-rappel-masterwork` apparaît sous les réglages", q.locator("[data-rappel-masterwork]").count() == 1 and "RÉELLEMENT" in texte(q, "[data-rappel-masterwork]"), texte(q, "[data-rappel-masterwork]"))
    q.fill("[data-minimum=arme]", "200"); q.wait_for_timeout(100); calculer(q)
    supposes = {texte(q.locator("[data-piece-ligne]").nth(i), "[data-nom-piece]"): q.locator("[data-piece-ligne]").nth(i).locator("[data-masterwork-suppose]").get_attribute("data-masterwork-suppose") for i in range(q.locator("[data-piece-ligne]").count())}
    ok("C2-9b2 MASTERWORK « Tout » : au moins une ligne « Masterwork supposé : oui » (pièce non masterworkée) et la pièce masterworkée (Pièce gantsB, ajoutée à l'entrée) dit « non »",
       any(v == "oui" for v in supposes.values()) and supposes.get("Pièce gantsB") == "non", supposes)
    q.context.close()
    # changer de mode efface le résultat mais garde objectifs et minimums (?modes : boutons data-mode-optimiseur, composant non démonté)
    q = ouvrir("?modes")
    q.fill("[data-cible=arme]", "200"); q.wait_for_timeout(100); calculer(q)
    q.click("[data-mode-optimiseur=minimums]"); q.wait_for_timeout(200)
    res_apres_switch = q.locator("[data-resultat]").count()
    q.fill("[data-minimum=sante]", "50"); q.wait_for_timeout(100)
    q.click("[data-mode-optimiseur=valeurs]"); q.wait_for_timeout(150)
    cible_retour = q.input_value("[data-cible=arme]")
    q.click("[data-mode-optimiseur=minimums]"); q.wait_for_timeout(150)
    min_retour = q.input_value("[data-minimum=sante]")
    ok("C2-9b2 CHANGEMENT DE MODE : passer en « minimums » efface le résultat affiché ; l'objectif Armes 200 est retrouvé en revenant en « valeurs », et le minimum Santé 50 en revenant en « minimums » (réglages gardés, composant non démonté)",
       res_apres_switch == 0 and cible_retour == "200" and min_retour == "50" and q.locator("[data-resultat]").count() == 0, [res_apres_switch, cible_retour, min_retour])
    q.context.close()

    # ---------- 16. ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-12) : bug pastilles (dépôt sur la CARTE), tri des solutions en mode minimums, boutons −/+ 28 px ----------
    # 12.1 + 12.2 + 12.3 : glisser-déposer sur la carte
    q = ouvrir("?minimums&exotiques")
    for k in ["sante", "grenade", "arme"]: q.click(f"[data-plus={k}]")
    q.wait_for_timeout(200)
    ordre_txt = lambda: texte(q, "[data-ordre-priorite]")
    src = q.locator("[data-pastille-priorite=grenade]").bounding_box()
    dst = q.locator("[data-objectif=sante]").bounding_box()
    # 12.2 : pendant le survol de la carte (souris réelle maintenue), la carte a data-cible-depot et un contour cyan
    q.mouse.move(src["x"] + src["width"] / 2, src["y"] + src["height"] / 2)
    q.mouse.down()
    q.mouse.move(dst["x"] + dst["width"] - 8, dst["y"] + dst["height"] - 8, steps=15)   # coin bas-droit de la carte, HORS de la pastille
    q.wait_for_timeout(300)
    depot_survol = q.locator("[data-objectif=sante][data-cible-depot]").count()
    bord_survol = q.locator("[data-objectif=sante]").evaluate("e => getComputedStyle(e).borderTopColor")
    q.mouse.up(); q.wait_for_timeout(300)
    ok("12.2 C2-12 : pendant le survol d'une carte qui peut recevoir la pastille, [data-cible-depot] est présent sur la carte et sa bordure calculée est cyan rgb(143, 243, 255) ; après le dépôt, l'attribut disparaît",
       depot_survol == 1 and bord_survol == "rgb(143, 243, 255)" and q.locator("[data-cible-depot]").count() == 0, [depot_survol, bord_survol, q.locator("[data-cible-depot]").count()])
    ok("12.1 C2-12 (BUG-PASTILLES-GLISSER) : pastille Grenade lâchée SUR LA CARTE Santé (coin bas-droit, hors de la pastille) → « 1 Grenade · 2 Santé · 3 Arme »",
       ordre_txt() == "Ordre de priorité : 1 Grenade · 2 Santé · 3 Arme — glissez une pastille ou utilisez ← → pour le changer.", ordre_txt())
    # 12.3 : dépôt sur la carte d'une stat SANS minimum → l'ordre ne change pas
    src = q.locator("[data-pastille-priorite=grenade]").bounding_box()
    dst2 = q.locator("[data-objectif=melee]").bounding_box()
    q.mouse.move(src["x"] + src["width"] / 2, src["y"] + src["height"] / 2); q.mouse.down()
    q.mouse.move(dst2["x"] + dst2["width"] / 2, dst2["y"] + dst2["height"] / 2, steps=10); q.wait_for_timeout(200)
    interdit = q.locator("[data-objectif=melee][data-cible-depot]").count()
    q.mouse.up(); q.wait_for_timeout(250)
    ok("12.3 C2-12 : dépôt sur la carte d'une stat SANS minimum (Mêlée) : aucun [data-cible-depot], et l'ordre ne change PAS", interdit == 0 and ordre_txt() == "Ordre de priorité : 1 Grenade · 2 Santé · 3 Arme — glissez une pastille ou utilisez ← → pour le changer.", [interdit, ordre_txt()])
    q.context.close()

    # 12.4 : tri des solutions en mode minimums — `?exotiquesFaibles` + minimum Arme 200 : dans l'ordre du moteur, torseF (Arme 50) vient AVANT marqueF (Arme 75) ; triées, marqueF « objectifs atteints » passe en Solution 1 et torseF « il manque 10 » en Solution 2
    q = ouvrir("?minimums&exotiquesFaibles&prismatiqueBuild")
    q.fill("[data-minimum=arme]", "200"); q.wait_for_timeout(100); calculer(q)
    onglets = q.locator("[data-onglet]")
    t0, t1 = onglets.nth(0).inner_text(), onglets.nth(1).inner_text()
    noms = lambda: [texte(q.locator("[data-piece-ligne]").nth(i), "[data-nom-piece]") for i in range(q.locator("[data-piece-ligne]").count())]
    noms0 = noms()
    q.click("[data-onglet='1']"); q.wait_for_timeout(200)
    noms1 = noms()
    q.click("[data-ajouter-build]"); q.wait_for_timeout(200)
    ajoutes1 = q.evaluate("window.__ajoutes.map(p => p.nom)")
    q.click("[data-voir-plan]"); q.wait_for_timeout(200)
    plan_txt = " ".join(q.locator("[data-plan-etape]").all_inner_texts())
    q.click("[data-onglet='0']"); q.wait_for_timeout(200)
    ok("12.4 C2-12 : tri minimums — « Solution 1 » = « objectifs atteints » (Objet de classe exotique faible), « Solution 2 » = « il manque 10 » (Torse exotique faible, AVANT dans l'ordre du moteur) ; le tableau, « Ajouter à Mon Build » et le plan suivent l'onglet affiché",
       onglets.count() == 2 and "objectifs atteints" in t0 and "Objet de classe exotique faible" in t0 and "il manque 10" in t1 and "Torse exotique faible" in t1
       and "Objet de classe exotique faible" in noms0 and "Torse exotique faible" in noms1 and "Torse exotique faible" in " ".join(ajoutes1) and "Torse exotique faible" in plan_txt,
       [t0, t1, noms0, noms1, ajoutes1, plan_txt[:200]])
    q.context.close()

    # 12.5 : mode « valeurs » — l'ordre des onglets est IDENTIQUE à l'ordre du moteur (inchangé par le tri)
    q = ouvrir("?exotiques"); fixer(q, {"arme": 200, "super": 140, "classe": 170}); calculer(q)
    noms_v = lambda: [[texte(q.locator("[data-piece-ligne]").nth(i), "[data-nom-piece]") for i in range(q.locator("[data-piece-ligne]").count())] for _ in range(3) for _ in [q.click(f"[data-onglet='{_}']") or q.wait_for_timeout(150)]]
    ordre_v = []
    for i in range(3):
        q.click(f"[data-onglet='{i}']"); q.wait_for_timeout(150)
        ordre_v.append([texte(q.locator("[data-piece-ligne]").nth(j), "[data-nom-piece]") for j in range(q.locator("[data-piece-ligne]").count())])
    ok("12.5 C2-12 : mode « valeurs » — l'ordre des onglets (noms des pièces des Solutions 1 à 3) est celui du moteur, inchangé", len(ordre_v) == 3 and all(len(o) == 5 for o in ordre_v) and ordre_v[0] != ordre_v[1], ordre_v)
    # 12.6 : boutons −/+ de 28 × 28 px, signe cyan au focus clavier, ≥ 6 px entre le mot et le cadre (1 150 px et 380 px)
    q.keyboard.press("Tab")
    q.locator("[data-plus=arme]").focus(); q.wait_for_timeout(120)
    coul_focus = q.locator("[data-plus=arme]").evaluate("e => { const s = getComputedStyle(e); return [s.color, e.matches(':focus-visible'), s.outlineStyle, s.outlineColor, s.outlineWidth] }")
    tailles = q.evaluate("[...document.querySelectorAll('[data-plus]')].map(b => { const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)] })")
    ok("12.6 C2-12 : boutons −/+ de 28 × 28 px (± 1) dans les 6 cartes, et au focus clavier le signe est cyan rgb(143, 243, 255)",
       all(abs(w - 28) <= 1 and abs(h - 28) <= 1 for w, h in tailles) and coul_focus[0] == "rgb(143, 243, 255)" and coul_focus[1] == True, [tailles, coul_focus])
    # ⚠️ AJOUT (28/12/2026, relecture PR #165, C2-12) : le focus clavier garde un contour cyan 2 px (charte : tout ce qui se pilote au clavier a un contour cyan ; `outline: none` retiré). / EN: keyboard focus keeps a 2 px cyan outline.
    ok("12.6 …relecture #165 : au focus clavier du « + », contour conservé : outlineStyle solid, outlineColor rgb(143, 243, 255), outlineWidth 2px",
       coul_focus[2] == "solid" and coul_focus[3] == "rgb(143, 243, 255)" and coul_focus[4] == "2px", coul_focus)
    def mesure_mot(largeur):
        q.set_viewport_size({"width": largeur, "height": 1500}); q.wait_for_timeout(300)
        return q.evaluate("""[...document.querySelectorAll('[data-objectif]')].map(c => {
            const mot = c.querySelector('[data-mot-carte]'); const cadre = c.querySelector('[data-cadre-boutons]');
            if (!mot || !cadre) return null;
            const m = mot.getBoundingClientRect(), f = cadre.getBoundingClientRect();
            return { k: c.getAttribute('data-objectif'), espace: Math.round(f.left - m.right), auDessus: m.bottom <= f.top + 1 };
        })""")
    m1150 = mesure_mot(1150); m380 = mesure_mot(380)
    ok("12.6 …à 1 150 px ET 380 px : pour les 6 cartes, ≥ 6 px entre le bord droit du mot et le bord gauche du cadre, ou le mot est au-dessus du cadre (jamais recouvert)",
       all(e is not None and (e["espace"] >= 6 or e["auDessus"]) for e in m1150 + m380), [m1150, m380])
    q.context.close()

    # ---------- 17. ⚠️ AJOUT (29/12/2026, ergonomie lot C2, C2-14) : une seule ligne — « Équipement actuel : manque N points » et en-têtes des cartes ----------
    q = ouvrir("?exotiques")
    fixer(q, {"arme": 200})   # un objectif posé
    q.wait_for_timeout(300)
    def mesure_une_ligne(largeur):
        q.set_viewport_size({"width": largeur, "height": 1500}); q.wait_for_timeout(300)
        return q.evaluate("""() => {
            const ligne = (el) => { const cs = getComputedStyle(el); return parseFloat(cs.lineHeight) || 16; };
            const manque = document.querySelector('[data-manque-actuel]');
            const resManque = manque ? { h: Math.round(manque.getBoundingClientRect().height), lh: ligne(manque), present: true } : { present: false };
            const cartes = [...document.querySelectorAll('[data-objectif]')].map(c => {
                const actuel = c.querySelector('[data-actuel]');
                const nom = c.querySelector('div[style*="nowrap"] > span');   // le nom (1er span de l'en-tête nowrap)
                const header = actuel ? actuel.parentElement : null;
                const debord = c.scrollWidth - c.clientWidth;
                if (!actuel || !nom || !header) return { k: c.getAttribute('data-objectif'), complet: false, debord };
                const ra = actuel.getBoundingClientRect(), rn = nom.getBoundingClientRect(), rh = header.getBoundingClientRect();
                return { k: c.getAttribute('data-objectif'), complet: true, alignTop: Math.abs(ra.top - rn.top), hHeader: Math.round(rh.height), lh: ligne(header), debord };
            });
            return { resManque, cartes };
        }""")
    m14 = {}
    for L in (1150, 1000, 380):
        m14[L] = mesure_une_ligne(L)
        rm = m14[L]["resManque"]
        ok(f"14.2 C2-14 à {L} px : « Équipement actuel : manque N points » tient sur UNE ligne (hauteur = line-height à ± 2 px)",
           rm["present"] and abs(rm["h"] - rm["lh"]) <= 2, rm)
        cs = m14[L]["cartes"]
        ok(f"14.2 …à {L} px : les 6 en-têtes de cartes tiennent sur une ligne (haut du nom aligné avec « actuel N » à ± 2 px, hauteur = une ligne à ± 2 px) et aucun débordement (scrollWidth <= clientWidth)",
           len(cs) == 6 and all(c["complet"] and c["alignTop"] <= 2 and abs(c["hHeader"] - c["lh"]) <= 2 and c["debord"] <= 0 for c in cs), cs)
    q.context.close()

    ok("aucune erreur JavaScript", len(erreurs) == 0, erreurs[:3])
    b.close()
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
