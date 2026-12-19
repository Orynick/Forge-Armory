# FR : ⚠️ AJOUT (08/11/2026, demande de l'utilisateur) - TEST D'INTERFACE de la ligne « Vous préférez l'application PC ? Télécharger pour Windows » (maintenant DANS la barre « Prêt », branche non connectée, poussée à droite — B4.3, planche 20) (`components/RappelAppliPC.tsx`), sur la VRAIE structure de la carte et la VRAIE feuille de style (page de test `connexion-boutons`, paramètre `?rappel`) : présente et AU MÊME ENDROIT connecté ou non (décision de l'utilisateur), sur toute la largeur de la carte, lien sûr (nouvel onglet, `noopener noreferrer`) ; MASQUÉE dans l'appli installée, hors site, sans lien ou avec un lien non https, sur petit écran et sur appareil tactile ; câblage dans `DashboardPage` (dernier élément de la carte, hors des conditions « connecté / non connecté »). Depuis la racine : python3 tests/ui/rappel-appli-pc.py
# EN: ⚠️ ADDED - UI test of the PC-app download reminder in the connection card.
import glob, os, re, subprocess, sys
from urllib.parse import quote
from playwright.sync_api import sync_playwright
racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "connexion-boutons"], capture_output=True).returncode != 0: print("❌ construction impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
PAGE = "file://" + racine + "/tests/ui/_sortie/connexion-boutons.html"
LIEN = "https://exemple.org/forge-armory-setup.exe"
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:600]) if (detail and not cond) else "")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    erreurs = []
    def ouvrir(params, largeur=1280, mobile=False):
        ctx = b.new_context(viewport={"width": largeur, "height": 900}, is_mobile=mobile, has_touch=mobile)
        ctx.route("https://exemple.org/**", lambda r: r.fulfill(status=200, content_type="text/html", body="<p>setup</p>"))
        q = ctx.new_page(); q.on("pageerror", lambda e: erreurs.append(str(e)))
        q.goto(PAGE + params); q.wait_for_function("window.__pret===true"); q.wait_for_timeout(250)
        return q
    # ---------- 1. sans `?rappel` : la page de test d'avant est inchangée ----------
    q = ouvrir("")
    ok("BARRE CONNECTÉE : la barre « Prêt » est montée et n'affiche PAS le rappel (branche non connectée seulement, B4.1)", q.locator("[data-barre-pret]").count() == 1 and q.locator("[data-rappel-appli-pc]").count() == 0)
    q.context.close()

    # ---------- 2. barre non connectée : la ligne est DANS la barre, poussée à droite ----------
    # ⚠️ CHANGÉ (15/12/2026, lot B, B4.3, raison « bloc Connexion remplacé par la barre « Prêt », planche 20 ») : l'ancien emplacement « en bas de la carte, toute largeur, même endroit connecté ou non » n'existe plus ; la barre non connectée pousse le rappel à droite (dernier élément, margin-left auto) — testé ici ; la présence du composant reste testée en mode ?rappel.
    qd = ouvrir("?deconnecte=1")
    ok("BARRE NON CONNECTÉE : la ligne de téléchargement est DANS la barre « Prêt », DERNIER élément, poussée à droite (margin-left auto en inline)", qd.evaluate("() => { const b = document.querySelector('[data-barre-pret]'); const r = b && b.querySelector('[data-rappel-appli-pc]'); if (!r) return false; const w = r.parentElement; return b.lastElementChild === w && w.style.marginLeft === 'auto'; }"), qd.locator("[data-rappel-appli-pc]").count())
    qd.context.close()
    qc = ouvrir("?rappel")
    ok("MODE ?rappel (composant, props explicites) : la ligne est là, avec le texte « Vous préférez l'application PC ? »", qc.locator("[data-rappel-appli-pc]").count() == 1 and "Vous préférez l'application PC ?" in qc.inner_text("[data-rappel-appli-pc]"))
    lien = qc.locator("[data-lien-appli-pc]")
    ok("TEXTE ET LIEN : « Vous préférez l'application PC ? » puis le lien vers l'adresse réglée, ouvert dans un NOUVEL ONGLET, avec `noopener noreferrer` (le site de téléchargement ne peut pas agir sur Forge Armory) ; ⚠️ 12/11/2026 : le lien est le BOUTON DE LA CHARTE « Télécharger l'application », son nom accessible « Télécharger l'application Forge Armory pour Windows (.exe) » contient le texte visible", "Vous préférez l'application PC ?" in qc.inner_text("[data-rappel-appli-pc]") and lien.get_attribute("aria-label") == "Télécharger l'application Forge Armory pour Windows (.exe)" and lien.get_attribute("href") == LIEN and lien.get_attribute("target") == "_blank" and set((lien.get_attribute("rel") or "").split()) >= {"noopener", "noreferrer"})
    repos, survol = lien.locator(".lien-telecharger-appli__repos"), lien.locator(".lien-telecharger-appli__survol")
    br = repos.bounding_box()
    ok("VISUEL DE LA CHARTE : deux images (`bouton-telecharger.svg` au repos, `…-selectionne.svg` lumineuse), 56 px de haut (3,5 rem, le bas de la fourchette conseillée 56-80 px), proportions du visuel respectées (largeur = 6496/1024 × hauteur à 2 px près), toutes deux chargées", "bouton-telecharger.svg" in (repos.get_attribute("src") or "") and "bouton-telecharger-selectionne.svg" in (survol.get_attribute("src") or "") and round(br["height"]) == 56 and abs(br["width"] - 56 * 6496 / 1024) <= 2 and qc.evaluate("[...document.querySelectorAll('.lien-telecharger-appli img')].every(i => i.complete && i.naturalWidth > 0)"), br)
    opa = lambda: float(survol.evaluate("e => getComputedStyle(e).opacity"))
    o_repos = opa(); lien.hover(); qc.wait_for_timeout(300); o_survol = opa(); qc.mouse.move(2, 2); qc.wait_for_timeout(300); o_apres = opa()
    lien.focus(); qc.keyboard.press("Shift+Tab"); qc.keyboard.press("Tab"); qc.wait_for_timeout(300); o_focus = opa()
    ok("SURVOL ET CLAVIER : l'image lumineuse est invisible au repos, apparaît au SURVOL de la souris, disparaît quand la souris s'en va, et apparaît aussi au FOCUS CLAVIER (avec un contour visible)", o_repos == 0 and o_survol == 1 and o_apres == 0 and o_focus == 1 and lien.evaluate("e => getComputedStyle(e).outlineStyle") != "none", [o_repos, o_survol, o_apres, o_focus])
    with qc.expect_popup() as pop: lien.click()
    page_dl = pop.value; page_dl.wait_for_load_state()
    ok("UN CLIC ouvre le lien de téléchargement dans un nouvel onglet ; la page de Forge Armory reste en place", page_dl.url == LIEN and qc.locator("[data-rappel-appli-pc]").count() == 1, page_dl.url)
    qc.context.close()

    # ---------- 3. les cas où la ligne est CACHÉE ----------
    caches = {"l'appli installée (pont Electron)": "?rappel&bureau", "hors version web (build local)": "?rappel&pasweb", "aucun lien réglé (lien vide)": "?rappel&lien=",
              "un lien `javascript:`": "?rappel&lien=" + quote("javascript:alert(1)"), "un lien `http:` (non chiffré)": "?rappel&lien=" + quote("http://exemple.org/setup.exe")}
    vus = {}
    for nom, prm in caches.items():
        for etat in ("", "&deconnecte"):
            q = ouvrir(prm + etat); vus[nom + etat] = q.locator("[data-rappel-appli-pc]").count(); q.context.close()
    ok("CACHÉE, connecté comme non connecté, dans : l'appli installée, une version hors site, sans lien réglé, avec un lien `javascript:` ou `http:`", all(v == 0 for v in vus.values()), vus)

    # ---------- 4. petit écran et appareil tactile ----------
    q = ouvrir("?rappel", largeur=800)
    petit = q.locator("[data-rappel-appli-pc]").count()
    q.set_viewport_size({"width": 1280, "height": 900}); q.wait_for_timeout(250)
    grand = q.locator("[data-rappel-appli-pc]").count()
    q.set_viewport_size({"width": 820, "height": 900}); q.wait_for_timeout(250)
    ok("PETIT ÉCRAN : cachée sous 900 px de large ; elle APPARAÎT si la fenêtre s'élargit et DISPARAÎT si elle se rétrécit (sans recharger)", petit == 0 and grand == 1 and q.locator("[data-rappel-appli-pc]").count() == 0, [petit, grand])
    q.context.close()
    q = ouvrir("?rappel", largeur=1280, mobile=True)
    ok("APPAREIL TACTILE (téléphone, tablette) : cachée même sur un écran large", q.locator("[data-rappel-appli-pc]").count() == 0)
    q.context.close()

    # ---------- 5. câblage dans la barre « Prêt » ----------
    # ⚠️ CHANGÉ (15/12/2026, lot B, B4.3, raison « bloc Connexion remplacé par la barre « Prêt », planche 20 ») : le rappel n'est plus dans DashboardPage mais DANS BarrePret, branche non connectée, poussé à droite (margin-left auto).
    dash = open("src/pages/DashboardPage.tsx", encoding="utf-8").read()
    barre = open("src/components/BarrePret.tsx", encoding="utf-8").read()
    code_barre = re.sub(r"//[^\n]*", "", barre); code_barre = re.sub(r"/\*.*?\*/", "", code_barre, flags=re.S)   # ⚠️ CHANGÉ (15/12/2026, lot B, B4.4) : comptage HORS commentaires. / EN: count outside comments.
    ok("CÂBLAGE : `DashboardPage` n'affiche plus `<RappelAppliPC />` (bloc Connexion retiré, B4.3) ; c'est `BarrePret.tsx` qui l'affiche UNE fois, dans la branche NON connectée, poussé à droite (marginLeft auto)", "<RappelAppliPC />" not in dash and code_barre.count("<RappelAppliPC />") == 1 and "!connecte" in barre and 'marginLeft: "auto"' in barre, [dash.count("<RappelAppliPC />"), code_barre.count("<RappelAppliPC />")])

    vite = open("vite.config.ts", encoding="utf-8").read()
    ok("« SITE SEULEMENT » repose sur `__WEB__`, posé par vite.config.ts à partir de la variable NETLIFY du système de build (vrai sur le site, faux pour l'appli installée)", "__WEB__: JSON.stringify(Boolean(process.env.NETLIFY))" in vite and "__WEB__ === true" in open("src/components/RappelAppliPC.tsx", encoding="utf-8").read())

    ok("aucune erreur JavaScript", len(erreurs) == 0, erreurs[:3])
    b.close()
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
