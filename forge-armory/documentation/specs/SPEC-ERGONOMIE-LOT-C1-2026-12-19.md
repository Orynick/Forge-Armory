# SPEC — ergonomie-lot-c1

**Date :** 2026-12-19
**Statut :** **validée** par Ory le 19/12/2026 (« Je valide »), après Clarify et Checklist du même jour — spec détaillée de la partie **C1** du lot C. Elle suit la spec de cadrage `SPEC-ERGONOMIE-LOT-C-2026-12-19.md` (règles communes §4, critères communs §5), qui reste le cadre : ce document ne les répète pas, il les applique. Méthode en service depuis le 19/12/2026 (README de la méthode §2, variante « chantier en sous-lots ») : Clarify (§7) et Checklist (§8) **avant** la validation ; Tasks et Analyze avant le code de chaque sous-lot ; Converge sur chaque PR.
**Branches :** branche d'intégration `draft-ergonomie`, remise à jour sur `main` (C1-0) ; une branche et une PR par sous-lot vers `draft-ergonomie` (`draft-ergo-c1-<n>-<slug>`) ; recette sur la préversion ; PR de livraison puis PR finale vers `main`.
**Version de l'appli à la rédaction :** 0.10.0 (`main` = `d1d2695`, 19/12/2026).
**Version visée :** **0.11.0** (`0.11.0-provisoire` pendant la recette) — décision d'Ory du 19/12/2026 (cadrage, Clarify tour 1, réponse 1).
**Codeur :** Vibe. **Relecture et Converge :** Claude. **Recette :** Ory, sur la préversion.
**Références :** cadrage du lot C (§2 C-C et C-E, §3) ; `INVENTAIRE-INFOBULLES-LOT-C1.md` (128 infobulles, décisions d'Ory du 19/12) ; aperçu validé `apercus/infobulles-groupes-1-et-2.png` (« option 1 », vaut maquette de l'infobulle) ; fiche `documentation/bugs/BUG-BLOCAGE-CHARGEMENT-2026-12-19.md` (diagnostic, décision d'Ory du 19/12).

---

## 1. Objectif

**Lire l'effet d'un perk, d'un mod, d'un aspect ou d'un fragment partout de la même façon, à la souris, au clavier et au doigt — avec les chiffres de Clarity au même endroit — et ouvrir l'appli sans la longue page figée du démarrage.**

> Contexte : constats ⑦ (infobulles du navigateur : rien au clavier, rien au doigt) et planche 16 de l'audit (Clarity relégué en bas de la fenêtre Détails) ; reliquats de la recette du lot B (FA-RES-01, poignée « LOAD-OUTS ») ; bug du blocage au chargement (≈ 12,8 s de page figée sur les 20 premières secondes, connecté, mesuré le 19/12).

## 2. Comportement attendu (verrouillé à la validation)

### 2.1 L'infobulle de perk (nouveau composant, maquette validée le 19/12)

**Ce qu'elle montre** (ordre fixe, sections vides omises) :

1. **Titre** : nom du perk en gras ; à droite, une **mention** courte en cyan si le contexte en donne une (ex. « ✔ obtenue sur un de vos exemplaires », « 🎮 Équipé en jeu en ce moment », « particularité d'origine »).
2. **« Bungie »** (petite étiquette en capitales) puis la description du jeu, telle quelle.
3. **« Version améliorée »** (seulement si le perk a une version améliorée connue de l'appli) : **seulement ce qui change** — les phrases de la description améliorée qui ne figurent pas dans la description de base. Si aucune phrase ne change : « Même texte que la version de base dans le jeu ; les chiffres sont dans Clarity ci-dessous. » (si Clarity connaît le perk), sinon « Même texte que la version de base dans le jeu. ». Si la version améliorée est « probable » (`incertain`), la ligne « (probable : les données du jeu ne la nomment pas « améliorée », elle est reconnue par sa position) » suit l'étiquette, texte actuel inchangé.
4. **« Clarity · recherche communautaire, en anglais »** (seulement si la base Clarity connaît le hash du perk) : les lignes Clarity comme aujourd'hui (marques PvE / PvP, liens), puis, si Clarity connaît aussi la version améliorée, « Version améliorée — Clarity » et ses lignes. Puis la ligne de crédit, texte actuel : « Données : Clarity (recherche communautaire, texte anglais affiché tel quel, version N) — signaler une erreur sur leur Discord », avec les deux liens actuels. **Règle unique** : Clarity apparaît dès que la base connaît le hash, quel que soit l'endroit (perks d'armes, mais aussi exotiques, aspects… s'ils y figurent) ; jamais d'encart vide.
5. **Aperçu de stats** (seulement là où il existe aujourd'hui : puces sélectionnables de la fenêtre Détails d'une arme) : le texte actuel de `onApercu` (« Si choisi : Portée +10, Stabilité −5 »), inchangé.

**Comment elle s'ouvre et se ferme :**

| Geste | Effet |
|---|---|
| Survol à la souris | s'ouvre après **300 ms** (pas de clignotement en traversant une rangée) ; reste ouverte tant que la souris est sur le perk **ou sur la bulle** (on peut y cliquer les liens Clarity) ; se ferme **150 ms** après les avoir quittés |
| Focus clavier (Tab) | s'ouvre aussitôt ; se ferme quand le focus quitte l'élément |
| Écran tactile | un petit **« i » de 24 × 24 px** dans le coin bas-droit du perk ; le toucher ouvre ou ferme la bulle ; toucher ailleurs la ferme |
| Échap | ferme la bulle **seulement** (la fenêtre qui la contient, Détails par exemple, reste ouverte ; un second Échap la ferme comme aujourd'hui). Échap des fenêtres est géré par `useDialogueClavier` (pile de fenêtres, A8) : la bulle intercepte la touche **avant** lui (écouteur en phase de capture, propagation arrêtée) seulement quand elle est ouverte |
| Clic sur le perk | **garde son rôle actuel** (simuler, choisir, rien) ; la bulle n'en a aucun |

- **Une seule bulle ouverte à la fois** dans toute l'appli : en ouvrir une ferme la précédente.
- **Position** : sous le perk, alignée sur son bord gauche ; au-dessus s'il manque la place en bas ; jamais hors de l'écran (marge de 8 px) ; largeur `min(360px, 100vw − 16px)`. Elle passe **au-dessus des fenêtres** (Détails, confirmation) et n'est jamais coupée par une zone qui défile (rendu hors du flux, dans `document.body`).
- **Aspect (charte)** : encart à équerres (`fa-encart`), fond `#0d121b`, ombre portée ; texte 0,8 rem (≥ 12 px), étiquettes 0,75 rem en capitales `var(--fa-texte-2)`, séparateur fin avant le bloc Clarity — comme l'aperçu validé.
- **Accessibilité** : la bulle a `role="tooltip"` et un `id` ; le déclencheur porte `aria-describedby` vers elle quand elle est ouverte. Un perk qui n'est pas un bouton (icône, puce simple) reçoit `tabIndex={0}` pour être atteint au Tab ; son nom reste lu par les lecteurs d'écran (textes masqués actuels conservés).
- **Plus d'infobulle du navigateur** (`title`) sur un élément qui a la bulle (pas de double bulle). **Exception — élément désactivé** (perk d'artefact bloqué, mod qui ne tient pas dans l'énergie) : il **garde son `title` actuel** (raison + effet) et n'a pas de bulle — décision d'Ory du 19/12, groupe 2 « inchangé ». Une puce simplement **fixe** (non modifiable, sans raison de blocage : archétype, amélioration d'armure, perk exotique dans la fenêtre Détails d'une armure) n'est pas « désactivée » au sens de cette exception : elle a la bulle — décision d'Ory du 20/12/2026 (relecture de la PR #124).

> Décision d'Ory du 19/12/2026 (Clarify n° 3) : le « i » n'apparaît que sur les écrans tactiles (`@media (hover: none)`) ; à la souris, le survol suffit.
> Décision d'Ory du 19/12/2026 (relecture de la PR #121) : la bulle reste « attrapable » à la souris — on peut passer la souris dessus sans qu'elle disparaisse et y cliquer les liens Clarity (accessibilité d'abord). Contrepartie acceptée : ouverte, elle peut recouvrir les perks situés dessous ; pour les atteindre, on sort la souris de la bulle (elle se ferme 150 ms après), par exemple par le côté.
> Choix de Claude : « seulement ce qui change » est calculé phrase par phrase (comparaison exacte des phrases, sans interprétation) — c'est le seul calcul fiable sans inventer de texte.

> **Décision d'Ory du 22/12/2026 (C1-8, performance)** : l'infobulle de perk est **une bulle unique pour toute l'appli**. Les perks ne portent que des attributs et des gestionnaires légers, sans mécanique propre ; le bouton « i » n'existe dans la page que sur écran tactile. Raison : mesure du 22/12 (fiche §1.8), 4 872 infobulles montées dans la page, dont 4 821 dans Mon Inventaire, et un premier affichage de 3 à 5 s au lieu de 2 s. Pour l'utilisateur, aucun changement : règles, contenu, position et apparence identiques.

### 2.2 Où l'infobulle remplace l'infobulle du navigateur (groupe 1 de l'inventaire, 12 endroits)

| # | Endroit | Élément déclencheur | Mention / particularités |
|---|---|---|---|
| 1 | **Fenêtre Détails d'une arme** (ouverte depuis Mon Build, Mon Inventaire, Forge › Inventaire) — `ColonnesPerks` | chaque puce de perk (bouton si sélectionnable, sinon puce focusable) | versions de base + améliorée réunies, Clarity, aperçu de stats ; « ✓ roll réel » et états inchangés |
| 2 | **Fenêtre de la Collection** (`CollectionArmes`) — `ColonnesPerks` | chaque puce | idem, sans aperçu |
| 3 | **Souhaits** — icônes des perks visés | chaque icône (focusable) | mention « ✔ obtenue sur un de vos exemplaires » si trouvée ; Clarity du hash visé |
| 4 | **Mon Build** — icônes de perks d'une arme et de mods d'une armure | chaque icône (focusable) | aujourd'hui sans aucune infobulle propre |
| 5 | **Mon Build** — particularité d'origine | l'icône | mention « particularité d'origine » |
| 6 | **Mon Build** — résumé de la pièce (nom, source, stats, bonus d'ensemble, perks d'exotique) | **la vignette de la pièce** (au lieu de toute la ligne) | titre = nom de la pièce ; contenu = le texte actuel de `texteSurvol`, retours à la ligne gardés ; pas de bloc Clarity |
| 7 | **Mon Inventaire / Coffre** (`SelecteurInventaire`) — icônes de perks, origine, résumé | comme 4, 5, 6 | même rendu que Mon Build |
| 8 | **Fenêtre Détails d'une armure** — mods et emplacements (`FenetreDetailsPiece`, puces `data-plug`) | chaque puce : modifiable, ou **fixe** (archétype, amélioration d'armure, perk exotique — décision d'Ory du 20/12/2026) | — |
| 9 | **Simulation des mods d'armure** — autres mods et **mods cumulables** (`SimulationModsArmure`, puces `data-plug` et `data-cumulable`) | chaque puce non bloquée | — |
| 10 | **Artefact** — emplacements remplis | chaque emplacement | — ; emplacement vide : `title` actuel gardé (« Emplacement vide — accepte les perks jusqu'au Tier N ») |
| 11 | **Artefact** — perks de la grille | chaque perk non bloqué | perk bloqué : `title` actuel gardé (exception §2.1) |
| 12 | **Doctrine** — aspects, fragments, options (`GrilleDoctrine`) | chaque carte d'option | mention « 🎮 Équipé en jeu en ce moment » si équipé en jeu |

> Précision d'Ory du 19/12/2026 (question du codeur, Analyze C1-2 constat 1) — **endroit 6** : le `texteSurvol` actuel commence par le nom de la pièce. Le **titre** de la bulle reprend la **première ligne** du texte actuel (nom de la pièce, suffixe « — Anti-Champion » compris), puis le **reste** du texte est rendu inchangé, retours à la ligne gardés (`white-space: pre-line`). Aucun doublon du nom ; le texte total de la bulle (titre + retour + reste) est strictement identique à l'ancien `title`.

**Restent en infobulle du navigateur** (décisions d'Ory du 19/12, ou écart justifié) :
- groupe 2 (raison d'un bouton grisé), groupes 4 à 6 (marques « simulé », icônes du jeu, compléments de boutons) : **inchangés** ;
- `SimulationModsArmure` puces de **statistique**, « Équilibré » et « − sur » : leur `title` ne donne que le nom du mod, l'effet est déjà écrit (« Mod choisi : … (+10 Arme, 3 énergie) ») → **inchangées**. *Écart à l'inventaire, qui les rangeait au groupe 1 : rien n'y est caché.*
- écrans refaits en C2 (Recherche dans le Manifest, filtres de Mon Inventaire, Forge › Collection, optimiseurs) : hors C1.

**Légende des versions améliorées** (`ColonnesPerks`, ligne `data-legende-amelioration`) — nouveau texte : « ▲ = ce perk existe aussi en version améliorée (N). Survolez un perk (au doigt : touchez son « i ») pour lire ses deux versions. »

### 2.3 Fenêtres d'arme : la section Clarity du bas disparaît

- La section « Community Research — Clarity » (`SectionClarity`) **disparaît** de la fenêtre Détails et de la fenêtre de la Collection : les chiffres Clarity sont dans l'infobulle de chaque perk. La fenêtre redevient courte.
- À sa place, **une ligne de crédit** en bas de la fenêtre, affichée seulement si Clarity connaît au moins un perk de l'arme (même condition qu'aujourd'hui) : « Les textes « Clarity » des infobulles viennent de la recherche communautaire Clarity, en anglais, affichés tels quels — » puis les deux liens actuels « Clarity » (site) et « signaler une erreur sur leur Discord ». Elle garde le crédit visible exigé par Clarity et met ses liens à portée du clavier.
- `DescriptionClarity` (l'encart repliable) n'a plus d'usage : son rendu des lignes (PvE / PvP, liens) est **réutilisé** par l'infobulle ; ce qui n'a plus d'appel est supprimé (Article VIII).

> Choix de Claude : la ligne de crédit remplace la section (et non rien du tout), pour respecter le crédit visible de Clarity et l'accès clavier à ses liens.

### 2.4 Souhaits : « Retirer des Souhaits »

- Le bouton « ✕ » en haut à droite de la carte devient un **bouton de la charte** (`BoutonEquerre`, taille compacte) **« Retirer »**, placé sur la ligne du bas de la carte, à droite de « ▸ Régler les perks visées » ; nom lu par les lecteurs d'écran : « Retirer {nom de l'arme} des Souhaits ».
- **Confirmation** avant le retrait (règle d'Ory du 15/12/2026 : « confirmation avant toute suppression ») avec la confirmation maison (`useConfirmation`) : titre « Retirer « {nom} » des Souhaits », message « Retirer « {nom} » de votre liste de Souhaits ? Ses perks visées seront perdues. », bouton « Retirer », variante standard. *Décision d'Ory du 19/12/2026 (Clarify n° 2) : avec confirmation.*
- **Déjà fait au lot A (A5, validé dans A-TESTER 0.9.0)** : numérotation « Colonne 1… » identique à Détails et listes de perks visées qui ne débordent plus. *La spec de cadrage les citait encore ; rien à refaire.*

### 2.5 Avertissements cachés (groupe 3) — ce qui reste caché devient visible

*Correction de l'inventaire de Claude :* les deux avertissements sont **déjà visibles en grande partie** depuis octobre (liste des noms d'objets introuvables ; « ⚠️ simulation ignorée (énergie dépassée de N) »). Seuls des compléments restent dans l'infobulle. Décision d'Ory du 19/12 (« texte visible ») appliquée à ce qui reste :

- **Carte de load-out** (`PanneauLoadouts`, ≈ l. 812) : la liste visible donne aussi l'emplacement : « {nom} ({emplacement}) », séparés par des virgules (ex. « Rétroneuf (Arme cinétique), Casque de l'aube (Casque) ») ; le `title` du bloc est retiré.
- **Mon Build, armure** (`ResumeBuild`, ≈ l. 436) : texte visible « ⚠️ simulation ignorée : elle dépasse l'énergie de la pièce de N (irréalisable en jeu, le score l'ignore) » ; le `title` est retiré.

### 2.6 Mon Build : la valeur réelle d'une stat ajustée, écrite à côté

- Ligne de stat de Mon Build ajustée par les boutons −/+ (`ResumeBuild`, ≈ l. 876–883) : après « valeur (+delta) », ajouter **« · réel {totaux[cle]} »** en petit texte `var(--fa-texte-2)` (ex. « 40 (+10) · réel 30 »). Seulement quand la stat est ajustée. Le `title` de la barre reste (groupe 4, inchangé).

### 2.7 FA-RES-01 : nouveau texte

- `src/lib/codesDefaut.ts`, entrée FA-RES-01 : `message` = « Impossible de joindre Bungie. Vérifiez votre connexion Internet ; si elle fonctionne, les serveurs de Bungie ont peut-être un souci. » (décision d'Ory du 19/12). `rienNaBouge` (« Vos builds enregistrés restent disponibles. ») et `action` (« Réessayer ») inchangés. La reconnaissance d'une erreur réseau (`EST_RESEAU`, navigateur hors ligne) ne change pas.

### 2.8 Poignée « LOAD-OUTS »

- Quand le panneau Résultat est en colonne à droite (fenêtre ≥ 1 000 px) et que la poignée verticale du tiroir est affichée, la poignée **ne recouvre plus** le panneau : la grille de la page garde à droite une marge égale à la largeur réelle de la poignée + 4 px. Sous 1 000 px (barre du score en bas) : rien ne change. Tiroir ouvert : rien ne change (fond assombri, B9.4).

### 2.8 bis Bug : le premier clic perdu dans la Doctrine (décision d'Ory du 20/12/2026)
- Trouvé par Vibe pendant C1-3b, présent avant le lot C : quand le bloc Doctrine n'est pas encore « actif », le premier clic sur un aspect, un fragment ou une option est perdu. Corrigé dans C1-4, en Bug fix (fiche `documentation/bugs/BUG-PREMIER-CLIC-DOCTRINE-2026-12-20.md`) : un seul clic suffit, que le bloc soit actif ou non ; rendu inchangé.

### 2.8 ter Charte : les équerres prennent la forme du trait (décision d'Ory du 21/12/2026)
- Toutes les équerres (boutons, pastilles, cartes, fenêtres y compris dorées, bulle de perk) prennent la forme et la couleur du trait horizontal : 1 px, couleur du trait de la même règle (`/ .55`) pleine à l'angle sur le premier tiers du bras, puis atténuée jusqu'à transparent au bout du bras, comme le trait ; les équerres de couleur (cyan, doré, pastilles, désactivé) gardent leur teinte. Le bras vertical ne recouvre plus le bras horizontal : l'angle n'a plus de petit carré plus clair. Aperçu validé : `apercus/equerres-actuel-vs-trait.png`. Feuille de style seulement (`charte.css`, `index.css`).

### 2.9 Bug : le blocage au chargement — l'anglais à la demande (piste A)

Diagnostic (fiche de bug, 19/12) : à chaque chargement, l'appli rouvre en mémoire **les deux** bases des données du jeu (FR 347 Mo, EN 343 Mo) et prépare leurs index ; l'ouverture est d'un seul bloc et fige la page. L'anglais ne sert qu'à la **recherche bilingue** de « Recherche dans le Manifest » (`rechercherBilingue`). Décision d'Ory du 19/12 : **dans C1, l'anglais à la demande** ; l'allègement des données (piste B) est **mesuré** pendant C1, sans changer l'appli ; le travail en arrière-plan (piste C) est un chantier « performance » après le lot C.

**Sur PC** (sur téléphone, rien ne change : l'anglais n'y est jamais chargé) :

- **Au démarrage** : seul le **français** est chargé (comme sur téléphone) : français à jour → chargé depuis le cache ; français périmé → retéléchargé automatiquement. L'anglais n'est **ni ouvert ni retéléchargé** au démarrage, quel que soit son état.
- **À la première recherche** (texte d'au moins 2 caractères dans « Recherche dans le Manifest ») et seulement si l'anglais est **en cache** (à jour ou périmé) : les résultats en français s'affichent tout de suite ; la ligne au-dessus du champ dit « Préparation de l'anglais… la recherche en anglais s'ajoutera dans quelques secondes. » ; l'anglais est retéléchargé s'il est périmé, puis ouvert et indexé ; la recherche est **relancée** et la ligne devient le texte actuel « Recherche bilingue active — tapez en français ou en anglais, l'affichage reste en français. ». Une seule préparation par session, même si plusieurs recherches arrivent pendant ce temps.
- **Anglais absent du cache** : comportement actuel — ligne « Données du jeu en anglais non chargées — recherche en français uniquement pour l'instant. », rien n'est téléchargé « en douce » ; si rien n'est encore chargé, le bouton « Charger les données du jeu (FR + EN) » télécharge français + anglais ; si le français est déjà chargé, le bouton **« Ajouter l'anglais à la recherche (environ 100 Mo) »** n'ajoute que l'anglais. Ce bouton n'apparaît que si l'anglais n'a jamais été téléchargé ou après un échec de sa préparation ; quand l'anglais est en cache, il est caché (la première recherche s'en charge) — décision d'Ory du 21/12/2026 (relecture de la PR #127).
- **Échec** de la préparation de l'anglais (réseau, annulation) : la recherche reste en français, la ligne redevient « Données du jeu en anglais non chargées — recherche en français uniquement pour l'instant. », aucun code FA- ; la préparation sera retentée à la recherche suivante.
- Le relevé `DUREES_DERNIER_CHARGEMENT` garde ses étapes ; « ouverture (EN) » et « indexation (EN) » sont relevées au moment de la préparation de l'anglais.
- Le pastillage « ✅ FR + EN chargés » / « ✅ FR chargé » (mode diagnostic) reste juste à tout moment.

**Mesure de la piste B (par Claude, sans changer l'appli)** : taille par table des données françaises et liste des tables lues par l'appli (`grep` du code) → gain attendu chiffré, consigné dans la fiche de bug, décision d'Ory pour après le lot C.

### 2.9 bis Bug du chargement, suite : index de recherche réduit et bilingue au démarrage (décisions d'Ory des 21 et 22/12/2026)
- Mesures du 21/12 (fiche §1.5) : la réouverture des bases est courte ; le blocage vient de la relecture des index de recherche, qui contenaient une copie normalisée de la fiche JSON complète de chaque objet (420 millions de caractères pour FR + EN). C1-5 seul n'a fait gagner qu'environ 3 s.
- **Index réduit aux textes** : le pré-filtre de la recherche ne garde que les textes de chaque définition (toutes les chaînes, sauf les chemins d'icônes `/common…` et les adresses `http…`), soit environ 17 fois moins. Les résultats sont identiques, sauf le bruit dû aux noms de champs et aux chemins (« perk », « icon »). Nouvelle version du cache `search_v4_…` ; l'ancien `search_v3_…` est effacé.
- **Bilingue au démarrage** sur PC (comme en 0.10.0) : français et anglais prêts dès le chargement. Le bouton « Ajouter l'anglais à la recherche (environ 100 Mo) » (anglais jamais téléchargé) et la préparation à la première recherche (seulement après un échec au démarrage) restent comme filets. Téléphone inchangé. Si le français est à jour et l'anglais absent, le français est ouvert depuis le cache puis l'anglais est téléchargé automatiquement (clarification d'Ory du 22/12/2026) ; si le français est périmé et l'anglais absent, français seul et bouton.

> Les règles de démarrage du §2.9 décrivaient C1-5 ; le présent §2.9 bis les supersède pour C1-7, tout en conservant les textes et les filets manuels compatibles.

### 2.9 ter Défauts vus en recette (22/12/2026, sous-lot C1-9)
- **Statistiques d'arme** : « Rayon du souffle » (nom réel du jeu) est rangé en tête de la partie gauche, comme « Impact » ; la variante « rayon de souffle » de la règle du 02/12/2026 ne correspondait pas au nom du Manifest.
- **Fenêtres au-dessus des blocs** : les fenêtres plein écran (Détails, fenêtres d'objet, `Modale`…) sont rendues dans la page entière, et non plus dans le corps du bloc qui les ouvre ; les titres des blocs ne passent plus par-dessus. Défaut présent depuis le lot B, corrigé sans toucher à la mise en page des blocs.

### 2.9 quater Bouton « Ajouter aux Souhaits » au style de la charte (décision d'Ory du 22/12/2026, sous-lot C1-10)
- Dans la fenêtre Détails d'une arme, « Ajouter aux Souhaits » et « Ajouter ce roll aux Souhaits » deviennent des boutons d'action de la charte (logo Souhaits, viseur étoilé option D agrandi ×1,40, lettrage gravé), comme « Forge : choisir les perks de cette arme » et « Appliquer en jeu ». L'étoile « ★ » disparaît des libellés ; le texte vert « Déjà dans les Souhaits (ce roll) » reste un texte.

### 2.9 quinquies Ajustement de stat annulable (défaut vu en recette, 22/12/2026, sous-lot C1-11)
- Dans Mon Build, un ajustement manuel (−/+) peut toujours être retiré, même quand le total réel de la stat est hors des bornes 0 à 200 (ex. Santé réelle −10 après un mod « +Super / −Santé ») : « − » reste actif tant qu'un ajustement positif existe, « + » tant qu'un ajustement négatif existe.

### 2.9 sexies Souhaits : le roll ajouté est reconnu (défaut vu en recette, 22/12/2026, sous-lot C1-12)
- Dans la fenêtre Détails d'une arme possédée, le roll enregistré par « Ajouter aux Souhaits » et le roll comparé pour afficher « Déjà dans les Souhaits (ce roll) » sont calculés de la même façon (perks équipées des colonnes utiles, version améliorée comprise) : juste après l'ajout, et à chaque réouverture, la fenêtre affiche « Déjà dans les Souhaits (ce roll) » au lieu du bouton.

### 2.9 septies Mods cumulables (oubli de la spec, vu en recette le 22/12/2026, sous-lot C1-13)
- Dans la simulation des mods d'une armure, les mods cumulables non bloqués ouvrent l'infobulle de perk comme les « autres mods » (endroit 9) ; une puce bloquée (emplacements pleins, énergie) garde son `title` avec la raison.

## 3. Périmètre

### 3.0 Découpage en sous-lots

| Sous-lot | Contenu | Par |
|---|---|---|
| **C1-0** préparation | remettre `draft-ergonomie` à jour sur `main` ; version `0.11.0-provisoire` ; bloc `[context.draft-ergonomie]` de `netlify.toml` remis **avec `ignore = "exit 1"`** (sinon `[build] ignore = "exit 0"` annule aussi la préversion — GUIDE-MISE-EN-LIGNE) ; ligne INDEX de cette spec | Claude, avec l'accord d'Ory pour le push (règle Netlify) |
| **C1-1** infobulle | composant, fonction « ce qui change », endroits 1 et 2 (fenêtres d'arme), retrait de la section Clarity + ligne de crédit, légende | Vibe |
| **C1-2** Build Analyzer | endroits 3 à 7 (Souhaits, Mon Build, Mon Inventaire) + extension de `obtenirIconesPerksArme` | Vibe |
| **C1-3** Forge, artefact, Doctrine | endroits 8 à 12 | Vibe |
| **C1-4** finitions | §2.4 à §2.8 | Vibe |
| **C1-5** chargement | §2.9, en **Bug fix** (fiche de bug : relevé avant, test rouge, correctif, mesure après) | Vibe (+ Claude : relevé et mesure) |
| **C1-6** équerres | §2.8 ter, feuille de style seulement | Vibe |
| **C1-7** index réduit + bilingue | §2.9 bis, en **Bug fix** de la même fiche (cause mesurée, tests rouges, correctif, mesure après) | Vibe (+ Claude : mesures réelles) |
| livraison | PR de livraison `0.11.0` (version, retrait du bloc Netlify, DEVLOG, INDEX, TODO), puis PR finale vers `main` | Claude |

Ordre : C1-0, puis C1-1 (les sous-lots 2 et 3 en dépendent) ; C1-2, C1-3, C1-4 et C1-5 dans cet ordre, une PR à la fois.

### 3.1 Dans le périmètre (fichiers)

**C1-1**
- `src/components/InfobullePerk.tsx` — **nouveau** : le comportement (ouverture, fermeture, position, « i », une seule ouverte, Échap) et le cadre ; un contenu standard « perk » construit depuis : nom, mention, description, version améliorée (nom, description, hash, incertain), hash Clarity, aperçu. Un seul composant pour toute l'appli ; le résumé de pièce (§2.2 n° 6) lui passe un contenu texte.
- `src/lib/manifest/perksAmeliores.ts` — fonction pure **`ceQuiChangeAmelioree(base, amelioree)`** : phrases de `amelioree` absentes de `base` (découpe sur « . », « ! », « ? », « ; » suivis d'un espace ou d'une fin de ligne ; comparaison après `trim`).
- `src/components/ColonnesPerks.tsx` — puces branchées sur l'infobulle (plus de `title`), légende, prop `texteClarity` retirée si plus utile.
- `src/components/FenetreDetailsPiece.tsx`, `src/components/CollectionArmes.tsx` — retrait de `SectionClarity`, ligne de crédit.
- `src/components/DescriptionClarity.tsx` — rendu des lignes Clarity exporté pour l'infobulle ; `SectionClarity` et l'encart supprimés.
- `src/index.css` — classes de la bulle et du « i » (`@media (hover: none)`).
- Tests : `tests/logique/infobulle-perk.test.ts` (nouveau), `tests/logique/clarity.test.tsx` (mis à jour : plus de `SectionClarity`), `tests/ui/infobulle-perk.py` (nouveau, ajouté à `PORTE-RELEASE.txt`), `tests/ui/mesure-a11.py` (l'encart Clarity de Détails devient la bulle).

**C1-2**
- `src/lib/manifest/doctrine.ts` — `IconesPerksArme` gagne un champ **`perks`** (même ordre et même longueur que `colonnes` : `{ hash, nom, description, icone }`) ; `origine` gagne `hash`. `colonnes` (tableau d'URL) **inchangé** : la fiche du build et les exports n'y touchent pas.
- `src/components/Souhaits.tsx`, `src/components/ResumeBuild.tsx`, `src/components/SelecteurInventaire.tsx`.
- Tests : la suite de logique qui couvre `obtenirIconesPerksArme` / `obtenirPerksArmeNommes` (sinon une nouvelle), `tests/ui/infobulle-perk.py` (complété), `tests/ui/mon-build-largeur.py` (son sélecteur `:scope > div[title]` dépend du `title` de ligne retiré), `tests/ui/resumebuild.py` si besoin.

**C1-3**
- `src/components/FenetreDetailsPiece.tsx` (puces de mods), `src/components/SimulationModsArmure.tsx` (puces `data-plug`), `src/components/SelecteurArtefact.tsx`, `src/components/GrilleDoctrine.tsx`.
- Tests : `tests/ui/infobulle-perk.py` (complété), `tests/ui/simulation-mods-armure.py`, `tests/ui/artefact.py` si besoin.

**C1-4**
- `src/components/Souhaits.tsx` (bouton « Retirer » + confirmation), `src/components/PanneauLoadouts.tsx` (objets introuvables), `src/components/ResumeBuild.tsx` (énergie dépassée, « · réel »), `src/lib/codesDefaut.ts` (FA-RES-01), `src/pages/DashboardPage.tsx` et/ou `src/components/SelecteurVues.tsx` (marge de la poignée).
- Tests : `tests/ui/barre-pret.py` (texte de FA-RES-01, l. 84 et 97), tests UI des Souhaits / Load-outs / Mon Build touchés.

**C1-5**
- `src/lib/manifest/demarrage.ts` (`decider` : sur PC aussi, seul le français au démarrage), `src/components/RechercheManifest.tsx` (anglais préparé à la première recherche), `src/lib/manifest/anglaisALaDemande.ts` — **nouveau**, fonction sans interface, réutilisable par l'explorateur de C2 : une préparation unique par session (promesse mémorisée), nouvelle tentative possible après un échec, jamais sur téléphone.
- `documentation/bugs/BUG-BLOCAGE-CHARGEMENT-2026-12-19.md` (relevés avant / après, cases cochées).
- Tests : `tests/logique/demarrage-manifest.test.ts` (règles PC mises à jour), `tests/logique/anglais-a-la-demande.test.ts` (nouveau), `tests/ui/manifest-demarrage.py` (mis à jour).

**C1-6**
- `src/styles/charte.css` et `src/index.css` — équerres alignées sur le trait : 1 px, teinte `/ .55`, atténuation et angles sans chevauchement (§2.8 ter).
- Tests : `tests/ui/equerres.py` et `tests/ui/entree-equerres.tsx` (nouveaux), ajout à `tests/ui/PORTE-RELEASE.txt` ; aperçu `documentation/specs/apercus/equerres-actuel-vs-trait.png`.

**C1-7**
- `src/lib/manifest/search.ts` — extraction des seuls textes, renommage du pré-filtre en `texteNormalise`, cache `search_v4_…` et nettoyage des anciens index de recherche après écriture v4.
- `src/lib/manifest/typeArmeSecours.ts` — lecture du nouveau champ de pré-filtre, sans changer le secours de type.
- `src/lib/manifest/demarrage.ts` et `src/components/RechercheManifest.tsx` — FR+EN au démarrage sur PC quand EN est en cache ; bouton manuel et filet après échec conservés ; téléphone inchangé.
- Tests : `tests/logique/index-recherche.test.ts` (nouveau), `tests/logique/demarrage-manifest.test.ts`, `tests/ui/manifest-demarrage.py` et doubles de test si nécessaires.
- `documentation/bugs/BUG-BLOCAGE-CHARGEMENT-2026-12-19.md` — mesures §1.5, correctif §2 bis et cases de test.

**Chaque sous-lot** : son entrée DEVLOG ; TODO tenue à jour.

### 3.2 Hors périmètre (explicite — Article V)

- RIEN d'autre que la liste 3.1. Toute modification hors liste est justifiée par écrit dans la PR.
- **Menus déroulants des filtres** (« Tous types d'arme », « Tous anti-champions »…) : **en C2**, avec l'explorateur (décision d'Ory du 19/12/2026, Clarify n° 1).
- Écrans refaits en C2 : Recherche dans le Manifest (sauf la préparation de l'anglais, §2.9), filtres de Mon Inventaire et de la Forge, Forge › Collection (liste), les deux optimiseurs.
- Infobulles des groupes 2, 4, 5, 6 ; la fenêtre Détails elle-même (hors section Clarity) ; le score, les exports, les builds enregistrés.
- Pistes B et C du bug (seule la mesure de B est dans C1).

## 4. Règles métier et contraintes

- **Article II** : aucune écriture chez Bungie. L'infobulle ne fait que lire ; « Équiper », « Appliquer en jeu », « Transférer » inchangés.
- **Article I / scoring** : aucun changement. `ceQuiChangeAmelioree` ne sert qu'à l'affichage.
- **Article X** : aucune clé de stockage utilisateur nouvelle ni renommée (l'anglais garde `sqlite_en_v2`) ; rien de nouveau dans les builds enregistrés, exportés ou partagés (`colonnes` de `IconesPerksArme` inchangé). **Exception C1-7 décidée par Ory le 21/12/2026** : le cache technique de recherche passe de `search_v3_…` à `search_v4_…`, car il est intégralement recalculé depuis les données publiques du jeu ; cette exception est justifiée dans l'Analyze C1-7 et ne concerne aucune donnée utilisateur.
- **Clarity** : texte anglais affiché tel quel, jamais modifié ni traduit ; crédit visible (bulle + ligne de crédit des fenêtres d'arme).
- **Vouvoiement** et termes du jeu en français officiel dans tous les textes ajoutés.

## 5. Critères d'acceptation (testables)

**Infobulle (C1-1 à C1-3)**
1. Dans la fenêtre Détails d'une arme, survoler une puce de perk ouvre en ≈ 300 ms une bulle sous elle avec le nom, « Bungie » et la description ; si le perk a une version améliorée, « Version améliorée » ne montre que les phrases qui changent (ou la phrase « Même texte… ») ; si Clarity connaît le perk, le bloc Clarity et son crédit avec les deux liens. *(test UI + A-TESTER)*
2. La souris passe du perk à la bulle sans qu'elle se ferme ; un clic sur « signaler une erreur sur leur Discord » ouvre le lien. *(A-TESTER)*
3. Au clavier : Tab sur une puce ouvre la bulle ; Échap la ferme et la fenêtre Détails reste ouverte ; un second Échap ferme la fenêtre. *(test UI)*
4. Une seule bulle ouverte à la fois. *(test UI)*
5. Écran tactile (téléphone, ou émulation « hover: none » dans le test) : un « i » de 24 × 24 px est sur chaque perk concerné ; le toucher ouvre la bulle, toucher ailleurs la ferme ; sur PC à la souris, aucun « i ». *(test UI + A-TESTER téléphone)*
6. Aucune puce ni icône des 12 endroits n'a encore d'attribut `title`, sauf les éléments désactivés (perk d'artefact bloqué, mod qui ne tient pas dans l'énergie), qui gardent le leur et n'ont pas de bulle. *(test UI)*
7. Le clic sur un perk fait exactement ce qu'il faisait (simulation dans Détails, choix d'option en Doctrine, rien en Mon Build). *(tests UI existants verts + A-TESTER)*
8. La section « Community Research — Clarity » n'existe plus dans Détails ni dans la fenêtre de la Collection ; la ligne de crédit est là quand Clarity connaît au moins un perk de l'arme, absente sinon. *(test UI)*
9. Les 12 endroits du §2.2 ouvrent la bulle avec la bonne mention : « ✔ obtenue sur un de vos exemplaires » (Souhaits), « particularité d'origine » (Mon Build, Mon Inventaire), « 🎮 Équipé en jeu en ce moment » (Doctrine) ; le résumé de pièce s'ouvre sur la vignette avec le même texte qu'avant. *(test UI + A-TESTER)*
10. La bulle reste entière à l'écran (perk au bord droit, en bas de la fenêtre) et passe au-dessus de la fenêtre Détails. *(test UI à 1 050 px et 1 400 px)*
11. `ceQuiChangeAmelioree` : phrases ajoutées seules ; texte identique → vide ; ordre conservé ; espaces de fin ignorés. *(test de logique)*
12. `obtenirIconesPerksArme` : `perks` a la même longueur et le même ordre que `colonnes`, `perks[i].icone === colonnes[i]` ; `colonnes` identique à avant sur les mêmes données. *(test de logique)*

**Finitions (C1-4)**
13. Souhaits : « Retirer » (bouton à équerres compact) ouvre la confirmation ; « Annuler » ne retire rien ; « Retirer » retire la carte. *(test UI + A-TESTER)*
14. Carte de load-out avec un objet introuvable : « Nom (emplacement) » visible, sans survol. *(test UI)*
15. Armure dont la simulation dépasse l'énergie : la phrase complète est visible dans Mon Build. *(test UI)*
16. Stat ajustée : « 40 (+10) · réel 30 » ; stat non ajustée : pas de « réel ». *(test UI)*
17. Coupure réseau : FA-RES-01 affiche le nouveau texte, « Vos builds enregistrés restent disponibles. » et « Réessayer ». *(test UI `barre-pret.py` mis à jour)*
18. À 1 050 px et 1 400 px, la poignée « LOAD-OUTS » ne recouvre aucun pixel du panneau Résultat. *(test UI : rectangles disjoints + A-TESTER)*
18 bis. Bloc Doctrine non actif : un seul clic sur une carte d'option la choisit. *(test UI, constaté rouge avant le correctif + A-TESTER)*
18 ter. Toutes les équerres font 1 px, dans la couleur du trait de leur règle, pleines à l'angle et atténuées vers le bout des bras ; à l'angle, le pixel n'est pas plus clair que les pixels voisins du bras (pas de petit carré). *(test UI + A-TESTER)*

**Chargement (C1-5 — critères 19 à 22 historiques, supersédés par §2.9 bis pour C1-7)**
19. Sur PC, avec français et anglais à jour en cache : au démarrage, l'anglais n'est pas ouvert (`dbEn` vide, pas d'étape « ouverture (EN) » dans le relevé) ; la première recherche affiche les résultats français puis, après « Préparation de l'anglais… », la ligne « Recherche bilingue active… », et un mot anglais (ex. « devour ») trouve son objet. *(test de logique + test UI + A-TESTER)*
20. Deux recherches rapides pendant la préparation : une seule préparation (une seule étape « ouverture (EN) »). *(test de logique)*
21. Anglais absent : aucune préparation, aucun téléchargement, ligne « Données du jeu en anglais non chargées… ». Téléphone : jamais d'anglais. *(test de logique)*
22. Mesure refaite dans les mêmes conditions que le 19/12 (rechargement connecté, Chrome d'Ory) : le cumul de blocage des 20 premières secondes baisse, et l'écart est consigné dans la fiche de bug, avant / après. *(mesure de Claude, consignée)*

**Index réduit et chargement (C1-7)**
23. Pour les 30 recherches de référence de la fiche (§1.5), le pré-filtre réduit retient exactement les mêmes lignes que l'ancien, sauf « perk » et « icon » (lignes retirées seulement, aucune ajoutée). *(comparaison fournie par Claude + tests de logique sur fausse base)*
24. Sur PC, les décisions du §2.9 bis sont appliquées : avec le français et l'anglais à jour, l'anglais est prêt au démarrage (« Recherche bilingue active… » sans recherche préalable) ; si le français est à jour et l'anglais absent, le français est ouvert depuis le cache puis l'anglais est téléchargé automatiquement, sans annonce de mise à jour ; si le français est périmé et l'anglais absent, seul le français est chargé et le bouton reste disponible. Mesure refaite par Claude : blocage cumulé des 20 premières secondes et plus long blocage, avant et après, consignés dans la fiche. *(test UI + test de logique + mesure)*
25. Sur PC, aucun bouton « i » ni enveloppe d'infobulle dans la page ; sur écran tactile, un « i » par perk. Les comportements du §2.1 sont inchangés (tests `infobulle-*` verts sans perte de portée) ; captures PC avant/après identiques. *(test UI)*
26. Mesure refaite par Claude après fusion : nombre d'éléments de la page et durée du rendu au démarrage, comparés au public 0.10.0 dans la même séance, consignés dans la fiche. *(mesure)*
27. « Rayon du souffle » est en tête de la partie gauche des statistiques d'un lance-grenades et d'un lance-roquettes. *(test de logique + recette)*
28. Une fenêtre Détails ouverte depuis Mon Inventaire couvre les titres des blocs ; clic sur le fond, Échap et focus piégé inchangés. *(test UI)*
29. La ligne de boutons de la fenêtre Détails d'une arme n'a plus que des boutons d'action de la charte, à la même hauteur ; « Ajouter aux Souhaits » / « Ajouter ce roll aux Souhaits » selon le cas, comportement inchangé. *(test UI + recette)*
30. Mon Build : avec une stat réelle négative, « + » puis « − » ramène la stat à son état réel (aucun ajustement restant). *(test de logique + test UI)*
31. Arme possédée : après « Ajouter aux Souhaits », la fenêtre affiche « ★ Déjà dans les Souhaits (ce roll) » (et plus le bouton), y compris après fermeture et réouverture ; un autre roll du même modèle déjà souhaité garde « Ajouter ce roll aux Souhaits ». *(test UI)*
32. Simulation des mods d'armure, emplacement cumulable libre : un mod cumulable actif ouvre la bulle (souris et clavier) et n'a plus de `title` ; une puce bloquée garde sa raison. *(test UI)*

## 6. Vérifications requises (remplies à chaque sous-lot et à la livraison)

- [ ] `npx tsc -b` : 0 erreur
- [ ] `npm run test:logique` : N/N suites, M/M contrôles (suites ajoutées ou modifiées nommées)
- [ ] `npm run build` : OK
- [ ] CI verte, y compris les tests d'interface (5 parcours, porte `PORTE-RELEASE.txt` avec `infobulle-perk`)
- [ ] Diff vs `draft-ergonomie` limité au périmètre du sous-lot (Article V)
- [ ] Converge « Convergé » avant le test d'Ory
- [ ] Validation chiffrée d'Ory (A-TESTER-0.11.0) consignée au DEVLOG
- [ ] Entrée DEVLOG rédigée

## 7. Clarifications (étape Clarify)

### Tour du 2026-12-19
| # | Question | Réponse de l'utilisateur | Section mise à jour |
|---|---|---|---|
| 1 | Menus déroulants des filtres à la charte : dans C1, ou avec l'explorateur en C2 (la plupart disparaissent avec lui) ? | **En C2** | §3.2 ; cadrage §2 C-E et §3 |
| 2 | « Retirer des Souhaits » : confirmation avant le retrait (règle du 15/12), ou retrait immédiat comme aujourd'hui ? | **Avec confirmation** | §2.4 |
| 3 | Le petit « i » : seulement sur écran tactile, ou aussi à la souris ? | **Tactile seulement** | §2.1 |

Valeurs par défaut retenues sans question : ouverture au survol après 300 ms, fermeture 150 ms après ; bulle de 360 px au plus, sous le perk ; « ce qui change » calculé phrase par phrase ; ligne de crédit Clarity en bas des fenêtres d'arme ; résumé de pièce ouvert depuis la vignette ; puces de statistique, « Équilibré » et « − sur » de la simulation des mods laissées en infobulle du navigateur ; Mon Inventaire traité en C1 bien qu'il soit remplacé en C2 (même code que Mon Build, l'explorateur reprendra la bulle) ; anglais périmé retéléchargé à la première recherche, pas au démarrage **(règle C1-5, supersédée par §2.9 bis pour C1-7)**.

## 8. Checklist de la spec

Résultat de `templates/CHECKLIST-spec.md`, passé par Claude le 19/12/2026 après le tour de Clarify.

**Complétude** — [x] objectif côté utilisateur (§1) · [x] chaque comportement a un critère (§2.1–2.3 → 1–12 ; §2.4 → 13 ; §2.5 → 14–15 ; §2.6 → 16 ; §2.7 → 17 ; §2.8 → 18 ; §2.9 → 19–22) · [x] aucun critère orphelin · [x] cas limites (ci-dessous) · [x] site, `.exe`, téléphone · [x] hors périmètre explicite (§3.2).
**Clarté** — [x] durées et tailles chiffrées (300 ms, 150 ms, 24 px, 360 px, 8 px, 1 000 px) · [x] textes affichés écrits mot pour mot, au vouvoiement · [x] noms des écrans et boutons de l'appli · [x] fichiers, lignes indicatives et attributs donnés pour un codeur qui n'a pas suivi.
**Cohérence** — [x] aucune contradiction entre sections · [x] fichiers de §3.1 suffisants · [x] aucune règle tirée d'un seul exemple · [x] décisions d'Ory datées et fidèles.
**Constitution** — [x] Article I (aucun calcul confié à l'IA) · [x] Article II (aucune écriture) · [x] Article III (suites de logique prévues : `infobulle-perk`, `anglais-a-la-demande`, `demarrage-manifest`, `clarity`, suite d'`obtenirIconesPerksArme`) · [x] Article X (aucune clé ni export touché) · [x] aucune UI validée déplacée sans accord (la section Clarity et le « ✕ » des Souhaits changent sur décision d'Ory des 11 et 19/12).
**Testabilité** — [x] chaque critère vérifiable, résultat attendu écrit · [x] données de test : faux inventaire et fausse base Clarity existants (`tests/ui/faux/`, `mesure-a11.py`) ; le faux Manifest anglais est à vérifier en Tasks de C1-5 (sinon à créer dans `tests/ui/faux/`).

**Cas limites traités** : base Clarity absente (hors ligne, premier lancement) → ni bloc Clarity ni ligne de crédit ; données du jeu en chargement (Mon Build sans `db`) → pas de perks affichés, donc pas de bulle (actuel) ; non connecté → Mon Build et Mon Inventaire vides (actuel), fenêtres de la Collection et Doctrine fonctionnent ; erreur Bungie → FA-RES-01 (nouveau texte) ; anglais absent, périmé, en échec, téléphone → §2.9 pour l'historique C1-5, §2.9 bis pour C1-7.

| Case non cochée au premier passage | Correction faite dans la spec / question envoyée à Clarify |
|---|---|
| Hors périmètre : menus déroulants | Clarify n° 1 → en C2 (§3.2) |
| « Retirer » : confirmation ou non | Clarify n° 2 → avec confirmation (§2.4) |
| « i » à la souris | Clarify n° 3 → tactile seulement (§2.1) |
| Contradiction avec le cadrage (Souhaits : numérotation, débordement) | corrigé : déjà livrés au lot A (§2.4) |
| Contradiction avec l'inventaire (groupe 3 « caché » ; puces de la simulation des mods au groupe 1) | corrigé : §2.5 et §2.2 ; inventaire annoté |
| Échap dans une fenêtre (pile `useDialogueClavier`) | précisé : interception en phase de capture (§2.1) |

## 9. Risques et points d'attention

- **Bulle par-dessus les fenêtres et Échap** : la fenêtre Détails ferme sur Échap (A8) ; l'ordre « bulle d'abord, fenêtre ensuite » doit être testé (critère 3).
- **Survol des puces sélectionnables** : la bulle s'ouvre sous la puce, pas dessus ; ouverte, elle peut recouvrir les puces des colonnes du dessous — contrepartie acceptée par Ory le 19/12/2026 (bulle « attrapable », §2.1). À regarder en recette.
- **Tab plus long** : les icônes de Mon Build, Mon Inventaire et Souhaits deviennent atteignables au clavier ; c'est voulu (accessibilité), mais à regarder en recette.
- **Taille des PR** : C1-2 touche trois gros fichiers ; si la PR dépasse ≈ 400 lignes de diff, la scinder (Souhaits / Mon Build + Mon Inventaire).
- **Anglais à la demande (risque historique C1-5)** : la première recherche figeait la page quelques secondes (ouverture de l'anglais) ; C1-7 rétablit le bilingue au démarrage dans le cas normal, tandis que le filet après échec conserve ce risque jusqu'au chantier « performance ».
- **Préversion Netlify** : la règle `ignore` par contexte est documentée (GUIDE-MISE-EN-LIGNE) mais n'a encore jamais servi : vérifier au premier push de C1-0 que la préversion se construit.
