# FR : ⚠️ AJOUT (16/12/2026, ergonomie lot B, B10.4) - TEST D'INTERFACE de la recherche conservée
# pendant la lecture (page `legendarium-recherche`, vrai Bibliotheque + charte.css) : chercher
# « zéphyr » (3 résultats), ouvrir le 2ᵉ → barre « Résultat 2 / 3 pour « zéphyr » » avec
# <mark class="fa-surlignage"> sur le mot ; « Suivant » → 3/3 (désactivé, « Dernier résultat ») ;
# « Précédent » jusqu'au 1ᵉʳ (désactivé, « Premier résultat ») ; « Retour aux résultats » réaffiche
# la liste avec la même recherche ; « Effacer la recherche » vide le champ (la page reste) ;
# ouvrir un livre directement vide toujours la recherche. À 380 px : la barre passe à la ligne sans
# défilement horizontal. Aucun appel réseau réel.
# ⚠️ AJOUT (27/12/2026, ergonomie lot C2, C2-7) : champ commun à étiquettes (ChampRecherche) : « +zéphyr » posé en étiquette puis retiré par « × » ;
# deux mots dont un absent → « Aucun résultat » (règle « tous les mots ») ; suggestions de `rubrique:` (clic → étiquette `rubrique:"Légendes D2"`) ;
# rubrique + mot (3 résultats / 0) ; surlignage sans les critères `rubrique:` ; ligne d'aide exacte ; champ à 380 px avec deux étiquettes.
# Depuis la racine : node tests/ui/build.mjs legendarium-recherche && python3 tests/ui/legendarium-recherche.py
import glob, os, subprocess, sys
from playwright.sync_api import sync_playwright
racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "legendarium-recherche"], capture_output=True).returncode != 0: print("❌ construction impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/ms-playwright/chromium-*/chrome-linux64/chrome")))), None)
PAGE = "file://" + racine + "/tests/ui/_sortie/legendarium-recherche.html"
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:400]) if (detail and not cond) else "")
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=chrome, args=["--no-sandbox", "--disable-dev-shm-usage"]) if chrome else p.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        def ouvrir(largeur=1150, hauteur=850):
            q = b.new_context(viewport={"width": largeur, "height": hauteur}).new_page()
            err = []
            q.on("pageerror", lambda e: (err.append(str(e)), print("PAGEERROR:", str(e)[:200])))
            q.goto(PAGE); q.wait_for_function("window.__pret===true"); q.wait_for_timeout(600)
            q.locator('button[data-section="legendes"]').click(); q.wait_for_timeout(500)
            return q, err
        q, err = ouvrir(1150)
        champ = q.locator('input[aria-label="Rechercher dans le Lore"]')
        resultats = q.locator("[data-resultats-recherche] li button")
        q.fill('input[aria-label="Rechercher dans le Lore"]', "zéphyr"); q.wait_for_timeout(400)
        ok("recherche « zéphyr » : 3 résultats", resultats.count() == 3, resultats.count())
        resultats.nth(1).click(); q.wait_for_timeout(400)
        barre = q.locator("[data-barre-resultat]")
        ok("2ᵉ résultat ouvert : barre « Résultat 2 / 3 pour « zéphyr » »", barre.count() == 1 and "Résultat 2 / 3 pour « zéphyr »" in barre.inner_text(), barre.inner_text()[:120] if barre.count() else "absente")
        ok("barre : libellés « Résultat précédent » / « Résultat suivant » (décision d'Ory 16/12, ne plus confondre avec la nav de page)", barre.count() == 1 and "Résultat précédent" in barre.inner_text() and "Résultat suivant" in barre.inner_text(), barre.inner_text()[:200] if barre.count() else "absente")
        ok("la liste de résultats est remplacée par la page (zone de lecture visible)", q.locator("[data-zone-lecture]").count() == 1 and q.locator("[data-resultats-recherche]").count() == 0)
        marks = q.locator("[data-zone-lecture] mark.fa-surlignage")
        ok("mot surligné : <mark class=\"fa-surlignage\"> présent dans le texte lu, et AUCUN sur « Ombre » (terme non cherché ici)", marks.count() >= 1 and all("ombre" not in m.lower() for m in marks.all_inner_texts()), [m for m in marks.all_inner_texts()])
        q.locator("[data-resultat-suivant]").click(); q.wait_for_timeout(300)
        ok("« Résultat suivant » → « Résultat 3 / 3 » (page « Le Zéphyr » : le TITRE aussi est surligné), « Résultat suivant » désactivé + « Dernier résultat »", "Résultat 3 / 3" in q.locator("[data-compteur-resultat]").inner_text() and q.locator("[data-resultat-suivant]").is_disabled() and "Dernier résultat" in barre.inner_text() and q.locator("[data-zone-lecture] h4 mark.fa-surlignage").count() == 1, q.locator("[data-zone-lecture] h4").inner_html())
        q.locator("[data-resultat-precedent]").click(); q.wait_for_timeout(300)
        q.locator("[data-resultat-precedent]").click(); q.wait_for_timeout(300)
        ok("« Résultat précédent » ×2 → « Résultat 1 / 3 », « Résultat précédent » désactivé + « Premier résultat »", "Résultat 1 / 3" in q.locator("[data-compteur-resultat]").inner_text() and q.locator("[data-resultat-precedent]").is_disabled() and "Premier résultat" in barre.inner_text())
        q.locator("[data-retour-resultats]").click(); q.wait_for_timeout(300)
        ok("« Retour aux résultats » : la liste réapparaît, même recherche (champ toujours « zéphyr »)", q.locator("[data-resultats-recherche]").count() == 1 and resultats.count() == 3 and champ.input_value() == "zéphyr")
        resultats.nth(0).click(); q.wait_for_timeout(300)
        q.locator("[data-effacer-recherche]").click(); q.wait_for_timeout(300)
        ok("« Effacer la recherche » : champ vidé, la page en cours RESTE ouverte (pas de barre)", champ.input_value() == "" and q.locator("[data-zone-lecture]").count() == 1 and q.locator("[data-barre-resultat]").count() == 0)
        q.fill('input[aria-label="Rechercher dans le Lore"]', "zéphyr"); q.wait_for_timeout(300)
        q.locator("[data-livre]").first.click(); q.wait_for_timeout(300)
        ok("ouvrir un livre directement (pas depuis un résultat) vide toujours la recherche", champ.input_value() == "" and q.locator("[data-barre-resultat]").count() == 0)
        ok("pas d'erreur de page", not err, err[:2])

        # ---------- ⚠️ AJOUT (27/12/2026, C2-7) : étiquettes, rubrique:, règle « tous les mots » ----------
        champC = q.locator('[data-champ-recherche=legendarium]')
        champCI = champC.locator("input")   # le <input> de saisie DANS le champ à étiquettes
        etiquettes = champC.locator("[data-etiquette]")
        champCI.fill("+zéphyr "); q.wait_for_timeout(300)
        ok("C2-7 : « +zéphyr » tapé → étiquette « +zéphyr » posée ([data-etiquette]), champ de saisie vidé, et les MÊMES 3 résultats qu'avec « zéphyr »",
           etiquettes.count() == 1 and "+zéphyr" in etiquettes.first.inner_text() and champ.input_value() == "" and resultats.count() == 3,
           {"etiquettes": etiquettes.all_inner_texts(), "champ": champ.input_value(), "resultats": resultats.count()})
        etiquettes.locator("button").first.click(); q.wait_for_timeout(300)
        ok("C2-7 : le « × » de l'étiquette la retire → plus d'étiquette, la liste de résultats disparaît",
           etiquettes.count() == 0 and q.locator("[data-resultats-recherche]").count() == 0 and q.locator("[data-resultats-vides]").count() == 0,
           {"etiquettes": etiquettes.count(), "liste": q.locator("[data-resultats-recherche]").count()})
        champ.fill("zéphyr introuvablexyz"); q.wait_for_timeout(400)
        ok("C2-7 : deux mots dont un absent de toutes les pages → « Aucun résultat pour « zéphyr introuvablexyz » » (règle « tous les mots »)",
           q.locator("[data-resultats-vides]").count() == 1 and "Aucun résultat pour « zéphyr introuvablexyz »" in q.locator("[data-resultats-vides]").inner_text(),
           q.locator("[data-resultats-vides]").inner_text() if q.locator("[data-resultats-vides]").count() else "absent")
        champCI.fill("rubrique:lé"); q.wait_for_timeout(300)
        sugg = champC.locator("[data-suggestion]")
        ok("C2-7 : « rubrique:lé » → la liste de suggestions s'ouvre ([data-suggestion]) et contient « Légendes D2 »",
           sugg.count() >= 1 and any("Légendes D2" in s for s in sugg.all_inner_texts()), sugg.all_inner_texts())
        q.locator('[data-suggestion="Légendes D2"]').click(); q.wait_for_timeout(300)
        ok("C2-7 : clic sur la suggestion « Légendes D2 » → étiquette `rubrique:\"Légendes D2\"` posée (les 4 pages de la section listées)",
           etiquettes.count() == 1 and "Légendes D2" in etiquettes.first.inner_text() and resultats.count() == 4,
           {"etiquettes": etiquettes.all_inner_texts(), "resultats": resultats.count()})
        champCI.fill("zéphyr"); q.wait_for_timeout(400)
        ok("C2-7 : `rubrique:\"Légendes D2\"` + « zéphyr » → 3 résultats",
           resultats.count() == 3, resultats.count())
        resultats.nth(0).click(); q.wait_for_timeout(400)
        marks = q.locator("[data-zone-lecture] mark.fa-surlignage")
        ok("C2-7 : page lue depuis un résultat avec `rubrique:\"Légendes D2\" zéphyr` → <mark> sur « zéphyr » seulement, AUCUN <mark> contenant « Légendes »",
           marks.count() >= 1 and all("zéphyr" in m.lower() for m in marks.all_inner_texts()) and not any("légendes" in m.lower() for m in marks.all_inner_texts()),
           marks.all_inner_texts())
        q.locator("[data-retour-resultats]").click(); q.wait_for_timeout(300)
        etiquettes.locator("button").first.click(); q.wait_for_timeout(200)
        champCI.fill('rubrique:"Grimoire D1" '); q.wait_for_timeout(200)
        champCI.fill("zéphyr"); q.wait_for_timeout(400)
        ok("C2-7 : `rubrique:\"Grimoire D1\"` + « zéphyr » → aucun résultat (aucune page du Grimoire D1 ne contient « zéphyr »)",
           q.locator("[data-resultats-vides]").count() == 1 and resultats.count() == 0, q.locator("[data-resultats-vides]").inner_text() if q.locator("[data-resultats-vides]").count() else "absent")
        ok("C2-7 : la ligne d'aide affiche le texte exact : « + » obligatoire, « - » exclu, « \"phrase exacte\" », « rubrique: »",
           champC.locator(".fa-champ-recherche__aide").inner_text() == '« + » obligatoire, « - » exclu, « "phrase exacte" », « rubrique: »',
           champC.locator(".fa-champ-recherche__aide").inner_text())
        ok("C2-7 : aucune erreur de page pendant les nouveaux scénarios", not err, err[:2])
        q.context.close()
        # ---------- 380 px : la barre passe à la ligne, pas de défilement horizontal ----------
        q, err = ouvrir(380, 800)
        q.fill('input[aria-label="Rechercher dans le Lore"]', "zéphyr"); q.wait_for_timeout(300)
        q.locator("[data-resultats-recherche] li button").nth(0).click(); q.wait_for_timeout(400)
        v = q.evaluate("({sw: document.documentElement.scrollWidth, iw: window.innerWidth})")
        ok("380 px : la barre « Résultat i / N » passe à la ligne, scrollWidth <= innerWidth", v["sw"] <= v["iw"], v)
        # ⚠️ AJOUT (16/12/2026, lot B, B11, revue #105) : jamais de retour à la ligne DANS un bouton de nav (refusé par Ory) — taille compacte, une seule ligne.
        hauteurs = [b.bounding_box()["height"] for b in list(q.locator("[data-nav-precedente]").all()) + list(q.locator("[data-nav-suivante]").all())]
        ok("380 px (revue #105) : chaque bouton de nav de page tient sur UNE ligne (hauteur <= 30 px, fa-eq--compacte)", len(hauteurs) == 4 and all(h <= 30 for h in hauteurs), hauteurs)
        # ⚠️ AJOUT (27/12/2026, C2-7) : le champ avec deux étiquettes ne déborde pas à 380 px
        champC380 = q.locator('[data-champ-recherche=legendarium]')
        champC380.locator("input").fill('+zéphyr rubrique:"Légendes D2" '); q.wait_for_timeout(300)
        v = q.evaluate("(() => { const c = document.querySelector('[data-champ-recherche=legendarium]'); return { swChamp: c.scrollWidth, cwChamp: c.clientWidth, sw: document.documentElement.scrollWidth, iw: window.innerWidth }; })()")
        ok("C2-7 : 380 px — le champ avec deux étiquettes ne déborde pas (scrollWidth du champ <= clientWidth, et scrollWidth de la page <= innerWidth)",
           v["swChamp"] <= v["cwChamp"] + 1 and v["sw"] <= v["iw"], v)
        q.context.close()
        print(f"\n{sum(res)}/{len(res)} contrôles réussis")
        sys.exit(0 if all(res) else 1)
except Exception:
    import traceback; traceback.print_exc()
    print(f"\n{sum(res)}/{len(res)} contrôles réussis")
    sys.exit(1)
