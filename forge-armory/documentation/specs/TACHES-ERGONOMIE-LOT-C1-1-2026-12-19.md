# TÂCHES — ergonomie lot C1, sous-lot C1-1 « infobulle de perk »

**Étape :** Tasks (découpage en tâches) — voir [`../methode/README.md`](../methode/README.md) §2, étape 7 (variante « chantier en sous-lots »).
**Fichier cible :** `documentation/specs/TACHES-ERGONOMIE-LOT-C1-1-2026-12-19.md`
**Spec associée :** `SPEC-ERGONOMIE-LOT-C1-2026-12-19.md` (validée par Ory le 19/12/2026) — la spec tient lieu de plan pour ce sous-lot (elle détaille fichiers et critères, §3.0/§3.1/§5).
**Branche :** `draft-ergo-c1-1-infobulle` (depuis `origin/draft-ergonomie`, PR vers `draft-ergonomie`).
**Codeur :** Vibe. **Relecture (Converge) :** Claude.

> But : transformer le plan en tâches numérotées, petites, dans l'ordre, que le codeur coche une par une. Une tâche = un résultat vérifiable, qui touche peu de fichiers.

---

## Règles

- Numérotation `T01`, `T02`… dans l'ordre d'exécution ; une tâche ajoutée plus tard prend le numéro suivant (jamais de renumérotation).
- Les tests d'abord quand la logique change (Article III) : la tâche de test précède la tâche de code.
- Chaque tâche cite le ou les **critères d'acceptation** de la spec qu'elle sert (§5 de la spec C1).
- Chaque fichier cité doit être dans le périmètre de la spec (§3.1 « C1-1 ») ; toute exception est justifiée dans la PR.
- `[P]` = peut se faire en parallèle d'une autre tâche (fichiers différents, aucune dépendance).

## Tâches

