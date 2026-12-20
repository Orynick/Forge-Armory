# ANALYSE de cohérence — ergonomie lot C1, sous-lot C1-4 (finitions + bug Doctrine)

**Étape :** Analyze — voir [`../README.md`](../README.md) §2, étape 8.
**Documents analysés :** Spec `SPEC-ERGONOMIE-LOT-C1-2026-12-19.md` (validée) · mission C1-4 d'Ory du 20/12/2026 · Tâches `TACHES-ERGONOMIE-LOT-C1-4-2026-12-20.md` · Constitution · code de `draft-ergonomie` au commit `4fe63da` (après fusion de #125).
**Fait par :** Vibe (codeur) — relecture Converge par Claude sur la PR.

> But : contrôler, **avant la première ligne de code**, que la spec, les tâches et le code réel disent la même chose. Règle de passage : **aucun constat « Bloquant » ouvert** avant de coder.

---

## 1. Contrôles faits

1. **Couverture** : les critères 13 (T02/T03), 14 (T04/T05), 15 et 16 (T06/T07), 17 (T08/T09), 18 (T10/T11) et 18 bis (T12→T14) ont chacun une tâche de test et une tâche de code. Les captures et les vérifications sont couvertes par T15/T16. Aucun critère orphelin.
2. **Périmètre** : les sources prévues sont exactement `Souhaits.tsx`, `PanneauLoadouts.tsx`, `ResumeBuild.tsx`, `codesDefaut.ts`, `DashboardPage.tsx`, `SelecteurVues.tsx` et `GrilleDoctrine.tsx` (ce dernier pour le bug explicitement ajouté par Ory). `InfobullePerk`, le chargement de l'anglais, les filtres et les autres écrans ne sont pas touchés. Les fichiers de fixtures/tests et de documentation sont des exceptions d'infrastructure/traçabilité listées dans les constats et seront justifiés dans la PR.
3. **Contradictions** : une contradiction réelle a été trouvée pour A2 : le `title` actuel de `PanneauLoadouts.tsx` utilise `${m.slot}` brut (`cinetique`), alors que l'exemple validé attend « Arme cinétique ». **Question posée à Ory avant codage ; réponse du 20/12/2026 : utiliser les libellés UI validés `LIBELLES_SLOT`.** La liste visible utilisera donc `LIBELLES_SLOT[m.slot] ?? m.slot`, et le `title` sera retiré. Aucun autre texte ou comportement contradictoire trouvé.
4. **Code réel** : les emplacements cités ont été lus. `Souhaits.tsx` a actuellement le bouton ✕ dans la ligne haute et `ConfirmationProvider` est déjà présent dans sa page de test ; `PanneauLoadouts.tsx` calcule `manquantes` avec `trouverPiecesManquantes` et affiche seulement `m.nom` ; `ResumeBuild.tsx` porte `data-badge-simulation-rejetee`, `data-valeur-stat`, `data-delta-stat` et le `title` de barre à conserver ; `codesDefaut.ts` contient bien FA-RES-01 avec `rienNaBouge` et `action` à ne pas changer. `DashboardPage.tsx` (et non `src/components/DashboardPage.tsx`) possède la grille `minmax(0, 1fr) 20rem` ; `BoutonTiroir` est dans `SelecteurVues.tsx` et n'est rendu par `PanneauLoadouts` que lorsque le tiroir est fermé.
5. **Mesures A6 avant code** : la poignée mesure **44,33 px**. Dans la fixture initiale sans `.app-shell`, le recouvrement est prouvé à 1 050 et 1 400 px (panneau jusqu'au bord droit de la fenêtre). Dans l'application réelle, `.app-shell` a déjà `padding-right: 48px` : à 1 050 px, panneau `right=1002`, poignée `left=1005,67` (dégagement 3,67 px) ; à 1 400 px, panneau `right=1204`, poignée `left=1355,67` (le shell centré laisse déjà davantage de place). **Question posée à Ory avant codage ; décision du 20/12/2026 : « Éviter le double dégagement ».** `BoutonTiroir` mesurera donc sa largeur et la réservation existante (décalage du shell + son padding), puis transmettra seulement la marge additionnelle `max(0, largeur + 4 − réservation)` via `PanneauLoadouts` à la grille de `DashboardPage`. Une variante de fixture `?shell=1` testera les deux configurations. Sous 1 000 px le style reste inchangé ; tiroir ouvert, la poignée n'est plus rendue et la marge additionnelle est remise à zéro.
6. **Constitution** : Article I (aucun calcul métier nouveau ; « · réel » réutilise `totaux[cle]` déjà calculé), Article II (aucune écriture Bungie), Article III (tests UI ajoutés aux scripts existants ; pas de nouvelle logique pure), Article V (exceptions de tests/docs justifiées), Article VI (la contradiction A2 a été posée à Ory avant codage), Article VIII (aucun code mort ajouté), Article X (aucune clé de stockage/export modifiée). Le correctif Doctrine ne touche pas `BlocRepliable` et ne change pas l'activation au premier appui, qui est voulue.
7. **Ordre et dépendances** : Tasks/Analyze et la fiche de diagnostic précèdent le code. Les contrôles UI sont écrits avant leur implémentation. Le contrôle Doctrine T12 sera exécuté sur le code encore identique à `4fe63da` et constaté rouge avant T13 ; T14 ne retire le contournement qu'après le correctif. Les tâches A1/A2/A3/A4/A5/A6 sont indépendantes et marquées `[P]` lorsque possible.
8. **Terminologie et décisions** : « Retirer » désigne le nouveau `BoutonEquerre` compact des Souhaits ; « emplacement » désigne le libellé UI validé, pas le slot technique ; « réel » désigne `totaux[cle]` avant ajustement manuel. Les textes A1/A3/A5 et les ajouts §2.8 bis/18 bis seront repris mot pour mot. La décision A2 est datée et tracée ci-dessus.

## 2. Constats

**Sévérité :** **Bloquant** · **Important** · **Mineur**.

| N° | Sévérité | Contrôle | Où | Constat | Correction proposée | Décision |
|---|---|---|---|---|---|---|
| 1 | Important | Contradiction / comportement | Spec §2.5 et `PanneauLoadouts.tsx` l.815 | Le title actuel utilise le slot brut alors que l'exemple validé utilise les libellés français. | Question à Ory avant codage ; utiliser `LIBELLES_SLOT` pour la liste visible et retirer le title. | **Ory, 20/12/2026 : « Libellés UI validés »** — appliqué dans T04/T05 |
| 2 | Important | Périmètre / testabilité | §3.1 C1-4 ; fixtures UI | Les fixtures actuelles n'ont qu'un objet introuvable et aucun cas `simulationRejetee` ou stat ajustée prêt à l'emploi dans `resumebuild.py`. | Étendre uniquement les fixtures de test : second objet introuvable dans `loadouts.py`, variante `?finitions=1` dans `entree-resumebuild.tsx`. Aucun changement de données de production. | Assistant (infrastructure de test) — T04/T06, à justifier dans la PR |
| 3 | Important | Périmètre / mesure A6 | §2.8 ; `DashboardPage.tsx`, `SelecteurVues.tsx`, `PanneauLoadouts.tsx` | La fixture sans shell recouvre le panneau, mais le `.app-shell` réel réserve déjà 48 px : appliquer aveuglément `largeur + 4` à la grille créerait un double dégagement. | Question à Ory ; calculer seulement `max(0, largeur + 4 − réservation existante)` et tester avec/sans shell via `?shell=1`. | **Ory, 20/12/2026 : « Éviter le double dégagement »** — T10/T11 ; écart à la formulation littérale consigné ici et dans la PR |
| 4 | Important | Bug fix / preuve | `GrilleDoctrine.tsx` l.578, 738, 745 ; `BlocRepliable.tsx` l.70 | La cause est prouvée en C1-3b, mais le test actuel contourne le bug en activant le bloc avant de cliquer. | Nouveau contrôle sur page fraîche, constaté rouge sur `4fe63da`, puis simple fonction de rendu avec `key` racine ; suppression du contournement après correctif. Fiche et index créés avant le code. | Ory, 20/12/2026 — T01/T12→T14 |
| 5 | Mineur | Taille de PR | Mission C1-4 | Les six finitions + le bug + leurs tests peuvent approcher le seuil de ≈ 400 lignes hors docs/captures. | Mesurer le diff après T15 ; si le seuil est dépassé, proposer à Ory C1-4a finitions / C1-4b bug Doctrine avant livraison. | À arbitrer par Ory si nécessaire |

## 3. Bilan

- Critères d'acceptation : **7** (13, 14, 15, 16, 17, 18, 18 bis), couverts par une tâche : **7** (100 %).
- Constats : **0 bloquant**, **4 importants** (tous avec correction décidée ou mesure prévue), **1 mineur**.
- **Verdict : ✅ prêt à coder** (0 bloquant ouvert), avec la décision A2 d'Ory consignée et le test Doctrine rouge préalable obligatoire.

## 4. Suite donnée

- Décision A2 reçue d'Ory le 20/12/2026 : `LIBELLES_SLOT` pour la liste visible.
- Mesures A6 consignées : 44,33 px, recouvrement dans la fixture sans shell mais réservation existante de 48 px dans l'application réelle. Décision d'Ory du 20/12/2026 : éviter le double dégagement ; implémentation par marge additionnelle mesurée dans T11 et double fixture `?shell=1` dans T10.
- Fiche `BUG-PREMIER-CLIC-DOCTRINE-2026-12-20.md` et ligne INDEX créés en T01 ; statut « corrigé » après le test vert, sans prétendre à la recette « vérifié » d'Ory.
- **Mesure de fin de T15** : diff `src` + `tests/ui` = **198 insertions, 33 suppressions**, sous le seuil de ≈ 400 lignes ; **pas de scission C1-4a/C1-4b**. Le constat 5 est donc clos sans arbitrage supplémentaire.
