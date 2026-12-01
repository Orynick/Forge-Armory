# SPEC — Onglet « Souhaits » de la Forge — 2026-12-02

**Statut :** BROUILLON — présentée à l'utilisateur pour validation (Article VI). **Aucun code** tant qu'elle n'est pas validée.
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
- **Visuel du bouton** : l'icône/titre illustré n'existe pas encore → **[À TRANCHER §6.1]** repli texte stylé dans l'attente de l'asset (comme le repli `<span>` des piliers sans titre illustré), ou attente de l'asset avant câblage du bouton.

### 3.2 La vue « Souhaits »

- **Même mécanique que la Collection** : grille de cartes d'armes, montée à la première ouverture puis conservée (comme les parties Armures) ;
- **Classement** : trois sections — **Armes cinétiques, Armes énergétiques, Armes lourdes** (cet ordre) ; dans chaque section, armes sur **2 colonnes par défaut, 3 à tester** (`[À TRANCHER à l'aperçu] §6.2` — le nombre de colonnes sera une valeur réglable, l'aperçu décidera) ;
- **Chaque entrée** affiche : nom de l'arme, icônes **type d'arme / élément / munitions / anti-champion** (les mêmes sources d'icônes que la Collection), **perks visées** (une par colonne de socket, comme la simulation de la Forge), **type de pièce maîtresse**, **source de loot** (depuis le Manifest, comme la fiche Détails) ;
- **Possession** : pour chaque arme, indication réutilisant l'agrégat d'inventaire existant — « sur <nom du personnage> » / « dans le Coffre » / « jamais obtenue » (détection « grisée si jamais obtenue » de la Collection réutilisée) ;
- **Actions par entrée** (boutons réutilisables existants) : « Ajouter au build » (arme non possédée → build simulé, chemin existant), ouverture de la **fiche Détails** du modèle d'arme, **retirer des Souhaits**.

### 3.3 Ajouter / gérer des souhaits

- **[PROPOSITION — À VALIDER §6.3]** : ajout depuis la **fiche Détails du modèle d'arme** (Collection) — bouton « ★ Ajouter aux Souhaits » ; les perks visées se règlent dans l'onglet Souhaits même, via les **colonnes de perks existantes** (`ColonnesPerks`) en mode « souhait » (les perks proposées = celles possibles sur le modèle, comme dans la Forge) ;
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
2. **Badge de carte — correspondance COMPLÈTE** : quand **au moins un exemplaire possédé coche TOUTES les cases souhaitées** (toutes les perks visées d'un coup sur le même exemplaire), la carte de l'arme porte un **badge supplémentaire** « ★ exemplaire complet » — c'est le graal : l'arme tant cherchée est déjà en possession ;
3. **Plusieurs exemplaires** : le badge par perk regarde l'ensemble des exemplaires (« cette perk, je l'ai quelque part ») ; le badge complet exige **un seul et même exemplaire** avec toutes les perks visées (deux demi-exemplaires ≠ un complet) ;
4. **Pièce maîtresse** : [À TRANCHER §6.5] — le badge complet exige-t-il AUSSI la pièce maîtresse souhaitée, ou les perks suffisent ? (proposition : les perks suffisent, la pièce maîtresse reste une info affichée) ;
5. Les badges se recalculent au chargement/rafraîchissement de l'inventaire (logique pure testable) ; hors connexion/inventaire non chargé : aucun badge (pas de faux « jamais obtenue », même prudence que la Collection).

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

## 6. [À TRANCHER]

1. **Visuel du bouton en attendant l'asset** : repli texte stylé (proposition de l'assistant) ou attente de ton asset avant tout câblage du bouton ?
2. **Colonnes : 2 ou 3** — décidé à l'aperçu (valeur réglable, test des deux) ;
3. **Flux d'ajout** : proposition « fiche Détails → ★ Ajouter aux Souhaits, perks réglées dans l'onglet » — validé ? Ou autre flux (presse-papiers DIM, import d'une liste, …) ?
4. **Badge complet et pièce maîtresse** : les perks visées suffisent-elles pour le badge « exemplaire complet » (proposition), ou la pièce maîtresse souhaitée doit-elle aussi cocher ?
5. Le **bandeau cache web** existant : texte étendu pour couvrir aussi les Souhaits, ou laissé tel quel (la NOTICE mentionnerait les deux) ? — sans importance fonctionnelle, à trancher en une phrase.
