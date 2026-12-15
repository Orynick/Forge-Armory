# FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B6.4) - TEST D'INTERFACE des adresses (B6.1), du brouillon de Mon Build
# (B6.2) et du retour après connexion (B6.3) : la page `adresses.html` est servie en HTTP loopback (127.0.0.1, port
# éphémère) AVEC repli SPA (toute route inconnue sert la page), pour que le vrai BrowserRouter, history.pushState et
# les stockages par origine fonctionnent comme sur le site. Contrôles : (1) recharger /forge ouvre la Forge ;
# (2) /compte/connexion ouvre la rubrique Connexion ; (3) « Précédent » revient à la vue d'avant ; (4) modifier Mon Build
# (classe Titan) puis recharger → build retrouvé (brouillon) ; (5) « Réinitialiser » annulé → clé gardée, confirmé →
# clé effacée ; (6) « Connexion à Bungie » écrit le chemin courant dans sessionStorage avant le départ (web), et
# /auth/callback renvoie vers ce chemin (clé effacée), un chemin dangereux → « / ». Aucun appel réseau réel.
# Depuis la racine : node tests/ui/build.mjs adresses && python3 tests/ui/adresses.py
# EN: UI test of addresses (B6.1), the My Build draft (B6.2) and the post-login return (B6.3): `adresses.html` is served
# over loopback HTTP with an SPA fallback so the real BrowserRouter and storage work like on the website.
import functools, http.server, os, subprocess, sys, threading
from playwright.sync_api import sync_playwright

racine = os.getcwd()
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:420]) if (detail and not cond) else "")

subprocess.run(["node", "tests/ui/build.mjs", "adresses"], capture_output=True, text=True, cwd=racine)

# ---------- serveur loopback avec repli SPA ----------
class Handler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        chemin = self.path.split("?", 1)[0]
        physique = os.path.normpath(os.path.join(racine, chemin.lstrip("/")))
        if os.path.isfile(physique) and physique.startswith(os.path.normpath(racine)):
            super().do_GET(); return
        # FR : repli SPA — mais les assets de la page (adresses.js/css, résolus en relatif depuis /) vivent dans _sortie/. / EN: SPA fallback — but the page assets live in _sortie/.
        candidat = os.path.join(racine, "tests/ui/_sortie", os.path.basename(chemin))
        if os.path.basename(chemin) and os.path.isfile(candidat):
            self.path = "/tests/ui/_sortie/" + os.path.basename(chemin) + self.path[len(chemin):]
        else:
            self.path = "/tests/ui/_sortie/adresses.html" + self.path[len(chemin):]   # conserve la query (?code=…)
        super().do_GET()
    def log_message(self, *a): pass

