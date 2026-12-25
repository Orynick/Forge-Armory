# TÂCHES — lot C2-4b : explorateur des armes dans la Collection (+ anglais, `effet:` sur les perks possibles)

Spec : [`SPEC-ERGONOMIE-LOT-C2-2026-12-24.md`](SPEC-ERGONOMIE-LOT-C2-2026-12-24.md) §2.4, §3.0, §3.1, §2.10, §5. Branche : `draft-ergo-c2-4b-collection-armes` (depuis `draft-ergonomie` `90d19e9`) ; PR **en brouillon** vers `draft-ergonomie`.

## Décisions actées (Claude ; Ory peut changer)

1. « Façonnée » non proposée dans la Collection (pas d'exemplaires).
2. Barre : « sur T dans le jeu », T = armes du champ « Définitions » choisi.
3. Anglais (différence (c)) : nom de l'arme, Collection **et** Inventaire, quand la base EN est chargée.
4. Extension de périmètre décidée (3 fichiers hors §3.1) : `RechercheManifest.tsx` (`onBaseAnglaisChargee`), `DashboardPage.tsx` (état `dbEn`), `PageForge.tsx` (transmet `dbEn`).

| # | Tâche | Fichiers | Dépend de | État |
|---|---|---|---|---|
| 1 | Module pur : `nomAnglais`, `obtention`, `dansCollections` ; réglages `obtention`, `definitions` ; tests rouges puis verts (34 existants inchangés) | `src/lib/forge/explorateurArmes.ts`, `tests/logique/explorateur-armes.test.ts` | — | [ ] |
| 2 | Index : `descriptions` + `effetsArme`, fusion dans le complément C2-4 bis ; tests rouges puis verts | `src/lib/manifest/indexPerksArmes.ts`, `tests/logique/index-perks-armes.test.ts` | — | [ ] |
| 3 | `CollectionArmes.tsx` sur `ExplorateurForge` (décisions 1–3) | `src/components/CollectionArmes.tsx` | 1, 2 | [ ] |
| 4 | `InventaireArmes.tsx` : `nomAnglais` + `effetsDe` en mode « possibles » (2 ajouts) | `src/components/InventaireArmes.tsx` | 1, 2 | [ ] |
| 5 | Base anglaise jusqu'à la Forge (décision 4) | `RechercheManifest.tsx`, `DashboardPage.tsx`, `PageForge.tsx` | — | [ ] |
| 6 | Filet R1–R10, seconde passe `filtrerArmesExplorateur` (instantané inchangé) | `tests/logique/recherches-reference.test.ts` | 1, 2 | [ ] |
| 7 | Tests UI : `forge.py` section Collection adaptée ; anglais ; 11.1 de C2-4 bis adapté (étiquette `perk:`) | `tests/ui/forge.py`, `tests/ui/forge-inventaire.py`, fixture si besoin | 3, 4, 5 | [ ] |
| 8 | Vérifs, captures `captures/pr-NNN/`, DEVLOG, PR brouillon, CI | — | 1–7 | [ ] |

## Règles

- Rouge d'abord (commit seul), puis vert, puis l'écran. Rien d'autre dans `src/` que la liste + les 3 fichiers de la décision 4.
- Instantanés inchangés : `REGENERER_INSTANTANES` interdit. R11–R14 identiques. Différences acceptées : (b) mot → perk, (c) nom anglais ; listées dans la PR réf par réf ; toute autre différence **bloque**.
- `filtrerArmes` / `FiltresArmes` restent dans `catalogueArmes.ts` (l'instantané les utilise).
