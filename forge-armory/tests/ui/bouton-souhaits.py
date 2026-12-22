import glob, os, subprocess, sys
from playwright.sync_api import sync_playwright

racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "bouton-souhaits"], capture_output=True).returncode != 0:
    print("❌ construction impossible")
    sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
res = []

def ok(nom, cond, detail=""):
    res.append(bool(cond))
    print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:700]) if (detail and not cond) else "")

def etat_bouton(q, selecteur):
    loc = q.locator(selecteur)
    if loc.count() == 0:
        return None
    return loc.first.evaluate("""b => ({
      tag: b.tagName,
      classe: b.className,
      aria: b.getAttribute('aria-label'),
      title: b.getAttribute('title'),
      texte: b.textContent,
      image: b.querySelector('img')?.getAttribute('src') || '',
      hauteur: b.getBoundingClientRect().height,
      x: b.getBoundingClientRect().x
    })""")

def ouvrir(q, cas):
    q.goto("file://" + racine + "/tests/ui/_sortie/bouton-souhaits.html?cas=" + cas)
    q.wait_for_function("window.__pret===true")
    q.wait_for_selector("[data-fenetre-details]", timeout=3000)
    q.wait_for_function("Array.from(document.images).every(i => i.complete)")
    q.wait_for_timeout(150)

def capturer(q, cas):
    dossier = os.environ.get("C1_10_CAPTURES")
    if not dossier:
        return
    os.makedirs(dossier, exist_ok=True)
    chemin = os.path.join(dossier, cas + ".png")
    box = q.locator("[data-ligne-actions]").bounding_box()
    q.screenshot(path=chemin, animations="disabled", clip={"x": max(0, box["x"] - 8), "y": max(0, box["y"] - 8), "width": box["width"] + 16, "height": box["height"] + 16})
    print("CAPTURE", chemin)

