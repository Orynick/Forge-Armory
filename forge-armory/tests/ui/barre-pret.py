# FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B4.4) - TEST D'INTERFACE de la barre « Prêt » (vrai composant BarrePret + vraie charte, page `barre-pret`) : états non connecté, chargement, prêt, erreur ; détail ouvert TOUT SEUL au téléchargement (et PAS à une simple lecture du cache) ; « Annuler le chargement » → paragraphe « Chargement annulé… » + pastille « Données du jeu absentes » ; pastilles aux textes exacts de la spec ; retour à la ligne à 800 px sans défilement horizontal. Aucun appel réseau réel. Depuis la racine : node tests/ui/build.mjs barre-pret && python3 tests/ui/barre-pret.py   (le test construit lui-même la page)
# EN: UI test of the "Ready" bar: states signed-out, loading, ready, error; details auto-open on download (not on cache read); cancel paragraph; exact pill texts; wraps at 800 px without horizontal scroll.
import glob, os, subprocess, sys, traceback
from playwright.sync_api import sync_playwright
racine = os.getcwd()
if subprocess.run(["node", "tests/ui/build.mjs", "barre-pret"], capture_output=True).returncode != 0: print("❌ construction impossible"); sys.exit(1)
chrome = os.environ.get("CHROME_PATH") or next(iter(sorted(glob.glob(os.path.expanduser("~/.cache/puppeteer/chrome/*/chrome-linux64/chrome")))), None)
PAGE = "file://" + racine + "/tests/ui/_sortie/barre-pret.html"
res = []
def ok(nom, cond, detail=""):
    res.append(bool(cond)); print(("✅" if cond else "❌"), nom, ("— " + str(detail)[:500]) if (detail and not cond) else "")
