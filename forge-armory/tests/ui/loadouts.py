# FR : ⚠️ AJOUT (16/12/2026, lot B, B11-loadouts) - contrôles d'interface de l'onglet « Load-outs » (zone loadouts) :
# deux loadouts ensemencés dans le stockage local, page `parcours` (qui charge déjà charte.css), onglet Load-outs à 1 150 px :
# « ✕ Réinitialiser » de la barre de recherche et du message « Aucun loadout » en BoutonEquerre compacte (fa-eq--compacte),
# « 🔧 Réparer automatiquement » (pièce introuvable) en compacte, « ⬇ Exporter tout » (fa-eq) et le <label> « ⬆ Importer »
# (fa-eq fa-eq--compacte) au même top ±2 px, et « ◀ »/« ▶ » (data-reculer/data-avancer) restés des <button> natifs SANS fa-eq (règle 3).
# Aucun appel réseau réel (faux Bungie). Depuis la racine : python3 tests/ui/loadouts.py   (le test construit lui-même la page `parcours`)
# EN: UI checks of the Load-outs tab (loadouts zone): seeded loadouts, compact bracket buttons aligned, ◀ ▶ stay native (rule 3).
import glob, os, subprocess, sys, traceback
from playwright.sync_api import sync_playwright
racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "parcours"], capture_output=True).returncode != 0: print("❌ construction impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/ms-playwright/chromium-*/chrome-linux64/chrome")))), None)
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:500]) if (detail and not cond) else "")

SOUCRICE = (
    'const build = (id, nom) => ({ id, nom, contexte: "neutre", subclass: { classe: "titan", element: "solaire", subclassItemHash: 0, superHash: 0, aspectHashes: [0,0], fragmentHashes: [0,0,0], meleeHash: 0, grenadeHash: 0, classeHash: 0, sautHash: 0 }, artifact: { perkCles: [] }, armes: [], armure: [] });'
    'const manquante = { itemHash: 999999, itemInstanceId: "manquante1", nom: "Relique introuvable", slot: "cinetique", stats: {}, perkHashes: [], isExotic: false };'
    'const loadouts = ['
    '  { id: "l1", nom: "Build Raid Solaire", description: "Pour le raid", classeFigee: "titan", elementFige: "solaire", iconeChoisie: "🔥", auteur: "Test#1234", stockeEnJeu: true, enregistreLe: "2026-12-10T10:00:00.000Z", build: build("b1", "Build Raid Solaire") },'
    '  { id: "l2", nom: "Build PvP", classeFigee: "titan", elementFige: "solaire", enregistreLe: "2026-12-11T10:00:00.000Z", build: { ...build("b2", "Build PvP"), armes: [manquante] } },'
    '];'
    'localStorage.setItem("d2-build-analyzer.loadouts.v1", JSON.stringify(loadouts));'
)

