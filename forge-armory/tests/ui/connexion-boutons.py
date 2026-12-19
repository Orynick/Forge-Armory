# FR : ⚠️ CHANGÉ (15/12/2026, ergonomie lot B, B4.4) - le bloc Connexion est remplacé par la barre « Prêt » (planche 20) : ce test vérifie (1) le CÂBLAGE dans DashboardPage (plus de BoutonsViewsCompte ni de bloc « connexion », la barre « Prêt » est montée au-dessus du sélecteur de vues) ; (2) dans le DOM, la barre non connectée porte le bouton charte « Connexion à Bungie » et AUCUN bouton Carrière/Accomplissements (jusqu'à l'espace Compte B5) ; (3) le composant BoutonsViewsCompte inchangé (réutilisé par B5) garde ses mesures : même taille, même cadre, alignés, clics — mode `?vues-compte` de la page de test. Depuis la racine : node tests/ui/build.mjs connexion-boutons && python3 tests/ui/connexion-boutons.py   (Pillow, numpy)
# EN: ⚠️ CHANGED (B4.4) - the Connection block is replaced by the "Ready" bar: wiring checks in DashboardPage, DOM checks on the bar (Connect button, no Career/Achievements until B5), and the unchanged BoutonsViewsCompte component keeps its pixel measurements (?vues-compte mode).
import glob, io, os, re, subprocess, sys
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "connexion-boutons"], capture_output=True).returncode != 0: print("❌ construction impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
PAGE = "file://" + racine + "/tests/ui/_sortie/connexion-boutons.html"
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:420]) if (detail and not cond) else "")
lire = lambda f: open(f"{racine}/{f}", encoding="utf-8").read()

# ---------- 0. câblage dans le code source ----------
dash, barre, comp = lire("src/pages/DashboardPage.tsx"), lire("src/components/BarrePret.tsx"), lire("src/components/BoutonsVuesCompte.tsx")
# ⚠️ CHANGÉ (15/12/2026, lot B, B4.3, raison « bloc Connexion remplacé par la barre « Prêt », planche 20 ») : BoutonsViewsCompte n'est plus monté dans la page (jusqu'à B5).
ok("CÂBLAGE : `DashboardPage` ne monte PLUS `BoutonsViewsCompte` ni le `BlocRepliable id=\"connexion\"` (bloc Connexion remplacé par la barre « Prêt », planche 20 — les boutons Carrière/Accomplissements reviennent avec l'espace Compte B5)", "<BoutonsViewsCompte" not in dash and '<BlocRepliable id="connexion"' not in dash)
code_dash = re.sub(r"//[^\n]*", "", dash); code_dash = re.sub(r"/\*.*?\*/", "", code_dash, flags=re.S)   # ⚠️ CHANGÉ (15/12/2026, lot B, B4.4) : recherche HORS commentaires (les commentaires citent <SelecteurViews>). / EN: search outside comments.
ok("CÂBLAGE : `DashboardPage` monte `<BarrePret` UNE fois, juste avant `<SelecteurVues` (barre sur toutes les vues)", len(re.findall(r"<BarrePret\b", code_dash)) == 1 and code_dash.find("<BarrePret") < code_dash.find("<SelecteurVues vue={"))   # ⚠️ CHANGÉ (15/12/2026, lot B, B4.4) : le composant s'appelle SelecteurVues (avec « ues ») ; ⚠️ CHANGÉ (15/12/2026, lot B, B5.1) : la prop vue est normalisée (legacy carriere/accomplissements → « compte »), d'où « vue={ » sans fermer. / EN: the component is SelecteurVues; vue prop is normalized since B5.1.
ok("CÂBLAGE : `BarrePret.tsx` rend le bouton charte « Connexion à Bungie » (actions.connexion-bungie) dans la branche NON connectée", 'id="actions.connexion-bungie"' in barre and 'libelle="Connexion à Bungie"' in barre and "!connecte" in barre)
ok("CÂBLAGE : le composant `BoutonsViewsCompte` (fichier conservé pour B5) est inchangé : mêmes classes et constantes", 'className="bouton-vue bouton-vue--large"' in comp and 'HAUTEUR_BOUTONS_VUES_COMPTE = "3.0625rem"' in comp and 'cle="selecteur.carriere-large"' in comp and 'cle="selecteur.accomplissements"' in comp)

def etendue(png, zone_gauche):
    """Pixels clairs d'un bouton : hauteur de l'anneau (zone gauche) et abscisse du bord droit de la plaque."""
    a = np.array(Image.open(io.BytesIO(png)).convert("L")).astype(int); h, w = a.shape
    anneau = a[:, : int(w * zone_gauche)] > 150; lignes = np.where(anneau.any(axis=1))[0]
    colonnes = np.where((a > 110).any(axis=0))[0]
    return int(lignes.max() - lignes.min() + 1), int(colonnes.max()), w

