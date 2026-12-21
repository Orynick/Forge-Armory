# TÂCHES — ergonomie lot C1, sous-lot C1-6 (équerres = trait)

**Étape :** Tasks — voir [`../README.md`](../README.md) §2, étape 7.
**Spec associée :** `SPEC-ERGONOMIE-LOT-C1-2026-12-19.md` — §2.8 ter et §5 critère 18 ter.
**Branche :** `draft-ergo-c1-6-equerres`, créée depuis `origin/draft-ergonomie` (`8b05de1`, fusion de C1-5/PR #127), PR vers `draft-ergonomie`.

> Feuille de style seulement : aucun `.tsx` de production ni logique. Les tests et leur preuve rouge précèdent toute modification de `charte.css` et `index.css`.

---

## Tâches

| N° | Tâche | Fichiers | Dépend de | Critère(s) servi(s) | Fait |
|---|---|---|---|---|---|
| T01 | Reporter la clôture C1-5, écrire Tasks/Analyze et ajouter la spec §2.8 ter + critère 18 ter mot pour mot | `CONVERGENCE-ERGONOMIE-LOT-C1.md`, Tasks/Analyze C1-6, `SPEC-ERGONOMIE-LOT-C1-2026-12-19.md` | — | méthode §2, §2.8 ter | [x] |
| T02 | Créer la page minimale et `equerres.py` : épaisseurs/couleurs calculées, angle net et atténuation à `deviceScaleFactor: 8` ; ajouter le script à la porte et constater le rouge sur `8b05de1` | `tests/ui/entree-equerres.tsx`, `tests/ui/equerres.py`, `tests/ui/PORTE-RELEASE.txt` | T01 | §5.18 ter | [x] |
| T03 | Dans `charte.css`, passer les 7 épaisseurs à 1 px et transformer les 120 dégradés de bras/60 bras verticaux selon les couleurs du tableau, sans toucher aux traits horizontaux ni aux autres propriétés | `src/styles/charte.css` | T02 | §2.8 ter, §5.18 ter | [x] |
| T04 | Appliquer les 8 dégradés et l’épaisseur de `.fa-encart.fa-infobulle` dans `index.css` | `src/index.css` | T02 | §2.8 ter, §5.18 ter | [x] |
| T05 | Faire passer `equerres.py`, adapter les 3 assertions de `charte.test.tsx` qui figeaient l’ancienne CSS, exécuter tsc/logique/build et produire puis inspecter les captures bouton, pastille, carte choisie, fenêtres normale/dorée et zooms d’angle | tests UI, `tests/logique/charte.test.tsx`, `documentation/captures/c1-6-equerres/` | T03, T04 | §5.18 ter, §6 | [x] |
| T06 | Compléter DEVLOG/TODO, relire le diff, committer par chemins, ouvrir la PR draft et attendre les deux contrôles CI avec le compteur `equerres` | `DEVLOG.md`, `TODO.md`, PR C1-6 | T05 | §6 | [ ] |
