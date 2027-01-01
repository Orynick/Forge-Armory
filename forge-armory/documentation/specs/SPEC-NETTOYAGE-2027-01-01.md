# SPEC — nettoyage

**Date :** 2027-01-01
**Statut :** **validée** par Ory le 01/01/2027 (« go »). Analyze, Converge et Tasks faits par Claude le 01/01/2027 ; Clarify : « A » aux 5 questions (§7) ; Checklist passée (§8). Il reste un `[À CLARIFIER]` en N4b, qui laisse à Vibe le choix du composant visé, à justifier dans la PR avant de coder. Une fois validée, cette spec fait foi.
**Branches :** branche d'intégration **`draft-nettoyage`**, créée sur `main` = `a0acc79` le 01/01/2027 (demande d'Ory). Une branche et une PR par sous-lot vers `draft-nettoyage` (`draft-nett-<n>-<slug>`, tableau §3.0). Une seule PR finale vers `main` après la recette d'Ory. Captures de relecture : branche `captures`, dossier `pr-NNN/`.
**Version de l'appli à la rédaction :** 0.13.0 (`main` = `a0acc79`, tag `v0.13.0` sur `538a996`).
**Version visée :** **0.13.1** (`0.13.1-provisoire` pendant la recette), décision d'Ory du 01/01/2027 (Q5 = A). Justification à écrire au DEVLOG : version corrective, car rien ne change pour le joueur ; le code mort est retiré et les tests visent les vrais composants.
**Codeur :** Vibe. **Relecture et Converge :** Claude. **Recette :** Ory, sur un `.exe` fabriqué depuis `draft-nettoyage`. Il n'y a pas de préversion Netlify pour cette branche.
**Références :**
- TODO, section « 🧽 Nettoyage » (décision d'Ory du 29/12/2026 : le Nettoyage passe juste avant le chantier « performance », pour mesurer la vitesse sur un code propre) ;
- décision d'Ory du 31/12/2026 : le Nettoyage passe avant l'allègement des données du jeu, qui sera décidé dans le chantier « performance » sur une mesure neuve ;
- fiche `BUG-BLOCAGE-CHARGEMENT-2026-12-19.md` §1.5.

---

## 0. Mode d'emploi pour le codeur

1. **Ordre imposé** : N1, N2, N3, N4a, N4b (5 PR), N4c, N5, dans l'ordre du tableau §3.0, **une PR à la fois**, chacune partie de `draft-nettoyage` à jour. N0 (préparation), N6 (documentation) et N7 (livraison) sont faits par Claude.
2. **Rien ne change pour le joueur.** Aucun texte visible, aucun écran, aucun score, aucune donnée enregistrée ne change. Si une suppression change quoi que ce soit à l'écran, **arrêtez-vous** et signalez-le dans la PR.
3. **Avant chaque suppression, prouvez que le code est mort** :
   - recherchez son nom dans tout le dépôt (`src/`, `tests/`, `scripts/`, `electron/`, `data/`), y compris les tests qui **lisent le texte** d'un fichier (`readFileSync`, `lire(...)` dans les `.py`) ;
   - collez le résultat de la recherche dans la PR.
4. **Numéros de ligne indicatifs** : retrouvez l'endroit par le texte cité. S'il est introuvable, arrêtez-vous et signalez-le.
5. **Ne jamais affaiblir une assertion de test.** Un contrôle qui ne porte **que** sur un fichier supprimé est retiré, nommé un par un dans la PR, avec sa raison. Un contrôle qui porte aussi sur du code vivant garde la partie vivante.
6. **Commentaires** : un fichier supprimé n'a pas de commentaire. Dans un fichier modifié, le commentaire bilingue habituel : `// FR : ⚠️ RETIRÉ (JJ/MM/AAAA, nettoyage, N<n>) - …` puis `// EN: …`.
7. **Hors périmètre interdit** (Article V), sauf justification écrite dans la PR.
8. Tant qu'un `[À CLARIFIER]` touche votre sous-lot, **ne codez pas cette partie**.

---

## 1. Objectif

**Que le code de l'appli ne contienne plus que ce qui sert, et que les tests protègent les vrais chemins de l'appli, avant de mesurer sa vitesse.**

### 1.1 Ce que le joueur gagne

Rien de visible. Le gain est indirect :
- un code plus léger à relire et à mesurer pour le chantier « performance » ;
- des tests qui cassent si un vrai écran casse. Aujourd'hui, une partie protège un composant que l'appli n'affiche plus (§1.2, constat 3).

### 1.2 Analyze — relevé de Claude du 01/01/2027 sur `main` = `a0acc79`

**Méthode** :
- graphe des imports depuis `src/main.tsx`, `electron/` et `vite.config.ts` (l'appli), depuis `tests/` (les tests), et depuis `scripts/` et `data/` ;
- recherche de chaque `export` de `src/` dans tout le dépôt ;
- classes CSS cherchées dans `src/`.

L'outil n'est pas commité. Les résultats sont à revérifier par Vibe, selon la règle §0.3.

| # | Constat | Traitement |
|---|---|---|
| 1 | **8 fichiers de `src/` ne sont importés par rien** : `ListeResultatsMasques.tsx` (ancienne recherche du Manifest, morte depuis C2), `PastilleConnexion.tsx` et `BlocConnexion.css` (ancien bloc Connexion, retiré en B4), `PanneauTriomphes.tsx` et `VitrineSoloFlawless.tsx` (« Solo sans mourir », retiré de l'affichage en A9), `lib/dim/apiKey.ts` et `lib/dim/export.ts` (ancien export vers DIM, plus appelé par aucun écran). Le 8ᵉ, `vite-env.d.ts`, est un fichier de types normal : il reste. | N1 ; « Solo sans mourir » en N3 (Q1 = A : supprimé) |
| 2 | **13 exports ne servent nulle part** (ni dans l'appli, ni dans les tests). 9 sont indépendants : `EMBLEME_VIEWBOX` (`data/emblemeForgeArmory.ts`), `sourceObjetParHash` (`data/sourceObjet.ts`), `localiserObjet` (`lib/bungie/equiper.ts`), `styleChamp` et `couleurRaretePiece` (`lib/forge/stylesListes.ts`), `obtenirIndexInversePerksEnCache` (`lib/manifest/perkSource.ts`), et dans `lib/manifest/doctrine.ts` : `obtenirDiagnosticAntiChampion`, `obtenirDiagnosticCapaciteFragments`, `trouverIndexSocketPourPlug`, `obtenirDiagnosticArtefactManifest`, `obtenirDiagnosticStatsArmure`. Les fonctions de diagnostic n'ont plus aucun bouton ; les drapeaux du registre `diagnosticsArchives.ts` appellent d'autres fonctions et ne changent pas. Les 2 derniers (`chercherTriomphesFlawless`, `obtenirDefinitionTriompheBrute`, `lib/manifest/search.ts`) ne servaient qu'à « Solo sans mourir ». | N2 ; les 2 derniers en N3 |
| 3 | **`SelecteurInventaire.tsx` (1 386 lignes) n'est plus affiché par l'appli** depuis C2 (« Trouver un objet » l'a remplacé). Seule sa fonction `contenuResumePiece` sert encore (`ResumeBuild.tsx`). Mais **5 pages d'essai le montent encore**, et **jusqu'à 14 séries d'interface** passent par elles, dont le parcours « équiper » (`parcours-equiper`, un des 5 parcours lancés à chaque envoi). Une partie de ces tests vérifie donc un composant que le joueur ne voit plus. Certaines séries de `entree-inventaire.tsx` n'utilisent peut-être que la fenêtre Détails montée directement (`?modele`, `?fenetre=…`) : Vibe le vérifie série par série en N4b. | N4a, N4b, N4c (Q2 = A : dans ce chantier) |
| 4 | **Règles CSS mortes** dans `index.css` : `.pilier-carte--connexion` et ses 9 règles (ancien bloc Connexion), et `.barre-pret-ligne` (utilisée seulement par une règle `.app-shell .barre-pret-ligne`). | N1 |
| 5 | **2 séries d'interface vertes ne sont pas dans la porte** de release : `forge-souhaits` (C2-5b) et `transfert-details` (C2-6a). 2 autres sont des outils de mesure, pas des tests : `mesure-a11` et `infobulle-captures`. | N5 |
| 6 | **Documentation** : `documentation/GITIGNORE-A-AJOUTER.txt` est déjà entièrement appliqué dans `.gitignore`. `documentation/tests/` contient l'archive des tests validés du 27/09/2026 et deux anciennes listes (revenues avec la récupération du 07/11/2026), alors qu'Ory avait fait supprimer cette archive le 14/10/2026. | N6 (Q4 = A : supprimé) |
| 7 | **Déjà propre** : `public/` (180 fichiers, tous utilisés) ; variables et paramètres inutilisés (`noUnusedLocals` et `noUnusedParameters` sont déjà actifs dans `tsconfig`) ; aucune page d'essai orpheline. | — |
| 8 | **215 exports ne servent que dans leur propre fichier** (le mot `export` est en trop). | **Hors périmètre** : le diff serait large pour un gain nul |
| 9 | **Gros fichiers** (`doctrine.ts` 3 066 lignes, `ResumeBuild.tsx` 1 173, `search.ts` 1 073…) et **alertes du build** (morceau `index` de 2,26 Mo, `legendarium/modele.ts` importé de deux façons). | **Hors périmètre** : chantier « performance », après sa mesure (Q3 = A) |

### 1.3 Renvoyé à plus tard

- Les découpages de gros fichiers et les alertes du build : chantier « performance » (Q3 = A).
- L'audit de conformité ergonomique (Article XIV.5) : chantier à part, TODO §0 bis.
- Les branches anciennes et leurs PR (#26, #45, #47, #60, `test`) : gardées telles quelles (décision d'Ory du 31/12/2026).

---

## 2. Comportement attendu

**Pour le joueur : identique.** Les critères §5 le vérifient. Chaque sous-lot ci-dessous dit ce qui part et ce qui est adapté.

### 2.1 N1 — fichiers et règles CSS morts

- **Supprimer** :
  - `src/components/ListeResultatsMasques.tsx` ;
  - `src/components/PastilleConnexion.tsx` et `src/components/BlocConnexion.css` ;
  - `src/lib/dim/apiKey.ts` et `src/lib/dim/export.ts` (le dossier `src/lib/dim/` disparaît).
- **`src/index.css`** : supprimer les règles `.pilier-carte--connexion …` (vers les lignes 275 à 301) et la règle `.app-shell .barre-pret-ligne` avec son commentaire (vers la ligne 377). Si une de ces règles sert encore, **arrêtez-vous** : le relevé de Claude ne l'a pas trouvée.
- **Tests à adapter** :
  - `tests/logique/cablage-durcissement-sec.test.ts` : la lecture de `src/lib/dim/apiKey.ts` (vers la ligne 31) et le contrôle « CÂBLAGE : dim/apiKey.ts passe la clé DIM par le stockage chiffré » (vers la ligne 70) sont retirés, car le fichier n'existe plus. Le commentaire d'en-tête (point 5) ne cite plus que `oauth.ts`. Les autres contrôles ne changent pas.
  - `tests/ui/faux/oauth.ts` : le commentaire qui cite `dim/apiKey.ts` est mis à jour, sans changer le code.
- **Article X** : la clé DIM éventuellement présente dans le stockage d'un joueur n'est plus lue. Elle n'est ni renommée ni effacée, et reste inerte.

### 2.2 N2 — exports jamais utilisés

Supprimer les 9 fonctions et constantes du constat 2, chacune **avec** ce qui ne servait qu'à elle :
- une fonction d'aide privée ;
- un import devenu inutile (`tsc -b`, avec `noUnusedLocals`, le signale).

Rien d'autre dans ces fichiers.

### 2.3 N3 — « Solo sans mourir » (Q1 = A : supprimé)

Ce qu'on retire :
- supprimer `src/components/PanneauTriomphes.tsx` et `src/components/VitrineSoloFlawless.tsx` ;
- supprimer `lireTriomphesSoloFlawless` et `EtatTriomphe` de `lib/bungie/triomphes.ts`, s'ils ne servent qu'à eux ;
- supprimer `chercherTriomphesFlawless` et `obtenirDefinitionTriompheBrute` de `lib/manifest/search.ts` ;
- **`IconeCrane.tsx` reste**, car `VueAccomplissements.tsx` l'utilise.

Tests à adapter (la partie vivante est gardée) :
- `tests/ui/vue-carriere.py` (vers la ligne 30) : on garde « la page Accomplissements n'affiche pas la vitrine » et on retire « `VitrineSoloFlawless` est dans `PanneauTriomphes.tsx` » ;
- `tests/ui/vue-accomplissements.py` (vers les lignes 28 et 29) : même traitement ;
- `tests/logique/cablage-forge.test.ts` (vers les lignes 112 et 113) : le contrôle « n'affiche PLUS la vitrine » reste tel quel.

### 2.4 N4 — `SelecteurInventaire` (Q2 = A : dans ce chantier)

**N4a — déplacer ce qui sert.**
- Nouveau fichier `src/components/resumePiece.tsx`, qui reçoit `texteSurvol` et `contenuResumePiece` **à l'identique**, avec les imports dont elles ont besoin.
- `ResumeBuild.tsx` importe `contenuResumePiece` depuis ce fichier.
- `SelecteurInventaire.tsx` réexporte les deux fonctions depuis `./resumePiece`, pour que les pages d'essai compilent encore jusqu'à N4c.
- Rendu identique, aucun test changé.

**N4b — les pages d'essai passent sur les vrais composants.** Une PR par page d'essai, dans cet ordre (le plus utilisé en dernier) :

| Page d'essai | Séries concernées | Vrai composant visé |
|---|---|---|
| `entree-infobulle-poids.tsx` | `infobulle-poids` | `ExplorateurCompact` (« Trouver un objet ») |
| `entree-fenetre-au-dessus.tsx` | `fenetre-au-dessus` | `ExplorateurCompact` |
| `entree-infobulle-build-analyzer.tsx` | `infobulle-build-analyzer`, `infobulle-captures` | `ExplorateurCompact` à la place de `SelecteurInventaire` ; `ResumeBuild` et `Souhaits` inchangés |
| `entree-parcours.tsx`, parcours `equiper` | `parcours-equiper` | `ResumeBuild` (Mon Build), là où « Équiper » existe dans l'appli, avec la vraie confirmation dorée |
| `entree-inventaire.tsx` | `aide`, `detail-popup`, `faconnee-listes`, `infobulle-captures`, `infobulle-perk`, `saisons`, `simulation-mods-fenetres`, `transfert-details`, `transfert`, `trouver-objet` | `ExplorateurCompact`. Les boutons « Aller à A / B / inconnu » imitaient l'ancien passage de la recherche du Manifest vers l'inventaire ; ils deviennent une saisie dans le vrai champ de recherche. |

Règles de N4b :
- **Chaque contrôle existant retrouve son équivalent** sur le vrai composant. La PR contient un **tableau de correspondance** contrôle par contrôle : ancien libellé, nouveau libellé, ce qui est vérifié. Le nombre de contrôles de chaque série ne baisse pas.
- **Un contrôle qui ne peut pas être transposé** (comportement propre à l'ancien composant, qui n'existe plus dans l'appli) est listé à part, avec sa raison. Claude tranche à la relecture.
- **Les fausses données** (`fixtures/fauxManifest`, `faux/bungie`) ne changent pas. Une donnée ajoutée pour le vrai composant est signalée.
- **Les paramètres d'URL des pages d'essai** (`?partage`, `?modele`, `?fenetre=a2`, `?aide=1`, `?casquechatoyant`, `?saisons`…) gardent leur rôle.
- `[À CLARIFIER : si une série ne peut pas atteindre la fenêtre Détails par `ExplorateurCompact` avec les fausses données, Vibe propose `InventaireArmes` ou `InventaireArmures` (Forge › Inventaire) dans la PR, avant de coder.]`

**N4c — supprimer `SelecteurInventaire.tsx`**, une fois qu'aucune page d'essai ne l'importe. Dans `tests/logique/` :
- `cablage-forge.test.ts`, `charte.test.tsx`, `use-transfert.test.ts` et `legendarium-acceptation.test.ts` lisent son texte. Chaque contrôle qui ne portait que sur lui est retiré et nommé ; s'il portait sur un comportement encore vivant ailleurs, il est reporté sur le vrai composant.
- `TODO §30` (le commentaire de `entree-inventaire.tsx`) disparaît avec lui.

### 2.5 N5 — la porte de release

- `tests/ui/PORTE-RELEASE.txt` : ajouter `forge-souhaits` et `transfert-details`, après les avoir vus verts sur la CI de la PR.
- `tests/README.md` : une ligne qui dit que `mesure-a11` et `infobulle-captures` sont des **outils de mesure**, pas des tests de la porte.

### 2.6 N6 — documentation (Claude)

- Supprimer `documentation/GITIGNORE-A-AJOUTER.txt`.
- Supprimer `documentation/tests/` (3 fichiers ; Q4 = A). L'historique des validations reste dans le CHANGELOG et le DEVLOG.
- TODO :
  - la section « 🧽 Nettoyage » est vidée de ce qui est fait ;
  - les découpages et les alertes du build passent au chantier « performance » ;
  - la ligne « déplacer `contenuResumePiece` » disparaît.

---

## 3. Périmètre

### 3.0 Découpage en sous-lots

| Sous-lot | Branche | Contenu | Par |
|---|---|---|---|
| **N0** préparation | commit sur `draft-nettoyage` | cette spec ; ligne INDEX ; DEVLOG ; TODO (ménage des PR et branches confié à Vibe) ; version `0.13.1-provisoire` ; section `## v0.13.1` du `CHANGELOG.md` (exigée par `nouveautes.test.ts` dès que la version change ; texte de « Les nouveautés », relu par Ory à la recette) | Claude |
| **N1** fichiers et CSS morts | `draft-nett-1-fichiers-morts` | §2.1 | Vibe |
| **N2** exports morts | `draft-nett-2-exports-morts` | §2.2 | Vibe |
| **N3** « Solo sans mourir » | `draft-nett-3-solo` | §2.3 | Vibe |
| **N4a** `resumePiece.tsx` | `draft-nett-4a-resume-piece` | §2.4 N4a | Vibe |
| **N4b** pages d'essai | `draft-nett-4b-<page>` (5 PR) | §2.4 N4b | Vibe |
| **N4c** suppression | `draft-nett-4c-selecteur` | §2.4 N4c | Vibe |
| **N5** porte | `draft-nett-5-porte` | §2.5 | Vibe |
| **N6** documentation | commit sur `draft-nettoyage` | §2.6 | Claude |
| **N7** livraison | `draft-nett-7-livraison` | version `0.13.1`, date de la section `## v0.13.1`, A-TESTER, INDEX, DEVLOG, PR finale | Claude |

### 3.1 Dans le périmètre (fichiers)

- **N1** :
  - supprimés : `src/components/ListeResultatsMasques.tsx`, `PastilleConnexion.tsx`, `BlocConnexion.css`, `src/lib/dim/apiKey.ts`, `src/lib/dim/export.ts` ;
  - modifiés : `src/index.css`, `tests/logique/cablage-durcissement-sec.test.ts`, `tests/ui/faux/oauth.ts` (commentaire) ; `tests/logique/charte.test.tsx` (ajout du 01/01/2027, relecture de la PR #178 : le contrôle « au moins 4 fichiers .css lus » devient la vérification, par leur nom, des 3 fichiers de style restants).
- **N2** : `src/data/emblemeForgeArmory.ts`, `src/data/sourceObjet.ts`, `src/lib/bungie/equiper.ts`, `src/lib/forge/stylesListes.ts`, `src/lib/manifest/perkSource.ts`, `src/lib/manifest/doctrine.ts`.
- **N3** :
  - supprimés : `src/components/PanneauTriomphes.tsx`, `VitrineSoloFlawless.tsx` ;
  - modifiés : `src/lib/bungie/triomphes.ts`, `src/lib/manifest/search.ts`, `tests/ui/vue-carriere.py`, `tests/ui/vue-accomplissements.py`.
- **N4a** :
  - nouveau : `src/components/resumePiece.tsx` ;
  - modifiés : `src/components/ResumeBuild.tsx`, `SelecteurInventaire.tsx`.
- **N4b** : les 5 pages d'essai du tableau §2.4 et les scripts `.py` des séries concernées ; si besoin, une donnée dans `tests/logique/fixtures/`, signalée.
- **N4c** :
  - supprimé : `src/components/SelecteurInventaire.tsx` ;
  - modifiés : `tests/logique/cablage-forge.test.ts`, `charte.test.tsx`, `use-transfert.test.ts`, `legendarium-acceptation.test.ts`.
- **N5** : `tests/ui/PORTE-RELEASE.txt`, `tests/README.md`.
- **N0, N6, N7** : `documentation/specs/`, `documentation/GITIGNORE-A-AJOUTER.txt`, `documentation/tests/`, `TODO.md`, `DEVLOG.md`, `CHANGELOG.md`, `package.json`, `package-lock.json`.

### 3.2 Hors périmètre (explicite — Article V)

- **Tout comportement visible** : textes, écrans, styles, score (Article I), exports, données enregistrées (Article X).
- Les **découpages** de gros fichiers et les **alertes du build** (chantier « performance »).
- Les 215 `export` en trop (constat 8).
- `electron/`, la CSP, `netlify.toml`, `.github/`.
- Les **identifiants protégés** (Article X) : aucune clé de stockage renommée, ajoutée ni effacée.
- Les branches anciennes et leurs PR.

---

## 4. Règles métier et contraintes

- **Article I** : aucun changement de score.
- **Article II** : aucune écriture chez Bungie. N4b fait passer `parcours-equiper` par le vrai bouton « Équiper » de Mon Build : on y vérifie toujours **0 écriture avant la confirmation dorée**.
- **Article III** : pas de logique nouvelle. Les suites existantes restent vertes, sans contrôle affaibli (§0.5).
- **Article V** : un sous-lot = son périmètre §3.1. Les fichiers communs (DEVLOG, TODO, INDEX) sont fusionnés, jamais écrasés.
- **Article VIII** : aucune dépendance nouvelle.
- **Article IX** : la porte gagne 2 séries (N5) ; les 5 parcours restent verts, et le parcours « équiper » passe par le vrai bouton de Mon Build après N4b.
- **Article X** : aucune clé de stockage nouvelle, renommée ni effacée (la clé DIM devient inerte, §2.1).

## 4 bis. Conformité ergonomique (Article XIV)

**Sans objet : aucun écran touché.** Les règles CSS supprimées en N1 ne s'appliquent à aucun élément affiché. Les captures avant / après de N1 le montrent.

---

## 5. Critères d'acceptation (testables)

**Pour chaque sous-lot (CI)**
1. `npx tsc -b` : 0 erreur ; `npm run test:logique` : toutes les suites vertes, et le nombre de contrôles ne baisse que des contrôles nommés dans la PR ; `npm run build` OK.
2. La porte d'interface et les 5 parcours sont verts.
3. **Le bundle ne grossit pas** : la taille de `dist/assets/index-*.js` est notée avant et après dans la PR.
4. Captures avant / après identiques pour N1 et N3, sur Build Analyzer, Compte › Connexion et Compte › Accomplissements, à 1 150 px.

**N4b**
5. Le tableau de correspondance est complet, et le nombre de contrôles de chaque série ne baisse pas.
6. `parcours-equiper` : « Équiper » est cliqué dans Mon Build, la fenêtre dorée s'ouvre, et il n'y a **aucune écriture** tant que la confirmation n'est pas cliquée.

**Fin du chantier**
7. Plus aucun fichier de `src/` n'est importé par rien. La recherche est refaite par Claude.
8. Plus aucune page d'essai n'importe un composant que l'appli n'affiche pas.

**Recette d'Ory** (A-TESTER-0.13.1, sur le `.exe`)
9. Un tour rapide de l'appli : Build Analyzer (« Trouver un objet », Mon Build, Équiper jusqu'à la fenêtre dorée, puis Annuler), Forge, Load-outs, Legendarium, Compte, aide. Tout est comme en 0.13.0.

---

## 6. Vérifications requises (à chaque sous-lot et à la livraison)

- [ ] `npx tsc -b` : 0 erreur
- [ ] `npm run test:logique` : N/N suites, M/M contrôles (contrôles retirés nommés)
- [ ] `npm run build` : OK ; taille du bundle avant / après
- [ ] CI verte (porte `PORTE-RELEASE.txt` et 5 parcours)
- [ ] Recherche de chaque nom supprimé, collée dans la PR (§0.3)
- [ ] `git diff origin/draft-nettoyage...HEAD --stat` limité au périmètre du sous-lot (Article V)
- [ ] Captures avant / après (N1, N3), dans la branche `captures`, dossier `pr-NNN/`, poussées dès l'ouverture de la PR
- [ ] Converge « Convergé » avant le test d'Ory ; validation chiffrée d'Ory consignée au DEVLOG ; ligne INDEX ; version dans `package.json` (PR de livraison)

---

## 7. Clarifications (étape Clarify)

### Tour du 2027-01-01 — réponses d'Ory le 01/01/2027 : « A » aux 5 questions

| # | Question | Réponse | Touche |
|---|---|---|---|
| Q1 | « Solo sans mourir » (retiré de l'affichage en A9) : on garde le code ? | **A** : supprimé ; le code reste dans l'historique de Git | §2.3, N3 |
| Q2 | Les séries de tests (jusqu'à 14, dont le parcours « équiper ») qui passent par `SelecteurInventaire` | **A** : dans ce chantier, elles passent sur les vrais composants (N4b, 5 PR), puis le fichier est supprimé (N4c) | §2.4, N4 |
| Q3 | Les découpages des gros fichiers et les alertes du build | **A** : au chantier « performance », sur sa mesure | §1.3, §3.2 |
| Q4 | `documentation/tests/` (archive du 27/09/2026, revenue le 07/11/2026) | **A** : supprimé (décision du 14/10/2026 confirmée) | §2.6, N6 |
| Q5 | La version | **A** : 0.13.1, avec son tag, son `.exe` et une recette rapide | en-tête, N7 |

---

## 8. Checklist de la spec

Résultat de `templates/CHECKLIST-spec.md`, passé par Claude le 01/01/2027 après le tour de Clarify.

**Complétude** — [x] objectif côté joueur (§1 : rien de visible, gain indirect dit) · [x] chaque sous-lot a ses critères (§5 : 1 à 4 pour tous, 5 et 6 pour N4b, 7 et 8 en fin de chantier, 9 en recette) · [x] cas limites : code lu par un test (§0.3), contrôle non transposable (§2.4), règle CSS encore utilisée (§2.1) · [x] site et `.exe` : même code, recette sur le `.exe` · [x] hors périmètre explicite (§3.2).
**Clarté** — [x] chaque fichier supprimé ou modifié est nommé · [x] aucun texte affiché nouveau · [x] noms des composants, séries et pages d'essai repris du dépôt.
**Cohérence** — [x] chaque fichier de §2 est dans §3.1 · [x] numéros de sous-lots et branches identiques en §0, §3.0, §3.1 · [x] les réponses du §7 sont reportées dans le texte (§1.2, §2.3, §2.4, §2.6, en-tête).
**Constitution** — [x] Article I (aucun score touché) · [x] Article II (0 écriture avant confirmation, vérifié dans `parcours-equiper` sur le vrai bouton) · [x] Article III (aucun contrôle affaibli, retraits nommés) · [x] Article V (périmètre par sous-lot) · [x] Article VIII (aucune dépendance) · [x] Article X (aucune clé touchée ; clé DIM inerte) · [x] Article XIV (section « Conformité ergonomique » : sans objet, justifié).
**Testabilité** — [x] taille du bundle notée à chaque PR · [x] tableau de correspondance des contrôles en N4b · [x] recherche de chaque nom supprimé collée dans la PR · [x] recherche finale du code mort refaite par Claude (critère 7).

---

## 9. Risques et points d'attention

- **N4b est le gros morceau** : jusqu'à 14 séries, dont le parcours « équiper ». Le risque est de perdre un contrôle en route, sans que personne le voie. D'où le tableau de correspondance obligatoire, une PR par page d'essai, et la règle « le nombre de contrôles ne baisse pas ».
- **Un code « mort » peut être lu par un test** qui vérifie le texte d'un fichier. D'où la recherche dans tout le dépôt avant chaque suppression (§0.3).
- **`doctrine.ts`** : les 5 fonctions retirées sont longues. Vérifier qu'aucune autre fonction du fichier ne les appelait (le relevé n'a rien trouvé).
- **Le chantier « performance »** viendra juste après : la taille du bundle notée à chaque PR (critère 3) lui sert de point de départ.