def clics(q): return q.evaluate("window.__clics")
def barre(q): return q.locator('[data-barre-pret]')
def pastilles(q): return q.locator('[data-barre-pret] .fa-pastille').all_inner_texts()
def pastille_texte(q, frag): return [t for t in pastilles(q) if frag in t]
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
        def ouvrir(params, largeur=1150):
            q = b.new_context(viewport={"width": largeur, "height": 700}).new_page()
            err = []
            q.on("pageerror", lambda e: (err.append(str(e)), print("PAGEERROR:", str(e)[:200])))
            q.goto(PAGE + params); q.wait_for_function("window.__pret===true"); q.wait_for_timeout(300)
            return q, err
        # ---------- 1. non connecté ----------
        q, err = ouvrir("?etat=deconnecte")
        ok("NON CONNECTÉ : la barre est une région aria-label « État de l'appli », avec le bouton charte « Connexion à Bungie » et le texte gris exact", barre(q).get_attribute("role") == "region" and barre(q).get_attribute("aria-label") == "État de l'appli" and barre(q).locator('button[aria-label="Connexion à Bungie"]').count() == 1 and "pour lire vos personnages, votre inventaire et équiper vos builds." in barre(q).inner_text(), barre(q).inner_text()[:200])
        ok("NON CONNECTÉ : <RappelAppliPC /> est DANS la barre, poussé à droite (dernier élément, margin-left auto en inline)", q.evaluate("() => { const b = document.querySelector('[data-barre-pret]'); const r = b.querySelector('[data-rappel-appli-pc]'); if (!r) return false; const w = r.parentElement; return b.lastElementChild === w && w.style.marginLeft === 'auto'; }"), q.locator('[data-rappel-appli-pc]').count())   # ⚠️ CHANGÉ (15/12/2026, lot B, B4.4) : margin-left:auto se résout en px au computed style — on teste le style inline. / EN: auto resolves to px in computed style — check the inline style.
        barre(q).locator('button[aria-label="Connexion à Bungie"]').click()
        ok("NON CONNECTÉ : le clic lance la connexion (lancerConnexion)", clics(q) == ["connexion"], clics(q))
        ok("NON CONNECTÉ : pas de pastilles, pas de bouton « Détails »", q.locator('[data-barre-pret] .fa-pastille').count() == 0 and q.locator('[data-detail-barre]').count() == 0)
        q.context.close()
        # ---------- 2. connecté, tout prêt ----------
        q, err = ouvrir("?etat=pret&inv=pret")
        ok("PRÊT : pastilles exactes — « Test#1234 · connecté », « Données du jeu prêtes », « Inventaire chargé à 14:05 »", pastilles(q) == ["Test#1234 · connecté", "Données du jeu prêtes", "Inventaire chargé à 14:05"], pastilles(q))
        ok("PRÊT : boutons « Actualiser » et « Détails » (aria-expanded=false, aria-controls=detail-barre-pret), détail fermé", barre(q).locator('[data-actualiser-barre]').count() == 1 and q.locator('[data-detail-barre]').get_attribute("aria-expanded") == "false" and q.locator('[data-detail-barre]').get_attribute("aria-controls") == "detail-barre-pret" and q.locator("#detail-barre-pret").count() == 0)
        ok("PRÊT : le texte visible du bouton est « Détails » (pluriel — finitions b5, demande d'Ory)", q.locator('[data-detail-barre]').inner_text().strip() == "Détails", q.locator('[data-detail-barre]').inner_text())   # ⚠️ AJOUT (19/12/2026, lot B, finitions b5). / EN: ADDED (19/12/2026, finitions b5).
        barre(q).locator('[data-actualiser-barre]').click(); q.wait_for_timeout(300)
        ok("PRÊT : « Actualiser » appelle testerConnexion PUIS partage.charger()", clics(q) == ["actualiser", "charger-inventaire"], clics(q))
        barre(q).locator('[data-detail-barre]').click(); q.wait_for_timeout(300)
        ok("DÉTAIL : s'ouvre sur « Détails » — div.fa-encart #detail-barre-pret, tableau de 5 lignes (Compte, Données du jeu, Inventaire, Collections, Index des perks)", q.locator("#detail-barre-pret.fa-encart").count() == 1 and q.locator("#detail-barre-pret").get_attribute("class") == "fa-encart" and q.locator("#detail-barre-pret tr").count() == 5 and [r.locator("th").inner_text() for r in q.locator("#detail-barre-pret tr").all()] == ["Compte", "Données du jeu", "Inventaire", "Collections", "Index des perks"], q.locator("#detail-barre-pret").inner_text()[:200])   # ⚠️ CHANGÉ (15/12/2026, lot B, B4.4) : inner_text d'une ligne sépare les cellules par des tabulations — on lit le th. / EN: row inner_text separates cells with tabs — read the th.
        q.context.close()
        # ---------- 3. données absentes ----------
        q, err = ouvrir("?etat=absent&inv=attente")
        ok("ABSENT : pastilles « Données du jeu absentes » (attente) + « Inventaire en attente », bouton « Charger les données du jeu »", pastille_texte(q, "Données du jeu absentes") == ["Données du jeu absentes"] and pastille_texte(q, "Inventaire en attente") == ["Inventaire en attente"] and barre(q).locator('[data-charger-donnees]').count() == 1 and barre(q).locator('[data-charger-donnees]').inner_text() == "Charger les données du jeu", pastilles(q))
        barre(q).locator('[data-charger-donnees]').click()
        ok("ABSENT : « Charger les données du jeu » déclenche le chargement (setDemandeManifest)", clics(q) == ["charger-donnees"], clics(q))
        q.context.close()
        # ---------- 4. téléchargement en cours : détail OUVERT tout seul ----------
        q, err = ouvrir("?etat=chargement&inv=pret")
        ok("CHARGEMENT : pastille « Données du jeu · Téléchargement des données du jeu (français)… · 12 / 34 Mo »", pastille_texte(q, "Données du jeu · ") == ["Données du jeu · Téléchargement des données du jeu (français)… · 12 / 34 Mo"], pastilles(q))
        ok("CHARGEMENT : le détail s'est OUVERT TOUT SEUL (aria-expanded=true, #detail-barre-pret visible)", q.locator('[data-detail-barre]').get_attribute("aria-expanded") == "true" and q.locator("#detail-barre-pret").is_visible())
        ok("CHARGEMENT : paragraphe exact en tête du détail + « Annuler le chargement » à droite", q.locator("[data-paragraphe-telechargement]").count() == 1 and q.locator("[data-paragraphe-telechargement]").inner_text() == "Les données du jeu (environ 200 Mo la première fois, puis seulement les mises à jour) se chargent maintenant. Sans elles, l'appli ne peut pas afficher correctement vos objets : noms, icônes, perks et scores." and q.locator("[data-annuler-chargement]").count() == 1 and q.locator("[data-annuler-chargement]").inner_text() == "Annuler le chargement", q.locator("#detail-barre-pret").inner_text()[:300])
        ok("CHARGEMENT : étapes déjà passées suivies de « ✓ » dans la ligne Données du jeu", q.locator("[data-etapes-passees] li").all_inner_texts() == ["✓ Vérification des données du jeu…"], q.locator("[data-etapes-passees]").all_inner_texts() if q.locator("[data-etapes-passees]").count() else [])
        q.locator("[data-annuler-chargement]").click(); q.wait_for_timeout(200)
        ok("ANNULER : clic transmis (demandeAnnulation)", clics(q) == ["annuler-chargement"], clics(q))
        q.evaluate("window.__barre.maj({ etatManifest: { etat: 'absent', etape: null, erreur: null } })"); q.wait_for_timeout(300)
        ok("APRÈS ANNULATION : paragraphe exact « Chargement annulé… » + « Charger les données du jeu », pastille « Données du jeu absentes »", q.locator("[data-paragraphe-annule]").count() == 1 and q.locator("[data-paragraphe-annule]").inner_text() == "Chargement annulé. Sans les données du jeu, l'appli ne peut pas afficher correctement vos objets." and q.locator("[data-paragraphe-annule]").locator("..").locator('[data-charger-donnees]').count() == 1 and pastille_texte(q, "Données du jeu absentes") == ["Données du jeu absentes"], q.locator("#detail-barre-pret").inner_text()[:300])
        q.context.close()
        # ---------- 5. simple lecture du cache : détail PAS ouvert tout seul ----------
        q, err = ouvrir("?etat=cache&inv=pret")
        ok("CACHE (étape « Vérification… », pas un téléchargement) : le détail NE s'ouvre PAS tout seul", q.locator('[data-detail-barre]').get_attribute("aria-expanded") == "false" and q.locator("#detail-barre-pret").count() == 0)
        barre(q).locator('[data-detail-barre]').click(); q.wait_for_timeout(200)
        ok("CACHE : « Détails » ouvre le détail manuellement", q.locator('[data-detail-barre]').get_attribute("aria-expanded") == "true" and q.locator("#detail-barre-pret").count() == 1)
        q.context.close()
        # ---------- 6. erreur ----------
        q, err = ouvrir("?etat=erreur&inv=erreur")
        ok("ERREUR : pastilles « Données du jeu : échec » + « Inventaire : échec », bouton « Réessayer »", pastille_texte(q, "Données du jeu : échec") == ["Données du jeu : échec"] and pastille_texte(q, "Inventaire : échec") == ["Inventaire : échec"] and barre(q).locator('[data-reessayer-donnees]').inner_text() == "Réessayer", pastilles(q))
        barre(q).locator('[data-reessayer-donnees]').click()
        ok("ERREUR : « Réessayer » relance le chargement", clics(q) == ["charger-donnees"], clics(q))
        q.context.close()
        # ---------- 7. simulations + inventaire périmé ----------
        q, err = ouvrir("?etat=simulations&inv=perime")
        ok("SIMULATIONS : pastille « 2 simulation(s) active(s) » + « Voir » ; inventaire périmé « Inventaire à relire… »", pastille_texte(q, "simulation(s) active(s)") == ["2 simulation(s) active(s)"] and pastille_texte(q, "Inventaire à relire…") == ["Inventaire à relire…"] and barre(q).locator('[data-voir-simulations-barre]').inner_text() == "Voir", pastilles(q))
        barre(q).locator('[data-voir-simulations-barre]').click()
        ok("SIMULATIONS : « Voir » appelle voirSimulations()", clics(q) == ["voir-simulations"], clics(q))
        q.context.close()
        # ---------- 8. erreur de lecture du compte : FA-RES-01 + bouton d'action « Réessayer » (finitions 18/12, défaut B7) ----------
        # ⚠️ AJOUT (18/12/2026, lot B, finitions) : coupure réseau (fetch en échec) sur le chemin du compte → FA-RES-01 (et PAS FA-APP-00) avec le bouton « Réessayer » du catalogue ; le clic relance la même lecture que « Actualiser ». / EN: network cut on the account path → FA-RES-01 with the "Réessayer" action button; click re-runs the same read as "Actualiser".
        q, err = ouvrir("?etat=pret&inv=pret")
        q.evaluate("window.__barre.maj({ erreurTest: 'Failed to fetch' })"); q.wait_for_timeout(300)
        barre(q).locator('[data-detail-barre]').click(); q.wait_for_timeout(300)
        msg = q.locator('#detail-barre-pret [data-code-defaut="FA-RES-01"]')
        ok("ERREUR COMPTE : le détail affiche FA-RES-01 « Impossible de joindre Bungie. Vérifiez votre connexion Internet ; si elle fonctionne, les serveurs de Bungie ont peut-être un souci. » (pas FA-APP-00) avec « Détail technique » = Failed to fetch", msg.count() == 1 and "Impossible de joindre Bungie. Vérifiez votre connexion Internet ; si elle fonctionne, les serveurs de Bungie ont peut-être un souci." in msg.inner_text() and "Failed to fetch" in (q.locator('#detail-barre-pret [data-detail-technique]').text_content() or ""), q.locator("#detail-barre-pret").inner_text()[:300] if q.locator("#detail-barre-pret").count() else "détail fermé")   # ⚠️ CHANGÉ (18/12/2026, finitions) : <details> fermée → inner_text vide, on lit text_content. / EN: closed <details> → inner_text empty, read text_content.
        btn = msg.locator("button.fa-eq", has_text="Réessayer")
        ok("ERREUR COMPTE : « Vos builds enregistrés restent disponibles. » et l'action « Réessayer » sont inchangés", "Vos builds enregistrés restent disponibles." in msg.inner_text() and btn.count() == 1, msg.inner_text()[:300])
        ok("ERREUR COMPTE : le bouton d'action « Réessayer » (BoutonEquerre) est affiché dans le message FA-RES-01", btn.count() == 1, msg.inner_text()[:200])
        btn.click(); q.wait_for_timeout(300)
        ok("ERREUR COMPTE : « Réessayer » relance la même lecture que « Actualiser » (onActualiser)", "actualiser" in clics(q), clics(q))
        q.context.close()
        # ---------- 9. inventaire en erreur réseau : FA-RES-01 + « Réessayer » (finitions b2, 18/12) ----------
        # ⚠️ AJOUT (18/12/2026, lot B, finitions b2, recette) : partage en état « erreur » avec une TypeError « Failed to fetch » → ligne Inventaire du détail : FA-RES-01 AVEC le bouton d'action « Réessayer » (button.fa-eq) ; le clic appelle partage.charger(). / EN: inventory in network-error state → FA-RES-01 WITH the "Réessayer" action button; click calls partage.charger().
        q, err = ouvrir("?etat=pret&inv=pret")
        q.evaluate("window.__barre.maj({ inv: 'erreur', errInv: 'Failed to fetch' })"); q.wait_for_timeout(300)
        barre(q).locator('[data-detail-barre]').click(); q.wait_for_timeout(300)
        ligne_inv = q.locator("#detail-barre-pret tr", has_text="Inventaire")
        msg_inv = ligne_inv.locator('[data-code-defaut="FA-RES-01"]')
        ok("ERREUR RÉSEAU INVENTAIRE : la ligne Inventaire affiche FA-RES-01 « Impossible de joindre Bungie. Vérifiez votre connexion Internet ; si elle fonctionne, les serveurs de Bungie ont peut-être un souci. »", msg_inv.count() == 1 and "Impossible de joindre Bungie. Vérifiez votre connexion Internet ; si elle fonctionne, les serveurs de Bungie ont peut-être un souci." in msg_inv.inner_text(), ligne_inv.inner_text()[:300])
        btn_inv = msg_inv.locator("button.fa-eq", has_text="Réessayer")
        ok("ERREUR RÉSEAU INVENTAIRE : le bouton d'action « Réessayer » (BoutonEquerre) est présent dans le message FA-RES-01 de la ligne Inventaire", btn_inv.count() == 1, msg_inv.inner_text()[:200])
        btn_inv.click(); q.wait_for_timeout(300)
        ok("ERREUR RÉSEAU INVENTAIRE : « Réessayer » appelle partage.charger()", "charger-inventaire" in clics(q), clics(q))
        q.context.close()
        # ---------- 10. retour à la ligne à 800 px ----------
        q, err = ouvrir("?etat=pret&inv=pret", largeur=800)
        q.wait_for_timeout(400)
        ok("800 px : la barre passe à la ligne (flexWrap) sans défilement horizontal", q.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), q.evaluate("document.documentElement.scrollWidth"))
        q.context.close()
        ok("aucune erreur JavaScript", not any(err), err[:3])
        b.close()
except Exception:
    traceback.print_exc(); res.append(False)
print(f"\n{sum(res)}/{len(res)} contrôles réussis"); sys.exit(0 if all(res) else 1)
