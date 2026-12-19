# Forge Armory — visuels à intégrer dans l'appli (Destiny 2 Build Analyzer)

144 fichiers dans `assets/` (142 SVG + 2 images PNG du logo), SVG au fond transparent, aucune police à charger. Détails, dimensions et catalogue : `docs/charte-graphique.html` (catalogue illustré à jour de la v25).

## Structure
```
assets/
  selecteur/         26  Build Analyzer, Legendarium, Load-outs, Collection, Carrière, Accomplissements, Armes, Armures, Optimisation, Souhaits, Compte, Connexion × repos / sélectionné
                         + 2 onglets verticaux des tiroirs (Load-outs à droite, Solo à gauche) — viewBox 1024 × 4316
                         (viewBox 4316 × 1024 ; Accomplissements : 4897 × 1024, plaque élargie au titre)
  profils/            8  Neutre, PvE Roaming, PvE DPS, PVP × repos / sélectionné            viewBox 3781 × 1024
  classes/            9  Chasseur, Arcaniste, Titan : cadres à centre vide × repos / sélectionné (3781 × 1024) + 3 icônes seules (1024 × 1024)
  blocs-repliables/  14  7 blocs × replié / déplié (losange + / −)                          viewBox 7805 × 1024
  actions/           23  boutons d'action (menus, pop-up et version Web) dont « Appliquer en jeu » et « Télécharger » × repos / sélectionné, + Connexion Bungie.net, Enregistrer le build…, Lancer l'optimisation, Calculer les meilleures combinaisons — hauteur 1024 (comme le sélecteur), largeur variable selon le texte
  titres/             8  contexte (0. + ligne), cartes 1 à 5, score global — repos          viewBox 7505 × 1024
  icones/            46  cercle + symbole seuls (barres réduites, onglets, export infographique)  viewBox 1024 × 1024
  symboles/           4  symboles des profils vectorisés, sans cercle
  marque/             3  emblème Forge Armory (SVG), logo avec titre (PNG), planche des déclinaisons (PNG)
  marques/            1  pictogramme « applicable en jeu » (losange doré en pointillés → cristal cyan), seul, sans cercle
manifest.json         catalogue de tous les actifs (id, libellé, état, fichier, dimensions, ratio)
forgeAssets.ts        même catalogue typé pour le code de l'appli
ENCARTS-BLOCS.md      spécifications des encarts à équerres des blocs repliables (CSS, états, alignements)
composants/           BlocRepliable.tsx + BlocRepliable.css : encart prêt à l'emploi (hors catalogue)
docs/charte-graphique.html
docs/encart-*.png     maquettes de référence des encarts
```

## Boutons d'action (`assets/actions/`, menus et pop-up)
**Même taille que les boutons du sélecteur** : cadre de 1024 de haut, même cercle (diamètre 894) et même plaque (524 de haut) que Collection, Inventaire, Armes, Armures… Il suffit d'afficher les boutons d'action à la **même hauteur CSS** que ceux-là pour qu'ils aient exactement la même taille de cercle et de plaque (voir `TAILLE-DES-BOUTONS.md`). Chaque bouton a la largeur de son texte (pas de largeur commune). Texte en casse mixte, sauf « Actualisation de l'inventaire » (capitales).
- `actions.retour-build-analyzer` · `actions.mettre-dans-mon-build` · `actions.lire-le-lore` · `actions.actualisation-inventaire` (remplace « Recharger mon inventaire »)
- `actions.forge-mods-armure` et `actions.forge-perks-arme` : dans les Détails d'une armure / arme possédée (Mon Inventaire, Coffre ou Mon Build), sur la ligne d'actions ; pas dans la Forge elle-même. Le second remplace le texte seul « 🔨 Forge : choisir les perks de cette arme ».
- `actions.modifier` (mods, dans les Détails) et `actions.fermer` : « Fermer » s'affiche à la place de « Modifier » quand on édite un mod ; même plaque et même hauteur.
- `actions.appliquer-en-jeu.repos` / `actions.appliquer-en-jeu.selectionne` : « Appliquer en jeu » (capitales du lettrage de la charte), 4902 × 1024 ; sélectionné avec la lueur habituelle. Logo : losange doré en pointillés → flèche → cristal cyan. Cadre de 1024 de haut, donc même hauteur d'affichage que les autres boutons.
- Les logos ronds seuls sont dans `icones/` (`icones.<même nom>`, y compris `icones.appliquer-en-jeu` et sa version sélectionnée).
- `actions.telecharger.repos` / `actions.telecharger.selectionne` : « Télécharger l’application » pour la **version Web** (télécharge la version Windows .exe de Forge Armory). Logo : papillon Forge Armory + pastille cyan « télécharger », avec les deux cristaux cyan du sélecteur ; 6496 × 1024. L'état « sélectionné » (lueur) est à utiliser **au survol**. Hauteur d'affichage conseillée sur le Web : 56 à 80 px (même hauteur CSS que les autres boutons Forge pour garder la même taille de cercle). `aria-label` conseillé : « Télécharger Forge Armory pour Windows (.exe) ».
- `marques.appliquer-en-jeu` (`assets/marques/`) : le pictogramme « Applicable en jeu » seul, à utiliser comme repère dans les listes (fond transparent, viewBox 668 × 456, hauteur minimale conseillée 16 px).

