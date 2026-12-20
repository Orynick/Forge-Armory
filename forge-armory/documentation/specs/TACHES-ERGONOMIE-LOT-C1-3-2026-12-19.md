# TÂCHES — ergonomie lot C1, sous-lot C1-3 (Forge, artefact, Doctrine)

**Étape :** Tasks (découpage en tâches) — voir [`../README.md`](../README.md) §2, étape 7.
**Spec associée :** `SPEC-ERGONOMIE-LOT-C1-2026-12-19.md` (validée) — §2.2 endroits 8 à 12, §3.1 « C1-3 », §5 critères 6, 7, 9.
**Branches :** `draft-ergo-c1-3a-details-simulation` puis `draft-ergo-c1-3b-artefact-doctrine` (empilée), PR vers `draft-ergonomie`.

> **Note de scission (décision d'Ory du 19/12/2026)** : C1-3 est scindé en deux PR, comme C1-2 (spec §9, seuil « ≈ 400 lignes de diff ») — diff estimé en une PR ≈ 400-450 lignes hors documentation/captures. **C1-3a** = endroits 8 et 9 (Détails armure + simulation des mods) ; **C1-3b** = endroits 10 à 12 (artefact + Doctrine), branche empilée sur C1-3a. Les tâches ci-dessous portent la mention [C1-3a] ou [C1-3b].

---

## Règles

- Numérotation `T01`, `T02`… dans l'ordre d'exécution ; une tâche ajoutée plus tard prend le numéro suivant (jamais de renumérotation).
- Chaque tâche cite le ou les **critères d'acceptation** de la spec qu'elle sert.
- `[P]` = peut se faire en parallèle d'une autre tâche (fichiers différents, aucune dépendance).

## Tâches

| N° | Tâche | Fichiers | Dépend de | Critère(s) servi(s) | Fait |
|---|---|---|---|---|---|
| T01 | Tasks + Analyze de C1-3 (ces fichiers et `ANALYSE-ERGONOMIE-LOT-C1-3-2026-12-19.md`), avant le code ; report du tour n° 2 de C1-2b (verdict convergé) dans `CONVERGENCE-ERGONOMIE-LOT-C1.md` | `documentation/specs/` | — | méthode §2 | [x] |
| T02 [C1-3a] | Variante de fixture `?plugliste` : une colonne de plugs **listée et modifiable** (rôle « autre », catégorie hors `enhancements.`, 2 options) sur le casque chatoyant → puces `data-plug` **actives** dans la fenêtre Détails (aucune fixture existante n'en a) | `tests/ui/entree-inventaire.tsx` | T01 | §5.6 (test UI endroit 8) | [x] |
| T03 [C1-3a] | **Endroit 8** : chaque puce `data-plug` **non désactivée** de la fenêtre Détails d'une armure est enveloppée dans `InfobullePerk` (contenu standard : hash, nom, description ; pas de « Version améliorée » — les mods d'armure n'en ont pas dans l'appli) et **perd son `title`** ; une puce **désactivée** garde son `title` actuel et n'a pas de bulle (exception §2.1) ; clic inchangé | `src/components/FenetreDetailsPiece.tsx` | T01 | §5.6, §5.7 | [x] |
| T04 [C1-3a] | **Endroit 9** : chaque puce `data-plug` **non bloquée** du bloc « autres » de la simulation est enveloppée dans `InfobullePerk` et **perd son `title`** ; une puce **bloquée** garde son `title` actuel (raison d'énergie) et n'a pas de bulle ; clic inchangé. Ne pas toucher : puces de statistique, « Aucun », « Équilibré », « − sur », cumulables (spec §2.2 « restent en infobulle navigateur ») | `src/components/SimulationModsArmure.tsx` | T01 | §5.6, §5.7 | [x] |
| T05 [C1-3a] | Compléter `tests/ui/infobulle-perk.py` : partie **Détails armure** (page `inventaire?casquechatoyant&plugliste` : survol d'une puce active → bulle nom + « Bungie » + description, aucun `title` ; puce désactivée → `title` conservé, pas de bulle au survol) et partie **simulation** (page `simulation-mods?raid=1` : puce active 9801 → bulle, aucun `title` ; puce bloquée 9802 → `title` de raison conservé, pas de bulle) ; garde-fou « aucune bulle ouverte » avant chaque survol (leçon PR #121) | `tests/ui/infobulle-perk.py` | T02, T03, T04 | §5.6, §5.7, §5.1 (contenu standard) | [x] |
| T06 [C1-3a] | Tests existants verts : `fenetre-details`, `simulation-mods-armure`, `forge-armures`, `forge-inventaire`, `detail-popup`, `dialogue-clavier`, `infobulle-perk` (parties A-F inchangées) — le clic sur les puces fait exactement ce qu'il faisait | — | T03, T04, T05 | §5.7 | [x] |
| T07 [C1-3a] | Vérifications : `npx tsc -b` 0 erreur, `npm run test:logique` N/N M/M, `npm run build` OK ; entrée DEVLOG, TODO §0 tenu à jour, captures de la bulle (Détails armure, simulation) dans `documentation/captures/c1-3-forge-artefact-doctrine/` ; PR draft vers `draft-ergonomie` avec Tasks/Analyze/checklist ; CI verte (2 contrôles) avec compteur CI d'`infobulle-perk` | `DEVLOG.md`, `TODO.md`, `documentation/captures/` | T05, T06 | §6 | [x] |
| T08 [C1-3b] | **Endroits 10 et 11** : `SelecteurArtefact.tsx` — emplacement rempli enveloppé dans `InfobullePerk` (perk sans hash Manifest : nom + description via `texteAffichable`/`descriptionPourInfobulle`) ; emplacement vide garde son `title` ; perk de la grille **non bloqué** enveloppé (plus de `title`), perk **bloqué** garde son `title` actuel. **Exception Article V justifiée** : `ContenuPerkInfobulle.hash` devient optionnel (`hash?: number`) + garde dans `ContenuPerk` (pas de bloc Clarity sans hash) dans `InfobullePerk.tsx` — les perks d'artefact n'ont pas de hash Manifest ; comportement inchangé pour tous les appelants existants | `src/components/SelecteurArtefact.tsx`, `src/components/InfobullePerk.tsx` | T01 | §5.6, §5.7 | [ ] |
| T09 [C1-3b] | **Endroit 12** : `GrilleDoctrine.tsx` — chaque carte d'option enveloppée dans `InfobullePerk` (hash, nom, description, mention « 🎮 Équipé en jeu en ce moment » si `equipeEnJeu`), `title` de la carte retiré ; titles des compléments conservés (badge 🎮, « Débloque N emplacements » — groupes 5/6 inchangés) ; clic = choix d'option inchangé ; rendu de la grille préservé (largeur/hauteur des cartes) | `src/components/GrilleDoctrine.tsx` | T01 | §5.6, §5.7, §5.9 | [ ] |
| T10 [C1-3b] | Page d'entrée de test Doctrine dédiée (aucune page existante n'affiche de cartes d'options : profil Bungie factice intercepté + defs Manifest crafted) + compléments de `tests/ui/infobulle-perk.py` : artefact sur la page existante `artefact.html` (perk actif → bulle ; perk bloqué → `title` conservé ; emplacement rempli → bulle ; emplacement vide → `title` conservé) et Doctrine (carte → bulle avec mention 🎮 si équipée en jeu ; clic = sélection) | `tests/ui/entree-infobulle-doctrine.tsx` (nouveau), `tests/ui/infobulle-perk.py` | T08, T09 | §5.6, §5.7, §5.9 | [ ] |
| T11 [C1-3b] | Vérifications : tsc, test:logique, build ; tests existants verts (`artefact`, `repli`, `mon-build-largeur`…) ; DEVLOG, TODO §0, captures ; PR draft empilée puis re-ciblée vers `draft-ergonomie` ; CI verte (2 contrôles) avec compteur CI | `DEVLOG.md`, `TODO.md`, `documentation/captures/` | T10 | §6 | [ ] |

## Ajoutées par Converge

| N° | Tâche | Fichiers | Bilan Converge d'origine | Fait |
|---|---|---|---|---|
| T12 | Puces **fixes** des Détails d'une armure (groupes non modifiables : archétype, amélioration, perk exotique, cosmétiques) rendues en `<span data-fixe="1">` non interactifs sous `InfobullePerk`, **même aspect** (police et box-sizing UA des boutons reproduits), **sans `title`** — décision d'Ory du 20/12/2026 | `src/components/FenetreDetailsPiece.tsx` | CONVERGENCE du 20/12/2026, tour n° 1 de C1-3a (PR #124) | [x] |
| T13 | Spec §2.1 + §2.2 ligne 8 complétées **mot pour mot** ; tests adaptés : `infobulle-perk.py` partie G (puces fixes : survol/Tab → bulle, Échap, clic sans effet, `data-fixe`, aucun `title`), `forge-armures.py` (helper PLUG « inerte », Échap conditionnel) ; descriptions des plugs fixes 9001/9002 remplies **dans la page d'entrée** | `documentation/specs/SPEC-ERGONOMIE-LOT-C1-2026-12-19.md`, `tests/ui/infobulle-perk.py`, `tests/ui/forge-armures.py`, `tests/ui/entree-inventaire.tsx` | CONVERGENCE du 20/12/2026, tour n° 1 de C1-3a | [x] |
| T14 | Vérifications du correctif : tsc 0, test:logique N/N M/M, build OK, tests existants verts, CI verte (2 contrôles) avec compteurs CI, DEVLOG complété | `DEVLOG.md` | CONVERGENCE du 20/12/2026, tour n° 1 de C1-3a | [ ] |
