# FR : ⚠️ AJOUT (19/12/2026, ergonomie lot C1, sous-lot C1-1) - TEST D'INTERFACE de l'INFOBULLE DE PERK (`src/components/InfobullePerk.tsx`, spec C1 §2.1, maquette validée « option 1 ») dans les deux fenêtres d'arme (spec §2.2 endroits 1 et 2 : fenêtre Détails et fenêtre de la Collection) et le retrait de la section Clarity (§2.3). Critères couverts : 1 (survol ≈ 300 ms, contenu : nom, « Bungie », description, « Version améliorée » avec seulement ce qui change ou « Même texte… », bloc Clarity + crédit à deux liens, aperçu de stats), 2 en partie (la souris passe du perk à la bulle sans la fermer ; le clic sur le lien Discord ouvre le lien), 3 (Tab ouvre aussitôt, Échap ferme la bulle SEULE, un second Échap ferme la fenêtre), 4 (une seule bulle ouverte), 5 (émulation tactile `has_touch` + `hover: none` : « i » de 24 × 24 px, toucher ouvre/ferme, toucher ailleurs ferme ; à la souris aucun « i »), 6 (aucun `title` sur les puces des deux fenêtres), 8 (section Clarity absente, ligne de crédit présente avec la fausse base Clarity de la page `?clarity`, absente sans), 10 (à 1 050 px et 1 400 px : bulle entière à l'écran, marge 8 px, et au-dessus de la fenêtre). Page montée : `tests/ui/entree-infobulle-perk.tsx` (vraie `PageForge` sur faux Manifest + fausse base Clarity au format réel). Depuis la racine : python3 tests/ui/infobulle-perk.py (le test construit lui-même la page).
# EN: ⚠️ ADDED - UI test of the PERK TOOLTIP in both weapon windows and the Clarity section removal. Criteria 1, 2 (partial), 3, 4, 5 (touch emulation), 6, 8, 10.
import glob, os, subprocess, sys
from playwright.sync_api import sync_playwright

racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "infobulle-perk"], capture_output=True).returncode != 0:
    print("❌ construction de la page impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/ms-playwright/chromium-*/chrome-linux/chrome")))), None)
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:600]) if (detail and not cond) else "")
URL = "file://" + racine + "/tests/ui/_sortie/infobulle-perk.html"
SORTIE = "/tmp/captures-c1-1"
os.makedirs(SORTIE, exist_ok=True)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    erreurs = []

    def nouvelle_page(ctx, params="?clarity", largeur=1280, hauteur=1400):
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: erreurs.append(str(e)))
        pg.set_viewport_size({"width": largeur, "height": hauteur})
        pg.goto(URL + params)
        pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(400)
        return pg

    def ouvrir_details(pg):
        pg.get_by_role("tab", name="Inventaire").click(); pg.wait_for_timeout(400)
        pg.locator('[data-arme-possedee="w1"]').first.click()
        pg.wait_for_selector("[data-fenetre-details]"); pg.wait_for_timeout(300)

    def survoler(pg, hash_):
        pg.mouse.move(5, 5); pg.wait_for_timeout(250)   # laisser la bulle précédente se fermer (150 ms)
        pg.locator(f"[data-fenetre-details] [data-perk='{hash_}']").hover()
        pg.wait_for_timeout(500)   # ouverture au survol : 300 ms
        return pg.locator("[data-infobulle-perk]")

    ctx = b.new_context(viewport={"width": 1280, "height": 1400})
    # FR : réseau factice pour les liens Clarity : le popup s'ouvre sur la VRAIE url, sans dépendre du réseau (CI ou local). / EN: fake network for Clarity links: the popup opens on the REAL url, network-independent.
    ctx.route("**/d2clarity.com/**", lambda r: r.fulfill(status=200, content_type="text/html", body="<html>ok</html>"))

    # ---------- A. SOURIS, fenêtre Détails (critères 1, 2 partiel, 4, 6) ----------
    pg = nouvelle_page(ctx)
    ouvrir_details(pg)
    puce = pg.locator("[data-fenetre-details] [data-perk='6901']")
    puce.hover(); pg.wait_for_timeout(150)
    ok("CRITÈRE 1 (délai) : au survol, la bulle ne s'ouvre PAS avant ~300 ms (pas de clignotement en traversant une rangée)", pg.locator("[data-infobulle-perk]").count() == 0)
    pg.wait_for_timeout(400)
    bulle = pg.locator("[data-infobulle-perk]")
    ok("CRITÈRE 1 : la bulle s'ouvre au survol (~300 ms) avec role=" + "tooltip" + " et un id", bulle.count() == 1 and bulle.get_attribute("role") == "tooltip" and bool(bulle.get_attribute("id")))
    ok("CRITÈRE 1 (accessibilité) : la puce porte aria-describedby vers la bulle QUAND elle est ouverte", puce.get_attribute("aria-describedby") == bulle.get_attribute("id"))
    box_puce, box_bulle = puce.bounding_box(), bulle.bounding_box()
    ok("CRITÈRE 1/10 (position) : la bulle s'ouvre SOUS la puce, alignée sur son bord gauche", box_bulle["y"] >= box_puce["y"] + box_puce["height"] - 2 and abs(box_bulle["x"] - box_puce["x"]) <= 2, [box_puce, box_bulle])
    texte = bulle.inner_text().lower()
    ok("CRITÈRE 1 (contenu) : nom en gras, étiquette « Bungie » puis la description du jeu", "canon x" in texte and "bungie" in texte and "un canon x." in texte, bulle.inner_text()[:200])
    ok("CRITÈRE 1 (version améliorée) : « Version améliorée » ne montre que ce qui change", "version améliorée" in texte and "un canon x, version améliorée." in texte, bulle.inner_text()[:300])
    ok("CRITÈRE 1 (Clarity) : bloc « Clarity · recherche communautaire, en anglais », lignes PvE/liens comme aujourd'hui, « Version améliorée — Clarity" + "" + "», crédit avec les DEUX liens et la version", "clarity · recherche communautaire, en anglais" in texte and "pve" in texte and "version améliorée — clarity" in texte and "enhanced: grants 15 range." in texte and "données : clarity" in texte and "version 999" in texte and bulle.locator("a[href='https://d2clarity.com']").count() >= 1 and bulle.locator("a[href='https://d2clarity.com/discord']").count() >= 1, bulle.inner_text()[:400])
    pg.screenshot(path=f"{SORTIE}/capture-souris-details.png")

    # critère 2 (partie) : la souris passe du perk À la bulle sans la fermer, et le lien Discord s'ouvre
    box_b = bulle.bounding_box()
    pg.mouse.move(box_b["x"] + box_b["width"] / 2, box_b["y"] + box_b["height"] / 2); pg.wait_for_timeout(400)
    ok("CRITÈRE 2 (partie) : la souris passe du perk à la bulle SANS la fermer (on peut y cliquer les liens)", pg.locator("[data-infobulle-perk]").count() == 1)
    with pg.expect_popup() as info_popup:
        bulle.locator("a[href='https://d2clarity.com/discord']").click()
    popup = info_popup.value
    popup.wait_for_timeout(600)
    ok("CRITÈRE 2 (partie) : un clic sur « signaler une erreur sur leur Discord » ouvre le lien", "d2clarity.com/discord" in popup.url, popup.url)
    popup.close()

    bulle = survoler(pg, 6907)
    texte_am = bulle.locator("[data-infobulle-amelioree]").inner_text().lower()
    ok("CRITÈRE 1 (ce qui change) : pour un perk à plusieurs phrases, « Version améliorée » ne montre QUE la phrase ajoutée", "troisième phrase ajoutée." in texte_am and "première phrase." not in texte_am, texte_am[:200])
    ok("CRITÈRE 1 (aperçu de stats) : l'aperçu « Si choisi : Portée +10 » est dans la bulle (puces sélectionnables de Détails)", "si choisi : portée +10" in bulle.inner_text().lower(), bulle.inner_text()[:300])
    bulle = survoler(pg, 6905)
    ok("CRITÈRE 1 (« Même texte… ») : descriptions identiques + Clarity connue → « Même texte que la version de base dans le jeu ; les chiffres sont dans Clarity ci-dessous. »", "même texte que la version de base dans le jeu ; les chiffres sont dans clarity ci-dessous." in bulle.inner_text().lower() and bulle.locator("[data-infobulle-clarity]").count() == 1, bulle.inner_text()[:300])
    bulle = survoler(pg, 6909)
    ok("CRITÈRE 1 (« Même texte… » seul) : descriptions identiques SANS Clarity → « Même texte que la version de base dans le jeu. » (sans la proposition Clarity) et pas de bloc Clarity", "même texte que la version de base dans le jeu." in bulle.inner_text().lower() and "ci-dessous" not in bulle.inner_text().lower() and bulle.locator("[data-infobulle-clarity]").count() == 0, bulle.inner_text()[:300])
    bulle = survoler(pg, 6903)
    ok("CRITÈRE 1 (règle unique Clarity) : perk inconnu de la base → PAS de bloc Clarity (jamais d'encart vide)", bulle.count() == 1 and bulle.locator("[data-infobulle-clarity]").count() == 0, bulle.inner_text()[:200])

    # critère 4 : une seule bulle ouverte dans toute l'appli
    pg.locator("[data-fenetre-details] [data-perk='6901']").hover(); pg.wait_for_timeout(500)
    pg.locator("[data-fenetre-details] [data-perk='6903']").hover(); pg.wait_for_timeout(500)
    bulles = pg.locator("[data-infobulle-perk]")
    ok("CRITÈRE 4 : une SEULE bulle ouverte à la fois (survoler une autre puce ferme la précédente)", bulles.count() == 1 and "canon y" in bulles.inner_text().lower(), bulles.all_inner_texts())
    pg.mouse.move(5, 5); pg.wait_for_timeout(300)

    ok("CRITÈRE 6 (Détails) : AUCUNE puce de perk n'a d'attribut `title` (plus de double bulle navigateur)", pg.evaluate("[...document.querySelectorAll('[data-fenetre-details] [data-perk]')].every(e => !e.hasAttribute('title'))") and pg.locator("[data-fenetre-details] [data-perk]").count() > 0)
    ok("CRITÈRE 6 (Détails) : une puce qui n'est pas un bouton (armature) reçoit tabIndex=0 pour être atteinte au Tab", pg.evaluate("(() => { const s = document.querySelector('[data-fenetre-details] span[data-perk]'); return !!s && s.tabIndex === 0; })()"))
    pg.close()

    # ---------- B. CLAVIER (critère 3) ----------
    pg = nouvelle_page(ctx)
    ouvrir_details(pg)
    def tab_jusqua_puce(hash_, max_coups=90):
        for _ in range(max_coups):
            pg.keyboard.press("Tab"); pg.wait_for_timeout(25)
            if pg.evaluate("document.activeElement?.dataset?.perk ?? null") == str(hash_):
                return True
        return False
    ok("CRITÈRE 3 : Tab atteint une puce de perk (bouton sélectionnable)", tab_jusqua_puce(6901))
    pg.wait_for_timeout(150)
    bulle = pg.locator("[data-infobulle-perk]")
    ok("CRITÈRE 3 : le focus clavier ouvre la bulle AUSSOITÔT (pas d'attente de 300 ms)", bulle.count() == 1)
    ok("CRITÈRE 3 (accessibilité) : aria-describedby porté par la puce focusée", pg.evaluate("document.activeElement?.getAttribute('aria-describedby')") == bulle.get_attribute("id"))
    pg.screenshot(path=f"{SORTIE}/capture-clavier.png")
    pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
    ok("CRITÈRE 3 : Échap ferme la bulle SEULE — la fenêtre Détails reste ouverte (la bulle intercepte la touche avant useDialogueClavier)", pg.locator("[data-infobulle-perk]").count() == 0 and pg.locator("[data-fenetre-details]").count() == 1)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
    ok("CRITÈRE 3 : un second Échap ferme la fenêtre Détails (comme aujourd'hui)", pg.locator("[data-fenetre-details]").count() == 0)
    pg.close()

    # ---------- C. TACTILE (critère 5) ----------
    ctx_touch = b.new_context(has_touch=True, viewport={"width": 1280, "height": 1400})
    pg = nouvelle_page(ctx_touch)
    ok("CRITÈRE 5 (émulation) : le contexte tactile fait correspondre `@media (hover: none)`", pg.evaluate("matchMedia('(hover: none)').matches") is True)
    ouvrir_details(pg)
    i_visibles = pg.locator("[data-fenetre-details] [data-infobulle-i]:visible")
    ok("CRITÈRE 5 : un « i » est visible sur chaque puce concernée en écran tactile", i_visibles.count() > 0 and i_visibles.count() == pg.locator("[data-fenetre-details] [data-perk]").count(), [i_visibles.count(), pg.locator("[data-fenetre-details] [data-perk]").count()])
    box_i = i_visibles.first.bounding_box()
    ok("CRITÈRE 5 : le « i » fait 24 × 24 px (cible du doigt)", box_i and round(box_i["width"]) == 24 and round(box_i["height"]) == 24, box_i)
    cadre = pg.locator("[data-infobulle-declencheur]").filter(has=pg.locator("[data-perk='6901']"))
    bouton_i = cadre.locator("[data-infobulle-i]")
    bouton_i.tap(); pg.wait_for_timeout(300)
    ok("CRITÈRE 5 : toucher le « i » ouvre la bulle", pg.locator("[data-infobulle-perk]").count() == 1)
    pg.screenshot(path=f"{SORTIE}/capture-tactile.png")
    box_dlg = pg.locator("[data-fenetre-details] [role=dialog]").bounding_box()
    pg.touchscreen.tap(box_dlg["x"] + 40, box_dlg["y"] + 24); pg.wait_for_timeout(300)
    ok("CRITÈRE 5 : toucher ailleurs ferme la bulle (et la fenêtre reste ouverte)", pg.locator("[data-infobulle-perk]").count() == 0 and pg.locator("[data-fenetre-details]").count() == 1)
    bouton_i.tap(); pg.wait_for_timeout(300)
    ok("CRITÈRE 5 : toucher le « i » à nouveau rouvre la bulle (bascule)", pg.locator("[data-infobulle-perk]").count() == 1)
    bouton_i.tap(); pg.wait_for_timeout(300)
    ok("CRITÈRE 5 : toucher le « i » referme la bulle (bascule)", pg.locator("[data-infobulle-perk]").count() == 0)
    pg.close(); ctx_touch.close()

    pg = nouvelle_page(ctx)
    ouvrir_details(pg)
    ok("CRITÈRE 5 (souris) : à la souris, AUCUN « i » visible (le survol suffit — décision d'Ory du 19/12/2026)", pg.locator("[data-infobulle-i]:visible").count() == 0 and pg.locator("[data-infobulle-i]").count() > 0)
    pg.close()

    # ---------- D. fenêtre de la COLLECTION (critères 6 et 8) ----------
    pg = nouvelle_page(ctx)
    pg.get_by_label("Rechercher une arme", exact=True).fill("paliers"); pg.wait_for_timeout(150)
    pg.locator('[data-arme="5010"]').click(); pg.wait_for_timeout(300)
    ok("CRITÈRE 6 (Collection) : AUCUNE puce de la fenêtre de la Collection n'a d'attribut `title`", pg.evaluate("(() => { const d = document.querySelector('[role=dialog]'); return !!d && d.querySelectorAll('[data-perk]').length > 0 && [...d.querySelectorAll('[data-perk]')].every(e => !e.hasAttribute('title')); })()"))
    ok("CRITÈRE 8 (Collection) : la section « Community Research — Clarity » n'existe PLUS", pg.locator("[data-section-clarity]").count() == 0)
    credit = pg.locator("[role=dialog] [data-ligne-credit-clarity]")
    ok("CRITÈRE 8 (Collection) : la ligne de crédit est là (Clarity connaît des perks de l'arme), texte mot pour mot + les deux liens", credit.count() == 1 and "Les textes « Clarity » des infobulles viennent de la recherche communautaire Clarity, en anglais, affichés tels quels —" in credit.inner_text() and credit.locator("a[href='https://d2clarity.com']").count() == 1 and credit.locator("a[href='https://d2clarity.com/discord']").count() == 1, credit.inner_text()[:300] if credit.count() else "absente")
    pg.locator("[role=dialog] [data-perk='6901']").hover(); pg.wait_for_timeout(500)
    ok("CRITÈRE 1 (Collection) : le survol d'une puce de la Collection ouvre la même bulle (contenu standard perk)", pg.locator("[data-infobulle-perk]").count() == 1 and "un canon x." in pg.locator("[data-infobulle-perk]").inner_text().lower())
    pg.close()

    # ---------- E. SANS base Clarity (critère 8, cas limite) ----------
    pg = nouvelle_page(ctx, params="")
    ouvrir_details(pg)
    ok("CRITÈRE 8 (Détails, sans Clarity) : pas de section Clarity, pas de ligne de crédit", pg.locator("[data-section-clarity]").count() == 0 and pg.locator("[data-ligne-credit-clarity]").count() == 0)
    bulle = survoler(pg, 6901)
    ok("CRITÈRE 8 (sans Clarity) : la bulle s'ouvre quand même, SANS bloc Clarity ni crédit", bulle.count() == 1 and bulle.locator("[data-infobulle-clarity]").count() == 0 and "un canon x." in bulle.inner_text().lower(), bulle.inner_text()[:200])
    pg.close()
    pg = nouvelle_page(ctx, params="?clarity")
    ouvrir_details(pg)
    ok("CRITÈRE 8 (Détails, avec la fausse base) : section absente, ligne de crédit PRÉSENTE avec le texte exact et les deux liens", pg.locator("[data-section-clarity]").count() == 0 and pg.locator("[data-fenetre-details] [data-ligne-credit-clarity]").count() == 1 and "affichés tels quels —" in pg.locator("[data-fenetre-details] [data-ligne-credit-clarity]").inner_text())
    pg.close()

    # ---------- F. POSITION (critère 10) : 1 050 px et 1 400 px ----------
    for largeur, hauteur in ((1050, 800), (1400, 900)):
        pg = nouvelle_page(ctx, largeur=largeur, hauteur=hauteur)
        ouvrir_details(pg)
        pg.evaluate("(() => { const d = document.querySelector('[data-fenetre-details] [role=dialog]'); d.scrollTop = d.scrollHeight; })()")
        pg.wait_for_timeout(200)
        derniere = pg.locator("[data-fenetre-details] [data-perk]").last
        derniere.hover(); pg.wait_for_timeout(500)
        bulle = pg.locator("[data-infobulle-perk]")
        box = bulle.bounding_box() if bulle.count() else None
        ok(f"CRITÈRE 10 ({largeur} px) : la bulle d'une puce en bas de fenêtre reste ENTIÈRE à l'écran (marge 8 px)", box and box["x"] >= 7 and box["y"] >= 7 and box["x"] + box["width"] <= largeur - 7 and box["y"] + box["height"] <= hauteur - 7, box)
        ok(f"CRITÈRE 10 ({largeur} px) : la bulle passe AU-DESSUS de la fenêtre (z-index 1200 > 1000, elementFromPoint la touche)", pg.evaluate("(() => { const b = document.querySelector('[data-infobulle-perk]'); if (!b) return false; const r = b.getBoundingClientRect(); const el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return getComputedStyle(b).zIndex === '1200' && !!el && b.contains(el); })()"))
        pg.close()

    ok("aucune erreur JavaScript", len(erreurs) == 0, erreurs[:3])
    b.close()

print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
