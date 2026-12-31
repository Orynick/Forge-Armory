# SPEC — ergonomie-lot-c3

**Date :** 2026-12-30
**Statut :** **livrée** (0.13.0, recette d'Ory validée le 31/12/2026 ; précisions et corrections intégrées en §10). Avant : **validée**. Analyze, Converge et Tasks faits par Claude le 30/12/2026 ; Clarify : 7 réponses d'Ory sur les maquettes et 4 sur la spec (« A » partout, 30/12/2026), lexique relu par Ory le même jour (Q10) ; Checklist (§8) passée. Plus aucun `[À CLARIFIER]`. **Validée** par Ory le 30/12/2026 (« go », en réponse à « Tu valides la spec du C3, et je pousse la préparation C3-0 sur `draft-ergonomie` ? »). Une fois validée par Ory, cette spec fait foi. C'est la spec détaillée de la partie **C3** du lot C. Elle suit la spec de cadrage `SPEC-ERGONOMIE-LOT-C-2026-12-19.md` (§2 C-D).
**Branches :** branche d'intégration `draft-ergonomie`, identique à `main` depuis le 30/12/2026 (`15da0f2`). Une branche et une PR par sous-lot vers `draft-ergonomie` (`draft-ergo-c3-<n>-<slug>`, tableau §3.0). Recette sur la préversion, gardée pour le C3 (décision d'Ory du 30/12/2026). Puis PR de livraison et PR finale vers `main`. Captures de relecture : branche `captures`, dossier `pr-NNN/`.
**Version de l'appli à la rédaction :** 0.12.0 (`main` = `15da0f2`, tag `v0.12.0` sur `c6c7548`).
**Version visée :** **0.13.0** (`0.13.0-provisoire` pendant la recette), décision d'Ory du 19/12/2026 (cadrage, Clarify tour 1, réponse 1). Justification à écrire au DEVLOG : version mineure, car l'appli gagne deux écrans (l'aide et la présentation) et un bouton dans l'en-tête.
**Codeur :** Vibe. **Relecture et Converge :** Claude. **Recette :** Ory, sur la préversion ; Claude fait les cases testables dans Chrome.
**Références :** cadrage du lot C (§2 C-D) ; canevas « Forge Armory — audit ergonomique », page « Lot C3 — maquettes » : C3-1 Menu d'aide, C3 Questions sur le menu d'aide, C3-2 Présentation au lancement, C3 Questions sur la présentation ; planche 18 de l'audit ; PR #58 (menu Aide) et #59 (tutoriel d'accueil), gardées en brouillon comme matière première ; `NOTICE.md` (§ « Comprendre le score ») ; `src/lib/codesDefaut.ts` (catalogue FA).

---

## 0. Mode d'emploi pour le codeur