TITLE_ABSENT = "Ajouter cette arme à la liste de Souhaits (perks visées : le roll équipé de cet exemplaire)"
TITLE_AUTRE = "Ajouter un AUTRE roll souhaité de cette arme (perks visées : le roll équipé de cet exemplaire)"
erreurs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    q = b.new_page(viewport={"width": 1400, "height": 1000}, reduced_motion="reduce")
    q.set_default_timeout(3000)
    q.on("pageerror", lambda e: erreurs.append(str(e)))

    ouvrir(q, "absent")
    absent = etat_bouton(q, "[data-ajouter-souhait]")
    forge = etat_bouton(q, "[data-ouvrir-forge]")
    ok("ABSENT : button.bouton-action avec data-ajouter-souhait et le visuel Ajouter aux Souhaits", absent and absent["tag"] == "BUTTON" and "bouton-action" in absent["classe"].split() and absent["image"].endswith("assets/actions/bouton-ajouter-souhaits.svg"), absent)
    ok("ABSENT : nom accessible exact sans étoile et title inchangé", absent and absent["aria"] == "Ajouter aux Souhaits" and "★" not in (absent["aria"] or "") and absent["title"] == TITLE_ABSENT, absent)
    ok("ABSENT : hauteur 40 px ± 1, identique au bouton Forge, et Souhaits avant Forge", absent and forge and abs(absent["hauteur"] - 40) <= 1 and abs(absent["hauteur"] - forge["hauteur"]) <= 1 and absent["x"] < forge["x"], {"souhaits": absent, "forge": forge})
    capturer(q, "absent")

    q.locator("[data-ajouter-souhait]").click()
    q.wait_for_timeout(200)
    souhaits = q.evaluate("JSON.parse(localStorage.getItem('forge-armory.souhaits.v1') || '{\"souhaits\":[]}').souhaits")
    ok("CLIC : le souhait et le roll équipé sont ajoutés au stockage local", len(souhaits) == 1 and souhaits[0]["hashArme"] == 5010 and souhaits[0]["perksVisées"].get("1") == 6901, souhaits)
    message = q.locator("[data-message-souhait]")
    ok("CLIC : message de confirmation inchangé et texte vert du même roll affiché", message.count() == 1 and "✅" in message.inner_text() and "ajouté aux Souhaits" in message.inner_text() and q.locator("[data-deja-souhaite]").count() == 1 and q.locator("[data-ajouter-souhait]").count() == 0, message.inner_text() if message.count() else "message absent")

    ouvrir(q, "autre-roll")
    autre = etat_bouton(q, "[data-ajouter-souhait]")
    forge_autre = etat_bouton(q, "[data-ouvrir-forge]")
    ok("AUTRE ROLL : visuel spécifique et nom accessible « Ajouter ce roll aux Souhaits » sans étoile", autre and autre["tag"] == "BUTTON" and "bouton-action" in autre["classe"].split() and autre["image"].endswith("assets/actions/bouton-ajouter-roll-souhaits.svg") and autre["aria"] == "Ajouter ce roll aux Souhaits" and "★" not in (autre["aria"] or ""), autre)
    ok("AUTRE ROLL : title inchangé et hauteur 40 px ± 1 identique à Forge", autre and forge_autre and autre["title"] == TITLE_AUTRE and abs(autre["hauteur"] - 40) <= 1 and abs(autre["hauteur"] - forge_autre["hauteur"]) <= 1, {"souhaits": autre, "forge": forge_autre})
    capturer(q, "autre-roll")

    ouvrir(q, "meme-roll")
    vert = q.locator("[data-deja-souhaite]")
    ok("MÊME ROLL : texte vert actuel avec étoile inchangé, aucun visuel et aucun bouton", vert.count() == 1 and vert.inner_text() == "★ Déjà dans les Souhaits (ce roll)" and vert.evaluate("e => getComputedStyle(e).color") == "rgb(127, 216, 143)" and q.locator("[data-ajouter-souhait]").count() == 0 and vert.locator("img").count() == 0, vert.inner_text() if vert.count() else "texte absent")

    ouvrir(q, "reel-absent")
    reel_absent = etat_bouton(q, "[data-ajouter-souhait]")
    ok("ROLL RÉEL ABSENT : bouton Ajouter aux Souhaits et visuel inchangés avec le Manifest", reel_absent and reel_absent["aria"] == "Ajouter aux Souhaits" and reel_absent["image"].endswith("assets/actions/bouton-ajouter-souhaits.svg") and q.locator("[data-deja-souhaite]").count() == 0, reel_absent)
    q.locator("[data-ajouter-souhait]").click()
    q.wait_for_timeout(200)
    souhaits_reels = q.evaluate("JSON.parse(localStorage.getItem('forge-armory.souhaits.v1') || '{\"souhaits\":[]}').souhaits")
    roll_enregistre = {"1": 6901, "2": 6912, "3": 6921, "4": 6931}
    ok("ROLL RÉEL CLIC : colonnes utiles et version améliorée enregistrées, souvenir cosmétique exclu", len(souhaits_reels) == 1 and souhaits_reels[0]["perksVisées"] == roll_enregistre, souhaits_reels)
    message_reel = q.locator("[data-message-souhait]")
    vert_reel = q.locator("[data-deja-souhaite]")
    ok("ROLL RÉEL CLIC : texte vert exact immédiatement visible, bouton absent et confirmation ✅", message_reel.count() == 1 and "✅" in message_reel.inner_text() and vert_reel.count() == 1 and vert_reel.inner_text() == "★ Déjà dans les Souhaits (ce roll)" and q.locator("[data-ajouter-souhait]").count() == 0, {"message": message_reel.inner_text() if message_reel.count() else "message absent", "vert": vert_reel.inner_text() if vert_reel.count() else "texte absent", "bouton": etat_bouton(q, "[data-ajouter-souhait]")})

    q.evaluate("window.__fermerDetails()")
    q.wait_for_selector("[data-fenetre-details]", state="detached")
    q.evaluate("window.__rouvrirDetails()")
    q.wait_for_selector("[data-fenetre-details]")
    q.wait_for_timeout(150)
    vert_reouvert = q.locator("[data-deja-souhaite]")
    ok("ROLL RÉEL RÉOUVERT : le même roll reste reconnu après fermeture et réouverture", vert_reouvert.count() == 1 and vert_reouvert.inner_text() == "★ Déjà dans les Souhaits (ce roll)" and q.locator("[data-ajouter-souhait]").count() == 0, {"vert": vert_reouvert.inner_text() if vert_reouvert.count() else "texte absent", "bouton": etat_bouton(q, "[data-ajouter-souhait]")})

    ouvrir(q, "reel-autre-roll")
    reel_autre = etat_bouton(q, "[data-ajouter-souhait]")
    ok("ROLL RÉEL AUTRE ROLL : le même modèle avec un autre roll garde Ajouter ce roll aux Souhaits", reel_autre and reel_autre["aria"] == "Ajouter ce roll aux Souhaits" and reel_autre["image"].endswith("assets/actions/bouton-ajouter-roll-souhaits.svg") and q.locator("[data-deja-souhaite]").count() == 0, reel_autre)

    ouvrir(q, "collection")
    collection_avant = etat_bouton(q, "[data-ajouter-souhait]")
    ok("COLLECTION : modèle non possédé avec bouton Ajouter aux Souhaits inchangé", collection_avant and collection_avant["aria"] == "Ajouter aux Souhaits" and collection_avant["image"].endswith("assets/actions/bouton-ajouter-souhaits.svg"), collection_avant)
    q.locator("[data-ajouter-souhait]").click()
    q.wait_for_timeout(200)
    souhaits_collection = q.evaluate("JSON.parse(localStorage.getItem('forge-armory.souhaits.v1') || '{\"souhaits\":[]}').souhaits")
    vert_collection = q.locator("[data-deja-souhaite]")
    ok("COLLECTION : souhait vide puis texte vert inchangés pour le modèle non possédé", len(souhaits_collection) == 1 and souhaits_collection[0]["perksVisées"] == {} and vert_collection.count() == 1 and vert_collection.inner_text() == "★ Déjà dans les Souhaits (ce roll)" and q.locator("[data-ajouter-souhait]").count() == 0, souhaits_collection)

    q.goto("file://" + racine + "/tests/ui/_sortie/bouton-souhaits.html?cas=aide")
    q.wait_for_function("window.__pret===true")
    aide = q.locator("p").filter(has_text="Aucun souhait").inner_text()
    ok("AIDE : libellé exact sans étoile dans Souhaits.tsx", aide == "Aucun souhait pour l'instant. Ouvrez la fiche Détails d'un modèle d'arme dans la Collection et utilisez « Ajouter aux Souhaits »." and "★" not in aide, aide)
    ok("Aucune erreur JavaScript", len(erreurs) == 0, erreurs[:3])
    b.close()

print(f"\n{sum(res)}/{len(res)} contrôles réussis")
sys.exit(0 if all(res) else 1)