with sync_playwright() as p:
    nav = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    erreurs = []
    # ---------- 1. DOM : barre connectée / non connectée ----------
    pg = nav.new_page(viewport={"width": 1400, "height": 400}); pg.on("pageerror", lambda e: erreurs.append(str(e)))
    pg.goto(PAGE); pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(400)
    ok("BARRE CONNECTÉE : la barre « Prêt » est là (région « État de l'appli »), pastilles Compte/Données/Inventaire, AUCUN bouton Carrière/Accomplissements (jusqu'à B5)", pg.locator('[data-barre-pret]').count() == 1 and pg.locator('[data-barre-pret] .fa-pastille').count() == 3 and pg.locator('button[aria-label="Carrière"]').count() == 0 and pg.locator('button[aria-label="Accomplissements"]').count() == 0, pg.locator('[data-barre-pret]').inner_text()[:200])
    pg.goto(PAGE + "?deconnecte=1"); pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(300)
    ok("BARRE NON CONNECTÉE : bouton charte « Connexion à Bungie » dans la barre, clic enregistré (lancerConnexion)", pg.locator('[data-barre-pret] button[aria-label="Connexion à Bungie"]').count() == 1, pg.locator('[data-barre-pret]').inner_text()[:150])
    pg.locator('[data-barre-pret] button[aria-label="Connexion à Bungie"]').click()
    ok("BARRE NON CONNECTÉE : le clic part bien dans lancerConnexion", pg.evaluate("window.__clics") == ["connexion"], pg.evaluate("window.__clics"))
    pg.close()
    # ---------- 2. composant BoutonsViewsCompte inchangé (mode ?vues-compte, réutilisé par B5) ----------
    pg = nav.new_page(viewport={"width": 1400, "height": 300}); pg.on("pageerror", lambda e: erreurs.append(str(e)))
    pg.goto(PAGE + "?vues-compte"); pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(400)
    MESURE = """() => { const btns = [...document.querySelectorAll('.connexion-vues-compte button')].map((e) => { const b = e.getBoundingClientRect(); return { nom: e.getAttribute('aria-label'), l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height, imgs: [...e.querySelectorAll('img')].map((i) => ({ src: i.src.split('/').pop(), ok: i.complete && i.naturalWidth > 0, ratio: i.naturalWidth / i.naturalHeight })) }; }); return { btns, hscroll: document.documentElement.scrollWidth > window.innerWidth + 1 }; }"""
    m = pg.evaluate(MESURE); c, a = m["btns"][0], m["btns"][1]
    ok("VUES-COMPTE (composant conservé pour B5) : MÊME TAILLE — « Carrière » et « Accomplissements » même largeur/hauteur (0,5 px), hauteur 49 px (3,0625 rem)", len(m["btns"]) == 2 and abs(c["w"] - a["w"]) < 0.5 and abs(c["h"] - a["h"]) < 0.5 and abs(c["h"] - 49) < 0.6, [(b["nom"], round(b["w"], 1), round(b["h"], 1)) for b in m["btns"]])
    ok("VUES-COMPTE : MÊME CADRE — ratio 4897/1024 (0,02 près) sur les deux boutons, 4 images chargées", all(abs(b["w"] / b["h"] - 4897 / 1024) < 0.02 for b in m["btns"]) and all(i["ok"] for b in m["btns"] for i in b["imgs"]) and all(abs(i["ratio"] - 4897 / 1024) < 0.06 for b in m["btns"] for i in b["imgs"]), [b["nom"] for b in m["btns"]])
    sc = pg.locator(".connexion-vues-compte button").nth(0).screenshot(); sa = pg.locator(".connexion-vues-compte button").nth(1).screenshot()
    ec, ea = etendue(sc, 0.2), etendue(sa, 0.2)
    ok("VUES-COMPTE : MÊME TAILLE SUR LES PIXELS (anneau et bord droit à 1,5 px), ALIGNÉS (même bord gauche, Carrière au-dessus, écart < 12 px)", abs(ec[0] - ea[0]) <= 1.5 and abs(ec[1] - ea[1]) <= 1.5 and ec[0] > 40 and abs(c["l"] - a["l"]) < 0.5 and c["t"] < a["t"] and 0 <= a["t"] - c["b"] <= 12, [ec, ea])
    pg.get_by_role("button", name="Carrière").click(); pg.get_by_role("button", name="Accomplissements").click()
    ok("VUES-COMPTE : CLICS — « Carrière » puis « Accomplissements », un clic chacun", pg.evaluate("window.__clics") == ["carriere", "accomplissements"], pg.evaluate("window.__clics"))
    pg.close()
    ok("aucune erreur JavaScript", len(erreurs) == 0, erreurs[:3])
    nav.close()
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
