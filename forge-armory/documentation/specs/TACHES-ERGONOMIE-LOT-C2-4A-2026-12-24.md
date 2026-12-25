# TÂCHES — ergonomie lot C2, sous-lot C2-4a (explorateur des armes : module commun + Inventaire)

**Étape :** Tasks — voir [`../methode/README.md`](../methode/README.md) §2, étape 7.
**Spec associée :** `SPEC-ERGONOMIE-LOT-C2-2026-12-24.md` — §0, §2.4, §2.1, §2.2, §2.10, §3, §5 critères 11 à 15, §6.
**Branche :** `draft-ergo-c2-4a-inventaire-armes`, créée depuis `origin/draft-ergonomie` (`5de3b40`, qui inclut `d457b03`). PR draft vers `draft-ergonomie`.

> But : remplacer les deux champs, cinq menus et cases de l'Inventaire › Armes par l'explorateur de la Forge (zone de recherche à étiquettes, rangée de filtres à la charte, « Plus de filtres », barre de résultat), adossé à un module pur commun `explorateurArmes.ts` réutilisé par C2-4b (Collection). Aucune fonctionnalité nouvelle (« Tri » et « Affichage » n'existent pas et ne sont pas créés).

---

## Tâches

| N° | Tâche | Fichiers | Dépend de | Critère(s) servi(s) | Fait |
|---|---|---|---|---|---|
| T1 | Créer ce suivi | présent fichier | — | §6 | [x] |
| T2 | Tests rouges d'abord : suite `tests/logique/explorateur-armes.test.ts` (module absent) + contrôles `valeursCritere`/`remplacerCriteres` dans `recherche-requete.test.ts` ; commit constaté rouge | `tests/logique/explorateur-armes.test.ts`, `tests/logique/recherche-requete.test.ts` | T1 | §2.4, §5.11–15 | [x] |
| T2 bis | Module pur `src/lib/forge/explorateurArmes.ts` + ajouts purs `valeursCritere`/`remplacerCriteres` dans `src/lib/recherche/requete.ts` ; suites vertes | `src/lib/forge/explorateurArmes.ts`, `src/lib/recherche/requete.ts` | T2 | §2.4 | [x] |
| T3 | Composant `src/components/ExplorateurForge.tsx` : zone de recherche, rangée de filtres, « Plus de filtres », barre de résultat, lien menus ⇄ étiquettes | `src/components/ExplorateurForge.tsx` | T2 bis | §2.4, §5.11–13 | [x] |
| T4 | `InventaireArmes.tsx` branché sur l'explorateur (champs/menus/cases retirés, état `texte` + `reglages`, contexte fourni au module) | `src/components/InventaireArmes.tsx` | T3 | §2.4, §5.12 | [x] |
| T5 | Carte : ligne `data-perks-trouves` sous le lieu quand le texte contient une étiquette `perk:` | `src/components/InventaireArmes.tsx` | T4 | §2.4, §5.14 | [x] |
| T6 | Filet : adapter le pilotage de R11 à R14 dans `tests/ui/recherches-reference.py` (sans toucher au champ `entree` ni à l'instantané) | `tests/ui/recherches-reference.py` | T4 | §2.10, §5.15 | [x] |
| T7 | Tests d'interface adaptés sans affaiblir (`forge-inventaire`, `faconnee-listes`, `parcours-perks`, `saisons`, `recherches-reference`, autres en échec) + les 12 contrôles nouveaux | `tests/ui/*.py` | T4–T6 | §5.11–15 | [x] |
| T8 | Vérifications (tsc, test:logique, build, séries UI), DEVLOG (corrections de faits, tableau R11–R14, chiffres), captures avant/après, PR draft | `DEVLOG.md`, branche `captures`, PR | T2–T7 | §6 | [x] |
| Correction de relecture v3 (Claude) | Le panneau « Plus de filtres » repasse DANS LE FLUX (opaque, barre de résultat poussée dessous, pas de transparence) via `display: contents` scopé ; libellés de lignes en `baseline` ; `nomParClePerks` calculée seulement si une étiquette `perk:` est posée | `src/styles/charte.css`, `src/components/InventaireArmes.tsx`, `tests/ui/forge-inventaire.py` (10.12/10.13 adaptés + nouveaux) | correction précédente | §2.2 | [x] |
| Correction de relecture (Claude) | Trois défauts vus sur les captures corrigés : panneau « Plus de filtres » sous la rangée pleine largeur sans déplacer « ✕ Tout effacer » (CSS scopé `fa-explorateur-rangée` dans `charte.css`), lignes du panneau en colonne de libellé fixe (au-dessus des puces pour toutes les lignes à 380 px, `charte.css`), ligne `data-perks-trouves` : nom affiché pris dans les perks de l'exemplaire (jamais la clé normalisée) + table par clé au lieu d'un `find` par carte | `src/styles/charte.css`, `src/components/ExplorateurForge.tsx`, `src/components/InventaireArmes.tsx`, `tests/ui/forge-inventaire.py` (contrôles 10.13, 10.14) | T8 | §2.2, §2.4 | [x] |

## Reste à faire (C2-4b)

- **Noms anglais dans la recherche** : la ligne d'aide dit « En français ou en anglais » mais `InventaireArmes` n'a que la base française — c'est la différence (c) prévue par la spec §2.4, à faire en C2-4b pour Inventaire et Collection ensemble (il faut amener la base anglaise jusqu'à la Forge).

## Règles de livraison

- Tests rouges constatés et consignés avant le correctif ; assertions existantes adaptées avec une exigence équivalente, jamais affaiblies.
- Hors périmètre : `CollectionArmes.tsx` (c'est C2-4b), armures, Souhaits, Build Analyzer, `FenetreDetailsPiece`, `AppliquerEnJeu`, simulations, cartes au-delà du §2.6/§T5, aucune clé de stockage, aucune dépendance.
- « Tri » et « Affichage : cartes / liste » n'existent pas : ne pas les créer. L'emplacement sur la carte (`data-lieu-texte`) reste tel quel.
- Instantanés : identiques à C2-0, sauf différences acceptées (a), (b), (c) listées une par une dans la PR ; toute autre différence bloque.
- Captures avant/après dans la branche `captures`, dossier `pr-NNN/`.
- Si le diff de `src/` dépasse ≈ 400 lignes ajoutées, le signaler dans la PR avec une proposition de coupe.
