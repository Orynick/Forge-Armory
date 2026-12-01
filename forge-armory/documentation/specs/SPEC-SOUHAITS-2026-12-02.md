# SPEC — Onglet « Souhaits » de la Forge — 2026-12-02

**Statut :** VALIDÉE par l'utilisateur le 02/12/2026 (les points [À TRANCHER] tranchés, cf. §6) ; colonnes 2/3 décidées **à l'aperçu**. Le câblage peut commencer.
**Branche :** `draft-souhaits`
**Historique des décisions** : TODO §29 (demande du 18/11/2026, consignée) + décisions du 02/12/2026 (emplacement, export) consignées avec cette spec.

## 1. Objectif

Dans la Forge, un onglet **« Souhaits »** — similaire à « Collection » (même mécanique de vue) — listant les **armes qu'on souhaite obtenir**, avec pour chacune les **perks visées** et le **type de pièce maîtresse**. But : savoir ce qu'on cherche, et **vérifier d'un coup d'œil si l'arme est sur un personnage, dans le Coffre, ou jamais obtenue**.

## 2. Décisions tranchées (toutes par l'utilisateur)

| Date | Décision |
|---|---|
| 18/11/2026 | Nom de l'onglet : **« Souhaits »** (après comparatif Grailles/Souhaits/Recherche/Traquer) |
| 18/11/2026 | Icône + titre illustré **conçus ultérieurement** par l'utilisateur (pack d'assets) |
| 18/11/2026 | Export infographique **JPEG / PNG / PDF** : arme + icônes (type d'arme, élément, munitions, anti-champion) + perks + **source de loot** ; **filigrane logo Forge Armory** (comme l'export des builds) |
| 18/11/2026 | Classement : **cinétiques → énergétiques → lourdes** ; **2 voire 3 colonnes (à tester)** — dans l'onglet ET l'export |
| 02/12/2026 | **Emplacement du bouton** : dans la Forge, sur la **rangée de la barre de vues** (Collection, Inventaire, Armes et Armures) — **« Souhaits » à droite** ; tailles, alignement et espacement **uniformes** avec les boutons existants |
| 02/12/2026 | **Badges de correspondance** : badge sur chaque perk visée présente sur un exemplaire possédé (inventaire ou Coffre) + badge sur la carte quand un exemplaire coche TOUTES les cases souhaitées |
| 02/12/2026 | **Export : on garde l'architecture existante** (export fiche JPEG/PNG/PDF + filigrane) — « inutile de tout réécrire » — en **adaptant la mise en page** au contexte particulier de la liste |

## 3. Conception

### 3.1 Accès — bouton dans la barre de vues