## Boutons du sélecteur et des menus
- Avec cristaux (haut et bas) : Build Analyzer, Legendarium, Load-outs, Collection.
- Sans cristaux, symbole agrandi : Carrière (blason, quartier cyan), Accomplissements (emblème, yeux cyan), Armes (épée), Armures (bouclier à cristal central) et Optimisation (trois curseurs à losanges cyan). Armes et Armures ont la même plaque que Collection.
- **Accomplissements** a une plaque plus large (4897 au lieu de 4316) car son titre est plus long. À la même hauteur d'affichage, il est donc plus large que les autres boutons : **décision prise, on garde cette largeur** (les autres boutons du sélecteur restent à 4316).

## Logo de l'appli (`marque/`)
- `logo-forge-armory.png` et `forge-armory-declinaisons.png` : le O de FORGE et le O d'ARMORY portent le même cristal cyan lumineux (images, pas de version vectorielle du titre).
- `forge-armory-emblem.svg` : l'emblème seul (papillon), sans titre.

## Bouton « Collection » (sous-menu de l'onglet Forge)
`selecteur.collection.repos` / `selecteur.collection.selectionne` : même cadre, mêmes cristaux et même lueur que les autres boutons du sélecteur (livre ouvert, dos cyan). Icône seule : `icones.collection`.

## Logos « Armes » et « Armures » (export infographique)
Trois logos, à afficher **au minimum** dans l'export infographique :
- `icones.armes-armures` — épée plantée dans le bouclier (logo de la carte « 3. Armes et Armures »)
- `icones.armes` — l'épée seule (grande, dressée), pour les armes
- `icones.armures` — le bouclier seul (cadre vide + cristal bleuté au centre), pour les armures
Hauteur minimale conseillée : 32 px (lisibles) ; à 24 px les détails fins se brouillent.

## Identifiants (`manifest.json`)
`<famille>.<clé>[.<état>]`, par exemple `selecteur.legendarium.selectionne`, `profils.pvp.repos`, `blocs-repliables.mon-build.deplie`, `titres.3-armes-armures.repos`, `icones.armes`.
Chaque entrée donne : `label` (texte du titre, à réutiliser en `alt` / `aria-label`), `fichier`, `largeur`, `hauteur`, `ratio`, `hauteurMinPx`.

## Règles d'intégration
1. **Même hauteur pour toute une famille** ; la largeur suit le ratio (ex. hauteur 44 px → boutons sélecteur ≈ 185 px de large). Hauteur minimale conseillée : 40 px (titres, boutons), 24 px (icônes). En dessous, utiliser l'icône seule.
2. **Logo + plaque + titre = un seul élément** : un seul bouton ou en-tête ; ne jamais séparer.
3. **Changement d'état = changement de fichier** (`repos` ↔ `selectionne`, `replie` ↔ `deplie`). Les deux fichiers ont exactement le même cadre : rien ne bouge à l'écran. Le halo de la sélection reste dans le cadre.
4. **Accessibilité** : le texte est en tracés, donc invisible pour un lecteur d'écran. Mettre `alt` / `aria-label` = `label`, et `aria-expanded` sur les blocs repliables.
5. Fonctionnent en `<img>` comme en SVG intégré directement dans la page (identifiants internes uniques `fa-<chemin>-…`, aucun mélange de couleurs).
6. Pas d'état sélectionné pour les titres de catégories et les cartes (ce ne sont pas des boutons). Le survol n'est pas fourni (à faire en CSS si besoin).

