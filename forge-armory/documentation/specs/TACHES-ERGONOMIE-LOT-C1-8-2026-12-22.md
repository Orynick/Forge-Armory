# TÂCHES — ergonomie lot C1, sous-lot C1-8 (infobulle unique)

**Étape :** Tasks — voir [`../methode/README.md`](../methode/README.md) §2, étape 7.
**Spec associée :** `SPEC-ERGONOMIE-LOT-C1-2026-12-19.md` — §2.1, décision C1-8 et §5 critères 25–26.
**Fiche Bug fix :** `documentation/bugs/BUG-BLOCAGE-CHARGEMENT-2026-12-19.md` §1.8 et §2 ter.
**Branche :** `draft-ergo-c1-8-infobulle-unique`, créée depuis `origin/draft-ergonomie` (`8842359`, fusion de C1-7/PR #129), PR draft **#130** vers `draft-ergonomie`.

> Régression de performance du lot C1 : test rouge sur `8842359` avant le correctif, correctif limité à la cause, puis mesures et captures avant/après. Les mesures du Chrome d'Ory sont fournies par Claude ; les médianes de montage de Vibe utilisent uniquement le faux inventaire de test et n’ont aucun seuil bloquant.

---

## Tâches

| N° | Tâche | Fichiers | Dépend de | Critère(s) servi(s) | Fait |
|---|---|---|---|---|---|
| T01 | Clôturer C1-7 dans CONVERGENCE, ajouter la décision C1-8 et les critères 25–26 à la spec, consigner les mesures Claude §1.7/§1.8, mettre TODO à jour et écrire Tasks/Analyze avant tout code | `CONVERGENCE-ERGONOMIE-LOT-C1.md`, spec C1, fiche de bug, `TODO.md`, Tasks/Analyze C1-8 | — | méthode §2/§6, §2.1, §5.25–26 | [x] |
| T02 [P] | Écrire `infobulle-poids.py` et son entrée avec 300 armes à cinq perks + origine : zéro « i » et zéro enveloppe sur PC, compte d'éléments ≤ référence calculée, « i » et ouverture sur tactile, médiane de cinq montages affichée sans seuil ; ajouter le contrôle source interdisant les crochets React dans `InfobullePerk` | `tests/ui/infobulle-poids.py`, `tests/ui/entree-infobulle-poids.tsx`, `tests/ui/faux/inventaireVolumineux.ts`, `tests/logique/infobulle-perk.test.ts` | T01 | §5.25, A.2/A.3, Bug fix | [x] |
| T03 | Exécuter les nouveaux contrôles sur `8842359` sans correctif et consigner le rouge exact ; prendre les captures PC fermées/ouvertes des sept endroits avant le changement | journaux `/tmp/c1-8-*`, `documentation/specs/apercus/c1-8/avant/` | T02 | §5.25, Bug fix §6 | [x] |
| T04 | Créer le gestionnaire de module et `InfobulleGlobale` montée une fois ; y déplacer contenu, minuteurs, modes, position, Échap, toucher ailleurs et surveillance du déclencheur seulement pendant l'ouverture ; monter dans `App` | `src/components/InfobulleGlobale.tsx` (nouveau), `src/App.tsx` | T03 | §2.1, §5.25, A.1/A.4/A.5 | [x] |
| T05 | Réduire `InfobullePerk` à une fonction sans crochet qui clone l'enfant, compose les gestionnaires et pose les attributs ; sur PC rendre l'enfant seul, sur tactile conserver enveloppe et « i » ; monter la bulle globale dans les entrées de test hors `App` | `src/components/InfobullePerk.tsx`, entrées `tests/ui/entree-*.tsx` concernées | T04 | §5.25, A.2/A.3 | [x] |
| T06 | Adapter seulement les sélecteurs devenus invalides, conserver tous les contrôles de comportement, ajouter le cas « déclencheur retiré → bulle libérée » et ajouter `infobulle-poids` à la porte après vert | `tests/ui/infobulle-perk.py`, `infobulle-build-analyzer.py`, autres tests touchés, `tests/ui/PORTE-RELEASE.txt` | T05 | §2.1, §5.25 | [x] |
| T07 | Faire passer les tests ciblés et la logique, prendre les captures après et comparer pixel à pixel les sept endroits fermés/ouverts ; ajuster `index.css` seulement si une différence de mise en page est mesurée | tests UI/logique, `documentation/specs/apercus/c1-8/apres/`, `src/index.css` si indispensable | T06 | §5.25, A.6, D | [x] |
| T08 | Exécuter `npx tsc -b`, `npm run test:logique`, `npm run build` et les non-régressions UI ; compléter §2 ter, Tasks, Analyze, CONVERGENCE, TODO et DEVLOG avec les chiffres réels, sans verdict Converge ni mesure Claude après fusion | tous les fichiers du sous-lot | T07 | §5.25–26, §6 | [x] |
| T09 | Relire le diff, committer par chemins, pousser `draft-ergo-c1-8-infobulle-unique`, ouvrir la PR draft, attendre les deux contrôles CI et reporter les compteurs lus dans les journaux | tous les fichiers du sous-lot, PR C1-8 #130 | T08 | §6 | [x] |

## Règles de livraison

- Aucun des 13 appelants de `InfobullePerk` ne change, sauf nécessité absolue documentée dans Analyze et la PR.
- Aucun changement de contenu, texte, style, position, chargement ou repli de Mon Inventaire ; le montage permanent de Mon Inventaire reste hors C1-8.
- Aucun merge : Ory fusionne après la relecture Converge de Claude. La mesure Chrome après fusion et le retour A-TESTER restent ouverts.
