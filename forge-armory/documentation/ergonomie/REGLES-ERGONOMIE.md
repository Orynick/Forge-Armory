# Règles d'ergonomie — Forge Armory

**Date :** 31/12/2026
**Statut :** **en vigueur** — validé par Ory le 31/12/2026 avec l'Article XIV de la Constitution (réponses « A, A, B, A »). Il fait foi pour toute spec qui touche l'interface ; il évolue selon l'Article XIV.4.
**Rôle :** rassembler en un seul endroit les règles d'interface décidées pendant le chantier ergonomie (lots A, B, C1, C2, C3, du 11 au 31/12/2026). Chaque règle renvoie à sa source.

**Ce document ne remplace pas :**
- la [charte graphique](../identite-visuelle/CHARTE-GRAPHIQUE.md) : l'identité et le dessin des visuels (logos, cercles, cristaux, plaques, états) ;
- [`src/styles/charte.css`](../../src/styles/charte.css) : les valeurs exactes de l'interface (couleurs, tailles, équerres). En cas de doute sur une valeur, c'est ce fichier qui fait foi, car les tests le contrôlent.

Ici, on décrit **comment l'appli se comporte et s'écrit**.

**Comment s'en servir :** chaque spec qui touche l'interface a une section « Conformité ergonomique » (Article XIV). Elle cite les règles concernées par leur numéro (R1, R2…), dit comment chacune est tenue et liste les exceptions accordées par Ory.

---

## 1. Les textes

- **R1 — Vouvoiement partout.** Tout texte visible vouvoie : textes, infobulles, `aria-label`, textes d'exemple, messages. Les commentaires de code ne sont pas concernés. *(Décision d'Ory du 11/12/2026 ; lot A, A1 ; contrôle automatique : `tests/logique/vouvoiement.test.ts`.)*
- **R2 — Pas de mots de développeur.** Aucun nom de fichier (« NOTICE.md »), code brut, « placeholder » ou identifiant interne n'est montré au joueur. *(Lot A, A2.)*
- **R3 — Termes du jeu en français officiel, toujours les mêmes.** Par exemple « Surcharge d'arme », jamais « surtension » ; « orbe de puissance », jamais « orbe de pouvoir ». Une variante casse les chaînes de verbes du score. *(Projet ; lot C, §4.)*
- **R4 — Une donnée absente s'affiche « non disponible ».** Elle n'est jamais devinée ni remplacée par un code brut. *(Projet ; lot A, A2 ; lot C2, §4.)*
- **R5 — Les textes d'une spec sont écrits mot pour mot**, et le code les reprend au caractère près. *(Gabarit des specs ; lots A à C3, §0.)*
- **R6 — Le texte de Clarity reste en anglais, tel quel, avec son crédit visible.** *(Lot C1, §4.)*

## 2. Les messages et les erreurs

- **R7 — Toute erreur prévisible a un code FA- du catalogue** (`src/lib/codesDefaut.ts`). Elle s'affiche avec `MessageDefaut` :
  - la gravité (« Bloquant », « Attention », « Info ») ;
  - le message ;
  - ce qui n'a pas bougé ;
  - le bouton qui règle le problème, s'il existe ;
  - « En savoir plus », qui ouvre sa fiche « Que faire si… ».

  Un code nouveau arrive avec sa fiche dans l'aide. *(Lot B, B7 ; lot C3, §2.4 ; contrôle automatique : `tests/logique/aide.test.ts`, une fiche par code.)*
- **R8 — Un prérequis manquant se dit avec le bouton qui le règle** : « Se connecter », « Lire mon compte », « Charger les données du jeu ». Pendant un chargement, l'appli dit « Patientez », jamais « chargez ». *(Lot A, A3 : `MessagePrerequis`.)*
- **R9 — Un bouton désactivé dit pourquoi**, par une raison écrite à côté (`raisonDesactive` de `BoutonEquerre`). Exception : sur un perk ou un mod désactivé, la raison reste dans l'infobulle du navigateur. *(Lot B, B0.2 ; lot C1, §2.1.)*
- **R10 — Une information utile n'est jamais cachée dans une infobulle du navigateur** (`title`). Elle est écrite dans la page. Pour décrire un perk, on utilise la bulle de perk de l'appli, jamais une double bulle. *(Lot C1, §2.1 et §2.5 ; lot A, A7.)*

## 3. Les actions et la sécurité

