# TÂCHES — ergonomie lot C2, sous-lot C2-0 (filet)

**Étape :** Tasks — voir [`../methode/README.md`](../methode/README.md) §2, étape 7.
**Spec associée :** `SPEC-ERGONOMIE-LOT-C2-2026-12-24.md` — §2.10 et §5 critères 1 et 2.
**Branche :** `draft-ergo-c2-0-filet`, créée depuis `origin/draft-ergonomie` (`e4ad2b7`). PR draft vers `draft-ergonomie`.

> But : figer sur le code actuel 20 recherches et 12 optimisations de référence, sans modifier `src/`, afin que tous les sous-lots suivants retombent exactement sur ces résultats.

---

## Tâches

| N° | Tâche | Fichiers | Dépend de | Critère(s) servi(s) | Fait |
|---|---|---|---|---|---|
| T1 | Vérifier que R1 à R20 rendent au moins deux objets et en écartent au moins un ; compléter les fausses données sans modifier les objets existants, avec une base anglaise pour R18 si nécessaire | `tests/logique/fixtures/fauxManifest.ts`, `tests/ui/faux/inventaire.ts` | — | §2.10, §5.2 | [x] |
| T2 | Créer la suite des recherches logiques R1 à R10, R15 et R17 à R20 et son instantané ordonné, généré une seule fois avec `REGENERER_INSTANTANES=1` | `tests/logique/recherches-reference.test.ts`, `tests/logique/instantanes/recherches-reference.json` | T1 | §2.10, §5.1–2 | [x] |
| T3 | Créer la série UI des recherches R11 à R14 et R16, et R19 si elle ne peut pas être appelée en logique ; ajouter la série à la porte de release | `tests/ui/recherches-reference.py`, `tests/logique/instantanes/recherches-reference-ui.json`, `tests/ui/PORTE-RELEASE.txt` | T1 | §2.10, §5.1–2 | [x] |
| T4 | Créer la suite des optimisations O1 à O12 et son instantané déterministe, sans durée ni valeur dépendant du temps | `tests/logique/optimisations-reference.test.ts`, `tests/logique/instantanes/optimisations-reference.json` | — | §2.10, §5.1 | [x] |
| T5 | Lancer trois fois chaque nouvelle suite sans régénérer et corriger uniquement les tests en cas d'instabilité | nouvelles suites et série UI | T2, T3, T4 | §2.10, §6 | [x] |
| T6 | Exécuter `npx tsc -b`, `npm run test:logique`, `npm run build`, la série UI et la CI ; vérifier que le diff ne contient aucun fichier de `src/` | journaux de vérification | T5 | §6 | [ ] |
| T7 | Consigner les chiffres et compléments dans le DEVLOG, cocher les tâches, pousser la branche et ouvrir la PR draft avec checklist et tableau R1–R20/O1–O12 | `DEVLOG.md`, présent fichier, PR | T6 | §6, Article XI | [ ] |

## Règles de livraison

- Aucun fichier de `src/`, aucune assertion existante affaiblie, aucune dépendance, aucun changement de `netlify.toml` ou de version.
- Les instantanés manquants font échouer les suites sans `REGENERER_INSTANTANES=1` ; ils ne sont jamais recréés en silence.
- Après C2-0, toute régénération est interdite sauf décision d'Ory consignée au DEVLOG.
- Aucune capture : ce sous-lot ne change aucun écran.
