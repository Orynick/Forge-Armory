# FR : ⚠️ AJOUT (16/12/2026, ergonomie lot B, B9.5) - TEST D'INTERFACE du repli (critère 18,
# pas de défilement horizontal) sur la page `repli` (vraie appli + charte.css) :
#   • scrollWidth <= innerWidth sur Build Analyzer, Forge › Armes et Load-outs, à 1 150, 1 000
#     et 800 px (à 380 px : MESURE seule, notée, pas d'assertion bloquante) ;
#   • à 1 150 px, l'onglet vertical du tiroir Load-outs (fixé à droite, z-index 900) ne chevauche ni le
#     contenu principal ni le panneau Résultat (marge droite de 3rem réservée, B9) ;
#   • tiroir ouvert : data-fond-tiroir présent (z-index 850, sous le tiroir 900, au-dessus de la
#     barre du bas 800) ; clic sur le fond → tiroir fermé + fond absent ; Échap → tiroir fermé ;
#   • tiroir fermé : aucun data-fond-tiroir.
# Depuis la racine : node tests/ui/build.mjs repli && python3 tests/ui/repli.py
import glob, os, subprocess, sys
from playwright.sync_api import sync_playwright
racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "repli"], capture_output=True).returncode != 0: print("❌ construction impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/ms-playwright/chromium-*/chrome-linux64/chrome")))), None)
PAGE = "file://" + racine + "/tests/ui/_sortie/repli.html"
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:400]) if (detail and not cond) else "")
def sansDebordement(q):
    return q.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=chrome, args=["--no-sandbox", "--disable-dev-shm-usage"]) if chrome else p.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        def ouvrir(vue="", largeur=1150, hauteur=850):
            q = b.new_context(viewport={"width": largeur, "height": hauteur}).new_page()
            err = []
            q.on("pageerror", lambda e: (err.append(str(e)), print("PAGEERROR:", str(e)[:200])))
            q.goto(PAGE + vue); q.wait_for_function("window.__pret===true"); q.wait_for_timeout(900)
            return q, err
        # ---------- 1. scrollWidth <= innerWidth, écrans de contrôle × largeurs obligatoires ----------
        for vue, nom in [("", "Build Analyzer"), ("?vue=forge", "Forge › Armes"), ("?vue=loadouts", "Load-outs (onglet)")]:
            for wpx in (1150, 1000, 800):
                q, err = ouvrir(vue, wpx)
                v = q.evaluate("({sw: document.documentElement.scrollWidth, iw: window.innerWidth})")
                ok(f"{nom} à {wpx} px : scrollWidth ({v['sw']}) <= innerWidth ({v['iw']})", v["sw"] <= v["iw"], v)
                q.context.close()
        # ---------- 2. à 380 px : MESURE seule ----------
        for vue, nom in [("", "Build Analyzer"), ("?vue=forge", "Forge › Armes"), ("?vue=loadouts", "Load-outs")]:
            q, err = ouvrir(vue, 380)
            v = q.evaluate("document.documentElement.scrollWidth")
            print(f"📏 MESURE 380 px — {nom} : scrollWidth = {v} (innerWidth = 380) — notée dans la PR, pas d'assertion bloquante")
            q.context.close()
        # ---------- 3. à 1 150 px : l'onglet du tiroir ne chevauche ni le contenu ni le panneau ----------
        q, err = ouvrir("", 1150)
        onglet = q.locator('button[aria-label^="Loadouts"]').bounding_box()
        pan = q.locator("[data-panneau-resultat]").bounding_box()
        contenu = q.locator(".app-shell > div").first.bounding_box() if q.locator(".app-shell > div").count() else None
        ok("1 150 px : onglet du tiroir à droite (right ≈ 1150)", onglet is not None and abs((onglet["x"] + onglet["width"]) - 1150) < 2, onglet)
        ok("1 150 px : le panneau Résultat ne va pas sous l'onglet (panneau.right <= onglet.left)", pan is not None and onglet is not None and pan["x"] + pan["width"] <= onglet["x"] + 1, (pan, onglet))
        ok("1 150 px : le contenu principal ne va pas sous l'onglet (marge droite 3rem de .app-shell)", contenu is not None and onglet is not None and contenu["x"] + contenu["width"] <= onglet["x"] + 1, (contenu, onglet))
        ok("1 150 px : .app-shell a bien un padding-right de 3rem (48 px)", q.locator(".app-shell").evaluate("e => getComputedStyle(e).paddingRight") == "48px", q.locator(".app-shell").evaluate("e => getComputedStyle(e).paddingRight"))
        # ---------- revue #99 : la règle globale sur les tableaux est retirée ----------
        # ⚠️ CHANGÉ (28/12/2026, ergonomie lot C2, C2-13) : le bloc Contexte est un BlocRepliable — le parent du tableau est le contenu du bloc (div[data-bloc-contexte] dans .bloc__contenu-int), plus .pilier-carte. Même équivalence : le tableau fait la largeur de son conteneur (± 2 px). / EN: the Context block is a BlocRepliable — the table's parent is the block content, not .pilier-carte. Same equivalence: the table fills its container (± 2 px).
        t9 = q.evaluate("""() => { const t = [...document.querySelectorAll('table')].find((t) => (t.getAttribute('style')||'').includes('width: 100%')); if (!t) return null; const p = t.parentElement; const bloc = t.closest('section[data-bloc-repliable="contexte"]'); const tr = t.getBoundingClientRect(); return { display: getComputedStyle(t).display, tableW: Math.round(tr.width), parentContentW: p.clientWidth, blocPresent: !!bloc }; }""")
        ok("1 150 px (revue #99, ⚠️ C2-13) : le tableau du bloc Contexte reste display:table et aussi large que son conteneur dans le bloc repliable (± 2 px)", t9 is not None and t9["display"] == "table" and t9["blocPresent"] == True and abs(t9["tableW"] - t9["parentContentW"]) <= 2, t9)
        # ---------- revue #99 : rangée de filtres de la recherche ----------
        # ⚠️ CHANGÉ (27/12/2026, C2-6c2) : la recherche du Manifest (select « Toutes catégories… », 688×113 sur 97fdc4c) est RETIRÉE du Build Analyzer ; à la place, le bloc compact « Trouver un objet » doit tenir dans sa section à 1 150 px.
        f9 = q.evaluate("""() => { const sel = [...document.querySelectorAll('select')].find((s) => (s.textContent||'').includes('catégories')); const bloc = document.querySelector('[data-explorateur-compact]'); if (!bloc) return { selectPresent: !!sel, compact: false }; const section = bloc.closest('section'); return { selectPresent: !!sel, compact: true, depasse: section ? section.scrollWidth - section.clientWidth : null, w: Math.round(section.getBoundingClientRect().width) }; }""")
        ok("1 150 px (revue #99, ⚠️ C2-6c2) : le select « catégories » de l'ancienne recherche Manifest est retiré ; le bloc compact « Trouver un objet » tient dans sa section (aucun débordement)", f9 is not None and f9.get("selectPresent") is False and f9.get("compact") is True and (f9.get("depasse") or 0) <= 0, f9)
        # ---------- 4. fond assombri derrière le tiroir ouvert ----------
        ok("tiroir fermé : aucun data-fond-tiroir", q.locator("[data-fond-tiroir]").count() == 0)
        q.locator('button[aria-label^="Loadouts"]').click(); q.wait_for_timeout(400)
        ok("tiroir ouvert : data-fond-tiroir présent, z-index 850 (sous le tiroir 900, au-dessus de la barre 800)", q.locator("[data-fond-tiroir]").count() == 1 and q.locator("[data-fond-tiroir]").evaluate("e => getComputedStyle(e).zIndex") == "850" and q.locator("[data-fond-tiroir]").get_attribute("aria-hidden") == "true")
        ok("tiroir ouvert : le tiroir (900) est au-dessus du fond (850)", q.locator("[data-tiroir-loadouts]").evaluate("e => getComputedStyle(e).zIndex") == "900")
        q.locator("[data-fond-tiroir]").click(position={"x": 10, "y": 10}); q.wait_for_timeout(400)
        ok("clic sur le fond : tiroir fermé + fond absent", q.locator("[data-fond-tiroir]").count() == 0 and q.locator("[data-tiroir-loadouts]").count() == 0 and q.locator('button[aria-label^="Loadouts"]').count() == 1)
        q.locator('button[aria-label^="Loadouts"]').click(); q.wait_for_timeout(400)
        ok("tiroir rouvert : fond présent", q.locator("[data-fond-tiroir]").count() == 1)
        q.keyboard.press("Escape"); q.wait_for_timeout(400)
        ok("Échap : tiroir fermé + fond absent (comportement A8 inchangé)", q.locator("[data-fond-tiroir]").count() == 0 and q.locator('button[aria-label^="Loadouts"]').count() == 1)
        ok("pas d'erreur de page", not err, err[:2])
        # ---------- 5. revue #101 3ᵉ vague : alignement des boutons compacts, cartes Doctrine en équerres, plus de cyan actif ----------
        # 5a. ligne de résultat de recherche à 1 150 px : tous les boutons de la rangée sont alignés —
        # même hauteur (± 2 px) et, sur une même ligne, même top (± 2 px) ; si la ligne wrappe (polices CI plus
        # larges), le décalage vaut une ligne ENTIÈRE (hauteur du bouton), jamais un désalignement partiel.
        # ⚠️ CHANGÉ (27/12/2026, C2-6c2) : la recherche du Manifest (« + Ajouter au build », « Aller à ») est retirée du Build Analyzer ; la rangée de résultats testée est celle du bloc compact « Trouver un objet » (boutons « + Mon Build » des `data-compact-ligne`).
        q.locator('[data-groupe-compact=ou] [data-sous-menu=collection]').click(); q.wait_for_timeout(200)   # ⚠️ C2-6c2 : la recherche se fait en Collection (catalogue), pas dans l'inventaire
        q.locator('[data-explorateur-compact] input[type=text]').first.fill("fusil"); q.wait_for_timeout(1500)
        mes = q.evaluate("""() => [...document.querySelectorAll('[data-compact-ligne] [data-compact-ajouter]')].map(b => { const r = b.getBoundingClientRect(); return { t: Math.round(r.top), h: Math.round(r.height) }; })""")
        aligne = len(mes) >= 2 and (max(m["h"] for m in mes) - min(m["h"] for m in mes)) <= 2 and (max(m["t"] for m in mes) - min(m["t"] for m in mes) <= 2 or all(abs(a["t"] - b["t"]) >= min(m["h"] for m in mes) - 2 for a in mes for b in mes if a is not b))
        ok("1 150 px (revue #101 3ᵉ vague, ⚠️ C2-6c2 : rangée du bloc compact) : lignes de résultat du bloc « Trouver un objet », tous les boutons « + Mon Build » alignés (même hauteur ± 2 px ; même top ± 2 px sur une ligne, wrap d'une ligne entière sinon)", aligne, mes)
        # 5b. cartes de classe Doctrine en équerres : une choisie = fa-carte + selectionnee, les autres fa-carte sans selectionnee, aucun border-radius, hauteur 48 px (52 px avant finitions b5 : la bordure navigateur 2px outset retirée, border: 0, ± 2 px)
        bloc_doc = q.locator('[data-bloc-repliable="doctrine"]')
        bloc_doc.scroll_into_view_if_needed(); q.wait_for_timeout(300)
        cartes = bloc_doc.locator(".carte-classe")
        cartes.first.click(); q.wait_for_timeout(500)
        info = q.evaluate("""() => [...document.querySelectorAll('[data-bloc-repliable="doctrine"] .carte-classe')].map(c => ({ cls: c.className, radius: getComputedStyle(c).borderRadius, h: Math.round(c.getBoundingClientRect().height) }))""")
        sel = [c for c in info if "selectionnee" in c["cls"]]
        ok("Doctrine (revue #101 3ᵉ vague) : les 3 cartes de classe ont fa-encart fa-carte, une seule a selectionnee, aucune n'a de border-radius, hauteur 48 px ± 2 (finitions b5 : border 0)", len(info) == 3 and all("fa-encart" in c["cls"] and "fa-carte" in c["cls"] for c in info) and len(sel) == 1 and all(c["radius"] == "0px" for c in info) and all(abs(c["h"] - 48) <= 2 for c in info), info)
        # 5c. plus de cyan sur les blocs actifs : bloc ouvert + clic dans le contenu -> classe bloc--actif toujours posée
        # (l'opacité calculée des équerres cyan est couverte par le contrôle SOURCE dans charte.test.tsx : ce harnais
        #  n'embarque que index.css + charte.css, pas BlocRepliable.css — getComputedStyle y serait aveugle.)
        q.locator('[data-bloc-repliable="mon-build"] .bloc__titre').click(); q.wait_for_timeout(600)   # replie
        q.locator('[data-bloc-repliable="mon-build"] .bloc__titre').click(); q.wait_for_timeout(800)   # redéplie
        q.locator('[data-bloc-repliable="mon-build"] .bloc__corps').click(position={"x": 20, "y": 20}); q.wait_for_timeout(400)   # clic dans le contenu -> actif
        etat = q.evaluate("""() => { const b = document.querySelector('[data-bloc-repliable="mon-build"]'); return { ouvert: b.classList.contains('bloc--ouvert'), actif: b.classList.contains('bloc--actif') }; }""")
        ok("bloc actif (revue #101 3ᵉ vague, décision Ory) : après clic dans le contenu du bloc déplié, la classe bloc--actif est toujours posée (logique inchangée ; le cyan est retiré côté CSS, contrôlé dans charte.test.tsx)", etat["ouvert"] is True and etat["actif"] is True, etat)
        q.context.close()
        print(f"\n{sum(res)}/{len(res)} contrôles réussis")
        sys.exit(0 if all(res) else 1)
except Exception:
    import traceback; traceback.print_exc()
    print(f"\n{sum(res)}/{len(res)} contrôles réussis")
    sys.exit(1)
