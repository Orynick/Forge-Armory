# SPEC — ergonomie-lot-c (cadrage)

**Date :** 2026-12-19
**Statut :** **brouillon** — cadrage du lot C ; premier tour de Clarify fait le 19/12/2026 (5 réponses d'Ory, §7). Première spec écrite sous la méthode en service depuis le 19/12/2026 (README de la méthode §2 et variante « chantier en sous-lots » ; Constitution, Article XIII) : Clarify et Checklist sont faits **avant** la validation ; Tasks et Analyze avant le code de chaque sous-lot ; Converge sur chaque PR.
**Branches :** branche d'intégration `draft-ergonomie` (gardée pour la préversion, décision d'Ory du 19/12/2026), remise à jour sur `main` avant le premier sous-lot ; une branche et une PR par sous-lot vers `draft-ergonomie`.
**Version de l'appli à la rédaction :** 0.10.0 (`main` = `d1d2695`, 19/12/2026).
**Version visée :** **trois versions** (décision d'Ory du 19/12/2026) : C1 → **0.11.0**, C2 → **0.12.0**, C3 → **0.13.0** ; chacune en `-provisoire` pendant sa recette.
**Codeur :** Vibe. **Relecture et Converge :** Claude. **Recette :** Ory, sur la préversion.
**Références :** canevas « Forge Armory — audit ergonomique » : planches 6 (feuille de route), 8 (fusionner et automatiser), 16 (infobulle de perk, Souhaits, Forge), 17 (recherche unique), 18 (présentation et aide) ; TODO §0 ; DEVLOG du 19/12/2026 (livraison du lot B, notés pour la suite) ; PR #58 (menu Aide) et #59 (tutoriel d'accueil), gardées en brouillon comme matière première.

---

## 1. Objectif

Rendre l'appli **simple à prendre en main et à parcourir** : une seule façon de chercher un objet, un seul optimiseur d'armures, l'information des perks au bon endroit, une aide et une présentation toujours à portée, et la charte appliquée jusqu'au dernier contrôle.

> Contexte : troisième et dernier lot du chantier ergonomie (audit du 10–11/12/2026). Le lot A (0.9.0) a corrigé les textes et la lisibilité ; le lot B (0.10.0) a posé la structure (barre « Prêt », inventaire partagé, panneau Résultat, charte à équerres). Le lot C est la **refonte** : la feuille de route (planche 6) le prévoyait « sur plusieurs versions ». Après lui viennent l'Article XIV « Ergonomie » de la Constitution et les nouvelles fonctionnalités (TODO §0 bis).

## 2. Contenu du lot C (ce qui est décidé, ce qui reste ouvert)

Les numéros ①…⑮ renvoient aux constats de l'audit (planche 4).

### C-A · Trouver un objet — explorateur unique (②, planche 17 ; décision d'Ory du 11/12 : « go »)

- **Une seule recherche d'objets**, posée partout de la même façon, en trois questions : **Où** (Tout le jeu / Mes objets / Souhaits), **Quoi** (Armes / Armures / Doctrine), **avec quels critères** (texte libre et filtres). En français ou en anglais ; syntaxe « perk: », « élément: », « source: », « + » obligatoire, « - » exclu, « "phrase exacte" » (celle d'Accomplissements, généralisée).
- **Deux tailles** : version complète dans la Forge ; version compacte dans Build Analyzer, au-dessus de Mon Build, avec « Voir les N résultats dans la Forge → ».
- **Ce qu'elle remplace** : Recherche dans le Manifest (→ Où : Tout le jeu), Mon Inventaire / Coffre (→ Mes objets, compacte), Forge › Inventaire (→ Mes objets, complète), Forge › Collection (→ Tout le jeu, filtre « obtenue ou non »), liste des Souhaits (→ Souhaits, mêmes filtres).
- **Navigation de la Forge** (décision d'Ory du 18/12) : la rangée de six boutons (Collection, Inventaire, Armes, Armures, Optimisation, Souhaits) disparaît ; **Où** et **Quoi** la remplacent. Les reproches relevés en recette (Forge ouverte sur Collection alors que l'inventaire est chargé ; « Inventaire » qui ramène aux armes depuis Souhaits ou Optimisation) disparaissent avec elle.
- **Filtres** : Type d'arme, Emplacement, Élément, Rareté, Source, Anti-champion, Archétype, « Plus de filtres » (ensemble, **façonnée** — remplace la grande case grise « Seulement les armes façonnées » —, simulée, doublons, obtenue ou non), « Tout effacer ».
- **Résultats** : tri, affichage liste ou cartes, perk cherché surligné, emplacement (« Coffre », « Chasseur »…), « Détails » et « + Mon Build ». **Aucune action réelle dans la liste** : Équiper et Transférer restent dans Détails, dorés.
- **Garde-fou** (planche 9) : une liste de **20 recherches de référence** doit rendre les mêmes objets qu'aujourd'hui.
- Legendarium et Accomplissements gardent leur contenu mais prennent la même syntaxe de recherche. `[À CLARIFIER (spec de C2): dans C2, ou plus tard ?]`
- Le titre dessiné « Recherche dans le Manifest » disparaît avec le bloc qu'il coiffe.

