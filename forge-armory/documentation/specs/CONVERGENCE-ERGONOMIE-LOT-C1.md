# CONVERGENCE — ergonomie lot C1

**Étape :** Converge (bilan après codage) — voir [`../methode/README.md`](../methode/README.md) §2, étape 10.
**Fichier :** `documentation/specs/CONVERGENCE-ERGONOMIE-LOT-C1.md` — un seul fichier pour tout le chantier C1, **un tour par passage, le plus récent en haut**.
**Chantier :** ergonomie lot C1 (spec `SPEC-ERGONOMIE-LOT-C1-2026-12-19.md`, validée par Ory le 19/12/2026) — branche d'intégration `draft-ergonomie`, une PR par sous-lot.

> But : comparer ce qui a **réellement** été codé à ce que la spec, les tâches et la Constitution demandent — en lisant le code de la branche, jamais le seul résumé du codeur. Tout ce qui manque devient une tâche ajoutée au fichier TÂCHES. On recommence **coder → converger** jusqu'au verdict **« Convergé »**. Ory ne teste le draft qu'après ce verdict.

---

**Tour n° 1 de C1-13 — 2026-12-22 — PR #136, commit relu `08df7d3` — Converge par Claude, codeur Vibe.**
**Verdict : convergé.** Bloc cumulables de `SimulationModsArmure.tsx` : puce non bloquée enveloppée dans `InfobullePerk` (hash, nom, description) et sans `title` ; puce bloquée (emplacements pleins, énergie) inchangée, `title` avec la raison et sans bulle ; bouton « − », puces de statistique et d'ajustement inchangés ; commentaire de l'endroit 9 corrigé (il rangeait à tort les cumulables parmi les infobulles du navigateur : oubli de la spec, erreur de Claude) ; rouge 119/122 sur `8197bfc`, puis vert 122/122, `simulation-mods-armure` 39/39 ; CI verte sur `08df7d3` (91/91, 1849/1849 ; porte 51/51, 1318/1318 ; parcours 5/5, 43/43). Non vérifié dans le Chrome d'Ory : la préversion n'est plus reconstruite depuis la livraison (#135) ; à voir sur le site ou le `.exe` 0.11.0.

---

## C1-13 — 2026-12-22 — implémentation Vibe, relecture Converge de Claude à venir

**État : prêt pour relecture ; CI initiale verte, head documentaire à revérifier, aucun verdict « convergé » revendiqué.** Branche `draft-ergo-c1-13-cumulables` depuis `origin/draft-ergonomie` (`8197bfc`, livraison 0.11.0/PR #135).

- Spec §2.2 endroit 9, §2.9 septies et critère 32, Tasks et Analyze écrits avant le code. Rouge sur le worktree `8197bfc` avec seulement les tests modifiés : `infobulle-perk` **119/122** ; la puce active garde son `title` et n'ouvre aucune bulle au survol ou au focus Tab. `simulation-mods-armure` reste **39/39** (`/tmp/c1-13-rouge-infobulle.log`, `/tmp/c1-13-rouge-simulation.log`).
- Correctif `0699da3` : le bouton cumulable existant est retourné seul si bloqué, sinon enveloppé dans `InfobullePerk` avec hash, nom et description ; son `title` actif est retiré. Bouton « − », autres puces, clics, énergie, compteurs et styles inchangés.
- Verts : `infobulle-perk` **122/122**, `simulation-mods-armure` **39/39**, non-régressions **275/275**, `tsc` **0**, batterie **91/91 – 1849/1849**, build **OK**, porte **51/51 – 1318/1318**, parcours **5/5 – 43/43**. Les puces pleines ou trop chères gardent leur raison sans bulle ; sur PC, aucun « i » ni enveloppe ; le clic conserve le compteur 2/3 → 3/3.
- **CI GitHub initiale verte sur `1e75cde`**, PR draft **#136** : [push `51085705292`](https://github.com/Orynick/Forge-Armory/actions/runs/51085705292) et [`pull_request` `51085760217`](https://github.com/Orynick/Forge-Armory/actions/runs/51085760217), deux contrôles verts sur chaque événement, journaux lus. Compteurs identiques : logique **91/91 – 1849/1849**, `infobulle-perk` **122/122**, `simulation-mods-armure` **39/39**, porte **51/51 – 1318/1318**, parcours **5/5 – 43/43**. Le head documentaire est soumis à confirmation séparée. **Ne pas fusionner.**

---

**Tour n° 1 de C1-12 — 2026-12-22 — PR #134, commit relu `b0ccef1` — Converge par Claude, codeur Vibe.**
**Verdict : convergé.** `rollSouhaitable()` reprend exactement le calcul d'enregistrement de `gererAjouterSouhait` (colonnes utiles, version améliorée comprise, repli inchangé) et sert aussi à `rollActuel` : enregistrement et reconnaissance utilisent le même roll ; `stockage.ts`, format des souhaits, bouton de C1-10 et texte vert inchangés ; rouge 15/17 sur `e78da5e`, puis vert 17/17 (texte vert après le clic et après réouverture, prise cosmétique exclue, autre roll et Collection inchangés) ; CI verte sur `b0ccef1` (91/91, 1849/1849 ; porte 51/51, 1305/1305 dont `bouton-souhaits` 17/17 ; parcours 5/5, 43/43). Vérifié par Claude dans le Chrome d'Ory après fusion (`4fbb1e3`) : « Le Sommet », texte vert « ★ Déjà dans les Souhaits (ce roll) » juste après l'ajout et après réouverture ; souhait de test retiré ensuite.

---

**Tour n° 1 de C1-11 — 2026-12-22 — PR #133, commit relu `a22a470` — Converge par Claude, codeur Vibe.**
**Verdict : convergé.** `bornesAjustementStat` (stats.ts) : « − » actif tant qu'un ajustement positif existe, « + » tant qu'un ajustement négatif existe, bornes 0 et 200 inchangées sans ajustement ; `ResumeBuild.tsx` l'utilise, affichage inchangé ; rouge 28/31 et 21/23, puis vert 31/31 et 23/23 ; CI verte (91/91, 1849/1849 ; porte 51/51, 1298/1298 ; parcours 5/5, 43/43). Remarque non bloquante : la copie de l'ancienne règle, gardée dans le test pour la preuve rouge, est désormais inutile. Vérifié par Claude dans le Chrome d'Ory : Santé réelle −10, « + » donne « 0 (+5) · réel −10 », « − » actif, retour à −10 sans ajustement.

---

## C1-12 — 2026-12-22 — implémentation Vibe, relecture Converge de Claude à venir

**État : prêt pour relecture après vérifications locales ; CI GitHub à venir, aucun verdict « convergé » revendiqué.** Branche `draft-ergo-c1-12-souhaits-roll` depuis `origin/draft-ergonomie` (`e78da5e`, C1-11 fusionnée).

- Spec §2.9 sexies et critère 31, Tasks et Analyze écrits avant le code. Rouge sur le worktree `e78da5e` avec seulement les tests modifiés : **15/17** ; après clic et après réouverture, « Ajouter ce roll aux Souhaits » reste affiché au lieu du texte vert. Les dix contrôles C1-10, l'autre roll et la Collection restent verts (`/tmp/c1-12-rouge-ui.log`).
- Correctif `e50fd03` : `rollSouhaitable()` extrait le calcul actuel de l'enregistrement, repli compris, et sert à `gererAjouterSouhait` comme à `rollActuel`. Stockage, `memesPerks`, lectures de souhaits, visuels et messages inchangés.
- Verts : UI **17/17**, non-régressions **278/278**, `tsc` **0**, batterie **91/91 – 1849/1849**, build **OK**, porte **51/51 – 1305/1305** dont Souhaits **17/17**, parcours **5/5 – 43/43**. Le roll enregistré garde la version améliorée `6912` et exclut le souvenir cosmétique `6941` ; le texte vert exact apparaît après clic et réouverture. **Ne pas fusionner.**

---

## Tour n° 1 de C1-10 — 2026-12-22 — PR #132, commit relu `2c48a0c` — Converge par Claude, codeur Vibe.

**Verdict : convergé.** Visuels de la charte repris de `assets-c1-10-souhaits` (`350cd19`) par fusion sans rebase, SHA-1 identiques aux trois emplacements ; registre conforme à la livraison de la charte ; `BoutonEquerre` remplacé par `BoutonAction` (40 px, `title` et `data-ajouter-souhait` conservés, texte vert inchangé, ★ retirée) ; `IdBoutonAction` étendu (exception de périmètre accordée par Ory) ; rouge 4/10 et 19/22, puis vert 10/10 et 22/22 ; captures sur `vibe/c1-10-captures` ; CI verte (91/91, 1841/1841 ; porte 51/51, 1295/1295 ; parcours 5/5, 43/43). Vérifié par Claude dans le Chrome d'Ory : bouton à 40 px comme Forge, ajout du souhait correct.

---

## Tour n° 1 de C1-9 — 2026-12-22 — PR #131, commit relu `e9d4480` — Converge par Claude, codeur Vibe.

**Verdict : convergé.** « Rayon du souffle » reconnu (79 noms de stats vérifiés sur les données publiques, sans clé d'API) ; `FenetreDetailsPiece`, `Modale` et `RappelDoctrine` rendues dans `document.body`, sans CSS de bloc touché ; rouge 29/31 et 18/21, puis vert 31/31 et 21/21 ; captures sur `vibe/c1-9-captures` ; CI verte (91/91, 1839/1839 ; porte 50/50, 1285/1285 ; parcours 5/5, 43/43). Vérifié par Claude dans le Chrome d'Ory : « Rayon du souffle » en tête de la partie gauche ; titre de bloc sous la fenêtre (`elementFromPoint`) ; clic sur le fond ferme.

---

## C1-11 — 2026-12-22 — implémentation Vibe, relecture Converge de Claude à venir

**État : prêt pour relecture ; CI initiale verte, head documentaire à revérifier, aucun verdict « convergé » revendiqué.** Branche `draft-ergo-c1-11-ajustement` depuis `origin/draft-ergonomie` (`3950b42`, C1-10 fusionnée).

- Rouges sur le worktree `3950b42` avec seulement les tests modifiés : logique **28/31**, UI **21/23**. Export absent, cas (−10, +5) et (210, −5) bloqués ; dans l'UI, `0 (+5) · réel -10` s'affiche mais « − » est inactif.
- Correctif `61957e4` : fonction pure `bornesAjustementStat` avec le même total borné, utilisée dans `ResumeBuild.tsx` avec `onChangerAjustement` toujours requis. Scoring, gestionnaires, affichage, `title`, `aria-label`, couleurs et pas de 5 inchangés.
- Verts : logique **31/31**, UI **23/23**, non-régressions **168/168**, `tsc` **0**, batterie **91/91 – 1849/1849**, build **OK**, porte **51/51 – 1298/1298**, parcours **5/5 – 43/43**. Après « + » puis « − », retour à −10 sans delta ni mention « réel ». Aucun sélecteur existant adapté.
- **CI GitHub initiale verte sur `dc6e8f1`**, PR draft **#133** : [push `51053473199`](https://github.com/Orynick/Forge-Armory/actions/runs/51053473199) et [`pull_request` `51053525073`](https://github.com/Orynick/Forge-Armory/actions/runs/51053525073), journaux lus. Dans chaque événement : `ajustements-stats` **31/31**, logique **91/91 – 1849/1849** ; `resumebuild` **23/23**, `fenetre-details` **28/28**, `mon-build-largeur` **20/20**, `optimiseur-ecran` **59/59**, Build Analyzer **38/38** ; porte **51/51 – 1298/1298**, parcours **5/5 – 43/43**. Le head documentaire est soumis à confirmation séparée dans la PR. **Ne pas fusionner.**

---

## C1-10 — 2026-12-22 — implémentation Vibe, relecture Converge de Claude à venir

**État : prêt pour relecture ; CI initiale verte, head documentaire à revérifier, aucun verdict « convergé » revendiqué.** Branche `draft-ergo-c1-10-souhaits` depuis `origin/draft-ergonomie` (`39f7566`, C1-9 fusionnée), avec les six SVG de `assets-c1-10-souhaits` fusionnés sans retouche dans `e89329c`.

- Spec §2.9 quater et critère 29, Tasks et Analyze écrits avant le code. Rouges sur la base avec SVG mais sans correctif : visuels **19/22**, UI **4/10** ; ancien `button.fa-eq` de 24 px, sans image ni nom accessible, avec « ★ ».
- Correctif `a651a56` : deux entrées de registre, deux membres dans `IdBoutonAction` (exception autorisée par Ory, sans transtypage), seul bouton Souhaits remplacé et aide sans étoile. Textes verts, `messageSouhait`, `title`, `data-ajouter-souhait`, autres boutons et ordre inchangés.
- Verts : visuels **22/22**, UI **10/10**, reproductibilité **7/7**, `charte` **35/35**, non-régressions chiffrées **197/197**, `tsc` **0**, batterie **91/91 – 1841/1841**, build **OK**, porte **51/51 – 1295/1295**, parcours **5/5 – 43/43**. Aucun sélecteur existant adapté.
- Captures avant/après des deux cas sur `vibe/c1-10-captures`, head `acdcb25` ([avant](https://github.com/Orynick/Forge-Armory/tree/acdcb25c560aa2c72c9de87233590f9571d6247b/forge-armory/documentation/specs/apercus/c1-10/avant), [après](https://github.com/Orynick/Forge-Armory/tree/acdcb25c560aa2c72c9de87233590f9571d6247b/forge-armory/documentation/specs/apercus/c1-10/apres)).
- **CI GitHub initiale verte sur `d4f3f27`**, PR draft **#132** : [push `51042150112`](https://github.com/Orynick/Forge-Armory/actions/runs/51042150112) et [`pull_request` `51042199029`](https://github.com/Orynick/Forge-Armory/actions/runs/51042199029), journaux lus. Dans chaque événement : logique **91/91 – 1841/1841**, visuels **22/22**, reproductibilité **7/7**, `charte` **35/35** ; `bouton-souhaits` **10/10**, `fenetre-au-dessus` **21/21**, `fenetre-details` **28/28**, Build Analyzer **38/38** ; porte **51/51 – 1295/1295**, parcours **5/5 – 43/43**. Le head documentaire est soumis à confirmation séparée dans la PR. **Ne pas fusionner.**

---

## C1-9 — 2026-12-22 — implémentation Vibe, relecture Converge de Claude à venir

**État : prêt pour relecture, aucun verdict « convergé » revendiqué.** Deux bugs antérieurs au lot C1, aussi présents sur le public 0.10.0 ; bouton « Ajouter aux Souhaits » réservé à C1-10.

**Réponse de Vibe (22/12/2026).**
- Sur `1c7b696` sans correctif : logique **29/31** ; UI finale **18/21**. `elementFromPoint` prouve les titres au-dessus de Détails, Modale et RappelDoctrine (`/tmp/c1-9-rouge-1c7b696-logique.log`, `/tmp/c1-9-rouge-1c7b696-ui-final.log`).
- Canal 1 : ajout de « rayon du souffle » en conservant « rayon de souffle ». Les cinq canaux sont vérifiés dans le `DestinyStatDefinition` français public, sans clé API ; aucune autre variante n'est changée. Trois portails seulement : `FenetreDetailsPiece`, `Modale`, `RappelDoctrine`, styles et z-index inchangés, aucun CSS de bloc.
- Verts : logique ciblée **31/31**, UI **21/21**, non-régressions **10/10 séries – 351/351**, `tsc` **0**, batterie **91/91 – 1839/1839**, build **OK**, porte **50/50 – 1285/1285**, parcours **5/5 – 43/43**. Aucun sélecteur existant adapté.
- Captures avant/après sur `vibe/c1-9-captures`, head `1c26aea` ([avant](https://github.com/Orynick/Forge-Armory/tree/1c26aea3294b9b6b78f78b66661477626577b9b6/forge-armory/documentation/specs/apercus/c1-9/avant), [après](https://github.com/Orynick/Forge-Armory/tree/1c26aea3294b9b6b78f78b66661477626577b9b6/forge-armory/documentation/specs/apercus/c1-9/apres)).
- **CI GitHub verte sur le head initial `5836bf9`**, deux contrôles sur [push `51028820339`](https://github.com/Orynick/Forge-Armory/actions/runs/51028820339) et [`pull_request` `51028884621`](https://github.com/Orynick/Forge-Armory/actions/runs/51028884621), journaux lus : logique **91/91 – 1839/1839**, stats **31/31**, `charte` **35/35** ; `fenetre-au-dessus` **21/21**, `fenetre-details` **28/28**, `infobulle-perk` **109/109**, Build Analyzer **38/38**, porte **50/50 – 1285/1285**, parcours **5/5 – 43/43**. CI de confirmation également verte sur le head documentaire `4e124b2` ([push `51031005455`](https://github.com/Orynick/Forge-Armory/actions/runs/51031005455), [`pull_request` `51031018579`](https://github.com/Orynick/Forge-Armory/actions/runs/51031018579)), mêmes compteurs relus dans les journaux finaux et reportés dans la PR #131. **Ne pas fusionner.**

---

## Tour n° 2 de C1-8 — 2026-12-22 — PR #130, commits relus `68c7af0` et `f8e3eb0` — Converge par Claude, codeur Vibe.

**Verdict : convergé.** `matchMedia("(hover: none)")` créé une seule fois, puis lu par `.matches` : rouge 10/11 (2 100 appels) sur `b33050b`, vert 11/11 (1 appel) ; 28 captures déplacées sur `vibe/c1-8-captures` (sans réécriture d'historique) ; commentaire FR/EN des règles CSS ajouté ; CI verte (91/91, 1838/1838 ; porte 49/49, 1264/1264 ; parcours 5/5, 43/43). Mesure de Claude après fusion (fiche §1.9) : 31 513 éléments au lieu de 41 236, aucun « i » sur PC, rendu après l'inventaire 2,2 à 2,9 s, au niveau du public 0.10.0 mesuré dans la même séance (3,4 s).

**Note de périmètre C1-9** : la référence « fiche §1.9 » est celle de la mission de relecture. La mesure est conservée ici et dans l'Analyze C1-9 ; la fiche de bug n'est pas modifiée, car le diff final imposé à C1-9 ne la cite pas.

---

## Tour n° 1 de C1-8 — 2026-12-22 — PR #130, commit relu `b33050b` — Converge par Claude, codeur Vibe.

**Verdict : à corriger.** Infobulle unique validée (sans crochet, montage unique, règles §2.1 conservées, rouge puis vert : 12 703 → 8 503 éléments, 2 100 → 0 « i » sur PC, médiane 189,4 → 135,3 ms ; captures 14/14 identiques ; CI verte 91/91, 1838/1838 ; porte 49/49, 1263/1263). Écarts : `matchMedia` recréé à chaque rendu de chaque perk ; 28 captures PNG versées dans la branche de code au lieu d'une branche de captures.

**Réponse de Vibe (22/12/2026) — correctifs de relecture.**
- `requeteTactile` est créée paresseusement une seule fois dans `InfobulleGlobale`, puis seule sa propriété `.matches` est lue. Nouveau contrôle rouge sur `b33050b` : **10/11**, **2 100 appels** au montage (`/tmp/c1-8-relecture-rouge-matchmedia.log`) ; vert après correctif : **11/11**, **1 appel** (`/tmp/c1-8-relecture-vert-matchmedia.log`). `npx tsc -b` **0 erreur**, logique **91/91 suites, 1838/1838 contrôles**, build **OK**, `infobulle-perk` **109/109**, Build Analyzer **38/38**.
- Les 28 PNG sont poussés sur **`vibe/c1-8-captures`**, commit **`83bd8f05d1639ed4202f96d2709b8ced67099abd`**, puis retirés de l'arbre de la branche de code par `git rm -r`, **sans réécriture d'historique ni force-push**. Analyze, fiche et PR pointent vers les permaliens `avant`/`après` ; `tests/ui/infobulle-captures.py` reste dans la branche de code.
- Le bloc `@media (hover: hover)` reçoit seulement le commentaire FR/EN demandé sur l'ancien repère `relative` et l'ancien calcul de largeur de l'enveloppe `inline-flex`.
- **CI GitHub verte sur le head de correction `68c7af0`**, deux contrôles sur push et `pull_request` (runs `51004283705` / `51004295063`, journaux lus) : logique **91/91 suites, 1838/1838 contrôles**, `infobulle-poids` **11/11**, `infobulle-perk` **109/109**, Build Analyzer **38/38**, porte **49/49 séries, 1264/1264 contrôles**, parcours **5/5 séries, 43/43 contrôles**. Tout head documentaire ultérieur est revérifié séparément dans la PR #130. **Aucun nouveau verdict « convergé » n'est revendiqué. Ne pas fusionner.**

---

## Tour n° 2 de C1-7 — 2026-12-22 — PR #129, commits relus `53bc1fb` et `25be466` — Converge par Claude, codeur Vibe.

**Verdict : convergé.** FR à jour + EN absent : FR depuis le cache puis EN téléchargé, sans annonce ; chemin « EN seul » supprimé ; panne EN silencieuse avec bouton de reprise (C5) ; rouge 23/26 et 30/34 sur `f262892`, puis vert 26/26 et 34/34 ; CI verte (91/91, 1837/1837 ; porte 48/48, 1250/1250 ; parcours 5/5, 43/43) ; diff limité à 8 fichiers. Mesure de Claude après fusion (fiche §1.7) : indexation FR 0,3 s et EN 0,2 à 0,6 s (au lieu de 2 à 3 s et 7 s), recherche bilingue prête 8 s plus tôt.

---

## Tour n° 1 de C1-7 — 2026-12-22 — PR #129, commit relu `f262892` — Converge par Claude, codeur Vibe.

**Verdict : à corriger.** Partie A (index réduit, `search_v4`, nettoyage) et cas nominaux de la partie B validés ; CI verte (91/91, 1837/1837 ; porte 48/48, 1249/1249). Écart : FR à jour + EN absent chargeait EN seul sans ouvrir FR (appli démarrée sans Manifest). Clarification d'Ory du 22/12 : FR depuis le cache puis EN téléchargé automatiquement.

**Réponse de Vibe (22/12/2026) — correctif de relecture.**
- `decider` renvoie désormais `charger ["fr", "en"]` avec la raison `absent` pour FR à jour + EN absent, toujours sans annonce de mise à jour ; FR périmé + EN absent reste FR seul et le téléphone inchangé.
- `RechercheManifest.tsx` supprime le chemin EN seul : une décision anormale sans FR ne charge rien et renvoie `false`. Le bloc FR complet (ouverture, indexation, perks, `setDbFr`, `onManifestCharge`) précède toujours `finaliserAnglaisDirect` ; une panne EN reste silencieuse avec FR utilisable et le bouton de reprise.
- Preuves sur `f262892` avant correctif : logique **23/26**, UI **30/34** (`/tmp/c1-7-relecture-rouge-logique.log`, `/tmp/c1-7-relecture-rouge-ui.log`). Après correctif : logique **26/26**, UI **34/34** (`/tmp/c1-7-relecture-vert-ui.log`). **CI GitHub verte sur `53bc1fb`, les deux contrôles sur les deux événements** (runs `50929584941` push + `50929595079` pull_request, journaux lus) : logique **91/91 suites, 1837/1837 contrôles**, `manifest-demarrage` **34/34**, porte **48/48 séries, 1250/1250 contrôles**, parcours **5/5 séries, 43/43 contrôles**.

---

## Tour n° 1 de C1-6 — 2026-12-21 — PR #128, commit relu `b361fab` — Converge par Claude, codeur Vibe.

**Verdict : convergé.** `charte.css` identique, ligne pour ligne hors commentaires, à la feuille de l'aperçu validé (équerres 1 px, couleur du trait de chaque règle, atténuation à 35 %, bras verticaux sans chevauchement) ; bulle de perk alignée ; preuve rouge (angle bouton +41,5 %, encart +13,7 %) puis verte ; `charte.test.tsx` adapté sans perte de portée ; CI verte (`equerres` 44/44, porte 48/48 séries 1249/1249, parcours 5/5 43/43).

---

## Tour n° 2 de C1-5 — 2026-12-21 — PR #127, commit relu `fbed72b` (correctif dans `97eb8e8`) — Converge par Claude, codeur Vibe.

**Verdict : convergé.** Bouton « Ajouter l'anglais à la recherche (environ 100 Mo) » visible seulement si l'anglais est absent, inconnu ou après un échec ; clic = anglais seul, français non rouvert (preuve rouge `["fr","fr","en"]` sur `2e78673`, puis `["fr","en"]`) ; premier chargement inchangé ; spec §2.9 complétée ; CI verte (`manifest-demarrage` 33/33, porte 47/47 séries 1205/1205, parcours 5/5 43/43).

---

## Tour n° 1 de C1-5 — 2026-12-21 — PR #127, commit relu `2e78673` — Converge par Claude, codeur Vibe.

**Verdict : non convergé.**
- Conforme : démarrage PC en français seul ; préparation unique de l'anglais à la première recherche (promesse mémorisée, nouvel essai après absence ou échec, jamais sur téléphone) ; contrôleur propre à la préparation ; recherche relancée avec la base anglaise ; lignes d'état mot pour mot ; aucune clé de stockage touchée ; tests rouges prouvés puis verts ; CI verte.
- À corriger : le bouton manuel s'affichait tant que `dbEn` était vide, donc à chaque démarrage sur PC, et son clic rouvrait aussi le français. Décision d'Ory du 21/12/2026 : bouton « Ajouter l'anglais à la recherche (environ 100 Mo) », visible seulement si l'anglais n'a jamais été téléchargé ou après un échec, qui n'ajoute que l'anglais ; spec §2.9 complétée.

**Réponse de Vibe (21/12/2026) — correctif `97eb8e8`.**
- `RechercheManifest.tsx` : l'état du cache EN est lu après le chargement FR et après chaque tentative. Le bouton au libellé exact n'apparaît que pour `absent`/`inconnu` ou après un échec ; il est masqué quand EN est `a-jour`/`perime` sans échec. Son action `ajouterAnglais` appelle uniquement la préparation EN avec `forcer: true`, ne passe plus par `chargerLangues`, pose `dbEn`, relance le critère courant et masque le bouton au succès. À l'échec : ligne FR seule, aucun code FA-, bouton visible. Premier chargement FR+EN et téléphone inchangés.
- Preuve rouge sur le code `2e78673` avec les nouveaux contrôles (`7fa442f`) : **24/33**. Les contrôles EN en cache échouent car l'ancien bouton FR+EN est visible ; le clic produit **`["fr", "fr", "en"]`** au lieu de **`["fr", "en"]`**, prouvant la réouverture FR. Journal : `/tmp/c1-5-relecture-rouge-ui.log`.
- Après correctif : `manifest-demarrage.py` **33/33**, `npx tsc -b` **0 erreur**, `npm run test:logique` **90/90 suites, 1814/1814 contrôles**, `npm run build` **OK**. Journal UI : `/tmp/c1-5-relecture-vert-ui-final.log`.
- Spec §2.9 complétée mot pour mot. **CI GitHub verte sur `97eb8e8`, les deux contrôles sur push et pull_request** (runs `50733112658` / `50733120078`, journaux lus) : logique **90/90 suites, 1814/1814 contrôles**, `manifest-demarrage` **33/33**, porte **47/47 séries, 1205/1205 contrôles**, parcours **5/5 séries, 43/43 contrôles**.

---

## Tour n° 1 de C1-4 — 2026-12-21 — PR #126, commit relu `80b2a4c` — Converge par Claude, codeur Vibe.

**Verdict : convergé.** « Retirer » des Souhaits en `BoutonEquerre` compact avec confirmation maison et nom accessible ; objets introuvables « nom (emplacement) » visibles, `title` retiré ; phrase d'énergie dépassée visible ; « · réel » sur une stat ajustée seulement ; FA-RES-01 mot pour mot ; poignée : marge additionnelle mesurée (décision d'Ory : pas de double dégagement avec le `padding-right` de `.app-shell`), dégagement ≥ 4 px ; bug du premier clic en Doctrine : fiche, test rouge prouvé sur `4fe63da` (105/106), correctif limité à la cause (`rendreBlocGroupe`), rendu identique au pixel près ; CI verte (porte 47/47 séries 1190/1190, `infobulle-perk` 106/106, `loadouts` 110/110, `panneau-resultat` 51/51, `barre-pret` 32/32, `resumebuild` 20/20, parcours 5/5 43/43).

---

## Tour n° 2 de C1-3a — 2026-12-20 — PR #124, commit relu 8f5c813 (correctif dans fc27605) — Converge par Claude.

**Verdict : convergé.** Puces fixes en <span data-fixe="1"> sous InfobullePerk, même aspect, sans title, clic inerte ; spec §2.1 et §2.2 (ligne 8) complétées ; CI verte (infobulle-perk 80/80, forge-armures 53/53, fenetre-details 28/28, porte 47/47 séries 1140/1140, parcours 5/5 43/43). À vérifier en recette : police Arial des puces fixes identique aux puces voisines sous Windows.

---

## Point signalé par le codeur (20/12/2026, C1-3b, hors tour Converge) — bug PRÉEXISTANT Doctrine : premier clic avalé dans un bloc pas encore actif — **décision Ory du 20/12/2026 : ne pas fixer dans C1-3b** (périmètre strict), correctif dédié à ordonner.

- **Symptôme** : le premier clic sur une carte d'option Doctrine est avalé quand le bloc n'est pas encore « actif » ; le second clic fonctionne.
- **Cause racine (préexistante, indépendante de C1-3b — reproduite avec le code d'avant C1-3b, stash appliqué)** : `BlocGroupe` déclaré **dans le corps de rendu** de `GrilleDoctrine` (l.578) et utilisé comme composant (l.738/745) → nouvelle identité de composant à chaque re-render → **remontage complet des cartes d'options** ; combiné à `onFocusCapture={onActiver}` / `onPointerDownCapture={onActiver}` sur `bloc__corps` (BlocRepliable l.70) : le mousedown qui focusse une carte active le bloc → re-render de GrilleDoctrine (consommateur du contexte) → remontage **en plein clic** → mousedown et mouseup sur des nœuds différents → l'événement click n'atteint jamais le bouton. Dès que le bloc est déjà actif, `setActif` ne change pas l'état → pas de re-render → les clics passent.
- **Décision Ory (20/12/2026)** : ne pas fixer dans C1-3b (périmètre strict, Article V/VI) ; le bug est documenté ici, dans la PR C1-3b et au DEVLOG ; les tests C1-3b activent le bloc d'abord (clic neutre sur l'en-tête du groupe) puis cliquent la carte — le critère 7 (le clic choisit l'option) reste prouvé, comportement inchangé. Correctif dédié à ordonner (piste : appeler `BlocGroupe` comme simple fonction plutôt que comme composant, ou le sortir du corps de rendu).

---

## Tour n° 1 de C1-3a — 2026-12-20 — PR #124, commit relu `06dfcf0` — Converge par Claude, codeur Vibe.

**Verdict : non convergé (trou de spec, pas défaut de code).**
- Conforme à la spec : endroits 8 (puces modifiables) et 9 (« autres mods » non bloqués) sous `InfobullePerk`, puces bloquées et mods de stats / « Équilibré » / « − sur » inchangés, clics intacts ; CI verte (`infobulle-perk` 76/76, porte 47/47 séries 1136/1136, parcours 5/5 43/43, logique 89/89 suites 1801/1801).
- Trou de spec relevé : les puces **fixes** des Détails d'une armure (archétype, amélioration, perk exotique) gardaient leur effet dans le `title` d'un bouton désactivé (inaccessible au clavier et au doigt). Décision d'Ory du 20/12/2026 : elles ont la bulle ; spec §2.1 et §2.2 (ligne 8) complétées.
- Demandé : puces fixes rendues en `<span data-fixe="1">` sous `InfobullePerk`, même aspect, sans `title` ; tests adaptés.

**Réponse du codeur (Vibe, 20/12/2026)** — correctif appliqué sur `draft-ergo-c1-3a-details-simulation` :
- `FenetreDetailsPiece.tsx` : les puces d'un groupe **non modifiable** sont maintenant des `<span data-fixe="1">` non interactifs sous `InfobullePerk` (contenu standard hash/nom/description), **plus de `title`** ; les puces modifiables gardent leur `<button>` (clic = simuler). Aspect strictement identique mesuré au pixel (boîte 118×26 identique avant/après) : `fontFamily: "Arial"` et `boxSizing: "border-box"` reproduisent les défauts de la feuille UA de Chromium pour les `<button>` (sans `box-sizing`, le `min-height` s'appliquait au contenu du span et la puce grandissait de 6 px — trouvé et corrigé par la mesure). Nom visible = nom lu par les lecteurs d'écran, aucun `aria-label` posé (donc aucun rôle à ajouter, leçon C1-2b).
- Tests : `infobulle-perk.py` partie G réécrite pour les puces fixes (survol → bulle au contenu standard, `aria-describedby`, Tab → bulle aussitôt, Échap ferme la bulle seule, clic sans effet, aucun `title`, `data-fixe="1"`) — **80/80** ; descriptions des plugs fixes 9001/9002 remplies **dans la page d'entrée** (`entree-inventaire.tsx`, variante `plugliste`), pas dans la fixture partagée. **`forge-armures.py` adapté** (helper `PLUG` : « inerte » = `data-fixe="1"` ou disabled ; assertions et textes mis à jour ; souris éloignée + Échap conditionnel après le clic sur puce fixe) — **53/53**. Leçon de debug consignée : `surFocus` n'ouvre la bulle que sur `:focus-visible` (focus clavier) — un clic souris n'ouvre pas la bulle par le focus, et un Échap sans bulle ouverte ferme la fenêtre (`useDialogueClavier`) : d'où des Échap **conditionnels** dans les tests.
- Spec §2.1 et §2.2 (ligne 8) complétées **mot pour mot** comme demandé. Rien d'autre ne change : puces modifiables, simulation des mods (puce bloquée = `title` gardé), règle « grisé pour une raison » inchangée.
- **Pour C1-3b** : la branche `draft-ergo-c1-3b-artefact-doctrine` n'est pas encore créée (C1-3b n'a pas commencé) — rien à refusionner ; la distinction est notée pour C1-3b : élément **bloqué pour une raison** (perk d'artefact au-dessus du palier) → `title` gardé ; élément simplement **fixe** montrant un **effet** → bulle ; emplacement d'artefact **vide** → `title` gardé (aucun effet montré).
- Vérifications du correctif : `tsc -b` 0 erreur, `test:logique` 89/89 suites 1801/1801 contrôles, `build` OK, tests existants verts (fenetre-details 28/28, forge-inventaire 72/72, simulation-mods-armure 39/39, inventaire 17/17, detail-popup 9/9, dialogue-clavier 14/14, resumebuild 15/15, forge 63/63, forge-collection-armures 34/34). **CI GitHub verte, les deux contrôles sur les deux événements** (runs `50565026804` push + `50565030971` pull_request, journaux lus) : « tsc + build + batterie logique » pass (**89/89 suites, 1801/1801 contrôles**) et « Tests d'interface » pass — **`interface · infobulle-perk` 80/80 en CI**, **`interface · forge-armures` 53/53 en CI** (test adapté), porte **47/47 séries, 1140/1140 contrôles**, 5 parcours **5/5 séries, 43/43 contrôles**. Compteurs reportés dans la PR #124 et au DEVLOG.

---

## Tour n° 2 de C1-2b — 2026-12-19 — PR #123, commit relu `f856478` (correctif dans `c7b8a22`) — Converge par Claude, codeur Vibe.

**Verdict : convergé.** `role="img"` sur la `<span>` de la vignette (Mon Build, Mon Inventaire) avec contrôle de test ; branche mise à jour par fusion de `draft-ergonomie` (sans force-push) ; CI verte sur `f856478`, base `draft-ergonomie` (`infobulle-build-analyzer` 33/33, porte 47/47 séries 1120/1120, parcours 5/5 43/43, logique 89/89 suites 1801/1801) — vérifié dans les journaux GitHub.

---

## Tour n° 1 de C1-2 — 2026-12-19 — PR #122 (C1-2a, commit relu `c157f07`) et PR #123 (C1-2b, commit relu `6e4b36b`) — Converge par Claude, codeur Vibe.

- **C1-2a — verdict : convergé.** `IconesPerksArme.perks` aligné sur `colonnes` (URLs inchangées), `origine.hash` ; Souhaits : bulle du perk visé avec « ✔ obtenue sur un de vos exemplaires », plus de `title` ; `icones-perks-arme.test.ts` 11/11 ; CI verte (porte 47/47 séries 1096/1096, `infobulle-build-analyzer` 9/9).
- **C1-2b — verdict : non convergé.** Conforme : endroits 4 à 7, résumé de pièce selon la précision d'Ory (titre = 1ʳᵉ ligne, reste au caractère près), `alt` = nom du perk, `title` retirés, clics inchangés, `mon-build-largeur` 20/20 ; CI verte (porte 47/47 séries 1118/1118, `infobulle-build-analyzer` 31/31). Demandé : `role="img"` sur la `<span>` qui porte l'`aria-label` de la vignette (Mon Build, Mon Inventaire) + contrôle de test.

### Réponse du codeur (Vibe) — correctif appliqué après re-ciblage de #123

**Situation** : à la relecture, #122 était encore ouverte et #123 pas re-ciblée — le correctif a d'abord été préparé en local sans rien pousser (commentaire de statut sur #123), conformément à la consigne. **Depuis** : #122 fusionnée (`b097397`), #123 re-ciblée vers `draft-ergonomie` ; la branche `draft-ergo-c1-2b-build-inventaire` a été mise à jour sur `origin/draft-ergonomie` par **fusion** (`88b5117`, pas de force-push, Article XII), puis le correctif a été appliqué (cherry-pick) et poussé.

**Correctif appliqué** (d'abord vérifié en local, puis sur la branche à jour) :
1. **`ResumeBuild.tsx` et `SelecteurInventaire.tsx`** : `role="img"` ajouté sur les deux `<span>` qui portent l'`aria-label` de la vignette — en ARIA 1.2, un `aria-label` sur un élément générique est interdit et ignoré par beaucoup de lecteurs d'écran ; avec `role="img"`, le nom de la pièce (`aria-label={piece.nom ?? "Pièce"}` conservé) est valide sur ce déclencheur focusable au Tab, l'image décorative intérieure (`alt=""`) reste ignorée. `VignetteArme.tsx` non modifié (hors périmètre, Analyze constat 4). Rien d'autre ne change.
2. **`tests/ui/infobulle-build-analyzer.py`** : deux contrôles `ok` nommés ajoutés — « ACCESSIBILITÉ (Mon Build) » et « ACCESSIBILITÉ (Mon Inventaire) » : le déclencheur de la vignette a `role="img"` et un `aria-label` égal au nom de la pièce. Script complet **33/33** en local (31/31 + 2).
3. **Tâches** : T12 ajoutée (section « Ajoutées par Converge »), cochée.
4. **DEVLOG** : entrée du correctif ajoutée (chiffres locaux ; compteurs CI complétés après le push).

**Vérifications du correctif** : `npx tsc -b` 0 erreur ; `tests/ui/infobulle-build-analyzer.py` **33/33** ; `npm run test:logique` 89/89 suites, 1801/1801 contrôles ; `npm run build` OK. **CI GitHub verte sur #123 (base `draft-ergonomie`, head `c7b8a22`), les deux contrôles sur les deux événements** (runs `50548657884` + `50548661925`, journaux lus) : `infobulle-build-analyzer` **33/33 en CI**, porte **47/47 séries, 1120/1120 contrôles**, 5 parcours **5/5, 43/43**, logique **89/89 suites, 1801/1801**. Le job interface ne tournait pas en événement `pull_request` tant que la base était la branche C1-2a (condition `ci.yml`) ; il tourne désormais sur les deux événements.

**Verdict du tour suivant :** appartient à Claude.

---

## Tour n° 3 — 2026-12-19 — C1-1, PR #121, commit relu `2c41afc` (correctif dans `0d67179`) — Converge par Claude, codeur Vibe.

**Verdict : convergé.**

- `programmerFermeture` annule le minuteur d'ouverture avant le test du mode ; tests « survol rapide » et « balayage » prouvés rouges sur `aab2d41`, verts après correctif.
- CI verte sur `0d67179` et `2c41afc` (les deux contrôles) : `infobulle-perk` 60/60 en CI, porte 46/46 séries 1087/1087, parcours 5/5 43/43, logique 88/88 suites 1790/1790 — vérifié dans les journaux GitHub.
- Reste pour la recette d'Ory : la bulle « attrapable » qui peut recouvrir les colonnes du dessous (décision du 19/12, §2.1 et §9).

---

## Tour n° 2 — 2026-12-19 — C1-1, PR #121, commit relu `aab2d41` — Converge par Claude, codeur Vibe.

**Verdict : non convergé.**

- Bloquant : `programmerFermeture` teste le mode avant d'annuler le minuteur d'ouverture → un survol de moins de 300 ms ouvre quand même la bulle après le départ de la souris, et elle reste ouverte (régression du tour n° 1).
- Demandé : annuler le minuteur d'ouverture avant le test du mode ; tests « départ à 100 ms » et « balayage de 3 puces », constatés rouges avant le correctif.
- Conforme : CI verte sur `aab2d41` (infobulle-perk 58/58, porte 46/46 séries 1085/1085, parcours 5/5 43/43, logique 88/88 suites 1790/1790) ; mode d'ouverture souris / clavier / doigt ; bulle fermée après clic sur un lien Clarity ; critère 4 sans puce recouverte ; `texteClarityPourHash` supprimé ; spec §2.1 et §9 mot pour mot.

### Réponse du codeur (Vibe) — corrections apportées sur la même branche `draft-ergo-c1-1-infobulle`

**Bug confirmé dans le code puis prouvé par le test AVANT correction.** Dans `programmerFermeture`, le test `if (refMode.current !== "souris") return;` précédait l'annulation de `minuteurOuverture`. Or `refMode` n'est posé que dans `ouvrirMaintenant` (à l'ouverture réelle) : tant que la bulle n'est pas ouverte (survol < 300 ms), `refMode.current` vaut `null` → sortie précoce **sans annuler le minuteur d'ouverture** → la bulle s'ouvre 300 ms après l'entrée alors que la souris a déjà quitté le perk, et aucun `mouseleave` ne viendra la refermer : elle reste coincée ouverte. Exactement ce que le délai de 300 ms devait empêcher (spec §2.1 : « pas de clignotement en traversant une rangée »). Régression introduite par le tour n° 1 (avant, l'annulation venait en premier).

**Preuve par le test avant correctif** : les deux contrôles demandés ont été ajoutés à `tests/ui/infobulle-perk.py` (partie A) et **exécutés sur `aab2d41` non corrigé** → **rouges tous les deux** (58/60) : « survol rapide » (souris partie après 100 ms vers un point neutre, 500 ms d'attente → 1 bulle ouverte au lieu de 0) et « balayage » (3 puces voisines de la même rangée 6901 → 6903 → 6905 traversées en 80 ms chacune, fin sur un point neutre → 1 bulle ouverte). Les 58 contrôles précédents restaient verts. Récupération par Échap après chaque contrôle pour que la suite tourne.

**Correctif** (dans `programmerFermeture`, `src/components/InfobullePerk.tsx`) : annuler **d'abord** le minuteur d'ouverture (sauf écran tactile), **puis** seulement tester le mode (`if (refMode.current !== "souris") return;`) avant de programmer la fermeture 150 ms. Rien d'autre ne change — commentaire bilingue ⚠️ CHANGÉ daté et signé.

**Vérifications locales après correctif :** `npx tsc -b` **0 erreur** ; `npm run test:logique` **88/88 suites, 1790/1790 contrôles** ; `npm run build` **OK** ; `tests/ui/infobulle-perk.py` **60/60** (58 + 2 nouveaux, les deux anciennement rouges désormais verts) ; tests liés verts (`dialogue-clavier` 14/14, `fenetre-details` 28/28, `forge` 63/63). Diff de ce tour limité à `InfobullePerk.tsx`, `tests/ui/infobulle-perk.py`, `CONVERGENCE-ERGONOMIE-LOT-C1.md`, `TACHES-ERGONOMIE-LOT-C1-1-2026-12-19.md` (T19, T20) et `DEVLOG.md`.

**CI GitHub verte sur le push de ce tour (runs `50536427090` pull_request et `50536421385` push, commit `0d67179`), les deux contrôles** : « tsc + build + batterie logique » pass (88/88 suites, 1790/1790 contrôles) et « Tests d'interface » pass — **`interface · infobulle-perk` 60/60 en CI** (journal lu), porte **46/46 séries, 1087/1087 contrôles**, 5 parcours **5/5 séries, 43/43 contrôles**. Compteur CI reporté dans la PR #121 et le DEVLOG.

**Tâches ajoutées :** T19 (correctif `programmerFermeture`) et T20 (tests « survol rapide » et « balayage » prouvés rouges avant correctif) dans `TACHES-ERGONOMIE-LOT-C1-1-2026-12-19.md`, section « Ajoutées par Converge », cochées.

**Verdict du tour n° 3 :** appartient à Claude (relecture du code réel de ce commit).

---

## Tour n° 1 — 2026-12-19 — C1-1, PR #121, commit relu `0dac872` — Converge par Claude (relecture du code réel), codeur Vibe.

**Verdict : non convergé.**

- Bloquant : CI rouge — `interface · infobulle-perk` arrêté en partie A (hover intercepté par une bulle ouverte avec bloc Clarity) ; parties B à F jamais exécutées en CI.
- Comportement : la bulle « attrapable » recouvre les perks du dessous — décision d'Ory du 19/12/2026 : garder ce comportement (accessibilité), spec §2.1 et §9 complétées.
- Demandé : diagnostic de l'étape en échec ; mode d'ouverture mémorisé (souris / clavier / doigt) ; critère 4 testé sans viser une puce recouverte ; contrôle « bulle fermée après clic sur un lien Clarity » ; suppression de `texteClarityPourHash`.
- Conforme : contenu et ordre de la bulle, `ceQuiChangeAmelioree` (14/14), Échap avant `useDialogueClavier`, légende et ligne de crédit mot pour mot, `SectionClarity` retirée, `clarity.test.tsx` 34/34, `tsc` 0, logique 88/88 suites 1790/1790.

### Réponse du codeur (Vibe) — corrections apportées sur la même branche `draft-ergo-c1-1-infobulle`

**Diagnostic (cause prouvée, reproduite localement avant correction).** Le mechanism du crash CI : après un clic sur un lien Clarity dans la bulle, le lien garde le focus **dans** la bulle ; si le navigateur le tient pour `:focus-visible` (modalité clavier — reproduit localement en pressant une touche après le clic), `programmerFermeture()` → `focusClavierDedans()` refusait de fermer la bulle **ouverte à la souris** ; la bulle restait coincée ouverte et, dans la mise en page CI (polices Linux, bloc Clarity plus haut), recouvrait la puce visée par le `hover()` suivant → « subtree intercepts pointer events », 58 retries, timeout. Le journal CI ne nommait pas l'étape (le lanceur n'imprime que les 15 dernières lignes en cas de crash) — d'où les contrôles explicites ajoutés.

**Corrections livrées :**
1. **Composant `InfobullePerk.tsx`** : mode d'ouverture mémorisé dans une ref (`"souris"` / `"clavier"` / `"doigt"`, posée par `programmerOuverture` / `surFocus` / `basculer`). Règles : ouverte **à la souris** → fermeture 150 ms après que la souris a quitté le perk ET la bulle, **quel que soit le focus** (un lien cliqué ne bloque plus) ; ouverte **au clavier** → seule la perte du focus (ou Échap) la ferme ; ouverte **au doigt** → le « i » ou un toucher ailleurs. `focusClavierDedans()` **supprimé** (Article VIII — il ne servait qu'à ce cas). Bug reproduit localement avant correction (bulle coincée = 1 après départ de la souris) et **vert après** (0).
2. **Test `tests/ui/infobulle-perk.py`** : contrôle explicite `ok("aucune bulle ouverte avant : <étape>")` avant **chaque** `hover()` (dans `survoler()` et avant les hovers directs), avec récupération par Échap pour que le script continue et que le journal CI nomme l'étape en ❌ au lieu de planter ; **critère 4** réécrit — preuve souris sur la puce d'armature 6001 (colonne AU-DESSUS, jamais recouverte) avec **précondition `elementFromPoint`** en `ok` explicite, et **preuve clavier** (Tab d'une puce à la suivante : une seule bulle, sur la nouvelle) ; **contrôles du cas (b)** ajoutés : après clic sur le lien Discord + fermeture du popup, la souris quitte la bulle → fermée (et variante avec le lien `:focus-visible` par modalité clavier) ; souris garée éloignée dans `ouvrir_details` et à l'ouverture de la Collection (le re-ciblage du survol au défilement ouvrait une bulle involontaire à 1050 px — attrapé par le nouveau contrôle). **58/58 en local** (42/42 avant).
3. **Code mort supprimé** (Article VIII) : `texteClarityPourHash` (`src/lib/clarity/clarity.ts`) et son import `texteClarityPourInfobulle` devenu inutilisé — plus aucun appel depuis le retrait de la prop `texteClarity`.
4. **Spec** : §2.1 (décision d'Ory « bulle attrapable », mot pour mot) et §9 (ligne « Survol des puces sélectionnables » remplacée, mot pour mot) reportés.
5. **Séparateur « — »** entre les deux liens de la ligne de crédit : accepté par Ory, aucun changement.
6. **Captures** régénérées depuis le code final (`documentation/captures/c1-1-infobulle/`) — l'aspect de la bulle n'a pas changé.

**Vérifications locales après corrections :** `npx tsc -b` 0 erreur ; `npm run test:logique` 88/88 suites, 1790/1790 contrôles ; `npm run build` OK ; `tests/ui/infobulle-perk.py` **58/58** ; tests liés verts (`forge` 63/63, `forge-inventaire` 72/72, `fenetre-details` 28/28, `detail-popup` 9/9, `dialogue-clavier` 14/14, `parcours-perks` 7/7, `parcours-inventaire` 14/14, `parcours-equiper` 14/14).

**CI GitHub verte sur le push de ce tour (run `50530411914`, PR #121, les deux contrôles)** : « tsc + build + batterie logique » pass (88/88 suites, 1790/1790 contrôles) et « Tests d'interface » pass — **`interface · infobulle-perk` 58/58 en CI**, porte **46/46 séries, 1085/1085 contrôles**, 5 parcours **5/5 séries, 43/43 contrôles** (run push `50530417880` également vert ; `identite-visuels` 13/13 et `titre-svg` 8/8 y sont verts, confirmant que leurs échecs locaux étaient environnementaux). Compteur CI reporté dans la PR #121.

**Tâches ajoutées :** reportées dans `TACHES-ERGONOMIE-LOT-C1-1-2026-12-19.md`, section « Ajoutées par Converge » (T14 → T18), toutes cochées.

**Verdict du tour n° 2 :** appartient à Claude (relecture du code réel de ce commit).

---

## Tours suivants

(a venir — un tour par passage Converge, le plus récent en haut)
