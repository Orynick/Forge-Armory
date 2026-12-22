# TÂCHES — ergonomie lot C1, sous-lot C1-11 (ajustement de stat annulable)

**Étape :** Tasks — voir [`../methode/README.md`](../methode/README.md) §2, étape 7.
**Spec associée :** `SPEC-ERGONOMIE-LOT-C1-2026-12-19.md` — §2.9 quinquies et §5 critère 30.
**Branche :** `draft-ergo-c1-11-ajustement`, créée depuis `origin/draft-ergonomie` (`3950b42`, fusion de C1-10/PR #132). PR draft vers `draft-ergonomie`.

> Bug antérieur au lot C1 traité en Bug fix : cause prouvée, tests rouges sur `3950b42`, correctif limité à la cause, puis verts. Les tours Converge de C1-9 et C1-10 sont clos au-dessus de ce fichier dans CONVERGENCE.

---

## Tâches

| N° | Tâche | Fichiers | Dépend de | Critère(s) servi(s) | Fait |
|---|---|---|---|---|---|
| T01 | Vérifier la fusion de C1-10, créer la branche, consigner les verdicts C1-9/C1-10 et écrire spec, Tasks, Analyze, DEVLOG et TODO avant le code | CONVERGENCE, spec C1, Tasks/Analyze C1-11, DEVLOG, TODO | — | méthode §2, §2.9 quinquies, §5.30 | [x] |
| T02 [P] | Étendre `ajustements-stats.test.ts` avec l'export de `bornesAjustementStat` et les sept cas : réel négatif, réel au-dessus de 200, bornes 0/50/200 et cas nominal | `tests/logique/ajustements-stats.test.ts` | T01 | §5.30 | [x] |
| T03 [P] | Ajouter à la fixture `resumebuild` un mode Santé réelle −10 avec le même retrait du delta zéro que Dashboard, puis trois contrôles UI : état initial, « − » actif après « + », retour à l'état réel | `tests/ui/entree-resumebuild.tsx`, `tests/ui/resumebuild.py` | T01 | §5.30 | [x] |
| T04 | Exécuter les deux suites modifiées sur `3950b42` sans correctif et consigner les rouges exacts sans interrompre les autres contrôles | journaux `/tmp/c1-11-*` | T02, T03 | §5.30, Bug fix | [x] |
| T05 | Extraire la fonction pure `bornesAjustementStat` avec le même `totalAjuste` et les règles de retrait des deltas positifs/négatifs | `src/lib/scoring/stats.ts` | T04 | §5.30 | [x] |
| T06 | Utiliser la fonction dans `ResumeBuild.tsx` avec `onChangerAjustement` toujours requis pour activer les boutons ; ne changer aucun affichage, titre, aria-label, couleur ou pas | `src/components/ResumeBuild.tsx` | T05 | §5.30 | [x] |
| T07 | Rejouer les suites ciblées et les non-régressions sans perte de portée ni adaptation de sélecteur | tests logique/UI concernés | T05, T06 | §5.30 | [x] |
| T08 | Exécuter `npx tsc -b`, `npm run test:logique`, `npm run build`, la porte `PORTE-RELEASE.txt` et les cinq parcours | journaux `/tmp/c1-11-*` | T07 | §6 | [x] |
| T09 | Compléter Tasks, Analyze, CONVERGENCE, DEVLOG et TODO avec les preuves réelles, relire le diff fermé, committer par chemins et pousser | documents et fichiers du sous-lot | T08 | §6, Articles V/VII | [x] |
| T10 | Ouvrir la PR draft vers `draft-ergonomie`, vérifier son existence et son head, obtenir les deux contrôles verts et lire les compteurs CI dans les journaux avant de les reporter | PR C1-11 #133, documents autorisés si un head documentaire est nécessaire | T09 | §6 | [x] |

## Règles de livraison

- `totalAjuste` reste `Math.max(0, Math.min(STAT_MAX, totalReel + delta))` ; `appliquerAjustementsStats` et le scoring ne changent pas.
- `peutDescendre = delta > 0 || totalAjuste - PAS_AJUSTEMENT_STAT >= 0` ; `peutMonter = delta < 0 || totalAjuste + PAS_AJUSTEMENT_STAT <= STAT_MAX`.
- Sans `onChangerAjustement`, les deux booléens restent faux dans le composant.
- Le cas symétrique réel > 200 avec delta négatif est couvert par la logique ; le cas UI imposé est le réel −10 avec « + » puis « − ».
- Aucun fichier de fiche de bug, INDEX, PORTE-RELEASE ou autre fichier hors mission. Le diagnostic est consigné dans Analyze et DEVLOG. Aucun merge : Ory fusionne après la relecture Converge de Claude.