- **R11 — Aucune boîte du navigateur** (`window.confirm`, `alert`, `prompt`). Une confirmation passe par la fenêtre maison `Confirmation.tsx`. *(Lot B, B1 ; contrôle automatique : `tests/logique/charte.test.tsx`.)*
- **R12 — Une action qui écrit dans le jeu suit toujours les mêmes règles** (Équiper, Appliquer en jeu, Transférer) :
  - c'est un bouton **doré** (variante `enjeu`), placé **en dernier**, après un séparateur ;
  - il est confirmé dans une **fenêtre dorée**, qui dit « Ceci modifie votre personnage dans Destiny 2. » ;
  - à l'ouverture, le focus va sur « Annuler » ou sur le bouton qui ferme ;
  - rien n'est écrit avant la confirmation.

  *(Lot B, B1.2 ; Article II ; parcours `parcours-equiper`.)*
- **R13 — Une suppression définitive demande une confirmation maison**, avec le focus sur « Annuler ». *(Lot B, B1.1.)*
- **R14 — Une action qu'on peut défaire ne demande pas de confirmation.** Elle propose « Annuler » juste après. Exemple : « Revenir au réel ». *(Lot A, A6.)*
- **R15 — Une lecture automatique chez Bungie se fait en une seule tentative**, jamais en boucle. Ça vaut pour l'inventaire et pour les données du jeu. *(Lot A, A4 ; lot B, §5.2.)*

## 4. Le simulé et le réel

- **R16 — Tout ce qui est simulé est marqué en doré** (pastille « Simulé », badges). La valeur réelle reste lisible à côté : « · réel 30 ».
  - « Revenir au roll réel » et « Revenir au réel » sont toujours à portée de main.
  - Un élément simulé ne part **jamais** dans un enregistrement, un export ou un partage.

  *(Lot A, A6 ; lot C1, §2.6 ; Article X ; lot C2, §4.)*

## 5. La charte d'interface

