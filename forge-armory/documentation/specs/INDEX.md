# Index des specs de chantier

Une ligne par spec, tenue à jour à chaque changement de statut (modèle : [`../methode/templates/INDEX-specs.md`](../methode/templates/INDEX-specs.md) ; méthode : [`../methode/README.md`](../methode/README.md) §2 et §4).

**Statuts :** `brouillon` → `validée` (décisions verrouillées, codage autorisé) → `livrée` (merge, tag, DEVLOG) · ou `abandonnée` (avec la raison).

| Spec | Chantier | Date | Statut | Version | Branche / PR | Validation utilisateur | DEVLOG |
|---|---|---|---|---|---|---|---|
| [`SPEC-ERGONOMIE-LOT-A-2026-12-12.md`](SPEC-ERGONOMIE-LOT-A-2026-12-12.md) | Ergonomie lot A — sous-lots A0 → A12 (filet CI, vouvoiement, prérequis avec bouton, Forge auto, lisibilité, clavier, parcours…) | 12/12/2026 | **validée** (12/12/2026, décisions d'Ory verrouillées) | 0.9.0 visée | `draft-ergo-a0-filet` (A0, PR #63) puis `draft-ergo-a0bis-tests-ui`, `draft-ergo-a1-vouvoiement`, … `draft-ergo-a12-parcours` | (en cours) | 12/12/2026 « tests d'interface en CI » + « option A / PORTE-RELEASE.txt » |
| [`SPEC-LEGENDARIUM-2026-10-19.md`](SPEC-LEGENDARIUM-2026-10-19.md) | Legendarium (bibliothèque de Lore en lecture passive) | 19/10/2026 | livrée | 0.5.0 (22/10/2026) | `draft-legendarium`, mergée dans `main` par fast-forward (`821a785`), sans PR | 9 critères d'acceptation vérifiés (`legendarium-acceptation` 34/34) ; retour utilisateur chiffré non retrouvé dans le DEVLOG (spec antérieure à la méthode) | 22/10/2026 « LIVRAISON : branche `draft-legendarium` » et « Passage en version 0.5.0 » |
| [`SPEC-ENCARTS-EQUERRES-2026-11-22.md`](SPEC-ENCARTS-EQUERRES-2026-11-22.md) | Encarts à équerres des blocs repliables — câblage du composant du pack v14 (`BlocRepliable.tsx/.css`), spec design `ENCARTS-BLOCS.md` fait foi | 22/11/2026 | brouillon | — | `draft-encarts-equerres` | (en attente — [À CLARIFIER] §6) | — |
| [`SPEC-CHANGELOG-2026-12-04.md`](SPEC-CHANGELOG-2026-12-04.md) | Bouton « Changelog » en bas de page — CHANGELOG.md lisible depuis le site ET l'application (fenêtre, contenu embarqué au build, moteur markdown-lite pur) | 04/12/2026 | livrée | — | `draft-changelog` | livré (04/12) | — |
| [`SPEC-FILTRE-ENSEMBLE-2026-12-02.md`](SPEC-FILTRE-ENSEMBLE-2026-12-02.md) | Filtre « Ensemble d'armure » — Inventaire du Build Analyzer + Coffre (résolveur Manifest memoïsé, options réelles, correspondance exacte) | 02/12/2026 | validée | — | `draft-filtre-ensemble` | livré (02/12) | — |
| [`SPEC-SOUHAITS-2026-12-02.md`](SPEC-SOUHAITS-2026-12-02.md) | Onglet « Souhaits » de la Forge — liste d'armes recherchées (perks visées + pièce maîtresse, possession, export infographique JPEG/PNG/PDF + JSON) | 02/12/2026 | brouillon | — | `draft-souhaits` | (en attente — [À TRANCHER] §6) | — |
| [`SPEC-AVERTISSEMENT-CACHE-WEB-2026-11-14.md`](SPEC-AVERTISSEMENT-CACHE-WEB-2026-11-14.md) | Avertissement « cache du navigateur » (version Web) — bandeau dans le panneau Load-outs + raccourci export JSON | 14/11/2026 | validée | — | `draft-avertissement-cache-web` | (en cours) | (en cours) |
| [`SPEC-MODS-PHASE-2-2026-11-03.md`](SPEC-MODS-PHASE-2-2026-11-03.md) | Mods-phase-2 (écriture réelle des perks/mods chez Bungie via `InsertSocketPlugFree`, variante A puis B) | 03/11/2026 | livrée | 0.6.0 (04/11/2026) | `draft-mods-phase-2`, PR #27 (mergée le 04/11) ; branche supprimée après livraison | « Parfait ça fonctionne ! » (03/11, mods d'armure) puis « OK ça fonctionne » (04/11, perks d'armes — variante B) | 03-04/11/2026 « MODS-PHASE-2 » (correctifs du premier test réel, clôture du chantier) |
| [`SPEC-MOBILE-PHASE-0-2026-11-05.md`](SPEC-MOBILE-PHASE-0-2026-11-05.md) | mobile-phase-0 (prototype de mesure : site Netlify, Manifest français seul sur Android, diagnostic mobile) | 05/11/2026 (validée le 14/11/2026) | validée | 0.7.2 visée | `draft-pwa` | corrections du 14/11/2026 acceptées (« le reste de la SPEC m'a l'air bien ») | — |
| [`SPEC-ARMES-PERKS-STATS-CLARITY-2026-11-29.md`](SPEC-ARMES-PERKS-STATS-CLARITY-2026-11-29.md) | stats-arme (4 lots : 1 vraies stats des armes, 2 stats simulées, 3 recherche par perks, 4 descriptions Clarity) | 29/11/2026 (lots renumérotés et chantier ouvert le 30/11/2026) | **livrée** (PR #52 mergée sur `main` le 02/12/2026, tag v0.8.0) | 0.8.0 (02/12/2026) | `draft-stats-arme`, PR #52 (branche supprimée après merge) | « OK je valide » (02/12/2026) après test du draft + critères lots 1–4 (A-TESTER) | 30/11 « LOT 1–4 » + 02/12 modifs + « LIVRAISON v0.8.0 » draft-stats-arme |

## Règles

- Une spec = une ligne ; ne jamais supprimer une ligne (une spec abandonnée garde sa ligne et sa raison).
- Une spec `validée` n'a plus aucun `[À CLARIFIER]` (Article VI).
- La ligne passe à `livrée` dans le même commit que l'entrée DEVLOG de livraison (Article VII).
- Les chantiers antérieurs à la méthode (31/10/2026) ne sont indexés que s'ils ont une spec dans ce dossier.
