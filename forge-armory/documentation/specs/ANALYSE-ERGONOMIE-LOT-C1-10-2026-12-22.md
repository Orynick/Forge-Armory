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
