# SPEC — ergonomie-lot-b

**Date :** 2026-12-15
**Statut :** **validée** par Ory le 15/12/2026 (maquettes des planches 19 à 21 et trois choix : « Effets du build » = affichage actuel du pilier 4 ; interrupteur de diagnostic dans Compte › Connexion, pour le compte d'Ory seulement ; fond assombri derrière le tiroir ouvert). Toute divergence doit être signalée **avant** codage (Article VI).
**Branches :** branche d'intégration `draft-ergonomie`, **réutilisée** (identique à `main` au commit `5240b94`, v0.9.0). Chaque sous-lot a sa branche (noms exacts en §2), **partie de `draft-ergonomie` à jour**, et sa PR **vers `draft-ergonomie`**. Une seule PR finale `draft-ergonomie` → `main`, après la recette d'Ory.
**Version de l'appli à la rédaction :** 0.9.0 (commit `5240b94` de `main`, 15/12/2026).
**Version visée :** **0.10.0** (décision d'Ory du 15/12/2026 : tout le lot B en une version). `0.10.0-provisoire` pendant la recette, `0.10.0` dans la PR finale.
**Codeur :** Vibe (Mistral Large 4). **Relecture :** Claude. **Recette :** Ory.
**Références :** canevas « Forge Armory — audit ergonomique » : planches 6 (feuille de route), 7 (démarrage et barre « Prêt »), 8 (fusionner et automatiser), 10 (codes de défaut), 12 (panneau Résultat), 13 (fenêtres), 14 (Legendarium), 15 (petit écran), **19 (mini design system), 20 (barre « Prêt », Connexion, Compte), 21 (actions en jeu et confirmations)** ; charte `documentation/identite-visuelle/CHARTE-GRAPHIQUE.md` ; encart à équerres `src/components/BlocRepliable.css` ; spec du lot A (`SPEC-ERGONOMIE-LOT-A-2026-12-12.md`), dont ce lot reprend les règles de travail.

---

## 0. Mode d'emploi pour le codeur (à lire en premier)

1. **Ordre imposé : B0 → B1 → … → B12.** Chaque sous-lot = une branche partie de `draft-ergonomie` à jour = une PR vers `draft-ergonomie`, fusionnée avant d'ouvrir la suivante. B11 se découpe en plusieurs PR (§3, B11). Ne jamais mélanger deux sous-lots dans une PR.
2. **Les numéros de ligne sont indicatifs** (état du commit `5240b94`). Retrouvez chaque point par le **texte cité**. Texte introuvable ou différent : **arrêtez-vous et signalez-le dans la PR**.
3. **Texte exact.** Toute phrase entre « … » ou dans un bloc de code est à reprendre **au caractère près** (accents, « … » typographiques, apostrophe droite `'`).
4. **Hors périmètre = interdit.** Un fichier non listé dans le sous-lot ne se touche pas, sauf justification écrite dans la PR (Article V).
5. **Tests.** Un test existant ne se modifie que dans les cas listés par le sous-lot. Jamais d'assertion affaiblie. Tout autre échec = bug à corriger ou question à poser.
6. **Commentaires** : convention du dépôt, `FR : ⚠️ CHANGÉ (JJ/MM/2026, ergonomie lot B, Bx) - …` / `EN: …`. On ne supprime pas les commentaires historiques.
7. **Site et `.exe`** : tout passe par le code React commun. Aucune différence de comportement nouvelle entre les deux, sauf celles écrites ici (« Télécharger l'application » : site seulement).
8. **Visuels de la charte.** Ory dessine les visuels manquants (liste en §5.1). Un visuel absent de `public/assets/` au moment du sous-lot qui l'utilise : **n'ajoutez pas son entrée au catalogue** (le test des visuels exige le fichier) ; utilisez le repli écrit dans le sous-lot et signalez-le dans la PR.
9. **Bloquez-vous plutôt que d'improviser.** Il ne reste aucun `[À CLARIFIER]` bloquant.
10. **Règle de la charte, valable pour tout le lot :** un bouton dont l'action a un **visuel dessiné** (`BoutonAction`, `BoutonVue`) l'utilise ; sinon c'est un **`BoutonEquerre`** (B0) ; une action qui écrit dans le jeu est **dorée** et placée **après un séparateur**. Plus aucun bouton gris du navigateur à la fin du lot (B11).

## 1. Objectif

Donner à l'appli une **structure** claire et une **apparence unique** tirée de la charte : un état « prêt / en cours / erreur » visible partout, un seul inventaire chargé une fois, les données du jeu chargées seules, un espace « Compte », des actions en jeu impossibles à confondre et confirmées dans une fenêtre de l'appli, des messages d'erreur en français avec un code, un score toujours visible, une adresse par vue, une page qui tient sous 1 100 px, et des boutons et fenêtres à équerres partout.

> Contexte : audit ergonomique du 10–11/12/2026 ; décisions d'Ory des 11, 14 et 15/12/2026 ; maquettes validées le 15/12/2026 (planches 19 à 21, version 2, équerres aux quatre coins, option A pour les cartes de load-out).

## 2. Vue d'ensemble des sous-lots

| Sous-lot | Branche | Contenu | Fichiers `src/` principaux |
|---|---|---|---|
| B0 | `draft-ergo-b0-charte` | Composants de la charte : `charte.css`, `BoutonEquerre`, `PastilleEtat`, fenêtre à équerres (`Modale`), confirmation maison (`useConfirmation`) | 1 CSS + 3 nouveaux composants + Modale, App, main |
| B1 | `draft-ergo-b1-en-jeu` | Actions en jeu dorées et à part ; plus aucun `window.confirm` / `window.alert` | ResumeBuild, PanneauLoadouts, FenetreDetailsPiece, BoutonTransfert, DashboardPage, BlocContexte, EnregistrerBuild, ZoneEnregistrement, PageOptimiseur |
| B2 | `draft-ergo-b2-donnees-jeu` | Données du jeu chargées seules après connexion, étapes en français, préparation sans figer la page, « Annuler » | RechercheManifest, lib/manifest/download, lib/manifest/search, DashboardPage |
| B3 | `draft-ergo-b3-inventaire` | Inventaire partagé : chargé une fois, relu après chaque action en jeu | 1 nouveau (lib) + DashboardPage + 5 consommateurs + 4 points d'écriture |
| B4 | `draft-ergo-b4-barre-pret` | Barre « Prêt » sur tous les onglets ; bloc Connexion et « Tester la connexion » retirés | 1 nouveau composant + DashboardPage |
| B5 | `draft-ergo-b5-compte` | Espace « Compte » (5ᵉ bouton du sélecteur) : Carrière, Accomplissements, Connexion | 1 nouveau composant + SelecteurVues, DashboardPage, catalogue des visuels |
| B6 | `draft-ergo-b6-adresses` | Une adresse par vue, brouillon de Mon Build, retour après connexion | App, DashboardPage, 1 nouveau (lib) |
| B7 | `draft-ergo-b7-codes` | Catalogue des codes de défaut FA-… et message d'erreur unique | 2 nouveaux + points d'affichage des erreurs |
| B8 | `draft-ergo-b8-panneau` | Panneau Résultat fixé à droite (Score / Effets du build) ; barre en bas sur écran étroit | 1 nouveau composant + DashboardPage |
| B9 | `draft-ergo-b9-repli` | Page sans défilement horizontal sous 1 100 px ; onglet du tiroir qui ne recouvre plus rien | index.css, SelecteurVues, PanneauLoadouts |
| B10 | `draft-ergo-b10-legendarium` | Recherche du Legendarium gardée pendant la lecture, mot surligné | Bibliotheque |
| B11 | `draft-ergo-b11-charte-<zone>` (plusieurs PR) | La charte partout : boutons écrits → `BoutonEquerre` ; deux gris de texte | composants et pages, par zone |
| B12 | `draft-ergo-b12-parcours` | Parcours d'interface à jour ; préversion de recette | tests, `netlify.toml` |

---

## 3. Comportement attendu, sous-lot par sous-lot

### B0 — Composants de la charte

**B0.1 Feuille de style `src/styles/charte.css`** (nouveau fichier), importée dans `src/main.tsx` juste après `import "./index.css";` par `import "./styles/charte.css";`. Contenu **exact** (généré depuis la maquette de la planche 19 : quatre coins, dégradé du coin vers l'extrémité du bras, plaque `#131923` → `#080b11`, filet du bas en fondu) :

```css
:root {
  --fa-texte: #e8e6df;        /* principal */
  --fa-texte-2: #9a968a;      /* secondaire : le plus clair permis */
  --fa-t-petit: 0.75rem;      /* 12 px */
  --fa-t-normal: 0.875rem;    /* 14 px */
  --fa-t-fort: 1rem;          /* 16 px */
  --fa-t-titre: 1.25rem;      /* 20 px */
  --fa-plaque: linear-gradient(#131923, #080b11);
}

/* Bouton écrit à équerres (4 coins) */
.fa-eq {
  --fa-bras: 12px; --fa-trait: 2px;
  position: relative; display: inline-flex; align-items: center; justify-content: center; gap: 0.5rem;
  min-height: 2.125rem; padding: 0.375rem 1.125rem; box-sizing: border-box;
  font: inherit; font-size: var(--fa-t-normal); font-weight: 500; letter-spacing: 0.02em; line-height: 1.2;
  color: #d4d9df; border: 0; border-radius: 0; cursor: pointer;
}

.fa-eq {
  background:
    linear-gradient(90deg, #ffffff, rgb(217 221 226 / .95) 45%, rgb(217 221 226 / .3)) top left / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(180deg, #ffffff, rgb(217 221 226 / .95) 45%, rgb(217 221 226 / .3)) top left / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(270deg, #ffffff, rgb(217 221 226 / .95) 45%, rgb(217 221 226 / .3)) top right / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(180deg, #ffffff, rgb(217 221 226 / .95) 45%, rgb(217 221 226 / .3)) top right / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(90deg, #ffffff, rgb(217 221 226 / .95) 45%, rgb(217 221 226 / .3)) bottom left / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(0deg, #ffffff, rgb(217 221 226 / .95) 45%, rgb(217 221 226 / .3)) bottom left / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(270deg, #ffffff, rgb(217 221 226 / .95) 45%, rgb(217 221 226 / .3)) bottom right / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(0deg, #ffffff, rgb(217 221 226 / .95) 45%, rgb(217 221 226 / .3)) bottom right / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(90deg, rgb(232 235 239 / 0), rgb(232 235 239 / .55) 20%, rgb(232 235 239 / .55) 80%, rgb(232 235 239 / 0)) bottom center / calc(100% - 3 * var(--fa-bras)) 1px no-repeat,
    var(--fa-plaque);
}

.fa-eq:hover:not(:disabled),
.fa-eq:focus-visible {
  color: #e6fbff; outline: none; filter: drop-shadow(0 0 5px rgb(63 220 255 / .55));
  background:
    linear-gradient(90deg, #8ff3ff, rgb(28 198 255 / .95) 45%, rgb(28 198 255 / .3)) top left / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(180deg, #8ff3ff, rgb(28 198 255 / .95) 45%, rgb(28 198 255 / .3)) top left / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(270deg, #8ff3ff, rgb(28 198 255 / .95) 45%, rgb(28 198 255 / .3)) top right / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(180deg, #8ff3ff, rgb(28 198 255 / .95) 45%, rgb(28 198 255 / .3)) top right / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(90deg, #8ff3ff, rgb(28 198 255 / .95) 45%, rgb(28 198 255 / .3)) bottom left / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(0deg, #8ff3ff, rgb(28 198 255 / .95) 45%, rgb(28 198 255 / .3)) bottom left / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(270deg, #8ff3ff, rgb(28 198 255 / .95) 45%, rgb(28 198 255 / .3)) bottom right / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(0deg, #8ff3ff, rgb(28 198 255 / .95) 45%, rgb(28 198 255 / .3)) bottom right / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(90deg, rgb(143 243 255 / 0), rgb(143 243 255 / .55) 20%, rgb(143 243 255 / .55) 80%, rgb(143 243 255 / 0)) bottom center / calc(100% - 3 * var(--fa-bras)) 1px no-repeat,
    var(--fa-plaque);
}

.fa-eq--enjeu {
  color: #fff3c4; font-weight: 600;
  background:
    linear-gradient(90deg, #fff3c4, rgb(232 181 58 / .95) 45%, rgb(232 181 58 / .3)) top left / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(180deg, #fff3c4, rgb(232 181 58 / .95) 45%, rgb(232 181 58 / .3)) top left / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(270deg, #fff3c4, rgb(232 181 58 / .95) 45%, rgb(232 181 58 / .3)) top right / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(180deg, #fff3c4, rgb(232 181 58 / .95) 45%, rgb(232 181 58 / .3)) top right / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(90deg, #fff3c4, rgb(232 181 58 / .95) 45%, rgb(232 181 58 / .3)) bottom left / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(0deg, #fff3c4, rgb(232 181 58 / .95) 45%, rgb(232 181 58 / .3)) bottom left / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(270deg, #fff3c4, rgb(232 181 58 / .95) 45%, rgb(232 181 58 / .3)) bottom right / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(0deg, #fff3c4, rgb(232 181 58 / .95) 45%, rgb(232 181 58 / .3)) bottom right / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(90deg, rgb(255 233 168 / 0), rgb(255 233 168 / .55) 20%, rgb(255 233 168 / .55) 80%, rgb(255 233 168 / 0)) bottom center / calc(100% - 3 * var(--fa-bras)) 1px no-repeat,
    linear-gradient(#1a1608, #0b0905);
}

.fa-eq--enjeu:hover:not(:disabled),
.fa-eq--enjeu:focus-visible {
  color: #fffbe6; filter: drop-shadow(0 0 5px rgb(255 200 58 / .6));
  background:
    linear-gradient(90deg, #fffbe6, rgb(255 200 58 / .95) 45%, rgb(255 200 58 / .3)) top left / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(180deg, #fffbe6, rgb(255 200 58 / .95) 45%, rgb(255 200 58 / .3)) top left / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(270deg, #fffbe6, rgb(255 200 58 / .95) 45%, rgb(255 200 58 / .3)) top right / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(180deg, #fffbe6, rgb(255 200 58 / .95) 45%, rgb(255 200 58 / .3)) top right / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(90deg, #fffbe6, rgb(255 200 58 / .95) 45%, rgb(255 200 58 / .3)) bottom left / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(0deg, #fffbe6, rgb(255 200 58 / .95) 45%, rgb(255 200 58 / .3)) bottom left / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(270deg, #fffbe6, rgb(255 200 58 / .95) 45%, rgb(255 200 58 / .3)) bottom right / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(0deg, #fffbe6, rgb(255 200 58 / .95) 45%, rgb(255 200 58 / .3)) bottom right / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(90deg, rgb(255 233 168 / 0), rgb(255 233 168 / .55) 20%, rgb(255 233 168 / .55) 80%, rgb(255 233 168 / 0)) bottom center / calc(100% - 3 * var(--fa-bras)) 1px no-repeat,
    linear-gradient(#1a1608, #0b0905);
}

.fa-eq:disabled {
  color: #7d7a70; cursor: default; filter: none;
  background:
    linear-gradient(90deg, #5a5f6b, rgb(58 63 75 / .95) 45%, rgb(58 63 75 / .3)) top left / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(180deg, #5a5f6b, rgb(58 63 75 / .95) 45%, rgb(58 63 75 / .3)) top left / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(270deg, #5a5f6b, rgb(58 63 75 / .95) 45%, rgb(58 63 75 / .3)) top right / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(180deg, #5a5f6b, rgb(58 63 75 / .95) 45%, rgb(58 63 75 / .3)) top right / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(90deg, #5a5f6b, rgb(58 63 75 / .95) 45%, rgb(58 63 75 / .3)) bottom left / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(0deg, #5a5f6b, rgb(58 63 75 / .95) 45%, rgb(58 63 75 / .3)) bottom left / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(270deg, #5a5f6b, rgb(58 63 75 / .95) 45%, rgb(58 63 75 / .3)) bottom right / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(0deg, #5a5f6b, rgb(58 63 75 / .95) 45%, rgb(58 63 75 / .3)) bottom right / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(#11141a, #0a0c10);
}

.fa-eq__losange { width: 0.75rem; height: 0.75rem; flex: 0 0 auto; }
.fa-raison { font-size: var(--fa-t-petit); color: var(--fa-texte-2); margin-left: 0.5rem; }

/* Pastille d'état à équerres (pas un bouton : pas de survol) */
.fa-pastille {
  --fa-bras: 9px; --fa-trait: 2px;
  display: inline-flex; align-items: center; gap: 0.375rem; min-height: 1.75rem; padding: 0.25rem 0.875rem;
  box-sizing: border-box; font-size: var(--fa-t-normal); white-space: nowrap;
}

.fa-pastille--pret {
  color: #7fd88f;
  background:
    linear-gradient(90deg, #e9ffd2, rgb(127 216 143 / .95) 45%, rgb(127 216 143 / .3)) top left / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(180deg, #e9ffd2, rgb(127 216 143 / .95) 45%, rgb(127 216 143 / .3)) top left / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(270deg, #e9ffd2, rgb(127 216 143 / .95) 45%, rgb(127 216 143 / .3)) top right / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(180deg, #e9ffd2, rgb(127 216 143 / .95) 45%, rgb(127 216 143 / .3)) top right / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(90deg, #e9ffd2, rgb(127 216 143 / .95) 45%, rgb(127 216 143 / .3)) bottom left / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(0deg, #e9ffd2, rgb(127 216 143 / .95) 45%, rgb(127 216 143 / .3)) bottom left / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(270deg, #e9ffd2, rgb(127 216 143 / .95) 45%, rgb(127 216 143 / .3)) bottom right / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(0deg, #e9ffd2, rgb(127 216 143 / .95) 45%, rgb(127 216 143 / .3)) bottom right / var(--fa-trait) var(--fa-bras) no-repeat,
    var(--fa-plaque);
}

.fa-pastille--en-cours {
  color: #93b4f9;
  background:
    linear-gradient(90deg, #e3ecff, rgb(147 180 249 / .95) 45%, rgb(147 180 249 / .3)) top left / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(180deg, #e3ecff, rgb(147 180 249 / .95) 45%, rgb(147 180 249 / .3)) top left / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(270deg, #e3ecff, rgb(147 180 249 / .95) 45%, rgb(147 180 249 / .3)) top right / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(180deg, #e3ecff, rgb(147 180 249 / .95) 45%, rgb(147 180 249 / .3)) top right / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(90deg, #e3ecff, rgb(147 180 249 / .95) 45%, rgb(147 180 249 / .3)) bottom left / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(0deg, #e3ecff, rgb(147 180 249 / .95) 45%, rgb(147 180 249 / .3)) bottom left / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(270deg, #e3ecff, rgb(147 180 249 / .95) 45%, rgb(147 180 249 / .3)) bottom right / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(0deg, #e3ecff, rgb(147 180 249 / .95) 45%, rgb(147 180 249 / .3)) bottom right / var(--fa-trait) var(--fa-bras) no-repeat,
    var(--fa-plaque);
}

.fa-pastille--perime {
  color: #e8c547;
  background:
    linear-gradient(90deg, #fff3c4, rgb(232 197 71 / .95) 45%, rgb(232 197 71 / .3)) top left / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(180deg, #fff3c4, rgb(232 197 71 / .95) 45%, rgb(232 197 71 / .3)) top left / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(270deg, #fff3c4, rgb(232 197 71 / .95) 45%, rgb(232 197 71 / .3)) top right / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(180deg, #fff3c4, rgb(232 197 71 / .95) 45%, rgb(232 197 71 / .3)) top right / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(90deg, #fff3c4, rgb(232 197 71 / .95) 45%, rgb(232 197 71 / .3)) bottom left / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(0deg, #fff3c4, rgb(232 197 71 / .95) 45%, rgb(232 197 71 / .3)) bottom left / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(270deg, #fff3c4, rgb(232 197 71 / .95) 45%, rgb(232 197 71 / .3)) bottom right / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(0deg, #fff3c4, rgb(232 197 71 / .95) 45%, rgb(232 197 71 / .3)) bottom right / var(--fa-trait) var(--fa-bras) no-repeat,
    var(--fa-plaque);
}

.fa-pastille--simule {
  color: #e8c547;
  background:
    linear-gradient(90deg, #fff3c4, rgb(232 197 71 / .95) 45%, rgb(232 197 71 / .3)) top left / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(180deg, #fff3c4, rgb(232 197 71 / .95) 45%, rgb(232 197 71 / .3)) top left / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(270deg, #fff3c4, rgb(232 197 71 / .95) 45%, rgb(232 197 71 / .3)) top right / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(180deg, #fff3c4, rgb(232 197 71 / .95) 45%, rgb(232 197 71 / .3)) top right / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(90deg, #fff3c4, rgb(232 197 71 / .95) 45%, rgb(232 197 71 / .3)) bottom left / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(0deg, #fff3c4, rgb(232 197 71 / .95) 45%, rgb(232 197 71 / .3)) bottom left / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(270deg, #fff3c4, rgb(232 197 71 / .95) 45%, rgb(232 197 71 / .3)) bottom right / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(0deg, #fff3c4, rgb(232 197 71 / .95) 45%, rgb(232 197 71 / .3)) bottom right / var(--fa-trait) var(--fa-bras) no-repeat,
    var(--fa-plaque);
}

.fa-pastille--erreur {
  color: #f08a8a;
  background:
    linear-gradient(90deg, #ffd6d6, rgb(240 138 138 / .95) 45%, rgb(240 138 138 / .3)) top left / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(180deg, #ffd6d6, rgb(240 138 138 / .95) 45%, rgb(240 138 138 / .3)) top left / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(270deg, #ffd6d6, rgb(240 138 138 / .95) 45%, rgb(240 138 138 / .3)) top right / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(180deg, #ffd6d6, rgb(240 138 138 / .95) 45%, rgb(240 138 138 / .3)) top right / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(90deg, #ffd6d6, rgb(240 138 138 / .95) 45%, rgb(240 138 138 / .3)) bottom left / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(0deg, #ffd6d6, rgb(240 138 138 / .95) 45%, rgb(240 138 138 / .3)) bottom left / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(270deg, #ffd6d6, rgb(240 138 138 / .95) 45%, rgb(240 138 138 / .3)) bottom right / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(0deg, #ffd6d6, rgb(240 138 138 / .95) 45%, rgb(240 138 138 / .3)) bottom right / var(--fa-trait) var(--fa-bras) no-repeat,
    var(--fa-plaque);
}

.fa-pastille--attente {
  color: #9a968a;
  background:
    linear-gradient(90deg, #d9dde2, rgb(107 111 122 / .95) 45%, rgb(107 111 122 / .3)) top left / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(180deg, #d9dde2, rgb(107 111 122 / .95) 45%, rgb(107 111 122 / .3)) top left / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(270deg, #d9dde2, rgb(107 111 122 / .95) 45%, rgb(107 111 122 / .3)) top right / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(180deg, #d9dde2, rgb(107 111 122 / .95) 45%, rgb(107 111 122 / .3)) top right / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(90deg, #d9dde2, rgb(107 111 122 / .95) 45%, rgb(107 111 122 / .3)) bottom left / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(0deg, #d9dde2, rgb(107 111 122 / .95) 45%, rgb(107 111 122 / .3)) bottom left / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(270deg, #d9dde2, rgb(107 111 122 / .95) 45%, rgb(107 111 122 / .3)) bottom right / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(0deg, #d9dde2, rgb(107 111 122 / .95) 45%, rgb(107 111 122 / .3)) bottom right / var(--fa-trait) var(--fa-bras) no-repeat,
    var(--fa-plaque);
}

/* Encart des fenêtres (4 coins) */
.fa-encart {
  --fa-bras: 44px; --fa-trait: 3px;
  position: relative; padding: 1.5rem 1.625rem 1.75rem; box-sizing: border-box;
}

.fa-encart {
  background:
    linear-gradient(90deg, #ffffff, rgb(217 221 226 / .95) 45%, rgb(217 221 226 / .3)) top left / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(180deg, #ffffff, rgb(217 221 226 / .95) 45%, rgb(217 221 226 / .3)) top left / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(270deg, #ffffff, rgb(217 221 226 / .95) 45%, rgb(217 221 226 / .3)) top right / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(180deg, #ffffff, rgb(217 221 226 / .95) 45%, rgb(217 221 226 / .3)) top right / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(90deg, #ffffff, rgb(217 221 226 / .95) 45%, rgb(217 221 226 / .3)) bottom left / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(0deg, #ffffff, rgb(217 221 226 / .95) 45%, rgb(217 221 226 / .3)) bottom left / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(270deg, #ffffff, rgb(217 221 226 / .95) 45%, rgb(217 221 226 / .3)) bottom right / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(0deg, #ffffff, rgb(217 221 226 / .95) 45%, rgb(217 221 226 / .3)) bottom right / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(90deg, rgb(232 235 239 / 0), rgb(232 235 239 / .55) 20%, rgb(232 235 239 / .55) 80%, rgb(232 235 239 / 0)) bottom center / calc(100% - 3 * var(--fa-bras)) 1px no-repeat,
    linear-gradient(rgb(19 25 35 / .96), rgb(8 11 17 / .96));
}

.fa-encart--enjeu {
  background:
    linear-gradient(90deg, #fff3c4, rgb(232 181 58 / .95) 45%, rgb(232 181 58 / .3)) top left / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(180deg, #fff3c4, rgb(232 181 58 / .95) 45%, rgb(232 181 58 / .3)) top left / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(270deg, #fff3c4, rgb(232 181 58 / .95) 45%, rgb(232 181 58 / .3)) top right / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(180deg, #fff3c4, rgb(232 181 58 / .95) 45%, rgb(232 181 58 / .3)) top right / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(90deg, #fff3c4, rgb(232 181 58 / .95) 45%, rgb(232 181 58 / .3)) bottom left / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(0deg, #fff3c4, rgb(232 181 58 / .95) 45%, rgb(232 181 58 / .3)) bottom left / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(270deg, #fff3c4, rgb(232 181 58 / .95) 45%, rgb(232 181 58 / .3)) bottom right / var(--fa-bras) var(--fa-trait) no-repeat,
    linear-gradient(0deg, #fff3c4, rgb(232 181 58 / .95) 45%, rgb(232 181 58 / .3)) bottom right / var(--fa-trait) var(--fa-bras) no-repeat,
    linear-gradient(90deg, rgb(255 233 168 / 0), rgb(255 233 168 / .55) 20%, rgb(255 233 168 / .55) 80%, rgb(255 233 168 / 0)) bottom center / calc(100% - 3 * var(--fa-bras)) 1px no-repeat,
    linear-gradient(rgb(26 22 8 / .96), rgb(8 9 12 / .96));
}

.fa-encart__titre { margin: 0; font-size: 1.125rem; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: #e8ecf0; }
.fa-encart--enjeu .fa-encart__titre { color: #fff3c4; }
.fa-encart__ligne { height: 2px; margin-top: 0.5rem; background: linear-gradient(90deg, rgb(217 221 226 / 0), rgb(217 221 226 / .8) 30%, rgb(143 243 255 / .9) 50%, rgb(217 221 226 / .8) 70%, rgb(217 221 226 / 0)); }
.fa-encart--enjeu .fa-encart__ligne { background: linear-gradient(90deg, rgb(255 233 168 / 0), rgb(255 233 168 / .8) 30%, rgb(255 200 58 / .95) 50%, rgb(255 233 168 / .8) 70%, rgb(255 233 168 / 0)); }
.fa-encart__pied { display: flex; justify-content: flex-end; align-items: center; gap: 0.875rem; flex-wrap: wrap; margin-top: 1rem; }

/* Séparateur avant une action en jeu */
.fa-separateur { width: 1px; align-self: stretch; min-height: 1.5rem; background: #3a3f4b; margin: 0 0.5rem; }

/* Mot cherché surligné (Legendarium, B10) */
.fa-surlignage { background: #1f3a44; color: #e8fbff; border-radius: 2px; padding: 0 0.1em; }

@media (prefers-reduced-motion: reduce) { .fa-eq { transition: none; } }
```

**B0.2 `src/components/charte/BoutonEquerre.tsx`** (nouveau) :

```tsx
import type { ButtonHTMLAttributes, ReactNode } from "react";
type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: "standard" | "enjeu";
  /** FR : raison écrite à côté quand le bouton est désactivé (vue modèle de l'Optimiseur). */
  raisonDesactive?: string;
  children: ReactNode;
};
export default function BoutonEquerre({ variante = "standard", raisonDesactive, className, children, type = "button", ...reste }: Props): JSX.Element;
```

- Rend `<button type={type} className={["fa-eq", variante === "enjeu" ? "fa-eq--enjeu" : "", className].filter(Boolean).join(" ")} {...reste}>`.
- Variante `enjeu` : premier enfant du bouton = `<svg className="fa-eq__losange" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 0.8 L11.2 6 L6 11.2 L0.8 6 Z" fill="#e8b53a" /></svg>`.
- Si `reste.disabled` et `raisonDesactive` : rend `<span style={{ display: "inline-flex", alignItems: "center" }}>` contenant le bouton puis `<span className="fa-raison">{raisonDesactive}</span>`.

**B0.3 `src/components/charte/PastilleEtat.tsx`** (nouveau) :

```tsx
export type EtatPastille = "pret" | "en-cours" | "perime" | "simule" | "erreur" | "attente";
export default function PastilleEtat({ etat, children, titre }: { etat: EtatPastille; children: ReactNode; titre?: string }): JSX.Element;
```

Rend `<span className={`fa-pastille fa-pastille--${etat}`} data-etat={etat} title={titre}>{children}</span>`. Ce n'est pas un bouton.

**B0.4 Fenêtre à équerres : `src/components/Modale.tsx`** (même API qu'aujourd'hui, deux props facultatives en plus). Toutes les fenêtres qui l'utilisent (Modifier, Exporter, Choix du personnage, Appliquer en jeu) en profitent sans être touchées.

- Nouvelles props : `variante?: "standard" | "enjeu"` (défaut `"standard"`) et `pied?: ReactNode` (actions du pied).
- La boîte `role="dialog"` garde `ref`, `aria-modal`, `aria-label={titre}`, `useDialogueClavier` (A8) et `maxHeight: "88vh"`, `overflowY: "auto"`, `width: min(94vw, {largeur}px)`. On **retire** `background`, `border`, `borderRadius`, `padding` de son style et on ajoute `className={variante === "enjeu" ? "fa-encart fa-encart--enjeu" : "fa-encart"}`.
- En-tête : `<div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem" }}>` contenant `<div><h2 className="fa-encart__titre">{titre}</h2><div className="fa-encart__ligne" /></div>` puis, à la place du bouton « ✕ », `<BoutonAction id="actions.fermer" libelle="Fermer" title="Fermer (Échap)" onClick={onFermer} hauteur="2.25rem" />`.
- Corps : `{children}` dans `<div style={{ marginTop: "1rem" }}>`. Pied : si `pied`, `<div className="fa-encart__pied">{pied}</div>`.
- Le test d'interface `dialogue-clavier` (A8) doit rester vert sans modification.

**B0.5 Confirmation maison : `src/components/charte/Confirmation.tsx`** (nouveau), qui remplace `window.confirm` dans tout le lot :

```tsx
export interface OptionsConfirmation {
  titre: string;                 // ex. « Supprimer « Test 1 » »
  message: ReactNode;            // ce qui va se passer
  libelleConfirmer: string;      // ex. « Supprimer », « Équiper en jeu »
  variante?: "standard" | "enjeu";
  /** FR : visuel dessiné pour le bouton de confirmation, s'il existe (ex. "actions.supprimer"). */
  visuelConfirmer?: IdBoutonAction;
}
export function ConfirmationProvider({ children }: { children: ReactNode }): JSX.Element;
export function useConfirmation(): (options: OptionsConfirmation) => Promise<boolean>;
```

- `ConfirmationProvider` garde une seule demande à la fois et rend, quand il y en a une, `<Modale titre={titre} variante={variante} largeur={480} onFermer={() => repondre(false)} pied={…}>{message}</Modale>`.
- Pied : `<BoutonEquerre data-focus-initial="" onClick={() => repondre(false)}>Annuler</BoutonEquerre>` puis, si `visuelConfirmer` : `<BoutonAction id={visuelConfirmer} libelle={libelleConfirmer} onClick={() => repondre(true)} hauteur="2.25rem" />`, sinon `<BoutonEquerre variante={variante} onClick={() => repondre(true)}>{libelleConfirmer}</BoutonEquerre>`.
- Échap, « Fermer » ou « Annuler » → `false`. Le focus va sur « Annuler » à l'ouverture (`data-focus-initial`, déjà géré par `useDialogueClavier`).
- `useConfirmation()` hors fournisseur (pages de test) : renvoie une fonction qui résout `false` et écrit `console.warn("Confirmation demandée hors ConfirmationProvider")`.
- `App.tsx` : `<ConfirmationProvider>` enveloppe tout le rendu normal (à l'intérieur de `BlocsRepliablesProvider`).

**B0.6 Tests**
- Nouveau `tests/logique/charte.test.tsx` (rendu statique, comme `legendarium-page.test.tsx`) : `charte.css` contient 4 occurrences de `top left` par sélecteur à équerres (au moins 26 en tout) ; `BoutonEquerre` rend `class="fa-eq"`, la variante enjeu rend `fa-eq--enjeu` et le losange ; désactivé avec raison rend `fa-raison` et le texte ; `PastilleEtat etat="erreur"` rend `fa-pastille--erreur` ; `Modale` rend `fa-encart`, un `h2.fa-encart__titre` et le bouton « Fermer » dessiné (`aria-label="Fermer"`), plus aucun « ✕ ».
- Nouveau script `tests/ui/confirmation.py` + `tests/ui/entree-confirmation.tsx` : une page avec `ConfirmationProvider` et un bouton qui appelle `confirmer` ; contrôles : la fenêtre s'ouvre avec la classe `fa-encart`, le focus est sur « Annuler », Échap → `false`, « Annuler » → `false`, bouton de confirmation → `true`, variante `enjeu` → classe `fa-encart--enjeu`. Ajouter `confirmation` à `tests/ui/PORTE-RELEASE.txt` une fois vert sur GitHub.

### B1 — Actions en jeu dorées et confirmations maison

**B1.1 Plus aucune boîte du navigateur.** Chaque `window.confirm` / `window.alert` ci-dessous est remplacé (le texte d'origine est cité pour le retrouver) :

| Fichier (~ligne) | Aujourd'hui | Remplacement |
|---|---|---|
| `ResumeBuild.tsx` (~219) | `window.confirm(` « Équiper "{nom}" sur votre personnage en jeu maintenant ? Cette action est réelle et immédiate. » + notes | `await confirmer({ titre: `Équiper « ${piece.nom} »`, message, libelleConfirmer: "Équiper en jeu", variante: "enjeu", visuelConfirmer: VISUEL_EQUIPER })` |
| `ResumeBuild.tsx` (~287) | « Équiper les {N} pièces possédées de ce build… » | `titre: "Équiper le build"`, même variante et libellé |
| `PanneauLoadouts.tsx` (~302) | « Équiper "{nom}" en jeu sur votre {classe} (lumière {n}) — {N} pièce(s) ? » | `titre: `Équiper « ${l.nom} »``, même variante et libellé |
| `PanneauLoadouts.tsx` (~865) | « Supprimer le loadout "{nom}" ? Cette action est définitive. » | `titre: `Supprimer « ${l.nom} »``, `variante: "standard"`, `libelleConfirmer: "Supprimer"`, `visuelConfirmer: "actions.supprimer"` |
| `DashboardPage.tsx` (~232) | « Réinitialiser "Mon Build" ? … » | `titre: "Réinitialiser Mon Build"`, `libelleConfirmer: "Réinitialiser"` |
| `BlocContexte.tsx` (~165) | « Supprimer le réglage « {nom} » ? » | `titre: `Supprimer le réglage « ${nom} »``, `libelleConfirmer: "Supprimer"`, `visuelConfirmer: "actions.supprimer"` |
| `EnregistrerBuild.tsx` (~38), `ZoneEnregistrement.tsx` (~46), `PageOptimiseur.tsx` (~165) | `window.confirm(messageDoctrineIncomplete(manquants))` | `titre: "Doctrine incomplète"`, `message: messageDoctrineIncomplete(manquants)` affiché avec `whiteSpace: "pre-line"`, `libelleConfirmer: "Enregistrer quand même"` |
| `PanneauLoadouts.tsx` (~780) | `window.alert(message)` après « Réparer » | plus de boîte : le message est déjà passé à `rafraichir(resultat, message …)` ; supprimer la ligne `if (message) window.alert(message);` |
| `ResumeBuild.tsx` (~604, ~606) | `window.alert` d'un bouton de diagnostic | `setDiagnostic(resultat)` affiché dans un `<pre>` sous le bouton (mode diagnostic seulement) |

- `message` reprend le texte actuel de chaque boîte **mot pour mot**, sans les `\n\n` (des paragraphes `<p>`), et ajoute pour les variantes `enjeu` une dernière ligne `<p style={{ color: "#fff3c4" }}>Ceci modifie votre personnage dans Destiny 2.</p>`.
- `VISUEL_EQUIPER` = `"actions.equiper-en-jeu"` (livré, §5.1).
- `BoutonAction.tsx` : le type `IdBoutonAction` gagne `"actions.supprimer"` (visuel déjà au catalogue) et `"actions.equiper-en-jeu"` (visuels déjà au catalogue). Rien d'autre ne change dans ce fichier.
- Les fonctions concernées deviennent `async` si besoin ; la logique après la confirmation ne change pas.

**B1.2 Les actions en jeu, à part et dorées** (planche 21) :
- **Mon Build, carte d'une pièce** (`ResumeBuild.tsx`) : ordre `Détails`, `Forge` (s'ils existent sur la carte), `<span className="fa-separateur" aria-hidden="true" />`, puis `<BoutonEquerre variante="enjeu">Équiper</BoutonEquerre>`. « Équiper » reste sur chaque pièce (décision d'Ory).
- **Équiper tout le build** (`ResumeBuild.tsx`) : même règle ; visuel `actions.equiper-en-jeu` s'il est livré, sinon `BoutonEquerre variante="enjeu"` « Équiper le build ».
- **Carte d'un load-out** (`PanneauLoadouts.tsx`, onglet et tiroir) — **option A** retenue : chaque `BoutonIconeCarte` garde son icône de 30 px et affiche **son nom dessous** (`<span style={{ fontSize: "var(--fa-t-petit)", color: "var(--fa-texte-2)" }}>`, le même texte que son `label` sans les « ... »). Ordre : Charger, Voir, Modifier, Exporter, Supprimer, `fa-separateur`, puis « Équiper en jeu » (icône `icones.appliquer-en-jeu`, nom dessous en `#e8c547`). Dans le tiroir, si la rangée ne tient pas, « Équiper en jeu » passe seul à la ligne (`flex-wrap: wrap` ; le séparateur disparaît dans ce cas, `display: none` sous 340 px de large du tiroir).
- **Fenêtre Détails** (`FenetreDetailsPiece.tsx`, ligne `data-ligne-actions`) : `AppliquerEnJeu` passe **en dernier**, précédé de `fa-separateur`. Le bouton texte « ★ Ajouter aux Souhaits » devient `BoutonEquerre` (même texte, même `data-ajouter-souhait`).
- **Fenêtre « Appliquer en jeu »** (`AppliquerEnJeu.tsx`, `<Modale titre="Appliquer en jeu" …>`) : ajouter `variante="enjeu"` ; ses trois boutons du pied (`data-confirmer-en-jeu`, `data-relancer-en-jeu`, fermer) deviennent `BoutonEquerre` (les deux premiers en variante `enjeu`), mêmes textes et mêmes attributs `data-…`, placés dans la prop `pied`. Le focus initial va sur le bouton qui ferme.
- **Transférer** (`BoutonTransfert.tsx`) garde sa confirmation en deux temps dans la page (« Transférer « {nom} » : {source} → {cible} ? ») : on ne change que son habillage — le bouton qui confirme devient `BoutonEquerre variante="enjeu"`, celui qui annule `BoutonEquerre` « Annuler ».

**B1.3 Tests**
- Nouveau contrôle dans `tests/logique/charte.test.tsx` : aucun fichier de `src/` (hors `DepartagerIconesAmbigues.tsx`) ne contient `window.confirm(` ni `window.alert(` (analyse TypeScript, comme `vouvoiement.test.ts`).
- `tests/ui/parcours-equiper.py` : la confirmation est désormais la fenêtre `.fa-encart--enjeu` ; vérifier « Ceci modifie votre personnage dans Destiny 2. » et **0 écriture** tant que le bouton de confirmation n'est pas cliqué ; cliquer « Annuler » → toujours 0 écriture. Les scripts qui acceptaient une boîte `dialog` de Playwright pour ces actions sont adaptés (liste dans la PR).

### B2 — Données du jeu : chargées seules, en français, sans figer la page

**B2.1 Lancement automatique.** Dans `DashboardPage.tsx`, un `useEffect` appelle `setDemandeManifest((n) => n + 1)` **une seule fois par session** (drapeau `useRef`) dès que `connecte` est vrai **et** `etatManifest.etat === "absent"`. Sans connexion, rien ne part. Après « Annuler le chargement » (B2.4), pas de nouvel essai automatique dans la session.

**B2.2 Étapes en français simple.** Les textes passés à `onProgress` / `setEtapeChargement` deviennent :

| Aujourd'hui | Désormais |
|---|---|
| `Vérification de la version du Manifest...` | `Vérification des données du jeu…` |
| `Manifest (FR) déjà en mémoire — aucune reconstruction` et `Manifest (FR) déjà à jour (cache local)` | `Données du jeu à jour (français)` (et `(anglais)` pour EN) |
| `Téléchargement du Manifest (FR)...` | `Téléchargement des données du jeu (français)…`, suivi de ` · {reçu} / {total} Mo` quand la taille est connue (B2.3) |
| `Décompression du Manifest...` | `Décompression…` |
| `Mise en cache locale (IndexedDB)...` | `Mise en cache sur cet appareil…` |
| `Indexation (français)...` et `Indexation (français) : {fait}/{total} tables ({table})...` | `Préparation de la recherche (français) : {fait} / {total}` |
| `Indexation des sources de perks... {N} % ({fait}/{total})` | `Préparation des perks : {N} %` |
| `Indexation (anglais)...` | `Préparation de la recherche (anglais)…` |

- Plus aucun nom de table Bungie (`DestinyInventoryItemDefinition`…) à l'écran. Le message d'erreur `Téléchargement du Manifest échoué ({status}).` devient `Le téléchargement des données du jeu a échoué ({status}).` Les textes de l'outil d'export de diagnostic (fonction qui écrit `manifest-{langue}.sqlite`) ne changent pas.
- `MessagePrerequis` (A3) n'est pas modifié : il affiche l'étape telle qu'elle arrive.

**B2.3 Taille reçue.** Dans `assurerManifestAJourInterne` (`lib/manifest/download.ts`), si `reponse.headers.get("Content-Length")` est un nombre et `reponse.body` existe, lire le corps par morceaux (`getReader()`), cumuler les octets et appeler `onProgress` au plus toutes les 500 ms avec le texte de B2.2 (`Mo` arrondis à l'unité, `Math.round(octets / 1048576)`). Sinon, `arrayBuffer()` comme aujourd'hui. Le résultat (octets du ZIP) est identique.

**B2.4 « Annuler le chargement ».** `assurerManifestAJour` reçoit un `AbortSignal` facultatif (3ᵉ paramètre) transmis à `fetch`. `RechercheManifest` expose `annulerChargement()` par une nouvelle prop facultative `demandeAnnulation?: number` (même principe que `demandeChargement`). Annulation → état `absent`, `erreurChargement = null`, et la barre « Prêt » (B4) affiche le texte de B4. Aucune donnée partielle n'est mise en cache (l'annulation arrive avant `db.put`).

**B2.5 Ne plus figer la page.** Dans `lib/manifest/search.ts`, nouvelle fonction `obtenirIndexTableParTranches(db, table, tailleTranche = 2000): Promise<LigneIndexee[]>` : même résultat qu'`obtenirIndexTable` (même cache `CACHE_INDEX`), mais rend la main (`await new Promise((r) => setTimeout(r, 0))`) toutes les `tailleTranche` lignes. `indexerManifest` l'utilise à la place d'`obtenirIndexTable`. `obtenirIndexTable` reste pour les autres appelants (synchrone, inchangé). Critère : pendant la préparation, un clic sur un onglet répond en moins d'une demi-seconde.

**B2.6 Tests** : nouveau `tests/logique/index-par-tranches.test.ts` — sur la fausse base (`tests/logique/fixtures/fauxManifest`), `obtenirIndexTableParTranches` rend exactement les mêmes lignes qu'`obtenirIndexTable` (mêmes `id`, même `jsonNormalise`, même ordre) ; la fonction rend la main au moins une fois avec `tailleTranche = 1`. Contrôle : aucun texte de `src/` affiché à l'écran ne contient `DestinyInventoryItemDefinition` (les chaînes passées à `setEtapeChargement`).

### B3 — Inventaire partagé

**B3.1 Nouveau `src/lib/inventairePartage.tsx`** :

```tsx
export type EtatInventaire = "attente" | "en-cours" | "pret" | "perime" | "erreur";
export interface InventairePartage {
  etat: EtatInventaire;
  objets: GearPiece[] | null;      // dernier inventaire lu (gardé pendant une relecture)
  chargeA: Date | null;            // heure de la dernière lecture réussie
  erreur: unknown | null;          // erreur brute (B7 la traduit)
  charger: () => Promise<void>;    // lecture (une seule à la fois ; un appel pendant une lecture attend la même)
  marquerPerime: () => void;       // après une écriture réussie : passe à « perime » puis relit une fois
}
export const InventairePartageContext: React.Context<InventairePartage | null>; // défaut : null
export function useInventairePartage(): InventairePartage | null;
export function InventairePartageProvider(props: { membership: DestinyMembership | null; db: Database | null; children: ReactNode }): JSX.Element;
```

- Lecture = l'appel actuel `listerObjetsPossedes(membership, db)`, **inchangé** (Article II : lecture seule).
- **Une seule lecture automatique** : dès que `membership` et `db` sont présents et que `etat === "attente"`. Pas de boucle : un échec laisse `etat = "erreur"` jusqu'à un appel explicite à `charger()`.
- `marquerPerime()` : si une lecture est en cours, une seule relecture est programmée après elle (jamais deux à la fois, jamais en rafale).
- Session expirée (`SessionExpiree`) : `etat = "erreur"` ; quand `membership` redevient présent après reconnexion, **une** relecture automatique.
- Déconnexion : remise à `attente`, `objets = null`.

**B3.2 Fournisseur** : `DashboardPage.tsx` enveloppe son rendu dans `<InventairePartageProvider membership={memberships[0] ?? null} db={db}>` (à l'intérieur du `PrerequisContext.Provider`).

**B3.3 Consommateurs** : `SelecteurInventaire.tsx`, `InventaireArmes.tsx`, `InventaireArmures.tsx`, `PageOptimiseur.tsx`, `Souhaits.tsx`. Pour chacun : `const partage = useInventairePartage();` ; **si `partage` n'est pas `null`**, la liste vient de `partage.objets`, l'état de chargement de `partage.etat`, l'erreur de `partage.erreur`, et leurs boutons « Charger mon inventaire » / « Actualisation de l'inventaire » appellent `partage.charger()` ; **sinon** (pages de test sans fournisseur), le code actuel s'exécute tel quel (y compris l'auto-chargement d'A4). `DashboardPage.setObjetsPossedes` est alimenté par `partage.objets` au lieu de la remontée de `SelecteurInventaire`.

**B3.4 Relu après une écriture réussie** : appeler `partage?.marquerPerime()` (une fois) après le succès de : équiper une pièce et équiper le build (`ResumeBuild.tsx`), équiper un load-out (`PanneauLoadouts.tsx`), « Appliquer en jeu » (`onSucces` d'`AppliquerEnJeu`, là où il est branché), transfert réussi (`BoutonTransfert.tsx` ou son parent). Les relectures ad hoc existantes après ces actions (s'il y en a) sont retirées au profit de celle-ci ; listez-les dans la PR.

**B3.5 Tests** : nouveau `tests/logique/inventaire-partage.test.ts` (fonctions pures extraites du fournisseur : file d'attente de lecture, coalescence de `marquerPerime`, transitions d'état) ; `tests/ui/inventaire.py` et `forge-inventaire.py` restent verts (pages sans fournisseur) ; nouveau contrôle dans un parcours : avec fournisseur, ouvrir Build Analyzer, Forge › Armes, Forge › Armures et Souhaits ne fait **qu'un** appel de lecture d'inventaire (compteur dans `tests/ui/faux/bungie.ts`).

### B4 — Barre « Prêt » ; bloc Connexion retiré

**B4.1 Nouveau `src/components/BarrePret.tsx`**, rendu par `DashboardPage` **juste au-dessus de `<SelecteurVues>`**, sur toutes les vues. Fond : `background: var(--fa-plaque)`, filets `border-top: 1px solid rgb(217 221 226 / .18)` et `border-bottom: 1px solid rgb(217 221 226 / .35)`, `display: flex`, `flexWrap: "wrap"`, `gap: "0.625rem"`, `alignItems: "center"`, `padding: "0.625rem 0.75rem"`, `role="region"`, `aria-label="État de l'appli"`.

**Non connecté** : `<BoutonAction id="actions.connexion-bungie" libelle="Connexion à Bungie" onClick={lancerConnexion} />`, puis `<span style={{ color: "var(--fa-texte-2)" }}>pour lire vos personnages, votre inventaire et équiper vos builds.</span>`, puis, poussé à droite, `<RappelAppliPC />` (inchangé : site seulement).

**Connecté** — pastilles `PastilleEtat`, dans cet ordre :

| Donnée | État | Pastille (texte exact) |
|---|---|---|
| Compte | lecture | `en-cours` « Lecture du compte… » |
| Compte | prêt | `pret` « {nomBungie} · connecté » |
| Données du jeu | absent | `attente` « Données du jeu absentes » + `BoutonEquerre` « Charger les données du jeu » |
| Données du jeu | en cours | `en-cours` « Données du jeu · {étape} » (étape de B2.2) |
| Données du jeu | prêt | `pret` « Données du jeu prêtes » |
| Données du jeu | erreur | `erreur` « Données du jeu : échec » + `BoutonEquerre` « Réessayer » |
| Inventaire | attente | `attente` « Inventaire en attente » |
| Inventaire | en cours | `en-cours` « Lecture de l'inventaire… » |
| Inventaire | prêt | `pret` « Inventaire chargé à {HH:MM} » |
| Inventaire | périmé | `perime` « Inventaire à relire… » |
| Inventaire | erreur | `erreur` « Inventaire : échec » (le message complet est dans le détail, B7) |
| Simulations | au moins une active | `simule` « {n} simulation(s) active(s) » + `BoutonEquerre` « Voir » → `voirSimulations()` (A6) |

Puis `BoutonEquerre` « Actualiser » (relit le compte avec `testerConnexion()` puis `partage.charger()`), un espace flexible, et `BoutonEquerre` « Détail » (`aria-expanded`, `aria-controls="detail-barre-pret"`).

**B4.2 Détail** (`id="detail-barre-pret"`, dans un `div className="fa-encart"` sous la barre) : un tableau de 5 lignes, comme la planche 7 — Compte, Données du jeu, Inventaire, Collections, Index des perks — chacune avec sa pastille et, pour Données du jeu en cours, la liste des étapes déjà passées suivies de « ✓ ». Pendant un téléchargement, en tête du détail, le paragraphe exact :

> « Les données du jeu (environ 200 Mo la première fois, puis seulement les mises à jour) se chargent maintenant. Sans elles, l'appli ne peut pas afficher correctement vos objets : noms, icônes, perks et scores. »

et, à droite, `BoutonEquerre` « Annuler le chargement » (B2.4). Après annulation, le paragraphe devient : « Chargement annulé. Sans les données du jeu, l'appli ne peut pas afficher correctement vos objets. » avec `BoutonEquerre` « Charger les données du jeu ».
- Le détail **s'ouvre de lui-même** quand un **téléchargement** commence (pas une simple lecture du cache) ; ensuite seulement sur « Détail ».

**B4.3 Retraits** dans `DashboardPage.tsx` :
- le `<BlocRepliable id="connexion" …>` entier (pastille, compte, « Déconnexion », « Tester la connexion », `BoutonsVuesCompte`, `RappelAppliPC`) ; ses fonctions (`lancerConnexion`, `testerConnexion`, `gererDeconnexion`) restent et servent à la barre et à l'espace Compte (B5) ;
- « Tester la connexion » disparaît de l'appli (le compte est relu tout seul au démarrage et après connexion ; « Actualiser » le remplace). `lireCompte` du `PrerequisContext` (A3) reste branché sur `testerConnexion`.
- `BoutonsVuesCompte.tsx` n'est plus utilisé par la page ; le fichier reste (B5 réutilise `BoutonVue`).

**B4.4 Tests** : nouveau `tests/ui/barre-pret.py` + entrée (états non connecté, chargement, prêt, erreur ; détail ouvert au téléchargement ; « Annuler le chargement »). `tests/ui/connexion-boutons.py` et `rappel-appli-pc.py` sont adaptés au nouvel emplacement (liste des assertions changées dans la PR, avec la raison « bloc Connexion remplacé par la barre « Prêt », planche 20 »). `parcours-connexion.py` : le message de prérequis de la Forge et le bouton « Connexion à Bungie » de la barre.

### B5 — Espace « Compte »

**B5.1 Sélecteur** (`SelecteurVues.tsx`) : `VueApp` gagne `"compte"` ; `VUES` gagne, **en dernier**, `{ valeur: "compte", libelle: "Compte", fichier: "compte" }` (visuels `selecteur.compte.repos` / `.selectionne`, §5.1). Visuels absents au moment de B5 : `BoutonEquerre` « Compte » à la même place, signalé dans la PR. Le bouton « Compte » est **allumé** quand la vue est `compte`.

**B5.2 Nouveau `src/components/PageCompte.tsx`** (`vue === "compte"`), props : `rubrique: "carriere" | "accomplissements" | "connexion"`, `onRubrique`, et ce dont les vues existantes ont besoin.
- En haut, `role="tablist"` `aria-label="Rubriques du compte"` : `BoutonVue cle="selecteur.carriere-large"` « Carrière », `BoutonVue cle="selecteur.accomplissements"` « Accomplissements », `BoutonVue cle="selecteur.connexion-large"` « Connexion » (§5.1 ; repli `BoutonEquerre`), chacun `role="tab"` `aria-selected`.
- Carrière → `<VueCarriere …/>` ; Accomplissements → `<VueAccomplissements …/>` (inchangés).
- Connexion → `<BlocRepliable id="connexion-compte">` (titre repliable livré, §5.1 ; repli si l'archive n'est pas intégrée : `<h2 className="fa-encart__titre">Connexion</h2>`), contenant la ligne « {nomBungie} · {plateforme} · {N} personnage(s) lu(s) » (données déjà lues : `memberships[0]`, `personnages` ; `{plateforme}` selon `membershipType` : 1 « Xbox », 2 « PlayStation », 3 « Steam », 5 « Stadia », 6 « Epic Games », 10 « Demon », 254 « Bungie.net », autre « plateforme inconnue »), `<BoutonAction id="actions.deconnexion" libelle="Déconnexion" onClick={gererDeconnexion} />`, `<RappelAppliPC />` (site seulement) et `<InterrupteurModeDiagnostic />` (retiré du pied de page). Le composant garde **sa propre condition, inchangée** : il ne s'affiche que pour le compte Bungie d'Ory (`estProprietaire()`) ou en développement local (`npm run dev`) ; pour tout autre compte, la rubrique Connexion ne montre rien de diagnostic (décision d'Ory du 15/12/2026).
- Non connecté : `<MessagePrerequis compteManquant quoi="voir votre compte" />`.
- Les anciennes valeurs `"carriere"` et `"accomplissements"` de `VueApp` mènent à `compte` avec la rubrique correspondante (aucun lien cassé).

**B5.3 Visuels** : entrées ajoutées à `src/data/forge/forgeAssetsComplement.ts` **seulement pour les fichiers présents** (§5.1). `tests/logique/visuels.test.ts` reste vert.

**B5.4 Tests** : `vue-carriere.py` et `vue-accomplissements.py` passent par l'espace Compte (assertions de navigation adaptées, contenu inchangé) ; nouveau contrôle : la rubrique Connexion montre « Déconnexion » et, sur le site seulement, « Télécharger l'application ».

### B6 — Une adresse par vue, brouillon de Mon Build, retour après connexion

**B6.1 Adresses.** `App.tsx` : la route du tableau de bord devient `path="/*"` (la route `/auth/callback` reste avant). Correspondance vue ↔ chemin, dans un nouveau `src/lib/adresses.ts` (fonctions pures `cheminDeVue(vue, rubrique?)` et `vueDeChemin(chemin)`, testées) :

| Vue | Chemin |
|---|---|
| analyseur | `/` |
| loadouts | `/load-outs` |
| forge | `/forge` |
| bibliotheque | `/legendarium` |
| compte (carriere / accomplissements / connexion) | `/compte/carriere`, `/compte/accomplissements`, `/compte/connexion` |
| optimiseur | `/optimiseur` |

- `DashboardPage` lit la vue avec `useLocation()` et change de vue avec `useNavigate()` (l'état `vue` est dérivé du chemin). Chemin inconnu → `/`. Sur le site, `/forge` rechargé ouvre la Forge (règle de redirection Netlify existante) ; dans le `.exe`, le routeur à dièse donne `#/forge`.
- Le bouton « Précédent » du navigateur revient à la vue d'avant.

**B6.2 Brouillon de Mon Build.** Nouvelle clé **`forge-armory.brouillon-mon-build.v1`** (localStorage, Article X : clé nouvelle, aucune clé existante renommée). `monBuild` y est écrit 500 ms après chaque changement ; au démarrage, il est relu (sinon `demoBuild`). « Réinitialiser Mon Build » (après confirmation, B1) efface la clé. Le brouillon n'entre dans aucun export, enregistrement ni partage (ils lisent `monBuild` comme aujourd'hui).

**B6.3 Retour après connexion (site).** Avant de quitter la page pour Bungie (`lancerConnexion`, web seulement), écrire le chemin courant dans **`sessionStorage`** sous **`forge-armory.retour-connexion.v1`** ; `AuthCallbackPage` y renvoie après connexion (puis efface la clé), sinon `/`. Mon Build est retrouvé grâce au brouillon.

**B6.4 Tests** : `tests/logique/adresses.test.ts` (aller-retour vue ↔ chemin pour toutes les vues, chemin inconnu) ; contrôle d'interface : recharger la page sur `/forge` ouvre la Forge ; modifier Mon Build, recharger : le build est retrouvé ; « Réinitialiser » : la clé est effacée.

### B7 — Codes de défaut FA-…

**B7.1 Nouveau `src/lib/codesDefaut.ts`** : le catalogue de la planche 10, **textes exacts** :

| Code | Gravité | Message | Ce qui n'a pas bougé | Action |
|---|---|---|---|---|
| FA-CNX-01 | bloquant | Votre session Bungie a expiré. | Votre build en cours est conservé. | Se reconnecter |
| FA-CNX-02 | attention | La connexion à Bungie n'a pas abouti. | Rien n'a été modifié. | Réessayer |
| FA-CNX-03 | attention | Ce lien de connexion n'est plus valable. | — | Relancer la connexion |
| FA-CNX-04 | bloquant | Ce compte Bungie n'a pas de compte Destiny 2. | — | Ouvrir bungie.net |
| FA-CNX-05 | info | Plusieurs comptes Destiny : l'appli utilise {compte}. | — | — |
| FA-CNX-06 | bloquant | Cette copie n'a pas ses réglages Bungie. | — | Télécharger la dernière version |
| FA-RES-01 | attention | Pas de connexion Internet. | Vos builds enregistrés restent disponibles. | Réessayer |
| FA-RES-02 | attention | Les serveurs de Bungie sont en maintenance. | — | Réessayer plus tard |
| FA-RES-03 | info | Bungie demande de ralentir : réessayez dans quelques secondes. | — | Réessayer |   <!-- ⚠️ CHANGÉ (16/12/2026, lot B, B7.1, revue #97, décision d'Ory du 16/12) : plus de « nouvel essai automatique » (faux) ; action « Réessayer » (fonction existante de l'appelant, pas de nouvelle logique de reprise). -->
| FA-RES-04 | attention | Les serveurs de Destiny ne répondent pas pour l'instant. | — | Réessayer |
| FA-RES-05 | attention | Bungie a répondu de façon inattendue. | — | Réessayer |
| FA-MAN-01 | info | L'appli a besoin des données du jeu (environ 200 Mo, une seule fois). | — | Charger les données du jeu |
| FA-MAN-02 | attention | Le téléchargement s'est arrêté à {N} %. | — | Relancer |
| FA-MAN-03 | attention | Le fichier reçu de Bungie est inutilisable. | — | Retélécharger |
| FA-MAN-04 | bloquant | Plus assez de place pour les données du jeu. | — | — |
| FA-MAN-05 | info | Bungie a publié une mise à jour des données : téléchargement en cours. | — | — |
| FA-MAN-06 | info | Données locales abîmées : reconstruction en cours. | — | — |
| FA-INV-01 | attention | Cet objet a bougé en jeu depuis le dernier chargement. | — | Actualiser l'inventaire |
| FA-INV-02 | attention | Plus de place à destination. | Rien n'a été déplacé. | Réessayer |
| FA-INV-03 | info | Un objet équipé ne peut pas être transféré. | — | — |
| FA-INV-04 | info | L'objet est au Courrier : récupérez-le en jeu d'abord. | — | — |
| FA-INV-05 | attention | Une seule arme et une seule armure exotiques à la fois. | — | — |
| FA-INV-06 | attention | Aucun personnage de cette classe sur ce compte. | — | — |
| FA-INV-07 | attention | L'objet est dans le Coffre : la seconde étape a échoué. | — | Finir le transfert |
| FA-INV-08 | info | Cet objet ne peut pas quitter ce personnage. | — | — |
| FA-JEU-01 | attention | {N} pièces équipées sur {M}. | — | Voir le détail |
| FA-JEU-02 | attention | Bungie refuse ce changement en pleine activité : passez en orbite ou dans une zone sociale. | — | — |
| FA-JEU-03 | attention | Bungie a refusé ce changement : {raison}. | Rien d'autre n'a changé. | — |
| FA-JEU-04 | info | Ces mods dépassent l'énergie de la pièce : le score les ignore. | — | Retirer un mod |
| FA-STO-01 | bloquant | Impossible d'enregistrer : l'espace est plein. | — | Exporter mes builds |
| FA-STO-02 | attention | Ce navigateur bloque l'enregistrement local. | — | — |
| FA-STO-03 | attention | Ce fichier n'est pas un build Forge Armory valide. | — | — |
| FA-STO-04 | info | Vos builds vivent dans ce navigateur : pensez à les exporter. | — | — |
| FA-APP-00 | attention | Quelque chose s'est mal passé. | Rien n'a été modifié en jeu. | Copier le détail pour le signaler |

- `export function interpreterErreur(e: unknown, contexte: ContexteErreur): { code: CodeDefaut; detail: string; valeurs?: Record<string, string> }` avec `ContexteErreur = "connexion" | "inventaire" | "transfert" | "equiper" | "appliquer" | "manifest" | "stockage" | "autre"`. Règles, **dans cet ordre** (sur `String(e)` + `e.message`) : `SessionExpiree` → CNX-01 ; `TypeError` de `fetch` ou `navigator.onLine === false` → RES-01 ; `/SystemDisabled|UnderMaintenance/` → RES-02 ; `/Throttle/` → RES-03 ; `/DestinyServiceFailure|DestinyUnexpectedError|DestinyThrottledByGameServer|ServiceUnavailable/` → RES-04 ; `/NoRoomInDestination/` → INV-02 ; `/DestinyItemNotFound/` → INV-01 ; `/DestinyItemUniqueEquipRestricted/` → INV-05 ; `/QuotaExceeded/` → STO-01 (MAN-04 si contexte `manifest`) ; contexte `manifest` et `/vide|invalide|not a database/i` → MAN-03 ; contexte `equiper` ou `appliquer` et `/Bungie a refusé|\[\d+\//` → JEU-03 (raison = `Message` de Bungie) ; sinon → APP-00. **FA-JEU-02** reste provisoire : aucune règle n'y mène tant que le statut réel n'est pas connu (décision du 11/12).
- `detail` = le texte brut de l'erreur, jamais affiché en clair hors du repli.

**B7.2 Nouveau `src/components/MessageDefaut.tsx`** : `({ code, detail, valeurs, actions }: { …; actions?: Partial<Record<string, () => void>> })`. Rendu, dans un `div className="fa-encart"` compact (`padding: "0.875rem 1rem 1rem"`, `role="alert"` pour bloquant/attention, `role="status"` pour info) :
1. `PastilleEtat` (`erreur` pour bloquant, `perime` pour attention, `en-cours` pour info) avec le mot « Bloquant », « Attention » ou « Info » ;
2. le message (avec `{…}` remplacés par `valeurs`) ;
3. « ce qui n'a pas bougé » en `var(--fa-texte-2)` ;
4. le bouton d'action (`BoutonEquerre`) si l'appelant fournit la fonction correspondante ;
5. `<details>` « Détail technique » : `{code}`, le `detail` dans un `<pre>` et `BoutonEquerre` « Copier pour le signaler » (`navigator.clipboard.writeText(`${code}\n${detail}`)`).

**B7.3 Branchements** (le texte libre actuel est remplacé par `<MessageDefaut … />`) : erreurs d'inventaire (affichées par la barre « Prêt » et les vues qui montraient `erreur`), transferts (`lib/bungie/deplacer.ts` : la fonction de traduction est remplacée par `interpreterErreur(e, "transfert")` ; ses messages actuels disparaissent), équipement (`ResumeBuild`, `PanneauLoadouts`), « Appliquer en jeu » (`AppliquerEnJeu`), données du jeu (B4, détail de la barre), connexion (`AuthCallbackPage`), import de load-outs ou de souhaits (STO-03). Le message de session expirée d'A4 (« Votre session Bungie a expiré : reconnectez-vous, puis réessayez. ») devient FA-CNX-01.

**B7.4 Tests** : `tests/logique/codes-defaut.test.ts` — chaque code a un message, aucun « tu » (même règle que `vouvoiement.test.ts`), et un tableau de cas `interpreterErreur` → code attendu (au moins un cas par règle). `tests/ui/transfert.py` : les textes de message changent (liste dans la PR, raison « catalogue FA-, planche 10 ») ; les contrôles de comportement (rien n'a bougé, Coffre plein…) restent.

### B8 — Panneau Résultat à deux vues

**B8.1 Nouveau `src/components/PanneauResultat.tsx`**, dans la vue Build Analyzer seulement. La vue devient une grille : `display: grid; grid-template-columns: minmax(0, 1fr) 20rem; gap: 1.5rem` à partir de 1 100 px ; le panneau est dans la seconde colonne, `position: sticky; top: 1rem; align-self: start`, dans un `div className="fa-encart"`.

**Haut du panneau (ne change jamais avec la bascule)** : le score global (`resultat.scoreGlobal`, `font-size: 2.5rem`, « /100 ») ; si une simulation est active, l'écart `+{n} simulé` (ou `−{n}`) en `#e8c547` (score simulé − score réel, valeurs déjà calculées par la page) ; la ligne « Build rempli à {taux} % · {remplis}/{total} » (A7, même source) ; la pastille de simulation d'A6 (déplacée ici depuis sous le score, même composant, mêmes attributs `data-…`).

**Bascule** : `role="tablist"` `aria-label="Vue du résultat"` avec deux `BoutonEquerre` `role="tab"` « Score » et « Effets du build » (`aria-selected`). Vue choisie gardée dans **`forge-armory.panneau-resultat.v1`** (localStorage, `"score" | "effets"`, défaut `"score"`).
- **Score** : la liste des 5 piliers (nom + note, depuis `resultat`), puis la ligne « Contexte : {nom du réglage} ». Un clic sur un pilier fait défiler jusqu'à son bloc (`PilierCarte`) et l'ouvre ; un clic sur « Contexte » fait de même pour `BlocContexte`.
- **Effets du build** : le contenu du pilier 4, et lui seul (décision du 11/12), **rendu par le même code qu'aujourd'hui** (composant existant du détail du pilier 4) : aucun calcul nouveau (Article I).

**B8.2 Écran étroit (< 1 100 px)** : le panneau devient une barre fixée en bas (`position: fixed; left: 0; right: 0; bottom: 0; z-index: 800`, fond `var(--fa-plaque)`, filet du haut) avec le score, le remplissage et `BoutonEquerre` « Détail » (`aria-expanded`) qui déplie le reste du panneau vers le haut (hauteur max `60vh`, défilement interne). La page garde un `padding-bottom` égal à la hauteur de la barre.

**B8.3 Ce qui déménage dans le panneau, sans changer** : tout le bloc « Score global » actuel de `DashboardPage` (titre dessiné `TitreCategorie categorie="score-global"`, score, badges « 🔨 Score calculé avec … » et `data-score-simule`, « Score réel → simulé », pastille A6 `data-pastille-simulation` / `data-annuler-retour-reel`, ligne « Build rempli » et `data-emplacements-vides` d'A7, note « Ce score évalue la cohérence théorique… ») passe en haut du panneau, **mêmes composants, mêmes textes, mêmes attributs `data-…`** ; il disparaît de son ancienne place. `BlocContexte` et les `PilierCarte` restent en bas de page : ils sont le détail ouvert depuis le panneau.

**B8.4 Tests** : le score affiché dans le panneau est identique à `resultat.scoreGlobal` pour 3 builds (contrôle d'interface) ; la bascule est retenue après rechargement ; à 1 000 px, la barre du bas est visible et le panneau de droite ne l'est pas. `tests/ui/lien-score-affichage.py` et `resumebuild.py` adaptés si le score a changé de place (liste dans la PR).

### B9 — Repli sous 1 100 px ; onglet du tiroir

- Aucune barre de défilement horizontale à 1 000 px et à 800 px de large sur les écrans de contrôle (§6) : `document.documentElement.scrollWidth <= window.innerWidth`.
- Règles (dans `index.css`, section commentée « Lot B · B9 ») : `.app-shell { max-width: 100%; box-sizing: border-box; }` ; les rangées de boutons et de filtres passent en `flex-wrap: wrap` ; les tableaux larges sont dans une boîte `overflow-x: auto` ; le sélecteur de vues passe sur deux lignes (`flex-wrap: wrap`, mêmes hauteurs de boutons).
- **Onglet vertical du tiroir Load-outs** (`BoutonTiroir`) : la page réserve une marge droite de `3rem` (`padding-right` de `.app-shell`) à toutes les largeurs, pour que l'onglet ne recouvre plus jamais le contenu. Tiroir ouvert : fond assombri `rgba(13, 15, 20, 0.6)` derrière lui, un clic sur ce fond le ferme (Échap le ferme déjà, A8).
- Tests : contrôle d'interface de la règle `scrollWidth` à 1 000 et 800 px sur Build Analyzer, Forge › Armes et Load-outs.

### B10 — Legendarium : garder la recherche pendant la lecture

Dans `Bibliotheque.tsx` :
- `ouvrirResultat` **ne vide plus** `motCle` (on retire `setMotCle("")` de cette fonction ; `ouvrirPage` et `ouvrirLivre` le vident toujours).
- Quand une page est ouverte depuis un résultat, une barre au-dessus de la zone de lecture : « Résultat {i} / {N} pour « {motCle} » », `BoutonEquerre` « Précédent » et « Suivant » (résultat précédent / suivant de la même liste ; désactivés aux bouts avec `raisonDesactive` « Premier résultat » / « Dernier résultat »), et `BoutonEquerre` « Retour aux résultats » (réaffiche la liste) et « Effacer la recherche » (vide `motCle`).
- **Mot surligné** dans la page lue : chaque occurrence des termes positifs de la recherche (mêmes règles de normalisation que la recherche : casse et accents selon la case « Aa ») est entourée de `<mark className="fa-surlignage">`. Termes exclus (`-mot`) : jamais surlignés. Phrase entre guillemets : surlignée en entier.
- Tests : `legendarium-page.test.tsx` gagne des contrôles (barre « Résultat i / N », `<mark>` présent sur le mot cherché, absent sur un terme exclu) ; aucun contrôle existant n'est modifié.

### B11 — La charte partout (plusieurs PR, en dernier)

**Règle de remplacement** d'un `<button>` natif (environ 200 dans `src/`) :
1. son action a un visuel dessiné → `BoutonAction` / `BoutonVue` ;
2. son contenu visible est du **texte** (éventuellement précédé d'un symbole) → `BoutonEquerre` (variante `enjeu` s'il écrit dans le jeu), mêmes `onClick`, `disabled`, `title`, `aria-*`, `data-*` ;
3. **inchangés** dans B11 : boutons dont le contenu est une image ou une icône seule (perks, vignettes, icônes de la palette), puces de choix avec `aria-pressed` (filtres, perks simulés de la Forge), boutons −/+ des statistiques, liens dans une phrase (Clarity), titres des blocs repliables, onglets dessinés, composants de diagnostic.

**Deux gris de texte** : `#b7b3a8` et `#7d7a70` → `var(--fa-texte-2)` (`#9a968a`) dans les couleurs de texte ; `#e8e6df` reste `var(--fa-texte)`. Pas dans les bordures ni les fonds. Exception : le texte d'un bouton désactivé (`.fa-eq:disabled`, `#7d7a70`).

**Découpage** (une PR par zone, dans cet ordre) : `draft-ergo-b11-charte-analyseur` (Build Analyzer et ses blocs), `-forge` (Forge, Collection, Souhaits, Optimisation), `-loadouts` (onglet, tiroir, fenêtres), `-legendarium-compte`, `-reste` (pied de page, Crédits, Changelog, messages). Chaque PR : captures avant/après de sa zone à 1 150 px et 380 px, liste des boutons laissés natifs avec leur numéro de règle (3).

**Tests** : les assertions qui figent une couleur ou un style de bouton changé ici sont adaptées, chacune listée dans la PR ; nouveau contrôle dans `charte.test.tsx` : plus aucune occurrence de `#b7b3a8` dans `src/` à la fin de la dernière PR B11.

### B12 — Parcours d'interface, préversion

- Les 5 parcours (`tests/ui/parcours-*.py`) passent sur la version finale : connexion par la barre « Prêt » ; arme retrouvée ; perks simulés, pastille dans le panneau Résultat ; enregistrement (confirmation « Doctrine incomplète » si besoin) ; équiper avec la fenêtre `fa-encart--enjeu` et **0 écriture** avant confirmation.
- `tests/ui/PORTE-RELEASE.txt` gagne les nouveaux scripts verts (`confirmation`, `barre-pret`, …).
- **Préversion** : au début de la recette, PR `draft-ergo-preversion-b` qui remet dans `netlify.toml` le bloc `[context.draft-ergonomie]` (copie du bloc de la PR #85, version « 0.10.0-provisoire ») et passe `package.json` à `0.10.0-provisoire`. Côté Netlify, rien à refaire (branche et valeurs gardées par Ory) ; tout réglage Netlify reste soumis à l'accord d'Ory. Le bloc est retiré avant la PR finale.

---

## 4. Périmètre

### 4.1 Dans le périmètre

- **Nouveaux** : `src/styles/charte.css`, `src/components/charte/BoutonEquerre.tsx`, `PastilleEtat.tsx`, `Confirmation.tsx`, `src/components/BarrePret.tsx`, `PageCompte.tsx`, `PanneauResultat.tsx`, `MessageDefaut.tsx`, `src/lib/inventairePartage.tsx`, `src/lib/adresses.ts`, `src/lib/codesDefaut.ts`.
- **Modifiés** : `src/main.tsx` (B0), `src/App.tsx` (B0, B6), `src/pages/DashboardPage.tsx` (B1–B8), `src/pages/AuthCallbackPage.tsx` (B6, B7), `src/components/Modale.tsx` (B0), `ResumeBuild.tsx`, `PanneauLoadouts.tsx`, `FenetreDetailsPiece.tsx`, `BoutonTransfert.tsx`, `BlocContexte.tsx`, `EnregistrerBuild.tsx`, `ZoneEnregistrement.tsx`, `PageOptimiseur.tsx` (B1, B3, B7), `BoutonAction.tsx` (B1 : type `IdBoutonAction`), `RechercheManifest.tsx` (B2), `SelecteurInventaire.tsx`, `InventaireArmes.tsx`, `InventaireArmures.tsx`, `Souhaits.tsx`, `AppliquerEnJeu.tsx` (B3, B7), `SelecteurVues.tsx` (B5, B9), `BlocRepliable.tsx` (B5 : identifiant `connexion-compte`), `Bibliotheque.tsx` (B10), `src/lib/manifest/download.ts`, `src/lib/manifest/search.ts` (B2), `src/lib/bungie/deplacer.ts` (B7), `src/data/forge/forgeAssetsComplement.ts` (B5, B1 : visuels livrés), `src/index.css` (B9) ; en B11, les composants et pages listés par zone.
- **Tests** : nouveaux `charte.test.tsx`, `index-par-tranches.test.ts`, `inventaire-partage.test.ts`, `adresses.test.ts`, `codes-defaut.test.ts`, `tests/ui/confirmation.py`, `barre-pret.py` (+ entrées) ; adaptés : ceux cités dans chaque sous-lot ; `tests/ui/faux/bungie.ts` (compteur de lectures d'inventaire) ; `PORTE-RELEASE.txt`.
- `netlify.toml` (B12, temporaire), `package.json` (version), `DEVLOG.md`, `documentation/specs/INDEX.md`, `TODO.md`, `public/assets/` (visuels livrés par Ory).

### 4.2 Hors périmètre (Article V)

- **Moteur de score** et tout `src/lib/scoring/` : un même build garde **exactement** le même score (Article I). Les exports (JSON, texte, image, HTML, PDF) gardent le même contenu.
- Les clés de stockage existantes (Article X) ; la CSP et la liste blanche réseau ; `electron/`.
- **Lot C** : recherche unique (et la syntaxe commune +, -, guillemets), optimiseur fusionné, Clarity dans l'infobulle du perk, présentation au lancement, menu d'aide, extraits de texte dans les résultats du Legendarium, remplacement des infobulles porteuses d'information, puces de choix et boutons −/+ à la charte.
- Aucune écriture nouvelle chez Bungie (Article II).

## 5. Règles et contraintes

### 5.1 Visuels d'Ory (archive `forge-armory-app-assets-v26`, intégrée le 15/12/2026, PR #89)

| Identifiant (catalogue généré v25) | Fichier | Famille, cadre | État |
|---|---|---|---|
| `selecteur.compte.repos` / `.selectionne` | `assets/selecteur/bouton-compte.svg` / `bouton-compte-selectionne.svg` | sélecteur, 4316 × 1024 | livré |
| `selecteur.connexion-large.repos` / `.selectionne` | `assets/selecteur/bouton-connexion-large.svg` / `-selectionne.svg` | sélecteur large, 4897 × 1024 | livré |
| `blocs-repliables.connexion-compte.replie` / `.deplie` | `assets/blocs-repliables/titre-connexion-compte-replie.svg` / `-deplie.svg` | blocs repliables, 7805 × 1024 | livré |
| `actions.equiper-en-jeu` | `assets/actions/bouton-equiper-en-jeu.svg` | actions (un seul état) | livré en doré (losange doré plein, coche cyan) |
| `actions.transferer`, `icones.transferer`, `icones.compte`, `icones.equiper-en-jeu` | `assets/actions/…`, `assets/icones/…` | actions, icônes | livrés, non utilisés par ce lot (la carte de load-out garde l'icône dorée `icones.appliquer-en-jeu`, B1.2) |

- **Archive intégrée** dans `draft-ergonomie` (PR #89, 15/12/2026) : tous les visuels ci-dessus sont dans `public/assets/` et au catalogue généré `src/data/forge/forgeAssets.ts`. B1 et B5 les branchent directement ; les replis `BoutonEquerre` ne servent plus que si un fichier venait à manquer.
- **Compte › Connexion** utilise le titre **repliable** livré : la rubrique est un `BlocRepliable` d'identifiant `"connexion-compte"` (`BlocId` gagne cette valeur ; `LIBELLES_BLOCS` : « Connexion »), comme l'ancien bloc Connexion. Cela remplace le titre fixe `titres.connexion-compte` prévu en B5.2.
- « Transférer » garde sa confirmation dans la page (B1.2) ; son visuel livré n'est pas utilisé dans ce lot.

### 5.2 Constitution

- **Article I** : aucun calcul de score modifié ; le panneau Résultat affiche les valeurs existantes.
- **Article II** : aucune écriture nouvelle ; les lectures automatiques (données du jeu, inventaire) sont **une seule tentative**, jamais en boucle ; toute écriture passe par une confirmation.
- **Article VI** : déplacements validés par cette spec — barre « Prêt » à la place du bloc Connexion ; Carrière et Accomplissements dans l'espace Compte ; interrupteur de diagnostic dans Compte › Connexion ; panneau Résultat à droite (le grand score du bas retiré) ; actions en jeu en fin de rangée ; noms sous les icônes des cartes de load-out (option A, à l'essai ; option B gardée de côté).
- **Article VIII** : aucune dépendance nouvelle.
- **Article X** : trois clés **nouvelles** — `forge-armory.brouillon-mon-build.v1` (localStorage), `forge-armory.panneau-resultat.v1` (localStorage), `forge-armory.retour-connexion.v1` (sessionStorage). Aucune clé renommée.
- Aucun `window.confirm`, `alert`, `prompt` dans `src/` à la fin de B1.

## 6. Critères d'acceptation (base du A-TESTER 0.10.0)

**Écrans de contrôle** : Build Analyzer connecté avec un build complet ; Forge › Armes ; fenêtre Détails d'une arme ; Load-outs (onglet et tiroir) ; Compte (3 rubriques) ; Legendarium (une page ouverte depuis une recherche). Largeurs 1 150, 1 000 et 380 px.

B0 — 1. ☐ Les fenêtres (Modifier, Exporter, Choix du personnage, Appliquer en jeu) ont l'encart à équerres aux quatre coins, un titre en capitales souligné et le bouton « Fermer » dessiné.
B1 — 2. ☐ Plus aucune boîte Windows : équiper, supprimer un load-out, supprimer un réglage, réinitialiser Mon Build, « Doctrine incomplète » passent par la fenêtre de l'appli ; Échap et « Annuler » annulent.
3. ☐ Toute action en jeu est dorée, après un séparateur : Mon Build (chaque pièce et le build), carte de load-out, fenêtre Détails ; la fenêtre de confirmation est dorée et dit « Ceci modifie votre personnage dans Destiny 2. ».
4. ☐ Cartes de load-out : chaque icône a son nom dessous ; « Équiper en jeu » est en dernier.
B2 — 5. ☐ Première connexion sans données du jeu : le chargement part seul, le détail de la barre s'ouvre avec l'explication et « Annuler le chargement ».
6. ☐ Étapes en français simple, aucun nom de table Bungie ; la page reste utilisable pendant la préparation.
B3 — 7. ☐ L'inventaire est lu une fois : Build Analyzer, Forge Armes et Armures, Optimisation et Souhaits l'affichent sans le relire.
8. ☐ Après « Équiper », « Appliquer en jeu » ou « Transférer » réussis, l'inventaire est relu une fois, tout seul (« Inventaire chargé à … » change).
B4 — 9. ☐ La barre « Prêt » est sur tous les onglets ; « Tester la connexion » et l'ancien bloc Connexion ont disparu ; « Actualiser » relit compte et inventaire.
10. ☐ Avec des simulations actives, la barre affiche « N simulation(s) active(s) » et « Voir ».
B5 — 11. ☐ Le 5ᵉ bouton « Compte » ouvre l'espace Compte : Carrière, Accomplissements, Connexion (Déconnexion ; sur le site, Télécharger l'application ; pour votre compte, Outils de diagnostic).
B6 — 12. ☐ Chaque vue a son adresse ; recharger la page garde la vue ; « Précédent » du navigateur revient à la vue d'avant.
13. ☐ Mon Build est retrouvé après un rechargement ou une reconnexion ; « Réinitialiser » l'efface.
B7 — 14. ☐ Les erreurs prévisibles (session expirée, Coffre plein, maintenance, objet introuvable…) affichent un message en français avec sa gravité, ce qui n'a pas bougé, l'action utile et « Détail technique » repliable avec son code FA-.
B8 — 15. ☐ Le panneau Résultat reste visible à droite pendant qu'on modifie Mon Build ; « Score » / « Effets du build » ; la vue choisie est retenue.
16. ☐ Un clic sur un pilier du panneau mène à son bloc détaillé.
17. ☐ Sous 1 100 px, le panneau devient une barre en bas qui s'ouvre vers le haut.
B9 — 18. ☐ À 1 000 et 800 px : pas de barre de défilement horizontale ; l'onglet du tiroir ne recouvre rien.
B10 — 19. ☐ Legendarium : ouvrir un résultat garde la recherche (« Résultat i / N », Précédent / Suivant) et surligne le mot.
B11 — 20. ☐ Plus aucun bouton gris du navigateur sur les écrans de contrôle (hors exceptions de la règle 3) ; deux couleurs de texte seulement.
21. ☐ Les exports (JSON, texte, image, HTML, PDF des Souhaits) de 3 builds sont identiques avant/après.
Global — 22. ☐ Le score de 5 builds de référence (dont « Test Ergo 1 ») est identique au point près entre 0.9.0 et 0.10.0.
23. ☐ `.exe` : mêmes contrôles 2, 5, 9, 11, 12, 15 dans le logiciel installé.

## 7. Vérifications requises (à chaque PR, puis à la livraison)

- [ ] `npx tsc -b` : 0 erreur
- [ ] `npm run test:logique` : N/N suites, M/M contrôles (suites ajoutées ou modifiées précisées)
- [ ] `npm run build` : OK
- [ ] CI GitHub verte (logique, porte `PORTE-RELEASE.txt`, 5 parcours)
- [ ] `node tests/lancer-interface.mjs` : tous les scripts passent (sortie collée dans la PR)
- [ ] Diff vs `draft-ergonomie` limité au sous-lot ; liste des fichiers dans la PR
- [ ] Captures avant/après des écrans touchés (1 150 et 380 px ; 1 000 px pour B8 et B9)
- [ ] Validation d'Ory : X/23 (DEVLOG)
- [ ] DEVLOG, INDEX, TODO ; version `0.10.0` dans la PR finale

## 8. Risques et points d'attention

- **B3 (inventaire partagé)** touche cinq vues : garder le chemin « sans fournisseur » intact protège les tests existants ; une régression se verrait sur le compteur d'appels.
- **B6 (adresses)** : la route `/auth/callback` doit rester prioritaire ; vérifier le `.exe` (routeur à dièse) et le retour de connexion sur le site.
- **B8 (panneau)** change la mise en page du Build Analyzer : captures à 1 150, 1 000 et 380 px ; le score doit rester identique au point près.
- **B11** est large et mécanique : une PR par zone, annulable seule.
- **Visuels** : sans les fichiers d'Ory, B1 et B5 se livrent avec leur repli (`BoutonEquerre`) ; les visuels s'ajoutent ensuite par une petite PR.
- **Auto-chargement des données du jeu** (~200 Mo) : une seule tentative par session, « Annuler » toujours visible pendant le téléchargement.
