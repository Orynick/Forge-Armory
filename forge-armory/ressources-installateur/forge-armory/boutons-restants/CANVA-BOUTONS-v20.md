# Étude boutons manquants — inventaire complet + canva v20 (post pack v19)

> **État des lieux (30/11/2026)** : le pack `forge-armory-app-assets-v19` est livré, intégré à
> `public/assets/` + catalogue `src/data/forge/forgeAssets.ts`, et les **6 boutons du canva v19 sont
> branchés** (branche `draft-boutons-manquants`, PR #51, mergée sur `main`) :
> `actions.connexion-bungie`, `actions.enregistrer-le-build`, `actions.lancer-optimisation`,
> `actions.calculer-combinaisons`, `selecteur.tiroir-loadouts`, `selecteur.tiroir-solo`.
> Ce document fait l'inventaire complet de tous les boutons de l'appli (web + installable, même build)
> et liste ceux qu'il **reste** à fabriquer. **Hors périmètre : perks et mods d'armes/armures.**
>
> **Décisions de l'étude bloc par bloc (à jour)** : (1) **scoring / cartes piliers 1–5 : aucun bouton à
> ajouter** — confirmé ; (2) **cartes Load-outs : icône seule**, pas de plaque — confirmé ;
> (3) **« Crédits » en pied de page : reste un lien texte discret** — confirmé.
>
> **✅ LIVRÉ + BRANCHÉ le 01/12/2026 (commit `d6a018e`, pack v20/v21 dans `app-assets/forge-armory-app-assets/`,
> intégré sur `main`)** : `actions.deconnexion` + `icones.deconnexion` (canva n°1 ci-dessous) ;
> `icones.charger` / `icones.voir` / `icones.supprimer` / `icones.exporter` **et** les plaques
> `actions.charger` / `actions.voir` / `actions.supprimer` / `actions.exporter` (canva n°16–19 : icônes seules
> branchées sur les cartes à 2,5 rem ; les plaques restent à brancher dans les panneaux Détails/Partager) ;
> pastilles d'état du bloc Connexion (`composants/BlocConnexion.css` → `src/components/BlocConnexion.css` +
> `PastilleConnexion.tsx`, losanges inline selon les couleurs du commentaire).

Conventions de lecture : ✅ = visuel charte déjà livré et branché · ⬜ = bouton encore en texte brut (HTML).
Les emplacements sont donnés `fichier:ligne` dans `forge-armory/src/`.

---

## 1. Inventaire complet par zone

### A. Onglets principaux (sélecteur de vues) — `components/SelecteurVues.tsx`

| Onglet | Id catalogue | État |
|---|---|---|
| Build Analyzer | `selecteur.build-analyzer.repos/.selectionne` | ✅ |
| Load-outs | `selecteur.loadouts.repos/.selectionne` | ✅ |
| Forge | `selecteur.forge.repos/.selectionne` (complément) | ✅ |
| Legendarium | `selecteur.legendarium.repos/.selectionne` | ✅ |

