# SPEC-CHANGELOG-2026-12-04 — Bouton « Changelog » en bas de page (TODO §33, décision du 02/12/2026)

- **Statut** : livrée le 04/12/2026 (branche `draft-changelog`)
- **Demande** : l'utilisateur, 02/12/2026 — « le CHANGELOG devra être lisible depuis le site ET depuis l'application (on ajoutera le bouton en bas de page) » ; chantier lancé le 04/12/2026 (« On branche Changelog »).

## 1. Objet

Rendre le fichier `CHANGELOG.md` consultable **dans l'application** (site Web et logiciel installé — même code, donc même contenu), depuis un **bouton « Changelog » placé en bas de page**, à côté du lien « Crédits » existant.

Rappel du rôle du fichier (décision du 02/12/2026) : le CHANGELOG rend compte des **patchs et mises à jour après l'ouverture officielle** de l'application ; avant l'ouverture, il renvoie vers le DEVLOG. Le bouton affiche le fichier **tel quel**, quel que soit son contenu.

## 2. Comportement

1. **Bouton** : lien texte discret « Changelog » dans le pied de page, **à côté de « Crédits »**, même style (`data-ouvrir-changelog`) ;
2. **Fenêtre** : modale sur le **même patron que « Crédits »** (overlay cliquable pour fermer, `role="dialog"` + `aria-modal` + `aria-label="Changelog"`, `data-changelog`, défilement interne, bouton « Fermer » explicite en haut à droite) ;
3. **Contenu** : `CHANGELOG.md` **embarqué au build** (`import … from "../../CHANGELOG.md?raw"` — aucune requête réseau), rendu par un **moteur markdown-lite pur** (`lib/changelog.ts`, testé) : titre `#`, sections `##`, **gras**, listes `-`, citations `>` ; les lignes `---` sont ignorées ; tout le reste en paragraphes ;
4. **Site et application** : même composant, aucune divergence ;
5. **Accessibilité** : texte réel rendu (pas une image), focus clavier, fermeture par l'overlay.

## 3. Non-buts

- Pas de rendu de tables, images ou liens cliquables du markdown (le CHANGELOG ne contient que du texte simple) ;
- Pas de changement au fichier `CHANGELOG.md` ni à son rôle ;
- Pas d'historique des versions dans l'appli (l'historique vit dans le DEVLOG, annexes « Résumés de versions »).

## 4. Acceptation

- Le bouton apparaît en pied de page à côté de « Crédits » ; la fenêtre affiche le contenu du CHANGELOG (titre, rôle, renvoi DEVLOG) ;
- `rendreMarkdownLite` pur : batteries de tests dédiées ;
- tsc 0, batterie complète verte, build OK.
