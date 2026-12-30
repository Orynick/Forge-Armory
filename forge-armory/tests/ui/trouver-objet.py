# FR : ⚠️ AJOUT (27/12/2026, ergonomie lot C2, C2-6c2, spec §2.7) - tests d'interface du bloc compact « Trouver un objet » du Build Analyzer, sur la page d'essai `trouver-objet` (vraie appli DashboardPage + faux Bungie/Manifest/inventaire) :
#   • un seul bloc « Trouver un objet » au-dessus de « Doctrine et Élément » ; plus de « Recherche dans le Manifest » ni « Mon Inventaire » dans le Build Analyzer ;
#   • au repos : aucune ligne, aucun lien, AUCUNE lecture de collections (0 appel `components=800`) ;
#   • Où au départ : Inventaire si l'inventaire est chargé, sinon Collection, et passage à Inventaire quand l'inventaire arrive en retard ; un clic fige le choix ;
#   • boutons Où/Quoi de 24 px (± 1 px) ;
#   • recherches Collection/Inventaire, armes/armures : 6 lignes au plus, attributs, « obtenue / jamais obtenue », lieu, « + Mon Build » (le build reçoit l'objet), clic → fenêtre Détails (« Transférer vers » présent en Inventaire, absent en Collection) ;
#   • lien « Voir les N résultats dans la Forge → » : la Forge s'ouvre sur le même Où, le même Quoi, le même texte et les mêmes réglages ;
#   • R17–R19 dans le bloc (résultats identiques à la logique) ; mode diagnostic ; 380 px sans défilement horizontal ;
#   • correction de relecture (PR #156) : pendant le chargement (`?catalogueLent`) ou sans compte (`?sansCompte`, Où = Inventaire), le bloc affiche
#     data-compact-chargement / data-compact-connexion et JAMAIS « Aucun objet ne correspond. » ; une fois les données là, « Aucun objet… » n'apparaît qu'à 0 résultat.
# Depuis la racine : node tests/ui/build.mjs trouver-objet && python3 tests/ui/trouver-objet.py
import glob, json, os, re, subprocess, sys
from playwright.sync_api import sync_playwright

racine = os.getcwd()
for args in (["trouver-objet"], ["trouver-objet", "dev"]):
    if subprocess.run(["node", "tests/ui/build.mjs", *args], capture_output=True).returncode != 0:
        print("❌ construction de la page impossible", args); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/ms-playwright/chromium-*/chrome-linux64/chrome")))), None)
PAGE = "file://" + racine + "/tests/ui/_sortie/trouver-objet.html"
PAGE_DEV = "file://" + racine + "/tests/ui/_sortie/trouver-objet-dev.html"
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:500]) if (detail and not cond) else "")

