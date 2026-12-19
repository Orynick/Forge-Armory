# FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A8) - TEST D'INTERFACE du hook clavier des fenêtres (`src/lib/useDialogueClavier.ts`, via `Modale`) : à l'ouverture le focus est sur le conteneur de la fenêtre (pas sur un bouton) ; Échap ne ferme que la fenêtre du DESSUS quand deux sont ouvertes ; Tab depuis le dernier bouton revient au premier, Shift+Tab depuis le premier revient au dernier ; après fermeture, le focus revient au bouton qui l'a ouverte. Depuis la racine : python3 tests/ui/dialogue-clavier.py   (le test construit lui-même la page)
# EN: UI test of the keyboard dialog hook: on open, focus is on the window container; Escape closes only the top window; Tab wraps from last to first; after close, focus returns to the opening button.
import glob, os, subprocess, sys
from playwright.sync_api import sync_playwright
racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "dialogue-clavier"], capture_output=True).returncode != 0: print("❌ construction impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:500]) if (detail and not cond) else "")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    q = b.new_page(viewport={"width": 900, "height": 700})
    erreurs = []
    q.on("pageerror", lambda e: erreurs.append(str(e)))
    q.goto("file://" + racine + "/tests/ui/_sortie/dialogue-clavier.html")
    q.wait_for_function("window.__pret===true"); q.wait_for_timeout(200)
    nb_dialogues = lambda: q.locator('div[role="dialog"]').count()
    focus_sur = lambda expr: q.evaluate("e => { const a = document.activeElement; return !!a && (" + expr + "); }")
    # ---------- ouverture : focus sur le conteneur, pas sur un bouton ----------
    q.click("[data-ouvrir-premiere]")
    q.wait_for_selector('div[role="dialog"]')
    ok("OUVERTURE : le focus est sur le conteneur de la fenêtre (role=dialog), PAS sur un bouton (pas d'activation réflexe d'un bouton par Entrée)", focus_sur("a.getAttribute('role') === 'dialog'"))
    # ---------- Tab fait le tour des boutons visibles ----------
    q.focus("[data-fermer-premiere]")
    q.keyboard.press("Tab")
    ok("TAB depuis le DERNIER bouton → revient au PREMIER focusable (la croix ✕ de l'en-tête)", focus_sur("a.getAttribute('title') === 'Fermer (Échap)'"))
    q.keyboard.press("Shift+Tab")
    ok("SHIFT+TAB depuis le premier → revient au DERNIER", focus_sur("a.hasAttribute('data-fermer-premiere')"))
    # ---------- pile : Échap ne ferme que celle du dessus ----------
    q.click("[data-ouvrir-seconde]")
    q.wait_for_function("document.querySelectorAll('div[role=\"dialog\"]').length === 2")
    ok("deux fenêtres ouvertes (pile de 2)", nb_dialogues() == 2)
    q.keyboard.press("Escape")
    q.wait_for_function("document.querySelectorAll('div[role=\"dialog\"]').length === 1")
    ok("ÉCHAP avec deux fenêtres ouvertes : seule CELLE DU DESSUS (la seconde) se ferme, la première reste", nb_dialogues() == 1 and q.locator("text=Première fenêtre").count() == 1)
    q.keyboard.press("Escape")
    q.wait_for_function("document.querySelectorAll('div[role=\"dialog\"]').length === 0")
    ok("ÉCHAP ensuite : la première se ferme aussi", nb_dialogues() == 0)
    ok("APRÈS FERMETURE : le focus revient au bouton qui a ouvert la fenêtre", focus_sur("a.hasAttribute('data-ouvrir-premiere')"))
    # ---------- réouverture propre ----------
    q.click("[data-ouvrir-premiere]")
    q.wait_for_selector('div[role="dialog"]')
    q.keyboard.press("Escape")
    q.wait_for_function("document.querySelectorAll('div[role=\"dialog\"]').length === 0")
    ok("réouverture + Échap : rebelote, focus rendu", nb_dialogues() == 0 and focus_sur("a.hasAttribute('data-ouvrir-premiere')"))
    # ---------- fenêtre Changelog réelle (rapatriement #57, règles A8 + A11) ----------
    # ⚠️ AJOUT (12/12/2026, revue #83) : contrôle Échap + boucle Tab + retour du focus sur la fenêtre réelle FenetreChangelog. / EN: Escape + Tab cycling + focus return on the real Changelog window.
    q.click("[data-ouvrir-changelog]")
    q.wait_for_selector("[data-changelog]")
    ok("CHANGELOG : la fenêtre s'ouvre (role=dialog avec data-changelog)", q.locator("[data-changelog]").count() == 1)
    ok("CHANGELOG : à l'ouverture le focus est sur le conteneur de la fenêtre (pas sur un bouton)", focus_sur("a.hasAttribute('data-changelog')"))
    q.evaluate("() => { const f = document.querySelectorAll('[data-changelog] a[href], [data-changelog] button:not([disabled])'); f[f.length - 1].focus(); }")
    q.keyboard.press("Tab")
    ok("CHANGELOG : TAB depuis le DERNIER focusable revient au PREMIER (boucle)", q.evaluate("() => { const f = Array.from(document.querySelectorAll('[data-changelog] a[href], [data-changelog] button:not([disabled])')); return f.length > 0 && f[0] === document.activeElement; }"))
    q.keyboard.press("Escape")
    q.wait_for_function("document.querySelector('[data-changelog]') === null")
    ok("CHANGELOG : ÉCHAP ferme la fenêtre", q.locator("[data-changelog]").count() == 0)
    ok("CHANGELOG : après ÉCHAP le focus revient au bouton « Changelog » qui l'a ouverte", focus_sur("a.hasAttribute('data-ouvrir-changelog')"))
    ok("aucune erreur JavaScript", len(erreurs) == 0, erreurs[:3])
    b.close()
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