### C-B · Optimiser — un seul optimiseur d'armures (⑤ ; décision d'Ory du 11/12)

- Les deux outils actuels fusionnent en **un outil Armures à deux modes** (valeurs cibles / minimums), **rattaché à Mon Build** (pas à la Forge, réservée aux armes et armures).
- Outils remplacés : « Optimiseur de statistiques d'armure » (Forge › Optimisation : `OptimiseurArmures.tsx`, `lib/forge/optimiseur*.ts`) et « Optimiseur de build » (page `/optimiseur` : `PageOptimiseur.tsx`, `data/buildOptimizer.ts`).
- **Garde-fou** : sur les mêmes données, l'outil fusionné fait les mêmes propositions que chacun des deux outils actuels dans son mode.
- `[À CLARIFIER (spec de C2, après maquette): quelle interface sert de base (l'Optimiseur de la Forge est une « vue modèle » d'Ory) ; que deviennent « Enregistrer comme build simulé », le choix de l'exotique et l'hypothèse « masterwork » ; maquette à valider avant la spec détaillée]`

### C-C · Comprendre un perk — infobulle avec Clarity, Souhaits (planche 16 ; décisions d'Ory du 11/12)

- **Infobulle de perk** sous le perk concerné : description Bungie, « Version améliorée » (seulement ce qui change), Clarity (recherche communautaire, en anglais, avec sa version et son crédit). S'ouvre au survol et au focus clavier ; sur écran tactile, par un petit « i » de 24 px. Le clic sur le perk garde son rôle (simuler). Une seule infobulle ouverte à la fois ; Échap la ferme. Versions normale et améliorée réunies.
- La **section « Community Research — Clarity »** du bas de la fenêtre Détails disparaît (la fenêtre redevient courte).
- La même infobulle sert dans **Souhaits** et dans les résultats de l'explorateur.
- **Souhaits** : les listes « Prise 0 … 6 » ne débordent plus sur la carte voisine ; numérotation alignée sur Détails (« Colonne 1, 2, 3… », sans trou) ; « × Retirer des Souhaits » en bouton de la charte avec cible de 24 px.
- **⑦ Infobulles qui portent une vraie information** — inventaire de Claude (`INVENTAIRE-INFOBULLES-LOT-C1.md`, 128 infobulles relevées) et décisions d'Ory du 19/12 : **effet des perks, mods, aspects et fragments** (12 endroits : Souhaits, Mon Build, Mon Inventaire, Détails, Simulation des mods, Artefact, Doctrine) → **l'infobulle de perk de l'appli** ; **raison d'un bouton grisé** → **inchangée** (au survol) ; **avertissements cachés** (objets introuvables d'un load-out, énergie dépassée) → **texte visible** ; marques « simulé », icônes du jeu et compléments de boutons → **inchangés**, sauf la valeur réelle d'une stat ajustée de Mon Build, écrite à côté ; les marques « simulé » seront expliquées dans le lexique de l'aide (C3).

### C-D · Aide et présentation (⑬, planche 18 ; décisions d'Ory des 11 et 14/12 ; reprend les PR #58 et #59)

- **Présentation au lancement** en six écrans (connexion, données du jeu et barre « Prêt », Mon Build et panneau Résultat, simuler sans risque dans la Forge, Load-outs, le Legendarium en bonus) ; « Passer » à tout moment, Échap ferme, rien n'est bloqué derrière ; « Ne plus afficher au démarrage » ; après une mise à jour, seulement « Les nouveautés de la version ». Choix mémorisé sur l'appareil, **nouvelle clé de stockage** (Article X).
- **Menu d'aide « ? »** au même endroit sur toutes les pages : « Chercher un mot » (propre à l'aide, sur l'appareil, sans réseau, sans tenir compte des accents ni des majuscules, quelques synonymes vers les termes officiels, un code FA- tapé mène à sa fiche), Revoir la présentation, Comprendre le score (reprend l'explication de la pop-up ⓘ du panneau Résultat), Lexique, Que faire si… (fiches des codes FA-), Nouveautés de la version, Crédits et contact.
- **L'aide au bon endroit** : un petit « ? » dans le titre de certains blocs ouvre la bonne section ; chaque message FA- a un lien « En savoir plus » vers sa fiche. Le contenu utile au joueur de `NOTICE.md` passe dans l'appli.
- Même aide sur le site et dans le `.exe` (seules les mentions propres à chacun changent).
- La présentation montre l'appli **telle qu'elle sera** : elle vient après les changements d'écran du lot.