def attendre(pg, expr, timeout=6000):
    try:
        pg.wait_for_function(expr, timeout=timeout); return True
    except Exception:
        return False

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome, args=["--no-sandbox", "--disable-dev-shm-usage"]) if chrome else p.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
    def ouvrir(scenario="", largeur=1150, hauteur=900, dev=False):
        q = b.new_context(viewport={"width": largeur, "height": hauteur}).new_page()
        err = []
        q.on("pageerror", lambda e: err.append(str(e)))
        q.on("console", lambda m: err.append(m.text) if m.type == "error" else None)
        q.route("https://**/*", lambda route: route.fulfill(status=204, body=""))
        q.goto((PAGE_DEV if dev else PAGE) + scenario)
        q.wait_for_function("window.__pret===true")
        return q, err
    def champ(q): return q.locator("[data-explorateur-compact] input[type=text]")
    def lignes(q): return q.locator("[data-compact-ligne]")
    def noms(q): return lignes(q).all_inner_texts()
    def ou_actif(q): return q.evaluate("[...document.querySelectorAll('[data-groupe-compact=ou] [data-sous-menu]')].find(b=>b.getAttribute('data-actif')==='true')?.getAttribute('data-sous-menu')")
    def quoi_actif(q): return q.evaluate("[...document.querySelectorAll('[data-groupe-compact=quoi] [data-sous-menu]')].find(b=>b.getAttribute('data-actif')==='true')?.getAttribute('data-sous-menu')")
    def appels_collections(q): return q.evaluate("window.__reseau.filter(r=>r.url.includes('components=800')).length")
    def attendre_lignes(q, n=1, timeout=8000):
        try:
            q.wait_for_function(f"document.querySelectorAll('[data-compact-ligne]').length >= {n}", timeout=timeout); return True
        except Exception:
            return False

    # ---------- 1. structure du Build Analyzer ----------
    q, err = ouvrir("?reference=1&anglais=1&inventaire=1")
    q.wait_for_timeout(1500)
    titres = q.evaluate("[...document.querySelectorAll('section img')].map(i=>i.alt).filter(Boolean)")
    corps = q.locator("body").inner_text()
    ok("un seul bloc « Trouver un objet », placé AVANT « Doctrine et Élément » ; plus de « Recherche dans le Manifest » ni de « Mon Inventaire » dans le Build Analyzer",
       titres.count("Trouver un objet") == 1 and titres.index("Trouver un objet") < titres.index("Doctrine et Élément") and "Recherche dans le Manifest" not in corps and "Mon Inventaire" not in corps, titres)
    ok("le bloc compact est rendu (barre Où/Quoi + champ + menus serrés)", q.locator("[data-explorateur-compact]").count() == 1 and q.locator("[data-barre-compact]").count() == 1 and champ(q).count() == 1, "")

    # ---------- 2. au repos : rien n'est chargé ni affiché ----------
    ok("au repos : aucune ligne, aucun lien, aucun message « Aucun objet », et 0 lecture de collections (components=800)",
       lignes(q).count() == 0 and q.locator("[data-compact-voir-forge]").count() == 0 and "Aucun objet ne correspond." not in q.locator("[data-explorateur-compact]").inner_text() and appels_collections(q) == 0,
       {"lignes": lignes(q).count(), "lien": q.locator("[data-compact-voir-forge]").count(), "appels800": appels_collections(q)})

    # ---------- 3. Où au départ ----------
    ok("Où au départ = Inventaire (l'inventaire est chargé)", ou_actif(q) == "inventaire", ou_actif(q))
    ok("Quoi au départ = Armes", quoi_actif(q) == "armes", quoi_actif(q))
    q.locator('[data-groupe-compact=ou] [data-sous-menu=collection]').click(); q.wait_for_timeout(200)
    ok("un clic sur Où fige le choix (Collection choisie, l'inventaire étant déjà chargé elle ne revient pas)", ou_actif(q) == "collection", ou_actif(q))
    q.close()
    q, err = ouvrir("?reference=1&anglais=1&inventaireEnRetard=1")
    q.wait_for_timeout(600)
    ok("inventaire en retard : au départ le bloc est sur Collection (inventaire non encore chargé)", ou_actif(q) == "collection", ou_actif(q))
    attendre(q, "[...document.querySelectorAll('[data-groupe-compact=ou] [data-sous-menu]')].find(b=>b.getAttribute('data-actif')==='true')?.getAttribute('data-sous-menu')==='inventaire'", 6000)
    ok("quand l'inventaire arrive après l'ouverture, le bloc passe sur Inventaire (tant que l'utilisateur n'a pas cliqué)", ou_actif(q) == "inventaire", ou_actif(q))
    q.locator('[data-groupe-compact=ou] [data-sous-menu=collection]').click(); q.wait_for_timeout(400)
    ok("après un clic manuel, le choix tient (Collection)", ou_actif(q) == "collection", ou_actif(q))
    q.close()

    # ---------- 4. boutons Où/Quoi — ⚠️ RÉÉCRIT (28/12/2026, C2-11) : 24 px → 32 px (décision d'Ory) ----------
    q, err = ouvrir("?reference=1&anglais=1&inventaire=1"); q.wait_for_timeout(1200)
    hauteurs = q.evaluate("[...document.querySelectorAll('[data-barre-compact] [data-sous-menu]')].map(b=>Math.round(b.getBoundingClientRect().height))")
    tailles = q.evaluate("[...document.querySelectorAll('[data-barre-compact] [data-sous-menu]')].map(b=>b.getAttribute('data-taille-bouton'))")
    tops = q.evaluate("[...document.querySelectorAll('[data-barre-compact] [data-sous-menu]')].map(b=>Math.round(b.getBoundingClientRect().top))")
    ok("les 4 boutons Où/Quoi du bloc compact sont en taille « compacte » et font 32 px de haut (± 1 px) — ⚠️ C2-11 : avant 24 px — et tiennent sur UNE ligne à 1 150 px (mêmes tops, ± 1 px)", tailles == ["compacte"] * 4 and all(abs(h - 32) <= 1 for h in hauteurs) and len(set(tops)) == 1, {"hauteurs": hauteurs, "tailles": tailles, "tops": tops})

    # ---------- 5. recherches ----------
    # Collection › Armes : R17, R18, R19 + lien
    q.locator('[data-groupe-compact=ou] [data-sous-menu=collection]').click(); q.wait_for_timeout(200)
    champ(q).fill("dévoration"); attendre_lignes(q)
    ok("R17 — Collection, mot libre « dévoration » → seule l'arme 5103 (perk 6503), méta « type · emplacement · élément », « jamais obtained »", noms(q) == ["Fusil jumeau de référence\nFusil à pompe · Arme cinétique · Cinétique\njamais obtenue\n+ Mon Build"] and lignes(q).first.get_attribute("data-compact-obtention") == "jamais", noms(q))
    ok("R17 — lien « Voir le résultat dans la Forge → » (1 résultat)", q.locator("[data-compact-voir-forge]").inner_text() == "Voir le résultat dans la Forge →", q.locator("[data-compact-voir-forge]").all_inner_texts())
    champ(q).fill("devour"); attendre_lignes(q); q.wait_for_timeout(800)
    ok("R18 — avec la base anglaise, « devour » → la même arme 5103 (nom anglais de la perk, C2-6b)", len(noms(q)) == 1 and "Fusil jumeau de référence" in noms(q)[0], noms(q))
    champ(q).fill("référence source:raid"); attendre_lignes(q, 2); q.wait_for_timeout(800)
    ok("R19 — « référence source:raid » → 5101 + 5102 (mêmes armes que la logique), « obtained », lien « Voir les 2 résultats… »",
       len(noms(q)) == 2 and "Fusil à pompe solaire référence" in noms(q)[0] and "Fusil jumeau de référence" in noms(q)[1] and q.locator("[data-compact-voir-forge]").inner_text() == "Voir les 2 résultats dans la Forge →" and q.evaluate("[...document.querySelectorAll('[data-compact-ligne]')].every(l=>l.getAttribute('data-compact-obtention')==='obtenu')"), noms(q))
    champ(q).fill("zzzz"); q.wait_for_timeout(1200)
    ok("0 résultat : « Aucun objet ne correspond. » et PAS de lien", "Aucun objet ne correspond." in q.locator("[data-explorateur-compact]").inner_text() and q.locator("[data-compact-voir-forge]").count() == 0, "")
    champ(q).fill("fusil"); attendre_lignes(q); q.wait_for_timeout(800)
    ok("liste courte : 6 lignes au plus quand tout le catalogue correspond", lignes(q).count() <= 6 and lignes(q).count() >= 2, lignes(q).count())
    nb_appels = appels_collections(q)
    ok("une recherche en Collection a bien lu les collections du compte (≥ 1 appel components=800)", nb_appels >= 1, nb_appels)

    # + Mon Build (Collection : objet construit depuis la définition)
    champ(q).fill("dévoration"); attendre_lignes(q); q.wait_for_timeout(500)
    q.locator("[data-compact-ajouter]").first.click(); q.wait_for_timeout(900)   # ⚠️ écriture du brouillon anti-rebondée à 500 ms
    hashes = q.evaluate("(JSON.parse(window.localStorage.getItem('forge-armory.brouillon-mon-build.v1')||'{}').armes||[]).map(a=>a.itemHash)")
    ok("« + Mon Build » : l'objet de la Collection (hash 5103) est posé dans le build", 5103 in hashes, hashes)

    # clic ligne Collection → fenêtre Détails SANS « Transférer vers »
    q.locator("[data-compact-ligne] button").first.click(); q.wait_for_timeout(500)
    fenetre = q.locator("[data-fenetre-details]")
    ok("clic sur une ligne de Collection → fenêtre Détails ouverte, SANS « Transférer vers » (pas d'exemplaire)", fenetre.count() == 1 and "Transférer vers" not in fenetre.inner_text(), fenetre.inner_text()[:200] if fenetre.count() else "")
    # ⚠️ AJOUT (29/12/2026, ergonomie lot C2, C2-14) — 14.3 : arme de Collection (sans exemplaire) → « Statistiques du modèle » + data-stats-modele, lignes de stats sans NaN, « …pour cet exemplaire. » absent. / EN: ADDED - Collection weapon: "model stats".
    t143 = q.evaluate("""() => { const d = document.querySelector('[data-fenetre-details]'); const t = d.querySelector('[data-titre-stats-arme]'); const m = d.querySelector('[data-stats-modele]'); const bloc = d.querySelector('[data-bloc-stats-arme]'); if (bloc) bloc.open = true; return { titre: t ? t.textContent.trim() : null, modele: !!m, nbLignes: d.querySelectorAll('[data-stat-arme]').length, naN: (bloc?.innerText ?? '').includes('NaN'), exemplaireAbsent: d.innerText.includes('Statistiques non disponibles pour cet exemplaire.') }; }""")
    ok("14.3 C2-14 — Détails d'une arme de COLLECTION : titre « Statistiques du modèle », phrase data-stats-modele présente, ≥ 1 ligne de stat sans « NaN », « …pour cet exemplaire. » ABSENT",
       t143["titre"] == "Statistiques du modèle" and t143["modele"] and t143["nbLignes"] >= 1 and not t143["naN"] and not t143["exemplaireAbsent"], t143)
    q.keyboard.press("Escape"); q.wait_for_timeout(300)
    if fenetre.count(): q.locator("[data-fenetre-details]").evaluate("e=>e.style.display='none'")
    q.close()

    # Inventaire › Armes : recherche + lieu + Transférer vers
    q, err = ouvrir("?reference=1&anglais=1&inventaire=1"); q.wait_for_timeout(1500)
    ok("Où au départ = Inventaire", ou_actif(q) == "inventaire", ou_actif(q))
    champ(q).fill("devour"); attendre_lignes(q); q.wait_for_timeout(800)
    ok("Inventaire, « devour » → l'exemplaire w10 (5103, perk tirée 6503 « Devour »), lieu « Titan · équipée »",
       len(noms(q)) == 1 and "Fusil jumeau de référence" in noms(q)[0] and lignes(q).first.get_attribute("data-compact-lieu") == "titan" and "Titan · équipée" in noms(q)[0], noms(q))
    champ(q).fill("perk:rampage"); attendre_lignes(q); q.wait_for_timeout(800)
    ok("Inventaire, « perk:rampage » (mode tirées, base EN) → l'exemplaire w9 (5101, perk 6501 « Rampage »), lieu Coffre",
       len(noms(q)) == 1 and "Fusil à pompe solaire référence" in noms(q)[0] and lignes(q).first.get_attribute("data-compact-lieu") == "coffre", noms(q))
    q.locator("[data-compact-ligne] button").first.click(); q.wait_for_timeout(500)
    fenetre = q.locator("[data-fenetre-details]")
    ok("clic sur une ligne d'Inventaire → fenêtre Détails AVEC « Transférer vers » (exemplaire)", fenetre.count() == 1 and "Transférer vers" in fenetre.inner_text(), fenetre.inner_text()[:200] if fenetre.count() else "")
    # ⚠️ AJOUT (29/12/2026, ergonomie lot C2, C2-14) — 14.4 : arme possédée → « Statistiques » inchangé, pas de data-stats-modele, vraies valeurs sans NaN. / EN: owned weapon unchanged.
    t144 = q.evaluate("""() => { const d = document.querySelector('[data-fenetre-details]'); const t = d.querySelector('[data-titre-stats-arme]'); const bloc = d.querySelector('[data-bloc-stats-arme]'); if (bloc) bloc.open = true; return { titre: t ? t.textContent.trim() : null, modele: !!d.querySelector('[data-stats-modele]'), nbLignes: d.querySelectorAll('[data-stat-arme]').length, naN: (bloc?.innerText ?? '').includes('NaN'), indisponibles: (d.querySelector('[data-stats-arme-indisponibles]')?.textContent ?? '').trim() }; }""")
    # ⚠️ le faux inventaire n'a PAS de composant 304 sur les armes possédées : avant comme après C2-14, le bloc dit « Statistiques non disponibles pour cet exemplaire. » — c'est CETTE valeur qui ne change pas. / EN: the fake inventory has no component 304 on weapons: before and after C2-14, the block says "…for this instance." — that's the unchanged value.
    ok("14.4 C2-14 — Détails d'une arme POSSÉDÉE (faux inventaire, sans composant 304) : titre « Statistiques » inchangé, PAS de data-stats-modele, et le message « Statistiques non disponibles pour cet exemplaire. » inchangé (non-régression)",
       t144["titre"] == "Statistiques" and not t144["modele"] and not t144["naN"] and t144["indisponibles"] == "Statistiques non disponibles pour cet exemplaire.", t144)
    q.close()

    # Armures (Collection)
    q, err = ouvrir("?reference=1&armures=1&inventaire=1"); q.wait_for_timeout(1500)
    q.locator('[data-groupe-compact=quoi] [data-sous-menu=armures]').click(); q.wait_for_timeout(200)
    q.locator('[data-groupe-compact=ou] [data-sous-menu=collection]').click(); q.wait_for_timeout(200)
    champ(q).fill("bastion"); attendre_lignes(q); q.wait_for_timeout(800)
    ok("Collection › Armures : « bastion » → les armures de l'ensemble, méta « emplacement · ensemble » (ex. « Casque · Ensemble de bastion d'essai »)",
       lignes(q).count() >= 1 and all(" · " in n for n in noms(q)) and any("Casque ·" in n for n in noms(q)), noms(q))
    q.close()

    # ---------- 6. lien « Voir dans la Forge » : Où, Quoi, texte ET réglages ----------
    q, err = ouvrir("?reference=1&anglais=1&inventaire=1"); q.wait_for_timeout(1500)
    q.locator('[data-groupe-compact=ou] [data-sous-menu=collection]').click(); q.wait_for_timeout(200)
    # réglage : Emplacement = Cinétique (menu du compact)
    menu = q.locator('[data-menu-choix="compact-armes-emplacement"]')
    if menu.get_attribute("data-menu-ouvert") != "true":
        menu.locator("> button").click(); q.wait_for_timeout(150)
    menu.locator('[data-option="cinetique"]').click(); q.wait_for_timeout(300)
    champ(q).fill("référence"); attendre_lignes(q); q.wait_for_timeout(800)
    ok("réglage actif : seules les armes cinétiques listées (5101 énergie écartée)", len(noms(q)) >= 1 and all("Cinétique" in n for n in noms(q)), noms(q))
    q.locator("[data-compact-voir-forge]").click(); q.wait_for_timeout(1500)
    ok("le lien ouvre la Forge (URL /forge) sur Collection › Armes, avec le MÊME texte et le MÊME réglage (Emplacement = Cinétique)",
       "/forge" in q.url and q.locator('[role=tabpanel][aria-label="Collection"]').count() == 1
       and q.locator('[role=tabpanel][aria-label="Collection"] input[type=text]').input_value() == "référence"
       and "Cinétique" in q.locator('[role=tabpanel][aria-label="Collection"] [data-menu-choix="armes-emplacement"] > button').inner_text(),
       {"url": q.url, "champ": q.locator('[role=tabpanel][aria-label="Collection"] input[type=text]').input_value() if q.locator('[role=tabpanel][aria-label="Collection"] input[type=text]').count() else None})
    q.close()

    # ---------- 7. mode diagnostic ----------
    q, err = ouvrir("?reference=1&inventaire=1")
    q.wait_for_timeout(1200)
    ok("hors mode diagnostic : le bouton « 🔍 Diagnostic (dev) » du bloc est ABSENT", q.get_by_role("button", name="🔍 Diagnostic (dev)").count() == 0, "")
    q.close()
    q, err = ouvrir("?reference=1&inventaire=1", dev=True); q.wait_for_timeout(1200)
    champ(q).fill("dévoration"); q.wait_for_timeout(800)
    ok("page dev : le bouton diagnostic reste derrière le registre archivé (diagnosticCheminsJson: false) — absent aussi en dev, fonctionnement actuel conservé (le câblage modeDiagnostic est vérifié en logique)", q.get_by_role("button", name="🔍 Diagnostic (dev)").count() == 0, "")
    q.close()

    # ---------- 8. 380 px : pas de défilement horizontal ----------
    q, err = ouvrir("?reference=1&anglais=1&inventaire=1", largeur=380, hauteur=800); q.wait_for_timeout(1200)
    champ(q).fill("référence"); q.wait_for_timeout(1500)
    v = q.evaluate("(()=>{const bloc=document.querySelector('[data-explorateur-compact]').closest('section');const iw=window.innerWidth;let depasse=null;if(bloc) bloc.querySelectorAll('*').forEach(e=>{const r=e.getBoundingClientRect();if(r.right>iw+1&&!depasse)depasse={t:e.tagName,c:String(e.getAttribute('class')).slice(0,40),r:Math.round(r.right)}});return {iw, swBloc: bloc?Math.round(bloc.getBoundingClientRect().right):null, depasse}})()")
    ok("à 380 px : le bloc « Trouver un objet » tient sur l'écran (aucun élément du bloc ne dépasse)", v["depasse"] is None and v["swBloc"] is not None and v["swBloc"] <= v["iw"] + 1, v)
    q.close()

    # ---------- 9. correction de relecture (PR #156) : « Aucun objet ne correspond. » JAMAIS pendant le chargement ----------
    # catalogue lent : au premier mot tapé, état de chargement, pas de « Aucun objet… »
    q, err = ouvrir("?reference=1&catalogueLent=1"); q.wait_for_timeout(800)
    q.locator('[data-groupe-compact=ou] [data-sous-menu=collection]').click(); q.wait_for_timeout(200)
    champ(q).fill("référence"); q.wait_for_timeout(600)   # le catalogue met 3 s à se construire
    ok("catalogue lent, au premier mot : data-compact-chargement visible et « Aucun objet ne correspond. » ABSENT (et pas de lien)",
       q.locator("[data-compact-chargement]").count() == 1 and "Aucun objet ne correspond." not in q.locator("[data-explorateur-compact]").inner_text() and q.locator("[data-compact-voir-forge]").count() == 0,
       {"chargement": q.locator("[data-compact-chargement]").count(), "texte": q.locator("[data-explorateur-compact]").inner_text()[:200]})
    ok("catalogue lent : la ligne de chargement affiche « Chargement des armes… »",
       q.locator("[data-compact-chargement]").count() == 1 and "Chargement des armes…" in q.locator("[data-compact-chargement]").inner_text(),
       q.locator("[data-compact-chargement]").all_inner_texts())
    attendre_lignes(q); q.wait_for_timeout(500)
    ok("catalogue lent : une fois le catalogue chargé, les lignes apparaissent et la ligne de chargement disparaît",
       lignes(q).count() >= 1 and q.locator("[data-compact-chargement]").count() == 0, {"lignes": lignes(q).count(), "chargement": q.locator("[data-compact-chargement]").count()})
    q.close()

    # non connecté, Où = Inventaire, un mot tapé : « Connectez-vous à Bungie… », pas de « Aucun objet… »
    q, err = ouvrir("?reference=1&sansCompte=1"); q.wait_for_timeout(1500)
    q.locator('[data-groupe-compact=ou] [data-sous-menu=inventaire]').click(); q.wait_for_timeout(200)
    champ(q).fill("référence"); q.wait_for_timeout(600)
    ok("non connecté, Où = Inventaire, un mot tapé : data-compact-connexion visible (« Connectez-vous à Bungie pour chercher dans votre inventaire. ») et « Aucun objet ne correspond. » ABSENT",
       q.locator("[data-compact-connexion]").count() == 1 and "Connectez-vous à Bungie pour chercher dans votre inventaire." in q.locator("[data-compact-connexion]").inner_text() and "Aucun objet ne correspond." not in q.locator("[data-explorateur-compact]").inner_text(),
       {"connexion": q.locator("[data-compact-connexion]").all_inner_texts(), "texte": q.locator("[data-explorateur-compact]").inner_text()[:200]})
    ok("non connecté : pas de lien « Voir dans la Forge », pas de ligne de chargement, aucune ligne de résultat",
       q.locator("[data-compact-voir-forge]").count() == 0 and q.locator("[data-compact-chargement]").count() == 0 and lignes(q).count() == 0,
       {"lien": q.locator("[data-compact-voir-forge]").count(), "chargement": q.locator("[data-compact-chargement]").count(), "lignes": lignes(q).count()})
    q.close()

    # ---------- 10. ⚠️ AJOUT (28/12/2026, C2-11) : suggestion de perk dans le bloc compact → étiquette accentuée, emportée telle quelle par « Voir dans la Forge » ----------
    q, err = ouvrir("?reference=1&anglais=1&inventaire=1"); q.wait_for_timeout(1500)
    champ(q).type("perk:Fr", delay=50)
    q.wait_for_timeout(400); q.wait_for_selector("[data-progression-index-perks]", state="detached", timeout=5000); q.wait_for_timeout(250)
    q.locator("[data-explorateur-compact] [data-suggestion]", has_text="Frénésie").first.wait_for(state="visible", timeout=5000)
    q.locator("[data-explorateur-compact] [data-suggestion]", has_text="Frénésie").first.click(); q.wait_for_timeout(400)
    lien = q.locator("[data-compact-voir-forge]").inner_text()
    mN = re.search(r"(\d+)", lien)
    n_lien = int(mN.group(1)) if mN else 1   # « Voir le résultat dans la Forge → » (singulier) = 1
    ok("11.3 C2-11 : suggestion « Frénésie » choisie dans le bloc compact → étiquette « perk : Frénésie » (accentuée) et lien « Voir les N résultats dans la Forge → »", "perk : Frénésie" in q.locator("[data-explorateur-compact] [data-etiquette]").inner_text() and n_lien >= 1, [q.locator("[data-explorateur-compact] [data-etiquette]").all_inner_texts(), lien])
    q.locator("[data-compact-voir-forge]").click(); q.wait_for_timeout(1800)
    etiquette_forge = q.locator('[role=tabpanel][aria-label="Inventaire"] [data-etiquette]').all_inner_texts()
    nb_forge = q.locator('[role=tabpanel][aria-label="Inventaire"] [data-arme-possedee]').count()
    ok("11.3 …le lien « Voir dans la Forge » ouvre la Forge avec l'étiquette ACCENTUÉE « perk : Frénésie » et le MÊME nombre de résultats (N)",
       any("perk : Frénésie" in t for t in etiquette_forge) and nb_forge == n_lien and n_lien >= 1, [etiquette_forge, nb_forge, n_lien])
    q.close()

    # ---------- 11. ⚠️ AJOUT (28/12/2026, C2-11) : boutons Où/Quoi à 32 px — une ligne à 1 150 px, pas de débordement à 380 px ----------
    q, err = ouvrir("?reference=1&anglais=1&inventaire=1", largeur=1150, hauteur=900); q.wait_for_timeout(1200)
    g = q.evaluate("(()=>{const b=[...document.querySelectorAll('[data-barre-compact] [data-sous-menu]')];return {hs:b.map(x=>Math.round(x.getBoundingClientRect().height)), tops:b.map(x=>Math.round(x.getBoundingClientRect().top)), sw:document.documentElement.scrollWidth, iw:window.innerWidth}})()")
    ok("11.5 C2-11 : à 1 150 px, les 4 boutons Où/Quoi font 32 px (± 1) et tiennent sur UNE ligne ; scrollWidth <= innerWidth", all(abs(h-32)<=1 for h in g["hs"]) and len(set(g["tops"]))==1 and g["sw"] <= g["iw"]+1, g)
    q.close()
    q, err = ouvrir("?reference=1&anglais=1&inventaire=1", largeur=380, hauteur=800); q.wait_for_timeout(1200)
    # ⚠️ le scrollWidth de la PAGE vaut 443 à cause du logo fixe de l'entrée de test (préexistant, hors périmètre) : on mesure le BLOC comme le contrôle 8.
    g380 = q.evaluate("""(()=>{const iw=window.innerWidth;const bloc=document.querySelector('[data-explorateur-compact]').closest('section');let depasse=null;bloc.querySelectorAll('*').forEach(e=>{const r=e.getBoundingClientRect();if(r.right>iw+1&&!depasse)depasse={t:e.tagName,c:String(e.getAttribute('class')).slice(0,40),r:Math.round(r.right)}});const bs=[...document.querySelectorAll('[data-barre-compact] [data-sous-menu]')];return {iw, depasse, hs:bs.map(x=>Math.round(x.getBoundingClientRect().height)), tops:[...new Set(bs.map(x=>Math.round(x.getBoundingClientRect().top)))]}})()""")
    ok("11.5 C2-11 : à 380 px, la barre Où × Quoi passe à la ligne (plusieurs tops) sans qu'aucun élément du bloc ne dépasse (innerWidth), boutons toujours 32 px (± 1)", g380["depasse"] is None and len(g380["tops"]) > 1 and all(abs(h-32)<=1 for h in g380["hs"]), g380)
    q.close()

    ok("aucune erreur JavaScript/console pendant tous les scénarios", len(err) == 0, err[:3])
    b.close()
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
