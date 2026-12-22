# FR : ⚠️ AJOUT (16/12/2026, lot B, B11-loadouts) - contrôles d'interface de l'onglet « Load-outs » (zone loadouts) :
# deux loadouts ensemencés dans le stockage local, page `parcours` (qui charge déjà charte.css), onglet Load-outs à 1 150 px :
# « ✕ Réinitialiser » de la barre de recherche et du message « Aucun loadout » en BoutonEquerre compacte (fa-eq--compacte),
# « 🔧 Réparer automatiquement » (pièce introuvable) en compacte, « ⬇ Exporter tout » (fa-eq) et le <label> « ⬆ Importer »
# (fa-eq fa-eq--compacte) au même top ±2 px, et « ◀ »/« ▶ » (data-reculer/data-avancer) restés des <button> natifs SANS fa-eq (règle 3).
# ⚠️ AJOUT (17/12/2026, revue PR #106, décision d'Ory 17/12) : cartes de load-out — plus de .fa-separateur, « Équiper en jeu » EN PREMIER
# (ordre : Équiper en jeu, Charger, Voir, Modifier, Exporter, Supprimer), les 6 actions sur UNE ligne dans le tiroir à 380 px ET 360 px
# et dans l'onglet, aucun bouton hors de la carte, chaque libellé sur une ligne. Remplace les contrôles B1.2/16-12 (séparateur + même top).
# Aucun appel réseau réel (faux Bungie). Depuis la racine : python3 tests/ui/loadouts.py   (le test construit lui-même la page `parcours`)
# EN: UI checks of the Load-outs tab (loadouts zone): seeded loadouts, compact bracket buttons aligned, ◀ ▶ stay native (rule 3).
import glob, os, subprocess, sys, traceback
from playwright.sync_api import sync_playwright
racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "parcours"], capture_output=True).returncode != 0: print("❌ construction impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/ms-playwright/chromium-*/chrome-linux64/chrome")))), None)
res = []
SORTIE = "/tmp/captures-c1-4"
os.makedirs(SORTIE, exist_ok=True)
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:500]) if (detail and not cond) else "")

