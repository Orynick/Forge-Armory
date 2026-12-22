# ANALYSE de cohérence — ergonomie lot C1, sous-lot C1-10 (bouton « Ajouter aux Souhaits » au style de la charte)

**Étape :** Analyze — voir [`../methode/README.md`](../methode/README.md) §2, étape 8.
**Documents analysés :** mission C1-10 du 22/12/2026 et clarification de périmètre d'Ory · spec C1 §2.9 quater et critère 29 · Tasks C1-10 · Constitution · code de `origin/draft-ergonomie` au commit `39f7566` · branche d'assets `350cd19` fusionnée dans `e89329c`.
**Fait par :** Vibe (codeur) — relecture Converge par Claude sur la PR.

> But : contrôler avant la première ligne de code de production que la spec, les tâches et le code réel disent la même chose. Règle de passage : aucun constat bloquant ouvert.

---

## 1. Contrôles faits avant le code

1. **Base et assets** : C1-9/PR #131 est fusionnée dans `origin/draft-ergonomie` par `39f7566`. La branche C1-10 part de ce commit et fusionne `origin/assets-c1-10-souhaits` (`350cd19`) par `e89329c`, sans rebase. Les six fichiers sont nouveaux ; les SHA-1 `0905f98c392e98a1e1bd9c099a9da131b8302a62` et `086d94a09b4a36a0132fe25b97a0fc29dfe5d8ca` sont identiques aux trois emplacements.
2. **Code réel du bouton** : `FenetreDetailsPiece.tsx` utilise actuellement `BoutonEquerre`, avec « ★ Ajouter aux Souhaits » ou « ★ Ajouter ce roll aux Souhaits », les attributs `data-ajouter-souhait` et les deux `title` à conserver. Le texte vert et `messageSouhait` sont séparés du bouton et ne seront pas modifiés.
3. **Composant cible** : `BoutonAction` rend un vrai `button.bouton-action`, pose `aria-label`, `title`, les attributs `data-*` et l'image du registre, avec `hauteur="2.5rem"`. Il convient donc sans changement de rendu ou de gestionnaire.
4. **Typage strict** : `IdBoutonAction` est une union explicite qui ne contient pas les deux nouveaux identifiants. Le JSX demandé ne passerait pas `tsc`. Ory a autorisé l'ajout de `src/components/BoutonAction.tsx` au diff pour la seule extension de cette union, sans transtypage et sans autre modification ; c'est T05 et une exception documentée à la liste initiale.
5. **Import conservé** : `BoutonEquerre` reste utilisé dans `FenetreDetailsPiece.tsx` pour le retour non Build Analyzer et « Revenir au roll réel ». Son import ne doit donc pas être retiré.
6. **Registre généré** : `forgeAssets.ts` porte la mention « Généré ». La mission C1-10 demande explicitement l'insertion manuelle de deux entrées exactes après `actions.forge-perks-arme`, sans modifier le générateur ni les SVG. Cette instruction spécifique fait foi ; les tests de cohérence vérifieront fichiers, dimensions, ratios et empreintes.
7. **Tests existants** : après la seule fusion des SVG, `visuels.test.ts` est rouge **19/20** car les deux fichiers ne sont pas encore déclarés ; `reproductibilite-visuels.test.ts` reste vert **7/7**, ce qui prouve que les fichiers sont déjà reproductibles depuis l'archive de référence et qu'aucun script de retouche n'est nécessaire. `mesure-a11.py` utilise `[data-ajouter-souhait]` : l'attribut sera conservé par `donnees={{ "ajouter-souhait": true }}`.
8. **Constitution** : Articles III/IV (tests et build), V (diff fermé avec exception autorisé), VI (seule l'UI décidée change), VIII (réutilisation de `BoutonAction`, aucune abstraction), IX (vrais composants Playwright), X (seul le stockage local des Souhaits est exercé par le clic de test, aucune donnée réelle) et XIII (Tasks/Analyze avant code, rouge avant correctif, Converge externe ensuite).

## 2. Constats

| N° | Sévérité | Constat | Correction | Décision |
|---|---|---|---|---|
| 1 | Bloquant initial | Les deux identifiants sont absents de `IdBoutonAction`, alors que `BoutonAction.tsx` ne figurait pas dans le diff initial | Ajouter seulement les deux membres à l'union dans T05 ; aucun `as` dans `FenetreDetailsPiece.tsx` | **Résolu par l'autorisation explicite d'Ory** ; fichier à mentionner dans Analyze et PR |
| 2 | Important | Le catalogue est marqué généré, mais la mission impose une insertion manuelle | Insérer les entrées mot pour mot au point demandé, ne changer ni générateur ni SVG, et prouver ratios/SHA-1 par T02 | Résolu par la mission spécifique |
| 3 | Important | Retirer systématiquement l'import `BoutonEquerre` casserait les autres boutons du fichier | Conserver l'import ; ne remplacer que le bloc Souhaits | Résolu dans T06 |
| 4 | Important | La spec imposée cite le texte vert sans étoile alors que le texte actuel est « ★ Déjà dans les Souhaits (ce roll) » | Appliquer la consigne de code plus précise : texte vert actuel et `messageSouhait` strictement inchangés ; retirer « ★ » seulement des deux boutons et de l'aide | Résolu sans changement du statut vert |
| 5 | Mineur | Les SVG merged avant le registre rendent le contrôle général des visuels rouge | T02 ajoute les contrôles dédiés, T04 constate le rouge, T05 déclare les entrées puis T07 rejoue tout | Résolu par l'ordre tests → code |

## 3. Couverture et bilan

- Critère 29 → T02/T03 (preuves de cohérence et UI), T04 (rouges et captures avant), T05/T06 (registre, typage et composant), T07/T08 (verts, non-régressions, captures après et vérifications).
- Critères d'acceptation du sous-lot : **1**, couvert par des tâches : **1 (100 %)**.
- Constats : **0 bloquant ouvert**, **3 importants résolus ou planifiés**, **1 mineur planifié** ; le bloquant initial de typage est clos par la décision d'Ory.
- **Verdict : ✅ prêt à écrire les tests puis à coder**, sans question de comportement ouverte.

## 4. Suite donnée

- T02 et T03 écrivent les tests avant tout correctif ; T04 les exécute sur la branche avec les SVG mais sans les changements de production et archive les captures avant hors de la branche de code.
- T05 ajoute uniquement les deux entrées et les deux membres de l'union. T06 remplace uniquement le bouton Souhaits et retire l'étoile de la phrase d'aide.
- Les résultats chiffrés, les liens de captures et les compteurs CI seront ajoutés après exécution ; aucun verdict « convergé » ne sera revendiqué par Vibe.

## 5. Résultats après implémentation (22/12/2026)

- **Rouges prouvés avec les SVG présents mais sans correctif de production** : `visuels.test.ts` **19/22** (`/tmp/c1-10-rouge-logique.log`) et `bouton-souhaits.py` **4/10** (`/tmp/c1-10-rouge-ui.log`). Le bouton est un `button.fa-eq` de **24 px**, sans image ni `aria-label`, avec « ★ » dans les deux libellés et dans l'aide. Le clic, le stockage local, le message et le texte vert sont déjà verts.
- **Correctif limité** : commit `a651a56`. Deux entrées exactes dans `forgeAssets.ts`, deux membres ajoutés à `IdBoutonAction` dans le fichier autorisé par Ory, remplacement du seul bouton Souhaits par `BoutonAction` et retrait de l'étoile dans `Souhaits.tsx`. Aucun transtypage, aucun autre bouton, aucun SVG retouché. `BoutonEquerre` reste utilisé ailleurs dans le fichier et son import est conservé.
- **Verts ciblés** : visuels **22/22**, UI **10/10**, reproductibilité **7/7**, `charte` **35/35**, `npx tsc -b` **0 erreur** (`/tmp/c1-10-vert-logique.log`, `/tmp/c1-10-vert-ui.log`, `/tmp/c1-10-vert-reproductibilite.log`, `/tmp/c1-10-vert-charte.log`, `/tmp/c1-10-tsc-cible.log`). Sept séries de non-régression chiffrées donnent **197/197 contrôles** ; `mesure-a11.py` est aussi exécuté directement et clique `[data-ajouter-souhait]` sans erreur, avec zéro cible de moins de 24 px dans Détails (`/tmp/c1-10-non-regressions.log`, `/tmp/c1-10-mesure-a11.log`). Aucun sélecteur existant n'a été adapté.
- **Vérifications locales finales** : `npm run test:logique` **91/91 suites, 1841/1841 contrôles** ; `npm run build` **OK** ; porte **51/51 séries, 1295/1295 contrôles**, dont `bouton-souhaits` **10/10** ; cinq parcours **5/5 séries, 43/43 contrôles** (`/tmp/c1-10-logique-final.log`, `/tmp/c1-10-build-final.log`, `/tmp/c1-10-porte-final.log`, `/tmp/c1-10-parcours-final.log`).
- **Captures finales** sur `vibe/c1-10-captures`, head `acdcb25c560aa2c72c9de87233590f9571d6247b` : [avant](https://github.com/Orynick/Forge-Armory/tree/acdcb25c560aa2c72c9de87233590f9571d6247b/forge-armory/documentation/specs/apercus/c1-10/avant) et [après](https://github.com/Orynick/Forge-Armory/tree/acdcb25c560aa2c72c9de87233590f9571d6247b/forge-armory/documentation/specs/apercus/c1-10/apres). Mêmes fixture et viewport 1 400 × 1 000 pour les deux cas, cadrage avec marge de 8 px ; aucune image dans la branche de code.

## 6. CI GitHub

- **CI initiale verte sur le head `d4f3f27d5bc07445effbe86996e06bbbc2509f48`**, dans la PR draft **#132** : [push `51042150112`](https://github.com/Orynick/Forge-Armory/actions/runs/51042150112) et [`pull_request` `51042199029`](https://github.com/Orynick/Forge-Armory/actions/runs/51042199029), deux contrôles **success** sur chaque événement. Journaux lus : `/tmp/c1-10-ci-initial-push-logique.log`, `/tmp/c1-10-ci-initial-pr-logique.log`, `/tmp/c1-10-ci-initial-push-ui.log`, `/tmp/c1-10-ci-initial-pr-ui.log`.
- Compteurs identiques sur les deux événements : logique **91/91 suites, 1841/1841 contrôles**, visuels **22/22**, reproductibilité **7/7**, `charte` **35/35** ; `bouton-souhaits` **10/10**, `fenetre-au-dessus` **21/21**, `fenetre-details` **28/28**, Build Analyzer **38/38** ; porte **51/51 séries, 1295/1295 contrôles** ; parcours **5/5 séries, 43/43 contrôles**.
- Le head documentaire qui consigne ces résultats est soumis à une nouvelle vérification des deux contrôles ; son résultat final est reporté dans la PR #132. Aucun verdict « convergé » n'est revendiqué par Vibe.
