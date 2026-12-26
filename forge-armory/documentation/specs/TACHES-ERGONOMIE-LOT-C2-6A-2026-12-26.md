# TÂCHES — lot C2-6a : « Transférer vers » dans la fenêtre Détails

Spec : [`SPEC-ERGONOMIE-LOT-C2-2026-12-24.md`](SPEC-ERGONOMIE-LOT-C2-2026-12-24.md) §2.6 et §5 (case 22). Branche : `draft-ergo-c2-6a-transfert-details` (depuis `draft-ergonomie` `f12405b`) ; PR **en brouillon** vers `draft-ergonomie`.

**Article II** : écriture déjà existante (Phase 2 de v0.4.2) qui change de place — même composant `BoutonTransfert`, même liste de destinations, même appel `deplacerObjet`, **même confirmation**. Aucune écriture nouvelle.

## Décisions actées (Claude ; Ory peut changer)

1. Place du bouton : dans la ligne d'actions de la fenêtre, **après le séparateur, juste avant « Appliquer en jeu »** (règle du lot B : actions en jeu à part, à la fin).
2. Les lignes de « Mon Inventaire » gardent leur bouton jusqu'à C2-6c.
3. Un seul transfert à la fois dans la fenêtre : `bloque` pendant le transfert de l'objet affiché.

| # | Tâche | Fichiers | Dépend de | État |
|---|---|---|---|---|
| 1 | Hook `useTransfert(membership, …)` + fonctions pures de message (`src/lib/useTransfert.ts`) ; `SelecteurInventaire.tsx` branché sans changement visible ; test logique rouge puis vert ; `transfert.py` verte sans changement | `src/lib/useTransfert.ts` (nouveau), `src/components/SelecteurInventaire.tsx`, `tests/logique/use-transfert.test.ts` (nouveau) | — | [x] |
| 2 | `FenetreDetailsPiece.tsx` : `<BoutonTransfert enJeu bloque onTransferer>` après le séparateur ; bandeau `data-message-transfert-details` ; origine locale après transfert ; `BoutonTransfert.tsx` : prop facultative `enJeu?` | `src/components/FenetreDetailsPiece.tsx`, `src/components/BoutonTransfert.tsx` | 1 | [x] |
| 3 | Série UI `transfert-details.py` (page `inventaire`, `?partage` pour la relecture) + params de fixture si besoin | `tests/ui/transfert-details.py`, `tests/ui/entree-inventaire.tsx` | 2 | [x] |
| 4 | Vérifs, captures `captures/pr-153/`, DEVLOG, PR #153 brouillon, CI | — | 1–3 | [x] |

## Règles

- `transfert.py`, `detail-popup.py`, `inventaire.py` restent vertes **sans changement d'attendu** (preuve que le §1 ne change rien de visible).
- Jamais d'assertion affaiblie ; instantanés inchangés (`REGENERER_INSTANTANES` interdit).
- Hors périmètre : retrait du bouton des lignes de « Mon Inventaire » (C2-6c), C2-6b (anglais), C2-6c (bloc compact).

## Correction de relecture (Claude)

- 26/12/2026 (PR #153) : `useTransfert` gagne `onLieuFinal` (appelé à chaque `r.lieuFinal`, **avec ou sans partage**) ; la fenêtre Détails s'en sert pour son origine locale (dans l'appli réelle, le partage est toujours là et la fenêtre reste ouverte après la relecture) ; `onAppliqueEnJeu?.()` reste sans partage seulement (pas de double relecture) ; `origineLocale` remis à zéro quand la fenêtre change d'objet. Contrôle rouge `?fenetre=a2&partage=1` (destinations restaient « Chasseur, Titan, Arcaniste », 21/22) puis vert (22/22).
- Noté, pas corrigé (disparition en C2-6c avant livraison) : dans « Mon Inventaire » avec partage, la fenêtre ouverte depuis une ligne se ferme après le transfert (la ligne change de section et la démonte) ; le bandeau de la fenêtre n'est alors pas vu.
