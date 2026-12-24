# TÂCHES — ergonomie lot C2, sous-lot C2-2 bis (BUG-MOLETTE-BULLE)

**Étape :** Tasks / Bug fix — voir [`../methode/README.md`](../methode/README.md) §2, étape 7 et §6.
**Spec associée :** `SPEC-ERGONOMIE-LOT-C2-2026-12-24.md` — §2.2 bis, §5 critère 6 et §6.
**Branche :** `draft-ergo-c2-2b-molette-bulle`, créée depuis `origin/draft-ergonomie` (`cc5eda4`). PR draft vers `draft-ergonomie`.

> But : prouver le défaut par un test rouge, bloquer la page pendant une fenêtre, limiter la bulle à l'écran et lui faire rendre la molette à la fenêtre, sans changer son portail ni son z-index.

---

## Tâches

| N° | Tâche | Fichiers | Dépend de | Critère(s) servi(s) | Fait |
|---|---|---|---|---|---|
| T1 | Créer la fiche de diagnostic telle que fournie, l'indexer au statut `diagnostiqué` et ouvrir le suivi des tâches | `documentation/bugs/BUG-MOLETTE-BULLE-2026-12-24.md`, `documentation/bugs/INDEX.md`, présent fichier | — | §2.2 bis, méthode §6 | [x] |
| T2 | Ajouter les contrôles à la vraie molette dans `infobulle-perk`, avec page haute, fenêtre débordante, bulle longue, bulles hors fenêtre et fenêtres empilées ; constater le rouge avant correctif | `tests/ui/infobulle-perk.py`, `tests/ui/entree-infobulle-perk.tsx` | T1 | §2.2 bis, §5.6 | [x] |
| T3 | Bloquer le défilement de la page dans la pile de dialogues, limiter la hauteur de la bulle et renvoyer la molette au parent défilant du déclencheur, avec commentaires bilingues | `src/lib/useDialogueClavier.ts`, `src/index.css`, `src/components/InfobulleGlobale.tsx` | T2 | §2.2 bis, §5.6 | [x] |
| T4 | Faire passer toute la série `infobulle-perk` et les séries voisines ; vérifier Échap, la restauration des styles et l'absence de saut de mise en page | séries UI touchées et voisines | T3 | §2.2 bis, §5.6, §6 | [ ] |
| T5 | Exécuter typage, batterie logique, build, CI, contrôle des instantanés et du diff ; publier les captures avant/après | journaux de vérification, branche `captures` | T4 | §6 | [ ] |
| T6 | Remplir les sections 2 à 4 de la fiche, passer l'INDEX à `corrigé`, consigner le DEVLOG et ouvrir la PR draft avec chiffres et captures | fiche, `bugs/INDEX.md`, `DEVLOG.md`, présent fichier, PR | T5 | méthode §6, §6 | [ ] |

## Règles de livraison

- Test rouge constaté avant tout correctif ; aucune assertion existante affaiblie.
- Portail vers `document.body` et `z-index` de la bulle inchangés ; aucune dépendance nouvelle.
- Aucun instantané du filet modifié ; diff limité au périmètre de la fiche et du prompt.
- Captures avant/après uniquement dans la branche permanente `captures`, dossier `pr-NNN/`.
