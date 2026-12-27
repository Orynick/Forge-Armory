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
| 1 | Visuels : 2 SVG copiés dans `public/assets/blocs-repliables/`, 2 entrées `forgeAssets.ts` après « manifest », `"trouver-objet"` + libellé dans `BlocRepliable.tsx` (« manifest »/« inventaire » restent, Article X) | `BlocRepliable.tsx`, `forgeAssets.ts`, 2 SVG | — | [ ] |
| 2 | Fonctions pures + tests logiques : `pieceDepuisDefinition` (décision 4), règle Où au départ (décision 2), libellé du lien (0/1/N) | `src/lib/forge/explorateurCompact.ts` (nouveau), `tests/logique/` | — | [ ] |
| 3 | `ExplorateurForge` : prop facultative `compact` (espacements serrés, pas de barre de résultat) ; `BoutonSousMenu` : prop de taille facultative (24 px) — sans changement pour la Forge | `ExplorateurForge.tsx`, `SelecteurVues.tsx` | — | [ ] |
| 4 | `ExplorateurCompact.tsx` (nouveau) : Où/Quoi (BoutonSousMenu 24 px), 4 hooks avec `actif` (décision 3), `ExplorateurForge compact`, liste 6 lignes max (`data-compact-ligne/lieu/obtention/ajouter`), lien `data-compact-voir-forge`, fenêtre Détails au clic | `src/components/ExplorateurCompact.tsx` | 1–3 | [ ] |
| 5 | `RechercheManifest.tsx` → bloc `trouver-objet` : garde tout le chargement + props ; retire la recherche (champ, modes, menus, filtres, liste, « + Ajouter », « Aller à », props `onAjouterObjet`/`onAllerA` → bloc compact) ; nouveau texte d'explication (spec §2.7, au caractère près, PC/téléphone) ; `DiagnosticCorrespondance` reste en mode diagnostic | `RechercheManifest.tsx` | 4 | [ ] |
| 6 | `DashboardPage.tsx` : retire `<SelecteurInventaire>` et `cibleInventaire` ; `<RelaisInventaire>` reste ; câble `onAjouterObjet`/`onOuvrirForge`/`onLireLore`/`membership` au bloc compact ; état `demandeRechercheForge` → `PageForge` | `DashboardPage.tsx` | 4–5 | [ ] |
| 7 | `PageForge` + 4 écrans : prop facultative `demandeRecherche` `{texte, reglages, demande}` appliquée quand `demande` change (Où/Quoi + mémoire C2-3 réglés par PageForge) ; Forge s'ouvre en haut de page | `PageForge.tsx`, 4 écrans | 6 | [ ] |
| 8 | Garde-fou R17–R19 en logique (`recherches-reference.test.ts`, contexte Collection › Armes du bloc compact) ; instantanés inchangés ; différences listées | `tests/logique/recherches-reference.test.ts` | — | [ ] |
| 9 | Série UI `trouver-objet.py` + page d'essai Build Analyzer (tous les contrôles de la tâche §5) ; séries existantes adaptées (contrôles retirés listés dans la PR) ; `manifest-demarrage` verte sans changement | `tests/ui/trouver-objet.py`, `entree-trouver-objet.tsx`, séries existantes | 4–7 | [ ] |
| 10 | `TODO.md` : ligne nettoyage `contenuResumePiece`/`SelecteurInventaire` ; grep `MenuDerouantIcone` noté dans la PR | `TODO.md` | — | [ ] |
| 11 | Vérifs : tsc 0, logique N/N M/M, build OK, CI verte, instantanés inchangés | — | 1–10 | [ ] |
| 12 | Captures `captures/pr-NNN/` (1 150 et 380 px, boutons 24 px en gros plan), DEVLOG (avec LIGNE-DEVLOG.md), TACHES cochées, PR brouillon | — | 11 | [ ] |

## Règles

- Rouge d'abord pour la logique. Instantanés inchangés (`REGENERER_INSTANTANES` interdit).
- « manifest » et « inventaire » restent dans `BLOCS_REPLIABLES` (Article X).
- Toute différence R17–R19 hors (d) bloque : signaler.
