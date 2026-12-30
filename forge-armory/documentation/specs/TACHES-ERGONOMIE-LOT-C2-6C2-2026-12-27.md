# TÂCHES — lot C2-6c2 : bloc compact « Trouver un objet » dans le Build Analyzer

Spec : [`SPEC-ERGONOMIE-LOT-C2-2026-12-24.md`](SPEC-ERGONOMIE-LOT-C2-2026-12-24.md) §2.7, §5 cases 19–21, 23, 24, §9. Branche : `draft-ergo-c2-6c2-compact` (depuis `origin/draft-ergonomie` = `dbea051`) ; PR **en brouillon** vers `draft-ergonomie`, titre « C2-6c2 : bloc compact « Trouver un objet » dans le Build Analyzer ».

## Décisions (Claude ; Ory peut les changer)

1. Filtres du bloc compact (mêmes `MenuChoix` que la Forge, plus serrés) — armes : Type, Emplacement, Élément, Rareté ; « Plus » : Anti-champion, Source (+ Inventaire : Doublons, Où se trouve l'objet, Façonnée). Armures : Classe, Emplacement, Rareté ; « Plus » : Ensemble (+ Inventaire : Doublons, Où se trouve l'objet). Le reste = défauts Forge (Perks = tirées, colonnes différentes = Oui, Définitions = Collections, Obtenue ou non = Toutes).
2. Où au départ : « Inventaire si l'inventaire est chargé, sinon Collection » tant que l'utilisateur n'a pas cliqué (puis son choix tient pour la session, état local, aucune clé de stockage). Quoi = Armes.
3. Rien n'est chargé tant que le bloc ne sert pas : `actif` des hooks = « ce Où/Quoi est choisi ET recherche ou un filtre non vide ». L'inventaire vient du partage (déjà lu par le Build Analyzer).
4. Clic ligne Collection → `FenetreDetailsPiece` sur un objet construit depuis la définition (comme « + Ajouter au build » : `itemHash`, `nom`, `icone`, `slot`, `stats: {}`, `perkHashes: []`, `isExotic`) — fonction pure testée. Pas d'`itemInstanceId` → pas de « Transférer vers ». Clic ligne Inventaire → fenêtre de l'exemplaire (avec « Transférer vers »).
5. « Voir les N résultats dans la Forge → » emporte texte ET réglages + Où/Quoi.
6. `SelecteurInventaire.tsx` n'est PAS supprimé (`ResumeBuild` importe `contenuResumePiece` ; pages d'essai) — retiré seulement du Build Analyzer. `MenuDerouantIcone.tsx` encore utilisé par `SelecteurArtefact.tsx` → gardé (grep dans la PR). Ligne TODO.md ajoutée.

