# ANALYSE de cohérence — <slug du chantier>

**Étape :** Analyze — voir [`../README.md`](../README.md) §2, étape 8.
**Fichier cible :** `documentation/specs/ANALYSE-<SLUG>-<AAAA-MM-JJ>.md` (un nouveau fichier à chaque passage)
**Documents analysés :** Spec · Plan · Tâches · Constitution · code de `main` au commit `<hash>`
**Fait par :** <assistant> — de préférence un autre assistant que celui qui a écrit la spec ou le plan.

> But : contrôler, **avant la première ligne de code**, que la spec, le plan et les tâches disent la même chose, ne laissent rien de côté et respectent la Constitution. L'analyse **ne modifie rien** : elle liste des constats et propose des corrections. Règle de passage : **aucun constat « Bloquant » ouvert** avant de coder.

---

## 1. Contrôles à faire

1. **Couverture** : chaque critère d'acceptation de la spec a au moins une tâche ; chaque tâche sert au moins un critère.
2. **Périmètre** : les fichiers du plan et des tâches = ceux de la spec §3.1 ; rien du hors périmètre.
3. **Contradictions** : un même comportement, texte affiché ou valeur décrit de deux façons différentes (spec ↔ plan ↔ tâches, ou entre deux sections).
4. **Code réel** : les fichiers, fonctions, textes cités existent dans `main` tels qu'écrits (sinon le codeur devra deviner).
5. **Constitution** : Articles I, II, III, V, VI, VIII, X, XII — toute exception est justifiée par écrit.
6. **Ordre et dépendances** : aucune tâche n'utilise ce qu'une tâche suivante crée ; les tests précèdent le code quand la logique change.
7. **Terminologie** : un même objet porte le même nom partout (écran, bouton, bloc, fonction).
8. **Décisions d'Ory** : celles qui sont citées sont fidèles et datées ; aucune n'est contredite.

## 2. Constats

**Sévérité :** **Bloquant** (le codeur ne peut pas coder juste, ou une règle est violée) · **Important** (risque de régression ou de mauvaise interprétation) · **Mineur** (forme, numérotation, faute).

| N° | Sévérité | Contrôle | Où (document, section / fichier, ligne) | Constat | Correction proposée | Décision |
|---|---|---|---|---|---|---|
| 1 | Bloquant | Couverture | Spec §5.3 | Aucune tâche ne couvre … | Ajouter T.. | (Ory / assistant) |

**Qui décide :** une correction qui touche un comportement, un texte affiché ou une décision → **Ory**. Une correction de forme (numéro, faute, lien, ligne de code déplacée) → l'assistant la fait et la note ici.

## 3. Bilan

- Critères d'acceptation : **N**, couverts par une tâche : **N** (X %)
- Constats : **B** bloquants, **I** importants, **M** mineurs
- **Verdict :** ✅ prêt à coder (0 bloquant ouvert) / ❌ à corriger avant codage

## 4. Suite donnée

Corrections faites (document, section) et date. Si la spec, le plan ou les tâches changent ensuite de façon notable, l'analyse est **refaite** (nouveau fichier).
