# SPEC — armes : statistiques (affichage puis simulation), recherche par perks, descriptions Clarity

**Date :** 2026-11-29 (lots renumérotés le 30/11/2026)
**Statut :** **LIVRÉE le 02/12/2026** (PR #52 mergée sur `main`, tag v0.8.0 ; validation utilisateur « OK je valide » le 02/12/2026) — chantier ouvert le 30/11/2026 sur la branche `draft-stats-arme` (décision de l'utilisateur : nom de branche `draft-stats-arme`, remplaçant `draft-armes-perks-stats` ; un lot = un commit vérifié ; PR draft unique pour le chantier) ; les `[À CLARIFIER]` restants sont tranchés avant chaque lot concerné (Article VI)
**Branche réelle :** `draft-stats-arme` (un lot = un commit vérifié ; une PR par lot si l'utilisateur préfère)
**Version de l'appli à la rédaction :** 0.7.1 (`main` au commit `6e4c5c5`)
**Version visée :** à fixer à la livraison (proposition : 0.8.0 pour le lot 1, puis 0.8.x)

---

## 1. Objectif

Quatre améliorations des armes, inspirées de godroll.tv (site de fan sans API ni licence de réutilisation : **on ne reprend aucune donnée de godroll.tv**, seulement des idées). Les lots sont numérotés **dans l'ordre de réalisation** (décision de l'utilisateur du 30/11/2026) :

- **Lot 1** : **afficher les vraies statistiques** des armes possédées (Impact, Portée, Stabilité, Maniement, Rechargement…), telles que le jeu les donne. Aujourd'hui, l'appli n'affiche les stats d'aucune arme.
- **Lot 2** : dans la simulation des perks, voir l'effet des **canons, viseurs, chargeurs, perks et pièce maîtresse** sur ces statistiques (réel → simulé).
- **Lot 3** : chercher les armes qui peuvent porter **plusieurs perks précises en même temps** (ex. « Frénésie » ET une perk de l'autre colonne).
- **Lot 4** : afficher les **descriptions détaillées de Clarity** (chiffres réels des perks) à côté des textes du jeu.

> Historique : le 29/11/2026, la spec comptait trois lots (recherche par perks, stats simulées, Clarity). Le 30/11/2026, l'utilisateur a séparé les stats en deux étapes (afficher d'abord les chiffres du jeu, simple et sans calcul, puis simuler, en vérifiant le calcul contre ces chiffres) et fixé l'ordre ci-dessus.
>
> Contexte : conversation du 29/11/2026 sur godroll.tv. Le lot 2 reprend une piste déjà notée dans la TODO (« recalcul des statistiques de l'arme selon les perks simulés, non fait : le score n'utilise pas celles des armes »). Le lot 3 servira aussi le futur onglet « liste de souhaits » (TODO §29).

## 2. Comportement attendu

### Lot 1 — Afficher les vraies statistiques des armes

1. Dans la fenêtre **« Détails »** d'une arme (Mon Inventaire, Coffre, Mon Build) et dans la **fenêtre Forge** d'une arme possédée, un bloc **« Statistiques »**, dans l'ordre du jeu (Impact, Portée, Stabilité, Maniement, Rechargement…).
2. **Forme (décision du 30/11/2026) : barres ET chiffres, comme les statistiques du personnage** dans « Mon Build » (bloc « Statistiques du build ») : nom de la stat à gauche (`#b7b3a8`), valeur chiffrée à droite, barre fine dessous (barre `#7aa2f7` sur piste `#2a2e38`), sur 100. Les statistiques que le jeu affiche en chiffre seul (drapeau `displayAsNumeric` du groupe de stats de l'arme dans le Manifest : cadence de tir, taille du chargeur, temps de charge, temps de tension…) sont affichées en chiffres, sans barre.
3. **Statistiques cachées affichées (décision du 30/11/2026)** : celles que le jeu ne montre pas dans sa fiche (au minimum Aide à la visée, Zoom, Efficacité en l'air, Direction du recul) sont affichées sous un séparateur « Statistiques cachées », avec la même forme. → **MODIFIÉ le 02/12/2026** : tableau en deux parties — **gauche = les 5 lignes canon UNIQUEMENT** (impact/rayon de souffle, portée/vélocité/vitesse de coup/précision, stabilité/résistance de la garde, maniement/endurance de la garde/vitesse de charge/persistance, rechargement/vitesse de charge), **droite = toutes les autres stats**, sans titre « Statistiques cachées » (certaines SONT affichées en jeu ; la répartition est plus ou moins arbitraire). Les stats à zéro ne sont pas affichées (02/12).
4. **Source unique : les chiffres du jeu**, lus chez Bungie dans les données déjà téléchargées avec l'inventaire (composant 304, aucune requête de plus). Noms des statistiques : ceux du Manifest (français). **Aucun calcul de l'appli** dans ce lot.
5. Ces chiffres incluent tout ce qui est équipé sur l'exemplaire (canon, chargeur, perks à bonus permanent, pièce maîtresse, mod), comme dans le jeu.
6. Pas de chiffres disponibles (arme d'un build enregistré qui n'est plus dans l'inventaire, données absentes) → mention « Statistiques non disponibles pour cet exemplaire », **jamais de zéros inventés**.
7. **Aucun effet sur le score**, **rien dans les exports ni dans les builds enregistrés** (Article X : le nouveau champ est retiré comme `statsJeu` des armures).


### Lot 2 — Statistiques selon les perks simulés (après le lot 1)

1. Le bloc « Statistiques » du lot 1 montre, quand une simulation est active sur l'arme, **la valeur réelle → la valeur simulée (±écart)**, dans la fenêtre Forge et les fenêtres « Détails ». La barre suit la valeur simulée.
   **Couleurs (décision du 30/11/2026) : les MÊMES que pour l'évolution des statistiques du personnage** (écart dû aux mods simulés dans « Mon Build », et bloc de simulation des mods d'armure) : **hausse `#7fd88f`** (vert), **baisse `#e0a080`** (orangé), valeur réelle en gris `#7d7a70`, écart écrit « +N » ou « −N ». Pas de nouvelle couleur.
2. Ce qui compte : l'arme de base, le **canon/viseur**, le **chargeur/batterie**, les **perks à bonus permanent**, la **pièce maîtresse** et le **mod d'arme**. Ce qui ne compte PAS : les bonus **conditionnels** (ex. Frénésie : +100 Maniement seulement en combat). Une mention l'indique sous le bloc ; si le lot 4 est livré, le texte de Clarity précise ces bonus.
3. Au survol d'une option de perk (avant de la choisir), un petit aperçu de l'écart qu'elle apporterait (ex. « Portée +10, Stabilité −5 »).
4. **Contrôle de vérité** : pour un exemplaire possédé, l'appli compare SON calcul du roll réel aux vraies stats affichées par le lot 1. Écart → les vraies valeurs sont affichées, l'écart simulé est calculé à partir d'elles, et un repère « ≈ » le signale (le mode diagnostic détaille l'écart).
5. **Aucun effet sur le score** (les stats d'arme n'entrent dans aucun pilier) et **rien dans les exports** (Article X).

- `[À CLARIFIER: ajouter les statistiques aussi dans la fenêtre de la Collection (lecture seule, stats de base sans perks choisies, calculées par l'appli puisqu'il n'y a pas d'exemplaire) ? Ce serait une modification d'une UI validée (Article VI).]`

### Lot 3 — Recherche par perks (Forge, vue Collection)

**Logique : c'est un « ET »** (pas un XNOR). « Frénésie + perk B » = les armes qui peuvent avoir les deux. Un XNOR renverrait aussi les armes qui n'ont ni l'une ni l'autre.

1. Sous la barre de recherche de la Collection, un champ **« Perks »** avec suggestions (noms FR du Manifest, à partir de 2 lettres). Chaque perk choisie devient une **étiquette** supprimable (✕). Limite : 4 perks.
2. Une case **« Dans des colonnes différentes »**, cochée par défaut : chaque perk doit être dans une colonne différente, donc elles peuvent **sortir ensemble** sur un même exemplaire. Décochée : les perks peuvent être dans la même colonne (pour trouver « une arme qui propose A ou B dans sa colonne »).
3. Une perk et sa **version améliorée** (même nom, autre hash) comptent comme la même perk. Les colonnes cosmétiques ne sont jamais prises en compte.
4. Ce filtre s'ajoute aux filtres existants (type, élément, archétype, source, obtention…).
5. **Préparation de l'index** : au premier usage du champ, l'appli lit les perks possibles de toutes les armes **par morceaux**, avec un message de progression (même principe que le catalogue des armes). Ensuite c'est instantané (cache par Manifest).
6. Dans la fenêtre de l'arme ouverte depuis un résultat, les perks recherchées sont **surlignées**.

- `[À CLARIFIER: faut-il aussi un « SAUF » (exclure une perk : armes SANS « Tir à l'aveugle »), et un « OU » ? Proposition : ni l'un ni l'autre dans ce lot, ajout plus tard si le besoin se présente.]`
- `[À CLARIFIER: faut-il le même filtre dans la vue Inventaire (perks RÉELLEMENT tirées sur tes exemplaires, ex. « mes armes qui ont Frénésie + perk B ») ? Proposition : oui, dans ce lot, case « perks tirées » par défaut ; perks possibles pour les armes façonnées.]`
- `[À CLARIFIER: champ avec suggestions (proposé, plus simple), ou syntaxe à mots-clés comme godroll.tv (« perk:frénésie perk:<autre> ») dans la barre de recherche existante ?]`

### Lot 4 — Descriptions Clarity

1. Dans les fenêtres d'armes (Forge, Détails, Collection) et les infobulles de perks d'armes : sous le texte du jeu, un encart repliable **« Community Research — Clarity »** avec la description détaillée (en anglais), quand Clarity connaît la perk. Les marqueurs de Clarity sont rendus : flèche des versions améliorées, valeurs PvE/PvP séparées.
2. Crédit **visible** à côté de l'encart : « Données : Clarity », liens vers d2clarity.com et vers leur Discord (signalement d'erreur), comme l'exigent leurs conditions.
3. Mise à jour : l'appli lit `versions.json` de la base Clarity au démarrage et ne retélécharge la base (~2 Mo) que si elle a changé ; copie gardée en cache local ; hors ligne : la dernière copie sert.
4. **Pas d'usage dans le score** pour ce lot : affichage seulement.

- `[À CLARIFIER: les conditions de Clarity imposent un PARTENARIAT (gratuit pour un projet amateur) au-delà de 150 utilisateurs potentiels. Le site public forge-armory.orynick.fr dépasse ce cadre. Proposition : tu les contactes sur leur Discord avant la mise en ligne du lot 4 ; en attendant, le lot 4 n'est activé que dans l'appli installée (usage entre amis).]` → **TRANCHÉ le 30/11/2026 (décision utilisateur) : le lot 4 est livré dans l'appli web dès le premier jet, en créditant correctement** (crédit « Clarity » visible + liens d2clarity.com et Discord + contenu non modifié). Règle vérifiée le 30/11 sur https://d2clarity.com/partnerships : sans partenariat, usage libre tant que ≤ 150 utilisateurs potentiels ; au-delà, contacter leur Discord (partenariat gratuit, hobbyiste).
- `[À CLARIFIER: Clarity n'existe qu'en anglais, et leurs conditions interdisent de modifier le contenu sans le signaler. On affiche donc le texte anglais tel quel (proposé). Une traduction FR automatique serait une modification à négocier avec eux.]` → **TRANCHÉ le 30/11/2026 : texte anglais affiché tel quel** (seule langue de `descriptions/clarity.json`) ; une traduction FR reste à négocier avec Clarity, hors lot.
- `[À CLARIFIER: plus tard (hors de ce lot), utiliser les chiffres de Clarity (ex. Rampage 10 %/21 %/33,1 %) pour le moteur de multiplicateurs de dégâts ? Les textes anglais pourraient aussi enrichir le Pilier 2 (les verbes ont déjà des mots-clés anglais), mais avec un risque de faux positifs déjà vécu.]`

## 3. Périmètre

### 3.1 Dans le périmètre

**Lot 1**
- `src/lib/bungie/inventaire.ts` : garder les vraies stats (composant 304, déjà téléchargé) aussi pour les ARMES, dans un champ dédié ;
- `src/types/build.ts` : ce champ dédié, documenté comme `statsJeu` ;
- `src/lib/loadouts/pieceExportable.ts` : retrait de ce champ des exports et des builds enregistrés (Article X) ;
- `src/components/StatsArme.tsx` (NOUVEAU) ; `src/components/FenetreDetailsPiece.tsx` (branche armes, insertion du bloc) ;
- `tests/logique/inventaire-stats-jeu.test.ts` (complété : armes) + `export-perks-selectionnes.test.ts` ou équivalent (champ absent des exports).

**Lot 2**
- `src/lib/forge/statsArme.ts` (NOUVEAU, logique pure) : somme des `investmentStats` (arme + plugs insérés, sans les bonus conditionnels) puis conversion en valeur affichée par l'interpolation du groupe de stats de l'arme (`DestinyStatGroupDefinition.scaledStats`), méthode éprouvée par DIM ; contrôle contre les vraies stats ;
- `src/types/manifest.ts` : champs manquants (`isConditionallyActive`, `stats.statGroupHash`, types du groupe de stats) ;
- `src/components/StatsArme.tsx` (affichage réel → simulé) ; `src/components/ColonnesPerks.tsx` (aperçu au survol) ;
- `tests/logique/stats-arme.test.ts` (NOUVEAU, cas chiffrés sur fixtures, comparés aux vraies stats).

**Lot 3**
- `src/lib/manifest/indexPerksArmes.ts` (NOUVEAU, logique pure) : index « arme → perks possibles par colonne », construit par morceaux à partir de `obtenirOptionsToutesColonnes` (MÊME fonction que la popup Détails, sans la modifier), cache par Manifest ; recherche ET avec ou sans colonnes différentes ;
- `src/lib/manifest/catalogueArmes.ts` : champ `perks` dans `FiltresArmes` et son application dans `filtrerArmes` ;
- `src/components/CollectionArmes.tsx` : champ « Perks », étiquettes, case, progression, surlignage ;
- `src/components/InventaireArmes.tsx` : seulement si la question correspondante est tranchée « oui » ;
- `tests/logique/index-perks-armes.test.ts` (NOUVEAU) + `catalogue-armes.test.ts` (complété).

**Lot 4**
- `src/lib/clarity/` (NOUVEAU) : téléchargement + contrôle de version + cache + lecture d'une description par hash de perk ;
- `src/components/DescriptionClarity.tsx` (NOUVEAU) ; `src/components/RenduTextePerk.tsx` et les fenêtres d'armes (insertion de l'encart) ;
- `vite.config.ts` et `electron/main.cjs` : ajout de `https://raw.githubusercontent.com` à `connect-src` (changement de sécurité, test de câblage CSP à compléter) ;
- `NOTICE.md` (crédits) ; `knowledge-base/23_RESSOURCES_EXTERNES.md` (fiche Clarity : conditions, fiabilité) ;
- `tests/logique/clarity.test.ts` (NOUVEAU).

