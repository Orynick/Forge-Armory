# ANALYSE de cohérence — ergonomie lot C1, sous-lot C1-12 (roll ajouté aux Souhaits reconnu)

**Étape :** Analyze — voir [`../methode/README.md`](../methode/README.md) §2, étape 8.
**Documents analysés :** mission C1-12 du 22/12/2026 · spec C1 §2.9 sexies et critère 31 · Tasks C1-12 · Constitution · code de `origin/draft-ergonomie` au commit `e78da5e`.
**Fait par :** Vibe (codeur) — relecture Converge par Claude sur la PR.

> But : contrôler avant la première ligne de code que la spec, les tâches et le code réel disent la même chose. Règle de passage : aucun constat bloquant ouvert.

---

## 1. Contrôles faits avant le code

1. **Base et relecture** : C1-11/PR #133 est fusionnée par `e78da5e`, qui est la base distante actuelle. Son verdict « convergé » sur `a22a470` est recopié en haut de CONVERGENCE avant le chantier C1-12.
2. **Cause prouvée dans le code** : `gererAjouterSouhait` parcourt `colonnesAffichees`, ignore les colonnes masquées, retient le perk équipé ou sa version améliorée équipée à l'index de socket, puis utilise `perksEquipéesParColonne(ouverte)` seulement si aucun perk n'a été trouvé. L'affichage utilise directement `rollActuel = perksEquipéesParColonne(ouverte)` pour `memeRollDejaSouhaite` et `armeDejaSouhaiteeAutreRoll`.
3. **Différence fonctionnelle** : le roll complet inclut les prises cosmétiques et non utiles que l'enregistrement exclut. Sur une arme possédée, `memesPerks` compare donc deux dictionnaires aux clés différentes ; après le clic, le bouton peut rester « Ajouter ce roll aux Souhaits » au lieu du texte vert. Un second clic ne duplique pas le souhait, mais confirme qu'il existait déjà.
4. **Correction minimale** : extraire le calcul actuel de l'enregistrement, repli compris, dans `rollSouhaitable()`, puis l'utiliser dans `gererAjouterSouhait` et `rollActuel`. Ce n'est pas un hash de diff et aucun format de stockage ne change. Les souhaits créés par l'ancien enregistrement seront mieux reconnus, ce qui est le but du correctif.
5. **Fixture nécessaire** : le cas C1-10 avec `db={null}` a `colonnesAffichees = []`, donc l'enregistrement et l'affichage retombent tous deux sur le roll complet ; son test vert ne reproduit pas le défaut. La fixture C1-12 utilisera `creerFausseDb(manifestArmesDeTest())` complété par `ajouterArmeRevisionAPaliers`, avec le roll réel connu `[6901, 6912, 6921, 6931]`, le Chargeur X amélioré `6912`, et un Souvenir du champion cosmétique `6941` en prise 5.
6. **Cas conservés** : les dix contrôles C1-10 restent ; le modèle non possédé de la Collection conserve un souhait vide et le même modèle avec un autre roll conservé garde « Ajouter ce roll aux Souhaits ». La fermeture/réouverture sera pilotée dans la page de test par un vrai remontage du composant.
7. **Constitution** : Articles III/IV (tests et build), V (diff fermé), VI (seul le défaut change), VIII (une fonction réutilisée, pas d'abstraction supplémentaire), IX (vrai composant Playwright), X (aucune donnée réelle) et XIII (Tasks/Analyze avant code, rouge avant correctif, Converge externe). La mission ferme le diff et ne déclare pas de fiche de bug.

## 2. Constats

| N° | Sévérité | Constat | Correction | Décision |
|---|---|---|---|---|
| 1 | Bloquant initial | L'enregistrement et l'affichage calculent deux dictionnaires différents | Extraire le calcul de l'enregistrement et l'utiliser aussi pour `rollActuel` | Résolu par T05/T06, à prouver par T02–T04 rouge puis vert |
| 2 | Important | La fixture C1-10 sans Manifest masque le défaut par son repli commun | Ajouter un vrai faux Manifest, un perk amélioré équipé et un souvenir cosmétique | Résolu dans T02 |
| 3 | Important | Corriger `memesPerks` ou le stockage élargirait le changement et pourrait invalider d'autres comparaisons | Ne modifier ni `memesPerks`, ni `ajouterSouhait`, ni `stockage.ts` | Résolu dans le périmètre |
| 4 | Important | Une réouverture simulée par simple rechargement avec stockage initial ne prouverait pas la persistance du clic | Fermer puis rouvrir la même arme dans la page, sans réinitialiser le stockage entre les deux montages | Résolu dans T02/T03 |
| 5 | Mineur | La méthode générale demande une fiche par bug, absente de la liste fermée de la mission | Conserver cause, rouges/verts et vérifications dans Analyze, CONVERGENCE et DEVLOG | Résolu par la mission spécifique, sans élargissement |

## 3. Couverture et bilan

- Critère 31 → T02/T03 (fixture et contrôles UI), T04 (rouge), T05/T06 (calcul commun), T07/T08 (verts et non-régressions).
- Critères d'acceptation du sous-lot : **1**, couvert par des tâches : **1 (100 %)**.
- Constats : **0 bloquant ouvert** après plan de correction ; **4 importants avec correction planifiée**, **1 mineur documenté**.
- **Verdict : ✅ prêt à écrire les tests puis à coder**, sans question de comportement ouverte.

## 4. Suite donnée

- T02 et T03 modifient seulement les tests ; T04 les exécute sur `e78da5e` sans correctif de production.
- T05 extrait le calcul existant ; T06 remplace seulement son duplication et l'affectation de `rollActuel`.
- Les résultats chiffrés et les compteurs CI seront ajoutés après exécution ; aucun verdict « convergé » ne sera revendiqué par Vibe.

## 5. Résultats après implémentation (22/12/2026)

- **Rouge prouvé sur le worktree détaché `e78da5e`, avec seulement les deux fichiers UI modifiés** : `bouton-souhaits.py` **15/17** (`/tmp/c1-12-rouge-ui.log`). Les dix contrôles C1-10 historiques, le stockage du roll, l'autre roll, la Collection, l'aide et l'absence d'erreur JavaScript restent verts. Après le clic sur l'arme possédée réelle, le texte vert est absent et « Ajouter ce roll aux Souhaits » reste affiché ; le même échec persiste après fermeture/réouverture.
- **Fixture probante** : le roll réel contient Canon X `6901`, Chargeur X amélioré `6912`, Trait P `6921`, Crosse `6931` et le souvenir cosmétique `6941` en prise 5. Le stockage attendu et constaté est exactement `{ 1: 6901, 2: 6912, 3: 6921, 4: 6931 }` : la version améliorée est conservée et la prise cosmétique exclue. L'ancien affichage comparait ce dictionnaire à un roll complet contenant aussi la clé 5.
- **Correctif limité** : commit `e50fd03`. `rollSouhaitable()` reproduit le calcul d'enregistrement existant, repli compris ; `gererAjouterSouhait` et `rollActuel` l'utilisent tous deux. `ajouterSouhait`, `memesPerks`, les deux lectures de `listerSouhaits`, `stockage.ts`, le format, les visuels, les textes et les messages sont inchangés.
- **Verts ciblés** : UI **17/17** et `npx tsc -b` **0 erreur** (`/tmp/c1-12-vert-ui.log`, `/tmp/c1-12-tsc-cible.log`). L'affichage vert exact apparaît immédiatement et après réouverture, sans `[data-ajouter-souhait]` ; l'autre roll garde son bouton et le modèle de Collection conserve son souhait vide puis son texte vert.
- **Non-régressions ciblées** : six séries, **278/278 contrôles** — `bouton-souhaits` 17/17, `fenetre-details` 28/28, `forge` 63/63, `infobulle-perk` 109/109, `infobulle-build-analyzer` 38/38, `resumebuild` 23/23 (`/tmp/c1-12-non-regressions.log`). Aucun sélecteur existant n'a été adapté.
- **Vérifications locales finales** : `npm run test:logique` **91/91 suites, 1849/1849 contrôles** ; `npm run build` **OK** ; porte **51/51 séries, 1305/1305 contrôles**, dont `bouton-souhaits` **17/17** ; cinq parcours **5/5 séries, 43/43 contrôles** (`/tmp/c1-12-logique-final.log`, `/tmp/c1-12-build-final.log`, `/tmp/c1-12-porte-final.log`, `/tmp/c1-12-parcours-final.log`).

## 6. CI GitHub

- Les deux contrôles et leurs compteurs seront relus dans les journaux GitHub après l'ouverture de la PR draft ; aucune estimation locale ne sera présentée comme un résultat CI. Aucun verdict « convergé » n'est revendiqué par Vibe.
