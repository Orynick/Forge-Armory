# FR : ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-9b1) - TEST D'INTERFACE de la PAGE `PageOptimiseur` refaite (optimiseur fusionné) : les DEUX modes (« Viser des valeurs » par défaut / « Atteindre des minimums » = l'ancien formulaire), le titre « ⚙️ Optimiseur d'armures » et « Retour à Build Analyzer », l'exotique à QUATRE choix (« Celle de Mon Build » grisée sans exotique dans le build, « Un précis… » qui liste les exotiques de la classe, « Aucune »), « Supposer masterwork » (menu + rappel + totaux plus hauts), l'ABSENCE de tout `data-energie-*`, « Enregistrer comme build simulé » en mode valeurs (confirmation avec la phrase sur les mods, « Annuler » n'enregistre rien, « Enregistrer » crée un load-out marqué simulé SANS toucher à Mon Build), la fenêtre unique « Doctrine incomplète » avec la phrase ajoutée, aucune requête d'écriture vers Bungie, pas de débordement à 1 150 px ni 380 px. Depuis la racine : python3 tests/ui/page-optimiseur.py   (le test construit lui-même la page)
# EN: ⚠️ ADDED - UI test of the reworked optimizer PAGE: both modes, the four-way exotic choice, masterwork, no energy-left controls, save-as-simulated with its confirmation, no Bungie writes, no overflow at 1150/380 px.
import glob, json, os, subprocess, sys
from playwright.sync_api import sync_playwright
racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "page-optimiseur"], capture_output=True).returncode != 0: print("❌ construction impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:700]) if (detail and not cond) else "")
PNG = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000001e221bc330000000049454e44ae426082")
URL = "file://" + racine + "/tests/ui/_sortie/page-optimiseur.html"
CLE_LOADOUTS = "d2-build-analyzer.loadouts.v1"
try:
    with sync_playwright() as p:
      b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
      erreurs = []
      def ouvrir(params="", largeur=1150, hauteur=1500, ctx=None):
          ctx = ctx or b.new_context(viewport={"width": largeur, "height": hauteur})
          ctx.route("**/www.bungie.net/**", lambda r: r.fulfill(status=200, content_type="image/png", body=PNG))
          q = ctx.new_page(); q.on("pageerror", lambda e: erreurs.append(str(e)))
          q.goto(URL + params); q.wait_for_function("window.__pret===true"); q.wait_for_timeout(300)
          return q
      texte = lambda q, sel: (q.locator(sel).first.inner_text().replace("\n", " ") if q.locator(sel).count() else "")
      def calculer(q, cible="200"):
          q.fill("[data-cible=arme]", cible); q.click("[data-calculer]"); q.wait_for_selector("[data-resultat]", timeout=30000); q.wait_for_timeout(250)
      def loadouts(q):
          brut = q.evaluate(f"localStorage.getItem('{CLE_LOADOUTS}')")
          return json.loads(brut) if brut else []
      def noms_solution(q):
          return [texte(q.locator("[data-piece-ligne]").nth(i), "[data-nom-piece]") for i in range(q.locator("[data-piece-ligne]").count())]

      # ---------- 1. le mode « Viser des valeurs » à l'ouverture, et le va-et-vient ----------
      q = ouvrir("?doctrineComplete")
      ok("MODE : à l'ouverture, « Viser des valeurs » est sélectionné (aria-pressed + selectionnee) avec son texte gris « · s'approcher le plus possible des valeurs choisies, sans ordre » ; l'écran des valeurs est affiché", q.locator('[data-mode-optimiseur="valeurs"]').get_attribute("aria-pressed") == "true" and "selectionnee" in (q.locator('[data-mode-optimiseur="valeurs"]').get_attribute("class") or "") and "s'approcher le plus possible des valeurs choisies, sans ordre" in q.locator("[data-mode-optimiseur]").locator("xpath=ancestor::div[1]").inner_text() and q.locator("[data-optimiseur]").count() == 1, texte(q, "[data-mode-optimiseur]"))
      q.click('[data-mode-optimiseur="minimums"]'); q.wait_for_timeout(200)
      # ⚠️ CHANGÉ (28/12/2026, C2-9b2) : le mode « minimums » est le MÊME écran (`data-optimiseur` reste monté) avec les six cartes « minimum » (`data-minimum` ×6, aucun `data-cible`) ; l'ancien formulaire a disparu (contrôle d'absence).
      ok("MODE (C2-9b2) : un clic sur « Atteindre des minimums » affiche les SIX cartes « minimum » du même écran (`data-minimum` ×6, `data-optimiseur` toujours présent, aucun `data-cible`) et l'autre texte gris « · minimums à atteindre, puis les stats dans votre ordre de priorité » ; l'ANCIEN formulaire est ABSENT (« Objectifs (minimum par stat, 0 à 100) », « Inverser », « + ajouter… » dans toute la page)",
         q.locator('[data-mode-optimiseur="minimums"]').get_attribute("aria-pressed") == "true" and q.locator("[data-minimum]").count() == 6 and q.locator("[data-cible]").count() == 0 and q.locator("[data-optimiseur]").count() == 1 and "minimums à atteindre, puis les stats dans votre ordre de priorité" in q.locator("[data-mode-optimiseur]").locator("xpath=ancestor::div[1]").inner_text() and not any(t in q.locator("[data-page-optimiseur]").inner_text() for t in ["Objectifs (minimum par stat, 0 à 100)", "Inverser", "+ ajouter…"]), [q.locator("[data-minimum]").count(), q.locator("[data-cible]").count()])
      q.click('[data-mode-optimiseur="valeurs"]'); q.wait_for_timeout(200)
      ok("MODE : retour à « Viser des valeurs » : les six objectifs (`data-cible` ×6) reviennent sur le même écran monté", q.locator('[data-mode-optimiseur="valeurs"]').get_attribute("aria-pressed") == "true" and q.locator("[data-optimiseur]").count() == 1 and q.locator("[data-cible]").count() == 6)

      # ---------- 2. titre et retour ----------
      ok("EN-TÊTE : titre « ⚙️ Optimiseur d'armures » et bouton « Retour à Build Analyzer » (BoutonAction, texte en aria-label) ; le clic appelle le retour", "⚙️ Optimiseur d'armures" in q.locator("h3").first.inner_text() and q.locator('h3 button[aria-label="Retour à Build Analyzer"]').count() == 1 and (q.locator('h3 button[aria-label="Retour à Build Analyzer"]').click(), q.wait_for_timeout(150), q.evaluate("window.__retour"))[2] == 1)

      # ---------- 5. aucun data-energie-* ----------
      ok("ÉNERGIE LIBRE RETIRÉE : aucun attribut data-energie-* dans toute la page", q.evaluate("[...document.querySelectorAll('*')].filter(e => [...e.attributes].some(a => a.name.startsWith('data-energie-'))).length") == 0)

      # ---------- 3. exotique : « Celle de Mon Build » grisée sans exotique ----------
      ok("EXOTIQUE : sans exotique dans Mon Build, « Celle de Mon Build » est grisée avec sa raison au survol « Mon Build ne porte pas d'armure exotique. »", q.locator('[data-exotique="monBuild"]').is_disabled() and q.locator('[data-exotique="monBuild"]').get_attribute("title") == "Mon Build ne porte pas d'armure exotique.")
      q.click('[data-exotique="aucune"]'); q.wait_for_timeout(150)
      calculer(q)
      ok("EXOTIQUE « Aucune » : aucune solution ne contient de pièce exotique", all("exotique d'essai" not in n for n in noms_solution(q)) and q.locator('[data-exotique="aucune"]').get_attribute("aria-pressed") == "true", noms_solution(q))
      # « Un précis… » grisé sans exotique chargée pour la classe (variante sans ?exotiques)
      ok("EXOTIQUE : sans aucune armure exotique chargée pour la classe, « Un précis… » est grisé « Aucune armure exotique chargée pour cette classe. »", q.locator('[data-exotique="precis"]').get_attribute("aria-disabled") == "true" and q.locator('[data-exotique="precis"]').get_attribute("title") == "Aucune armure exotique chargée pour cette classe.")
      q.context.close()

      # ---------- 3 bis. exotiques chargés : « Un précis… » liste la classe, « Celle de Mon Build » marche ----------
      q = ouvrir("?doctrineComplete&exotiques&exotiqueBuild")
      ok("EXOTIQUE : avec un exotique dans Mon Build, « Celle de Mon Build » est active ; « Un précis… » ouvre une liste « nom · emplacement » des exotiques de la classe", not q.locator('[data-exotique="monBuild"]').is_disabled() and q.locator('[data-menu-choix="exotique-precis"]').count() == 1 and (q.locator('[data-menu-choix="exotique-precis"] > button').click(), q.wait_for_timeout(150), q.locator('[data-menu-choix="exotique-precis"] [data-option]').all_inner_texts())[2] == ["Torse exotique d'essai · Torse", "Objet de classe exotique d'essai · Objet de classe"], [q.locator('[data-menu-choix="exotique-precis"] [data-option]').all_inner_texts()])
      q.locator('[data-menu-choix="exotique-precis"] [data-option="torseX"]').click(); q.wait_for_timeout(200)
      ok("EXOTIQUE « Un précis… » : choisir une ligne sélectionne « Un précis… » (aria-pressed)", q.locator('[data-exotique="precis"]').get_attribute("aria-pressed") == "true")
      calculer(q)
      ok("EXOTIQUE « Un précis… » : le calcul garde la pièce choisie dans chaque solution", all((q.click(f"[data-onglet='{i}']"), q.wait_for_timeout(120), "Torse exotique d'essai" in noms_solution(q))[2] for i in range(q.locator("[data-onglet]").count())), noms_solution(q))
      q.click("[data-onglet='0']"); q.wait_for_timeout(150)
      q.click('[data-exotique="monBuild"]'); q.wait_for_timeout(150)
      calculer(q)
      ok("EXOTIQUE « Celle de Mon Build » : le calcul garde l'exotique du build dans chaque solution", all((q.click(f"[data-onglet='{i}']"), q.wait_for_timeout(120), "Torse exotique d'essai" in noms_solution(q))[2] for i in range(q.locator("[data-onglet]").count())), noms_solution(q))
      q.context.close()

      # ---------- 4. supposer masterwork ----------
      q = ouvrir("?doctrineComplete")
      calculer(q)
      # ⚠️ la stat CIBLÉE est plafonnée à l'objectif par le solveur : on compare une stat NON ciblée (Santé). / EN: targeted stat is capped at the objective; compare a non-targeted stat.
      total_aucun = texte(q, "[data-etat=sante]").split()[0]
      q.locator('[data-menu-choix="masterwork-optimiseur"] > button').click(); q.wait_for_timeout(150)
      q.locator('[data-menu-choix="masterwork-optimiseur"] [data-option="tout"]').click(); q.wait_for_timeout(200)
      ok("MASTERWORK « Tout » : le rappel data-rappel-masterwork apparaît sous les réglages", q.locator("[data-rappel-masterwork]").count() == 1 and "RÉELLEMENT" in texte(q, "[data-rappel-masterwork]"))
      calculer(q)
      total_tout = texte(q, "[data-etat=sante]").split()[0]
      ok("MASTERWORK : avec « Tout », les totaux d'une solution sont PLUS HAUTS qu'avec « Aucune » sur une stat non ciblée (Santé, pièces non masterworkées)", int(total_tout) > int(total_aucun), [total_aucun, total_tout])
      q.locator('[data-menu-choix="masterwork-optimiseur"] > button').click(); q.wait_for_timeout(150)
      q.locator('[data-menu-choix="masterwork-optimiseur"] [data-option="aucun"]').click(); q.wait_for_timeout(200)
      ok("MASTERWORK « Aucune » : le rappel disparaît", q.locator("[data-rappel-masterwork]").count() == 0)

      # ---------- 6. enregistrer comme build simulé (doctrine complète) ----------
      calculer(q)   # un résultat affiché (le choix « Aucune » de masterwork a effacé le précédent)
      q.fill("[data-nom-build-simule]", "Test simulé C2-9b1"); q.click("[data-enregistrer-simule]"); q.wait_for_selector("div[role=dialog]", timeout=5000); q.wait_for_timeout(200)
      dlg = q.locator("div[role=dialog]").last
      # ⚠️ le titre de la modale est rendu en capitales par la charte (text-transform) : comparaison insensible à la casse. / EN: modal title is uppercased by the charter: case-insensitive compare.
      ok("ENREGISTRER (mode valeurs) : la fenêtre de confirmation porte le titre « Enregistrer comme build simulé » et la phrase « Les réglages de mods ne sont pas enregistrés : suivez le plan en jeu. » avec le bouton « Enregistrer »", "enregistrer comme build simulé" in dlg.inner_text().lower() and "Les réglages de mods ne sont pas enregistrés : suivez le plan en jeu." in dlg.inner_text() and dlg.get_by_role("button", name="Enregistrer", exact=True).count() == 1, dlg.inner_text()[:300])
      dlg.get_by_role("button", name="Annuler").click(); q.wait_for_timeout(300)
      ok("ENREGISTRER : « Annuler » n'enregistre RIEN (aucun load-out) et ne touche pas à Mon Build", loadouts(q) == [] and q.evaluate("window.__ajoutes.length") == 0, loadouts(q))
      q.click("[data-enregistrer-simule]"); q.wait_for_selector("div[role=dialog]", timeout=5000); q.wait_for_timeout(200)
      q.locator("div[role=dialog]").last.get_by_role("button", name="Enregistrer", exact=True).click(); q.wait_for_timeout(400)
      lo = loadouts(q)
      ok("ENREGISTRER : « Enregistrer » crée un load-out marqué « simulé » (estSimulation), sans toucher à Mon Build ; les 5 pièces de la solution y figurent (build.armure), aucun mod simulé", len(lo) == 1 and lo[0].get("estSimulation") is True and lo[0].get("nom") == "Test simulé C2-9b1" and q.evaluate("window.__ajoutes.length") == 0 and len(lo[0].get("build", {}).get("armure", [])) == 5, [ {k: lo[0][k] for k in ("nom", "estSimulation")} if lo else None ])
      q.context.close()

      # ---------- 7. doctrine incomplète : UNE seule fenêtre, avec la phrase ajoutée ----------
      q = ouvrir("?exotiques")   # doctrine incomplète (demoBuild), exotiques chargés
      calculer(q)
      q.fill("[data-nom-build-simule]", "Test doctrine"); q.click("[data-enregistrer-simule]"); q.wait_for_selector("div[role=dialog]", timeout=5000); q.wait_for_timeout(200)
      dlgs = q.locator("div[role=dialog]")
      ok("DOCTRINE INCOMPLÈTE : UNE SEULE fenêtre « Doctrine incomplète » (bouton « Enregistrer quand même »), avec la phrase sur les mods ajoutée à la fin", dlgs.count() == 1 and "doctrine incomplète" in dlgs.first.inner_text().lower() and "Enregistrer quand même" in dlgs.first.inner_text() and "Les réglages de mods ne sont pas enregistrés : suivez le plan en jeu." in dlgs.first.inner_text(), [dlgs.nth(i).inner_text()[:200] for i in range(dlgs.count())])
      q.context.close()

      # ---------- 8. aucune requête d'écriture vers Bungie ----------
      q = ouvrir("?doctrineComplete&exotiques&exotiqueBuild")
      calculer(q)
      q.fill("[data-nom-build-simule]", "Test réseau"); q.click("[data-enregistrer-simule]"); q.wait_for_selector("div[role=dialog]", timeout=5000); q.wait_for_timeout(200)
      q.locator("div[role=dialog]").last.get_by_role("button", name="Enregistrer", exact=True).click(); q.wait_for_timeout(400)
      q.click('[data-mode-optimiseur="minimums"]'); q.wait_for_timeout(200)
      q.click('[data-mode-optimiseur="valeurs"]'); q.wait_for_timeout(200)
      ecritures = q.evaluate("window.__reseau.filter(r => r.methode !== 'GET' || r.url.includes('bungie.net'))")
      ok("RÉSEAU : pendant toute la série, aucune requête d'écriture (ni même de lecture) vers Bungie", ecritures == [], ecritures)

      # ---------- 9. 1 150 px et 380 px : rien ne déborde, DANS LES DEUX MODES (⚠️ relecture PR #160 : le mode « valeurs » avec une solution affichée aussi) ----------
      calculer(q)   # mode « Viser des valeurs » AVEC une solution affichée
      for largeur in (1150, 380):
          q.set_viewport_size({"width": largeur, "height": 1500}); q.wait_for_timeout(250)
          ok(f"DÉBORDEMENT mode « Viser des valeurs » (solution affichée) : à {largeur} px, scrollWidth <= innerWidth (rien ne déborde)", q.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1") and q.locator("[data-resultat]").count() == 1, q.evaluate("({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })"))
      # ⚠️ CHANGÉ (28/12/2026, C2-9b2) : débordement du mode « minimums » AVEC UNE SOLUTION AFFICHÉE (minimum atteignable : exotiques chargés, torse exotique) — le composant reste monté.
      q.click('[data-mode-optimiseur="minimums"]'); q.wait_for_timeout(250)
      q.fill("[data-minimum=arme]", "200"); q.click("[data-calculer]"); q.wait_for_selector("[data-resultat]", timeout=30000); q.wait_for_timeout(250)
      for largeur in (1150, 380):
          q.set_viewport_size({"width": largeur, "height": 1500}); q.wait_for_timeout(250)
          ok(f"DÉBORDEMENT mode « Atteindre des minimums » (solution affichée : {q.locator('[data-piece-ligne]').count()} pièces) : à {largeur} px, scrollWidth <= innerWidth (rien ne déborde)", q.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1") and q.locator("[data-piece-ligne]").count() == 5 and q.locator("[data-minimum]").count() == 6, q.evaluate("({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })"))
      q.context.close()

      ok("aucune erreur JavaScript", len(erreurs) == 0, erreurs[:3])
      b.close()
except Exception:
    import traceback; traceback.print_exc(); res.append(False)
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