Taille : `--hauteur-logo-titre` = `clamp(2.6rem, …, 3.5rem)` (41,6–56 px), cadre 4316×1024. **RAS** (point 2 de l'étude).

### B. Boutons « compte » du bloc Connexion — `components/BoutonsVuesCompte.tsx`

| Bouton | Id | État |
|---|---|---|
| Carrière | `selecteur.carriere-large.repos/.selectionne` (cadre 4897×1024) | ✅ |
| Accomplissements | `selecteur.accomplissements.repos/.selectionne` (4897×1024) | ✅ |

Taille : `HAUTEUR_BOUTONS_VUES_COMPTE` = 3,0625 rem (≈49 px), uniquement quand connecté.

### C. Barre de la Forge (sous-onglets) — `components/PageForge.tsx` (BoutonSousMenu)

| Bouton | Id | État |
|---|---|---|
| Collection | `selecteur.collection.*` | ✅ |
| Inventaire | `selecteur.inventaire.*` (complément) | ✅ |
| Armes | `selecteur.armes.*` | ✅ |
| Armures | `selecteur.armures.*` | ✅ |
| Optimisation | `selecteur.optimisation.*` | ✅ |

Taille : `HAUTEUR_BOUTONS_BARRE` = 2,5 rem (40 px), toutes à la même hauteur.

### D. Tiroirs latéraux (onglets verticaux) — points 10 et 11 de l'étude

| Tiroir | Id | Bord | État |
|---|---|---|---|
| Load-outs | `selecteur.tiroir-loadouts` (`PanneauLoadouts.tsx:349`) | droit | ✅ v19 |
| Solo sans mourir | `selecteur.tiroir-solo` (`PanneauTriomphes.tsx:53`) | gauche | ✅ v19 |

Taille : hauteur fixe 160 px (`hauteurMinPx`), cadre transposé 1024×4316 ; compteur « (N) » resté en texte HTML à côté.

### E. Titres des blocs (pas des boutons, un seul élément image)

| Type | Titres | État |
|---|---|---|
| Fixes (`TitreCategorie`) | connexion, manifest, contexte-0, piliers 1–5, score-global | ✅ |
| Repliables (`TitreRepliable`, 2 états +/−) | inventaire, doctrine, mon-build, artefact, sauvegarde | ✅ |

### F. Profils de contexte du build — `components/PastilleContexte.tsx`

Neutre / PvE Roaming / PvE DPS / PVP : `profils.<valeur>.repos/.selectionne` ✅ — échelle 0,8 (rangée Mon Build) / 0,5 (bloc « 0. Contexte du build »), cadre 3781×1024.

### G. Boutons d'action charte déjà branchés (`BoutonAction`, hauteur 2,5 rem)

| Id | Emplacements | État |
|---|---|---|
| `actions.connexion-bungie` | `DashboardPage.tsx:519` (hors connexion) | ✅ v19 |
| `actions.enregistrer-le-build` | `BlocPartage.tsx:89` | ✅ v19 |
| `actions.lancer-optimisation` | `PageOptimiseur.tsx:315` | ✅ v19 |
| `actions.calculer-combinaisons` | `OptimiseurArmures.tsx:161` | ✅ v19 |
| `actions.actualisation-inventaire` | `SelecteurInventaire.tsx:834`, `InventaireArmes.tsx:116`, `InventaireArmures.tsx:147` (inventaire chargé) | ✅ |
| `actions.appliquer-en-jeu.repos` | `ResumeBuild.tsx:588`, `AppliquerEnJeu.tsx:133` (fenêtre Détails) ; **icône seule** `icones.appliquer-en-jeu` 24 px sur les cartes (`PanneauLoadouts.tsx:783` et cartes Forge) | ✅ |
| `actions.retour-build-analyzer` | `PageForge.tsx:72`, `PageOptimiseur.tsx:193`, `FenetreDetailsPiece.tsx:159` | ✅ |
| `actions.mettre-dans-mon-build` | `FenetreDetailsPiece.tsx:163` | ✅ |
| `actions.lire-le-lore` | `BoutonLireLore.tsx:23` | ✅ |
| `actions.forge-perks-arme` / `actions.forge-mods-armure` | `FenetreDetailsPiece.tsx:167/168` | ✅ (hors périmètre perks/mods mais déjà livrés) |
| `actions.modifier` | `PanneauLoadouts.tsx:814`, `SimulationModsArmure.tsx:140` | ✅ |
| `actions.fermer` | `FenetreDetailsPiece.tsx:127`, `CollectionArmes.tsx:147`, `CollectionArmures.tsx:140`, `PanneauLoadouts.tsx:390`, `PanneauTriomphes.tsx:86`, `SimulationModsArmure.tsx:139` | ✅ |
| `actions.telecharger.repos/.selectionne` | `RappelAppliPC.tsx` (bas de la carte Connexion, web seul, 3,5 rem = 56 px) | ✅ |

### H. Boutons encore en TEXTE (⬜), par bloc — hors perks/mods, hors dev/diagnostic

**Bloc 1 — Connexion à Bungie** (`DashboardPage.tsx`)
- ⬜ « Se déconnecter » `:550` · ⬜ « Tester la connexion » `:573` · (dev : « ⏳ Simuler l'expiration » `:556` — exclu)

**Bloc 3 — Recherche dans le Manifest** (`RechercheManifest.tsx`)
- ⬜ « Charger le Manifest (FR + EN) » `:464` (bouton manuel ; à terme chargement auto après connexion = fonctionnalité, pas un visuel)
- ⬜ « + Ajouter au build » `:690` — **EXCLU** (décision étude point 3 : manque de place)
- ⬜ « Aller à » (afficher dans Mon Inventaire) `:709` · ⬜ « Copier le relevé » `:824` · chips de filtres `:502` (contrôles)

**Bloc 4 — Mon Inventaire** (`SelecteurInventaire.tsx`, `InventaireArmes/Armures.tsx`)
- ⬜ « Charger mon inventaire » (1ʳᵉ charge uniquement ; ensuite le bouton charte prend le relais) : `SelecteurInventaire.tsx:836`, `InventaireArmes.tsx:117`, `InventaireArmures.tsx:134/148`
- ⬜ « + Ajouter » (ligne d'objet) `:464` · ⬜ « Détails » `:458` · ⬜ « Transférer vers ▾ » + destinations + « Confirmer »/« Annuler » (`BoutonTransfert.tsx:75/82/91/92`)
- ⬜ filtres : « ✕ Réinitialiser » `:955/:1164`, « Doublons seulement » `:974/:1179`, « ✕ Fermer » bandeau `:850`, « ✕ Retirer ce filtre » `:864` (contrôles)

**Bloc 5 — Classe et Doctrine** (`GrilleDoctrine.tsx`) — point 5 « OK »
- ⬜ « Charger mes sous-classes » `:474`, choix de classe `:277`, options `:627`, « Réessayer » `:414` — laissés en texte pour l'instant

**Bloc 6 — Mon Build** (`ResumeBuild.tsx`)
- ⬜ « Équiper » (une pièce) `:458` · ⬜ « Détails » `:469` · ⬜ « ✕ Réinitialiser Mon Build » `:621`
- ⬜ « ⚙️ Optimiser le build » `:632` (`data-bouton-optimiseur-build`) · ⬜ « Optimiseur » sous les stats `:902` (`data-ouvrir-optimiseur`)
- ⬜ −/+ d'ajustement des stats `:793/:819` (petits boutons 24 px) · ⬜ « Recommandation » `:865`

**Bloc 8 — Sauvegarde et partage** (`BlocPartage.tsx`, `BarrePartage.tsx`, `ZoneEnregistrement.tsx`)
- ✅ `actions.enregistrer-le-build` + bouton vue Load-outs `:105`
- ⬜ « ⬇ Exporter le fichier » (JSON) `BarrePartage.tsx:143` · ⬜ « 📋 Copier en texte » `:146` · ⬜ « 🖼 Export JPEG/PNG » + « 📄 Export PDF » `:83–95` (liste aussi)
- ⬜ « + Enregistrer » (tiroir Load-outs) `ZoneEnregistrement.tsx:82` → **réutilise `actions.enregistrer-le-build`**

**Blocs 9/10/11 — Tiroirs + page Load-outs** (`PanneauLoadouts.tsx`)
- ✅ onglet vertical, `actions.fermer`, `actions.modifier`, icône `appliquer-en-jeu`
- ⬜ « Charger » `:762` · ⬜ « 👁 Voir » (fiche) `:775` · ⬜ « Supprimer » `:815` · ⬜ « ⬇ Exporter... » `:831` · ⬜ « ⬇ Exporter tout » `:897` · ⬜ « ⬆ Importer » `:901` · ⬜ « ✕ Réinitialiser » `:456` · ⬜ ◀ ▶ `:524/:535` (contrôles)

**Bloc 13 — Contexte du build** (`BlocContexte.tsx`)
- ✅ 4 pastilles profils
- ⬜ « ✏️ Personnaliser… » `:159` · ⬜ « 💾 Enregistrer et activer » `:217` · ⬜ « Annuler » `:220` · ⬜ supprimer un réglage `:163`

**Bloc 14 — Cartes piliers 1–5 / scoring** (`PilierCarte.tsx`)
- **Décision confirmée : aucun bouton à ajouter dans le scoring.** Aucun bouton n'y existe aujourd'hui (les −/+ ont été retirés du pilier 5, ils vivent dans Mon Build) → rien à demander à Claude pour ce bloc.

**Page Optimiseur v2** (`PageOptimiseur.tsx`)
- ✅ `actions.retour-build-analyzer` `:193`, `actions.lancer-optimisation` `:315`
- ⬜ « Charger/Recharger l'inventaire du compte » `:203` → **réutilise `actions.actualisation-inventaire`**
- ⬜ « Enregistrer comme build simulé » `:370` (`data-enregistrer-simule`) · ⬜ « Inverser » `:269`, retirer une priorité `:250` (contrôles)

**Forge → Inventaire → Optimisation** (`OptimiseurArmures.tsx`)
- ✅ `actions.calculer-combinaisons` `:161`
- ⬜ « Simuler » `:225` · ⬜ « Annuler la simulation » `:227` · ⬜ « Ajouter au build » `:228` · ⬜ « Voir le plan à suivre » `:273` · ⬜ « Copier le plan » `:293`
- ⬜ filtres : classe `:117`, exotique `:126`, énergie −/+ `:131/:133`, −/+ stats `:150/:152`, « Voir les écartées » `:178`, onglets `:194` (contrôles)

**Legendarium** (`Bibliotheque.tsx`)
- ⬜ « ← Retour vers l'objet » `:475` · ⬜ « ⤳ Exporter cette page en image » `:483`
- ⬜ replier/déplier `:80/:143/:177/:210/:262/:297`, sections `:399`, « ← Précédent »/« Suivant → » `:497/:498/:526/:527` (navigation/texte)

**Pied de page** (`DashboardPage.tsx`) — point 15 « OK »
- ⬜ « Exporter vers DIM (bêta / en chantier) » `:913` · « Crédits » `:926` (**confirmé : reste un lien texte discret**) · ⬜ « Fermer » pop-up crédits `:942` → **réutilise `actions.fermer`**

**Modales / fenêtres** — ⬜ « ✕ Fermer (Échap) » `Modale.tsx:62`, `FicheBuild.tsx:223/:301`, `ChoixPersonnageEquipement.tsx:49`, `ExporterLoadout.tsx:24` → **réutilisent `actions.fermer`** ; ⬜ « Confirmer »/« Relancer »/« Annuler » `AppliquerEnJeu.tsx:148–150`, « Annuler »/« Valider » `ModifierLoadout.tsx:82/85`.

---

## 2. Canva v20 — boutons qu'il reste à fabriquer (à envoyer à Claude)

Tous les boutons d'action proposés suivent **la taille des boutons existants** : cadre `viewBox="0 0 <L> 1024"`,
affichage à **2,5 rem (40 px)** de haut comme `HAUTEUR_BOUTONS_BARRE` et le défaut de `BoutonAction`
(largeur = ratio du catalogue, jamais largeur+hauteur fixées). Texte en tracés, casse mixte capitales 200,
cercle r=436 / plaque 524 / biseau 82 identiques aux `actions.*` existants ; logo = l'icône `icones.<même nom>`
quand elle existe déjà. **Cartes Load-outs (décision confirmée) : icône seule uniquement** — `icones.*`
1024×1024 affichée à 24 px, comme `icones.appliquer-en-jeu` (pas de plaque sur une carte) ; les boutons du
**panneau** (Importer, Exporter tout) restent en plaque 2,5 rem.

### P1 — actions primaires des blocs principaux

| # | Id proposé | Fichier (sous `assets/`) | Texte tracé | Fonction | Emplacement | Taille |
|---|---|---|---|---|---|---|
| 1 | `actions.deconnexion` ✅ **LIVRÉ v21 + branché** | `actions/bouton-deconnexion.svg` (3157×1024) + `icones.deconnexion` | « Déconnexion » (aria-label « Se déconnecter ») | Termine la session Bungie (efface les jetons) | `DashboardPage.tsx`, bloc Connexion, connecté | 2,5 rem |
| 2 | `actions.tester-connexion` | `actions/bouton-tester-connexion.svg` | « Tester la connexion » | Vrai aller-retour API (comptes, persos, coffre) | `DashboardPage.tsx:573`, bloc Connexion | 2,5 rem |
| 3 | `actions.charger-manifest` | `actions/bouton-charger-manifest.svg` | « Charger le Manifest (FR + EN) » | Télécharge/charge la base SQLite (reste le déclencheur manuel ; l'auto après connexion est une fonctionnalité à part) | `RechercheManifest.tsx:464`, bloc Manifest | 2,5 rem |
| 4 | `actions.charger-inventaire` | `actions/bouton-charger-inventaire.svg` | « Charger mon inventaire » | 1ʳᵉ charge de l'inventaire (ensuite `actions.actualisation-inventaire` prend le relais) | `SelecteurInventaire.tsx:836`, `InventaireArmes.tsx:117`, `InventaireArmures.tsx:134/148` | 2,5 rem |
| 5 | `actions.ajouter-au-build` | `actions/bouton-ajouter-au-build.svg` | « + Ajouter au build » | Pose l'objet à son emplacement dans Mon Build | `SelecteurInventaire.tsx:464` (ligne d'objet) | 2,5 rem |
| 6 | `actions.transferer-vers` | `actions/bouton-transferer-vers.svg` | « Transférer vers » | Ouvre la liste des destinations (Coffre/Chasseur/Titan/Arcaniste + Confirmer/Annuler restent en texte) | `BoutonTransfert.tsx:75` (Mon Inventaire + Coffre) | 2,5 rem |
| 7 | `actions.equiper-piece` | `actions/bouton-equiper-piece.svg` + `icones.equiper-piece` | « Équiper » | Équipe UNE pièce en jeu (action réelle Bungie) | `ResumeBuild.tsx:458` (Mon Build) ; icône seule sur carte | 2,5 rem / icône 24 px |
| 8 | `actions.reinitialiser-build` | `actions/bouton-reinitialiser-build.svg` | « Réinitialiser Mon Build » | Vide équipements + doctrine (avec confirmation) | `ResumeBuild.tsx:621` | 2,5 rem |
| 9 | `actions.optimiser-build` | `actions/bouton-optimiser-build.svg` | « Optimiser le build » | Ouvre la page Optimiseur v2 (ensembles d'armures) | `ResumeBuild.tsx:632` (`data-bouton-optimiseur-build`) | 2,5 rem |
| 10 | `actions.ouvrir-optimiseur` | `actions/bouton-ouvrir-optimiseur.svg` | « Optimiseur » | Ouvre la Forge directement sur l'optimiseur d'armures | `ResumeBuild.tsx:902` (`data-ouvrir-optimiseur`, sous les stats) | 2,5 rem |

### P2 — sauvegarde / partage / Load-outs

| # | Id proposé | Fichier | Texte tracé | Fonction | Emplacement | Taille |
|---|---|---|---|---|---|---|
| 11 | `actions.exporter-fichier` | `actions/bouton-exporter-fichier.svg` | « Exporter le fichier » (JSON) | Enregistre le build dans un fichier .json | `BarrePartage.tsx:143`, bloc Sauvegarde | 2,5 rem |
| 12 | `actions.copier-texte` | `actions/bouton-copier-texte.svg` | « Copier en texte » | Copie la fiche en texte simple | `BarrePartage.tsx:146` | 2,5 rem |
| 13 | `actions.exporter-image` | `actions/bouton-exporter-image.svg` | « Image JPEG / PNG » | Export infographie (logiciel installé seul.) | `BarrePartage.tsx:83–95` | 2,5 rem |
| 14 | `actions.exporter-pdf` | `actions/bouton-exporter-pdf.svg` | « Export PDF » | Export fiche en PDF (logiciel installé seul.) | `BarrePartage.tsx:83–95` | 2,5 rem |
| 15 | `actions.importer` | `actions/bouton-importer.svg` | « Importer » | Importe un fichier .json de build | `PanneauLoadouts.tsx:901` (tiroir + page Load-outs) | 2,5 rem |
| 16 | `icones.charger` ✅ **LIVRÉ v20 + branché** (icône seule sur carte, 2,5 rem) + plaque `actions.charger` (2414×1024) livrée pour les panneaux | `icones/icone-charger.svg` / `actions/bouton-charger.svg` | — (aria-label « Charger ») | Charge ce loadout dans Mon Build | `PanneauLoadouts.tsx` (carte) | icône 2,5 rem |
| 17 | `icones.voir` ✅ **LIVRÉ v20 + branché** + plaque `actions.voir` (1868×1024) | `icones/icone-voir.svg` / `actions/bouton-voir.svg` | — (aria-label « Voir ») | Fiche complète en lecture seule | `PanneauLoadouts.tsx` (carte) | icône 2,5 rem |
| 18 | `icones.supprimer` ✅ **LIVRÉ v20 + branché** + plaque `actions.supprimer` (2806×1024) | `icones/icone-supprimer.svg` / `actions/bouton-supprimer.svg` | — (aria-label « Supprimer ») | Supprime le loadout (confirmation avant) | `PanneauLoadouts.tsx` (carte) | icône 2,5 rem |
| 19 | `icones.exporter` ✅ **LIVRÉ v20 + branché** + plaque `actions.exporter` (2826×1024) | `icones/icone-exporter.svg` / `actions/bouton-exporter.svg` | — (aria-label « Exporter... ») | Ouvre la fenêtre d'export (texte/JPEG/PNG/PDF/JSON) | `PanneauLoadouts.tsx` (carte) | icône 2,5 rem |
| 20 | `actions.exporter-tout` | `actions/bouton-exporter-tout.svg` | « Exporter tout » | Exporte tous les load-outs en un .zip/.json | `PanneauLoadouts.tsx:897` | 2,5 rem |

### P3 — optimiseurs, contexte, Legendarium, pied de page, confirmations

| # | Id proposé | Fichier | Texte tracé | Fonction | Emplacement | Taille |
|---|---|---|---|---|---|---|
| 21 | `actions.enregistrer-build-simule` | `actions/bouton-enregistrer-build-simule.svg` | « Enregistrer comme build simulé » | Sauvegarde le set proposé, marqué « simulé » | `PageOptimiseur.tsx:370` (`data-enregistrer-simule`) | 2,5 rem |
| 22 | `actions.simuler-solution` | `actions/bouton-simuler-solution.svg` | « Simuler » | Applique la combinaison à la simulation (score) | `OptimiseurArmures.tsx:225` (Forge → Optimisation) | 2,5 rem |
| 23 | `actions.annuler-simulation` | `actions/bouton-annuler-simulation.svg` | « Annuler la simulation » | Retire la combinaison simulée | `OptimiseurArmures.tsx:227` | 2,5 rem |
| 24 | `actions.ajouter-solution-build` | `actions/bouton-ajouter-solution-build.svg` | « Ajouter au build » | Pose les 5 pièces de la solution dans Mon Build | `OptimiseurArmures.tsx:228` | 2,5 rem |
| 25 | `actions.personnaliser-contexte` | `actions/bouton-personnaliser-contexte.svg` | « Personnaliser… » | Ouvre l'édition des pondérations du contexte | `BlocContexte.tsx:159`, bloc « 0. Contexte du build » | 2,5 rem |
| 26 | `actions.enregistrer-reglage` | `actions/bouton-enregistrer-reglage.svg` | « Enregistrer et activer » | Sauvegarde le réglage de pondérations | `BlocContexte.tsx:217` | 2,5 rem |
| 27 | `actions.retour-objet` | `actions/bouton-retour-objet.svg` | « Retour vers l'objet » | Retour Legendarium → fiche Détails de l'objet | `Bibliotheque.tsx:475` | 2,5 rem |
| 28 | `actions.exporter-image-lore` | `actions/bouton-exporter-image-lore.svg` | « Exporter en image » | Export PNG de la page de Lore (filigrane) | `Bibliotheque.tsx:483` | 2,5 rem |
| 29 | `actions.exporter-dim` | `actions/bouton-exporter-dim.svg` | « Exporter vers DIM » | Export du build vers DIM (bêta) | `DashboardPage.tsx:913`, pied de page | 2,5 rem |
| 30 | `actions.confirmer` | `actions/bouton-confirmer.svg` | « Confirmer » | Validation d'une action (transfert, équipement…) | `BoutonTransfert.tsx:91`, `AppliquerEnJeu.tsx:148` | 2,5 rem |
| 31 | `actions.annuler` | `actions/bouton-annuler.svg` | « Annuler » | Annulation (transfert, fenêtre d'édition…) | `BoutonTransfert.tsx:92`, `AppliquerEnJeu.tsx:150`, `ModifierLoadout.tsx:82` | 2,5 rem |

### Réutiliser un asset DÉJÀ livré (branchement seul, aucun fichier neuf)

| Bouton texte actuel | Asset à brancher | Emplacement |
|---|---|---|
| « ✕ Fermer (Échap) » des modales | `actions.fermer` | `Modale.tsx:62`, `FicheBuild.tsx:223/:301`, `ChoixPersonnageEquipement.tsx:49`, `ExporterLoadout.tsx:24`, pop-up Crédits `DashboardPage.tsx:942` |
| « Recharger l'inventaire du compte » (page Optimiseur) | `actions.actualisation-inventaire` | `PageOptimiseur.tsx:203` |
| « + Enregistrer » (tiroir Load-outs) | `actions.enregistrer-le-build` | `ZoneEnregistrement.tsx:82` |
| « Charger mon inventaire » 1ʳᵉ fois | `actions.charger-inventaire` (#4) puis `actions.actualisation-inventaire` (pattern déjà en place) | `SelecteurInventaire.tsx:836` etc. |

### Exclusions (pas de bouton charte)

- **Perks et mods d'armes/armures** (colonnes de perks, simulation de mods, perks d'artefact) — hors périmètre demandé.
- « **+ Ajouter au build** » du bloc Manifest (`RechercheManifest.tsx:690`) — décision étude point 3 : manque de place.
- Chargement **automatique** du Manifest après connexion — fonctionnalité code, pas un visuel.
- Contrôles de liste : filtres, recherches, tris, « Afficher plus », « ✕ Réinitialiser », « Doublons seulement », ◀ ▶, −/+ (24 px), replier/déplier, « ← Précédent / Suivant → » du Legendarium, onglets de résultats de l'optimiseur.
- Tout ce qui est **dev / mode diagnostic** (« Simuler l'expiration », « Lancer le contrôle », « Télécharger le rapport », diagnostics Pilier 2, etc.).
- « Crédits » en pied de page — **confirmé : reste un lien texte discret**.
- **Bloc 14 (cartes piliers 1–5 / scoring)** — **confirmé : aucun bouton à ajouter**.

---

## 3. Règles de la charte à respecter (rappel, identiques au canva v19)

1. Famille `actions` : cadre `viewBox="0 0 <L> 1024"` ; cercle `cx=512 cy=512 r=436` trait 22 ; plaque 524 de haut (250→774), biseau 82, bordure 11 ; groupe icône `translate(512 512) scale(1.2006)` ; filet vertical `fadeV` après le cercle.
2. Affichage : **hauteur seule** (`2.5rem`), `width: auto` — jamais largeur + hauteur (image déformée). Hauteur min conseillée 40 px ; en dessous, icône seule 1024×1024 à 24 px min.
3. Texte en **tracés uniquement** (pas de `<text>`, pas de police, pas de script/lien/image externe) ; `aria-label`/`alt` = label fourni par l'appli.
4. Ids internes uniques préfixés `fa-<dossier>-<fichier>-…`, `<title id="fa-…-t">` descriptif, `role="img"` + `aria-labelledby`.
5. Deux états = deux fichiers au **même cadre exact** (rien ne bouge à l'écran) ; halo de l'état « sélectionné » DANS le cadre.
6. Lettrage : boutons d'action en **casse mixte, capitales 200** (« A » sans barre, dernier « O » orné) ; boutons de sélecteur en capitales 180.
7. Logo + plaque + titre = **un seul élément**.
8. Livraison : SVG dans `ressources-installateur/forge-armory/app-assets/assets/…` + entrée catalogue (id, famille, label, etat, fichier, largeur, hauteur, ratio, hauteurMinPx 40, format) — `public/assets/` est reconstruit octet pour octet depuis cette archive (`reproductibilite-visuels.test.ts`).
9. Optionnel : l'icône seule `icones.<nom>` (1024×1024) quand le bouton existe aussi en version icône sur carte.

## 4. Tailles de référence (alignement demandé : « sur les tailles des boutons existants »)

| Zone | Hauteur d'affichage | Cadre SVG |
|---|---|---|
| Boutons d'action `actions.*` (défaut `BoutonAction`) | **2,5 rem = 40 px** (`HAUTEUR_BOUTONS_BARRE`) | `<L>`×1024 |
| Barre de la Forge (5 sous-onglets) | 2,5 rem = 40 px | 4316×1024 |
| Sélecteur de vues (4 onglets) | `clamp(2.6rem … 3.5rem)` = 41,6–56 px (`--hauteur-logo-titre`) | 4316×1024 |
| Carrière / Accomplissements (bloc Connexion) | 3,0625 rem ≈ 49 px (`HAUTEUR_BOUTONS_VUES_COMPTE`) | 4897×1024 |
| Profils de contexte | échelle 0,8 / 0,5 du sélecteur | 3781×1024 |
| Onglets verticaux des tiroirs | 160 px (`hauteurMinPx`) | 1024×4316 (transposé) |
| « Télécharger l'application » (web) | 3,5 rem = 56 px | 6496×1024 |
| Icônes seules sur carte | 24 px min | 1024×1024 |

## 5. Intégration côté appli (après livraison)

1. Copier les SVG dans `public/assets/…` + déclarer les ids (catalogue généré ou `forgeAssetsComplement.ts`).
2. `actions.*` : ajouter l'id au type `IdBoutonAction` (`src/components/BoutonAction.tsx`), puis remplacer le `<button>` texte par `<BoutonAction id=… hauteur="2.5rem" donnees={{…}} />` en **conservant les `data-*` et `aria-label` existants** (les tests UI cliquent dessus).
3. Icônes seules : `<img src={urlVisuel("icones.<nom>")} width={24} height={24} … />`.
4. Vérifier : `npx tsc -b`, `npm run test:logique` (`visuels.test.ts`, `reproductibilite-visuels.test.ts`), `npm run build`.
