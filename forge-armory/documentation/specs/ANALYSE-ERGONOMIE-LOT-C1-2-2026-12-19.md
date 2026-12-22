# ANALYSE de cohérence — ergonomie lot C1, sous-lot C1-2 « infobulle de perk dans Build Analyzer »

**Étape :** Analyze — voir [`../methode/README.md`](../methode/README.md) §2, étape 8.
**Fichier :** `documentation/specs/ANALYSE-ERGONOMIE-LOT-C1-2-2026-12-19.md`
**Documents analysés :** Spec `SPEC-ERGONOMIE-LOT-C1-2026-12-19.md` (validée) — sous-lot **scindé en C1-2a / C1-2b par décision d'Ory du 19/12/2026** (constat 6) · cadrage `SPEC-ERGONOMIE-LOT-C-2026-12-19.md` §4-§5 · Tâches `TACHES-ERGONOMIE-LOT-C1-2-2026-12-19.md` · `CONVERGENCE-ERGONOMIE-LOT-C1.md` (tours 1 et 2 de C1-1) · Constitution · code de `draft-ergonomie` au commit `9b4faad` (après fusion de la PR #121).
**Fait par :** Vibe (codeur du sous-lot ; relecture Converge par Claude).

> But : contrôler, **avant la première ligne de code**, que la spec, les tâches et le code réel disent la même chose. Règle de passage : **aucun constat « Bloquant » ouvert**.

---

## 1. Contrôles faits

