# BUG — blocage-chargement

**Étape :** Bug fix (diagnostiquer → corriger → tester) — README de la méthode §6.
**Fichier cible :** `documentation/bugs/BUG-BLOCAGE-CHARGEMENT-2026-12-19.md`.
**Date du signalement :** 2026-12-18 — **Signalé par :** Claude, en recette du lot B (page figée environ 20 s au chargement) ; présent aussi sur le site public 0.9.0.
**Version concernée :** 0.10.0 (site public, `main` = `d1d2695`) ; même comportement en 0.9.0 et sur la préversion. Site ; `.exe` non mesuré (même code).
**Statut :** **corrigé** (tests et CI verts ; mesure après correctif par Claude et retour A-TESTER d'Ory encore ouverts, donc pas « vérifié »). Correctif décidé par Ory le 19/12/2026 (§1.4) : piste A dans **C1**, B après mesure, C en chantier « performance ».

---

## 1. Diagnostiquer

### 1.1 Symptôme

> Recette du 18/12/2026 : au chargement de la page, l'appli ne répond plus pendant environ 20 s (les clics ne font rien, l'onglet est « figé »). Même chose sur le site public 0.9.0 : pas une régression du lot B.

### 1.2 Reproduction et mesures (19/12/2026, Chrome d'Ory, Windows, site public 0.10.0)

Mesures faites en lecture seule avec les outils du navigateur (« tâches longues » et « images d'animation longues » : périodes où la page ne peut rien faire d'autre). Données du jeu déjà en cache sur l'appareil.

