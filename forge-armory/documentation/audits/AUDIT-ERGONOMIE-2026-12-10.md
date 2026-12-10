# Audit d'ergonomie — 2026-12-10

**Branche :** `draft-audit-ergonomie`
**Version analysée :** v0.8.0 (site en ligne : https://forge-armory.orynick.fr)
**Livrable :** analyse et visualisations uniquement — **aucun code modifié**.

---

## 1. Méthode

Évaluation heuristique (inspection experte, sans utilisateurs) appliquée à deux
sources :

- le **dépôt** (`forge-armory/src`, `forge-armory/documentation`) : structure des
  pages, composants, CSS, libellés, flux de navigation ;
- le **site en ligne** (état initial, non connecté) : rendu réel de la page
  d'accueil.

Deux référentiels d'ergonomie ont été utilisés comme grille de lecture :

1. **Les 10 heuristiques de Nielsen** (Nielsen Norman Group, référence
   inchangée depuis 1994, mise à jour 2020) avec l'échelle de sévérité 0–4 :
   0 = pas un problème, 1 = cosmétique, 2 = mineur, 3 = majeur, 4 = catastrophe.
2. **WCAG 2.2** (critères de contraste 1.4.3 = 4,5:1 pour le texte normal,
   2.4.1 contournement de blocs, 2.4.7 focus visible, 1.4.4 redimensionnement du
   texte jusqu'à 200 %), en complément des heuristiques pour la partie
   accessibilité.

Chaque constat est localisé (fichier:ligne) et noté en sévérité.

---

## 2. Ce qui est déjà bien (à préserver)

| Domaine | Preuve dans le code | Heuristique / critère |
|---|---|---|
| Contraste des textes | `#e8e6df` sur fond = **15,35:1**, secondaire `#b7b3a8` = **8,47:1**, tertiaire `#9a968a` = **6,00:1**, avertissement `#e0c080` = **10,16:1** (calculs WCAG sur la palette réelle, `src/index.css`) | WCAG 1.4.3 — tous > 4,5:1 ✅ |
| Focus clavier | `:focus-visible` avec contour visible sur boutons d'action et boutons image (`src/index.css:245,281,321`) | WCAG 2.4.7, heuristique 3 ✅ |
| Modale | `role="dialog"`, `aria-modal="true"`, fermeture par Échap (`src/components/Modale.tsx:25,46`) | Heuristique 3 (contrôle utilisateur) ✅ |
| Boutons en image | texte en tracés SVG mais `aria-label` + `title` systématiques (`src/components/SelecteurVues.tsx`) | Accessibilité ✅ |
| Prévention des erreurs | écran de confirmation avant « Appliquer en jeu » (écriture réelle sur le compte Bungie) ; avertissement « en orbite uniquement » ; avertissement cache navigateur avec case à cocher (`AvertissementCacheWeb.tsx`) | Heuristique 5 ✅ |
| Explications du score | infobulle « cohérence théorique, pas un verdict » affichée sous le score global | Heuristique 2 (monde réel) ✅ |
| Souplesse des titres | `flex-wrap` sur les titres de cartes pour éviter l'écrasement en fenêtre étroite (`src/index.css:34`) | Heuristique 8 ✅ |

---

## 3. Constats par heuristique (avec sévérité)

### H1 — Visibilité du statut du système — sévérité 3

Le parcours de démarrage est une **chaîne de dépendances cachée** : connexion
Bungie → « Tester la connexion » → charger le Manifest (~200 Mo) → inventaire
disponible. Chaque étape n'est débloquée que par la précédente, et rien
n'indique globalement « où j'en suis » dans ce parcours. Les pastilles
« ◯ non chargé / non connecté » existent, mais restent dispersées dans des
cartes. Un nouvel utilisateur peut cliquer dans le vide sans comprendre
pourquoi.

*Localisation : `src/pages/DashboardPage.tsx` (blocs Connexion / Recherche /
Inventaire empilés), rendu confirmé sur le site en ligne.*

### H2 — Correspondance avec le monde réel — sévérité 2

À l'état initial, l'interface affiche des **chaînes de développement visibles**
: « (objet placeholder) », « (non possédé) », « Santé 0 · Mêlée 0 · … » sur les
cinq pièces d'armure et les trois armes. C'est du vocabulaire de test exposé
à l'utilisateur, et cinq cartes de piliers affichent toutes **« 0/100 »** en
même temps — du bruit visuel qui masque le « vrai » signal.

*Localisation : rendu du site en ligne (vue non connectée) ; placeholders dans
les composants de slots d'équipement.*

### H3 — Contrôle et liberté de l'utilisateur — sévérité 2

La page d'analyse est une **page unique très longue** (954 lignes pour
`DashboardPage.tsx`, blocs empilés : Connexion, Recherche, Inventaire, Mon
Build, 5 piliers, contexte…) sans sommaire ni ancres de navigation. Pour
atteindre le score depuis le haut de la page, il faut faire défiler tout le
contenu ; au clavier, idem sans lien d'évitement.

### H4 — Cohérence et standards — sévérité 2

**Petites tailles de texte** relevées dans le CSS : `10px` pour les résumés
repliables (`src/index.css:180`), `0.72rem` (~11,5 px) pour le compteur des
onglets de tiroir (`Selecteur vues`, `BoutonTiroir`), `0.78rem` pour la case à
cocher de l'avertissement cache (`src/index.css:272`). Sous les 12 px
recommandés en pratique, et pénalisantes avant même d'atteindre le zoom 200 %
de WCAG 1.4.4.

### H5 — Prévention des erreurs — sévérité 2

Les messages d'erreur Bungie remontent les `ErrorCode`/`ErrorStatus` bruts
(ex. 1623, 1632) — excellent pour le diagnostic, mais peu parlants pour un
utilisateur non technicien qui cherche à savoir **quoi faire** (se mettre en
orbite, attendre, réessayer).

### H6 — Reconnaissance plutôt que mémorisation — sévérité 1

Les boutons principaux de navigation sont des images SVG dont le **texte est
des tracés** : correct pour la charte graphique et le zoom (les SVG suivent),
mais le libellé n'est pas sélectionnable/copiable et dépend entièrement du
`aria-label` pour les lecteurs d'écran. À noter, pas à changer tant que la
charte l'impose.

### H10 — Aide et documentation — sévérité 1

L'aide existe (NOTICE.md, infobulles) mais n'est pas **contextuelle** dans
la page : rien ne pointe vers la section « Comprendre le score » depuis les
cartes 0/100, ni vers le guide de démarrage depuis l'état vide.

### Accessibilité (WCAG) — sévérité 2

- **Pas de lien d'évitement** (« aller au contenu ») : la navigation clavier
  traverse tout l'en-tête à chaque page (WCAG 2.4.1).
- **Modale** : Échap et `aria-modal` sont en place, mais aucun piège à focus
  ni retour du focus sur l'élément d'origine à la fermeture n'est visible dans
  `src/components/Modale.tsx` (WCAG 2.4.3).

### Responsive — sévérité 3 (chantier déjà ouvert)

Conteneur fixe `max-width: 1032px` (`src/index.css:15`), media queries
seulement à 810 px et 1100 px : pas d'adaptation mobile de l'affichage. C'est
un chantier identifié et planifié (`documentation/specs/SPEC-MOBILE-PHASE-0-2026-11-05.md`,
branche `draft-pwa`) — listé ici pour la complétude, pas comme un nouveau
travail.

---

## 4. Visualisations proposées

### 4.1 Grille d'évaluation (résumé visuel)

| Heuristique Nielsen | Constat | Sévérité (0–4) | Priorité |
|---|---|---|---|
| Visibilité du statut | Parcours de démarrage en chaîne cachée | **3** | P0 |
| Correspondance monde réel | Placeholders et « 0/100 » exposés à l'état vide | **2** | P0 |
| Contrôle / liberté | Page longue sans sommaire ni lien d'évitement | **3→2** | P0 |
| Cohérence | Textes < 12 px (10 px, 0.72 rem, 0.78 rem) | **2** | P1 |
| Prévention erreurs | ErrorCode bruts peu actionnables | **2** | P1 |
| Reconnaissance | Textes en tracés dans les boutons image | **1** | P2 |
| Aide | Aide non contextuelle dans la page | **1** | P2 |
| WCAG 2.4.1 / 2.4.3 | Pas de skip link ; focus non retenu/retourné dans la modale | **2** | P1 |
| Responsive | Pas d'adaptation mobile | **3** | chantier `draft-pwa` existant |

### 4.2 Parcours annoté (happy path actuel)

```
[Arrivée] ──▶ [Connexion Bungie] ──▶ [Tester la connexion] ──▶ [Charger Manifest ~200 Mo]
                                                                    │
                                                                    ▼
[Inventaire + Coffre] ◀──────────────────────────────────── [Recherche Manifest]
        │
        ▼
[Mon Build : classe → doctrine → armes/armures] ──▶ [Score 5 piliers + contexte]
        │                                                        │
        ▼                                                        ▼
[Load-outs / Enregistrer / Partager] ◀──────────── [Forge (simulation)]
```

Points de friction repérés : les trois premières flèches sont **obligatoires et
en série** avant toute valeur ; aucune vue d'ensemble ne les présente comme
un parcours guidé.

### 4.3 Maquette textuelle de l'état vide (proposition, sans code)

Remplacer les placeholders par un **état vide explicatif** en 3 étapes :

```
┌──────────────────────────────────────────────┐
│  Votre build                                     │
│  1. Connectez-vous à Bungie.net   [Se connecter]│
│  2. Chargez la base d'objets      [Charger]     │
│  3. Choisissez une classe         […]           │
│  ── puis remplissez armes et armures ──         │
└──────────────────────────────────────────────┘
```

Et une seule carte de score (le global), les 5 piliers restant en détail
repliable — au lieu de cinq « 0/100 » simultanés.

### 4.4 Matrice de priorisation (impact utilisateur × effort)

```
Impact élevé  │  P0 : parcours guidé + état vide   │  P1 : skip link, focus modale,
              │  explicite (H1, H2, H3)             │  textes ≥ 12 px (H4, WCAG)
──────────────┼─────────────────────────────────────┼─────────────────────────────
Impact moyen  │  P2 : messages d'erreur vulgarisés  │  P2 : aide contextuelle
              │  (H5)                               │  (H10)
              └─────────────────────────────────────┴─────────────────────────────
                Effort faible                        Effort moyen
```

---

## 5. Recommandations (ordre proposé, toujours sans code pour l'instant)

1. **P0 — Parcours guidé de démarrage** : transformer les 3 étapes
   obligatoires (connexion → test → Manifest) en un indicateur de progression
   visible, avec état « prêt » explicite.
2. **P0 — État vide explicite** : remplacer placeholders et « 0/100 » répétés
   par un résumé d'étapes à faire + une seule carte de score globale.
3. **P0 — Navigation dans la page longue** : sommaire/ancres vers les blocs
   (Connexion, Inventaire, Mon Build, Score) + lien d'évitement clavier.
4. **P1 — Tailles de texte** : remonter les textes < 12 px à 12 px minimum.
5. **P1 — Modale** : piège à focus + retour du focus à la fermeture.
6. **P1 — Messages d'erreur** : couche « que faire ? » lisible au-dessus du
   code d'erreur Bungie.
7. **P2 — Aide contextuelle** : liens depuis les cartes de score vers la
   section « Comprendre le score » de NOTICE.md.
8. **Chantier existant** : poursuivre `draft-pwa` pour le responsive.

Aucun de ces points ne touche au code dans ce chantier : la suite logique est
une **maquette visuelle** (Figma ou captures annotées) soumise à validation
avant toute spec de codage.

---

## 6. Références

- Nielsen Norman Group — [10 Usability Heuristics for User Interface Design](https://www.nngroup.com/articles/ten-usability-heuristics/) (heuristiques + échelle de sévérité 0–4).
- W3C — [WCAG 2.2](https://www.w3.org/TR/WCAG22/) : critères 1.4.3 (contraste 4,5:1), 1.4.4 (zoom 200 %), 2.4.1 (contournement), 2.4.3 (focus), 2.4.7 (focus visible).
- Dépôt — `documentation/specs/SPEC-MOBILE-PHASE-0-2026-11-05.md` (chantier mobile existant), `documentation/identite-visuelle/CHARTE-GRAPHIQUE.md`, `NOTICE.md` (section « Comprendre le score »).
