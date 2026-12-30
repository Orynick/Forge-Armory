# FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A11, revue PR #80) - MESURE 24 px (spec §A11.3) :
# sur les écrans de contrôle à 1150 px, mesure par Playwright (vraies bounding boxes) de TOUTES les
# cibles interactives visibles ; imprime la liste de celles < 24 px en largeur OU hauteur, et prend des
# captures à 1150 px et 380 px. Lancé en CI par .github/workflows/mesure-a11.yml (temporaire).
# Depuis la racine du projet : python3 tests/ui/mesure-a11.py
import glob, os, subprocess, sys
from playwright.sync_api import sync_playwright
racine = os.getcwd()
for page in ("parcours", "resumebuild"):
    if subprocess.run(["node", "tests/ui/build.mjs", page], capture_output=True).returncode != 0:
        print(f"❌ construction de la page {page} impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/ms-playwright/chromium-*/chrome-linux/chrome")), )), None)
SORTIE = "/tmp/captures-a11"
os.makedirs(SORTIE, exist_ok=True)
URL_PARCOURS = "file://" + racine + "/tests/ui/_sortie/parcours.html"
URL_FICHE = "file://" + racine + "/tests/ui/_sortie/resumebuild.html"

MESURE = """() => {
  const sel = 'button, select, input[type=checkbox], [role=button], a[href], summary';
  const out = [];
  for (let e of document.querySelectorAll(sel)) {
    if (e.tagName === 'INPUT' && e.type === 'checkbox') { const l = e.closest('label'); if (l) e = l; }  // la zone cliquable est le label (A11 revue)
    const r = e.getBoundingClientRect();
    if (r.width > 0 && r.height > 0 && (r.width < 24 || r.height < 24)) {
      out.push({ tag: e.tagName, html: e.outerHTML.slice(0, 120), texte: (e.innerText || e.value || e.getAttribute('aria-label') || '').slice(0, 60).trim(),
                  w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10,
                  data: [...e.attributes].filter(a => a.name.startsWith('data-')).map(a => a.name + '=' + a.value).join(' ').slice(0, 60), html: e.outerHTML.slice(0, 100) });
    }
  }
  return out;
}"""

def mesurer(pg, ecran):
    petits = pg.evaluate(MESURE)
    print(f"\n=== {ecran} — cibles < 24 px : {len(petits)}")
    for p in petits:
        print(f"  <{p['tag']}> {p['w']}x{p['h']}px  {p['data']}  « {p['texte']} »  {p['html'][:90]}")
    return petits

