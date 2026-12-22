# FR : ⚠️ AJOUT (14/10/2026, v0.4.9) - TEST D'INTERFACE de MON BUILD avec des perks SIMULÉS (lien Forge → score) : badge « simulé », fenêtre Détails qui marque le roll RÉEL (jamais un perk simulé), bouton « Forge » (armes possédées seulement), avertissements des deux confirmations d'équipement en jeu. VRAI composant `ResumeBuild`, faux Manifest, aucune connexion à Bungie (les confirmations sont refusées). Depuis la racine : python3 tests/ui/resumebuild.py
import glob, os, subprocess, sys
from playwright.sync_api import sync_playwright
racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "resumebuild"], capture_output=True).returncode != 0: print("❌ construction de la page impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
res = []
SORTIE = "/tmp/captures-c1-4"
os.makedirs(SORTIE, exist_ok=True)
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:420]) if (detail and not cond) else "")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    pg = b.new_page(viewport={"width": 1280, "height": 1000}); erreurs = []; messages = []
    pg.on("pageerror", lambda e: erreurs.append(str(e)))
    # ⚠️ CHANGÉ (15/12/2026, lot B, B1.3) : plus de boîte navigateur — les confirmations sont les fenêtres fa-encart de l'appli ; on les refuse par « Annuler » (aucune action réelle). / EN: no browser dialog — in-app fa-encart windows, refused via "Cancel".
    PNG = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000001e221bc330000000049454e44ae426082")
    pg.route("**/www.bungie.net/**", lambda r: r.fulfill(status=200, content_type="image/png", body=PNG))
    pg.goto("file://" + racine + "/tests/ui/_sortie/resumebuild.html"); pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(400)
    ligne = lambda nom: pg.locator("li").filter(has_text=nom).first
    # ---------- badge ----------
    ok("BADGE : l'arme aux perks simulés (Fusil à paliers) porte le badge « 🔨 simulé » ; les autres armes, l'arme non possédée et l'armure n'en portent PAS (un seul badge dans tout Mon Build)", pg.locator("[data-badge-simule]").count() == 1 and ligne("Fusil à paliers").locator("[data-badge-simule]").count() == 1 and "simulé" in ligne("Fusil à paliers").inner_text(), pg.locator("[data-badge-simule]").count())
    ok("l'infobulle du badge explique : prises en compte dans le score, pas appliquées en jeu (2 colonnes)", "2 colonne" in (ligne("Fusil à paliers").locator("[data-badge-simule]").get_attribute("title") or "") and "pas appliquées en jeu" in (ligne("Fusil à paliers").locator("[data-badge-simule]").get_attribute("title") or ""))
    # ---------- fenêtre Détails : le ✓ marque le roll RÉEL ----------
    ligne("Fusil à paliers").get_by_role("button", name="Détails").click(); pg.wait_for_timeout(300)
    dlg = pg.locator("div").filter(has=pg.get_by_role("button", name="Forge : choisir les perks de cette arme")).last
    texte = pg.inner_text("body")
    ok("DÉTAILS de l'arme simulée : le ✓ de « équipé en jeu » est sur le roll RÉEL (Canon X, Chargeur X, Trait P) et PAS sur les perks simulés (Canon Y, Trait Q) : la fenêtre ne ment jamais sur ce qui est réellement équipé", "✓\nCanon X" in texte and "✓\nTrait P" in texte and "✓\nCanon Y" not in texte and "✓\nTrait Q" not in texte, [t for t in ("✓\nCanon X", "✓\nTrait P", "✓\nCanon Y", "✓\nTrait Q") if t in texte])   # ⚠️ 30/10/2026 : fenêtre unique : le ✓ et le nom sont sur deux lignes
    # ---------- bouton Forge ----------
    bouton = pg.get_by_role("button", name="Forge : choisir les perks de cette arme")
    ok("BOUTON FORGE : la fenêtre Détails d'une arme possédée propose « Forge : choisir les perks de cette arme »", bouton.count() == 1)
    bouton.click(); pg.wait_for_timeout(150)
    envois = pg.evaluate("window.__forge.map(p => ({ id: p.itemInstanceId, simules: !!p.perksSimules }))")
    ok("un clic envoie CETTE arme (exemplaire w1) à la Forge, une seule fois", len(envois) == 1 and envois[0]["id"] == "w1", envois)
    pg.get_by_role("button", name="Fermer").first.click(); pg.wait_for_timeout(150)
    ligne("Casque d'essai").get_by_role("button", name="Détails").click(); pg.wait_for_timeout(300)
    bouton_a = pg.get_by_role("button", name="Forge : choisir les mods de cette armure")
    ok("BOUTON FORGE DES ARMURES (v0.4.12) : la fenêtre Détails d'une ARMURE possédée (« Casque d'essai », exemplaire c1) propose « Forge : choisir les mods de cette armure » ; le libellé des ARMES n'y est PAS", bouton_a.count() == 1 and pg.get_by_role("button", name="Forge : choisir les perks de cette arme").count() == 0)
    bouton_a.click(); pg.wait_for_timeout(150)
    envois = pg.evaluate("window.__forge.map(p => ({ id: p.itemInstanceId, simules: !!p.perksSimules, slot: p.slot }))")
    ok("un clic envoie CETTE armure (exemplaire c1, emplacement casque) à la Forge, après l'arme (w1), une seule fois chacune", len(envois) == 2 and envois[1]["id"] == "c1" and envois[1]["slot"] == "casque" and not envois[1]["simules"], envois)
    pg.get_by_role("button", name="Fermer").first.click(); pg.wait_for_timeout(150)
    ok("une arme NON POSSÉDÉE n'a ni « Détails » ni bouton Forge (elle n'a pas de roll à choisir)", ligne("Lance-roquettes d'essai").get_by_role("button", name="Détails").count() == 0)
    # ---------- avertissements d'équipement ----------
    # ⚠️ CHANGÉ (15/12/2026, lot B, B1.3) : chaque « Équiper » ouvre la fenêtre de confirmation DORÉE (fa-encart--enjeu) ; on lit son texte puis on clique « Annuler » (refus).
    def refuser_confirmation():
        pg.wait_for_selector('div[role="dialog"].fa-encart--enjeu', timeout=8000)
        pg.wait_for_timeout(300)   # laisser React peindre le contenu de la fenêtre
        # ⚠️ CHANGÉ (15/12/2026, lot B, B1.3) : on lit le texte de la fenêtre dorée elle-même.
        m = pg.locator('div[role="dialog"].fa-encart--enjeu').last.text_content() or ""
        messages.append(m)
        pg.locator('div[role="dialog"].fa-encart--enjeu button:has-text("Annuler")').last.click()
        pg.wait_for_function("document.querySelectorAll('div[role=dialog].fa-encart--enjeu').length === 0", timeout=5000)
        pg.wait_for_timeout(150)
        return m
    ligne("Fusil à paliers").get_by_role("button", name="Équiper", exact=True).click(); pg.wait_for_timeout(200)
    m1 = refuser_confirmation()
    ok("ÉQUIPER l'arme simulée : la confirmation maison (dorée) AVERTIT que 2 colonnes de perks sont simulées, ne sont PAS appliquées en jeu, et que l'arme sera équipée avec ses perks réels", "SIMUL" in m1 and "colonne(s)" in m1 and "PAS appliqu" in m1 and "perks r" in m1, m1)
    ligne("Fusil d'essai").get_by_role("button", name="Équiper", exact=True).click(); pg.wait_for_timeout(200)
    m2 = refuser_confirmation()
    ok("ÉQUIPER une arme SANS simulation : la confirmation d'avant, sans avertissement de simulation", "Fusil d'essai" in m2 and "SIMUL" not in m2, m2)
    ok("la fenêtre de confirmation Équiper porte la mention dorée « Ceci modifie votre personnage dans Destiny 2. »", "Ceci modifie votre personnage" in m2, m2)
    pg.get_by_role("button", name="Équiper le build en jeu").click(); pg.wait_for_timeout(200)
    m3 = refuser_confirmation()
    # ⚠️ CHANGÉ (12/12/2026, ergonomie lot A, A0bis) : formulation depuis b731c48 (23/10/2026, draft-mod-armures) : « Ce build contient 1 arme avec des perks SIMULÉS… ».
    ok("ÉQUIPER TOUT LE BUILD : la confirmation compte les armes simulées (1 arme a des perks SIMULÉS, non appliqués en jeu)", "Ce build contient 1 arme avec des perks SIMUL" in m3 and "PAS appliqu" in m3, m3)
    ok("les trois confirmations ont été REFUSÉES par le test (fenêtres fa-encart--enjeu fermées par « Annuler ») : aucune action réelle chez Bungie", len(messages) == 3, len(messages))
    # ---------- v0.4.12 : une armure SANS identifiant d'exemplaire n'a aucun bouton Forge (elle n'a pas de roll à choisir) ----------
    ps = b.new_page(viewport={"width": 1280, "height": 1000}); ps.on("pageerror", lambda e: erreurs.append(str(e)))
    ps.route("**/www.bungie.net/**", lambda r: r.fulfill(status=200, content_type="image/png", body=PNG))
    ps.goto("file://" + racine + "/tests/ui/_sortie/resumebuild.html?sansid=1"); ps.wait_for_function("window.__pret===true"); ps.wait_for_timeout(300)
    ligne_sans = ps.locator("li").filter(has_text="Casque d'essai").first
    ok("une ARMURE sans identifiant d'exemplaire (elle ne vient pas de l'inventaire réel) n'a NI « Détails » NI bouton Forge : sa ligne existe, mais sans fenêtre à ouvrir", ligne_sans.count() == 1 and ligne_sans.get_by_role("button", name="Détails").count() == 0 and ps.get_by_role("button", name="Forge : choisir les mods de cette armure").count() == 0 and ps.get_by_role("button", name="Forge : choisir les perks de cette arme").count() == 0)
    ps.close()
    # ---------- FINITIONS C1-4 : énergie dépassée et valeur réelle d'une stat ajustée ----------
    pf = b.new_page(viewport={"width": 1280, "height": 1000}); pf.on("pageerror", lambda e: erreurs.append(str(e)))
    pf.route("**/www.bungie.net/**", lambda r: r.fulfill(status=200, content_type="image/png", body=PNG))
    pf.goto("file://" + racine + "/tests/ui/_sortie/resumebuild.html?finitions=1"); pf.wait_for_function("window.__pret===true"); pf.wait_for_timeout(400)
    energie = pf.locator("[data-badge-simulation-rejetee]")
    texte_energie = energie.inner_text().strip() if energie.count() else ""
    ok("CRITÈRE 15 : la phrase complète d'énergie dépassée est visible, avec N = 3, et le title est retiré", energie.count() == 1 and texte_energie == "⚠️ simulation ignorée : elle dépasse l'énergie de la pièce de 3 (irréalisable en jeu, le score l'ignore)" and energie.get_attribute("title") is None, texte_energie)
    stat = pf.locator("[data-valeur-stat='sante']")
    texte_stat = " ".join(stat.inner_text().split()) if stat.count() else ""
    ok("CRITÈRE 16 : la stat ajustée affiche « 40 (+10) · réel 30 » en petit texte secondaire", texte_stat == "40 (+10) · réel 30" and stat.locator("[data-stat-reel='sante']").count() == 1 and "var(--fa-texte-2)" in (stat.locator("[data-stat-reel='sante']").get_attribute("style") or ""), texte_stat)
    autre_stat = pf.locator("[data-valeur-stat='melee']")
    ok("CRITÈRE 16 : une stat non ajustée n'affiche pas de « réel »", "· réel" not in autre_stat.inner_text(), autre_stat.inner_text())
    pf.locator("[data-colonne-stats-build]").screenshot(path=f"{SORTIE}/capture-c1-4-stat-reel.png")
    pf.locator("[data-ajustement-moins='sante']").click(); pf.wait_for_timeout(250)
    texte_apres_moins = " ".join(stat.inner_text().split())
    ok("CRITÈRE 16 : le bouton − recalcule l'affichage sans changer le total réel (35 (+5) · réel 30)", texte_apres_moins == "35 (+5) · réel 30", texte_apres_moins)
    pf.locator("[data-ajustement-plus='sante']").click(); pf.wait_for_timeout(250)
    ok("CRITÈRE 16 : le bouton + rétablit « 40 (+10) · réel 30 »", " ".join(stat.inner_text().split()) == "40 (+10) · réel 30", stat.inner_text())
    pf.close()
    pn = b.new_page(viewport={"width": 1280, "height": 1000}); pn.on("pageerror", lambda e: erreurs.append(str(e)))
    pn.route("**/www.bungie.net/**", lambda r: r.fulfill(status=200, content_type="image/png", body=PNG))
    pn.goto("file://" + racine + "/tests/ui/_sortie/resumebuild.html?negatif=1"); pn.wait_for_function("window.__pret===true"); pn.wait_for_timeout(400)
    stat_n = pn.locator("[data-valeur-stat='sante']")
    moins_n = pn.locator("[data-ajustement-moins='sante']")
    plus_n = pn.locator("[data-ajustement-plus='sante']")
    texte_initial = " ".join(stat_n.inner_text().split())
    ok("CRITÈRE 30 : état initial Santé réelle −10, « + » actif et « − » désactivé sans ajustement", texte_initial == "-10" and not plus_n.is_disabled() and moins_n.is_disabled(), texte_initial)
    plus_n.click(); pn.wait_for_timeout(250)
    texte_ajuste = " ".join(stat_n.inner_text().split())
    moins_actif = not moins_n.is_disabled()
    ok("CRITÈRE 30 : après « + », l'affichage est « 0 (+5) · réel -10 » et « − » reste actif pour retirer le +5", texte_ajuste == "0 (+5) · réel -10" and moins_actif, {"texte": texte_ajuste, "moins_actif": moins_actif})
    if moins_actif:
        moins_n.click(); pn.wait_for_timeout(250)
    texte_retour = " ".join(stat_n.inner_text().split())
    ok("CRITÈRE 30 : « + » puis « − » ramène à −10 sans delta ni mention « réel », avec les permissions initiales", moins_actif and texte_retour == "-10" and pn.locator("[data-stat-reel='sante']").count() == 0 and pn.locator("[data-delta-stat='sante']").count() == 0 and not plus_n.is_disabled() and moins_n.is_disabled(), {"texte": texte_retour, "moins_actif": moins_actif, "reel": pn.locator("[data-stat-reel='sante']").count(), "delta": pn.locator("[data-delta-stat='sante']").count()})
    pn.close()
    ok("aucune erreur JavaScript pendant tout le scénario", len(erreurs) == 0, erreurs[:3])
    b.close()
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
