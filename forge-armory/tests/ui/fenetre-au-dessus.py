import glob, os, subprocess, sys
from playwright.sync_api import sync_playwright

racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "fenetre-au-dessus"], capture_output=True).returncode != 0:
    print("❌ construction impossible")
    sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
res = []

def ok(nom, cond, detail=""):
    res.append(bool(cond))
    print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:700]) if (detail and not cond) else "")

def ouvrir_details(q):
    # ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-1) : la fenêtre s'ouvre depuis le vrai « Trouver un objet » (ExplorateurCompact) : Où = Inventaire, Quoi = Armures, texte tapé dans le champ, clic sur le résultat.
    q.locator('[data-groupe-compact=ou] [data-sous-menu=inventaire]').click()
    q.locator('[data-groupe-compact=quoi] [data-sous-menu=armures]').click()
    q.locator("[data-explorateur-compact] input[type=text]").fill("Casque chatoyant")
    q.wait_for_selector("[data-compact-ligne]")
    q.locator("[data-compact-ligne]").filter(has_text="Casque chatoyant").first.locator("button").first.click()
    q.wait_for_selector("[data-fenetre-details]")
    q.wait_for_timeout(150)

def mesure_hit(q, dialogue, titre):
    return q.evaluate("""([selecteurDialogue, selecteurTitre]) => {
      const d = document.querySelector(selecteurDialogue);
      const t = document.querySelector(selecteurTitre);
      if (!d || !t) return { absent: true };
      const r = t.getBoundingClientRect();
      const dr = d.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      const el = document.elementFromPoint(x, y);
      const couche = d.parentElement;
      return {
        x, y,
        titre: { left: r.left, top: r.top, width: r.width, height: r.height },
        dialogue: { left: dr.left, top: dr.top, right: dr.right, bottom: dr.bottom },
        centreDansDialogue: x >= dr.left && x <= dr.right && y >= dr.top && y <= dr.bottom,
        dansDialogue: !!el && d.contains(el),
        dansFond: !!el && el === couche,
        dansTitre: !!el && t.contains(el),
        hit: el ? el.outerHTML.slice(0, 240) : null
      };
    }""", [dialogue, titre])