try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=chrome, args=["--no-sandbox", "--disable-dev-shm-usage"]) if chrome else p.chromium.launch()
        ctx = b.new_context(viewport={"width": 1150, "height": 1000})
        q = ctx.new_page()
        erreurs = []
        q.on("pageerror", lambda e: (erreurs.append(str(e)), print("PAGEERROR:", str(e)[:300])))
        q.add_init_script(SOUCRICE)
        q.goto("file://" + racine + "/tests/ui/_sortie/parcours.html?parcours=enregistrer")
        q.wait_for_function("window.__pret===true"); q.wait_for_timeout(600)
        q.click('[data-vue="loadouts"]')
        q.wait_for_selector("[data-carte-loadout]", timeout=10000)
        q.wait_for_timeout(500)
        ok("onglet Load-outs : 2 cartes de load-out affichées", q.locator("[data-carte-loadout]").count() == 2, q.locator("[data-carte-loadout]").count())

        # --- « ✕ Réinitialiser » de la barre de recherche (filtre actif) : BoutonEquerre compacte ---
        q.fill('input[type="search"][aria-label="Rechercher dans les loadouts"]', "zzz")
        q.wait_for_timeout(400)
        btn_reinit = q.locator('[data-recherche-loadouts] button:has-text("✕ Réinitialiser")')
        ok("barre de recherche : « ✕ Réinitialiser » (filtre actif) en fa-eq fa-eq--compacte", btn_reinit.count() == 1 and "fa-eq" in (btn_reinit.first.get_attribute("class") or "") and "fa-eq--compacte" in (btn_reinit.first.get_attribute("class") or ""), btn_reinit.first.get_attribute("class") if btn_reinit.count() else "absent")
        # --- message « Aucun loadout ne correspond » + son « ✕ Réinitialiser » compact ---
        btn_aucun = q.locator('[data-aucun-resultat] button:has-text("✕ Réinitialiser")')
        ok("message « Aucun loadout ne correspond » : son « ✕ Réinitialiser » en fa-eq--compacte", btn_aucun.count() == 1 and "fa-eq--compacte" in (btn_aucun.first.get_attribute("class") or ""), btn_aucun.first.get_attribute("class") if btn_aucun.count() else "absent")
        btn_reinit.first.click(); q.wait_for_timeout(400)
        ok("clic sur « ✕ Réinitialiser » : filtre remis à zéro, 2 cartes réaffichées", q.locator("[data-carte-loadout]").count() == 2)

        # --- « 🔧 Réparer automatiquement » (pièce introuvable) en compacte ---
        btn_reparer = q.locator('button:has-text("🔧 Réparer automatiquement")')
        ok("carte avec objet introuvable : « 🔧 Réparer automatiquement » en fa-eq--compacte", btn_reparer.count() == 1 and "fa-eq--compacte" in (btn_reparer.first.get_attribute("class") or ""), btn_reparer.first.get_attribute("class") if btn_reparer.count() else "absent")

        # --- bas de panneau : « ⬇ Exporter tout » (fa-eq) et <label> « ⬆ Importer » (fa-eq fa-eq--compacte), même top ±2 px ---
        btn_export = q.locator('button:has-text("⬇ Exporter tout")')
        lbl_import = q.locator('label:has-text("⬆ Importer")')
        cls_e = btn_export.first.get_attribute("class") or ""
        cls_l = lbl_import.first.get_attribute("class") or ""
        ok("« ⬇ Exporter tout » en fa-eq (BoutonEquerre)", btn_export.count() == 1 and "fa-eq" in cls_e, cls_e)
        ok("<label> « ⬆ Importer » en fa-eq fa-eq--compacte (input file toujours dedans)", "fa-eq" in cls_l and "fa-eq--compacte" in cls_l and lbl_import.first.locator('input[type="file"]').count() == 1, cls_l)
        top_e = btn_export.first.bounding_box()["y"]; top_l = lbl_import.first.bounding_box()["y"]
        ok("à 1 150 px, « Exporter tout » et « Importer » ont le même top ±2 px", abs(top_e - top_l) <= 2, f"top export={top_e} top importer={top_l}")

        # --- « ◀ » / « ▶ » restent des <button> natifs SANS fa-eq (règle 3) ---
        reculer = q.locator("[data-reculer]"); avancer = q.locator("[data-avancer]")
        natifs = all(
            r.evaluate("e => e.tagName") == "BUTTON" and "fa-eq" not in (r.get_attribute("class") or "")
            for r in list(reculer.all()) + list(avancer.all())
        )
        ok("« ◀ » (data-reculer) et « ▶ » (data-avancer) : <button> natifs, aucune classe fa-eq (règle 3)", reculer.count() == 2 and avancer.count() == 2 and natifs, f"reculer={reculer.count()} avancer={avancer.count()}")
        ok("aucune erreur JavaScript", len(erreurs) == 0, erreurs[:3])
        # ---------- 380 px, TIROIR (revue B11-reste, décision d'Ory 16/12) : séparateur + « Équiper en jeu » passent à la ligne ENSEMBLE ----------
        ctx2 = b.new_context(viewport={"width": 380, "height": 900})
        q2 = ctx2.new_page()
        q2.add_init_script(SOUCRICE)
        q2.goto("file://" + racine + "/tests/ui/_sortie/parcours.html?parcours=enregistrer")
        q2.wait_for_function("window.__pret===true"); q2.wait_for_timeout(600)
        q2.click('button[aria-label^="Loadouts"]')
        q2.wait_for_selector("[data-tiroir-loadouts]", timeout=10000)
        q2.wait_for_timeout(600)
        q2.evaluate("window.scrollTo(0, 0)")
        sep = q2.locator("[data-tiroir-loadouts] .fa-separateur")
        eq = q2.locator("[data-tiroir-loadouts] [data-appliquer-en-jeu]")
        ok("380 px (tiroir) : séparateur et « Équiper en jeu » présents sur les cartes", sep.count() >= 1 and eq.count() >= 1, f"sep={sep.count()} eq={eq.count()}")
        memes_tops = all(abs(a.bounding_box()["y"] - b.bounding_box()["y"]) <= 2 for a, b in zip(sep.all(), eq.all()))
        ok("380 px (tiroir, décision d'Ory 16/12) : sur chaque carte, le séparateur et « Équiper en jeu » ont le même top ±2 px (ils passent à la ligne ensemble)", sep.count() == eq.count() and memes_tops,
           [(a.bounding_box()["y"], b.bounding_box()["y"]) for a, b in zip(sep.all(), eq.all())])
        ctx2.close()
        b.close()
except Exception:
    traceback.print_exc(); res.append(False)
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
