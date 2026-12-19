# Index des bugs

Une ligne par fiche de bug, tenue à jour à chaque changement de statut. Modèle de fiche : [`../methode/templates/BUG-correctif.md`](../methode/templates/BUG-correctif.md) ; méthode : [`../methode/README.md`](../methode/README.md) §6.

**Statuts :** `diagnostiqué` → `corrigé` → `vérifié` · ou `non reproduit` / `pas un bug` (avec la raison).

| Fiche | Symptôme (court) | Date | Version | Statut | Cause (fichier) | Correctif (commit / PR) | DEVLOG |
|---|---|---|---|---|---|---|---|

## Règles

- Une fiche = une ligne ; ne jamais supprimer une ligne.
- Pas de correctif sans fiche au statut `diagnostiqué` (cause prouvée) — Constitution, Article XIII.
- La ligne passe à `vérifié` quand le symptôme d'origine a disparu (test + retour d'Ory si le bug était visible), dans le même commit que l'entrée DEVLOG.
