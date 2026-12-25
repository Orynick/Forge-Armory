# Index des bugs

Une ligne par fiche de bug, tenue à jour à chaque changement de statut. Modèle de fiche : [`../methode/templates/BUG-correctif.md`](../methode/templates/BUG-correctif.md) ; méthode : [`../methode/README.md`](../methode/README.md) §6.

**Statuts :** `diagnostiqué` → `corrigé` → `vérifié` · ou `non reproduit` / `pas un bug` (avec la raison).

| Fiche | Symptôme (court) | Date | Version | Statut | Cause (fichier) | Correctif (commit / PR) | DEVLOG |
|---|---|---|---|---|---|---|---|
| [`BUG-MOLETTE-BULLE-2026-12-24.md`](BUG-MOLETTE-BULLE-2026-12-24.md) | la molette au-dessus d'une bulle de perk (et sur le fond sombre) fait défiler la page derrière la fenêtre Détails ; une bulle longue est coupée en bas | 22/12/2026 | 0.11.0 et suivantes, site et `.exe` | corrigé | `InfobulleGlobale.tsx` (portail hors de la fenêtre) ; page non bloquée pendant une fenêtre | `90e8737` / PR #145 | DEVLOG 24/12/2026 — CORRECTIF (lot C2, C2-2 bis) : molette au-dessus d'une bulle de perk (BUG-MOLETTE-BULLE) |
| [`BUG-FENETRE-VUE-CACHEE-2026-12-23.md`](BUG-FENETRE-VUE-CACHEE-2026-12-23.md) | fenêtre de la vue Build Analyzer restée affichée après un changement de vue | 23/12/2026 | 0.11.0 site et `.exe` | vérifié sur le site (24/12/2026) ; `.exe` en recette | `createPortal` (C1-9) + vue masquée dans `DashboardPage` | `cc57f98`, version `38c74a8` / PR #140, fusion `d73c4db`, tag `v0.11.1` | DEVLOG 23/12/2026 — CORRECTIF 0.11.1 ; 24/12/2026 — RECETTE 0.11.0 et 0.11.1 |
| [`BUG-PREMIER-CLIC-DOCTRINE-2026-12-20.md`](BUG-PREMIER-CLIC-DOCTRINE-2026-12-20.md) | premier clic perdu sur une option Doctrine quand le bloc n'est pas actif | 20/12/2026 | 0.10.0 au moins, site et `.exe` | vérifié sur le site (22/12 et 24/12/2026) ; `.exe` en recette | `BlocGroupe` déclaré dans le rendu de `GrilleDoctrine.tsx` → remontage des cartes pendant l'activation ; devenu `rendreBlocGroupe` | `da8f82a` / PR #126, branche `draft-ergo-c1-4-finitions` | DEVLOG 20/12/2026 — C1-4 ; 24/12/2026 — RECETTE 0.11.0 et 0.11.1 |
| [`BUG-INDEX-PERKS-PARTAGE-2026-12-25.md`](BUG-INDEX-PERKS-PARTAGE-2026-12-25.md) | recherche par perk de la Collection incomplète en silence si l'Inventaire a construit l'index en premier | 25/12/2026 | 0.11.1, site et `.exe` (depuis le lot 3) | corrigé | `indexPerksArmes.ts` : cache par base seul (`WeakMap<Database, Promise>`), `hashes` ignorés au 2e appel | `4b840e6` / PR draft C2-4 bis (branche `draft-ergo-c2-4bis-index-perks`) | DEVLOG 25/12/2026 — CORRECTIF (lot C2, C2-4 bis) |
| [`BUG-BLOCAGE-CHARGEMENT-2026-12-19.md`](BUG-BLOCAGE-CHARGEMENT-2026-12-19.md) | page figée au chargement (≈ 12,8 s cumulés sur les 20 premières s, connecté) | 18/12/2026 | 0.9.0 et 0.10.0 | corrigé et vérifié pour C1 (0.11.0) ; fond reporté au chantier performance | index de recherche persisté depuis le JSON complet (`src/lib/manifest/search.ts`) et infobulles montées sur chaque perk ; C1-5, puis index v4 réduits aux textes et bilingue au démarrage (C1-7), puis infobulle unique (C1-8) | C1-5 : PR #127 ; C1-7 : PR #129 (fusion `8842359`) ; C1-8 : PR #130 (fusion `1c7b696`) | DEVLOG 21/12/2026 — C1-5 et C1-7 ; 22/12/2026 — C1-8 ; LIVRAISON 0.11.0 |

## Règles

- Une fiche = une ligne ; ne jamais supprimer une ligne.
- Pas de correctif sans fiche au statut `diagnostiqué` (cause prouvée) — Constitution, Article XIII.
- La ligne passe à `vérifié` quand le symptôme d'origine a disparu (test + retour d'Ory si le bug était visible), dans le même commit que l'entrée DEVLOG.
