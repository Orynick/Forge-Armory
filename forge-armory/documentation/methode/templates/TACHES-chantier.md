# TÂCHES — <slug du chantier>

**Étape :** Tasks (découpage en tâches) — voir [`../README.md`](../README.md) §2, étape 7.
**Fichier cible :** `documentation/specs/TACHES-<SLUG>-<AAAA-MM-JJ>.md`
**Spec associée :** `SPEC-<SLUG>-<AAAA-MM-JJ>.md` (validée) — **Plan associé :** `PLAN-<SLUG>-<AAAA-MM-JJ>.md`
**Branche :** `draft-<slug>`

> But : transformer le plan en tâches numérotées, petites, dans l'ordre, que le codeur coche une par une. Une tâche = un résultat vérifiable, qui touche peu de fichiers. Le codeur ne saute pas de tâche et n'en ajoute pas sans l'écrire ici.

---

## Règles

- Numérotation `T01`, `T02`… dans l'ordre d'exécution ; une tâche ajoutée plus tard prend le numéro suivant (jamais de renumérotation).
- Les tests d'abord quand la logique change (Article III) : la tâche de test précède la tâche de code.
- Chaque tâche cite le ou les **critères d'acceptation** de la spec qu'elle sert. Un critère sans tâche = trou, à signaler à l'étape Analyze.
- Chaque fichier cité doit être dans le périmètre de la spec (§3.1) et du plan.
- `[P]` = peut se faire en parallèle d'une autre tâche (fichiers différents, aucune dépendance).
- Les tâches ajoutées par l'étape **Converge** vont dans la section « Ajoutées par Converge », avec la date du bilan.

## Tâches

| N° | Tâche | Fichiers | Dépend de | Critère(s) servi(s) | Fait |
|---|---|---|---|---|---|
| T01 | Écrire le test de logique qui décrit … | `tests/logique/...` | — | §5.1 | [ ] |
| T02 | … | `src/lib/...` | T01 | §5.1 | [ ] |
| T03 [P] | … | `src/components/...` | — | §5.2 | [ ] |
| T04 | Vérifications : `npx tsc -b`, `npm run test:logique`, `npm run build` | — | toutes | §6 | [ ] |

## Ajoutées par Converge

| N° | Tâche | Fichiers | Bilan Converge d'origine | Fait |
|---|---|---|---|---|
| T.. | ... | ... | CONVERGENCE du AAAA-MM-JJ, écart n° … | [ ] |
