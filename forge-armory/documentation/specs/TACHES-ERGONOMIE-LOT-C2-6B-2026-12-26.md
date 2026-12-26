# TÂCHES — lot C2-6b : noms et effets anglais des perks dans la recherche des 3 écrans Forge

Spec : [`SPEC-ERGONOMIE-LOT-C2-2026-12-24.md`](SPEC-ERGONOMIE-LOT-C2-2026-12-24.md) §2.4/§2.7/§3.0, décision Ory 26/12/2026. Branche : `draft-ergo-c2-6b-anglais-perks` (depuis `origin/draft-ergonomie` = `a6b99ed`) ; PR **en brouillon** vers `draft-ergonomie`, titre « C2-6b : noms et effets anglais des perks dans la recherche ».

## Décisions actées

1. **Index fusionné** : l'index EN est construit avec la MÊME fonction (`construireIndexPerksArmes`) sur `dbEn` (propre cache C2-4 bis), puis `fusionnerIndexBilingue(fr, en)` ; `correspondPerks`/`suggestionsPerks`/`effetsArme` INCHANGÉS, appelés sur l'index fusionné.
2. Fusion : armes = union par colonne socket (FR d'abord, puis clés EN nouvelles) ; perks = FR d'abord puis clés EN nouvelles ; descriptions = union, FR prioritaire. Mémoïsée (WeakMap double).
3. Sans `dbEn` : rien ne change (index FR seul).
4. `REGENERER_INSTANTANES` interdit ; R1–R16 identiques.

| # | Tâche | Fichiers | Dépend de | État |
|---|---|---|---|---|
| 1 | `fusionnerIndexBilingue` + test rouge puis vert dans `index-perks-armes.test.ts` | `src/lib/manifest/indexPerksArmes.ts`, `tests/logique/index-perks-armes.test.ts` | — | [x] |
| 2 | Garde-fou `recherches-reference.test.ts` : seconde passe sur index fusionné (`devour` → [5103] seul, `rampage` → {5101,5102,5103,5104,5106}, 5105 hors Collections écartée) ; instantanés inchangés | `tests/logique/recherches-reference.test.ts` | 1 | [x] |
| 3 | Câblage des 3 écrans (Collection › Armes, Inventaire › Armes, Souhaits) : index EN chaîné si `dbEn`, contexte/suggestions/`nomPerkParCle`/progression sur l'index fusionné ; Inventaire : `clesParPiece` FR ∪ EN, `effetsDe`/`nomParClePerks` lus dans db + dbEn | `src/components/CollectionArmes.tsx`, `InventaireArmes.tsx`, `Souhaits.tsx` | 1 | [x] |
| 4 | Fixture `entree-forge.tsx` (`?reference`, traductions EN des perks 6501/6502/6503, pièce w9, 5e souhait s6) + contrôles UI `forge.py` / `forge-souhaits.py` | `tests/ui/entree-forge.tsx`, `tests/ui/forge.py`, `tests/ui/forge-souhaits.py` | 3 | [x] |
| 5 | Vérifs (batterie logique, 8 séries UI, build), captures `captures/pr-154/`, DEVLOG, TACHES cochées, PR #154 brouillon, CI verte | — | 1–4 | [x] |

## Règles

- Rouge d'abord, puis vert. Instantanés inchangés (`REGENERER_INSTANTANES` interdit).
- Les séries UI existantes restent vertes sans changement d'attendu.
- Hors périmètre : tout ce qui n'est pas la recherche par perks (mots libres, `perk:`, `effet:`) des 3 écrans quand `dbEn` est chargée.
