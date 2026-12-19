# FR : ⚠️ AJOUT (18/12/2026, lot B, finitions b3, recette) - TEST D'INTERFACE de la LARGEUR des lignes de Mon Build (page `panneau-resultat` = appli complète, panneau Résultat à droite) : à 1 050 px ET 1 400 px, pour chaque ligne d'arme/armure, aucune icône de la rangée de perks ne recoupe la colonne des boutons « Détails »/« Équiper » (right de l'icône <= left de la colonne) ; « Détails » et « Équiper » gardent la même largeur entre elles. Contexte : à 1 387 px, la rangée d'icônes débordait sous la colonne (minWidth 140px) avant le correctif (minWidth 112px + flexWrap). Aucun appel réseau réel. Depuis la racine : node tests/ui/build.mjs panneau-resultat && python3 tests/ui/mon-build-largeur.py
# EN: ⚠️ ADDED (18/12/2026, lot B, finitions b3) - WIDTH UI test of Mon Build rows (full-app page, Result panel on the right): at 1050px AND 1400px, no perk icon overlaps the "Details"/"Equip" buttons column (icon right <= column left); "Details" and "Equip" keep equal widths. No real network call.
import glob, os, subprocess, sys, traceback
from playwright.sync_api import sync_playwright
racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "panneau-resultat"], capture_output=True).returncode != 0: print("❌ construction impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/ms-playwright/chromium-*/chrome-linux64/chrome")))), None)
PAGE = "file://" + racine + "/tests/ui/_sortie/panneau-resultat.html"
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:500]) if (detail and not cond) else "")
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=chrome, args=["--no-sandbox", "--disable-dev-shm-usage"]) if chrome else p.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        for largeur in (1050, 1400):
            q = b.new_context(viewport={"width": largeur, "height": 950}).new_page()
            err = []
            q.on("pageerror", lambda e: (err.append(str(e)), print("PAGEERROR:", str(e)[:200])))
            q.goto(PAGE); q.wait_for_function("window.__pret===true"); q.wait_for_timeout(900)
            # panneau bien à droite à ces largeurs (seuil 1 000 px depuis les finitions)
            pan = q.locator("[data-panneau-resultat]").bounding_box()
            ok(f"{largeur} px : panneau Résultat en colonne de droite (x > 60% de {largeur})", pan is not None and pan["x"] > 0.6 * largeur, pan)
            r = q.evaluate("""() => {
              const lignes = [];
              // chaque ligne de pièce = la colonne de boutons (div flex colonne AVEC minWidth) contenant « Détails » — filtre les autres boutons « Détails » de la page
              const cols = [...document.querySelectorAll('button')].filter(b => b.textContent.trim() === 'Détails')
                .map(b => b.parentElement).filter(c => c && c.style.flexDirection === 'column' && c.style.minWidth !== '');
              for (const col of cols) {
                const row = col.parentElement;
                const rc = col.getBoundingClientRect();
                // rangée d'icônes : le span flex de la ligne qui contient des <img>
                const span = [...row.querySelectorAll('span')].find(s => s.style.display === 'flex' && s.querySelector('img'));
                if (!span) { lignes.push({ col: rc.left, aucuneIcone: true }); continue; }
                const imgs = [...span.querySelectorAll('img')].map(im => { const r = im.getBoundingClientRect(); return { right: r.right, left: r.left, w: r.width }; });
                // largeurs des boutons Détails / Équiper de la colonne
                const btns = [...col.querySelectorAll('button')].map(b => b.getBoundingClientRect().width);
                lignes.push({ colLeft: rc.left, colW: rc.width, nbIcones: imgs.length, maxRight: imgs.length ? Math.max(...imgs.map(i => i.right)) : null, btnWidths: btns });
              }
              return lignes;
            }""")
            ok(f"{largeur} px : au moins 2 lignes de pièces avec colonne de boutons trouvées (armes + armures)", len(r) >= 2, r)
            ok(f"{largeur} px : aucune icône de perks ne recoupe la colonne des boutons (right max <= left colonne, ±0.5 px)", all(l.get("maxRight") is None or l["maxRight"] <= l["colLeft"] + 0.5 for l in r), [(l.get("maxRight"), l.get("colLeft")) for l in r])
            ok(f"{largeur} px : « Détails » et « Équiper » ont la même largeur (±1 px) dans chaque colonne", all(len(l["btnWidths"]) >= 2 and max(l["btnWidths"]) - min(l["btnWidths"]) <= 1 for l in r), [l["btnWidths"] for l in r])
            # ⚠️ AJOUT (18/12/2026, finitions b3) : la colonne elle-même fait 112 px (minWidth 112px depuis le correctif ; 140px avant) — rend le test rouge avant / vert après. / EN: the column is 112px wide (minWidth 112 since the fix; 140 before).
            ok(f"{largeur} px : la colonne des boutons fait 112 px (minWidth « 112px », boutons compacts depuis #113)", all(abs(l["colW"] - 112) <= 1 for l in r), [l["colW"] for l in r])
            # ⚠️ AJOUT (19/12/2026, lot B, finitions b4, décision d'Ory « Option A ») : stats d'armure SOUS la ligne de la pièce, 2 lignes de 3 sur une seule ligne visuelle, alignées sur le nom, dans la colonne Armure. / EN: armor stats BELOW the piece row, 2 lines of 3 on one visual line, aligned on the name, within the Armor column.
            rs = q.evaluate("""() => {
              return [...document.querySelectorAll('[data-stats-armure-mon-build]')].map(cont => {
                const li = cont.closest('li');
                const row = li.querySelector(':scope > div');   // ⚠️ CHANGÉ (19/12/2026, lot C1, C1-2) : la ligne de la pièce = 1er <div> enfant DIRECT du li (le libellé d'emplacement est un <span>) — le `title` de ligne a été RETIRÉ par l'infobulle de perk (spec §2.2 endroit 6), l'ancien sélecteur `:scope > div[title]` ne trouve plus rien / EN: CHANGED - the piece row = first <div> direct child of the li (the slot label is a <span>); the row `title` was REMOVED by the perk tooltip, the old `:scope > div[title]` selector finds nothing
                const colBtn = [...li.querySelectorAll('button')].find(b => b.textContent.trim() === 'Détails');
                const col = colBtn ? colBtn.parentElement : null;
                const rc = cont.getBoundingClientRect();
                const rowR = row.getBoundingClientRect();
                const iconCol = [...li.querySelectorAll('div')].find(d => d.style.width === '35px');
                const nameSpan = [...li.querySelectorAll('span')].find(s => s.style.fontSize === '0.85rem' && s.textContent.trim().length > 0);
                const contenuLeft = rc.left + parseFloat(getComputedStyle(cont).paddingLeft);   // le padding décale le texte, pas le bord du conteneur / EN: padding shifts the text, not the container's edge
                const lignes = [...cont.querySelectorAll('[data-stats-ligne]')].length;
                const hauteurs = [...cont.querySelectorAll('[data-stats-ligne]')].map(l => { const b = l.getBoundingClientRect(); const fs = parseFloat(getComputedStyle(l).fontSize); return { h: b.height, fs }; });
                const ulR = li.closest('ul').getBoundingClientRect();
                return {
                  lignes,
                  uneSeuleLigneVisuelle: hauteurs.length === 2 && hauteurs.every(h => h.h <= 1.6 * h.fs),   // 1 ligne ≈ 17 px pour fs 12 px ; 2 lignes ≈ 34 px / EN: 1 line ≈ 17px at fs 12; 2 lines ≈ 34px
                  sousLaLigne: rc.top >= rowR.bottom - 0.5,
                  aligneSurLeNom: nameSpan ? Math.abs(contenuLeft - nameSpan.getBoundingClientRect().left) <= 2 : (iconCol ? Math.abs(contenuLeft - (iconCol.getBoundingClientRect().right + 8)) <= 2 : false),
                  dansLaColonne: rc.right <= ulR.right + 0.5,
                  rowBottom: rowR.bottom, statsTop: rc.top, left: contenuLeft, right: rc.right, ulRight: ulR.right,
                };
              });
            }""")
            ok(f"{largeur} px : chaque ligne d'ARMURE a exactement 2 [data-stats-ligne] sous [data-stats-armure-mon-build], chacune sur UNE ligne visuelle (hauteur <= 1,6 x police)", len(rs) >= 1 and all(s["lignes"] == 2 and s["uneSeuleLigneVisuelle"] for s in rs), rs)
            ok(f"{largeur} px : les stats sont SOUS la ligne de la pièce (top stats >= bottom ligne)", all(s["sousLaLigne"] for s in rs), [(s["statsTop"], s["rowBottom"]) for s in rs])
            ok(f"{largeur} px : les stats sont alignées sur le NOM de la pièce (±2 px)", all(s["aligneSurLeNom"] for s in rs), [(s["left"],) for s in rs])
            ok(f"{largeur} px : le bord droit des stats ne dépasse pas la colonne Armure", all(s["dansLaColonne"] for s in rs), [(s["right"], s["ulRight"]) for s in rs])
            ok(f"{largeur} px : aucune erreur JavaScript", not err, err[:3])
            q.context.close()
        b.close()
except Exception:
    traceback.print_exc(); res.append(False)
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