## Exemple (React / TypeScript)
```tsx
import { forgeAsset } from './forgeAssets';

function ForgeBouton({ id, hauteur = 44, onClick }: { id: string; hauteur?: number; onClick?: () => void }) {
  const a = forgeAsset(id)!;
  return (
    <button type="button" onClick={onClick} style={{ background: 'none', border: 0, padding: 0 }}>
      <img src={`/${a.fichier}`} alt={a.label} height={hauteur} width={Math.round(hauteur * a.ratio)} />
    </button>
  );
}
// <ForgeBouton id="selecteur.legendarium.selectionne" />
// <ForgeBouton id={ouvert ? 'blocs-repliables.mon-build.deplie' : 'blocs-repliables.mon-build.replie'} />
```
Adapter le chemin (`/${a.fichier}`) à la façon dont l'appli sert ses fichiers statiques (dossier `public`, import du bundler, etc.).

## À savoir
- Textes en français uniquement (versions anglaises non prévues pour l'instant).
- « Artefact » reprend un SVG fourni par Ory (shield-artifact, SVG Repo) : vérifier sa licence avant une diffusion publique.
- Le losange +/− n'est prévu que sur les 7 blocs repliables.

## Version 14 — lisibilité du « A » stylisé (Λ)
- La jambe gauche du Λ était trop fine (lisibilité faible en petit). Elle est épaissie (largeur horizontale constante ≈ 78 % de celle de la jambe droite, la jambe gauche reste parallèle à son bord extérieur ; bord extérieur et jambe droite inchangés) dans tous les visuels contenant un « A » : titres, boutons du sélecteur / de profil / d'action, titres des blocs repliables, etc. (37 fichiers SVG).
- Aucun identifiant, aucune dimension ni aucun nom de fichier ne change : remplacement direct des fichiers.
- `marque/logo-forge-armory.png` et `forge-armory-declinaisons.png` (images) : retouchées au pixel pour le même « A » d'ARMORY (jambe gauche épaissie, reste du lettrage intact). Même nom, même taille. Ce ne sont pas des vectoriels ; le « A » de l'écran de chargement, minuscule, est quasi inchangé.

## Version 15 — nouveaux boutons
**Boutons d'action** (cadre 1024 de haut, même taille que les autres ; afficher à 2,5 rem / 40 px de haut, largeur auto) :
- `actions.connexion-bungie` — « Connexion Bungie.net » (logo `icones.connexion`) — 4484 × 1024
- `actions.enregistrer-le-build` — « Enregistrer le build… » (logo `icones.sauvegarde`) — 4408 × 1024. Le libellé affiché dans l'image porte les trois points (« … »).
- `actions.lancer-optimisation` — « Lancer l’optimisation » (logo `icones.optimisation`) — 4372 × 1024
- `actions.calculer-combinaisons` — « Calculer les meilleures combinaisons » (même logo) — 6713 × 1024
Textes en tracés (casse mixte, capitales de 200) : mettre `alt` / `aria-label` = `label`.

**Onglets verticaux des tiroirs** (cadre 1024 de large × 4316 de haut ; afficher à 40 px de large, soit ≈ 169 px de long) :
- `selecteur.tiroir-loadouts` — « LOAD-OUTS », bord **droit** (texte qui se lit de haut en bas, logo en haut).
- `selecteur.tiroir-solo` — « SOLO », bord **gauche** (texte qui se lit de bas en haut, logo en bas).
- C'est le bouton du sélecteur tourné d'un quart de tour. Le **texte et la plaque** tournent ; le **logo reste droit** (il ne se lit pas couché) ; les deux cristaux se retrouvent de chaque côté du cercle.
- Le compteur « (N) » / « (x/11) » reste en texte HTML à côté de l'onglet. Pas d'état « sélectionné » : l'onglet est masqué quand le tiroir est ouvert, le survol se fait en CSS (`filter: brightness(1.15)`).
- Le catalogue les marque `"orientation": "verticale"` ; leur `ratio` est largeur / hauteur (≈ 0,237) et `hauteurMinPx` vaut 160.
- Le logo de SOLO a été remplacé en v16 (voir ci-dessous).

## Version 16 — logo de l'onglet SOLO
- `selecteur.tiroir-solo` : nouveau logo, un **crâne argenté dont les dents sont des pointes de herse**, yeux et petit cristal au front en cyan. Crâne et dents agrandis (×1,3) par rapport à la première proposition ; création originale, sans écu.
- Même fichier, même id, mêmes dimensions (1024 × 4316) : remplacement direct.

## Version 17 — onglet SOLO : 6 dents
- Le crâne-herse de `selecteur.tiroir-solo` a maintenant **6 dents** (3 paires), toutes nées de la barre de mâchoire à la base du crâne (la barre ne s'affichait pas avant : correction). Les deux dents extérieures (canines) sont 10 % plus longues que les quatre autres.
- Même fichier, même id, mêmes dimensions (1024 × 4316) : remplacement direct.

## Version 18 — onglet SOLO : crâne agrandi
- Crâne et dents agrandis (×1,4 au lieu de ×1,3) pour mieux remplir le cercle ; canines à +10 % conservées. Au-delà, le crâne touche l'anneau en haut et les cristaux sur les côtés.
- Même fichier, même id, mêmes dimensions (1024 × 4316) : remplacement direct.

## Version 19 — onglet SOLO : dents rallongées
- Les 6 dents du crâne-herse sont rallongées de 25 % pour mieux remplir le bas du cercle ; les canines restent 10 % plus longues que les quatre autres.
- Même fichier, même id, mêmes dimensions (1024 × 4316) : remplacement direct.

## Version 20 — boutons de la carte Load-out
Quatre actions manquantes sur la carte d'un Load-out, en **deux formes** chacune :
- **Icône seule** (`icones.charger`, `icones.voir`, `icones.supprimer`, `icones.exporter`, 1024 × 1024) : pour la carte repliable, à ~40 px de haut, à côté de « Modifier » et de l'icône « Appliquer en jeu ».
- **Icône + nom** (`actions.charger`, `actions.voir`, `actions.supprimer`, `actions.exporter`, hauteur 1024, largeur variable) : pour le panneau « Détails » ou « Partager le Build », même hauteur CSS minimale (40 px) que les autres boutons d'action.
- Pictogrammes : Charger = flèche cyan qui entre dans un bac ; Voir = œil à iris cyan ; Supprimer = corbeille à barres cyan ; Exporter = icône de partage (3 billes reliées, voir v22).
- Le texte est en tracés : `alt` / `aria-label` obligatoire (« Exporter… » avec les points de suspension dans le libellé, dessiné avec trois points).

## Version 21 — bloc Connexion habillé Forge
- Nouveaux : `icones.deconnexion` (1024 × 1024) et `actions.deconnexion` (bouton icône + nom, hauteur 1024, largeur 3157, 40 px mini).
- `composants/BlocConnexion.css` : pastille d'état (non connecté = argent, connecté = cyan lumineux, session expirée = ambre) et style du texte. Les équerres du bloc passent en cyan quand il est actif (déjà géré par `BlocRepliable`).
- Aperçu : `docs/bloc-connexion-forge.png`. L'ambre (#e8a55c) est la seule couleur hors argent/cyan, réservée à l'état « session expirée ».

## Version 22 — icône Exporter = « partager »
- `icones.exporter` et `actions.exporter` : la flèche vers le haut est remplacée par l'icône de partage (3 billes cyan reliées, anneau argent). Même fichiers, mêmes ids, mêmes dimensions (1024 × 1024 et 2826 × 1024) : remplacement direct.

## Version 23 — onglet « Souhaits »
- Nouveaux : `selecteur.souhaits.repos`, `selecteur.souhaits.selectionne` (4316 × 1024, comme Carrière : sans cristaux haut et bas, logo agrandi) et `icones.souhaits` (1024 × 1024).
- Logo : un viseur argent (anneau + quatre repères) autour d'une étoile cyan à quatre branches — « viser le bon roll ». Création originale (l'idée de simple étoile a été écartée : trop proche de `icones.effets-build`).
- Le sous-menu s'affiche dans l'onglet Forge, avec la même mécanique de vue que « Collection ».

## Version 24 — cadres des classes + documentation à jour
- Nouveau dossier `assets/classes/` (9 fichiers, famille `classes` du catalogue) : `classes.chasseur`, `classes.arcaniste`, `classes.titan` × `repos` / `selectionne` (boutons icône-titre, 3781 × 1024, même gabarit que les profils) et `classes.icone-chasseur`, `classes.icone-arcaniste`, `classes.icone-titan` (icônes seules, 1024 × 1024).
- **Le centre du cercle est volontairement vide** : le symbole officiel de chaque classe se pose par-dessus, côté appli (fond transparent, centré, dans la moitié centrale du cercle, c'est-à-dire à environ 50 % de la largeur du cadre). Les symboles ne sont pas inclus dans ce paquet.
- Couleurs : Chasseur bleu, Arcaniste violet, Titan orange (voir `docs/charte-graphique.html` §5) ; elles ont été choisies pour ne pas se confondre avec les profils (vert, or, rouge) et se changent en remplaçant les teintes du dégradé.
- `docs/charte-graphique.html` : catalogue illustré régénéré à partir des fichiers réels (tout le paquet, y compris Souhaits, boutons de carte Load-out, Déconnexion, onglets verticaux, classes), couleurs des classes (§5) et familles (§8) mises à jour.
- Récapitulatif des ajouts depuis la v19 : v20 boutons de carte Load-out (Charger, Voir, Supprimer, Exporter…), v21 bloc Connexion (Déconnexion + `composants/BlocConnexion.css`), v22 icône Exporter = partage, v23 onglet Souhaits (viseur étoilé), v24 classes.

## Version 25 — barre « Prêt », espace Compte, boutons Équiper en jeu et Transférer
D'après la planche « Lot B v2 » (retours d'Ory du 15/12). Libellés sans ponctuation.
- **Compte** : 5ᵉ bouton du sélecteur, avec cristaux (comme Build Analyzer, Load-outs, Forge, Legendarium) — `bouton-compte.svg` / `bouton-compte-selectionne.svg` — ids `selecteur.compte.repos` / `selecteur.compte.selectionne` (4316 × 1024) et icône seule `icones.compte`. Logo retenu par Ory : la carte de compte (portrait, lignes de texte, losange cyan).
- **Connexion** (bouton de rubrique de l'espace Compte) : `bouton-connexion-large.svg` / `bouton-connexion-large-selectionne.svg` — ids `selecteur.connexion-large.repos` / `selecteur.connexion-large.selectionne` (4316 × 1024, sans cristaux, comme Carrière et Accomplissements). Logo : le maillon de chaîne déjà utilisé (`icones.connexion`).
- **Titre Connexion** (nouveau, « Connexion » tout court) : `titre-connexion-compte-replie.svg` / `titre-connexion-compte-deplie.svg` — ids `blocs-repliables.connexion-compte.replie` / `.deplie`. L'ancien titre « Connexion à Bungie » (`titre-connexion-replie.svg` / `titre-connexion-deplie.svg`) est conservé tel quel, pour l'appli actuelle.
- **Équiper en jeu** : `bouton-equiper-en-jeu.svg` — `actions.equiper-en-jeu` (3370 × 1024) et `icones.equiper-en-jeu` — losange argent (l'emplacement) et coche cyan.
- **Transférer** : `actions.transferer` (2804 × 1024) et `icones.transferer` — deux flèches opposées, une cyan, une argent.
- Contrôles faits sur le paquet : tous les SVG s'ouvrent, aucune référence interne cassée, chaque fichier de `assets/` est au catalogue (142 entrées).

## Version 26
- v26 : Équiper en jeu en doré (bouton + icône) ; famille classes ajoutée au type du catalogue.
- Détail : dans `actions/bouton-equiper-en-jeu.svg` et `icones/icone-equiper-en-jeu.svg`, seul le symbole change — losange en trait plein doré (dégradé du losange d'« Appliquer en jeu », `#f6e08a` → `#e8c547` → `#f3d977`, même épaisseur qu'avant) et coche cyan lumineux (`#8ff3ff` → `#1cc6ff`, même petite lueur que le cristal d'« Appliquer en jeu »). Cercle, plaque, texte, cadre, dimensions et identifiants inchangés.
- `forgeAssets.ts` : `ForgeFamille` accepte maintenant `'classes'` (le fichier compilait mal). `manifest.json` et `forgeAssets.ts` listent les mêmes 144 entrées.
