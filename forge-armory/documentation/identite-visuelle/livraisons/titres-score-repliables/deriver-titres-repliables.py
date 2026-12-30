# Dérive les titres de bloc repliable (replié / déplié) des titres de catégorie du score,
# par la même transformation que titre-manifest.svg -> titre-manifest-replie/-deplie.svg :
# cadre élargi de 300 unités à droite, séparateur, losange argenté avec « + » (replié) ou « − » cyan lumineux (déplié).
import sys, pathlib, json
SRC = pathlib.Path(sys.argv[1]); OUT = pathlib.Path(sys.argv[2])
SOURCES = {"contexte": ("titre-contexte-0", "0. Contexte du build"),
           "pilier-1": ("titre-1-doctrine-elementaire", "1. Doctrine élémentaire"),
           "pilier-2": ("titre-2-armes-armures", "2. Armes et Armures"),
           "pilier-3": ("titre-3-artefact", "3. Artefact"),
           "pilier-4": ("titre-4-effets-build", "4. Effets du Build"),
           "pilier-5": ("titre-5-statistiques", "5. Statistiques")}
entrees = []
for bloc, (nom, label) in SOURCES.items():
    s = (SRC / f"{nom}.svg").read_text()
    for etat in ("replie", "deplie"):
        t = s
        ancien = f"fa-titres-{nom}-"; p = f"fa-blocs-repliables-{nom}-{etat}-"
        assert ancien in t, (nom, "préfixe")
        t = t.replace(ancien, p)
        for a, b in (('viewBox="0 0 7505 1024"', 'viewBox="0 0 7805 1024"'), ('width="6323"', 'width="6623"'),
                     ("7352.8", "7652.8"), ("7434.8", "7734.8"), ("7337.8", "7637.8"), ("7419.8", "7719.8")):
            assert a in t, (nom, a)
            t = t.replace(a, b)
        for gradient in ("silver", "cyanL", "glowSoft", "fadeV"):
            assert f'id="{p}{gradient}"' in t, (nom, gradient)
        if etat == "replie":
            signe = f'<g fill="url(#{p}silver)"><rect x="7524.327160493825" y="503" width="80" height="18"/><rect x="7555.327160493825" y="472" width="18" height="80"/></g>'
        else:
            signe = f'<g filter="url(#{p}glowSoft)" fill="url(#{p}cyanL)"><rect x="7524.327160493825" y="503" width="80" height="18"/></g>'
        groupe = (f'  <g shape-rendering="geometricPrecision"><rect x="7439.327160493825" y="433.4" width="3" height="157.2" fill="url(#{p}fadeV)"/>'
                  f'<path d="M 7564.327160493825 422 L 7654.327160493825 512 L 7564.327160493825 602 L 7474.327160493825 512 Z" fill="none" stroke="url(#{p}silver)" stroke-width="12" stroke-linejoin="miter"/>'
                  f'{signe}</g>\n')
        assert t.rstrip().endswith("</svg>")
        t = t.rstrip()[:-6] + groupe + "</svg>\n"
        fichier = f"{nom}-{etat}.svg"
        (OUT / fichier).write_text(t)
        entrees.append({"id": f"blocs-repliables.{bloc}.{etat}", "famille": "blocs-repliables", "label": label, "etat": etat,
                        "fichier": f"assets/blocs-repliables/{fichier}", "largeur": 7805, "hauteur": 1024, "ratio": 7.6221,
                        "hauteurMinPx": 40, "format": "svg"})
(OUT / "forgeAssets-entrees-a-ajouter.txt").write_text(
    "À insérer dans src/data/forge/forgeAssets.ts, après les entrées de « trouver-objet » (blocs-repliables) :\n\n"
    + ",\n".join(json.dumps(e, ensure_ascii=False, indent=1) for e in entrees) + "\n")
print(len(entrees), "fichiers")
