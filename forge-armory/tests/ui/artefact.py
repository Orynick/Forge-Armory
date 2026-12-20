# FR : ⚠️ AJOUT (18/12/2026, lot B, finitions, décision d'Ory) - TEST D'INTERFACE du sélecteur d'artefact (vrai composant SelecteurArtefact + vraie charte, page `artefact`, 7 perks placés) : dans la grille des EMPLACEMENTS ÉQUIPÉS, chaque <img> est AU-DESSUS du nom (bas de l'image <= haut du texte) et CENTRÉE (±2 px), à 20x20 px ; les 3 grilles de Tier ont leur texte centré et la même icône au-dessus. 7 colonnes conservées. Aucun appel réseau réel. Depuis la racine : node tests/ui/build.mjs artefact && python3 tests/ui/artefact.py
# EN: ⚠️ ADDED (18/12/2026, lot B, finitions) - artifact selector UI test: in the EQUIPPED SLOTS grid, each <img> is ABOVE the name (img bottom <= text top) and CENTERED (±2 px), 20x20 px; the 3 tier grids have centered text and the same icon above. 7 columns kept. No real network call.
# ⚠️ CHANGÉ (20/12/2026, lot C1, C1-3b) : cellules lues via `data-emplacement` / `data-perk-grille` (posés par SelecteurArtefact) au lieu des enfants directs des grilles — les emplacements remplis et les perks non bloqués sont enveloppés dans InfobullePerk (spec §2.2 endroits 10 et 11), l'enveloppe étant désormais l'enfant direct de la grille. / EN: ⚠️ CHANGED - cells read via `data-emplacement` / `data-perk-grille` instead of direct grid children — filled slots and non-blocked perks are wrapped in InfobullePerk (spec §2.2 places 10 and 11).
import glob, os, subprocess, sys, traceback
from playwright.sync_api import sync_playwright
racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "artefact"], capture_output=True).returncode != 0: print("❌ construction impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/ms-playwright/chromium-*/chrome-linux64/chrome")))), None)
PAGE = "file://" + racine + "/tests/ui/_sortie/artefact.html"
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:500]) if (detail and not cond) else "")
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=chrome, args=["--no-sandbox", "--disable-dev-shm-usage"]) if chrome else p.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        q = b.new_context(viewport={"width": 900, "height": 1000}).new_page()
        err = []
        q.on("pageerror", lambda e: (err.append(str(e)), print("PAGEERROR:", str(e)[:200])))
        q.goto(PAGE); q.wait_for_function("window.__pret===true"); q.wait_for_timeout(400)
        r = q.evaluate("""() => {
          const grilles = [...document.querySelectorAll('div')].filter(d => (d.style.gridTemplateColumns||'').startsWith('repeat(7'));
          // la grille des emplacements équipés est la 1re grille à 7 colonnes du DOM (avant les 3 grilles de Tier) / EN: equipped-slots grid = first 7-col grid in the DOM
          const grilleSlots = grilles[0];
          if (!grilleSlots) return { erreur: 'grille des emplacements introuvable', nbGrilles: grilles.length };
          const texteTopDe = (c) => {
            let top = null;
            for (const n of c.childNodes) {
              if (n.nodeType === 3 && n.textContent.trim() && n.textContent.trim() !== 'vide') {
                const rg = document.createRange(); rg.selectNodeContents(n);
                const bb = rg.getBoundingClientRect();
                if (bb.height > 0 && (top === null || bb.top < top)) top = bb.top;
              }
            }
            return top;
          };
          const cellules = [...grilleSlots.querySelectorAll('[data-emplacement]')].map(c => {   // ⚠️ CHANGÉ (20/12/2026, lot C1, C1-3b) : les cellules sont lues via data-emplacement (avant : enfants directs de la grille) — les emplacements remplis sont enveloppés dans InfobullePerk (endroit 10 de la spec C1), l'enveloppe est désormais l'enfant direct de la grille
            const img = c.querySelector('img');
            if (!img) return { img: false, name: (c.textContent||'').trim().slice(0, 30) };
            const ri = img.getBoundingClientRect(), rc = c.getBoundingClientRect();
            const cs = getComputedStyle(img);
            const tt = texteTopDe(c);
            return { img: true, auDessus: tt !== null && ri.bottom <= tt + 0.5,
              centre: Math.abs((ri.left - rc.left) - (rc.right - ri.right)) <= 2,
              taille: ri.width === 20 && ri.height === 20, display: cs.display, name: (c.textContent||'').trim().slice(0, 30) };
          });
          const nbCols = getComputedStyle(grilleSlots).gridTemplateColumns.split(' ').length;
          const tiers = grilles.filter(g => g !== grilleSlots).map(g => [...g.querySelectorAll('[data-perk-grille]')].map(c => {   // ⚠️ CHANGÉ (20/12/2026, lot C1, C1-3b) : via data-perk-grille (avant : enfants directs) — les perks non bloqués sont enveloppés dans InfobullePerk (endroit 11)
            const img = c.querySelector('img');
            const ri = img ? img.getBoundingClientRect() : null;
            const rc = c.getBoundingClientRect();
            const tt = texteTopDe(c);
            return { centre: getComputedStyle(c).textAlign === 'center',
              imgAuDessus: !ri || (tt !== null && ri.bottom <= tt + 0.5),
              imgCentre: !ri || Math.abs((ri.left - rc.left) - (rc.right - ri.right)) <= 2 };
          }));
          return { nbGrilles: grilles.length, nbCols, cellules, tiers };
        }""")
        ok("grille des emplacements équipés trouvée, 7 colonnes, 4 grilles au total (équipés + T3/T2/T1)", r.get("nbCols") == 7 and r.get("nbGrilles") == 4, {k: r.get(k) for k in ("erreur", "nbGrilles", "nbCols")})
        cellules = r.get("cellules", [])
        avec_img = [c for c in cellules if c.get("img")]
        ok("7 emplacements remplis, chacun avec une <img>", len(cellules) == 7 and len(avec_img) == 7, [c.get("name") for c in cellules])
        ok("chaque <img> des emplacements est AU-DESSUS du nom (bas image <= haut texte)", all(c["auDessus"] for c in avec_img), avec_img)
        ok("chaque <img> des emplacements est CENTRÉE (±2 px), 20x20 px, display block", all(c["centre"] and c["taille"] and c["display"] == "block" for c in avec_img), avec_img)
        ok("les 3 grilles de Tier : texte centré, icône au-dessus et centrée quand présente", all(all(c["centre"] and c["imgAuDessus"] and c["imgCentre"] for c in g) for g in r.get("tiers", [])), r.get("tiers"))
        ok("aucune erreur JavaScript", not err, err[:3])
        b.close()
except Exception:
    traceback.print_exc(); res.append(False)
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
