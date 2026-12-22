# TÂCHES — ergonomie lot C1, sous-lot C1-10 (bouton « Ajouter aux Souhaits » au style de la charte)

**Étape :** Tasks — voir [`../methode/README.md`](../methode/README.md) §2, étape 7.
**Spec associée :** `SPEC-ERGONOMIE-LOT-C1-2026-12-19.md` — §2.9 quater et §5 critère 29.
**Branche :** `draft-ergo-c1-10-souhaits`, créée depuis `origin/draft-ergonomie` (`39f7566`, fusion de C1-9/PR #131), avec fusion sans rebase de `origin/assets-c1-10-souhaits` (`350cd19`) dans `e89329c`. PR draft vers `draft-ergonomie`.

> Les six SVG livrés par la charte sont intégrés sans retouche. Les tests précèdent le code de production ; les captures restent sur `vibe/c1-10-captures`. Aucun merge de la PR par Vibe.

---

## Tâches

| N° | Tâche | Fichiers | Dépend de | Critère(s) servi(s) | Fait |
|---|---|---|---|---|---|
| T01 | Vérifier la fusion de C1-9, créer la branche, fusionner les six SVG sans retouche, contrôler leurs SHA-1 et écrire spec, Tasks, Analyze et les états initiaux avant le code | six SVG, spec C1, Tasks/Analyze C1-10, CONVERGENCE, DEVLOG, TODO | — | méthode §2, §2.9 quater, §5.29 | [x] |
| T02 [P] | Étendre le test de cohérence des visuels : deux entrées du registre, ratios arrondis à quatre décimales, présence et SHA-1 aux trois emplacements | `tests/logique/visuels.test.ts` | T01 | §5.29 | [x] |
| T03 [P] | Créer une fixture avec le vrai `FenetreDetailsPiece` et le vrai `Souhaits`, puis les contrôles des trois cas, titres, hauteurs, images, noms accessibles, clic et absence d'étoile | `tests/ui/entree-bouton-souhaits.tsx`, `tests/ui/bouton-souhaits.py` | T01 | §5.29 | [x] |
| T04 | Exécuter les nouveaux tests sans correctif de production, consigner les rouges exacts et prendre les captures « avant » des deux cas sur la branche externe | journaux `/tmp/c1-10-*`, captures externes | T02, T03 | §5.29 | [x] |
| T05 | Insérer les deux entrées exactes après `actions.forge-perks-arme` et étendre seulement `IdBoutonAction` avec les deux identifiants, exception de périmètre autorisée par Ory | `src/data/forge/forgeAssets.ts`, `src/components/BoutonAction.tsx` | T04 | §5.29 | [x] |
| T06 | Remplacer seulement le bouton Souhaits par `BoutonAction`, conserver `data-ajouter-souhait`, les deux `title`, le texte vert, `messageSouhait` et l'ordre ; retirer l'étoile de l'aide sans toucher aux autres boutons | `src/components/FenetreDetailsPiece.tsx`, `src/components/Souhaits.tsx` | T05 | §5.29 | [x] |
| T07 | Rejouer les tests ciblés et les non-régressions, sans adaptation de sélecteur sauf échec réel justifié | tests UI/logique concernés | T05, T06 | §5.29 | [x] |
| T08 | Prendre les captures « après » dans les mêmes conditions, ajouter `bouton-souhaits` à `PORTE-RELEASE.txt`, exécuter `npx tsc -b`, la batterie logique, la porte, les parcours et `npm run build` | captures externes, `tests/ui/PORTE-RELEASE.txt`, journaux `/tmp/c1-10-*` | T07 | §5.29, §6 | [x] |
| T09 | Compléter Tasks, Analyze, CONVERGENCE, DEVLOG et TODO avec les preuves réelles, relire le diff fermé, committer par chemins et pousser | documents et fichiers du sous-lot | T08 | §6, Articles V/VII | [x] |
| T10 | Ouvrir la PR draft vers `draft-ergonomie`, vérifier son existence et son head, obtenir les deux contrôles verts et lire les compteurs CI dans les journaux avant de les reporter | PR C1-10 #132, documents autorisés si un head documentaire est nécessaire | T09 | §6 | [x] |

## Règles de livraison

- Aucun SVG retouché, aucun autre bouton modifié, aucun état sélectionné ajouté.
- Logo validé inchangé : variante B, viseur étoilé Souhaits option D agrandi ×1,40 dans le cercle ; étoile « ★ » retirée des deux libellés de boutons et de l'aide, remplacée par le logo.
- Le texte vert actuel « ★ Déjà dans les Souhaits (ce roll) » et `messageSouhait` restent inchangés.
- `BoutonEquerre` reste importé dans `FenetreDetailsPiece.tsx` tant que les boutons Retour et Revenir au roll réel l'utilisent.
- `BoutonAction.tsx` est une exception de diff autorisée par Ory, limitée à l'union de typage ; aucun transtypage dans `FenetreDetailsPiece.tsx`.
- Captures uniquement sur `vibe/c1-10-captures`, jamais dans la branche de code. Aucun merge : Ory fusionne après la relecture Converge de Claude.