| N° | Tâche | Fichiers | Dépend de | Critère(s) servi(s) | Fait |
|---|---|---|---|---|---|
| T01 | Écrire le test de logique de `ceQuiChangeAmelioree` : phrases ajoutées seules ; texte identique → vide ; ordre conservé ; espaces de fin ignorés ; ponctuation sans espace qui ne découpe pas (« d2clarity.com ») | `tests/logique/infobulle-perk.test.ts` (nouveau) | — | §5.11 | [x] |
| T02 | Implémenter la fonction pure `ceQuiChangeAmelioree(base, amelioree)` : phrases de `amelioree` absentes de `base`, découpe sur « . », « ! », « ? », « ; » suivis d'un espace ou d'une fin de ligne, comparaison après `trim`, ordre conservé | `src/lib/manifest/perksAmeliores.ts` | T01 | §5.11 | [x] |
| T03 [P] | Réécrire `DescriptionClarity.tsx` : exporter le rendu des lignes (`LignesClarity`) et la ligne de crédit des fenêtres (`LigneCreditClarity`, texte §2.3, affichée seulement si Clarity connaît au moins un perk) ; supprimer `SectionClarity` et l'encart repliable (Article VIII) | `src/components/DescriptionClarity.tsx` | — | §5.1, §5.8 | [x] |
| T04 | Mettre à jour le test de logique Clarity : plus de `SectionClarity` ni d'encart ; le rendu des lignes reste testé ; la ligne de crédit est testée (présente avec une perk connue, absente sinon, deux liens) | `tests/logique/clarity.test.tsx` | T03 | §5.8 | [x] |
| T05 | Créer le composant `InfobullePerk` : comportement (survol 300 ms / fermeture 150 ms perk ET bulle, focus clavier immédiat, « i » 24×24 en `@media (hover: none)`, une seule bulle ouverte, Échap intercepté en phase de capture avant `useDialogueClavier`, toucher ailleurs ferme, clic du perk inchangé), position (sous le perk aligné à gauche, au-dessus si place manquante, marge 8 px, largeur `min(360px, 100vw − 16px)`, portail `document.body`, z-index > 1100), cadre (fa-encart, fond #0d121b, ombre), contenu standard « perk » (titre + mention cyan, Bungie, Version améliorée « ce qui change » ou « Même texte… » + ligne « probable », bloc Clarity avec lignes PvE/PvP + « Version améliorée — Clarity » + crédit à deux liens, aperçu `onApercu`) et contenu texte simple ; accessibilité (`role="tooltip"` + `id`, `aria-describedby` sur le déclencheur quand ouverte, `tabIndex={0}` sur une puce non-bouton) | `src/components/InfobullePerk.tsx` (nouveau) | T02, T03 | §5.1, §5.3, §5.4, §5.5, §5.10 | [x] |
| T06 [P] | Ajouter les classes de la bulle et du « i » (dont `@media (hover: none)`) | `src/index.css` | T05 | §5.5, §5.10 | [x] |
| T07 | Brancher les puces de `ColonnesPerks` sur l'infobulle (bouton sélectionnable et puce simple), retirer les `title`, remplacer la légende `data-legende-amelioration` mot pour mot, retirer la prop `texteClarity` (plus aucun usage) ; états et textes masqués inchangés | `src/components/ColonnesPerks.tsx` | T05 | §5.1, §5.6, §5.7 | [x] |
| T08 | Dans `FenetreDetailsPiece.tsx` et `CollectionArmes.tsx` : retirer `SectionClarity` et la prop `texteClarity`, poser `LigneCreditClarity` à la place (même condition qu'aujourd'hui) | `src/components/FenetreDetailsPiece.tsx`, `src/components/CollectionArmes.tsx` | T03, T07 | §5.8 | [x] |
| T09 | Créer le test d'interface `tests/ui/infobulle-perk.py` (+ sa page d'entrée `tests/ui/entree-infobulle-perk.tsx`, avec fausse base Clarity par `fetch` factice + `demarrerClarity`) : critères 1, 3, 4, 5 (émulation tactile `hasTouch`, et aucun « i » à la souris), 6 (aucun `title` sur les puces des deux fenêtres), 8 (section absente, ligne de crédit présente avec fausse base, absente sans), 10 (1 050 px et 1 400 px : bulle entière à l'écran et au-dessus de la fenêtre) ; l'ajouter à `tests/ui/PORTE-RELEASE.txt` | `tests/ui/infobulle-perk.py`, `tests/ui/entree-infobulle-perk.tsx` (nouveaux), `tests/ui/PORTE-RELEASE.txt` | T05 à T08 | §5.1, §5.3, §5.4, §5.5, §5.6, §5.8, §5.10 | [x] |
| T10 | Adapter `tests/ui/mesure-a11.py` : l'encart Clarity de Détails devient la bulle (ouvrir la bulle d'une puce pendant la mesure de la fenêtre Détails) | `tests/ui/mesure-a11.py` | T08 | §5.5 (cible 24 px) | [x] |
| T11 | Mettre à jour les tests de la porte rendus rouges par le critère 6 / le comportement Échap : `tests/ui/forge.py` (les assertions qui lisaient le `title` des puces lisent désormais l'infobulle au survol) et `tests/ui/parcours-perks.py` (après un clic sur une puce, la souris est éloignée avant Échap — le premier Échap ferme désormais la bulle seule, spec §2.1 critère 3) | `tests/ui/forge.py`, `tests/ui/parcours-perks.py` | T07 | §5.3, §5.6 | [x] |
| T12 | Vérifications : `npx tsc -b` 0 erreur, `npm run test:logique` N/N, `npm run build` OK, porte `PORTE-RELEASE.txt` verte (dont fenetre-details, forge, forge-inventaire, detail-popup, dialogue-clavier, parcours), `git diff origin/draft-ergonomie...HEAD --stat` limité au périmètre C1-1 | — | toutes | §6 | [x] |
| T13 | Entrée DEVLOG en haut (« 19/12/2026 — CHANTIER : ergonomie lot C1, sous-lot C1-1 (infobulle de perk) », vérifications chiffrées) et description de PR : Tasks, Analyze, checklist cochée, captures (souris dans Détails, clavier, tactile avec le « i ») | `DEVLOG.md` | T12 | §6, Article VII | [x] |

## Ajoutées par Converge

| N° | Tâche | Fichiers | Bilan Converge d'origine | Fait |
|---|---|---|---|---|
| T14 | Diagnostiquer l'étape du `hover()` en échec en CI (contrôles explicites « aucune bulle ouverte » nommant l'étape avant chaque `hover()`, récupération par Échap) ; cause prouvée : bulle ouverte à la souris coincée si le lien Clarity cliqué garde le focus `:focus-visible` (reproduit localement) | `tests/ui/infobulle-perk.py` | CONVERGENCE tour n° 1 (19/12/2026), bloquant CI rouge | [x] |
| T15 | Mémoriser le mode d'ouverture (`souris`/`clavier`/`doigt`) dans `InfobullePerk` : ouverte à la souris → ferme 150 ms après départ de la souris quel que soit le focus ; clavier → perte du focus ou Échap ; doigt → « i » ou toucher ailleurs ; supprimer `focusClavierDedans` (Article VIII) | `src/components/InfobullePerk.tsx` | CONVERGENCE tour n° 1, demandé | [x] |
| T16 | Critère 4 sans viser une puce recouverte : preuve souris sur l'armature 6001 (colonne au-dessus) avec précondition `elementFromPoint` en `ok` explicite + preuve clavier (Tab d'une puce à la suivante) ; contrôles du cas (b) « bulle fermée après clic sur un lien Clarity » (dont variante `:focus-visible`) ; souris garée éloignée (re-ciblage du survol au défilement) | `tests/ui/infobulle-perk.py` | CONVERGENCE tour n° 1, demandé + décision d'Ory (bulle attrapable) | [x] |
| T17 | Supprimer le code mort `texteClarityPourHash` (+ import `texteClarityPourInfobulle` inutile) — Article VIII | `src/lib/clarity/clarity.ts` | CONVERGENCE tour n° 1, petits points | [x] |
| T18 | Reporter la décision d'Ory (bulle « attrapable ») dans la spec §2.1 et §9 mot pour mot ; créer `CONVERGENCE-ERGONOMIE-LOT-C1.md` (tour n° 1 + réponse du codeur) ; entrée DEVLOG des corrections ; régénérer les captures | `documentation/specs/SPEC-ERGONOMIE-LOT-C1-2026-12-19.md`, `documentation/specs/CONVERGENCE-ERGONOMIE-LOT-C1.md`, `DEVLOG.md`, `documentation/captures/c1-1-infobulle/` | CONVERGENCE tour n° 1, §2/§4/§5 de la demande | [x] |
| T19 | Corriger la régression du tour n° 1 dans `programmerFermeture` : annuler D'ABORD le minuteur d'ouverture (sauf écran tactile), PUIS tester le mode (`refMode !== "souris"`) avant de programmer la fermeture — un survol < 300 ms ne doit jamais ouvrir la bulle après le départ de la souris (elle resterait coincée ouverte, `refMode` valant `null` tant que la bulle n'est pas ouverte) | `src/components/InfobullePerk.tsx` | CONVERGENCE tour n° 2 (19/12/2026), bloquant | [x] |
| T20 | Ajouter à `tests/ui/infobulle-perk.py` (partie A) les contrôles « survol rapide » (souris partie après 100 ms vers un point neutre, 500 ms → aucune bulle) et « balayage » (3 puces voisines de la même rangée en 80 ms chacune, fin sur point neutre → aucune bulle), avec récupération par Échap ; les exécuter sur `aab2d41` AVANT le correctif pour prouver le bug (rouges : 58/60), puis verts après (60/60) | `tests/ui/infobulle-perk.py` | CONVERGENCE tour n° 2, demandé | [x] |

## Exceptions de périmètre signalées (Article V, justifiées dans la PR)

- `tests/ui/entree-infobulle-perk.tsx` (nouveau) : page d'entrée du test d'interface nouveau — chaque script `tests/ui/*.py` a son `entree-*.tsx` (`build.mjs`) ; la spec §3.1 ne liste que le `.py`. Sans elle, le critère 8 « avec une fausse base Clarity » est intrestable : aucune page de test n'appelle `demarrerClarity` (seul `src/main.tsx` le fait) et `idb` y est factice.
- `tests/ui/forge.py` et `tests/ui/parcours-perks.py` (T11) : le critère 6 (plus de `title`) et le comportement Échap validé (le premier Échap ferme la bulle seule, critère 3) cassent leurs assertions actuelles ; les mettre à jour est la suite logique des critères validés, pas un changement de comportement.
- `documentation/captures/c1-1-infobulle/` (3 captures PNG) : captures de la bulle demandées pour la description de PR (souris dans Détails, clavier, tactile avec le « i »), rangées comme les captures des lots précédents (`documentation/captures/a11`, `changelog`).
- `src/lib/clarity/clarity.ts` (T17, tour Converge n° 1) : hors liste §3.1 « C1-1 » d'origine, modifié à la **demande explicite d'Ory** (relecture PR #121, petits points) pour supprimer le code mort `texteClarityPourHash` (Article VIII).
- `documentation/specs/SPEC-ERGONOMIE-LOT-C1-2026-12-19.md` (T18) : §2.1 et §9 seulement, pour reporter la décision d'Ory du 19/12/2026 (relecture PR #121) mot pour mot, comme demandé.
- `documentation/specs/CONVERGENCE-ERGONOMIE-LOT-C1.md` (nouveau, T18) : fichier de Converge du chantier C1 demandé par la relecture.
