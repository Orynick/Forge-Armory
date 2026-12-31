# Constitution — Forge Armory

**Date :** 31 octobre 2026 (mises à jour : 1er novembre 2026, 6 novembre 2026, 12 décembre 2026 : Articles V, IX et XIII ; 19 décembre 2026 : Article XIII en vigueur ; 31 décembre 2026 : Article XIV)
**Statut :** actif. Seul l'utilisateur peut la modifier (voir Article XI) : toute modification nécessite sa décision explicite, consignée dans le DEVLOG avec sa justification.

Ces règles sont les principes non négociables du projet. Toute spec de chantier doit s'y conformer ; toute exception doit être justifiée par écrit dans la spec.

---

## Article I — Le moteur déterministe fait foi

Les calculs vérifiables (statistiques, dégâts, DPS, score, comparaisons) sont réalisés par le code de l'application, jamais par l'IA. L'IA interprète et raisonne, elle ne calcule pas. (Voir `documentation/agent-ia/ARCHITECTURE-AGENT-IA.md`, décision structurante n°1.)

## Article II — Phase 1 : aucune écriture chez Bungie

Par défaut, aucun chantier n'écrit chez Bungie (aucun appel API en écriture : équipement, mods insérés, etc.). Toute écriture chez Bungie constitue une **Phase 2** qui doit être déclarée explicitement dans la spec, avec son propre périmètre et ses garde-fous.

## Article III — Tests d'abord pour la logique

Toute évolution de la logique (`src/lib/`, moteur de scoring, parsing) est accompagnée dans la même PR de tests dans `tests/logique/` couvrant le comportement ajouté ou modifié. La batterie complète doit être verte : `npm run test:logique` N/N.

**Échec connu toléré (seule exception, décision du 01/11/2026) :** `tests/logique/icones.test.tsx` (contrôle `element:officielle`) échoue en local mais passe en CI ; la batterie locale s'affiche donc **53/54 suites, 1103/1104 contrôles** et la CI fait foi pour cette suite. Tout autre échec bloque la livraison. Cette exception est suivie en TODO (item 25) et disparaît de cet article dès que le test est corrigé.

## Article IV — Zéro erreur tolérée au build

Avant toute livraison : `npx tsc -b` 0 erreur, `npm run build` réussi, CI GitHub Actions verte sur la PR.

**Précision (leçon du 05/10, DEVLOG §21 TODO) :** `npm run dev` (Vite) ne vérifie PAS les types — une erreur `TS2540` y passe inaperçue et n'apparaît qu'au build. Ne jamais se fier au dev server pour la vérification ; seuls `tsc -b` / `npm run build` / la CI comptent.

## Article V — Périmètre déclaré, périmètre respecté

Chaque spec déclare son **périmètre** (fichiers/fonctionnalités concernés) et son **hors périmètre**. Avant merge (ou, pour un commit direct sur `main`, avant le push — voir README §5), le diff vs `main` est vérifié : aucune modification hors périmètre déclaré sans justification écrite dans la PR (ou dans le message de commit). C'est la règle anti-régression (cf. incident du 28/10/2026 — `git stash pop` non résolu embarquant 2 fichiers hors périmètre, DEVLOG).

**Gestion des branches (leçons du 24/10, DEVLOG) :**
- Jamais de force-push / resynchronisation forcée d'une branche de chantier sans vérifier ensuite que `main` contient bien tout le code livré (un resync post-PR a rendu le commit `f9f1e9d` orphelin et perdu le code des cartes de sceaux de `main`).
- Tout paquet/livrable est construit depuis un `main` à jour — jamais depuis une vieille base (un paquet construit sur la v0.5.0 aurait ramené un projet en v0.5.2 en arrière).
- Un livrable qui remplace des fichiers entiers (ZIP) indique le commit de `main` sur lequel il est construit ; si `main` a changé depuis, les fichiers communs (DEVLOG, INDEX, TODO…) sont fusionnés, jamais écrasés (décision d'Ory du 12/12/2026).

## Article VI — Spec validée avant codage

Aucun code n'est produit avant validation de la spec par l'utilisateur. Les incertitudes sont marquées `[À CLARIFIER: ...]` dans la spec et levées avant codage, pas supposées.

**Exception (décision du 01/11/2026) :** les chantiers triviaux et les corrections mineures, tels que définis dans le [README §5](README.md), peuvent être livrés directement sur `main` sans spec ni branche de chantier. Ils restent soumis aux Articles III, IV, V, VII et X. Un correctif de bug, même trivial, reste soumis à l'Article XIII.3 (fiche de diagnostic d'abord).