SOUCRICE = (
    'const build = (id, nom) => ({ id, nom, contexte: "neutre", subclass: { classe: "titan", element: "solaire", subclassItemHash: 0, superHash: 0, aspectHashes: [0,0], fragmentHashes: [0,0,0], meleeHash: 0, grenadeHash: 0, classeHash: 0, sautHash: 0 }, artifact: { perkCles: [] }, armes: [], armure: [] });'
    'const manquante = { itemHash: 999999, itemInstanceId: "manquante1", nom: "Relique introuvable", slot: "cinetique", stats: {}, perkHashes: [], isExotic: false };'
    'const manquanteCasque = { itemHash: 999998, itemInstanceId: "manquante2", nom: "Casque de l\'aube", slot: "casque", stats: {}, perkHashes: [], isExotic: false };'
    'const loadouts = ['
    '  { id: "l1", nom: "Build Raid Solaire", description: "Pour le raid", classeFigee: "titan", elementFige: "solaire", iconeChoisie: "🔥", auteur: "Test#1234", stockeEnJeu: true, enregistreLe: "2026-12-10T10:00:00.000Z", build: build("b1", "Build Raid Solaire") },'
    '  { id: "l2", nom: "Build PvP", classeFigee: "titan", elementFige: "solaire", enregistreLe: "2026-12-11T10:00:00.000Z", build: { ...build("b2", "Build PvP"), armes: [manquante], armure: [manquanteCasque] } },'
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
        avertissement = q.locator('[data-carte-loadout="l2"] div').filter(has_text="⚠️ 2 objet(s) introuvable(s) sur le compte").first
        texte_introuvables = avertissement.inner_text()
        ok("CRITÈRE 14 : la liste visible donne « nom (emplacement) » avec les libellés UI validés et des virgules, sans title", "Relique introuvable (Arme cinétique), Casque de l'aube (Casque)" in texte_introuvables and avertissement.get_attribute("title") is None, texte_introuvables)
        q.locator('[data-carte-loadout="l2"]').screenshot(path=f"{SORTIE}/capture-c1-4-loadout-introuvable.png")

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
        # ---------- CARTES DE LOAD-OUT : décision d'Ory 17/12, 2ᵉ passage (revue PR #106) — GRILLE 3 + 3, plus de séparateur ----------
        # (a) aucune .fa-separateur dans les cartes ; (b) ordre de lecture (tri top puis x) : ligne 1 = Équiper en jeu, Charger, Voir ; ligne 2 = Modifier, Exporter, Supprimer ;
        # (c) colonnes : centres horizontaux ±1 px (Équiper/Modifier, Charger/Exporter, Voir/Supprimer) ; (d) lignes : tops des boutons ET des icônes ±1 px ;
        # (e) libellé sur une ligne (hauteur ≤ 1,3 × line-height) ; (f) pas de débordement (scrollWidth ≤ clientWidth carte et grille).
        # Contrôlés dans l'onglet 1 150 px ET le tiroir 380/360 px ; (g) sans connexion à 380 px : 5 boutons, ligne 1 = Charger, Voir, Modifier, ligne 2 = Exporter, Supprimer (colonnes 1-2).
        SEL = ['[data-appliquer-en-jeu]', 'button[aria-label="Charger"]', 'button[aria-label="Voir"]', 'button[aria-label="Modifier..."]', 'button[aria-label="Exporter..."]', 'button[aria-label="Supprimer"]']
        def rapport(pg, scope):
            return pg.evaluate("""([scope, sel]) => {
              const ancres = [...document.querySelectorAll(scope + ' [data-appliquer-en-jeu], ' + scope + ' button[aria-label="Charger"]')];
              const rows = [...new Set(ancres.map(b => b.parentElement))];
              const parCarte = rows.map((row) => {
                const carte = row.parentElement;
                const btns = [...row.children].map((b) => {
                  const r = b.getBoundingClientRect();
                  const img = b.querySelector('img'); const ir = img ? img.getBoundingClientRect() : null;
                  const lib = b.querySelector('span'); const lr = lib ? lib.getBoundingClientRect() : null;
                  return { cle: b.getAttribute('aria-label') || 'Équiper en jeu', x: +r.x.toFixed(2), cx: +(r.x + r.width / 2).toFixed(2), top: +r.top.toFixed(2),
                           icx: ir ? +(ir.x + ir.width / 2).toFixed(2) : null, itop: ir ? +ir.top.toFixed(2) : null,
                           libH: lr ? +lr.height.toFixed(2) : null, libBottom: lr ? +lr.bottom.toFixed(2) : null, lh: lib ? parseFloat(getComputedStyle(lib).lineHeight) : null };
                });
                return { btns, scrollOk: carte.scrollWidth <= carte.clientWidth && row.scrollWidth <= row.clientWidth };
              });
              return { nbSep: document.querySelectorAll(scope + ' .fa-separateur').length, parCarte };
            }""", [scope, SEL])
        def ligne(btns, cle):
            return [b for b in btns if b["cle"] == cle]
        def controles_carte(pg, scope, tag, connecte=True):
            r = rapport(pg, scope)
            ok(f"{tag} : (a) aucune .fa-separateur dans les cartes de load-out (décision d'Ory 17/12)", r["nbSep"] == 0, r["nbSep"])
            for i, c in enumerate(r["parCarte"]):
                btns = sorted(c["btns"], key=lambda b: (b["top"], b["x"]))
                ordre_lu = [b["cle"] for b in btns]
                attendu = (["Équiper en jeu", "Charger", "Voir", "Modifier...", "Exporter...", "Supprimer"] if connecte
                           else ["Charger", "Voir", "Modifier...", "Exporter...", "Supprimer"])
                ok(f"{tag} carte {i} : (b) ordre de lecture 3+3 = {attendu} (tri top puis x)", ordre_lu == attendu, ordre_lu)
                lignes = [btns[0:3], btns[3:6]] if connecte else [btns[0:3], btns[3:5]]
                for li, ligne_btns in enumerate(lignes):
                    tops = [b["top"] for b in ligne_btns]; itops = [b["itop"] for b in ligne_btns if b["itop"] is not None]
                    ok(f"{tag} carte {i} : (d) ligne {li+1} — tops des boutons ±1 px", max(tops) - min(tops) <= 1, tops)
                    ok(f"{tag} carte {i} : (d) ligne {li+1} — tops des icônes ±1 px", max(itops) - min(itops) <= 1, itops)
                    bottoms = [b["libBottom"] for b in ligne_btns if b["libBottom"] is not None]
                    ok(f"{tag} carte {i} : (d) ligne {li+1} — lignes de base des libellés (bottom) ±1 px", max(bottoms) - min(bottoms) <= 1, bottoms)
                if connecte:
                    paires = [("Équiper en jeu", "Modifier..."), ("Charger", "Exporter..."), ("Voir", "Supprimer")]
                else:
                    paires = [("Charger", "Exporter..."), ("Voir", "Supprimer")]
                for haut, bas in paires:
                    ch, cb = ligne(c["btns"], haut)[0], ligne(c["btns"], bas)[0]
                    ok(f"{tag} carte {i} : (c) colonne « {haut} » / « {bas} » — centres horizontaux ±1 px", abs(ch["cx"] - cb["cx"]) <= 1 and abs(ch["icx"] - cb["icx"]) <= 1, (ch["cx"], cb["cx"], ch["icx"], cb["icx"]))
                ok(f"{tag} carte {i} : (e) chaque libellé tient sur une ligne (hauteur ≤ 1,3 × line-height)", all(b["libH"] is not None and b["libH"] <= 1.3 * b["lh"] for b in c["btns"]), [(b["cle"], b["libH"], b["lh"]) for b in c["btns"]])
                ok(f"{tag} carte {i} : (f) pas de débordement (scrollWidth ≤ clientWidth sur carte et grille)", c["scrollOk"], c["scrollOk"])
        controles_carte(q, "[data-liste-loadouts]", "onglet 1150 px", connecte=True)
        for W in (380, 360):
            ctx2 = b.new_context(viewport={"width": W, "height": 900})
            q2 = ctx2.new_page()
            q2.add_init_script(SOUCRICE)
            q2.goto("file://" + racine + "/tests/ui/_sortie/parcours.html?parcours=enregistrer")
            q2.wait_for_function("window.__pret===true"); q2.wait_for_timeout(600)
            q2.click('button[aria-label^="Loadouts"]')
            q2.wait_for_selector("[data-tiroir-loadouts] [data-appliquer-en-jeu]", timeout=10000)
            q2.wait_for_timeout(600)
            q2.evaluate("window.scrollTo(0, 0)")
            controles_carte(q2, "[data-tiroir-loadouts]", f"tiroir {W} px", connecte=True)
            ctx2.close()
        # (g) sans connexion à 380 px
        ctx3 = b.new_context(viewport={"width": 380, "height": 900})
        q3 = ctx3.new_page()
        q3.add_init_script(SOUCRICE)
        q3.goto("file://" + racine + "/tests/ui/_sortie/parcours.html?parcours=connexion&deconnecte=1")
        q3.wait_for_function("window.__pret===true"); q3.wait_for_timeout(600)
        q3.click('button[aria-label^="Loadouts"]')
        q3.wait_for_selector("[data-tiroir-loadouts] button[aria-label=\"Charger\"]", timeout=10000)
        q3.wait_for_timeout(600)
        q3.evaluate("window.scrollTo(0, 0)")
        ok("tiroir 380 px sans connexion : aucun bouton « Équiper en jeu »", q3.locator("[data-tiroir-loadouts] [data-appliquer-en-jeu]").count() == 0)
        controles_carte(q3, "[data-tiroir-loadouts]", "tiroir 380 px SANS connexion", connecte=False)
        ctx3.close()
        b.close()
except Exception:
    traceback.print_exc(); res.append(False)
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
