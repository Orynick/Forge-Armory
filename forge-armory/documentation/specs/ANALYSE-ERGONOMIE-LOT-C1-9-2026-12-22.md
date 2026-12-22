# ANALYSE de cohérence — ergonomie lot C1, sous-lot C1-9 (défauts vus en recette)

**Étape :** Analyze — voir [`../methode/README.md`](../methode/README.md) §2, étape 8.
**Documents analysés :** mission C1-9 du 22/12/2026 · spec C1 · Tasks C1-9 · Constitution · code de `origin/draft-ergonomie` au commit `1c7b696` · table publique française `DestinyStatDefinition` du Manifest Bungie `245114.26.10.13.2000-1-bnet.66137`.
**Fait par :** Vibe (codeur) — relecture Converge par Claude sur la PR.

> But : contrôler avant la première ligne de code de production que la spec, les tâches et le code réel disent la même chose. Règle de passage : aucun constat bloquant ouvert.

---

## 1. Contrôles faits avant le code

1. **Partie A** : `StatsArme.tsx`, canal 1, ne contient que `["impact", "rayon de souffle"]`. Le nom normalisé « rayon du souffle » ne contient pas « rayon de souffle » : la stat n'est prise dans aucun canal et tombe à droite. Le test actuel utilise le même nom inventé, ce qui masque le défaut.
2. **Noms réels** : le point d'accès public `https://www.bungie.net/Platform/Destiny2/Manifest/` a été lu **sans clé API**. Son `jsonWorldComponentContentPaths.fr.DestinyStatDefinition` pointe vers `https://www.bungie.net/common/destiny2_content/json/fr/DestinyStatDefinition-e677f6ea-2a1e-48d4-a8c8-700a39a62585.json`. Les 79 définitions ont été lues localement dans `/tmp/c1-9-DestinyStatDefinition-fr.json` ; aucune donnée de compte n'est utilisée.
3. **Partie B** : `.bloc__corps` est `position: relative; z-index: 1` et `.bloc__titre` est `position: relative; z-index: 2` dans `BlocRepliable.css`. Une couche `position: fixed` rendue dans le corps reste donc dans le contexte 1, sous les titres 2, quel que soit son propre z-index. Aucun CSS ne sera changé.
4. **Clavier et événements** : `useDialogueClavier` écoute sur `document` et conserve sa pile de dialogues ; le portail ne change pas l'arbre React. `InfobulleGlobale` intercepte Échap en capture seulement pendant l'ouverture. Les tests devront prouver bulle puis fenêtre, Tab piégé, clic interne et clic sur le fond selon l'option `fermerSurFond`.
5. **Tests existants** : la recherche ciblée de `#bloc-corps-… [data-fenetre-details]`, `.bloc__corps` et `.bloc__titre` ne trouve aucun test qui exige une fenêtre Détails imbriquée dans un bloc. Les occurrences de `infobulle-poids` visent les déclencheurs de perks, pas une fenêtre. Aucune adaptation n'est donc prévue d'avance ; tout échec réel sera examiné ligne par ligne.
6. **Constitution** : Articles III/IV (tests et build), V (diff fermé), VI (comportement validé inchangé hors défauts), VIII (trois portails locaux, pas d'abstraction), IX (vrais composants Playwright), X (aucune donnée utilisateur) et XIII (rouge avant correctif). La mission C1-9 ferme explicitement la liste des fichiers et ne déclare ni nouvelle fiche de bug ni modification de la fiche C1-8 : les diagnostics sont consignés dans ce document et le DEVLOG, sans élargir le diff.

## 2. Inventaire des couches plein écran

Le balayage porte sur tous les `position: "fixed"` de `src/components` et `src/pages`, puis sur les `inset: 0` ou équivalents et leurs appelants.

| Couche | Rendu dans un `.bloc__corps` ? | Atteinte par le défaut ? | Décision |
|---|---|---|---|
| `FenetreDetailsPiece` — fixed, inset 0, z 1000 | **Oui** : `SelecteurInventaire` (`inventaire`) et `ResumeBuild` (`mon-build`). Non dans les inventaires Forge hors blocs | **Oui** | Portail dans le composant, qui couvre aussi les usages Forge |
| `Modale` — fixed, inset 0, z 1100 | **Oui, indirectement** : `BlocPartage` (`sauvegarde`) → `EnregistrerBuild` → `ModifierLoadout` → `Modale`. Les autres usages sont hors blocs ou dans une couche déjà portée | **Oui** | Portail dans `Modale`, couvrant tous ses usages ; `fermerSurFond` inchangé |
| `RappelDoctrine` — fixed, inset 0, z 1100 | **Oui** : `ResumeBuild` (`mon-build`). Non dans `PanneauLoadouts` | **Oui** | Portail dans le composant |
| `CollectionArmes` — fixed, inset 0, z 50 | Non : `PageForge`, hors `BlocRepliable` | Non | Inchangée |
| `CollectionArmures` — fixed, inset 0, z 50 | Non : `PageForge`, hors `BlocRepliable` | Non | Inchangée |
| `FicheBuild` — fixed, inset 0, z 1100 | Non : `PanneauLoadouts`, hors blocs | Non | Inchangée |
| `FenetreChangelog` — fixed, inset 0, z 60 | Non : pied de `DashboardPage`, hors blocs | Non | Inchangée |
| Crédits de `DashboardPage` — fixed, inset 0, z 60 | Non : pied de page, hors blocs | Non | Inchangé |
| `PanneauLoadouts` — z 850/900 | Non, tiroir hors blocs | Non, exclusion confirmée | Inchangé |
| `PanneauResultat` — z 800 | Non, panneau hors blocs | Non, exclusion confirmée | Inchangé |
| `PanneauTriomphes` | Aucun usage trouvé ; panneau latéral hors blocs | Non | Inchangé |
| `FondLogo` — fixed, inset 0, z −1, `pointer-events: none` | Non : racine `App` | Non, décoratif et non interactif | Inchangé |
| Poignée de `SelecteurVues` | Fixed mais pas plein écran, hors blocs | Non | Inchangée |

**Résultat : trois composants à porter uniquement — `FenetreDetailsPiece`, `Modale`, `RappelDoctrine`.**

## 3. Vérification des cinq canaux contre le Manifest français

| Canal | Noms français lus dans `DestinyStatDefinition` | Conclusion |
|---|---|---|
| 1 | Impact `4043523819` ; **Rayon du souffle `3614673599`** | « rayon de souffle » est absent : ajouter « rayon du souffle » et conserver l'ancienne variante |
| 2 | Portée `1240592695` ; Vélocité `2523465841` ; Vitesse de coup `2837207746` ; Précision `1591432999` (aussi Dégâts de précision `3597844532`, qui contient « précision ») | Variantes présentes, inchangées |
| 3 | Stabilité `155624089` ; Résistance de la garde `209426660` | Variantes présentes, inchangées |
| 4 | Maniement `943549884` ; Endurance de la garde `3736848092` ; Vitesse de charge `2961396640` ; Persistance `3085395333` | Variantes présentes, inchangées |
| 5 | Rechargement `4188031367` ; Vitesse de charge `2961396640` | Variantes présentes, inchangées |

Aucune autre variante de production n'est donc corrigée sans preuve. Le libellé de fixture « Vitesse de rechargement » reste un cas de correspondance par sous-chaîne avec « rechargement » ; il n'est pas présenté comme un nom officiel.

## 4. Constats

| N° | Sévérité | Constat | Correction | Décision |
|---|---|---|---|---|
| 1 | Important | La méthode générale demande une fiche par bug, mais la mission C1-9 ferme le diff et n'en déclare pas | Consigner causes, inventaire, rouges/verts et limites dans Analyze, CONVERGENCE et DEVLOG ; ne créer aucun fichier hors mission | Résolu par la mission spécifique, à relire par Claude sans élargissement automatique |
| 2 | Important | La clôture C1-8 cite une fiche §1.9 absente de la fiche actuelle, alors que celle-ci est hors du diff C1-9 | Reporter la mesure fournie dans CONVERGENCE et ici, avec une note explicite ; ne pas modifier la fiche | Résolu sans changer le périmètre |
| 3 | Important | `ModifierLoadout`, usage qui prouve que `Modale` est atteinte, a volontairement `fermerSurFond=false` | Ne pas changer cette option. Le test de pile utilisera une `Modale` de test avec `fermerSurFond` dans un bloc pour vérifier aussi la fermeture par le fond, tandis que les tests existants protégeront le comportement de saisie | Résolu dans T03, sans changement de comportement |
| 4 | Mineur | Un portail peut invalider un sélectateur qui supposait une fenêtre dans le bloc | Aucun cas trouvé dans la recherche initiale ; ne rien adapter avant un échec réel, puis justifier chaque ligne | Surveillance dans T07 |

## 5. Couverture et bilan

- Critère 27 → T02 (rouge/vert logique), T05 (correctif d'une variante), recette Ory restant ouverte.
- Critère 28 → T03/T04 (rouge UI et capture avant), T06 (trois portails), T07/T08 (comportements, non-régressions et capture après).
- Critères d'acceptation : **2**, couverts par des tâches de test et de code : **2 (100 %)**.
- Constats : **0 bloquant ouvert**, **3 importants avec correction planifiée ou périmètre documenté**, **1 mineur surveillé**.
- **Verdict : ✅ prêt à écrire les tests puis à coder**, sans question de comportement ouverte. Le bouton « Ajouter aux Souhaits » reste explicitement hors C1-9.

## 6. Suite donnée

- T02 et T03 écrivent les tests avant tout correctif ; T04 les exécute sur un worktree détaché à `1c7b696` et archive la capture avant hors de la branche de code.
- T05 ne touche que le canal 1. T06 ajoute `createPortal(..., document.body)` autour du rendu existant des trois couches, sans modifier leurs styles, leurs z-index, leurs props ou leurs gestionnaires.
- Les résultats chiffrés, les liens de captures et les compteurs CI seront ajoutés après exécution ; aucun verdict « convergé » ne sera revendiqué par Vibe.

## 7. Résultats après implémentation (22/12/2026)

- **Rouges prouvés sur le worktree détaché à `1c7b696`, sans correctif de production** : logique `inventaire-stats-jeu.test.ts` **29/31** (`/tmp/c1-9-rouge-1c7b696-logique.log`) ; UI finale `fenetre-au-dessus.py` **18/21** (`/tmp/c1-9-rouge-1c7b696-ui-final.log`). Les trois échecs UI sont les mesures `elementFromPoint` qui renvoient le titre « Recherche dans le Manifest » au-dessus de Détails et de RappelDoctrine, puis « Mon Inventaire » au-dessus de Modale. Les autres comportements sont déjà verts.
- **Correctifs limités** : commits `ef8b8db` pour le canal 1 et les trois portails, `7b6ce4d` pour étendre la même preuve UI à RappelDoctrine. Aucun CSS, z-index, style ou gestionnaire n'a changé. Le rendu statique sans `document` est conservé pour les tests Node. Les cinq canaux ont été vérifiés dans la table publique française : **aucun nom reste non vérifié** et aucune autre variante n'a été modifiée.
- **Verts ciblés** : logique **31/31**, UI **21/21**, `charte` **35/35**, `npx tsc -b` **0 erreur** (`/tmp/c1-9-vert-ui-final.log`, `/tmp/c1-9-vert-ciblé-logique.log`, `/tmp/c1-9-tsc-final.log`). Les non-régressions Details, Inventaire, Mon Build, clavier, Confirmation, infobulles, enregistrement, Loadouts et accessibilité donnent **10/10 séries, 351/351 contrôles** (`/tmp/c1-9-non-regressions-ciblees.log`). **Aucun sélecteur existant n'a été adapté** : le constat 4 est clos sans changement.
- **Vérifications locales finales** : `npm run test:logique` **91/91 suites, 1839/1839 contrôles** (`/tmp/c1-9-logique-final.log`) ; `npm run build` **OK** (`/tmp/c1-9-build-final.log`) ; porte UI en mode CI **50/50 séries, 1285/1285 contrôles**, dont `fenetre-au-dessus` **21/21** (`/tmp/c1-9-porte-finale-complete.log`) ; cinq parcours **5/5 séries, 43/43 contrôles** (`/tmp/c1-9-parcours-final.log`).
- **Captures finales** sur `vibe/c1-9-captures`, head `1c26aea3294b9b6b78f78b66661477626577b9b6` : [avant](https://github.com/Orynick/Forge-Armory/tree/1c26aea3294b9b6b78f78b66661477626577b9b6/forge-armory/documentation/specs/apercus/c1-9/avant) et [après](https://github.com/Orynick/Forge-Armory/tree/1c26aea3294b9b6b78f78b66661477626577b9b6/forge-armory/documentation/specs/apercus/c1-9/apres), sous `forge-armory/documentation/specs/apercus/c1-9/`. Elles utilisent la même fixture finale, le même viewport 1 000 × 800 et le même navigateur ; elles ne sont pas dans la branche de code.
- **CI GitHub verte sur le head initial `5836bf9d1964dca55412fc5046dcd3855ed5a045`**, les deux contrôles sur les deux événements : [push `51028820339`](https://github.com/Orynick/Forge-Armory/actions/runs/51028820339) et [`pull_request` `51028884621`](https://github.com/Orynick/Forge-Armory/actions/runs/51028884621), journaux lus (`/tmp/c1-9-ci-initial-push-logique.log`, `/tmp/c1-9-ci-initial-pr-logique.log`, `/tmp/c1-9-ci-initial-push-interface.log`, `/tmp/c1-9-ci-initial-pr-interface.log`). Dans chaque événement : logique **91/91 suites, 1839/1839 contrôles**, `inventaire-stats-jeu` **31/31**, `charte` **35/35** ; porte **50/50 séries, 1285/1285 contrôles**, dont `fenetre-au-dessus` **21/21**, `fenetre-details` **28/28**, `infobulle-perk` **109/109**, Build Analyzer **38/38**, `infobulle-poids` **11/11**, `loadouts` **110/110** et `resumebuild` **20/20** ; parcours **5/5 séries, 43/43 contrôles**.
- **CI de confirmation verte sur le head documentaire `4e124b2df75a915656a2fa89dbfe8d875524dfac`** : [push `51031005455`](https://github.com/Orynick/Forge-Armory/actions/runs/51031005455) et [`pull_request` `51031018579`](https://github.com/Orynick/Forge-Armory/actions/runs/51031018579), deux contrôles verts et mêmes compteurs lus dans `/tmp/c1-9-ci-final-push-logique.log`, `/tmp/c1-9-ci-final-pr-logique.log`, `/tmp/c1-9-ci-final-push-interface.log`, `/tmp/c1-9-ci-final-pr-interface.log` : logique **91/91 – 1839/1839**, stats **31/31**, `charte` **35/35**, `fenetre-au-dessus` **21/21**, porte **50/50 – 1285/1285**, parcours **5/5 – 43/43**.
- **Limites ouvertes** : relecture Converge de Claude et recette d'Ory. Aucun verdict « convergé » n'est revendiqué et rien ne doit être fusionné par Vibe.