**Deux règles dérivées (leçons du DEVLOG) :**
- **Ne pas généraliser une règle métier d'un seul cas** (26/10 : hypothèse « le + de l'ajustement est imposé sur la tertiaire », tirée d'une seule pièce, FAUSSE — corrigée par les 52 armures du compte). Toute règle affirmée dans une spec doit être validée sur plusieurs exemplaires / jeux de données réelles avant d'être verrouillée.
- **Ne pas déplacer ni modifier une UI validée par l'utilisateur sans son accord explicite** (21/10, suite 8 : déplacement des boutons Carrière/Accomplissements annulé comme régression signalée par l'utilisateur).

## Article VII — Traçabilité obligatoire

Chaque livraison laisse une trace : entrée DEVLOG datée (décision, vérifications chiffrées, validation utilisateur), entrée CHANGELOG si visible par l'utilisateur, tag de version, branche de chantier supprimée après merge.

## Article VIII — Simplicité

Pas de sur-architecture : pas d'abstraction nouvelle sans besoin avéré dans le chantier en cours. Un chantier touche le minimum de fichiers nécessaires. Toute complexité ajoutée doit être justifiée dans le plan.

## Article IX — Validation utilisateur chiffrée

Une livraison n'est bouclée que par un retour utilisateur chiffré (ex. « 8/8 »), consigné dans le DEVLOG.

**Tests UI Playwright (`tests/ui/`) — décision d'Ory du 11/12/2026 :** (1) les 5 parcours du test utilisateur (`tests/ui/parcours-*.py`) tournent à chaque envoi sur GitHub (job `interface` de `ci.yml`), sans écran, avec le faux inventaire ; (2) les scripts listés dans `tests/ui/PORTE-RELEASE.txt` tournent avant chaque version du `.exe` (job `tests-interface` de `release.yml`) et la bloquent s'ils échouent ; un script n'entre dans cette liste qu'une fois vert sur GitHub, et le but est d'y mettre tous les scripts de `tests/ui/` ; (3) les séries de `tests/logique/` qui lisent le code source des composants sont remplacées peu à peu par des tests d'écran, au fil des chantiers qui touchent ces composants. En local : `node tests/lancer-interface.mjs` (tous) ou `node tests/lancer-interface.mjs <nom>,<nom>`. Les tests UI doivent ÉCHOUER vite (attente courte) plutôt que de planter après 30 s sur un élément absent (leçon DEVLOG 24/10).

## Article X — Protection des données utilisateur

- Les identifiants internes qui protègent les données de l'utilisateur ne sont **jamais renommés** : `name` et `appId` de `package.json`, les clés de stockage, le dossier `%APPDATA%` repéré au démarrage (module [`electron/dossierDonnees.cjs`](../../electron/dossierDonnees.cjs) ; décision et raisons dans le [DEVLOG](../../DEVLOG.md), entrée « 05/10/2026 — v0.3.0 (suite 12, même version) — Renommage officiel : Forge Armory »). Le nom du dossier projet / du zip, lui, est libre (corrigé le 05/10).
- Aucune donnée ajoutée pour une fonctionnalité interne (ex. simulation de mods : `plugsInsertablesParColonne`, `energie`) ne doit fuiter dans les builds **enregistrés, exportés ou partagés** — l'export les retire (oubli rattrapé le 27/10, DEVLOG).

## Article XI — Évolution de la constitution

