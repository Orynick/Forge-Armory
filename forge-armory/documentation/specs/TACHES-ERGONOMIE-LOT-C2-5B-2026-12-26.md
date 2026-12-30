# TÂCHES — lot C2-5b : recherche et filtres dans les Souhaits

Spec : [`SPEC-ERGONOMIE-LOT-C2-2026-12-24.md`](SPEC-ERGONOMIE-LOT-C2-2026-12-24.md) §2.1, §2.4, §2.5, §5 (case 18). Branche : `draft-ergo-c2-5b-souhaits` (depuis `draft-ergonomie` `4aebf83`) ; PR **en brouillon** vers `draft-ergonomie`.

## Décisions actées (Claude ; Ory peut changer)

1. Les cartes de Souhaits ne changent pas (pas de ligne `data-perks-trouves`).
2. Les sections restent ; au repos l'écran est identique ; avec un filtre actif, chaque section ne montre que ses souhaits qui passent (compteur = nombre affiché), une section vide est masquée.
3. « Plus de filtres » = une seule ligne `["colonnes"]`.
4. Barre : « {N} armes sur {T} dans vos Souhaits » (`unite="armes"`, `libelleTotal="dans vos Souhaits"`).
5. `perk:` et mots libres sur perks = perks **possibles** du modèle (index construit au premier besoin et dès que le texte n'est pas vide, sur les seuls hashes des souhaits).
6. Nom anglais comme C2-4b : `PageForge.tsx` transmet `dbEn` à `Souhaits` (une ligne, extension décidée).
7. Exports (JSON, infographie) gardent toute la liste quel que soit le filtre.

| # | Tâche | Fichiers | Dépend de | État |
|---|---|---|---|---|
| 1 | Aide pure `src/lib/souhaits/explorateur.ts` (`souhaitsVersExplorables`, `filtrerSections`) ; tests rouges puis verts | `src/lib/souhaits/explorateur.ts` (nouveau), `tests/logique/souhaits-explorateur.test.ts` (nouveau) | — | [x] |
| 2 | `Souhaits.tsx` : explorateur des armes au-dessus des sections (contexte Collection sur index des hashes des souhaits, `perks: "possibles"`, ligne « colonnes », barre « dans vos Souhaits », nom anglais via `dbEn`) ; sections filtrées sur les ids qui passent, ordre gardé, section vide masquée si filtre actif | `src/components/Souhaits.tsx` | 1 | [x] |
| 3 | `PageForge.tsx` : transmet `dbEn` à `Souhaits` (décision 6, une ligne) | `src/components/PageForge.tsx` | — | [x] |
| 4 | Série UI `forge-souhaits.py` (nouvelle) + fixture `?souhaits` dans `entree-forge.tsx` (≥ 3 souhaits, 2 catégories, instantanés inchangés) | `tests/ui/forge-souhaits.py`, `tests/ui/entree-forge.tsx` | 2, 3 | [x] |
| 5 | Vérifs, captures `captures/pr-152/`, DEVLOG, PR #152 brouillon, CI | — | 1–4 | [x] |

## Règles

- Rouge d'abord (commit seul), puis vert, puis l'écran. Instantanés inchangés (`REGENERER_INSTANTANES` interdit).
- Jamais d'assertion affaiblie ; les contrôles existants de `forge.py` (Souhaits) restent verts sans changement d'attendu.
- Hors périmètre : les cartes de Souhaits, les exports, la fenêtre Détails.

## Correction de relecture (Claude)

- 26/12/2026 (PR #152) : l'index des perks est complété quand la liste de souhaits grandit (import ou ajout via `EVENEMENT_SOUHAITS_MODIFIES`) — `construireIndexPerksArmes` rappelé avec les hashes du moment ; le cache C2-4 bis ne relit que les manquants et rend le même objet si rien ne manque ; un échec laisse l'index précédent. Contrôle UI rouge (23/24, `perk:"rainurage polygonal"` → 0 carte sans le correctif) puis vert (forge-souhaits 24/24).