serveur = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Handler, directory=racine))
threading.Thread(target=serveur.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{serveur.server_address[1]}"
CLE_BROUILLON = "forge-armory.brouillon-mon-build.v1"
CLE_RETOUR = "forge-armory.retour-connexion.v1"

def ouvrir(pg, chemin):
    pg.goto(BASE + chemin); pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(700)

with sync_playwright() as p:
    nav = p.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
    pg = nav.new_page(viewport={"width": 1150, "height": 1000}); erreurs = []
    pg.on("pageerror", lambda e: erreurs.append(str(e)))

    # ---------- 1. recharger sur /forge ouvre la Forge ----------
    ouvrir(pg, "/forge")
    ok("RECHARGER /forge : la Forge s'ouvre (chemin « /forge », onglet Forge allumé, région « Forge » affichée)",
      pg.evaluate("window.__chemin") == "/forge"
      and pg.locator('.selecteur-vues .bouton-vue[data-vue="forge"][data-actif="true"]').count() == 1
      and pg.locator('[role="region"][aria-label="Forge"]').count() == 1,
      pg.evaluate("window.__chemin"))

    # ---------- 2. /compte/connexion → rubrique Connexion ----------
    ouvrir(pg, "/compte/connexion")
    pg.wait_for_timeout(1200)   # connexion auto (faux jeton) + lecture du compte
    g = pg.evaluate("""() => ({ chemin: window.__chemin,
      onglet: ([...document.querySelectorAll('.selecteur-vues .bouton-vue')].find((e) => e.dataset.actif === 'true') || {}).dataset?.vue,
      rubrique: [...document.querySelectorAll('[data-rubriques-compte] button')].filter((e) => e.getAttribute('aria-selected') === 'true').map((e) => e.getAttribute('aria-label')),
      ligne: (document.querySelector('[data-ligne-compte]') || { textContent: '' }).textContent })""")
    ok("RECHARGER /compte/connexion : onglet « compte » allumé, rubrique CONNEXION sélectionnée (aria-selected), ligne compte affichée",
      g["chemin"] == "/compte/connexion" and g["onglet"] == "compte" and g["rubrique"] == ["Connexion"] and "personnage(s) lu(s)" in g["ligne"], g)

    # ---------- 3. « Précédent » revient à la vue d'avant ----------
    ouvrir(pg, "/")
    pg.get_by_role("tab", name="Forge").click(); pg.wait_for_timeout(400)
    ok("clic sur l'onglet « Forge » → chemin « /forge »", pg.evaluate("window.__chemin") == "/forge")
    pg.get_by_role("tab", name="Legendarium").click(); pg.wait_for_timeout(400)
    pg.go_back(); pg.wait_for_timeout(400)
    ok("« PRÉCÉDENT » du navigateur → retour à /forge (vue d'avant)", pg.evaluate("window.__chemin") == "/forge" and pg.locator('[role="region"][aria-label="Forge"]').count() == 1, pg.evaluate("window.__chemin"))
    pg.go_back(); pg.wait_for_timeout(400)
    ok("« Précédent » encore → retour à « / » (Build Analyzer)", pg.evaluate("window.__chemin") == "/" and pg.locator('.bouton-vue[data-vue="analyseur"][data-actif="true"]').count() == 1, pg.evaluate("window.__chemin"))

    # ---------- 3b. chemin inconnu → « / » DANS la barre d'adresse (revue #96) ----------
    ouvrir(pg, "/truc"); pg.wait_for_timeout(500)
    ok("chemin inconnu /truc → l'ADRESSE devient « / » (replace) et Build Analyzer est affiché",
      pg.evaluate("window.__chemin") == "/" and pg.url == BASE + "/" and pg.locator('.bouton-vue[data-vue="analyseur"][data-actif="true"]').count() == 1, (pg.url, pg.evaluate("window.__chemin")))
    pg.go_back(); pg.wait_for_timeout(400)
    ok("« Précédent » ne revient PAS sur /truc (remplacé dans l'historique)", pg.url != BASE + "/truc" and pg.evaluate("window.__chemin") != "/truc", (pg.url, pg.evaluate("window.__chemin")))

    # ---------- 4. modifier Mon Build, recharger : le build est retrouvé (brouillon B6.2) ----------
    ouvrir(pg, "/")
    pg.evaluate(f"localStorage.removeItem('{CLE_BROUILLON}')")
    pg.get_by_role("radio", name="Titan").click(); pg.wait_for_timeout(800)   # anti-rebond 500 ms dépassé
    stocke = pg.evaluate(f"() => {{ const b = localStorage.getItem('{CLE_BROUILLON}'); return b ? JSON.parse(b).subclass.classe : null; }}")
    ok("modification de Mon Build (classe Titan) → brouillon écrit dans localStorage après 500 ms (classe « titan »)", stocke == "titan", stocke)
    pg.reload(); pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(700)
    g2 = pg.evaluate("""() => ({ coche: (document.querySelector('.selecteur-classe [role="radio"][aria-checked="true"] span:last-child') || { textContent: '' }).textContent,
      brouillon: (() => { const b = localStorage.getItem('""" + CLE_BROUILLON + """'); return b ? JSON.parse(b).subclass.classe : null; })() })""")
    ok("RECHARGER : Mon Build retrouvé (radio Titan cochée, brouillon relu au démarrage)", g2["coche"] == "Titan" and g2["brouillon"] == "titan", g2)

    # ---------- 5. « Réinitialiser Mon Build » : annulé → clé gardée ; confirmé → clé effacée ----------
    pg.get_by_role("button", name="Réinitialiser Mon Build").click(); pg.wait_for_timeout(300)
    pg.locator('[role="dialog"]').get_by_role("button", name="Annuler").click(); pg.wait_for_timeout(700)
    ok("« Réinitialiser » ANNULÉ (confirmation maison) → la clé du brouillon RESTE", pg.evaluate(f"localStorage.getItem('{CLE_BROUILLON}')") is not None)
    pg.get_by_role("button", name="Réinitialiser Mon Build").click(); pg.wait_for_timeout(300)
    pg.locator('[role="dialog"]').get_by_role("button", name="Réinitialiser", exact=True).click(); pg.wait_for_timeout(800)
    ok("« Réinitialiser » CONFIRMÉ → la clé du brouillon est EFFACÉE (et pas réécrite par l'anti-rebond)", pg.evaluate(f"localStorage.getItem('{CLE_BROUILLON}')") is None)

    # ---------- 6. retour après connexion (B6.3, site) ----------
    ouvrir(pg, "/forge?deconnecte=1")   # session absente : la barre affiche « Connexion à Bungie »
    pg.evaluate(f"sessionStorage.removeItem('{CLE_RETOUR}')")
    pg.locator('[data-barre-pret] button[aria-label="Connexion à Bungie"]').click(); pg.wait_for_timeout(400)
    g3 = pg.evaluate(f"() => ({{ redirige: window.__redirigeOAuth ?? 0, retour: sessionStorage.getItem('{CLE_RETOUR}') }})")
    ok("clic « Connexion à Bungie » (web) → départ chez Bungie ET chemin courant « /forge » écrit dans sessionStorage avant le départ",
      g3["redirige"] >= 1 and g3["retour"] == "/forge", g3)
    pg.goto(BASE + "/auth/callback?code=x&state=y"); pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(1200)
    g4 = pg.evaluate(f"() => ({{ chemin: window.__chemin, retour: sessionStorage.getItem('{CLE_RETOUR}') }})")
    ok("callback OAuth réussi → retour au chemin mémorisé « /forge », clé sessionStorage EFFACÉE", g4["chemin"] == "/forge" and g4["retour"] is None, g4)
    pg.evaluate(f"sessionStorage.setItem('{CLE_RETOUR}', '//evil.com')")
    pg.goto(BASE + "/auth/callback?code=x&state=y"); pg.wait_for_function("window.__pret===true"); pg.wait_for_timeout(1200)
    g5 = pg.evaluate(f"() => ({{ chemin: window.__chemin, retour: sessionStorage.getItem('{CLE_RETOUR}') }})")
    ok("callback avec chemin dangereux « //evil.com » → retour sécurisé sur « / », clé effacée", g5["chemin"] == "/" and g5["retour"] is None, g5)

    ok("aucune erreur JavaScript", len(erreurs) == 0, erreurs[:3])
    nav.close()
serveur.shutdown()
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
