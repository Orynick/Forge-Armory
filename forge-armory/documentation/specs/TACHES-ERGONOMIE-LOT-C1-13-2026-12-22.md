# TÂCHES — ergonomie lot C1, sous-lot C1-13 (bulle sur les mods cumulables)

**Étape :** Tasks — voir [`../methode/README.md`](../methode/README.md) §2, étape 7.
**Spec associée :** `SPEC-ERGONOMIE-LOT-C1-2026-12-19.md` — §2.2 endroit 9, §2.9 septies et §5 critère 32.
**Branche :** `draft-ergo-c1-13-cumulables`, créée depuis `origin/draft-ergonomie` (`8197bfc`, livraison 0.11.0/PR #135). PR draft vers `draft-ergonomie`.

> Oubli de la spec C1 traité après la livraison : cause prouvée, test rouge sur `8197bfc`, correctif limité aux puces cumulables non bloquées, puis verts. Aucun verdict Converge n'est revendiqué par Vibe.

---

## Tâches

| N° | Tâche | Fichiers | Dépend de | Critère(s) servi(s) | Fait |
|---|---|---|---|---|---|
| T01 | Vérifier la base 0.11.0, créer la branche et écrire spec, Tasks, Analyze, CONVERGENCE, DEVLOG, INDEX et TODO avant le code | documents autorisés | — | méthode §2, §2.2.9, §2.9 septies, §5.32 | [x] |
| T02 | Donner une description à la puce cumulable de test et ajouter les contrôles souris, Tab/Échap, PC, bloqués et clic dans la partie H d'`infobulle-perk.py` | `tests/ui/entree-simulation-mods.tsx`, `tests/ui/infobulle-perk.py` | T01 | §5.32 | [x] |
| T03 | Exécuter les tests modifiés sur `8197bfc` sans correctif et consigner le rouge exact sans interrompre les autres contrôles | journaux `/tmp/c1-13-*` | T02 | §5.32, Bug fix | [x] |
| T04 | Envelopper seulement le `button[data-cumulable]` non bloqué dans `InfobullePerk` et retirer son `title` | `src/components/SimulationModsArmure.tsx` | T03 | §2.2.9, §5.32 | [x] |
| T05 | Rejouer `infobulle-perk`, `simulation-mods-armure` et les non-régressions sans perte de portée | tests UI concernés | T04 | §5.32 | [x] |
| T06 | Exécuter `npx tsc -b`, `npm run test:logique`, `npm run build`, la porte `PORTE-RELEASE.txt` et les cinq parcours | journaux `/tmp/c1-13-*` | T05 | §6 | [x] |
| T07 | Compléter Tasks, Analyze, CONVERGENCE, DEVLOG, INDEX et TODO avec les preuves réelles, relire le diff fermé, committer par chemins et pousser | documents et fichiers du sous-lot | T06 | §6, Articles V/VII | [x] |
| T08 | Ouvrir la PR draft vers `draft-ergonomie`, vérifier son numéro et son head, obtenir les deux contrôles verts et lire les compteurs CI dans les journaux | PR C1-13 #136, documents autorisés si un head documentaire est nécessaire | T07 | §6 | [x] |

## Règles de livraison

- Puce active (`!bloque`) : `InfobullePerk` avec `hash`, `nom` et `description`, et aucun `title` sur le bouton.
- Puce bloquée (`plein || trop`) : rendu actuel inchangé, `disabled` et `title` de raison conservés, aucune bulle.
- Le bouton `data-cumulable-retirer`, les puces de statistique, « Équilibré », « − sur », les gestionnaires de clic, l'énergie, les compteurs et les styles ne changent pas.
- Sur PC, aucun bouton « i » ni enveloppe `.fa-infobulle-declencheur` ; l'attribut léger porté par le bouton existant est celui de l'infobulle unique C1-8.
- Version inchangée `0.11.0`. Aucun fichier hors mission, aucun merge et aucun verdict Converge auto-proclamé.