1. **Couverture** : C1-2 sert les critères 6 (plus de `title`), 7 (clic inchangé), 9 (mentions des endroits 3 à 7 + résumé de pièce) et 12 (`obtenirIconesPerksArme`). Chaque critère a au moins une tâche (T01/T02 → 12 ; T03-T05 → 6, 7, 9 ; T06 → 6, 7, 9 ; T07 → 6). Critères 1-5, 8, 10, 11 : C1-1 (livré, PR #121 fusionnée). Critères 13-22 : C1-4/C1-5.
2. **Périmètre** : fichiers des tâches = §3.1 « C1-2 » (`doctrine.ts`, `Souhaits.tsx`, `ResumeBuild.tsx`, `SelecteurInventaire.tsx`, suite de logique, `mon-build-largeur.py`) + exceptions listées dans les Tâches (page d'entrée et script frère de test — autorisées par la demande de sous-lot ; CONVERGENCE, spec, captures, DEVLOG, TODO). `InfobullePerk.tsx` **non modifié** (réutilisé tel quel, demande de sous-lot).
3. **Contradictions** : une ambiguïté de rédaction sur l'endroit 6 (constat 1, **tranchée par Ory** le 19/12/2026) ; pas de contradiction entre sections une fois cette précision posée.
4. **Code réel** (vérifié dans `9b4faad`) :
   - `doctrine.ts` (l. 1937-2040) : `IconesPerksArme = { colonnes: string[]; origine?: { icone, nom, description } }` ; `obtenirIconesPerksArme` met en cache le résultat de `calculerIconesPerksArme` (WeakMap par `db`, clé `maximum:hashes`) ; `calculerIconesPerksArme` délègue le tri à `obtenirPerksArmeNommes` puis ne garde que les URLs. **`obtenirPerksArmeNommes` n'a AUCUN appelant hors `doctrine.ts`** (grep `src` + `tests`) → l'enrichir (hash, description) est additif sans risque ; `colonnes` (URLs) reste produit à l'identique → Article X respecté (fiche et exports intacts). Appelants de `obtenirIconesPerksArme` : `ResumeBuild.tsx` (l. 475), `SelecteurInventaire.tsx` (l. 288, avec un literal `{ colonnes: [], origine: undefined }` à compléter), `FenetreDetailsPiece.tsx` (l. 137, ne lit que `.origine` — l'ajout de `hash` y est sans effet).
   - `Souhaits.tsx` (l. ~306) : le `span[data-perk-visee]` porte un `title` (nom + description + « ✔ obtenue… »), une icône, un nom masqué et le badge ✔ ; le hash visé peut être la base **ou** sa version améliorée (`ameliore?.icone ?? opt?.icone`).
   - `ResumeBuild.tsx` : ligne l. 411 `<div title={db ? texteSurvol(piece, db) : undefined}>` ; icônes de perks l. 482-484 (`<img alt="">` sans `title`, depuis `perksArme.colonnes`) ; origine l. 485-496 (`title` nom + description) ; vignette `VignetteArme` l. 414. Les clics sont sur les boutons (Détails, Équiper), jamais sur la ligne ou les icônes.
   - `SelecteurInventaire.tsx` : `texteSurvol` exporté (l. 117) — sa **1ʳᵉ ligne est le nom de la pièce** (`ligneNom`, suffixe « — Anti-X » compris), puis source, stats, set, perks ; ligne l. 297 `<div title={texteSurvol(piece, db)}>` ; icônes l. ~366 (`<img alt="">`) ; origine l. 376-386 (`title` avec `surlignerVerbesConnus`) ; vignette l. 314. `db` y est une prop **requise** de `LigneObjet`.
   - `VignetteArme.tsx` : ne **transmet pas** les props inconnues (pas de `...rest`) → `InfobullePerk` ne peut pas lui passer `tabIndex`/`aria-describedby` par clonage ; il faut une `<span>` déclencheur autour (constat 4). Fichier **hors** périmètre §3.1 « C1-2 » → ne pas le modifier.
   - `InfobullePerk.tsx` (C1-1) : accepte `perk` (contenu standard) **ou** `texte` (ReactNode libre, pour le résumé de pièce) ; pose `tabIndex={0}` + `aria-describedby` sur un déclencheur non-bouton ; le « i » tactile et les minuteurs sont gérés par le composant. Leçon des tours 1-2 (minuteur d'ouverture annulé avant le test du mode) : sans objet ici, le composant n'est pas modifié.
   - Tests : `mon-build-largeur.py` l. 50 utilise `:scope > div[title]` **avec repli** `?? li.firstElementChild` ; `resumebuild.py` ne lit que le `title` de `[data-badge-simule]` (groupe 5, hors C1-2) ; `selecteur.py` lit les `title` de `.bouton-vue` (hors C1-2) ; aucun test ne lit le `title` des `data-perk-visee`. Aucune suite de `tests/logique/` ne couvre `obtenirIconesPerksArme` / `obtenirPerksArmeNommes` (grep) → suite nouvelle (T01), comme le prévoit la demande de sous-lot.
   - Fixtures de test : `ajouterArmeRevisionAPaliers` (faux Manifest) définit les perks 6901-6933 **avec descriptions** et une colonne d'ORIGINE (6951/6952 « Particularité X », type « Particularité d'origine ») ; `tests/ui/faux/inventaire.ts` permet à une page de fournir ses pièces via `window.__piecesForge` ; les Souhaits se semient en localStorage (clé `forge-armory.souhaits.v1`).
5. **Constitution** : Article I (aucun calcul métier ; l'affichage seul change) · Article II (lecture seule) · Article III (T01 avant T02) · Article V (exceptions listées dans les Tâches) · Article VI (constat 1 posé à Ory **avant** de coder, sa réponse est reportée — pas devinée) · Article VIII (rien à supprimer ici) · Article X (`colonnes` URLs inchangé, aucune clé de stockage, `obtenirPerksArmeNommes` sans appelant export) · Article XII (branche `draft-ergo-c1-2-build-analyzer`, PR vers `draft-ergonomie`, pas de push direct, pas de fusion).
6. **Ordre et dépendances** : T01 (test) → T02 (données) → T03/T04/T05 (composants, en parallèle) → T06 (test UI) ; T07 après T04 ; T08/T09 documentaires indépendants.
7. **Terminologie** : « bulle » = `InfobullePerk` ; « résumé de pièce » = contenu `texte` de la bulle sur la vignette ; « particularité d'origine » = `origine` de `IconesPerksArme` ; « perk visé » = `perksVisées` d'un Souhait.
8. **Décisions d'Ory citées** : bulle « attrapable » (19/12/2026, spec §2.1) → garde-fous des survols dans T06 (ne jamais viser une icône recouverte) ; « i » tactile seulement (§2.1) → rien à faire, géré par le composant ; taille des PR §9 → T10 mesure le diff et scinde si besoin.

## 2. Constats

**Sévérité :** **Bloquant** · **Important** · **Mineur**.

| N° | Sévérité | Contrôle | Où | Constat | Correction proposée | Décision |
|---|---|---|---|---|---|---|
| 1 | Important | Contradiction / rédaction | Spec §2.2 endroit 6 ; `texteSurvol` (1ʳᵉ ligne = nom de la pièce) | « titre = nom de la pièce ; contenu = le texte actuel de `texteSurvol` » : le texte actuel **commence par le nom** → lecture littérale = nom affiché deux fois ; lecture « sans 1ʳᵉ ligne » = suffixe « — Anti-X » perdu. Point non tranché par la spec (Article VI : ne pas deviner). | Question posée à Ory le 19/12/2026 **avant le code** ; **réponse d'Ory : option B** — le titre reprend la 1ʳᵉ ligne du texte actuel (nom + suffixe « — Anti-Champion » compris), puis le reste du texte inchangé (`white-space: pre-line`) ; aucun doublon, texte total strictement identique à aujourd'hui. Reporté en spec §2.2 (T09) et dans la PR. | **Ory, 19/12/2026** |
| 2 | Important | Périmètre / tests | Spec §3.1 « C1-2 » ; demande de sous-lot | Le test UI des endroits 3-7 exige de monter Souhaits, ResumeBuild et SelecteurInventaire : la page `entree-infobulle-perk.tsx` (PageForge) ne les monte pas. | Script frère `infobulle-build-analyzer.py` + page d'entrée dédiée (T06), ajoutés à la porte — option explicitement ouverte par la demande de sous-lot (« ou un script frère ajouté à la porte »). Exception consignée dans les Tâches. | Vibe (infrastructure de test, aucun comportement) |
| 3 | Mineur | Couverture / rédaction | Spec §2.2 endroit 3 ; `INVENTAIRE-INFOBULLES-LOT-C1.md` (groupe 1 : « nom, effet, « obtenue » ») | La spec ne dit pas si la bulle d'un perk visé des Souhaits porte une rubrique « Version améliorée » ; le hash visé peut être lui-même une version améliorée et l'inventaire ne liste que « nom, effet, « obtenue » ». | Contenu = le perk **visé tel quel** (hash visé pour Clarity, nom, description) + mention « ✔ obtenue… » ; **pas** de rubrique « Version améliorée ». Signalé dans la PR pour relecture. | Vibe (lecture de l'inventaire annoté ; Ory tranche en recette si besoin) |
| 4 | Mineur | Code réel | `VignetteArme.tsx` (hors périmètre §3.1) | Le composant ne transmet pas les props : `InfobullePerk` ne peut pas poser `tabIndex`/`aria-describedby` sur lui par clonage. | Ne **pas** modifier `VignetteArme.tsx` (Article V) : envelopper la vignette dans une `<span>` déclencheur dans `ResumeBuild.tsx` / `SelecteurInventaire.tsx` (fichiers du périmètre), avec `aria-label` = nom de la pièce. | Vibe |
| 5 | Mineur | Accessibilité / code réel | `ResumeBuild.tsx` l. 482, `SelecteurInventaire.tsx` (icônes de perks) | Les icônes de perks de colonne ont `alt=""` : aucun nom lisible aujourd'hui, alors que la demande de sous-lot exige « un nom lisible par les lecteurs d'écran (aria-label ou texte masqué = nom du perk) ». | `alt={nom du perk}` posé sur ces icônes (dans les fichiers du périmètre) ; l'origine garde son `alt` existant. | Vibe (exigence de la demande de sous-lot) |
| 6 | Mineur | Taille de PR | Spec §9 | C1-2 touche trois gros fichiers + tests : le diff mesure **≈ 403 lignes** hors documentation/captures (149 modifiées + 254 nouvelles ; 357 en insertions seules) — seuil « ≈ 400 » atteint. | Mesure faite en T10 ; **scission décidée par Ory le 19/12/2026** : C1-2a « Souhaits » (T01-T03, T06 version Souhafts, T08) puis C1-2b « Mon Build + Mon Inventaire » (T04, T05, T07, T09, complément T06), empilée sur la branche C1-2a. Voir la note de scission des Tâches. | **Ory, 19/12/2026** |

## 3. Bilan

- Critères d'acceptation du sous-lot C1-2 : **4** (6, 7, 9, 12), couverts par une tâche : **4** (100 %).
- Constats : **0** bloquant, **2** importants (constat 1 tranché par Ory avant le code ; constat 2 avec correction planifiée en T06), **4** mineurs.
- **Verdict :** ✅ prêt à coder (0 bloquant ouvert).

## 4. Suite donnée

- Constat 1 → décision d'Ory (option B) reportée en T04/T05 (code), T09 (spec) et dans la PR.
- Constat 2 → T06 (script frère + page d'entrée), exception consignée dans les Tâches.
- Constats 3 à 5 → documentés ci-dessus ; constat 3 signalé dans la PR.
- Constat 6 → mesuré en T10 (≈ 403 lignes) puis **arbitré par Ory le 19/12/2026 : scission en C1-2a / C1-2b** (note de scission dans les Tâches ; la présente analyse couvre les deux périmètres, chaque PR cite les tâches qui la concernent).
- Analyse du 19/12/2026, avant la première ligne de code. Si la spec ou les tâches changent de façon notable, l'analyse sera refaite (nouveau fichier).
