# TÂCHES — ergonomie lot C1, sous-lot C1-4 (finitions + bug du premier clic en Doctrine)

**Étape :** Tasks (découpage en tâches) — voir [`../README.md`](../README.md) §2, étape 7.
**Spec associée :** `SPEC-ERGONOMIE-LOT-C1-2026-12-19.md` (validée) — §2.4 à §2.8, §3.1 « C1-4 », §5 critères 13 à 18, puis §2.8 bis et critère 18 bis ajoutés par la mission C1-4.
**Branche :** `draft-ergo-c1-4-finitions`, créée depuis `origin/draft-ergonomie` (`4fe63da`), PR vers `draft-ergonomie`.

> Le correctif Doctrine suit la méthode Bug fix (§6) : fiche et diagnostic d'abord, test constaté rouge sur `4fe63da`, puis correctif limité à la cause. Si le diff hors captures et documentation dépasse ≈ 400 lignes, proposer à Ory la scission C1-4a/C1-4b avant livraison.

---

## Règles

- Numérotation `T01`, `T02`… dans l'ordre d'exécution ; une tâche ajoutée plus tard prend le numéro suivant.
- Chaque tâche cite le ou les critères d'acceptation servis.
- `[P]` = peut se faire en parallèle d'une autre tâche (fichiers différents, aucune dépendance).
- Les tests d'interface sont écrits contre le comportement prévu ; le test du bug Doctrine est exécuté et constaté rouge avant le correctif.

## Tâches

| N° | Tâche | Fichiers | Dépend de | Critère(s) servi(s) | Fait |
|---|---|---|---|---|---|
| T01 | Écrire Tasks + Analyze avant le code ; rapporter en haut de CONVERGENCE le tour n° 2 de C1-3a fourni par Ory ; créer la fiche de bug et son index avec le diagnostic prouvé en C1-3b | `documentation/specs/`, `documentation/bugs/` | — | méthode §2 et §6 | [x] |
| T02 [P] | Écrire les contrôles UI A1 : bouton compact « Retirer », nom accessible, absence de `title`, position à droite de « Régler les perks visées », confirmation exacte, Annuler sans suppression puis Retirer avec suppression | `tests/ui/infobulle-build-analyzer.py` | T01 | §5.13 | [x] |
| T03 | Implémenter A1 dans Souhaits avec `BoutonEquerre` et `useConfirmation`, sans changer le stockage ni les autres actions | `src/components/Souhaits.tsx` | T02 | §2.4, §5.13 | [x] |
| T04 [P] | Écrire les contrôles UI A2 : noms suivis des libellés `LIBELLES_SLOT`, virgules, `title` du bloc retiré ; compléter la fixture avec une arme et un casque introuvables | `tests/ui/loadouts.py` | T01 | §5.14 | [x] |
| T05 | Implémenter A2 dans la carte de load-out, en réutilisant les libellés d'emplacement validés par Ory | `src/components/PanneauLoadouts.tsx` | T04 | §2.5, §5.14 | [x] |
| T06 [P] | Écrire les contrôles UI A3/A4 et la variante de fixture `?finitions=1` : phrase d'énergie exacte sans `title`, « 40 (+10) · réel 30 » sur la stat ajustée et aucun « réel » sur une stat non ajustée | `tests/ui/entree-resumebuild.tsx`, `tests/ui/resumebuild.py` | T01 | §5.15, §5.16 | [x] |
| T07 | Implémenter A3/A4 dans ResumeBuild, sans changer les calculs de stats ni le `title` de la barre | `src/components/ResumeBuild.tsx` | T06 | §2.5, §2.6, §5.15, §5.16 | [x] |
| T08 [P] | Mettre à jour les deux attentes FA-RES-01 de `barre-pret.py` avec le nouveau texte exact et les mentions inchangées | `tests/ui/barre-pret.py` | T01 | §5.17 | [x] |
| T09 | Changer uniquement le `message` FA-RES-01 dans le catalogue | `src/lib/codesDefaut.ts` | T08 | §2.7, §5.17 | [x] |
| T10 [P] | Écrire les contrôles UI A6 à 1 050 et 1 400 px, avec et sans `.app-shell` : marge additionnelle sans double dégagement, rectangles disjoints avec au moins 4 px d'écart, et absence de changement sous 1 000 px/tiroir ouvert | `tests/ui/entree-panneau-resultat.tsx`, `tests/ui/panneau-resultat.py` | T01 | §5.18 | [x] |
| T11 | Implémenter A6 selon la décision d'Ory « éviter le double dégagement » : `BoutonTiroir` mesure sa largeur et la réservation existante, puis transmet seulement `max(0, largeur + 4 − réservation)` par `PanneauLoadouts` à `DashboardPage` ; marge appliquée à la grille large seulement quand le tiroir est fermé | `src/components/SelecteurVues.tsx`, `src/components/PanneauLoadouts.tsx`, `src/pages/DashboardPage.tsx` | T10 | §2.8, §5.18 | [x] |
| T12 | Écrire le contrôle Doctrine nommé « bloc Doctrine non actif → UN SEUL clic sur une carte d'option → l'option est choisie » et le constater **rouge sur `4fe63da`** avant tout correctif | `tests/ui/infobulle-perk.py` | T01 | §5.18 bis, Bug fix §6 | [x] |
| T13 | Corriger la cause prouvée : transformer `BlocGroupe` en fonction de rendu `rendreBlocGroupe(groupe)`, appelée comme fonction, avec `key` sur l'élément racine ; ne pas toucher `BlocRepliable` | `src/components/GrilleDoctrine.tsx` | T12 | §2.8 bis, §5.18 bis | [x] |
| T14 | Retirer le contournement « activer le bloc d'abord » du test Doctrine, ajouter §2.8 bis et le critère 18 bis mot pour mot, puis passer la fiche à « corrigé » après le test vert | `tests/ui/infobulle-perk.py`, `documentation/specs/SPEC-ERGONOMIE-LOT-C1-2026-12-19.md`, `documentation/bugs/BUG-PREMIER-CLIC-DOCTRINE-2026-12-20.md`, `documentation/bugs/INDEX.md` | T13 | §2.8 bis, §5.18 bis, Bug fix §6 | [x] |
| T15 | Produire les captures demandées (Souhaits + confirmation, load-out introuvable, « · réel », poignée à 1 050 px), mettre à jour DEVLOG et TODO §0, puis vérifier le périmètre et la taille du diff | `documentation/captures/`, `DEVLOG.md`, `TODO.md` | T03, T05, T07, T09, T11, T14 | §6 | [x] |
| T16 | Exécuter `npx tsc -b`, `npm run test:logique`, `npm run build` et les tests UI touchés ; ouvrir la PR draft avec Tasks/Analyze/exceptions, attendre les deux contrôles CI verts et reporter leurs compteurs exacts | tous les fichiers du sous-lot | T15 | §6 | [ ] |

## Ajoutées par Converge

| N° | Tâche | Fichiers | Bilan Converge d'origine | Fait |
|---|---|---|---|---|
| T.. | ... | ... | CONVERGENCE du AAAA-MM-JJ, écart n° … | [ ] |
