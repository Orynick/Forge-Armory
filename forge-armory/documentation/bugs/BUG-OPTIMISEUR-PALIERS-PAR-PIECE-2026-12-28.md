# BUG — optimiseur, mode « minimums » : paliers arrondis pièce par pièce, ensembles crus atteints alors qu'il manque des points

**Étape :** Bug fix (diagnostiquer → corriger → tester) — voir [`../methode/README.md`](../methode/README.md) §6.
**Fichier cible :** `documentation/bugs/BUG-OPTIMISEUR-PALIERS-PAR-PIECE-2026-12-28.md`, référencé dans `documentation/bugs/INDEX.md`.
**Date du signalement :** 2026-12-28 — **Signalé par :** Claude, pendant la recette 0.12.0 (compte d'Ory, préversion).
**Version concernée :** au moins 0.4.x (moteur `optimiserBuild`, ancien écran « minimums ») jusqu'à 0.12.0 — site et `.exe`. Rendu **visible** en 0.12.0 : le nouvel écran affiche la vraie somme des stats, et donc « il manque N ».
**Statut :** **diagnostiqué** (28/12/2026). **Correction renvoyée après la 0.12.0** (décision d'Ory du 28/12/2026 : « solution de tri maintenant ») : elle touche le moteur et change les instantanés O de l'optimiseur.

---

## 1. Diagnostiquer

### 1.1 Symptôme

Optimiseur, Chasseur, minimums Arme 100, Classe 100 et Santé 30, avec « Au choix de l'outil » : 55 solutions. La plupart sont marquées « il manque 5 », « il manque 10 » ou « il manque 15 ». Pourtant, le moteur ne garde en principe que des ensembles qui atteignent les minimums.

### 1.2 Reproduction (préversion `v0.12.0.ergonomie`, compte Orygamer#4497, 28/12/2026)

1. Optimiseur, « Atteindre des minimums », minimums Arme 100, Classe 100 et Santé 30, Exotique « Au choix de l'outil ».
2. « Calculer les meilleures combinaisons ».

**Résultat obtenu :** 48 onglets sur 55 disent « il manque N » (premier onglet : « Solution 1 · Poignes du garde-mite il manque 5 »). **Résultat attendu :** les ensembles proposés atteignent les minimums, ou l'écran dit honnêtement qu'aucun ne les atteint. **Reproduit :** oui.

### 1.3 Cause

- **Cause retenue :** `src/data/buildOptimizer.ts` convertit **chaque pièce** en paliers avec `vecteurPaliersPiece`, soit `palier(stat + bonus)`.
  - `palier` (`src/lib/scoring/stats.ts`) arrondit **au palier supérieur** : `Math.ceil(v / 10)`, donc 21 devient 3 paliers, c'est-à-dire 30 points.
  - Ensuite, `enumererGroupe` **additionne les paliers des pièces** et compare cette somme aux minimums exprimés en paliers (`if (paliers[i] < minimumsPaliers[i]) return false`).
  - Résultat : une somme réelle de 95 peut compter pour 100. Avec 5 pièces, l'excès peut aller jusqu'à 5 paliers par stat.
- **Preuve :**
  - `optimiseurFusionne.ts` recalcule `manque` sur les **stats réelles** des 5 pièces (plus le masterwork supposé), et trouve 5 à 15 points manquants sur des ensembles que le moteur a gardés ;
  - le code des deux fonctions citées ci-dessus le confirme.
- **Hypothèses écartées :**
  - le bonus masterwork supposé : « Supposer masterwork : Aucune » pendant la reproduction ;
  - un défaut d'affichage : `manque` est la simple différence entre le minimum et la somme réelle.

### 1.4 Périmètre du correctif (plus tard)

- **Piste :** comparer les **sommes réelles** des stats (plus le masterwork supposé) aux minimums en points, et ne passer en paliers qu'**après** la somme (règle du jeu).
- Garder les priorités. Revoir l'élagage `borneMax` de la même façon.
- **Fichiers :** `src/data/buildOptimizer.ts`, ses tests, les instantanés O de `optimisations-reference`. Leur régénération est à justifier dans la PR.
- **Trivial ?** Non : chantier du moteur, avec sa spec.

## 2. Corriger

- [ ] (après la 0.12.0) test rouge sur un ensemble à 95 réels pour un minimum de 100

## 3. Tester

- [ ] (après la 0.12.0)

## 4. Traçabilité

- Entrée DEVLOG : 28/12/2026 — RECETTE 0.12.0 : décisions de finition (C2-11 à C2-13)
