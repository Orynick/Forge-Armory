# CONVERGENCE — <slug du chantier>

**Étape :** Converge (bilan après codage) — voir [`../README.md`](../README.md) §2, étape 10.
**Fichier cible :** `documentation/specs/CONVERGENCE-<SLUG>.md` — un seul fichier par chantier, **un tour par passage**, le plus récent en haut.
**Fait par :** <assistant> — de préférence un autre assistant que celui qui a codé (ex. Claude relit le code de Vibe, ou l'inverse).

> But : comparer ce qui a **réellement** été codé à ce que la spec, le plan, les tâches et la Constitution demandent — en lisant le code de la branche, jamais le seul résumé du codeur. Tout ce qui manque devient une tâche ajoutée au fichier TÂCHES. On recommence **coder → converger** jusqu'au verdict **« Convergé »**. Ory ne teste le draft qu'après ce verdict.

---

## Tour n° <N> — AAAA-MM-JJ

**Branche / PR :** `draft-<slug>` / #<n> — **Commit relu :** `<hash>`

### 1. Critères d'acceptation

| Critère (spec §5) | État | Preuve (fichier, ligne / test / capture) | Écart |
|---|---|---|---|
| 1. ... | Couvert / Partiel / Manquant | `src/...:123`, test `...` | ... |

### 2. Tâches

| Tâche | Cochée par le codeur | Réellement faite ? | Écart |
|---|---|---|---|
| T01 | oui | oui / non / en partie | ... |

### 3. Hors périmètre et Constitution

- [ ] `git diff origin/main...HEAD --stat` relu : aucun fichier hors périmètre, ou justification écrite dans la PR (Article V)
- [ ] Aucun test affaibli pour passer ; aucune assertion supprimée sans raison écrite
- [ ] Aucune écriture chez Bungie non déclarée (Article II) ; rien d'interne dans les exports (Article X)
- [ ] Aucun ajout non demandé (règle, filtre, restriction, envoi réseau) — sinon il est listé ci-dessous pour décision d'Ory
- [ ] `npx tsc -b` 0 erreur · `npm run test:logique` N/N · `npm run build` OK · CI verte

### 4. Écarts et travail restant

| N° | Écart constaté | Gravité (Bloquant / Important / Mineur) | Tâche ajoutée |
|---|---|---|---|
| 1 | ... | ... | T.. |

Les tâches ajoutées sont reportées dans `TACHES-<SLUG>-<date>.md`, section « Ajoutées par Converge ».

### 5. Verdict

- ✅ **Convergé** : tous les critères couverts, aucune tâche ouverte, aucun écart bloquant ou important → la PR peut passer à la checklist de livraison et au test d'Ory.
- 🔁 **Non convergé** : N tâches ajoutées → retour à l'implémentation, puis nouveau tour.
