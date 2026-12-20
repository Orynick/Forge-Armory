# FR : ⚠️ AJOUT (16/12/2026, ergonomie lot B, B8.4) - TEST D'INTERFACE du panneau Résultat
# (page `panneau-resultat`, vraie appli + charte) : le score du panneau est identique au
# score attendu (evaluerBuild) pour 3 contextes ; la bascule « Effets du build » survit à un
# rechargement ; à 1 150 px le panneau est à droite et reste visible après défilement ; à
# 990 px la barre du bas est visible (pas le panneau de droite), « Détails » déplie puis
# ⚠️ CHANGÉ (18/12/2026, lot B, finitions) : seuil 1 100 → 1 000 px ; à 1 050 px le panneau est
# sur le côté sans défilement horizontal, à 990 px la barre du bas est là.
# Échap referme ; un clic sur un pilier amène sa PilierCarte à l'écran ; la vue « Effets du
# build » rend le MÊME contenu que la carte du pilier 4 ; un seul data-pastille-simulation et
# un seul data-emplacements-vides dans la page. Aucun appel réseau réel.
# Depuis la racine : node tests/ui/build.mjs panneau-resultat && python3 tests/ui/panneau-resultat.py
import glob, os, subprocess, sys
from playwright.sync_api import sync_playwright
racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "panneau-resultat"], capture_output=True).returncode != 0: print("❌ construction impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/ms-playwright/chromium-*/chrome-linux64/chrome")))), None)
PAGE = "file://" + racine + "/tests/ui/_sortie/panneau-resultat.html"
res = []
SORTIE = "/tmp/captures-c1-4"
os.makedirs(SORTIE, exist_ok=True)
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:500]) if (detail and not cond) else "")
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=chrome, args=["--no-sandbox", "--disable-dev-shm-usage"]) if chrome else p.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        def ouvrir(largeur=1150, hauteur=800, shell=False):
            q = b.new_context(viewport={"width": largeur, "height": hauteur}).new_page()
            err = []
            q.on("pageerror", lambda e: (err.append(str(e)), print("PAGEERROR:", str(e)[:200])))
            q.goto(PAGE + ("?shell=1" if shell else "")); q.wait_for_function("window.__pret===true"); q.wait_for_timeout(400)
            return q, err
        panneau = lambda q: q.locator("[data-panneau-resultat]")
        # ---------- 1. score du panneau = score attendu, pour 3 contextes ----------
        q, err = ouvrir(1150)
        # ⚠️ CHANGÉ (17/12/2026, lot B, B12c) : attente d'ÉTAT (score du panneau = score attendu du contexte neutre = données factices chargées) au lieu d'une attente fixe — sinon lecture trop tôt sous charge (course avec le chargement du faux Manifest). / EN: state wait (panel score = expected neutral score = fake data loaded) instead of a fixed wait — otherwise read too early under load.
        q.wait_for_function("() => { const e = document.querySelector('[data-panneau-resultat] .score-global'); return e && e.textContent.trim() === window.__attendu('neutre') + '/100'; }", timeout=15000)
        for contexte in ["neutre", "roaming", "dps"]:
            q.locator(f'[data-contexte="{contexte}"]').first.click()
            attendu = q.evaluate(f"window.__attendu('{contexte}')")
            q.wait_for_function(f"() => {{ const e = document.querySelector('[data-panneau-resultat] .score-global'); return e && e.textContent.trim() === {attendu} + '/100'; }}", timeout=15000)   # ⚠️ CHANGÉ (17/12/2026, lot B, B12c) : attend que le score affiché soit CELUI du contexte cliqué (état réel), pas 300 ms. / EN: waits for the displayed score to BE the clicked context's (real state), not 300 ms.
            affiché = panneau(q).locator(".score-global").inner_text().strip()
            ok(f"score du panneau == resultat.scoreGlobal pour le contexte « {contexte} » ({attendu})", affiché == f"{attendu}/100", f"panneau={affiché} attendu={attendu}/100")
        ok("1 erreurs de page", not err, err[:2])
        # ---------- 1b. choix actif en cyan (finitions 18/12) : onglet aria-selected=true en #8ff3ff, l'autre non ----------
        # ⚠️ AJOUT (18/12/2026, lot B, finitions, décision d'Ory) : .fa-eq[aria-selected="true"] s'affiche comme au survol (texte #8ff3ff). / EN: active tab shown cyan.
        q.wait_for_selector('[data-vue-panneau="score"][aria-selected="true"]', timeout=15000)
        coul_actif = q.locator('[data-vue-panneau="score"]').evaluate("e => getComputedStyle(e).color")
        coul_inactif = q.locator('[data-vue-panneau="effets"]').evaluate("e => getComputedStyle(e).color")
        ok("panneau latéral : l'onglet actif « Score » (aria-selected=true) est cyan #8ff3ff, l'autre non", coul_actif == "rgb(143, 243, 255)" and coul_inactif != "rgb(143, 243, 255)", f"actif={coul_actif} inactif={coul_inactif}")
        # ---------- 2. bascule « Effets du build » retenue après rechargement ----------
        q.locator('[data-vue-panneau="effets"]').click()
        q.wait_for_selector('[data-vue-panneau="effets"][aria-selected="true"]', timeout=15000)   # ⚠️ CHANGÉ (17/12/2026, lot B, B12c) : attente d'état (aria-selected=true) au lieu de 200 ms. / EN: state wait instead of 200 ms.
        ok("bascule : onglet « Effets du build » sélectionné (aria-selected=true)", q.locator('[data-vue-panneau="effets"]').get_attribute("aria-selected") == "true")
        q.reload(); q.wait_for_function("window.__pret===true")
        # ⚠️ CHANGÉ (17/12/2026, lot B, B12c) : après rechargement, attend que les données factices soient PRÊTES (panneau rendu, plus « Manifest non fourni », carte du pilier 4 remplie) — c'est LA course constatée en CI (contrôle « vue Effets = pilier 4 » lu trop tôt). / EN: after reload, waits for the fake data to be READY (panel rendered, no more "Manifest non fourni", pillar-4 card filled) — the CI race seen (control read too early).
        q.wait_for_function("() => { const p = document.querySelector('[data-panneau-resultat]'); const c = document.querySelector('[data-pilier=\"verbes_element\"] ul'); return !!(p && c && !p.textContent.includes('Manifest non fourni') && c.textContent.trim().length > 0); }", timeout=15000)
        q.wait_for_selector('[data-vue-panneau="effets"][aria-selected="true"]', timeout=15000)
        ok("après rechargement : la vue « Effets du build » est toujours retenue", q.locator('[data-vue-panneau="effets"]').get_attribute("aria-selected") == "true" and q.evaluate("localStorage.getItem('forge-armory.panneau-resultat.v1')") == "effets")
        # vue Effets = contenu du pilier 4, rendu par le même code
        texte_panneau = panneau(q).locator("ul").first.inner_text()
        texte_carte4 = q.locator('[data-pilier="verbes_element"] ul').first.inner_text()
        ok("vue « Effets du build » = contenu du pilier 4 (même texte que sa PilierCarte)", texte_panneau == texte_carte4 and len(texte_panneau) > 0, f"panneau={texte_panneau[:80]!r} carte={texte_carte4[:80]!r}")
        q.locator('[data-vue-panneau="score"]').click()
        q.wait_for_selector('[data-vue-panneau="score"][aria-selected="true"]', timeout=15000)   # ⚠️ CHANGÉ (17/12/2026, lot B, B12c) : attente d'état. / EN: state wait.
        # ---------- 3. à 1 150 px : panneau à droite, sticky après défilement ----------
        box = panneau(q).bounding_box()
        ok("1 150 px : panneau visible, dans la colonne de droite (x > 60% de la largeur)", box is not None and box["x"] > 0.6 * 1150, box)
        q.evaluate("window.scrollTo(0, 1200)"); q.wait_for_timeout(400)
        box2 = panneau(q).bounding_box()
        ok("1 150 px : après défilement de la page, le panneau est TOUJOURS visible (sticky)", box2 is not None and box2["y"] >= 0 and box2["y"] < 800, box2)
        # ---------- 3b. disposition (revue #98, décision d'Ory du 16/12/2026) : build VIDE à 1 150x850 ----------
        qv = b.new_context(viewport={"width": 1150, "height": 850}).new_page()
        qv.goto(PAGE + "?vide=1"); qv.wait_for_function("window.__pret===true")
        qv.wait_for_selector('[data-panneau-resultat] [role="tablist"]', timeout=15000)   # ⚠️ CHANGÉ (17/12/2026, lot B, B12c) : attend que la bascule soit rendue (état réel) au lieu de 500 ms. / EN: waits for the tablist to be rendered instead of 500 ms.
        tab = qv.locator('[data-panneau-resultat] [role="tablist"]')
        box_tab = tab.bounding_box()
        ok("1 150x850 build vide : la bascule est visible SANS défiler", box_tab is not None and box_tab["y"] >= 0 and box_tab["y"] + box_tab["height"] <= 850, box_tab)
        ordre = qv.evaluate("() => { const p = document.querySelector('[data-panneau-resultat]'); const t = p.querySelector('[role=\"tablist\"]'); const r = p.querySelector('[data-emplacements-vides]') || [...p.querySelectorAll('div')].find(d => d.textContent.includes('Build rempli')); return t.compareDocumentPosition(r) & Node.DOCUMENT_POSITION_FOLLOWING; }")
        ok("1 150x850 build vide : la bascule est AVANT « Build rempli »/emplacements vides dans le panneau", bool(ordre), ordre)
        box_p = panneau(qv).bounding_box()
        ok("1 150x850 : le panneau ne dépasse jamais la hauteur de la fenêtre (maxHeight calc(100vh - 2rem))", box_p is not None and box_p["height"] <= 850 + 1, box_p)
        qv.evaluate("window.scrollTo(0, 1500)"); qv.wait_for_timeout(400)
        qv.locator("[data-panneau-resultat]").evaluate("e => { e.scrollTop = e.scrollHeight; }"); qv.wait_for_timeout(300)
        r_ctx = qv.locator("[data-ouvrir-contexte]").bounding_box()
        ok("1 150x850 : après défilement de la page, le bas du panneau (« Contexte : … ») est atteignable par défilement interne", r_ctx is not None and r_ctx["y"] >= 0 and r_ctx["y"] < 850, r_ctx)
        qv.context.close()
        # ---------- 3c. pop-up « ⓘ » (revue #98, décision d'Ory du 16/12/2026) ----------
        ok("1 150 px : un seul bouton ⓘ dans le panneau (vue Score)", panneau(q).locator("[data-info-score]").count() == 1)
        ok("1 150 px : le mot « Manifest » n'apparaît plus dans le panneau", "Manifest" not in panneau(q).inner_text())
        panneau(q).locator("[data-info-score]").click()
        q.wait_for_selector('[role="dialog"]', timeout=15000)   # ⚠️ CHANGÉ (17/12/2026, lot B, B12c) : attend l'ouverture de la pop-up (état réel) au lieu de 300 ms. / EN: waits for the pop-up to open instead of 300 ms.
        modale = q.locator("[role=\"dialog\"]").first
        # ⚠️ le titre est rendu en capitales (CSS) : comparaison insensible à la casse. / EN: title is uppercased by CSS: case-insensitive compare.
        ok("clic ⓘ : fenêtre .fa-encart « Ce que mesure ce score » ouverte, avec le texte (gras « cohérence théorique », « données du jeu »)", modale.count() == 1 and "ce que mesure ce score" in modale.inner_text().lower() and "cohérence théorique" in modale.inner_text() and "données du jeu" in modale.inner_text(), modale.inner_text()[:200] if modale.count() else "absente")
        q.keyboard.press("Escape")
        q.wait_for_function("document.querySelectorAll('[role=\"dialog\"]').length === 0", timeout=15000)   # ⚠️ CHANGÉ (17/12/2026, lot B, B12c) : attend la fermeture réelle. / EN: waits for the real close.
        ok("Échap referme la pop-up ⓘ", q.locator("[role=\"dialog\"]").count() == 0)
        q.locator('[data-vue-panneau="effets"]').click()
        q.wait_for_selector('[data-vue-panneau="effets"][aria-selected="true"]', timeout=15000)   # ⚠️ CHANGÉ (17/12/2026, lot B, B12c). / EN: state wait.
        ok("vue « Effets du build » : le bouton ⓘ est toujours là", panneau(q).locator("[data-info-score]").count() == 1)
        q.locator('[data-vue-panneau="score"]').click()
        q.wait_for_selector('[data-vue-panneau="score"][aria-selected="true"]', timeout=15000)   # ⚠️ CHANGÉ (17/12/2026, lot B, B12c). / EN: state wait.
        # ---------- 4. clic sur un pilier → sa PilierCarte à l'écran ----------
        q.locator('[data-ouvrir-pilier="verbes_element"]').click()
        q.wait_for_function("() => { const e = document.querySelector('[data-pilier=\"verbes_element\"]'); if (!e) return false; const r = e.getBoundingClientRect(); return r.y >= 0 && r.y < 800; }", timeout=15000)   # ⚠️ CHANGÉ (17/12/2026, lot B, B12c) : attend que la carte soit réellement dans le viewport (état vérifié ensuite) au lieu de 700 ms. / EN: waits for the card to really be in the viewport (the checked state) instead of 700 ms.
        r = q.locator('[data-pilier="verbes_element"]').bounding_box()
        ok("clic sur le pilier 4 du panneau : sa PilierCarte est amenée à l'écran", r is not None and r["y"] >= 0 and r["y"] < 800, r)
        # ---------- 5. écart simulé (revue #98) + pas de doublon ----------
        ok("sans simulation : pas de data-ecart-simule", q.locator("[data-ecart-simule]").count() == 0)
        q.evaluate("window.__simulerPerk()")
        q.evaluate("window.__simulerMod()")   # mod d'armure simulé → les stats changent → écart non nul
        # ⚠️ CHANGÉ (17/12/2026, lot B, B12c) : attend l'état réel de la simulation (comparaison rendue avec son delta, écart + pastille présents) au lieu de 300/400 ms — sinon lecture d'attributs absents sous charge. / EN: waits for the real simulation state (comparison rendered with its delta, pill + badge present) instead of 300/400 ms — otherwise reads missing attributes under load.
        q.wait_for_function("() => { const c = document.querySelector('[data-comparaison-score]'); return !!(c && c.getAttribute('data-delta') !== null && document.querySelectorAll('[data-ecart-simule]').length === 1 && document.querySelectorAll('[data-pastille-simulation]').length === 1); }", timeout=15000)
        comp = q.locator("[data-comparaison-score]")
        delta = int(comp.get_attribute("data-delta")); reel = int(comp.get_attribute("data-reel")); simule = int(comp.get_attribute("data-simule"))
        attendu = f"+{delta} simulé" if delta > 0 else (f"−{abs(delta)} simulé" if delta < 0 else None)
        span = q.locator("[data-ecart-simule]")
        ok("simulation active : un seul data-ecart-simule, texte = comparaisonScore.delta avec le bon signe", span.count() == 1 and (attendu is None or span.inner_text().strip() == attendu), f"span={span.inner_text()!r} delta={delta}")
        ok("écart == score simulé − score réel affichés (panneau = simulé, comparaison réel→simulé)", panneau(q).locator(".score-global").inner_text().strip() == f"{simule}/100" and simule - reel == delta, f"panneau={panneau(q).locator('.score-global').inner_text().strip()} reel={reel} simule={simule} delta={delta}")
        ok("un seul data-pastille-simulation et un seul data-emplacements-vides dans la page", q.locator("[data-pastille-simulation]").count() == 1 and q.locator("[data-emplacements-vides]").count() == 1, f"pastille={q.locator('[data-pastille-simulation]').count()} vides={q.locator('[data-emplacements-vides]').count()}")
        q.context.close()
        # ---------- 6. à 990 px : barre du bas, Détails déplie, Échap referme ----------
        # ⚠️ CHANGÉ (18/12/2026, lot B, finitions, décision d'Ory) : seuil du panneau 1 100 → 1 000 px (LARGEUR_PANNEAU) : la barre du bas n'apparaît plus qu'EN DESSOUS de 1 000 px → 1 000 devient 990. / EN: panel threshold 1100 → 1000: bottom bar only below 1000 → 1000 becomes 990.
        q, err = ouvrir(990)
        # ⚠️ CHANGÉ (16/12/2026, lot B, B8.4, revue #98) : attendre que le Manifest factice soit
        # chargé (le score de la barre n'est le bon qu'après) — sinon lecture trop tôt.
        # EN: wait for the fake Manifest to be loaded (the bar's score is only right after).
        q.wait_for_function("document.querySelector('[data-score-barre]') && document.querySelector('[data-score-barre]').textContent.trim() === window.__attendu('neutre') + '/100'", timeout=15000)
        ok("990 px : la barre du bas est visible et le panneau de droite (encart sticky) ne l'est pas", q.locator("[data-barre-basse]").is_visible() and q.locator("[data-panneau-resultat].fa-encart").count() == 0)
        ok("990 px : filet du haut de la barre = rgb(217 221 226 / .18) (revue #98, plus de var(--fa-filet) inexistante)", q.locator("[data-barre-basse]").evaluate("e => getComputedStyle(e).borderTopColor") == "rgba(217, 221, 226, 0.18)", q.locator("[data-barre-basse]").evaluate("e => getComputedStyle(e).borderTopColor"))
        ok("990 px : la barre du bas a son bouton ⓘ (repliée)", q.locator("[data-barre-basse] [data-info-score]").count() == 1)
        q.locator("[data-barre-basse] [data-info-score]").click()
        q.wait_for_selector('[role="dialog"]', timeout=15000)   # ⚠️ CHANGÉ (17/12/2026, lot B, B12c) : attente d'état (pop-up ouverte) au lieu de 300 ms. / EN: state wait instead of 300 ms.
        ok("990 px : clic ⓘ de la barre ouvre la pop-up « Ce que mesure ce score » (Modale 1100 > barre 800)", q.locator("[role=\"dialog\"]").count() == 1 and "ce que mesure ce score" in q.locator("[role=\"dialog\"]").inner_text().lower())
        q.keyboard.press("Escape")
        q.wait_for_function("document.querySelectorAll('[role=\"dialog\"]').length === 0", timeout=15000)   # ⚠️ CHANGÉ (17/12/2026, lot B, B12c) : attend la fermeture réelle. / EN: waits for the real close.
        ok("990 px : Échap referme la pop-up", q.locator("[role=\"dialog\"]").count() == 0)
        barre_txt = q.locator("[data-barre-basse]").inner_text()
        attendu = q.evaluate("window.__attendu('neutre')")
        ok(f"990 px : la barre affiche le score ({attendu}/100) et le remplissage", f"{attendu}/100" in barre_txt and "Build rempli à" in barre_txt, barre_txt[:120])
        q.locator("[data-detail-panneau]").click()
        q.wait_for_function("() => document.querySelector('[data-detail-panneau]')?.getAttribute('aria-expanded') === 'true' && document.querySelectorAll('[data-panneau-deplie]').length === 1", timeout=15000)   # ⚠️ CHANGÉ (17/12/2026, lot B, B12c) : attend l'état déplié réel au lieu de 300 ms. / EN: waits for the real expanded state instead of 300 ms.
        ok("990 px : « Détails » déplie le panneau (aria-expanded=true, contenu déplié)", q.locator("[data-detail-panneau]").get_attribute("aria-expanded") == "true" and q.locator("[data-panneau-deplie]").count() == 1 and q.locator('[data-panneau-deplie] [role="tablist"]').count() == 1)
        # ⚠️ AJOUT (18/12/2026, lot B, finitions) : dans le détail de la barre, l'onglet actif est cyan, l'autre non. / EN: in the bar's detail, the active tab is cyan, the other not.
        coul_actif_b = q.locator('[data-panneau-deplie] [data-vue-panneau="score"]').evaluate("e => getComputedStyle(e).color")
        coul_inactif_b = q.locator('[data-panneau-deplie] [data-vue-panneau="effets"]').evaluate("e => getComputedStyle(e).color")
        ok("990 px : dans le détail de la barre, l'onglet actif « Score » est cyan #8ff3ff, « Effets du build » non", coul_actif_b == "rgb(143, 243, 255)" and coul_inactif_b != "rgb(143, 243, 255)", f"actif={coul_actif_b} inactif={coul_inactif_b}")
        q.keyboard.press("Escape")
        q.wait_for_function("() => document.querySelector('[data-detail-panneau]')?.getAttribute('aria-expanded') === 'false' && document.querySelectorAll('[data-panneau-deplie]').length === 0", timeout=15000)   # ⚠️ CHANGÉ (17/12/2026, lot B, B12c) : attend la fermeture réelle. / EN: waits for the real close.
        ok("990 px : Échap referme le détail", q.locator("[data-detail-panneau]").get_attribute("aria-expanded") == "false" and q.locator("[data-panneau-deplie]").count() == 0)
        ok("990 px : la page garde un espace sous la barre (dernier élément = espaceur de hauteur > 0)", q.evaluate("() => { const e = document.querySelector('[aria-hidden=\"true\"][style*=\"height\"]'); return e ? parseFloat(e.style.height) : -1; }") > 0)
        q.context.close()
        # ---------- 7. à 1 050 px : panneau SUR LE CÔTÉ (seuil 1 000), pas de barre du bas, pas de défilement horizontal ----------
        # ⚠️ AJOUT (18/12/2026, lot B, finitions, décision d'Ory) : LARGEUR_PANNEAU = 1 000 → à 1 050 px le panneau est en colonne de droite. / EN: at 1050px the panel is in the right column.
        q, err = ouvrir(1050)
        q.wait_for_function("() => { const e = document.querySelector('[data-panneau-resultat] .score-global'); return e && e.textContent.trim() === window.__attendu('neutre') + '/100'; }", timeout=15000)
        box1050 = panneau(q).bounding_box()
        ok("1 050 px : panneau visible dans la colonne de droite (x > 60% de 1050), barre du bas absente", box1050 is not None and box1050["x"] > 0.6 * 1050 and q.locator("[data-barre-basse]").count() == 0, box1050)
        ok("1 050 px : aucune barre de défilement horizontale (scrollWidth <= innerWidth)", q.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), q.evaluate("({sw: document.documentElement.scrollWidth, iw: window.innerWidth})"))
        q.context.close()
        # ---------- 7b. FINITIONS C1-4 — la poignée Load-outs ne recouvre plus le panneau (critère 18, décision Ory « éviter le double dégagement ») ----------
        def rectangles_poignee(pg):
            return pg.evaluate("""() => {
              const panel = document.querySelector('[data-panneau-resultat].fa-encart');
              const handle = document.querySelector('button[aria-label^="Loadouts"]');
              const grid = panel?.parentElement;
              const shell = grid?.closest('.app-shell');
              const rect = (e) => { const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height }; };
              const p = rect(panel), h = rect(handle);
              const reservation = shell ? Math.max(0, document.documentElement.clientWidth - shell.getBoundingClientRect().right) + (parseFloat(getComputedStyle(shell).paddingRight) || 0) : 0;
              return { panel: p, handle: h, gap: h.left - p.right, reservation, marginRight: parseFloat(getComputedStyle(grid).marginRight) || 0, expectedMargin: Math.max(0, h.width + 4 - reservation) };
            }""")
        for shell in (False, True):
            for largeur in (1050, 1400):
                tag = f"{largeur} px" + (" avec .app-shell" if shell else " sans .app-shell")
                q, err = ouvrir(largeur, shell=shell)
                q.wait_for_function("() => { const e = document.querySelector('[data-panneau-resultat] .score-global'); return e && e.textContent.trim() === window.__attendu('neutre') + '/100'; }", timeout=15000)
                r = rectangles_poignee(q)
                ok(f"CRITÈRE 18 ({tag}) : marge additionnelle = max(0, largeur réelle + 4 − réservation existante), sans double dégagement", abs(r["marginRight"] - r["expectedMargin"]) <= 1, r)
                ok(f"CRITÈRE 18 ({tag}) : panneaux disjoints avec au moins 4 px entre le panneau Résultat et la poignée", r["gap"] >= 3.5 and r["panel"]["right"] <= r["handle"]["left"] + 0.5, r)
                if largeur == 1050:
                    if shell:
                        q.evaluate("window.scrollTo(0, 250)"); q.wait_for_timeout(300)
                        q.screenshot(path=f"{SORTIE}/capture-c1-4-poignee-1050.png")
                    q.locator('button[aria-label^="Loadouts"]').click(); q.wait_for_selector('[data-tiroir-loadouts]'); q.wait_for_timeout(350)
                    marge_ouverte = q.evaluate("() => { const p = document.querySelector('[data-panneau-resultat].fa-encart'); return parseFloat(getComputedStyle(p.parentElement).marginRight) || 0; }")
                    ok(f"CRITÈRE 18 (tiroir ouvert, {tag}) : la poignée n'est plus rendue et la marge additionnelle est remise à zéro", q.locator('button[aria-label^="Loadouts"]').count() == 0 and marge_ouverte == 0 and q.locator('[data-tiroir-loadouts]').is_visible(), marge_ouverte)
                q.context.close()
        for shell in (False, True):
            q, err = ouvrir(990, shell=shell)
            ok(f"CRITÈRE 18 (sous 1 000 px, shell={shell}) : la barre du bas et la poignée existent comme avant, sans panneau en colonne", q.locator("[data-barre-basse]").is_visible() and q.locator('[data-panneau-resultat].fa-encart').count() == 0 and q.locator('button[aria-label^="Loadouts"]').count() == 1)
            q.context.close()
        # ---------- 8. cartes à équerres « Doctrine et Élément » : AUCUN cadre rectangulaire navigateur (finitions b5) ----------
        # ⚠️ AJOUT (19/12/2026, lot B, finitions b5, recette d'Ory) : chaque .fa-carte visible a border 0px des 4 côtés (la règle .fa-encart.fa-carte fait border: 0) et garde ses équerres (background-image non vide). / EN: every visible .fa-carte has 0px borders and keeps its brackets.
        q, err = ouvrir(1400)
        r_carte = q.evaluate("""() => [...document.querySelectorAll('.fa-carte')].filter(c => c.getBoundingClientRect().height > 0).map(c => {
          const cs = getComputedStyle(c);
          return { border: [cs.borderTopWidth, cs.borderRightWidth, cs.borderBottomWidth, cs.borderLeftWidth], bg: cs.backgroundImage !== 'none' && cs.backgroundImage.length > 0 };
        })""")
        ok("finitions b5 : les cartes .fa-carte visibles de « Doctrine et Élément » (les 3 classes) sont toutes contrôlées", len(r_carte) >= 3, len(r_carte))
        ok("finitions b5 : chaque .fa-carte a border 0px des 4 côtés (plus de cadre rectangulaire) ET ses équerres (background-image non vide)", all(all(b == "0px" for b in c["border"]) and c["bg"] for c in r_carte), [c for c in r_carte if not (all(b == "0px" for b in c["border"]) and c["bg"])][:3])
        # ⚠️ AJOUT (19/12/2026, finitions b5) : le bouton de la barre du bas affiche bien « Détails » (pluriel, demande d'Ory). / EN: the bottom bar's button reads "Détails".
        q2, _ = b.new_context(viewport={"width": 990, "height": 800}).new_page(), None
        q2.goto(PAGE); q2.wait_for_function("window.__pret===true"); q2.wait_for_timeout(600)
        ok("texte visible du bouton de la barre du bas = « Détails » (finitions b5, demande d'Ory)", q2.locator("[data-detail-panneau]").inner_text().strip() == "Détails", q2.locator("[data-detail-panneau]").inner_text() if q2.locator("[data-detail-panneau]").count() else "absent")
        q2.context.close()
        q.context.close()
        print(f"\n{sum(res)}/{len(res)} contrôles réussis")
        sys.exit(0 if all(res) else 1)
except Exception:
    import traceback; traceback.print_exc()
    print(f"\n{sum(res)}/{len(res)} contrôles réussis")
    sys.exit(1)
