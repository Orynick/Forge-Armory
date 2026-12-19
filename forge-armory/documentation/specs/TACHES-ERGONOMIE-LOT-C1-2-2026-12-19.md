# TÂCHES — ergonomie lot C1, sous-lot C1-2 « infobulle de perk dans Build Analyzer »

**Étape :** Tasks (découpage en tâches) — voir [`../methode/README.md`](../methode/README.md) §2, étape 7.
**Fichier :** `documentation/specs/TACHES-ERGONOMIE-LOT-C1-2-2026-12-19.md`
**Spec associée :** `SPEC-ERGONOMIE-LOT-C1-2026-12-19.md` (validée par Ory le 19/12/2026) — §2.1, §2.2 endroits 3 à 7, §3.1 « C1-2 », §5 critères 6, 7, 9 et 12, §9.
**Branche :** `draft-ergo-c1-2-build-analyzer` (depuis `origin/draft-ergonomie` à jour après fusion de la PR #121, `9b4faad`) — PR vers `draft-ergonomie`.

> But : transformer la spec en tâches numérotées, petites, dans l'ordre, que le codeur coche une par une. Une tâche = un résultat vérifiable, qui touche peu de fichiers. Le codeur ne saute pas de tâche et n'en ajoute pas sans l'écrire ici.

**Scission en deux PR (décision d'Ory du 19/12/2026, spec §9 — diff mesuré ≈ 403 lignes hors documentation/captures, seuil « ≈ 400 »)** :
- **C1-2a « Souhaits »** — branche `draft-ergo-c1-2a-souhaits`, PR vers `draft-ergonomie` : T01, T02, T03, T08, T06 (version « Souhafts seule » du script UI + page d'entrée), T10/T11 pour ce périmètre. C'est la présente version du fichier.
- **C1-2b « Mon Build + Mon Inventaire »** — branche `draft-ergo-c1-2b-build-inventaire`, **empilée sur la branche C1-2a** (PR dont la base est la branche C1-2a, re-ciblée automatiquement vers `draft-ergonomie` à la fusion de C1-2a) : T04, T05, T07, T09, le complément de T06 (parties Mon Build / Mon Inventaire du même script, même page), T10/T11 pour ce périmètre. Les cases de ces tâches étaient **[ ]** dans la version C1-2a du fichier ; elles sont cochées dans la présente version (branche C1-2b).

---

## Règles

- Numérotation `T01`, `T02`… dans l'ordre d'exécution ; une tâche ajoutée plus tard prend le numéro suivant (jamais de renumérotation).
- Les tests d'abord quand la logique change (Article III) : la tâche de test précède la tâche de code.
- Chaque tâche cite le ou les **critères d'acceptation** de la spec qu'elle sert (§5 de la spec C1).
- Chaque fichier cité doit être dans le périmètre de la spec (§3.1 « C1-2 ») ; toute exception est justifiée dans la PR.
- `[P]` = peut se faire en parallèle d'une autre tâche (fichiers différents, aucune dépendance).
- Le composant `InfobullePerk` (C1-1, PR #121 fusionnée) est **réutilisé tel quel** : aucun changement de son comportement dans ce sous-lot, sauf nécessité prouvée et écrite dans la PR.

## Tâches

| N° | Tâche | Fichiers | Dépend de | Critère(s) servi(s) | Fait |
|---|---|---|---|---|---|
| T01 | Écrire le test de logique `tests/logique/icones-perks-arme.test.ts` (nouveau — aucune suite existante ne couvre `obtenirIconesPerksArme` / `obtenirPerksArmeNommes`, grep vérifié) : `perks.length === colonnes.length`, même ordre, `perks[i].icone === colonnes[i]`, `colonnes` (URLs) identique à avant sur les mêmes données, `origine.hash` présent, cache : deux appels successifs rendent la même forme enrichie | `tests/logique/icones-perks-arme.test.ts` (nouveau) | — | §5.12 | [x] |
| T02 | Étendre `doctrine.ts` de façon **additive** : `IconesPerksArme` gagne `perks` (`{ hash, nom, description, icone }`, même ordre et même longueur que `colonnes`) ; `origine` gagne `hash` ; `obtenirPerksArmeNommes` renvoie les colonnes enrichies (hash + description en plus de nom + icone) et l'origine avec son hash ; `calculerIconesPerksArme` construit `perks` et garde `colonnes` (URLs) **strictement inchangé** ; le cache `CACHE_PERKS_ARME` stocke la nouvelle forme (il met en cache le résultat de `calculerIconesPerksArme`, rien d'autre à changer) | `src/lib/manifest/doctrine.ts` | T01 | §5.12 | [x] |
| T03 [P] | **Endroit 3 — Souhaits** : chaque icône de perk visée (`data-perk-visee`) est enveloppée dans `InfobullePerk` avec le contenu standard du perk **visé** (hash visé pour Clarity, nom, description — pas de rubrique « Version améliorée », voir Analyze constat 3) et la mention « ✔ obtenue sur un de vos exemplaires » quand l'icône est marquée obtenue ; le `title` est retiré ; le nom masqué (lecteurs d'écran) et le badge ✔ visibles sont conservés ; le clic ne change pas | `src/components/Souhaits.tsx` | T02 | §5.6, §5.7, §5.9 | [x] |
| T04 [P] | **Endroits 4, 5, 6 — Mon Build** : (4) chaque icône de perk/mod (`perksArme.perks`) dans `InfobullePerk` (perk réel tel quel : hash, nom, description ; pas de « Version améliorée », pas d'appariement ici), `alt` = nom du perk (nom lisible) ; (5) l'icône de particularité d'origine dans `InfobullePerk` avec la mention « particularité d'origine », `title` retiré ; (6) le `title` de la ligne (`texteSurvol`) est retiré et la **vignette** ouvre une bulle de contenu **texte** : titre = 1ʳᵉ ligne du texte actuel (nom + suffixe), puis le reste inchangé avec `white-space: pre-line` (option B décidée par Ory le 19/12/2026, Analyze constat 1) ; sans `db`, rien ne change | `src/components/ResumeBuild.tsx` | T02 | §5.6, §5.7, §5.9 | [x] |
| T05 [P] | **Endroit 7 — Mon Inventaire / Coffre** : même rendu que Mon Build dans `LigneObjet` (icônes de perks, origine avec mention, vignette = résumé de pièce option B, `title` de ligne retiré) ; le literal `afficherStats` (l. 288) reçoit `perks: []` pour rester typé | `src/components/SelecteurInventaire.tsx` | T02 | §5.6, §5.7, §5.9 | [x] |
| T06 (C1-2a : version Souhafts 9/9 ; C1-2b : complément Mon Build/Inventaire fait, script complet 31/31) | Test d'interface : nouveau script frère `tests/ui/infobulle-build-analyzer.py` + sa page d'entrée `tests/ui/entree-infobulle-build-analyzer.tsx` (montage des VRAIS `Souhaits`, `ResumeBuild`, `SelecteurInventaire` sur faux Manifest et faux inventaire, souhait semé en localStorage), ajouté à `tests/ui/PORTE-RELEASE.txt`. Pour chacun des endroits 3 à 7 : survol → bulle avec le bon nom et la bonne mention (critère 9) ; Tab → bulle ; aucun `title` (critère 6) ; le résumé de pièce s'ouvre sur la vignette avec le même texte qu'avant (comparé au `texteSurvol` actuel) ; le clic garde son rôle (critère 7). Garde-fous des tours Converge n° 1-2 de C1-1 : contrôle « aucune bulle ouverte » avant chaque survol, jamais de survol vers une icône recouverte (vérification `elementFromPoint` ou cible au-dessus) | `tests/ui/infobulle-build-analyzer.py`, `tests/ui/entree-infobulle-build-analyzer.tsx` (nouveaux), `tests/ui/PORTE-RELEASE.txt` | T03, T04, T05 | §5.6, §5.7, §5.9 | [x] |
| T07 | Adapter `tests/ui/mon-build-largeur.py` : son sélecteur `:scope > div[title]` dépend du `title` de ligne retiré (T04) — cibler la ligne par sa structure (enfant direct du `li`) sans le `title` | `tests/ui/mon-build-largeur.py` | T04 | §5.6 | [x] |
| T08 | Clôturer la relecture de C1-1 : ajouter le **tour n° 3** (verdict « convergé » de Claude, texte fourni) en haut de `CONVERGENCE-ERGONOMIE-LOT-C1.md` | `documentation/specs/CONVERGENCE-ERGONOMIE-LOT-C1.md` | — | méthode §2 | [x] |
| T09 | Reporter dans la spec §2.2 (endroit 6) la précision d'Ory du 19/12/2026 sur le contenu de la bulle « résumé de pièce » (option B) — une phrase, signalée dans la PR | `documentation/specs/SPEC-ERGONOMIE-LOT-C1-2026-12-19.md` | — | §5.9 | [x] |
| T10 (faites pour les deux périmètres : tsc 0, logique 89/89 suites 1801/1801, build OK, script UI complet 31/31, tests liés verts — voir DEVLOG ; scission §9 décidée par Ory) : `npx tsc -b` 0 erreur, `npm run test:logique` N/N suites M/M contrôles, `npm run build` OK, scripts UI nouveaux et adaptés verts, tests existants touchant Mon Build / Inventaire / Souhaits verts ; mesurer le diff : si > ≈ 400 lignes hors documentation et captures, scinder en C1-2a (Souhaits) / C1-2b (Mon Build + Mon Inventaire) selon spec §9 | — | toutes | §6, §9 | [x] |
| T11 (faites : entrées DEVLOG C1-2a et C1-2b, 4 captures, TODO) | Entrée DEVLOG (« 19/12/2026 — CHANTIER : ergonomie lot C1, sous-lot C1-2 (infobulle dans Build Analyzer) », vérifications chiffrées), captures (bulle dans les Souhaits avec mention « obtenue », sur une icône de Mon Build, sur la vignette d'une pièce, dans Mon Inventaire) dans `documentation/captures/c1-2-build-analyzer/`, description de PR (Tasks, Analyze, checklist, exceptions justifiées) | `DEVLOG.md`, `documentation/captures/c1-2-build-analyzer/`, TODO §0 | T10 | §6, Article VII | [x] |

## Ajoutées par Converge

| N° | Tâche | Fichiers | Bilan Converge d'origine | Fait |
|---|---|---|---|---|
| T12 | Correctif Converge tour n° 1 de C1-2 : `role="img"` sur les deux `<span>` de la vignette (Mon Build, Mon Inventaire) — ARIA 1.2 interdit `aria-label` sur un élément générique ; + 2 contrôles de test « ACCESSIBILITÉ » (role + aria-label = nom de la pièce). Appliqué après re-ciblage de #123 (branche mise à jour sur `origin/draft-ergonomie` par fusion d'abord) | `src/components/ResumeBuild.tsx`, `src/components/SelecteurInventaire.tsx`, `tests/ui/infobulle-build-analyzer.py` | CONVERGENCE tour n° 1 de C1-2 (19/12/2026), C1-2b non convergée | [x] |
| T.. | … | … | CONVERGENCE du …, écart n° … | [ ] |

## Exceptions de périmètre signalées (Article V, justifiées dans la PR)

- `tests/ui/entree-infobulle-build-analyzer.tsx` + `tests/ui/infobulle-build-analyzer.py` (nouveaux, T06) : la spec §3.1 « C1-2 » liste « `tests/ui/infobulle-perk.py` (complété) » ; la demande de sous-lot autorise explicitement « ou un script frère ajouté à la porte ». Choix du script frère : `infobulle-perk.py` (60 contrôles, page `PageForge`) ne monte ni Souhaits ni Mon Build ni Mon Inventaire ; une page d'entrée dédiée monte les trois VRAIS composants. Comme tout script `tests/ui/*.py`, il a son `entree-*.tsx` (`build.mjs`).
- `documentation/specs/CONVERGENCE-ERGONOMIE-LOT-C1.md` (T08) : clôture de la relecture C1-1 demandée dans la demande de sous-lot (« Avant tout »).
- `documentation/specs/SPEC-ERGONOMIE-LOT-C1-2026-12-19.md` (T09) : une phrase en §2.2 endroit 6 pour reporter la précision d'Ory du 19/12/2026 (option B), comme pour les décisions du C1-1.
- `documentation/captures/c1-2-build-analyzer/` (T11) : captures demandées pour la PR, rangées comme les lots précédents.
- `TODO.md` §0 (T11) : tenue à jour comme demandé par la spec §3.1 (« Chaque sous-lot : son entrée DEVLOG ; TODO tenue à jour »).