| # | Tâche | Fichiers | Dépend de | État |
|---|---|---|---|---|
| 1 | Visuels : 2 SVG copiés dans `public/assets/blocs-repliables/`, 2 entrées `forgeAssets.ts` après « manifest », `"trouver-objet"` + libellé dans `BlocRepliable.tsx` (« manifest »/« inventaire » restent, Article X) | `BlocRepliable.tsx`, `forgeAssets.ts`, 2 SVG | — | [x] |
| 2 | Fonctions pures + tests logiques : `pieceDepuisDefinition` (décision 4), règle Où au départ (décision 2), libellé du lien (0/1/N) | `src/lib/forge/explorateurCompact.ts` (nouveau), `tests/logique/` | — | [x] |
| 3 | `ExplorateurForge` : prop facultative `compact` (espacements serrés, pas de barre de résultat) ; `BoutonSousMenu` : prop de taille facultative (24 px) — sans changement pour la Forge | `ExplorateurForge.tsx`, `SelecteurVues.tsx` | — | [x] |
| 4 | `ExplorateurCompact.tsx` (nouveau) : Où/Quoi (BoutonSousMenu 24 px), 4 hooks avec `actif` (décision 3), `ExplorateurForge compact`, liste 6 lignes max (`data-compact-ligne/lieu/obtention/ajouter`), lien `data-compact-voir-forge`, fenêtre Détails au clic | `src/components/ExplorateurCompact.tsx` | 1–3 | [x] |
| 5 | `RechercheManifest.tsx` → bloc `trouver-objet` : garde tout le chargement + props ; retire la recherche (champ, modes, menus, filtres, liste, « + Ajouter », « Aller à », props `onAjouterObjet`/`onAllerA` → bloc compact) ; nouveau texte d'explication (spec §2.7, au caractère près, PC/téléphone) ; `DiagnosticCorrespondance` reste en mode diagnostic | `RechercheManifest.tsx` | 4 | [x] |
| 6 | `DashboardPage.tsx` : retire `<SelecteurInventaire>` et `cibleInventaire` ; `<RelaisInventaire>` reste ; câble `onAjouterObjet`/`onOuvrirForge`/`onLireLore`/`membership` au bloc compact ; état `demandeRechercheForge` → `PageForge` | `DashboardPage.tsx` | 4–5 | [x] |
| 7 | `PageForge` + 4 écrans : prop facultative `demandeRecherche` `{texte, reglages, demande}` appliquée quand `demande` change (Où/Quoi + mémoire C2-3 réglés par PageForge) ; Forge s'ouvre en haut de page | `PageForge.tsx`, 4 écrans | 6 | [x] |
| 8 | Garde-fou R17–R19 en logique (`recherches-reference.test.ts`, contexte Collection › Armes du bloc compact) ; instantanés inchangés ; différences listées | `tests/logique/recherches-reference.test.ts` | — | [x] |
| 9 | Série UI `trouver-objet.py` + page d'essai Build Analyzer (tous les contrôles de la tâche §5) ; séries existantes adaptées (contrôles retirés listés dans la PR) ; `manifest-demarrage` verte sans changement | `tests/ui/trouver-objet.py`, `entree-trouver-objet.tsx`, séries existantes | 4–7 | [x] |
| 10 | `TODO.md` : ligne nettoyage `contenuResumePiece`/`SelecteurInventaire` ; grep `MenuDerouantIcone` noté dans la PR | `TODO.md` | — | [x] |
| 11 | Vérifs : tsc 0, logique N/N M/M, build OK, CI verte, instantanés inchangés | — | 1–10 | [x] |
| 12 | Captures `captures/pr-NNN/` (1 150 et 380 px, boutons 24 px en gros plan), DEVLOG (avec LIGNE-DEVLOG.md), TACHES cochées, PR brouillon | — | 11 | [x] |

## Règles

- Rouge d'abord pour la logique. Instantanés inchangés (`REGENERER_INSTANTANES` interdit).
- « manifest » et « inventaire » restent dans `BLOCS_REPLIABLES` (Article X).
- Toute différence R17–R19 hors (d) bloque : signaler.

## Correction de relecture (Claude) — 27/12/2026, PR #156

Défaut constaté : le bloc affichait « Aucun objet ne correspond. » alors que le hook actif **chargeait** encore (catalogue de plusieurs secondes sur un vrai Manifest ; inventaire non lu ou absent sans `membership`).

- `ExplorateurCompact.tsx` : quand le filtre est actif et que les données brutes du hook actif sont encore null (sans erreur) → ligne `data-compact-chargement` (« Chargement des données… », ou « Chargement des armes… {lues} lues » avec la progression rendue par les hooks Collection) ; Où = Inventaire sans `membership` → ligne `data-compact-connexion` (« Connectez-vous à Bungie pour chercher dans votre inventaire. ») ; erreur rendue par le hook → `data-compact-erreur` avec le même code FA-… par `<MessageDefaut>` que l'écran Forge correspondant ; « Aucun objet ne correspond. » seulement quand les données sont là et que le filtre ne garde rien (`nbResultats` ≠ 0 sinon). Le message « Indexation des perks… » de l'explorateur reste tel quel, à côté.
- Page d'essai `entree-trouver-objet.tsx` : `?catalogueLent` (construction du catalogue ralentie de 3 s via les doubles `faux/catalogueArmes.ts` / `faux/catalogueArmures.ts`, enregistrés dans `build.mjs`) et `?sansCompte` (aucun compte Destiny lié renvoyé).
- `trouver-objet.py` : 5 contrôles de plus (30 → 35) — contrôles 1 et 2 **rouges** constatés sur la version précédente (32/35 : « Aucun objet ne correspond. » visible pendant le chargement), puis 35/35 après correction ; le contrôle « 0 résultat → « Aucun objet ne correspond. » sans lien » reste vert avec des données chargées.
