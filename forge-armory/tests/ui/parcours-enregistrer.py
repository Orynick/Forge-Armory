# FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A12) - PARCOURS « enregistrer » : enregistrer le build (la fenêtre affiche « Donnez un nom à ce build… » — vouvoiement A1), puis le retrouver dans l'onglet Load-outs APRÈS rechargement de la page (stockage local du navigateur de test). Page montée : l'appli complète (`?parcours=enregistrer`). Aucun appel réseau réel. Depuis la racine : python3 tests/ui/parcours-enregistrer.py   (le test construit lui-même la page)
# EN: "enregistrer" parcours: save the build (« Donnez un nom à ce build… » — A1), find it in the Load-outs tab after a page reload.
import glob, os, subprocess, sys, traceback
from playwright.sync_api import sync_playwright
racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "parcours"], capture_output=True).returncode != 0: print("❌ construction impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:500]) if (detail and not cond) else "")
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
        ctx = b.new_context(viewport={"width": 1150, "height": 1000})
        q = ctx.new_page()
        erreurs = []
        q.on("pageerror", lambda e: (erreurs.append(str(e)), print("PAGEERROR:", str(e)[:300])))
        # ⚠️ CHANGÉ (15/12/2026, lot B, B1.3) : plus de boîte navigateur — la confirmation « doctrine incomplète » est la fenêtre fa-encart de l'appli ; on clique « Enregistrer quand même » plus bas. / EN: no browser dialog anymore.
        url = "file://" + racine + "/tests/ui/_sortie/parcours.html?parcours=enregistrer"
        q.goto(url); q.wait_for_function("window.__pret===true"); q.wait_for_timeout(400)
        q.click("[data-enregistrer-build]")
        q.wait_for_selector('div[role="dialog"]', timeout=8000)
        ok("ENREGISTRER : la fenêtre « Enregistrer le build » affiche « Donnez un nom à ce build… » (vouvoiement A1)", "Donnez un nom à ce build" in q.locator('div[role="dialog"]').inner_text(), q.locator('div[role="dialog"]').inner_text()[:200])
        q.fill("#loadout-nom", "Parcours Test")
        q.press("#loadout-nom", "Enter")   # ⚠️ A12 : Entrée valide (onKeyDown du champ nom)
        # ⚠️ CHANGÉ (15/12/2026, lot B, B1.3) : anti-flake — le keydown injecté par CDP n'atteint pas toujours le onKeyDown de React
        # (reproduit en local : la fenêtre reste ouverte) ; si après 2 s la fenêtre est toujours seule (ni confirmation ouverte, ni
        # fenêtre fermée), on rejoue l'Entrée par un KeyboardEvent synthétique, qui passe par le MÊME onKeyDown. / EN: anti-flake —
        # the CDP-injected keydown does not always reach React's onKeyDown; if the window is still alone after 2 s, replay Enter via a
        # synthetic KeyboardEvent, which goes through the SAME onKeyDown.
        for _ in range(4):
            q.wait_for_timeout(500)
            if q.evaluate("document.querySelectorAll('div[role=\"dialog\"]').length") != 1: break
        if q.evaluate("document.querySelectorAll('div[role=\"dialog\"]').length") == 1:
            q.evaluate("document.querySelector('#loadout-nom').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true }))")
            q.wait_for_timeout(500)
        # ⚠️ CHANGÉ (15/12/2026, lot B, B1.3) : plus de boîte navigateur — si la doctrine est incomplète, la confirmation maison
        # (fa-encart) s'ouvre au-dessus ; on clique « Enregistrer quand » (boucle anti-flake), sinon la fenêtre se ferme seule.
        confirmation_vue = False
        for _ in range(8):
            if q.evaluate("document.querySelectorAll('div[role=\"dialog\"]').length") == 0: break
            btn = q.locator('div[role="dialog"] button:has-text("Enregistrer quand")')
            if btn.count() > 0:
                if not confirmation_vue:
                    ok("ENREGISTRER : la fenêtre de confirmation maison « Doctrine incomplète » s'ouvre (fa-encart, plus de boîte Windows)", q.evaluate("!!document.querySelector('div[role=dialog].fa-encart')"))
                    confirmation_vue = True
                btn.first.click()
                q.wait_for_timeout(400)
            else:
                q.wait_for_timeout(400)
        if not confirmation_vue:
            ok("ENREGISTRER : pas de doctrine incomplète dans ce parcours (pas de confirmation, comme avant)", True)
        try:
            q.wait_for_function("document.querySelectorAll('div[role=\"dialog\"]').length === 0", timeout=15000)
        except Exception:
            # ⚠️ CHANGÉ (15/12/2026, lot B, B1.3) : le dump des dialogues restants va dans le MESSAGE de l'exception (visible dans la trace CI). / EN: the remaining-dialogs dump goes into the exception message (visible in the CI trace).
            dump = q.evaluate("JSON.stringify([...document.querySelectorAll('div[role=dialog]')].map(d => ({ cls: d.className, txt: (d.textContent || '').slice(0, 200) })))")
            raise Exception("DIALOGUES RESTANTS après confirmation : " + dump)
        ok("ENREGISTRER : le build « Parcours Test » est enregistré (fenêtre fermée)", True)
        # ---------- rechargement : le loadout est retrouvé dans l'onglet Load-outs ----------
        q.goto(url); q.wait_for_function("window.__pret===true"); q.wait_for_timeout(400)
        q.click('[data-vue="loadouts"]')
        q.wait_for_selector("[data-carte-loadout]", timeout=8000)
        carte = q.locator("[data-carte-loadout]").filter(has_text="Parcours Test")
        ok("APRÈS RECHARGEMENT : « Parcours Test » est retrouvé dans l'onglet Load-outs (stockage local)", carte.count() == 1, q.locator("[data-carte-loadout]").all_inner_texts())
        # ---------- 2ᵉ passage DÉTERMINISTE : Doctrine incomplète ----------
        # ⚠️ AJOUT (17/12/2026, lot B, B12b) : un brouillon « Mon Build » SANS aucun choix de Doctrine (tous les hash à 0) est semé AVANT le chargement de la page
        # (add_init_script) → la confirmation « Doctrine incomplète » est OBLIGATOIRE : (a) la fenêtre fa-encart s'ouvre, (b) « Annuler » ferme et AUCUN build
        # n'est enregistré (stockage local inchangé), (c) on recommence et on confirme → le build est enregistré. Plus de « True » automatique dans ce passage. / EN: deterministic 2nd pass — incomplete-Doctrine draft seeded before page load; the confirmation MUST open; Cancel saves nothing; retry + confirm saves.
        CLE_LOADOUTS = "d2-build-analyzer.loadouts.v1"
        init2 = (
            'localStorage.setItem("forge-armory.brouillon-mon-build.v1", JSON.stringify({'
            'id: "b-doctrine-incomplete", nom: "Test doctrine incomplète", contexte: "neutre",'
            'subclass: { classe: null, element: null, subclassItemHash: 0, superHash: 0, aspectHashes: [0, 0], fragmentHashes: [0, 0, 0], meleeHash: 0, grenadeHash: 0, classeHash: 0, sautHash: 0 },'
            'artifact: { perkCles: [] }, armes: [], armure: [] }));'
        )
        def envoyer_nom(page):
            # même anti-flake que le 1ᵉʳ passage : Entrée CDP puis, si la fenêtre est toujours seule, KeyboardEvent synthétique (même onKeyDown React)
            page.press("#loadout-nom", "Enter")
            for _ in range(4):
                page.wait_for_timeout(500)
                if page.evaluate("document.querySelectorAll('div[role=\"dialog\"]').length") != 1: break
            if page.evaluate("document.querySelectorAll('div[role=\"dialog\"]').length") == 1:
                page.evaluate("document.querySelector('#loadout-nom').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true }))")
                page.wait_for_timeout(500)
        ctx2 = b.new_context(viewport={"width": 1150, "height": 1000})
        q2 = ctx2.new_page()
        q2.on("pageerror", lambda e: (erreurs.append(str(e)), print("PAGEERROR:", str(e)[:300])))
        q2.add_init_script(init2)
        q2.goto(url); q2.wait_for_function("window.__pret===true"); q2.wait_for_timeout(400)
        stockage_avant = q2.evaluate(f'localStorage.getItem("{CLE_LOADOUTS}")')
        q2.click("[data-enregistrer-build]")
        q2.wait_for_selector('div[role="dialog"]', timeout=8000)
        q2.fill("#loadout-nom", "Parcours Doctrine")
        envoyer_nom(q2)
        conf = q2.locator('div[role="dialog"].fa-encart').filter(has_text="Doctrine incomplète")
        ok("2ᵉ PASSAGE (Doctrine incomplète, déterministe) : la fenêtre « Doctrine incomplète » (fa-encart) s'ouvre OBLIGATOIREMENT", conf.count() == 1 and "Enregistrer quand même" in conf.first.inner_text(), {"dialogues": q2.evaluate("document.querySelectorAll('div[role=dialog]').length"), "texte": q2.evaluate("[...document.querySelectorAll('div[role=dialog]')].map(d => d.textContent.slice(0, 120))")})
        conf.first.locator('button:has-text("Annuler")').click()
        q2.wait_for_timeout(700)
        conf_fermee = q2.locator('div[role="dialog"].fa-encart').filter(has_text="Doctrine incomplète").count() == 0
        ok("2ᵉ PASSAGE « Annuler » : la fenêtre de confirmation est fermée et AUCUN build n'est enregistré (stockage local inchangé)", conf_fermee and q2.evaluate(f'localStorage.getItem("{CLE_LOADOUTS}")') == stockage_avant, {"conf_fermee": conf_fermee, "apres": q2.evaluate(f'localStorage.getItem("{CLE_LOADOUTS}")')})
        envoyer_nom(q2)   # la fenêtre d'enregistrement était restée ouverte, nom conservé → la confirmation se rouvre
        conf2 = q2.locator('div[role="dialog"].fa-encart').filter(has_text="Doctrine incomplète")
        conf2.first.locator('button:has-text("Enregistrer quand même")').click()
        q2.wait_for_function("document.querySelectorAll('div[role=\"dialog\"]').length === 0", timeout=15000)
        ok("2ᵉ PASSAGE « Enregistrer quand même » : le build « Parcours Doctrine » est enregistré (fenêtre fermée, stockage local écrit)", f'"Parcours Doctrine"' in (q2.evaluate(f'localStorage.getItem("{CLE_LOADOUTS}")') or ""), q2.evaluate(f'localStorage.getItem("{CLE_LOADOUTS}")'))
        ctx2.close()
        ok("aucune erreur JavaScript", len(erreurs) == 0, erreurs[:3])
        b.close()
except Exception:
    traceback.print_exc(); res.append(False)
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
