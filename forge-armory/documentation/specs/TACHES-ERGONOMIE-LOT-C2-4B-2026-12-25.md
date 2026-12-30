# TÂCHES — lot C2-4b : explorateur des armes dans la Collection (+ anglais, `effet:` sur les perks possibles)

Spec : [`SPEC-ERGONOMIE-LOT-C2-2026-12-24.md`](SPEC-ERGONOMIE-LOT-C2-2026-12-24.md) §2.4, §3.0, §3.1, §2.10, §5. Branche : `draft-ergo-c2-4b-collection-armes` (depuis `draft-ergonomie` `90d19e9`) ; PR **en brouillon** vers `draft-ergonomie`.

## Décisions actées (Claude ; Ory peut changer)

1. « Façonnée » non proposée dans la Collection (pas d'exemplaires).
2. Barre : « sur T dans le jeu », T = armes du champ « Définitions » choisi.
3. Anglais (différence (c)) : nom de l'arme, Collection **et** Inventaire, quand la base EN est chargée.
4. Extension de périmètre décidée (3 fichiers hors §3.1) : `RechercheManifest.tsx` (`onBaseAnglaisChargee`), `DashboardPage.tsx` (état `dbEn`), `PageForge.tsx` (transmet `dbEn`).

| # | Tâche | Fichiers | Dépend de | État |
|---|---|---|---|---|
| 1 | Module pur : `nomAnglais`, `obtention`, `dansCollections` ; réglages `obtention`, `definitions` ; tests rouges puis verts (`74e72e9` 35/39 → `ae76f0a` 39/39, 95/95 — 2170/2170) | `src/lib/forge/explorateurArmes.ts`, `tests/logique/explorateur-armes.test.ts` | — | [x] |
| 2 | Index : `descriptions` + `effetsArme`, fusion dans le complément C2-4 bis ; tests rouges puis verts (`00da589` → `f38f725`, 25/25, 95/95 — 2173/2173) | `src/lib/manifest/indexPerksArmes.ts`, `tests/logique/index-perks-armes.test.ts` | — | [x] |
| 3 | `CollectionArmes.tsx` sur `ExplorateurForge` (décisions 1–3) — `0465f5f` | `src/components/CollectionArmes.tsx` | 1, 2 | [x] |
| 4 | `InventaireArmes.tsx` : `nomAnglais` + `effetsDe` en mode « possibles » (2 ajouts) — `0465f5f` ; R11–R14 identiques | `src/components/InventaireArmes.tsx` | 1, 2 | [x] |
| 5 | Base anglaise jusqu'à la Forge (décision 4) — `0465f5f`, contrôle anglais via `?anglais=1` | `RechercheManifest.tsx`, `DashboardPage.tsx`, `PageForge.tsx` | — | [x] |
| 6 | Filet R1–R10, seconde passe `filtrerArmesExplorateur` — `52e7589`, 10/10 identiques à l'instantané (aucune différence (b)/(c)), instantané inchangé | `tests/logique/recherches-reference.test.ts` | 1, 2 | [x] |
| 7 | Tests UI — `7276da5` : `forge` 99/99, `forge-inventaire` 96/96 (11.1 en étiquette `perk:`), `recherches-reference` 17/17, `parcours-perks` 7/7, `faconnee-listes` 19/19, `menu-choix` 71/71, `saisons` 23/23 | `tests/ui/forge.py`, `tests/ui/forge-inventaire.py`, `tests/ui/entree-forge.tsx` | 3, 4, 5 | [x] |
| 8 | Vérifs, captures `captures/pr-150/`, DEVLOG, PR #150 brouillon, CI | — | 1–7 | [x] |

## Règles

- Rouge d'abord (commit seul), puis vert, puis l'écran. Rien d'autre dans `src/` que la liste + les 3 fichiers de la décision 4.
- Instantanés inchangés : `REGENERER_INSTANTANES` interdit. R11–R14 identiques. Différences acceptées : (b) mot → perk, (c) nom anglais ; listées dans la PR réf par réf ; toute autre différence **bloque**.
- `filtrerArmes` / `FiltresArmes` restent dans `catalogueArmes.ts` (l'instantané les utilise).

## Correction de relecture (Claude)

- `5fc5fe6` (25/12/2026) : « Obtenue ou non » n'est plus proposée dans « Plus de filtres » tant que les collections du compte ne sont pas lues (retour à « toutes » à la déconnexion) ; `perksTrouvees` passe par deux tables par clé (`explorableParHash`, `nomPerkParCle`) au lieu d'une recherche linéaire par carte. Assertion affaiblie de `forge.py` rétablie (panneau = `[colonnes, definitions]`, liste intacte de 2 armes, aucune grisée — collections refusées et non connecté) ; contrôle « Jamais obtenues sur liste vide » supprimé. forge 98/98, logique 95/95 — 2183/2183, tsc 0, build OK, instantanés inchangés.
