# FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A12) - PARCOURS « équiper » : avec une perk simulée sur « Fusil à paliers » (w1, vrai clic sur `button[data-perk="6903"]` dans la fenêtre Détails), ouvrir « Appliquer en jeu » sur le faux compte : le texte dit « s'appliquent à votre compte Destiny 2 » (vouvoiement A1) et RIEN n'est envoyé tant que le bouton de confirmation n'est PAS cliqué : 0 appel d'écriture (`window.__ecrituresBungie`, compteur ajouté au faux Bungie en A12). Le bouton de confirmation n'est PAS cliqué. Page montée : Mon Inventaire (`?parcours=equiper` → SelecteurInventaire avec faux Manifest + faux compte) car c'est lui qui passe db + membership à la fenêtre Détails — la Forge ne forward pas membership (gap src documenté dans la PR, non corrigé en A12). Aucun appel réseau réel. Depuis la racine : python3 tests/ui/parcours-equiper.py   (le test construit lui-même la page)
# EN: "équiper" parcours: open « Appliquer en jeu » on the fake account: text « s'appliquent à votre compte Destiny 2 » (A1) and 0 write calls until the confirm button is clicked (which is NOT clicked).
import glob, os, subprocess, sys, traceback
from playwright.sync_api import sync_playwright
racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "parcours"], capture_output=True).returncode != 0: print("❌ construction impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:500]) if (detail and not cond) else "")
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
        q = b.new_context(viewport={"width": 1150, "height": 1000}).new_page()
        erreurs = []
        q.on("pageerror", lambda e: (erreurs.append(str(e)), print("PAGEERROR:", str(e)[:300])))
        q.goto("file://" + racine + "/tests/ui/_sortie/parcours.html?parcours=equiper")
        q.wait_for_function("window.__pret===true"); q.wait_for_timeout(400)
        q.get_by_role("button", name="Charger mon inventaire").click(); q.wait_for_timeout(600)
        # ⚠️ A12 : la liste est groupée en <details> par emplacement — on ouvre le groupe du Titan (w1)
        q.evaluate("() => { const d=[...document.querySelectorAll('details')].find(x=>x.querySelector(':scope > summary')?.textContent.includes('Titan')); if (d) d.open = true; }")
        q.wait_for_selector("text=Fusil à paliers", timeout=8000)
        ok("INVENTAIRE : les objets possédés sont chargés (faux inventaire)", True)
        ligne = q.locator("div").filter(has_text="Fusil à paliers").last
        ligne.locator("button", has_text="Détails").click()
        q.wait_for_selector('div[role="dialog"]', timeout=8000)
        ok("DÉTAILS : la fenêtre de « Fusil à paliers » s'ouvre", "Fusil à paliers" in q.locator('div[role="dialog"]').inner_text())
        q.locator('div[role="dialog"] button[data-perk="6903"]').click()   # ⚠️ A12 : « Canon Y », ni équipée ni simulée — cliquer la perk réelle RETIRE la simulation
        q.wait_for_timeout(500)
        bouton_appliquer = q.locator('div[role="dialog"] [data-appliquer-en-jeu]')
        ok("DÉTAILS : avec une simulation active, le bouton « Appliquer en jeu » apparaît", bouton_appliquer.count() >= 1, q.locator('div[role="dialog"]').inner_text()[:200])
        bouton_appliquer.first.click()
        q.wait_for_selector("[data-confirmer-en-jeu]", timeout=8000)
        modale = q.locator('div[role="dialog"]').last
        ok("APPLIQUER EN JEU : le texte dit « s'appliquent à votre compte Destiny 2 » (vouvoiement A1)", "s'appliquent à votre compte Destiny 2" in modale.inner_text(), modale.inner_text()[:300])
        ok("SÉCURITÉ : AUCUNE écriture envoyée tant que la confirmation n'est pas cliquée (0 POST, window.__ecrituresBungie)", q.evaluate("window.__ecrituresBungie ?? 0") == 0, q.evaluate("window.__ecrituresBungie"))
        ok("la confirmation « Écrire ces prises en jeu » est bien présente (mais NON cliquée)", q.locator("[data-confirmer-en-jeu]").count() == 1)
        # ⚠️ AJOUT (15/12/2026, lot B, B1.3) : la fenêtre est dorée (.fa-encart--enjeu) ; « Annuler » la ferme et toujours 0 écriture.
        ok("APPLIQUER EN JEU : la fenêtre de confirmation est dorée (classe fa-encart--enjeu, plus de boîte Windows)", "fa-encart--enjeu" in (modale.get_attribute("class") or ""), modale.get_attribute("class"))
        modale.locator('button:has-text("Annuler")').click()
        q.wait_for_function("document.querySelectorAll('div[role=dialog].fa-encart--enjeu').length === 0", timeout=5000)
        ok("ANNULER : la fenêtre dorée se ferme et toujours 0 écriture chez Bungie", q.evaluate("window.__ecrituresBungie ?? 0") == 0, q.evaluate("window.__ecrituresBungie"))
        ok("aucune erreur JavaScript", len(erreurs) == 0, erreurs[:3])
        b.close()
except Exception:
    traceback.print_exc(); res.append(False)
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
