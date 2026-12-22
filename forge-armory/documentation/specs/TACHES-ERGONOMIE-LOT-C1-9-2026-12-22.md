# TÂCHES — ergonomie lot C1, sous-lot C1-9 (défauts vus en recette)

**Étape :** Tasks — voir [`../methode/README.md`](../methode/README.md) §2, étape 7.
**Spec associée :** `SPEC-ERGONOMIE-LOT-C1-2026-12-19.md` — §2.9 ter et §5 critères 27–28.
**Branche :** `draft-ergo-c1-9-recette`, créée depuis `origin/draft-ergonomie` (`1c7b696`, fusion de C1-8/PR #130), PR draft vers `draft-ergonomie`.

> Deux bugs antérieurs au lot C1, également présents sur le public 0.10.0 : cause prouvée, test rouge sur `1c7b696`, correctif limité à la cause, puis vert. Le bouton « Ajouter aux Souhaits » est réservé à C1-10 et ne doit pas être touché.

---

## Tâches

| N° | Tâche | Fichiers | Dépend de | Critère(s) servi(s) | Fait |
|---|---|---|---|---|---|
| T01 | Clôturer C1-8 dans CONVERGENCE, ajouter §2.9 ter et les critères 27–28 à la spec, mettre TODO à jour et écrire Tasks/Analyze avant tout code de production | `CONVERGENCE-ERGONOMIE-LOT-C1.md`, spec C1, `TODO.md`, Tasks/Analyze C1-9 | — | méthode §2, §2.9 ter, §5.27–28 | [x] |
| T02 [P] | Remplacer le nom inventé par « Rayon du souffle » dans le cas lance-roquettes et ajouter le cas lance-grenades : rayon en tête à gauche, Coups par minute et Chargeur à droite | `tests/logique/inventaire-stats-jeu.test.ts` | T01 | §5.27 | [x] |
| T03 [P] | Créer une page avec au moins deux vrais blocs, le vrai SelecteurInventaire et une Modale ouverte depuis un bloc ; écrire les contrôles `elementFromPoint`, fond, clic interne, Échap bulle puis fenêtre et focus piégé | `tests/ui/entree-fenetre-au-dessus.tsx`, `tests/ui/fenetre-au-dessus.py` | T01 | §5.28 | [x] |
| T04 | Exécuter les nouveaux tests sur `1c7b696` sans correctif, consigner les rouges exacts et prendre la capture « avant » sur la branche externe `vibe/c1-9-captures` | journaux `/tmp/c1-9-*`, captures externes | T02, T03 | §5.27–28, Bug fix | [x] |
| T05 | Ajouter « rayon du souffle » au canal 1 en conservant « rayon de souffle » ; ne changer aucun autre canal | `src/components/StatsArme.tsx` | T04 | §5.27 | [x] |
| T06 | Rendre dans `document.body` par `createPortal` les trois couches atteintes, styles et z-index inchangés ; ne modifier aucun CSS de bloc | `src/components/FenetreDetailsPiece.tsx`, `src/components/Modale.tsx`, `src/components/RappelDoctrine.tsx` | T04 | §5.28 | [x] |
| T07 | Rejouer les tests ciblés et les non-régressions ; adapter seulement un sélectateur réellement invalidé par le portail, ligne par ligne et sans perte de portée | tests UI/logique concernés | T05, T06 | §5.27–28 | [x] |
| T08 | Prendre la capture « après » dans les mêmes conditions sur `vibe/c1-9-captures`, exécuter `npx tsc -b`, la batterie logique complète, la porte UI, les parcours et `npm run build`, et ajouter le nouveau test à `PORTE-RELEASE.txt` pour validation CI | captures externes, journaux `/tmp/c1-9-*`, `tests/ui/PORTE-RELEASE.txt` | T07 | §6 | [x] |
| T09 | Compléter Tasks, Analyze, CONVERGENCE, DEVLOG et TODO avec les preuves réelles, relire le diff limité, committer par chemins et pousser | documents et fichiers du sous-lot | T08 | §6, Articles V/VII | [x] |
| T10 | Ouvrir la PR draft vers `draft-ergonomie`, obtenir les deux contrôles verts sur le head initial, lire les compteurs CI dans les journaux et les reporter ; faire revérifier séparément le head documentaire final dans la PR | PR C1-9 #131, documents autorisés pour le head documentaire | T09 | §6 | [x] |

## Règles de livraison

- Aucun CSS de bloc, aucun z-index modifié, aucun changement de style ou de contenu validé.
- `CollectionArmes`, `CollectionArmures`, `FicheBuild`, `FenetreChangelog`, Crédits, `PanneauLoadouts` et `PanneauResultat` ne sont pas modifiés sans preuve contraire dans l'inventaire.
- Aucune clé API d'Ory ; seule la table publique `DestinyStatDefinition` française du Manifest Bungie est utilisée pour vérifier les variantes.
- Captures uniquement sur `vibe/c1-9-captures`, jamais dans la branche de code. Aucun merge : Ory fusionne après la relecture Converge de Claude.