La constitution ne change **que sur décision explicite de l'utilisateur**. L'assistant peut **proposer** un nouvel article, une modification ou une nouvelle ligne d'annexe (par exemple après un incident), mais ne les applique jamais de sa propre initiative ni sur la seule base d'une proposition non validée.

Toute modification décidée est consignée dans le **même commit** que son entrée DEVLOG (date, décision de l'utilisateur, justification) ; s'il s'agit d'une leçon, elle est aussi ajoutée à l'annexe ci-dessous, et la date en tête de ce document est mise à jour.

## Article XII — `main` ne reçoit que du code validé et vérifié (décision du 06/11/2026)

`main` est la branche de référence : ce qui s'y trouve est **supposé livré, validé et sans régression**. En conséquence :

1. **Merge par PR uniquement.** Toute livraison de chantier passe par une PR (workflow README §2) dont la CI est **verte** et les tests **réalisés et passés sur la branche du draft** avant merge. Le merge se fait **depuis l'interface GitHub** (voie par défaut ; le dépôt interdit de toute façon le merge par CLI). **Merge délégué (précision, décision du 06/11/2026) :** si l'utilisateur le demande explicitement, l'assistant peut effectuer lui-même le merge en poussant le commit de merge sur `main` — **jamais de sa propre initiative**, et uniquement après avoir vérifié la CI verte et les tests sur la branche du draft ; il applique alors les points XII.3 et XII.4 (vérification post-merge du contenu réel + absence de régression) avant de considérer la livraison faite. Les chantiers triviaux (README §5) restent l'exception en push direct, sous leur checklist dédiée.
2. **Vérification de la branche courante avant toute opération git de fusion.** Aucun `git merge` / `git revert` / `git cherry-pick` n'est lancé sans avoir contrôlé **`git branch --show-current`** : le 05/11/2026, un merge de propagation a été committé sur `main` par erreur (l'agent était resté sur `main`), fusionnant une PR non validée — corrigé par revert, puis le revert a fait perdre le contenu de la PR #31 au moment de son merge (réintégré le 06/11 par revert du revert).
3. **Vérification post-merge du contenu réel.** Après chaque merge sur `main`, on vérifie que le contenu livré est **réellement présent** (ex. `git show origin/main:<fichier>` pour les fichiers clés) : un merge peut être marqué « MERGED » par GitHub sans que le contenu survive (cas PR #31 ci-dessus).
4. **Vérification d'absence de régression.** Après chaque merge sur `main` : `npx tsc -b` 0 erreur, `npm run test:logique` N/N (exception Article III), `npm run build` OK, et **diff du contenu de la PR vs `main` limité au périmètre déclaré** (Article V). Toute divergence inattendue est une régression : blocage et correction avant tout autre chantier.
5. **Hygiène des reverts.** Un revert de merge sur `main` crée une dette : le contenu reverté ne reviendra PAS lors d'un futur merge de la même branche. Tout revert de merge est donc consigné au DEVLOG **avec son plan de réintégration**, et la réintégration (revert du revert) est suivie jusqu'à exécution.
6. **Protection GitHub recommandée (réglage côté utilisateur).** Règle de branche sur `main` : exiger une PR avant merge + le contrôle de statut « tsc + build + batterie logique » requis + interdiction des force-push. L'agent n'a pas les droits : ce réglage se pose dans Settings → Branches.


## Article XIII — Contrôles de la méthode (décision d'Ory du 12/12/2026, en vigueur depuis le 19/12/2026)

La méthode générale du projet reprend sept étapes de [spec-kit](https://github.com/github/spec-kit), détaillées dans le [README de la méthode](README.md) §2 et §6. Elles valent pour **tous** les chantiers, pas pour un seul. Quatre règles en découlent :

1. **Avant la validation d'une spec** : l'étape **Clarify** (questions à l'utilisateur, réponses reportées dans la spec) et l'étape **Checklist** (contrôle du texte de la spec) sont faites et visibles dans la spec.
2. **Avant la première ligne de code** : le plan est découpé en **tâches** numérotées, et l'étape **Analyze** (cohérence spec ↔ plan ↔ tâches ↔ Constitution ↔ code de `main`) ne laisse **aucun constat bloquant ouvert**.
3. **Bugs** : aucun correctif sans **fiche de diagnostic** montrant la cause prouvée ; le correctif est limité à cette cause ; le bug est clos seulement quand le **symptôme d'origine** a disparu (README §6).
4. **Avant le test de l'utilisateur** : l'étape **Converge** a relu le code réel de la branche et rendu le verdict **« Convergé »** sur son dernier commit.

L'étape **Assess** (évaluer une idée avant d'en faire un chantier) est facultative ; la décision Go / À clarifier / Abandon revient à l'utilisateur seul. Autant que possible, l'assistant qui fait Analyze ou Converge n'est pas celui qui a écrit ce qu'il contrôle ; sinon, on l'écrit dans le fichier de l'étape.

## Article XIV — Ergonomie (décision d'Ory du 31/12/2026)

Toute nouvelle fonctionnalité et toute modification d'écran respectent les [règles d'ergonomie](../ergonomie/REGLES-ERGONOMIE.md) et la [charte graphique](../identite-visuelle/CHARTE-GRAPHIQUE.md). Les valeurs exactes de l'interface sont dans `src/styles/charte.css`.

1. **Dans la spec.** Chaque spec qui touche l'interface contient une section **« Conformité ergonomique »** : elle cite les règles concernées par leur numéro et dit comment chacune est tenue. Si le chantier change un écran décrit dans l'aide, la spec prévoit la mise à jour de l'aide (règle R29).
2. **Exceptions.** Une règle ne peut être écartée qu'avec l'accord d'Ory, écrit dans la spec : la règle, la raison et ce qui est concerné.
3. **Contrôle.** L'étape Converge (Article XIII.4) vérifie la conformité ergonomique sur le code réel avant le test de l'utilisateur.
4. **Évolution des règles.** Les règles d'ergonomie évoluent avec les chantiers : une règle nouvelle ou modifiée est proposée par l'assistant, décidée par Ory et consignée au DEVLOG dans le même commit. Changer une règle ne change pas cet article ; changer cet article suit l'Article XI.
5. **L'existant.** Les écrans livrés avant cet article passent un **audit de conformité complet** (décision d'Ory du 31/12/2026). Les écarts trouvés sont classés et corrigés par un chantier dédié, avec sa spec ; jusque-là, ils sont listés dans le rapport d'audit et ne bloquent pas les autres chantiers.

