# SPEC — Filtre « Ensemble d'armure » (Inventaire + Coffre) — 2026-12-02

**Statut :** validée par la demande utilisateur du 02/12 (« on peut le faire maintenant ») — chantier léger, TODO §32.
**Branche :** `draft-filtre-ensemble`

## 1. Objectif

Filtrer les armures par **nom d'ensemble** (set Armor 3.0) dans l'**Inventaire du Build Analyzer** et le **Coffre**, via un menu déroulant — « toutes les armures d'un ensemble précis, sans taper le nom dans la barre de recherche ». Le filtre existe déjà en Collection (armures) et en Forge des armures ; le manque était ces deux vues.

## 2. Conception

- **Résolution du nom** : via l'index des ensembles du Manifest (`obtenirBonusSet` — mécanisme éprouvé du catalogue des armures), **memoïsé par hash** (`src/lib/manifest/ensembles.ts`) ; jamais d'exception ; sans Manifest → rien ne résout, le menu est masqué ;
- **Options du menu** : ensembles DISTINCTS **réellement présents** dans la vue (pas une liste figée), triés en français ; **menu masqué** s'il n'y a aucune option (rien à filtrer) ;
- **Le filtre** : armures **uniquement**, correspondance **EXACTE** du nom d'ensemble (pas de recherche texte) ;
- **Réinitialisation** : le « ✕ Réinitialiser les filtres » du Coffre remet aussi ce filtre à « tous » ;
- **Périmètre** : `lib/manifest/ensembles.ts` (NOUVEAU), `SelecteurInventaire.tsx` (états, conditions, deux déroulants, réinitialisation). AUCUN autre fichier.

## 3. Critères d'acceptation

1. Menu « Ensemble » dans la rangée de filtres du Coffre et de Mon Inventaire, options = ensembles réellement présents, masqué si aucun ;
2. Armures d'autres ensembles / sans ensemble / armes : ne passent pas le filtre ;
3. « Tous les ensembles » par défaut ; réinitialisation incluse ;
4. `npx tsc -b` 0 erreur ; batterie N/N (suite `ensembles.test.ts` : 11 contrôles) ; build OK ; diff limité au périmètre (Article V).
