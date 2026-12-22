# TÂCHES — ergonomie lot C1, sous-lot C1-12 (roll ajouté aux Souhaits reconnu)

**Étape :** Tasks — voir [`../methode/README.md`](../methode/README.md) §2, étape 7.
**Spec associée :** `SPEC-ERGONOMIE-LOT-C1-2026-12-19.md` — §2.9 sexies et §5 critère 31.
**Branche :** `draft-ergo-c1-12-souhaits-roll`, créée depuis `origin/draft-ergonomie` (`e78da5e`, fusion de C1-11/PR #133). PR draft vers `draft-ergonomie`.

> Bug antérieur au lot C1 traité en Bug fix : cause prouvée, test rouge sur `e78da5e`, correctif limité à la cause, puis verts. Le tour Converge de C1-11 est clos au-dessus de ce fichier dans CONVERGENCE.

---

## Tâches

| N° | Tâche | Fichiers | Dépend de | Critère(s) servi(s) | Fait |
|---|---|---|---|---|---|
| T01 | Vérifier la fusion de C1-11, créer la branche, consigner son verdict et écrire spec, Tasks, Analyze, DEVLOG et TODO avant le code | CONVERGENCE, spec C1, Tasks/Analyze C1-12, DEVLOG, TODO | — | méthode §2, §2.9 sexies, §5.31 | [x] |
| T02 | Étendre la fixture Souhaits avec le faux Manifest réel de test, une arme possédée à perk amélioré et souvenir cosmétique, la fermeture/réouverture et le modèle de Collection | `tests/ui/entree-bouton-souhaits.tsx` | T01 | §5.31 | [x] |
| T03 | Ajouter les contrôles UI du roll reconnu après clic et réouverture, en conservant les dix contrôles C1-10, l'autre roll et la Collection | `tests/ui/bouton-souhaits.py` | T02 | §5.31 | [x] |
| T04 | Exécuter la suite sur `e78da5e` sans correctif et consigner le rouge exact sans interrompre les autres contrôles | journal `/tmp/c1-12-*` | T02, T03 | §5.31, Bug fix | [x] |
| T05 | Extraire le calcul actuel de l'enregistrement dans `rollSouhaitable()`, repli compris | `src/components/FenetreDetailsPiece.tsx` | T04 | §5.31 | [x] |
| T06 | Utiliser ce même calcul dans `gererAjouterSouhait` et `rollActuel`, sans changer stockage, comparaisons, visuels ou messages | `src/components/FenetreDetailsPiece.tsx` | T05 | §5.31 | [x] |
| T07 | Rejouer la suite ciblée et les non-régressions sans perte de portée ni adaptation de sélecteur | tests UI concernés | T05, T06 | §5.31 | [x] |
| T08 | Exécuter `npx tsc -b`, `npm run test:logique`, `npm run build`, la porte `PORTE-RELEASE.txt` et les cinq parcours | journaux `/tmp/c1-12-*` | T07 | §6 | [x] |
| T09 | Compléter Tasks, Analyze, CONVERGENCE, DEVLOG et TODO avec les preuves réelles, relire le diff fermé, committer par chemins et pousser | documents et fichiers du sous-lot | T08 | §6, Articles V/VII | [ ] |
| T10 | Ouvrir la PR draft vers `draft-ergonomie`, vérifier son existence et son head, obtenir les deux contrôles verts et lire les compteurs CI dans les journaux avant de les reporter | PR C1-12, documents autorisés si un head documentaire est nécessaire | T09 | §6 | [ ] |

## Règles de livraison

- Le calcul extrait reproduit exactement l'enregistrement actuel : colonnes affichées non masquées, perk équipé ou version améliorée équipée, index de socket, puis repli sur `perksEquipéesParColonne` si le dictionnaire est vide.
- `rollActuel` utilise ce calcul ; `memeRollDejaSouhaite`, `armeDejaSouhaiteeAutreRoll`, `memesPerks`, `ajouterSouhait` et les lectures de `listerSouhaits` ne changent pas.
- Aucun changement de `stockage.ts`, de format de souhait, de SVG, de CSS, de texte vert, de `title` ou de message de confirmation.
- La fixture C1-10 avec `db={null}` ne suffit pas à reproduire le défaut : le nouveau cas utilise le faux Manifest et une arme possédée dont le roll complet contient une prise cosmétique absente du roll enregistré.
- Aucun fichier hors mission, aucun merge et aucun verdict Converge auto-proclamé : Ory fusionne après la relecture de Claude.
