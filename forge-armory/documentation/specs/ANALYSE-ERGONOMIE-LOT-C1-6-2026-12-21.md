# ANALYSE de cohérence — ergonomie lot C1, sous-lot C1-6 (équerres = trait)

**Étape :** Analyze — voir [`../README.md`](../README.md) §2, étape 8.
**Documents analysés :** mission C1-6 et décision d’Ory du 21/12/2026 · spec C1 · Tasks C1-6 · aperçu validé · CSS réelle de `origin/draft-ergonomie` à `8b05de1`.
**Fait par :** Vibe — relecture Converge par Claude sur la PR.

---

## 1. Contrôles faits avant le code

1. **Couverture** : le critère 18 ter est couvert par T02 (test rouge), T03/T04 (CSS), T05 (pixels et captures) et T06 (CI). Aucun `.tsx` de production ni module logique n’est dans le périmètre.
2. **Comptes réels** : `charte.css` contient 7 déclarations `--fa-trait` à 2/3 px, 60 dégradés avec taille `var(--fa-bras) var(--fa-trait)` et 60 avec `var(--fa-trait) var(--fa-bras)`. `index.css` en contient 1 déclaration et 4 + 4 pour `.fa-encart.fa-infobulle`.
3. **Couleurs** : les 15 blocs de fond de la charte correspondent aux teintes du tableau : neutre, cyan, doré, désactivé, six pastilles, carte choisie, encart normal et encart doré. Les variantes `.fa-eq:hover:not(:disabled)` et `.fa-eq--enjeu:hover:not(:disabled)` partagent les blocs `:focus-visible` et seront nommées dans la PR.
4. **Invariants** : seuls les dégradés de bras et les positions des bras verticaux changent. Les traits horizontaux, fonds, titres, lueurs, textes, `--fa-bras`, tailles et marges restent identiques.
5. **Mesure pixel** : le test utilisera de vraies captures Chromium à `deviceScaleFactor: 8`, la somme R+G+B pour l’angle et l’écart au fond pour l’atténuation. Les coordonnées seront vérifiées sur la base ; le rouge initial sera consigné sans assouplir les seuils demandés.
6. **Aperçu** : le fichier téléversé est un JPEG de 1024 × 897. Sa conversion en PNG au chemin demandé est un changement de conteneur sans retouche ; il ne sera pas présenté comme une nouvelle maquette.
7. **Constitution** : Articles III (test d’abord), V (fichiers listés), VI (textes mot pour mot), IX (vrai navigateur) et X (aucune donnée/clé touchée). Aucun calcul métier ni écriture externe.

## 2. Constats

| N° | Sévérité | Constat | Correction | Décision |
|---|---|---|---|---|
| 1 | Important | Le chevauchement et l’atténuation doivent être mesurés sur des pixels, pas déduits des seules chaînes CSS | Capture à échelle 8, échantillons dans le premier tiers et au bout du bras, preuve rouge sur `8b05de1` avant CSS | Assistant, seuils de la mission inchangés |
| 2 | Mineur | L’aperçu fourni est JPEG alors que le chemin validé demande `.png` | Conversion PNG sans retouche, dimensions conservées | Résolu |
| 3 | Important | Trois assertions de `tests/logique/charte.test.tsx` figent l’ancienne épaisseur, les anciennes positions et le blanc de `.fa-encart` | Adapter seulement ces trois contrôles aux valeurs C1-6, sans réduire leur portée, et nommer le fichier dans la PR | Résolu après échec démontré : 32/35 puis 35/35 |

## 3. Bilan

- Critère d’acceptation : **1** (18 ter), couvert par une tâche de test et une tâche CSS par feuille : **100 %**.
- Constats : **0 bloquant ouvert**, **1 important avec correction prévue**, **1 mineur résolu**.
- **Verdict : ✅ prêt à coder**, après écriture du test et constat du rouge sur la base.

## 4. Preuve rouge avant CSS

Sur `origin/draft-ergonomie` à `8b05de1`, `tests/ui/equerres.py` donne **1/44 contrôles** (seul l'absence d'erreur JavaScript est vert). Les deux angles sont rouges : bouton **617/436 = +41,5 %**, encart **765/673 = +13,7 %**, au-dessus du seuil de 5 %. L'atténuation est rouge : écart au fond **662 près de l'angle → 183 au bout** (27,6 %), avec un ancien arrêt encore visible au lieu de transparent. Journal : `/tmp/c1-6-rouge-equerres.log`.

## 5. Résultats après CSS

- `equerres.py` : **44/44**. Angle bouton **426/423 = +0,71 %**, angle encart **424/423 = +0,24 %** ; atténuation **347 → 6 = 1,73 %** du contraste initial. Journal : `/tmp/c1-6-vert-equerres-final.log`.
- Comptes validés : `charte.css` **7 épaisseurs à 1 px, 120 arrêts à 35 %, 60 bras verticaux raccourcis** ; `index.css` **1 épaisseur, 8 arrêts, 4 bras verticaux**. Les traits horizontaux, `.fa-encart__ligne` et les `filter` sont identiques à la base.
- `npx tsc -b` **0 erreur**, `npm run test:logique` **90/90 suites, 1814/1814 contrôles**, `npm run build` **OK**. Les trois assertions logique adaptées passent **35/35** dans `charte.test.tsx`.
- Cinq vues et deux zooms inspectés dans `documentation/captures/c1-6-equerres/` : teintes adoucies, atténuation visible et jonction homogène, y compris sur la fenêtre dorée.
- **CI GitHub verte sur `abc1a33`, les deux contrôles sur push et pull_request** (runs `50765575671` / `50765635804`, journaux lus) : `equerres` **44/44**, porte **48/48 séries, 1249/1249 contrôles**, parcours **5/5, 43/43**, logique **90/90 suites, 1814/1814 contrôles**. Tous les tests UI existants restent verts.