total = 0
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1150, "height": 1000})
    # base Clarity factice (une description pour le perk 6903) — ⚠️ CHANGÉ (19/12/2026, lot C1, C1-1) : l'encart Clarity de Détails est devenu l'infobulle de perk ; ce semis IndexedDB reste inerte dans les pages de test (voir note plus bas), conservé pour le jour où une page de test chargera la base
    ctx.add_init_script("""(async () => {
      try {
        const req = indexedDB.open("d2-build-analyzer", 3);
        req.onupgradeneeded = () => { const db = req.result; if (!db.objectStoreNames.contains("clarity")) db.createObjectStore("clarity"); };
        req.onsuccess = () => { const db = req.result; const tx = db.transaction("clarity", "readwrite");
          tx.objectStore("clarity").put({ version: 999, brut: [{ hash: 6903, name: "Canon Y", type: "perk", descriptions: { en: ["Ligne Clarity de test.", "Seconde ligne."] } }] }, "descriptions");
          tx.oncomplete = () => db.close(); };
      } catch (e) {}
    })();
    try { localStorage.setItem("forge-armory.souhaits.v1", JSON.stringify({ version: 1, souhaits: [{ id: "mesure-a11", hashArme: 5010, nomArme: "Fusil \u00e0 paliers", categorie: "cinetique", perksVis\u00e9es: { 0: 6903 }, ajouteLe: "2026-12-12T00:00:00Z" }] })); } catch (e) {}
    """)
    pg = ctx.new_page()
    pg.goto(URL_PARCOURS + "?parcours=arme"); pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(600)
    pg.click('[data-sous-menu="inventaire"]'); pg.click('[data-sous-menu="armes"]')
    pg.wait_for_selector("[data-arme-possedee]", timeout=8000); pg.wait_for_timeout(400)
    total += len(mesurer(pg, "Forge › Inventaire › Armes (1150px)"))
    pg.screenshot(path=f"{SORTIE}/apres-forge-inventaire-armes-1150.png", full_page=False)
    pg.set_viewport_size({"width": 380, "height": 1000}); pg.wait_for_timeout(300)
    pg.screenshot(path=f"{SORTIE}/apres-forge-inventaire-armes-380.png", full_page=False)
    pg.set_viewport_size({"width": 1150, "height": 1000})
    # Détails d'une arme possédée
    pg.locator('[data-arme-possedee="w1"]').first.click(); pg.wait_for_selector("[role=dialog]", timeout=8000); pg.wait_for_timeout(400)
    # ⚠️ CHANGÉ (19/12/2026, lot C1, C1-1) : l'encart Clarity de Détails est devenu l'INFOBULLE DE PERK (spec §2.3) — on ouvre la bulle d'une puce (survol, 300 ms) pour mesurer ses cibles aussi, puis on referme avant de continuer.
    # Note : le semis IndexedDB ci-dessus n'alimente PAS la base en mémoire dans les pages de test (demarrerClarity n'y est jamais appelé et idb y est factice) — le bloc Clarity de la bulle est couvert par tests/ui/infobulle-perk.py (fausse base servie par fetch factice).
    try:
        pg.locator("[role=dialog] [data-perk]").first.hover(); pg.wait_for_timeout(500)
        total += len(mesurer(pg, "Forge › Détails, infobulle de perk ouverte (1150px)"))
        pg.screenshot(path=f"{SORTIE}/apres-forge-details-infobulle-1150.png", full_page=False)
        pg.mouse.move(5, 5); pg.wait_for_timeout(300)   # la bulle se ferme (150 ms après avoir quitté la puce)
    except Exception as e:
        print(f"  (infobulle non ouverte: {str(e)[:60]})")
    total += len(mesurer(pg, "Forge › Détails (1150px)"))
    try:  # ajoute l'arme aux Souhaits pour couvrir l'éditeur de perks visées ensuite
        pg.locator("[data-ajouter-souhait]").first.click(timeout=5000); pg.wait_for_timeout(500)
    except Exception as e:
        print(f"  (ajout au souhait non cliqué: {str(e)[:60]})")
    pg.screenshot(path=f"{SORTIE}/apres-forge-details-1150.png", full_page=False)
    pg.set_viewport_size({"width": 380, "height": 1000}); pg.wait_for_timeout(300)
    pg.screenshot(path=f"{SORTIE}/apres-forge-details-380.png", full_page=False)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
    pg.close()
    # Dashboard : pages fraîches par groupe pour isoler les états
    pg = ctx.new_page()
    pg.goto(URL_PARCOURS); pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(800)
    total += len(mesurer(pg, "Dashboard › Analyseur (1150px)"))
    pg.screenshot(path=f"{SORTIE}/apres-dashboard-analyseur-1150.png")
    pg.set_viewport_size({"width": 380, "height": 1000}); pg.wait_for_timeout(300)
    pg.screenshot(path=f"{SORTIE}/apres-dashboard-analyseur-380.png")
    pg.set_viewport_size({"width": 1150, "height": 1000})
    try:  # enregistre UN load-out depuis Mon Build pour couvrir la liste des load-outs
        pg.locator('[data-enregistrer-build]').first.click(timeout=5000); pg.wait_for_timeout(300)
        pg.locator("#loadout-nom").fill("Mesure A11"); pg.keyboard.press("Enter"); pg.wait_for_timeout(700)
    except Exception as e:
        print(f"  (load-out non enregistré: {str(e)[:60]})")
    pg.close()
    for nom, sel in (("Load-outs", '[data-vue="loadouts"]'), ("Bibliothèque (Legendarium)", '[data-vue="bibliotheque"]')):
        pg = ctx.new_page()
        pg.goto(URL_PARCOURS); pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(800)
        try:
            pg.click(sel, timeout=6000); pg.wait_for_timeout(700)
            total += len(mesurer(pg, f"Dashboard › {nom} (1150px)"))
            pg.screenshot(path=f"{SORTIE}/apres-dashboard-" + "".join(c for c in sel.split('=')[1].strip(chr(34)).rstrip(chr(34)) if c.isalnum() or c == "-") + "-1150.png")
            if "bibliotheque" in sel:
                try:
                    pg.locator("[data-livre]").first.click(timeout=6000); pg.wait_for_timeout(400)
                    pg.locator("[data-page]").first.click(timeout=6000); pg.wait_for_timeout(600)
                    total += len(mesurer(pg, "Legendarium › page de lecture (1150px)"))
                    pg.screenshot(path=f"{SORTIE}/apres-legendarium-page-1150.png")
                    pg.set_viewport_size({"width": 380, "height": 1000}); pg.wait_for_timeout(300)
                    pg.screenshot(path=f"{SORTIE}/apres-legendarium-page-380.png")
                except Exception as e:
                    print(f"  (page de lecture non atteinte, capture de l'atterrissage: {str(e)[:60]})")
                    pg.screenshot(path=f"{SORTIE}/apres-legendarium-page-1150.png")
        except Exception as e:
            print(f"  (vue {nom} non atteinte: {str(e)[:80]})")
        pg.close()
    # Souhaits : page fraîche, forge > souhaits, éditeur de perks visées ouvert
    pg = ctx.new_page()
    pg.goto(URL_PARCOURS + "?parcours=arme"); pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(600)
    try:
        pg.click('[data-sous-menu="souhaits"]', timeout=6000); pg.wait_for_timeout(1200)
        print(f"  (debug Souhaits: cartes={pg.locator('[data-carte-souhait]').count()}, editer={pg.locator('[data-editer-souhait]').count()}, texte={pg.locator('[data-vue-souhaits]').inner_text()[:80] if pg.locator('[data-vue-souhaits]').count() else 'n/a'})")
        pg.locator('[data-editer-souhait]').first.click(timeout=6000); pg.wait_for_timeout(500)
        # FR : ⚠️ CHANGÉ (24/12/2026, ergonomie lot C2, C2-2) - ouvrir le MenuChoix puis choisir une puce pour la même mesure A11. / EN: ⚠️ CHANGED - open MenuChoix then choose a chip for the same A11 measurement.
        pg.locator('[data-editeur-perks] [data-menu-choix]').first.wait_for(timeout=6000)
        pg.locator('[data-editeur-perks] [data-menu-choix] > button').first.click()
        pg.locator('[data-editeur-perks] [data-menu-choix] [data-option]').nth(1).click(); pg.wait_for_timeout(400)
        total += len(mesurer(pg, "Forge › Souhaits, perks visées ouvertes (1150px)"))
        pg.screenshot(path=f"{SORTIE}/apres-forge-souhaits-1150.png")
        pg.set_viewport_size({"width": 380, "height": 1000}); pg.wait_for_timeout(300)
        pg.screenshot(path=f"{SORTIE}/apres-forge-souhaits-380.png")
    except Exception as e:
        print(f"  (Souhaits non atteint: {str(e)[:100]})")
    pg.close()
    # Fiche (Mon Build)
    pg = ctx.new_page()
    pg.set_viewport_size({"width": 1150, "height": 1000})
    pg.goto(URL_FICHE); pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(600)
    total += len(mesurer(pg, "Fiche Mon Build (1150px)"))
    pg.screenshot(path=f"{SORTIE}/apres-fiche-1150.png")
    pg.set_viewport_size({"width": 380, "height": 1000}); pg.wait_for_timeout(300)
    pg.screenshot(path=f"{SORTIE}/apres-fiche-380.png")
    b.close()
print(f"\n=== TOTAL cibles < 24 px sur les écrans de contrôle (1150 px) : {total}")
sys.exit(0)
