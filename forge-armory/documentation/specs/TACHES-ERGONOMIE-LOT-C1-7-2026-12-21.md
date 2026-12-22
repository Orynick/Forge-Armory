# TÂCHES — ergonomie lot C1, sous-lot C1-7 (index réduit + bilingue au démarrage)

**Étape :** Tasks — voir [`../methode/README.md`](../methode/README.md) §2, étape 7.
**Spec associée :** `SPEC-ERGONOMIE-LOT-C1-2026-12-19.md` — §2.9 bis et §5 critères 23–24.
**Fiche Bug fix :** `documentation/bugs/BUG-BLOCAGE-CHARGEMENT-2026-12-19.md`.
**Branche :** `draft-ergo-c1-7-index`, créée depuis `origin/draft-ergonomie` (`a0c16ca`, fusion de C1-6/PR #128), PR draft vers `draft-ergonomie`.

> Tests écrits et constatés rouges avant le correctif. Les mesures sur les vraies données et dans le Chrome d'Ory sont celles fournies par Claude le 21/12/2026 ; les nouveaux tests et la mesure de construction utilisent exclusivement la fausse base du dépôt et sont identifiés comme tels.

---

## Tâches

| N° | Tâche | Fichiers | Dépend de | Critère(s) servi(s) | Fait |
|---|---|---|---|---|---|
| T01 | Reporter la clôture C1-6, écrire Tasks/Analyze avant le code, ajouter la spec §2.9 bis + critères 23–24 et consigner les mesures §1.5 dans la fiche | `CONVERGENCE-ERGONOMIE-LOT-C1.md`, Tasks/Analyze C1-7, `SPEC-ERGONOMIE-LOT-C1-2026-12-19.md`, fiche de bug | — | méthode §2/§6, §2.9 bis | [x] |
| T02 [P] | Écrire `index-recherche.test.ts` : extraction récursive des textes, exclusions et normalisation ; équivalence ancien/nouveau pré-filtre sur la fausse base ; inclusion sans ligne gagnée pour clés/chemins ; réduction de taille ; suppression des anciennes clés sans toucher `perkSource_…` | `tests/logique/index-recherche.test.ts` | T01 | §5.23, persistance v4 | [x] |
| T03 [P] | Mettre à jour `demarrage-manifest.test.ts` : PC FR+EN à jour/périmé ; décision Ory « Option 2 » FR à jour + EN absent → EN seul automatique sans FR ; autres cas EN absent et téléphone inchangés | `tests/logique/demarrage-manifest.test.ts` | T01 | §2.9 bis, §5.24 | [x] |
| T04 [P] | Mettre à jour `manifest-demarrage.py` : EN en cache prêt sans recherche ; FR à jour + EN absent → EN seul automatique sans réouverture FR (Option 2) ; autres cas EN absent avec bouton inchangé ; échec EN au démarrage puis préparation à la première recherche ; téléphone inchangé | `tests/ui/manifest-demarrage.py`, page d'entrée/doubles si nécessaire | T01 | §5.24, filets §2.9 bis | [x] |
| T05 | Exécuter T02–T04 sur `origin/draft-ergonomie` sans correctif et consigner les compteurs rouges exacts et journaux dans la fiche | fiche de bug, journaux `/tmp/c1-7-*` | T02, T03, T04 | Bug fix §6 | [x] |
| T06 | Exporter `texteRecherchableDefinition`, renommer `jsonNormalise` en `texteNormalise` et l'utiliser dans les deux constructions et les trois lecteurs, sans changer tranches/pauses ni `evaluerCorrespondance` | `src/lib/manifest/search.ts`, `src/lib/manifest/typeArmeSecours.ts`, tests existants | T05 | §2.9 bis, §5.23 | [x] |
| T07 | Passer l'index persistant à `search_v4_…` avec `{ id, texteNormalise }` ; attendre les écritures v4 puis supprimer seulement les anciennes clés `search_` hors v4 dans `searchIndex`, sans toucher `perkSource_…` ni les autres magasins | `src/lib/manifest/search.ts`, `tests/logique/index-recherche.test.ts` | T06 | §2.9 bis, Article X (exception documentée) | [x] |
| T08 | Rétablir sur PC les décisions FR+EN de `origin/main` pour EN en cache ; appliquer l'exception Ory « Option 2 » FR à jour + EN absent → EN seul, sans rouvrir FR ; autres cas et téléphone inchangés | `src/lib/manifest/demarrage.ts`, `src/components/RechercheManifest.tsx`, `tests/logique/demarrage-manifest.test.ts` | T05 | §2.9 bis, §5.24 | [x] |
| T09 | Brancher le démarrage FR+EN dans `RechercheManifest` ; garder la fabrique EN pour le bouton manuel et le filet après échec, avec les textes existants et sans préparation visible dans le cas normal | `src/components/RechercheManifest.tsx` (`anglaisALaDemande.ts` seulement si nécessaire) | T07, T08 | §2.9 bis, §5.24 | [x] |
| T10 | Faire passer les tests ciblés verts, mesurer la construction v4 sur la fausse base et vérifier les non-régressions Manifest/recherche | tests T02–T04 et suites liées | T09 | §5.23–24 | [x] |
| T11 | Exécuter `npx tsc -b`, `npm run test:logique`, `npm run build` ; relire le diff ; compléter fiche §2 bis/§3, INDEX, TODO §0 et DEVLOG avec les chiffres réels, sans cocher la mesure Claude ni le retour Ory | tous les fichiers du sous-lot | T10 | §5.24, §6 | [x] |
| T12 | Committer par chemins, pousser `draft-ergo-c1-7-index`, ouvrir la PR draft avec Tasks/Analyze/preuves rouges/exception Article X/limite fausse base, attendre les deux contrôles CI et reporter les compteurs exacts | tous les fichiers du sous-lot, PR C1-7 | T11 | §6 | [ ] |

## Règles de livraison

- Aucun merge : Ory fusionne après la relecture Converge de Claude.
- Ne pas modifier `evaluerCorrespondance`, le classement, les catégories, la recherche bilingue ou `perkSource`.
- Ne pas renommer `sqlite_fr_v2` / `sqlite_en_v2` ni aucune donnée utilisateur. La version v4 concerne uniquement un cache recalculé depuis les données publiques du jeu.
- Ne pas présenter la comparaison réelle des 30 recherches comme refaite localement : elle est fournie par Claude ; les tests C1-7 utilisent la fausse base.
