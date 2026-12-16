# FR : ⚠️ AJOUT (16/12/2026, ergonomie lot B, B8.4) - TEST D'INTERFACE du panneau Résultat
# (page `panneau-resultat`, vraie appli + charte) : le score du panneau est identique au
# score attendu (evaluerBuild) pour 3 contextes ; la bascule « Effets du build » survit à un
# rechargement ; à 1 150 px le panneau est à droite et reste visible après défilement ; à
# 1 000 px la barre du bas est visible (pas le panneau de droite), « Détail » déplie puis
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
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:500]) if (detail and not cond) else "")
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=chrome, args=["--no-sandbox", "--disable-dev-shm-usage"]) if chrome else p.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        def ouvrir(largeur=1150, hauteur=800):
            q = b.new_context(viewport={"width": largeur, "height": hauteur}).new_page()
            err = []
            q.on("pageerror", lambda e: (err.append(str(e)), print("PAGEERROR:", str(e)[:200])))
            q.goto(PAGE); q.wait_for_function("window.__pret===true"); q.wait_for_timeout(400)
            return q, err
        panneau = lambda q: q.locator("[data-panneau-resultat]")
        # ---------- 1. score du panneau = score attendu, pour 3 contextes ----------
        q, err = ouvrir(1150)
        for contexte in ["neutre", "roaming", "dps"]:
            q.locator(f'[data-contexte="{contexte}"]').first.click(); q.wait_for_timeout(300)
            attendu = q.evaluate(f"window.__attendu('{contexte}')")
            affiché = panneau(q).locator(".score-global").inner_text().strip()
            ok(f"score du panneau == resultat.scoreGlobal pour le contexte « {contexte} » ({attendu})", affiché == f"{attendu}/100", f"panneau={affiché} attendu={attendu}/100")
        ok("1 erreurs de page", not err, err[:2])
        # ---------- 2. bascule « Effets du build » retenue après rechargement ----------
        q.locator('[data-vue-panneau="effets"]').click(); q.wait_for_timeout(200)
        ok("bascule : onglet « Effets du build » sélectionné (aria-selected=true)", q.locator('[data-vue-panneau="effets"]').get_attribute("aria-selected") == "true")
        q.reload(); q.wait_for_function("window.__pret===true"); q.wait_for_timeout(400)
        ok("après rechargement : la vue « Effets du build » est toujours retenue", q.locator('[data-vue-panneau="effets"]').get_attribute("aria-selected") == "true" and q.evaluate("localStorage.getItem('forge-armory.panneau-resultat.v1')") == "effets")
        # vue Effets = contenu du pilier 4, rendu par le même code
        texte_panneau = panneau(q).locator("ul").first.inner_text()
        texte_carte4 = q.locator('[data-pilier="verbes_element"] ul').first.inner_text()
        ok("vue « Effets du build » = contenu du pilier 4 (même texte que sa PilierCarte)", texte_panneau == texte_carte4 and len(texte_panneau) > 0, f"panneau={texte_panneau[:80]!r} carte={texte_carte4[:80]!r}")
        q.locator('[data-vue-panneau="score"]').click(); q.wait_for_timeout(200)
        # ---------- 3. à 1 150 px : panneau à droite, sticky après défilement ----------
        box = panneau(q).bounding_box()
        ok("1 150 px : panneau visible, dans la colonne de droite (x > 60% de la largeur)", box is not None and box["x"] > 0.6 * 1150, box)
        q.evaluate("window.scrollTo(0, 1200)"); q.wait_for_timeout(400)
        box2 = panneau(q).bounding_box()
        ok("1 150 px : après défilement de la page, le panneau est TOUJOURS visible (sticky)", box2 is not None and box2["y"] >= 0 and box2["y"] < 800, box2)
        # ---------- 4. clic sur un pilier → sa PilierCarte à l'écran ----------
        q.locator('[data-ouvrir-pilier="verbes_element"]').click(); q.wait_for_timeout(700)
        r = q.locator('[data-pilier="verbes_element"]').bounding_box()
        ok("clic sur le pilier 4 du panneau : sa PilierCarte est amenée à l'écran", r is not None and r["y"] >= 0 and r["y"] < 800, r)
        # ---------- 5. écart simulé (revue #98) + pas de doublon ----------
        ok("sans simulation : pas de data-ecart-simule", q.locator("[data-ecart-simule]").count() == 0)
        q.evaluate("window.__simulerPerk()"); q.wait_for_timeout(300)
        q.evaluate("window.__simulerMod()"); q.wait_for_timeout(400)   # mod d'armure simulé → les stats changent → écart non nul
        comp = q.locator("[data-comparaison-score]")
        delta = int(comp.get_attribute("data-delta")); reel = int(comp.get_attribute("data-reel")); simule = int(comp.get_attribute("data-simule"))
        attendu = f"+{delta} simulé" if delta > 0 else (f"−{abs(delta)} simulé" if delta < 0 else None)
        span = q.locator("[data-ecart-simule]")
        ok("simulation active : un seul data-ecart-simule, texte = comparaisonScore.delta avec le bon signe", span.count() == 1 and (attendu is None or span.inner_text().strip() == attendu), f"span={span.inner_text()!r} delta={delta}")
        ok("écart == score simulé − score réel affichés (panneau = simulé, comparaison réel→simulé)", panneau(q).locator(".score-global").inner_text().strip() == f"{simule}/100" and simule - reel == delta, f"panneau={panneau(q).locator('.score-global').inner_text().strip()} reel={reel} simule={simule} delta={delta}")
        ok("un seul data-pastille-simulation et un seul data-emplacements-vides dans la page", q.locator("[data-pastille-simulation]").count() == 1 and q.locator("[data-emplacements-vides]").count() == 1, f"pastille={q.locator('[data-pastille-simulation]').count()} vides={q.locator('[data-emplacements-vides]').count()}")
        q.context.close()
        # ---------- 6. à 1 000 px : barre du bas, Détail déplie, Échap referme ----------
        q, err = ouvrir(1000)
        # ⚠️ CHANGÉ (16/12/2026, lot B, B8.4, revue #98) : attendre que le Manifest factice soit
        # chargé (le score de la barre n'est le bon qu'après) — sinon lecture trop tôt.
        # EN: wait for the fake Manifest to be loaded (the bar's score is only right after).
        q.wait_for_function("document.querySelector('[data-score-barre]') && document.querySelector('[data-score-barre]').textContent.trim() === window.__attendu('neutre') + '/100'", timeout=15000)
        ok("1 000 px : la barre du bas est visible et le panneau de droite (encart sticky) ne l'est pas", q.locator("[data-barre-basse]").is_visible() and q.locator("[data-panneau-resultat].fa-encart").count() == 0)
        ok("1 000 px : filet du haut de la barre = rgb(217 221 226 / .18) (revue #98, plus de var(--fa-filet) inexistante)", q.locator("[data-barre-basse]").evaluate("e => getComputedStyle(e).borderTopColor") == "rgba(217, 221, 226, 0.18)", q.locator("[data-barre-basse]").evaluate("e => getComputedStyle(e).borderTopColor"))
        barre_txt = q.locator("[data-barre-basse]").inner_text()
        attendu = q.evaluate("window.__attendu('neutre')")
        ok(f"1 000 px : la barre affiche le score ({attendu}/100) et le remplissage", f"{attendu}/100" in barre_txt and "Build rempli à" in barre_txt, barre_txt[:120])
        q.locator("[data-detail-panneau]").click(); q.wait_for_timeout(300)
        ok("1 000 px : « Détail » déplie le panneau (aria-expanded=true, contenu déplié)", q.locator("[data-detail-panneau]").get_attribute("aria-expanded") == "true" and q.locator("[data-panneau-deplie]").count() == 1 and q.locator('[data-panneau-deplie] [role="tablist"]').count() == 1)
        q.keyboard.press("Escape"); q.wait_for_timeout(300)
        ok("1 000 px : Échap referme le détail", q.locator("[data-detail-panneau]").get_attribute("aria-expanded") == "false" and q.locator("[data-panneau-deplie]").count() == 0)
        ok("1 000 px : la page garde un espace sous la barre (dernier élément = espaceur de hauteur > 0)", q.evaluate("() => { const e = document.querySelector('[aria-hidden=\"true\"][style*=\"height\"]'); return e ? parseFloat(e.style.height) : -1; }") > 0)
        q.context.close()
        print(f"\n{sum(res)}/{len(res)} contrôles réussis")
        sys.exit(0 if all(res) else 1)
except Exception:
    import traceback; traceback.print_exc()
    print(f"\n{sum(res)}/{len(res)} contrôles réussis")
    sys.exit(1)
