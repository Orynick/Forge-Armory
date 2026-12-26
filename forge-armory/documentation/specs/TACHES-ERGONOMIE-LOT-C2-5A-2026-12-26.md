# TÂCHES — lot C2-5a : explorateur des armures (Inventaire et Collection)

Spec : [`SPEC-ERGONOMIE-LOT-C2-2026-12-24.md`](SPEC-ERGONOMIE-LOT-C2-2026-12-24.md) §2.1, §2.4, §2.5, §2.10, §5 (cases 16 et 17). Branche : `draft-ergo-c2-5a-forge-armures` (depuis `draft-ergonomie` `cb8d2c2`) ; PR **en brouillon** vers `draft-ergonomie`. C2-5b (Souhaits) à part.

## Décisions actées (Claude ; Ory peut changer)

1. `ExplorateurForge` devient réglable par props facultatives (`clesPermises`, `placeholder`, `ariaLabel`, `aide`, `idChamp`, `menus?`, `onToutEffacer?`) ; sans elles, comportement identique aux armes. `reglages`/`onReglages` : props facultatives quand `menus` + `onToutEffacer` fournis (typage à préciser dans la PR). Pas de duplication du composant.
2. `effet:` sur une armure : texte déjà affiché par la fenêtre Détails — description du perk exotique + descriptions du bonus d'ensemble (`obtenirBonusSet`). Fonctions existantes réutilisées.
3. La case « Seulement les exotiques » disparaît : « Rareté : Exotique » fait la même chose.
4. « Obtenue ou non » (Collection) : proposée seulement si les collections du compte sont lues ; réglage remis à « Toutes » sinon (règle C2-4b).

| # | Tâche | Fichiers | Dépend de | État |
|---|---|---|---|---|
| 1 | Module pur `explorateurArmures.ts` (`CLES_ARMURES = ["effet"]`, `ArmureExplorable`, `ReglagesArmures`, `ContexteArmures`, `filtrerArmuresExplorateur`) ; tests rouges d'abord puis verts | `src/lib/forge/explorateurArmures.ts` (nouveau), `tests/logique/explorateur-armures.test.ts` (nouveau) | — | [ ] |
| 2 | `ExplorateurForge` réglable (props facultatives, décision 1) ; les écrans armes inchangés | `src/components/ExplorateurForge.tsx` | — | [ ] |
| 3 | `InventaireArmures.tsx` sur l'explorateur (menus armures, « Plus de filtres » simulation/doublons/lieu, barre « armures », « ✕ Effacer toutes les simulations ») | `src/components/InventaireArmures.tsx` | 1, 2 | [ ] |
| 4 | `CollectionArmures.tsx` sur l'explorateur (menus, « Plus de filtres » obtention/définitions, règle décision 4, barre « dans le jeu », `effetsDe`) | `src/components/CollectionArmures.tsx` | 1, 2 | [ ] |
| 5 | Filet R15 (seconde passe `filtrerArmuresExplorateur`, instantané inchangé) + R16 (`recherches-reference.py` adapté au nouveau champ, attendu inchangé) | `tests/logique/recherches-reference.test.ts`, `tests/ui/recherches-reference.py` | 1 | [ ] |
| 6 | Tests UI `forge-armures.py` + `forge-collection-armures.py` adaptés sans affaiblir ; séries armes vertes sans changement | `tests/ui/forge-armures.py`, `tests/ui/forge-collection-armures.py` | 2, 3, 4 | [ ] |
| 7 | Vérifs, captures `captures/pr-NNN/`, DEVLOG, PR brouillon, CI | — | 1–6 | [ ] |

## Règles

- Rouge d'abord (commit seul), puis vert, puis l'écran. `filtrerArmures`/`FiltresArmures` restent dans `catalogueArmures.ts` (l'instantané les utilise).
- Instantanés inchangés : `REGENERER_INSTANTANES` interdit. R15/R16 identiques ; toute différence bloque.
- Pas d'affaiblissement d'assertion dans les tests UI : chaque contrôle disparu est remplacé par son équivalent.
