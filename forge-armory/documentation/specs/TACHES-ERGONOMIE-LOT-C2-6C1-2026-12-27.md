# TÂCHES — lot C2-6c1 : données de recherche de la Forge dans des outils partagés (sans changement visible)

Spec : [`SPEC-ERGONOMIE-LOT-C2-2026-12-24.md`](SPEC-ERGONOMIE-LOT-C2-2026-12-24.md) §2.7, décision Ory 27/12/2026. Branche : `draft-ergo-c2-6c1-outils-partages` (depuis `origin/draft-ergonomie` = `d51af6e`) ; PR **en brouillon** vers `draft-ergonomie`, titre « C2-6c1 : données de recherche de la Forge dans des outils partagés (sans changement visible) ».

## Décisions actées

1. **Règle d'or** : rien ne change à l'écran ni dans le comportement — preuve : les séries passent sans changer une seule attente. Si un attendu doit changer, c'est que le comportement a changé : arrêter et signaler.
2. Quatre hooks dans `src/lib/forge/`, un par écran de recherche, avec `actif` (défaut `true`) : tant qu'il est faux, aucun chargement (catalogue, collections, index) et `null` rendu. Les 4 écrans passent `actif: true` (Inventaire* : leur prop `actif` actuel).
3. `useCollectionsCompte(membership, actif)` : lecture des collections du compte partagée par les deux Collections (mêmes effet/messages, aucune lecture en double).
4. Règles préservées telles quelles dans les hooks : C2-4 bis (cache par base), C2-5b (complément), C2-6b (index anglais via `useIndexPerksAnglais`, même en retard), C2-5a (effets seulement si `effet:` via `aUnEffet`).
5. `Souhaits.tsx` inchangé (pas de Souhaits dans le bloc compact).

| # | Tâche | Fichiers | Dépend de | État |
|---|---|---|---|---|
| 1 | 5 hooks : `useCollectionsCompte` + `useExplorationCollectionArmes` + `useExplorationInventaireArmes` + `useExplorationCollectionArmures` + `useExplorationInventaireArmures` | `src/lib/forge/use*.ts` | — | [x] |
| 2 | Câblage des 4 écrans sur leur hook (état UI gardé dans l'écran ; commentaire ⚠️ CHANGÉ C2-6c1) | `src/components/CollectionArmes.tsx`, `InventaireArmes.tsx`, `CollectionArmures.tsx`, `InventaireArmures.tsx` | 1 | [x] |
| 3 | Contrôle UI `?inactif` : hook monté avec `actif: false` → 0 appel réseau (ni catalogue, ni collections, ni index) et `null` partout | `tests/ui/entree-forge.tsx`, `tests/ui/forge.py` | 1 | [x] |
| 4 | Correctifs de passe verte : (a) `build.mjs` — le faux inventaire s'applique aux imports des hooks (`../bungie/inventaire`) mais PAS au provider `inventairePartage.tsx` (compteur `__lecturesInventaire` inchangé) ; (b) hooks — `explorables`/`contexte` restent calculés quand `actif` repasse à false avec des données chargées (partie cachée garde son rendu) ; (c) `cablage-forge.test.ts` — assertions d'isolation pointent désormais les hooks pour la lecture (`listerObjetsPossedes`, `construireCatalogueArmures`, `lireCollections` via `useCollectionsCompte`) | `tests/ui/build.mjs`, `src/lib/forge/use*.ts`, `tests/logique/cablage-forge.test.ts` | 1–3 | [x] |
| 5 | Vérifs : tsc 0, logique 98/98 — 2242/2242 (chiffres identiques), build OK, UI forge 105/105, forge-inventaire 96/96, forge-armures 61/61, forge-collection-armures 38/38, forge-souhaits 27/27, recherches-reference 17/17, transfert-details 22/22 — aucune attente changée ; instantanés inchangés ; DEVLOG, TACHES cochées, PR brouillon, CI verte | — | 1–4 | [x] |

## Correction de relecture (Claude, PR #155)

- 27/12/2026 (PR #155) : **l'index EN était effacé quand la partie Inventaire était cachée** — les hooks d'armes passaient `actif ? dbEn : null` à `useIndexPerksAnglais` ; `actif` repasse à false en changeant de partie, l'index EN était effacé puis reconstruit au retour. Correction : `dbEn` tel quel (l'index EN ne se construit que si l'index FR existe, et l'index FR ne démarre jamais tant que le hook est inactif — le contrôle `?inactif` reste vert, zéro appel). Une ligne chacun dans `useExplorationCollectionArmes.ts` / `useExplorationInventaireArmes.ts`. Contrôle UI dans `forge.py` : `perk:rampage` → w9, aller-retour par la Collection, résultat immédiat identique, aucune ligne « Indexation des perks… » (forge 106/106). **Non rouge sur l'ancienne version, et pourquoi** : en mode « tirées » (défaut), le match passe par `clesParPiece` (FR ∪ EN lu directement dans db/dbEn), indépendant de l'index ; et la reconstruction EN sur le faux Manifest est terminée avant que la ligne de progression soit observable (sondage 20×50 ms : jamais visible). Le contrôle reste un garde-fou vert.
- 27/12/2026 (PR #155) : **garantie « lecture seule » rétablie sur les hooks** — `cablage-forge.test.ts` applique aux fichiers des hooks les mêmes tests négatifs que sur les écrans (pas de `fetch(`, `POST`/`method:`, `appliquerSimulations`… ; libellés « écran et hook »), plus une assertion d'isolation sur le même modèle pour les deux hooks d'armes (il n'en existait pas pour les écrans d'armes). Logique 98/98 — 2243/2243.

## Règles

- Aucune attente de test modifiée (sauf les deux assertions statiques de `cablage-forge.test.ts`, re-pointées vers les hooks à l'identique de la garantie visée — voir tâche 4c).
- `REGENERER_INSTANTANES` interdit ; instantanés inchangés.
- Pas de capture (aucun changement visible).
- Hors périmètre : `Souhaits.tsx`, tout changement de comportement, C2-6c2 (le bloc compact lui-même).