| Cas | Durée cumulée des blocages | Plus long blocage d'un seul tenant | Où |
|---|---|---|---|
| Déconnecté, rechargement | **≈ 7 s** | **4,3 s** | juste après la lecture des données du jeu dans le stockage du navigateur (IndexedDB) |
| Retour de la connexion Bungie | ≈ 8,5 s | 1,2 s (+ plusieurs de ≈ 1 s) | idem, plus le traitement des réponses de Bungie |
| **Connecté, rechargement (cas d'Ory)** | **≈ 12,8 s sur les 20 premières secondes** | **4,3 s**, puis **2,9 s**, **1,9 s**, 0,9 s, 0,8 s | voir ci-dessous |

Chronologie du rechargement connecté (en secondes depuis l'ouverture de la page) :
- 0,7 → 2,1 : premières lectures chez Bungie (compte) ; 2,1 → 2,2 : moteur SQLite (`sql-wasm`) chargé.
- **3,0 → 7,3 : blocage de 4,3 s**, juste après la lecture du fichier des données du jeu **français** dans IndexedDB.
- 7,6 → 12,2 : plusieurs blocages (0,9 s ; 0,8 s ; 1,9 s), tous **dans la suite d'une lecture IndexedDB** (attribution du navigateur : `IDBRequest.onsuccess`) : relecture des index de recherche et de l'index des perks.
- 2,1 → 7,0 et 8,6 → 14,9 : lectures de l'inventaire chez Bungie (5 à 6 s de réseau chacune : **ne bloquent pas** la page, mais retardent « Inventaire chargé »).
- **15,3 → 18,3 : blocage de 2,9 s** (ouverture probable des données du jeu **anglaises**, ou traitement de l'inventaire reçu à 14,9).
- Ensuite, petits blocages (< 0,5 s).

Taille de ce que l'appli relit à **chaque** chargement (stockage du navigateur, base `d2-build-analyzer`) :

| Donnée | Taille |
|---|---|
| Données du jeu françaises (`sqlite_fr_v2`) | **347 Mo** |
| Données du jeu anglaises (`sqlite_en_v2`) | **343 Mo** |
| Index des perks (`perkSource_fr_…`) | 79 millions de caractères (JSON) |
| Index de recherche (6 entrées `search_v3_…`) | non mesuré |

Essais isolés, dans la même page (lecture seule) : lire le fichier français dans IndexedDB = **0,5 s** ; en faire une copie en mémoire = **0,2 s** ; relire et décoder l'index des perks = **0,3 + 0,6 s**.

### 1.3 Cause

- **Cause retenue (très probable) :** à chaque chargement, l'appli **rouvre en mémoire les deux bases SQLite complètes** (347 + 343 Mo) avec `new SQL.Database(new Uint8Array(cacheBrut))` (`src/lib/manifest/download.ts`, ≈ l. 325, branche « Données du jeu à jour »). Cette ouverture est **synchrone** : le moteur SQLite (WebAssembly) agrandit sa mémoire et y recopie tout le fichier, et la page ne peut rien faire pendant ce temps. Elle est appelée pour le français puis pour l'anglais par `chargerLangues` (`src/components/RechercheManifest.tsx`, ≈ l. 215–270), avec, entre les deux, la relecture des index de recherche (`indexerManifest`, `src/lib/manifest/search.ts`) et de l'index des perks (`construireIndexInversePerks`, `src/lib/manifest/perkSource.ts`).
- **Preuve :** le blocage de 4,3 s commence juste après la lecture du fichier français et se produit **à l'identique connecté ou déconnecté** (il ne dépend pas du compte) ; il est bien plus long que la lecture (0,5 s) et la copie (0,2 s) du même fichier mesurées à part : le reste est l'ouverture par SQLite. Le relevé `DUREES_DERNIER_CHARGEMENT` du code (étapes « ouverture (FR) », « ouverture (EN) », « indexation… »), visible en mode diagnostic, doit confirmer les chiffres : **à relever avant le correctif** (§2).
- **Hypothèses écartées :** le réseau (les lectures chez Bungie durent 5–6 s mais ne bloquent pas la page) ; l'affichage (React) : petits blocages seulement (< 0,5 s) ; la relecture de l'index des perks : ≈ 0,9 s, réelle mais secondaire.

### 1.4 Périmètre du correctif — pistes à décider par Ory

| Piste | Gain attendu | Coût et risque |
|---|---|---|
| **A. Anglais à la demande** : ne rouvrir les données anglaises qu'à la première recherche en anglais (message « Préparation de l'anglais… ») | supprime l'ouverture anglaise et ses index à chaque chargement (probablement le blocage de 2,9 s et une partie des autres) ; ≈ 343 Mo de mémoire en moins | petit changement dans `RechercheManifest.tsx` ; la recherche bilingue attend quelques secondes la première fois |
| **B. Données du jeu allégées** : ne garder en cache que les tables utilisées par l'appli | ouverture française plus courte (proportionnelle à la taille gardée) | à mesurer d'abord (taille par table) ; nouveau format de cache (nouvelle clé, Article X) |
| **C. SQLite en arrière-plan** (« Web Worker ») | plus aucun blocage | refonte de tous les accès aux données du jeu : **hors C1** |

**Décision d'Ory (19/12/2026), sur recommandation de Claude — ordre A, puis B, puis C (chaque piste reste utile après la suivante) :**
- **C1** : **piste A** (anglais à la demande) + **mesure** de la piste B (taille par table, durée d'ouverture attendue), sans rien changer à l'appli.
- **Après le lot C** : **piste B**, décidée sur les chiffres de la mesure ; puis **piste C** en **chantier « performance »** à part, avec sa spec, **avant ou avec le chantier smartphone** (les téléphones bloquent encore plus longtemps), testé de près sur le `.exe` et sur téléphone.
**Trivial au sens du README §5 ?** Non (comportement visible, données du jeu) → sous-lot de C1, branche + PR + `CHECKLIST-livraison.md`.

## 2. Corriger

### Preuves rouges C1-5 (21/12/2026, base `5b54515`, sans correctif)

- `tests/logique/demarrage-manifest.test.ts` : **16/27 contrôles** ; les 11 échecs sont les anciennes décisions PC qui chargent/retéléchargent EN ou ne chargent pas FR seul. Téléphone inchangé et vert.
- `tests/logique/anglais-a-la-demande.test.ts` : **0/11 contrôles exécutés** ; la compilation échoue car `src/lib/manifest/anglaisALaDemande.ts` n'existe pas encore (`Could not resolve`).
- `tests/ui/manifest-demarrage.py` : **17/26 contrôles** sur les fausses bases FR/EN distinctes ; les 9 échecs prouvent le chargement EN au démarrage, l'absence de préparation à la première recherche et l'absence de nouvel essai après échec. Le mot anglais trouve déjà son objet dans l'ancien chemin FR+EN, ce qui valide la fixture.
- Journaux locaux : `/tmp/c1-5-rouge-demarrage.log`, `/tmp/c1-5-rouge-anglais.log`, `/tmp/c1-5-rouge-ui.log`. Ces compteurs utilisent uniquement les doubles de test, pas le compte ni le Chrome d'Ory.

- [ ] Relevé `DUREES_DERNIER_CHARGEMENT` avant correctif (mode diagnostic) consigné ici — **Claude, Chrome d'Ory**
- [x] Test qui reproduit d'abord (au démarrage, les données anglaises ne sont pas ouvertes tant qu'aucune recherche n'est faite), constaté rouge : **16/27 logique démarrage, 0/11 nouvelle suite (module absent), 17/26 UI** sur `5b54515`
Correctif C1-5 : `decider` ne décide plus que du français sur PC comme sur téléphone ; la nouvelle fabrique sans interface `anglaisALaDemande.ts` partage/mémorise la promesse et la libère après absent, inconnu ou échec ; `RechercheManifest` prépare EN à partir de 2 caractères, conserve les résultats FR, relance le dernier critère et enregistre les durées EN au moment de la préparation. Deux précisions d'Ory du 21/12/2026 sont appliquées : état inconnu → aucun téléchargement/FA- et nouvel essai à la recherche suivante ; bouton manuel FR+EN accessible sur PC tant que EN n'est pas chargé.

- [x] Correctif limité à la cause prouvée : suppression de l'ouverture/indexation EN au démarrage, préparation EN à la première recherche, sans worker ni changement de format/cache
- [x] Commentaires `FR : ⚠️ CORRIGÉ (21/12/2026, BUG-blocage-chargement) - …` / `EN: …` ajoutés dans les trois fichiers source

### Relecture PR #127 — bouton manuel (21/12/2026)

- **Rouge sur le code `2e78673`** avec les nouveaux contrôles (`7fa442f`) : `manifest-demarrage.py` **24/33**. EN à jour ou périmé en cache → ancien bouton FR+EN encore visible ; EN absent → le clic produit **`["fr", "fr", "en"]`** au lieu de **`["fr", "en"]`**, prouvant la réouverture FR. Journal : `/tmp/c1-5-relecture-rouge-ui.log`.
- **Correctif `97eb8e8`** : cette relecture remplace le comportement du bouton décrit au paragraphe précédent. L'état du cache EN est relu après FR chargé et après chaque tentative ; le bouton **« Ajouter l'anglais à la recherche (environ 100 Mo) »** n'apparaît que si EN est absent/inconnu ou après un échec. Il appelle uniquement la préparation EN forcée, jamais `chargerLangues` quand FR est déjà chargé. Succès → `dbEn`, ligne bilingue, recherche courante relancée et bouton masqué ; échec → ligne FR seule, aucun FA-, bouton visible. Premier chargement et téléphone inchangés ; spec §2.9 complétée mot pour mot.

## 3. Tester

- [x] Test du §2 vert : `demarrage-manifest.test.ts` **27/27**, `anglais-a-la-demande.test.ts` **11/11**, `manifest-demarrage.py` **28/28** sur les fausses bases. Revue du bouton manuel : **26/28 rouge avant ajout**, puis **28/28 vert**.
- [x] Test de la relecture PR #127 : `manifest-demarrage.py` **33/33** après le correctif `97eb8e8` ; `npx tsc -b` **0 erreur**, logique **90/90 suites, 1814/1814 contrôles**, `npm run build` **OK**.
- [ ] Mesure refaite dans les mêmes conditions (rechargement connecté) : blocage cumulé et plus long blocage, avant / après — **Claude, Chrome d'Ory, après fusion sur la préversion**
- [x] Batterie complète verte ; CI verte — locaux : `npx tsc -b` **0 erreur**, logique **90/90 suites, 1814/1814 contrôles**, `npm run build` **OK**, porte UI en mode CI **47/47 séries, 1200/1200 contrôles**, parcours **5/5, 43/43** ; **CI GitHub verte sur `280b07c`, deux contrôles sur push et pull_request** (runs `50719405791` / `50719437950`) : logique **90/90, 1814/1814**, `anglais-a-la-demande` **11/11**, `demarrage-manifest` **27/27**, `manifest-demarrage` **28/28**, porte **47/47 séries, 1200/1200**, parcours **5/5, 43/43**
- [x] CI du correctif de relecture `97eb8e8` — **deux contrôles verts sur push et pull_request** (runs `50733112658` / `50733120078`, journaux lus) : logique **90/90 suites, 1814/1814 contrôles**, `manifest-demarrage` **33/33**, porte **47/47 séries, 1205/1205 contrôles**, parcours **5/5 séries, 43/43 contrôles**
- [ ] Ligne A-TESTER : « la page répond pendant le chargement » ; retour d'Ory consigné

## 4. Traçabilité

- Commit / PR : `280b07c`, `97eb8e8` / PR #127, branche `draft-ergo-c1-5-chargement`
- Entrée DEVLOG : 21/12/2026 — CHANTIER C1-5 et 21/12/2026 — RELECTURE PR #127 : C1-5 (bouton manuel « Ajouter l'anglais »)
- Leçon proposée pour l'annexe de la Constitution : mesurer le temps de chargement (blocages) à chaque version qui touche aux données du jeu.