- Nouveau bouton **« Souhaits »** **à droite** des boutons Collection / Inventaire / Armes et Armures (`PageForge.tsx`, barre stylée par `SelecteurVues`/`BoutonSousMenu` — composants existants) ;
- **Uniformité stricte** (décision 02/12) : même hauteur que les boutons existants (**`--hauteur-logo-titre`**, variable unique de l'appli), même espacement (`gap` existant de la barre), même alignement — aucun style ad hoc ;
- **Visuel du bouton** : l'icône/titre illustré n'existe pas encore → **placeholder texte** (décision 02/12) dans l'attente de l'asset (repli stylé comme les piliers sans titre illustré) ; l'icône de l'utilisateur remplacera le texte dès livraison.

### 3.2 La vue « Souhaits »

- **Même mécanique que la Collection** : grille de cartes d'armes, montée à la première ouverture puis conservée (comme les parties Armures) ;
- **Classement** : trois sections — **Armes cinétiques, Armes énergétiques, Armes lourdes** (cet ordre) ; dans chaque section, armes sur **2 colonnes par défaut, 3 à tester** (décision **à l'aperçu** (§6.2) — le nombre de colonnes sera une valeur réglable, l'aperçu décidera) ;
- **Chaque entrée** affiche : nom de l'arme, icônes **type d'arme / élément / munitions / anti-champion** (les mêmes sources d'icônes que la Collection), **perks visées** (une par colonne de socket, comme la simulation de la Forge), **type de pièce maîtresse**, **source de loot** (depuis le Manifest, comme la fiche Détails) ;
- **Possession** : pour chaque arme, indication réutilisant l'agrégat d'inventaire existant — « sur <nom du personnage> » / « dans le Coffre » / « jamais obtenue » (détection « grisée si jamais obtenue » de la Collection réutilisée) ;
- **Actions par entrée** (boutons réutilisables existants) : « Ajouter au build » (arme non possédée → build simulé, chemin existant), ouverture de la **fiche Détails** du modèle d'arme, **retirer des Souhaits**.

### 3.3 Ajouter / gérer des souhaits

- **[VALIDÉ §6.3]** : ajout depuis la **fiche Détails du modèle d'arme** (Collection) — bouton « ★ Ajouter aux Souhaits » ; les perks visées se règlent dans l'onglet Souhaits même, via les **colonnes de perks existantes** (`ColonnesPerks`) en mode « souhait » (les perks proposées = celles possibles sur le modèle, comme dans la Forge) ;
- Retrait d'un souhait : bouton sur la carte de l'onglet ;
- Pas de duplication : une arme ne peut apparaître qu'une fois (remplacer l'entrée existante ou refuser — réglé à la spec courte de câblage).

### 3.4 Persistance

- `localStorage`, **même mécanisme que les loadouts** (`lib/loadouts/stockage.ts` comme modèle : clé dédiée, événement de modification, import/export JSON) ;
- **Version web** : le **bandeau « cache du navigateur » du 14/11** s'applique aussi à cette liste (le bandeau existant parle des « builds sauvegardés » — le texte sera étendu pour couvrir les Souhaits, ou le bandeau reste tel quel et la NOTICE mentionne les deux) ;
- **Export/import JSON** : conservation d'une copie, réimportable (site ↔ appli installée), même format dans les deux versions.

### 3.5 Export infographique (JPEG / PNG / PDF)

- **Architecture conservée** (décision 02/12) : réutiliser le moteur d'export fiche existant (génération HTML → capture JPEG/PNG, export PDF, **filigrane logo** déjà en place) ;
- **Mise en page ADAPTÉE au contexte liste** (seule partie nouvelle) : 
  - **titre de l'export** (« Forge Armory — Souhaits » + version), **filigrane logo** en fond, mention bas de page « mise en image » créditée **Bungie / Destiny 2** (comme l'export des builds et du Legendarium) ;
  - sections par catégorie dans l'ordre **cinétiques → énergétiques → lourdes**, titres de section ;
  - armes en **2-3 colonnes** (même valeur que l'onglet) ;
  - par arme : nom + icônes (type, élément, munitions, anti-champion) + perks visées + pièce maîtresse + **source de loot** + état de possession (badge discret) ;
- Bouton d'export **dans la barre d'outils de l'onglet Souhaits** (même composant que les boutons d'action de la charte).

### 3.6 Rapprochement avec l'inventaire — badges de correspondance (décision utilisateur du 02/12/2026)

Pour chaque arme souhaitée, l'onglet rapproche les souhaits avec les **exemplaires possédés** (personnages + Coffre, via l'agrégat d'inventaire existant) :

1. **Badge par perk** : sur la carte de l'arme X, chaque perk **visée** (A, B, C, D) qui se trouve sur **au moins un exemplaire possédé** (en inventaire ou au Coffre) porte un **petit badge** « ✔ obtenue » (style discret de la charte, ex. pastille) ;
2. **Badge de carte — correspondance COMPLÈTE** : quand **au moins un exemplaire possédé coche TOUTES les cases souhaitées** (toutes les perks visées d'un coup sur le même exemplaire), la carte de l'arme porte un **badge supplémentaire** « ★ exemplaire complet » — c'est le graal : l'arme tant cherchée est déjà en possession. **Le badge s'affiche SUR l'exemplaire concerné (décision utilisateur du 02/12)** : la ligne de possession de la carte LISTE les exemplaires (« sur <nom du personnage> », « au Coffre »…) et l'exemplaire complet porte le ★ — on sait ainsi immédiatement OÙ est le graal ;
3. **Plusieurs exemplaires** : le badge par perk regarde l'ensemble des exemplaires (« cette perk, je l'ai quelque part ») ; le badge complet exige **un seul et même exemplaire** avec toutes les perks visées (deux demi-exemplaires ≠ un complet) ;
4. **Pièce maîtresse** : DÉCISION (02/12) — le badge complet n'exige PAS la pièce maîtresse : **les perks seules suffisent** ; la pièce maîtresse souhaitée reste une info affichée (cf. §6.4) (proposition : les perks suffisent, la pièce maîtresse reste une info affichée) ;
5. Les badges se recalculent au chargement/rafraîchissement de l'inventaire (logique pure testable) ; hors connexion/inventaire non chargé : aucun badge (pas de faux « jamais obtenue », même prudence que la Collection).

