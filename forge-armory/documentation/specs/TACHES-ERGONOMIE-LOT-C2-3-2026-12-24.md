# TÂCHES — ergonomie lot C2, sous-lot C2-3 (Forge Où × Quoi)

**Étape :** Tasks — voir [`../methode/README.md`](../methode/README.md) §2, étape 7.
**Spec associée :** `SPEC-ERGONOMIE-LOT-C2-2026-12-24.md` — §2.3, §1.4 n° 3 et 6, §3.0 à §3.2, §5 critères 7 à 10 et §6.
**Branche :** `draft-ergo-c2-3-forge-ou-quoi`, créée depuis `origin/draft-ergonomie` (`ed50524`). PR draft vers `draft-ergonomie`.

> But : remplacer seulement la barre de la Forge par deux groupes Où × Quoi et mémoriser ce choix pendant la session, sans changer les écrans sous la barre. « Optimisation » reste seul à droite jusqu'à C2-9b (décision d'Ory du 24/12/2026).

---

## Tâches

| N° | Tâche | Fichiers | Dépend de | Critère(s) servi(s) | Fait |
|---|---|---|---|---|---|
| T1 | Créer le suivi et adapter les tests de la barre, puis ajouter les contrôles Où × Quoi, mémoire, ouverture, optimiseur et stockage ; constater le rouge | présent fichier, `tests/ui/forge.py`, `tests/ui/entree-forge.tsx`, `tests/logique/cablage-forge.test.ts` | — | §2.3, §5.7–10 | [x] |
| T2 | Ajouter `desactive` et `raison` à `BoutonSousMenu`, avec `aria-disabled`, raison, clic/Entrée neutres et style sans lueur | `src/components/SelecteurVues.tsx`, `src/index.css` | T1 | §2.3, §5.8 | [x] |
| T3 | Remplacer la barre par les groupes Où et Quoi, conserver Optimisation à droite et appliquer la règle Souhaits × Armures sans changer les panneaux | `src/components/PageForge.tsx` | T1, T2 | §2.3, §5.7–8 | [x] |
| T4 | Porter `memoireForge` dans `DashboardPage`, appliquer la première ouverture et propager cible, simulations et changements sans stockage | `src/pages/DashboardPage.tsx`, `src/components/PageForge.tsx`, `tests/logique/cablage-forge.test.ts` | T3 | §2.3, §5.9–10 | [x] |
| T5 | Exécuter les suites ciblées et voisines, typage, batterie logique, build, CI, instantanés et diff ; publier les captures avant/après à 1 150 et 380 px | journaux de vérification, branche `captures` | T2 à T4 | §6 | [x] |
| T6 | Consigner l'écart Optimisation, Q4/Q6 et les chiffres dans le DEVLOG, cocher les tâches et ouvrir la PR draft avec rouge/vert et captures | `DEVLOG.md`, présent fichier, PR | T5 | §4 Article XI, §6 | [x] |
| Correction de relecture (Claude) | Décider la première ouverture au montage sans attente, conserver le Où pendant Optimisation, ajouter les quatre contrôles de non-régression et documenter le plafond 2,05 rem | `src/components/PageForge.tsx`, `tests/ui/forge.py`, `tests/ui/entree-forge.tsx`, `tests/ui/optimiseur-ecran.py`, `tests/logique/cablage-forge.test.ts`, `DEVLOG.md` | T6 | §2.3, §5.7–10 | [x] |

## Règles de livraison

- Tests rouges constatés avant le correctif ; assertions existantes adaptées avec une exigence équivalente, jamais affaiblies.
- Aucun changement de `CollectionArmes`, `CollectionArmures`, `InventaireArmes`, `InventaireArmures`, `Souhaits` ou `OptimiseurArmures`.
- Aucune clé `localStorage`/`sessionStorage` nouvelle ; aucune dépendance ; aucun instantané modifié.
- « Optimisation » reste accessible jusqu'à C2-9b et n'est pas mémorisé comme choix Où/Quoi.
- Captures uniquement dans la branche permanente `captures`, dossier `pr-NNN/`.
