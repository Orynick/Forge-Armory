# Index des bugs

Une ligne par fiche de bug, tenue à jour à chaque changement de statut. Modèle de fiche : [`../methode/templates/BUG-correctif.md`](../methode/templates/BUG-correctif.md) ; méthode : [`../methode/README.md`](../methode/README.md) §6.

**Statuts :** `diagnostiqué` → `corrigé` → `vérifié` · ou `non reproduit` / `pas un bug` (avec la raison).

| Fiche | Symptôme (court) | Date | Version | Statut | Cause (fichier) | Correctif (commit / PR) | DEVLOG |
|---|---|---|---|---|---|---|---|
| [`BUG-PREMIER-CLIC-DOCTRINE-2026-12-20.md`](BUG-PREMIER-CLIC-DOCTRINE-2026-12-20.md) | premier clic perdu sur une option Doctrine quand le bloc n'est pas actif | 20/12/2026 | 0.10.0 au moins, site et `.exe` | corrigé | `BlocGroupe` déclaré dans le rendu de `GrilleDoctrine.tsx` → remontage des cartes pendant l'activation ; devenu `rendreBlocGroupe` | `da8f82a` / PR #126, branche `draft-ergo-c1-4-finitions` | DEVLOG 20/12/2026 — C1-4 |
| [`BUG-BLOCAGE-CHARGEMENT-2026-12-19.md`](BUG-BLOCAGE-CHARGEMENT-2026-12-19.md) | page figée au chargement (≈ 12,8 s cumulés sur les 20 premières s, connecté) | 18/12/2026 | 0.9.0 et 0.10.0 | diagnostiqué | réouverture synchrone des deux bases des données du jeu FR + EN (`src/lib/manifest/download.ts`, `src/components/RechercheManifest.tsx`) | à venir — sous-lot C1-5 (anglais à la demande) | DEVLOG 19/12/2026 « CHANTIER : ergonomie lot C1 — spec validée, préparation (C1-0) » |

## Règles

- Une fiche = une ligne ; ne jamais supprimer une ligne.
- Pas de correctif sans fiche au statut `diagnostiqué` (cause prouvée) — Constitution, Article XIII.
- La ligne passe à `vérifié` quand le symptôme d'origine a disparu (test + retour d'Ory si le bug était visible), dans le même commit que l'entrée DEVLOG.