### 3.7 Filtre « Souhaits » dans les recherches (décision utilisateur du 02/12/2026)

Dans les vues **Inventaire** (personnages) et **Coffre**, une **case à cocher** permet de **n'afficher que les armes présentes dans la liste de Souhaits** — pour faire le point sur les exemplaires et d'**éventuelles alternatives** (exemplaires qui portent une partie des perks visées). Complément naturel du §3.6 : le rapprochement vu depuis l'inventaire, dans l'autre sens. Le filtre ne concerne que les **armes** (les Souhaits ne visent que des armes) ; décoché par défaut ; combinable avec la recherche existante (champ texte, filtres d'élément).

## 4. Périmètre (fichiers prévus)

- `src/components/PageForge.tsx` — bouton « Souhaits » dans la barre de vues + la vue ;
- `src/components/Souhaits.tsx` (NOUVEAU) — la vue (grille par catégories, colonnes, actions) ;
- `src/lib/souhaits/stockage.ts` (NOUVEAU) — persistance localStorage + export/import JSON (modèle : loadouts) + logique pure testable (classement par catégorie, nombre de colonnes, unicité) ;
- réutilisations : `ColonnesPerks` (mode souhait), fiche Détails, icônes Collection, agrégat d'inventaire, **moteur d'export fiche** (JPEG/PNG/PDF + filigrane), bandeau cache web ;
- tests logiques (classement, stockage, cohérence des colonnes), documentation (CHANGELOG, NOTICE, README, DEVLOG, TODO §29), cette spec + INDEX.

## 5. Critères d'acceptation (testables)

1. Le bouton « Souhaits » apparaît **à droite** de la rangée, à la même hauteur/espacement que les autres (`--hauteur-logo-titre`, `gap` de la barre) — vérification visuelle ;
2. Les entrées se classent **cinétiques → énergétiques → lourdes** (test logique du tri) ; colonnes réglables, 2 par défaut ;
3. La possession (« personnage / Coffre / jamais obtenue ») reflète l'inventaire chargé (test logique sur l'agrégat) ;
4. Export JPEG/PNG/PDF : filigrane logo + crédit Bungie présents, sections dans l'ordre, aucune arme hors catégorie (vérification manuelle sur l'export) ;
5. JSON exporté se réimporte (site ↔ appli installée) ; localStorage persiste entre sessions ;
6. Version web : bandeau cache applicable ; jamais dans l'appli un bandeau mensonger ;
7. `npx tsc -b` 0 erreur ; `npm run test:logique` N/N ; `npm run build` OK ; CI verte ;
8. Diff limité au périmètre (Article V) ;
9. **Badges** : perk présente sur un exemplaire possédé → badge perk ; un seul exemplaire avec TOUTES les perks visées → badge carte (tests logiques du rapprochement : cas 0 exemplaire, exemplaire partiel, deux demi-exemplaires, exemplaire complet).

## 6. Décisions tranchées (02/12/2026)

1. **Visuel du bouton en attendant l'asset** : ✅ **placeholder texte** (repli stylé comme les piliers sans titre illustré), remplacé par l'icône de l'utilisateur dès livraison ;
2. **Colonnes : 2 ou 3** : ✅ décidé **à l'aperçu** (valeur réglable, test des deux) ;
3. **Flux d'ajout** : ✅ **fiche Détails → « ★ Ajouter aux Souhaits »**, perks visées réglées dans l'onglet (colonnes de perks existantes) — validé ;
4. **Badge complet et pièce maîtresse** : ✅ **les perks seules suffisent** (« Ok ») ; la pièce maîtresse souhaitée reste une info affichée, elle n'entre pas dans le badge ;
5. **Bandeau cache web** : ✅ **texte étendu** pour couvrir aussi les Souhaits (builds ET souhaits « dans le cache de ce navigateur ») ;
6. **Badge complet** : ✅ s'affiche **sur l'exemplaire concerné** (§3.6.2) — la ligne de possession liste les exemplaires et porte le ★ sur le complet.