### C-E · Finitions de la charte et reliquats de la recette du lot B

- **Menus déroulants** des filtres (maison et natifs, « Tous types d'arme »…) passés à la charte, avec des **puces de choix** (décision du 16/12). Une partie disparaît ou change avec l'explorateur (C-A) : **traités en C2** avec lui (décision d'Ory du 19/12/2026, Clarify de la spec C1).
- **Texte de FA-RES-01** (le navigateur ne distingue pas une panne chez Bungie d'une coupure chez l'utilisateur) — décision d'Ory du 19/12 : « Impossible de joindre Bungie. Vérifiez votre connexion Internet ; si elle fonctionne, les serveurs de Bungie ont peut-être un souci. » Le complément (« Vos builds enregistrés restent disponibles. ») et l'action « Réessayer » ne changent pas.
- **Poignée verticale « LOAD-OUTS »** qui empiète sur le bord droit du panneau Résultat vers 1 050 px (Ory, 19/12 : « pas forcément un souci à ce stade »).
- **Blocage d'environ 20 s** au chargement de la page (déjà présent en 0.9.0). Sous la méthode, c'est un **bug** : fiche de diagnostic, cause prouvée, correctif limité à la cause (README de la méthode §6). Décision d'Ory du 19/12 : **dans C1**, diagnostic d'abord. **Diagnostic fait le 19/12** (`BUG-BLOCAGE-CHARGEMENT-2026-12-19.md`) : à chaque chargement, l'appli rouvre en mémoire les deux bases des données du jeu (347 + 343 Mo), d'un bloc (plus long blocage : 4,3 s ; ≈ 12,8 s cumulés connecté). Décision d'Ory du 19/12 : **C1 = anglais ouvert à la demande** + mesure de l'allègement des données ; **après le lot C** : allègement (sur chiffres), puis chantier « performance » (données en arrière-plan), avant ou avec le chantier smartphone.

### Hors du lot C (rappel)

- **Chantier smartphone** (barre du score sous Firefox Android, Optimiseur et Legendarium à 380 px) : chantier à part.
- **Article XIV « Ergonomie »** de la Constitution : après le lot C.
- **Nouvelles fonctionnalités** (souhait en vente, tri du coffre…) : après le chantier ergonomie.

## 3. Découpage (décision d'Ory du 19/12/2026 : « 3 versions »)

**Trois parties livrées l'une après l'autre**, du moins risqué au plus visible, chacune avec sa recette sur la préversion et sa version.

| Partie | Contenu | Pourquoi à cette place |
|---|---|---|
| **C1** | C-C (infobulle de perk, Clarity, Souhaits, ⑦) + C-E (FA-RES-01, poignée, blocage au chargement) — spec détaillée `SPEC-ERGONOMIE-LOT-C1-2026-12-19.md` | Pas de refonte d'écran : de la valeur vite, peu de risque. |
| **C2** | C-A (explorateur unique, navigation de la Forge) + C-B (optimiseur fusionné) + menus déroulants à la charte (C-E) | La vraie refonte : garde-fous des 20 recherches et des propositions identiques. |
| **C3** | C-D (présentation et aide) | En dernier : la présentation et l'aide montrent l'appli définitive. |

Chaque partie a sa **spec détaillée** (sous-lots, fichiers, textes exacts, critères), passée par Clarify et Checklist et validée par Ory avant son code ; ce document en est le cadre commun.

**Maquettes** (décision d'Ory du 19/12/2026) : les **nouveaux écrans** ont une maquette validée par Ory avant leur spec détaillée — infobulle de perk (C1), explorateur complet et compact, optimiseur fusionné (C2), présentation et menu d'aide (C3). Les simples finitions n'en ont pas.

**Ordre de travail de C1** : (1) inventaire des infobulles ⑦ et choix d'Ory — **fait le 19/12** ; (2) maquette de l'infobulle de perk — **validée le 19/12** (aperçu « option 1 », `apercus/infobulles-groupes-1-et-2.png`) ; (3) fiche de diagnostic du blocage de 20 s — **faite le 19/12**, correctif choisi (anglais à la demande) ; (4) spec détaillée de C1, Clarify, Checklist — **faits le 19/12** (`SPEC-ERGONOMIE-LOT-C1-2026-12-19.md`) ; **validée par Ory le 19/12**.

## 4. Règles communes à tout le lot

- **Aucune écriture chez Bungie** (Article II) : l'explorateur, l'optimiseur, l'aide et la présentation ne font que lire. Équiper, Appliquer en jeu, Transférer restent dans leurs fenêtres dorées actuelles, inchangés.
- **Score et exports inchangés** : aucun changement de scoring ; les exports (image, texte, PDF, JSON) restent identiques.
- **Données de l'utilisateur** (Article X) : aucune clé de stockage existante renommée ; toute mémoire nouvelle (présentation vue, version des nouveautés, réglages de l'explorateur) a sa **nouvelle clé**. Load-outs et Souhaits intacts.
- **Vouvoiement**, termes du jeu en français officiel, codes de défaut FA- pour toute erreur.
- **Charte** : boutons à équerres (`BoutonEquerre`, taille compacte), fenêtres à équerres, choix actif en cyan, actions en jeu dorées.
- **Site et `.exe`** : même comportement, sauf écart écrit dans la spec.
- **Tests d'interface** : tout écran nouveau ou modifié a son test, ajouté à `tests/ui/PORTE-RELEASE.txt` ; les 5 parcours restent verts.
- **Accessibilité** acquise aux lots A et B conservée : texte de 12 px minimum, cibles de 24 px, Échap, focus gardé dans les fenêtres, noms lus par les lecteurs d'écran.

## 5. Critères d'acceptation communs

1. Aucun score ne change (comparaison sur au moins 5 builds avec la version précédente).
2. Aucune écriture chez Bungie sans fenêtre dorée confirmée (compteur des tests à 0).
3. Load-outs, Souhaits et Mon Build d'un utilisateur de la version précédente sont retrouvés intacts.
4. Tests d'interface verts, dont ceux des écrans nouveaux ou modifiés.
5. Les critères propres à chaque partie sont dans sa spec détaillée.

## 6. Vérifications requises (remplies à chaque livraison)

- [ ] `npx tsc -b` : 0 erreur
- [ ] `npm run test:logique` : N/N suites, M/M contrôles
- [ ] `npm run build` : OK
- [ ] CI verte, y compris les tests d'interface (5 parcours, porte `PORTE-RELEASE.txt`)
- [ ] Diff limité au périmètre de la partie (Article V)
- [ ] Converge « Convergé » sur chaque PR avant le test d'Ory
- [ ] Validation chiffrée d'Ory (A-TESTER) consignée au DEVLOG

## 7. Clarifications (étape Clarify)

### Tour du 2026-12-19 (cadrage)
| # | Question | Réponse de l'utilisateur | Section mise à jour |
|---|---|---|---|
| 1 | Découpage du lot C (5 blocs) : 3 versions, 2 versions, ou tout en 0.11.0 ? | **3 versions** : C1 0.11.0 (perks + finitions), C2 0.12.0 (explorateur + optimiseur), C3 0.13.0 (aide + présentation) | en-tête, §3 |
| 2 | Maquettes à valider avant les specs détaillées ? | **Oui, pour les nouveaux écrans** (explorateur, optimiseur, aide et présentation, infobulle de perk) ; pas pour les finitions | §3 |
| 3 | Blocage d'environ 20 s au chargement : où le traiter ? | **Dans la 1re partie (C1)**, fiche de bug : diagnostic d'abord | §2 C-E, §3 |
| 4 | Texte de FA-RES-01 quand Bungie ne répond pas | **« Impossible de joindre Bungie. Vérifiez votre connexion Internet ; si elle fonctionne, les serveurs de Bungie ont peut-être un souci. »** | §2 C-E |
| 5 | Infobulles qui portent une vraie information (⑦) | **Inventaire puis choix** : Claude relève les cas et propose ; Ory choisit cas par cas | §2 C-C, §3 |

### Tour du 2026-12-19 (infobulles ⑦, après l'inventaire et l'aperçu)
| # | Question | Réponse de l'utilisateur | Section mise à jour |
|---|---|---|---|
| 1 | Effet des perks, mods, aspects, fragments (groupe 1) | **Option 1** : infobulle de perk de l'appli partout (aperçu validé) | §2 C-C, §3 |
| 2 | Raison d'un bouton grisé (groupe 2) | **Actuel** : raison au survol, inchangée | §2 C-C |
| 3 | Avertissements cachés (groupe 3) | **Texte visible** | §2 C-C |
| 4 | Marques « simulé », icônes, compléments (groupes 4 à 6) | **Garder + lexique** (C3) ; valeur réelle d'une stat ajustée écrite à côté | §2 C-C |

### Tour du 2026-12-19 (blocage au chargement, après la fiche de bug)
| # | Question | Réponse de l'utilisateur | Section mise à jour |
|---|---|---|---|
| 1 | Quelle piste de correctif, et dans quel ordre ? | **A (anglais à la demande) dans C1 + mesure de B ; puis B après le lot C (sur chiffres) ; puis C en chantier « performance », avant ou avec le chantier smartphone** | §2 C-E, §3, §9 |

Valeurs par défaut retenues sans question : numérotation des colonnes de Souhaits alignée sur Détails (« Colonne 1, 2, 3… ») ; « × Retirer des Souhaits » en bouton de la charte ; nouvelle clé de stockage pour toute mémoire nouvelle.

## 8. Checklist de la spec

À faire après le tour de Clarify (modèle `templates/CHECKLIST-spec.md`).

## 9. Risques et points d'attention

- **Explorateur unique** : il remplace quatre recherches et la barre de la Forge ; risque de régression élevé. Garde-fou des 20 recherches de référence, sous-lots courts, ancienne et nouvelle recherche jamais mélangées dans une même PR.
- **Optimiseur fusionné** : les deux outils n'ont pas le même calcul (`lib/forge/optimiseur*.ts` et `data/buildOptimizer.ts`) ; garde-fou des propositions identiques, mode par mode.
- **Présentation** : ses écrans décrivent l'appli ; elle doit venir après les changements d'écran, sinon elle sera fausse.
- **Blocage au chargement** : cause diagnostiquée (réouverture des deux bases des données du jeu) ; l'« anglais à la demande » de C1 ne supprime qu'une partie du blocage ; le reste attend l'allègement et le chantier « performance ».
- **Taille des PR** : au lot B, les PR les plus longues ont demandé plusieurs tours de relecture (B11 avait été découpé en 5 PR pour cette raison) ; viser des sous-lots courts.
