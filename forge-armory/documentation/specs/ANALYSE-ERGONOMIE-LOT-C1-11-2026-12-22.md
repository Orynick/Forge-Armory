# ANALYSE de cohérence — ergonomie lot C1, sous-lot C1-11 (ajustement de stat annulable)

**Étape :** Analyze — voir [`../methode/README.md`](../methode/README.md) §2, étape 8.
**Documents analysés :** mission C1-11 du 22/12/2026 · spec C1 §2.9 quinquies et critère 30 · Tasks C1-11 · Constitution · code de `origin/draft-ergonomie` au commit `3950b42`.
**Fait par :** Vibe (codeur) — relecture Converge par Claude sur la PR.

> But : contrôler avant la première ligne de code que la spec, les tâches et le code réel disent la même chose. Règle de passage : aucun constat bloquant ouvert.

---

## 1. Contrôles faits avant le code

1. **Base et relectures** : C1-10/PR #132 est fusionnée par `3950b42`, qui est la base distante actuelle. Les verdicts « convergé » de C1-9 (`e9d4480`) et C1-10 (`2c48a0c`) fournis par Claude sont recopiés en haut de CONVERGENCE avant le chantier C1-11.
2. **Cause prouvée dans le code** : `ResumeBuild.tsx` calcule `totalAjuste` borné, puis `peutMonter` et `peutDescendre` à partir de ce total. Avec total réel −10 et delta +5, `totalAjuste = 0`, donc `peutDescendre = false`. Les gestionnaires appellent pourtant `onChangerAjustement(cle, delta ± PAS_AJUSTEMENT_STAT)` : le défaut vient bien de la condition des boutons, pas du calcul du delta.
3. **Retour à zéro déjà géré** : `DashboardPage.changerAjustementStat` arrondit au pas de 5 et supprime la clé quand le nouveau delta vaut 0. Le clic « + » puis « − » peut donc ramener à l'état réel une fois le bouton débloqué. La fixture UI reproduira cette suppression au lieu de conserver une clé à zéro.
4. **Cas symétrique** : avec total réel 210 et delta −5, `totalAjuste = 200` et l'ancienne règle grise « + », empêchant le retrait du delta négatif. La fonction pure devra rendre `peutMonter` vrai dans ce cas.
5. **Placement minimal** : `STAT_MAX` et `PAS_AJUSTEMENT_STAT` sont déjà exportés par `src/lib/scoring/stats.ts`. La fonction pure y sera ajoutée sans modifier `appliquerAjustementsStats`, le clamp du scoring ou les autres calculs. `ResumeBuild.tsx` conservera ses imports encore utilisés et appliquera seulement la garde `onChangerAjustement` autour des deux booléens retournés.
6. **Tests de référence sur `3950b42`** : `ajustements-stats.test.ts` est vert **23/23** et `resumebuild.py` vert **20/20** (`/tmp/c1-11-base-ajustements.log`, `/tmp/c1-11-base-resumebuild.log`). Huit contrôles logiques sont ajoutés : présence de l'export et sept cas de bornes. Trois contrôles UI sont ajoutés : état initial −10, bouton « − » actif après « + », disparition du delta et de « réel » après retour à zéro.
7. **Fixture UI** : le mode négatif réutilise `HoteFinitions` avec Santé −10 et sans ajustement initial. Le mode `finitions` existant garde Santé 30, delta +10 et simulation rejetée ; ses vingt contrôles ne sont pas réduits. Le script UI constatera le bouton désactivé sans tenter un clic qui interrompit la suite.
8. **Constitution** : Articles III/IV (tests purs et build), V (diff fermé), VI (seul le défaut change), VIII (une fonction pure réutilisée, pas d'abstraction supplémentaire), IX (vrai composant Playwright), X (aucune donnée réelle) et XIII (Tasks/Analyze avant code, rouge avant correctif, Converge externe). La mission ferme le diff et ne déclare pas de fiche de bug : diagnostic et preuves sont consignés ici et au DEVLOG sans créer de fichier hors périmètre.

## 2. Constats

| N° | Sévérité | Constat | Correction | Décision |
|---|---|---|---|---|
| 1 | Bloquant initial | Les boutons sont calculés sur le total borné et bloquent le retrait d'un delta pourtant encore présent | Extraire `bornesAjustementStat`, rendre toujours possible le retrait d'un delta du signe opposé au bouton, puis l'utiliser dans le composant | Résolu par T05/T06, à prouver par T02/T03 rouges puis verts |
| 2 | Important | Une correction du clamp lui-même changerait le scoring et l'affichage validés | Conserver strictement `totalAjuste` et `appliquerAjustementsStats` ; ne changer que les deux booléens | Résolu dans le périmètre |
| 3 | Important | Une fixture qui conserve `{ sante: 0 }` ne reproduirait pas exactement Dashboard | Supprimer la clé lorsque le delta revient à zéro dans le mode de test, comme `changerAjustementStat` | Résolu dans T03 |
| 4 | Important | Un clic Playwright sur le bouton encore désactivé ferait échouer le script avant le bilan | Lire `disabled`, consigner le rouge puis ne cliquer que si le bouton est actif | Résolu dans T03/T04 |
| 5 | Mineur | La méthode générale demande une fiche par bug, absente de la liste fermée de la mission | Conserver cause, cas symétrique, rouges/verts et vérifications dans Analyze, CONVERGENCE et DEVLOG | Résolu par la mission spécifique, sans élargissement |

## 3. Couverture et bilan

- Critère 30 → T02/T03 (cas logiques et UI), T04 (rouges), T05/T06 (fonction et composant), T07/T08 (verts et non-régressions).
- Critères d'acceptation du sous-lot : **1**, couvert par des tâches : **1 (100 %)**.
- Constats : **0 bloquant ouvert** après plan de correction ; **4 importants avec correction planifiée**, **1 mineur documenté**.
- **Verdict : ✅ prêt à écrire les tests puis à coder**, sans question de comportement ouverte.

## 4. Suite donnée

- T02 et T03 modifient seulement les tests ; T04 les exécute sur `3950b42` sans fonction ni correctif de production.
- T05 ajoute la fonction pure avec le même total borné. T06 remplace seulement les trois lignes de calcul dans `ResumeBuild.tsx` et son import.
- Les résultats chiffrés et les compteurs CI seront ajoutés après exécution ; aucun verdict « convergé » ne sera revendiqué par Vibe.
