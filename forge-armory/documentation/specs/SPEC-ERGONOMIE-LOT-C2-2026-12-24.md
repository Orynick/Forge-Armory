# SPEC — ergonomie-lot-c2

**Date :** 2026-12-24
**Statut :** **validée** par Ory le 24/12/2026 (« Je valide la SPEC. »), après Analyze, Converge, Tasks (découpage approuvé le 24/12, « 1 »), Clarify (§7, 7 réponses) et Checklist (§8) du même jour. Plus aucun `[À CLARIFIER]`. Une fois validée par Ory, cette spec fait foi. C'est la spec détaillée de la partie **C2** du lot C ; elle suit la spec de cadrage `SPEC-ERGONOMIE-LOT-C-2026-12-19.md` (règles communes §4, critères communs §5), qui reste le cadre. Ce document ne répète pas le cadre, il l'applique, et il le **corrige** là où les maquettes et les décisions d'Ory du 24/12 l'ont changé (§1.2).
**Branches :** branche d'intégration `draft-ergonomie`, remise à jour sur `main` (C2-0) ; une branche et une PR par sous-lot vers `draft-ergonomie` (`draft-ergo-c2-<n>-<slug>`, tableau §3.0) ; recette sur la préversion ; PR de livraison puis PR finale vers `main`. Captures de relecture : branche `captures`, dossier `pr-NNN/` (méthode, décision d'Ory du 22/12/2026).
**Version de l'appli à la rédaction :** 0.11.1 (`main` = `3171b6f`, 24/12/2026). `draft-ergonomie` = `0f5ffc4`, en retard de 12 commits sur `main`, aucun commit d'avance.
**Version visée :** **0.12.0** (`0.12.0-provisoire` pendant la recette) — décision d'Ory du 19/12/2026 (cadrage, Clarify tour 1, réponse 1). Justification à écrire au DEVLOG : version mineure, car la Forge, la recherche et l'optimiseur changent d'écran.
**Codeur :** Vibe. **Relecture et Converge :** Claude. **Recette :** Ory, sur la préversion ; Claude fait les cases testables dans Chrome.
**Références :** cadrage du lot C (§2 C-A, C-B, C-E ; §3) ; canevas « Forge Armory — audit ergonomique », page « Lot C2 — maquettes » : C2-1 Explorateur, C2-1 bis Variantes et états, C2-2 Explorateur compact, C2-3 Optimiseur fusionné, et les trois aperçus de questions (Q1 boutons, Q2 Doctrine, Q3 syntaxe) ; TODO §0 (ajouts de la recette du lot B et de C1).

---

## 0. Mode d'emploi pour le codeur

1. **Ordre imposé** : C2-0, C2-1, C2-2, C2-2 bis, puis C2-3 à C2-9b dans l'ordre du tableau §3.0, **une PR à la fois**, chacune partie de `draft-ergonomie` à jour. C2-10 (livraison) est fait par Claude.
2. Pour chaque sous-lot, Claude fournit un fichier `TACHES-ERGONOMIE-LOT-C2-<n>-<date>.md` (comme pour C1) : il fait foi pour le détail du sous-lot, dans le cadre de cette spec.
3. **Numéros de ligne indicatifs** : retrouvez l'endroit par le texte cité. Si le texte est introuvable, **arrêtez-vous** et signalez-le dans la PR.
4. **Textes entre « »** : au caractère près (majuscules, espaces insécables avant « : », apostrophe typographique ’ seulement là où elle est écrite).
5. **Hors périmètre interdit** (Article V) sauf justification écrite dans la PR.
6. **Ne jamais affaiblir une assertion de test.** Un test qui vise un écran retiré est **adapté au nouvel écran avec une assertion équivalente**, et nommé dans la PR (liste §3.1).
7. Chaque changement porte un commentaire bilingue : `// FR : ⚠️ CHANGÉ (JJ/MM/AAAA, ergonomie lot C2, C2-<n>) - …` puis `// EN: …`.
8. Le site et le `.exe` utilisent le même code React : rien de spécifique à l'un ou à l'autre dans ce lot.
9. Tant qu'un `[À CLARIFIER]` touche votre sous-lot, **ne codez pas cette partie**.

---

## 1. Objectif

**Trouver un objet de la même façon partout — dans la Forge, au-dessus de Mon Build, dans le Legendarium et dans Accomplissements — et optimiser ses armures avec un seul outil, sans changer ce que l'appli trouve et propose aujourd'hui.**

### 1.1 Ce que le joueur gagne

- **La Forge** n'a plus six boutons mêlés : deux groupes indépendants, **Où** (Collection, Inventaire, Souhaits) et **Quoi** (Armes, Armures). Changer l'un ne touche plus l'autre. Elle s'ouvre sur son inventaire quand il est chargé.
- **Une seule zone de recherche** au lieu de deux (nom et perks), avec la même écriture partout : `perk:`, `élément:`, `+` obligatoire, `-` exclu, `"phrase exacte"`. Les critères deviennent des étiquettes qu'on retire d'un clic.
- **Des filtres à la charte** (boutons à équerres, menus à puces) au lieu des menus du navigateur.
- **Au-dessus de Mon Build**, un seul bloc « Trouver un objet » remplace « Recherche dans le Manifest » et « Mon Inventaire ».
- **Un seul optimiseur d'armures**, à deux modes, ouvert depuis Mon Build.

### 1.2 Ce qui change par rapport au cadrage (décisions d'Ory du 24/12/2026)

| Cadrage du 19/12 | Décision du 24/12 | Source |
|---|---|---|
| Où : « Tout le jeu / Mes objets / Souhaits » (boutons écrits) | Où : **Collection / Inventaire / Souhaits**, avec les **boutons dessinés** actuels (option A) | aperçu Q1 |
| Quoi : Armes / Armures / **Doctrine** | Quoi : **Armes / Armures**. La Doctrine reste dans le Build Analyzer | aperçu Q2 |
| Legendarium et Accomplissements : syntaxe commune « dans C2, ou plus tard ? » | **Dans C2** | aperçu Q3 |
| Recherche dans le Manifest : toutes catégories | **Seulement armes et armures**. Les autres catégories (aspects, fragments, mods, quêtes…) sont **retirées** du Build Analyzer : les aspects et les fragments se choisissent dans la grille de la Doctrine | réponse « 1 » du 24/12 |
| Optimiseur : interface de base, exotique, masterwork, « Enregistrer comme build simulé » à trancher | Base : **l'Optimiseur de la Forge** (vue modèle). Exotique : « Au choix de l'outil », « Celle de Mon Build », **« Un précis… »**, « Aucune ». **« Énergie libre » retirée.** **« Supposer masterwork » dans les deux modes.** **« Enregistrer comme build simulé » gardé.** | réponses du 24/12 |
| « Équiper et Transférer restent dans Détails » | Seul **« Transférer vers »** passe dans la fenêtre Détails (§2.6) : la fenêtre n'a pas de bouton « Équiper » par objet aujourd'hui, et ce lot n'en ajoute pas | Converge n° 4 |

### 1.3 Renvoyé à plus tard

- **C3 (0.13.0)** : présentation au lancement, menu d'aide « ? », lexique (dont les marques « simulé »).
- **Après le lot C** : données du jeu allégées, chantier « performance », chantier smartphone (Optimiseur et Legendarium à 380 px), Article XIV.
- **Nouvelles fonctionnalités** (souhait en vente, tri du coffre…) : après le chantier ergonomie.

### 1.4 Converge — écarts trouvés entre la demande, les maquettes et le code

Relevé de Claude du 24/12/2026 sur `main` = `3171b6f`. Chaque écart est traité dans la section indiquée.

| # | Écart | Traitement |
|---|---|---|
| 1 | **Le Legendarium accepte déjà `+`, `-` et les guillemets** depuis le 22/10/2026 (`parserRecherche`, `src/lib/legendarium/modele.ts` l. 782). L'aperçu Q3 disait à tort « cherche un mot simple » (erreur de Claude). Ce que C2 apporte au Legendarium : les étiquettes, `rubrique:`, la règle commune des mots libres et la même ligne d'aide | §2.8 |
| 2 | **Quatre règles différentes pour les mots libres** : Collection = chaque mot doit être présent (`filtrerArmes`, l. 152) ; Inventaire = la phrase entière telle quelle (`InventaireArmes.tsx` l. 159) ; Legendarium et Accomplissements = **au moins un** mot (`correspondRecherche`) ; Recherche dans le Manifest = texte complet, en français et en anglais | Clarify Q1, Q2 : **tous les mots**, cherchés dans le nom, le type, l'archétype et les noms des perks (§2.1, §2.4) |
| 3 | **Les Souhaits ne contiennent que des armes** (`src/lib/souhaits/stockage.ts`). La maquette C2-1 bis parlait d'« armures souhaitées » | Clarify Q4 : « Armures » grisé (§2.3) |
| 4 | **La fenêtre Détails n'a pas de bouton « Équiper »** par objet (`FenetreDetailsPiece.tsx`) ; « Transférer vers » est dans les lignes de Mon Inventaire (`BoutonTransfert`) | §2.6 |
| 5 | **Les deux optimiseurs n'ont pas le même moteur.** Celui de la Forge (`optimiserArmures`) règle les mods et les ajustements de chaque pièce ; celui de build (`optimiserBuild`) choisit des pièces sur leurs stats lues, avec l'hypothèse masterwork et des groupes par exotique, **sans régler de mods**. La maquette C2-3 montrait des réglages de mods en mode « minimums » | Clarify Q3 : chaque mode garde son moteur (§2.9) |
| 6 | **La Forge est démontée quand on la quitte** (`DashboardPage.tsx` l. 811 : `vue === "forge" && <PageForge …>`). Pour qu'elle « rouvre sur votre dernier choix », ce choix doit être gardé au-dessus d'elle | Clarify Q6 : pendant la session, dans `DashboardPage` (§2.3) |
| 7 | **`RechercheManifest.tsx` charge aussi les données du jeu** (`onManifestCharge`, étapes, mise à jour automatique, anglais). Le fichier reste ; seule sa partie « recherche » disparaît | §2.7 |
| 8 | **Mon Build a deux boutons pour deux optimiseurs** : « Optimiseur » sous les stats (ouvre la Forge, `ResumeBuild.tsx` l. 994) et « Optimiser le build » (ouvre `/optimiseur`, l. 713) | Clarify Q5 : les deux ouvrent l'optimiseur fusionné (§2.9) |
| 9 | **`draft-ergonomie` a 12 commits de retard** sur `main` | C2-0 |
| 10 | **Le mot « Source » sert à deux choses** : dans la Collection, « Collections du jeu / hors / tout » (`CollectionArmes.tsx` l. 139) ; dans la recherche du Manifest, l'activité d'origine (`source:raid`). Le filtre « Source » de l'explorateur est l'activité (maquette C2-1) ; l'autre passe dans « Plus de filtres » sous le nom « Définitions » | §2.4 |
| 11 | **Le filtre de source est un menu** dans la recherche du Manifest depuis le 19/10/2026 (`RechercheManifest.tsx` l. ≈ 187–200 et 405 : `jointureSource`, `matchesSourceFilter`) ; le texte d'attente cite encore « source:raid », mais la syntaxe tapée n'est plus lue. **Corrigé le 24/12/2026** après la relecture de la PR #142 (C2-0) : la première version de ce tableau disait à tort que le préfixe existait | §2.1 : `source:` est un raccourci nouveau vers ce menu |
| 12 | **La molette au-dessus d'une bulle de perk** fait défiler la page derrière la fenêtre Détails (TODO §0, vu en recette de C1) : c'est un **bug**, traité en sous-lot dédié | §2.2 bis |

---

## 2. Comportement attendu (verrouillé à la validation)

### 2.1 Le moteur de recherche commun (C2-1)

**Nouveau module** `src/lib/recherche/requete.ts`, pur (sans React), testé dans `tests/logique/recherche-requete.test.ts`.

```ts
/** FR : critères écrits « clé: valeur ». Chaque endroit dit lesquels il accepte. / EN: "key: value" criteria. */
export type CleCritere = "perk" | "element" | "type" | "source" | "effet" | "rubrique";
export interface Critere { cle: CleCritere; valeur: string; exclu: boolean }
/** FR : la requête de l'explorateur : celle du Legendarium (inchangée) + les critères. / EN: Legendarium query + criteria. */
export interface RequeteExplorateur extends RequeteRecherche { criteres: Critere[] }
export type RegleMots = "tous" | "un";
export function analyserRequete(texte: string, clesPermises: readonly CleCritere[]): RequeteExplorateur;
export function correspondTexte(haystack: string, r: RequeteRecherche, respecterCasse: boolean, regle: RegleMots): boolean;
/** FR : la liste des étiquettes à afficher, dans l'ordre de saisie, et le texte qui reste. / EN: tags to display. */
export function etiquettesDe(r: RequeteExplorateur): Array<{ id: string; libelle: string; genre: "critere" | "obligatoire" | "exclu" | "exacte" }>;
export function retirerEtiquette(texte: string, id: string, clesPermises: readonly CleCritere[]): string;  // mêmes clés qu'à analyserRequete (correction du 24/12, relecture de la PR #143)
```

