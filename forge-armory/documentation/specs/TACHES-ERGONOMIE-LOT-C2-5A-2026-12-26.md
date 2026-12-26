# TÂCHES — lot C2-5a : explorateur des armures (Inventaire et Collection)

Spec : [`SPEC-ERGONOMIE-LOT-C2-2026-12-24.md`](SPEC-ERGONOMIE-LOT-C2-2026-12-24.md) §2.1, §2.4, §2.5, §2.10, §5 (cases 16 et 17). Branche : `draft-ergo-c2-5a-forge-armures` (depuis `draft-ergonomie` `cb8d2c2`) ; PR **en brouillon** vers `draft-ergonomie`. C2-5b (Souhaits) à part.

## Décisions actées (Claude ; Ory peut changer)

1. `ExplorateurForge` devient réglable par props facultatives (`clesPermises`, `placeholder`, `ariaLabel`, `aide`, `idChamp`, `menus?`, `onToutEffacer?`) ; sans elles, comportement identique aux armes. `reglages`/`onReglages` : props facultatives quand `menus` + `onToutEffacer` fournis (typage à préciser dans la PR). Pas de duplication du composant.
2. `effet:` sur une armure : texte déjà affiché par la fenêtre Détails — description du perk exotique + descriptions du bonus d'ensemble (`obtenirBonusSet`). Fonctions existantes réutilisées.
3. La case « Seulement les exotiques » disparaît : « Rareté : Exotique » fait la même chose.
4. « Obtenue ou non » (Collection) : proposée seulement si les collections du compte sont lues ; réglage remis à « Toutes » sinon (règle C2-4b).

| # | Tâche | Fichiers | Dépend de | État |
|---|---|---|---|---|
| 1 | Module pur `explorateurArmures.ts` ; tests rouges (`…`) puis verts 24/24, batterie 96/96 — 2207/2207 | `src/lib/forge/explorateurArmures.ts` (nouveau), `tests/logique/explorateur-armures.test.ts` (nouveau) | — | [x] |
| 2 | `ExplorateurForge` réglable (props facultatives ; reglages/onReglages/types/raretes/archetypes facultatives, fallback par défaut) — séries armes vertes sans changement | `src/components/ExplorateurForge.tsx` | — | [x] |
| 3 | `InventaireArmures.tsx` sur l'explorateur — forge-armures 61/61 | `src/components/InventaireArmures.tsx` | 1, 2 | [x] |
| 4 | `CollectionArmures.tsx` sur l'explorateur (idChamp « armures-collection ») — forge-collection-armures 38/38 ; `texteEffetsArmure` dans catalogueArmures.ts (décision 2) | `src/components/CollectionArmures.tsx`, `src/lib/manifest/catalogueArmures.ts` | 1, 2 | [x] |
| 5 | R15 seconde passe identique à l'instantané (59/59) ; R16 17/17 attendu inchangé | `tests/logique/recherches-reference.test.ts`, `tests/ui/recherches-reference.py` | 1 | [x] |
| 6 | forge-armures 61/61, forge-collection-armures 38/38, diagnostic-energie 14/14, diagnostic-stats-base 10/10 (`02faaf2`) ; forge 98/98, forge-inventaire 96/96, menu-choix 71/71, inventaire 17/17, parcours-inventaire 14/14, simulation-mods-armure 39/39 (champ « armes » scopé dans forge.py) | `tests/ui/forge-armures.py`, `tests/ui/forge-collection-armures.py`, `tests/ui/forge.py`, `tests/ui/diagnostic-energie.py`, `tests/ui/diagnostic-stats-base.py` | 2, 3, 4 | [x] |
| 7 | captures `captures/pr-151/`, DEVLOG, PR #151 brouillon, CI | — | 1–6 | [x] |

## Règles

- Rouge d'abord (commit seul), puis vert, puis l'écran. `filtrerArmures`/`FiltresArmures` restent dans `catalogueArmures.ts` (l'instantané les utilise).
- Instantanés inchangés : `REGENERER_INSTANTANES` interdit. R15/R16 identiques ; toute différence bloque.
- Pas d'affaiblissement d'assertion dans les tests UI : chaque contrôle disparu est remplacé par son équivalent.

## Correction de relecture (Claude)

- Plusieurs étiquettes `effet:` = **ET** (`every`, pas `some`) dans les deux modules — `explorateurArmures.ts` **et** `explorateurArmes.ts` (vu en relisant C2-4a) ; tests rouges d'abord (`effet:énergie effet:puissance`, `effet:orbe effet:puissance`) puis verts (armures 25/25, armes 40/40, batterie 96/96 — 2210/2210, R1–R16 inchangés).
- Les effets ne sont lus (`texteEffetsArmure`) que si une étiquette `effet:` est posée (`aUnEffet` dans les deux écrans) ; `ctx.effetsDe` n'est plus appelé sans étiquette `effet:`.
- Bouton « ✕ Effacer TOUTES les simulations d'armures » retiré (doublon du bouton de la barre) ; aucun contrôle ne le cliquait.