- **R17 — On utilise les composants de la charte**, jamais un bouton stylé à la main :

  | Besoin | Composant |
  |---|---|
  | Bouton écrit | `BoutonEquerre` |
  | Action qui a un visuel dessiné | `BoutonAction` / `BoutonVue` |
  | État (ce n'est pas un bouton) | `PastilleEtat` |
  | Fenêtre | `Modale` (fenêtre à équerres) |
  | Liste de choix (au lieu d'un `<select>`) | `MenuChoix` |
  | Recherche | `ChampRecherche`, `PlusDeFiltres` |

  Restent des boutons simples : les perks et les vignettes, les puces de choix, les boutons −/+ des statistiques, les liens dans une phrase et les titres des blocs. *(Lot B, B0 et B11 règle 3 ; lot C2, §2.2.)*
- **R18 — Les couleurs ont un sens fixe.** Il n'y a aucune couleur nouvelle sans l'accord d'Ory.

  | Couleur | Sens |
  |---|---|
  | Cyan | Choix actif, information active |
  | Doré | Le simulé (R16) et les actions qui écrivent dans le jeu (R12) |
  | Vert | Prêt, réussite |
  | Rouge | Erreur |
  | Ambre | Avertissement |

  Les valeurs sont dans `charte.css`. *(Lot B, B0.1 ; lot C, §4 ; lot C2, §2.2.)*
- **R19 — Changer d'état ne change jamais la taille d'un élément** (survol, sélection, dépliage). L'état actif d'un bouton passe par la classe `fa-eq--actif`, pas par un attribut d'accessibilité détourné. *(Charte graphique, §7 ; correction de la PR #175.)*

## 6. La lisibilité et l'accessibilité

- **R20 — Le texte fait au moins 12 px.** Le gris le plus clair permis pour le texte secondaire est `#9a968a`, avec un contraste d'au moins 4,5:1 sur les fonds de l'appli. *(Lot A, A11 ; `--fa-texte-2`, `--fa-t-petit`.)*
- **R21 — Une cible cliquable fait au moins 24 × 24 px.** Une petite icône peut faire exception si un cercle de 24 px centré sur elle ne touche aucune autre cible (WCAG 2.5.8). Chaque exception est écrite dans la spec ou dans la PR. Le « ? » des blocs (22 px, lot C3) relève de cette exception. *(Lot A, A11.3 ; lot C, §4 ; décision d'Ory du 31/12/2026 : 24 px, pas 22.)*
- **R22 — Les fenêtres se ferment et se parcourent au clavier.** On passe par `Modale` et `useDialogueClavier` :
  - Échap ferme la fenêtre du dessus, et seulement elle ;
  - Tab tourne à l'intérieur ;
  - le focus initial va sur une action sans risque, jamais sur une action qui écrit ou qui supprime ;
  - le focus revient au bouton qui a ouvert la fenêtre ;
  - une fenêtre ouverte depuis une autre s'affiche au-dessus d'elle.

  *(Lot A, A8 ; lot B, B0.4 ; correction de la PR #175.)*
- **R23 — Un élément d'une même famille est seul à l'écran** : une seule bulle de perk, une seule fenêtre d'aide, de présentation ou de nouveautés. *(Lot C1, §2.1 ; lot C3, P2.)*
- **R24 — Chaque élément a un nom lisible par un lecteur d'écran.** Le texte des visuels est dessiné, donc `alt` ou `aria-label` porte le libellé. On utilise les vrais rôles : `dialog`, `tooltip`, `aria-expanded`, `aria-current`. *(Charte graphique, §9 ; lot A, A8.3.)*

## 7. La mise en page

- **R25 — Aucune barre de défilement horizontale à 1 000 et 800 px de large.** Tout écran touché se contrôle à 1 150 px et à 380 px. À 380 px, le but est que rien ne déborde ni ne se coupe ; les écarts connus sont suivis dans le chantier smartphone. *(Lot B, B9 ; gabarit des critères d'acceptation des lots.)*
- **R26 — Le site et le logiciel installé se comportent pareil**, sauf écart écrit dans la spec (`__WEB__`). Dans le `.exe`, les liens externes s'ouvrent dans le navigateur. *(Lot C, §4 ; lot C3, §0.)*
- **R27 — Une interface validée par Ory ne se déplace pas sans son accord.** Chaque spec liste les déplacements qu'elle fait. *(Article VI.)*

## 8. La recherche

- **R28 — Une seule façon de chercher, partout** (Forge, « Trouver un objet », Legendarium, Accomplissements) :
  - les mots peuvent être dans n'importe quel ordre, et l'objet doit tous les contenir ;
  - les critères `perk:`, `élément:`, `type:`, `source:`, `effet:`, `rubrique:` ;
  - `+mot` rend un mot obligatoire, `-mot` l'exclut, et les guillemets cherchent une phrase exacte ;
  - chaque critère devient une étiquette qu'on retire d'un clic ;
  - le mot cherché est surligné.

  L'aide a sa propre recherche, plus simple. *(Lot C2, §2.1 ; lot B, B10 ; lot C3, §2.2.)*

## 9. L'aide et les nouveautés

- **R29 — L'aide suit l'appli.** Un chantier qui change un écran décrit dans l'aide (« Comprendre le score », lexique, fiches FA-, présentation) met l'aide à jour dans le même chantier. Un terme du jeu nouveau à l'écran entre au lexique s'il n'est pas évident. *(Lot C3, §9.)*
- **R30 — Chaque version visible a sa section dans le `CHANGELOG.md`**, écrite pour le joueur, au vouvoiement. C'est le texte de « Les nouveautés » et des notes de la release. *(Lot C3, Q8.)*

## 10. Les tests

- **R31 — Tout écran nouveau ou modifié a son test d'interface**, ajouté à `tests/ui/PORTE-RELEASE.txt`. Les 5 parcours restent verts. *(Article IX ; lot C, §4.)*

---

## Annexe — Contrôles automatiques déjà en place

| Règle | Contrôle |
|---|---|
| R1 | `tests/logique/vouvoiement.test.ts` (tous les textes de `src/`) |
| R7 | `tests/logique/aide.test.ts` (une fiche par code FA) ; `tests/logique/codes-defaut.test.tsx` |
| R11 | `tests/logique/charte.test.tsx` (aucun `window.confirm` ni `window.alert`) |
| R12 | `tests/ui/parcours-equiper.py` (aucune écriture avant la confirmation dorée) |
| R18, R20 | `tests/logique/charte.test.tsx` (équerres, gris de texte) |
| R22 | `tests/ui/dialogue-clavier.py`, `tests/ui/confirmation.py` |
| R25 | contrôles `scrollWidth` des séries d'interface |

Les règles sans contrôle automatique se vérifient à la relecture des PR (Converge) et pendant la recette.