- **`parserRecherche`, `requeteVide` et `correspondRecherche` déménagent** dans ce module. `src/lib/legendarium/modele.ts` les **réexporte** (`export { … } from "../recherche/requete"`), pour que `sceaux.ts`, `surlignage.ts` et les tests existants gardent leurs imports.
- **Écriture des critères** : `perk:`, `élément:` (aussi `element:`), `type:`, `source:`, `effet:`, `rubrique:`, sans tenir compte des majuscules ni des accents. Une espace est permise après les deux-points (« perk: Frénésie » = « perk:Frénésie »). La valeur va jusqu'à l'espace suivante, ou entre guillemets (`perk:"Main de maître"`). Un `-` devant exclut (`-élément:Stase`). Une clé non permise à cet endroit reste du **texte libre** (jamais d'erreur).
- **Valeurs** : `élément:` accepte les noms français des éléments (Cinétique, Solaire, Cryo-électrique, Abyssal, Stase, Filobscur), sans accents ni majuscules exigés ; `type:` accepte les types d'arme affichés aujourd'hui (« Fusil à pompe »…) ; `perk:` accepte un nom de perk (les mêmes clés normalisées que le champ « Perks » actuel, `indexPerksArmes.ts`) ; `source:` est un **raccourci nouveau** vers le filtre « Source » : mêmes valeurs que le menu Source actuel de la recherche du Manifest, même application (`jointureSource`, `matchesSourceFilter`), sans réécrire ces fonctions (correction du 24/12/2026, §1.4 n° 11).
- **Mots libres** (décision d'Ory du 24/12, Clarify Q1) : **l'objet doit contenir chacun des mots**, où qu'ils soient dans son texte et dans n'importe quel ordre (`regle = "tous"`), **partout** : Forge, « Trouver un objet », Legendarium, Accomplissements. Le Legendarium et Accomplissements, qui prenaient « au moins un mot », changent donc de règle. `regle = "un"` reste dans le module pour les tests d'instantané (ancienne règle) ; aucun écran ne l'utilise.
- **Étiquettes** : chaque critère, chaque `+mot`, chaque `-mot` et chaque `"phrase"` devient une étiquette ; les mots libres restent écrits dans le champ.
- **Tests (rouges avant C2-1, verts après)** : analyse des six clés, valeur entre guillemets, clé exclue, clé non permise gardée en texte libre, accents et majuscules, `+`, `-`, guillemets français « », guillemet non fermé toléré (comportement actuel), `retirerEtiquette` qui rend le texte sans l'étiquette, et **tous les contrôles actuels de `legendarium-modele.test.ts` et `sceaux.test.ts` qui restent verts sans modification**. En C2-1, la règle « au moins un mot » du Legendarium et d'Accomplissements **ne change pas** (`correspondRecherche` est déplacé tel quel) ; elle passe à « tous les mots » en **C2-7 et C2-8**, où les contrôles qui vérifient « au moins un mot » sont nommés dans la PR et réécrits sur la nouvelle règle, sans en retirer aucun (calendrier précisé le 24/12/2026, relecture de la PR #143).

### 2.2 Les pièces de la charte (C2-2)

Trois composants nouveaux dans `src/components/charte/`, styles dans `src/styles/charte.css` (équerres et couleurs existantes, aucune couleur nouvelle) :

| Composant | Rôle | Comportement |
|---|---|---|
| `MenuChoix.tsx` | remplace un `<select>` | Bouton à équerres « Libellé ▾ » ; quand une valeur autre que « tous » est choisie, il affiche « Libellé : Valeur » et s'allume en cyan (même cyan que la sélection actuelle). Ouvert : liste de **puces** (cartes à équerres de la Doctrine, en petit). Choix simple ou multiple selon la prop `multiple`. Échap ou clic ailleurs ferme ; flèches ↑ ↓ et Entrée au clavier ; focus rendu au bouton à la fermeture. En choix multiple, une ligne « Tout désélectionner » en bas. `data-menu-choix="<id>"`, `aria-haspopup="listbox"`, `aria-expanded`. |
| `ChampRecherche.tsx` | zone de recherche à étiquettes | Champ texte, étiquettes posées devant le texte (`× ` à droite de chacune, `aria-label="Retirer le critère <libellé>"`), ligne d'aide sous le champ. Suggestions sous le champ quand on tape une clé suivie d'au moins 2 lettres (`perk:fr…`) : choisir une suggestion pose l'étiquette. Retour arrière dans un champ vide retire la dernière étiquette. `data-champ-recherche=""`. |
| `PlusDeFiltres.tsx` | le bouton « Plus de filtres ▾ » et son panneau | Panneau sous la rangée de filtres, lignes « Nom du filtre : puce · puce · puce ». Mêmes règles de clavier et de fermeture que `MenuChoix`. |

- **Les autres menus du navigateur** passent à `MenuChoix` dans ce même sous-lot (décision d'Ory du 19/12, Clarify C1 n° 1) : barre de recherche des Load-outs (`BarreRechercheLoadouts.tsx`), choix du contexte (`BlocContexte.tsx`), choix du personnage de Mon Build (`ResumeBuild.tsx`), choix de l'artefact (`SelecteurArtefact.tsx`), tri d'Accomplissements (`VueAccomplissements.tsx`), perk visée d'un souhait (`Souhaits.tsx`, colonne « — sans souhait — »). Mêmes valeurs, mêmes libellés, même effet ; seul l'aspect change. Les menus des écrans qui disparaissent plus loin (Forge, Mon Inventaire, Recherche dans le Manifest, Optimiseur) ne sont **pas** convertis ici : ils partent avec leur écran.
- **Test UI** nouveau `tests/ui/menu-choix.py` (+ `entree-menu-choix.tsx`) : ouverture, choix simple, choix multiple, « Tout désélectionner », Échap, clic ailleurs, clavier ↑ ↓ Entrée, focus rendu ; plus les six endroits convertis (le choix change bien la valeur). Ajouté à `PORTE-RELEASE.txt`.

### 2.2 bis Bug : la molette au-dessus d'une bulle de perk (C2-2 bis, en « Bug fix »)

- Fiche `documentation/bugs/BUG-MOLETTE-BULLE-<date>.md` (méthode §6) : relevé, **cause prouvée** (hypothèse de la TODO : la bulle est rendue dans `document.body`, hors de la fenêtre Détails, donc la molette défile la page), test rouge, correctif limité à la cause, ligne de `bugs/INDEX.md` « diagnostiqué → corrigé → vérifié ».
- **Attendu** : la molette au-dessus d'une bulle ouverte dans une fenêtre Détails fait défiler **la fenêtre** (ou la bulle si elle déborde), jamais la page derrière. Ailleurs (bulle hors fenêtre), comportement inchangé.
- Test UI rouge avant, vert après, ajouté à la série `infobulle-perk` (même porte).

### 2.3 La Forge : Où × Quoi (C2-3)

**Avant / après** (`PageForge.tsx`) :

| Aujourd'hui | Après C2-3 |
|---|---|
| Une rangée de six boutons : Collection, Inventaire, │, Armes, Armures, Optimisation, Souhaits | Deux groupes, chacun précédé d'un petit libellé gris : « Où » : Collection, Inventaire, Souhaits ; « Quoi » : Armes, Armures. Séparateur vertical entre les deux groupes (le `data-separateur-forge` actuel). Mêmes visuels dessinés (`BoutonSousMenu`), même hauteur commune (`HAUTEUR_BOUTONS_BARRE`), une seule ligne à 1 150 px |
| « Armes » et « Armures » gardent un choix séparé pour Collection et pour Inventaire (`objet`, `objetCollection`) ; « Inventaire » depuis Souhaits ou Optimisation ramène aux Armes | **Un seul « Quoi »** pour les trois « Où » : changer d'« Où » garde le « Quoi », et inversement |
| Bouton « Optimisation » (troisième vue des armes et armures) | **Gardé seul, à droite du groupe « Quoi », jusqu'à C2-9b**, puis **retiré de la Forge** quand l'optimiseur devient une vue à part (§2.9). Décision d'Ory du 24/12/2026 : sinon l'optimiseur d'armures serait inaccessible de C2-3 à C2-9b. Pendant qu'il est ouvert, aucun bouton « Où » ni « Quoi » n'est sélectionné ; un clic sur l'un d'eux le referme |
| La Forge s'ouvre sur Collection | **Première ouverture** : connecté et inventaire chargé (`useInventairePartage()` prêt) → Inventaire › Armes ; sinon Collection › Armes. **Ensuite** : la Forge rouvre sur le dernier « Où » et le dernier « Quoi » choisis, **pendant la session** (décision d'Ory du 24/12, Clarify Q6) : le choix est gardé dans l'état de `DashboardPage` (la Forge est démontée quand on la quitte), rien n'est enregistré ; au lancement suivant, la règle de première ouverture s'applique |

- **Souhaits × Armures** (décision d'Ory du 24/12, Clarify Q4) : quand Où = Souhaits, le bouton « Armures » est **grisé** (raison au survol : « Les Souhaits ne contiennent que des armes. ») et Souhaits affiche les armes ; le « Quoi » choisi avant est gardé : en revenant sur Inventaire ou Collection, on retrouve Armures si on y était.
- **Inchangé** : la note de droite (`data-forge-note`), le bandeau « Retour à … » quand on vient d'une fenêtre Détails (la cible ouvre Inventaire › Armes ou Armures selon la pièce, comme aujourd'hui), la demande « Voir les simulations » de Mon Build (Inventaire, partie concernée, filtre « Seulement les simulées »).
- `demandeOptimiseur` et `onDemandeOptimiseurTraitee` disparaissent des props de `PageForge` ; `DashboardPage` envoie la demande vers la vue `optimiseur` (§2.9).
- **Rien d'autre ne change dans ce sous-lot** : sous les boutons, les écrans actuels (Collection, Inventaire, Souhaits) restent tels quels jusqu'à C2-4 et C2-5.
- **Tests** : `tests/ui/forge.py` adapté (les contrôles de la barre visent les deux groupes ; ajout : « Quoi » gardé en passant de Souhaits à Inventaire, « Où » gardé en passant d'Armes à Armures, ouverture sur Inventaire quand l'inventaire est chargé, sur Collection sinon, aucun bouton « Optimisation ») ; `tests/logique/cablage-forge.test.ts` adapté de la même façon.

### 2.4 La Forge : l'explorateur des armes (C2-4)

Nouveau composant `src/components/ExplorateurForge.tsx` (barre de recherche, filtres, barre de résultat), utilisé par `InventaireArmes.tsx` et `CollectionArmes.tsx` à la place de leurs champs et menus actuels. Les **cartes de résultat ne changent pas** (mêmes composants, mêmes clics), sauf les deux ajouts de la maquette : l'emplacement et le perk cherché surligné.

**Ordre de la page** (maquette C2-1) : boutons Où / Quoi → zone de recherche → rangée de filtres → barre de résultat → cartes.

**Zone de recherche** (`ChampRecherche`) :
- Texte d'attente : « Nom, type ou perk… ».
- **Ce que cherchent les mots libres** (décision d'Ory du 24/12, Clarify Q2) : le nom, le type, l'archétype et **les noms des perks** de l'arme (perks possibles en Collection et en Souhaits ; en Inventaire, selon la ligne « Perks » de « Plus de filtres », tirées par défaut). Les descriptions (effets) ne sont cherchées qu'avec `effet:`. En anglais, quand l'anglais est chargé : le nom anglais de l'arme (C2-4b), puis, depuis C2-6b (décision d'Ory du 26/12/2026), **les noms et les effets anglais des perks** (mots libres, `perk:`, `effet:`), dans la Forge et dans le bloc compact.
- Ligne d'aide : « En français ou en anglais · « perk: », « élément: », « effet: » · « + » obligatoire, « - » exclu, « "phrase exacte" » ».
- Clés permises : `perk`, `element`, `type`, `source`, `effet`.
- Elle **remplace les deux champs actuels** : « Rechercher par nom… » et « Perks : 2 lettres min… » (avec ses suggestions et sa limite de 4 perks, gardée : une 5ᵉ étiquette `perk:` est refusée avec le texte « 4 perks au plus. »).
- Une étiquette `élément:` et le filtre « Élément » sont **la même chose** : poser l'une allume l'autre, retirer l'une éteint l'autre. Pareil pour `type:` et « Type d'arme », `source:` et « Source ».

**Rangée de filtres** (`MenuChoix`), libellés exacts :

| Filtre | Valeurs | Où |
|---|---|---|
| « Type d'arme » | les types présents (comme aujourd'hui), choix multiple | Collection, Inventaire, Souhaits |
| « Emplacement » | Cinétique, Énergétique, Lourde (libellés actuels de `LIBELLES_SLOT` ; corrigé le 24/12) | idem |
| « Élément » | les six éléments, choix multiple | idem |
| « Rareté » | les raretés présentes | idem |
| « Source » | activités d'origine (mêmes valeurs que le préfixe `source:` actuel) | idem |
| « Anti-champion » | Anti-Implacable, Anti-Surchargé, Anti-Bloqueur (valeurs actuelles de la recherche du Manifest, `obtenirAntiChampion` ; corrigé le 24/12) | idem |
| « Archétype » | les archétypes présents | idem |
| « Plus de filtres » | voir ci-dessous | idem |
| « ✕ Tout effacer » | efface la recherche et tous les filtres, **pas** Où ni Quoi | idem |

**« Plus de filtres »** (seuls les filtres qui ont un sens pour le « Où » choisi sont proposés) :

| Ligne | Puces | Où |
|---|---|---|
| « Façonnée » | Toutes · Façonnées · Non façonnées | partout. **Remplace la grande case grise « Seulement les armes façonnées »** |
| « Simulation » | Toutes · Seulement les simulées | Inventaire |
| « Doublons » | Tous · Seulement les doublons | Inventaire |
| « Où se trouve l'objet » | Partout · Coffre · Chasseur · Titan · Arcaniste (valeurs actuelles) | Inventaire |
| « Perks » | Tirées sur l'exemplaire · Possibles sur l'arme (défaut actuel : tirées) | Inventaire |
| « Perks dans des colonnes différentes » | Oui · Non (défaut actuel : oui) | Collection, Inventaire |
| « Obtenue ou non » | Toutes · Obtenues · Jamais obtenues | Collection |
| « Définitions » | Collections du jeu · Hors Collections · Toutes (défaut actuel : Collections du jeu) | Collection |

**Barre de résultat** : « {N} armes » (singulier « 1 arme », « Aucune arme » à 0), puis « sur {T} dans l'inventaire » ou « sur {T} dans le jeu » (Collection) ou « sur {T} dans vos Souhaits » ; en Inventaire seulement, « ✕ Effacer toutes les simulations ({n}) » (bouton actuel, déplacé ici, même confirmation).

**Aucun résultat** : « Aucun objet ne correspond. » et le bouton « ✕ Tout effacer ».

**Cartes** : inchangées (l'emplacement « Coffre », « Titan · équipée »… y est **déjà** affiché en Inventaire, `data-lieu-texte`), sauf un ajout : quand le texte contient une étiquette `perk:`, une ligne `data-perks-trouves` sous le lieu liste en cyan les perks de l'arme qui correspondent. Le clic qui ouvre Détails et l'icône « Appliquer en jeu » actuelle : inchangés.

**Corrections de faits du 24/12/2026** (relevées en préparant C2-4, validées par Ory) : libellés d'anti-champion et d'emplacement ci-dessus ; « Tri » et « Affichage : cartes / liste » **n'existent pas** aujourd'hui et ne sont pas créés (la liste reste triée par nom, en cartes) ; l'emplacement de l'objet était déjà sur les cartes ; les cartes d'Inventaire n'ont pas de bouton « + Mon Build ».

**Garde-fou** (§2.10) : les recherches de référence R1 à R14 rendent les mêmes armes qu'avant C2-4. **Seules différences acceptées d'avance** (Clarify Q1, Q2) : (a) en Inventaire, plusieurs mots n'ont plus besoin de se suivre ; (b) un mot peut trouver une arme par le nom d'un de ses perks ; (c) un nom anglais peut trouver l'arme. Toute autre différence bloque la PR. Chaque différence est listée dans la PR, référence par référence.

### 2.5 La Forge : armures, Collection et Souhaits (C2-5)

- **Armures** (`InventaireArmures.tsx`, `CollectionArmures.tsx`) : même explorateur, avec les filtres « Classe », « Emplacement », « Rareté », « Ensemble » et « Plus de filtres » (Simulation, Doublons, Où se trouve l'objet en Inventaire ; Obtenue ou non, Définitions en Collection). Clés de recherche permises : `effet`. Texte d'attente : « Nom ou ensemble… ». Barre : « {N} armures » / « 1 armure » / « Aucune armure ».
- **Collection des armes et des armures** : mêmes filtres et même zone de recherche qu'Inventaire ; les cartes d'une arme jamais obtenue restent **grisées** (comportement actuel).
- **Souhaits** : même barre de recherche et mêmes filtres qu'Inventaire › Armes (sans les lignes propres à Inventaire) ; **les cartes de Souhaits ne changent pas** (roll visé, prises, « Retirer » avec confirmation, validés au lot C1).
- **Garde-fou** : R15, R16.

### 2.6 « Transférer vers » passe dans la fenêtre Détails (C2-6)

- Dans `FenetreDetailsPiece.tsx`, pour un objet **possédé** (`itemInstanceId`) et quand le compte est connecté, ajout du bouton « Transférer vers » (`BoutonTransfert`, **le même composant, la même liste de destinations, le même appel `deplacerObjet`**), **en doré** (règle du lot B : les actions en jeu sont dorées), à côté de « Mettre dans Mon Build ». Un seul transfert à la fois (règle actuelle `transfertBloque`). Après un transfert réussi, l'inventaire partagé est relu (`marquerPerime`, comme aujourd'hui).
- Article II : c'est une écriture **déjà existante** (Phase 2 de v0.4.2) qui change de place, pas une écriture nouvelle. Aucune confirmation n'est ajoutée ni retirée.

### 2.7 Build Analyzer : « Trouver un objet » (C2-6)

Nouveau composant `src/components/ExplorateurCompact.tsx`, au-dessus de « Doctrine et élément », **à la place** du bloc de recherche de `RechercheManifest.tsx` et du bloc `SelecteurInventaire.tsx` (maquette C2-2).

- **Titre et bloc** : c'est un **bloc repliable** comme les autres blocs du Build Analyzer (`BlocRepliable`), avec un **nouvel identifiant `trouver-objet`** ajouté à `BLOCS_REPLIABLES` et à ses libellés (« Trouver un objet ») ; les identifiants `manifest` et `inventaire` **restent dans la liste**, ni renommés ni réutilisés (Article X, comme `connexion-compte` au lot B). Visuels : `blocs-repliables.trouver-objet.replie` et `.deplie` (cadre 7805 × 1024, comme « manifest »), **livrés par la conversation de la charte le 24/12/2026** (variante C : loupe dont la lentille porte un cristal cyan) et rangés par C2-0 dans `documentation/identite-visuelle/livraisons/titre-trouver-objet/` ; C2-6 copie les deux SVG dans `public/assets/blocs-repliables/` et ajoute à `src/data/forge/forgeAssets.ts` les deux entrées fournies (`forgeAssets-entrees-a-ajouter.txt`), après celles de « manifest ». Le bloc « Mon Inventaire » disparaît.
- **Contenu du bloc** : tant que les données du jeu ne sont pas chargées, la partie « chargement » actuelle de `RechercheManifest.tsx` (état « FR + EN chargés », bouton « Charger les données du jeu », messages de mise à jour, FA-MAN-05) ; ensuite, `ExplorateurCompact`. Le texte d'explication du chargement, au tutoiement et qui promet la recherche des aspects et des fragments, devient (choix de Claude, vouvoiement du 11/12) : « Chargez les données du jeu de Bungie en français et en anglais (armes, armures, perks…) : environ 200 Mo la première fois. Elles sont ensuite relues depuis le cache à chaque démarrage, et mises à jour automatiquement quand Bungie publie une nouvelle version (environ 100 Mo par langue). Vous pourrez chercher dans les deux langues ; l'appli reste affichée en français. » ; sur téléphone : « Chargez les données du jeu de Bungie en français (armes, armures, perks…) : environ 100 Mo la première fois. Elles sont ensuite relues depuis le cache à chaque démarrage, et mises à jour automatiquement quand Bungie publie une nouvelle version. Sur téléphone, seule la recherche en français est disponible. »
- **Où / Quoi** : les mêmes boutons dessinés que la Forge, en petit (**24 px** de haut) : Où = Collection, Inventaire (pas Souhaits : ils ont leur bloc dans Mon Build) ; Quoi = Armes, Armures. Collection remplace la recherche du Manifest ; Inventaire remplace Mon Inventaire. Ouverture : Inventaire si l'inventaire est chargé, sinon Collection. Risque de lisibilité à 24 px : voir §9.
- **Recherche** : le même `ChampRecherche`, mêmes clés que la Forge (§2.4), même ligne d'aide.
- **Filtres** : « Type », « Emplacement », « Élément », « Rareté » et « Plus » (Anti-champion, Source, Ensemble, Doublons, Où se trouve l'objet, Façonnée).
- **Liste courte** : **6 lignes au plus**, une ligne par objet : icône, nom, « type · emplacement · élément », emplacement de l'objet (« Coffre », « Titan · équipée ») en Inventaire ou « obtenue » / « jamais obtenue » en Collection, bouton « + Mon Build ». Clic sur la ligne : fenêtre Détails (avec « Transférer vers », §2.6).
- **Lien** : « Voir les {N} résultats dans la Forge → » (« Voir le résultat dans la Forge → » pour 1) ouvre la Forge sur le même Où, le même Quoi et la même recherche. Aucun lien à 0 résultat : « Aucun objet ne correspond. ».
- **Rien n'est affiché tant que la recherche et les filtres sont vides** : seule la barre (Où, Quoi, champ, filtres) est visible. Le bloc ne monte plus des milliers de lignes au démarrage (note de la TODO : « Mon Inventaire monté au démarrage même replié »).
- **Retiré** : la recherche du Manifest et son menu de catégories (« Toutes catégories… », aspects, fragments, quêtes, ornements, packs, harmonisation, triomphes, objets factices, « Autre ») ; le mode « nom / plein texte » ; le diagnostic de recherche (`DiagnosticCorrespondance`) **reste** pour le mode diagnostic d'Ory, déplacé dans le bloc compact, visible seulement en mode diagnostic. Le bloc `SelecteurInventaire` disparaît du Build Analyzer ; le fichier est supprimé s'il n'est plus utilisé ailleurs, de même que `MenuDerouantIcone.tsx` (à vérifier par `grep` dans la PR).
- **Gardé dans `RechercheManifest.tsx`** (qui devient le bloc `trouver-objet`) : tout le chargement des données du jeu (étapes, barre « Prêt », mise à jour automatique, anglais à la demande, téléchargement, `DiagnosticMobile`), et les props qu'utilise `DashboardPage` (`onManifestCharge`, `onEtatChargement`, `demandeChargement`, `demandeAnnulation`, `onEtapesPassees`). Les props de recherche (`onAjouterObjet`, `onAllerA`) partent vers `ExplorateurCompact`.
- **Garde-fou** : R17 à R19, rejouées dans le bloc compact (Collection › Armes) avec une **différence acceptée d'avance (d)**, décidée par Ory le 26/12/2026 : la **description propre d'une arme** n'est plus lue (la recherche du Manifest qui la lisait disparaît ; `effet:` lit les effets des perks). R17 (`dévoration`) et R18 (`devour`) trouvent les armes par le nom ou l'effet de leurs perks, en français et en anglais (C2-6b) ; R19 (Source : Raid, avec le même mot) doit rendre les mêmes armes. Chaque différence est listée dans la PR.

### 2.8 Legendarium et Accomplissements : même syntaxe (C2-7, C2-8)

- **Legendarium** (`Bibliotheque.tsx`, C2-7) : le champ devient un `ChampRecherche` ; clé permise : `rubrique` (valeurs : les rubriques affichées, « Grimoire D1 », « Gardiens », « Inventaire », « Alliés », « Légendes D2 », « Armes et Armures »… telles qu'elles s'affichent) ; case « Aa » gardée ; ligne d'aide : « « + » obligatoire, « - » exclu, « "phrase exacte" », « rubrique: » ». Texte d'attente actuel « Rechercher un mot-clé… » gardé. Surlignage, barre « Résultat i / N » et export : inchangés. Règle des mots libres : **tous les mots** (§2.1) ; aujourd'hui « au moins un ».
- **Précisions du 27/12/2026 avant C2-7** (Claude, relecture du code ; aucune décision d'Ory changée) :
  - la règle « tous les mots » s'applique dans `rechercherPages` (`src/lib/legendarium/modele.ts`) avec `analyserRequete(motCle, ["rubrique"])` et `correspondTexte(…, "tous")` ; `correspondRecherche` n'est **pas** modifiée (elle sert encore à Accomplissements jusqu'à C2-8) ;
  - **décision d'Ory du 27/12/2026** (relecture de la PR #157) : chaque page est comparée à **un seul texte** : son titre, son sous-titre, son texte, la catégorie et le titre de son livre, et **seulement sa propre** classe et son propre ensemble (pas ceux des autres pages du livre) ; la correspondance au niveau du livre seul disparaît. Le nom de la section n'entre pas dans ce texte (`rubrique:` sert à ça). Ainsi « alpha bêta » trouve une page dont le livre contient « alpha » et la page « bêta » ; « raid A » ne sort que les pièces de l'ensemble du raid A ; « -lumière » écarte toute page dont ce texte contient « lumière » ;
  - **rubriques d'une page** : le nom de sa section (« Grimoire D1 », « Légendes D2 », « Armes et Armures », « Cosmétiques et utilitaires »), la catégorie de son livre s'il en a une (Légendes D2) et le titre de son livre (« Gardiens », « Inventaire », « Alliés »… dans le Grimoire D1) ; `rubrique:` compare la valeur **en entier** à ces noms, sans tenir compte des majuscules, des accents ni de la case « Aa » ; plusieurs `rubrique:` = au moins une (OU, comme `type:` dans la Forge) ; `-rubrique:` écarte ; une valeur inconnue ne rend aucune page ; une requête faite seulement de `rubrique:` n'est pas vide (elle liste les pages de la rubrique) ;
  - suggestions de `rubrique:` dans le champ : les rubriques qui commencent par ce qui est tapé, sans doublon, dans l'ordre de la colonne de gauche, 8 au plus ;
  - le surlignage ne prend que les mots cherchés, jamais le texte d'un critère `rubrique:` ;
  - fichiers et tests ajoutés au périmètre de C2-7 (§3.1) : `src/lib/legendarium/modele.ts`, `tests/logique/legendarium-modele.test.ts` (contrôles « raid A », « casque donjon », « casque raid », qui vérifient l'ancienne règle), `tests/logique/legendarium-page.test.tsx`, `tests/ui/entree-legendarium-recherche.tsx` si la page d'essai doit être complétée.
- **Accomplissements** (`VueAccomplissements.tsx`, C2-8) : même champ, aucune clé ; case « Aa », tri et compteur « {n} sceau(x) » gardés ; le texte d'attente devient « Rechercher un triomphe… » et la syntaxe passe dans la ligne d'aide (même texte que le Legendarium, sans « rubrique: »).
- **Précisions du 28/12/2026 avant C2-8** (Claude, relecture du code ; à changer d'un mot par Ory) :
  - la règle « tous les mots » s'applique dans `filtrerSceaux` (`src/lib/bungie/sceaux.ts`), qui manquait au périmètre de C2-8, avec `analyserRequete(texte, [])` et `correspondTexte(…, "tous")` ; `correspondRecherche` n'a alors plus d'utilisateur à l'écran (elle reste dans `requete.ts` pour les tests d'instantané, comme `regle = "un"`) ;
  - par analogie avec la décision d'Ory du 27/12 pour le Legendarium (choix de Claude) : chaque triomphe est comparé à **un seul texte** : son nom, sa description, et le nom, la catégorie et le titre de son sceau ; la correspondance au niveau du sceau seul disparaît. Ainsi un mot du nom du sceau et un mot de la description d'un triomphe se combinent, et `-mot` écarte un triomphe dont ce texte contient le mot ;
  - aucune clé permise : `rubrique:`, `perk:`… restent du texte libre ; le texte d'attente devient « Rechercher un triomphe… » ; ligne d'aide : « « + » obligatoire, « - » exclu, « "phrase exacte" » » ; `aria-label` « Rechercher un triomphe » gardé ;
  - fichiers et tests ajoutés au périmètre de C2-8 (§3.1) : `src/lib/bungie/sceaux.ts`, `tests/logique/sceaux.test.ts`, `tests/logique/legendarium-modele.test.ts` (le contrôle C2-7 n° 11, qui vérifiait que `filtrerSceaux` gardait « au moins un mot »), `tests/logique/recherches-reference.test.ts` (lecture seule : R20 doit rester identique).
- **Garde-fou** : R20.

### 2.9 L'optimiseur d'armures fusionné (C2-9a moteur, C2-9b écran)

**Où il vit** : la vue `optimiseur` actuelle (adresse `/optimiseur`), ouverte depuis Mon Build ; « ← Retour à Build Analyzer » en haut (bouton actuel). Il quitte la Forge. **Boutons de Mon Build** (décision d'Ory du 24/12, Clarify Q5) : « Optimiseur » (sous les stats) et « Optimiser le build » **ouvrent tous les deux l'optimiseur fusionné** ; aucun n'est retiré.

**C2-9a — moteur** : nouveau module `src/lib/forge/optimiseurFusionne.ts`, pur, qui **appelle les deux moteurs existants sans les réécrire** :

```ts
export type ModeOptimiseur = "valeurs" | "minimums";
export type ChoixExotique = { genre: "outil" } | { genre: "monBuild" } | { genre: "precis"; itemInstanceId: string } | { genre: "aucune" };
export interface ReglagesOptimiseur {
  mode: ModeOptimiseur;
  classe: "titan" | "chasseur" | "arcaniste";
  prismatique: boolean;
  masterwork: ModeMasterwork;          // "aucun" | "legendaire" | "tout" (buildOptimizer.ts)
  exotique: ChoixExotique;
  objectifs: Partial<Record<StatKey, number>>;  // valeurs visées, ou minimums
  priorites: StatKey[];                 // mode minimums seulement
}
export interface SolutionFusionnee {
  pieces: Array<{ piece: GearPiece; option?: OptionPiece; masterworkSuppose?: boolean }>;  // option absente en mode minimums (aucun réglage de mods)
  totaux: Record<StatKey, number>;
  manque: number;
  libelleExotique: string | null;
  origine: "valeurs" | "minimums";
}
export function optimiser(db: Database, pieces: readonly GearPiece[], r: ReglagesOptimiseur, exotiqueDuBuild: string | null): { solutions: SolutionFusionnee[]; exact: boolean; ecartees: PieceEcartee[] };
```

- **Mode « Viser des valeurs »** → `optimiserArmures` (Forge). Exotique : le moteur n'a **pas de réglage d'exotique** ; l'écran actuel (`OptimiseurArmures.tsx`) le traduit en pièces écartées, et le module fusionné fait **exactement pareil** (correction du 24/12/2026, relecture de la PR #142 : O3 et O4 du filet) : « Au choix de l'outil » = aucune pièce écartée (réglage `"choix"` des préférences) ; « Aucune » = toutes les pièces exotiques passées dans `exclues` (réglage `"aucune"`) ; « Celle de Mon Build » et « Un précis… » = la pièce imposée par `verrous[emplacement]` (paramètre existant). **Énergie libre** : toujours 0 (valeur par défaut actuelle) ; la valeur enregistrée dans `forge-armory.optimiseur.v1` est ignorée, la clé n'est **pas** renommée ni effacée (Article X). **Masterwork** : nouveau paramètre `masterwork` de `ParametresSelection` (`optimiseurPieces.ts`), qui ajoute aux pièces **non masterworkées** le même bonus que `bonusMasterworkHypothetique` de `buildOptimizer.ts` (fonction exportée, pas copiée) ; avec « Aucune », **résultat identique à aujourd'hui**.
- **Mode « Atteindre des minimums »** → `optimiserBuild` (build), **inchangé** : `minimums`, `priorites`, `modeExotique` (« Au choix de l'outil » = `"tous"`, « Aucune » = `"aucun"`, « Celle de Mon Build » et « Un précis… » = `"fixe"`), `masterwork`. **Aucun réglage de mods** dans ce mode (décision d'Ory du 24/12, Clarify Q3 : chaque mode garde son moteur, donc ses propositions).
- **Garde-fou** (instantanés de C2-0) : pour chaque cas de référence O1 à O12 (§2.10), `optimiser()` rend **les mêmes pièces, dans le même ordre, avec les mêmes totaux** que le moteur d'origine appelé directement. Suite `tests/logique/optimiseur-fusionne.test.ts`, rouge avant (module absent), verte après.
- **Précisions du 28/12/2026 avant C2-9a** (Claude, relecture du code ; à changer d'un mot par Ory) :
  - **Masterwork en mode valeurs** : `candidatsDepuisPieces` ajoute à chaque option d'une pièce le bonus `bonusMasterworkHypothetique(masterwork, pieceVersEntree(piece))` (aucun bonus pour une pièce déjà masterworkée, ni pour une exotique en « Légendaires uniquement ») ; `masterwork` absent ou « aucun » = résultat identique à aujourd'hui, au bit près.
  - **Exotique introuvable** : si « Celle de Mon Build » (sans exotique dans Mon Build) ou « Un précis… » vise une pièce qui n'est pas une armure exotique utilisable de la classe choisie, `optimiser()` ne calcule rien et rend `{ solutions: [], exact: true, ecartees: [], exotiqueIntrouvable: true }` (champ optionnel ajouté au type de retour, choix de Claude).
  - **Doctrine prismatique en mode minimums** : comme en mode valeurs, sans doctrine prismatique les objets de classe exotiques sont retirés des pièces avant `optimiserBuild` et rendus dans `ecartees` avec la même raison (« objet de classe exotique : exige une doctrine prismatique équipée ») ; avec doctrine prismatique, rien n'est retiré (choix de Claude : la case « Doctrine prismatique » sert dans les deux modes ; l'ancien outil l'ignorait).
  - **Totaux en mode minimums** : `totaux` = somme des stats lues des 5 pièces + bonus masterwork supposé de chacune ; `manque` = somme, sur les stats qui ont un minimum, de ce qui manque pour l'atteindre ; `exact` = `true` ; les solutions suivent l'ordre des groupes puis l'ordre des ensembles de `optimiserBuild` ; `libelleExotique` = `nomExotique` du groupe, ou `null`.
  - **`delaiMs`** : réglage optionnel, mode valeurs seulement, transmis à `optimiserArmures` (les tests d'instantané O1 à O6 utilisent un grand délai) ; « Énergie libre » n'est jamais transmise (0).
  - **O5** (pièce non exotique imposée par `verrous`) n'est pas exprimable par les réglages de l'écran : il reste vérifié sur `optimiserArmures` seul, et `optimiser()` est comparé à `optimiserArmures` appelé avec `verrous` pour « Un précis… » et « Celle de Mon Build » sur une pièce exotique.

**C2-9b — écran** (maquette C2-3, base `OptimiseurArmures.tsx`, monté par `PageOptimiseur.tsx`) :

1. **Mode** : « Viser des valeurs » · « Atteindre des minimums » ; texte gris à droite : « · s'approcher le plus possible des valeurs choisies, sans ordre » / « · minimums à atteindre, puis les stats dans votre ordre de priorité ». Défaut : « Viser des valeurs ».
2. **Réglages** (encart à deux lignes, grille de la maquette) : « Classe » Titan · Chasseur · Arcaniste, préremplie depuis Mon Build ; « ☑ Doctrine prismatique », préremplie depuis Mon Build ; à droite « Supposer masterwork » (`MenuChoix` : « Aucune », « Légendaires uniquement », « Tout », libellés actuels) ; « Exotique » : « Au choix de l'outil » · « Celle de Mon Build » · « Un précis… ▾ » (`MenuChoix` des exotiques du personnage pour la classe choisie, avec nom et emplacement) · « Aucune », et le texte gris « « Au choix de l'outil » essaie tous les exotiques du personnage ». « Celle de Mon Build » est grisé si Mon Build n'a pas d'armure exotique (raison au survol : « Mon Build ne porte pas d'armure exotique. »).
3. **Six cartes de stats** de la Forge (Santé, Mêlée, Grenade, Super, Classe, Arme), « actuel {v} », et « objectif − v + » ou « minimum − v + » selon le mode. En mode minimums, une **pastille de priorité** (1, 2, 3…) sur chaque stat qui a un minimum ; on change l'ordre en faisant glisser une pastille, ou au clavier (focus sur la pastille, ← →). Ligne : « Ordre de priorité : 1 Santé · 2 Grenade · 3 Arme — glissez une pastille ou utilisez ← → pour le changer. » Sans dépendance nouvelle (Article VIII) : glisser-déposer du navigateur.
4. **Calcul** : bouton dessiné « Calculer les meilleures combinaisons » (actuel) ; à côté, l'écart de l'équipement actuel (texte actuel) et « {n} pièces étudiées ».
5. **Solutions** : onglets « Solution {i} · objectifs atteints » / « Solution {i} · il manque {n} » (textes actuels de la Forge) ; en mode minimums, le nom de l'exotique s'ajoute (« Solution 2 · Cuirasse Per Audacia »). Puis « Statistiques de l'ensemble » (barres actuelles) et le tableau « Les 5 pièces et leurs réglages · en bleu : ce qui change » : colonne « Pièce » avec, **sous le nom**, l'emplacement (« Coffre », « Chasseur », « ★ équipée »). **En mode minimums** (Clarify Q3), le tableau s'intitule « Les 5 pièces » et ses colonnes « Mod de statistique » et « Ajustement » sont remplacées par une seule colonne « Masterwork supposé » (« oui » / « non ») ; sous le tableau, le texte gris « Ce mode choisit des pièces sans régler leurs mods. » ; les solutions reprennent, dans le même ordre, les ensembles de tous les groupes d'exotique de `optimiserBuild`.
6. **Actions** : « Simuler cette solution » (mode valeurs seulement : en minimums il n'y a aucun mod à simuler, le bouton est absent), « Ajouter ces pièces à Mon Build », « Enregistrer comme build simulé » (flux actuel `enregistrerLoadout` de `PageOptimiseur.tsx`, même confirmation, même badge « simulé »), « Voir le plan à suivre en jeu » (`construirePlan` ; en minimums, seulement les transferts et l'équipement). **Enregistrer en mode valeurs** (décision d'Ory du 24/12, Clarify Q7) : le load-out contient **les pièces seulement**, et la fenêtre de confirmation ajoute la phrase « Les réglages de mods ne sont pas enregistrés : suivez le plan en jeu. » **Aucune écriture chez Bungie.**
7. **Retiré** : « Énergie libre par pièce » ; dans la Forge, l'onglet « Optimisation » (retiré ici, en C2-9b, décision d'Ory du 24/12/2026) ; l'ancien écran de `PageOptimiseur.tsx` (formulaire « Objectifs (minimum par stat, 0 à 100) », « Priorité des statistiques », « Exotique et masterwork », « Lancer l’optimisation »).
- **Réglages gardés** : en mode valeurs, `forge-armory.optimiseur.v1` comme aujourd'hui (objectifs, exotique, prismatique). Le mode choisi, les minimums et les priorités : gardés pendant la session seulement (aucune clé nouvelle).
- **Précisions du 28/12/2026 avant C2-9b1** (Claude, relecture du code ; à changer d'un mot par Ory) :
  - **Stockage** : `forge-armory.optimiseur.v1` garde exactement son format ; son champ `exotique` ne prend toujours que « choix » ou « aucune ». « Celle de Mon Build », « Un précis… » et « Supposer masterwork » sont gardés en mémoire seulement, tant que la page est ouverte (choix de Claude) ; le champ `energieLibre` est relu et réécrit tel quel, jamais utilisé.
  - **Mode** : gardé en mémoire tant que la page est ouverte ; en revenant sur la page, « Viser des valeurs » (choix de Claude).
  - **En-tête** : la page s'intitule « ⚙️ Optimiseur d'armures » (choix de Claude), garde « Retour à Build Analyzer » et la zone de chargement de l'inventaire ; en mode valeurs, son texte d'introduction est remplacé par celui de l'écran de la Forge (« Cherche, parmi vos armures chargées, les pièces et les réglages de mods qui s'approchent le plus de vos objectifs. Rien n'est modifié en jeu. ») ; le titre propre de `OptimiseurArmures` disparaît.
  - **Confirmation de l'enregistrement en mode valeurs** : titre « Enregistrer comme build simulé », texte « Les réglages de mods ne sont pas enregistrés : suivez le plan en jeu. », bouton « Enregistrer » ; si la doctrine est incomplète, une seule fenêtre : la fenêtre actuelle « Doctrine incomplète » avec cette phrase ajoutée à la fin.
  - **Emplacement sous le nom de la pièce** : « ★ équipée », sinon « Coffre », « Titan », « Chasseur », « Arcaniste » ou « Courrier ».
  - **Textes retouchés par le retrait de « Énergie libre »** : « Aucune combinaison possible avec ces réglages (essayez d'autoriser une armure exotique ou de vérifier la doctrine prismatique). » et « Énergie : chaque pièce tient dans sa capacité. Les autres mods (Source de Super, Siphon…) ne sont pas touchés. »
  - **Exotique introuvable** (`exotiqueIntrouvable`) : « Cette armure exotique n'est pas utilisable pour cette classe et cette doctrine. » ; « Un précis… » grisé sans armure exotique chargée pour la classe, raison au survol « Aucune armure exotique chargée pour cette classe. ».
- **Précisions du 28/12/2026 avant C2-9b2** (Claude, relecture du code ; à changer d'un mot par Ory) :
  - **Un seul écran pour les deux modes** : `OptimiseurArmures` reçoit le mode de la page et reste monté quand on change de mode ; réglages (Classe, Doctrine prismatique, Supposer masterwork, Exotique) communs aux deux modes ; objectifs (mode valeurs, stockés comme aujourd'hui) et minimums (mémoire seulement) séparés ; changer de mode efface le résultat affiché.
  - **Cartes en mode minimums** : « minimum − v + », pas de 5, de 0 (« — », pas de minimum) à 200 (choix de Claude : l'ancien champ s'arrêtait à 100, hérité d'avant Armor 3.0) ; « Fixez au moins un minimum (bouton « + » d'une statistique). » tant qu'aucun minimum n'est posé.
  - **Priorités** : la liste ordonnée des stats qui ont un minimum ; poser un minimum ajoute la stat à la fin, l'enlever la retire ; le moteur reçoit toujours les six stats (`optimiserBuild` n'utilise `priorites` que si elle en contient six) : d'abord celles qui ont un minimum, dans l'ordre choisi, puis les autres dans l'ordre habituel (choix de Claude). Fonctions pures dans un nouveau module `src/lib/forge/prioritesOptimiseur.ts`, testé.
  - **Texte d'introduction en mode minimums** : « Cherche, parmi vos armures chargées, les pièces qui atteignent vos minimums, puis les meilleures selon votre ordre de priorité. Rien n'est modifié en jeu. »
  - **Onglets en mode minimums** : « Solution {i} · {nom de l'exotique} » (ou « Solution {i} » sans exotique), puis « objectifs atteints » ou « il manque {n} » ; pas de compte de modifications ni de marque « simulée » ; les onglets passent à la ligne s'ils sont nombreux (un ensemble par exotique, comme l'ancien outil).
  - **Plan en mode minimums** : `construirePlan` (`src/lib/forge/optimiseurPlan.ts`) accepte une pièce sans `option` et ne produit alors aucune étape « mod » ; en mode valeurs, plan identique. « Pièces à chasser » n'est affiché qu'en mode valeurs.
  - **Enregistrer en mode minimums** : flux actuel de l'ancien formulaire (seule la fenêtre « Doctrine incomplète », sans la phrase sur les mods).
  - **Retiré** avec l'ancien formulaire : ses attributs de test (`data-minimum-stat`, `data-liste-priorites`, `data-priorite`, `data-mode-exotique`, `data-exotique-fixe`, `data-mode-masterwork`, `data-groupe-exotique`, `data-set-rang`, `data-paliers-set`, `data-zone-resultats`, `data-resume-calcul`, `data-progression`), le menu « + ajouter… » et « Inverser ».

### 2.10 Le filet : recherches et optimisations de référence (C2-0)

**Instantanés pris sur le code actuel, avant tout changement**, enregistrés dans `tests/logique/instantanes/` et vérifiés à chaque sous-lot suivant.

**Recherches** (`recherches-reference.json`, suite `tests/logique/recherches-reference.test.ts` ; R11 à R14 et R16 par test UI, `tests/ui/recherches-reference.py`, sur le faux inventaire) :

| # | Où | Recherche ou filtres aujourd'hui |
|---|---|---|
| R1 | Collection › Armes | texte « fusil » |
| R2 | Collection › Armes | texte « fusil pompe » (deux mots) |
| R3 | Collection › Armes | le nom exact d'une arme du faux Manifest |
| R4 | Collection › Armes | Élément : Solaire |
| R5 | Collection › Armes | Type « Fusil à pompe » + Rareté « Légendaire » |
| R6 | Collection › Armes | perk « Frénésie » (champ Perks) |
| R7 | Collection › Armes | deux perks, colonnes différentes |
| R8 | Collection › Armes | Obtention : obtenues |
| R9 | Collection › Armes | Archétype : le premier de la liste |
| R10 | Collection › Armes | Source : hors Collections |
| R11 | Inventaire › Armes | texte « fusil » |
| R12 | Inventaire › Armes | Où : Coffre + un élément |
| R13 | Inventaire › Armes | seulement les façonnées |
| R14 | Inventaire › Armes | perk « Frénésie », perks tirées |
| R15 | Collection › Armures | texte d'un ensemble |
| R16 | Inventaire › Armures | texte d'un nom |
| R17 | Recherche dans le Manifest, Armes | « dévoration » |
| R18 | Recherche dans le Manifest, Armes | « devour » (anglais) |
| R19 | Recherche dans le Manifest | « source:raid » |
| R20 | Legendarium et Accomplissements | `+"phrase exacte" -mot` |

Le faux Manifest (`tests/logique/fixtures/fauxManifest.ts`) est complété si besoin pour que chaque recherche rende **au moins deux objets et en écarte au moins un** (sinon l'instantané ne prouve rien) ; ce complément se fait dans C2-0, avant l'instantané.

**Optimisations** (`optimisations-reference.json`, suite `tests/logique/optimisations-reference.test.ts`), sur les pièces de test existantes (`optimiseur*.test.ts`, `build-optimiseur.test.ts`, `fixtures/casqueChatoyant.ts`) : O1 à O6 avec `optimiserArmures` (objectifs simples, objectifs inatteignables, exotique « choix », exotique « aucune », pièce imposée par `verrous`, doctrine non prismatique) ; O7 à O12 avec `optimiserBuild` (minimums atteignables, inatteignables, `"tous"`, `"aucun"`, `"fixe"`, masterwork « legendaire »).

**Relevé sur les vraies données** (Claude, dans Chrome, sur le site 0.11.1 avant le premier merge de C2-4) : R1 à R20 adaptées au compte d'Ory (nombre de résultats et 10 premiers noms), consignées dans la PR de C2-0 ; refaites en recette sur la préversion (§5).

---

### 2.11 Finitions de la recette (C2-11, C2-12, C2-13 ; décisions d'Ory du 28/12/2026)

Points relevés pendant la recette de la 0.12.0 par Claude (dans le Chrome d'Ory) et par Ory. Ory a décidé de les corriger **avant** la PR finale vers `main` (« On corrige », « avant la 0.12.0 », « deux voire trois PR »). La version reste **0.12.0**. Trois sous-lots, une PR chacun, dans cet ordre, après la fusion de C2-4 ter.

#### C2-11 — Recherche : étiquettes, frappe, boutons du bloc compact

1. **Une perk choisie dans les suggestions garde ses accents.**
   - **Avant** : un clic sur « Frénésie » dans les suggestions pose l'étiquette « perk : frenesie » et écrit `perk:frenesie` dans le texte, donc aussi dans le lien « Voir dans la Forge ». En effet, la suggestion transmet la clé normalisée `x.cle`.
   - **Après** : l'étiquette est « perk : Frénésie », et le texte contient `perk:Frénésie`. Les noms qui contiennent une espace sont mis entre guillemets : `ChampRecherche.choisirSuggestion` le fait déjà.
   - **Où** : partout où l'on écrit `suggestionsPerks(…).map((x) => ({ valeur: x.cle, libelle: x.nom }))`, la valeur devient `x.nom`. Il y a quatre endroits : `InventaireArmes.tsx`, `CollectionArmes.tsx`, `Souhaits.tsx` et `ExplorateurCompact.tsx`.
   - **Ce qui ne change pas** : le résultat de la recherche, car la correspondance se fait sur le nom normalisé.
2. **Pas de « Aucun objet ne correspond. » trompeur pendant la frappe d'un critère.**
   - **Avant** : pendant la frappe de `perk:Fréné`, la liste se vide et affiche « Aucun objet ne correspond. ».
   - **Après** : la liste reste vide, mais le message change quand ces trois conditions sont réunies :
     - 0 résultat ;
     - la saisie en cours, qui n'est pas encore une étiquette (`decouperPourAffichage(…).saisie`), commence par une clé de critère permise suivie de « : » ;
     - la liste de suggestions de ce critère n'est pas vide.
   - **Message affiché** dans ce cas, à la place de « Aucun objet ne correspond. » : « Terminez le critère : choisissez une suggestion, ou tapez une espace. ».
   - **Sinon**, par exemple pour une perk qui n'existe pas, « Aucun objet ne correspond. » reste affiché.
   - **Où** : `ExplorateurForge.tsx`, qui rend ce message pour la Forge et pour le bloc compact.
   - *Choix de Claude* : le filtrage n'est pas modifié, pour que les instantanés R1 à R20 restent identiques.
3. **Les boutons Où et Quoi du bloc « Trouver un objet » passent de 24 px à 32 px de haut.**
   - **Où** : `BoutonSousMenu`, `taille="compacte"`, dans `SelecteurVues.tsx`. Le libellé de repli, quand il n'y a pas de visuel, passe de 0,7 rem à 0,75 rem.
   - **Contrôles** :
     - la barre Où × Quoi du bloc tient sur une ligne à 1 150 px ;
     - elle passe à la ligne sans déborder à 380 px.
   - *Choix de Claude* : 32 px. La Forge garde sa taille.

#### C2-12 — Optimiseur : glisser-déposer, ordre des solutions, boutons − / +

1. **Bug du glisser-déposer des pastilles.**
   - **Fiche** : `documentation/bugs/BUG-PASTILLES-GLISSER-2026-12-28.md`.
   - **Symptôme** : à la souris, faire glisser une pastille ne change pas l'ordre (Ory, 28/12).
   - **Correctif attendu** : **toute la carte** d'une stat qui a un minimum reçoit le dépôt (`data-objectif`).
     - Pendant le survol, la carte visée a un contour cyan `#8ff3ff`.
     - La pastille déplacée prend la place de celle de la carte visée (`placerPriorite`).
     - Un dépôt sur une carte sans minimum ne change rien.
   - **Ce qui ne change pas** : les flèches ← → et le texte de la ligne « Ordre de priorité ».
2. **Ordre des solutions en mode « Atteindre des minimums »**, sur décision d'Ory (« solution de tri maintenant »).
   - **Avant** : un onglet par exotique, dans l'ordre de l'inventaire. Les solutions complètes sont noyées : avec « Au choix de l'outil », il y a 55 onglets sur le compte d'Ory.
   - **Après** : l'**affichage** trie les solutions :
     - d'abord celles qui atteignent tous les minimums (`manque === 0`) ;
     - puis par `manque` croissant ;
     - à égalité, l'ordre du moteur est gardé (tri stable).
   - Les onglets sont renumérotés après le tri (« Solution 1 » est la première affichée).
   - **Où** : `OptimiseurArmures.tsx`, en mode minimums seulement. On trie une copie de `resultat.solutions`.
   - **Ce qui ne change pas** : le moteur (`optimiseurFusionne.ts`, `buildOptimizer.ts`), les instantanés O1 à O12 et le mode « Viser des valeurs ».
   - **Renvoyé après la 0.12.0** : le moteur des minimums arrondit chaque pièce au palier supérieur avant d'additionner, donc il croit atteints des ensembles auxquels il manque des points. Voir la fiche `BUG-OPTIMISEUR-PALIERS-PAR-PIECE-2026-12-28.md` (diagnostiqué), à corriger dans un chantier du moteur, car les instantanés O changeront.
3. **Boutons « − » et « + » des six cartes, plus visibles.**
   - **Avant** : 24 × 24 px, fond transparent ; le mot « objectif » ou « minimum » touche le « − ».
   - **Après** :
     - boutons de 28 × 28 px, sur fond `#232733`, signe en `#e8ebef`, en gras, de taille 1 rem ;
     - un filet de 1 px `#3a3f4b` entre chaque bouton et le champ ;
     - au survol et au focus clavier, le signe passe en cyan `#8ff3ff` ;
     - au moins 6 px entre le mot « objectif » ou « minimum » et le cadre des boutons.
   - **Contrôle** : à 1 150 px et à 380 px, le mot n'est jamais recouvert. On le vérifie en mesurant le bord droit du mot et le bord gauche du cadre.

#### C2-13 — Build Analyzer : les blocs du score repliables et à équerres, « Tout replier »

1. **Les six cartes du score deviennent des blocs repliables à équerres**, comme Doctrine, Mon Build et les autres : « 0. Contexte du build » (`BlocContexte.tsx`), puis « 1. Doctrine élémentaire » à « 5. Statistiques » (`PilierCarte.tsx`).
   - Elles utilisent le composant existant `BlocRepliable`, avec six nouveaux identifiants : `contexte`, `pilier-1`, `pilier-2`, `pilier-3`, `pilier-4` et `pilier-5`.
   - **Libellés** pour les lecteurs d'écran : « 0. Contexte du build », « 1. Doctrine élémentaire », « 2. Armes et Armures », « 3. Artefact », « 4. Effets du Build », « 5. Statistiques ».
   - L'état ouvert ou replié reste **en mémoire de session seulement**, comme les blocs actuels : **aucune clé de stockage nouvelle** (Article X).
2. **Titres dessinés**.
   - Claude les livre, dérivés des titres actuels (`public/assets/titres/titre-*.svg`) par la même transformation que les blocs existants : cadre élargi, séparateur, losange « + » pour replié, « − » cyan pour déplié.
   - **Dossier** : `documentation/identite-visuelle/livraisons/titres-score-repliables/`. Il contient 12 SVG, l'aperçu et les entrées à ajouter à `src/data/forge/forgeAssets.ts`.
   - Vibe copie les SVG dans `public/assets/blocs-repliables/` et ajoute ces entrées.
3. **La note du pilier** (« 100/100 », avec le badge « simulé » s'il y a lieu) reste visible **sur la ligne du titre**, que le bloc soit replié ou déplié.
   - Le composant `BlocRepliable` reçoit une propriété facultative `aDroite?: ReactNode`, rendue à droite du titre, hors du bouton.
   - Ce qui ne change pas pour les blocs existants : sans `aDroite`, rien ne change.
4. **Ouverture au départ** (décision d'Ory du 28/12/2026, « Replié ») : les six blocs du score sont **repliés** au départ (le panneau Score montre déjà leurs notes) ; les cinq autres blocs de Build Analyzer restent ouverts comme aujourd'hui. Le fournisseur part avec tous les blocs ouverts sauf `contexte` et `pilier-1` à `pilier-5`.
5. **« Tout replier » / « Tout déplier »**.
   - Le bouton est à la charte (`BoutonEquerre`, compact), aligné à droite, au-dessus du premier bloc de Build Analyzer (« Trouver un objet »), avec l'attribut `data-tout-replier`.
   - Si au moins un bloc de Build Analyzer est ouvert, le bouton s'appelle « Tout replier » et ferme les **onze** blocs de la vue : trouver-objet, doctrine, mon-build, artefact, sauvegarde, et les six du score.
   - Sinon, il s'appelle « Tout déplier » et les ouvre tous.
   - Les blocs des autres vues (`connexion-compte`) ne sont pas touchés.
   - Le fournisseur `BlocsRepliablesProvider` expose `replierTout(ids)` et `deplierTout(ids)`.
6. **Les boutons du panneau Score** (« 1. Doctrine élémentaire · 100/100 », …, « Contexte : … ») **ouvrent** le bloc s'il est replié, puis amènent l'écran jusqu'à lui.
   - Le principe est le même que l'ancien « Aller à » : on ouvre, on attend le rendu, puis on défile.
   - Les ancres `data-pilier` et `data-bloc-contexte` sont gardées.
7. **Ce qui ne change pas** :
   - le contenu des cartes (textes, barres, graphique du pilier 5) ;
   - le score (Article I) ;
   - le panneau Score lui-même ;
   - la vue Compte.

### 2.12 Dernières finitions avant la livraison (C2-14 ; décisions d'Ory du 29/12/2026)

Trois remarques d'Ory du 29/12/2026, vues sur le site **et** sur le `.exe` qu'il a fabriqué lui-même depuis `draft-ergonomie`. Ory a décidé de les corriger **avant la 0.12.0**, en une seule PR. La version reste 0.12.0.

1. **« Trouver un objet » : l'état des données du jeu est masqué quand tout est prêt** (choix d'Ory : « Masquer quand tout est prêt »).
   - **Avant** : en haut du bloc, il y a toujours « ✅ FR + EN chargés », puis la ligne « Recherche bilingue active — tapez en français ou en anglais, l'affichage reste en français. ».
   - **Après**, quand le français **et** l'anglais sont chargés : ni « ✅ FR + EN chargés », ni la ligne « Recherche bilingue active… ». La barre du haut dit déjà « Données du jeu prêtes », et la ligne d'aide sous le champ dit « En français ou en anglais ».
   - **Ce qui reste affiché**, comme aujourd'hui :
     - les états intermédiaires ou en défaut : « ◯ non chargé », « ✅ FR chargé » sans l'anglais ;
     - les lignes « Préparation de l'anglais… » et « Données du jeu en anglais non chargées… » ;
     - le bouton « Ajouter l'anglais… » ;
     - le message de téléchargement et le bouton de développement.
   - **Où** : `src/components/RechercheManifest.tsx`, seulement l'affichage de ces deux textes quand `dbFr && dbEn`.
2. **Optimiseur : les petites lignes de chiffres tiennent toujours sur une ligne** (« Fige sur 1 ligne »).
   - **Avant** : selon la largeur (site ou `.exe`, taille de la fenêtre), deux textes passent sur deux lignes :
     - « Équipement actuel : manque N points », à côté du bouton « Calculer » ;
     - l'en-tête des six cartes, « Santé … actuel N ».
   - **Après** : chacun de ces deux textes reste **sur une seule ligne** (`white-space: nowrap`).
     - Si la place manque à côté du bouton, la phrase entière passe sous le bouton, mais sur une ligne.
     - Si une carte est trop étroite, l'en-tête garde le nom et « actuel N » sur une ligne, en réduisant l'écart, sans rien couper ni faire déborder.
   - **Où** : `src/components/OptimiseurArmures.tsx`.
3. **« Détails » d'un objet de la Collection : les statistiques du modèle** (choix d'Ory : « Afficher les stats du modèle »).
   - **Avant** : pour un objet **non possédé** (Collection, ou objet de la Collection ajouté à Mon Build), le bloc « Statistiques » dit « Statistiques non disponibles pour cet exemplaire. ». C'était déjà le cas en 0.11.1 : un objet non possédé n'a pas de stats d'exemplaire (composant 304).
   - **Après** : pour une **arme** sans exemplaire (`!piece.itemInstanceId`), le bloc s'appelle « Statistiques du modèle ».
     - Il affiche les stats calculées par la fonction existante `calculerStatsArme(db, itemHash, [])` : les `investmentStats` de base de la définition, interpolés par le groupe de stats, comme pour le calcul du lot 2.
     - Il ajoute la phrase « Sans perks ni mods : celles de votre exemplaire peuvent différer. ».
     - Si le calcul ne donne aucune stat, la phrase reste « Statistiques non disponibles pour ce modèle. ».
   - **Ce qui ne change pas** :
     - une arme **possédée** garde ses vraies stats du jeu, avec le réel → simulé ;
     - une simulation de perks sur un objet de la Collection continue de passer par `comparerStatsArme` ;
     - les armures ne changent pas ;
     - la règle « les stats d'une arme ne changent que par les perks, les mods et la pièce maîtresse » (spec des stats d'arme, §8) n'est pas touchée.
   - **Où** : `src/components/StatsArme.tsx` seulement. Aucune nouvelle fonction de calcul : on réutilise `calculerStatsArme`.
   - **Contrôle de cohérence** : pour toute arme du faux Manifest, chaque valeur « modèle » est un nombre entre 0 et le maximum de sa stat (`maximum` de `listerStatsArme`), sans `NaN`, et au moins une stat est non nulle pour une arme qui a des `investmentStats`.

## 3. Périmètre

### 3.0 Découpage en sous-lots (approuvé par Ory le 24/12/2026, « 1 »)

| Sous-lot | Branche | Contenu | Par |
|---|---|---|---|
| **C2-0** préparation et filet | préparation : commit sur `draft-ergonomie` ; filet : `draft-ergo-c2-0-filet` | préparation : `draft-ergonomie` remise à jour sur `main` ; version `0.12.0-provisoire` ; bloc `[context.draft-ergonomie]` de `netlify.toml` remis avec `ignore = "exit 1"` **avec l'accord explicite d'Ory au moment du push** ; ligne INDEX de cette spec. Filet : §2.10 (instantanés sur le code actuel) | Claude (préparation, relevé réel) ; Vibe (filet) |
| **C2-1** moteur de recherche | `draft-ergo-c2-1-moteur-recherche` | §2.1 | Vibe |
| **C2-2** pièces de la charte | `draft-ergo-c2-2-charte` | §2.2 | Vibe |
| **C2-2 bis** molette (Bug fix) | `draft-ergo-c2-2b-molette-bulle` | §2.2 bis | Vibe (+ Claude : relevé) |
| **C2-3** Forge Où × Quoi | `draft-ergo-c2-3-forge-ou-quoi` | §2.3 | Vibe |
| **C2-4a** Forge Armes : module commun et Inventaire | `draft-ergo-c2-4a-inventaire-armes` | §2.4 (module `explorateurArmes.ts`, composant `ExplorateurForge`, Inventaire › Armes) | Vibe |
| **C2-4 bis** index des perks (Bug fix, ajouté le 25/12/2026, accord d'Ory) | `draft-ergo-c2-4bis-index-perks` | fiche `documentation/bugs/BUG-INDEX-PERKS-PARTAGE-2026-12-25.md` : l'index des perks, mis en cache par base seule, rendait à la Collection l'index réduit aux armes possédées si l'Inventaire l'avait construit en premier ; correctif limité à `src/lib/manifest/indexPerksArmes.ts` (index complété à la demande). Fait : PR #149 | Vibe |
| **C2-4b** Forge Armes : Collection | `draft-ergo-c2-4b-collection-armes` | §2.4 (Collection › Armes, effets des perks possibles) | Vibe |
| **C2-4 ter** perks des armes façonnées (Bug fix, ajouté le 28/12/2026 pendant la recette, accord d'Ory) | `draft-ergo-c2-4ter-perks-faconnees` | fiche `documentation/bugs/BUG-PERKS-FACONNEES-INVENTAIRE-2026-12-28.md` : dans Forge › Inventaire › Armes, l'index des perks possibles (lu pour les armes façonnées) ne se construisait que par les suggestions de `perk:` ; un mot libre ou une étiquette arrivée toute faite (lien du bloc compact) oubliait les armes façonnées en silence. Correctif limité à `src/components/InventaireArmes.tsx` (index démarré dès que le texte n'est pas vide, comme la Collection) | Vibe |
| **C2-5a** Forge Armures : Inventaire et Collection (découpage décidé par Ory le 26/12/2026) | `draft-ergo-c2-5a-forge-armures` | §2.5 (module `explorateurArmures.ts`, `ExplorateurForge` réglable, Inventaire › Armures, Collection › Armures). Fait : PR #151 | Vibe |
| **C2-5b** Forge Souhaits | `draft-ergo-c2-5b-souhaits` | §2.5 (Souhaits : recherche et filtres des armes au-dessus des sections, cartes inchangées) | Vibe |
| **C2-6a** « Transférer vers » dans la fenêtre Détails (découpage décidé par Ory le 26/12/2026) | `draft-ergo-c2-6a-transfert-details` | §2.6 | Vibe |
| **C2-6b** anglais sur les perks (décision d'Ory du 26/12/2026) | `draft-ergo-c2-6b-anglais-perks` | §2.4 (« En anglais ») : index anglais des perks, mots libres, `perk:` et `effet:` en anglais dans la Forge (Collection, Inventaire, Souhaits) | Vibe |
| **C2-6c1** données de recherche de la Forge dans des outils partagés (découpage décidé par Ory le 27/12/2026) | `draft-ergo-c2-6c1-outils-partages` | §2.7 (préparation) : quatre hooks `useExploration…` (Collection et Inventaire, armes et armures) repris des écrans de la Forge, avec un paramètre `actif` ; **aucun changement visible** | Vibe |
| **C2-6c2** Build Analyzer compact « Trouver un objet » | `draft-ergo-c2-6c2-compact` | §2.7 | Vibe |
| **C2-7** Legendarium | `draft-ergo-c2-7-legendarium` | §2.8 (Legendarium) | Vibe |
| **C2-8** Accomplissements | `draft-ergo-c2-8-accomplissements` | §2.8 (Accomplissements) | Vibe |
| **C2-9a** optimiseur, moteur | `draft-ergo-c2-9a-optimiseur-moteur` | §2.9 C2-9a | Vibe |
| **C2-9b1** optimiseur, page et mode « valeurs » | `draft-ergo-c2-9b1-optimiseur-page` | §2.9 C2-9b : la vue `optimiseur` ouverte par les deux boutons de Mon Build, le choix du mode, les réglages, le mode « Viser des valeurs » sur `optimiser()`, « Enregistrer comme build simulé » en mode valeurs, retrait de « Énergie libre » et du bouton « Optimisation » de la Forge ; le mode « minimums » montre encore l'ancien formulaire (découpage du 28/12/2026) | Vibe |
| **C2-9b2** optimiseur, mode « minimums » | `draft-ergo-c2-9b2-optimiseur-minimums` | §2.9 C2-9b : le mode « Atteindre des minimums » sur les mêmes cartes, pastilles de priorité, tableau « Masterwork supposé », retrait de l'ancien formulaire | Vibe |
| **C2-11** recherche, finitions (ajouté le 28/12/2026, décision d'Ory) | `draft-ergo-c2-11-recherche-finitions` | §2.11 C2-11 : accents des perks choisies en suggestion, message pendant la frappe d'un critère, boutons du bloc compact à 32 px | Vibe |
| **C2-12** optimiseur, finitions (ajouté le 28/12/2026, décision d'Ory) | `draft-ergo-c2-12-optimiseur-finitions` | §2.11 C2-12 : bug du glisser-déposer (fiche `BUG-PASTILLES-GLISSER-2026-12-28.md`), tri des solutions du mode minimums, boutons − / + | Vibe |
| **C2-13** blocs du score repliables (ajouté le 28/12/2026, décision d'Ory) | `draft-ergo-c2-13-blocs-score` | §2.11 C2-13 : les six cartes du score en blocs repliables à équerres, « Tout replier / Tout déplier », boutons du panneau Score qui ouvrent le bloc | Vibe (+ Claude : titres dessinés) |
| **C2-14** dernières finitions (ajouté le 29/12/2026, décision d'Ory) | `draft-ergo-c2-14-finitions` | §2.12 : état des données masqué quand tout est prêt (« Trouver un objet »), lignes de l'optimiseur sur une ligne, statistiques du modèle dans « Détails » d'un objet de la Collection | Vibe |
| **C2-10** livraison | `draft-ergo-c2-10-livraison` | version `0.12.0`, retrait du bloc Netlify (accord d'Ory), DEVLOG, INDEX, TODO, A-TESTER ; puis PR finale vers `main` | Claude |

Ordre : C2-0, puis C2-1 et C2-2 (les sous-lots 3 à 8 en dépendent), C2-2 bis, puis C2-3 à C2-9b dans l'ordre, une PR à la fois. C2-9a ne dépend que de C2-0 : il peut passer plus tôt si Vibe attend une relecture.

### 3.1 Dans le périmètre (fichiers)

**Nouveaux** :
- `src/lib/recherche/requete.ts` (C2-1)
- `src/components/charte/MenuChoix.tsx`, `ChampRecherche.tsx`, `PlusDeFiltres.tsx` (C2-2)
- `src/components/ExplorateurForge.tsx` (C2-4)
- `src/components/ExplorateurCompact.tsx` (C2-6)
- `src/lib/forge/optimiseurFusionne.ts` (C2-9a)
- `documentation/bugs/BUG-MOLETTE-BULLE-<date>.md` (C2-2 bis)
- tests : `tests/logique/recherche-requete.test.ts`, `recherches-reference.test.ts`, `optimisations-reference.test.ts`, `optimiseur-fusionne.test.ts`, `tests/logique/instantanes/recherches-reference.json`, `optimisations-reference.json` ; `tests/ui/menu-choix.py`, `entree-menu-choix.tsx`, `recherches-reference.py`, `explorateur-compact.py`, `entree-explorateur-compact.tsx`

**Modifiés** :
- C2-0 : `netlify.toml`, `package.json`, `package-lock.json` (version), `documentation/specs/INDEX.md`, `DEVLOG.md`, `TODO.md`, `documentation/identite-visuelle/livraisons/titre-trouver-objet/` (préparation, Claude) ; `tests/logique/fixtures/fauxManifest.ts`, `tests/ui/faux/inventaire.ts` (si complément nécessaire)
- C2-1 : `src/lib/legendarium/modele.ts` (réexport)
- C2-2 : `src/styles/charte.css`, `src/components/BarreRechercheLoadouts.tsx`, `BlocContexte.tsx`, `ResumeBuild.tsx` (menu du personnage), `SelecteurArtefact.tsx`, `VueAccomplissements.tsx` (tri), `Souhaits.tsx` (perk visée)
- C2-2 bis : `src/components/InfobullePerk.tsx` (ou le fichier où la fiche prouve la cause), `documentation/bugs/INDEX.md`, `tests/ui/infobulle-perk.py`
- C2-3 : `src/components/PageForge.tsx`, `src/pages/DashboardPage.tsx` (mémoire Où/Quoi, demande d'optimiseur)
- C2-4a : `src/lib/forge/explorateurArmes.ts` (nouveau), `src/lib/recherche/requete.ts` (`valeursCritere`, `remplacerCriteres`), `src/components/ExplorateurForge.tsx` (nouveau), `src/components/InventaireArmes.tsx`
- C2-4b : `src/components/CollectionArmes.tsx`, `src/lib/manifest/catalogueArmes.ts` et `src/lib/manifest/indexPerksArmes.ts` (descriptions des perks possibles pour `effet:`), `ExplorateurForge.tsx` (lignes de Collection)
- C2-4 ter : `src/components/InventaireArmes.tsx`, `documentation/bugs/BUG-PERKS-FACONNEES-INVENTAIRE-2026-12-28.md`, `documentation/bugs/INDEX.md`
- C2-5 : `src/components/InventaireArmures.tsx`, `CollectionArmures.tsx`, `Souhaits.tsx`, `src/lib/manifest/catalogueArmures.ts` (si besoin)
- C2-6 : `src/components/FenetreDetailsPiece.tsx`, `RechercheManifest.tsx`, `BlocRepliable.tsx` (identifiant `trouver-objet`), `src/data/forge/forgeAssets.ts` et `public/assets/blocs-repliables/` (visuels livrés par la charte), `src/pages/DashboardPage.tsx` ; supprimés si plus utilisés : `SelecteurInventaire.tsx`, `MenuDerouantIcone.tsx`
- C2-7 : `src/components/Bibliotheque.tsx`, `src/lib/legendarium/modele.ts` (`rechercherPages`, précisions du 27/12/2026, §2.8)
- C2-8 : `src/components/VueAccomplissements.tsx`, `src/lib/bungie/sceaux.ts` (`filtrerSceaux`, précisions du 28/12/2026, §2.8)
- C2-9a : `src/lib/forge/optimiseurPieces.ts` (paramètre `masterwork`), `src/data/buildOptimizer.ts` (export de `bonusMasterworkHypothetique`, rien d'autre)
- C2-9b1 : `src/components/OptimiseurArmures.tsx`, `PageOptimiseur.tsx`, `PageForge.tsx` et `InventaireArmures.tsx` (retrait de l'optimiseur de la Forge), `src/pages/DashboardPage.tsx` (les deux boutons ouvrent la vue `optimiseur`, Q5), `ResumeBuild.tsx` seulement si besoin
- C2-9b2 : `src/components/OptimiseurArmures.tsx`, `PageOptimiseur.tsx`, `src/lib/forge/optimiseurPlan.ts` (pièce sans `option`), `src/lib/forge/prioritesOptimiseur.ts` (nouveau) (précisions du 28/12/2026, §2.9)
- C2-11 : `src/components/InventaireArmes.tsx`, `CollectionArmes.tsx`, `Souhaits.tsx`, `ExplorateurCompact.tsx` (valeur des suggestions), `ExplorateurForge.tsx` (message), `SelecteurVues.tsx` (`BoutonSousMenu` compact)
- C2-12 : `src/components/OptimiseurArmures.tsx`, `documentation/bugs/BUG-PASTILLES-GLISSER-2026-12-28.md`, `documentation/bugs/INDEX.md`
- C2-13 : `src/components/BlocRepliable.tsx` (+ `BlocRepliable.css` si besoin), `PilierCarte.tsx`, `BlocContexte.tsx`, `src/pages/DashboardPage.tsx`, `src/data/forge/forgeAssets.ts`, `public/assets/blocs-repliables/` (12 titres livrés par Claude)
- C2-14 : `src/components/RechercheManifest.tsx`, `src/components/OptimiseurArmures.tsx`, `src/components/StatsArme.tsx`
- C2-10 : `package.json`, `package-lock.json`, `netlify.toml`, `DEVLOG.md`, `documentation/specs/INDEX.md`, `TODO.md`

**Tests existants à adapter** (assertions équivalentes, jamais affaiblies, nommés dans la PR du sous-lot) :
- C2-3 : `tests/ui/forge.py`, `tests/logique/cablage-forge.test.ts`, `tests/ui/entree-forge.tsx`
- C2-4a : `tests/ui/forge-inventaire.py`, `faconnee-listes.py`, `parcours-perks.py`, `saisons.py`, `recherches-reference.py` (pilotage de R11 à R14) ; nouvelle suite `tests/logique/explorateur-armes.test.ts`
- C2-4b : `tests/ui/forge.py` (partie Collection), `recherches-reference` (R1 à R10)
- C2-4 ter : `tests/ui/forge-inventaire.py` (contrôles nouveaux, rouges sur `a189915`), `tests/ui/entree-forge.tsx` (si besoin, pour passer une demande « Voir dans la Forge » à `PageForge`)
- C2-5 : `tests/ui/forge-armures.py`, `forge-collection-armures.py`, `bouton-souhaits.py`
- C2-6 : `tests/ui/inventaire.py`, `parcours-inventaire.py`, `parcours-equiper.py`, `infobulle-build-analyzer.py`, `fenetre-au-dessus.py`, `manifest-demarrage.py`, `transfert.py`, et leurs `entree-*.tsx` ; `tests/logique/index-par-tranches.test.ts` si elle vise l'écran
- C2-7 : `tests/ui/legendarium-recherche.py`, `tests/logique/legendarium-acceptation.test.ts`, `tests/logique/legendarium-modele.test.ts`, `tests/logique/legendarium-page.test.tsx`, `tests/ui/entree-legendarium-recherche.tsx` (ajoutés le 27/12/2026, §2.8)
- C2-8 : `tests/ui/vue-accomplissements.py`, `tests/logique/sceaux.test.ts`, `tests/logique/legendarium-modele.test.ts` (contrôle C2-7 n° 11) (ajoutés le 28/12/2026, §2.8)
- C2-9b1 : `tests/ui/optimiseur-ecran.py`, `entree-optimiseur.tsx`, `tests/logique/optimiseur-ui.test.ts`, `tests/logique/cablage-forge.test.ts`, `tests/ui/forge.py`, `entree-forge.tsx`, `entree-resumebuild.tsx`, et toute série qui ouvrait l'optimiseur par la Forge (liste par `grep` dans la PR) ; nouveaux : `tests/ui/page-optimiseur.py`, `entree-page-optimiseur.tsx` (ajoutés à `PORTE-RELEASE.txt`)
- C2-9b2 : `tests/ui/page-optimiseur.py`, `optimiseur-ecran.py`, leurs `entree-*.tsx`, `tests/logique/optimiseur-ui.test.ts`, `tests/logique/optimiseur-plan.test.ts` (ou la suite qui teste `construirePlan`), `tests/logique/priorites-optimiseur.test.ts` (nouveau)
- C2-11 : `tests/ui/forge-inventaire.py`, `forge.py`, `explorateur-compact.py` (ou `trouver-objet`), `bouton-souhaits.py` (étiquettes posées par une suggestion), `recherches-reference` (instantanés inchangés)
- C2-12 : `tests/ui/optimiseur-ecran.py`, `page-optimiseur.py`
- C2-13 : toute série qui lit `.pilier-carte`, `data-pilier` ou `data-bloc-contexte` (liste par `grep` dans la PR), `tests/ui/blocs-repliables*` s'il existe ; nouvelle série `tests/ui/blocs-score.py` + `entree-*.tsx` si besoin (ajoutée à `PORTE-RELEASE.txt`)
- C2-14 : `tests/ui/trouver-objet.py` (ou `manifest-demarrage.py`), `optimiseur-ecran.py`, `fenetre-details.py` (ou `stats-arme` s'il existe) ; une suite logique si le calcul « modèle » a besoin d'un contrôle pur

### 3.2 Hors périmètre (explicite — Article V)

- **Scoring** (Article I) : aucun fichier de `src/lib/scoring/` ; aucun score ne change.
- **Moteurs d'optimisation** : `resoudre` (`optimiseur.ts`) et `optimiserBuild` ne sont **pas réécrits** ; seuls le paramètre `masterwork` (avec « Aucune » = identique) et l'export d'une fonction existante sont permis.
- **La Doctrine dans la Forge** (décision d'Ory du 24/12).
- **Les cartes de Souhaits**, les cartes d'armes et d'armures de la Forge (hors emplacement et surlignage), la fenêtre Détails (hors « Transférer vers »), le panneau Résultat.
- **Nouvelles écritures chez Bungie**, et un bouton « Équiper » par objet.
- **C3** (aide, présentation, lexique) ; chantiers performance et smartphone.

---

## 4. Règles métier et contraintes

- **Article I** : aucun changement de score ; l'optimiseur fusionné appelle les moteurs existants (garde-fou O1 à O12).
- **Article II** : aucune écriture nouvelle. « Transférer vers » est l'écriture existante, déplacée (§2.6). L'optimiseur n'écrit rien chez Bungie (texte de l'écran : « Rien n'est modifié en jeu. »).
- **Article III** : chaque logique nouvelle a sa suite (`recherche-requete`, `recherches-reference`, `optimisations-reference`, `optimiseur-fusionne`).
- **Article V** : un sous-lot = son périmètre §3.1 ; fichiers communs fusionnés, jamais écrasés.
- **Article VI** : maquettes C2-1, C2-1 bis, C2-2, C2-3 présentées ; tout déplacement d'interface est listé ici (§2.3 à §2.9) ; aucun code avant validation de cette spec.
- **Article VIII** : aucune dépendance nouvelle (glisser-déposer du navigateur, pas de bibliothèque).
- **Article IX** : tests d'interface nouveaux ajoutés à `PORTE-RELEASE.txt` (`menu-choix`, `recherches-reference`, `explorateur-compact`).
- **Article X** : **aucune clé de stockage nouvelle ni renommée** (mémoire de la Forge pendant la session seulement, Clarify Q6) ; `forge-armory.optimiseur.v1` gardée telle quelle (champ `energieLibre` lu mais ignoré) ; rien de nouveau dans les builds enregistrés, exportés ou partagés ; un build enregistré par l'optimiseur garde le format actuel.
- **Article XI** : chaque décision d'Ory est consignée au DEVLOG du même commit.
- **Exports** : perks et mods réels seulement ; « Enregistrer comme build simulé » ne met dans le load-out aucun mod simulé.
- **Textes** : vouvoiement ; termes du jeu en français officiel ; une donnée absente s'affiche « non disponible » ; pas de `window.confirm`, `alert`, `prompt` (confirmations par `Confirmation.tsx`).

---

## 5. Critères d'acceptation (testables)

À cocher sur le **site** (préversion) **et** sur le **`.exe`** 0.12.0-provisoire quand c'est indiqué ; largeurs 1 150 px et 380 px pour les écrans touchés (à 380 px : rien ne se coupe ni ne déborde, la rangée de filtres passe à la ligne). Base de `A-TESTER-0.12.0.pdf`.

**C2-0 — filet**
1. Les suites `recherches-reference` et `optimisations-reference` passent sur le code actuel (instantanés pris). *(CI)*
2. Chaque recherche R1 à R20 rend au moins deux objets et en écarte au moins un sur les données de test. *(CI)*

**C2-1 — moteur**
3. `recherche-requete` verte ; `legendarium-modele`, `sceaux` et `surlignage` vertes sans assertion retirée. *(CI)*

**C2-2 — charte**
4. Les six menus convertis (Load-outs, contexte, personnage, artefact, tri d'Accomplissements, perk visée d'un souhait) s'ouvrent en puces à équerres, se ferment à Échap et au clic ailleurs, se pilotent au clavier, et changent la même valeur qu'avant. *(test UI + A-TESTER, site et .exe)*
5. Aucun menu du navigateur ne reste sur ces six écrans. *(test UI)*

**C2-2 bis — molette**
6. Dans une fenêtre Détails, la molette au-dessus d'une bulle de perk ouverte fait défiler la fenêtre, pas la page derrière. *(test UI + A-TESTER)*

**C2-3 — Forge Où × Quoi**
7. La barre montre « Où » (Collection, Inventaire, Souhaits) et « Quoi » (Armes, Armures) sur une ligne à 1 150 px ; après C2-9b, aucun bouton « Optimisation » (il reste seul, à droite, de C2-3 à C2-9b). *(test UI + A-TESTER)*
8. Inventaire › Armures, puis Souhaits, puis Inventaire : on retombe sur Inventaire › Armures ; sur Souhaits, « Armures » est grisé avec sa raison au survol. *(test UI + A-TESTER)*
9. Connecté, inventaire chargé : la Forge s'ouvre sur Inventaire › Armes ; non connecté : sur Collection › Armes ; en revenant dans la Forge, elle rouvre sur le dernier choix. *(test UI + A-TESTER)*
10. Le bouton « Forge » d'une fenêtre Détails ouvre Inventaire › Armes ou Armures selon l'objet, avec « Retour à … ». *(test UI, existant adapté)*

**C2-4a et C2-4b — Forge Armes** (Inventaire en C2-4a, Collection en C2-4b)
11. Une seule zone de recherche ; « perk: Frénésie » posé en étiquette, retiré par « × » ; « élément: Solaire » allume le filtre Élément, et l'inverse. *(test UI + A-TESTER)*
12. Les filtres et « Plus de filtres » sont ceux du §2.4, à la charte ; la grande case grise « Seulement les armes façonnées » a disparu. *(test UI + A-TESTER)*
13. « ✕ Tout effacer » vide la recherche et les filtres, sans changer Où ni Quoi. *(test UI)*
14. Les cartes d'Inventaire montrent l'emplacement ; le perk cherché est surligné ; aucune action réelle dans la liste. *(test UI + A-TESTER)*
15. R1 à R14 rendent les mêmes armes qu'à C2-0, hors différences acceptées en Clarify (listées dans la PR). *(CI)*

**C2-4 ter — perks des armes façonnées** (ajouté le 28/12/2026, fiche BUG-PERKS-FACONNEES-INVENTAIRE)
15 bis. Dans Forge › Inventaire › Armes, une arme façonnée qui a la perk parmi ses perks possibles est trouvée, même si la perk n'est pas tirée sur l'exemplaire. Cela vaut par le mot libre, par une étiquette `perk:` arrivée toute faite (lien « Voir les N résultats dans la Forge → » du bloc compact) et par les suggestions. Le lien du bloc compact donne le même nombre que le bloc. *(test UI + A-TESTER)*

**C2-5 — Armures, Collection, Souhaits**
16. Armures : filtres Classe, Emplacement, Rareté, Ensemble, Plus de filtres. R15, R16 identiques. *(CI + A-TESTER)*
17. Collection : mêmes filtres qu'Inventaire, armes jamais obtenues grisées, « Obtenue ou non » et « Définitions » dans « Plus de filtres ». *(test UI + A-TESTER)*
18. Souhaits : même recherche et mêmes filtres ; les cartes de Souhaits sont inchangées (roll, prises, « Retirer » avec confirmation). *(test UI + A-TESTER)*

**C2-6 — Build Analyzer compact et « Transférer vers »**
19. Au-dessus de « Doctrine et élément », un seul bloc « Trouver un objet » ; « Recherche dans le Manifest » et « Mon Inventaire » ont disparu. *(test UI + A-TESTER, site et .exe)*
20. Recherche et filtres vides : aucune ligne affichée. Avec une recherche : 6 lignes au plus, emplacement ou « obtenue / jamais obtenue », « + Mon Build », clic → Détails. *(test UI + A-TESTER)*
21. « Voir les N résultats dans la Forge → » ouvre la Forge sur le même Où, le même Quoi et la même recherche. *(test UI + A-TESTER)*
22. Dans la fenêtre Détails d'un objet possédé, « Transférer vers » (doré) déplace l'objet ; l'inventaire est relu ; un seul transfert à la fois. *(test UI + A-TESTER sur le compte réel, site et .exe)*
23. Les données du jeu se chargent comme avant (barre « Prêt », mise à jour automatique, anglais) : la série `manifest-demarrage` reste verte. *(CI)*
24. R17 à R19 rejouées dans le bloc compact : R19 identique ; R17 et R18 selon la différence acceptée (d) du §2.7 (description propre de l'arme non lue), listée dans la PR. *(CI)*

**C2-7, C2-8 — Legendarium, Accomplissements**
25. Legendarium : étiquettes, « rubrique: », case « Aa », surlignage, barre « Résultat i / N » ; R20 identique (ou différences acceptées). *(test UI + A-TESTER)*
26. Accomplissements : même champ, ligne d'aide, tri et compteur gardés. *(test UI + A-TESTER)*

**C2-9 — optimiseur**
27. `optimiseur-fusionne` verte : O1 à O12 identiques au moteur d'origine ; avec « Supposer masterwork : Aucune », le mode valeurs rend exactement ce que rendait la Forge ; en mode minimums, aucun réglage de mods, colonne « Masterwork supposé ». *(CI + test UI)*
28. L'optimiseur s'ouvre depuis les deux boutons de Mon Build, « Optimiseur » et « Optimiser le build », avec « Retour à Build Analyzer » ; il n'est plus dans la Forge. *(test UI + A-TESTER)*
29. Mode, réglages (Classe, Doctrine prismatique, Supposer masterwork, Exotique à quatre choix dont « Un précis… »), six cartes, pastilles de priorité réordonnables à la souris et au clavier ; « Énergie libre » absente. *(test UI + A-TESTER)*
30. Les quatre actions marchent ; « Enregistrer comme build simulé » crée un load-out marqué « simulé » sans toucher à Mon Build ; aucune requête d'écriture vers Bungie pendant tout l'écran. *(test UI + A-TESTER, site et .exe)*

**C2-11 à C2-13 — finitions de la recette** (ajoutées le 28/12/2026)
27 bis. Une perk choisie dans les suggestions garde ses accents dans l'étiquette et dans le lien vers la Forge ; pendant la frappe de « perk:Fréné », le message « Terminez le critère : choisissez une suggestion, ou tapez une espace. » remplace « Aucun objet ne correspond. » ; les boutons Où et Quoi du bloc « Trouver un objet » font 32 px. *(test UI + A-TESTER)*
27 ter. Optimiseur : une pastille lâchée **sur la carte** d'une autre stat prend sa place (souris) ; en mode minimums, les solutions complètes viennent en premier, puis par manque croissant ; les boutons − / + sont lisibles et le mot « objectif » / « minimum » ne les touche pas, à 1 150 et 380 px. *(test UI + A-TESTER)*
27 quater. Build Analyzer : les six blocs du score ont les équerres et se replient ; la note reste visible replié ; « Tout replier » / « Tout déplier » agit sur les onze blocs de la vue ; un bouton du panneau Score ouvre son bloc puis y amène l'écran ; le score ne change pas. *(test UI + A-TESTER)*
27 quinquies. « Trouver un objet » ne montre plus « ✅ FR + EN chargés » ni « Recherche bilingue active… » quand les deux langues sont chargées (les autres états restent) ; dans l'optimiseur, « Équipement actuel : manque N points » et l'en-tête « Stat … actuel N » des cartes tiennent sur une ligne à 1 150 px, à la largeur du `.exe` et à 380 px ; « Détails » d'une arme de la Collection affiche « Statistiques du modèle » et « Sans perks ni mods : celles de votre exemplaire peuvent différer. ». *(test UI + A-TESTER, site et `.exe`)*

**Relevé réel (Claude, recette)**
31. R1 à R20 sur le compte d'Ory, sur la préversion : mêmes nombres et mêmes 10 premiers noms qu'au relevé de C2-0, hors différences acceptées. *(Claude, dans Chrome)*

---

## 6. Vérifications requises (à chaque sous-lot et à la livraison)

- [ ] `npx tsc -b` : 0 erreur
- [ ] `npm run test:logique` : N/N suites, M/M contrôles (suites ajoutées ou modifiées nommées)
- [ ] `npm run build` : OK
- [ ] `node tests/lancer-interface.mjs` : séries touchées vertes ; CI verte (5 parcours, porte `PORTE-RELEASE.txt` avec les séries nouvelles)
- [ ] Instantanés R et O : identiques, ou différences listées et acceptées par Ory
- [ ] `git diff origin/draft-ergonomie...HEAD --stat` limité au périmètre du sous-lot (Article V)
- [ ] Captures avant / après dans la branche `captures`, dossier `pr-NNN/`, liens de moins de 150 caractères
- [ ] Converge « Convergé » avant le test d'Ory
- [ ] Validation chiffrée d'Ory (A-TESTER-0.12.0) consignée au DEVLOG ; ligne INDEX ; version `0.12.0` dans `package.json` (PR de livraison)

---

## 7. Clarifications (étape Clarify)

### Tour du 2026-12-24 (réponses d'Ory le 24/12/2026 : la réponse recommandée, aux 7 questions)

| # | Question | Réponses proposées (la recommandée en premier) → **réponse d'Ory** | Section mise à jour |
|---|---|---|---|
| Q1 | Plusieurs mots sans signe (« fusil pompe ») : l'objet doit-il les contenir **tous**, ou **au moins un** ? | **Tous** (comme la Collection aujourd'hui ; change le Legendarium et Accomplissements, qui prennent « au moins un ») · Au moins un (comme le Legendarium ; change la Forge) · Chaque endroit garde sa règle → **Tous les mots** | §2.1, §2.4, §2.8 |
| Q2 | Où cherchent les mots sans préfixe ? | **Nom, type, archétype et noms des perks ; « effet: » pour chercher dans les descriptions** · Tout, descriptions comprises (plus de résultats, plus de bruit) · Nom, type et archétype seulement (comme aujourd'hui ; les perks par « perk: ») → **Nom, type, archétype et noms des perks ; « effet: » pour les descriptions** | §2.4 |
| Q3 | Mode « Atteindre des minimums » : l'Optimiseur de build ne règle pas les mods. On garde son moteur ? | **Oui, chaque mode garde son moteur** : en minimums, le tableau montre les pièces et le masterwork supposé, sans colonnes de mods, et « Simuler cette solution » est absent (rien à simuler) · Non : les minimums passent par le moteur de la Forge, avec réglage des mods (propositions différentes de l'ancien outil, le garde-fou devient « au moins aussi bien ») → **Oui, chaque mode garde son moteur** | §2.9 |
| Q4 | Où = Souhaits et Quoi = Armures : les Souhaits n'ont que des armes. | **« Armures » grisé quand Où = Souhaits** (raison au survol : « Les Souhaits ne contiennent que des armes. ») ; en revenant sur Inventaire, on retrouve Armures si on y était · Liste vide avec ce même texte → **« Armures » grisé** | §2.3 |
| Q5 | Mon Build a deux boutons (« Optimiseur » sous les stats, « Optimiser le build »). Après la fusion ? | **Les deux ouvrent l'optimiseur fusionné** (rien de retiré) · Garder seulement « Optimiser le build » · Garder seulement « Optimiseur » → **Les deux ouvrent l'outil** | §2.9 |
| Q6 | La Forge « rouvre sur votre dernier choix » : jusqu'à quand ? | **Pendant la session** (rien d'enregistré ; au prochain lancement, règle d'ouverture) · Sur l'appareil (nouvelle clé de stockage, Article X) → **Pendant la session** | §2.3 |
| Q7 | « Enregistrer comme build simulé » en mode « Viser des valeurs » : que met-on dans le load-out ? | **Les pièces seulement**, avec la phrase « Les réglages de mods ne sont pas enregistrés : suivez le plan en jeu. » · Le bouton seulement en mode minimums → **Les pièces seulement** | §2.9 |

**Corrections de faits du 24/12/2026** (relecture de la PR #142, aucune décision changée) : `source:` n'est plus une syntaxe tapée mais un menu (§1.4 n° 11, §2.1) ; « Exotique : Aucune » passe par `exclues`, pas par un réglage du moteur (§2.9).

**Découpage du 24/12/2026** (validé par Ory) : C2-4 est scindé en **C2-4a** (module commun, composant, Inventaire › Armes) et **C2-4b** (Collection › Armes), au-delà de 400 lignes de diff (§9).

**Calendrier modifié le 24/12/2026** (décision d'Ory en préparant C2-3) : le bouton « Optimisation » de la Forge est retiré en C2-9b et non en C2-3 (§2.3, §2.9, critère 7).

**Précisions du 24/12/2026** (relecture de la PR #143, aucune décision changée) : `retirerEtiquette` reçoit les mêmes clés permises qu'`analyserRequete`, sinon les numéros d'étiquette ne concordent pas (§2.1) ; le passage du Legendarium et d'Accomplissements à « tous les mots » se fait en C2-7 et C2-8, pas en C2-1 (§2.1).

Valeurs par défaut retenues sans question (choix de Claude, à changer d'un mot) : mode « Viser des valeurs » à l'ouverture de l'optimiseur ; liste courte à 6 lignes ; limite de 4 perks gardée ; « Souhaits » absent du « Où » compact ; tri par nom par défaut ; les menus des écrans qui disparaissent ne sont pas convertis avant leur disparition.

**Découpage du 28/12/2026** (décision d'Ory, « Oui on coupe ») : C2-9b est scindé en **C2-9b1** (page, mode « Viser des valeurs », réglages, retrait de la Forge ; le mode « minimums » montre encore l'ancien formulaire) et **C2-9b2** (mode « Atteindre des minimums » refait, retrait de l'ancien formulaire), au-delà de 400 lignes de diff (§9).

**Visuel du titre « Trouver un objet »** : livré le 24/12/2026 par la conversation de la charte (variante C), rangé par C2-0 (§2.7).

---

## 8. Checklist de la spec

Résultat de `templates/CHECKLIST-spec.md`, passé par Claude le 24/12/2026 après le tour de Clarify.

**Complétude** — [x] objectif côté joueur (§1) · [x] chaque comportement a un critère (§2.1 → 3 ; §2.2 → 4–5 ; §2.2 bis → 6 ; §2.3 → 7–10 ; §2.4 → 11–15 ; §2.5 → 16–18 ; §2.6–2.7 → 19–24 ; §2.8 → 25–26 ; §2.9 → 27–30 ; §2.10 → 1–2, 31) · [x] chaque sous-lot a ses cases · [x] cas limites (ci-dessous).
**Clarté** — [x] textes affichés écrits mot pour mot, au vouvoiement · [x] tailles (24 px, 6 lignes, 1 150 / 380 px) · [x] textes de Q2, Q3, Q7 écrits (§2.4, §2.9).
**Cohérence** — [x] chaque fichier de §2 est dans §3.1 · [x] numéros de sous-lots et branches identiques en §3.0, §3.1, §5 · [x] écarts avec le cadrage listés (§1.2, §1.4).
**Constitution** — [x] Article I · [x] Article II (aucune écriture nouvelle) · [x] Article III · [x] Article VIII · [x] Article X (aucune clé nouvelle, Q6).
**Testabilité** — [x] filet pris avant le premier changement · [x] relevé réel avant et après · [x] différences acceptées d'avance listées (§2.4).

**Cas limites traités** (comportements actuels gardés) : non connecté → Collection seule, « Inventaire » affiche le message actuel « Se connecter » (`MessagePrerequis`) ; données du jeu absentes → message actuel « Charger les données du jeu » ; inventaire en cours de lecture → état actuel de l'inventaire partagé ; Mon Build sans classe → l'optimiseur garde son message actuel « Choisissez d'abord une classe dans « Mon Build » » ; anglais non chargé → recherche en français seulement, sans erreur ; clé de recherche inconnue → texte libre ; 5ᵉ perk → refus « 4 perks au plus. ».

| Case non cochée au premier passage | Correction faite dans la spec |
|---|---|
| Règle des mots libres (4 règles différentes) | Clarify Q1, Q2 → §2.1, §2.4, §2.8 |
| Mode minimums sans mods / maquette C2-3 | Clarify Q3 → §2.9 |
| Souhaits sans armures / maquette C2-1 bis | Clarify Q4 → §2.3 |
| Deux boutons de Mon Build | Clarify Q5 → §2.9 |
| Mémoire de la Forge et Article X | Clarify Q6 → §2.3, §4 |
| Enregistrement en mode valeurs | Clarify Q7 → §2.9 |
| « Équiper » dans Détails (cadrage) | corrigé : n'existe pas, seul « Transférer vers » y passe (§1.2, §2.6) |
| Aperçu Q3 (« le Legendarium cherche un mot simple ») | corrigé : il a déjà `+`, `-`, guillemets (§1.4 n° 1) |

---

## 9. Risques et points d'attention

- **Taille du lot** : C2 est le plus gros chantier du lot C. Une PR qui dépasse ≈ 400 lignes de diff est scindée (C2-4 et C2-6 sont les plus exposées).
- **Tests d'interface à adapter** : une vingtaine de séries visent des écrans qui changent ; la règle « jamais affaiblir » est vérifiée assertion par assertion en relecture.
- **Garde-fou des recherches** : les règles choisies en Q1 et Q2 font bouger quelques références (trois sortes de différences acceptées d'avance, §2.4) ; chaque différence est listée dans la PR, et toute autre sorte bloque le merge.
- **Legendarium et Accomplissements** : passer de « au moins un mot » à « tous les mots » donne moins de résultats pour une recherche à plusieurs mots. C'est voulu (Q1), mais à regarder en recette.
- **Boutons dessinés à 24 px** (bloc compact) : les mots peuvent devenir difficiles à lire ; à regarder sur la préversion. Repli possible : boutons écrits à la charte (aperçu Q1, option B), sur décision d'Ory.
- **`RechercheManifest.tsx`** porte le chargement des données du jeu : la PR de C2-6 ne doit retirer que la recherche (série `manifest-demarrage` verte, critère 23).
- **Optimiseur, masterwork en mode valeurs** : fonction nouvelle pour ce moteur ; seul « Aucune » est couvert par le garde-fou, les deux autres valeurs ont leurs propres contrôles dans `optimiseur-fusionne`.
- **Préversion Netlify** : le bloc `[context.draft-ergonomie]` n'est remis qu'avec l'accord explicite d'Ory (C2-0) et retiré à la livraison (C2-10), avec son accord.
- **Bug de la molette** : la cause n'est pas encore prouvée ; si la fiche montre qu'elle déborde du périmètre (ex. `useDialogueClavier`), le sous-lot s'arrête et revient à Ory.