**Documentation (chaque lot)** : DEVLOG, CHANGELOG, TODO (retrait de la piste « recalcul des statistiques de l'arme » au lot 2), cette spec, INDEX des specs, `A-TESTER-<version>.pdf`.

### 3.2 Hors périmètre

- Les règles d'ordre et d'étiquette des colonnes (`colonnesArme.ts`) et la fonction `obtenirOptionsToutesColonnes` : réutilisées, **jamais modifiées** ;
- le moteur de scoring et les cinq piliers (aucun lot ne change un score) ;
- toute écriture chez Bungie (Article II : rien de nouveau) ;
- toute donnée de godroll.tv ; les recommandations de « godrolls » (sujet de l'onglet liste de souhaits, TODO §29) ;
- les armures.

## 4. Règles métier et contraintes

- **Bungie** : lecture seule. Le composant 304 est déjà demandé : aucune requête réseau de plus pour les lots 1 et 2.
- **Ne pas généraliser d'un seul cas** (Article VI) : le calcul des stats du lot 2 est vérifié sur **plusieurs armes réelles** de types différents (au moins : fusil automatique, canon à main, fusil à fusion, arc, épée, une arme façonnée, une arme à paliers) avant d'être annoncé fiable.
- **Points de vigilance connus** : les perks améliorées et les paliers d'arme (« gear tier ») peuvent ajouter des stats ; la pièce maîtresse n'est pas lue aujourd'hui (TODO Forge, point 4) ; certaines stats ne s'interpolent pas (cadence, chargeur). Le contrôle de vérité (lot 2, point 4) sert à repérer ces cas.
- **Clarity** : crédit visible, liens, contenu non modifié, copie tenue à jour ; partenariat à demander au-delà de 150 utilisateurs potentiels (voir §2, lot 4).
- **Persistance** : aucune nouvelle donnée enregistrée dans les builds ; le cache Clarity et l'index des perks vivent hors des loadouts.

## 5. Critères d'acceptation

**Lot 1**
1. Sur 5 armes possédées de types différents, chaque valeur affichée est identique à celle du jeu, statistiques cachées comprises ; présentation identique à celle des statistiques du personnage (barres + chiffres) ;
2. une arme sans données affiche « Statistiques non disponibles », sans zéros ;
3. le score, les builds enregistrés et les exports sont identiques avant et après le lot (tests de non-régression).

**Lot 2**
4. Sur 5 armes possédées de types différents, les stats calculées du roll réel égalent les stats du jeu (ou l'écart est signalé « ≈ » et expliqué) ;
5. changer de canon dans la simulation change les barres concernées, et seulement elles ; hausses et baisses dans les couleurs des statistiques du personnage ;
6. un bonus conditionnel (Frénésie) ne modifie aucune barre ;
7. le score et les exports sont identiques avec ou sans simulation des stats (tests de non-régression).

**Lot 3**
8. « Frénésie » + une perk de l'autre colonne (choisie par l'utilisateur), colonnes différentes : seules les armes qui peuvent porter les deux sur un même exemplaire sortent (contrôlé sur 3 armes connues de l'utilisateur) ;
9. la même recherche, case décochée, renvoie en plus les armes où les deux perks sont dans la même colonne ;
10. une perk améliorée ne crée pas de doublon dans les suggestions et est trouvée par son nom ;
11. l'onglet reste réactif pendant la préparation de l'index (progression visible) ;
12. tests logiques verts.

**Lot 4**
13. Une perk connue de Clarity affiche l'encart ; une perk inconnue n'affiche rien (pas d'encart vide) ;
14. crédit et liens visibles ; hors ligne, la dernière copie s'affiche ;
15. une nouvelle version de Clarity est détectée au démarrage suivant.

## 6. Vérifications requises (remplies à la livraison de chaque lot)

- [ ] `npx tsc -b` : 0 erreur
- [ ] `npm run test:logique` : N/N (exception connue de l'Article III)
- [ ] `npm run build` : OK
- [ ] CI GitHub Actions verte sur la PR
- [ ] Diff vs `main` limité au périmètre 3.1 du lot (Article V)
- [ ] Validation utilisateur : X/X (DEVLOG)
- [ ] Entrée DEVLOG rédigée

## 7. Risques et points d'attention

- **Lot 2, exactitude** : l'interpolation est la partie délicate ; le contrôle contre les vraies stats du lot 1 est le garde-fou. Sans exemplaire possédé (Collection), aucun contrôle n'est possible.
- **Lot 3, performances** : ~2 200 armes à indexer ; sur téléphone, risque de lenteur (cf. « indexation qui tourne dans le vide », DEVLOG du 14/11). Index construit par morceaux, seulement à la demande.
- **Lot 4, dépendance externe** : si Clarity change son format ou ses conditions, l'encart disparaît sans casser le reste (lecture tolérante). ~~Le lot 4 attend la réponse de Clarity pour la version Web.~~ → tranché le 30/11/2026 : livré dans le web dès le premier jet avec crédit conforme (voir §8) ; partenariat à demander au-delà de 150 utilisateurs potentiels.
- **Ordre de réalisation (décision du 30/11/2026)** : lots 1 → 2 → 3 → 4.

## 8. Décisions de l'utilisateur (consignées)

| Date | Décision |
|---|---|
| 29/11/2026 | Pas de donnée reprise de godroll.tv ; Clarity retenue comme source de descriptions |
| 30/11/2026 | Lot « stats » séparé en deux : afficher d'abord les vraies stats, puis simuler |
| 30/11/2026 | Lots renumérotés dans l'ordre de réalisation : 1 affichage des stats, 2 simulation, 3 recherche par perks, 4 Clarity |
| 30/11/2026 | Lot 1 : statistiques cachées affichées |
| 30/11/2026 | Lot 1 : barres ET chiffres, comme les statistiques du personnage |
| 30/11/2026 | Lot 2 : l'évolution des stats reprend les couleurs de l'évolution des statistiques du personnage |
| 30/11/2026 | Lot 4 : livré dans l'appli web dès le premier jet, crédit Clarity conforme (crédit + liens + source externe, contenu non modifié) ; partenariat gratuit à demander sur leur Discord au-delà de 150 utilisateurs potentiels (règle vérifiée sur d2clarity.com/partnerships) |
| 30/11/2026 | Lot 4 : texte Clarity affiché en anglais tel quel (base en anglais uniquement) ; traduction FR à négocier avec Clarity, hors lot |
| 02/12/2026 | Lot 1 : les stats à zéro ne sont pas affichées ; le bloc est un tableau en deux parties — gauche = les 5 lignes canon UNIQUEMENT (variantes par type d'arme), droite = toutes les autres stats — SANS titre « Statistiques cachées » (certaines sont affichées en jeu ; répartition arbitraire) |
| 02/12/2026 | Règle métier : les statistiques d'une ARME ne se modifient QUE par les perks, les mods et la pièce maîtresse (leurs `investmentStats`) — JAMAIS par des « + » / « − » directs (contrairement aux mods d'armure sur les six stats d'armure). Le bloc stats est en lecture seule (testé : aucun `<input>`/`<button>`) |
