# TÂCHES — ergonomie lot C2, sous-lot C2-1 (moteur de recherche commun)

**Étape :** Tasks — voir [`../methode/README.md`](../methode/README.md) §2, étape 7.
**Spec associée :** `SPEC-ERGONOMIE-LOT-C2-2026-12-24.md` — §2.1 et §5 critère 3, dans le cadre des §3.0, §3.1 et §6.
**Branche :** `draft-ergo-c2-1-moteur-recherche`, créée depuis `origin/draft-ergonomie` (`5c1f3da`). PR draft vers `draft-ergonomie`.

> But : déplacer sans changement la requête du Legendarium dans un module pur commun, y ajouter les critères, les règles de mots et les étiquettes, sans modifier aucun écran ni les résultats actuels. Le passage du Legendarium et d'Accomplissements à « tous les mots » reste réservé à C2-7 et C2-8.

---

## Tâches

| N° | Tâche | Fichiers | Dépend de | Critère(s) servi(s) | Fait |
|---|---|---|---|---|---|
| T1 | Créer la suite `recherche-requete` qui importe le module encore absent, puis constater et consigner son échec initial | `tests/logique/recherche-requete.test.ts` | — | §2.1, §5.3 | [x] |
| T2 | Déplacer tels quels `RequeteRecherche`, `parserRecherche`, `requeteVide` et `correspondRecherche` dans le module commun ; réexporter depuis `modele.ts` sans changer leurs corps | `src/lib/recherche/requete.ts`, `src/lib/legendarium/modele.ts` | T1 | §2.1, §5.3 | [x] |
| T3 | Ajouter les types et fonctions `analyserRequete`, `correspondTexte`, `etiquettesDe` et `retirerEtiquette`, avec leurs commentaires bilingues | `src/lib/recherche/requete.ts` | T2 | §2.1 | [x] |
| T4 | Couvrir les critères, les équivalences avec l'ancienne requête, les deux règles de mots, les étiquettes et leur retrait ; rendre la nouvelle suite verte | `tests/logique/recherche-requete.test.ts` | T2, T3 | §2.1, §5.3 | [x] |
| T5 | Exécuter `npx tsc -b`, `npm run test:logique`, `npm run build` et la CI ; vérifier les non-régressions, les instantanés inchangés et le diff limité au périmètre | journaux de vérification | T4 | §5.3, §6 | [x] |
| T6 | Consigner les chiffres et les commits rouge/vert dans le DEVLOG, cocher les tâches, pousser la branche et ouvrir la PR draft avec la checklist demandée | `DEVLOG.md`, présent fichier, PR | T5 | §6, Article XI | [x] |
| Correction de relecture | Aligner `retirerEtiquette` sur les `clesPermises` de l'appelant avec un troisième paramètre obligatoire, documenter le comportement sur une copie et ajouter les tests de la PR #143 | `src/lib/recherche/requete.ts`, `tests/logique/recherche-requete.test.ts`, `DEVLOG.md` | T6 | §2.1, §5.3 | [x] |

## Règles de livraison

- Aucun composant, écran ou fichier hors périmètre ; aucune assertion existante affaiblie ; aucune dépendance ; aucune capture.
- Ne jamais modifier les instantanés `tests/logique/instantanes/*-reference*.json` ni utiliser `REGENERER_INSTANTANES=1`.
- `legendarium-modele`, `sceaux`, `surlignage`, `legendarium-acceptation`, `recherches-reference` et `optimisations-reference` restent verts sans modification.
- La règle actuelle « au moins un mot » du Legendarium et d'Accomplissements est conservée dans ce sous-lot.