---

## Annexe — Leçons du DEVLOG (références)

| Date | Leçon | Couverte par |
|---|---|---|
| 05/10 | `npm run dev` ne typecheck pas ; erreur `TS2540` passée inaperçue | Article IV |
| 21/10 (suite 8) | Ne pas déplacer une UI validée sans accord de l'utilisateur | Article VI |
| 24/10 | Commit orphelin après force-push/resync de branche : code perdu de `main` | Article V |
| 24/10 | Paquet construit sur une vieille base = retour en arrière | Article V |
| 26/10 | Règle métier généralisée d'un seul cas, fausse | Article VI |
| 27/10 | Champs de simulation oubliés dans l'export/partage | Article X |
| 28/10 | `git stash pop` non résolu = fichiers hors périmètre embarqués | Article V |
| 23/10 (v0.5.4) | CSP bloque WebAssembly : vérifier en conditions réelles (installateur), pas seulement en dev | Article IV + checklist |
| 01/11/2026 | Échec local connu (`icones.test.tsx`) : l'exigence « N/N » n'était pas tenable telle quelle | Article III (exception documentée) |
| 05/11/2026 | Merge de propagation committé sur `main` par erreur (branche courante non vérifiée) : PR non validée fusionnée, corrigée par revert | Article XII.2 |
| 05/11/2026 | Revert de merge non suivi : le merge ultérieur de la PR #31 n'a pas ramené son contenu (fichiers « supprimés » pour git) | Article XII.3 et XII.5 |
| 31/12/2026 | Règles d'interface dispersées dans cinq specs (lots A, B, C1, C2, C3) : un document unique, et une section « Conformité ergonomique » dans chaque spec | Article XIV |
