# ANALYSE de cohérence — ergonomie lot C1, sous-lot C1-13 (bulle sur les mods cumulables)

**Étape :** Analyze — voir [`../methode/README.md`](../methode/README.md) §2, étape 8.
**Documents analysés :** mission C1-13 du 22/12/2026 · spec C1 §2.2 endroit 9, §2.9 septies et critère 32 · Tasks C1-13 · Constitution · code de `origin/draft-ergonomie` au commit `8197bfc`.
**Fait par :** Vibe (codeur) — relecture Converge par Claude sur la PR.

> But : contrôler avant la première ligne de code que la spec, les tâches et le code réel disent la même chose. Règle de passage : aucun constat bloquant ouvert.

---

## 1. Contrôles faits avant le code

1. **Base** : la livraison 0.11.0/PR #135 est fusionnée par `8197bfc`, base distante actuelle. C1-12 est convergée et son verdict est déjà consigné ; C1-13 est un oubli de spec ajouté après cette livraison, sans changement de version.
2. **Cause prouvée dans le code** : dans le bloc `data-bloc="cumulables"` de `SimulationModsArmure.tsx`, le bouton porte `title={plein ? … : trop ? raison(cout) : (o.description || o.nom)}` et n'est pas enveloppé dans `InfobullePerk`. Le bloc `data-bloc="autres"` utilise déjà le bon pattern : bouton seul si bloqué, sinon `InfobullePerk` avec hash, nom et description et `title` absent.
3. **Correction minimale** : construire la puce cumulable une fois, puis la retourner seule si `bloque`, ou sous `<InfobullePerk perk={{ hash: o.hash, nom: o.nom, description: o.description }}>` si elle est active. Le bouton « − » reste hors de l'enveloppe. Aucun calcul d'énergie, compteur, gestionnaire ou style n'est modifié.
4. **Fixture probante** : la page existante `simulation-mods` monte le vrai composant et `InfobulleGlobale`. À l'état initial, les trois emplacements sont pleins et toutes les puces sont bloquées avec « 3 emplacements pleins : retirez-en un ». Après retrait du Siphon `9203`, il reste deux énergies : `9203` (coût 1) et `9204` (coût 2) sont actives, tandis que `9201` et `9206` (coût 3) sont bloquées avec « Pas assez d'énergie : il reste 2 ».
5. **Description de test** : les descriptions des cumulables sont vides dans la fixture partagée. Seule la page UI recevra une description explicite pour `9203`, sans modifier la fixture logique commune, afin de vérifier le nom et le texte Bungie dans la bulle.
6. **Couverture** : treize contrôles sont ajoutés à la partie H d'`infobulle-perk.py`, y compris les contrôles explicites d'absence de bulle avant chaque survol : pleins avec raison, survol bloqué sans bulle, actif sans `title`, survol actif avec nom/description, absence de « i » et d'enveloppe sur PC, Tab puis Échap, énergie insuffisante avec raison et sans bulle, clic et compteur inchangés dans leur comportement. Les 109 contrôles existants et les 39 de `simulation-mods-armure` sont conservés.
7. **Références avant modification** : `simulation-mods-armure.py` **39/39** (`/tmp/c1-13-base-simulation.log`) et `infobulle-perk.py` **109/109** (`/tmp/c1-13-base-infobulle.log`) sur `8197bfc`.
8. **Constitution** : Articles III/IV (tests et build), V (diff fermé), VI (seul l'oubli change), VIII (composant existant réutilisé), IX (vrai composant Playwright), X (aucune donnée réelle) et XIII (Tasks/Analyze avant code, rouge avant correctif, Converge externe).

## 2. Constats

| N° | Sévérité | Constat | Correction | Décision |
|---|---|---|---|---|
| 1 | Bloquant initial | Les cumulables actifs gardent un `title` navigateur et n'ont pas de bulle | Réutiliser le pattern du bloc « autres » seulement quand `!bloque` | Résolu par T04, à prouver par T02/T03 rouge puis vert |
| 2 | Important | Envelopper aussi les puces bloquées ferait disparaître leur raison et créerait une bulle interdit | Retourner le bouton seul si `plein || trop`, avec son `title` actuel | Résolu dans T04 et les contrôles bloqués |
| 3 | Important | Les descriptions vides de la fixture empêcheraient de vérifier le contenu Bungie | Ajouter la description seulement dans l'entrée UI, pas dans la fixture logique partagée | Résolu dans T02 |
| 4 | Important | Un correctif global du composant pourrait changer stats, ajustement, énergie ou compteurs | Limiter le diff au `map` des cumulables et conserver les autres blocs octet pour octet | Résolu par le diff fermé |
| 5 | Mineur | Une enveloppe PC ajouterait du DOM et contredirait C1-8 | Vérifier l'absence de « i » et de `.fa-infobulle-declencheur` sur PC | Résolu dans T02/T05 |

## 3. Couverture et bilan

- Critère 32 → T02 (contrôles UI), T03 (rouge), T04 (composant), T05/T06 (verts et non-régressions).
- Critères d'acceptation du sous-lot : **1**, couvert par des tâches : **1 (100 %)**.
- Constats : **0 bloquant ouvert** après plan de correction ; **4 importants avec correction planifiée**, **1 mineur documenté**.
- **Verdict : ✅ prêt à écrire les tests puis à coder**, sans question de comportement ouverte.

## 4. Suite donnée

- T02 modifie seulement l'entrée et le script UI ; T03 les exécute sur `8197bfc` sans correctif de production.
- T04 modifie seulement le rendu des puces `data-cumulable` dans `SimulationModsArmure.tsx`.
- Les résultats chiffrés et les compteurs CI seront ajoutés après exécution ; aucun verdict « convergé » ne sera revendiqué par Vibe.

## 5. Résultats après implémentation (22/12/2026)

- **Rouge prouvé sur le worktree détaché `8197bfc`, avec seulement les deux fichiers UI modifiés** : `infobulle-perk.py` **119/122** (`/tmp/c1-13-rouge-infobulle.log`) et `simulation-mods-armure.py` **39/39** (`/tmp/c1-13-rouge-simulation.log`). Les trois échecs sont exactement le `title` « Effet du Siphon harmonieux. » encore présent sur la puce active 9203, l'absence de bulle au survol et l'absence de bulle après Tab. Les 119 autres contrôles, dont les cas bloqués et le clic, restent verts.
- **Correctif limité** : commit `0699da3`. Le bouton cumulable existant est construit dans `puce`, retourné seul si `bloque`, sinon enveloppé dans `InfobullePerk` avec hash, nom et description. Son `title` actif devient `undefined` ; les raisons des puces bloquées sont inchangées. Le bouton « − » reste hors de l'enveloppe. Aucun autre calcul ou gestionnaire ne change.
- **Verts ciblés** : `infobulle-perk` **122/122**, `simulation-mods-armure` **39/39**, `npx tsc -b` **0 erreur** (`/tmp/c1-13-vert-infobulle.log`, `/tmp/c1-13-vert-simulation.log`, `/tmp/c1-13-tsc-cible.log`). La bulle affiche le nom, « Bungie » et la description ; Tab l'ouvre et Échap la ferme sans fermer la simulation. Sur PC, aucun « i » ni `.fa-infobulle-declencheur`. Le clic conserve le compteur 2/3 → 3/3.
- **Non-régressions ciblées** : six séries, **275/275 contrôles** — `infobulle-perk` 122/122, `simulation-mods-armure` 39/39, `simulation-mods-fenetres` 37/37, `fenetre-details` 28/28, `infobulle-poids` 11/11, `infobulle-build-analyzer` 38/38 (`/tmp/c1-13-non-regressions.log`). Aucun contrôle existant n'a été retiré ni affaibli.
- **Vérifications locales finales** : `npm run test:logique` **91/91 suites, 1849/1849 contrôles** ; `npm run build` **OK**, version **0.11.0** inchangée ; porte **51/51 séries, 1318/1318 contrôles**, dont `infobulle-perk` **122/122** et `simulation-mods-armure` **39/39** ; cinq parcours **5/5 séries, 43/43 contrôles** (`/tmp/c1-13-logique-final.log`, `/tmp/c1-13-build-final.log`, `/tmp/c1-13-porte-final.log`, `/tmp/c1-13-parcours-final.log`).

## 6. CI GitHub

- **CI initiale verte sur le head `1e75cdeb66da717e417acfdab68d3b5dcc64b696`**, dans la PR draft **#136** : [push `51085705292`](https://github.com/Orynick/Forge-Armory/actions/runs/51085705292) et [`pull_request` `51085760217`](https://github.com/Orynick/Forge-Armory/actions/runs/51085760217), deux contrôles **success** sur chaque événement. Journaux lus : `/tmp/c1-13-ci-initial-push-logique.log`, `/tmp/c1-13-ci-initial-pr-logique.log`, `/tmp/c1-13-ci-initial-push-interface.log`, `/tmp/c1-13-ci-initial-pr-interface.log`.
- Compteurs identiques sur les deux événements : logique **91/91 suites, 1849/1849 contrôles** ; `infobulle-perk` **122/122**, `simulation-mods-armure` **39/39** ; porte **51/51 séries, 1318/1318 contrôles** ; parcours **5/5 séries, 43/43 contrôles**. Le head documentaire qui consigne ces résultats est soumis à une nouvelle vérification des deux contrôles ; son résultat final sera reporté dans la PR #136. Aucun verdict « convergé » n'est revendiqué par Vibe.