1. **Ordre imposé** : C3-1, C3-2, C3-3, C3-4, dans l'ordre du tableau §3.0, **une PR à la fois**, chacune partie de `draft-ergonomie` à jour. C3-0 (préparation) et C3-5 (livraison) sont faits par Claude.
2. **Numéros de ligne indicatifs** : retrouvez l'endroit par le texte cité. Si le texte est introuvable, **arrêtez-vous** et signalez-le dans la PR.
3. **Textes entre « »** : au caractère près (majuscules, espaces avant « : », « ; », « ? », apostrophe droite `'` comme dans le reste de l'appli).
4. **Hors périmètre interdit** (Article V) sauf justification écrite dans la PR.
5. **Ne jamais affaiblir une assertion de test.** Un test existant qui doit changer est nommé dans la PR (liste §3.1).
6. Chaque changement porte un commentaire bilingue : `// FR : ⚠️ CHANGÉ (JJ/MM/AAAA, ergonomie lot C3, C3-<n>) - …` puis `// EN: …` (`⚠️ AJOUT` pour un fichier ou un bloc nouveau).
7. Le site et le `.exe` utilisent le même code React. La seule différence autorisée est la dernière ligne de la rubrique « Crédits et contact » (§2.3) ; elle passe par `__WEB__`, déjà utilisé par l'appli.
8. **Aucune PR ne reprend le code des PR #58 et #59** : elles datent de la 0.8.0 et défont des changements faits depuis (la #58 supprime par exemple 91 lignes de `equiper.ts`). Leur contenu (liste des fonctionnalités, idée des étapes) est déjà repris dans cette spec.
9. Tant qu'un `[À CLARIFIER]` touche votre sous-lot, **ne codez pas cette partie**.

---

## 1. Objectif

**Qu'un joueur qui découvre l'appli comprenne en une minute à quoi elle sert, et que tout joueur trouve une explication sans quitter l'écran où il est.**

### 1.1 Ce que le joueur gagne

- **Au premier lancement**, une présentation en six écrans courts, qu'on peut passer d'un clic. Après une mise à jour, seulement « Les nouveautés » de la version.
- **Un bouton « ? Aide »** toujours au même endroit, en haut à droite, sur toutes les vues. Il ouvre une fenêtre d'aide à six rubriques, avec sa propre recherche (« Chercher un mot »).
- **L'aide au bon endroit** : un petit « ? » dans le titre de certains blocs, un lien « En savoir plus » sur chaque message FA-, un lien dans la bulle ⓘ du panneau Résultat.
- **Le contenu utile de `NOTICE.md`** passe dans l'appli : plus besoin d'ouvrir un fichier qu'on ne trouve pas.

### 1.2 Décisions d'Ory sur les maquettes (30/12/2026 : « A » aux 7 questions)

| # | Question | Réponse |
|---|---|---|
| 1 | Où mettre le bouton d'aide ? | **A** : dans l'en-tête, à droite, sous la version du jeu |
| 2 | Sous quelle forme ? | **A** : une fenêtre au centre (comme Détails et Crédits) |
| 3 | « Crédits » et « Changelog » en bas de page | **A** : gardés en bas de page, et aussi dans l'aide |
| 4 | Libellé du bouton | **A** : « ? Aide », bouton écrit à équerres |
| 5 | Images des six écrans | **A** : les visuels de l'appli (boutons dessinés, pastilles), pas de captures |
| 6 | Première présentation | **A** : au tout premier lancement, avant la connexion |
| 7 | Après une mise à jour | **A** : une fenêtre « Les nouveautés », une fois par version |

### 1.3 Renvoyé à plus tard

- **Article XIV « Ergonomie »** et le document unique de règles : après le C3 (TODO §0 bis).
- **Après le chantier ergonomie** : données du jeu allégées, Nettoyage, Performance, smartphone (dont la barre du score et l'optimiseur à 380 px).
- **Une voix qui lit l'aide** (idée du podcast) : hors de ce lot.

### 1.4 Converge — écarts trouvés entre la demande, les maquettes et le code

Relevé de Claude du 30/12/2026 sur `main` = `15da0f2`. Chaque écart est traité dans la section indiquée.

| # | Écart | Traitement |
|---|---|---|
| 1 | Le cadrage dit « un code FA- tapé mène à sa fiche ». Or le code n'est pas visible dans le message : `MessageDefaut.tsx` ne l'écrit que dans « Détail technique ». | Le lien « En savoir plus » est ajouté à côté du bouton d'action, et la recherche accepte le code (§2.2, §2.4). Le message lui-même ne change pas. |
| 2 | La maquette montre « FA-CNX-02 · La connexion… » en tête de message. | **Pas retenu** : le message reste tel quel (interface validée au lot B). La maquette était une illustration. |
| 3 | « Comprendre le score » : la bulle ⓘ a son texte (`TEXTE_EXPLICATION_SCORE`, `PanneauResultat.tsx`), `NOTICE.md` a le tableau des poids et « Ce qu'il mesure ». | La rubrique reprend les deux : le texte de la bulle mot pour mot, puis le tableau **lu dans `POIDS_PILIERS`** (`lib/scoring/pillars.ts`) et les libellés de `LIBELLES_PILIER`, pour qu'il ne puisse jamais différer du calcul (§2.3). |
| 4 | Le cadrage met « Crédits et contact » dans l'aide ; la fenêtre Crédits du pied de page est écrite en dur dans `DashboardPage.tsx` (vers la ligne 1129), sans la charte (fond et bordure inline) et sans Clarity. | Le contenu des Crédits passe dans un composant partagé `ContenuCredits.tsx`, affiché par la fenêtre du pied de page **et** par l'aide. La fenêtre du pied de page devient une `Modale` (la charte, Échap déjà géré par le hook actuel). Clarity est ajouté au texte (§2.3, §2.6). |
| 5 | « Nouveautés de la version » : le `CHANGELOG.md` est réservé à l'après-ouverture (décision du 02/12/2026), mais `release.yml` fabrique déjà les notes de release depuis sa section `## vX.Y.Z`. | Q8 = A (Ory, 30/12/2026) : le `CHANGELOG.md` reçoit une section par version dès la 0.13.0 ; il devient la source unique des notes de release, de la fenêtre « Les nouveautés », de la rubrique « Nouveautés de la version » et du bouton « Changelog ». Son en-tête est réécrit en C3-0 (§2.7). |
| 6 | Les joueurs qui ont déjà l'appli n'ont jamais vu la présentation. | Q9 = A : ils voient « Les nouveautés », qui proposent « Voir toute la présentation » (§2.5). |
| 7 | `BlocRepliable` a déjà la prop `aDroite` (la note des piliers) : un « ? » ne doit pas la remplacer. | Nouvelle prop `aide`, rendue entre le titre et `aDroite` (§2.4). |
| 8 | La fenêtre de la bulle ⓘ est une `Modale` : un lien qui ouvre l'aide doit d'abord la fermer, sinon deux fenêtres s'empilent. | Le lien ferme la fenêtre ⓘ puis ouvre l'aide (§2.4). |
| 9 | La présentation ne doit pas couvrir la page de retour de connexion (`/auth/callback`) ni l'écran « Configuration incomplète » (`App.tsx`). | Elle n'est montée que dans `DashboardPage` (§2.5). |
| 10 | `NOTICE.md` mêle le mode d'emploi du joueur et des pages de développeur (créer son application Bungie, fabriquer l'installateur). | Seule la partie joueur passe dans l'aide (§2.3, table de correspondance). `NOTICE.md` reste dans le dépôt pour les développeurs ; une ligne en tête renvoie vers l'aide de l'appli. |

---

## 2. Comportement attendu

### 2.1 Les données de l'aide (C3-1)

Nouveau fichier **`src/data/aide.ts`** : tout le contenu de l'aide, statique et embarqué (aucun appel réseau).

```ts
export type IdRubrique = "presentation" | "score" | "lexique" | "que-faire-si" | "nouveautes" | "credits";

export interface Rubrique {
  id: IdRubrique;
  titre: string;      // « Revoir la présentation »…
  resume: string;     // ligne grise sous le titre dans le sommaire
}

export interface EntreeLexique {
  id: string;         // kebab-case, unique : « faconnee », « surcharge-arme »…
  terme: string;      // « Façonnée »
  definition: string; // 1 à 3 phrases
  voirAussi?: string[]; // ids d'autres entrées
}

export interface FicheFA {
  code: CodeDefaut;   // repris de codesDefaut.ts
  pourquoi: string;   // 1 phrase
  queFaire: string;   // 1 à 2 phrases
}

export const RUBRIQUES: Rubrique[];
export const LEXIQUE: EntreeLexique[];
export const FICHES_FA: FicheFA[];
export const SYNONYMES: Record<string, string>; // mot tapé (normalisé) → id d'entrée du lexique
```

**Rubriques, dans cet ordre (textes exacts) :**

| id | titre | resume |
|---|---|---|
| `presentation` | « Revoir la présentation » | « Les six écrans du premier lancement » |
| `score` | « Comprendre le score » | « Les 5 piliers et le contexte » |
| `lexique` | « Lexique » | « Doctrine, façonnée, simulé… » |
| `que-faire-si` | « Que faire si… » | « Les codes FA- et leur solution » |
| `nouveautes` | « Nouveautés de la version » | « Ce qui a changé en {version} » (version de l'appli, sans « -provisoire ») |
| `credits` | « Crédits et contact » | « Sources, signaler un problème » |

**Lexique** : les entrées et leurs définitions sont à l'**annexe A**, relue et corrigée par Ory le 30/12/2026 (Q10).

**Fiches « Que faire si… »** : une fiche par code du catalogue (34 codes). Le message, « ce qui n'a pas bougé » et l'action viennent de `CATALOGUE_FA` (`codesDefaut.ts`, **non modifié**). Seuls `pourquoi` et `queFaire` sont nouveaux : textes à l'**annexe B**. Un test vérifie qu'il y a exactement une fiche par code.

**Synonymes** (clé normalisée → entrée du lexique) : « surtension » → `surcharge-arme` ; « orbe de pouvoir » → `orbe-puissance` ; « fabriquee » → `faconnee` ; « craft » → `faconnee` ; « forgee » → `faconnee` ; « masterwork » → `piece-maitresse` ; « palier » → `statistiques` ; « tier » → `perk-ameliore` ; « manifest » → `donnees-jeu` ; « loadout » → `load-out` ; « simule » → `simule`.

### 2.2 La recherche de l'aide (C3-1)

Nouveau fichier **`src/lib/aide/rechercheAide.ts`**, fonctions pures (sans React) :

```ts
export function normaliserAide(texte: string): string; // minuscules, sans accents (NFD), espaces réduits, apostrophes ’ → '
export type ResultatAide =
  | { type: "lexique"; id: string; titre: string; origine: string }
  | { type: "fiche"; code: CodeDefaut; titre: string; origine: string }
  | { type: "score"; titre: string; origine: string };
export function chercherDansAide(requete: string): { resultats: ResultatAide[]; synonyme?: { tape: string; terme: string } };
```

Règles, dans l'ordre :
1. Requête normalisée de moins de 2 caractères → aucun résultat, aucun message.
2. La requête ressemble à un code (`/^fa-[a-z]{3}-\d{2}$/` après normalisation) → la fiche de ce code en premier résultat, s'il existe.
3. La requête (ou un de ses mots) est une clé de `SYNONYMES` → l'entrée visée en premier ; `synonyme` est rempli (pour la phrase grise, §2.3).
4. Puis toutes les entrées du lexique dont le terme ou la définition contient **tous** les mots de la requête ; puis les fiches FA (message, pourquoi, que faire) ; puis la rubrique « Comprendre le score » si son texte les contient.
5. Pas de doublon ; 20 résultats au plus.

`origine` vaut « Lexique », « Que faire si… » ou « Comprendre le score ».

### 2.3 La fenêtre d'aide (C3-2)

**Nouveau composant `src/components/FenetreAide.tsx`** : une `Modale` (`Modale.tsx`, inchangé) de titre « Aide », largeur 900.

- **Champ « Chercher un mot »** en haut : `<label>` « Chercher un mot », `<input type="search">`, texte d'exemple « Ex. : façonnée, Surcharge d'arme, FA-CNX-02 ». Il reçoit le focus à l'ouverture.
- **Sous le champ, deux colonnes** (230 px / le reste) : le sommaire des six rubriques à gauche (`<nav aria-label="Rubriques de l'aide">`, un `<button>` par rubrique avec son titre et son résumé ; la rubrique ouverte porte `aria-current="true"`, contour cyan) ; le contenu à droite. Sous 700 px de large, le sommaire passe au-dessus du contenu.
- **Pendant une recherche** (2 caractères ou plus) : le sommaire est remplacé par « {N} résultats » (« 1 résultat » au singulier) et la liste des résultats (titre en gras, origine en gris), puis un bouton « ← Revenir aux rubriques » qui vide le champ. Le premier résultat est ouvert à droite. Si un synonyme a servi, le contenu commence par la ligne grise « {origine} · « {mot tapé} » vous a mené à {terme}, le terme du jeu ». Le mot cherché est surligné (`fa-surlignage`) dans le contenu.
- **Aucun résultat** : « Aucun résultat pour « {requête} ». Essayez un autre mot, ou parcourez les rubriques. »
- **Fermeture** : Échap, « Fermer », clic sur le fond (`fermerSurFond`). Le focus revient sur le bouton qui a ouvert l'aide.
- **Ce que montre chaque rubrique :**
  - « Revoir la présentation » : la phrase « Les six écrans du premier lancement, pour retrouver l'essentiel de l'appli. » et le bouton « Revoir la présentation », qui ferme l'aide et ouvre la présentation à l'écran 1 (§2.5).
  - « Comprendre le score » : le texte de `TEXTE_EXPLICATION_SCORE` **importé** (sans le « ℹ️ » initial, « cohérence théorique » en gras, comme la bulle ⓘ) ; puis « Chaque pilier est noté sur 100. Le score global est une moyenne pondérée des cinq piliers, selon le contexte choisi dans le bloc « 0. Contexte du build » (Neutre, PvE Roaming, PvE DPS, PvP) ou selon votre pondération personnalisée. » ; puis un tableau : Pilier (`LIBELLES_PILIER`), Ce qu'il mesure (colonne de `NOTICE.md`, textes du §2.3.1), Neutre, Roaming, DPS, PvP (pourcentages **calculés depuis `POIDS_PILIERS`**) ; puis « Votre pondération personnalisée remplace ces poids dans le score global seulement : elle ne change aucun score de pilier. »
  - « Lexique » : la liste des termes (A → Z) ; un clic ouvre la définition, avec « Voir aussi » en liens internes.
  - « Que faire si… » : les 34 codes groupés par famille, avec ces intertitres : « Connexion (FA-CNX) », « Réseau et serveurs (FA-RES) », « Données du jeu (FA-MAN) », « Inventaire (FA-INV) », « Actions en jeu (FA-JEU) », « Enregistrement (FA-STO) », « Autre (FA-APP) ». Une fiche montre : la pastille de gravité (`PastilleEtat`, mêmes mots que `MessageDefaut` : « Bloquant », « Attention », « Info »), le code, le message (les `{N}`, `{compte}`, `{raison}` remplacés par « … »), « Ce qui n'a pas bougé : {rienNaBouge} » s'il existe, « Pourquoi : {pourquoi} », « Que faire : {queFaire} », et « Bouton proposé : « {action} » » s'il existe.
  - « Nouveautés de la version » : la section de la version courte de l'appli, lue dans `CHANGELOG.md` (déjà embarqué par `FenetreChangelog.tsx`, `import … from "../../CHANGELOG.md?raw"`) et rendue par le même moteur que la fenêtre Changelog ; puis le bouton « Voir tout le Changelog », qui ouvre la fenêtre Changelog existante. Sans section pour cette version (pendant la recette, avant C3-5) : « Les nouveautés de cette version seront écrites à sa sortie. »
  - « Crédits et contact » : `<ContenuCredits />` (§2.6) puis « Un problème, une idée ? Signalez-le sur la page du projet : » et le lien « github.com/Orynick/Forge-Armory/issues » (`https://github.com/Orynick/Forge-Armory/issues`, nouvel onglet ; dans le `.exe`, ouvert dans le navigateur, comme les autres liens externes). Dernière ligne : « Forge Armory {version} — {site ou application installée} » (`__WEB__` : « site » / « application installée »).

#### 2.3.1 « Ce qu'il mesure » (repris de `NOTICE.md`, textes exacts)

| Pilier | Ce qu'il mesure |
|---|---|
| 1. Doctrine élémentaire | « Validité et complétude de la doctrine (conformité, pas qualité) » |
| 2. Armes et Armures | « Validité (un seul exotique d'arme et d'armure), bonus de set, couverture anti-champion, cohérence élémentaire » |
| 3. Artefact | « Remplissage, cohérence et synergie des perks d'artefact » |
| 4. Effets du Build | « Verbes d'élément : sources et payoffs, chaînes, ressources, la vraie cohérence du build » |
| 5. Statistiques | « Stats de l'armure, pièce maîtresse et fragments ; décisives en DPS et en PvP » |

#### 2.3.2 Le bouton « ? Aide »

- Dans `DashboardPage.tsx`, l'en-tête est `<div style={{ display: "flex", … }}><EnTeteApp /><BadgeVersionJeu /></div>` (vers la ligne 766). Le badge et le bouton sont regroupés dans une colonne calée à droite : `BadgeVersionJeu` (**inchangé**), puis, dessous, `<BoutonEquerre>` de libellé « ? Aide », `aria-label="Aide"`, `aria-haspopup="dialog"`, `data-ouvrir-aide=""`, aligné à droite.
- Il est visible **sur toutes les vues** (Build Analyzer, Load-outs, Forge, Legendarium, Compte), connecté ou non, données du jeu chargées ou non.
- Sur une fenêtre étroite, il suit le badge (qui passe déjà sous le titre en restant calé à droite).

#### 2.3.3 Ouvrir l'aide de n'importe où

Nouveau fichier **`src/components/AideContexte.tsx`** : `AideProvider` et `useAide()`.

```ts
export type CibleAide = { rubrique: IdRubrique } | { lexique: string } | { fiche: CodeDefaut };
export function useAide(): { ouvrir: (cible?: CibleAide) => void };
```

- `AideProvider` est posé dans `App.tsx`, autour de `<Routes>`, à l'intérieur de `ConfirmationProvider` ; il rend `FenetreAide` quand elle est ouverte. `ouvrir()` sans cible ouvre la rubrique « Comprendre le score » (Q11 = A).
- **Hors d'un `AideProvider`** (tests de composants isolés), `useAide().ouvrir` ne fait rien et ne plante pas.
- Une seule fenêtre d'aide à la fois : un second `ouvrir` change seulement la rubrique affichée.

### 2.4 L'aide au bon endroit (C3-3)

1. **Le « ? » des blocs** : nouvelle prop optionnelle de `BlocRepliable`, `aide?: CibleAide`. Quand elle est donnée, un bouton rond « ? » (22 px, bordure grise de la charte, `aria-label="Aide : {libellé du bloc}"`, `data-aide-bloc="{id}"`) est rendu **après le bouton titre et avant `aDroite`**, sur la même ligne, hors du bouton titre (un clic sur « ? » ne replie pas le bloc). **Sans la prop, le rendu est identique au rendu actuel** (aucun élément en plus, comme pour `aDroite`). Blocs retenus (Q11 = A) :

| Bloc | Ouvre |
|---|---|
| `trouver-objet` « Trouver un objet » | lexique `etiquettes-recherche` |
| `doctrine` « Doctrine et Élément » | lexique `doctrine` |
| `mon-build` « Mon Build » | lexique `simule` |
| `artefact` « Artefact » | lexique `artefact` |
| `sauvegarde` « Sauvegarde et partage du build » | lexique `load-out` |
| `contexte` « 0. Contexte du build » | rubrique `score` |

2. **« En savoir plus » sur les messages FA-** : dans `MessageDefaut.tsx`, un lien-bouton « En savoir plus » (`data-en-savoir-plus=""`, style lien `#93b4f9`) à droite du bouton d'action, ou seul à sa place s'il n'y a pas d'action. Il ouvre la fiche du code (`{ fiche: code }`). Le reste du message ne change pas (pastille, texte, « ce qui n'a pas bougé », « Détail technique »).
3. **La bulle ⓘ du panneau Résultat** (`BoutonInfoScore`, `PanneauResultat.tsx`) : sous le texte, inchangé, le lien « En savoir plus : Comprendre le score ». Au clic : la fenêtre « Ce que mesure ce score » se ferme, puis l'aide s'ouvre sur la rubrique `score`.

### 2.5 La présentation au lancement et les nouveautés (C3-4)

**Nouveau composant `src/components/PresentationLancement.tsx`** : une `Modale` de titre « Bienvenue dans Forge Armory », largeur 760.

- **En haut à droite**, à la place de « Fermer » : le bouton « Passer la présentation » (Échap fait la même chose), par la nouvelle prop `boutonFermer` de `Modale` (Q11 bis).
- **Un écran** = un visuel (zone de 170 px de haut, fond `#0d1118`), un titre (h3), un texte. Visuels : les images déjà dans l'appli, lues par `urlVisuel` (`lib/visuelsForge.ts`) : `public/assets/actions/bouton-connexion-bungie.svg`, `public/assets/selecteur/bouton-build-analyzer.svg`, `bouton-forge.svg`, `bouton-loadouts.svg`, `bouton-legendarium.svg`, et les pastilles de `charte.css`. Aucune capture d'écran, aucune image nouvelle.
- **Pied** : les six points d'avancement (`aria-label="Écran {n} sur 6"`), la case « Ne plus afficher au démarrage » (**cochée d'office**), « Précédent » (absent à l'écran 1) et « Suivant » (« Commencer » à l'écran 6, qui ferme).
- Flèches gauche et droite du clavier : écran précédent / suivant.

**Les six écrans (textes exacts) :**

| n | Titre | Texte | Visuel |
|---|---|---|---|
| 1 | « Connectez votre compte Bungie » | « Forge Armory lit vos personnages, votre inventaire et vos builds sur Bungie.net. Rien n'est modifié dans le jeu sans votre accord : chaque action en jeu passe par une fenêtre dorée de confirmation. » | le bouton dessiné « Connexion Bungie.net » |
| 2 | « Les données du jeu » | « Au premier lancement, l'appli télécharge les données du jeu, environ 200 Mo, une seule fois. La pastille « Prêt » vous dit quand tout est chargé. » | pastilles `fa-pastille--en-cours` « En cours » → `fa-pastille--pret` « Prêt » |
| 3 | « Composez votre build, le score suit » | « Choisissez vos armes, vos armures et votre doctrine dans Mon Build. Le score et les effets du build se mettent à jour à chaque changement, dans le panneau Résultat. » | bouton dessiné Build Analyzer → « Mon Build » → « 93/100 » |
| 4 | « Simulez sans risque dans la Forge » | « Essayez d'autres perks et mods : ce qui est simulé est marqué en doré, et rien n'est modifié dans le jeu. « Revenir au roll réel » annule tout. » | bouton dessiné Forge, pastille `fa-pastille--simule` « Simulé » |
| 5 | « Gérez vos Load-outs » | « Enregistrez un build, retrouvez-le dans l'onglet Load-outs ou le tiroir à droite, rechargez-le dans Mon Build, équipez-le en jeu ou partagez-le. » | bouton dessiné Load-outs |
| 6 | « En bonus, le Legendarium » | « Les légendes de Destiny 2 et le Grimoire de Destiny 1, à lire et à rechercher. Le bouton « ? Aide » vous ramène à cette présentation quand vous voulez. » | bouton dessiné Legendarium |

**Nouveau composant `src/components/FenetreNouveautes.tsx`** : une `Modale` de titre « Les nouveautés de la {version} », largeur 620 ; la section de la version lue dans `CHANGELOG.md` (§2.7) ; pied : « Voir toute la présentation » (ferme et ouvre la présentation à l'écran 1) et « C'est noté » (ferme).

**Quand les montrer** — nouveau fichier **`src/lib/presentation.ts`**, fonctions pures :

```ts
export const CLE_PRESENTATION = "forge-armory.presentation.v1"; // NOUVELLE clé (Article X)
export interface EtatPresentation { nePlusAfficher: boolean; versionVue: string | null }
export function lireEtatPresentation(): EtatPresentation | null;   // absente, illisible ou stockage refusé → null
export function ecrireEtatPresentation(e: EtatPresentation): void; // stockage plein ou refusé → ignoré
export function versionCourte(v: string): string;                   // « 0.13.0-provisoire » → « 0.13.0 »
export type AffichageLancement = "presentation" | "nouveautes" | "rien";
export function quoiAfficher(etat: EtatPresentation | null, versionApp: string, dejaUtilisateur: boolean, aDesNouveautes: boolean): AffichageLancement;
```

Règles de `quoiAfficher` :
1. `etat` null et `dejaUtilisateur` faux → « presentation ».
2. `etat` null et `dejaUtilisateur` vrai → « nouveautes » si `aDesNouveautes`, sinon « rien » (Q9 = A).
3. `etat.nePlusAfficher` faux → « presentation ».
4. `etat.versionVue` différente de `versionCourte(versionApp)` et `aDesNouveautes` → « nouveautes ».
5. Sinon → « rien ».

`aDesNouveautes` : le `CHANGELOG.md` a une section pour `versionCourte(versionApp)` (§2.7). Dans les cas 2 et 4 sans section, rien ne s'affiche **et rien n'est enregistré** : les nouveautés s'afficheront au premier lancement où la section existe.

`dejaUtilisateur` est vrai si le stockage local contient au moins une clé qui commence par « forge-armory » ou « d2-build-analyzer ».

**Ce qui est enregistré :** à la fermeture de la présentation (« Passer », Échap, « Commencer »), `{ nePlusAfficher: <état de la case>, versionVue: <version courte> }`. À la fermeture des nouveautés : `versionVue` mise à jour, `nePlusAfficher` inchangé. Depuis l'aide (« Revoir la présentation ») : la présentation s'ouvre, et sa case reflète l'état enregistré.

**Où et quand :** dans `DashboardPage.tsx` seulement, une fois au montage, **après** le premier rendu. Rien ne s'ouvre tant que la bannière FA-CNX-01 (session expirée) est affichée : la décision est reprise quand elle disparaît.

### 2.6 Crédits partagés (C3-2)

Nouveau composant **`src/components/ContenuCredits.tsx`** : les deux paragraphes actuels de la fenêtre Crédits (`DashboardPage.tsx`, vers la ligne 1129), **mot pour mot**, plus un troisième : « **Descriptions détaillées des perks** : Clarity (d2clarity.com), affichées telles quelles avec leur crédit, conformément à leurs conditions. » (lien `https://d2clarity.com`).

La fenêtre Crédits du pied de page devient `<Modale titre="Crédits" largeur={480} onFermer=… fermerSurFond><ContenuCredits /></Modale>`. Le bouton « Crédits » du pied de page et son attribut `data-ouvrir-credits` ne changent pas ; `data-credits` passe sur le contenu.

### 2.7 Le `CHANGELOG.md`, source des nouveautés (C3-0, C3-4, C3-5 ; Q8 = A)

- **Rôle** (nouvelle décision d'Ory du 30/12/2026, qui remplace celle du 02/12/2026) : une section par version, à partir de la 0.13.0, écrite pour le joueur. Elle sert à la fois aux notes de la release GitHub (`release.yml`, inchangé), à la fenêtre « Les nouveautés », à la rubrique « Nouveautés de la version » et au bouton « Changelog ». Le détail technique reste au DEVLOG. L'en-tête du fichier est réécrit en C3-0 (Claude).
- **Forme d'une section** : un titre `## v0.13.0 — JJ/MM/AAAA`, puis des intertitres **en gras** (`**…**`, paragraphe seul — précision P1, §10 : le moteur du Changelog ne lit pas `### `) par écran et des puces courtes, au vouvoiement (même style que les notes de la 0.12.0). Les versions les plus récentes en haut.
- **Lecture** (C3-4) : nouveau fichier `src/lib/aide/nouveautes.ts`, fonction pure `sectionChangelog(contenu: string, version: string): string | null` — le texte entre le titre `## v{version}` (suivi d'un espace, d'un tiret ou de la fin de ligne : « v0.13.0 » ne doit pas trouver « v0.13.01 ») et le titre `## ` suivant, sans le titre ; `null` si absent ou vide. Suite `tests/logique/nouveautes.test.ts`.
- **Écriture** : la section `## v0.13.0` est écrite par Claude en C3-5 (livraison), relue par Ory avant le tag.

---

## 3. Périmètre

### 3.0 Découpage en sous-lots (à approuver par Ory)

| Sous-lot | Branche | Contenu | Par |
|---|---|---|---|
| **C3-0** préparation | commit sur `draft-ergonomie` | version `0.13.0-provisoire` (`package.json`, `package-lock.json`) ; cette spec ; ligne INDEX ; entrée DEVLOG ; en-tête du `CHANGELOG.md` (§2.7) | Claude |
| **C3-1** contenu et recherche de l'aide | `draft-ergo-c3-1-contenu-aide` | §2.1, §2.2 ; annexes A et B | Vibe |
| **C3-2** fenêtre d'aide et bouton | `draft-ergo-c3-2-fenetre-aide` | §2.3, §2.6 | Vibe |
| **C3-3** l'aide au bon endroit | `draft-ergo-c3-3-aide-contexte` | §2.4 | Vibe |
| **C3-4** présentation et nouveautés | `draft-ergo-c3-4-presentation` | §2.5 ; ligne de renvoi en tête de `NOTICE.md` | Vibe |
| **C3-5** livraison 0.13.0 | `draft-ergo-c3-5-livraison` | version `0.13.0`, A-TESTER-0.13.0, section `## v0.13.0` du `CHANGELOG.md`, INDEX, DEVLOG, PR de livraison | Claude |

### 3.1 Dans le périmètre (fichiers)

- **C3-1** : `src/data/aide.ts` (nouveau) ; `src/lib/aide/rechercheAide.ts` (nouveau) ; `tests/logique/aide.test.ts` (nouveau : une fiche par code, ids uniques, voirAussi valides, synonymes valides, textes non vides et sans « tu ») ; `tests/logique/recherche-aide.test.ts` (nouveau : normalisation, code FA, synonymes, « tous les mots », ordre, limite 20).
- **C3-2** : `src/components/FenetreAide.tsx`, `src/components/AideContexte.tsx`, `src/components/ContenuCredits.tsx` (nouveaux) ; `src/App.tsx` (pose d'`AideProvider`) ; `src/pages/DashboardPage.tsx` (bouton « ? Aide », fenêtre Crédits en `Modale`) ; `tests/ui/aide.py` et `tests/ui/entree-aide.tsx` (nouveaux) ; `tests/ui/PORTE-RELEASE.txt` (+ `aide`). Tests existants à adapter, assertion équivalente : `tests/logique/charte.test.tsx` (contrôle « le bouton « Fermer » de la fenêtre Crédits est un BoutonEquerre » → le bouton « Fermer » vient de `Modale`, qui utilise `BoutonAction` : vérifier que la fenêtre Crédits passe par `Modale`) ; `tests/logique/changelog.test.ts` (position du bouton « Changelog » à côté de « Crédits », inchangée).
- **C3-3** : `src/components/BlocRepliable.tsx` (prop `aide`) ; les composants des blocs choisis (Q11) : `RechercheManifest.tsx`, `GrilleDoctrine.tsx`, `ResumeBuild.tsx`, `SelecteurArtefact.tsx`, `BlocPartage.tsx`, `BlocContexte.tsx` ; `src/components/MessageDefaut.tsx` ; `tests/logique/codes-defaut.test.tsx` (le lien « En savoir plus » présent sur chaque gravité, le reste du rendu inchangé) ; `src/components/PanneauResultat.tsx` (`BoutonInfoScore`) ; `tests/ui/aide.py` (cas ajoutés) ; `tests/ui/blocs-score.py` (vérifier que la note `aDroite` reste à droite avec le « ? » du contexte).
- **C3-4** : `src/components/PresentationLancement.tsx`, `src/components/FenetreNouveautes.tsx`, `src/lib/presentation.ts`, `src/lib/aide/nouveautes.ts` (nouveaux) ; `src/components/FenetreAide.tsx` (rubrique « Nouveautés de la version ») ; `src/pages/DashboardPage.tsx` (montage) ; `tests/logique/nouveautes.test.ts` (nouveau) ; `src/components/Modale.tsx` (prop `boutonFermer`, Q11 bis ; rendu inchangé sans la prop) ; `NOTICE.md` (une ligne en tête) ; `tests/logique/presentation.test.ts` (nouveau : les 5 règles, `versionCourte`, stockage refusé) ; `tests/ui/presentation.py` et `tests/ui/entree-presentation.tsx` (nouveaux) ; `PORTE-RELEASE.txt` (+ `presentation`). **Les tests d'interface existants** ouvrent l'appli sur un stockage vide : la présentation s'y ouvrirait. Le banc de test (`tests/ui/`) pose donc `forge-armory.presentation.v1` = `{"nePlusAfficher":true,"versionVue":"<version>"}` avant chaque page, **sauf** dans `presentation.py`.

### 3.2 Hors périmètre (explicite — Article V)

- Le **score** et ses moteurs (Article I) ; `codesDefaut.ts` (catalogue et règles d'interprétation inchangés) ; le texte des messages FA- ; `TEXTE_EXPLICATION_SCORE`.
- La **recherche d'objets** (« Trouver un objet », Forge, Legendarium) : l'aide a sa propre recherche.
- Les **titres dessinés** des blocs et les boutons du sélecteur ; aucun visuel nouveau.
- Le **moteur** de la fenêtre « Changelog » (`FenetreChangelog.tsx`) : seul le contenu du fichier change (§2.7).
- Les PR **#58 et #59** : non reprises ; elles seront fermées à la livraison, avec un renvoi vers cette spec (Ory).
- Le smartphone au-delà de « rien ne déborde à 380 px ».

---

## 4. Règles métier et contraintes

- **Article I** : aucun changement de score. Le tableau des poids de l'aide est **lu** dans `POIDS_PILIERS`, jamais recopié.
- **Article II** : aucune écriture chez Bungie ; l'aide et la présentation ne font que lire.
- **Article III** : chaque logique nouvelle a sa suite (`aide`, `recherche-aide`, `presentation`, `nouveautes`).
- **Article V** : un sous-lot = son périmètre §3.1 ; fichiers communs fusionnés, jamais écrasés.
- **Article VI** : maquettes C3-1 et C3-2 validées par Ory (30/12/2026) ; tout déplacement d'interface est listé ici : bouton « ? Aide » ajouté dans l'en-tête, fenêtre Crédits passée à la charte (même contenu, même bouton d'ouverture), lien « En savoir plus » ajouté aux messages FA- et à la bulle ⓘ, « ? » ajouté aux titres de blocs.
- **Article VIII** : aucune dépendance nouvelle (normalisation par `String.prototype.normalize`).
- **Article IX** : séries nouvelles `aide` et `presentation` dans `PORTE-RELEASE.txt`.
- **Article X** : **une seule clé nouvelle**, `forge-armory.presentation.v1` ; aucune clé existante renommée ni modifiée ; rien de nouveau dans les builds enregistrés, exportés ou partagés.
- **Article XI** : chaque décision d'Ory est consignée au DEVLOG du même commit.
- **Textes** : vouvoiement ; termes du jeu en français officiel (« Surcharge d'arme », « orbe de puissance ») ; pas de `window.confirm`, `alert`, `prompt` ; pas d'emoji dans l'aide (le « ℹ️ » de `TEXTE_EXPLICATION_SCORE` est retiré à l'affichage).
- **Accessibilité** : fenêtres par `Modale` (Échap, boucle Tab, focus rendu) ; boutons réels ; cibles d'au moins 22 px ; contraste du texte gris au moins 4,5:1 sur le fond des fenêtres.

---

## 5. Critères d'acceptation (testables)

À cocher sur le **site** (préversion) **et** sur le **`.exe`** 0.13.0-provisoire quand c'est indiqué ; largeurs 1 150 px et 380 px pour les écrans touchés (à 380 px : rien ne se coupe ni ne déborde). Base de `A-TESTER-0.13.0.pdf`.

**C3-1 — contenu et recherche**
1. Une fiche par code FA (34), ids du lexique uniques, « voir aussi » et synonymes valides, aucun « tu » dans les textes. *(CI)*
2. « fabriquée » trouve « Façonnée » en premier avec la phrase du synonyme ; « FA-CNX-02 » trouve sa fiche en premier ; « FA-ZZZ-99 » ne plante pas ; une lettre seule ne donne rien. *(CI)*

**C3-2 — fenêtre et bouton**
3. « ? Aide » est en haut à droite, sous la version du jeu, sur les 5 vues, connecté ou non. *(site, .exe)*
4. La fenêtre s'ouvre sur « Comprendre le score » (sauf réponse contraire à Q11) ; Échap, « Fermer » et le fond la ferment ; le focus revient sur « ? Aide ». *(site, .exe)*
5. Le tableau des poids montre les valeurs de `POIDS_PILIERS` (10/20/15/30/25 en Neutre…). *(CI + site)*
6. La recherche montre les résultats au fil de la frappe, surligne le mot, et « ← Revenir aux rubriques » vide le champ. *(site)*
7. « Crédits » du pied de page ouvre la même fenêtre à équerres, avec Clarity en plus ; « Changelog » ne change pas. *(site, .exe)*
8. À 380 px, le sommaire passe au-dessus du contenu, rien ne déborde. *(site)*

**C3-3 — l'aide au bon endroit**
9. Le « ? » des blocs (liste Q11) ouvre la bonne entrée ; il ne replie pas le bloc ; la note des piliers reste à droite. *(site)*
10. Un message FA- (par exemple FA-RES-01, réseau coupé) montre « En savoir plus », qui ouvre sa fiche. *(site)*
11. Le lien de la bulle ⓘ ferme la bulle et ouvre « Comprendre le score » : une seule fenêtre à l'écran. *(site, .exe)*

**C3-4 — présentation et nouveautés**
12. Premier lancement (stockage vide) : la présentation s'ouvre, avant la connexion ; « Passer » et Échap la ferment ; au lancement suivant, elle ne revient pas (case cochée). *(site, .exe)*
13. Case décochée puis « Passer » : elle revient au lancement suivant. *(site)*
14. Les flèches et « Précédent » / « Suivant » / « Commencer » fonctionnent ; les 6 visuels s'affichent. *(site)*
15. Après changement de version (clé avec une version plus ancienne, section présente dans le `CHANGELOG.md`) : « Les nouveautés » s'ouvre une fois ; « Voir toute la présentation » ouvre l'écran 1. Sans section : rien ne s'ouvre et rien n'est enregistré. *(CI + site)*
15 bis. Un joueur déjà installé (stockage non vide, pas de clé de présentation) voit « Les nouveautés », pas la présentation complète. *(CI + site)*
16. « Revoir la présentation » dans l'aide fonctionne à tout moment. *(site, .exe)*
17. Aucun test d'interface existant ne voit la présentation (banc de test) ; aucune clé de stockage autre que `forge-armory.presentation.v1` n'apparaît. *(CI)*

---

## 6. Vérifications requises (à chaque sous-lot et à la livraison)

- [ ] `npx tsc -b` : 0 erreur
- [ ] `npm run test:logique` : N/N suites, M/M contrôles (suites ajoutées ou modifiées nommées)
- [ ] `npm run build` : OK
- [ ] `node tests/lancer-interface.mjs` : séries touchées vertes ; CI verte (5 parcours, porte `PORTE-RELEASE.txt` avec les séries nouvelles)
- [ ] Instantanés R (recherches) et O (optimisations) : identiques (ce lot n'y touche pas)
- [ ] `git diff origin/draft-ergonomie...HEAD --stat` limité au périmètre du sous-lot (Article V)
- [ ] Captures avant / après dans la branche `captures`, dossier `pr-NNN/`, à 1 150 et 380 px
- [ ] Converge « Convergé » avant le test d'Ory
- [ ] Validation chiffrée d'Ory (A-TESTER-0.13.0) consignée au DEVLOG ; ligne INDEX ; version `0.13.0` dans `package.json` (PR de livraison)

---

## 7. Clarifications (étape Clarify)

### Tour du 2026-12-30 — maquettes (réponses d'Ory : « A » aux 7 questions)

Voir §1.2.

### Tour du 2026-12-30 — spec (réponses d'Ory le 30/12/2026 : « A » aux 4 questions)

| # | Question | Réponse | Touche |
|---|---|---|---|
| Q8 | D'où viennent « Les nouveautés de la version » ? | **A** : du `CHANGELOG.md`, qui reçoit une section par version dès la 0.13.0 et devient la source unique (notes de release, fenêtre « Les nouveautés », rubrique, bouton « Changelog ») ; remplace la décision du 02/12/2026 | §2.3, §2.5, §2.7 |
| Q9 | Les joueurs qui ont déjà l'appli | **A** : « Les nouveautés », qui proposent « Voir toute la présentation » | §2.5 |
| Q10 | Le lexique (annexe A) | **A** : relu par Ory le 30/12/2026 ; 3 définitions corrigées, 2 validées telles quelles (détail en tête de l'annexe A) | annexe A |
| Q11 | Les « ? » des blocs, et la rubrique d'arrivée | **A** : les 6 blocs du tableau §2.4, arrivée sur « Comprendre le score » | §2.3.3, §2.4 |
| Q11 bis | (technique, tranché par Claude) | la `Modale` gagne une prop `boutonFermer?: ReactNode` pour mettre « Passer la présentation » à la place de « Fermer », sans rien changer quand la prop est absente | §2.5 |

---

## 8. Checklist de la spec

Résultat de `templates/CHECKLIST-spec.md`, passé par Claude le 30/12/2026 après le tour de Clarify.

**Complétude** — [x] objectif côté joueur (§1) · [x] chaque comportement a un critère (§2.1–2.2 → 1–2 ; §2.3 → 3–8 ; §2.4 → 9–11 ; §2.5 → 12–15 bis, 17 ; §2.6 → 7 ; §2.7 → 15) · [x] textes du lexique relus par Ory (Q10, 30/12/2026).
**Clarté** — [x] textes affichés écrits mot pour mot, au vouvoiement (rubriques, écrans, fiches, messages vides) · [x] tailles (900, 760, 620 px ; 22 px ; 1 150 / 700 / 380 px).
**Cohérence** — [x] chaque fichier de §2 est dans §3.1 · [x] numéros de sous-lots et branches identiques en §3.0, §3.1, §5 · [x] écarts avec le cadrage et les maquettes listés (§1.2, §1.4).
**Constitution** — [x] Article I (poids lus, jamais recopiés) · [x] Article II (aucune écriture) · [x] Article III (4 suites nouvelles) · [x] Article VIII (aucune dépendance) · [x] Article X (une clé nouvelle, déclarée).
**Testabilité** — [x] banc de test qui neutralise la présentation dans les séries existantes (§3.1, risque n° 1) · [x] cas limites : stockage refusé, section absente, code FA inconnu, requête d'une lettre.

---

## 9. Risques et points d'attention

- **La présentation dans les tests** : sans la clé posée par le banc de test, elle s'ouvrirait dans toutes les séries d'interface et les ferait échouer. C'est le premier point à vérifier en C3-4.
- **Le texte qui vieillit** : l'aide décrit l'appli d'aujourd'hui. Toute spec future qui change un écran décrit dans l'aide doit le dire au §3.1 et mettre l'aide à jour (règle à porter dans l'Article XIV).
- **Le tableau des poids** : lu dans le code, il suit tout changement de pondération sans relecture.
- **`MessageDefaut` est partout** : le lien « En savoir plus » apparaît dans tous les messages FA- d'un coup ; `codes-defaut.test.tsx` et les captures doivent le montrer pour les trois gravités. Les séries `parcours-connexion`, `transfert` et `transfert-details` affichent des messages FA- : elles doivent rester vertes sans changement.
- **Le `.exe`** : les liens externes (GitHub, Clarity) doivent s'ouvrir dans le navigateur, pas dans la fenêtre de l'appli (même mécanisme que les liens actuels des Crédits).

---

## 10. Précisions et corrections intégrées à la livraison (31/12/2026)

Écarts entre le texte des §2 à §9 et le code livré, tous relus et acceptés pendant les relectures de PR ; ce paragraphe fait foi en cas de doute.

- **P1 — intertitres du CHANGELOG** (C3-4) : paragraphes en gras suivis de puces, pas `### ` (le moteur `analyserChangelog` ne lit pas ce niveau de titre ; `changelog.ts` et `FenetreChangelog.tsx` non modifiés pour cela). §2.7 corrigé.
- **P2 — qui porte les fenêtres** (C3-4) : le fournisseur `AideProvider` porte l'aide, la présentation, les nouveautés et le Changelog ouvert depuis l'aide, une seule fenêtre à la fois, pour que leurs liens marchent partout ; seul `DashboardPage` décide, une fois, de ce qui s'ouvre au lancement (jamais pendant une session expirée).
- **P3 — « déjà utilisateur »** (C3-4) : `estDejaUtilisateur` cherche une clé de stockage aux préfixes `forge-armory` ou `d2-build-analyzer`, en excluant exactement `forge-armory.presentation.v1` ; faux si le stockage refuse.
- **Titres des résultats de la recherche** (C3-1) : un terme du lexique a pour titre le terme et pour origine « Lexique » ; une fiche a pour titre son message (avec `{N}`, `{M}`, `{compte}` et `{raison}` remplacés par « … ») et pour origine « Que faire si… » ; le score a pour titre et origine « Comprendre le score ».
- **Banc de test** (C3-5) : `changelog=vide` dans l'URL de la série `presentation` injecte un CHANGELOG sans section pour la version, afin que les contrôles « sans nouveautés » ne dépendent pas du vrai fichier.
- **Corrections après la chasse aux bugs de Vibe** (PR #175) : le Changelog ouvert depuis l'aide se rend dans `document.body` au niveau 1100, au-dessus de la fenêtre d'origine ; « Commencer » et « C'est noté » portent la classe `fa-eq--actif` au lieu de `aria-pressed` ; le message « Aucun résultat » coupe une requête très longue.
- **Correction de la recette d'Ory** (PR #176) : tableau des poids, colonnes des contextes élargies (12 %) et en-têtes sans coupure en plein mot (« Roaming » était sur deux lignes). Le tableau à 380 px reste au chantier smartphone.

---

## Annexe A — Lexique (relu par Ory le 30/12/2026 : Q10)

Ordre d'affichage : alphabétique sur le terme. Textes exacts. Corrections d'Ory du 30/12/2026 : « Surcharge d'arme » validée ; « Palier » remplacé par « Statistiques d'armure » (« Les bonus de stats sont au-dessus de 100 pts ») ; « Archétype » validé ; « Perk amélioré » complété (« un nombre qui varie en fonction du palier de l'arme (T1 à T5) ») ; « Orbe de puissance » complété (« Le reste des effets dépend des mods insérés dans les armures »).

| id | Terme | Définition | Voir aussi |
|---|---|---|---|
| `archetype` | Archétype (armure) | « Famille d'une pièce d'armure qui fixe ses deux statistiques principales (par exemple Mitrailleur ou Parangon). L'optimiseur d'armures indique l'archétype à chercher quand il manque une pièce. » | `statistiques` |
| `artefact` | Artefact | « Objet de saison qui débloque des perks pour tous vos personnages. Le pilier « 3. Artefact » regarde si les perks choisis servent votre build. » | `doctrine` |
| `aspect` | Aspect | « Choix majeur d'une sous-classe : il change son fonctionnement et ouvre des emplacements de fragments. » | `doctrine`, `fragment` |
| `contexte` | Contexte du build | « Neutre, PvE Roaming, PvE DPS ou PvP : il règle le poids de chaque pilier dans le score global, et celui de chaque statistique. » | `ponderation` |
| `doctrine` | Doctrine | « Dans Forge Armory, l'ensemble sous-classe, super, aspects et fragments. Elle se compose dans le bloc « Doctrine et Élément ». » | `aspect`, `fragment` |
| `donnees-jeu` | Données du jeu | « Le fichier que Bungie publie avec tous les objets du jeu (le « Manifest »). L'appli le télécharge une fois, environ 200 Mo, et le met à jour quand Bungie en publie un nouveau. » | — |
| `etiquettes-recherche` | Étiquettes de recherche | « Pour affiner « Trouver un objet » : perk: (une perk), élément: (un élément), source:, type:, + devant un mot obligatoire, - devant un mot exclu, et des guillemets pour une phrase exacte. Chaque critère devient une étiquette qu'on retire d'un clic. » | `faconnee` |
| `faconnee` | Façonnée | « Arme créée à partir d'un schéma : vous choisissez ses perks colonne par colonne à la table de façonnage, et elle progresse en niveau quand vous l'utilisez. L'appli la repère par l'icône du jeu. » | `perk-ameliore` |
| `fragment` | Fragment | « Petit bonus de sous-classe, placé dans les emplacements ouverts par les aspects. » | `aspect` |
| `load-out` | Load-out | « Un build enregistré dans l'appli : vous le retrouvez dans l'onglet Load-outs ou le tiroir à droite, le rechargez dans Mon Build, l'équipez en jeu ou l'exportez. » | — |
| `orbe-puissance` | Orbe de puissance | « Orbe lâché par certains effets ; le ramasser recharge votre super. Ses autres effets dépendent des mods de vos armures. » | `surcharge-arme` |
| `statistiques` | Statistiques d'armure | « Chaque statistique d'armure va de 0 à 200. Au-delà de 100 points, elle apporte en plus un bonus. L'optimiseur cherche les pièces qui approchent les valeurs que vous visez. » | `archetype` |
| `perk-ameliore` | Perk amélioré | « Version renforcée d'une perk, sur les armes façonnées et sur les armes à palier (T1 à T5) : le nombre de perks améliorées dépend du palier de l'arme. » | `faconnee` |
| `piece-maitresse` | Pièce maîtresse | « Arme ou armure améliorée au maximum (« masterwork ») : elle gagne des statistiques. L'optimiseur peut supposer que toutes vos pièces le sont. » | `statistiques` |
| `ponderation` | Pondération personnalisée | « Vos propres poids pour les cinq piliers, total de 100 % : ils remplacent ceux du contexte dans le score global seulement. » | `contexte` |
| `simule` | Simulé (en doré) | « Ce que vous essayez dans l'appli sans le changer en jeu : perks, mods, ajustements. Tout ce qui est simulé est marqué en doré ; « Revenir au roll réel » annule. Rien n'est modifié dans le jeu tant que vous n'avez pas confirmé une action dans une fenêtre dorée. » | `load-out` |
| `surcharge-arme` | Surcharge d'arme | « Effet qui augmente les dégâts des armes d'un élément donné pendant un temps. » | `orbe-puissance` |
| `verbe` | Verbe d'élément | « Effet de sous-classe nommé par le jeu (Brûlure, Gel, Rebond…). Le pilier « 4. Effets du Build » regarde quels effets votre build déclenche et s'ils s'enchaînent. » | `doctrine` |

---

## Annexe B — Fiches « Que faire si… » (brouillon de Claude)

`pourquoi` et `queFaire`, textes exacts. Le message, « ce qui n'a pas bougé » et l'action viennent de `CATALOGUE_FA`.

| Code | Pourquoi | Que faire |
|---|---|---|
| FA-CNX-01 | « Bungie limite la durée d'une connexion ; passé ce délai, l'appli ne peut plus lire votre compte. » | « Cliquez sur « Se reconnecter ». Votre build en cours vous attend au retour. » |
| FA-CNX-02 | « La page de connexion de Bungie a été fermée ou n'a pas répondu. » | « Cliquez sur « Réessayer » et terminez la connexion sur bungie.net. » |
| FA-CNX-03 | « Le lien de retour de Bungie a déjà servi ou a expiré. » | « Relancez la connexion depuis l'appli, sans réutiliser une ancienne page. » |
| FA-CNX-04 | « Ce compte Bungie n'est relié à aucun compte Destiny 2. » | « Vérifiez sur bungie.net que vous êtes connecté avec le bon compte, ou reliez-y votre plateforme de jeu. » |
| FA-CNX-05 | « Votre compte Bungie est relié à plusieurs comptes Destiny ; l'appli en choisit un. » | « Rien à faire si c'est le bon. Sinon, vérifiez vos comptes reliés sur bungie.net. » |
| FA-CNX-06 | « Cette copie de l'appli a été fabriquée sans ses réglages Bungie. » | « Téléchargez la dernière version depuis la page des versions du projet. » |
| FA-RES-01 | « L'appli n'arrive pas à joindre les serveurs de Bungie. » | « Vérifiez votre connexion Internet, puis cliquez sur « Réessayer ». Si elle fonctionne, attendez un peu : les serveurs de Bungie ont peut-être un souci. » |
| FA-RES-02 | « Bungie a mis ses services en maintenance. » | « Réessayez plus tard ; le compte Bungie Help sur les réseaux annonce la fin des maintenances. » |
| FA-RES-03 | « L'appli a envoyé trop de demandes en peu de temps. » | « Attendez quelques secondes, puis cliquez sur « Réessayer ». » |
| FA-RES-04 | « Les serveurs du jeu ne répondent pas, souvent pendant une mise à jour de Destiny. » | « Réessayez dans quelques minutes. » |
| FA-RES-05 | « Bungie a renvoyé une réponse que l'appli ne sait pas lire. » | « Réessayez ; si le message revient, copiez le détail technique pour le signaler. » |
| FA-MAN-01 | « Sans les données du jeu, l'appli ne peut afficher ni nommer les objets. » | « Cliquez sur « Charger les données du jeu » ; le téléchargement ne se fait qu'une fois. » |
| FA-MAN-02 | « Le téléchargement des données du jeu a été coupé. » | « Cliquez sur « Relancer » ; il reprend depuis le début. » |
| FA-MAN-03 | « Le fichier reçu est incomplet ou abîmé. » | « Cliquez sur « Retélécharger ». » |
| FA-MAN-04 | « Le stockage de votre navigateur ou de votre disque est plein. » | « Libérez de la place (fichiers, cache du navigateur), puis rechargez l'appli. » |
| FA-MAN-05 | « Bungie a publié de nouvelles données du jeu. » | « Rien à faire : l'appli les télécharge toute seule. » |
| FA-MAN-06 | « Les données du jeu enregistrées sur cet appareil sont abîmées. » | « Rien à faire : l'appli les reconstruit toute seule. » |
| FA-INV-01 | « L'objet a été déplacé ou démantelé en jeu depuis le dernier chargement. » | « Cliquez sur « Actualiser l'inventaire », puis recommencez. » |
| FA-INV-02 | « L'emplacement de destination (personnage ou Coffre) est plein. » | « Faites de la place en jeu ou dans l'appli, puis cliquez sur « Réessayer ». » |
| FA-INV-03 | « Le jeu interdit de transférer un objet porté. » | « Équipez-en un autre sur ce personnage, puis transférez celui-ci. » |
| FA-INV-04 | « L'objet attend au Courrier, où l'appli ne peut pas le prendre. » | « Récupérez-le auprès du Courrier en jeu, puis rechargez l'inventaire. » |
| FA-INV-05 | « Le jeu n'autorise qu'une arme exotique et une armure exotique équipées à la fois. » | « Retirez l'autre exotique de la même catégorie, puis recommencez. » |
| FA-INV-06 | « Le build demande une classe que vous n'avez sur aucun personnage. » | « Choisissez un build de l'une de vos classes. » |
| FA-INV-07 | « Un transfert passe par le Coffre en deux étapes ; la seconde n'a pas abouti. » | « Cliquez sur « Finir le transfert » : l'objet est en sécurité dans le Coffre. » |
| FA-INV-08 | « Certains objets sont liés à un personnage. » | « Rien à faire : il ne peut être utilisé que par ce personnage. » |
| FA-JEU-01 | « Une partie des pièces n'a pas pu être équipée. » | « Cliquez sur « Voir le détail » pour savoir lesquelles et pourquoi. » |
| FA-JEU-02 | « Le jeu refuse les changements d'équipement en pleine activité. » | « Passez en orbite ou dans une zone sociale, puis recommencez. » |
| FA-JEU-03 | « Bungie a refusé ce changement et en donne la raison. » | « Lisez la raison indiquée ; rien d'autre n'a été modifié. » |
| FA-JEU-04 | « Les mods choisis coûtent plus d'énergie que la pièce n'en a. » | « Retirez un mod : le score ignore ceux qui dépassent. » |
| FA-STO-01 | « Le stockage de ce navigateur est plein. » | « Exportez vos builds pour les garder, puis supprimez ceux qui ne servent plus. » |
| FA-STO-02 | « Ce navigateur (souvent en navigation privée) refuse l'enregistrement local. » | « Ouvrez l'appli dans une fenêtre normale, ou exportez vos builds avant de fermer. » |
| FA-STO-03 | « Le fichier choisi n'a pas le format d'un build Forge Armory. » | « Choisissez un fichier exporté par Forge Armory (.json). » |
| FA-STO-04 | « Sur le site, vos builds sont enregistrés dans ce navigateur seulement. » | « Exportez-les de temps en temps : vider le cache du navigateur les effacerait. » |
| FA-APP-00 | « L'appli a rencontré une erreur qu'elle ne sait pas nommer. » | « Rien n'a été modifié en jeu. Copiez le détail pour le signaler sur la page du projet. » |
