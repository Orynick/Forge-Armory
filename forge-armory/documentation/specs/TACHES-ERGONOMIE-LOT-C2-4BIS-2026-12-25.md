# TÂCHES — lot C2-4 bis : index des perks complété à la demande (BUG-INDEX-PERKS-PARTAGE)

Méthode : bug fix (README §6). Fiche : [`../bugs/BUG-INDEX-PERKS-PARTAGE-2026-12-25.md`](../bugs/BUG-INDEX-PERKS-PARTAGE-2026-12-25.md). Branche : `draft-ergo-c2-4bis-index-perks` (depuis `draft-ergonomie` `fdf7333`) ; PR **en brouillon** vers `draft-ergonomie`.

| # | Tâche | Fichiers | Dépend de | Spec | État |
|---|---|---|---|---|---|
| 1 | Test rouge : section « BUG-INDEX-PERKS-PARTAGE » (base neuve : complément `[5009]` → `[5009, 5010]`, progression = 1, concurrence sans double lecture) | `tests/logique/index-perks-armes.test.ts` | — | fiche §1.2 | [x] `032d55e` — 94/95 suites, 2157/2163 |
| 2 | Test UI rouge du symptôme : Inventaire construit l'index d'abord, Collection cherche « Trait 1a » → 5009 doit sortir ; fixture arme 5009 sous `?inventaire` (instantanés inchangés) | `tests/ui/forge-inventaire.py`, `tests/ui/entree-forge.tsx` | 1 | fiche §1.2 | [x] `0ce2f7b` — forge-inventaire 95/96, 11.1 rouge |
| 3 | Correctif limité à la cause : cache = promesse + hashes lus par base ; complément à la demande (nouvel objet, perks fusionnées/dédoublonnées/triées) ; chaînage des appels simultanés ; échec non mis en cache | `src/lib/manifest/indexPerksArmes.ts` seul dans `src/` | 1, 2 | fiche §1.4 | [x] `4b840e6` — logique 95/95 (2163/2163), forge-inventaire 96/96, instantanés inchangés |
| 4 | Fiche (statut corrigé, recette non cochée), `bugs/INDEX.md`, DEVLOG, cette page ; PR brouillon | `documentation/bugs/`, `DEVLOG.md` | 3 | README §6 | [x] |
| Correction de relecture (Claude) | Chemin d'échec : dernier index valide (`dernierValide`) gardé dans le cache, compléments sur `precedent.catch(dernierValide)`, échec remis sur le valide | `src/lib/manifest/indexPerksArmes.ts`, `tests/logique/index-perks-armes.test.ts` | 3 | fiche §2 | [x] `f7638e4` rouge / `9c4b2ba` vert — 95/95, 2165/2165 |

## Vérifications

- `npx tsc -b` 0 erreur ; `npm run test:logique` 95/95 suites, 2163/2163 contrôles (rouge : 94/95, 2157/2163) ; `npm run build` OK.
- UI : `forge-inventaire` 96/96 (rouge 95/96 avant correctif), `forge` 89/89, `recherches-reference` 17/17 (instantanés inchangés, `REGENERER_INSTANTANES` non utilisé), `parcours-perks` 7/7 ; CI verte (porte et 5 parcours).
- Périmètre `src/` : `indexPerksArmes.ts` uniquement. Pas de captures (rien ne change à l'écran, sauf le résultat corrigé).

## Reste à faire

- Reproduction en recette sur la préversion (fiche §3, case non cochée) — Claude/Ory.
