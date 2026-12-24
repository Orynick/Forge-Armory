# Méthode de travail — Forge Armory

**Date :** 31 octobre 2026 (mises à jour : 1er novembre 2026, 6 novembre 2026, 12 décembre 2026, 19 décembre 2026 : variante « chantier en sous-lots », tests d'interface dans les vérifications)
**Statut :** actif — toute évolution livrée sur `main` suit cette méthode.
**Inspiration :** [github/spec-kit](https://github.com/github/spec-kit) (Spec-Driven Development), adapté au rythme du projet (un développeur + assistants IA, livraisons fréquentes). Depuis le 19/12/2026 (mise en service ; décision du 12/12/2026), la méthode reprend aussi les étapes Assess, Clarify, Checklist, Tasks, Analyze, Converge et Bug fix de spec-kit (§2 et §6).

---

## 1. Principe

Aucun code n'est écrit avant qu'une **spécification de chantier** ait été validée par l'utilisateur. La spec fait foi : toute divergence constatée en cours de route est signalée **avant** codage.

**Exception :** les chantiers triviaux et corrections mineures (définition au [§5](#5-chantiers-triviaux-et-corrections-mineures)) vont directement sur `main`, sans spec ni branche de chantier.

## 2. Workflow d'un chantier

Les étapes marquées **(spec-kit)** viennent de spec-kit ; elles ont été ajoutées à la méthode générale le 12/12/2026 sur décision de l'utilisateur (Constitution, Article XIII) et sont en service depuis le 19/12/2026. Elles valent pour **tous** les chantiers, pas pour un seul.

0. **Assess (spec-kit, facultatif)** — pour une idée pas encore décidée : fiche `documentation/idees/IDEE-<slug>-<date>.md` (modèle [`templates/IDEE-evaluation.md`](templates/IDEE-evaluation.md)) : arguments pour et contre, problème visé, pistes et compromis. **L'utilisateur décide** : Go (on écrit la spec), À clarifier, ou Abandon. Sans fiche, une idée que l'utilisateur a déjà décidée passe directement à l'étape 1.
1. **Spec** — rédiger `documentation/specs/SPEC-<slug>-<date>.md` à partir du template [`templates/SPEC-chantier.md`](templates/SPEC-chantier.md). Marquer les incertitudes avec `[À CLARIFIER: question]`.
2. **Clarify (spec-kit)** — l'assistant va chercher les réponses : au plus 5 questions par tour, en français simple, avec la réponse recommandée en premier ; chaque réponse est reportée dans la spec (section « Clarifications »). Modèle : [`templates/CLARIFICATIONS-spec.md`](templates/CLARIFICATIONS-spec.md). On recommence tant qu'une réponse peut changer le codage.
3. **Checklist de la spec (spec-kit)** — tester le **texte** de la spec (complet, clair, cohérent, conforme à la Constitution, testable) avec [`templates/CHECKLIST-spec.md`](templates/CHECKLIST-spec.md). Chaque case non cochée donne une correction ou une question pour Clarify. La spec passe au statut `clarifiée`.
4. **Validation** — l'utilisateur valide la spec (décisions verrouillées). Aucun code sur `main` à ce stade.
5. **Branche** — créer `draft-<slug>` à partir de `main` (chantier découpé en sous-lots : voir la variante plus bas).
6. **Plan** — remplir [`templates/PLAN-chantier.md`](templates/PLAN-chantier.md) (fichiers touchés, ordre de réalisation, risques).
7. **Tasks (spec-kit)** — découper le plan en tâches numérotées `T01`, `T02`… dans `TACHES-<slug>-<date>.md` (modèle [`templates/TACHES-chantier.md`](templates/TACHES-chantier.md)) : chaque tâche cite ses fichiers, ses dépendances et le critère d'acceptation qu'elle sert.
8. **Analyze (spec-kit)** — avant la première ligne de code, contrôler que spec, plan, tâches, Constitution et code actuel de `main` disent la même chose et que chaque critère a sa tâche : `ANALYSE-<slug>-<date>.md` (modèle [`templates/ANALYSE-coherence.md`](templates/ANALYSE-coherence.md)). **Règle de passage : 0 constat bloquant ouvert.** L'analyse est refaite si la spec, le plan ou les tâches changent de façon notable.
9. **Implémentation** — coder sur la branche, tâche par tâche, en commençant par les tests de logique quand la logique évolue ; cocher chaque tâche faite.
10. **Converge (spec-kit)** — relire le code **réel** de la branche (pas le résumé du codeur) et le comparer aux critères, aux tâches et à la Constitution : `CONVERGENCE-<slug>.md` (modèle [`templates/CONVERGENCE-chantier.md`](templates/CONVERGENCE-chantier.md)). Ce qui manque devient une tâche ajoutée ; on recommence 9 → 10 jusqu'au verdict **« Convergé »**. L'utilisateur ne teste le draft qu'après ce verdict.
11. **Vérifications** — cocher [`templates/CHECKLIST-livraison.md`](templates/CHECKLIST-livraison.md) : `npx tsc -b` 0 erreur, batterie logique N/N, `npm run build`, CI verte **y compris les tests d'interface** (les 5 parcours et la porte `tests/ui/PORTE-RELEASE.txt`, Article IX ; un écran nouveau ou modifié a son test d'interface, ajouté à la porte), **diff vs `main` limité au périmètre déclaré**, aucune régression hors périmètre, contrôles de la méthode (tâches, Analyze, Converge).
12. **PR** — ouvrir la PR depuis `draft-<slug>` avec la checklist cochée en description.
13. **Validation utilisateur** — retour chiffré (ex. 8/8) consigné dans le DEVLOG.
14. **Livraison** — merge dans `main` **depuis l'interface GitHub** (voie par défaut ; Article XII : CI verte et tests passés sur le draft requis). Si l'utilisateur le demande explicitement, l'assistant peut faire le merge lui-même (push du commit de merge), uniquement après CI verte et tests sur le draft, puis **vérification post-merge** : contenu de la PR réellement présent dans `main`, `tsc -b` 0 erreur, batterie N/N, `npm run build` OK, diff limité au périmètre (Article XII.3 et XII.4). Tag de version, entrée DEVLOG, branche supprimée, propagation de `main` sur les branches de chantier actives.

**Qui fait quoi.** L'assistant qui rédige (spec, plan, tâches) n'est de préférence **pas** celui qui fait l'étape Analyze ; l'assistant qui code n'est de préférence **pas** celui qui fait l'étape Converge (ex. Vibe code, Claude converge, ou l'inverse). Quand ce n'est pas possible, on l'écrit en tête du fichier. Seul l'utilisateur décide : Go / Abandon d'une idée, réponses de Clarify, validation de la spec, corrections d'Analyze qui touchent un comportement ou un texte affiché. La répartition des tâches entre modèles est définie dans [`ROLES-MODELES.md`](ROLES-MODELES.md).

**Proportion (Article VIII).** Pour un petit chantier, chaque fichier peut tenir en quelques lignes (une analyse sans constat, un seul tour de convergence), mais aucune étape obligatoire n'est sautée.

**Variante : chantier en sous-lots** (pratiquée aux lots A et B de l'ergonomie ; décrite le 19/12/2026 sur décision de l'utilisateur). Pour un gros chantier dont la spec est découpée en sous-lots (ex. B0 → B12) :
- **Branche d'intégration** `draft-<chantier>` créée depuis `main` (étape 5). Elle porte une **version provisoire** `X.Y.Z-provisoire` ([GUIDE-MISE-EN-LIGNE](../GUIDE-MISE-EN-LIGNE.md) §6) et ne reçoit que des PR.
- **Un sous-lot = une branche `draft-<chantier>-<sous-lot>`** créée depuis la branche d'intégration à jour, et **une PR vers la branche d'intégration** (pas vers `main`). Plan, Tasks et Analyze sont faits pour chaque sous-lot avant son code (la spec peut tenir lieu de plan et de tâches si elle détaille déjà fichiers et critères par sous-lot : on l'écrit dans l'analyse) ; **Converge** relit le code réel de chaque PR de sous-lot avant sa fusion, qui est faite par l'utilisateur, CI verte.
- **Recette** de l'ensemble sur la **préversion** de la branche d'intégration ([GUIDE-MISE-EN-LIGNE](../GUIDE-MISE-EN-LIGNE.md) §3 ; tout réglage Netlify demande l'accord explicite de l'utilisateur), avec la liste `A-TESTER-<version>.pdf`. Les corrections issues de la recette passent par de petites PR « finitions » vers la branche d'intégration, chacune avec son tour de Converge.
- **Livraison** : une **PR de livraison** vers la branche d'intégration (fusion de `main`, retrait du bloc de préversion de `netlify.toml`, version officielle, TODO, INDEX, DEVLOG), puis la **PR finale** branche d'intégration → `main`, fusionnée par l'utilisateur (étape 14) ; tag de version, préversion fermée (§3.5 du guide), validation chiffrée (Article IX) consignée au DEVLOG.

## 3. Rôles des documents

| Document | Rôle | Étape |
|---|---|---|
| [`CONSTITUTION.md`](CONSTITUTION.md) | Règles non négociables du projet (inchangées sauf décision explicite documentée). | toutes |
| [`ROLES-MODELES.md`](ROLES-MODELES.md) | Répartition des tâches entre modèles, contrôle indépendant et période d'essai de Nano. | toutes |
| `documentation/idees/IDEE-*.md` | Évaluation d'une idée avant d'en faire un chantier (modèle [`templates/IDEE-evaluation.md`](templates/IDEE-evaluation.md), index `documentation/idees/INDEX.md`). | 0 Assess |
| `documentation/specs/SPEC-*.md` | Spécification d'un chantier, validée avant codage. Fait foi. Contient ses sections « Clarifications » et « Checklist de la spec ». | 1 à 4 |
| `templates/CLARIFICATIONS-spec.md` | Règles et format des questions posées à l'utilisateur. | 2 Clarify |
| `templates/CHECKLIST-spec.md` | Contrôle de la qualité du texte de la spec (pas du code). | 3 Checklist |
| `templates/PLAN-chantier.md` | Plan d'implémentation d'un chantier validé. | 6 Plan |
| `documentation/specs/TACHES-*.md` | Tâches numérotées et cochables (modèle [`templates/TACHES-chantier.md`](templates/TACHES-chantier.md)). | 7 Tasks |
| `documentation/specs/ANALYSE-*.md` | Contrôle de cohérence spec ↔ plan ↔ tâches ↔ Constitution ↔ code, avant codage (modèle [`templates/ANALYSE-coherence.md`](templates/ANALYSE-coherence.md)). | 8 Analyze |
| `documentation/specs/CONVERGENCE-*.md` | Bilan du code réel face à la spec, tour par tour, jusqu'à « Convergé » (modèle [`templates/CONVERGENCE-chantier.md`](templates/CONVERGENCE-chantier.md)). | 10 Converge |
| `templates/CHECKLIST-livraison.md` | Vérifications obligatoires avant merge d'une PR (chantier complet). | 11 |
| `templates/CHECKLIST-correctif-mineur.md` | Version courte pour un chantier trivial / une correction mineure livrée directement sur `main`. | §5 |
| `documentation/bugs/BUG-*.md` | Fiche d'un bug : diagnostic prouvé → correctif → test du symptôme d'origine (modèle [`templates/BUG-correctif.md`](templates/BUG-correctif.md), index `documentation/bugs/INDEX.md`). | §6 Bug fix |
| `templates/INDEX-specs.md` | Modèle de l'index `documentation/specs/INDEX.md` (liste des specs, statut, version, PR). | — |
| `DEVLOG.md` | Historique daté : décisions, livraisons, validations chiffrées, incidents. | toutes |

## 4. Règles de nommage

- Branche de chantier **piloté par l'utilisateur** : `draft-<slug>` (ex. `draft-mod-armures`). Une branche créée par un outil qui impose son nom (ex. `ccr-...`) garde ce nom, mais ne remplace pas la branche `draft-<slug>` du chantier.
- **Aucune branche ne commence par `vibe/` ni `claude/`** (décision du 22/12/2026) : le codeur et l'assistant travaillent sur les branches `draft-...` du chantier.
- **Captures d'écran de relecture** : toutes dans la branche permanente **`captures`** (sans code, jamais fusionnée, jamais supprimée), dans un dossier par PR, `pr-NNN/` (ex. `pr-139/avant/`, `pr-139/apres/`). Les descriptions et commentaires de PR pointent vers cette branche (`https://raw.githubusercontent.com/Orynick/Forge-Armory/captures/pr-NNN/...`). On n'ajoute pas de captures dans une branche de code, et on ne crée pas une branche de captures par PR. Un lien de plus de 150 caractères est mal affiché dans les PR : garder des noms de dossiers et de fichiers courts.
- Spec : `documentation/specs/SPEC-<SLUG>-<AAAA-MM-JJ>.md`, référencée dans `documentation/specs/INDEX.md` (modèle : [`templates/INDEX-specs.md`](templates/INDEX-specs.md)).
- Fichiers du même chantier, rangés à côté de la spec avec le même `<SLUG>` : `PLAN-<SLUG>-<date>.md`, `TACHES-<SLUG>-<date>.md`, `ANALYSE-<SLUG>-<date>.md` (un par passage), `CONVERGENCE-<SLUG>.md` (un seul, tours empilés, le plus récent en haut), éventuellement `CHECKLIST-SPEC-<SLUG>-<date>.md`.
- Idée : `documentation/idees/IDEE-<SLUG>-<AAAA-MM-JJ>.md` · Bug : `documentation/bugs/BUG-<SLUG>-<AAAA-MM-JJ>.md`, branche `draft-bug-<slug>` si le correctif n'est pas trivial.
- Version : `0.5.x` pour un incrémental, `0.6` pour un chantier majeur ou une rupture ; le choix est justifié dans le DEVLOG.

## 5. Chantiers triviaux et corrections mineures

Ils vont **directement sur `main`**, sans spec, sans branche `draft-<slug>` ni PR (décision du 01/11/2026).

**Est trivial / mineur** un changement qui remplit **toutes** ces conditions :
- comportement non ambigu, aucune décision de conception à prendre (aucun `[À CLARIFIER]` nécessaire) ;
- touche peu de fichiers (repère : 3 maximum) ;
- ne modifie ni le moteur de scoring, ni le modèle de données, ni les données persistées, ni les exports/partages, et aucun appel Bungie (Articles I, II, X) ;
- ne déplace ni ne modifie une UI déjà validée par l'utilisateur sans son accord explicite (Article VI) ;
- exemples : faute de texte, correction de style ou d'alignement, commentaire, doc, test cassé, correctif d'une régression signalée.

**Un bug, même trivial, passe d'abord par sa fiche de diagnostic (§6)** : seul le correctif peut ensuite aller directement sur `main` si les conditions ci-dessus sont remplies.

**En cas de doute, ou si une seule condition n'est pas remplie, le workflow complet (§2) s'applique.**

**Durcissement (Article XII, décision du 06/11/2026) :** même pour un push direct trivial, la branche courante est vérifiée avant toute opération git (`git branch --show-current`), et la CI du push doit être verte — sinon correctif immédiat ou revert consigné au DEVLOG avec son plan de réintégration. L'assistant propose la qualification « trivial », l'utilisateur confirme.

**Reste obligatoire** (Constitution, Articles III, IV, V, VII) :
1. `npx tsc -b` 0 erreur, `npm run build` OK, batterie logique verte (exception connue : Article III) ;
2. diff vs `main` relu avant le push, limité à ce qui est annoncé ;
3. CI verte sur `main` après le push ;
4. entrée DEVLOG datée (et CHANGELOG si visible par l'utilisateur) ;
5. la checklist courte [`templates/CHECKLIST-correctif-mineur.md`](templates/CHECKLIST-correctif-mineur.md) reprise dans le message de commit ou l'entrée DEVLOG.

## 6. Bugs — diagnostiquer, corriger, tester (spec-kit, décision du 12/12/2026)

Tout comportement incorrect constaté (signalé par l'utilisateur, un test ou une revue) suit ces trois temps, dans l'ordre, dans une fiche `documentation/bugs/BUG-<slug>-<date>.md` (modèle [`templates/BUG-correctif.md`](templates/BUG-correctif.md)) :

1. **Diagnostiquer** — symptôme tel qu'il a été décrit, reproduction pas à pas, **cause prouvée** (fichier, fonction, preuve), hypothèses écartées, périmètre du correctif. Si le bug ne se reproduit pas : on le dit, on pose la question à l'utilisateur, on ne corrige pas à l'aveugle.
2. **Corriger** — d'abord un test qui reproduit le bug (rouge), puis le correctif **limité à la cause prouvée** (vert). Correctif trivial (§5) → push direct sur `main` avec la checklist courte ; sinon branche `draft-bug-<slug>` + PR + checklist complète.
3. **Tester** — le **symptôme d'origine** a disparu en refaisant la reproduction, la batterie complète est verte, et si le bug était visible par l'utilisateur, son retour est consigné.

La fiche est référencée dans `documentation/bugs/INDEX.md` et l'entrée DEVLOG renvoie à la fiche.

## 7. Mise en place (décision du 12/12/2026, en service le 19/12/2026)

- **Nouveaux chantiers et nouvelles idées** : toutes les étapes ci-dessus s'appliquent à partir du 19/12/2026. Le premier chantier concerné est le lot C de l'ergonomie (sa spec passe par Clarify et Checklist avant validation).
- **Specs écrites avant le 19/12/2026** : elles gardent leur statut, Clarify et Checklist ne sont pas refaits. Exemples : `SPEC-ERGONOMIE-LOT-A-2026-12-12` et `SPEC-ERGONOMIE-LOT-B-2026-12-15` (livrées), `SPEC-NETLIFY-TAGS-2026-12-15` (PR #111, ouverte). Une PR déjà ouverte (ex. #111) passe au moins par Converge avant le test de l'utilisateur.
- **Bugs** : toute correction commencée à partir du 19/12/2026 a sa fiche.
- **Idées déjà « sous le coude »** (agent IA, podcast, bot Discord, voix du Legendarium, vitrine du compte…) : inchangé — elles reçoivent une fiche Assess quand l'utilisateur veut trancher, pas d'office.
