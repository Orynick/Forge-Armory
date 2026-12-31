# FR : ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-13) - TEST D'INTERFACE des blocs du score repliables :
# les six cartes du score (contexte + piliers 1 à 5) sont des BlocRepliable à équerres avec titre dessiné,
# repliées au départ ; la note « N/100 » (et le badge « simulé » du pilier 5) restent visibles à droite du
# titre ; « Tout replier / Tout déplier » agit sur les onze blocs de la vue Build Analyzer ; un clic du
# panneau Score ouvre le bloc puis y amène l'écran ; le score ne change pas ; à 380 px aucun débordement
# ni chevauchement titre/aDroite ; un bloc existant sans aDroite garde son titre tel quel.
# Entrée : `panneau-resultat` (vraie appli, DashboardPage + panneau Score). Depuis la racine :
# node tests/ui/build.mjs panneau-resultat && python3 tests/ui/blocs-score.py
import glob, os, subprocess, sys
from playwright.sync_api import sync_playwright
racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "panneau-resultat"], capture_output=True).returncode != 0: print("❌ construction impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/ms-playwright/chromium-*/chrome-linux64/chrome")))), None)
PAGE = "file://" + racine + "/tests/ui/_sortie/panneau-resultat.html"
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:600]) if (detail and not cond) else "")
SCORE_BLOCS = ["contexte", "pilier-1", "pilier-2", "pilier-3", "pilier-4", "pilier-5"]
AUTRES_BLOCS = ["trouver-objet", "doctrine", "mon-build", "artefact", "sauvegarde"]
LIBELLES = {"contexte": "0. Contexte du build", "pilier-1": "1. Doctrine élémentaire", "pilier-2": "2. Armes et Armures", "pilier-3": "3. Artefact", "pilier-4": "4. Effets du Build", "pilier-5": "5. Statistiques"}
PILIERS = {"pilier-1": "element_doctrine", "pilier-2": "loot_coherence", "pilier-3": "perks_artefact", "pilier-4": "verbes_element", "pilier-5": "stats_2_0"}
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=chrome, args=["--no-sandbox", "--disable-dev-shm-usage"]) if chrome else p.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        TAILLE_TITRE = ":root{--hauteur-logo-titre:clamp(2.6rem, calc((min(1032px, 100vw - 1.1rem) - 3rem - 3rem) / 5 * 1024 / 4316), 3.5rem);}"
        # ⚠️ AJOUT (28/12/2026, relecture PR #166, C2-13, contrôle 13.9) : injecte AUSSI BlocRepliable.css (l'entrée n'embarque que charte.css) pour mesurer les titres comme dans l'appli. / EN: also inject BlocRepliable.css for the title measurements (control 13.9).
        CSS_BLOCS = open("src/components/BlocRepliable.css").read()
        def ouvrir(largeur=1150, hauteur=900):
            # ⚠️ CHANGÉ (28/12/2026, relecture PR #166, C2-13) : `reduced_motion="reduce"` → `defilerVers` défile en INSTANTANÉ (déterministe) et l'animation d'ouverture est coupée : le contrôle 13.5 mesure l'état final, pas un arrêt sur image du scroll doux. / EN: reduced motion → instant scroll, deterministic 13.5.
            q = b.new_context(viewport={"width": largeur, "height": hauteur}, reduced_motion="reduce").new_page()
            err = []
            q.on("pageerror", lambda e: err.append(str(e)))
            # ⚠️ l'entrée ne charge que charte.css : on remet la VRAIE variable de hauteur de titre (index.css :root) pour mesurer les blocs comme dans l'appli. / EN: the entry loads only charte.css: restore the real title-height variable.
            q.add_init_style = None
            q.goto(PAGE); q.add_style_tag(content=TAILLE_TITRE); q.add_style_tag(content=CSS_BLOCS)
            q.wait_for_function("window.__pret===true")
            # ⚠️ attend que le score affiché soit CELUI ATTENDU (données factices prêtes), sinon lecture trop tôt (course constatée en CI). / EN: waits for the displayed score to BE the expected one.
            q.wait_for_function("() => { const e = document.querySelector('[data-panneau-resultat] .score-global'); return !!(e && e.textContent.trim() === window.__attendu('neutre') + '/100'); }", timeout=20000)
            q.wait_for_timeout(400)
            return q, err

        q, err = ouvrir()
        # ---------- 13.1 : les six blocs existent, REPLIÉS au départ ; les cinq autres ouverts ----------
        etat = q.evaluate("""(ids) => ids.map(id => { const s = document.querySelector(`section[data-bloc-repliable="${id}"]`); const t = s && s.querySelector('.bloc__titre'); return { id, existe: !!s, expanded: t ? t.getAttribute('aria-expanded') : null }; })""", SCORE_BLOCS + AUTRES_BLOCS)
        ok("13.1 C2-13 : les 6 blocs du score existent (section[data-bloc-repliable]) et sont REPLIÉS au départ (aria-expanded=\"false\") ; les 5 autres blocs de la vue sont OUVERTS (aria-expanded=\"true\")",
           all(e["existe"] and e["expanded"] == "false" for e in etat[:6]) and all(e["existe"] and e["expanded"] == "true" for e in etat[6:]), etat)

        # ---------- 13.2 : équerres + titre dessiné (alt = libellé exact) ; plus de .pilier-carte dans les blocs ----------
        t132 = q.evaluate("""(ids) => ids.map(id => { const s = document.querySelector(`section[data-bloc-repliable="${id}"]`); const img = s && s.querySelector('.bloc__titre img'); return { id, cadre: !!(s && s.querySelector('.bloc__cadre')), alt: img ? img.getAttribute('alt') : null, src: img ? img.getAttribute('src') : null, pilierCarte: s ? s.querySelectorAll('.pilier-carte').length : -1 }; })""", SCORE_BLOCS)
        ok("13.2 C2-13 : chaque bloc du score a ses équerres (.bloc__cadre) et son titre dessiné (img, alt = libellé exact, src = assets/blocs-repliables/) ; AUCUN .pilier-carte dans les six blocs",
           all(e["cadre"] and e["alt"] == LIBELLES[e["id"]] and "assets/blocs-repliables/" in (e["src"] or "") and e["pilierCarte"] == 0 for e in t132), t132)

        # ---------- 13.3 : note « N/100 » visible à droite du titre, replié COMME déplié ; badge « simulé » du pilier 5 ----------
        def note_et_pos(bloc):
            return q.evaluate("""(b) => { const s = document.querySelector(`section[data-bloc-repliable="${b}"]`); if (!s) return null; const ad = s.querySelector('[data-a-droite]'); const titre = s.querySelector('.bloc__titre'); if (!ad || !titre) return null; const rA = ad.getBoundingClientRect(), rT = titre.getBoundingClientRect(); return { texte: ad.textContent.trim(), droite: rA.left >= rT.right - 1, memeLigne: Math.abs((rA.top + rA.height/2) - (rT.top + rT.height/2)) < rT.height/2 + 2, visible: rA.width > 0 && rA.height > 0 }; }""", bloc)
        notes_replie = {b: note_et_pos(b) for b in ["pilier-1", "pilier-2", "pilier-3", "pilier-4", "pilier-5"]}
        ok("13.3 C2-13 : replié, la note « N/100 » de chaque pilier est visible À DROITE du titre, sur la même ligne (hors du bouton)",
           all(n is not None and "/100" in n["texte"] and n["droite"] and n["memeLigne"] and n["visible"] for n in notes_replie.values()), notes_replie)
        # déplier pilier-3, re-vérifier
        if q.locator('section[data-bloc-repliable="pilier-3"] .bloc__titre').count():
            q.click('section[data-bloc-repliable="pilier-3"] .bloc__titre'); q.wait_for_timeout(500)
        n3 = note_et_pos("pilier-3")
        ok("13.3 …déplié aussi : la note du pilier 3 reste visible à droite du titre quand le bloc est ouvert", n3 is not None and "/100" in n3["texte"] and n3["droite"] and n3["visible"], n3)
        if q.locator('section[data-bloc-repliable="pilier-3"] .bloc__titre').count():
            q.click('section[data-bloc-repliable="pilier-3"] .bloc__titre'); q.wait_for_timeout(500)
        # badge simulé du pilier 5 quand une simulation de stats est active (ajustement manuel, `?ajustement=1`)
        q2 = b.new_context(viewport={"width": 1150, "height": 900}).new_page()
        q2.goto(PAGE + "?ajustement=1"); q2.wait_for_function("window.__pret===true")
        q2.wait_for_function("() => !!document.querySelector('[data-panneau-resultat] .score-global')", timeout=20000)
        n_sans = q.locator('section[data-bloc-repliable="pilier-5"] [data-note-pilier]').inner_text() if q.locator('section[data-bloc-repliable="pilier-5"] [data-note-pilier]').count() else None
        n_avec = q2.locator('section[data-bloc-repliable="pilier-5"] [data-note-pilier]').inner_text() if q2.locator('section[data-bloc-repliable="pilier-5"] [data-note-pilier]').count() else None
        # ⚠️ le badge « simulé » du pilier 5 ne peut PAS apparaître avec ce faux build : aucune exigence n'est branchée → le pilier 5 n'a AUCUNE ligne de détail, donc detailsMarques.some(simule) est faux (même condition qu'avant C2-13). Le rendu du badge dans aDroite est contrôlé dans badge-verbe-simule.py (carte « simule5 » avec detailsMarques). / EN: the pillar-5 "simulé" badge cannot appear with this fake build: no requirements wired → no detail lines; the badge rendering in aDroite is controlled in badge-verbe-simule.py.
        ok("13.3 …avec un ajustement de stats actif (`?ajustement=1`), la note du pilier 5 reflète l'ajustement (20/100 au lieu de 17/100) ; le badge « simulé » d'aDroite est testé dans badge-verbe-simule.py (ce faux build n'a pas de lignes de détail à marquer)", n_sans == "17/100" and n_avec == "20/100", [n_sans, n_avec])
        q2.context.close()

        # ---------- 13.4 : « Tout replier » / « Tout déplier » ----------
        tout = q.locator("[data-tout-replier]")
        ok("13.4 C2-13 : au départ le bouton s'appelle « Tout replier » (au moins un bloc de la vue est ouvert)", tout.count() == 1 and tout.inner_text().strip() == "Tout replier", tout.inner_text() if tout.count() else "absent")
        if tout.count(): tout.click(); q.wait_for_timeout(600)
        etats = q.evaluate("""(ids) => ids.map(id => { const s = document.querySelector(`section[data-bloc-repliable="${id}"]`); return s ? s.querySelector('.bloc__titre').getAttribute('aria-expanded') : null; })""", SCORE_BLOCS + AUTRES_BLOCS)
        ok("13.4 …clic « Tout replier » : les ONZE blocs de la vue sont repliés (aria-expanded=\"false\"), et le bouton s'appelle « Tout déplier »",
           all(e == "false" for e in etats) and tout.count() == 1 and tout.inner_text().strip() == "Tout déplier", [etats, tout.inner_text() if tout.count() else "absent"])
        if tout.count(): tout.click(); q.wait_for_timeout(600)
        etats = q.evaluate("""(ids) => ids.map(id => { const s = document.querySelector(`section[data-bloc-repliable="${id}"]`); return s ? s.querySelector('.bloc__titre').getAttribute('aria-expanded') : null; })""", SCORE_BLOCS + AUTRES_BLOCS)
        ok("13.4 …clic « Tout déplier » : les onze blocs sont rouverts (aria-expanded=\"true\"), et le bouton revient à « Tout replier »",
           all(e == "true" for e in etats) and tout.count() == 1 and tout.inner_text().strip() == "Tout replier", [etats, tout.inner_text() if tout.count() else "absent"])
        # tout replier à nouveau pour la suite (blocs du score repliés)
        if tout.count(): tout.click(); q.wait_for_timeout(600)

        # ---------- 13.5 : panneau Score — clic sur un pilier replié l'OUVRE et amène l'écran jusqu'à lui ----------
        # ⚠️ AJOUT (28/12/2026, relecture PR #166) : espace réservé de 4 000 px en bas de page pour que le défilement puisse VRAIMENT amener le haut du bloc en haut de la fenêtre (sinon la page est trop courte et le test ne distingue pas « ancre » de « section »). / EN: 4 000 px spacer so the scroll can really pin the block top.
        q.evaluate("() => { const d = document.createElement('div'); d.id = 'espace-test-13-5'; d.style.height = '4000px'; document.body.appendChild(d); }")
        q.evaluate("window.scrollTo(0, 0)"); q.wait_for_timeout(200)
        try:
            q.locator('[data-ouvrir-pilier="perks_artefact"]').click(timeout=5000)
            # ⚠️ CHANGÉ (28/12/2026, relecture PR #166, C2-13) : on vérifie AUSSI que le haut du TITRE du bloc est dans la fenêtre (0 <= y < hauteur fenêtre), pas seulement l'ancre. / EN: ALSO check the block TITLE's top is inside the window.
            q.wait_for_function("""() => { const s = document.querySelector('section[data-bloc-repliable="pilier-3"] .bloc__titre'); const a = document.querySelector('[data-pilier="perks_artefact"]'); if (!s || !a) return false; const r = a.getBoundingClientRect(); const rt = s.getBoundingClientRect(); return s.getAttribute('aria-expanded') === 'true' && r.y >= 0 && r.y < window.innerHeight && rt.y >= -1 && rt.y <= 2; }""", timeout=15000)
            ok13_5a = True
        except Exception:
            ok13_5a = False
        t3 = q.locator('section[data-bloc-repliable="pilier-3"] .bloc__titre')
        ok("13.5 C2-13 : clic sur « 3. Artefact · … » du panneau : le bloc pilier-3 se DÉPLIE (aria-expanded=true), l'ancre est dans la fenêtre ET le haut de son TITRE est en haut de la fenêtre (y ≈ 0)",
           ok13_5a and t3.count() == 1 and t3.get_attribute("aria-expanded") == "true")
        q.evaluate("window.scrollTo(0, 0)"); q.wait_for_timeout(300)
        try:
            q.locator("[data-ouvrir-contexte]").click(timeout=5000)
            q.wait_for_function("""() => { const s = document.querySelector('section[data-bloc-repliable="contexte"] .bloc__titre'); const a = document.querySelector('[data-bloc-contexte]'); if (!s || !a) return false; const r = a.getBoundingClientRect(); const rt = s.getBoundingClientRect(); return s.getAttribute('aria-expanded') === 'true' && r.y >= 0 && r.y < window.innerHeight && rt.y >= -1 && rt.y <= 2; }""", timeout=15000)
            ok13_5b = True
        except Exception:
            ok13_5b = False
        tc = q.locator('section[data-bloc-repliable="contexte"] .bloc__titre')
        ok("13.5 …idem « Contexte : … » : le bloc contexte se déplie, l'ancre est à l'écran ET le haut de son TITRE est en haut de la fenêtre (y ≈ 0)",
           ok13_5b and tc.count() == 1 and tc.get_attribute("aria-expanded") == "true")

        # ---------- 13.6 : notes et score global identiques (mêmes valeurs que le panneau, inchangées par le repli) ----------
        attendu = q.evaluate("window.__attendu('neutre')")
        score = q.locator("[data-panneau-resultat] .score-global").inner_text().strip()
        notes = q.evaluate("""() => [...document.querySelectorAll('section[data-bloc-repliable] [data-a-droite] [data-note-pilier]')].map(e => e.textContent.trim())""")
        boutons = q.evaluate("""() => [...document.querySelectorAll('[data-ouvrir-pilier]')].map(b => b.textContent.replace(/\\s+/g, ' ').trim())""")
        ok("13.6 C2-13 : les six notes « N/100 » des blocs = celles des boutons du panneau, et le score global = attendu (score inchangé, Article I)",
           len(notes) == 5 and score == f"{attendu}/100" and all(any(n in b and b.endswith(n) for b in boutons) for n in notes), [notes, boutons, score, attendu])
        q.reload(); q.wait_for_function("window.__pret===true"); q.add_style_tag(content=TAILLE_TITRE); q.add_style_tag(content=CSS_BLOCS); q.wait_for_function("() => { const e = document.querySelector('[data-panneau-resultat] .score-global'); return !!(e && e.textContent.trim() === window.__attendu('neutre') + '/100'); }", timeout=20000); q.wait_for_timeout(400)
        score2 = q.locator("[data-panneau-resultat] .score-global").inner_text().strip()
        notes2 = q.evaluate("""() => [...document.querySelectorAll('section[data-bloc-repliable] [data-a-droite] [data-note-pilier]')].map(e => e.textContent.trim())""")
        ok("13.6 …après rechargement : mêmes notes et même score global (identiques avant/après, sur le même faux build)", notes2 == notes and score2 == score, [notes, notes2, score, score2])

        # ---------- 13.7 : à 380 px, aucun débordement, aDroite ne chevauche pas le titre ----------
        q.set_viewport_size({"width": 380, "height": 1400}); q.wait_for_timeout(500)
        debord = q.evaluate("""() => { const iw = window.innerWidth; const droites = [...document.querySelectorAll('section[data-bloc-repliable]')].map(s => Math.round(s.getBoundingClientRect().right)); return { iw, maxDroite: Math.max(...droites), nbSections: droites.length }; }""")
        chev = q.evaluate("""(ids) => ids.map(id => { const s = document.querySelector(`section[data-bloc-repliable="${id}"]`); if (!s) return { id, chevauche: true }; const ad = s.querySelector('[data-a-droite]'); if (!ad) return { id, chevauche: false }; const t = s.querySelector('.bloc__titre'); const rA = ad.getBoundingClientRect(), rT = t.getBoundingClientRect(); const inter = !(rA.right <= rT.left || rA.left >= rT.right || rA.bottom <= rT.top || rA.top >= rT.bottom); return { id, chevauche: inter }; })""", ["pilier-1", "pilier-2", "pilier-3", "pilier-4", "pilier-5"])
        ok("13.7 C2-13 : à 380 px, aucune des 11 sections de blocs ne dépasse la fenêtre (right <= innerWidth) et aDroite ne chevauche PAS le titre des 5 piliers (le scrollWidth global vaut 491 à cause du logo fixe de l'ENTRÉE de test, préexistant — cf. DEVLOG C2-11)",
           debord["maxDroite"] <= debord["iw"] + 1 and debord["nbSections"] == 11 and all(not c["chevauche"] for c in chev), [debord, chev])
        q.set_viewport_size({"width": 1150, "height": 900}); q.wait_for_timeout(400)

        # ---------- 13.8 : bloc témoin SANS aide et SANS aDroite : aucun élément d'en-tête ajouté ----------
        # FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-3) - doctrine a désormais son « ? » : l'ancienne assertion sur doctrine est déplacée SANS être affaiblie sur le bloc témoin `?sans-aide=1` (connexion, ouvert, sans aide ni aDroite). L'instantané logique couvre aussi les quatre rendus sans aide.
        # EN: doctrine now has its "?": the former assertion moves, without weakening, to the `?sans-aide=1` witness block (connexion, open, no help or aDroite). The logic snapshot also covers all four no-help renderings.
        q4 = b.new_context(viewport={"width": 1150, "height": 900}, reduced_motion="reduce").new_page()
        q4.on("pageerror", lambda e: err.append(str(e)))
        q4.goto(PAGE + "?sans-aide=1"); q4.wait_for_function("window.__pret===true"); q4.add_style_tag(content=TAILLE_TITRE); q4.add_style_tag(content=CSS_BLOCS); q4.wait_for_timeout(400)
        d = q4.evaluate("""() => { const s = document.querySelector('section[data-bloc-repliable="connexion"]'); const t = s.querySelector('.bloc__titre'); return { entete: !!s.querySelector('.bloc__entete'), aDroite: s.querySelectorAll('[data-a-droite]').length, aide: s.querySelectorAll('[data-aide-bloc]').length, filsDirect: t.parentElement === s, ouvert: s.classList.contains('bloc--ouvert'), imgAlt: t.querySelector('img').getAttribute('alt') }; }""")
        ok("13.8 C2-13/C3-3 : sans aide NI aDroite, le bloc témoin « connexion » (ouvert) n'a NI .bloc__entete NI [data-a-droite] NI [data-aide-bloc] : le bouton titre reste enfant direct de la section, alt inchangé — le DOM est identique à avant",
           d["entete"] == False and d["aDroite"] == 0 and d["aide"] == 0 and d["filsDirect"] == True and d["ouvert"] == True and d["imgAlt"] == "Connexion à Bungie", d)
        q4.context.close()

        # ---------- 13.9 : titres des piliers alignés à gauche comme les autres blocs (relecture PR #166) ----------
        # ⚠️ AJOUT (28/12/2026, relecture PR #166, C2-13) : à 1 150 px, bord gauche ET hauteur de l'image du titre de pilier-1 = ceux du titre de contexte (± 1 px) ; à 380 px, bord gauche identique (± 1 px) et pas de chevauchement image/aDroite. / EN: title images left-aligned like other blocks.
        q.set_viewport_size({"width": 1150, "height": 900}); q.wait_for_timeout(500)
        # ⚠️ la largeur compte aussi : si le bouton s'étire, l'image SVG (texte centré dans le viewBox) paraît décalée vers la droite même si son bord gauche est à 0. / EN: width matters too: a stretched button shifts the centered SVG text rightward even with left=0.
        t139 = q.evaluate("""() => { const g = (id) => { const s = document.querySelector(`section[data-bloc-repliable="${id}"]`); if (!s) return null; const img = s.querySelector('.bloc__titre img'); if (!img) return null; const r = img.getBoundingClientRect(); return { left: r.left, h: r.height, w: r.width }; }; return { contexte: g('contexte'), pilier1: g('pilier-1') }; }""")
        ok("13.9 C2-13 (relecture #166) : à 1 150 px, l'image du titre de pilier-1 a le même bord gauche, la même largeur ET la même hauteur que celle du titre de contexte (± 1 px) — titres alignés à gauche, non étirés",
           t139["contexte"] and t139["pilier1"] and abs(t139["pilier1"]["left"] - t139["contexte"]["left"]) <= 1 and abs(t139["pilier1"]["w"] - t139["contexte"]["w"]) <= 1 and abs(t139["pilier1"]["h"] - t139["contexte"]["h"]) <= 1, t139)
        q.set_viewport_size({"width": 380, "height": 1400}); q.wait_for_timeout(500)
        # ⚠️ le bloc contexte n'a PAS d'aDroite : on mesure quand même le bord gauche de son titre ; le chevauchement n'est testé que pour pilier-1. / EN: contexte has no aDroite: still measure its title's left edge; overlap only checked for pilier-1.
        t139b = q.evaluate("""() => { const g = (id, avecAd) => { const s = document.querySelector(`section[data-bloc-repliable="${id}"]`); if (!s) return null; const img = s.querySelector('.bloc__titre img'); if (!img) return null; const r = img.getBoundingClientRect(); const ad = s.querySelector('[data-a-droite]'); let chevauche = false; if (avecAd && ad) { const ra = ad.getBoundingClientRect(); chevauche = !(r.right <= ra.left || r.left >= ra.right || r.bottom <= ra.top || r.top >= ra.bottom); } return { left: r.left, chevauche }; }; return { contexte: g('contexte', false), pilier1: g('pilier-1', true) }; }""")
        ok("13.9 …à 380 px : même bord gauche (± 1 px) et l'image du titre de pilier-1 ne chevauche pas [data-a-droite]",
           t139b["contexte"] and t139b["pilier1"] and abs(t139b["pilier1"]["left"] - t139b["contexte"]["left"]) <= 1 and not t139b["pilier1"]["chevauche"], t139b)
        q.set_viewport_size({"width": 1150, "height": 900}); q.wait_for_timeout(400)

        # ---------- 13.10 : bloc pilier DÉPLIÉ — la note n'est pas barrée par le trait du cadre (relecture PR #166, 2) ----------
        # ⚠️ AJOUT (28/12/2026, relecture PR #166, 2ᵉ correction, C2-13) : [data-a-droite] a un fond --fond (rgb(13, 15, 20)) qui masque le trait du cadre, et son bord droit est à >= 12 px du bord droit du .bloc__cadre (l'équerre du coin reste visible). Bloc pilier-3 déplié, à 1 150 px et à 380 px. / EN: ADDED - the note has an opaque --fond background and stays clear of the frame's right corner.
        q.set_viewport_size({"width": 1150, "height": 900}); q.wait_for_timeout(400)
        if q.locator('section[data-bloc-repliable="pilier-3"] .bloc__titre').count():
            q.locator('section[data-bloc-repliable="pilier-3"] .bloc__titre').click(); q.wait_for_timeout(700)
        t1310 = q.evaluate("""() => { const s = document.querySelector('section[data-bloc-repliable="pilier-3"]'); const ad = s.querySelector('[data-a-droite]'); const cadre = s.querySelector('.bloc__cadre'); const rA = ad.getBoundingClientRect(), rC = cadre.getBoundingClientRect(); return { fond: getComputedStyle(ad).backgroundColor, retrait: rC.right - rA.right, ouvert: s.classList.contains('bloc--ouvert') }; }""")
        ok("13.10 C2-13 (relecture #166, 2) : à 1 150 px, bloc pilier-3 déplié — [data-a-droite] a le fond rgb(13, 15, 20) et son bord droit est à >= 12 px du bord droit du .bloc__cadre (équerre non recouverte)",
           t1310["ouvert"] and t1310["fond"] == "rgb(13, 15, 20)" and t1310["retrait"] >= 12, t1310)
        q.set_viewport_size({"width": 380, "height": 1400}); q.wait_for_timeout(500)
        t1310b = q.evaluate("""() => { const s = document.querySelector('section[data-bloc-repliable="pilier-3"]'); const ad = s.querySelector('[data-a-droite]'); const cadre = s.querySelector('.bloc__cadre'); const rA = ad.getBoundingClientRect(), rC = cadre.getBoundingClientRect(); return { fond: getComputedStyle(ad).backgroundColor, retrait: rC.right - rA.right }; }""")
        ok("13.10 …à 380 px : idem (fond rgb(13, 15, 20), retrait >= 12 px)",
           t1310b["fond"] == "rgb(13, 15, 20)" and t1310b["retrait"] >= 12, t1310b)
        q.set_viewport_size({"width": 1150, "height": 900}); q.wait_for_timeout(400)

        # ---------- 13.11 : police des listes des blocs du score (BUG-POLICE-BLOCS-SCORE, C2-13 bis) ----------
        # ⚠️ AJOUT (29/12/2026, BUG-POLICE-BLOCS-SCORE, C2-13 bis) : page dédiée avec index.css injecté (comme l'appli) : bloc pilier-4 déplié, une li de 1er niveau dans [data-pilier] a fontSize 13.6px (0,85 rem), la couleur de --fa-texte-2, son ul paddingLeft 17.6px (1,1 rem) ; une sous-liste ul ul (si le faux build en a) a listStyleType « – » et paddingLeft 20.8px (1,3 rem). / EN: ADDED - list typography of score blocks restored.
        CSS_INDEX = open("src/index.css").read()
        q3 = b.new_context(viewport={"width": 1150, "height": 900}, reduced_motion="reduce").new_page()
        err3 = []
        q3.on("pageerror", lambda e: err3.append(str(e)))
        q3.goto(PAGE); q3.wait_for_function("window.__pret===true")
        q3.wait_for_function("() => { const e = document.querySelector('[data-panneau-resultat] .score-global'); return !!(e && e.textContent.trim() === window.__attendu('neutre') + '/100'); }", timeout=20000)
        q3.add_style_tag(content=CSS_BLOCS); q3.add_style_tag(content=CSS_INDEX)
        q3.wait_for_timeout(600)
        q3.locator('section[data-bloc-repliable="pilier-4"] .bloc__titre').click(); q3.wait_for_timeout(700)
        t1311 = q3.evaluate("""() => { const anc = document.querySelector('[data-pilier="verbes_element"]'); const ul = anc.querySelector('ul'); const li = ul ? ul.querySelector(':scope > li') : null; const ulul = ul ? ul.querySelector('ul') : null;
          const sonde = document.createElement('span'); sonde.style.color = 'var(--fa-texte-2)'; document.body.appendChild(sonde);
          const attenduCouleur = getComputedStyle(sonde).color; sonde.remove();
          const csLi = li ? getComputedStyle(li) : null; const csUl = ul ? getComputedStyle(ul) : null; const csUlul = ulul ? getComputedStyle(ulul) : null;
          return { aUl: !!ul, aLi: !!li, aUlul: !!ulul, fontSize: csLi && csLi.fontSize, color: csLi && csLi.color, attenduCouleur, paddingLeft: csUl && csUl.paddingLeft, ululType: csUlul && csUlul.listStyleType, ululPadding: csUlul && csUlul.paddingLeft }; }""")
        ok("13.11 C2-13 bis (BUG-POLICE-BLOCS-SCORE) : bloc pilier-4 déplié, li de 1er niveau = 13.6px (0,85 rem), couleur = --fa-texte-2, ul paddingLeft = 17.6px (1,1 rem)",
           t1311["aLi"] and t1311["fontSize"] == "13.6px" and t1311["color"] == t1311["attenduCouleur"] and t1311["paddingLeft"] == "17.6px", t1311)
        if t1311["aUlul"]:
            ok("13.11 …sous-liste ul ul : puce « – » et paddingLeft 20.8px (1,3 rem)",
               t1311["ululType"] in ('"– "', '– ') and t1311["ululPadding"] == "20.8px", t1311)
        else:
            ok("13.11 …sous-liste ul ul : le faux build n'en a pas (déplié) — contrôle du 1er niveau seulement", True, t1311)
        ok("13.11 …aucune erreur JavaScript (page index.css)", len(err3) == 0, err3[:3])
        q3.context.close()

        ok("aucune erreur JavaScript", len(err) == 0, err[:3])
        q.context.close()
finally:
    pass
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
