# Inventaire des infobulles — lot C1 (constat ⑦)

**Date :** 19/12/2026 · **Base :** `main` à `d1d2695` (v0.10.0) · **Par :** Claude · **Décision :** Ory, groupe par groupe (spec de cadrage du lot C, §2 C-C, réponse 5 du tour 1).

**Décisions d'Ory (19/12/2026)**, après l'aperçu « actuel / option 1 » des groupes 1 et 2 :
- **Groupe 1** (effet des perks, mods, aspects, fragments) : **option 1** — l'infobulle de perk de l'appli partout (survol, clavier, « i » au doigt ; Bungie, version améliorée, Clarity). L'aperçu vaut maquette de l'infobulle de perk.
- **Groupe 2** (raison d'un bouton grisé) : **on garde l'actuel** (raison au survol).
- **Groupe 3** (avertissements cachés) : **texte visible** (liste des objets introuvables dépliable ; phrase d'énergie dépassée sous la pièce).
- **Groupes 4 à 6** : **on garde les infobulles** ; les marques « simulé » expliquées dans le lexique de l'aide (C3) ; valeur réelle d'une stat ajustée écrite à côté (`ResumeBuild.tsx` 907).

**Méthode :** relevé de tous les attributs `title` (infobulle du navigateur) dans `src/` : **128** au total. Une infobulle du navigateur ne s'ouvre qu'au survol de la souris, après un délai : **jamais au clavier, jamais au doigt** (téléphone, tablette). Ce qu'elle seule contient est donc perdu pour une partie des utilisateurs.

## Hors de l'inventaire C1

- **Écrans refaits en C2** (explorateur et optimiseur fusionné), où les infobulles seront revues avec la maquette : Recherche dans le Manifest, Mon Inventaire / Coffre (filtres « doublons », « Souhaits », « ensemble »), Forge › Collection (armes, armures), les deux optimiseurs. ≈ 20 infobulles.
- **Mode développement** (réservé à Ory) : 5 infobulles, gardées.

## Groupe 1 — Ce que fait un objet (perks, mods, aspects, fragments) — 12 endroits

L'effet d'un perk ou d'un mod n'est lisible **qu'au survol**.

| Où | Fichier (ligne indicative) |
|---|---|
| Souhaits : icônes des perks visés (nom, effet, « obtenue ») | `Souhaits.tsx` (306) |
| Mon Build : particularité d'origine d'une arme | `ResumeBuild.tsx` (489) |
| Mon Build : résumé d'une pièce au survol | `ResumeBuild.tsx` (411) |
| Mon Inventaire : particularité d'origine, résumé de pièce | `SelecteurInventaire.tsx` (297, 380) |
| Détails d'une pièce : mods et emplacements | `FenetreDetailsPiece.tsx` (301) |
| Simulation des mods d'armure : mods, ajustements | `SimulationModsArmure.tsx` (190, 213, 221, 273) |
| Artefact : perks et emplacements | `SelecteurArtefact.tsx` (524, 584) |
| Doctrine : aspects, fragments, options (+ « Équipé en jeu ») | `GrilleDoctrine.tsx` (621) |

**Proposition (recommandée) :** la **même infobulle que celle des perks** (maquette de C1) : s'ouvre au survol, au focus clavier, et par un petit « i » de 24 px au doigt ; Échap la ferme. Un seul composant pour tout l'appli.

## Groupe 2 — Pourquoi un bouton est grisé — 7 endroits

La raison n'est donnée **qu'au survol**, et un bouton grisé ne reçoit pas toujours le survol.

| Où | Raison cachée | Fichier |
|---|---|---|
| Transférer | « Cet objet est équipé… », « …dans le courrier… », « Un transfert est déjà en cours… » | `BoutonTransfert.tsx` (43, 60, 80) |
| Load-outs : déplacer, glisser | raison (filtre actif…), « Déjà en première/dernière position » | `PanneauLoadouts.tsx` (624, 635, 646) |
| Simulation des mods | « Ce niveau n'existe pas… », manque d'énergie | `SimulationModsArmure.tsx` (180) |
| Enregistrer le build | « Donnez d'abord un nom au build » | `ZoneEnregistrement.tsx` (92) |
| Exporter (site) | « Disponible dans le logiciel installé » | `BarrePartage.tsx` (89) |

**Proposition (recommandée) :** **raison écrite en clair à côté du bouton grisé**, en petit texte gris — comme l'Optimiseur de la Forge, « vue modèle » d'Ory (11/12).

## Groupe 3 — Avertissements cachés — 2 endroits

> **Correction (19/12/2026, relecture pour la spec de C1) :** les deux avertissements sont **déjà visibles en grande partie** depuis octobre 2026 — la carte de load-out affiche les noms des objets introuvables, et Mon Build écrit « ⚠️ simulation ignorée (énergie dépassée de N) ». Seuls restent au survol : l'emplacement de chaque objet introuvable, et « ce n'est pas réalisable en jeu, le score l'ignore ». La décision « texte visible » s'applique à ces compléments (spec C1 §2.5).

| Où | Ce qui est caché | Fichier |
|---|---|---|
| Carte de load-out | la **liste** des objets introuvables (on voit seulement « ⚠️ N objet(s) introuvable(s) ») | `PanneauLoadouts.tsx` (815) |
| Mon Build, pièce d'armure | « La simulation dépasse l'énergie de la pièce de N » (seul un signe le montre) | `ResumeBuild.tsx` (436) |

**Proposition (recommandée) :** **texte visible** : la liste des objets introuvables dépliable sous l'avertissement ; la phrase d'énergie écrite sous la pièce.

## Groupe 4 — Explication des marques « simulé » et des ajustements — 11 endroits

« 🔨 simulé », écart dû aux mods simulés, ajustement −/+, « + » tiré au hasard, barre de stat (« réel : 30, ajustement +10 »), verbe simulé d'un pilier, « Revenir au réel ».
Fichiers : `PilierCarte.tsx` (19, 130), `BadgeSimule.tsx` (19), `ResumeBuild.tsx` (431, 441, 863, 869, 885, 895, 907), `StatsArme.tsx` (163), `StatsArmure.tsx` (26), `SimulationModsArmure.tsx` (116), `DashboardPage.tsx` (697).

**Proposition (recommandée) :** **garder les infobulles** (ce sont des rappels, l'information principale est déjà visible : la marque « simulé », la valeur) **et** expliquer ces marques dans le **lexique de l'aide** (C3). Exception : la barre de stat ajustée (`ResumeBuild.tsx` 907), dont la valeur réelle n'est visible nulle part → l'écrire à côté (« réel 30 »).

## Groupe 5 — Icônes sans texte — ≈ 25 endroits

Élément, type d'arme, ensemble d'armure, anti-champion, armature, super d'un load-out, saison, arme façonnée, contexte du build, icônes de la palette des load-outs, sceaux d'Accomplissements, titres du Legendarium.
Fichiers : `ResumeBuild.tsx` (421, 455, 502), `SelecteurInventaire.tsx` (327, 348, 401, 427), `PanneauLoadouts.tsx` (744, 751), `IconeElement`, `IconeTypeArme`, `IconeSaison`, `BadgeContexte`, `VignetteArme`, `IconeTitreFaconnee`, `SelecteurIconeLoadout` (25, 48, 66), `VueAccomplissements` (83, 84), `Bibliotheque` (128, 190, 274), `GrilleDoctrine` (643, 662).

**Proposition (recommandée) :** **garder les infobulles** (ce sont les icônes du jeu, que les joueurs connaissent) en vérifiant que chaque icône a un **nom lu par les lecteurs d'écran**. Exception déjà décidée : « × Retirer des Souhaits » devient un bouton de la charte avec son texte (`Souhaits.tsx` 287).

## Groupe 6 — Compléments de boutons déjà écrits — ≈ 25 endroits

« Charger », « Voir », « Modifier », « Exporter », « Supprimer », « Fermer (Échap) », « Équiper en jeu… (action réelle) », « Respecter la casse (Aa) », exports d'images, interrupteur de diagnostic, version du jeu, pastilles d'état, sélecteur de vues…
Le bouton dit déjà ce qu'il fait ; l'infobulle précise.

**Proposition (recommandée) :** **garder**.