def focusables(q, dialogue):
    return q.evaluate("""(selecteur) => {
      const d = document.querySelector(selecteur);
      const elements = Array.from(d.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter(e => e.getClientRects().length > 0);
      window.__focusTest = elements;
      return elements.length;
    }""", dialogue)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    q = b.new_page(viewport={"width": 1000, "height": 800}, reduced_motion="reduce")
    erreurs = []
    q.on("pageerror", lambda e: erreurs.append(str(e)))
    q.goto("file://" + racine + "/tests/ui/_sortie/fenetre-au-dessus.html")
    q.add_style_tag(path=os.path.join(racine, "src/components/BlocRepliable.css"))
    q.wait_for_function("window.__pret===true")
    q.wait_for_function("Array.from(document.images).every(i => i.complete)")
    q.wait_for_selector("[data-explorateur-compact]")
    q.evaluate("document.querySelectorAll('details').forEach(d => d.open = true)")
    q.wait_for_timeout(250)

    ok("AU MOINS DEUX BLOCS montés comme dans l'appli", q.locator(".bloc").count() >= 2, q.locator(".bloc").count())
    ouvrir_details(q)
    ok("DÉTAILS ouvert depuis « Trouver un objet » (ExplorateurCompact)", q.locator("[data-fenetre-details] [role=dialog]").count() == 1)
    q.locator('[data-bloc-repliable="manifest"] .bloc__titre').evaluate("e => e.scrollIntoView({ block: 'center' })")
    q.wait_for_timeout(150)
    h = mesure_hit(q, "[data-fenetre-details] [role=dialog]", '[data-bloc-repliable="manifest"] .bloc__titre')
    ok("DÉTAILS : elementFromPoint au centre du titre touche la fenêtre ou son fond, jamais le titre", not h.get("absent") and (h["dansDialogue"] or h["dansFond"]) and not h["dansTitre"] and h["centreDansDialogue"], h)
    capture = os.environ.get("C1_9_CAPTURE")
    if capture:
        os.makedirs(os.path.dirname(os.path.abspath(capture)), exist_ok=True)
        q.screenshot(path=capture, animations="disabled")
        print("CAPTURE", capture)

    q.locator("[data-fenetre-details] [data-meta-fenetre]").click()
    q.wait_for_timeout(100)
    ok("DÉTAILS : un clic dans la fenêtre la laisse ouverte", q.locator("[data-fenetre-details]").count() == 1)
    dialogue_details = "[data-fenetre-details] [role=dialog]"
    ok("DÉTAILS : des focusables sont présents pour le contrôle Tab", focusables(q, dialogue_details) >= 2)
    q.evaluate("window.__focusTest[window.__focusTest.length - 1].focus()")
    q.keyboard.press("Tab")
    ok("DÉTAILS : Tab depuis le dernier focusable reste piégé dans la fenêtre", q.evaluate("(() => { const d = document.querySelector('[data-fenetre-details] [role=dialog]'); return !!d && d.contains(document.activeElement) && document.activeElement === window.__focusTest[0]; })()"))

    q.locator('[data-fenetre-details] [data-plug="9501"]').hover()
    q.wait_for_timeout(600)
    ok("INFOBULLE ouverte dans Détails avant Échap", q.locator("[data-infobulle-perk]").count() == 1)
    q.keyboard.press("Escape")
    q.wait_for_timeout(150)
    ok("ÉCHAP ferme d'abord l'infobulle et laisse Détails ouverte", q.locator("[data-infobulle-perk]").count() == 0 and q.locator("[data-fenetre-details]").count() == 1)
    q.keyboard.press("Escape")
    q.wait_for_timeout(150)
    ok("ÉCHAP suivant ferme Détails", q.locator("[data-fenetre-details]").count() == 0)

    ouvrir_details(q)
    q.mouse.click(5, 5)
    q.wait_for_timeout(150)
    ok("DÉTAILS : un clic sur le fond ferme la fenêtre", q.locator("[data-fenetre-details]").count() == 0)

    q.locator("[data-ouvrir-modale]").click()
    q.wait_for_selector('[role="dialog"][aria-label="Modale depuis un bloc"]')
    ok("MODALE ouverte depuis un bloc", q.locator('[role="dialog"][aria-label="Modale depuis un bloc"]').count() == 1)
    q.locator('[data-bloc-repliable="trouver-objet"] .bloc__titre').evaluate("e => e.scrollIntoView({ block: 'center' })")
    q.wait_for_timeout(150)
    hm = mesure_hit(q, '[role="dialog"][aria-label="Modale depuis un bloc"]', '[data-bloc-repliable="trouver-objet"] .bloc__titre')
    ok("MODALE : elementFromPoint au centre du titre touche la fenêtre ou son fond, jamais le titre", not hm.get("absent") and (hm["dansDialogue"] or hm["dansFond"]) and not hm["dansTitre"], hm)
    q.locator("[data-dans-modale]").click()
    q.wait_for_timeout(100)
    ok("MODALE : un clic dans la fenêtre la laisse ouverte", q.locator('[role="dialog"][aria-label="Modale depuis un bloc"]').count() == 1)
    dialogue_modale = '[role="dialog"][aria-label="Modale depuis un bloc"]'
    ok("MODALE : des focusables sont présents pour le contrôle Tab", focusables(q, dialogue_modale) >= 2)
    q.evaluate("window.__focusTest[window.__focusTest.length - 1].focus()")
    q.keyboard.press("Tab")
    ok("MODALE : Tab depuis le dernier focusable reste piégé dans la fenêtre", q.evaluate("(() => { const d = document.querySelector('[role=dialog][aria-label=\"Modale depuis un bloc\"]'); return !!d && d.contains(document.activeElement) && document.activeElement === window.__focusTest[0]; })()"))
    q.mouse.click(5, 5)
    q.wait_for_timeout(150)
    ok("MODALE avec fermerSurFond : un clic sur le fond ferme la fenêtre", q.locator('[role="dialog"][aria-label="Modale depuis un bloc"]').count() == 0)
    q.locator("[data-ouvrir-modale]").click()
    q.wait_for_selector('[role="dialog"][aria-label="Modale depuis un bloc"]')
    q.keyboard.press("Escape")
    q.wait_for_timeout(150)
    ok("MODALE : Échap ferme la fenêtre", q.locator('[role="dialog"][aria-label="Modale depuis un bloc"]').count() == 0)

    q.locator("[data-ouvrir-rappel]").click()
    q.wait_for_selector("text=À configurer à la main en jeu")
    ok("RAPPEL DOCTRINE ouvert depuis Mon Build", q.locator("text=À configurer à la main en jeu").count() == 1)
    q.evaluate("""() => {
      const strong = Array.from(document.querySelectorAll('strong')).find(e => e.textContent === 'À configurer à la main en jeu');
      strong.parentElement.parentElement.id = 'rappel-test-couche';
    }""")
    q.locator('[data-bloc-repliable="manifest"] .bloc__titre').evaluate("e => e.scrollIntoView({ block: 'center' })")
    q.wait_for_timeout(150)
    hr = mesure_hit(q, "#rappel-test-couche", '[data-bloc-repliable="manifest"] .bloc__titre')
    ok("RAPPEL DOCTRINE : elementFromPoint au centre du titre touche la couche, jamais le titre", not hr.get("absent") and hr["dansDialogue"] and not hr["dansTitre"], hr)
    q.locator("button").filter(has_text="C'est équipé").click()
    q.wait_for_timeout(150)
    ok("RAPPEL DOCTRINE : le bouton C'est équipé ferme la couche", q.locator("text=À configurer à la main en jeu").count() == 0)
    ok("aucune erreur JavaScript", len(erreurs) == 0, erreurs[:3])
    b.close()

print(f"\n{sum(res)}/{len(res)} contrôles réussis")
sys.exit(0 if all(res) else 1)
